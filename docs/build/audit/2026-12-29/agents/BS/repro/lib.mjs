// BS's stand helpers (the third audit, 29 December 2026; from the second audit's SR lib.mjs): sign in as a person through Keycloak's own form, the way a
// browser does, and call Sila's API as that seat. Not part of any suite. Runs against SR's own stand only:
//   BASE=http://localhost:8205, FIXTURE_PASSWORD (the demo people's password, from the stand's env file, never printed),
//   TEST_ROUTES_SECRET (the stand's x-sila-test).
export const BASE = process.env.BASE || "http://localhost:8205";
if (!/^http:\/\/(localhost|127\.0\.0\.1):8205$/.test(BASE)) throw new Error(`refusing ${BASE}: BS runs only against its local stand`);

/** A tiny cookie jar per host. */
export function jar() {
  const by = new Map();
  return {
    take(url, res) {
      const host = new URL(url).host;
      const m = by.get(host) ?? new Map();
      for (const c of res.headers.getSetCookie?.() ?? []) {
        const [kv] = c.split(";"); const i = kv.indexOf("=");
        const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim();
        if (/max-age=0|expires=Thu, 01 Jan 1970/i.test(c) || v === "") m.delete(k); else m.set(k, v);
      }
      by.set(host, m);
    },
    header(url) { const m = by.get(new URL(url).host); return m ? [...m].map(([k, v]) => `${k}=${v}`).join("; ") : ""; },
    get(url, k) { return by.get(new URL(url).host)?.get(k); },
  };
}

async function go(j, url, init = {}) {
  const res = await fetch(url, { ...init, redirect: "manual", headers: { ...(init.headers ?? {}), cookie: j.header(url) } });
  j.take(url, res);
  return res;
}

/** Sign in through Keycloak's own form; then choose the seat (person) when the account has several. */
export async function signIn(email, password = process.env.FIXTURE_PASSWORD, person) {
  const j = jar();
  let r = await go(j, `${BASE}/api/auth/oidc/start`);
  let loc = r.headers.get("location");
  if (r.status !== 302 || !loc) throw new Error(`start: ${r.status}`);
  r = await go(j, loc);
  const html = await r.text();
  const action = /<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, "&");
  if (!action) throw new Error(`no login form (${r.status})`);
  r = await go(j, action, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ username: email, password, credentialId: "" }) });
  loc = r.headers.get("location");
  if (r.status !== 302 || !loc) throw new Error(`keycloak refused the sign-in for ${email}: ${r.status}`);
  // follow Sila's callback, and the redirects after it, while they stay on Sila
  for (let i = 0; i < 4 && loc && loc.startsWith(BASE + "/api/"); i++) { r = await go(j, loc); loc = r.headers.get("location"); if (loc && loc.startsWith("/")) loc = BASE + loc; }
  const me = await (await go(j, `${BASE}/api/auth/me`)).json();
  if (!me.csrf) throw new Error(`no session for ${email}: ${JSON.stringify(me)}`);
  const s = session(j, me.csrf);
  if (person && me.seat !== person) {
    const x = await s.post("/api/auth/seat", { person });
    if (x.status !== 200) throw new Error(`seat ${person}: ${x.status} ${JSON.stringify(x.body)}`);
  }
  s.me = me;
  return s;
}

/** Calls as a signed-in seat (cookie and CSRF), or as a request link (x-sila-link), or as nobody. */
export function session(j, csrf, link) {
  const h = () => ({ ...(j ? { cookie: j.header(BASE) } : {}), ...(csrf ? { "x-sila-csrf": csrf } : {}), ...(link ? { "x-sila-link": link } : {}) });
  const call = async (method, path, body, extra = {}) => {
    const res = await fetch(BASE + path, { method, redirect: "manual", headers: { ...h(), ...(body !== undefined ? { "content-type": "application/json" } : {}), ...extra }, body: body !== undefined ? JSON.stringify(body) : undefined });
    if (j) j.take(BASE, res);
    const text = await res.text();
    let parsed; try { parsed = JSON.parse(text); } catch { parsed = text.slice(0, 200); }
    return { status: res.status, body: parsed, headers: res.headers };
  };
  return { get: (p, x) => call("GET", p, undefined, x), post: (p, b, x) => call("POST", p, b ?? {}, x), jar: j, csrf, link };
}

export const nobody = () => session(null, null);
export const asLink = (token) => session(null, null, token);
export const testHeaders = () => ({ "x-sila-test": process.env.TEST_ROUTES_SECRET ?? "" });

/** BS: sign a signed act as a seat, the way the signing window does (begin, then Keycloak's sign-in again), and send it. */
export async function signedCommand(s, email, name, args, password = process.env.FIXTURE_PASSWORD) {
  const b = await s.post("/api/sign/begin", { title: `BS ${name}`, fields: [], act: { name, args } });
  if (b.status !== 200) return { status: b.status, body: b.body, step: "begin" };
  const go = async (url, init = {}) => { const r = await fetch(url, { ...init, redirect: "manual", headers: { ...(init.headers ?? {}), cookie: s.jar.header(url) } }); s.jar.take(url, r); return r; };
  let r = await go(`${BASE}/api/sign/idp/start?id=${b.body.id}`);
  let loc = r.headers.get("location");
  r = await go(loc);
  const html = await r.text();
  const action = /<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, "&");
  if (!action) return { status: r.status, step: "no form" };
  r = await go(action, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ username: email, password, credentialId: "" }) });
  loc = r.headers.get("location");
  for (let i = 0; i < 5 && loc; i++) { if (loc.startsWith("/")) loc = BASE + loc; if (loc.includes("/api/sign/idp/done")) break; r = await go(loc); loc = r.headers.get("location"); }
  const signed = /signed=([0-9a-f-]{36})/.exec(loc ?? "")?.[1];
  if (!signed) return { status: 0, step: `no signature (${loc})` };
  return s.post(`/api/commands/${name}`, { args, key: `bs-${Math.random().toString(36).slice(2, 12)}`, signature: signed });
}
