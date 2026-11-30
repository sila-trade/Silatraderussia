// Stage 2, a food import by sea on open account, with an eBL: Kolos's logistics coordinator opens a file for
// basmati rice from India. The supplier and its forwarder finish sign-up from their links and Sila verifies them (the
// supplier from the checklist it gives, on record as the producer). The supplier sends its documents (the health
// certificate's reference is required by law, so the form takes it); the importer sends the certificate back once for the
// batches it covers, so Rospotrebnadzor can match it to the packing list; the forwarder issues an eBL to order that the supplier endorses once paid and the importer
// surrenders for the delivery order; customs reviews it before arrival; the authorised signatory approves the declaration,
// Sila's last step; the broker files it and records Rospotrebnadzor's release from its notice. Messages go both ways on the file and
// between the broker and its client.
const { T, K } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("rice", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail, B } = k;
  const F = flows(k);
  const f = { ...C.RICE };
  // dates on the documents, from today in Russia
  const D = { inv: day(-2), pl: day(-2), coo: day(-1), hc: day(-1), phyto: day(-1), etd: day(0), eta: day(16) }; // the vessel sails today; the voyage is compressed to the day it berths
  for (const l of f.lines) { l.produced = day(l.producedDays); l.expires = day(l.expiresDays); }
  f.invoiceNo = "SAA/EXP/26-27/0418"; f.marks = "KOLOS / RUSSIA / BASMATI";

  const col = await k.as(C.KOLOS.colleague.email, /\/trade\//);
  const imp = await k.as(C.KOLOS.personEmail, /\/trade\//);
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const clerk = await k.as(C.BROKER.clerk.email, /\/broker\//);
  const officer = await k.as(C.CUSTOMS.spbOfficer.email, /\/customs\//);
  const head = await k.as(C.CUSTOMS.spbHead.email, /\/customs\//);
  const desk = await k.as(C.CUSTOMS.desk.email, /\/customs\//);
  const adm = k.admin;

  // ---------------------------------------------------------------- the file
  const o = await F.openFile(col, f, { payment: /open account/i, bill: /^Electronic bill of lading/, mode: /^Sea$/, etd: D.etd, eta: D.eta, incoterm: "CFR", tag: "rice" });
  const id = o.id; ctx.rice = { id, sup: o.sup?.id, fwd: o.fwd?.id, supTok: o.supTok, fwdTok: o.fwdTok };
  ok(/^SF-\d{2}-\d{5}$/.test(id ?? "") && o.s?.payment === "open" && o.s?.post === "spb" && !!o.supTok && !!o.fwdTok, `${C.KOLOS.colleague.name} opens ${id}: ${f.goods} from India on open account to Saint Petersburg, the supplier and the forwarder each on a link (${o.s?.payment}, ${o.s?.post}, ${!!o.supTok}, ${!!o.fwdTok})`);
  await shot(col, "rice-file-opened");
  // a word to the supplier on the file, before anything is sent
  await F.message(col, `/trade/shipment/?id=${id}#messages`, "Dear Rajesh, file opened for PO SAN-PO-2026-118. Please upload the invoice, packing list and certificates here; the health certificate must carry the EIC verification code.", "Shree Annapurna");

  // ---------------------------------------------------------------- the forwarder signs up from its link; the supplier works from its own; Sila checks both
  // the eBL agreed is issued to the supplier's order: the supplier registers from its link first
  const sp = await F.claim(o.supTok, f.supplier);
  const fw = await F.claim(o.fwdTok, f.forwarder, { title: "Certificate of incorporation", number: f.forwarder.reg, date: day(-2200), issuer: "Registrar of Companies, Mumbai", place: "Ministry of Corporate Affairs, India", activity: "freight forwarding" });
  // the supplier verifies its company once, from its link: its extract, who signs, the account its invoices are paid to
  ok(await k.giveChecklist(sp, `/request/?t=${o.supTok}`, k.PW, { registryNo: f.supplier.reg, authority: "Registrar of Companies, Delhi and Haryana", issued: day(-30),
    signatory: f.supplier.contact, title: f.supplier.role, iban: "50200012345678", bank: "HDFC Bank, HDFCINBBDEL" }), `${f.supplier.name} gives its registry extract, signatory and account, signed`);
  await go(adm, "/admin/verifications/", 1500);
  await shot(adm, "rice-sila-verifications");
  // Sila's reviewer verifies both; the supplier's extract shows it mills the rice it sells
  await k.verifyApp(adm, f.supplier.name, `MCA21 master data, ${f.supplier.reg}: active, rice milling and export`, "maker");
  await k.verifyApp(adm, f.forwarder.name, `MCA21 master data, ${f.forwarder.reg}: active, freight forwarding`);
  const ver = await until(col, (st) => [o.sup?.id, o.fwd?.id].every((x) => st.orgs[x]?.verified === "verified") && st.orgs[o.sup?.id]?.activity === "maker");
  ok([o.sup?.id, o.fwd?.id].every((x) => ver.orgs[x]?.verified === "verified") && ver.orgs[o.sup?.id]?.activity === "maker", "Sila verifies the supplier, on record as the producer, and the forwarder, signed");
  await go(adm, "/admin/monitoring/", 1500); await shot(adm, "rice-sila-monitoring");

  // ---------------------------------------------------------------- the supplier's documents, printed and sent from its link
  const supTok = o.supTok;
  await go(sp, `/request/?t=${supTok}`);
  ok(T(/file opened for PO SAN-PO-2026-118/).test(await main(sp)), "the importer's message is on the supplier's link");
  await shot(sp, "rice-supplier-link");
  await F.onLink(sp, supTok, "Commercial invoice", await k.pdf("rice-invoice.pdf", C.invoice(f, { number: f.invoiceNo, date: D.inv, payment: "Telegraphic transfer, 30 days from B/L" })), F.invoiceFields(f, f.invoiceNo, D.inv, "RUB"), f.supplier.contact);
  await F.onLink(sp, supTok, "Packing list", await k.pdf("rice-packing.pdf", C.packing(f, { number: "SAA/PL/0418", date: D.pl })), F.packingFields(f, "SAA/PL/0418", D.pl), f.supplier.contact);
  // (no certificate of origin: rice from India needs none, the invoice stating its origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  await go(sp, `/request/?t=${supTok}`);
  ok(!(await sp.locator("li").filter({ hasText: T("Certificate of origin") }).count()), "the supplier's link asks no certificate of origin: the invoice states the rice's origin");
  // the health certificate: its code to verify it with the issuer is required, the batches it covers good to add; the
  // first copy lists none
  const batches = f.lines.map((l) => l.batch).join(", ");
  const hc = (withBatches) => C.certificate(f, { title: "Health certificate for export of food", number: "EIC/HC/KNL/26/10944", date: D.hc, issuer: "Export Inspection Council of India", issuerColor: "#1e5a3a",
    lines: ["Ministry of Commerce and Industry, Government of India", "Export Inspection Agency, Kochi-Karnal"],
    text: "The products described were produced, processed and stored under conditions that meet the food safety requirements of India and of the importing country, were found fit for human consumption and are free from pests. Verify at eic.gov.in with code EIC-HC-KNL-10944-7Q2.",
    extra: [["Latest production", f.lines[0].produced], ...(withBatches ? [["Batches", batches]] : [])] });
  await F.onLink(sp, supTok, "Health certificate", await k.pdf("rice-health-v1.pdf", hc(false)), async (p) => {
    await F.certFields("EIC/HC/KNL/26/10944", "Export Inspection Council of India", day(120), D.hc)(p);
    const form = await p.locator("[role=dialog]").last().innerText();
    ok(T(/Required in Russia, to check the certificate with the authority that issued it/).test(form), "the certificate's code to verify it is required, with why");
    if (await p.locator("#e-verifyRef").count()) await p.fill("#e-verifyRef", "EIC-HC-KNL-10944-7Q2");
  }, f.supplier.contact).then(async () => { await sp.waitForTimeout(300); });
  await F.onLink(sp, supTok, "Phytosanitary certificate", await k.pdf("rice-phyto.pdf", C.certificate(f, { title: "Phytosanitary certificate", number: "PQ/MUM/26/77412", date: D.phyto, issuer: "Plant Quarantine Station, Mumbai", issuerColor: "#335c2e",
    lines: ["Directorate of Plant Protection, Quarantine and Storage", "Government of India"], text: "This is to certify that the plants or plant products described have been inspected and found free from quarantine pests, and conform with the phytosanitary requirements of the importing country." })),
    F.certFields("PQ/MUM/26/77412", "Plant Quarantine Station, Mumbai", day(60), D.phyto), f.supplier.contact);
  const sent = await until(col, (st) => ["INV", "PL", "HEALTH", "PHYTO"].every((t) => F.item(st, id, t)?.doc));
  ok(["INV", "PL", "HEALTH", "PHYTO"].every((t) => F.item(sent, id, t)?.doc), `the supplier's four documents are on the file (${["INV", "PL", "HEALTH", "PHYTO"].map((t) => `${t} ${F.item(sent, id, t)?.state}`).join(", ")})`);

  // the importer reads the health certificate and sends it back: it lists no batches to match the packing list
  await go(imp, `/trade/shipment/?id=${id}#documents`, 2000);
  await shot(imp, "rice-importer-documents");
  const done = imp.getByRole("button", { name: T(/^Done/) });
  if (await done.count()) { await done.first().click(); await imp.waitForTimeout(400); }
  const back = imp.locator("li").filter({ hasText: T("Health certificate") }).getByRole("button", { name: T(/Return for correction|Send back/) });
  if (await back.count()) {
    await back.first().click(); await imp.waitForTimeout(400);
    await imp.locator("[role=dialog] textarea").fill("В сертификате не указаны партии: Роспотребнадзор сверяет сертификат с упаковочным листом. Пришлите экземпляр с перечнем партий.");
    await imp.locator("[role=dialog]").getByRole("button", { name: T("Send back") }).click(); await imp.waitForTimeout(800);
    const r = await until(col, (st) => F.item(st, id, "HEALTH")?.state === "needs_correction");
    ok(F.item(r, id, "HEALTH")?.state === "needs_correction", "the importer sends the health certificate back, with the reason");
    const m = await mail(f.supplier.email, /correct|back|Health/i);
    ok(!!m, `the supplier is e-mailed (${m?.subject ?? "no mail"})`);
    await F.onLink(sp, supTok, "Health certificate", await k.pdf("rice-health-v2.pdf", hc(true)),
      async (p) => { await F.certFields("EIC/HC/KNL/26/10944", "Export Inspection Council of India", day(120), D.hc)(p); if (await p.locator("#e-verifyRef").count()) await p.fill("#e-verifyRef", "EIC-HC-KNL-10944-7Q2"); if (await p.locator("#e-produced").count()) await p.fill("#e-produced", f.lines[0].produced); if (await p.locator("#c-batches").count()) await p.fill("#c-batches", batches); }, f.supplier.contact);
    const fixed = await until(col, (st) => F.item(st, id, "HEALTH")?.state === "checked");
    ok(F.item(fixed, id, "HEALTH")?.state === "checked", "the supplier sends the certificate listing the batches; it is checked");
  } else ok(false, `the importer has no way to send the health certificate back: ${await seen(imp)}`);

  // ---------------------------------------------------------------- what came in, released to the broker, customs and Rospotrebnadzor
  const held = await k.state(brk);
  ok(!!F.item(held, id, "INV")?.held, "the broker doesn't see the supplier's documents yet: they reach the importer first");
  await F.release(imp, id, [/^Customs/]);
  const rel1 = await until(brk, (st) => !F.fileOf(st, id)?.checklist.some((i) => i.held && i.doc));
  ok(!!F.fileOf(rel1, id) && !F.fileOf(rel1, id).checklist.some((i) => i.held && i.doc), "the importer releases them to the broker, customs at Saint Petersburg and Rospotrebnadzor, signed");

  // ---------------------------------------------------------------- customs before arrival: every officer sees it; each desk opens on its own post
  await go(desk, "/customs/", 1800);
  await shot(desk, "rice-customs-desk");
  await go(officer, "/customs/", 1800);
  ok((await main(officer)).includes(id), `the officer's desk lists the file at their own post, nobody assigns it: ${await seen(officer)}`);
  await go(officer, `/customs/pack/?id=${id}`, 2200);
  await shot(officer, "rice-customs-pack");
  ok(T(/milled rice/i).test(await main(officer)), "the officer opens the shared file before arrival (the importer sees the visit)");
  const review = officer.getByRole("button", { name: T(/Mark reviewed|Review before arrival|Reviewed/) });
  if (await review.count()) {
    await review.first().click(); await officer.waitForTimeout(1200);
    const rv = await until(col, (st) => !!F.fileOf(st, id)?.customs?.reviewed);
    ok(!!F.fileOf(rv, id)?.customs?.reviewed, "the officer marks it reviewed before arrival, signed; the importer is told");
  } else ok(false, `the officer can't mark it reviewed: ${await seen(officer)}`);

  // ---------------------------------------------------------------- the eBL: drafted, approved, issued to order, endorsed when paid
  const fwTok = o.fwdTok;
  await go(fw, `/request/?t=${fwTok}`);
  await fw.getByRole("link", { name: T(/^(Issue the bill of lading|Issue it in Sila|Issue the eBL in Sila)$/) }).click(); await fw.waitForURL(/(request|trade)\/bl/); await fw.waitForTimeout(1200);
  const fillForm = fw.getByRole("button", { name: T(/Fill in the form/) });
  if (await fillForm.count()) { await fillForm.click(); await fw.waitForTimeout(500); }
  const sharedBox = fw.locator("label").filter({ hasText: T("Part of a shared container") }).locator("input[type=checkbox]");
  if (await sharedBox.count() && await sharedBox.isChecked()) { await sharedBox.uncheck(); await fw.waitForTimeout(300); }
  // the form states no container until someone does (the packing list may): the forwarder adds its own
  if (!(await fw.locator("#bl-c0").count())) { await fw.getByRole("button", { name: T("Add a container") }).click().catch(() => {}); await fw.waitForTimeout(300); }
  const ids = await fw.locator("main input, main select, main textarea").evaluateAll((xs) => xs.map((x) => x.id).filter(Boolean));
  for (const [sel, v] of [["#bl-number", f.bl], ["#bl-booking", f.booking], ["#bl-vessel", f.vessel], ["#bl-voyage", f.voyage], ["#bl-p0", "960"], ["#bl-w0", "24288"], ["#bl-m0", "28.4"], ["#bl-c0", f.container], ["#bl-s0", f.seal], ["#bl-marks", f.marks]]) if (ids.includes(sel.slice(1))) await fw.fill(sel, v); await k.blPort(fw, f.pol);
  await shot(fw, "rice-bl-draft");
  await fw.getByRole("button", { name: T(/Send to Shree Annapurna/) }).click(); await fw.waitForTimeout(1500);
  await go(sp, `/request/?t=${supTok}`);
  await sp.getByRole("button", { name: T("Approve the draft") }).click(); await sp.waitForTimeout(1200);
  await go(fw, `/request/bl/?t=${fwTok}`);
  await fw.locator("label").filter({ hasText: T("eBL to order") }).click();
  // a forwarder abroad names its agent at Saint Petersburg, who issues the delivery order there
  await fw.selectOption("#bl-agent", "__new"); await fw.fill("#bl-agent-name", f.agent.name); await fw.fill("#bl-agent-email", f.agent.email);
  const terms = fw.getByText(T("We accept Sila's eBL terms"), { exact: false });
  if (await terms.count()) await terms.first().click();
  await fw.getByRole("button", { name: T(/Sign and issue/) }).click(); await fw.waitForTimeout(400);
  await F.sign(fw, f.forwarder.contact);
  const issued = await until(col, (st) => Object.values(st.docs).some((d) => d.ebl && d.number === f.bl), 20000);
  const ebl = Object.values(issued.docs).find((d) => d.ebl && d.number === f.bl);
  ok(ebl?.ebl?.state === "active" && ebl.ebl.holder === o.sup?.id, `the forwarder issues the eBL ${f.bl} to order, signed; the supplier holds title`);
  await shot(fw, "rice-ebl-issued");
  // the public eBL page and the verifier: anyone can check it by its number
  const pub = await k.page("public");
  await go(pub, "/verify/", 1500);
  await pub.locator("main input").first().fill(f.bl); await pub.keyboard.press("Enter"); await pub.waitForTimeout(2500);
  // (who holds the title stays between the eBL's parties: the public lookup names who issued it)
  ok(T(/Found on Sila[\s\S]*WCFF2609881[\s\S]*Westcoast Freight Forwarders/).test(await main(pub)) && !T(/held by/).test(await main(pub)), `anyone can look the eBL up by its number: who issued it, not who holds it (${(await main(pub)).match(/held by\s+[^\n]+/)?.[0] ?? "not found"})`);
  await shot(pub, "rice-ebl-public");
  // paid by transfer: the supplier endorses the eBL to the importer
  await go(sp, `/request/?t=${supTok}`);
  const sTerms = sp.getByText(T("We accept Sila's eBL terms"), { exact: false });
  if (await sTerms.count()) await sTerms.first().click();
  await sp.getByRole("button", { name: T(/^(Endorse|Hand over) to Колос/) }).click(); await sp.waitForTimeout(400);
  await F.sign(sp, f.supplier.contact);
  const endorsed = await until(col, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.holder === F.fileOf(st, id)?.importer, 20000);
  ok(Object.values(endorsed.docs).find((d) => d.number === f.bl)?.ebl?.holder === F.fileOf(endorsed, id)?.importer, "once paid, the supplier endorses the eBL to Kolos, signed: title passes");

  // ---------------------------------------------------------------- the importer's own, the broker's approvals, messages
  // the importer's signature authentication is its company paper, kept once and used on every file
  const sig = F.item(await k.state(col), id, "SIG");
  ok(!sig || sig.state === "checked", `the importer's signature authentication comes from its company papers (${sig ? sig.state : "not asked per file"})`);
  // Rosselkhoznadzor's import permit is the importer's to bring, decided in Rosselkhoznadzor's own system: it puts it on the file with its reference
  const rsnItem = F.item(await k.state(col), id, "IMPPERMIT");
  if (rsnItem) await F.onFile(col, "/trade/shipment/", id, rsnItem.label?.en ?? "Import permit (Rosselkhoznadzor)", await k.pdf("rice-rsn.pdf", C.russiaPaper(C.KOLOS, { title: "Agricultural import permit", titleRu: "Разрешение на ввоз подкарантинной продукции", number: "RSN-PR-26-30417", date: day(0), validUntil: day(30), issuer: "Federal Service for Veterinary and Phytosanitary Surveillance", issuerRu: "Россельхознадзор", text: "Permission to import 24,000 kg of milled rice from India, subject to phytosanitary inspection on arrival.", textRu: "Разрешает ввоз шлифованного риса из Индии." })),
    F.certFields("RSN-PR-26-30417", "Rosselkhoznadzor, plant resources", day(30), day(0)), "the importer");
  // the broker confirms the tariff codes it will declare
  await go(brk, `/broker/file/?id=${id}#goods`, 2000);
  const confirm = brk.getByRole("button", { name: T(/Confirm the codes/) });
  if (await confirm.count() && await confirm.first().isEnabled()) {
    await confirm.first().click(); await brk.waitForTimeout(1200);
    const cc = await until(brk, (st) => !!F.fileOf(st, id)?.codes);
    ok(!!F.fileOf(cc, id)?.codes, "the broker confirms the 12-digit codes it will declare");
  } else ok(false, `the broker can't confirm the codes: ${await seen(brk, 30)}`);
  await shot(brk, "rice-broker-goods");
  // the broker and its client talk outside any file, and on the file
  await go(brk, "/broker/messages/", 1500);
  await shot(brk, "rice-broker-messages");
  await F.message(brk, `/broker/file/?id=${id}#messages`, "Anatoly, Rospotrebnadzor has booked samples on arrival. Please keep the truck for the cold store ready; we file as soon as the delivery order is in.");
  const heard = await until(imp, (st) => st.messages.some((m) => /cold store ready/.test(m.text.en)));
  ok(heard.messages.some((m) => /cold store ready/.test(m.text.en)), "the broker's message on the file reaches the importer");
  await F.message(imp, `/trade/shipment/?id=${id}#messages`, "Thank you Grigory. The truck is booked with Neva Cold Chain for the morning after discharge.");

  // ---------------------------------------------------------------- arrival: the date firms up, the eBL surrendered, the delivery order
  await go(fw, `/request/?t=${fwTok}`);
  // the voyage, compressed: the vessel berths (the delivery order, and the eBL surrendered for it, follow the arrival)
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  const moscowDay = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(iso)) : "");
  const moved = await until(col, (st) => moscowDay(F.fileOf(st, id)?.eta) === day(0));
  ok(moscowDay(F.fileOf(moved, id)?.eta) === day(0), "the forwarder updates the arrival date: the vessel berths today; everyone on the file is told");
  // the agent the forwarder named at Saint Petersburg: the delivery order, from its own link
  const named = await until(col, (st) => st.requests.some((r) => r.shipment === id && st.orgs[r.to]?.email === f.agent.email));
  const agReq = named.requests.find((r) => r.shipment === id && named.orgs[r.to]?.email === f.agent.email);
  ok(F.fileOf(named, id)?.agent === agReq?.to, `the forwarder's agent at Saint Petersburg, ${f.agent.name}, is the file's shipping agent with its own link`);
  // the eBL is surrendered to it for delivery: it registers from its link first
  const ag = await F.claim(agReq?.token, f.agent);
  // what came in reaches the importer first: it sends the eBL on to its broker and customs, then surrenders it
  await F.release(col, id, [/^Customs/]);
  if (await F.press(col, `/trade/shipment/?id=${id}`, /^Surrender to ООО «Нева Бридж Шиппинг»/)) {
    await signHere(col, k.PW, "Surrender for delivery");
    const gone = await until(col, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.state !== "active", 20000);
    ok(Object.values(gone.docs).find((d) => d.number === f.bl)?.ebl?.steps.some((x) => x.kind === "surrendered"), "the importer surrenders the eBL to the agent for delivery, signed");
  } else ok(false, `the importer can't surrender the eBL: ${await seen(col, 30)}`);
  // the agent accepts the surrender once its charges are settled (or refuses it, saying why), signed: then it issues the
  // delivery order
  await go(ag, `/request/?t=${agReq?.token}`);
  const take = ag.getByRole("button", { name: T("Accept the surrender") });
  if (await take.count()) {
    await take.click(); await ag.waitForTimeout(400); await F.sign(ag, f.agent.contact);
    const took = await until(col, (st) => Object.values(st.docs).find((d) => d.number === f.bl)?.ebl?.state === "surrendered", 20000);
    ok(Object.values(took.docs).find((d) => d.number === f.bl)?.ebl?.state === "surrendered", `${f.agent.name} accepts the surrender, signed: the eBL is spent`);
  } else ok(false, `the agent has no surrender to accept: ${await seen(ag, 30)}`);
  const dor = C.certificate(null, { title: "Delivery order", number: "GBSA-DO-26-9881", date: day(0), issuer: f.agent.name, issuerColor: f.agent.color, lines: f.agent.addr,
    text: `To the terminal operator, Saint Petersburg: please deliver container ${f.container} (${f.vessel} ${f.voyage}, B/L ${f.bl}) to ${C.KOLOS.name} or their broker ${C.BROKER.name}. Charges paid; eBL surrendered.` });
  await F.onLink(ag, agReq?.token, "Delivery order", await k.pdf("rice-do.pdf", dor), async (p) => { await p.fill("#e-number", "GBSA-DO-26-9881"); }, f.agent.contact);
  await until(col, (st) => F.item(st, id, "DO")?.state === "checked");
  await F.release(col, id, [/^Customs/]);

  // ---------------------------------------------------------------- declared: Sila's last step; Rospotrebnadzor's release follows in its own system
  const ready = await until(brk, (st) => F.fileOf(st, id)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(F.fileOf(ready, id)?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${F.fileOf(ready, id)?.checklist.filter((i) => i.state !== "checked").map((i) => i.type).join(", ") || "all"})`);
  ok(!F.item(ready, id, "FOOD"), "Rospotrebnadzor's food release isn't on the file: Rospotrebnadzor gives it in its own system after the declaration");
  await F.declare(clerk, brk, id);
  await go(brk, `/broker/declaration/?id=${id}`, 1800);
  const wco = brk.getByRole("button", { name: T(/WCO|Download the declaration data/) });
  if (await wco.count()) {
    const [dl] = await Promise.all([brk.waitForEvent("download", { timeout: 15000 }).catch(() => null), wco.first().click()]);
    ok(!!dl, `the broker downloads the declaration data in the WCO data model (${dl?.suggestedFilename() ?? "no file"})`);
  } else ok(false, `no WCO download on the declaration sheet: ${await seen(brk, 20)}`);
  await go(col, `/trade/shipment/?id=${id}`, 1800);
  ok(T(/Mark the goods released once customs releases them/).test(await main(col)), `${id} is declared: its one step left is the importer marking the goods released`);
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  await shot(col, "rice-done");
  await go(col, `/trade/shipment/?id=${id}#history`, 2000);
  await shot(col, "rice-history");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await k.filed(brk, id, "10216170/DDMMYY/0000921", imp);
  await shot(brk, "rice-filed");
  void [B];
});
