import { langOfCountry } from "@core/countries";
import type { CommandName } from "@core/actions";
import type { State } from "@core/types";
import type { Q } from "../db/q";
import { keycloakOn } from "../auth/accounts";
import { deleteKcUser } from "../auth/kc-admin";
import { createAuthToken } from "../auth/tokens";
import type { Config } from "../config";
import { queueJob, queueTransfer } from "../dcsa/queue";
import { bump, INVITES_DAILY } from "../mail/burst";
import { queueMail } from "../mail/outbox";
import type { Caller } from "./execute";
import { HttpError } from "./http-error";
import { eblStage } from "@core/bills";
import { eraseCommandsOf } from "./command-log";

// What the server does beside the rules when a command lands, in the same transaction: invitations become one-time
// links by e-mail, a client's invitation to register carries a token instead of the company's id, and an eBL sent to
// another platform is queued for the transfer worker.

/** `config`: where Keycloak is, for a hook that changes sign-ins (the API passes it; a system round needs none) */
export type HookCtx = { q: Q; st: State; caller: Caller; args: unknown[]; result: unknown; publicUrl: string; config?: Config };
type Hook = (c: HookCtx) => Promise<void>;

/**
 * A company invited to register (a broker's client, an importer's broker): its e-mail's link carries a one-time token
 * instead of the company's id. Set before the e-mail is written, so the e-mail is recorded once, as it goes out (the
 * ledger keeps a hash of it, never the token).
 */
async function companyInvite({ q, st, result }: HookCtx) {
  const org = result as string | undefined;
  if (!org) return;
  for (const mail of st.mails.filter((m) => m.to === org && m.href === `/register/?invite=${org}`)) {
    const token = await createAuthToken(q, "client-invite", { email: mail.email, data: { org } });
    mail.href = `/register/?invite=${encodeURIComponent(token)}`;
  }
}
/**
 * A company's e-mail corrected before it registered: the invitation it was sent stops working, and the one going to
 * the new address gets a new link.
 */
async function newInvite(c: HookCtx) {
  if (!c.result) return;
  await c.q.query("update auth_tokens set used_at = now() where purpose = 'client-invite' and used_at is null and data->>'org' = $1", [c.args[0]]);
  await companyInvite(c);
}
/**
 * An importer invited a brokerage: when the brokerage was invited by another importer before (one record per
 * brokerage), the links an importer copied to pass on stop working; the brokerage registers from Sila's e-mail.
 */
async function brokerInvite(c: HookCtx) {
  if (c.result) await c.q.query("update auth_tokens set used_at = now() where purpose = 'client-invite' and used_at is null and data->>'org' = $1 and data->>'via' = 'link'", [c.result]);
  await companyInvite(c);
}
/** ...and nothing still waiting to go out leaves for the old address. */
async function emailChanged({ q, args }: HookCtx) {
  await q.query("update outbox set status = 'expired' where status = 'pending' and kind = 'mail' and ref in (select id from mails where to_org = $1 and lower(data->>'email') <> lower($2))", [args[0], String(args[1]).trim()]);
}
async function invitePerson({ q, st, caller, result, publicUrl }: HookCtx, asked?: "en" | "ru") {
  const id = result as string | undefined;
  const p = id ? st.people[id] : undefined;
  if (!p?.email) return;
  // a company's invitations, a day: fewer before Sila has verified it (Sila's own staff add the first person at
  // customs and the agencies, and aren't counted)
  if (caller.kind === "seat" && caller.ws !== "admin") {
    const org = st.orgs[p.org];
    const max = org?.verified === "verified" || org?.kind === "customs" || org?.kind === "agency" ? INVITES_DAILY.verified : INVITES_DAILY.unverified;
    if ((await bump(q, `invite:${p.org}`, 86_400)) > max) throw new HttpError(429, "too_many_invitations", "the company's invitations for today are used up; try again tomorrow");
  }
  const token = await createAuthToken(q, "invite", { email: p.email, person: p.id });
  const by = st.people[caller.actor.person]?.name ?? st.orgs[caller.actor.org]?.short ?? { en: "Sila", ru: "Sila" };
  // (in the language they asked in, else their company's, as every other e-mail to someone without an account)
  const lang = asked ?? langOfCountry(st.orgs[p.org]?.country);
  await queueMail(q as never, p.email, "invite", { url: `${publicUrl}/accept/?token=${encodeURIComponent(token)}`, org: st.orgs[p.org]?.short ?? { en: "", ru: "" }, by }, lang);
}

/**
 * Sign-ins whose people no longer work anywhere: they go, with their sessions and unused links, and Keycloak's
 * sign-in too, so the same address starts afresh. One who still works for another company keeps theirs.
 */
async function signInsGo(q: Q, kc: Config | undefined, people: string[]) {
  const gone = (await q.query<{ id: string; kc_id: string | null }>(
    `select u.id, u.kc_id from users u where u.id in (select user_id from people where id = any($1) and user_id is not null)
       and not exists (select 1 from people p where p.user_id = u.id and not p."left")`, [people])).rows;
  if (!gone.length) return 0;
  const ids = gone.map((u) => u.id);
  await q.query("delete from sessions where user_id = any($1)", [ids]);
  await q.query("update auth_tokens set used_at = now() where used_at is null and user_id = any($1)", [ids]);
  await q.query("update api_keys set revoked_at = now() where revoked_at is null and user_id = any($1)", [ids]);
  await q.query("update people set user_id = null where user_id = any($1)", [ids]);
  await q.query("delete from users where id = any($1)", [ids]);
  // what their commands carried goes with the sign-in; the name, company, outcome and time stay (core/command-log.ts)
  await eraseCommandsOf(q, { users: ids });
  if (kc && keycloakOn(kc)) for (const u of gone) if (u.kc_id) await deleteKcUser(kc, u.kc_id).catch(() => undefined);
  return gone.length;
}

/**
 * The sign-ins whose every seat has ended without theirs going with it (seats ended before seatEnded took sign-ins, or
 * by a path without the hook): they go too, in the daily round. Returns how many.
 */
export async function endedSignIns(q: Q, kc: Config | undefined) {
  const people = (await q.query<{ id: string }>(
    `select p.id from people p where p.user_id is not null and not exists (select 1 from people x where x.user_id = p.user_id and not x."left")`)).rows;
  return people.length ? signInsGo(q, kc, people.map((r) => r.id)) : 0;
}

/**
 * A company Sila removed: nothing still waiting to go out leaves for it, the links Sila e-mailed it stop, and its
 * people's sign-ins go.
 */
async function removed({ q, args, config }: HookCtx) {
  const org = args[0] as string;
  await q.query("update outbox set status = 'expired' where status = 'pending' and kind = 'mail' and ref in (select id from mails where to_org = $1)", [org]);
  await q.query("update auth_tokens set used_at = now() where used_at is null and (data->>'org' = $1 or data->>'person' in (select id from people where org = $1))", [org]);
  await signInsGo(q, config, (await q.query<{ id: string }>("select id from people where org = $1", [org])).rows.map((r) => r.id));
}

/** Someone Sila removed at a public body, a line or a bank: their invitation stops, and their sign-in goes. */
async function personRemoved({ q, args, config }: HookCtx) {
  const person = args[1] as string;
  await q.query("update auth_tokens set used_at = now() where used_at is null and data->>'person' = $1", [person]);
  await signInsGo(q, config, [person]);
}

/**
 * A seat that ended (a colleague removed, an account deleted): its invitation stops, the e-mails still waiting to reach
 * it don't go, and its sign-in goes once its person works nowhere else.
 */
const seatEnded = (person: (c: HookCtx) => string) => async (c: HookCtx) => {
  const p = person(c);
  await c.q.query("update auth_tokens set used_at = now() where used_at is null and data->>'person' = $1", [p]);
  await c.q.query("update outbox set status = 'expired' where status = 'pending' and kind = 'mail' and ref in (select id from mails where data->>'person' = $1)", [p]);
  await signInsGo(c.q, c.config, [p]);
};

async function transfer({ q, st, args }: HookCtx) {
  const doc = st.docs[args[1] as string];
  if (eblStage(doc) === "transferring") await queueTransfer(q, doc.id);
}

/**
 * A deleted file's trail on the server: the stored files nothing else uses (a document or bank set of another file, a
 * company paper, a brief), with their readings, and the outbox's record of the e-mails about it. The signatures and
 * the ledger stay.
 */
async function deletedFile({ q, result }: HookCtx) {
  const r = result as { docs?: string[]; files?: string[]; mails?: string[] } | undefined;
  if (!r) return;
  if (r.docs?.length) await q.query("delete from readings where doc = any($1)", [r.docs]);
  for (const sha of r.files ?? []) {
    const used = await q.query("select 1 from docs where blob = $1 union all select 1 from bank_sets where data->'pdf'->>'sha256' = $1 union all select 1 from briefs where data::text like '%' || $1 || '%' limit 1", [sha]);
    if (used.rowCount) continue;
    await q.query("delete from readings where sha256 = $1", [sha]);
    await q.query("delete from blob_chunks where sha256 = $1", [sha]);
    await q.query("delete from blob_uploads where sha256 = $1", [sha]);
    await q.query("delete from blobs where sha256 = $1", [sha]);
  }
  // queued or sent: the e-mails themselves are gone, and so is the record of sending them
  if (r.mails?.length) await q.query("delete from outbox where kind = 'mail' and ref = any($1)", [r.mails]);
}

/**
 * An ask to join customs decided: approved, the new officer's invitation, as for anyone a head adds; refused, a word to
 * the address that asked. Either in the language they asked in (Russian where it isn't known).
 */
async function joinDecided(c: HookCtx) {
  const org = c.st.orgs[c.caller.actor.org];
  const x = org?.joins?.asks.find((y) => y.id === c.args[0]);
  const lang = x?.lang ?? "ru";
  if (c.result) return invitePerson(c, lang);
  if (!x || x.decided?.ok !== false) return;
  await queueMail(c.q as never, x.email, "joinRefused", { org: org.short }, lang);
}

export const HOOKS: Partial<Record<CommandName, Hook>> = {
  deleteShipment: deletedFile,
  clearFiles: deletedFile,
  // an eBL on its way to another platform (or surrendered to its carrier there): the worker sends it and records the
  // answer; a surrender asked of a carrier connected to Sila goes to that carrier
  sendEblAway: transfer,
  surrenderElsewhere: transfer,
  askSurrender: async ({ q, st, args }) => {
    const doc = st.docs[args[1] as string];
    if (eblStage(doc) === "surrendering") await queueJob(q, "surrender", doc.id);
  },
  addMember: (c) => invitePerson(c),
  addPersonAt: (c) => invitePerson(c),
  decideJoin: joinDecided,
  changeEmail: emailChanged,
  // (QA SEC-19: what waited to go with the old link isn't sent; the new link's e-mail is queued after this)
  reissueLink: async ({ q, args }) => { await q.query("update outbox set status = 'skipped', payload = payload || '{\"replaced\": true}' where status = 'pending' and kind = 'mail' and ref in (select id from mails where to_org = $1 and data ? 'token')", [args[0]]); },
  removeOrg: removed,
  removePersonAt: personRemoved,
  removeMember: seatEnded((c) => c.args[0] as string),
  closeAccount: seatEnded((c) => c.caller.actor.person),
  deleteAccountOf: seatEnded((c) => c.args[0] as string),
  closeCompany: (c) => removed({ ...c, args: [c.caller.actor.org] }),
};

/** What the server adds to a command's result before it is written: one-time links in the e-mails it sends. */
export const PREPARE: Partial<Record<CommandName, Hook>> = {
  inviteClient: companyInvite,
  inviteBroker: brokerInvite,
  appointBrokerByEmail: (c) => brokerInvite({ ...c, result: (c.result as { broker?: string } | undefined)?.broker }),
  changeEmail: newInvite,
};
