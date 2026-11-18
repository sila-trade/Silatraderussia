import { createHash } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import type { Org, Person } from "@core/types";
import { keycloakOn } from "../auth/accounts";
import { open, seal, sha256hex } from "../auth/crypto";
import { kcCredentialList, kcCredentials, removeKcCredential, setKcEmail } from "../auth/kc-admin";
import { checkIdToken, checkLogoutToken, endAtIdp, exchange, IdpUnavailable, idpOf, randomValue, signInUrl, signingKeyOf, wakeUrlOf } from "../auth/oidc";
import { hit, LIMITS } from "../auth/ratelimit";
import { COOKIE, createSession, endSession, idleFor, readSession } from "../auth/sessions";
import { apiKeyAfterReauth, KEY_RETURN } from "../auth/apikeys";
import { deletionAfterReauth } from "../auth/account-deletion";
import { emailChangeAfterReauth } from "../auth/email-change";
import { invitationsFor } from "../auth/invitations";
import { peekAuthToken } from "../auth/tokens";
import type { Config } from "../config";
import { HttpError } from "../core/execute";
import { queueMail } from "../mail/outbox";
import { seatOpens, sendError, wsOfKind } from "../http/caller";

// Signing in through Keycloak (docs/adr/0015). The start sends the browser to Keycloak with a one-time flow bound to
// this browser; the callback takes the code back, checks the ID token and opens a Sila session; Keycloak's back
// channel ends it. The same callback finishes Keycloak's own steps (a new password, the authenticator code, a passkey)
// and a signature: the person signs in again for that statement (docs/adr/0011), and the ID token is the evidence.

const FLOW = "sila_oidc";
const TEN_MINUTES = 10 * 60_000;
/** where signing in again to delete the account comes back to (routes/auth.ts /api/auth/delete) */
const DELETE_RETURN = "/account/?for=delete";
type Purpose = "login" | "sign" | "action" | "reauth";
type Flow = { id: string; purpose: Purpose; nonce: string; verifier: string; return_to: string | null; signature: string | null; user_id: string | null; created_at: string; expires_at: string };

/** Only a path on this site, never somewhere else after signing in. */
export const safeReturn = (r: unknown, fallback = "/workspaces/") => (typeof r === "string" && r.length <= 512 && /^\/(?!\/)[\w\-./?=&%#]*$/.test(r) ? r : fallback);
/** What the person is told by e-mail after one of Keycloak's steps below: a new password, the authenticator code on or off. */
type Told = "password" | "code-on" | "code-off";
const isTold = (x: string | null | undefined): x is Told => x === "password" || x === "code-on" || x === "code-off";
/** Keycloak's own steps a person can start from the account page. */
const ACTIONS: Record<string, string> = { password: "UPDATE_PASSWORD", code: "CONFIGURE_TOTP", recovery: "CONFIGURE_RECOVERY_AUTHN_CODES", passkey: "webauthn-register-passwordless" };
/** The nonce that binds a re-authentication to one statement: its digest and the signature's own nonce. */
export const signingNonce = (digest: string, nonce: string) => createHash("sha256").update(`sila/sign/idp/v1:${digest}:${nonce}`).digest("base64url");

const strictKinds = (o: Org) => o.kind === "customs" || o.kind === "operator";

export function oidcRoutes(app: FastifyInstance, pool: Pool, config: Config) {
  const callback = `${config.PUBLIC_URL}/api/auth/oidc/callback`;
  const cookieOpts = { httpOnly: true, secure: config.secure, sameSite: "lax" as const, path: "/api/", maxAge: 600 };
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });
  const on = () => { if (!keycloakOn(config)) throw new HttpError(503, "sign_in_unavailable", "Keycloak is not configured"); };

  async function start(reply: FastifyReply, f: { purpose: Purpose; returnTo: string; signature?: string; userId?: string; loginHint?: string; lang?: string; prompt?: "login"; action?: string; nonce?: string; again: string; arabic: boolean }) {
    let idp;
    try { idp = await idpOf(config); } catch (e) {
      // Keycloak still waking up (or down): a page that says so and tries again by itself, not an error
      if (!(e instanceof IdpUnavailable)) throw e;
      reply.log.warn({ err: e.message }, "sign-in waiting for Keycloak");
      const wake = wakeUrlOf(config);
      return reply.code(503).header("retry-after", "5").header("cache-control", "no-store")
        .header("content-security-policy", `default-src 'none'; style-src 'unsafe-inline'; img-src ${wake ? new URL(wake).origin : "'none'"}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`)
        .type("text/html; charset=utf-8").send(startingPage(f.arabic ? "ar" : "en", f.again, wake));
    }
    const state = randomValue(), verifier = randomValue(), nonce = f.nonce ?? randomValue();
    await pool.query("delete from oidc_flows where expires_at < now()");
    await pool.query("insert into oidc_flows (id, purpose, nonce, verifier, return_to, signature, user_id, expires_at) values ($1, $2, $3, $4, $5, $6, $7, $8)",
      [sha256hex(state), f.purpose, nonce, seal(config.APP_SECRET, "oidc", verifier), f.returnTo, f.signature ?? null, f.userId ?? null, new Date(Date.now() + TEN_MINUTES).toISOString()]);
    // bound to this browser: a code brought back by another can't finish it
    reply.setCookie(`${FLOW}_${f.purpose}`, state, cookieOpts);
    return reply.redirect(signInUrl(idp, { redirect: callback, state, nonce, verifier, loginHint: f.loginHint, uiLocales: f.lang, prompt: f.prompt, maxAge: f.prompt ? 0 : undefined, action: f.action }));
  }

  const langOf = (q: { lang?: string }) => (q.lang === "ar" ? "ar" : q.lang === "en" ? "en" : undefined);
  /** the waiting page's language without ?lang: the browser's first language when it is Arabic */
  const langFrom = (req: FastifyRequest) => (/^ar\b/i.test(String(req.headers["accept-language"] ?? "")) ? "ar" : undefined);

  /** Where the browser wakes Keycloak from (wakeUrlOf): asked by Sila's pages as soon as they open. */
  route("GET", "/api/auth/oidc/wake", async (_req, reply) => {
    reply.header("cache-control", "no-store");
    return { url: keycloakOn(config) ? wakeUrlOf(config) : null };
  });

  /** Sign in: the browser goes to Keycloak and comes back with a session. */
  route("GET", "/api/auth/oidc/start", async (req, reply) => {
    on();
    // each start keeps a flow for ten minutes: a whole office signing in at once from one address stays well inside this
    if (!(await hit(pool, LIMITS.oidc(req.ip)))) throw new HttpError(429, "too_many_attempts");
    const q = req.query as { return?: string; hint?: string; lang?: string };
    return start(reply, { purpose: "login", returnTo: safeReturn(q.return), loginHint: q.hint?.slice(0, 254), lang: langOf(q), again: req.url, arabic: (langOf(q) ?? langFrom(req)) === "ar" });
  });

  /** One of Keycloak's own steps, for the signed-in person: a new password, the authenticator code, recovery codes, a passkey. */
  route("GET", "/api/auth/oidc/action", async (req, reply) => {
    on();
    const q = req.query as { do?: string; lang?: string; credential?: string };
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (!s) return reply.redirect("/login/");
    const u = (await pool.query<{ email: string; username: string | null; kc_id: string | null }>("select email, username, kc_id from users where id = $1", [s.userId])).rows[0];
    let action = ACTIONS[q.do ?? ""];
    // what the person is told by e-mail once Keycloak's step is done (the flow carries it in its `signature` slot)
    let told: Told | undefined = q.do === "password" ? "password" : q.do === "code" ? "code-on" : undefined;
    if (q.do === "remove") {
      // taking away one of the person's own passkeys or their authenticator: Keycloak asks them to confirm
      const theirs = u?.kc_id ? await kcCredentialList(config, u.kc_id) : [];
      const c = theirs.find((x) => x.id === q.credential && (x.type === "webauthn-passwordless" || x.type === "otp"));
      if (!c) throw new HttpError(404, "not_found");
      action = `delete_credential:${c.id}`;
      if (c.type === "otp") told = "code-off";
    }
    if (!action) throw new HttpError(422, "invalid", "do: password, code, recovery, passkey or remove");
    return start(reply, { purpose: "action", returnTo: "/account/", userId: s.userId, loginHint: u?.username ?? u?.email, lang: langOf(q), action, signature: told, again: req.url, arabic: (langOf(q) ?? langFrom(req)) === "ar" });
  });

  /**
   * Sign in again before the sign-in address changes (routes/auth.ts /api/auth/email): the new address waits in a
   * ten-minute token this flow carries (in its `signature` slot), for this person and this session only.
   */
  route("GET", "/api/auth/oidc/reauth", async (req, reply) => {
    on();
    const q = req.query as { t?: string; lang?: string; for?: string };
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (!s) return reply.redirect("/login/");
    // a new address, a new API key or deleting the account (routes/auth.ts): the same step, then each its own way
    const forKey = q.for === "key", forDelete = q.for === "delete";
    const t = await peekAuthToken(pool, forKey ? "apikey-pending" : forDelete ? "delete-pending" : "email-pending", q.t ?? "");
    if (!t || t.user_id !== s.userId || t.data?.session !== s.id) return reply.redirect(forKey ? "/account/?apikey=expired" : forDelete ? "/account/?delete=expired" : "/account/?email=expired");
    const u = (await pool.query<{ email: string; username: string | null }>("select email, username from users where id = $1", [s.userId])).rows[0];
    return start(reply, { purpose: "reauth", returnTo: forKey ? KEY_RETURN : forDelete ? DELETE_RETURN : "/account/", signature: q.t, userId: s.userId, loginHint: u?.username ?? u?.email, lang: langOf(q), prompt: "login", again: req.url, arabic: (langOf(q) ?? langFrom(req)) === "ar" });
  });

  route("GET", "/api/auth/oidc/callback", async (req, reply) => {
    on();
    const q = req.query as { code?: string; state?: string; error?: string; kc_action_status?: string };
    const state = q.state ?? "";
    const { rows } = await pool.query<Flow>("delete from oidc_flows where id = $1 returning *", [sha256hex(state)]);
    const flow = rows[0];
    if (!flow || Date.parse(flow.expires_at) < Date.now() || req.cookies[`${FLOW}_${flow.purpose}`] !== state) return reply.redirect("/login/?error=sign_in_expired");
    reply.clearCookie(`${FLOW}_${flow.purpose}`, { path: "/api/" });
    const done = (path: string, extra: string) => `${path}${path.includes("?") ? "&" : "?"}${extra}`;
    if (q.error || !q.code) {
      if (flow.purpose === "sign") return reply.redirect(`/api/sign/idp/done?error=${SIGN_ERRORS.has(q.error ?? "") ? q.error : "cancelled"}`);
      if (flow.purpose === "action") return reply.redirect(flow.return_to ?? "/account/");
      if (flow.purpose === "reauth") return reply.redirect(flow.return_to === KEY_RETURN ? "/account/?apikey=cancelled" : flow.return_to === DELETE_RETURN ? "/account/?delete=cancelled" : "/account/?email=cancelled");
      return reply.redirect(`/login/?error=${encodeURIComponent(q.error ?? "cancelled")}`);
    }
    const idp = await idpOf(config);
    const tokens = await exchange(idp, q.code, open(config.APP_SECRET, "oidc", flow.verifier), callback);
    const claims = await checkIdToken(idp, tokens.id_token, flow.nonce);
    const user = (await pool.query<{ id: string; email: string; disabled_at: string | null; email_verified_at: string | null }>("select id, email, disabled_at, email_verified_at from users where kc_id = $1", [claims.sub])).rows[0];
    // a person's address is Sila's to confirm (routes/auth.ts): one changed at Keycloak alone goes back to Sila's
    const kcEmail = typeof claims.email === "string" ? claims.email.toLowerCase() : undefined;
    if (user && kcEmail && kcEmail !== user.email.toLowerCase()) await setKcEmail(config, claims.sub, user.email).catch((e) => req.log.warn({ err: (e as Error).message }, "keycloak e-mail not put back"));

    if (flow.purpose === "sign") {
      // the person signed in again, for this statement, just now (docs/adr/0011, 0015). It is the same Keycloak session
      // as their sign-in to Sila, so it stays open
      const fresh = typeof claims.auth_time === "number" && claims.auth_time * 1000 >= Date.parse(flow.created_at) - 5_000;
      if (!user || !fresh || flow.user_id !== user.id || !flow.signature) return reply.redirect("/api/sign/idp/done?error=not_this_person");
      const key = await signingKeyOf(idp, tokens.id_token);
      const r = await pool.query("update signatures set state = 'signed', method = 'idp', signed_at = now(), evidence = $2 where id = $1 and state = 'pending' and user_id = $3",
        [flow.signature, { idToken: tokens.id_token, key, issuer: idp.issuer, authTime: claims.auth_time, acr: claims.acr ?? null }, user.id]);
      return reply.redirect(r.rowCount ? `/api/sign/idp/done?signed=${encodeURIComponent(flow.signature)}` : "/api/sign/idp/done?error=already_used");
    }
    if (flow.purpose === "reauth") {
      // the person signed in again just now, as themselves: the address they gave gets its link, or their key is made
      const fresh = typeof claims.auth_time === "number" && claims.auth_time * 1000 >= Date.parse(flow.created_at) - 5_000;
      const forKey = flow.return_to === KEY_RETURN, forDelete = flow.return_to === DELETE_RETURN;
      if (!user || !fresh || flow.user_id !== user.id || !flow.signature) return reply.redirect(forKey ? "/account/?apikey=not_this_person" : forDelete ? "/account/?delete=not_this_person" : "/account/?email=not_this_person");
      if (forKey) return reply.redirect(`/account/?apikey=${encodeURIComponent((await apiKeyAfterReauth(pool, user.id, flow.signature)) ?? "expired")}`);
      if (forDelete) return reply.redirect(`/account/?delete=${encodeURIComponent((await deletionAfterReauth(pool, user.id, flow.signature)) ?? "expired")}`);
      return reply.redirect(`/account/?email=${await emailChangeAfterReauth(pool, config, user.id, flow.signature)}`);
    }
    if (!user || user.disabled_at || !user.email_verified_at) {
      if (tokens.refresh_token) await endAtIdp(idp, tokens.refresh_token);
      // Sila confirms an address with its own e-mail before anyone works from it
      return reply.redirect(user && !user.disabled_at ? "/login/?error=email_not_verified" : "/login/?error=no_account");
    }
    const has = await kcCredentials(config, claims.sub).catch(() => [] as string[]);
    const mfaOn = has.includes("otp") || has.includes("webauthn-passwordless");
    await pool.query("update users set mfa_on = $2, last_login_at = now() where id = $1", [user.id, mfaOn]);
    const seats = (await pool.query<{ person: Person; org: Org }>("select p.data as person, o.data as org from people p join orgs o on o.id = p.org where p.user_id = $1 and not p.\"left\"", [user.id])).rows.filter((x) => seatOpens(x.org));
    const strict = seats.some((s) => strictKinds(s.org));

    if (flow.purpose === "action") {
      // Keycloak's step is done, in the same Keycloak session: Sila's goes on as it was. A new password, or the
      // authenticator turned on or off, is told to the person by e-mail (as a reset is, routes/auth.ts); a new password
      // also ends their other sessions, as the e-mail says
      if (q.kc_action_status === "success" && user && flow.user_id === user.id && isTold(flow.signature)) {
        const lang = (await pool.query<{ lang: string }>("select lang from users where id = $1", [user.id])).rows[0]?.lang === "ar" ? "ar" : "en";
        if (flow.signature === "password") {
          const here = await readSession(pool, req.cookies[COOKIE]);
          await pool.query("delete from sessions where user_id = $1 and id <> $2", [user.id, here?.id ?? ""]);
          await queueMail(pool, user.email, "passwordChanged", {}, lang);
        } else {
          // the last authenticator taken away, its recovery codes go with it: left behind, Keycloak would ask for one at
          // every sign-in, and the account page no longer offers them (found by hand, 7 November)
          if (flow.signature === "code-off") {
            const left = await kcCredentialList(config, claims.sub).catch(() => null);
            if (left && !left.some((c) => c.type === "otp")) {
              for (const c of left.filter((x) => x.type === "recovery-authn-codes")) await removeKcCredential(config, claims.sub, c.id).catch((e) => req.log.warn({ err: (e as Error).message }, "recovery codes not removed"));
            }
          }
          await queueMail(pool, user.email, "mfaChanged", { on: flow.signature === "code-on" }, lang);
        }
      }
      return reply.redirect(done(flow.return_to ?? "/account/", q.kc_action_status === "success" ? "done=1" : "done=0"));
    }
    // customs and Sila's staff time out after 30 idle minutes: a Keycloak session older than that doesn't sign them back
    // in by itself; they sign in again (max_age=0 gives a fresh sign-in time, so this can't loop)
    if (flow.purpose === "login" && strict) {
      const recent = typeof claims.auth_time === "number" && Date.now() - claims.auth_time * 1000 <= idleFor(true) * 1000;
      if (!recent) {
        if (tokens.refresh_token) await endAtIdp(idp, tokens.refresh_token).catch(() => undefined);
        return start(reply, { purpose: "login", returnTo: flow.return_to ?? "/workspaces/", prompt: "login", again: "/api/auth/oidc/start", arabic: false });
      }
    }

    // the authenticator code is each person's to turn on (the account page): Keycloak asks for it from everyone who has
    // one (realm-sila.json), and nobody is made to set one up
    const old = await readSession(pool, req.cookies[COOKIE]);
    if (old) await endSession(pool, old.id);
    const seat = seats.length === 1 ? seats[0].person.id : null;
    const s = await createSession(pool, user.id, { mfaDone: true, ip: req.ip, userAgent: req.headers["user-agent"], person: seat, strict });
    await pool.query("update sessions set kc_sid = $2, kc_refresh = $3, kc_checked_at = now() where id = $1", [s.id, claims.sid ?? null, tokens.refresh_token ? seal(config.APP_SECRET, "kc-refresh", tokens.refresh_token) : null]);
    reply.setCookie(COOKIE, s.token, { httpOnly: true, secure: config.secure, sameSite: "lax", path: "/", maxAge: 12 * 3600 });
    // one company: straight into its workspace; more, or an invitation waiting to be taken: the chooser
    const waiting = (await invitationsFor(pool, user.email)).some((x) => seatOpens(x.org));
    const home = seats.length === 1 && !waiting ? `/${wsOfKind(seats[0].org.kind) === "admin" ? "admin" : wsOfKind(seats[0].org.kind)}/` : "/workspaces/";
    return reply.redirect(!flow.return_to || flow.return_to === "/workspaces/" ? home : flow.return_to);
  });

  /** Keycloak ends a session (signed out there, the person disabled, the session expired): Sila's ends with it. */
  route("POST", "/api/auth/oidc/backchannel-logout", async (req, reply) => {
    on();
    const raw = req.body as string | Record<string, string> | undefined;
    const token = typeof raw === "string" ? new URLSearchParams(raw).get("logout_token") : raw?.logout_token;
    if (!token) throw new HttpError(400, "invalid_request");
    const t = await checkLogoutToken(await idpOf(config), token).catch(() => { throw new HttpError(400, "invalid_request"); });
    if (t.sid) await pool.query("delete from sessions where kc_sid = $1", [t.sid]);
    else if (t.sub) await pool.query("delete from sessions where user_id = (select id from users where kc_id = $1)", [t.sub]);
    reply.header("cache-control", "no-store");
    return {};
  });

  /** Sign a statement by signing in again (opened in a window of its own by the signing step). */
  route("GET", "/api/sign/idp/start", async (req, reply) => {
    on();
    const q = req.query as { id?: string; lang?: string };
    const s = await readSession(pool, req.cookies[COOKIE]);
    if (!s) return reply.redirect("/api/sign/idp/done?error=signed_out");
    const sig = (await pool.query<{ id: string; digest: string; nonce: string; state: string; created_at: string }>(
      "select id, digest, nonce, state, created_at from signatures where id = $1 and user_id = $2 and session_id = $3", [q.id ?? "", s.userId, s.id])).rows[0];
    if (!sig || sig.state !== "pending" || Date.now() - Date.parse(sig.created_at) > TEN_MINUTES) return reply.redirect("/api/sign/idp/done?error=no_signature");
    const u = (await pool.query<{ email: string; username: string | null }>("select email, username from users where id = $1", [s.userId])).rows[0];
    return start(reply, { purpose: "sign", returnTo: "/", signature: sig.id, userId: s.userId, loginHint: u?.username ?? u?.email, lang: langOf(q), prompt: "login", nonce: signingNonce(sig.digest, sig.nonce), again: req.url, arabic: (langOf(q) ?? langFrom(req)) === "ar" });
  });

  /**
   * The signing window's last page: it tells the page that opened it, and closes. It carries only a signature's id or
   * one of the codes Sila's own redirects use, never text from the address, and its one script is fixed and pinned by
   * its hash: the message goes in an attribute, escaped.
   */
  route("GET", "/api/sign/idp/done", async (req, reply) => {
    const q = req.query as { signed?: string; error?: string };
    const id = typeof q.signed === "string" && UUID.test(q.signed) ? q.signed : null;
    const msg = JSON.stringify({ sila: "signature", ...(id ? { id } : { error: SIGN_ERRORS.has(q.error ?? "") ? q.error : "cancelled" }), origin: new URL(config.PUBLIC_URL).origin });
    // it comes back from Keycloak's origin to tell the page that opened it: an opener policy here would cut it off
    reply.header("content-type", "text/html; charset=utf-8").header("cache-control", "no-store").header("cross-origin-opener-policy", "unsafe-none")
      .header("content-security-policy", `default-src 'none'; script-src '${DONE_HASH}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    return `<!doctype html><meta charset="utf-8"><title>Sila</title><body data-msg="${esc(msg)}" style="font-family:system-ui;background:#eef3fa;color:#0a1a33"><script>${DONE_SCRIPT}</script><p style="margin:40px;text-align:center">${id ? "Signed. You can close this window." : "Not signed. You can close this window."}</p></body>`;
  });
}

const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** What the signing window may report besides a signature: the codes Sila's own redirects use (web: sign-drawer.tsx). */
const SIGN_ERRORS = new Set(["cancelled", "not_this_person", "already_used", "signed_out", "no_signature"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The signing window's one script, the same on every page, so its hash pins it */
const DONE_SCRIPT = "try{var m=JSON.parse(document.body.getAttribute('data-msg'));var o=m.origin;delete m.origin;if(window.opener)window.opener.postMessage(m,o)}catch(e){}window.close();";
const DONE_HASH = `sha256-${createHash("sha256").update(DONE_SCRIPT).digest("base64")}`;

/**
 * While Keycloak starts: a plain page in Sila's light look that says so and loads the same sign-in address again every
 * few seconds, so the person carries on to Keycloak as soon as it answers. The browser asks Keycloak itself too (the
 * hidden image): on a host that sleeps when idle, that is the request that starts it (wakeUrlOf).
 */
export function startingPage(lang: "en" | "ar", again: string, wake?: string) {
  const ar = lang === "ar";
  const t = ar
    ? { title: "تسجيل الدخول إلى صلة", head: "تسجيل الدخول قيد البدء", body: "تتابع هذه الصفحة تلقائياً خلال ثوانٍ، ولا حاجة إلى فعل أي شيء.", back: "العودة إلى صلة", busy: "جارٍ الانتظار" }
    : { title: "Signing in to Sila", head: "Sign-in is starting", body: "This page carries on by itself in a few seconds; there is nothing you need to do.", back: "Back to Sila", busy: "Waiting" };
  return `<!doctype html><html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="5;url=${esc(again)}"><title>${t.title}</title>
<style>:root{color-scheme:light}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f9fc;color:#0f172a;font-family:Inter,"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",sans-serif}
main{box-sizing:border-box;width:calc(100% - 32px);max-width:28rem;padding:32px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 8px 30px rgb(15 23 42/.06)}
.wait{width:20px;height:20px;border:2px solid #dbe4ef;border-top-color:#1e4f8a;border-radius:50%;animation:turn 1s linear infinite}@keyframes turn{to{transform:rotate(360deg)}}
h1{margin:20px 0 8px;font-size:20px;font-weight:600}p{margin:0;font-size:15px;line-height:1.6;color:#475569}a{display:inline-block;margin-top:20px;font-size:14px;font-weight:500;color:#1e4f8a}</style></head>
<body><main><div class="wait" role="status" aria-label="${t.busy}"></div><h1>${t.head}</h1><p>${t.body}</p><a href="/">${t.back}</a></main>${wake ? `<img src="${esc(wake)}" alt="" hidden referrerpolicy="no-referrer">` : ""}</body></html>`;
}
