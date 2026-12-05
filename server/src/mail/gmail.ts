import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import MailComposer from "nodemailer/lib/mail-composer";
import type { Pool, PoolClient } from "pg";
import type { Config } from "../config";
import { Later, laterUntil, sendOnce } from "./once";
import { HttpError } from "../core/http-error";

// Sila's e-mail through a Gmail account, over Gmail's HTTPS API (Render's free plan blocks outbound SMTP). Sila's admin
// connects the account once, on Google's consent page; the refresh token Google hands back is kept in `settings`,
// encrypted with the app's secret, and each send trades it for a short-lived access token. Mail goes out from that
// account under Sila's name; replies go to MAIL_REPLY_TO.

const KEY = "gmail";
/** another account than the one Sila sends from, connected by one admin, waiting for another's approval (QA SEC-12) */
const PROPOSED = "gmail_proposed";
const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/gmail.send"];
type Q = Pool | PoolClient;
export type GmailLink = { email: string; at: string };
export type Out = { to: string; subject: string; text: string; html: string; thread?: string };

const cipherKey = (c: Config) => createHash("sha256").update(`gmail|${c.APP_SECRET}`).digest();
function lock(c: Config, text: string) {
  const iv = randomBytes(12), x = createCipheriv("aes-256-gcm", cipherKey(c), iv);
  const data = Buffer.concat([x.update(text, "utf8"), x.final()]);
  return { iv: iv.toString("base64"), data: data.toString("base64"), tag: x.getAuthTag().toString("base64") };
}
function unlock(c: Config, v: { iv: string; data: string; tag: string }) {
  const x = createDecipheriv("aes-256-gcm", cipherKey(c), Buffer.from(v.iv, "base64"));
  x.setAuthTag(Buffer.from(v.tag, "base64"));
  return Buffer.concat([x.update(Buffer.from(v.data, "base64")), x.final()]).toString("utf8");
}

/** The account Sila sends from, once connected. */
export async function gmailLink(q: Q): Promise<GmailLink | null> {
  const r = (await q.query<{ value: { email: string; at: string } }>("select value from settings where key = $1", [KEY])).rows[0];
  return r ? { email: r.value.email, at: r.value.at } : null;
}
async function refreshToken(q: Q, c: Config): Promise<string | null> {
  const r = (await q.query<{ value: { token: { iv: string; data: string; tag: string } } }>("select value from settings where key = $1", [KEY])).rows[0];
  return r ? unlock(c, r.value.token) : null;
}

const redirectUri = (c: Config) => `${c.PUBLIC_URL.replace(/\/$/, "")}/api/admin/gmail/callback`;

/**
 * A state for the consent round trip: who asked, when, and a one-time value, signed, so the callback is the same
 * admin's, minutes later, and only once (pendingConsent keeps the one-time value until the callback spends it).
 */
export function consentState(c: Config, user: string, at = Date.now(), nonce = randomBytes(12).toString("base64url")) {
  const body = `${user}.${at}.${nonce}`;
  return `${body}.${createHmac("sha256", c.APP_SECRET).update(`gmail|${body}`).digest("base64url")}`;
}
export function stateOk(c: Config, state: string, user: string, now = Date.now()) {
  const [u, at, nonce, sig] = state.split(".");
  if (!u || !at || !nonce || !sig || u !== user || now - Number(at) > 15 * 60_000) return false;
  const want = Buffer.from(consentState(c, u, Number(at), nonce).split(".")[3]), got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
/** A consent round trip started by this admin: its state, the one-time value kept until the callback spends it. */
export async function pendingConsent(pool: Pool, c: Config, user: string) {
  const state = consentState(c, user);
  const nonce = state.split(".")[2];
  await pool.query("insert into settings (key, value, updated_at) values ('gmail_pending', $1, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [{ nonce, person: user }]);
  return state;
}
/** Spend the one-time value of a state: true once, for the round trip that was started last. */
export async function spendConsent(pool: Pool, state: string, user: string) {
  const nonce = state.split(".")[2] ?? "";
  return !!(await pool.query("delete from settings where key = 'gmail_pending' and value->>'nonce' = $1 and value->>'person' = $2 returning 1", [nonce, user])).rowCount;
}

/** Google's consent page: offline access (a refresh token), asked every time so one comes back. */
export function consentUrl(c: Config, state: string) {
  const p = new URLSearchParams({ client_id: c.GMAIL_CLIENT_ID ?? "", redirect_uri: redirectUri(c), response_type: "code", scope: SCOPES.join(" "), access_type: "offline", prompt: "consent", state });
  return `${c.GOOGLE_AUTH_BASE.replace(/\/$/, "")}/o/oauth2/v2/auth?${p}`;
}

/** The code from the consent page, for the account's refresh token; kept encrypted with the address it is for. */
export async function connectGmail(q: Q, c: Config, code: string, by = ""): Promise<GmailLink & { proposed?: true }> {
  const r = await fetch(`${c.GOOGLE_TOKEN_BASE.replace(/\/$/, "")}/token`, {
    method: "POST", signal: AbortSignal.timeout(20_000), headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: c.GMAIL_CLIENT_ID ?? "", client_secret: c.GMAIL_CLIENT_SECRET ?? "", redirect_uri: redirectUri(c), grant_type: "authorization_code" }),
  });
  const t = await r.json() as { refresh_token?: string; id_token?: string; error?: string; error_description?: string };
  if (!r.ok || !t.refresh_token || !t.id_token) throw new Error(`Google refused the connection: ${t.error_description ?? t.error ?? r.status}`);
  // the token came straight from Google's token endpoint over TLS: its address is the account's
  const email = String((JSON.parse(Buffer.from(t.id_token.split(".")[1], "base64url").toString("utf8")) as { email?: string }).email ?? "");
  if (!email) throw new Error("Google didn't say which account it was");
  const at = new Date().toISOString();
  // another account than the one Sila sends from: kept, encrypted, until a second admin of Sila approves it (QA SEC-12:
  // one admin alone could have Sila's e-mail, its sign-in links among it, sent from a mailbox of theirs)
  const now = await gmailLink(q);
  if (now && now.email.toLowerCase() !== email.toLowerCase()) {
    await q.query("insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [PROPOSED, { email, at, by, token: lock(c, t.refresh_token) }]);
    return { email, at, proposed: true };
  }
  await q.query("insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [KEY, { email, at, token: lock(c, t.refresh_token) }]);
  access = null;
  // e-mail that gave up earlier stays given up: connecting an account sends only what is still fresh (outbox.ts)
  return { email, at };
}

/** The account another admin connected to send from instead, waiting for approval; null when none waits. */
export async function gmailProposed(q: Q): Promise<{ email: string; at: string; by: string } | null> {
  const r = (await q.query<{ value: { email: string; at: string; by: string } }>("select value from settings where key = $1", [PROPOSED])).rows[0];
  return r ? { email: r.value.email, at: r.value.at, by: r.value.by } : null;
}

/** A second admin of Sila approves the account another connected: Sila sends from it from now on. */
export async function approveGmail(q: Q, _c: Config, by: string): Promise<GmailLink> {
  const r = (await q.query<{ value: { email: string; at: string; by: string; token: unknown } }>("select value from settings where key = $1", [PROPOSED])).rows[0];
  if (!r) throw new HttpError(404, "nothing_proposed", "No other account waits for approval");
  if (!r.value.by || r.value.by === by) throw new HttpError(403, "second_admin_needed", "Another admin of Sila approves it, not the one who connected it");
  await q.query("insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [KEY, { email: r.value.email, at: new Date().toISOString(), token: r.value.token }]);
  await q.query("delete from settings where key = $1", [PROPOSED]);
  access = null;
  return { email: r.value.email, at: r.value.at };
}

let access: { token: string; until: number } | null = null;
async function accessToken(c: Config, refresh: string) {
  if (access && access.until > Date.now() + 60_000) return access.token;
  const r = await fetch(`${c.GOOGLE_TOKEN_BASE.replace(/\/$/, "")}/token`, {
    method: "POST", signal: AbortSignal.timeout(20_000), headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.GMAIL_CLIENT_ID ?? "", client_secret: c.GMAIL_CLIENT_SECRET ?? "", refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const t = await r.json() as { access_token?: string; expires_in?: number; error?: string };
  if (!r.ok || !t.access_token) throw new Error(`Google refused Sila's mailbox: ${t.error ?? r.status}`);
  access = { token: t.access_token, until: Date.now() + (t.expires_in ?? 3600) * 1000 };
  return access.token;
}

/**
 * One message out through the connected account. A refusal is thrown, and the outbox tries again later; no answer once
 * the request went out is MaybeSent (once.ts), and the message isn't sent again.
 */
export function gmailSender(q: Q, c: Config, name: string) {
  return async (m: Out) => {
    const [link, refresh] = [await gmailLink(q), await refreshToken(q, c)];
    if (!link || !refresh) throw new Error("No Gmail account is connected yet: Sila's admin connects one on the admin home page (E-mail)");
    const raw = await new MailComposer({ from: { name, address: link.email }, to: m.to, ...(c.MAIL_REPLY_TO ? { replyTo: c.MAIL_REPLY_TO } : {}), subject: m.subject, text: m.text, html: m.html,
      // (a shipment's step: in its conversation, outbox.ts threadOf)
      ...(m.thread ? { inReplyTo: m.thread, references: [m.thread] } : {}) }).compile().build();
    const token = await accessToken(c, refresh);
    const r = await sendOnce(`${c.GMAIL_API_BASE.replace(/\/$/, "")}/gmail/v1/users/me/messages/send`, {
      method: "POST", signal: AbortSignal.timeout(30_000),
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ raw: raw.toString("base64url") }),
    });
    if (r.status === 401) access = null;
    if (!r.ok) {
      const said = (await r.text()).slice(0, 300);
      // its sending limit (429; or 403 for a rate or daily limit): held until the time it names, no try spent
      if (r.status === 429 || (r.status === 403 && /rateLimitExceeded|dailyLimitExceeded|quotaExceeded/.test(said))) throw new Later(`Gmail answered ${r.status}: ${said}`, laterUntil(r, said));
      throw new Error(`Gmail answered ${r.status}: ${said}`);
    }
  };
}
