// Audit 3 walks, the routes other tests don't take: dates by road from Riyadh through Pogranichny (CIS free-trade origin, food
const { pickGoods, setDates, DESKS } = require("./goods.cjs");
// approvals, the truck's consignment note and pre-clearance); gearbox parts by air with no forwarder; a customs
// question in words, answered in words by the importer. Logs what each person is told at every step.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "walk3t";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
fs.mkdirSync(OUT, { recursive: true });
let n = 0;
// opening a file with a broker signs that shipment's appointment (EAEU Common Customs Law Art. 111)
const signOpening = async (p) => { const d = p.getByRole("dialog", { name: /Review and sign|المراجعة والتوقيع/ }); if (!(await d.waitFor({ state: "visible", timeout: 2500 }).then(() => true).catch(() => false))) return; await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /Sign appointment|توقيع التفويض/ }).click(); await p.waitForTimeout(3300); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const errs = []; const log = () => {}; const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", "en"); });
  const as = async (ws, org, person) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); };
  const anon = async () => { await p.evaluate(() => localStorage.removeItem("sila_session")); };
  const go = async (u) => { await p.goto(B + u, { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const shot = async (name) => { n++; await p.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}-${name}.png`, fullPage: true }); };
  const card = async () => (await p.locator("section[aria-label='Next step']").innerText({ timeout: 2000 }).catch(() => "(no next-step card)")).replace(/\n+/g, " | ");
  const next = (name) => p.locator("section[aria-label='Next step']").getByRole("button", { name });
  const sign = async (confirm) => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await p.waitForTimeout(3300); };
  /** the importer sends what came in on (docs/adr/0014): each document to the parties that use it */
  const release = async () => {
    const b = p.locator("section[aria-label='Next step']").getByRole("button", { name: "Send", exact: true });
    if (await b.count()) { await b.first().click(); await p.waitForTimeout(800); return; }
    await p.goto(p.url().split("#")[0] + "#documents"); await p.waitForTimeout(500);
    const open = p.getByRole("button", { name: "Send documents" });
    if (!(await open.count())) return;
    await open.first().click(); await p.waitForTimeout(400);
    const go = p.getByRole("dialog").getByRole("button", { name: "Send", exact: true });
    if (await go.isDisabled()) await p.keyboard.press("Escape"); else await go.click();
    await p.waitForTimeout(800);
  };
  const upload = async (label, btn = /^(Upload|Fix|Submit|Add)$/) => {
    await p.locator("li", { hasText: label }).getByRole("button", { name: btn }).first().click();
    await p.getByRole("button", { name: /Use an example document/ }).click();
    await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
    await sign("Sign and send");
  };
  const file = async (id) => (await st()).shipments.find((x) => x.id === id);
  const items = (s) => s.checklist.map((i) => `${i.type}:${i.owner}:${i.state}`).join(" ");
  const notices = async (ws, org) => (await st()).notices.filter((x) => x.ws === ws && x.org === org).slice(0, 4).map((x) => x.title.en + " — " + x.body.en).join(" ;; ");
  const mails = async (org) => (await st()).mails.filter((m) => m.to === org).slice(0, 4).map((m) => m.subject.en).join(" ;; ");
  // (a company picks among the suppliers it has shipped with: Najd sells to Dalprodukt, Hansa to Sahara, which has two
  // brokers to choose from)
  const newFile = async ({ importer, supplier, origin, payment, codes, mode, place, term, eta, broker, post }) => {
    await as("trade", ...importer); await go("/trade/new/");
    await p.getByRole("button", { name: supplier }).first().click();
    // a EAEU supplier's country isn't assumed as the origin (a duty-free claim): the importer states it
    if (origin) await p.locator("#origin").selectOption(origin);
    await p.getByRole("button", { name: "Continue" }).click();
    await pickGoods(p, codes);
    await p.getByRole("button", { name: "Continue" }).click();
    await p.getByRole("button", { name: mode, exact: true }).click();
    if (term) await p.getByRole("button", { name: term }).first().click();
    await p.getByRole("button", { name: payment }).click();
    await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
    // by road there are several border posts: the importer says which
    if (post) await p.locator("#post").selectOption(post);
    await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
    if (broker) await p.getByRole("button", { name: broker }).first().click();
    await shot("new-last-step");
    log("NEW FILE SUMMARY:", (await p.locator("main").innerText()).slice(0, 900).replace(/\n+/g, " | "));
    await p.getByRole("button", { name: /Open the file and ask/ }).click(); await signOpening(p); await p.waitForURL(/shipment/); await p.waitForLoadState("networkidle");
    // once booked, the dates go on the file
    if (eta) await setDates(p, 1, eta);
    const id = new URL(p.url()).searchParams.get("id");
    // the broker takes the shipment on from its requests (each shipment is its to accept or decline)
    const w = await p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const f = w.shipments.find((x) => x.id === id);
    if (f?.awaitingBroker && f.brokerAskedAt) {
      await as("broker", f.awaitingBroker, Object.values(w.people).find((x) => x.org === f.awaitingBroker && !x.left).id); await go("/broker/requests/");
      await p.locator("li").filter({ hasText: id }).first().getByRole("button", { name: "Accept" }).click(); await p.waitForTimeout(500);
      const took = (await p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")))).shipments.find((x) => x.id === id);
      ok(took?.broker === f.awaitingBroker, `the broker accepts shipment ${id} from its requests`);
      await as("trade", ...importer); await go(`/trade/shipment/?id=${id}`);
    } else ok(!!f?.broker, `shipment ${id} is its broker's (${JSON.stringify({ broker: f?.broker, awaiting: f?.awaitingBroker, asked: f?.brokerAskedAt })})`);
    return id;
  };
  try {
    // ---------------- A. by road from Riyadh, CIS free-trade origin, food
    log("\n=== A. LAND: dates from Najd through Pogranichny");
    const soon = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);
    const A = await newFile({ importer: ["dalprodukt", "p-slebedev"], supplier: /Najd Food/, origin: "SA", post: "pogranichny", payment: /^Open account/, codes: ["080410290000"], mode: "Road", place: "Riyadh", term: /DAP/, eta: soon });
    let s = await file(A);
    ok(s.post === "pogranichny" && s.checklist.some((i) => i.type === "CMR") && !s.checklist.some((i) => i.type === "DO" || i.type === "PRE" || i.type === "BL"), "road file: Pogranichny, road note, no delivery order");
    log("IMP 1:", await card()); await shot("A-imp-opened");
    const reqA = (await st()).requests.filter((r) => r.shipment === A);
    log("REQUESTS:", reqA.map((r) => `${r.to}[${r.keys}]`).join(" ; "), "| mails to najd:", await mails("najd"));
    await anon(); await go(`/request/?t=${reqA[0].token}`); await shot("A-sup-link");
    log("SUP LINK:", (await p.locator("main").innerText()).slice(0, 600).replace(/\n+/g, " | "));
    // dates: the EAEU tariff also asks the plant resources' release, on the exporter's phytosanitary certificate
    for (const l of ["Commercial invoice", "Packing list", "Certificate of origin", "Health certificate", "Phytosanitary certificate", "Road consignment note"]) { try { await upload(l); log("  sup sent", l); } catch (e) { log("  SUP cannot send", l, "-", e.message.split("\n")[0].slice(0, 100)); } }
    s = await file(A); log("AFTER SUPPLIER:", items(s), "| checks fail:", s.checks.filter((c) => c.state === "fail").map((c) => c.key).join(",") || "none");
    await as("trade", "dalprodukt", "p-slebedev"); await go(`/trade/shipment/?id=${A}`); log("IMP 2:", await card()); await shot("A-imp-2");
    await release();
    await as("broker", "tpartner", "p-orlov"); await go(`/broker/file/?id=${A}`); log("BRK 1:", await card()); await shot("A-brk-1");
    { const t = await p.locator("main").innerText(); ok(/The customs declaration and pre-clearance/.test(t) && !/Pre-clearance before the border/.test(t) && !/empty container goes back/.test(t) && !/shipping agent issues the delivery order/.test(t), "road journey: the pre-clearance is the declaration filed before the border; collection in road terms"); }
    // the broker waits on the importer's own item: the agriculture permit (Rosselkhoznadzor) is the importer's; the pre-clearance is
    // the declaration filed before the border, not a document
    ok(/^Waiting on Dalprodukt/.test(await card()) && /Import permit \(Rosselkhoznadzor\)/.test(await card()), "the broker waits on the importer's import permit");
    await as("trade", "dalprodukt", "p-slebedev"); await go(`/trade/shipment/?id=${A}`); log("IMP Rosselkhoznadzor:", await card());
    await next("Submit the certificate").click(); await p.waitForTimeout(400);
    await p.getByRole("button", { name: /Use an example document/ }).click();
    await p.getByRole("button", { name: /Sign and (send|add)/ }).first().click({ timeout: 5000 }); await sign(/^Sign/);
    await go(`/trade/shipment/?id=${A}`); await release();
    s = await file(A); log("AFTER IMPORTER:", items(s));
    ok(s.checklist.find((i) => i.type === "Rosselkhoznadzor")?.state === "checked", "the importer submits its import permit");
    await as("broker", "tpartner", "p-orlov"); await go(`/broker/file/?id=${A}`); { const c = await card(); log("BRK 2:", c); ok(/^Prepare the declaration/.test(c), "everything in: the broker prepares the declaration"); }
    await as("broker", "tpartner", "p-kozlova"); await go(`/broker/declaration/?id=${A}`); await shot("A-decl-sheet");
    log("SHEET:", (await p.locator("main").innerText()).slice(0, 700).replace(/\n+/g, " | "));
    await p.getByRole("button", { name: "Prepare the declaration" }).click().catch(() => log("  no Prepare button")); await p.waitForTimeout(400);
    await as("broker", "tpartner", "p-orlov"); await go(`/broker/declaration/?id=${A}`);
    await p.getByRole("button", { name: "Approve and sign" }).click().catch(() => log("  no Approve button")); await p.waitForTimeout(400);
    try { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check({ timeout: 3000 }); await d.getByRole("button", { name: "Approve declaration" }).click(); await p.waitForTimeout(3300); } catch { log("  no approve drawer"); }
    log("DECL AFTER APPROVE:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    s = await file(A); ok(s.declaration.state === "approved", "approved by the licensed broker: Sila's last step");
    await go(`/broker/file/?id=${A}`); log("BRK 3:", await card());
    await as("trade", "dalprodukt", "p-slebedev"); await go(`/trade/shipment/?id=${A}`); { const c = await card(); ok(!/Approve the duty payment|Pay the duty/.test(c) && /Nothing more is needed from you on Sila|decides (on the declaration )?in its own system/.test(c), "importer: declared, nothing more asked"); } await shot("A-imp-3");
    await as("broker", "tpartner", "p-orlov");
    await go(`/broker/file/?id=${A}`); log("BRK 4:", await card()); await shot("A-brk-4");
    await as("customs", "fts", "p-pogranichny"); await go("/customs/arrivals/"); log("POGRANICHNY ARRIVALS:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    await go(`/customs/pack/?id=${A}`); await shot("A-customs-pack"); log("POGRANICHNY PACK:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    log("NOTICES fts:", await notices("customs", "fts"));

    // ---------------- B. by air, no forwarder
    log("\n=== B. AIR: gearbox parts from Hansa, no forwarder");
    const Bid = await newFile({ importer: ["yugstroy", "p-akuznetsov"], broker: /Tamozhenny Partner/, supplier: /Hansa Antriebstechnik/, payment: /^Advance payment/, codes: ["848210000000"], mode: "Air", place: "Frankfurt", term: /CPT/ });
    s = await file(Bid); log("FILE", Bid, "post", s.post, "| checklist:", items(s), "| forwarder", s.forwarder, "| agent", s.agent);
    log("IMP 1:", await card()); await shot("B-imp-opened");
    ok(s.post === "airport" && s.checklist.some((i) => i.type === "AWB"), "air file: airport, air waybill");
    const reqB = (await st()).requests.filter((r) => r.shipment === Bid);
    log("REQUESTS:", reqB.map((r) => `${r.to}[${r.keys}]`).join(" ; "));
    await anon(); await go(`/request/?t=${reqB[0].token}`); await shot("B-sup-link");
    log("SUP LINK:", (await p.locator("main").innerText()).slice(0, 700).replace(/\n+/g, " | "));
    for (const l of ["Commercial invoice", "Packing list", "Certificate of origin", "Air waybill"]) { try { await upload(l); log("  sup sent", l); } catch (e) { log("  SUP cannot send", l, "-", e.message.split("\n")[0].slice(0, 100)); } }
    // the goods are booked: the flight left yesterday, arriving tomorrow
    await as("trade", "yugstroy", "p-akuznetsov"); await go(`/trade/shipment/?id=${Bid}`);
    await setDates(p, -1, 1);
    await anon(); await go(`/request/?t=${reqB[0].token}`);
    try { await upload("Air waybill"); log("  sup sent Air waybill"); } catch (e) { log("  SUP still cannot send Air waybill", e.message.split("\n")[0].slice(0, 100)); await shot("B-sup-awb"); }
    s = await file(Bid); log("AFTER SUPPLIER:", items(s));
    await as("trade", "yugstroy", "p-akuznetsov"); await go(`/trade/shipment/?id=${Bid}`); log("IMP 2:", await card()); await shot("B-imp-2");
    await release();
    await as("broker", "tpartner", "p-orlov"); await go(`/broker/file/?id=${Bid}`); { const c = await card(); ok(/airline's cargo agent/.test(c) && !/bill of lading|power of attorney/.test(c), "air delivery order: from the airline's cargo agent"); } await shot("B-brk-1");
    { for (const b of await p.getByRole("button", { name: /^What happens/ }).all()) await b.click(); const t = await p.locator("main").innerText(); ok(/The flight and the air waybill/.test(t) && /the airline's cargo agent issues the delivery order/.test(t) && !/empty container/.test(t), "air journey in air terms"); }

    // ---------------- C. a customs question in words, answered in words in the file's conversation with the officer
    // (a document is asked for where its problem shows, not from a question)
    const C = "SF-26-0418";
    log("\n=== C. CUSTOMS QUESTION on " + C + " (Saint Petersburg)");
    await as("customs", "fts", "p-vasiliev"); await go(`/customs/pack/?id=${C}#questions`);
    await p.getByRole("tab", { name: /^Questions/ }).click(); await p.waitForTimeout(300);
    await p.getByPlaceholder(/certificate of origin is missing/i).fill("Who made the desks? The certificate of origin names the distributor.");
    await p.getByRole("button", { name: "Send", exact: true }).click(); await p.waitForTimeout(400);
    s = await file(C); const q = s.customs.questions[s.customs.questions.length - 1];
    log("QUESTION:", JSON.stringify(q).slice(0, 300));
    ok(q?.state === "open" && !s.checklist.some((i) => i.question === q.id), "customs asks in words: no document request on the checklist");
    log("NOTICES broker:", await notices("broker", "tpartner")); log("NOTICES trade:", await notices("trade", "gorizont"));
    await as("broker", "tpartner", "p-orlov"); await go("/broker/questions/"); await shot("C-brk-questions");
    log("BRK QUESTIONS:", (await p.locator("main").innerText()).slice(0, 600).replace(/\n+/g, " | "));
    // the importer answers from its next step, in the file's conversation
    await as("trade", "gorizont", "p-sokolova"); await go(`/trade/shipment/?id=${C}`); { const c = await card(); log("IMP:", c); ok(/^Customs \(Saint Petersburg\) asks a question/.test(c), "the importer's next step is the question"); }
    await p.locator("section[aria-label='Next step']").getByRole("link", { name: "Answer" }).click(); await p.waitForTimeout(500);
    await p.getByRole("textbox", { name: "Reply" }).first().fill("Jebel Ali Distribution buys them from a maker in Dubai; its invoice is on the file.");
    await p.locator("#questions").getByRole("button", { name: "Send", exact: true }).click(); await p.waitForTimeout(400);
    s = await file(C); ok(s.customs.questions.find((x) => x.id === q.id).state === "answered", "customs question answered by the importer");
    { const n = (await st()).notices.filter((x) => x.ws === "customs"); ok(n.some((x) => /answered/.test(x.title.en) && x.post === "spb"), "the answer is a notice for Saint Petersburg"); }
    await as("customs", "fts", "p-vasiliev"); await go(`/customs/pack/?id=${C}`); await shot("C-customs-after");
    log("NOTICES visible to enezi:", (await p.evaluate(() => { const b = document.querySelector("button[aria-label='Notifications']"); return b ? b.innerText : ""; })));
    await as("customs", "fts", "p-airport"); await go("/customs/"); await p.getByRole("button", { name: "Notifications" }).click(); await p.waitForTimeout(300);
    { const t = (await p.locator("main").evaluate(() => document.body.innerText)); ok(t.includes(Bid) && !/SF-26-0416|SF-26-0418|answered/.test(t.split("Notifications")[1] ?? ""), "the airport's head sees the airport's notices only"); }
  } catch (e) { log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  console.log(out.join("\n")); console.log("errors:", errs.slice(0, 3).join(" | ") || "none");
  await browser.close(); srv.close();
})();
