// BS (third audit, 29 December 2026), on BS's stand only (http://localhost:8205, SANDBOX=on, TEST_ROUTES=true,
// MAIL_TRANSPORT=log, the demo scenario). Every demo person signed in through Keycloak's own form; for each:
//   1. their own state (GET /api/state): the files they see, against the file's parties;
//   2. every file of the stand asked for by id (?files=all twelve, and ?history=1): any file beyond their parties' files
//      is a leak between companies;
//   3. the id-addressed reads (/api/chain/file/:id, /api/ledger/history, /api/bank-sets/:id/pdf, /api/briefs, invoices,
//      the admin routes, the reader's, screening's, regulation's, dcsa's, test routes without the secret).
// Writes route-grid.csv next to this file. Not part of any suite.
//   BASE=http://localhost:8205 FIXTURE_PASSWORD=… TEST_ROUTES_SECRET=… node grid.mjs
import fs from "node:fs";
import { signIn, nobody } from "./lib.mjs";

const FILES = ["SF-26-0353", "SF-26-0361", "SF-26-0377", "SF-26-0389", "SF-26-0398", "SF-26-0405", "SF-26-0409", "SF-26-0412", "SF-26-0415", "SF-26-0416", "SF-26-0418", "SF-26-0421"];
const PEOPLE = JSON.parse(fs.readFileSync(new URL("./people.json", import.meta.url), "utf8"));
const PARTIES = JSON.parse(fs.readFileSync(new URL("./parties.json", import.meta.url), "utf8"));
const out = [["who", "org", "kind", "check", "status", "detail"]];
const row = (...x) => out.push(x.map((v) => String(v ?? "").replace(/[\n,]/g, " ")));

const READS = (f) => [
  ["GET", `/api/chain/file/${f}`], ["GET", `/api/ledger/history/${f}`], ["GET", "/api/ledger/proof?hash=00"], ["GET", "/api/ledger/chain"], ["GET", "/api/ledger/batches"], ["GET", "/api/ledger/check"],
  ["GET", "/api/desks"], ["GET", "/api/ops"], ["GET", "/api/admin/connections"], ["GET", "/api/admin/billing"], ["GET", "/api/admin/mail"], ["GET", "/api/admin/mail/recent"], ["GET", "/api/admin/chain"],
  ["GET", "/api/admin/suggestions"], ["GET", "/api/reader/stats"], ["GET", "/api/screening"], ["GET", "/api/regulation"], ["GET", "/api/dcsa/platforms"], ["GET", "/api/dcsa/partners"], ["GET", "/api/dcsa/ready"],
  ["GET", "/api/auth/my-data"], ["GET", "/api/auth/credentials"], ["GET", "/api/auth/api-keys"], ["GET", "/api/lookup?q=SF-26"], ["GET", "/api/test/mail?to=x"], ["GET", "/api/health/jobs"],
  ["GET", "/api/customs/join-link"],
];

async function one(p) {
  let s;
  try { s = await signIn(p.email); } catch (e) { row(p.email, p.org, p.kind, "sign-in", "fail", e.message); return; }
  const st = await s.get("/api/state");
  if (st.status !== 200) { row(p.email, p.org, p.kind, "state", st.status, JSON.stringify(st.body).slice(0, 80)); }
  const mine = new Set((st.body?.state?.shipments ?? []).map((x) => x.id));
  const party = new Set(FILES.filter((f) => PARTIES[f].includes(p.org)));
  row(p.email, p.org, p.kind, "state:own", st.status, `sees ${[...mine].sort().join(" ")} | party to ${[...party].sort().join(" ")}`);
  const asked = await s.get(`/api/state?files=${FILES.join(",")}&history=1`);
  const got = (asked.body?.state?.shipments ?? []).map((x) => x.id);
  const foreign = got.filter((f) => !PARTIES[f].includes(p.org) && p.kind !== "customs" && p.kind !== "operator");
  row(p.email, p.org, p.kind, "state:by-id", asked.status, foreign.length ? `FOREIGN ${foreign.join(" ")}` : `ok (${got.length})`);
  for (const [m, path] of READS(FILES.find((f) => !PARTIES[f].includes(p.org)) ?? FILES[0])) {
    const r = m === "GET" ? await s.get(path) : await s.post(path, {});
    const n = Array.isArray(r.body) ? `${r.body.length} rows` : typeof r.body === "object" ? Object.keys(r.body ?? {}).slice(0, 4).join("/") : String(r.body).slice(0, 40);
    row(p.email, p.org, p.kind, `${m} ${path}`, r.status, n);
  }
  // CSRF: a write with the session cookie and no x-sila-csrf header
  const nocsrf = await fetch(process.env.BASE + "/api/commands/markRead", { method: "POST", headers: { cookie: s.jar.header(process.env.BASE), "content-type": "application/json" }, body: JSON.stringify({ args: [], key: "bs-csrf-1234" }) });
  row(p.email, p.org, p.kind, "csrf: write without header", nocsrf.status, (await nocsrf.text()).slice(0, 60));
  await s.post("/api/auth/logout");
  const after = await s.get("/api/state");
  row(p.email, p.org, p.kind, "after logout: state", after.status, JSON.stringify(after.body).slice(0, 60));
}

const n = nobody();
for (const path of ["/api/state", "/api/commands", "/api/events", "/api/auth/me", "/api/ops", "/api/admin/mail/recent", "/api/chain/file/SF-26-0412", "/api/ledger/history/SF-26-0412", "/api/ledger/chain", "/api/ledger/batches", "/api/ledger/check", "/api/ledger/proof?hash=00", "/api/dcsa/platforms", "/api/dcsa/jwks", "/api/dcsa/ready", "/api/screening", "/api/regulation", "/api/reader/stats", "/api/test/mail?to=x", "/api/health/jobs", "/api/ref/tariff-version", "/api/ref/tariff?q=8471", "/api/verify?n=SF-26-0412", "/api/desks", "/api/lookup?q=x", "/api/auth/signin", "/api/join", "/api/auth/invite", "/api/sign/idp/start"]) {
  const r = path === "/api/events" ? await fetch(process.env.BASE + path, { signal: AbortSignal.timeout(3000) }).then((x) => ({ status: x.status, body: "" }), (e) => ({ status: "timeout", body: e.message })) : await n.get(path);
  row("nobody", "", "", `GET ${path}`, r.status, typeof r.body === "object" ? JSON.stringify(r.body).slice(0, 100) : String(r.body).slice(0, 60));
}
for (const p of PEOPLE) await one(p);
fs.writeFileSync(new URL("./route-grid.csv", import.meta.url), out.map((r) => r.join(",")).join("\n") + "\n");
console.log(`${out.length - 1} rows`);
