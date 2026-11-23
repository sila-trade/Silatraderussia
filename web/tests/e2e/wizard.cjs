// New shipment: the documents follow the origin, the goods, the transport and the terms, grouped by why.
const { pickGoods, DESKS, dotted } = require("./goods.cjs");
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "wz";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const [vpn, vp, lang] of [["desk", { width: 1440, height: 900 }, "en"], ["phone", { width: 390, height: 844 }, "en"]]) {
    const p = await (await browser.newContext({ viewport: vp, isMobile: vpn === "phone" })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(B + "/verify/"); await p.evaluate((lang) => { localStorage.clear(); localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "yugstroy", person: "p-akuznetsov", exp: Date.now() + 36e5 })); }, lang);
    await p.goto(B + "/trade/new/", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
    const card = p.getByRole("heading", { name: /What this shipment will need/ }).locator("xpath=ancestor::div[contains(@class,'glass')][1]");
    if (vpn === "phone") await p.getByRole("button", { name: /^Show/ }).click().catch(() => {});
    const need = async () => (await card.innerText()).replace(/\s+/g, " ");
    const tag = `${vpn}`;
    // nothing is assumed before an answer: no country, no way of travelling, no terms
    let t = await need();
    ok(/Where the goods are made Added when you say where the goods are made/.test(t) && /Transport documents Added when you choose how the goods travel/.test(t) && !/Made in|By sea|Bill of lading|terms/.test(t), `${tag} before any answer: only what every import needs`);
    // a supplier in Spain (a company picks among the suppliers it has shipped with: Sahara buys from Cerámica Levante)
    await p.getByRole("button", { name: /Cerámica Levante/ }).click(); await p.waitForTimeout(300);
    t = await need();
    ok(/Basic documents/.test(t) && /Made in Spain Certificate of origin/.test(t) && /Transport documents Added when you choose how the goods travel/.test(t) && !/By sea/.test(t) && /For these goods Added when you pick the goods/.test(t), `${tag} Spain: every import, made in Spain (certificate of origin), transport and goods to come`);
    ok(/Certificate of origin: certified by the chamber of commerce and legalised by the Russian embassy/.test(await p.locator("main").innerText()), `${tag} the origin note: legalised by the Russian embassy`);
    if (vpn === "desk") await p.screenshot({ path: `${OUT}/1-spain.png`, fullPage: true });
    // goods made somewhere else: a EAEU state, an Arab state
    await p.locator("#origin").selectOption("SA"); await p.waitForTimeout(300); t = await need();
    ok(/Made in Saudi Arabia CT-1 certificate of origin/.test(t) && !/Certificate of origin legalised/.test(t), `${tag} Saudi origin: CT-1 certificate of origin`);
    ok(/CT-1 certificate of origin: national product of a EAEU state, for duty-free entry/.test(await p.locator("main").innerText()), `${tag} the origin note: EAEU duty-free`);
    await p.locator("#origin").selectOption("EG"); await p.waitForTimeout(300); t = await need();
    ok(/Made in Egypt Arab certificate of origin \(GAFTA\)/.test(t), `${tag} Egyptian origin: Arab certificate of origin (GAFTA)`);
    await p.locator("#origin").selectOption("ES"); await p.waitForTimeout(200);
    // another supplier resets the origin to its own country
    await p.getByRole("button", { name: /Izmir Steel/ }).click(); await p.waitForTimeout(300); t = await need();
    ok(/Made in Türkiye/.test(t) && /Izmir Steel/.test(t), `${tag} another supplier: made in Türkiye, the documents now theirs`);
    await p.getByRole("button", { name: /Cerámica Levante/ }).click();
    await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(400);
    // the goods decide the approvals
    // passenger car tyres, from the EAEU tariff
    const swap = async (from, to) => { if (from) await p.getByRole("button", { name: `Remove ${dotted(from)}` }).click(); await pickGoods(p, [to]); await p.waitForTimeout(300); return need(); };
    t = await swap(null, "401110100000");
    ok(/For these goods .*Technical inspection report \(EAEU conformity\) Good to add, not required/.test(t) && !/Certificate of conformity/.test(t), `${tag} tyres: the EAEU conformity inspection report, good to add and not required (Minpromtorg's certificate follows in its own system)`);
    t = await swap("401110100000", "040120910000");
    ok(/For these goods Health certificate/.test(t) && !/Food release|Technical inspection report/.test(t), `${tag} long life milk: the health certificate instead (Rospotrebnadzor's release follows in its own system)`);
    t = await swap("040120910000", DESKS);
    ok(/For these goods Nothing more for these goods\. Transport documents/.test(t), `${tag} desks: no approval`);
    await swap(DESKS, "401110100000");
    if (vpn === "desk") await p.screenshot({ path: `${OUT}/2-tyres.png`, fullPage: true });
    await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(400);
    // transport and terms
    await p.getByRole("button", { name: /^Air$/ }).click(); await p.waitForTimeout(300); t = await need();
    ok(/By air .*Air waybill/.test(t) && !/Bill of lading/.test(t), `${tag} by air: air waybill, no bill of lading`);
    await p.getByRole("button", { name: /^Road$/ }).click(); await p.waitForTimeout(300); t = await need();
    ok(/By road .*(Road consignment note|CMR)/.test(t), `${tag} by road: road consignment note`);
    await p.getByRole("button", { name: /^Sea$/ }).click(); await p.waitForTimeout(200);
    await p.getByRole("button", { name: /^CIF/ }).click(); await p.waitForTimeout(300); t = await need();
    // under CIF the seller insures and gives the buyer the certificate (Incoterms 2020, A5)
    ok(/Insurance certificate/.test(t) && !/Arrival notice/.test(t) && /Delivery order/.test(t), `${tag} CIF: the seller's insurance certificate, the delivery order and no arrival notice`);
    // the deal: the terms grouped by who books the transport, then the payment; what they mean together, in lines
    const main = async () => p.locator("main").innerText();
    ok(/You book the transport[\s\S]*EXW[\s\S]*FOB[\s\S]*The supplier books the transport[\s\S]*CFR[\s\S]*CIF/.test(await main()), `${tag} terms grouped by who books the transport`);
    // paid by letter of credit: the credit joins the checklist, the importer's
    await p.getByRole("button", { name: /Letter of credit/ }).click(); await p.waitForTimeout(300); t = await need();
    ok(/Letter of credit Proforma invoice Before shipping · .*Cerámica Levante Letter of credit Before shipping · You/.test(t), `${tag} letter of credit: the supplier's pro-forma first, then the credit, owed by the importer`);
    ok(/Cerámica Levante books and pays the transport to Russia and insures the goods/.test(await main()) && /banks examine the supplier's documents/.test(await main()), `${tag} what CIF and a credit mean for the file`);
    await p.getByRole("button", { name: /^Open account/ }).click(); await p.waitForTimeout(300); t = await need();
    // on open account too the deal comes first: the supplier's proforma, then its shipping documents (TRADE-FLOWS S3)
    ok(!/Letter of credit Before shipping/.test(t) && /Open account Proforma invoice/.test(t) && /proforma invoice comes first, then its shipping documents\. No bank handles the documents/.test(await main()), `${tag} pay later: the proforma first, no credit, no bank`);
    await p.getByRole("button", { name: /^FOB/ }).click(); await p.waitForTimeout(200);
    ok(/You book and pay the main transport/.test(await main()), `${tag} FOB: the importer books the transport`);
    if (vpn === "desk") await p.screenshot({ path: `${OUT}/3-transport.png`, fullPage: true });
    if (vpn === "phone") await p.screenshot({ path: `${OUT}/phone-transport.png`, fullPage: true });
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${tag} nothing sideways`);
    await p.context().close();
  }
  // a file opened for goods made in Egypt carries the Arab certificate and no duty on the estimate
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/verify/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "en"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "yugstroy", person: "p-akuznetsov", exp: Date.now() + 36e5 })); });
  await p.goto(B + "/trade/new/", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  await p.getByRole("button", { name: /Cerámica Levante/ }).click(); await p.locator("#origin").selectOption("EG");
  await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(300);
  await pickGoods(p, ["690721000000"]); // ceramic tiles
  await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(300);
  // the deal: chosen, not assumed (the way, the terms, the payment)
  ok(await p.getByRole("button", { name: /^Continue/ }).isDisabled(), "deal: nothing chosen yet, nothing to continue with");
  await p.getByRole("button", { name: /^Sea$/ }).click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: /^CFR/ }).click();
  ok(await p.getByRole("button", { name: /^Continue/ }).isDisabled(), "deal: the payment still to say");
  await p.getByRole("button", { name: /^Open account/ }).click();
  // by sea, the bill of lading the buyer and seller agreed on: chosen, never assumed
  ok(await p.getByRole("button", { name: /^Continue/ }).isDisabled(), "deal: by sea, the bill of lading still to choose");
  await p.getByRole("button", { name: /^Electronic bill of lading/ }).click(); await p.waitForTimeout(200);
  ok(/The eBL passes to you in Sila, with nothing to courier/.test(await p.locator("main").innerText()), "an eBL: it passes in Sila, nothing to courier");
  await p.getByRole("button", { name: /^Paper bill of lading/ }).click(); await p.waitForTimeout(200);
  ok(/The paper originals come to you by courier/.test(await p.locator("main").innerText()), "paper: the originals come by courier");
  await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(300);
  // the transport: the port it arrives at; no dates and no port of loading yet (not booked)
  ok(await p.getByRole("button", { name: /^Continue/ }).isDisabled(), "transport: the arrival port still to choose");
  await p.locator("#post").selectOption("spb");
  ok(!(await p.getByRole("button", { name: /^Continue/ }).isDisabled()), "transport: no dates and no port of loading needed");
  ok(await p.locator("#forwarder").count() === 0, "CFR: the supplier books the transport, so the importer isn't asked for a forwarder (the supplier names its own from its link)");
  await p.getByRole("button", { name: /^Continue/ }).click(); await p.waitForTimeout(300);
  ok(/Deadlines that count from departure start once the booking sets its dates/.test(await p.locator("main").innerText()), "the last step: deadlines start once the dates are set");
  await p.getByRole("button", { name: /^Choose later/ }).click();
  await p.getByRole("button", { name: /^Open the file/ }).click(); await p.waitForURL(/trade\/shipment/); await p.waitForTimeout(900);
  const s = await p.evaluate(() => { const st = JSON.parse(localStorage.getItem("sila_state")); return st.shipments[st.shipments.length - 1] ?? st.shipments[0]; });
  const sh = await p.evaluate(() => { const st = JSON.parse(localStorage.getItem("sila_state")); const id = new URLSearchParams(location.search).get("id"); return st.shipments.find((x) => x.id === id); });
  ok(sh && sh.origin.country === "EG" && sh.checklist.some((i) => i.rule === "O-COO-ARAB" && /Arab certificate of origin/.test(i.label.en)), `the file: made in Egypt, Arab certificate of origin on the checklist (${sh && sh.origin.country})`);
  ok(sh && !sh.etd && !sh.eta && !sh.origin.place && !sh.broker, "the file opened without dates, a port of loading or a broker");
  ok(/With the booking/.test(await p.locator("main").innerText()), "the file says the sailing isn't known yet");
  ok(!/due not known yet/.test(await p.locator("main").innerText()), "rows with no deadline yet don't say so one by one");
  ok(await p.getByRole("heading", { name: `Your turn: choose the broker for shipment ${sh.id}` }).isVisible(), "no broker: the next step is choosing one for this shipment");
  await p.getByRole("button", { name: "Choose the broker" }).first().click(); await p.waitForTimeout(400);
  ok(await p.getByRole("dialog", { name: `Broker for shipment ${sh.id}` }).isVisible(), "it opens the shipment's broker choice");
  await p.screenshot({ path: `${OUT}/4-egypt-file.png`, fullPage: true });
  console.log(out.join("\n")); console.log("errors:", errs.length ? [...new Set(errs)].join(" | ") : "none"); await browser.close(); srv.close();
})();
