// Every kind of party, one import by air paid against documents, from an empty database: wireless routers from China
// to Sheremetyevo Airport, a documentary collection through Банк «Санкт-Петербург». The forwarder issues the house air
// waybill from its link; the importer names its bank, which takes the collection on by link and presents the documents outside Sila; the
// authorised signatory approves the declaration, Sila's last step. BASE=http://localhost:8080 node tests/e2e-live/everyone-air.cjs
const { T, K, money, dutyOnSheet } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW, handToClerk } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { adm, brk, clerk, imp, col, officer, desk, brokerOrg } = await parties(t);
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Shenzhen Linkwave Networks Co., Ltd."); await col.fill("#new-email", "trade@linkwave.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["8517620009"]); // routers, in the EAEU tariff
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Air$/) }).click();
  // (Sheremetyevo's cargo post: the classifier has five air posts, so the form picks none by itself; audit L1)
  await col.selectOption("#post", "airport");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^FCA|^EXW|^FOB/) }).first().click().catch(() => {});
  await col.getByRole("button", { name: T(/Documentary collection/) }).click();
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Pearl River Air Logistics"); await col.fill("#fwd-email", "air@pearlriver.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(1)); // the flight leaves today and lands tomorrow (the forwarder brings the landing forward)
  let opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  ok(s0?.mode === "air" && s0?.payment === "cad" && s0?.post === "airport", `the colleague opens the file (${fileId}): by air to the airport, paid cash against documents (${s0?.mode}, ${s0?.payment}, ${s0?.post})`);
  await col.screenshot({ path: `${t.OUT}/air-1-file.png`, fullPage: true });
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => (o.name.en.startsWith(n) || (o.name.ru ?? "").startsWith(n)));
  const sup = orgNamed("Shenzhen Linkwave"), fwd = orgNamed("Pearl River Air");
  const tok = (org) => opened.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  // the deal first: the supplier is asked for its proforma invoice alone, the forwarder once it is in
  ok(!!tok(sup) && !tok(fwd), "the supplier gets its link for the proforma invoice; the forwarder waits for the deal");
  const sp = await page("supplier"); sp.link = tok(sup);
  await t.proformaOnLink(sp, tok(sup), "Chen Hao", { number: "LW-PI-26-2210", desc: "Wi-Fi 6 routers, model LW-AX3000", hs: "8517620009", qty: 1200, unitPrice: 3080, origin: "CN", bank: "Bank of China, Shenzhen Branch", bic: "BKCHCNBJ45A" });
  opened = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && r.to === fwd?.id));
  ok(!!tok(fwd), "the proforma in, the forwarder is asked for the air waybill");
  // ================================================================ the supplier's documents, from its link
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok(sup), name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload`);
    await fill();
    return ok(await send(sp, "Chen Hao", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "LW-INV-26-2210"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "Wi-Fi 6 routers, model LW-AX3000"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "8517620009"); await sp.fill("#l0-qty", "1200"); await sp.fill("#l0-unitPrice", "3080");
    if (await sp.locator("#l0-model").count()) await sp.fill("#l0-model", "LW-AX3000");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "LW-PL-26-2210"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Wi-Fi 6 routers, model LW-AX3000");
    await sp.fill("#l0-packages", "100"); await sp.fill("#l0-netKg", "780"); await sp.fill("#l0-grossKg", "1040");
  });
  // (no certificate of origin: goods from China need none, the invoice stating their origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23)
  ok(!(await openOnLink(sp, tok(sup), "Certificate of origin")), "the supplier isn't asked for a certificate of origin: the invoice states the routers' origin");
  const afterInv = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "INV" && i.state === "checked"));
  const s1 = afterInv.shipments.find((x) => x.id === fileId);
  // (the routers' conformity to the EAEU's technical regulations is the importer's document, before the declaration:
  // ТР ТС 004/2011, 020/2011; no inspection report from abroad stands in for it)
  ok(s1.checklist.some((i) => ["DOCONF", "COC"].includes(i.type) && i.owner === s1.importer) && !s1.checklist.some((i) => i.type === "KTIR"),
    `the routers' tariff line brings in the EAEU conformity document, the importer's (${s1.checklist.map((i) => `${i.type}:${i.owner === s1.importer ? "importer" : i.owner === sup?.id ? "supplier" : i.owner}`).join(", ")})`);
  const inv = afterInv.docs[s1.checklist.find((i) => i.type === "INV")?.doc];
  ok(inv?.total === 3696000, `the invoice states the amount the collection is for (${inv?.currency} ${inv?.total})`);

  // ================================================================ the forwarder's house air waybill, from its link
  const fw = await page("forwarder"); fw.link = tok(fwd);
  if (await openOnLink(fw, tok(fwd), "Air waybill")) {
    await fw.fill("#e-number", "PRA-HAWB-260412"); if (await fw.locator("#e-flight").count()) await fw.fill("#e-flight", "EK 9845");
    if (await fw.locator("#e-date").count()) await fw.fill("#e-date", day(0));
    if (await fw.locator("#e-packages").count()) { await fw.fill("#e-packages", "100"); await fw.fill("#e-grossKg", "1040"); }
    await t.pickPort(fw, "Shenzhen"); await fw.selectOption("#e-pod", "airport"); await fw.selectOption("#e-consignee", s0.importer);
    ok(await send(fw, "Li Wen", "the air waybill"), "the forwarder sends the house air waybill, signed");
  } else ok(false, `the forwarder's link has no air waybill: ${(await main(fw)).split("\n").slice(0, 30).join(" / ")}`);
  // FCA: the air freight to Russia is part of the customs value
  await t.freightOnLink(fw, tok(fwd), "Li Wen", { number: "PRA-FI-26-0412", issuer: "Pearl River Air Logistics", currency: "RUB", total: 190400 });
  const aw = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "AWB")?.state === "checked");
  const s2 = aw.shipments.find((x) => x.id === fileId);
  // (by air no delivery order: the terminal hands the goods out on customs' electronic release notice, against the air
  // waybill and a power of attorney, catalog.ts AGENT_NAME)
  ok(s2.checklist.find((i) => i.type === "AWB")?.state === "checked" && !s2.checklist.some((i) => i.type === "DO"), "the air waybill is in; by air no delivery order is asked: the terminal releases the goods on customs' release");

  // ================================================================ the collection: the importer names its bank, which takes it on by link
  // (URC 522, Art. 1(c)); the documents then go to it, presented in the seller's name; it hands them over against
  // payment in its own system: Sila carries the documents, not the decision
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", nameOnly: true });
  // (the bank named to collect is e-mailed the request to take the collection on, on its link: QA CF-10; a bank not on
  // Sila hears nothing else from Sila until it opens it)
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@bspb.example");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const yourBank = await col.locator("#bank").innerText().catch(() => "");
  ok(!!bankUrl && !!(await t.mailTo("tradefinance@bspb.example")) && T(/Sila e-mailed it the request to take the collection on/).test(yourBank) && await col.locator("#bank").getByRole("button", { name: T(/Copy link/) }).count() > 0,
    `the importer names its bank: Sila e-mails it the request to take the collection on, on its link, and the file shows that link (${yourBank.split("\n").slice(0, 12).join(" / ")})`);
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  // its link opens on its clients' files: the file it acts on, opened from there
  const openBankFile = async () => {
    await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const row = bk.locator("main a").filter({ hasText: T(fileId)}).first();
    if (await row.count()) { await row.click(); await bk.waitForTimeout(1800); }
  };
  if (bankUrl) {
    await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const asked = await main(bk);
    ok(new RegExp(`:\\s+${T("Documentary collection", { exact: true }).source.slice(1, -1)}`, "i").test(asked) && T(/Handle the collection/).test(asked) && !T(/documents received/).test(asked), `named, the bank is asked on its link to take the collection on; nothing reaches it before (${asked.split("\n").slice(0, 4).join(" / ")})`);
    await bk.getByRole("button", { name: T(/^Handle the collection$/) }).click(); await bk.waitForTimeout(1500);
    // the seller's documents go for collection with its collection instruction (URC 522 Art. 4), given on its link
    await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
    // (the copy of the instruction it gave its bank: Sila fills none of it, the owner c61)
    const terms = sp.locator("#ct-copy");
    ok(await terms.count() > 0, "the bank named, the supplier is asked for its collection instruction on its link");
    if (await terms.count()) {
      await terms.setInputFiles(t.file("collection-instruction.pdf")); await sp.waitForTimeout(800);
      await sp.getByRole("button", { name: T(/^Give the instruction$/) }).click(); await sp.waitForTimeout(400);
      await signHere(sp, "Chen Hao", "Sign and send");
      await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.collectionTerms);
    }
    await openBankFile();
    const bt = await main(bk);
    ok(T(/You agreed to handle the collection/).test(bt) && T(/Sila sent them for/).test(bt) && T(/Commercial invoice/).test(bt) && T(/Record them received/).test(bt), `taken on, the documents are presented to it with the instruction, in the seller's name, for the originals to be checked against (${bt.split("\n").slice(0, 16).join(" / ")})`);
    ok(!T(/The documents comply/).test(bt), "a collection: the bank only sees the documents, it examines nothing in Sila");
    await bk.screenshot({ path: `${t.OUT}/air-bank.png`, fullPage: true });

    // the originals reach it by courier: it records them received, under its collection number, before it presents
    // them (URC 522 Art. 6)
    await bk.locator("input[id^=or-]").first().fill("BB-IN-1");
    await bk.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.received?.ref === "BB-IN-1"));
    await openBankFile();
    // it presents them to the importer by uploading its request for payment, as its own system issues it, with its
    // number, the amount it asks and the currency confirmed (URC 522 Art. 5, 6)
    await bk.getByRole("button", { name: T(/^Upload the request$/) }).first().click(); await bk.waitForTimeout(500);
    await bk.locator("input[type=file]").first().setInputFiles(t.file("Bank-advice-BB-P-1.pdf", "Advice of documents BB-P-1")); await bk.waitForTimeout(1500);
    await bk.fill("#e-number", "BB-P-1");
    await bk.selectOption("#e-currency", "RUB");
    await bk.fill("#e-total", "3696000");
    await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
    await signHere(bk, "Марина Фадеева");
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "presented" && a.ref === "BB-P-1") && x.advice?.amount === 3696000 && !!x.advice?.doc));
    // the bank, waiting on the importer: said once, at the top of its page; one way to replace its request (FINDINGS 24, 30)
    await openBankFile();
    { const x = await main(bk); const n = x.split("\n").filter((l) => K("msg-catalogue.MESSAGES.plan.waitingFor").test(l) && T(/pay for the documents/).test(l)).length;
      ok(n === 1, `the collecting bank reads once that it waits on the importer (${n} times)`);
      ok(!(T(/Upload a new request/).test(x) && T(/New version/).test(x)), "the collecting bank has one way to replace its request"); }
    await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
    const asked2 = await main(col);
    // (its documents to send on lead the file; the payment step says what it is asked to pay, and opens the advice)
    ok(T(/asks you to pay|^Pay .* for the documents$/m).test(asked2) && money("RUB", 3696000).test(asked2), `presented, the importer sees the amount the bank's request asks (${asked2.split("\n").filter((l) => money("RUB", 3696000).test(l)).join(" / ")})`);
    await col.getByRole("link", { name: T(/^Open the request$|^Open$/) }).first().click(); await col.waitForTimeout(1800);
    const set2 = await main(col);
    ok(T(/presented \{x\} to you/).test(set2) && /\b3\s/.test(set2) && T(/Commercial invoice/).test(set2), "the importer opens the documents presented to it");
    ok(T(/request for payment/i).test(set2) && T(/BB-P-1/).test(set2) && money("RUB", 3696000).test(set2) && T(/through \w/).test(set2) && !T(/IBAN/i).test(set2), `the importer reads the bank's request for payment: its number and what it asks, paid through the bank (${set2.split("\n").filter((l) => money("RUB", 3696000).test(l)).slice(0, 4).join(" / ")})`);
    // (it pays through the bank, outside Sila, and marks the advice paid here)
    await col.getByRole("button", { name: T(/^Mark it paid$/) }).click();
    await col.getByRole("button", { name: T(/^Confirm$/) }).click();
    const paid = await until(col, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.drawee?.pay));
    ok(paid?.bankSets?.some((x) => x.shipment === fileId && x.drawee?.pay), "the importer marks the bank's request as paid");
    // the bank sees it, confirms the funds in its own system, and records the release, then the proceeds sent to the seller
    await openBankFile();
    const bt2 = await main(bk);
    ok(T(/marked your request as paid/).test(bt2) && T(/record the payment/i).test(bt2), "the bank sees the request marked paid, and its step is to confirm and release");
    // (the importer's word is not the bank's record: it confirms the funds in its own system and chooses what it records,
    // nothing chosen for it; manual run E6, F6)
    ok(!(await bk.locator("input[name^=act-]:checked").count()), "the importer marked it paid: the bank's record still starts with nothing chosen for it");
    await bk.locator("label").filter({ hasText: T(/^Paid, documents released to the importer$/) }).first().click();
    await bk.locator("input[id^=ref-]").first().fill("BB-R-1");
    await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
    await signHere(bk, "Марина Фадеева");
    const rel = await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "released")));
    ok(rel?.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "released" && a.ref === "BB-R-1")), "paid, the bank releases the documents to the importer, under its reference");
    // its step in hand said once on its page, as the page model has it (file-page.ts stepsLead, RUN-PLAN D425): the
    // collection's list leads the page with it, nothing above it names it again
    await openBankFile();
    // (a heading is a line of its own; the step's line goes on to the account and the charges: "… paid. Remit the
    // proceeds to …, account …")
    { const x = await main(bk); const heads = x.split("\n").map((l) => l.trim()).filter((l) => T(/^Remit the proceeds to \{/).test(l));
      ok(heads.length === 1, `paid, the collecting bank's page names its step in hand once, at the head of its collection's steps (${heads.length} times: ${heads.join(" / ")})`); }
  }
  const s3 = (await t.state(col)).shipments.find((x) => x.id === fileId);

  // ================================================================ the approvals come in
  // what the supplier and the forwarder sent reaches the importer first: released to the broker and customs, with the
  // importer's own (its contract and conformity document)
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const rel1 = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter((i) => i.held).length === 0 && Object.values(st.docs).some((d) => d.type === "INV" && d.shipment === fileId));
  ok(!!rel1 && Object.values(rel1.docs).some((d) => d.type === "AWB" && d.shipment === fileId), "the importer's colleague releases what came in to the broker and customs, signed");
  // the importer's own documents, released to the broker and customs (the broker's are its own)
  await release(imp, PW.imp, fileId, [/^Customs/]);
  // ================================================================ the declaration, prepared before the goods land
  const before = (i) => i.type !== "COC" && i.type !== "DO";
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter(before).every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.filter(before).every((i) => i.state === "checked"), `every document the declaration is made from is in and checked (${rs?.checklist.filter((i) => before(i) && i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await handToClerk(t, brk, fileId);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: T(/Send it anyway/) }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  const prepared = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "draft");
  ok(prepared.shipments.find((x) => x.id === fileId)?.declaration.state === "draft", "the clerk prepares the declaration before the goods land");
  // ================================================================ the goods land: the delivery order, then the declaration is approved against it
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  // the flight landed today
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  const landed = await until(brk, (st) => !!st.shipments.find((x) => x.id === fileId));
  ok(!!landed && !landed.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "DO"), "the goods landed: nothing to collect from the terminal before the declaration, which is filed without a delivery order");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await t.approveDeclaration(brk);
  await signHere(brk, PW.broker, /Approve declaration/);
  await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  const est = dutyOnSheet(await main(brk))?.said;
  ok(!!est, `Sila estimates the duty from the tariff (${est})`);
  // approved: Sila's last step; the broker files it in the customs system from the sheet
  // every officer sees every file (the desk starts on the officer's own post): the pre-arrival desk and the officer at Saint Petersburg alike
  await desk.goto(`${B}/customs/pack/?id=${fileId}`); await desk.waitForTimeout(2000);
  const pack = await main(desk);
  ok(pack.includes(fileId) && T(/Approved/).test(pack), "customs' pre-arrival desk sees the declared air file");
  await officer.goto(`${B}/customs/pack/?id=${fileId}`); await officer.waitForTimeout(2000);
  ok((await main(officer)).includes(fileId), "and the officer at Saint Petersburg opens the airport's file too");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/air-2-done.png`, fullPage: true });
  ok(T(/Mark the goods released once customs releases them/).test(await main(col)), "declared: its one step left is the importer marking the goods released");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await t.filed(brk, fileId, "10005020/DDMMYY/0088214", imp);

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
