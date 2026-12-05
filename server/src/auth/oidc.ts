import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, type JWTPayload, jwtVerify } from "jose";
import type { Config } from "../config";

// Sign-in through Keycloak (docs/adr/0015): OpenID Connect's authorization code flow with PKCE, the app server as the
// confidential client. Discovery, the sign-in address, the code for tokens, the ID token checked against the realm's
// keys, refreshing and ending a session there, and the logout tokens Keycloak sends back.

export type Idp = {
  issuer: string;
  authorization: string;
  token: string;
  logout: string;
  jwks: ReturnType<typeof createRemoteJWKSet>;
  jwksUri: string;
  clientId: string;
  secret: string;
};

export type Tokens = { id_token: string; access_token: string; refresh_token?: string; expires_in: number; refresh_expires_in?: number };
export type IdClaims = JWTPayload & { sub: string; email?: string; email_verified?: boolean; name?: string; preferred_username?: string; auth_time?: number; nonce?: string; sid?: string; acr?: string; realm_access?: { roles?: string[] } };

const b64url = (b: Buffer) => b.toString("base64url");
export const randomValue = () => b64url(randomBytes(32));
/** PKCE: the challenge the browser carries for a verifier the server keeps (RFC 7636, S256) */
export const challengeOf = (verifier: string) => b64url(createHash("sha256").update(verifier).digest());

let cached: { key: string; idp: Idp } | null = null;

/** Keycloak isn't answering yet: asleep on a host that sleeps when idle, starting, or down. Sign-in waits for it. */
export class IdpUnavailable extends Error {}

const discoveryOf = (config: Config) => `${(config.KEYCLOAK_URL ?? "").replace(/\/$/, "")}/realms/${config.KEYCLOAK_REALM}/.well-known/openid-configuration`;

/**
 * Where a browser wakes Keycloak: its public discovery document. On a host that sleeps when idle (Render's free plan)
 * only a request from outside the host starts a sleeping service; the app's own requests get a 502 and start nothing,
 * so the browser asks, from Sila's first page and the sign-in page (web/src/lib/live/wake.ts).
 */
export const wakeUrlOf = (config: Config) =>
  `${(config.KEYCLOAK_PUBLIC_URL ?? config.KEYCLOAK_URL ?? "").replace(/\/$/, "")}/realms/${config.KEYCLOAK_REALM}/.well-known/openid-configuration`;

let woken = 0;
/**
 * Ask Keycloak for its discovery document without waiting for the answer, at most every few minutes: where Keycloak
 * runs on a host that wakes on the app's requests, a request to Sila then starts Keycloak too.
 */
export function wakeIdp(config: Config, every = 240_000) {
  if (!config.KEYCLOAK_URL || Date.now() - woken < every) return;
  woken = Date.now();
  void fetch(discoveryOf(config), { signal: AbortSignal.timeout(120_000) }).then((r) => r.body?.cancel()).catch(() => undefined);
}

/** The realm's endpoints and keys, from its discovery document; the browser is sent to the public address. */
export async function idpOf(config: Config): Promise<Idp> {
  if (!config.KEYCLOAK_URL || !config.KEYCLOAK_CLIENT_SECRET) throw new Error("Keycloak is not configured (KEYCLOAK_URL, KEYCLOAK_CLIENT_SECRET)");
  const base = `${config.KEYCLOAK_URL.replace(/\/$/, "")}/realms/${config.KEYCLOAK_REALM}`;
  const key = `${base}|${config.KEYCLOAK_CLIENT_ID}`;
  if (cached?.key === key) return cached.idp;
  // a host waking up can hold the request for a minute or more: give up sooner, and the sign-in page tries again
  const r = await fetch(discoveryOf(config), { signal: AbortSignal.timeout(15_000) }).catch((e: Error) => { throw new IdpUnavailable(`Keycloak unreachable: ${e.message}`); });
  if (r.status >= 500) throw new IdpUnavailable(`Keycloak discovery failed: ${r.status}`);
  if (!r.ok) throw new Error(`Keycloak discovery failed: ${r.status}`);
  const d = (await r.json()) as { issuer: string; authorization_endpoint: string; token_endpoint: string; end_session_endpoint: string; jwks_uri: string };
  // the browser's address for the sign-in page, where it differs from the one the server uses
  const pub = config.KEYCLOAK_PUBLIC_URL?.replace(/\/$/, "");
  const authorization = pub ? d.authorization_endpoint.replace(config.KEYCLOAK_URL.replace(/\/$/, ""), pub) : d.authorization_endpoint;
  const idp: Idp = {
    issuer: d.issuer, authorization, token: d.token_endpoint, logout: d.end_session_endpoint, jwksUri: d.jwks_uri,
    jwks: createRemoteJWKSet(new URL(d.jwks_uri)), clientId: config.KEYCLOAK_CLIENT_ID, secret: config.KEYCLOAK_CLIENT_SECRET,
  };
  cached = { key, idp };
  return idp;
}

/** Where the browser goes to sign in (or, with `prompt: "login"`, to sign in again for a signature). */
export function signInUrl(idp: Idp, o: { redirect: string; state: string; nonce: string; verifier: string; loginHint?: string; uiLocales?: string; prompt?: "login"; maxAge?: number; action?: string }) {
  const u = new URL(idp.authorization);
  const q = u.searchParams;
  q.set("client_id", idp.clientId);
  q.set("response_type", "code");
  q.set("scope", "openid email profile");
  q.set("redirect_uri", o.redirect);
  q.set("state", o.state);
  q.set("nonce", o.nonce);
  q.set("code_challenge", challengeOf(o.verifier));
  q.set("code_challenge_method", "S256");
  if (o.loginHint) q.set("login_hint", o.loginHint);
  if (o.uiLocales) q.set("ui_locales", o.uiLocales);
  if (o.prompt) q.set("prompt", o.prompt);
  if (o.maxAge !== undefined) q.set("max_age", String(o.maxAge));
  // an application-initiated action: change the password, set up the code, add a passkey
  if (o.action) q.set("kc_action", o.action);
  return u.toString();
}

async function tokenCall(idp: Idp, form: Record<string, string>): Promise<{ ok: true; tokens: Tokens } | { ok: false; status: number; error: string }> {
  const r = await fetch(idp.token, {
    method: "POST", signal: AbortSignal.timeout(10_000),
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${Buffer.from(`${encodeURIComponent(idp.clientId)}:${encodeURIComponent(idp.secret)}`).toString("base64")}` },
    body: new URLSearchParams(form),
  });
  const body = (await r.json().catch(() => ({}))) as Tokens & { error?: string };
  if (!r.ok) return { ok: false, status: r.status, error: body.error ?? `status ${r.status}` };
  return { ok: true, tokens: body };
}

/** The code the browser brought back, for the tokens. */
export async function exchange(idp: Idp, code: string, verifier: string, redirect: string) {
  const r = await tokenCall(idp, { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirect });
  if (!r.ok) throw new Error(`Keycloak refused the code: ${r.error}`);
  return r.tokens;
}

/** A fresh access token, or null when the session ended at Keycloak (signed out, disabled, expired). */
export async function refresh(idp: Idp, refreshToken: string) {
  const r = await tokenCall(idp, { grant_type: "refresh_token", refresh_token: refreshToken });
  if (r.ok) return r.tokens;
  if (r.status === 400 || r.status === 401) return null;
  throw new Error(`Keycloak refresh failed: ${r.error}`);
}

/** End the person's session at Keycloak too (back channel, with the refresh token). */
export async function endAtIdp(idp: Idp, refreshToken: string) {
  await fetch(idp.logout, {
    method: "POST", signal: AbortSignal.timeout(10_000),
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${Buffer.from(`${encodeURIComponent(idp.clientId)}:${encodeURIComponent(idp.secret)}`).toString("base64")}` },
    body: new URLSearchParams({ refresh_token: refreshToken }),
  }).catch(() => undefined);
}

/** The ID token, checked: Keycloak's signature, this realm, this client, not expired, the nonce this flow sent. */
export async function checkIdToken(idp: Idp, token: string, nonce: string): Promise<IdClaims> {
  const { payload } = await jwtVerify(token, idp.jwks, { issuer: idp.issuer, audience: idp.clientId, clockTolerance: 30 });
  const c = payload as IdClaims;
  if (!c.sub) throw new Error("ID token without a subject");
  if (c.nonce !== nonce) throw new Error("ID token for another sign-in (nonce)");
  return c;
}

/** A logout token Keycloak sends when a session ends there (OpenID Connect Back-Channel Logout 1.0). */
export async function checkLogoutToken(idp: Idp, token: string): Promise<{ sid?: string; sub?: string }> {
  const { payload } = await jwtVerify(token, idp.jwks, { issuer: idp.issuer, audience: idp.clientId, clockTolerance: 30 });
  const events = payload.events as Record<string, unknown> | undefined;
  if (!events || !("http://schemas.openid.net/event/backchannel-logout" in events)) throw new Error("not a logout token");
  if ("nonce" in payload) throw new Error("a logout token carries no nonce");
  return { sid: payload.sid as string | undefined, sub: payload.sub };
}

/** The public key an ID token was signed with, kept with a signature so it can be checked after Keycloak rotates. */
export async function signingKeyOf(idp: Idp, token: string) {
  const kid = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString()).kid as string | undefined;
  const r = await fetch(idp.jwksUri, { signal: AbortSignal.timeout(10_000) });
  const set = (await r.json()) as { keys: { kid: string }[] };
  return set.keys.find((k) => k.kid === kid) ?? null;
}
