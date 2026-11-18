// Readiness crawl: every page as every kind of user, each file's tabs, every request link.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
const exists = (u) => { const p = u.split("#")[0].split("?")[0]; const f = path.join(ROOT, p); return fs.existsSync(path.join(f, "index.html")) || (fs.existsSync(f) && fs.statSync(f).isFile()); };
const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bnull\b|Infinity/;
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch();
  const issues = []; const seen = new Set(); let pages = 0;
  const add = (who, url, kind, detail) => issues.push({ who, url, kind, detail: String(detail).slice(0, 300) });
  const ctx = await br.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage();
  let errs = [];
  p.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errs.push("console: " + m.text()); });
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.clear()); await p.goto(B + "/login/"); await p.waitForTimeout(800);
  let st = null;
  const visit = async (who, url, wait = 700) => {
    errs = [];
    try { await p.goto(B + url, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(wait); } catch (e) { add(who, url, "nav", e.message); return; }
    pages++;
    const main = await p.locator("main").first().innerText().catch(() => "");
    const body = await p.locator("body").innerText().catch(() => "");
    const m = body.match(BAD); if (m) add(who, url, "text", body.slice(Math.max(0, m.index - 80), m.index + 60).replace(/\s+/g, " "));
    if (!main.trim() && !/\/(login|workspaces)/.test(url)) add(who, url, "empty", "main has no text");
    if (/This page could not be found|404/.test(body.slice(0, 300)) && !url.includes("404")) add(who, url, "404", body.slice(0, 120));
    for (const e of errs) add(who, url, "error", e);
    const links = await p.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
    for (const h of links) if (h && h.startsWith("/") && !h.startsWith("//") && !exists(h)) add(who, url, "deadlink", h);
    return links;
  };
  const as = async (s) => { await p.evaluate((x) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...x, exp: Date.now() + 36e5 })), s); };
  // public pages
  for (const u of ["/", "/about/", "/faq/", "/contact/", "/verify/", "/register/", "/platform/checks/", "/platform/ebl/", "/platform/security/", "/platform/shipment-files/", "/solutions/brokers/", "/solutions/exporters/", "/solutions/government/", "/solutions/importers/", "/solutions/logistics/", "/solutions/banks/"]) await visit("public", u, 500);
  const personas = [
    { ws: "trade", org: "gulf", person: "p-fatima" }, { ws: "trade", org: "dhow", person: "p-saud" }, { ws: "trade", org: "sahara", person: "p-hamad" }, { ws: "trade", org: "kap", person: "p-kap" },
    { ws: "trade", org: "ningbo", person: "p-chen" }, { ws: "trade", org: "levante", person: "p-elena" }, { ws: "trade", org: "jebel", person: "p-rashid" }, { ws: "trade", org: "wafra", person: "p-bader" },
    { ws: "broker", org: "mirqab", person: "p-khalid" }, { ws: "broker", org: "mirqab", person: "p-mona" }, { ws: "broker", org: "bahar", person: "p-ali" },
    { ws: "customs", org: "kgac", person: "p-fahad" }, { ws: "customs", org: "kgac", person: "p-noura" }, { ws: "customs", org: "kgac", person: "p-enezi" }, { ws: "customs", org: "kgac", person: "p-airport" },
    { ws: "agency", org: "pafn", person: "p-dana" }, { ws: "agency", org: "pai", person: "p-sara" },
    { ws: "admin", org: "sila", person: "p-mariam" },
  ];
  const tabs = { trade: ["overview", "documents", "goods", "checks", "messages", "customs", "history"], broker: ["overview", "documents", "goods", "checks", "messages", "customs", "history"],
    customs: ["review", "documents", "goods", "checks", "questions", "history"], agency: ["review", "documents", "goods", "questions", "history"] };
  const fileUrl = { trade: "/trade/shipment/", broker: "/broker/file/", customs: "/customs/pack/", agency: "/agency/file/" };
  for (const s of personas) {
    const who = `${s.ws}:${s.person}`;
    await as(s);
    const home = s.ws === "admin" ? "/admin/" : `/${s.ws}/`;
    const links = (await visit(who, home, 900)) ?? [];
    st ??= await p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const nav = await p.$$eval("nav a[href], aside a[href]", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    const inWs = [...new Set([...nav, ...links])].filter((h) => h && h.startsWith(home) && !h.includes("?id=") && !h.includes("#"));
    for (const u of inWs) { const k = who + u; if (seen.has(k)) continue; seen.add(k); await visit(who, u); }
    // the files this user can open
    if (fileUrl[s.ws]) for (const sh of st.shipments) {
      for (const t of tabs[s.ws]) {
        await visit(who, `${fileUrl[s.ws]}?id=${sh.id}#${t}`, 500);
      }
    }
    if (s.ws === "broker") for (const sh of st.shipments.filter((x) => x.broker === s.org)) { await visit(who, `/broker/declaration/?id=${sh.id}`); await visit(who, `/broker/package/?id=${sh.id}`); }
    if (s.ws === "trade") for (const sh of st.shipments.filter((x) => x.importer === s.org).slice(0, 3)) await visit(who, `/trade/messages/?id=${sh.id}`);
    // the document set for the bank, on files paid through the banks
    for (const sh of st.shipments.filter((x) => (x.payment === "lc" || x.payment === "cad") && [x.importer, x.exporter, x.broker].includes(s.org))) await visit(who, `/${s.ws === "broker" ? "broker" : "trade"}/bank-set/?id=${sh.id}`);
  }
  // request links
  for (const r of st.requests) await visit(`link:${r.to}`, `/request/?t=${r.token}`, 700);
  for (const r of st.requests.filter((x) => st.shipments.some((sh) => sh.id === x.shipment && sh.exporter === x.to && (sh.payment === "lc" || sh.payment === "cad")))) await visit(`link:${r.to}`, `/request/bank-set/?t=${r.token}`, 700);
  console.log(JSON.stringify({ pages, issues }, null, 1));
  await br.close(); srv.close();
})();
