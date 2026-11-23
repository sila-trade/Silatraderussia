const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p2";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const [vp, tag] of [[{ width: 390, height: 844 }, "ph"], [{ width: 1440, height: 900 }, "dk"]]) {
    const ctx = await browser.newContext(tag === "ph" ? { viewport: vp, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true } : { viewport: vp });
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
    const as = (ws, org, person) => p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
    const shot = async (name, full = true) => { await p.waitForTimeout(700); ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${tag} ${name}: no sideways scroll`); await p.screenshot({ path: `${OUT}/${tag}-${name}.png`, fullPage: full }); };
    await as("trade", "gorizont", "p-sokolova");
    await p.goto(B + "/trade/", { waitUntil: "networkidle" }); await shot("trade-home");
    await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" }); await shot("imp-0412-overview");
    await p.getByRole("tab", { name: /Documents/ }).click(); await shot("imp-0412-documents");
    await p.locator("main button", { hasText: "Inspection report" }).first().click(); await shot("imp-0412-sheet-ktir", false);
    await p.keyboard.press("Escape");
    await as("broker", "tpartner", "p-orlov");
    await p.goto(B + "/broker/", { waitUntil: "networkidle" }); await shot("broker-desk");
    await p.goto(B + "/broker/file/?id=SF-26-0398", { waitUntil: "networkidle" }); await shot("brk-0398-overview");
    await p.goto(B + "/broker/file/?id=SF-26-0412#checklist", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    ok((await p.getByRole("tab", { name: /Documents/ }).getAttribute("aria-selected")) === "true", `${tag} old #checklist link opens Documents`);
    await p.locator("button", { hasText: "Bill of lading" }).first().click(); await shot("brk-0412-sheet-bl", false);
    await ctx.close();
  }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
