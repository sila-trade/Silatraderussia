// Every kind of party, one import by air paid against documents, from an empty database: wireless routers from China
// to Sheremetyevo Airport, a documentary collection through Volga Credit Bank. The forwarder issues the house air
// waybill from its link; the importer names its bank, which takes the collection on by link and presents the documents outside Sila; the
// authorised signatory approves the declaration, Sila's last step. BASE=http://localhost:8080 node tests/e2e-live/everyone-air.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { adm, brk, clerk, imp, col, officer, desk, brokerOrg } = await parties(t);
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: /A new supplier/ }).click();
  await col.fill("#new-name", "Shenzhen Linkwave Networks Co., Ltd."); await col.fill("#new-email", "trade@linkwave.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["8517620009"]); // routers, in the EAEU tariff
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Air$/ }).click();
  await col.getByRole("button", { name: /^FCA|^EXW|^FOB/ }).first().click().catch(() => {});
  await col.getByRole("button", { name: /Documentary collection/ }).click();
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Pearl River Air Logistics"); await col.fill("#fwd-email", "air@pearlriver.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Open the file/ }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(1)); // the flight leaves today and lands tomorrow (the forwarder brings the landing forward)
  let opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  ok(s0?.mode === "air" && s0?.payment === "cad" && s0?.post === "airport", `the colleague opens the file (${fileId}): by air to the airport, paid cash against documents (${s0?.mode}, ${s0?.payment}, ${s0?.post})`);
  await col.screenshot({ path: `${t.OUT}/air-1-file.png`, fullPage: true });
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => o.name.en.startsWith(n));
  const sup = orgNamed("Shenzhen Linkwave"), fwd = orgNamed("Pearl River Air");
  const tok = (org) => opened.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  // the deal first: the supplier is asked for its proforma invoice alone, the forwarder once it is in
  ok(!!tok(sup) && !tok(fwd), "the supplier gets its link for the proforma invoice; the forwarder waits for the deal");
  const sp = await page("supplier"); sp.link = tok(sup);
  await t.proformaOnLink(sp, tok(sup), "Chen Hao", { number: "LW-PI-26-2210", desc: "Wi-Fi 6 routers, model LW-AX3000", hs: "8517620009", qty: 1200, unitPrice: 38.5, origin: "CN", bank: "Bank of China, Shenzhen Branch", bic: "BKCHCNBJ45A" });
  opened = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && r.to === fwd?.id));
  ok(!!tok(fwd), "the proforma in, the forwarder is asked for the air waybill");
  // the inspection report isn't required: the file shows it as good to add, and the colleague asks the supplier for it
  ok(!s0.checklist.some((i) => i.type === "KTIR"), "the inspection report isn't on the checklist: EAEU conformity doesn't require it");
  await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const extra = col.locator("main li").filter({ hasText: "Technical inspection report" }).filter({ hasText: /instead of inspecting them at the point of entry/ });
  ok(await extra.count() > 0, "the Documents tab shows it as good to add, with what it gets the importer");
  await extra.first().getByRole("button", { name: /^Ask Shenzhen Linkwave/ }).click();
  const askedFor = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "KTIR"));
  const ktir = askedFor.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "KTIR");
  ok(ktir?.owner === sup?.id && askedFor.requests.some((r) => r.shipment === fileId && r.to === sup?.id && r.keys.includes(ktir.key)), "asked for, it goes on the supplier's list and its link");

  // ================================================================ the supplier's documents, from its link
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok(sup), name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload`);
    await fill();
    return ok(await send(sp, "Chen Hao", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "LW-INV-26-2210"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "USD");
    await sp.fill("#l0-desc", "Wi-Fi 6 routers, model LW-AX3000"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "8517620009"); await sp.fill("#l0-qty", "1200"); await sp.fill("#l0-unitPrice", "38.50");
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
  // (the Ministry of Information licenses the import before the goods ship, from the importer; Minpromtorg's certificate is decided
  // on the declaration in its own system: not on the file)
  const moi = s1.checklist.find((i) => i.type === "AGENCY" && i.agencies?.includes(72));
  ok(["KTIR", "TYPE"].every((ty) => s1.checklist.some((i) => i.type === ty)) && moi?.owner === s1.importer && moi?.due === "before_shipping" && !s1.checklist.some((i) => i.type === "COC"),
    "the routers' tariff line brings in Minpromtorg's inspection report, Roskomnadzor's type approval, and the Ministry of Information's approval, the importer's before shipping");
  const inv = afterInv.docs[s1.checklist.find((i) => i.type === "INV")?.doc];
  ok(inv?.total === 46200, `the invoice states the amount the collection is for (${inv?.currency} ${inv?.total})`);
  await docOnLink("Technical inspection report", async () => {
    await sp.fill("#e-number", "SGS-SZ-26-77120"); await sp.fill("#e-body", "SGS-CSTC Standards Technical Services, Shenzhen"); await sp.fill("#e-date", day(0)); await sp.fill("#e-validUntil", day(365));
    if (await sp.locator("#e-inspectedAt").count()) await sp.fill("#e-inspectedAt", day(-1));
    await sp.fill("#e-ter", "TER-SGS-26-55180"); await sp.fill("#e-ter-tested", day(-200)); await sp.fill("#c-models", "LW-AX3000"); await sp.fill("#c-qty", "1200");
  });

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
  await t.freightOnLink(fw, tok(fwd), "Li Wen", { number: "PRA-FI-26-0412", issuer: "Pearl River Air Logistics", currency: "USD", total: 2380 });
  const aw = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "AWB")?.state === "checked");
  const s2 = aw.shipments.find((x) => x.id === fileId);
  ok(s2.checklist.find((i) => i.type === "AWB")?.state === "checked" && s2.checklist.find((i) => i.type === "DO")?.owner === brokerOrg.id, "the air waybill is in; the broker collects the delivery order at the airport cargo terminal");

  // ================================================================ the collection: the importer names its bank, which takes it on by link
  // (URC 522, Art. 1(c)); the documents then go to it, presented in the seller's name; it hands them over against
  // payment in its own system: Sila carries the documents, not the decision
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Volga Credit Bank", email: "tradefinance@volgacredit.example", nameOnly: true });
  // (a bank not on Sila isn't e-mailed by Sila: the importer's next step is to send it the link)
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@volgacredit.example");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const yourBank = await col.locator("#bank").innerText().catch(() => "");
  ok(!!bankUrl && !(await t.mailTo("tradefinance@volgacredit.example")) && /Sila doesn't e-mail it, so send it the link/.test(yourBank) && await col.locator("#bank").getByRole("button", { name: /Copy link/ }).count() > 0,
    `the importer sends its bank the link to the collection from the file; Sila doesn't e-mail a bank that isn't on Sila (${yourBank.split("\n").slice(0, 6).join(" / ")})`);
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  // its link opens on its clients' files: the file it acts on, opened from there
  const openBankFile = async () => {
    await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const row = bk.locator("main a").filter({ hasText: fileId }).first();
    if (await row.count()) { await row.click(); await bk.waitForTimeout(1800); }
  };
  if (bankUrl) {
    await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const asked = await main(bk);
    ok(/'s documentary collection/.test(asked) && /Handle the collection/.test(asked) && !/documents received/.test(asked), `named, the bank is asked on its link to take the collection on; nothing reaches it before (${asked.split("\n").slice(0, 4).join(" / ")})`);
    await bk.getByRole("button", { name: /^Handle the collection$/ }).click(); await bk.waitForTimeout(1500);
    // the seller's documents go for collection with its collection instruction (URC 522 Art. 4), given on its link
    await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
    const terms = sp.locator("#ct-account");
    ok(await terms.count() > 0, "the bank named, the supplier is asked for its collection instruction on its link");
    if (await terms.count()) {
      await terms.fill("CN58 BKCH 4520 0000 1234 5678"); await sp.fill("#ct-bank", "Bank of China, Shenzhen Branch");
      await sp.getByRole("button", { name: /^Give the instruction$/ }).click(); await sp.waitForTimeout(400);
      await signHere(sp, "Chen Hao", "Sign and send");
      await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.collectionTerms);
    }
    await openBankFile();
    const bt = await main(bk);
    ok(/You agreed to handle the collection/.test(bt) && /Sila sent them for/.test(bt) && /Commercial invoice/.test(bt) && /Record them received/.test(bt), `taken on, the documents are presented to it with the instruction, in the seller's name, for the originals to be checked against (${bt.split("\n").slice(0, 16).join(" / ")})`);
    ok(!/The documents comply|Record the discrepancies/.test(bt), "a collection: the bank only sees the documents, it examines nothing in Sila");
    await bk.screenshot({ path: `${t.OUT}/air-bank.png`, fullPage: true });

    // the originals reach it by courier: it records them received, under its collection number, before it presents
    // them (URC 522 Art. 6)
    await bk.locator("input[id^=or-]").first().fill("BB-IN-1");
    await bk.getByRole("button", { name: /^Record them received$/ }).first().click();
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.received?.ref === "BB-IN-1"));
    await openBankFile();
    // it presents them to the importer by uploading its request for payment, as its own system issues it, with its
    // number, the amount it asks and the currency confirmed (URC 522 Art. 5, 6)
    await bk.getByRole("button", { name: /^Upload the request$/ }).first().click(); await bk.waitForTimeout(500);
    await bk.locator("input[type=file]").first().setInputFiles(t.file("Bank-advice-BB-P-1.pdf", "Advice of documents BB-P-1")); await bk.waitForTimeout(1500);
    await bk.fill("#e-number", "BB-P-1");
    await bk.selectOption("#e-currency", "USD");
    await bk.fill("#e-total", "46200");
    await bk.getByRole("button", { name: /^Review and sign$/ }).first().click();
    await signHere(bk, "Marina Fadeeva");
    await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "presented" && a.ref === "BB-P-1") && x.advice?.amount === 46200 && !!x.advice?.doc));
    // the bank, waiting on the importer: said once, at the top of its page; one way to replace its request (FINDINGS 24, 30)
    await openBankFile();
    { const x = await main(bk); const n = (x.match(/Waiting for [^\n]* to pay/g) ?? []).length;
      ok(n === 1, `the collecting bank reads once that it waits on the importer (${n} times)`);
      ok(!(/Upload a new request/.test(x) && /New version/.test(x)), "the collecting bank has one way to replace its request"); }
    await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
    const asked2 = await main(col);
    // (its documents to send on lead the file; the payment step says what it is asked to pay, and opens the advice)
    ok(/asks you to pay USD 46,200|Pay .*USD 46,200 for the documents/.test(asked2), `presented, the importer sees the amount the bank's request asks (${asked2.split("\n").filter((l) => /asks you to pay|Pay Volga/.test(l)).join(" / ")})`);
    await col.getByRole("link", { name: /^Open the request$|^Open$/ }).first().click(); await col.waitForTimeout(1800);
    const set2 = await main(col);
    ok(/presented \d+ documents? to you/.test(set2) && /Commercial invoice/.test(set2), "the importer opens the documents presented to it");
    ok(/request for payment/i.test(set2) && /BB-P-1/.test(set2) && /USD 46,200/.test(set2) && /through Volga/.test(set2) && !/IBAN|debit authorisation/i.test(set2), `the importer reads the bank's request for payment: its number and what it asks, paid through the bank (${set2.split("\n").filter((l) => /request|USD|through/i.test(l)).slice(0, 4).join(" / ")})`);
    // (it pays through the bank, outside Sila, and marks the advice paid here)
    await col.getByRole("button", { name: /^Mark it paid$/ }).click();
    await col.getByRole("button", { name: /^Confirm$/ }).click();
    const paid = await until(col, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.drawee?.pay));
    ok(paid?.bankSets?.some((x) => x.shipment === fileId && x.drawee?.pay), "the importer marks the bank's request as paid");
    // the bank sees it, confirms the funds in its own system, and records the release, then the proceeds sent to the seller
    await openBankFile();
    const bt2 = await main(bk);
    ok(/marked your request as paid/.test(bt2) && /record the payment/i.test(bt2), "the bank sees the request marked paid, and its step is to confirm and release");
    // (the importer's word is not the bank's record: it confirms the funds in its own system and chooses what it records,
    // nothing chosen for it; manual run E6, F6)
    ok(!(await bk.locator("input[name^=act-]:checked").count()), "the importer marked it paid: the bank's record still starts with nothing chosen for it");
    await bk.locator("label").filter({ hasText: /^Paid, documents released to the importer$/ }).first().click();
    await bk.locator("input[id^=ref-]").first().fill("BB-R-1");
    await bk.getByRole("button", { name: /^Review and sign$/ }).first().click();
    await signHere(bk, "Marina Fadeeva");
    const rel = await until(bk, (st) => st.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "released")));
    ok(rel?.bankSets?.some((x) => x.shipment === fileId && x.acts?.some((a) => a.kind === "released" && a.ref === "BB-R-1")), "paid, the bank releases the documents to the importer, under its reference");
    // its step in hand said once on its page, as the page model has it (file-page.ts stepsLead, RUN-PLAN D425): the
    // collection's list leads the page with it, nothing above it names it again
    await openBankFile();
    // (a heading is a line of its own; the step's line goes on to the account and the charges: "… paid. Remit the
    // proceeds to …, account …")
    { const x = await main(bk); const heads = x.split("\n").map((l) => l.trim()).filter((l) => /^Remit the proceeds to /.test(l));
      ok(heads.length === 1, `paid, the collecting bank's page names its step in hand once, at the head of its collection's steps (${heads.length} times: ${heads.join(" / ")})`); }
  }
  const s3 = (await t.state(col)).shipments.find((x) => x.id === fileId);

  // ================================================================ the approvals come in
  // what the supplier and the forwarder sent reaches the importer first: released to the broker, customs and Minpromtorg
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const rel1 = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter((i) => i.held).length === 0 && Object.values(st.docs).some((d) => d.type === "INV" && d.shipment === fileId));
  ok(!!rel1 && Object.values(rel1.docs).some((d) => d.type === "AWB" && d.shipment === fileId), "the importer's colleague releases what came in to the broker, customs and Minpromtorg, signed");
  const submitOwn = async (who, pw, base, name, fill) => {
    await who.goto("about:blank"); await who.goto(`${B}${base}?id=${fileId}#documents`); await who.waitForTimeout(1800);
    const row = who.locator("li").filter({ hasText: name }).getByRole("button", { name: /^(Submit|Send a correction|Upload)$/ });
    if (!(await row.count())) return ok(false, `${name}: no way to submit it on the file (${base}): ${(await who.locator("main li").allInnerTexts()).map((x) => x.split("\n")[0]).join(" / ")}`);
    await row.first().click(); await who.waitForTimeout(500);
    await who.locator("input[type=file]").first().setInputFiles(t.file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await who.waitForTimeout(1500);
    await fill(who);
    return ok(await send(who, pw, name), `${base.startsWith("/broker") ? "the broker" : "the importer"} submits the ${name.toLowerCase()}, signed`);
  };
  const papersFill = (number, body, valid) => async (w) => { await w.fill("#e-number", number); for (const [id, v] of [["#e-issuingBody", body], ["#e-validUntil", valid], ["#e-date", day(0)]]) if (await w.locator(id).count()) await w.fill(id, v); };
  // (a type approval names the models it approves, and is refused at signing without them: doc-fields.ts, D880)
  await submitOwn(col, PW.colleague, "/trade/shipment/", "Type approval", async (w) => { await papersFill("RKN-TA-26-04117", "Roskomnadzor", day(700))(w); await w.fill("#c-models", "LW-AX3000"); });
  await submitOwn(col, PW.colleague, "/trade/shipment/", "Approval from the Ministry of Information", papersFill("MOI-EA-26-30917", "Ministry of Information, Engineering Affairs Sector", day(180)));
  // Minpromtorg's conformity clearance comes on the declaration (core procedure.ts): nothing to upload for it yet

  // the importer's own documents, released to the broker and customs (the broker's are its own)
  await release(imp, PW.imp, fileId, [/^Customs/]);
  // ================================================================ the declaration, prepared before the goods land
  const before = (i) => i.type !== "COC" && i.type !== "DO";
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter(before).every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.filter(before).every((i) => i.state === "checked"), `every document the declaration is made from is in and checked (${rs?.checklist.filter((i) => before(i) && i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: /Prepare the declaration|Send to an authorised signatory to sign/ }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: /Prepare it anyway|Send it anyway/ }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  const prepared = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "draft");
  ok(prepared.shipments.find((x) => x.id === fileId)?.declaration.state === "draft", "the clerk prepares the declaration before the goods land");
  // ================================================================ the goods land: the delivery order, then the declaration is approved against it
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${tok(fwd)}`); await fw.waitForTimeout(1800);
  // the flight landed today
  await fw.getByLabel("New arrival date").fill(day(0));
  await fw.getByRole("button", { name: /^Update$/ }).click(); await fw.waitForTimeout(1500);
  await submitOwn(brk, PW.broker, "/broker/file/", "Delivery order", papersFill("SVO-DO-26-88214", "Russia airport cargo terminal", day(5)));
  const doIn = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(doIn.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the goods landed, the broker collects the delivery order at the cargo terminal");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await brk.getByRole("button", { name: /Approve and sign/ }).click();
  await signHere(brk, PW.broker, /Approve declaration/);
  await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  const est = (await main(brk)).match(/Sila's duty estimate: (RUB.[\d,.]+\d|none[^.]*)/)?.[1];
  ok(!!est, `Sila estimates the duty from the tariff (${est})`);
  // approved: Sila's last step; the broker files it in the customs system from the sheet
  // every officer sees every file (the desk starts on the officer's own post): the pre-arrival desk and the officer at Saint Petersburg alike
  await desk.goto(`${B}/customs/pack/?id=${fileId}`); await desk.waitForTimeout(2000);
  const pack = await main(desk);
  ok(/Routers/i.test(pack) && /Approved/.test(pack), "customs' pre-arrival desk sees the declared air file");
  await officer.goto(`${B}/customs/pack/?id=${fileId}`); await officer.waitForTimeout(2000);
  ok(/Routers/i.test(await main(officer)), "and the officer at Saint Petersburg opens the airport's file too");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/air-2-done.png`, fullPage: true });
  ok(/Mark the goods released once customs releases them/.test(await main(col)), "declared: its one step left is the importer marking the goods released");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await t.filed(brk, fileId, "10005020/111026/0088214", imp);

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
