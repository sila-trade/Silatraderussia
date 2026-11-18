// Sets the public site's response headers on Render from site-headers.json (the whole list: Render's PUT replaces what
// was there), then reads them back. RENDER_API_KEY in the environment; the service is found by its name.
// RENDER_API_KEY=… node infra/render/apply-site-headers.mjs [--dry-run]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const conf = JSON.parse(fs.readFileSync(path.join(here, "site-headers.json"), "utf8"));
const key = process.env.RENDER_API_KEY;
if (!key) { console.error("RENDER_API_KEY is not set"); process.exit(1); }
const api = async (method, p, body) => {
  const r = await fetch(`https://api.render.com/v1${p}`, { method, headers: { authorization: `Bearer ${key}`, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`${method} ${p}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
};
const services = await api("GET", `/services?name=${encodeURIComponent(conf.service)}&type=static_site&limit=5`);
const svc = services.map((x) => x.service).find((s) => s.name === conf.service);
if (!svc) throw new Error(`no static site named ${conf.service}`);
const rules = conf.headers.map(({ path: p, name, value }) => ({ path: p, name, value }));
if (process.argv.includes("--dry-run")) { console.log(svc.id, JSON.stringify(rules, null, 1)); process.exit(0); }
await api("PUT", `/services/${svc.id}/headers`, rules);
const now = (await api("GET", `/services/${svc.id}/headers?limit=100`)).map((x) => x.header);
const missing = rules.filter((r) => !now.some((h) => h.path === r.path && h.name === r.name && h.value === r.value));
console.log(`${svc.name} (${svc.id}): ${now.length} header rules${missing.length ? `; missing ${missing.map((m) => m.name).join(", ")}` : ", all applied"}`);
process.exit(missing.length ? 1 : 0);
