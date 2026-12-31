// Things going wrong with the money, run by hand in the browser by each party they reach (READY-PLAN step 6), from an
// empty database, each window saved as the party sees it in English on a laptop and in Russian on a phone
// (out/money-NN-*.png). A file under a letter of credit: the issuing bank refuses the presentation for a discrepancy
// Sila can't see on a scan (the certificate of origin unsigned) and holds the documents for the applicant's waiver; the
// importer waives; the bank honours on the waiver and releases the documents. A file paid in advance: the importer's
// transfer went to an account the proforma doesn't name (a payment diverted by a forged e-mail), which both parties are
// shown; the supplier confirms what reached it; then the ship
// date passes with its documents unsent, and they are overdue. BASE=http://localhost:8080 node tests/e2e-live/defects-money.cjs
const { T, K, seq } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, signIn } = t;
  const { brk, col } = await parties(t);
  const PHONE = { width: 390, height: 844 };
  const colAr = await page("importer, Russian", { lang: "ru", viewport: PHONE });
  await signIn(colAr, "ilebedev@baltikafoods.example", PW.colleague, /\/trade\//);
  const supAr = await page("supplier, Russian", { lang: "ru", viewport: PHONE });
  const bkAr = await page("bank, Russian", { lang: "ru", viewport: PHONE });
  let n = 0;
  // a window, as the party sees it in English on its laptop, and in Russian on a phone
  const shot = async (name, p, url, ar) => {
    n += 1; const tag = `${String(n).padStart(2, "0")}-${name}`;
    await p.goto("about:blank"); await p.goto(url); await p.waitForTimeout(1800);
    await p.screenshot({ path: `${t.OUT}/money-${tag}-en.png`, fullPage: true });
    if (ar) { await ar.goto("about:blank"); await ar.goto(url); await ar.waitForTimeout(1800); await ar.screenshot({ path: `${t.OUT}/money-${tag}-ar.png`, fullPage: true }); }
  };
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);
  const orgNamed = (st, name) => Object.values(st.orgs).find((o) => (o.name.en.startsWith(name) || (o.name.ru ?? "").startsWith(name)));
  const tok = (st, id, org) => st.requests.find((r) => r.shipment === id && r.to === org?.id)?.token;
  const opened = async () => {
    await col.getByRole("button", { name: T(/^Open the file/) }).click();
    if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    return id;
  };

  // ================================================================ a file under a letter of credit: desks, FOB Ningbo
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Ningbo Haishu Office Furniture Co., Ltd."); await col.fill("#new-email", "sales@haishu-office.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9403301100"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^FOB/) }).click();
  await col.getByRole("button", { name: T(/Letter of credit/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Ningbo Ocean Link Logistics"); await col.fill("#fwd-email", "docs@nb-oceanlink.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  const lc = await opened();
  await t.setDates(col, day(0), day(16));
  let st = await until(col, (x) => !!fileOf(x, lc) && x.requests.some((r) => r.shipment === lc));
  const sup = orgNamed(st, "Ningbo Haishu"), fwd = orgNamed(st, "Ningbo Ocean Link");
  ok(fileOf(st, lc)?.payment === "lc", `the colleague opens ${lc}, paid by letter of credit`);

  // the credit, from the bank's link
  await t.shareWithBank(col, PW.colleague, lc, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", ask: ["Letter of credit"] });
  const bankUrl = await t.bankLink(col, lc, "tradefinance@bspb.example");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  if (bk.link) await t.creditOnLink(bk, bk.link, "Григорий Громов", { number: "BB-ILC-26-007731", date: day(-1), bank: "ПАО «Банк «Санкт-Петербург»»", currency: "RUB", amount: 1440000, latest: day(10), expiry: day(30),
    calls: ["Commercial invoice", "Packing list", "Certificate of origin", "Bill of lading"] });
  else ok(false, "the importer has no link for its bank");
  st = await until(col, (x) => !!fileOf(x, lc)?.checklist.find((i) => i.type === "LC")?.doc && !!tok(x, lc, fwd));
  ok(!!fileOf(st, lc)?.checklist.find((i) => i.type === "LC")?.doc, "the bank issues the credit from its link: 1 440 000 ₽, four documents called for");

  // the supplier's documents under the credit, then the forwarder's bill of lading to the bank's order
  const sp = await page("supplier"); sp.link = tok(st, lc, sup);
  const DESC = "Steel office desks, 1600 x 800 mm";
  if (await openOnLink(sp, sp.link, "Commercial invoice")) {
    await sp.fill("#e-number", "HS-INV-26-0731"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", DESC); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9403301100"); await sp.fill("#l0-qty", "150"); await sp.fill("#l0-unitPrice", "9600");
    if (await sp.locator("#l0-packages").count()) await sp.fill("#l0-packages", "150");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN").catch(() => sp.fill("#l0-origin", "CN"));
    await t.certifyOrigin(sp);
    if (await sp.locator("#e-creditRef").count()) await sp.fill("#e-creditRef", "BB-ILC-26-007731");
    ok(await send(sp, "Zhou Min", "the invoice"), "the supplier sends its commercial invoice (1 440 000 ₽) under the credit");
  } else ok(false, `the supplier's link has no invoice to upload: ${(await main(sp)).split("\n").slice(0, 16).join(" / ")}`);
  if (await openOnLink(sp, sp.link, "Packing list")) {
    await sp.fill("#e-number", "HS-PL-26-0731"); await sp.fill("#e-date", day(0));
    await sp.fill("#l0-desc", DESC); await sp.fill("#l0-packages", "150"); await sp.fill("#l0-netKg", "5850"); await sp.fill("#l0-grossKg", "6300");
    ok(await send(sp, "Zhou Min", "the packing list"), "the packing list");
  } else ok(false, "the supplier's link has no packing list to upload");
  if (await openOnLink(sp, sp.link, "Certificate of origin")) {
    await sp.fill("#e-number", "CCPIT-NB-26-80412"); await sp.selectOption("#e-issuedIn", "CN");
    if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "CCPIT Ningbo");
    await sp.fill("#l0-desc", DESC); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940330"); await sp.selectOption("#l0-origin", "CN");
    ok(await send(sp, "Zhou Min", "the certificate of origin"), "the certificate of origin");
  } else ok(false, "the supplier's link has no certificate of origin to upload");
  const fw = await page("forwarder"); fw.link = tok(st, lc, fwd);
  const bankOf = fileOf(await t.state(col), lc)?.bank;
  if (await openOnLink(fw, fw.link, "Bill of lading")) {
    for (const [sel, v] of [["#e-number", "NBOL2607731"], ["#e-date", day(0)], ["#e-vessel", "COSCO HARMONY"], ["#e-voyage", "118W"], ["#e-container", "CSNU6630183"], ["#e-packages", "150"], ["#e-grossKg", "6300"]]) if (await fw.locator(sel).count()) await fw.fill(sel, v);
    if (await fw.locator("#e-pol").count() && !(await fw.locator("#e-pol").inputValue()).trim()) await t.pickPort(fw, "Ningbo").catch(() => {});
    if (await fw.locator("#e-pod").count()) await fw.selectOption("#e-pod", "spb").catch(() => {});
    if (await fw.locator("#e-consignee").count() && bankOf) await fw.selectOption("#e-consignee", bankOf).catch(() => {});
    if (await fw.locator("#sail-agent").count()) { await fw.selectOption("#sail-agent", "__new"); await fw.fill("#sail-agent-name", "ООО «Оушен Линк Балтик»"); await fw.fill("#sail-agent-email", "do@oceanlink.example"); }
    ok(await send(fw, "Chen Hao", "the bill of lading"), "the forwarder sends the bill of lading, to the order of the issuing bank");
  } else ok(false, `the forwarder's link has no bill of lading: ${(await main(fw)).split("\n").slice(0, 20).join(" / ")}`);
  st = await until(col, (x) => (x.bankSets ?? []).some((s) => s.shipment === lc), 30000);
  const set = (st.bankSets ?? []).find((s) => s.shipment === lc);
  ok(!!set, `with the last document, the four are presented to Банк «Санкт-Петербург» under the credit (${set?.id})`);
  const bankSetUrl = `${B}/request/bank-set/?t=${bk.link}&set=${set?.id}`;
  const fileUrl = `${B}/trade/shipment/?id=${lc}`, supUrl = `${B}/request/?t=${sp.link}`;

  // ---- the bank takes in the originals, finds a discrepancy, refuses, and holds the documents for the waiver
  await bk.goto("about:blank"); await bk.goto(bankSetUrl); await bk.waitForTimeout(1800);
  if (await bk.locator("input[id^=or-]").count()) {
    await bk.locator("input[id^=or-]").first().fill("BB-IN-7731");
    await bk.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(bk, (x) => x.bankSets?.some((s) => s.id === set?.id && !!s.received));
    await bk.reload(); await bk.waitForTimeout(1800);
  }
  const NOTE = "Сертификат о происхождении не подписан уполномоченным органом.";
  const discrepant = bk.locator("label").filter({ hasText: T(/^They don't comply: refuse/) });
  if (await discrepant.count()) {
    await discrepant.first().click();
    await bk.locator("input[id^=ref-]").first().fill("BB-DISC-26-7731");
    await bk.locator("textarea[id^=note-]").first().fill(NOTE);
    await bk.locator("label").filter({ hasText: T(/^Holding the documents until the applicant waives/) }).first().click();
    await bk.screenshot({ path: `${t.OUT}/money-${String(++n).padStart(2, "0")}-bank-refuses-en.png`, fullPage: true });
    await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
    await signHere(bk, "Григорий Громов");
  } else ok(false, `the bank has no way to refuse: ${(await main(bk)).split("\n").slice(0, 24).join(" / ")}`);
  st = await until(col, (x) => x.bankSets?.some((s) => s.id === set?.id && s.acts?.some((a) => a.kind === "discrepant")), 20000);
  const refusal = st.bankSets?.find((s) => s.id === set?.id)?.acts?.find((a) => a.kind === "discrepant");
  ok(refusal?.ref === "BB-DISC-26-7731" && refusal?.disposal === "waiver" && refusal?.note === NOTE, `the bank refuses under its reference, holding the documents for the applicant's waiver (${refusal?.ref}, ${refusal?.disposal})`);
  await shot("refused-bank", bk, bankSetUrl, bkAr);
  ok(!(await bk.locator("input[name^=act-]:checked").count()), "refused, the bank's next act (honour on a waiver, or return) is its own choice: none is picked for it");
  await shot("refused-importer", col, fileUrl, colAr);
  const imp1 = await main(col);
  ok(T(/Банк «Санкт-Петербург»/).test(imp1) && /не подписан уполномоченным органом/.test(imp1), `the importer is told at once, with the discrepancy (${imp1.split("\n").slice(0, 10).join(" / ")})`);
  await shot("refused-importer-set", col, `${B}/trade/bank-set/?id=${lc}&set=${set?.id}`, colAr);
  await shot("refused-supplier", sp, supUrl, supAr);
  ok(/не подписан уполномоченным органом/.test(await main(sp)), "the supplier sees the refusal and its reason");

  // ---- the importer waives; the bank honours on the waiver and releases the documents
  await col.goto("about:blank"); await col.goto(`${B}/trade/bank-set/?id=${lc}&set=${set?.id}`); await col.waitForTimeout(1800);
  const waive = col.getByRole("button", { name: T(/^Waive the discrepancies$/) });
  if (await waive.count()) { await waive.first().click(); await col.waitForTimeout(400); await signHere(col, PW.colleague, /^Sign and send/); }
  else ok(false, `the importer has no way to waive: ${(await main(col)).split("\n").slice(0, 24).join(" / ")}`);
  st = await until(col, (x) => !!x.bankSets?.find((s) => s.id === set?.id)?.waiver, 20000);
  ok(st.bankSets?.find((s) => s.id === set?.id)?.waiver?.waive === true, "the importer waives the discrepancies, signed");
  await shot("waived-importer", col, fileUrl, colAr);
  await shot("waived-bank", bk, bankSetUrl, bkAr);
  const honour = bk.locator("label").filter({ hasText: T(/^Honoured on the applicant's waiver$/) });
  if (await honour.count()) await honour.first().click();
  await bk.locator("input[id^=ref-]").first().fill("BB-HON-26-7731");
  await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
  await signHere(bk, "Григорий Громов");
  st = await until(col, (x) => x.bankSets?.some((s) => s.id === set?.id && s.acts?.some((a) => a.kind === "complying")), 20000);
  ok(st.bankSets?.find((s) => s.id === set?.id)?.acts?.some((a) => a.kind === "complying" && a.ref === "BB-HON-26-7731"), "the bank honours the presentation on the waiver, under its reference");
  await shot("honoured-supplier", sp, supUrl, supAr);
  { const x = await main(sp); ok(T(/Honoured on the applicant's waiver/).test(x) && !T(/Complying presentation/).test(x), "the supplier reads that the bank honoured on the applicant's waiver, not a complying presentation");
    // (once: the step says what the bank did, the card when they went to it; FINDINGS 23)
    const n = (x.match(T(/Honoured on the applicant's waiver/g)) ?? []).length; ok(n === 1, `the supplier reads the bank's act once on its page (${n} times)`); }
  await shot("honoured-importer", col, fileUrl, colAr);

  // ================================================================ a file paid in advance: LED panels, CIF Saint Petersburg
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Foshan Guangming Lighting Co., Ltd."); await col.fill("#new-email", "export@guangming-led.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9405420039"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^CIF/) }).click();
  await col.getByRole("button", { name: T(/^Advance payment/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  const adv = await opened();
  await t.setDates(col, day(6), day(24));
  st = await until(col, (x) => !!fileOf(x, adv) && x.requests.some((r) => r.shipment === adv));
  const sup2 = orgNamed(st, "Foshan Guangming");
  const sp2 = await page("second supplier"); sp2.link = tok(st, adv, sup2);
  const ACCOUNT = "6217 0050 0000 3301 0731";
  await t.proformaOnLink(sp2, sp2.link, "Huang Li", { number: "GM-PI-26-0731", desc: "LED panel lights, 600 x 600 mm", hs: "9405420039", qty: 1200, unitPrice: 1200, origin: "CN", bank: "Bank of China, Foshan Branch", bic: "BKCHCNBJ46A", account: ACCOUNT });
  // ---- the importer's transfer went to another account than the proforma's (how much is the sale's: Sila checks no figure)
  const OTHER = "AE07 0331 2345 6789 0123 456";
  const advUrl = `${B}/trade/shipment/?id=${adv}`, sup2Url = `${B}/request/?t=${sp2.link}`;
  await col.goto("about:blank"); await col.goto(`${advUrl}#documents`); await col.waitForTimeout(1800);
  const up = col.locator("li").filter({ hasText: T("Bank transfer confirmation") }).getByRole("button", { name: T(/^(Submit|Upload)$/) });
  if (await up.count()) {
    await up.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file("GM-MT103.pdf", "MT103 other account")); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", "NBK-MT103-26-0731"], ["#e-date", day(0)], ["#e-total", "1440000"], ["#e-payAccount", OTHER]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "RUB");
    ok(await send(col, PW.colleague, "the transfer confirmation"), "the importer uploads its bank's transfer confirmation: to another account");
  } else ok(false, `the importer has no transfer confirmation to upload: ${(await main(col)).split("\n").slice(0, 24).join(" / ")}`);
  // (Sila checks no transfer: who paid, from which account and in which currency are the parties' and their banks'
  // business, and an agent's payment is no fraud: TF-01, audit 3)
  st = await until(col, (x) => fileOf(x, adv)?.checklist.some((i) => i.type === "SETTLE" && !!i.doc), 20000);
  ok(!fileOf(st, adv)?.checks.some((c) => c.key === "transfer"), "Sila checks nothing on the transfer: it holds nothing and calls nothing a fraud");
  await shot("transfer-account-importer", col, advUrl, colAr);
  await shot("transfer-account-supplier", sp2, sup2Url, supAr);
  // the supplier confirms what reached it: the payment, as it stands
  { const b = sp2.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
    if (await b.count()) { await b.click(); await sp2.waitForTimeout(300); await sp2.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await sp2.waitForTimeout(1200); }
    else ok(false, `the supplier has no way to confirm the payment: ${(await main(sp2)).split("\n").slice(0, 20).join(" / ")}`); }
  st = await until(col, (x) => !!fileOf(x, adv)?.advanceReceived, 20000);
  ok(!!fileOf(st, adv)?.advanceReceived, "the supplier confirms the payment that reached it; its shipping documents are asked now");

  // ---- the ship date passes with the supplier's documents unsent: they are late
  await col.goto("about:blank"); await col.goto(advUrl); await col.waitForTimeout(1800);
  const change = col.getByRole("button", { name: T(/^Change dates$/) }).first();
  if (await change.count()) {
    await change.click(); await col.waitForTimeout(300);
    const dlg = col.getByRole("dialog");
    await dlg.locator("input[data-day]").nth(0).fill(day(-2)); await dlg.locator("input[data-day]").nth(1).fill(day(14));
    await dlg.getByRole("button", { name: T(/^Save the new dates$/) }).click(); await col.waitForTimeout(1200);
  } else ok(false, "the importer has no way to change the dates");
  st = await until(col, (x) => (fileOf(x, adv)?.etd ?? "9") < new Date().toISOString(), 15000);
  ok((fileOf(st, adv)?.etd ?? "9") < new Date().toISOString(), `the vessel sailed two days ago (${fileOf(st, adv)?.etd?.slice(0, 10)})`);
  await shot("late-supplier", sp2, sup2Url, supAr);
  ok(T(/Overdue|overdue|late/i).test(await main(sp2)), "the supplier's link shows its documents overdue");
  await shot("late-importer", col, advUrl, colAr);
  { const x = await main(col);
    // (the importer's own certificate of conformity leads: the supplier late with its documents is said beside it, and each
    // late document is marked apart from the bill of lading, due later)
    ok(T(/Foshan Guangming Lighting Co\., Ltd\. is late with its documents, due on \d/).test(x) && seq(T(/^Commercial invoice$/), T(/^Overdue$/)).test(x) && seq(T(/^Bill of lading$/), T(/^due \{when\}/)).test(x),
      `the importer's file shows what is late, and from whom, apart from what is due later (${x.split("\n").slice(9, 14).join(" / ")})`); }

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
