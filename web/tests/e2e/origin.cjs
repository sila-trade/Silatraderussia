// Origin checks, the export declaration against the invoice, the WCO dataset, and the agency loop (measures, outcomes).
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const as = async (ws, org, person, url) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person }); await p.goto(B + url); await p.waitForTimeout(1000); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const text = () => p.locator("main").innerText();
  const ship = (s, id) => s.shipments.find((x) => x.id === id);
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.clear());
  try {

  // ---- origin: a duty-free CIS free-trade origin the certificate doesn't back
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0418#goods");
  let t = await text();
  ok(/Origin\s+Not backed/.test(t) && /The producer is registered to manufacture, not only to trade\s+Jebel Ali Distribution is registered to trade goods/.test(t) && /Not out of a free zone \(goods from one count as foreign goods\)\s+Jebel Ali Distribution is in the Jebel Ali Free Zone\s+EAEU Common Customs Law, Art\. 85, 88/.test(t), "desks: the EAEU claim isn't backed: a trader, and a free zone");
  ok(/CT-1 certificate of origin · CO-AE-26-/.test(t) && /Names the producer, a plant in the United Arab Emirates\s+Jebel Ali Distribution/.test(t) && /Duty-free: EAEU national products\s+RUB 1,087 at stake/.test(t), "desks: the certificate, the producer's registration and free zone, the duty at stake");
  await p.goto(B + "/customs/pack/?id=SF-26-0418"); await p.waitForTimeout(900);
  t = await text();
  ok(/Duty at stake: about RUB 1,087/.test(t) && /Look closely/.test(t) && /Duty-free origin claim not met/.test(t) && /Jebel Ali Distribution is registered to trade goods/.test(t), "desks: a close look, RUB 1,087 at stake, the exporter trades goods");
  await p.goto(B + "/customs/pack/?id=SF-26-0377#goods"); await p.waitForTimeout(900);
  ok(/Türkiye on the file, the invoice and the certificate \(Izmir Chamber of Commerce\); shipped from the United Arab Emirates/.test(await text()) && /Shipped from\s+United Arab Emirates/.test(await text()), "fridges: Turkish goods shipped from the UAE, certificate from Izmir");
  await as("customs", "fts", "p-ivanova", "/customs/pack/?id=SF-26-0389#goods");
  t = await text();
  ok(/Saudi Arabia on the file, the invoice and the CT-1 certificate \(Federation of Saudi Chambers\); produced by Najd Food Industries, duty-free/.test(t) && /Duty-free: EAEU national products\s+RUB [\d,]+ waived/.test(t), "dates: Saudi produce, duty-free, backed");
  // (a factory registered to make goods inside the free zone fails the claim too: server/test/rules.test.ts, origin)
  // the importer sees the check; the claim is customs' to decide: flagged, the certificate never sent back for it
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0418#checks");
  ok(/Duty-free origin claim/.test(await text()) && /Jebel Ali Distribution is registered to trade goods/.test(await text()), "importer: the origin check on its checks");
  let s = await st();
  ok(ship(s, "SF-26-0418").checklist.find((i) => i.type === "COO").state !== "needs_correction" && ship(s, "SF-26-0418").checks.find((c) => c.key === "origin").state === "warn", "desks: the claim is flagged; the certificate of origin isn't sent back");
  ok(ship(s, "SF-26-0377").checks.find((c) => c.key === "origin").state === "pass" && ship(s, "SF-26-0389").checks.find((c) => c.key === "origin").state === "pass", "fridges and dates: origin passes");
  ok(!ship(s, "SF-26-0398").checks.find((c) => c.key === "declared").detail.en.includes("origin "), "the declared check is codes and quantities only");

  // ---- the export declaration: customs asks the exporter; the answer is checked against the invoice
  // the lamps reach the post with the supplier's invoice: the supplier sends it, the importer sends it on
  await p.goto(B + "/request/?t=t-0412"); await p.waitForTimeout(900);
  await p.locator("li", { hasText: "Commercial invoice" }).getByRole("button", { name: /^Upload$/ }).first().click();
  await p.getByRole("button", { name: /Use an example document/ }).click();
  await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
  { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Sign and send" }).click(); await p.waitForTimeout(3300); }
  // the example invoice is back for a correction, so it waits; the importer sends it on by hand all the same
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412#documents");
  await p.getByRole("button", { name: "Send documents" }).first().click(); await p.waitForTimeout(400);
  if (await p.getByRole("dialog").getByRole("button", { name: "Choose documents" }).count()) await p.getByRole("dialog").getByRole("button", { name: "Choose documents" }).click();
  await p.getByRole("dialog").getByRole("checkbox", { name: "Commercial invoice" }).check(); await p.waitForTimeout(300);
  await p.getByRole("dialog").getByRole("button", { name: /^Send$/ }).click(); await p.waitForTimeout(600);
  ok(!!ship(await st(), "SF-26-0412").customs.reachedAt, "lamps: the file reaches the post with the supplier's invoice");
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0412#goods");
  t = await text();
  ok(/Export declaration/.test(t) && /Not on the file\. The export declaration filed in China states the goods and their value on leaving/.test(t), "lamps: no export declaration yet");
  // customs asks the importer's side, which passes the request on to the supplier who filed it
  await p.getByRole("button", { name: "Ask the importer for it" }).click(); await p.waitForTimeout(500);
  s = await st();
  let item = ship(s, "SF-26-0412").checklist.find((i) => i.type === "EXPORTDECL");
  ok(item && item.owner === "gorizont" && item.from === "ningbo" && item.state === "to_submit" && ship(s, "SF-26-0412").customs.questions.some((q) => q.type === "EXPORTDECL" && q.state === "open"), "lamps: the question lands with the importer, naming Ningbo, which files it");
  ok(/Asked of Gorizont Trading on/.test(await text()), "lamps: customs sees it asked");
  // (the invoice back for correction leads its next step: the request is passed on from its row in Documents)
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412#documents");
  await p.locator("main").getByRole("button", { name: "Ask Ningbo Everbright Lighting for it" }).first().click(); await p.waitForTimeout(500);
  ok(ship(await st(), "SF-26-0412").checklist.find((i) => i.type === "EXPORTDECL")?.owner === "ningbo", "lamps: the importer passes it on to Ningbo");
  // the exporter answers from its file (the invoice first, so there is something to compare)
  await as("trade", "ningbo", "p-chen", "/trade/shipment/?id=SF-26-0412#documents");
  ok(/Export declaration, asked by customs/.test(await text()), "Ningbo: the export declaration on its documents");
  // ---- 0416: the invoice under the export declaration
  s = await st();
  const c16 = ship(s, "SF-26-0416").checks.find((c) => c.key === "export");
  ok(c16 && c16.state === "fail" && /declared for export from Spain at EUR 60,480 [A-Z]{3}; the invoice says EUR 43,920 [A-Z]{3}, 27% less/.test(c16.detail.en), "tiles: the invoice is 27% under the export declaration");
  ok(ship(s, "SF-26-0415").checks.find((c) => c.key === "export").state === "pass" && ship(s, "SF-26-0353").checks.find((c) => c.key === "export").state === "pass", "tyres and the earlier tiles: export declarations agree");
  ok(ship(s, "SF-26-0416").customs.questions.some((q) => q.type === "EXPORTDECL" && q.state === "answered"), "tiles: customs' question answered with the declaration");

  // ---- WCO dataset
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0418");
  let [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Declaration data (WCO)" }).click()]);
  let j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  const gi = j.Declaration.GoodsShipment.GovernmentAgencyGoodsItem;
  ok(dl.suggestedFilename() === "SF-26-0418-wco.json" && /WCO Data Model/.test(j.dataModel) && j.Declaration.FunctionalReferenceID === "SF-26-0418", "WCO: the file downloads as a goods declaration");
  ok(gi.length === 1 && gi[0].Commodity.Classification[0].ID === "940330100000" && gi[0].Origin.CountryCode === "AE" && gi[0].Origin.TypeCode === "2" && gi[0].AdditionalDocument[0].TypeCode === "861", "WCO: goods item with code, preferential origin, certificate");
  ok(j.Declaration.DeclarationOffice.ID === "RULED" && j.Declaration.BorderTransportMeans.ModeCode === "1" && j.Declaration.GoodsShipment.TradeTerms.ConditionCode === "CFR" && j.sila.documents.length >= 4 && j.sila.checks.some((c) => c.result === "warn" && /^Duty-free as EAEU national products/.test(c.detail)), "WCO: office, mode, terms, Sila's documents and checks");
  await as("broker", "tpartner", "p-orlov", "/broker/declaration/?id=SF-26-0398");
  [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Declaration data (WCO)" }).click()]);
  j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  ok(j.Declaration.GoodsShipment.GovernmentAgencyGoodsItem.length === 2 && j.Declaration.BorderTransportMeans.ModeCode === "4", "WCO: from the broker's declaration sheet too");

  // ---- Rospotrebnadzor: measures and outcomes
  await as("agency", "rsn", "p-belova", "/agency/measures/");
  t = await text();
  ok(/^Precautionary measures/.test(t) && /In force\s*2/.test(t) && /Dried chillies and peppers/.test(t) && /Poultry meat/.test(t), "Rospotrebnadzor overview: the measures in force");
  await p.goto(B + "/agency/file/?id=SF-26-0398"); await p.waitForTimeout(900);
  // the documents were checked: their checks open on demand
  await p.getByRole("button", { name: /What Sila checked/ }).click(); await p.waitForTimeout(300);
  t = await text();
  ok(/Goods not under a precautionary measure/.test(t) && /Every consignment of dried chillies and peppers from India is sampled for aflatoxins \(RPN-PM-26-014\)/.test(t), "turmeric file: the aflatoxin measure on the chillies");
  // (Rospotrebnadzor decides on the filed declaration: an outcome its system gave before that is recorded on demand)
  ok(/Not filed in the customs system yet: the decision is on the filed declaration/.test(t) && /Record it now/.test(t) && !/Released\s+decided in your system/.test(t), "turmeric file: the goods are here; Rospotrebnadzor's outcome is its own to record");
  ok(/Refused by you once/.test(t) && /Dried red chillies/.test(t) && /RPN-OUT-26-2211/.test(t), "turmeric file: Mumbai Spice's refused consignment");
  await p.goto(B + "/agency/file/?id=SF-26-0398#goods"); await p.waitForTimeout(700);
  // (one refusal on record isn't repeated non-compliance: Resolution 6/2023, Art. 6.2 takes more than one)
  ok(/High risk\s+First import by Dalprodukt/.test(await text()) && !/consignments from Mumbai Spice Exports refused/.test(await text()), "turmeric goods: high risk from the first import; one refusal on record doesn't raise it");
  // a new measure on dates from Saudi Arabia covers the dates file
  await p.goto(B + "/agency/measures/"); await p.waitForTimeout(800);
  await p.getByRole("button", { name: "Add a measure" }).click();
  await p.getByLabel("Product").fill("Dates");
  await p.getByLabel("HS code (4 or 6 digits)").fill("0804");
  await p.getByLabel("From").selectOption("SA");
  await p.getByLabel("Your reference").fill("RPN-PM-26-021");
  await p.getByLabel("Hazard").fill("pesticide residues");
  await p.getByRole("button", { name: "Add the measure" }).click(); await p.waitForTimeout(500);
  t = await text();
  ok(/In force\s*3/.test(t) && /Every consignment of dates from Saudi Arabia is sampled for pesticide residues/.test(t) && /1 file/.test(t), "measures: added, covering one file");
  await p.goto(B + "/agency/file/?id=SF-26-0389"); await p.waitForTimeout(900);
  await p.getByRole("button", { name: "Plan now" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Why this plan" }).click(); await p.waitForTimeout(200);
  t = await text();
  ok(/Plan on arrival\s+Samples for the lab after the visual inspection; the food held until the results\s+Required by law/.test(t) && /RPN-PM-26-021/.test(t) && /dates from Saudi Arabia is sampled for pesticide residues/i.test(t), "dates file: the measure decides the plan");
  await as("trade", "dalprodukt", "p-slebedev", "/trade/shipment/?id=SF-26-0389#customs");
  t = await text();
  ok(/Every consignment of dates from Saudi Arabia is sampled for pesticide residues/.test(t) && /RPN-PM-26-021/.test(t), "importer: the measure on its file");
  s = await st();
  ok(ship(s, "SF-26-0389").events.some((e) => /Rospotrebnadzor measure RPN-PM-26-021/.test(e.action.en)) && s.notices.some((n) => n.org === "dalprodukt" && /Rospotrebnadzor measure/.test(n.title.en)), "the measure is on the file's history, and the importer is told");
  // a suspension raises a customs signal
  await as("agency", "rsn", "p-belova", "/agency/measures/");
  await p.getByRole("button", { name: "Add a measure" }).click();
  await p.getByLabel("Product").fill("Turmeric");
  await p.getByLabel("HS code (4 or 6 digits)").fill("091030");
  await p.getByLabel("From").selectOption("IN");
  await p.getByLabel("Your reference").fill("RPN-PM-26-022");
  await p.getByLabel("Hazard").fill("lead chromate");
  await p.getByLabel("Suspend imports").check();
  await p.getByRole("button", { name: "Add the measure" }).click(); await p.waitForTimeout(500);
  await as("customs", "fts", "p-ivanova", "/customs/pack/?id=SF-26-0398");
  ok(/Rospotrebnadzor measure RPN-PM-26-022: Imports of turmeric from India are suspended: lead chromate/.test(await text()), "customs: a signal for the suspension");
  // lifting it
  await as("agency", "rsn", "p-belova", "/agency/measures/");
  const row = p.locator("li", { hasText: "RPN-PM-26-022" });
  await row.getByRole("button", { name: "Lift" }).click(); await p.waitForTimeout(400);
  t = await text();
  ok(/Lifted\s*1/.test(t) && /In force\s*3/.test(t), "measures: lifted");
  // Minpromtorg records a refusal from its system on the fridges; it goes on Jebel Ali's record
  await as("agency", "rpn", "p-smirnova", "/agency/file/?id=SF-26-0377");
  await p.getByRole("button", { name: "Record it now" }).click(); await p.waitForTimeout(300);
  ok(/Record the outcome decided in your system/.test(await text()), "fridges: Minpromtorg can record the outcome");
  await p.getByLabel("Refused: re-export within 2 weeks").check();
  await p.getByLabel("Reference").last().fill("MPT-RX-26-0712");
  await p.getByLabel("Reason").fill("Energy label missing on the 300 L freezers");
  await p.getByRole("button", { name: "Record the outcome" }).click(); await p.waitForTimeout(500);
  // (recorded before the declaration is filed: what is still open is said, and the agency records it anyway)
  if (await p.getByRole("button", { name: "Record it anyway" }).count()) { await p.getByRole("button", { name: "Record it anyway" }).click(); await p.waitForTimeout(500); }
  t = await text();
  ok(/Refused: re-export within 2 weeks\s+decided in your system · MPT-RX-26-0712/.test(t) && /Refused by you once/.test(t), "fridges: refused, on the supplier's record");
  s = await st();
  ok((s.orgs.jebel.refused ?? []).some((r) => r.ref === "MPT-RX-26-0712" && r.file === "SF-26-0377") && ship(s, "SF-26-0377").events.some((e) => /Minpromtorg recorded the outcome from its system: Refused/.test(e.action.en)), "fridges: the refusal on Jebel Ali's record and the file's history");
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0377#customs");
  ok(/Ministry of Industry and Trade \(Minpromtorg\)\s+Refused[\s\S]*Decided in its own system: re-export within 2 weeks · MPT-RX-26-0712/.test(await text()), "importer: the outcome with Minpromtorg's reference");
  } catch (e) { out.push("ERROR " + e.message.split("\n")[0]); await p.screenshot({ path: "origin-error.png", fullPage: true }); }

  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.slice(0, 3).join(" | ") : "none");
  await br.close(); srv.close();
})();
