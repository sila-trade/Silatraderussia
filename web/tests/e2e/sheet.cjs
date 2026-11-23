// The document sheet: what happens now for the reader, the steps of who does what, then the reference folded away.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "sh";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const lang of ["en", "ar"]) {
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/login/"); await p.evaluate((lang) => { localStorage.clear(); localStorage.setItem("lang", lang); }, lang);
    const as = async (s, u) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), s); await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(800); };
    const label = async (id, type) => p.evaluate(([id, type, lang]) => { const st = JSON.parse(localStorage.getItem("sila_state")); const it = st.shipments.find((x) => x.id === id).checklist.find((i) => i.type === type); return it ? it.label[lang] : null; }, [id, type, lang]);
    const sheet = async (id, type, name) => {
      const l = await label(id, type); if (!l) return null;
      // the done group may be folded: unfold it until the item shows
      const target = p.locator("main li button.underline").filter({ hasText: l }).first();
      for (const b of await p.locator("main button").filter({ hasText: lang === "en" ? /Show$/ : /عرض$/ }).all()) { if (await target.isVisible()) break; await b.click().catch(() => {}); await p.waitForTimeout(200); }
      await target.click(); await p.waitForTimeout(400);
      const d = p.getByRole("dialog"); const t = (await d.innerText()).replace(/\s+/g, " ");
      await p.screenshot({ path: `${OUT}/${lang}-${name}.png`, fullPage: true });
      return { d, t };
    };
    const E = lang === "en";
    const IMP = { ws: "trade", org: "gorizont", person: "p-sokolova" }, IMP2 = { ws: "trade", org: "yugstroy", person: "p-akuznetsov" }, BRK = { ws: "broker", org: "tpartner", person: "p-orlov" };
    // the importer, waiting on the supplier's bill of lading
    await as(IMP, "/trade/shipment/?id=SF-26-0412#documents");
    let r = await sheet("SF-26-0412", "BL", "bl-waiting");
    if (r) {
      ok(E ? /Waiting on Ningbo Everbright Lighting, due \d+ \w+ 2026\. Nothing for you to do\./.test(r.t) : /بانتظار نينغبو إيفربرايت، الموعد .* لا شيء مطلوب منك\./.test(r.t), `${lang} B/L from the supplier: nothing for you yet, who and by when`);
      ok(E ? /Steps.*Ningbo Everbright Lighting gets it from the shipping line once the goods are loaded and submits it here.*Checked against the rest of the file.*presents it to the shipping agent for the delivery order/.test(r.t) : /الخطوات/.test(r.t), `${lang} B/L steps: supplier, check, delivery order`);
      ok(!(await r.d.getByRole("button", { name: E ? /^Submit/ : /^قدّم/ }).count()), `${lang} no submit button for someone else's document`);
      ok(E ? /About this document/.test(r.t) && !/What it is|Who provides it/.test(r.t) : /عن هذا المستند/.test(r.t), `${lang} the reference is folded away`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    } else ok(false, `${lang} B/L on SF-26-0412`);
    // the EAEU conformity inspection report: the exporter books it; Minpromtorg's certificate follows in EAEU conformity
    r = await sheet("SF-26-0412", "KTIR", "ktir");
    if (r) {
      ok(E ? /Nothing for you to do yet|Waiting on Ningbo/.test(r.t) && /Ningbo Everbright Lighting books the inspection with a Ministry of Industry and Trade \(Minpromtorg\)-approved body/.test(r.t) && /Minpromtorg's certificate of conformity is applied for with it in EAEU conformity assessment \(EAEU conformity\)/.test(r.t) : /يحجز الفحص/.test(r.t), `${lang} inspection report: Ningbo books the inspection; Minpromtorg's certificate follows in EAEU conformity`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    } else ok(false, `${lang} KTIR on SF-26-0412`);
    // a checked document
    // (the broker's appointment: the company's own papers are its account's, not the file's)
    r = await sheet("SF-26-0412", "MANDATE", "mandate-done");
    if (r) {
      ok(E ? /Checked.*Nothing to do\./.test(r.t) : /تم الفحص/.test(r.t), `${lang} checked: nothing to do`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    }
    // returned to the exporter, seen by the importer
    await as(IMP2, "/trade/shipment/?id=SF-26-0416#documents");
    r = await sheet("SF-26-0416", "INV", "inv-returned");
    if (r) {
      ok(E ? /Returned to Cerámica Levante for correction\. Nothing for you to do\./.test(r.t) && /is also on file SF-26-0353/.test(r.t) : /أُعيد إلى/.test(r.t), `${lang} returned to the exporter: who, why, nothing for you`);
      const states = await r.d.locator("ol li > span:first-child").evaluateAll((els) => els.map((e) => e.className.includes("bg-ok") ? "done" : e.className.includes("bg-bad") ? "problem" : e.className.includes("bg-navy") ? "now" : "next"));
      ok(states[0] === "done" && states[1] === "problem", `${lang} returned: sent is done, the check is the problem (${states.join(",")})`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    } else ok(false, `${lang} INV on SF-26-0416`);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${lang} nothing sideways`);
    await p.context().close();
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? [...new Set(errs)].join(" | ") : "none"); await browser.close(); srv.close();
})();
