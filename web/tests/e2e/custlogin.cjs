const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "cl"; const pw = (process.env.SILA_DEMO_PW ?? "");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = process.env.BASE || `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const W = process.env.BASE ? "domcontentloaded" : "networkidle"; const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const [lang, vp] of [["en", { width: 1366, height: 860 }], ["ar", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp, ignoreHTTPSErrors: true }); const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.setDefaultNavigationTimeout(90000); const go0 = p.goto.bind(p); p.goto = async (u, o) => { for (let i = 0; ; i++) { try { return await go0(u, { waitUntil: W, ...o }); } catch (e) { if (i >= 4) throw e; await p.waitForTimeout(3000); } } }; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/login/"); await p.evaluate((lang) => { localStorage.clear(); localStorage.setItem("lang", lang); }, lang);
    await p.goto(B + "/login/", { waitUntil: W });
    // wrong password fails
    await p.fill("#username", "customs"); await p.fill("#password", "12345"); await p.keyboard.press("Enter"); await p.waitForTimeout(process.env.BASE ? 3000 : 800);
    ok(/\/login\/?$/.test(new URL(p.url()).pathname), `${lang} wrong password stays on login`);
    await p.fill("#password", "1234"); await p.keyboard.press("Enter"); await p.waitForURL(/workspaces/, { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(process.env.BASE ? 3000 : 800);
    const txt = await p.locator("main").innerText();
    ok(/workspaces/.test(p.url()), `${lang} customs/1234 opens the chooser`);
    ok(/Choose a customs post|اختر المركز الجمركي/.test(txt), `${lang} chooser asks for a post`);
    ok(!/Trading company|شركة تجارية|Customs broker|مخلّص جمركي|Sila admin|إدارة صلة|Register your company|سجّل شركتك/.test(txt), `${lang} no other workspaces or register link`);
    await p.screenshot({ path: `${OUT}/${lang}-chooser.png`, fullPage: true });
    // pick Novorossiysk and open
    const sel = p.locator("main select"); if (await sel.count()) await sel.first().selectOption({ index: 1 });
    await p.locator("main button").filter({ hasText: /^\s*(Open|فتح)/ }).first().click(); await p.waitForURL(/\/customs\//, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(process.env.BASE ? 3500 : 1200);
    ok(/\/customs\/?$/.test(new URL(p.url()).pathname), `${lang} opening goes to /customs/ (${new URL(p.url()).pathname})`);
    await p.screenshot({ path: `${OUT}/${lang}-customs.png` });
    // the other workspaces send it back
    for (const w of ["/trade/", "/broker/", "/admin/", "/trade/shipment/?id=SF-26-0377"]) {
      await p.goto(B + w, { waitUntil: W }); await p.waitForTimeout(process.env.BASE ? 3500 : 1200);
      ok(/\/customs\/?$/.test(new URL(p.url()).pathname), `${lang} ${w} sends back to customs (${new URL(p.url()).pathname})`);
    }
    // the session can't be switched to another workspace from the chooser either
    await p.goto(B + "/workspaces/", { waitUntil: W }); await p.waitForTimeout(600);
    ok(!/Trading company|شركة تجارية/.test(await p.locator("main").innerText()), `${lang} chooser still customs only`);
    // account menu: no "Switch workspace", but switching post works
    await p.goto(B + "/customs/", { waitUntil: W }); await p.waitForTimeout(process.env.BASE ? 3000 : 800);
    await p.getByRole("button", { name: /Account|الحساب/ }).click(); await p.waitForTimeout(300);
    const menu = await p.locator("body").innerText();
    ok(!/Switch workspace|تبديل المساحة/.test(menu), `${lang} account menu hides Switch workspace`);
    ok(/Switch post|تبديل المركز/.test(menu), `${lang} account menu keeps Switch post`);
    await p.screenshot({ path: `${OUT}/${lang}-menu.png` });
    // a customs file opens
    await p.goto(B + "/customs/pack/?id=SF-26-0377", { waitUntil: W }); await p.waitForTimeout(900);
    ok(/\/customs\/pack/.test(p.url()), `${lang} a shared file opens`);
    // sign out, then the full demo login still sees every workspace
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await p.goto(B + "/login/", { waitUntil: W }); await p.fill("#username", "admin"); await p.fill("#password", pw); await p.keyboard.press("Enter");
    await p.waitForURL(/workspaces/, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(process.env.BASE ? 3000 : 800);
    const all = await p.locator("main").innerText();
    ok(/Trading company|شركة تجارية/.test(all) && /Sila admin|إدارة صلة/.test(all), `${lang} demo login still sees every workspace`);
    await ctx.close();
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ") : "none");
  await browser.close(); srv.close();
})();
