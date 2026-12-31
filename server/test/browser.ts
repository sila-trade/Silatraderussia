import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { isSigned } from "../src/core/registry";
import { codeOf } from "./totp";

// A browser for the server tests: Sila's cookies (the session and a sign-in's flow cookie) and the CSRF token from /me,
// and Keycloak's own cookies, signing in on Keycloak's form the way a person does (docs/adr/0015). A consequential act
// is signed by signing in again on that form (or with a typed name on a request link).

const PUBLIC = process.env.PUBLIC_URL ?? "http://localhost:8080";
const ent = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, "\"");

/** Keycloak's message on a page it shows again (a wrong password, a locked account, a refused new password). */
export const kcError = (html: string) =>
  ent((html.match(/id="input-error[^"]*"[^>]*>\s*([^<]+?)\s*</) ?? html.match(/class="[^"]*(?:kc-feedback-text|pf-v5-c-alert__title)[^"]*"[^>]*>\s*(?:<[^>]+>\s*)*([^<]+?)\s*</) ?? [])[1] ?? "");

type Form = { id: string; action: string };
const formsOf = (html: string): Form[] => [...html.matchAll(/<form\b[^>]*>/g)].map((m) => ({ id: m[0].match(/\bid="([^"]+)"/)?.[1] ?? "", action: ent(m[0].match(/\baction="([^"]+)"/)?.[1] ?? "") }));

export type SignedIn = { ok: boolean; location?: string; error?: string; page?: string };

/**
 * `code`: the latest code Sila e-mailed for a signature (a party on a link signs with it), read from the outbox the
 * test's database holds.
 */
export function browsers(app: () => FastifyInstance, defaults: { password: string; code?: () => Promise<string | undefined> }) {
  return class Browser {
    jar = new Map<string, string>();
    kc = new Map<string, string>();
    csrf = "";
    link = "";
    ip = "";
    user = "";
    password = defaults.password;
    /** the authenticator code Keycloak asks for, when the person has one */
    otp?: () => string;
    /** set up an authenticator when Keycloak asks for one (the secret it shows is kept for the codes after) */
    enrol = false;

    get cookie() { return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "); }
    set cookie(v: string) { this.jar.clear(); if (v) for (const kv of v.split("; ")) { const i = kv.indexOf("="); this.jar.set(kv.slice(0, i), kv.slice(i + 1)); } }

    private keep(jar: Map<string, string>, set: string[]) {
      for (const c of set) {
        const [kv, ...attrs] = c.split(";");
        const i = kv.indexOf("=");
        const k = kv.slice(0, i).trim(), v = kv.slice(i + 1);
        if (!v || attrs.some((a) => /max-age=0\b/i.test(a.trim()) || /expires=Thu, 01 Jan 1970/i.test(a.trim()))) jar.delete(k);
        else jar.set(k, v);
      }
    }

    async call(method: "GET" | "POST", url: string, payload?: unknown, headers: Record<string, string> = {}): Promise<LightMyRequestResponse> {
      const res = await app().inject({
        method, url, payload: payload as never, ...(this.ip ? { remoteAddress: this.ip } : {}),
        headers: { ...(this.jar.size ? { cookie: this.cookie } : {}), ...(this.csrf && method === "POST" ? { "x-sila-csrf": this.csrf } : {}), ...(this.link ? { "x-sila-link": this.link } : {}), ...headers },
      });
      this.keep(this.jar, [res.headers["set-cookie"]].flat().filter(Boolean) as string[]);
      return res;
    }
    async me() { const r = await this.call("GET", "/api/auth/me"); if (r.statusCode === 200) this.csrf = r.json().csrf; return r; }

    private async kcFetch(url: string, init: RequestInit = {}) {
      const res = await fetch(url, { ...init, redirect: "manual", headers: { ...(init.headers as Record<string, string>), ...(this.kc.size ? { cookie: [...this.kc].map(([k, v]) => `${k}=${v}`).join("; ") } : {}) } });
      this.keep(this.kc, res.headers.getSetCookie());
      return res;
    }

    /** From Sila's redirect to Keycloak, through its forms, back to Sila's callback. */
    async throughKeycloak(url: string | undefined, creds: { username: string; password: string; newPassword?: string }): Promise<SignedIn> {
      if (!url) return { ok: false, error: "no redirect to Keycloak" };
      // Sila answered without sending the browser to Keycloak at all
      if (url.startsWith("/")) return { ok: false, location: url, error: decodeURIComponent(url.match(/[?&]error=([^&]+)/)?.[1] ?? "not sent to Keycloak") };
      let res = await this.kcFetch(url);
      let tried = false, coded = false;
      for (let i = 0; i < 8; i++) {
        if (res.status >= 300 && res.status < 400) {
          const to = res.headers.get("location") ?? "";
          if (to.startsWith(PUBLIC)) {
            const back = await this.call("GET", to.slice(PUBLIC.length));
            const location = back.headers.location as string | undefined;
            const err = location?.match(/[?&]error=([^&]+)/)?.[1];
            return { ok: back.statusCode === 302 && !err, location, ...(err ? { error: decodeURIComponent(err) } : {}) };
          }
          res = await this.kcFetch(new URL(to, url).toString());
          continue;
        }
        const html = await res.text();
        const forms = formsOf(html);
        const login = forms.find((f) => f.id === "kc-form-login"), otp = forms.find((f) => f.id === "kc-otp-login-form"), update = forms.find((f) => f.id === "kc-passwd-update-form");
        const setup = forms.find((f) => f.id === "kc-totp-settings-form");
        let body: Record<string, string>;
        if (login) {
          if (tried) return { ok: false, error: kcError(html), page: html };
          tried = true;
          body = { username: creds.username, password: creds.password, credentialId: "" };
        } else if (otp) {
          if (!this.otp) return { ok: false, error: "otp", page: html };
          if (coded) return { ok: false, error: kcError(html) || "wrong code", page: html };
          coded = true;
          body = { otp: this.otp() };
        } else if (setup && this.enrol) {
          // Keycloak's set-up page carries the new secret: an authenticator app reads it from the QR code
          const secret = ent(html.match(/name="totpSecret"[^>]*value="([^"]+)"/)?.[1] ?? html.match(/value="([^"]+)"[^>]*name="totpSecret"/)?.[1] ?? "");
          this.otp = () => codeOf(Buffer.from(secret, "utf8"));
          this.enrol = false;
          body = { totpSecret: secret, totp: this.otp(), userLabel: "Phone" };
        } else if (update && creds.newPassword) {
          body = { "password-new": creds.newPassword, "password-confirm": creds.newPassword };
        } else if (/name="generatedRecoveryAuthnCodes"/.test(html)) {
          // the recovery codes Keycloak made, kept as shown: its hidden fields sent back with the box ticked
          body = { ...Object.fromEntries([...html.matchAll(/<input type="hidden"[^>]*name="([^"]+)"[^>]*value="([^"]*)"/g)].map((m) => [m[1], ent(m[2])])), kcRecoveryCodesConfirmationCheck: "on" };
          res = await this.kcFetch(forms.find((f) => /execution=CONFIGURE_RECOVERY_AUTHN_CODES/.test(f.action))!.action, { method: "POST", body: new URLSearchParams(body), headers: { "content-type": "application/x-www-form-urlencoded" } });
          continue;
        } else if (/id="kc-accept"/.test(html) && forms.some((f) => /execution=delete_credential/.test(f.action))) {
          // taking one of the person's own credentials away: Keycloak asks to confirm
          res = await this.kcFetch(forms.find((f) => /execution=delete_credential/.test(f.action))!.action, { method: "POST", body: new URLSearchParams({ accept: "" }), headers: { "content-type": "application/x-www-form-urlencoded" } });
          continue;
        } else {
          return { ok: false, error: kcError(html) || `keycloak page: ${forms.map((f) => f.id).join(", ") || res.status}`, page: html };
        }
        const action = (login ?? otp ?? (setup && body.totpSecret ? setup : undefined) ?? update)!.action;
        res = await this.kcFetch(action, { method: "POST", body: new URLSearchParams(body), headers: { "content-type": "application/x-www-form-urlencoded" } });
      }
      return { ok: false, error: "too many Keycloak pages" };
    }

    /** Sign in at Keycloak, as a person does: Sila's start, Keycloak's form, the callback; then /me. */
    async login(user: string, password = defaults.password): Promise<SignedIn> {
      this.user = user; this.password = password;
      const start = await this.call("GET", `/api/auth/oidc/start?hint=${encodeURIComponent(user)}`);
      const r = await this.throughKeycloak(start.headers.location as string | undefined, { username: user, password });
      if (r.ok) await this.me();
      return r;
    }

    /** Sign a statement by signing in again on Keycloak's form; then Sila is told it is done. */
    async signIdp(id: string, password = this.password) {
      const start = await this.call("GET", `/api/sign/idp/start?id=${encodeURIComponent(id)}`);
      const r = await this.throughKeycloak(start.headers.location as string | undefined, { username: this.user, password });
      const done = r.location?.match(/[?&]signed=([^&]+)/)?.[1];
      return { ...r, ok: !!done, signed: done ? decodeURIComponent(done) : undefined };
    }

    /** Start signing a statement for one act: the signed command and the arguments it will be sent with. */
    async begin(title: string, fields: { label: string; value: string }[] = [{ label: "Details", value: title }], act: { name: string; args: unknown[] } = { name: "addDocument", args: [] }) {
      return (await this.call("POST", "/api/sign/begin", { title, fields, act })).json() as { id: string; digest: string; methods: string[]; idp?: string; to?: string; error?: string; confirmed?: { at: string; until: string }; name?: string; signatories?: string[] };
    }
    async finish(id: string, proof: unknown) { return this.call("POST", "/api/sign/finish", { id, proof }); }

    /** A command; a consequential one is signed first, as the screen's signing step does. */
    async cmd(name: string, args: unknown[], key = `k-${Math.random().toString(36).slice(2)}`) {
      let signature: string | undefined;
      if (isSigned(name)) {
        const begun = await this.call("POST", "/api/sign/begin", { title: name, fields: [{ label: "Details", value: JSON.stringify(args).slice(0, 2000) }], act: { name, args } });
        if (begun.statusCode === 200) {
          const { id, confirmed, methods } = begun.json() as { id: string; confirmed?: unknown; methods?: string[] };
          const code = this.link && methods?.includes("code") ? await defaults.code?.() : undefined;
          if (this.link) signature = (await this.finish(id, code ? { method: "code", name: "Chen Wei", code } : { method: "name", name: "Chen Wei" })).json().signature;
          // signed in again a little while ago in this session: the statement signs on that
          else if (confirmed || (await this.signIdp(id)).ok) signature = (await this.finish(id, { method: "idp" })).json().signature;
        }
      }
      const r = await this.call("POST", `/api/commands/${name}`, { args, key, ...(signature ? { signature } : {}) });
      // on a link, an act that speaks for the company asks for the e-mailed code once (policy.ts LINK_SPEAKS), as the screen does
      if (r.statusCode === 428 && this.link && (r.json() as { error?: string }).error === "link_code_needed") {
        const begun = await this.call("POST", "/api/sign/begin", { title: name, fields: [{ label: "Details", value: JSON.stringify(args).slice(0, 2000) }], act: { name, args } });
        const { id, methods } = begun.json() as { id: string; methods?: string[] };
        const code = methods?.includes("code") ? await defaults.code?.() : undefined;
        await this.finish(id, code ? { method: "code", name: "Chen Wei", code } : { method: "name", name: "Chen Wei" });
        return this.call("POST", `/api/commands/${name}`, { args, key });
      }
      return r;
    }
  };
}
