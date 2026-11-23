const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "ia2";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const lang of ["en", "ar"]) {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/login/"); await p.evaluate((lang) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "customs", org: "fts", person: "p-petrov", exp: Date.now() + 36e5 })); }, lang);
    for (const t of ["documents", "goods", "checks", "questions", "history"]) {
      await p.goto(B + `/customs/pack/?id=SF-26-0377#${t}`, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
      const sel = await p.locator('[role=tab][aria-selected=true]').innerText();
      const h = await p.evaluate(() => Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10);
      ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${lang} ${t}: no sideways scroll (${sel.replace(/\n/g, " ")}, ${h} screens)`);
      await p.screenshot({ path: `${OUT}/${lang}-pack-${t}.png`, fullPage: true });
    }
    // a signal's link opens its tab
    await p.goto(B + `/customs/pack/?id=SF-26-0416`, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
    await p.getByRole("button", { name: lang === "ar" ? /اعرض الفحص/ : /See the check/ }).first().click(); await p.waitForTimeout(500);
    ok(/Checks|الفحوصات/.test(await p.locator('[role=tab][aria-selected=true]').innerText()), `${lang} signal link opens the checks tab`);
    // the trader's goods tab
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "gorizont", person: "p-sokolova", exp: Date.now() + 36e5 })));
    await p.goto(B + `/trade/shipment/?id=SF-26-0377#goods`, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
    ok(/Estimated duty|الرسوم التقديرية/.test(await p.locator("main").innerText()), `${lang} trader goods tab shows the duty estimate`);
    await p.screenshot({ path: `${OUT}/${lang}-trade-goods.png`, fullPage: true });
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ") : "none");
  await browser.close(); srv.close();
})();
