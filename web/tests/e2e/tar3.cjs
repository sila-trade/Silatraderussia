const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "tar";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const lang of ["ar", "en"]) {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    const ar = lang === "ar";
    await p.goto(B + "/login/"); await p.evaluate((lang) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "dalprodukt", person: "p-slebedev", exp: Date.now() + 36e5 })); }, lang);
    await p.goto(B + "/trade/new/", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: ar ? /مورد جديد/ : /A new supplier/ }).click();
    await p.fill("#new-name", "Najd Dates"); await p.fill("#new-email", "x@najd.sa"); await p.locator("#new-country").selectOption("SA");
    // a EAEU supplier's country isn't assumed as the origin (a duty-free claim): the importer states it
    await p.locator("#origin").selectOption("SA");
    await p.getByRole("button", { name: ar ? "متابعة" : "Continue" }).click();
    await p.fill("#goods-search", "0804");
    await p.waitForTimeout(500);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${lang} goods step: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-m-goods.png`, fullPage: true });
    await p.fill("#goods-search", ar ? "دبس تمر" : "date molasses"); await p.waitForTimeout(400);
    await p.screenshot({ path: `${OUT}/${lang}-m-search.png`, fullPage: true });
    ok(/2009\.89\.11/.test(await p.locator("main").innerText()), `${lang} search finds date molasses`);
    await p.goto(B + "/trade/shipment/?id=SF-26-0389", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${lang} file: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-m-0389.png`, fullPage: true });
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ") : "none");
  await browser.close(); srv.close();
})();
