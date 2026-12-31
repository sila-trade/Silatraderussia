import type { Q } from "../db/q";
import { randomToken, sha256hex } from "./crypto";

// One-time links for e-mail: confirming an address, a person's new address, resetting a password, accepting an
// invitation, a client's invitation to register, taking an account back to its old address; a passkey's registration
// challenge; a new address waiting for its person to sign in again; the address of someone asking to join customs
// from a head's link, and a head's e-mail inviting an address to ask. Stored hashed; each works once and expires.

export type Purpose = "verify" | "email" | "reset" | "invite" | "client-invite" | "passkey" | "email-pending" | "email-revert" | "apikey-pending" | "apikey-ready" | "delete-pending" | "delete-ready" | "join" | "join-invite";
/**
 * a passkey's registration challenge lives five minutes; a new address waits ten for its person to sign in again
 * (email-pending), as does a new API key, which is then made within ten more (apikey-pending, apikey-ready); the old
 * address can take the account back for a week (email-revert)
 */
const TTL_HOURS: Record<Purpose, number> = { verify: 24, email: 24, reset: 1, invite: 24 * 7, "client-invite": 24 * 30, passkey: 1 / 12, "email-pending": 1 / 6, "email-revert": 24 * 7, "apikey-pending": 1 / 6, "apikey-ready": 1 / 6, "delete-pending": 1 / 6, "delete-ready": 1 / 6, join: 24, "join-invite": 24 * 7 };
/** a newer link of these kinds ends the person's older ones: only the last one asked for works */
const LATEST_ONLY: Purpose[] = ["email", "reset", "email-pending", "verify", "apikey-pending", "apikey-ready"];

/** End a person's unused links of these kinds. */
export async function revokeAuthTokens(q: Q, userId: string, purposes: Purpose[]) {
  await q.query("update auth_tokens set used_at = now() where user_id = $1 and purpose = any($2) and used_at is null", [userId, purposes]);
}

export async function createAuthToken(q: Q, purpose: Purpose, about: { userId?: string; email?: string; person?: string; data?: Record<string, unknown> }) {
  if (about.userId && LATEST_ONLY.includes(purpose)) await revokeAuthTokens(q, about.userId, [purpose]);
  const token = randomToken(32);
  await q.query("insert into auth_tokens (id, purpose, user_id, email, person, data, expires_at) values ($1, $2, $3, $4, $5, $6, now() + ($7 || ' hours')::interval)",
    [sha256hex(token), purpose, about.userId ?? null, about.email?.toLowerCase() ?? null, about.person ?? null, about.data ?? null, String(TTL_HOURS[purpose])]);
  return token;
}

export type AuthToken = { id: string; purpose: Purpose; user_id: string | null; email: string | null; person: string | null; data: Record<string, unknown> | null };

/** Look a token up without using it (to show who an invitation is for). */
export async function peekAuthToken(q: Q, purpose: Purpose, token: string): Promise<AuthToken | null> {
  if (!token || token.length > 100) return null;
  const { rows } = await q.query<AuthToken>("select id, purpose, user_id, email, person, data from auth_tokens where id = $1 and purpose = $2 and used_at is null and expires_at > now()", [sha256hex(token), purpose]);
  return rows[0] ?? null;
}

/** Use a token once: null if unknown, used or expired. */
export async function useAuthToken(q: Q, purpose: Purpose, token: string): Promise<AuthToken | null> {
  if (!token || token.length > 100) return null;
  const { rows } = await q.query<AuthToken>("update auth_tokens set used_at = now() where id = $1 and purpose = $2 and used_at is null and expires_at > now() returning id, purpose, user_id, email, person, data", [sha256hex(token), purpose]);
  return rows[0] ?? null;
}

/** When the account e-mail asked from a request link went, while its one-time link is still to be used (routes/auth.ts
 * claim): the link's page then says to check the inbox, and asking again sends no second e-mail unless asked to. */
export async function claimSent(q: Q, request: string): Promise<string | null> {
  const r = await q.query<{ at: string | null }>("select max(created_at) as at from auth_tokens where purpose = 'invite' and used_at is null and expires_at > now() and data->>'claim' = $1", [request]);
  return r.rows[0]?.at ? new Date(r.rows[0].at).toISOString() : null;
}
