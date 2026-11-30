// The turns a file takes when something is wrong, from an empty database, each party on its own screens: the importer
// releases the supplier's documents to its broker, who sends the invoice back for correction, and the supplier sends a
// corrected one, which goes to the importer first; the broker sends the bill of lading back and the forwarder sends a
// corrected one; the bank uploads the credit from its link and the importer
// closes the bank's space, after which the link shows nothing; the importer shares the file with customs, whose officer asks the
// broker a question the broker answers; a second file, which nobody else has worked on, is closed and so deleted, and its
// supplier's link no longer opens; the importer ends
// the broker's mandate. BASE=http://localhost:8080 node tests/e2e-live/everyone-exceptions.cjs
const { T, K } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release, state } = t;
  const { brk, imp, col, officer } = await parties(t);

  // ================================================================ a file under a letter of credit
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Foshan Hongda Furniture Co., Ltd."); await col.fill("#new-email", "sales@hongda.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9403301100"]); // desks
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.getByRole("button", { name: T(/^FOB/) }).click().catch(() => {});
  await col.getByRole("button", { name: T(/Letter of credit/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.selectOption("#post", "spb");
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
  // under a credit the supplier is asked for its proforma first; the rest, and the forwarder, once the credit is in
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const orgNamed = (st, n) => Object.values(st.orgs).find((o) => o.name.en.startsWith(n));
  const sup = orgNamed(opened, "Foshan Hongda"), fwd = orgNamed(opened, "Shunde Pearl River");
  const tok = (st, org, file = fileId) => st.requests.find((r) => r.shipment === file && r.to === org?.id)?.token;
  ok(!!fileId && opened.shipments.find((x) => x.id === fileId)?.payment === "lc" && !!tok(opened, sup) && !tok(opened, fwd), `the colleague opens ${fileId}, paid by letter of credit: the supplier on a link for its proforma, the forwarder once the credit is in`);
  const fileOf = (st) => st.shipments.find((x) => x.id === fileId);

  // ================================================================ the credit through the bank's link, which stays open while the credit runs
  // (the bank examines the documents and pays in its own system: Sila carries the exchange, not the bank's decision)
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", ask: ["Letter of credit"] });
  // (a bank not on Sila isn't e-mailed by Sila: the importer sends it the link from the file)
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@bspb.example");
  ok(!!bankUrl && !(await t.mailTo("tradefinance@bspb.example")), "the importer has its bank's link to send it; Sila doesn't e-mail a bank that isn't on Sila");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  if (bk.link) await t.creditOnLink(bk, bk.link, "Григорий Громов", { number: "BB-ILC-26-005120", date: day(-2), bank: "ПАО «Банк «Санкт-Петербург»»", currency: "RUB", amount: 1440000, latest: day(10), expiry: day(30),
    calls: ["Commercial invoice", "Packing list", "Bill of lading"] });
  const credited = await until(col, (st) => !!fileOf(st)?.checklist.find((i) => i.type === "LC")?.doc && !!tok(st, fwd));
  ok(credited.docs[fileOf(credited)?.checklist.find((i) => i.type === "LC")?.doc]?.total === 1440000 && !!tok(credited, fwd), "the bank uploads the credit for 1 440 000 ₽ from its link; the supplier and the forwarder are asked under it");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  ok(!(await col.getByRole("button", { name: T("Close the space") }).count()), "the issuing bank's space stays open while its credit runs: the importer has no way to close it");

  // ================================================================ the invoice, sent back and corrected
  const sp = await page("supplier"); sp.link = tok(opened, sup);
  const invoice = async (number, price) => {
    await sp.fill("#e-number", number); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "Steel office desks, 140 x 70 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9403105100"); await sp.fill("#l0-qty", "150"); await sp.fill("#l0-unitPrice", price);
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp); await t.terms(sp, "FOB", "Shenzhen");
  };
  if (await openOnLink(sp, sp.link, "Commercial invoice")) { await invoice("HD-INV-26-0311", "10240"); ok(await send(sp, "Chen Jie", "the invoice"), "the supplier sends its commercial invoice (1 536 000 ₽)"); }
  else ok(false, "the supplier's link has no invoice to upload");
  for (const [name, fill] of [
    ["Packing list", async () => { await sp.fill("#e-number", "HD-PL-26-0311"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Steel office desks, 140 x 70 cm"); await sp.fill("#l0-packages", "150"); await sp.fill("#l0-netKg", "5250"); await sp.fill("#l0-grossKg", "5700"); }],
  ]) {
    if (await openOnLink(sp, sp.link, name)) { await fill(); ok(await send(sp, "Chen Jie", name), `the supplier sends the ${name.toLowerCase()}`); }
    else ok(false, `the supplier's link has no ${name.toLowerCase()} to upload`);
  }
  // (no certificate of origin: the credit doesn't call for one, and desks from China need none, the invoice stating their
  // origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
  const supplied = await until(col, (st) => ["INV", "PL"].every((ty) => fileOf(st)?.checklist.find((i) => i.type === ty)?.state === "checked"));
  ok(!fileOf(supplied)?.checklist.some((i) => i.type === "COO"), "the supplier isn't asked for a certificate of origin");
  // they reach the importer first; the broker can't send back what it hasn't been given
  const before = fileOf(await state(brk))?.checklist.find((i) => i.type === "INV");
  ok(!!before?.held && !before.doc, "the invoice is with the importer: the broker doesn't see it yet");
  await release(col, PW.colleague, fileId);
  await until(brk, (st) => !fileOf(st)?.checklist.find((i) => i.type === "INV")?.held);
  // the authorised signatory reads the invoice against the credit and sends it back
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/file/?id=${fileId}#documents`); await brk.waitForTimeout(2000);
  // documents already checked are under "Done", folded away while others are still open
  const doneRows = brk.getByRole("button", { name: T(/^Done/) });
  if (await doneRows.count()) { await doneRows.first().click(); await brk.waitForTimeout(400); }
  const back = brk.locator("li").filter({ hasText: T("Commercial invoice") }).getByRole("button", { name: T("Return for correction") });
  if (await back.count()) {
    await back.first().click(); await brk.waitForTimeout(400);
    await brk.locator("[role=dialog] textarea").fill("Сумма инвойса превышает аккредитив на 1 440 000 ₽: цена за единицу должна быть 9 600 ₽, как в проформе-инвойсе.");
    await brk.locator("[role=dialog]").getByRole("button", { name: T("Send back") }).click(); await brk.waitForTimeout(800);
  } else ok(false, `the broker has no way to send the invoice back: ${(await main(brk)).split("\n").slice(0, 20).join(" / ")}`);
  const returned = await until(col, (st) => fileOf(st)?.checklist.find((i) => i.type === "INV")?.state === "needs_correction");
  const inv1 = fileOf(returned)?.checklist.find((i) => i.type === "INV");
  ok(inv1?.state === "needs_correction" && /цена за единицу должна быть 9 600 ₽/.test(`${inv1?.reason?.en ?? ""} ${inv1?.reason?.ru ?? ""}`), `the broker sends the invoice back for correction, with the reason (${inv1?.state})`);
  // the supplier hears it by e-mail, sees the reason on its link and sends a corrected invoice
  let mail; for (let i = 0; i < 20 && !mail; i++) { mail = await t.mailTo("sales@hongda.example"); if (!mail) await sp.waitForTimeout(500); }
  ok(!!mail && mail.includes(sp.link), "the supplier is e-mailed its link");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(/цена за единицу должна быть 9\s600\s₽/.test(await main(sp)), "its link shows what needs correcting");
  if (await openOnLink(sp, sp.link, "Commercial invoice")) { await invoice("HD-INV-26-0311-A", "9600"); ok(await send(sp, "Chen Jie", "the corrected invoice"), "the supplier sends a corrected invoice (1 440 000 ₽)"); }
  else ok(false, `the link offers no correction: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
  const fixed = await until(col, (st) => { const it = fileOf(st)?.checklist.find((i) => i.type === "INV"); return it?.state === "checked" && st.docs[it.doc]?.number === "HD-INV-26-0311-A"; });
  const inv2 = fileOf(fixed)?.checklist.find((i) => i.type === "INV");
  ok(inv2?.state === "checked" && fixed.docs[inv2.doc]?.total === 1440000, `the corrected invoice replaces it and is checked (${fixed.docs[inv2?.doc]?.number}, ${fixed.docs[inv2?.doc]?.total})`);
  ok(fileOf(fixed).events.some((e) => /returned for correction/.test(e.action.en)), "the file's history keeps the return");
  // the correction goes to the importer first too; it releases it to the broker, who had the first one
  ok(!!fileOf(await state(brk))?.checklist.find((i) => i.type === "INV")?.held, "the corrected invoice is with the importer, not yet the broker's");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const m = await main(col); const step = await col.getByLabel(T("Next step")).innerText().catch(() => m);
    ok(T(/^Send the \{what\} to \{to\}/).test(step) && /коммерческ/i.test(step), `the importer's next step: send the corrected invoice on (${step.split("\n").slice(0, 6).join(" / ")})`); }
  await release(col, PW.colleague, fileId);
  const seen2 = await until(brk, (st) => { const it = fileOf(st)?.checklist.find((i) => i.type === "INV"); return !it?.held && st.docs[it?.doc]?.number === "HD-INV-26-0311-A"; });
  ok(seen2.docs[fileOf(seen2)?.checklist.find((i) => i.type === "INV")?.doc]?.number === "HD-INV-26-0311-A", "released, the broker has the corrected invoice");

  // ================================================================ the bill of lading, sent back once for correction
  const fw = await page("forwarder"); fw.link = tok(credited, fwd);
  const bill = async (voyage) => {
    if (!(await openOnLink(fw, fw.link, "Bill of lading"))) return ok(false, `the forwarder's link has no bill of lading: ${(await main(fw)).split("\n").slice(0, 20).join(" / ")}`);
    for (const [sel, v] of [["#e-number", "PRFSZ2605120"], ["#e-date", day(0)], ["#e-vessel", "COSCO NEBULA"], ["#e-voyage", voyage], ["#e-container", "CSNU6184409"], ["#e-packages", "150"], ["#e-grossKg", "5700"]]) if (await fw.locator(sel).count()) await fw.fill(sel, v);
    if (await fw.locator("#e-pol").count() && !(await fw.locator("#e-pol").inputValue()).trim()) await t.pickPort(fw, "Shenzhen").catch(() => {});
    if (await fw.locator("#e-pod").count()) await fw.selectOption("#e-pod", "spb").catch(() => {});
    // a credit's bill to the order of the issuing bank; the forwarder's agent at Saint Petersburg issues the delivery order
    const bankOf = fileOf(await state(col))?.bank;
    if (await fw.locator("#e-consignee").count() && bankOf) await fw.selectOption("#e-consignee", bankOf).catch(() => {});
    if (await fw.locator("#sail-agent").count() && !(await fw.locator("#sail-agent").inputValue())) { await fw.selectOption("#sail-agent", "__new"); await fw.fill("#sail-agent-name", "Pearl River Russia Agencies"); await fw.fill("#sail-agent-email", "do@pearlriver.example"); }
    return send(fw, "Liang Wei", "the bill of lading");
  };
  ok(await bill("071W"), "the forwarder sends the bill of lading it issued on paper, signed");
  await until(col, (st) => !!fileOf(st)?.checklist.find((i) => i.type === "BL")?.doc);
  await release(col, PW.colleague, fileId);
  await until(brk, (st) => !fileOf(st)?.checklist.find((i) => i.type === "BL")?.held);
  // the broker reads it against the booking. Sila presented the credit's documents to the bank with the last of them, so
  // the bill is the bank's to examine: the broker asks the importer for the correction (no send back of its own), and
  // the importer asks the forwarder that issued it (manual run E5, D854)
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/file/?id=${fileId}#documents`); await brk.waitForTimeout(2000);
  { const doneRows = brk.getByRole("button", { name: T(/^Done/) }); if (await doneRows.count()) { await doneRows.first().click(); await brk.waitForTimeout(400); } }
  const blRow = brk.locator("li").filter({ hasText: T("Bill of lading") });
  ok(await blRow.getByRole("button", { name: T("Return for correction") }).count() === 0, "presented to the bank, the bill has no send back for the broker");
  const askBl = blRow.getByRole("button", { name: T(/^Ask .+ for a correction$/) });
  if (await askBl.count()) {
    await askBl.first().click(); await brk.waitForTimeout(400);
    await brk.locator("[role=dialog] textarea").fill("В рейсе должно быть указано 072W, как в подтверждении бронирования.");
    await brk.locator("[role=dialog]").getByRole("button", { name: T("Ask for it") }).click(); await brk.waitForTimeout(800);
  } else ok(false, `the broker has no way to ask for the bill's correction: ${(await main(brk)).split("\n").slice(0, 20).join(" / ")}`);
  const brokerAsked = await until(col, (st) => !!fileOf(st)?.checklist.find((i) => i.type === "BL")?.brokerAsk);
  ok(/должно быть указано 072W/.test(`${fileOf(brokerAsked)?.checklist.find((i) => i.type === "BL")?.brokerAsk?.reason?.en ?? ""} ${fileOf(brokerAsked)?.checklist.find((i) => i.type === "BL")?.brokerAsk?.reason?.ru ?? ""}`), "the broker asks the importer for the bill's correction, with the reason");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const askFw = col.locator("li").filter({ hasText: T("Bill of lading") }).getByRole("button", { name: T(/^Ask .+ for the correction$/) });
  if (await askFw.count()) { await askFw.first().click(); await col.waitForTimeout(800); }
  else ok(false, `the importer has no way to ask the forwarder: ${(await main(col)).split("\n").slice(0, 20).join(" / ")}`);
  const asked = await until(col, (st) => fileOf(st)?.checklist.find((i) => i.type === "BL")?.state === "needs_correction");
  ok(/должно быть указано 072W/.test(`${fileOf(asked)?.checklist.find((i) => i.type === "BL")?.reason?.en ?? ""} ${fileOf(asked)?.checklist.find((i) => i.type === "BL")?.reason?.ru ?? ""}`), "the importer asks the forwarder for the correction, with the broker's reason");
  await fw.goto("about:blank"); await fw.goto(`${B}/request/?t=${fw.link}`); await fw.waitForTimeout(1800);
  ok(/должно быть указано 072W/.test(await main(fw)), "the forwarder sees what to correct on its link");
  ok(await bill("072W"), "the forwarder sends the corrected bill, signed");
  const issued = await until(col, (st) => { const it = fileOf(st)?.checklist.find((i) => i.type === "BL"); return it?.state === "checked" && st.docs[it.doc]?.voyage === "072W"; }, 30000);
  const bl = issued.docs[fileOf(issued)?.checklist.find((i) => i.type === "BL")?.doc];
  ok(bl?.voyage === "072W" && bl?.version > 1, `the corrected bill replaces it and is checked (${bl?.number}, voyage ${bl?.voyage}, version ${bl?.version})`);

  // ================================================================ customs asks the broker a question before arrival
  await imp.goto("about:blank"); await imp.goto(`${B}/trade/shipment/?id=${fileId}#customs`); await imp.waitForTimeout(1800);
  // (shared already when the importer's appointment of the broker says so)
  const share = imp.getByRole("switch", { name: T(/^Customs sees this file/) }).first();
  if (await share.count() && (await share.getAttribute("aria-checked")) !== "true") {
    // the documents in now that customs uses go with the consent
    await share.click(); await imp.waitForTimeout(1800);
  }
  ok(fileOf(await until(imp, (st) => !!fileOf(st)?.customs?.shared))?.customs?.shared && (await share.getAttribute("aria-checked")) === "true", "the file is shared with customs before arrival");
  await officer.goto("about:blank"); await officer.goto(`${B}/customs/pack/?id=${fileId}#questions`); await officer.waitForTimeout(2000);
  await officer.locator("main textarea").first().fill("Подтвердите, что столы поставляются в разобранном виде, и укажите количество коробок на один стол.");
  await officer.getByRole("button", { name: T("Send", { exact: true }), exact: true }).last().click(); await officer.waitForTimeout(1000);
  const askedQ = await until(brk, (st) => (fileOf(st)?.customs?.questions ?? []).some((q) => q.state === "open"));
  ok((fileOf(askedQ)?.customs?.questions ?? []).some((q) => /в разобранном виде/.test(`${q.text.en} ${q.text.ru ?? ""}`)), "the officer at the post asks the broker a question on the file");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/questions/`); await brk.waitForTimeout(1800);
  await t.onPages(brk, "в разобранном виде");
  ok(/в разобранном виде/.test(await main(brk)), "the broker finds it among its questions");
  await brk.getByPlaceholder(T("Answer in words")).first().fill("Да: в разобранном виде, по одной коробке на стол, всего 150 коробок.");
  await brk.getByRole("button", { name: T("Answer") }).first().click(); await brk.waitForTimeout(1000);
  const answered = await until(officer, (st) => (fileOf(st)?.customs?.questions ?? []).some((q) => q.state === "answered"));
  ok((fileOf(answered)?.customs?.questions ?? []).some((q) => q.state === "answered" && /150 коробок/.test(q.answer?.text?.ru ?? q.answer?.text?.en ?? "")), "the broker answers, and customs sees the answer");

  // ================================================================ a second file, closed before anyone else worked on it: deleted
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Izmir Textile Mills A.S."); await col.fill("#new-email", "export@izmirtextile.example"); await col.selectOption("#new-country", "TR");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["5209320000"]); // cotton twill fabric
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.getByRole("button", { name: T(/^FOB/) }).click().catch(() => {});
  await col.getByRole("button", { name: T(/open account/i) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const second = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, second);
  await t.setDates(col, day(3), day(20));
  const opened2 = await until(col, (st) => st.shipments.some((x) => x.id === second) && st.requests.some((r) => r.shipment === second));
  const izmir = orgNamed(opened2, "Izmir Textile");
  const izTok = tok(opened2, izmir, second);
  ok(!!second && second !== fileId && !!izTok, `the colleague opens a second file (${second}), its supplier on a link`);
  await col.getByRole("button", { name: T("Close this file") }).click(); await col.waitForTimeout(400);
  const closing = await col.getByRole("dialog").innerText().catch(() => "");
  ok(T(/Nobody else has worked on this file yet, so it is deleted/).test(closing) && !(await col.locator("#cx-why").count()), "closing it: nobody else has worked on it, so it is deleted, no reason asked");
  await col.getByRole("dialog").getByRole("button", { name: T(/^Close the file/) }).click(); await col.waitForTimeout(1500);
  const gone = await until(col, (st) => !st.shipments.some((x) => x.id === second));
  ok(!gone.shipments.some((x) => x.id === second), "the colleague closes it: the file is deleted");
  const told = await until(brk, (st) => st.notices.some((n) => n.title.en === `${second} was deleted`));
  ok(told.notices.some((n) => n.title.en === `${second} was deleted`), "the broker that took it on is told it was deleted");
  const iz = await page("deleted file's supplier"); iz.link = izTok;
  await iz.goto(`${B}/request/?t=${izTok}`); await iz.waitForTimeout(1800);
  ok(T(/This link is not valid/).test(await main(iz)), "the supplier's link no longer opens");

  // ================================================================ the importer ends the broker's mandate
  await imp.goto("about:blank"); await imp.goto(`${B}/trade/partners/`); await imp.waitForTimeout(1800);
  const end = imp.getByRole("button", { name: T(/^End$/) });
  if (await end.count()) { await end.first().click(); await imp.waitForTimeout(1000); }
  else ok(false, `no mandate to end: ${(await main(imp)).split("\n").slice(0, 20).join(" / ")}`);
  const ended = await until(imp, (st) => st.mandates.some((m) => m.state === "ended"));
  ok(ended.mandates.some((m) => m.state === "ended"), "the importer ends the broker's mandate");

  await t.finish();
})().catch(async (e) => { console.log(`ERROR ${e.message}`); if (t) await t.finish().catch(() => {}); process.exit(1); });
