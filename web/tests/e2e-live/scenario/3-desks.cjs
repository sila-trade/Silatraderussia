// Stage 3, office furniture from China under a letter of credit: Prostor's purchasing manager opens the file and asks
// Банк ВТБ, through a link, for the credit, which the bank uploads there. The supplier, on its link, sends its
// documents; the broker sends the certificate of origin back once; the forwarder uploads the paper house bill it issued,
// to the bank's order, naming its agent at Saint Petersburg; the documents reach the bank with the last of them; Prostor shares
// the shipping documents with Банк ВТБ, which examines and pays in its own system; customs' valuation officer asks the
// broker a question; the shipping agent issues the delivery order; Prostor records the bank's release of the documents;
// the authorised signatory approves the declaration, Sila's last step.
const { T, K } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("desks", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail, B } = k;
  const F = flows(k);
  const f = { ...C.DESKS };
  const amount = C.total(f.lines);
  f.invoiceNo = "JX-EXP-2026-0731"; f.marks = "PROSTOR / RUSSIA / 1-360";
  const D = { inv: day(-3), pl: day(-3), coo: day(-2), etd: day(0), eta: day(24) }; // the vessel sails today; the voyage is compressed to the day it berths

  const col = await k.as(C.PROSTOR.colleague.email, /\/trade\//);
  const imp = await k.as(C.PROSTOR.personEmail, /\/trade\//);
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const clerk = await k.as(C.BROKER.clerk.email, /\/broker\//);
  const valuer = await k.as(C.CUSTOMS.spbValuer.email, /\/customs\//);

  // ---------------------------------------------------------------- the file, paid by letter of credit; the bank uploads the credit from its link
  const o = await F.openFile(col, f, { payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, etd: D.etd, eta: D.eta, incoterm: "FOB", tag: "desks" });
  const id = o.id; ctx.desks = { id, sup: o.sup?.id, fwd: o.fwd?.id, supTok: o.supTok, fwdTok: o.fwdTok };
  ok(o.s?.payment === "lc" && !!o.s?.checklist.some((i) => i.type === "LC" && i.owner === o.s.importer) && !!o.supTok && !o.fwdTok, `${C.PROSTOR.colleague.name} opens ${id}, paid by letter of credit: the credit is Prostor's to bring`);
  await shot(col, "desks-file-opened");
  const DB = C.BANKS.gorizont;
  await k.shareWithBank(col, k.PW, id, { name: DB.name, email: DB.email, ask: ["Letter of credit"] });
  // a bank not on Sila isn't e-mailed by Sila: Prostor's next step is to send it the link, which it does by its own e-mail
  const bankUrl = await k.bankLink(col, id, DB.email);
  await go(col, `/trade/shipment/?id=${id}`, 1800);
  // (its next step, or the bank card's line where something else of its own comes first)
  const step = await main(col);
  ok(!!bankUrl && (T(/Send Банк ВТБ the link to this file/).test(step) && T(/It sends the letter of credit there/).test(step) || T(/Sila doesn't e-mail it, so send it the link/).test(step)) && !(await k.mailTo(DB.email)),
    `Prostor asks Банк ВТБ for the credit through a link it sends the bank; Sila doesn't e-mail a bank that isn't on Sila (${step.split("\n").slice(0, 8).join(" / ")})`);
  await shot(col, "desks-send-bank-link");
  const bm = bankUrl ? { link: k.local(bankUrl) } : undefined;
  const bk = await k.page("gorizont"); bk.link = bm?.link ? new URL(bm.link).searchParams.get("t") : undefined;
  if (bk.link) await k.creditOnLink(bk, bk.link, DB.officer, { number: f.lc.ref, date: day(-1), bank: `${DB.name}`, currency: "RUB", amount, latest: day(f.lc.latestDays), expiry: day(f.lc.expiryDays),
    calls: ["Commercial invoice", "Packing list", "Certificate of origin", "Bill of lading"] });
  const credited = await until(col, (st) => !!F.item(st, id, "LC")?.doc);
  const lc = credited.docs[F.item(credited, id, "LC")?.doc];
  ok(lc?.number === f.lc.ref && lc?.total === amount, `Банк ВТБ uploads its credit ${f.lc.ref} for ${amount} ₽ from its link, signed`);
  await shot(bk, "desks-bank-credit");
  // the credit in, the forwarder is asked for the bill of lading the credit calls for
  const fwAsked = await until(col, (st) => st.requests.some((r) => r.shipment === id && r.to === o.fwd?.id));
  o.fwdTok = fwAsked.requests.find((r) => r.shipment === id && r.to === o.fwd?.id)?.token; ctx.desks.fwdTok = o.fwdTok;
  ok(!!o.fwdTok, "the credit in, the forwarder gets its request link for the bill of lading");

  // ---------------------------------------------------------------- the supplier's documents from its link
  const sp = await k.page("jiaxin"); sp.link = o.supTok;
  await F.onLink(sp, o.supTok, "Commercial invoice", await k.pdf("desks-invoice.pdf", C.invoice(f, { number: f.invoiceNo, date: D.inv, payment: `Irrevocable documentary credit ${f.lc.ref}, Банк ВТБ` })), F.invoiceFields(f, f.invoiceNo, D.inv, "RUB"), f.supplier.contact);
  await F.onLink(sp, o.supTok, "Packing list", await k.pdf("desks-packing.pdf", C.packing(f, { number: "JX-PL-2026-0731", date: D.pl })), F.packingFields(f, "JX-PL-2026-0731", D.pl), f.supplier.contact);
  const cooSpec = (consignee) => { const x = C.origin({ ...f, importer: consignee }, { number: "CCPIT-FS-26-40177", date: D.coo, chamber: "CCPIT Foshan Sub-Council", issuedIn: "China", chamberColor: "#8a2a2a" }); return x; };
  await F.onLink(sp, o.supTok, "Certificate of origin", await k.pdf("desks-origin-v1.pdf", cooSpec({ name: "TO ORDER", addr: ["Russia"] })),
    async (p) => { await p.fill("#e-number", "CCPIT-FS-26-40177"); if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", "CCPIT Foshan Sub-Council"); if (await p.locator("#e-issuedIn").count()) await p.selectOption("#e-issuedIn", "CN"); await F.originLines(f)(p); }, f.supplier.contact);
  await until(col, (st) => ["INV", "PL", "COO"].every((t) => F.item(st, id, t)?.doc));
  // the importer reads the certificate before it goes on: it should name the consignee, as the credit asks. (The
  // certificate only the credit calls for, the invoice stating the origin, goes to the bank alone: the broker and
  // customs don't use it, engine.ts creditOnly; the bank examines it, UCP 600 Art. 14)
  await go(col, `/trade/shipment/?id=${id}#documents`, 2000);
  const doneLine = col.getByRole("button", { name: /^(Готово|Done)\s*\d+\s*(Показать|Show)/ });
  if (await doneLine.count()) { await doneLine.first().click(); await col.waitForTimeout(300); }
  const back = col.locator("li").filter({ hasText: T("Certificate of origin") }).getByRole("button", { name: T(/Return for correction|Send back/) });
  if (await back.count()) {
    await back.first().click(); await col.waitForTimeout(400);
    await col.locator("[role=dialog] textarea").fill("Сертификат выдан «по приказу»: по аккредитиву грузополучателем должна быть указана компания ООО «Простор Офисные Системы», Котляково, Россия.");
    await col.locator("[role=dialog]").getByRole("button", { name: T("Send back") }).click(); await col.waitForTimeout(800);
    const r = await until(col, (st) => F.item(st, id, "COO")?.state === "needs_correction");
    const why = F.item(r, id, "COO")?.reason;
    ok(F.item(r, id, "COO")?.state === "needs_correction" && /грузополучател|consignee/.test(`${why?.ru ?? ""} ${why?.en ?? ""}`), "the importer sends the certificate of origin back, with the reason");
    await go(sp, `/request/?t=${o.supTok}`);
    ok(/грузополучател|consignee/.test(await main(sp)), "the supplier's link shows what to correct");
    await F.onLink(sp, o.supTok, "Certificate of origin", await k.pdf("desks-origin-v2.pdf", cooSpec(C.PROSTOR)),
      async (p) => { await p.fill("#e-number", "CCPIT-FS-26-40177-R1"); if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", "CCPIT Foshan Sub-Council"); if (await p.locator("#e-issuedIn").count()) await p.selectOption("#e-issuedIn", "CN"); await F.originLines(f)(p); }, f.supplier.contact);
    const fixed = await until(col, (st) => F.item(st, id, "COO")?.state === "checked" && st.docs[F.item(st, id, "COO")?.doc]?.number === "CCPIT-FS-26-40177-R1");
    ok(!!fixed && fixed.docs[F.item(fixed, id, "COO")?.doc]?.number === "CCPIT-FS-26-40177-R1", "the corrected certificate replaces it, checked");
  } else ok(false, `the importer has no way to send the certificate back: ${await seen(col)}`);
  await F.release(col, id, [/^Customs/]);
  // the broker works from what customs uses: the credit's own certificate isn't on its file
  const brkSees = await k.state(brk);
  ok(!F.item(brkSees, id, "COO"), "the certificate only the credit calls for goes to the bank, not to the broker");

  // ---------------------------------------------------------------- the house bill: issued on paper by the forwarder, uploaded from its link
  // (a paper bill is issued in the forwarder's own system and uploaded; to the order of the issuing bank under the
  // credit, its agent at Saint Petersburg named for the delivery order)
  const fw = await k.page("pearl-delta"); fw.link = o.fwdTok;
  const bankId = await k.state(col).then((st) => F.fileOf(st, id)?.bank);
  const bankName = await k.state(col).then((st) => st.orgs[bankId]?.name.en);
  const blPdf = await k.pdf("desks-bl.pdf", C.certificate(null, { title: "Bill of lading", number: f.bl, date: D.etd, issuer: f.forwarder.name, issuerColor: f.forwarder.color, lines: f.forwarder.addr,
    text: `Shipper: ${f.supplier.name}. Consignee: to the order of ${bankName}. Notify: ${C.PROSTOR.name}, Russia. ${f.vessel} voyage ${f.voyage}, ${f.pol} to Saint Petersburg. Container ${f.container}, seal ${f.seal}. 360 packages, 7,656 kg gross. Marks: ${f.marks}. Shipped on board ${D.etd}. Three originals.` }));
  await F.onLink(fw, o.fwdTok, "Bill of lading", blPdf, async (p) => {
    for (const [sel, v] of [["#e-number", f.bl], ["#e-date", D.etd], ["#e-vessel", f.vessel], ["#e-voyage", f.voyage], ["#e-container", f.container], ["#e-packages", "360"], ["#e-grossKg", "7656"], ["#e-marks", f.marks]]) if (await p.locator(sel).count()) await p.fill(sel, v);
    if (await p.locator("#e-pol").count() && !(await p.locator("#e-pol").inputValue()).trim()) await k.pickPort(p, f.pol).catch(() => {});
    if (await p.locator("#e-consignee").count() && bankName) await p.locator("#e-consignee").selectOption(bankId).catch(() => {});
    if (await p.locator("#sail-agent").count()) await p.selectOption("#sail-agent", ctx.orgs.kronshtadt);
  }, f.forwarder.contact);
  const issued = await until(col, (st) => !!F.item(st, id, "BL")?.doc, 30000);
  const blDoc = issued.docs[F.item(issued, id, "BL")?.doc];
  ok(blDoc?.number === f.bl && F.fileOf(issued, id)?.agent === ctx.orgs.kronshtadt, `the forwarder uploads the house bill ${f.bl} it issued on paper, to the order of ${bankName}, and names ${f.agent.name} at Saint Petersburg; its originals travel through the banks`);
  await shot(fw, "desks-bl-issued");

  // ---------------------------------------------------------------- the documents go to the importer's bank with the last of them
  // (no set to make: once all the credit calls for is in, they are presented; held only on Sila's pre-check, when the
  // supplier presents them as they are, signed)
  await go(sp, `/request/?t=${o.supTok}`);
  let sets = await until(col, (st) => (st.bankSets ?? []).some((x) => x.shipment === id && x.to), 8000);
  if (!(sets?.bankSets ?? []).some((x) => x.shipment === id && x.to)) {
    const asIs = sp.getByRole("button", { name: T(/Present them/) });
    if (await asIs.count()) { await asIs.first().click(); await sp.waitForTimeout(400); await F.sign(sp, f.supplier.contact); }
    sets = await until(col, (st) => (st.bankSets ?? []).some((x) => x.shipment === id && x.to));
  }
  await shot(sp, "desks-bank-set");
  const set = (sets?.bankSets ?? []).find((x) => x.shipment === id && x.to);
  if (set) {
    ok(true, `the documents the credit calls for go to the bank with the last of them, as set ${set.id}: each at its version, with Sila's pre-check against the credit`);
    const v = await k.page("verify"); await go(v, `/verify/?ref=${encodeURIComponent(set.ref ?? set.id)}`, 2000); await shot(v, "desks-bank-set-verified"); ok(T(/set|verified|Банк ВТБ|documents/i).test(await main(v)), "anyone can verify the set by its reference");
    // the set as one PDF, made by Sila from the documents' own files and kept: verifiable by its fingerprint
    const open = sp.getByRole("link", { name: T("Open") });
    if (await open.count()) { await open.first().click(); await sp.waitForTimeout(1800); }
    const save = sp.getByRole("button", { name: T(/Save as PDF/) });
    if (await save.count()) {
      const [dl] = await Promise.all([sp.waitForEvent("download", { timeout: 60000 }).catch(() => null), save.first().click()]);
      const bytes = dl ? require("fs").readFileSync(await dl.path()) : Buffer.alloc(0);
      const sha = require("crypto").createHash("sha256").update(bytes).digest("hex");
      const vr = await (await sp.request.get(`${k.B}/api/verify?q=${sha}`)).json().catch(() => ({}));
      ok(bytes.subarray(0, 5).toString() === "%PDF-" && vr.by === "set" && vr.set?.id === set.id, `the supplier saves the set as Sila's PDF, verifiable as ${set.id} by its SHA-256`);
    } else ok(false, `the set has no way to save it as a PDF: ${await seen(sp, 30)}`);
  } else ok(false, `the documents didn't go to the bank: ${await seen(sp, 40)}`);

  // ---------------------------------------------------------------- Банк ВТБ has the documents the credit calls for
  // (they reached it as they came in and were presented with the last; it examines them and pays in its own system:
  // Sila carries the documents, not its decision)
  if (bm?.link) {
    await go(bk, bm.link, 2000);
    const bt = await main(bk);
    ok(new RegExp(`:\\s+${T("Letter of credit", { exact: true }).source.slice(1, -1)}`, "i").test(bt) && /(Продавец представил|The seller presented) .+(их сканы уже здесь|and their scans are here)/.test(bt) && T(/Presented under the credit/).test(bt), `Банк ВТБ has the documents presented under its credit, on its link (${bt.split("\n").slice(0, 4).join(" / ")})`);
    ok(!T(/Record the discrepancies|Waive the discrepancies/).test(bt), "the bank's examination stays in its own system: nothing to decide in Sila");
    await shot(bk, "desks-bank-documents");
  }
  // the issuing bank's space stays open while its credit runs: Prostor has no way to close it (the bank examines and
  // pays in its own system)
  await go(col, `/trade/shipment/?id=${id}#documents`, 1800);
  ok(!(await col.getByRole("button", { name: T(/^Close the space$/) }).count()), "Банк ВТБ's space stays open while its credit runs: Prostor can't close it");

  // ---------------------------------------------------------------- customs' valuation officer asks the broker; the broker answers
  await go(valuer, `/customs/pack/?id=${id}`, 2200);
  await shot(valuer, "desks-customs-pack");
  await go(valuer, `/customs/pack/?id=${id}#questions`, 2000);
  const qbox = valuer.locator("main textarea").first();
  if (await qbox.count()) {
    await qbox.fill("Столы задекларированы по 7 680 ₽ за штуку. Пришлите прайс-лист поставщика или проформу-инвойс, под которую открыт аккредитив.");
    await valuer.getByRole("button", { name: T("Send", { exact: true }), exact: true }).last().click(); await valuer.waitForTimeout(1200);
    await go(brk, "/broker/questions/", 1800);
    ok(/прайс-лист поставщика или проформу-инвойс/.test(await main(brk)), "the broker finds customs' question among its government questions");
    await brk.getByPlaceholder(T(/Answer in words/)).first().fill("Проформа-инвойс JX-PI-2026-0612 от 2 сентября: 7 680 ₽ за стол на условиях FOB Наньша, 120 штук; она приложена к аккредитиву в Банке ВТБ, копию предъявим при досмотре.");
    await brk.getByRole("button", { name: T("Answer") }).first().click(); await brk.waitForTimeout(1200);
    const ans = await until(valuer, (st) => (F.fileOf(st, id)?.customs?.questions ?? []).some((x) => x.state === "answered"));
    ok((F.fileOf(ans, id)?.customs?.questions ?? []).some((x) => x.state === "answered" && /JX-PI-2026-0612/.test(`${x.answer?.text?.en ?? ""} ${x.answer?.text?.ru ?? ""}`)), "the broker answers; the valuation officer sees the answer");
  } else ok(false, `the valuation officer can't ask: ${await seen(valuer)}`);

  // ---------------------------------------------------------------- arrival, the delivery order, declared: Sila's last step
  const sig = F.item(await k.state(col), id, "SIG");
  ok(!sig || sig.state === "checked", `the importer's signature authentication comes from its company papers (${sig ? sig.state : "not asked per file"})`);
  // the voyage, compressed: the vessel berths (the delivery order follows the arrival)
  await go(fw, `/request/?t=${o.fwdTok}`);
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  // FOB: the ocean freight is part of the customs value; the forwarder sends its freight invoice once the goods are loaded
  await k.freightOnLink(fw, o.fwdTok, f.forwarder.contact, { number: "PDL-FI-26-0731", issuer: f.forwarder.name, currency: "RUB", total: 132000 });
  const fr = await until(col, (st) => !!F.item(st, id, "FREIGHT")?.doc);
  ok(!!F.item(fr, id, "FREIGHT")?.doc, "FOB: the forwarder sends its freight invoice from its link, signed; the freight is part of the customs value");
  // the agent at Saint Petersburg the forwarder named: the delivery order, from its own link
  const named = await until(col, (st) => st.requests.some((r) => r.shipment === id && r.to === ctx.orgs.kronshtadt));
  const agReq = named.requests.find((r) => r.shipment === id && r.to === ctx.orgs.kronshtadt);
  ok(F.fileOf(named, id)?.agent === ctx.orgs.kronshtadt, `${f.agent.name}, from Sila's directory, is the file's shipping agent with its own link`);
  const ag = await k.page("agent");
  await F.onLink(ag, agReq?.token, "Delivery order", await k.pdf("desks-do.pdf", C.certificate(null, { title: "Delivery order", number: "SMA-DO-26-5120", date: day(0), issuer: f.agent.name, lines: ["Saint Petersburg", "Russia"], text: `Deliver container ${f.container} to ${C.PROSTOR.name} or ${C.BROKER.name}.` })), async (p) => { await p.fill("#e-number", "SMA-DO-26-5120"); }, f.agent.contact);
  await until(col, (st) => F.item(st, id, "DO")?.state === "checked");
  await F.release(col, id, [/^Customs/]);
  const ready = await until(brk, (st) => F.fileOf(st, id)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(F.fileOf(ready, id)?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${F.fileOf(ready, id)?.checklist.filter((i) => i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  // Банк ВТБ isn't on Sila: it examines the documents, Prostor settles under the credit, and the bank releases them, all
  // in its own system. Prostor records the release with the bank's reference, signed; the broker declares from them
  await go(imp, `/trade/shipment/?id=${id}`, 2000);
  ok(T(/Settle with /).test(await main(imp)) && T(/isn.t on Sila/).test(await main(imp)), `with the documents at its bank, Prostor's next step is to settle there and record the release (${(await seen(imp, 12))})`);
  const rec = imp.getByRole("button", { name: T("Record the release") });
  if (await rec.count()) {
    await rec.first().click(); await imp.waitForTimeout(300);
    await imp.fill("#br-ref", "GB-REL-26-4471");
    await imp.getByRole("dialog").getByRole("button", { name: T("Review and sign") }).click();
    await signHere(imp, k.PW);
    const rel = await until(imp, (st) => !!F.fileOf(st, id)?.bankRelease);
    ok(F.fileOf(rel, id)?.bankRelease?.ref === "GB-REL-26-4471", "Prostor records Банк ВТБ's release of the documents with the bank's reference, signed");
    await go(imp, `/trade/shipment/?id=${id}`, 2000);
    ok(!T(/Settle with |Waiting for the originals|examining the documents/).test(await main(imp)), `recorded, nothing on Prostor's file waits on the bank any more (${(await seen(imp, 12))})`);
    await shot(imp, "desks-bank-release-recorded");
  } else ok(false, `Prostor can't record its bank's release: ${await seen(imp)}`);
  const { est } = await F.declare(clerk, brk, id);
  ok(!!est, `Sila estimates the duty from the tariff: 5% on furniture (${est})`);
  await go(imp, `/trade/shipment/?id=${id}`, 2000);
  ok(T(/Mark the goods released once customs releases them/).test(await main(imp)) && !T(/Pay the duty/).test(await main(imp)), `${id} is declared: the duty is paid in the FCS's personal account, and the importer's one step left is marking the goods released`);
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  await shot(col, "desks-done");
  void [B];
});
