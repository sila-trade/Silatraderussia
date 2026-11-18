// A6 on the production stack: the antivirus refuses the standard test virus inside a PDF and keeps nothing it can't
// scan; a scanned document is read through the OCR, field by field against its digital original.
//   BASE=https://sila.localhost node uploads.cjs <dir with inv/pl/coo/bl .pdf and -scan.pdf, eicar.pdf>
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { keycloak } = require("./lib.cjs");
const B = process.env.BASE || "https://sila.localhost", PW = "sila-dev-password-2026", DIR = process.argv[2];
const STACK = path.resolve(__dirname, "../../../infra/stack");

(async () => {
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  if (!reset.ok) throw new Error(`reset ${reset.status}`);
  const browser = await chromium.launch();
  const c = await browser.newContext({ ignoreHTTPSErrors: true }), p = await c.newPage();
  await p.goto(`${B}/login/`); await keycloak(p, "fatima@gulfhorizon.com.kw", PW);
  await p.waitForURL(/\/trade\/$/, { timeout: 30000 });
  const csrf = (await (await p.request.get(`${B}/api/auth/me`)).json()).csrf;
  const upload = async (file) => {
    const r = await p.request.post(`${B}/api/blobs`, { data: fs.readFileSync(path.join(DIR, file)), headers: { "content-type": "application/pdf", "x-sila-csrf": csrf } });
    return { status: r.status(), body: await r.json().catch(() => ({})) };
  };
  const read = async (sha256, type) => (await p.request.post(`${B}/api/reader/read`, { data: { sha256, type }, headers: { "x-sila-csrf": csrf } })).json();

  console.log("== the antivirus");
  const clean = await upload("inv.pdf");
  console.log(`a clean invoice: ${clean.status}`);
  const bad = await upload("eicar.pdf");
  console.log(`a PDF carrying the standard test virus: ${bad.status} ${bad.body.error ?? ""} ${bad.body.message ?? ""}`);
  execSync("docker compose stop clamav", { cwd: STACK, stdio: "ignore" });
  const blind = await upload("pl.pdf");
  console.log(`with the antivirus stopped, a clean packing list: ${blind.status} ${blind.body.error ?? ""} ${blind.body.message ?? ""}`);
  execSync("docker compose start clamav", { cwd: STACK, stdio: "ignore" });
  for (let i = 0; i < 90; i++) { if (/healthy/.test(execSync("docker compose ps clamav --format '{{.Status}}'", { cwd: STACK }).toString())) break; await p.waitForTimeout(2000); }
  const back = await upload("pl.pdf");
  console.log(`the antivirus back, the same packing list: ${back.status}`);

  console.log("== the OCR: each scan read against its digital original");
  for (const [f, type] of [["inv", "INV"], ["pl", "PL"], ["coo", "COO"], ["bl", "BL"]]) {
    const dig = await upload(`${f}.pdf`), scan = await upload(`${f}-scan.pdf`);
    const a = await read(dig.body.sha256, type), b = await read(scan.body.sha256, type);
    const fields = (x) => x.entered ?? {};
    const fa = fields(a), fb = fields(b);
    const keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])];
    const same = keys.filter((k) => JSON.stringify(fa[k]) === JSON.stringify(fb[k]));
    console.log(`${type}: digital ${Object.keys(fa).length} fields (${a.mode}), scan ${Object.keys(fb).length} (${b.mode}, ${(b.doubt ?? []).length} marked low confidence); the same on both: ${same.length} of ${keys.length}${b.unreadable ? " (scan unreadable)" : ""}`);
    for (const k of keys.filter((k) => !same.includes(k))) console.log(`   ${k}: digital ${JSON.stringify(fa[k])?.slice(0, 90)} | scan ${JSON.stringify(fb[k])?.slice(0, 90)}`);
    if (!Object.keys(fa).length) console.log("   raw:", JSON.stringify(a).slice(0, 400));
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
