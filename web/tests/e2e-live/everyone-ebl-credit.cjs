// Every party to an eBL under a letter of credit, from an empty database (research/26, docs/adr/0026): office desks
// from China by sea, paid by a credit Sberbank issues. The importer's bank gets in touch from its link and Sila's
// team opens its account, where it uploads the credit; the supplier names its own bank by e-mail, whose account Sila's
// team opens the same way; the forwarder issues the bill of lading in Sila as an eBL to order. Title then follows the credit: the supplier endorses it to its
// bank, which presents it to the issuing bank under its reference; the issuing bank refuses the first presentation and
// returns the bill with the discrepancies, takes the second and endorses it to the importer under its reference; the
// importer surrenders it to the agent at Saint Petersburg for the delivery order, and the authorised signatory approves the
// declaration. BASE=http://localhost:8080 node tests/e2e-live/everyone-ebl-credit.cjs
const { T, K } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW, handToClerk } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { adm, brk, clerk, col, brokerOrg } = await parties(t);

  // ================================================================ the file: desks from China, by a letter of credit
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Foshan Hongda Furniture Co., Ltd."); await col.fill("#new-email", "sales@hongda.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9403301100"]); // desks
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^FOB/) }).click().catch(() => {});
  await col.getByRole("button", { name: T(/Letter of credit/) }).click();
  await col.getByRole("button", { name: T(/^Electronic bill of lading/) }).click();
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Shunde Pearl River Freight"); await col.fill("#fwd-email", "docs@pearlfreight.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(16));
  // under a credit the supplier is asked for its proforma first; the forwarder, once the credit is in (it sets what it issues)
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const orgNamed = (st, n) => Object.values(st.orgs).find((o) => (o.name.en.startsWith(n) || (o.name.ru ?? "").startsWith(n)));
  const fileOf = (st) => st.shipments.find((x) => x.id === fileId);
  const sup = orgNamed(opened, "Foshan Hongda"), fwd = orgNamed(opened, "Shunde Pearl River");
  const tok = (st, org) => st.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  ok(fileOf(opened)?.payment === "lc" && !!tok(opened, sup) && !tok(opened, fwd), `the colleague opens ${fileId}: desks from China, paid by letter of credit; the supplier is asked for its proforma, the forwarder waits for the credit`);

  // a party on a link asks for its account; it is set up from the e-mail, which proves the mailbox
  const claim = async (who, token, name, pw, email) => {
    const p = await page(who); p.link = token;
    await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    // an account that is optional opens from its line first
    if (!(await p.getByLabel(T("Your name")).count())) { await p.getByRole("button", { name: T("Create my account") }).first().click(); await p.waitForTimeout(300); }
    await p.getByLabel(T("Your name")).fill(name);
    await p.getByRole("button", { name: T(/^(Register|Create my account)$/) }).click(); await p.waitForTimeout(2000);
    ok(T(/Check your e-mail/).test(await main(p)), `${who} asks for its account from its link; Sila e-mails its contact`);
    await p.goto(t.local(await t.mailTo(email))); await p.waitForTimeout(1200);
    await p.fill("#password", pw); await p.fill("#again", pw);
    await p.getByRole("button", { name: T(/^Accept$/) }).click();
    await t.afterConfirm(p, email, pw); await p.waitForURL(/\/trade\//, { timeout: 20000 }); await p.waitForTimeout(800);
    return p;
  };
  // a bank's link says to get in touch: Sila's team opens its account (adding its first person, who accepts the
  // invitation), and nothing on the link registers it
  const openBank = async (who, token, row, name, email, pw) => {
    const p = await page(`${who}, on its link`);
    await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    ok(T(/team@sila\.example/).test(await main(p)) && !(await p.getByRole("button", { name: T(/^(Register|Create my account)$/) }).count()),
      `${who}'s link says to get in touch with Sila's team for its account, and has nothing to register with`);
    await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1000);
    await adm.getByPlaceholder(T("Search by name, e-mail or identifier")).fill(row); await adm.waitForTimeout(300);
    await adm.locator("tr").filter({ hasText: T(row)}).filter({ has: adm.getByRole("button", { name: T("Add a person") }) }).first().getByRole("button", { name: T("Add a person") }).click(); await adm.waitForTimeout(300);
    await adm.fill("#m-name", name); await adm.fill("#m-email", email); await require("./lib.cjs").fillTitle(adm, "#m-title", "Торговое финансирование");
    await adm.getByRole("button", { name: T("Add and invite") }).click(); await adm.waitForTimeout(1500);
    const seat = await t.accept(email, pw, /\/trade\//);
    ok(/\/trade\//.test(seat.url()), `Sila's team opens ${owns(who)} account: ${name} accepts the invitation`);
    seat.link = token;
    return seat;
  };
  const owns = (x) => (x.endsWith("s") ? `${x}'` : `${x}'s`);
  // a paper on the company's papers page: its file, its number, what it states beside it, signed
  const paper = async (p, pw, name, number, more) => {
    await p.goto("about:blank"); await p.goto(`${B}/trade/papers/`); await p.waitForTimeout(1500);
    const add = p.locator("main li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^Add$/) });
    if (!(await add.count())) return ok(false, `no ${name} to add: ${(await main(p)).split("\n").slice(0, 20).join(" / ")}`);
    await add.first().click(); await p.waitForTimeout(400);
    await p.locator("input[type=file]").first().setInputFiles(t.file(`${name.replace(/\W+/g, "-")}-${number}.pdf`)); await p.waitForTimeout(1500);
    await p.fill("#e-number", number);
    if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", day(400));
    if (more) await more(p);
    return send(p, pw, name, /^Sign and add$/);
  };

  // ================================================================ the importer's bank: the credit from its link, then its account and papers
  await t.shareWithBank(col, PW.colleague, fileId, { name: "ПАО Сбербанк", email: "tradefinance@sberbank.example", ask: ["Letter of credit"] });
  // (a bank not on Sila isn't e-mailed by Sila: the importer sends it the link from the file)
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@sberbank.example");
  ok(!!bankUrl && !(await t.mailTo("tradefinance@sberbank.example")), "the importer has its bank's link to send it; Sila doesn't e-mail a bank that isn't on Sila");
  const bkToken = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  const BANK_PW = "volgacredit-tf-2026-w", SBANK_PW = "boc-foshan-2026-z", FWD_PW = "pearl-freight-2026-y", SUP_PW = "hongda-foshan-2026-v";
  // the eBL agreed passes through the banks under the credit, the issuing bank among them: it has its account on Sila
  // before it uploads the credit there
  const ib = await openBank("the issuing bank", bkToken, "Сбербанк", "Григорий Громов", "g.gromov@sberbank.example", BANK_PW);
  // (its account made, the bank signs as the person in its seat: its password)
  if (bkToken) await t.creditOnLink(ib, bkToken, BANK_PW, { number: "BB-ILC-26-005120", date: day(-2), bank: "ПАО Сбербанк", currency: "RUB", amount: 1536000, latest: day(10), expiry: day(30),
    calls: ["Commercial invoice", "Packing list", "Bill of lading"] });
  const credited = await until(col, (st) => !!fileOf(st)?.checklist.find((i) => i.type === "LC")?.doc);
  ok(credited.docs[fileOf(credited)?.checklist.find((i) => i.type === "LC")?.doc]?.total === 1536000, "the issuing bank uploads the credit for 1 536 000 ₽ from its link");
  const asked2 = await until(col, (st) => !!tok(st, fwd));
  const fwdToken = tok(asked2, fwd);
  ok(!!fwdToken, "the credit in, the forwarder is asked for the bill of lading");
  const issuing = fileOf(credited)?.bank;
  // Sila's team verified it when it opened its account: its seat opens on its files, with no papers to give
  await ib.goto("about:blank"); await ib.goto(`${B}/trade/`); await ib.waitForTimeout(1500);
  { const home = await main(ib);
    ok(home.includes(fileId) && T(/Issuing bank/).test(home) && !T(/Add papers/).test(home), "the bank's seat opens on the file it is the issuing bank on, with no papers asked of it"); }
  await ib.screenshot({ path: `${t.OUT}/credit-1-bank-seat.png`, fullPage: true });

  // ================================================================ the supplier: its checklist, its documents, its bank
  const sp = await page("the supplier");
  // the shipper the eBL is issued to: it registers from its link first
  await t.registerOnLink(sp, tok(opened, sup), "Chen Jie", SUP_PW, sup.email, "the supplier");
  ok(await t.giveChecklist(sp, `/request/?t=${tok(opened, sup)}`, SUP_PW, { registryNo: "91440606MA4UJ8KQ2X", authority: "Foshan Shunde Market Supervision Administration", issued: day(-90),
    signatory: "Chen Jie", title: "General Manager", iban: "CN0001234567890123", bank: "Bank of China, BKCHCNBJ500" }), "the supplier gives its registry extract, signatory and account from its link, signed");
  for (const [name, fill] of [
    ["Commercial invoice", async () => { await sp.fill("#e-number", "HD-INV-26-0412"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
      await sp.fill("#l0-desc", "Steel office desks, 140 x 70 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9403301100"); await sp.fill("#l0-qty", "150"); await sp.fill("#l0-unitPrice", "10240");
      if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN"); await t.certifyOrigin(sp); await t.terms(sp, "FOB", "Shekou"); }],
    ["Packing list", async () => { await sp.fill("#e-number", "HD-PL-26-0412"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Steel office desks, 140 x 70 cm"); await sp.fill("#l0-packages", "150"); await sp.fill("#l0-netKg", "5250"); await sp.fill("#l0-grossKg", "5700"); }],
  ]) {
    if (await openOnLink(sp, sp.link, name)) { await fill(); ok(await send(sp, SUP_PW, name), `the supplier sends the ${name.toLowerCase()}, signed`); }
    else ok(false, `the supplier's link has no ${name.toLowerCase()} to upload`);
  }
  // (no certificate of origin: the credit doesn't call for one, and desks from China need none, the invoice stating their
  // origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
  ok(!(await openOnLink(sp, sp.link, "Certificate of origin")), "the supplier isn't asked for a certificate of origin");
  // its own bank, which the credit nominates to take the documents: named by its trade finance e-mail
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  // optional, offered beside the eBL: its own bank to present through, instead of presenting to the issuing bank directly
  await sp.getByRole("button", { name: T("Present through your own bank instead") }).first().click(); await sp.waitForTimeout(300);
  await sp.selectOption("#sb-pick", "__new"); await sp.waitForTimeout(300);
  await sp.fill("#sb-name", "Bank of China, Foshan Branch"); await sp.selectOption("#sb-country", "CN"); await sp.fill("#sb-email", "tradeservices@boc-foshan.example");
  await sp.getByRole("button", { name: T("Present through this bank") }).click(); await sp.waitForTimeout(1500);
  const sbNamed = await until(col, (st) => !!fileOf(st)?.sellerBank);
  const nominated = fileOf(sbNamed)?.sellerBank;
  ok(!!nominated && sbNamed.orgs[nominated]?.kind === "bank" && sbNamed.orgs[nominated]?.country === "CN", "the supplier names its own bank, the one the credit nominates, by its e-mail");
  // (the supplier sends its bank the link from its own file: Sila doesn't e-mail a bank that isn't on Sila)
  const sbUrl = await t.bankLink(sp, fileId, "tradeservices@boc-foshan.example");
  ok(!!sbUrl && !(await t.mailTo("tradeservices@boc-foshan.example")) && T(/Send it the link|send it the link to this file/i).test(await main(sp)), "the supplier has its bank's link to send it, and its file says to; Sila doesn't e-mail it");
  const sbToken = sbUrl ? new URL(t.local(sbUrl)).searchParams.get("t") : undefined;
  const nb = await openBank("the nominated bank", sbToken, "Bank of China, Foshan Branch", "Li Wei", "li.wei@boc-foshan.example", SBANK_PW);

  // ================================================================ the forwarder's account; Sila verifies the supplier and the forwarder (the banks it verified opening theirs)
  const fw = await claim("the forwarder", fwdToken, "Lin Hao", FWD_PW, fwd.email);
  ok(await paper(fw, FWD_PW, "Trade-registry extract", "REG-SHUNDE-2016-0912"), "the forwarder gives its registry extract, signed");
  await t.verifyApp(adm, "Foshan Hongda Furniture Co., Ltd.", "Extract: USCC 91440606MA4UJ8KQ2X, manufacture of office furniture", "maker");
  await t.verifyApp(adm, "Shunde Pearl River Freight", "Extract: REG-SHUNDE-2016-0912, freight forwarding");
  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
  ok(!T(/Banking licence/).test(await main(adm)), "no bank applies to Sila's reviewer: its account is opened by Sila's team");
  await adm.screenshot({ path: `${t.OUT}/credit-2-review.png`, fullPage: true });
  const verified = await until(col, (st) => [sup.id, fwd.id, issuing, nominated].every((id) => st.orgs[id]?.verified === "verified"), 20000);
  ok([sup.id, fwd.id, issuing, nominated].every((id) => verified.orgs[id]?.verified === "verified"), "Sila verifies the supplier and the forwarder, signed; both banks are verified with their accounts");

  // ================================================================ the forwarder issues the eBL to order; the supplier holds title
  const sign = async (p, secret) => {
    const sd = p.getByLabel(T("Review and sign"));
    await sd.getByText(T(/^(Sign in again|Password confirmed at .+|Your full name|Your full name and the code Sila e-mailed)$/)).first().waitFor({ timeout: 10000 });
    await signHere(p, secret);
  };
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${fwdToken}`); await fw.waitForTimeout(1800);
  // (a forwarder with its account on Sila issues it there)
  await fw.getByRole("link", { name: T(/^(Issue the bill of lading|Issue it in Sila|Issue the eBL in Sila)$/) }).click(); await fw.waitForURL(/request\/bl|trade\/bl/); await fw.waitForTimeout(1200);
  const blPage = fw.url();
  { const fill = fw.getByRole("button", { name: T(/Fill in the form/) }); if (await fill.count()) { await fill.click(); await fw.waitForTimeout(500); } }
  { const shared = fw.locator("label").filter({ hasText: T("Part of a shared container") }).locator("input[type=checkbox]"); if (await shared.count() && await shared.isChecked()) { await shared.uncheck(); await fw.waitForTimeout(300); } }
  if (!(await fw.locator("#bl-c0").count())) { await fw.getByRole("button", { name: T("Add a container") }).click().catch(() => {}); await fw.waitForTimeout(300); }
  const blIds = await fw.locator("main input, main select, main textarea").evaluateAll((xs) => xs.map((x) => x.id).filter(Boolean));
  for (const [id, v] of [["#bl-number", "SPRF2610412"], ["#bl-booking", "SPRF-BK-0412"], ["#bl-vessel", "COSCO SHIPPING ARIES"], ["#bl-voyage", "022W"], ["#bl-p0", "150"], ["#bl-w0", "5700"], ["#bl-m0", "58.4"], ["#bl-c0", "CSNU6184414"], ["#bl-s0", "CN4471820"]]) if (blIds.includes(id.slice(1))) await fw.fill(id, v); await t.blPort(fw, "Shekou");
  await fw.getByRole("button", { name: T(/Send to Foshan Hongda/) }).click(); await fw.waitForTimeout(1500);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  await sp.getByRole("button", { name: T("Approve the draft") }).click(); await sp.waitForTimeout(1200);
  await fw.goto("about:blank"); await fw.goto(blPage); await fw.waitForTimeout(1800);
  await fw.locator("label").filter({ hasText: T("Electronic bill of lading (eBL)") }).click();
  await fw.selectOption("#bl-agent", "__new"); await fw.fill("#bl-agent-name", "Baltic Gateway Shipping Agencies"); await fw.fill("#bl-agent-email", "do@nevagateway.example");
  { const terms = fw.getByText(T("We accept Sila's eBL terms"), { exact: false }); if (await terms.count()) await terms.first().click(); }
  await fw.getByRole("button", { name: T(/Sign and issue/) }).click(); await fw.waitForTimeout(400);
  await sign(fw, FWD_PW);
  const issued = await until(col, (st) => Object.values(st.docs).some((d) => d.ebl && d.number === "SPRF2610412"), 20000);
  const eblOf = (st) => Object.values(st.docs).find((d) => d.ebl && d.number === "SPRF2610412");
  ok(eblOf(issued)?.ebl?.holder === sup.id, "the forwarder issues the eBL to order in Sila, signed; the supplier holds title");

  // ================================================================ title follows the credit
  // the supplier's next step is its own bank: one click, its signature with the code Sila e-mails it
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/Pass it to the bank with the documents/).test(await main(sp)), "the supplier's file says the eBL goes to the bank with the documents");
  { const terms = sp.getByText(T("We accept Sila's eBL terms"), { exact: false }); if (await terms.count()) await terms.first().click(); }
  await sp.screenshot({ path: `${t.OUT}/credit-3-supplier-holds.png`, fullPage: true });
  await sp.getByRole("button", { name: T(/^(Endorse|Hand over) to Bank of China/) }).click(); await sp.waitForTimeout(400);
  await sign(sp, SUP_PW);
  const atNb = await until(col, (st) => eblOf(st)?.ebl?.holder === nominated, 20000);
  ok(eblOf(atNb)?.ebl?.holder === nominated, "the supplier endorses the eBL to its bank, signed");

  // a bank passes it on from its desk, under its own reference
  const pass = async (p, pw, to, ref, reasons) => {
    await p.goto("about:blank"); await p.goto(`${B}/trade/`); await p.waitForTimeout(1800);
    await p.getByRole("button", { name: T(/^Pass on$/) }).first().click(); await p.waitForTimeout(400);
    await p.getByRole("button", { name: T(new RegExp(`^${reasons ? "Return" : "(Endorse|Hand over)"} to ${to}`))}).first().click(); await p.waitForTimeout(400);
    await p.fill("#tp-ref", ref);
    if (reasons) await p.fill("#tp-note", reasons);
    { const terms = p.getByText(T("We accept Sila's eBL terms"), { exact: false }); if (await terms.count()) await terms.first().click(); }
    await p.getByRole("button", { name: T(/^Sign$/) }).click(); await p.waitForTimeout(400);
    await sign(p, pw);
  };
  await nb.goto(`${B}/trade/`); await nb.waitForTimeout(1800);
  ok(T(/eBLs you hold\s*1/).test(await main(nb)) && T(/SPRF2610412/).test(await main(nb)) && T(/Nominated bank/).test(await main(nb)), "the nominated bank's desk lists the eBL it holds, as the credit's nominated bank");
  await nb.screenshot({ path: `${t.OUT}/credit-4-nominated-desk.png`, fullPage: true });
  await pass(nb, SBANK_PW, "ПАО Сбербанк", "BOC-FS-NEG-26-0412");
  const atIb = await until(col, (st) => eblOf(st)?.ebl?.holder === issuing, 20000);
  ok(eblOf(atIb)?.ebl?.steps.at(-1)?.ref === "BOC-FS-NEG-26-0412", "the nominated bank presents it to the issuing bank under its own reference, signed");
  // the issuing bank examines the documents before the bill moves (UCP 600 Art. 14-16): it refuses them, holding them
  // for the applicant's waiver; the importer waives; the bank honours on the waiver. (Returning the eBL on a refusal,
  // and passing it again, is covered by server/test/title-rules.test.ts and the walks' refusal turns; D477, D485.)
  const setOf = (st) => (st.bankSets ?? []).find((x) => x.shipment === fileId && x.to === issuing && !x.replacedBy && !x.declined);
  const atIssuing = await until(col, (st) => !!setOf(st), 20000);
  const setId = setOf(atIssuing)?.id;
  ok(!!setId, `the documents are presented to the issuing bank as a set (${setId})`);
  const ibSet = `${B}/trade/bank-set/?id=${fileId}&set=${setId}`;
  await ib.goto("about:blank"); await ib.goto(`${B}/trade/`); await ib.waitForTimeout(1800);
  ok(!(await ib.getByRole("button", { name: T(/^Pass on$/) }).count()), "before its decision on the documents, the issuing bank has no step to pass the eBL on");
  await ib.goto("about:blank"); await ib.goto(ibSet); await ib.waitForTimeout(1800);
  if (await ib.locator("input[id^=or-]").count()) {
    await ib.locator("input[id^=or-]").first().fill("BB-IN-26-0412");
    await ib.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(col, (st) => !!setOf(st)?.received, 20000);
    await ib.reload(); await ib.waitForTimeout(1800);
  }
  const NOTE = "Документы представлены с опозданием; вес брутто в упаковочном листе расходится с коносаментом";
  const refuse = ib.locator("label").filter({ hasText: T(/^They don't comply: refuse/) });
  if (await refuse.count()) {
    await refuse.first().click();
    await ib.locator("input[id^=ref-]").first().fill("BB-DISC-26-0412");
    await ib.locator("textarea[id^=note-]").first().fill(NOTE);
    await ib.locator("label").filter({ hasText: T(/^Holding the documents until the applicant waives/) }).first().click();
    await ib.getByRole("button", { name: T(/^Review and sign$/) }).first().click(); await ib.waitForTimeout(400);
    await sign(ib, BANK_PW);
  } else ok(false, `the issuing bank has no way to refuse: ${(await main(ib)).split("\n").slice(0, 24).join(" / ")}`);
  const refused = await until(col, (st) => setOf(st)?.acts?.some((a) => a.kind === "discrepant"), 20000);
  const refusal = setOf(refused)?.acts?.find((a) => a.kind === "discrepant");
  ok(refusal?.ref === "BB-DISC-26-0412" && refusal?.disposal === "waiver" && /с опозданием/.test(refusal?.note ?? ""), `the issuing bank refuses under its reference, with the discrepancies, holding the documents for the applicant's waiver (${refusal?.ref}, ${refusal?.disposal})`);
  ok(eblOf(refused)?.ebl?.holder === issuing, "the issuing bank holds the eBL while the applicant decides");
  await col.goto("about:blank"); await col.goto(ibSet); await col.waitForTimeout(1800);
  const waive = col.getByRole("button", { name: T(/^Waive the discrepancies$/) });
  if (await waive.count()) { await waive.first().click(); await col.waitForTimeout(400); await signHere(col, PW.colleague, /^Sign and send/); }
  else ok(false, `the importer has no way to waive: ${(await main(col)).split("\n").slice(0, 24).join(" / ")}`);
  const waived = await until(col, (st) => !!setOf(st)?.waiver, 20000);
  ok(setOf(waived)?.waiver?.waive === true, "the importer waives the discrepancies, signed");
  await ib.goto("about:blank"); await ib.goto(ibSet); await ib.waitForTimeout(1800);
  { const honour = ib.locator("label").filter({ hasText: T(/^Honoured on the applicant's waiver$/) }); if (await honour.count()) await honour.first().click(); }
  await ib.locator("input[id^=ref-]").first().fill("BB-HON-26-0412");
  await ib.getByRole("button", { name: T(/^Review and sign$/) }).first().click(); await ib.waitForTimeout(400);
  await sign(ib, BANK_PW);
  const honoured = await until(col, (st) => setOf(st)?.acts?.some((a) => a.kind === "complying"), 20000);
  ok(setOf(honoured)?.acts?.some((a) => a.kind === "complying" && a.ref === "BB-HON-26-0412"), "the issuing bank honours on the waiver, under its reference");
  // the issuing bank takes it up and endorses it to the applicant, under its reference
  await pass(ib, BANK_PW, "Балтика", "BB-REL-26-0412");
  const atImp = await until(col, (st) => eblOf(st)?.ebl?.holder === fileOf(st)?.importer, 20000);
  const steps = eblOf(atImp)?.ebl?.steps ?? [];
  ok(steps.map((x) => x.kind).join(",") === "issued,endorsed,endorsed,endorsed", `title went: shipper, nominated bank, issuing bank, then the importer (${steps.map((x) => x.kind).join(", ")})`);
  ok(steps.filter((x) => atImp.orgs[x.by]?.kind === "bank").every((x) => !!x.ref), "every bank's step carries its own reference");
  await ib.goto("about:blank"); await ib.goto(`${B}/trade/`); await ib.waitForTimeout(1800);
  ok(!T(/eBLs you hold/).test(await main(ib)) && T(/Passed on\s*1/).test(await main(ib)), "the issuing bank holds nothing now; the bill is one line among those it passed on");
  await ib.screenshot({ path: `${t.OUT}/credit-5-issuing-desk.png`, fullPage: true });

  // ================================================================ the freight, the release, arrival and the delivery order
  await t.freightOnLink(fw, fwdToken, FWD_PW, { number: "SPRF-FI-26-0412", issuer: "Shunde Pearl River Freight", currency: "RUB", total: 148000 });
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const named = await until(col, (st) => st.requests.some((r) => r.shipment === fileId && st.orgs[r.to]?.email === "do@nevagateway.example"));
  const agentReq = named.requests.find((r) => r.shipment === fileId && named.orgs[r.to]?.email === "do@nevagateway.example");
  // the vessel berths: the forwarder updates the arrival on its link (the delivery order, and the eBL surrendered for
  // it, follow the arrival)
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${fwdToken}`); await fw.waitForTimeout(1800);
  await fw.getByLabel(T("New arrival date")).fill(day(0));
  await fw.getByRole("button", { name: T(/^Update$/) }).click(); await fw.waitForTimeout(1500);
  const ag = await page("agent");
  // the eBL is surrendered to the agent for the delivery order: it registers from its link first
  await t.registerOnLink(ag, agentReq?.token, "Konstantin Vasiliev", "gorizont-gateway-2026-q", "do@nevagateway.example", "the shipping agent");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  const surrender = col.getByRole("button", { name: T(/^Surrender to the carrier/) });
  await surrender.first().waitFor({ timeout: 10000 }).catch(() => {});
  ok(await surrender.count() > 0, "the importer's next step: surrender the eBL to the agent for delivery");
  if (await surrender.count()) { await surrender.first().click(); await col.waitForTimeout(400); await signHere(col, PW.colleague, "Surrender for delivery"); await col.waitForTimeout(1500); }
  const gone = await until(col, (st) => eblOf(st)?.ebl?.state !== "active", 20000);
  ok(eblOf(gone)?.ebl?.steps.some((x) => x.kind === "surrendered"), "the importer surrenders the eBL to the agent");
  ok(await t.acceptSurrender(ag, agentReq?.token, "gorizont-gateway-2026-q"), "the agent accepts the surrender once its charges are settled, signed");
  const taken = await until(col, (st) => eblOf(st)?.ebl?.state === "surrendered", 20000);
  ok(eblOf(taken)?.ebl?.state === "surrendered", `the eBL is surrendered: title ends with the agent (${eblOf(taken)?.ebl?.state})`);
  await ag.goto("about:blank"); await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
  const row = ag.locator("li").filter({ hasText: T("Delivery order") }).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
  if (await row.count()) {
    await row.first().click(); await ag.waitForTimeout(500);
    await ag.locator("input[type=file]").first().setInputFiles(t.file("Delivery-order.pdf", "Delivery order")); await ag.waitForTimeout(1500);
    await ag.fill("#e-number", "GGSA-DO-26-0412");
    ok(await send(ag, "gorizont-gateway-2026-q", "Delivery order"), "the agent issues the delivery order on the surrendered eBL, signed, in its account");
  } else ok(false, `the agent's link has no delivery order to send: ${(await main(ag)).split("\n").slice(0, 20).join(" / ")}`);
  await release(col, PW.colleague, fileId, [/^Customs/]);

  // ================================================================ the declaration: Sila's last step
  const ready = await until(brk, (st) => fileOf(st)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(fileOf(ready)?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${fileOf(ready)?.checklist.filter((i) => i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await handToClerk(t, brk, fileId);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  { const anyway = clerk.getByRole("button", { name: T(/Prepare it anyway|Send it anyway/) }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await brk.getByRole("button", { name: T(/^Approve the declaration$/) }).click();
  await signHere(brk, PW.broker, /Approve declaration/);
  const done = await until(brk, (st) => fileOf(st)?.declaration.state === "approved");
  ok(fileOf(done)?.declaration.state === "approved" && fileOf(done)?.broker === brokerOrg.id, "the authorised signatory approves the declaration, signed: Sila's last step");
  await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/credit-6-done.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
