// Stage 5, regulated goods by air: Mayak opens its own file and names Mytishchi, the brokerage it appointed (a
// broker opens no shipment for its client: the owner, 3 November)
// (circuit breakers and LED floodlights from Cologne), cash against documents through Alfa-Bank, the
// forwarder's house air waybill. The supplier signs up from its link and Sila verifies it; it changes the bank account
// on its invoices in its settings, on its record from then. The airport's officer asks the exporter for its
// export declaration, which Sila compares with the invoice. Mayak shares the documents with its bank by link, which
// presents them outside Sila; the broker adds the delivery order from the cargo terminal; the authorised signatory approves
// the declaration, Sila's last step, and files it. Mayak's own EAEU conformity document is on the file before the declaration.
const { T, K, money } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("breakers", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail } = k;
  const F = flows(k);
  const f = { ...C.BREAKERS };
  f.invoiceNo = "RW-2026-EX-04417"; f.marks = "MAYAK SVO 1-70";
  // the flight leaves today and lands tomorrow (the forwarder brings the landing forward when it lands)
  const D = { inv: day(-1), etd: day(0), eta: day(1) };

  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const clerk = await k.as(C.BROKER.clerk.email, /\/broker\//);
  const fan = await k.as(C.MAYAK.personEmail, /\/trade\//);
  const air = await k.as(C.CUSTOMS.airportOfficer.email, /\/customs\//);
  const adm = k.admin;
  const yugbrokerId = ctx.orgs?.yugbroker;
  ok(!!yugbrokerId, "Mayak is a client of the brokerage, from stage 1");

  // ---------------------------------------------------------------- the client opens its own file, naming its broker
  const o = await F.openFile(fan, f, { payment: /Documentary collection/, mode: /^Air$/, etd: D.etd, eta: D.eta, incoterm: "FCA", tag: "breakers" });
  const id = o.id; ctx.breakers = { id, sup: o.sup?.id, fwd: o.fwd?.id, supTok: o.supTok, fwdTok: o.fwdTok };
  ok(o.s?.importer === yugbrokerId && o.s?.mode === "air" && o.s?.post === "airport" && o.s?.payment === "cad", `Mayak opens ${id}: by air to the airport, paid cash against documents`);
  const s0 = F.fileOf(await k.state(fan), id);
  ok(!!F.fileOf(await k.state(brk), id), "its broker sees the file");
  // the broker declares under the client's appointment in force (ТК ЕАЭС ст. 401, 405), signed once: the
  // file holds a copy of it once the broker has it (the owner, 7 November)
  const appointed = await until(fan, (st) => F.item(st, id, "MANDATE")?.state === "checked");
  ok(F.item(appointed, id, "MANDATE")?.state === "checked", "the file holds the client's appointment of its broker in force: nothing signed for the shipment");
  ok(!!s0?.checklist.some((i) => ["COC", "DOCONF"].includes(i.type) && i.owner === s0.importer), `the breakers' EAEU conformity document is Mayak's, before the declaration (ТР ТС 004/2011): ${s0?.checklist.map((i) => i.type).join(", ")}`);

  // ---------------------------------------------------------------- the supplier, on its link (an account is optional; it stays on the link)
  // only an eBL passing through a supplier asks it to verify its company: this one sends its documents as it is
  const sp = await k.page(f.supplier.email); sp.link = o.supTok;
  await go(sp, `/request/?t=${o.supTok}`);
  ok(T(/Commercial invoice/).test(await main(sp)) && !(await sp.getByRole("button", { name: T("Give the details") }).count()), `${f.supplier.name}'s link asks for its documents, not its company's details: no eBL passes through it`);
  ok((await sp.getByRole("button", { name: T("Create my account") }).count()) > 0, "its link offers it an account, optional: it works from the link here");

  // ---------------------------------------------------------------- the supplier's documents and the forwarder's air waybill
  await F.onLink(sp, o.supTok, "Commercial invoice", await k.pdf("breakers-invoice.pdf", C.invoice(f, { number: f.invoiceNo, date: D.inv, payment: "Documents against payment through Alfa-Bank" })), F.invoiceFields(f, f.invoiceNo, D.inv, "RUB"), f.supplier.contact);
  await F.onLink(sp, o.supTok, "Packing list", await k.pdf("breakers-packing.pdf", C.packing(f, { number: "RW-PL-04417", date: D.inv })), F.packingFields(f, "RW-PL-04417", D.inv), f.supplier.contact);
  // (no certificate of origin: goods from Germany need none, the invoice stating their origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  await go(sp, `/request/?t=${o.supTok}`);
  ok(!(await sp.locator("li").filter({ hasText: T("Certificate of origin") }).count()), "the supplier's link asks no certificate of origin: the invoice states the goods' origin");
  const fw = await k.page("hanseatic"); fw.link = o.fwdTok;
  const awb = C.certificate(null, { title: "House air waybill", number: "HAF-FRA-26-118204", date: D.etd, issuer: f.forwarder.name, issuerColor: f.forwarder.color, lines: f.forwarder.addr,
    text: `Master AWB ${f.awb}, flight ${f.flight} Frankfurt to Russia. Shipper ${f.supplier.name}; consignee ${C.MAYAK.name}, Russia. 70 pieces, 2,070 kg gross, chargeable 2,240 kg.` });
  await F.onLink(fw, o.fwdTok, "Air waybill", await k.pdf("breakers-awb.pdf", awb), async (p) => {
    await p.fill("#e-number", "HAF-FRA-26-118204"); if (await p.locator("#e-flight").count()) await p.fill("#e-flight", f.flight);
    if (await p.locator("#e-date").count()) await p.fill("#e-date", D.etd);
    for (const [sel, v] of [["#e-packages", "70"], ["#e-grossKg", "2070"]]) if (await p.locator(sel).count()) await p.fill(sel, v);
    if (await p.locator("#e-consignee").count()) await p.locator("#e-consignee").selectOption({ label: C.MAYAK.name }).catch(() => {});
  }, f.forwarder.contact);
  // FCA: the air freight to Russia is part of the customs value; the forwarder sends its freight invoice from its link
  await k.freightOnLink(fw, o.fwdTok, f.forwarder.contact, { number: "HAF-FI-26-118204", issuer: f.forwarder.name, currency: "RUB", total: 218960 });
  const frt = await until(fan, (st) => !!F.item(st, id, "FREIGHT")?.doc);
  ok(!!F.item(frt, id, "FREIGHT")?.doc, "FCA: the forwarder sends its freight invoice, signed; the freight is part of the customs value");
  const sent = await until(fan, (st) => ["INV", "PL", "AWB"].every((t) => F.item(st, id, t)?.doc));
  ok(["INV", "PL", "AWB"].every((t) => F.item(sent, id, t)?.doc), `the supplier's documents and the air waybill are in (${["INV", "PL", "AWB"].map((t) => `${t} ${F.item(sent, id, t)?.state}`).join(", ")})`);
  await F.release(fan, id, [/^Customs/]);

  // ---------------------------------------------------------------- customs at the airport asks, in words, for the export declaration
  // (a question is a conversation with the importer and its broker: the supplier adds the document from its link)
  await go(air, `/customs/pack/?id=${id}#questions`, 2200);
  await shot(air, "breakers-customs-pack");
  const q = air.locator("main textarea").first();
  if (await q.count()) {
    await q.fill("Please provide the German export declaration (ABD) for this consignment.");
    await air.getByRole("button", { name: T("Send", { exact: true }), exact: true }).last().click(); await air.waitForTimeout(1200);
  } else ok(false, `the airport officer can't ask: ${await seen(air)}`);
  const exAsked = await until(fan, (st) => (F.fileOf(st, id)?.customs?.questions ?? []).some((x) => /export declaration/i.test(x.text.en)));
  ok((F.fileOf(exAsked, id)?.customs?.questions ?? []).some((x) => /export declaration/i.test(x.text.en)), "the airport officer asks for the export declaration on the file, in words, to the importer and its broker");
  // the supplier adds its export declaration from the document library on its link
  const abd = { ...f, supplier: f.supplier };
  await go(sp, `/request/?t=${o.supTok}`, 1500);
  const addDoc = sp.getByRole("button", { name: T("Add a document") });
  if (await addDoc.count()) {
    await addDoc.first().click(); await sp.waitForTimeout(600);
    const dlg = sp.getByRole("dialog");
    await dlg.getByRole("button", { name: T(/Export declaration/) }).first().click().catch(() => {}); await sp.waitForTimeout(400);
    const file = await k.pdf("breakers-abd.pdf", { ...C.invoice(abd, { number: "26DE355004417A1B2", date: D.inv, payment: "—" }), title: "Export accompanying document (Ausfuhrbegleitdokument)" });
    const input = dlg.locator("input[type=file]");
    if (await input.count()) { await input.first().setInputFiles(file); await sp.locator("#e-number").waitFor({ timeout: 20000 }).catch(() => {}); }
    if (await sp.locator("#e-number").count()) await F.invoiceFields(f, "26DE355004417A1B2", D.inv, "RUB")(sp);
    const signAdd = dlg.getByRole("button", { name: T(/Sign and add/) });
    if (await signAdd.count() && await signAdd.isEnabled()) { await signAdd.click(); await sp.waitForTimeout(400); await F.sign(sp, f.supplier.contact); }
    else ok(false, `the export declaration can't be added: ${(await dlg.innerText().catch(() => "")).split("\n").slice(-8).join(" / ")}`);
  } else ok(false, `no way to add a document from the supplier's link: ${await seen(sp, 30)}`);
  await until(fan, (st) => Object.values(st.docs).some((d) => d.shipment === id && d.type === "EXPORTDECL"));
  await F.release(fan, id, [/^Customs/]);
  // the question was asked in words: it stays open until the importer's side answers it, here the broker from its list,
  // sending the export declaration with the answer (customs gets only a document someone sent it, gov.ts answersFor)
  await go(brk, "/broker/questions/", 1800);
  const exRow = brk.locator("li[data-row]").filter({ hasText: /export declaration|экспортн/i }).first();
  await exRow.getByPlaceholder(T(/Answer in words/)).fill("The German export declaration 26DE355004417A1B2, sent by Rheinwerk from its link.");
  const exOpt = await exRow.locator("select option").filter({ hasText: "26DE355004417A1B2" }).first().getAttribute("value").catch(() => null);
  if (exOpt) await exRow.locator("select").selectOption(exOpt);
  await exRow.getByRole("button", { name: T("Answer") }).click(); await brk.waitForTimeout(1200);
  const answered = await until(air, (st) => (F.fileOf(st, id)?.customs?.questions ?? []).some((x) => /export declaration/i.test(x.text.en) && x.state === "answered")
    && Object.values(st.docs).some((d) => d.shipment === id && d.type === "EXPORTDECL"));
  const s2 = F.fileOf(answered, id);
  ok(Object.values(answered.docs).some((d) => d.shipment === id && d.type === "EXPORTDECL" && d.number === "26DE355004417A1B2"), "the supplier adds its export declaration from its link, signed; the broker sends it with its answer, and customs has it");
  ok((s2?.customs?.questions ?? []).some((x) => /export declaration/i.test(x.text.en) && x.state === "answered"), "the broker answers the airport officer's question: nothing waits on the importer's side");
  ok(s2?.checks?.some((c) => /export/i.test(c.label?.en ?? c.key)), `Sila compares the invoice with the export declaration (${s2?.checks?.filter((c) => /export/i.test(c.label?.en ?? c.key)).map((c) => `${c.state}: ${c.detail?.en}`).join("; ")})`);

  // ---------------------------------------------------------------- the bank, the approvals, the declaration
  // the collection: Mayak names Alfa-Bank; the documents reach it by link as they come in, presented with
  // the last of them; it hands them over against payment in its own system (Sila carries the documents, not its decision)
  const SB = C.BANKS.cbr;
  await k.shareWithBank(fan, k.PW, id, { name: SB.name, email: SB.email, nameOnly: true });
  // the bank named to collect is e-mailed the request to take the collection on, on its link (URC 522 Art. 1(c); QA
  // CF-10); a bank not on Sila hears nothing else from Sila until it opens it, and the file shows Mayak that link
  const bankUrl = await k.bankLink(fan, id, SB.email);
  await go(fan, `/trade/shipment/?id=${id}#documents`, 1800);
  const yourBank = await fan.locator("#bank").innerText().catch(() => "");
  ok(!!bankUrl && T(/Sila e-mailed it the request to take the collection on/).test(yourBank) && await fan.locator("#bank").getByRole("button", { name: T(/Copy link/) }).count() > 0 && !!(await k.mail(SB.email, null, /names you as its bank for the collection/)),
    `Mayak names its bank for the collection: Sila e-mails the bank the request to take it on, on its link, and the file shows that link (${yourBank.split("\n").slice(0, 12).join(" / ")})`);
  await shot(fan, "breakers-send-bank-link");
  const bm = bankUrl ? { link: k.local(bankUrl) } : undefined;
  if (bm?.link) {
    const bk = await k.page("cbr"); bk.link = new URL(bm.link).searchParams.get("t");
    // (the link opens the bank's files on Sila; this one by its number)
    const openBank = async () => {
      await go(bk, bm.link, 2000);
      const row = bk.locator("main a").filter({ hasText: T(id)}).first();
      if (await row.count()) { await row.click(); await bk.waitForTimeout(1800); }
    };
    await openBank();
    // a collecting bank takes the collection on first (URC 522 Art. 1(c)); the documents go to it with the last of them
    const take = bk.getByRole("button", { name: T(/^Handle the collection$/) });
    ok(await take.count() > 0, "the collecting bank's link asks it first to take on the collection, or decline it");
    if (await take.count()) { await take.first().click(); await bk.waitForTimeout(1500); await openBank(); }
    // taken on, the seller's documents wait for its collection instruction (URC 522 Art. 4(a)): the bank and Mayak read
    // that, and Mayak isn't offered to record a release the bank records itself
    ok(T(/for collection once it gives its collection instruction/).test(await main(bk)), `taken on, the bank reads that the documents come with Rheinwerk's collection instruction (${(await main(bk)).split("\n").slice(0, 8).join(" / ")})`);
    await go(fan, `/trade/shipment/?id=${id}`, 1800);
    ok(!T(/isn.t on Sila/).test(await main(fan)) && !(await fan.getByRole("button", { name: T(/^Record the release$/) }).count()), "the bank took the collection on in Sila: Mayak isn't asked to record its release");
    // Rheinwerk gives its collection instruction on its link, signed: the copy of what it gave its bank, what happens if unpaid
    await go(sp, `/request/?t=${o.supTok}`, 1800);
    const terms = sp.locator("#ct-copy");
    ok(await terms.count() > 0, "the bank named and taking it on, Rheinwerk is asked for its collection instruction on its link");
    if (await terms.count()) {
      await terms.setInputFiles(await k.instruction(f.supplier.name, "Sparkasse KölnBonn", "DE89 3705 0198 0000 4417 26")); await sp.waitForTimeout(800);
      await sp.getByRole("button", { name: T(/^Give the instruction$/) }).click(); await sp.waitForTimeout(400);
      await signHere(sp, f.supplier.contact, "Sign and send");
      await until(fan, (st) => !!F.fileOf(st, id)?.collectionTerms);
    }
    await openBank();
    await shot(bk, "breakers-bank-collection");
    const bt = await main(bk);
    ok(T(/You agreed to handle the collection/).test(bt) && T(/Sila sent them for/).test(bt) && T(/Commercial invoice/).test(bt) && T(/Record them received/).test(bt), `with the instruction, the documents are presented to the bank for collection, in Rheinwerk's name (${bt.split("\n").slice(0, 12).join(" / ")})`);
    ok(!T(/The documents comply|Record the discrepancies/).test(bt), "a collection: the bank only sees the documents, it examines nothing in Sila");
    // the originals reach it by courier: it records them received under its collection number, then presents them to
    // Mayak by uploading its request for payment as its own system issues it (URC 522 Arts. 5, 6)
    await bk.locator("input[id^=or-]").first().fill("CBR-IC-26-30418");
    await bk.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === id && x.received?.ref === "CBR-IC-26-30418"));
    await openBank();
    await bk.getByRole("button", { name: T(/^Upload the request$/) }).first().click(); await bk.waitForTimeout(500);
    await bk.locator("input[type=file]").first().setInputFiles(await k.pdf("breakers-cbr-request.pdf", {
      issuer: { name: SB.name, lines: ["Trade finance, collections", "Moscow"], color: "#1f3b70", mark: "CB" },
      title: "Извещение о поступлении документов на инкассо", meta: [["Наш номер", "CBR-P-26-30418"], ["Дата", day(0)], ["Сумма", "3 293 600,00 руб."]],
      parties: [{ label: "Плательщик", lines: [C.MAYAK.name, "Россия"] }, { label: "Доверитель", lines: [f.supplier.name, "Кёльн, Германия"] }],
      cert: `К нам поступили на инкассо (документы против платежа) документы ${f.supplier.name} по инвойсу ${f.invoiceNo}. Просим оплатить против них 3 293 600,00 руб.`,
      signer: { name: SB.officer, role: SB.name }, stamp: { text: `${SB.name.toUpperCase()} · COLLECTIONS`, color: "#1f3b70" }, place: "Moscow", date: day(0),
    })); await bk.waitForTimeout(1500);
    await bk.fill("#e-number", "CBR-P-26-30418");
    await bk.selectOption("#e-currency", "RUB");
    await bk.fill("#e-total", "3293600");
    await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
    await signHere(bk, SB.officer);
    const presented = await until(fan, (st) => st.bankSets?.some((x) => x.shipment === id && x.acts?.some((a) => a.kind === "presented" && a.ref === "CBR-P-26-30418")));
    ok(!!presented?.bankSets?.some((x) => x.shipment === id && x.advice?.amount === 3293600), "the bank presents the documents to Mayak with its request for payment: 3 293 600 ₽");
    // Mayak pays through the bank, outside Sila, and marks the request paid; the bank confirms the funds in its own
    // system and records the release under its reference
    await go(fan, `/trade/shipment/?id=${id}`, 1800);
    { const m = await main(fan); ok(T(/asks you to pay|^Pay .* for the documents$/m).test(m) && money("RUB", 3293600).test(m), `presented, Mayak reads what the bank's request asks (${m.split("\n").filter((l) => money("RUB", 3293600).test(l)).join(" / ")})`); }
    await fan.getByRole("link", { name: T(/^Open the request$|^Open$/) }).first().click(); await fan.waitForTimeout(1800);
    await fan.getByRole("button", { name: T(/^Mark it paid$/) }).click();
    await fan.getByRole("button", { name: T(/^Confirm$/) }).click();
    await until(fan, (st) => st.bankSets?.some((x) => x.shipment === id && x.drawee?.pay));
    await openBank();
    ok(T(/marked your request as paid/).test(await main(bk)), "the bank sees its request marked paid, and its step is to confirm and release");
    await bk.locator("label").filter({ hasText: T(/^Paid, documents released to the importer$/) }).first().click();
    await bk.locator("input[id^=ref-]").first().fill("CBR-REL-26-30418");
    await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
    await signHere(bk, SB.officer);
    const rel = await until(fan, (st) => st.bankSets?.some((x) => x.shipment === id && x.acts?.some((a) => a.kind === "released")));
    ok(!!rel?.bankSets?.some((x) => x.shipment === id && x.acts?.some((a) => a.kind === "released" && a.ref === "CBR-REL-26-30418")), "paid, the bank releases the documents to Mayak under its reference");
  }
  const sig = F.item(await k.state(fan), id, "SIG");
  ok(!sig || sig.state === "checked", `Mayak's signature authentication comes from its company papers (${sig ? sig.state : "not asked per file"})`);
  // the flight lands: the forwarder updates the dates on its link (by air the cargo terminal hands the goods over on
  // customs' release: no delivery order is asked, catalog.ts M-DO is by sea)
  await go(fw, `/request/?t=${o.fwdTok}`);
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  await F.release(fan, id, [/^Customs/]);
  const ready = await until(brk, (st) => F.fileOf(st, id)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(F.fileOf(ready, id)?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${F.fileOf(ready, id)?.checklist.filter((i) => i.state !== "checked").map((i) => i.type).join(", ") || "all"})`);
  const { est } = await F.declare(clerk, brk, id);
  ok(!!est, `Sila estimates the duty from the tariff (${est})`);
  await go(fan, `/trade/shipment/?id=${id}`, 1800);
  ok(T(/Mark the goods released once customs releases them/).test(await main(fan)) && !(await fan.getByRole("button", { name: T(/^Mark as paid/) }).count()), `${id} is declared: the duty is paid in the FCS's personal account, and the importer's one step left is marking the goods released`);
  await go(fan, `/trade/shipment/?id=${id}`, 2000);
  await shot(fan, "breakers-done");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await k.filed(brk, id, "10228020/DDMMYY/0030418", fan);
});
