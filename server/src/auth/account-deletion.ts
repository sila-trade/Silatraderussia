import type { Pool } from "pg";
import type { Org, Person, Shipment, State } from "@core/types";
import { seatEndBlock } from "@core/policy";
import type { Config } from "../config";
import { eraseCommandsOf } from "../core/command-log";
import { execute, HttpError, type Caller, type Outcome } from "../core/execute";
import { wsOfKind } from "../http/caller";
import { keycloakOn } from "./accounts";
import { deleteKcUser } from "./kc-admin";
import { createAuthToken, useAuthToken } from "./tokens";

// Deleting an account (the privacy policy: personal data deleted once the account closes; isms/privacy.md, Erasure).
// The person's own, from their account page: what stops it is said first, then they sign in again (routes/oidc.ts,
// purpose "reauth"), and back from it every seat the account holds ends through the rules (closeAccount: the address goes
// with each seat, the name stays on the files' records) and its sign-in goes, here and at Keycloak. Sila's staff delete
// one at the person's request the same way (deleteAccountOf), without the person signing in.

/** The account's seats, each with its company and everyone there, as the rules see them (policy.ts seatEndBlock). */
async function seatsOf(pool: Pool, userId: string) {
  const mine = (await pool.query<{ id: string; org: string }>(`select id, org from people where user_id = $1 and not "left" order by org`, [userId])).rows;
  const orgs = [...new Set(mine.map((p) => p.org))];
  const st: Pick<State, "orgs" | "people" | "shipments"> = { orgs: {}, people: {}, shipments: [] };
  for (const r of (await pool.query<{ id: string; data: Org }>("select id, data from orgs where id = any($1)", [orgs])).rows) st.orgs[r.id] = r.data;
  for (const r of (await pool.query<{ id: string; data: Person }>(`select id, data from people where org = any($1) and not "left"`, [orgs])).rows) st.people[r.id] = r.data;
  // (the files a brokerage among them took on: its last authorised signatory stays while they wait for its approval)
  st.shipments = (await pool.query<{ data: Shipment }>("select data from shipments where broker = any($1)", [orgs])).rows.map((r) => r.data);
  return { st, seats: mine.map((p) => st.people[p.id]).filter(Boolean) };
}

/** Why the account can't be deleted yet (a company it leaves without an admin, or without anyone), or null. */
export async function deletionBlocked(pool: Pool, userId: string, who: "own" | "theirs" = "own"): Promise<HttpError | null> {
  const { st, seats } = await seatsOf(pool, userId);
  for (const p of seats) {
    const block = seatEndBlock(st, p, who);
    if (block) return new HttpError(409, "refused", block.reason.en, block.reason, block.code);
  }
  return null;
}

/** Asked from the account page: what stops it now, or the ten-minute token the person signs in again with. */
export async function askDeletion(pool: Pool, userId: string, session: string) {
  const blocked = await deletionBlocked(pool, userId);
  if (blocked) throw blocked;
  return createAuthToken(pool, "delete-pending", { userId, data: { session } });
}

/**
 * Every seat the account holds ends through the rules, each as itself (or by Sila's staff: `by`), and then whatever of
 * the sign-in is left goes: an account with no seat left has no use (the hooks take a seat's sign-in when it ends;
 * this covers an account that held none).
 */
export async function deleteAccount(pool: Pool, config: Config, userId: string, by?: { userId: string; sessionId: string; org: string; person: string; reason: string }, heard?: (o: Outcome) => void) {
  const blocked = await deletionBlocked(pool, userId, by ? "theirs" : "own");
  if (blocked) throw blocked;
  const { st, seats } = await seatsOf(pool, userId);
  for (const p of seats) {
    const caller: Caller = by ? { kind: "seat", userId: by.userId, sessionId: by.sessionId, ws: "admin", actor: { org: by.org, person: by.person } }
      : { kind: "seat", userId, sessionId: "", ws: wsOfKind(st.orgs[p.org].kind), actor: { org: p.org, person: p.id } };
    heard?.(await execute(pool, caller, by ? "deleteAccountOf" : "closeAccount", by ? [p.id, by.reason] : [], `delete-account:${p.id}`, { publicUrl: config.PUBLIC_URL, config }));
  }
  const u = (await pool.query<{ kc_id: string | null }>(`delete from users u where id = $1 and not exists (select 1 from people p where p.user_id = u.id and not p."left") returning kc_id`, [userId])).rows[0];
  // what the account's commands carried goes with it, the commands that ended its seats too (a seat's hook may have
  // taken the sign-in already); their name, company, outcome and time stay (core/command-log.ts)
  if (u || !(await pool.query("select 1 from users where id = $1", [userId])).rowCount) await eraseCommandsOf(pool, { users: [userId] });
  if (!u) return;
  await pool.query("delete from sessions where user_id = $1", [userId]);
  await pool.query("update auth_tokens set used_at = now() where used_at is null and user_id = $1", [userId]);
  await pool.query("update api_keys set revoked_at = now() where user_id = $1 and revoked_at is null", [userId]);
  await pool.query("update people set user_id = null where user_id = $1", [userId]);
  if (u.kc_id && keycloakOn(config)) await deleteKcUser(config, u.kc_id).catch(() => undefined);
}

/** Back from signing in again, as themselves: the deletion is ready for the account page to confirm, ten minutes. */
export async function deletionAfterReauth(pool: Pool, userId: string, pending: string): Promise<string | null> {
  const t = await useAuthToken(pool, "delete-pending", pending);
  if (!t || t.user_id !== userId) return null;
  return createAuthToken(pool, "delete-ready", { userId, data: t.data ?? {} });
}
