import { createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { langOfCountry } from "@core/countries";
import { signatoriesOf } from "@core/parties";
import type { Org } from "@core/types";
import { canonical } from "@ledger/index";
import type { Config } from "../config";
import { passwordSignInOn } from "./password-signin";
import { HttpError } from "../core/http-error";
import type { Q } from "../db/q";
import type { Who } from "../http/caller";
import { queueMail } from "../mail/outbox";
import { safeEqual } from "./crypto";
import { hit, LIMITS } from "./ratelimit";

// Signatures on consequential acts (docs/adr/0011, 0015). The signer signs the statement the screen showed (its title
// and fields), hashed with who signs and when. A person in a seat signs by signing in again at Keycloak, for that
// statement (routes/oidc.ts: the nonce is made from its digest, and the ID token Keycloak returns is the evidence);
// someone on a request link types their name and the code Sila e-mails to the company's own mailbox (a bank's address
// on record; any other company's, or its contact's), so that holding the link (as whoever sent it does) is not enough
// to sign for the company. Signing in again covers the person's next statements in the same
// session for SIGNING_WINDOW minutes, as a code typed on a link covers that link's next statements in the same browser
// (SITTING, a cookie its signature names), but for acts on an eBL's title, which always take their own. A signature is for
// one act (the command with its arguments, for the company signing): it is used once, by that command with those
// arguments from the same signer, inside that command's transaction, and the ledger event of the command names it.

export type Statement = { title: string; fields: { label: string; value: string }[] };
/**
 * Minutes a person's signing in again covers, in the same session: after it, their next statements sign without the
 * password (each still shown and confirmed, its evidence naming the sign-in it rests on), as GitHub's sudo mode does.
 */
export const SIGNING_WINDOW = 15;
/** The act a signature is for: the signed command and its arguments, as the screen sends them with the command. */
export type Act = { name: string; args: unknown[] };
export type Method = "idp" | "name" | "code";
/** The cookie a code-signed signature on a link names (its keyed hash): the same browser's next statements on that link sign on it. */
export const SITTING = "sila_sitting";
/**
 * The arguments a signature binds: all of them, but an appointment's terms only (the broker and the consent to customs),
 * not the file it is signed from: it covers every shipment, and a new shipment's file is numbered after the signature.
 */
const TERMS: Record<string, number> = { appointBroker: 2, appointBrokerByEmail: 2 };
const bound = (act: Act) => (act.name in TERMS ? act.args.slice(0, TERMS[act.name]) : act.args);
/** The act in canonical JSON, the text the server builds and hashes: arguments JSON can't hold sign nothing. */
const actText = (act: Act, rest: Record<string, unknown>) => { try { return canonical({ ...rest, act: act.name, args: bound(act) }); } catch { throw new HttpError(422, "invalid_arguments"); } };
/** The act bound to a signature: the command with its arguments, and the company signing; one act's signature is no
 * other's (SEC-06: a signature for an invoice of 100 USD is none for one of 12 000). */
export const actDigest = (act: Act, org: string) => createHash("sha256").update(`sila/act/v2\n${actText(act, { org })}`).digest("hex");
/** Acts on an eBL's title: each takes its own signature, never one a recent sign-in covers. */
const TITLE = new Set(["issueBl", "endorseEbl", "transferEbl", "surrenderEbl", "eblToPaper", "answerSurrender", "sendEblAway", "surrenderElsewhere", "askSurrender"]);
const b64u = (b: Uint8Array) => Buffer.from(b).toString("base64url");
const TAG = "sila/sign/v2\n";

/** The statement's digest: what the signer saw, the act it is for with its arguments, who they are and when, in canonical JSON. */
export const statementDigest = (s: Statement, signer: { org: string; person: string | null }, at: string, act: Act) =>
  createHash("sha256").update(TAG + actText(act, { title: s.title, fields: s.fields, org: signer.org, person: signer.person, at })).digest("hex");

type Row = { id: string; user_id: string | null; session_id: string | null; request: string | null; person: string | null; org: string; digest: string; nonce: string; state: string; method: string | null; evidence: (Pending & { codeOf?: string }) | null; created_at: string };
/** a signature waiting for the code Sila e-mailed: the code's keyed hash, where it went, and the tries at it */
type Pending = { code?: string; to?: string; tries?: number };
const TRIES = 5;
const signerOf = (w: Who) => w.kind === "seat"
  ? { userId: w.session.userId, sessionId: w.session.id, request: null, person: w.person.id, org: w.org.id }
  : { userId: null, sessionId: null, request: w.requestId, person: w.caller.actor.person || null, org: w.caller.actor.org };

/** The bank a link was sent to, with the address on record its link went to; null for any other party. */
async function bankOn(pool: Pool, org: string) {
  const o = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [org])).rows[0]?.data;
  return o?.kind === "bank" && o.email ? o : null;
}
/** Who signs for a link party: the names its papers give (an authority to sign, a supplier's signatory); none, any name. */
async function signersOf(pool: Pool, org: string) {
  const o = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [org])).rows[0]?.data;
  return signatoriesOf(o);
}
const same = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();
/** Where a link party's code goes: the company's address on record, or its contact's. */
async function mailboxOf(pool: Pool, org: string) {
  const o = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [org])).rows[0]?.data;
  if (!o) return null;
  const contact = (await pool.query<{ email: string | null }>("select email from people where org = $1 and not \"left\" and email is not null order by (data->>'admin')::boolean is not true, id limit 1", [org])).rows[0]?.email;
  const email = o.email || contact;
  return email ? { email, name: o.name, country: o.country } : null;
}
const codeHash = (config: Config, id: string, code: string) => createHmac("sha256", config.APP_SECRET).update(`sila/sign-code/v1\n${id}\n${code}`).digest("hex");
/** Hours a code typed on a link proves the company's mailbox for that browser's unsigned acts that speak for it (LINK_SPEAKS). */
export const LINK_SITTING_HOURS = 12;
/** Has this browser typed the code Sila e-mailed for this link, within LINK_SITTING_HOURS (policy.ts LINK_SPEAKS)? */
export async function linkProved(pool: Pool, config: Config, request: string, sitting: string | undefined) {
  if (!sitting) return false;
  return !!(await pool.query(`select 1 from signatures where request = $1 and method = 'code' and state in ('signed', 'used') and evidence->>'sitting' = $2
      and signed_at > now() - make_interval(hours => $3) limit 1`, [request, sittingHash(config, sitting), LINK_SITTING_HOURS])).rowCount;
}
const sittingHash = (config: Config, sitting: string) => createHmac("sha256", config.APP_SECRET).update(`sila/sign-sitting/v1\n${sitting}`).digest("hex");
/** "tr•••@bank.com": enough for the signer to know which mailbox to look in */
export const masked = (email: string) => { const [local, host] = email.split("@"); return `${local.slice(0, 2)}•••@${host}`; };

/** Start a signature: the statement is fixed and hashed now; the answer says how this signer signs it. */
export async function beginSigning(pool: Pool, config: Config, w: Who, s: Statement, act: Act, meta: { ip: string; userAgent?: string; sitting?: string }) {
  const signer = signerOf(w);
  const id = randomUUID(), nonce = b64u(randomBytes(16)), at = new Date().toISOString();
  const digest = statementDigest(s, signer, at, act);
  // on a link, signed with the code a little while ago in this same browser: this one signs on that, by the same person,
  // without a new code (an act on an eBL's title always takes its own)
  const sat = signer.userId || !meta.sitting || TITLE.has(act.name) ? undefined : (await pool.query<{ id: string; signed_at: string; evidence: { name: string; mailbox: string } }>(
    `select id, signed_at, evidence from signatures where request = $1 and org = $2 and method = 'code' and evidence->>'sitting' = $3
       and signed_at > now() - make_interval(mins => $4) order by signed_at desc limit 1`,
    [signer.request, signer.org, sittingHash(config, meta.sitting), SIGNING_WINDOW])).rows[0];
  // on a link: every party signs with a code from its own mailbox (a bank's on record)
  const bank = signer.userId || sat ? null : await bankOn(pool, signer.org) ?? await mailboxOf(pool, signer.org);
  // a code to the company's mailbox, at most a few an hour for each link
  if (bank && !(await hit(pool, LIMITS.signCode(signer.request!)))) throw new HttpError(429, "too_many_attempts");
  const code = bank ? String(randomInt(0, 1_000_000)).padStart(6, "0") : null;
  await pool.query("insert into signatures (id, user_id, session_id, request, person, org, title, fields, digest, nonce, state, evidence, ip, user_agent, created_at, act, act_digest) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', $11, $12, $13, $14, $15, $16)",
    [id, signer.userId, signer.sessionId, signer.request, signer.person, signer.org, s.title, JSON.stringify(s.fields), digest, nonce,
      bank && code ? { code: codeHash(config, id, code), to: bank.email, tries: 0 } satisfies Pending : null, meta.ip, meta.userAgent?.slice(0, 300) ?? null, at, act.name, actDigest(act, signer.org)]);
  if (sat) {
    await pool.query("update signatures set state = 'signed', method = 'code', signed_at = now(), evidence = $2 where id = $1 and state = 'pending'",
      [id, { name: sat.evidence.name, mailbox: sat.evidence.mailbox, codeOf: sat.id }]);
    const t = Date.parse(sat.signed_at);
    return { id, digest, methods: ["code"] as Method[], name: sat.evidence.name, confirmed: { at: new Date(t).toISOString(), until: new Date(t + SIGNING_WINDOW * 60_000).toISOString() } };
  }
  if (bank && code) {
    // an account e-mail, not one of the company's workflow e-mails: those show on the link, and so would the code
    await queueMail(pool, bank.email, "signCode", { code, org: bank.name }, langOfCountry(bank.country));
    const signatories = await signersOf(pool, signer.org);
    return { id, digest, methods: ["code"] as Method[], to: masked(bank.email), ...(signatories.length ? { signatories } : {}) };
  }
  // on a link, the signer is one of the people the company's papers name, when it has given them
  if (!signer.userId) { const signatories = await signersOf(pool, signer.org); return { id, digest, methods: ["name"] as Method[], ...(signatories.length ? { signatories } : {}) }; }
  // where the platform's own accounts sign in with their password (routes/password-signin.ts: no Keycloak session behind
  // it), a person signs as they signed in, recorded so ("account"), never as Keycloak's re-authentication (as Sila Test's
  // own sign-in does)
  if (passwordSignInOn(config) && signer.sessionId) {
    await pool.query("update signatures set state = 'signed', method = 'account', signed_at = now(), evidence = $2 where id = $1 and state = 'pending'", [id, { account: true }]);
    return { id, digest, methods: ["idp"] as Method[], confirmed: { at, until: new Date(Date.parse(at) + SIGNING_WINDOW * 60_000).toISOString() } };
  }
  // signed in again for a statement a little while ago, in this same session: this one signs on that, without the password
  // again (an act on an eBL's title always takes its own)
  const recent = TITLE.has(act.name) ? undefined : (await pool.query<{ id: string; evidence: { authTime: number; issuer: string } }>(
    `select id, evidence from signatures where user_id = $1 and session_id = $2 and method = 'idp' and evidence ? 'idToken'
       and (evidence->>'authTime')::bigint > extract(epoch from now())::bigint - $3 order by signed_at desc limit 1`,
    [signer.userId, signer.sessionId, SIGNING_WINDOW * 60])).rows[0];
  if (recent) {
    await pool.query("update signatures set state = 'signed', method = 'idp', signed_at = now(), evidence = $2 where id = $1 and state = 'pending'",
      [id, { reauthOf: recent.id, authTime: recent.evidence.authTime, issuer: recent.evidence.issuer }]);
    const at = recent.evidence.authTime * 1000;
    return { id, digest, methods: ["idp"] as Method[], confirmed: { at: new Date(at).toISOString(), until: new Date(at + SIGNING_WINDOW * 60_000).toISOString() } };
  }
  // a person in a seat signs in again at Keycloak, in a window of its own
  return { id, digest, methods: ["idp"] as Method[], idp: `/api/sign/idp/start?id=${id}` };
}

export type Proof = { method: "idp" } | { method: "name"; name: string } | { method: "code"; name: string; code: string };

/**
 * Sign: a typed name on a request link is kept as it was typed, with the code Sila e-mailed when the link is a bank's;
 * for a person in a seat, Keycloak's re-authentication has already signed it (routes/oidc.ts), and this confirms it is
 * theirs and signed.
 */
export async function finishSigning(pool: Pool, config: Config, w: Who, id: string, proof: Proof) {
  const signer = signerOf(w);
  const row = (await pool.query<Row>("select id, user_id, session_id, request, person, org, digest, nonce, state, method, evidence, created_at from signatures where id = $1", [id])).rows[0];
  const mine = row && (signer.userId ? row.user_id === signer.userId && row.session_id === signer.sessionId : row.request === signer.request);
  if (!row || !mine || Date.now() - Date.parse(row.created_at) > 10 * 60_000) throw new HttpError(404, "no_signature", "start signing again");
  // on a link, covered by the code typed a little while ago in this browser (beginSigning): already signed
  if (!signer.userId && row.state === "signed" && row.method === "code" && row.evidence?.codeOf) return { signature: id, method: "code" as const };
  if (proof.method === "idp") {
    if (!signer.userId) throw new HttpError(422, "type_your_name");
    if (row.state !== "signed" || (row.method !== "idp" && !(row.method === "account" && passwordSignInOn(config)))) throw new HttpError(409, "not_signed_yet", "sign in again in the signing window");
    return { signature: id, method: "idp" as const };
  }
  if (row.state !== "pending") throw new HttpError(404, "no_signature", "start signing again");
  if (!(await hit(pool, LIMITS.sign(`link:${signer.request}`)))) throw new HttpError(429, "too_many_attempts");
  if (signer.userId) throw new HttpError(422, "use_your_account");
  const typed = proof.name.trim();
  if (typed.length < 3 || typed.length > 120) throw new HttpError(422, "type_your_full_name");
  // a company whose papers name who signs for it signs by one of them (ГК РФ ст. 53, 185), named as its papers name them
  const signatories = await signersOf(pool, signer.org);
  const name = signatories.length ? signatories.find((n) => same(n, typed)) : typed;
  if (!name) throw new HttpError(422, "not_a_signatory", "choose one of the company's authorised signatories");
  // a company signs on its link with the code from its mailbox, never with a name alone
  const pending = row.evidence ?? {};
  if (proof.method === "name") {
    if (pending.code || (await bankOn(pool, signer.org))) throw new HttpError(422, "code_needed", "type the code Sila e-mailed");
    const done = await pool.query("update signatures set state = 'signed', method = 'name', evidence = $2, signed_at = now() where id = $1 and state = 'pending'", [id, { name }]);
    if (!done.rowCount) throw new HttpError(409, "already_signed");
    return { signature: id, method: "name" as const };
  }
  if (!pending.code || !pending.to) throw new HttpError(422, "type_your_name");
  if ((pending.tries ?? 0) >= TRIES) throw new HttpError(429, "too_many_attempts", "start signing again for a new code");
  if (!safeEqual(codeHash(config, id, proof.code.trim()), pending.code)) {
    await pool.query("update signatures set evidence = jsonb_set(evidence, '{tries}', to_jsonb(coalesce((evidence->>'tries')::int, 0) + 1)) where id = $1 and state = 'pending'", [id]);
    throw new HttpError(422, "wrong_code", "type the latest code Sila e-mailed");
  }
  // the evidence: the name typed, the mailbox the code reached, and the browser it was typed in (SITTING), whose next
  // statements on this link sign on it for SIGNING_WINDOW minutes
  const sitting = b64u(randomBytes(32));
  const done = await pool.query("update signatures set state = 'signed', method = 'code', evidence = $2, signed_at = now() where id = $1 and state = 'pending'", [id, { name, mailbox: pending.to, sitting: sittingHash(config, sitting) }]);
  if (!done.rowCount) throw new HttpError(409, "already_signed");
  return { signature: id, method: "code" as const, sitting };
}

/**
 * Use a signature for the command it was made for (in the command's transaction): once, by its signer, while fresh,
 * and only for the act it was begun for (the same command, with the same arguments as sent, for the same company).
 */
export async function useSignature(q: Q, id: string, by: { userId: string | null; request: string | null; org: string }, command: string, act: Act) {
  const r = (await q.query<{ id: string; digest: string; method: string }>(
    "update signatures set state = 'used', command = $2, used_at = now() where id = $1 and state = 'signed' and signed_at > now() - interval '10 minutes' and (user_id = $3 or request = $4) and org = $5 and act = $6 and act_digest = $7 returning id, digest, method",
    [id, command, by.userId, by.request, by.org, act.name, actDigest(act, by.org)])).rows[0];
  if (!r) throw new HttpError(428, "signature_required", "sign again: the signature was used, expired or isn't yours");
  return r;
}

/** Signatures started and never signed are gone after an hour; signed and used ones are evidence, kept. */
export async function sweepSignatures(pool: Pool) {
  await pool.query("delete from signatures where state = 'pending' and created_at < now() - interval '1 hour'");
}
