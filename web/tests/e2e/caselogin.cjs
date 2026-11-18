const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"); const pw = (process.env.SILA_DEMO_PW ?? "");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch(); const out = [];
  const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const attrs = async () => { await p.goto(B + "/login/", { waitUntil: "networkidle" }); return p.evaluate(() => { const u = document.querySelector("#username"); return [u.getAttribute("autocapitalize"), u.getAttribute("autocorrect"), u.getAttribute("spellcheck")].join(","); }); };
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.clear());
  ok((await attrs()) === "none,off,false", `username field: no auto-capitalise, autocorrect or spellcheck`);
  for (const [u, pass, want] of [["Customs", "1234", "customs"], ["CUSTOMS", "1234", "customs"], [" customs ", "1234", "customs"], ["Admin", pw, "all"], ["customs", "1234 ", null], ["Customs", "12345", null]]) {
    await p.evaluate(() => localStorage.removeItem("sila_session")); await p.goto(B + "/login/", { waitUntil: "networkidle" });
    await p.fill("#username", u); await p.fill("#password", pass); await p.keyboard.press("Enter");
    await p.waitForURL(/workspaces/, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem("sila_session") || "null"));
    const label = u === "Admin" ? "Admin / (demo password)" : `${JSON.stringify(u)} / ${JSON.stringify(pass)}`;
    if (!want) ok(!s, `${label} is refused`);
    else ok(s && (want === "customs" ? s.scope === "customs" && s.user === "customs" : !s.scope && s.user === "admin"), `${label} signs in (${s ? s.user + (s.scope ? " · " + s.scope : "") : "refused"})`);
  }
  console.log(out.join("\n")); await browser.close(); srv.close();
})();
