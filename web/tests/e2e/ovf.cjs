const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage();
  await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", l); }, process.env.LANGX || "en");
  const pages = [["broker", "tpartner", "p-orlov", ["/broker/", "/broker/file/?id=SF-26-0398", "/broker/file/?id=SF-26-0412", "/broker/declaration/?id=SF-26-0398", "/broker/messages/", "/broker/questions/", "/broker/team/", "/broker/clients/?id=gorizont"]],
    ["trade", "gorizont", "p-sokolova", ["/trade/", "/trade/shipments/", "/trade/shipment/?id=SF-26-0412", "/trade/shipment/?id=SF-26-0377", "/trade/new/", "/trade/documents/", "/trade/papers/", "/trade/partners/", "/trade/messages/", "/trade/settings/"]],
    ["customs", "fts", "p-petrov", ["/customs/", "/customs/arrivals/", "/customs/lookup/", "/customs/questions/", "/customs/brief/", "/customs/officers/", "/customs/pack/?id=SF-26-0412"]],
    ["trade", "gorizont", "p-sokolova", ["/request/?t=t-0412", "/request/?t=t-0412-a", "/request/?t=t-0409", "/request/?t=izm-7f3k2", "/workspaces/", "/register/"]],
    ["admin", "sila", "p-grigorieva", ["/admin/", "/admin/verifications/", "/admin/reviews/", "/admin/organisations/", "/admin/rules/", "/admin/audit/"]]];
  for (const [ws, org, person, urls] of pages) {
    await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
    for (const u of urls) {
      await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
        if (sw <= W) return null;
        const bad = [...document.querySelectorAll("body *")].filter((e) => { const b = e.getBoundingClientRect(); return b.right > W + 1 && b.width > 0; })
          .filter((e) => ![...e.children].some((c) => c.getBoundingClientRect().right > W + 1)).slice(0, 6)
          .map((e) => `${e.tagName.toLowerCase()}.${(e.className || "").toString().slice(0, 70)} r=${Math.round(e.getBoundingClientRect().right)} "${(e.textContent || "").trim().slice(0, 50)}"`);
        return { sw, W, bad };
      });
      console.log(u, r ? JSON.stringify(r, null, 1) : "ok");
    }
  }
  await browser.close(); srv.close();
})();
