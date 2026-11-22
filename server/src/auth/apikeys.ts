import type { Pool } from "pg";
import type { Q } from "../db/q";
import { randomToken, sha256hex } from "./crypto";
import { createAuthToken, useAuthToken } from "./tokens";

// A person's API keys (docs/adr/0027). A key acts as its person in one seat, as they could in Sila: read-only, or also
// to act; never to sign (a binding act is signed by its person, in Sila). Sila keeps the key's hash and its first
// characters; the key itself is shown once, when it is made.

export type Access = "read" | "act";
export const ACCESS: Access[] = ["read", "act"];
/** how long a key lasts: a key runs out and a new one is made, as with any credential */
export const DAYS = [90, 365] as const;
/** keys in use at once, per person */
export const MAX_KEYS = 10;
const PREFIX = "sila_";

export type KeyRow = { id: string; user_id: string; person: string; org: string; name: string; access: Access; hint: string; created_at: string; expires_at: string; last_used_at: string | null; revoked_at: string | null };

/** A new key for a person in a seat: its row, and the key itself, which is never stored. */
export async function createApiKey(q: Q, k: { userId: string; person: string; org: string; name: string; access: Access; days: number }) {
  const key = `${PREFIX}${randomToken(32)}`;
  const id = `AK-${randomToken(9)}`;
  const { rows } = await q.query<KeyRow>(
    `insert into api_keys (id, user_id, person, org, name, access, hash, hint, expires_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, now() + make_interval(days => $9)) returning *`,
    [id, k.userId, k.person, k.org, k.name, k.access, sha256hex(key), key.slice(0, PREFIX.length + 4), k.days]);
  return { row: rows[0], key };
}

/** The live key a request carries, or null (unknown, revoked or run out). Notes when it was used, at most once a minute. */
export async function readApiKey(pool: Pool, key: string): Promise<KeyRow | null> {
  if (!key.startsWith(PREFIX) || key.length > 100) return null;
  const { rows } = await pool.query<KeyRow>("select * from api_keys where hash = $1 and revoked_at is null and expires_at > now()", [sha256hex(key)]);
  const r = rows[0];
  if (!r) return null;
  if (!r.last_used_at || Date.now() - Date.parse(r.last_used_at) > 60_000) await pool.query("update api_keys set last_used_at = now() where id = $1", [r.id]);
  return r;
}

/** Is this key still good (not revoked, not run out, its person still at the company)? For streams held open. */
export async function keyHolds(pool: Pool, id: string) {
  return !!(await pool.query(`select 1 from api_keys k join people p on p.id = k.person and not p."left" where k.id = $1 and k.revoked_at is null and k.expires_at > now()`, [id])).rowCount;
}

/** A person's keys, newest first: the ones in use, and those revoked or run out in the last month. */
export async function listApiKeys(pool: Pool, userId: string) {
  return (await pool.query<KeyRow & { org_name: { en: string; ar: string; ru?: string } | null }>(
    `select k.*, o.data->'short' as org_name from api_keys k left join orgs o on o.id = k.org
      where k.user_id = $1 and coalesce(k.revoked_at, k.expires_at) > now() - interval '30 days' order by k.created_at desc`, [userId])).rows;
}

/** Keys in use for a person, to hold them to MAX_KEYS. */
export async function liveKeyCount(pool: Pool, userId: string) {
  return Number((await pool.query<{ n: string }>("select count(*) as n from api_keys where user_id = $1 and revoked_at is null and expires_at > now()", [userId])).rows[0].n);
}

/** Revoke one of the person's own keys: it stops at once. */
export async function revokeApiKey(pool: Pool, userId: string, id: string) {
  return (await pool.query<KeyRow>("update api_keys set revoked_at = now() where id = $1 and user_id = $2 and revoked_at is null returning *", [id, userId])).rows[0] ?? null;
}

/** Where the account page goes to sign in again before a key is made (routes/oidc.ts reads it to know what for). */
export const KEY_RETURN = "/account/?for=key";

/**
 * The person signed in again for a key they asked for: it may be made now, from the account page, in this session,
 * within ten minutes (the page takes the token and shows the key once). Null when the ask ran out or isn't theirs.
 */
export async function apiKeyAfterReauth(q: Q, userId: string, pending: string): Promise<string | null> {
  const t = await useAuthToken(q, "apikey-pending", pending);
  if (!t || t.user_id !== userId || !t.person) return null;
  return createAuthToken(q, "apikey-ready", { userId, person: t.person, data: t.data ?? {} });
}
