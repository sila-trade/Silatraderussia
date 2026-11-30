// A plant's import, from an empty database: a carton plant in Russia imports a corrugated board line from China by sea,
// CIF, against a documentary collection through its bank, not on Sila. Its colleague gives Minpromtorg's conclusion that
// the process equipment has no Russian analogue on the company page, and records the VAT exemption for the shipment on the
// file (НК РФ ст. 150 п. 7): the broker's sheet cites it and charges no VAT on the line. The goods arrive before the
// original bills: the importer records the bank's shipping guarantee, signed; the shipping agent issues the delivery
// order against it from its link; once the bank has released the originals, the importer records one handed to the
// agent. BASE=http://localhost:8080 node tests/e2e-live/plant.cjs
const { T, K, figuresOf, seq } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { brk, col } = await parties(t);

  // ---- Minpromtorg's certificate, on the company page
  await col.goto(`${B}/trade/settings/`); await col.waitForTimeout(1500);
  const row = col.locator("dl > div").filter({ hasText: T("VAT exemption for process equipment (Minpromtorg)") });
  ok(await row.count() > 0, "the company page has the VAT exemption for process equipment, for a plant to give Minpromtorg's conclusion");
  await row.getByRole("button", { name: T(/^Add$/) }).click();
  await col.fill("#ind-ref", "MPT-ZK-2026-0417"); await col.fill("#ind-on", day(-200)); await col.fill("#ind-codes", "8441, 8477");
  await row.getByRole("button", { name: T(/^Save$/) }).click();
  const certified = await until(col, (st) => Object.values(st.orgs).some((o) => o.industry?.ref === "MPT-ZK-2026-0417"));
  const plant = Object.values(certified.orgs).find((o) => o.industry?.ref === "MPT-ZK-2026-0417");
  // (the form closes on the server's answer, which can come a moment after the server holds the certificate)
  for (let i = 0; i < 20 && !T(/MPT-ZK-2026-0417/).test(await row.innerText()); i++) await col.waitForTimeout(500);
  ok(plant?.industry?.codes.join(",") === "8441,8477" && T(/MPT-ZK-2026-0417/).test(await row.innerText()), "the colleague gives Minpromtorg's conclusion: its number, the day and the tariff codes it lists");

  // ---- the file: a corrugated board line by sea, CIF, against a documentary collection
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Guangzhou Hengtai Machinery Co., Ltd."); await col.fill("#new-email", "export@hengtai-machinery.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["8441800000"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.getByRole("button", { name: T(/^CIF/) }).click();
  await col.getByRole("button", { name: T(/Documentary collection/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, fileId);
  // the vessel sailed twelve days ago and berths today
  await t.setDates(col, day(-12), day(0));
  let st = await until(col, (x) => x.shipments.some((s) => s.id === fileId && s.payment === "cad" && !!s.eta));
  const s0 = st.shipments.find((x) => x.id === fileId);
  ok(s0?.payment === "cad" && s0?.mode === "sea" && s0?.billKind === "paper", `the colleague opens the file (${fileId}): by sea on a paper bill, against a documentary collection`);
  const sup = Object.values(st.orgs).find((o) => o.name.en.startsWith("Guangzhou Hengtai"));
  const tok = (x, org) => x.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;

  // ---- the supplier's proforma, the bank taking the collection on, the supplier's instruction
  const sp = await page("supplier"); sp.link = tok(st, sup);
  await t.proformaOnLink(sp, sp.link, "Zhao Min", { number: "HT-PI-26-0417", desc: "Corrugated board production line, 1,800 mm, 5-ply", hs: "8441800000", qty: 1, unitPrice: 5952000, origin: "CN", bank: "Bank of China, Guangzhou Branch", bic: "BKCHCNBJ400" });
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", nameOnly: true });
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@bspb.example");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  const openBankFile = async () => {
    await bk.goto("about:blank"); await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const r = bk.locator("main a").filter({ hasText: T(fileId)}).first();
    if (await r.count()) { await r.click(); await bk.waitForTimeout(1800); }
  };
  await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
  await bk.getByRole("button", { name: T(/^Handle the collection$/) }).click(); await bk.waitForTimeout(1500);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  if (await sp.locator("#ct-account").count()) {
    // (a seller with accounts Sila verified names one of them, already chosen: only an unverified one is typed)
    if ((await sp.locator("#ct-account").evaluate((e) => e.tagName)) !== "SELECT") await sp.fill("#ct-account", "CN58 BKCH 4000 0000 8812 0417");
    await sp.fill("#ct-bank", "Bank of China, Guangzhou Branch");
    await sp.getByRole("button", { name: T(/^Give the instruction$/) }).click(); await sp.waitForTimeout(400);
    await signHere(sp, "Zhao Min", "Sign and send");
  }
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.collectionTerms);
  ok(!!st.shipments.find((x) => x.id === fileId)?.collectionTerms, "the bank takes the collection on from its link, and the supplier gives its collection instruction");

  // ---- the supplier's documents, the bill of lading naming the agent at Saint Petersburg
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, sp.link, name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Zhao Min", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "HT-INV-26-0417"); await sp.fill("#e-date", day(-14)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "Corrugated board production line, 1,800 mm, 5-ply"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "8441800000"); await sp.fill("#l0-qty", "1"); await sp.fill("#l0-unitPrice", "5952000");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "HT-PL-26-0417"); await sp.fill("#e-date", day(-14)); await sp.fill("#l0-desc", "Corrugated board production line, 1,800 mm, 5-ply");
    await sp.fill("#l0-packages", "48"); await sp.fill("#l0-netKg", "120000"); await sp.fill("#l0-grossKg", "121500");
  });
  // (no certificate of origin: goods from China need none, the invoice stating their origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23)
  ok(!(await openOnLink(sp, sp.link, "Certificate of origin")), "the supplier isn't asked for a certificate of origin: the invoice states the line's origin");
  await docOnLink("Bill of lading", async () => {
    for (const [sel, v] of [["#e-number", "COSU6417204"], ["#e-date", day(-12)], ["#e-vessel", "COSCO HARMONY"], ["#e-voyage", "041W"], ["#e-container", "CSNU6417201"], ["#e-packages", "48"], ["#e-grossKg", "121500"]]) if (await sp.locator(sel).count()) await sp.fill(sel, v);
    if (await sp.locator("#e-pol").count() && !(await sp.locator("#e-pol").inputValue()).trim()) await t.pickPort(sp, "Guangzhou").catch(() => {});
    if (await sp.locator("#e-pod").count()) await sp.selectOption("#e-pod", "spb").catch(() => {});
    // (a collecting bank isn't made consignee without its agreement: to the shipper's order, endorsed through the bank)
    const order = await sp.locator("#e-consignee option").filter({ hasText: T(/^To order of the shipper/) }).first().getAttribute("value").catch(() => null);
    if (order) await sp.selectOption("#e-consignee", order);
    if (await sp.locator("#sail-containers").count() && !(await sp.locator("#sail-containers").inputValue())) await sp.fill("#sail-containers", "CSNU6417201");
    if (await sp.locator("#sail-agent").count()) { await sp.selectOption("#sail-agent", "__new"); await sp.fill("#sail-agent-name", "Neva Bridge Shipping Agencies"); await sp.fill("#sail-agent-email", "do@nevabridge.example"); }
  });
  st = await until(col, (x) => { const s = x.shipments.find((y) => y.id === fileId); return s?.checklist.find((i) => i.type === "BL")?.state === "checked" && !!s.agent; }, 30000);
  const s1 = st.shipments.find((x) => x.id === fileId);
  ok(s1?.checklist.find((i) => i.type === "BL")?.state === "checked" && !!s1?.agent, `the bill of lading is in, naming the agent at Saint Petersburg (originals ${s1?.originals?.how ?? "none"})`);
  // CIF: the supplier insures the carriage, and sends its insurance certificate
  if (await openOnLink(sp, sp.link, "Insurance certificate")) {
    await sp.fill("#e-number", "PICC-GZ-26-0417"); if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "PICC Property and Casualty, Guangzhou");
    ok(await send(sp, "Zhao Min", "Insurance certificate"), "the supplier sends the insurance certificate, signed (CIF)");
  }
  // the documents go to the bank with the last of them, and the originals reach it, which holds them for the payment
  const sent = await until(col, (x) => x.bankSets?.some((y) => y.shipment === fileId && !!y.to && !!y.presentedAt), 20000);
  const open = sent?.shipments.find((x) => x.id === fileId)?.checklist.filter((i) => !i.doc).map((i) => `${i.type}(${sent.orgs[i.owner]?.short.en ?? i.owner})`).join(", ");
  ok(sent?.bankSets?.some((y) => y.shipment === fileId && !!y.to && !!y.presentedAt), `the supplier's documents go to the bank for collection with the last of them (still to come: ${open || "none"})`);
  await openBankFile();
  if (await bk.locator("input[id^=or-]").count()) {
    await bk.locator("input[id^=or-]").first().fill("BB-IN-0417");
    await bk.getByRole("button", { name: T(/^Record them received$/) }).first().click();
    await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.received?.ref === "BB-IN-0417"));
  } else ok(false, `the bank's link has no originals to record received: ${(await main(bk)).split("\n").slice(0, 16).join(" / ")}`);
  await release(col, PW.colleague, fileId, [/^Customs/]);

  // ---- the VAT exemption for the shipment, on the file; the broker's sheet cites it and charges no VAT on the line
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const seen = await t.state(col), sx = seen.shipments.find((x) => x.id === fileId), text = await main(col);
    // (the authority's initials are spelled out the first time a text uses them)
    ok(figuresOf("Your Minpromtorg certificate covers", text)?.[0] === 1, `the file says the plant's conclusion covers the goods line (org ${JSON.stringify(seen.orgs[sx?.importer]?.industry ?? null)}, lines ${sx?.lines.map((l) => l.hs)}, declaration ${sx?.declaration.state}; ${text.split("\n").filter((l) => /declaration|Minpromtorg|Declar/i.test(l)).slice(0, 6).join(" / ")})`); }
  await col.getByRole("button", { name: T(/^Record (Minpromtorg's|Minpromtorg's) exemption$/) }).click(); await col.waitForTimeout(400);
  await col.fill("#ie-ref", "B9-2026-60417");
  await col.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.dutyExempt?.ref === "B9-2026-60417");
  { const ex = st.shipments.find((x) => x.id === fileId)?.dutyExempt;
    ok(ex?.basis === "industry" && ex?.cert === "MPT-ZK-2026-0417", `the colleague records the VAT exemption for the shipment, under Minpromtorg's conclusion (${JSON.stringify(ex ?? null)})`); }
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(2000);
  const sheet = await main(brk);
  ok(T(/VAT exemption for process equipment/).test(sheet) && T(/B9-2026-60417/).test(sheet), `the broker's sheet cites the VAT exemption for process equipment under its reference (${sheet.split("\n").filter((l) => /VAT|exempt/i.test(l)).slice(0, 4).join(" / ")})`);
  await brk.screenshot({ path: `${t.OUT}/plant-1-sheet.png`, fullPage: true });

  // ---- the goods in, the originals still with the bank: the importer records the bank's shipping guarantee
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  // (beside the importer's next step where nothing else is, and on the file's arrival step always)
  const offer = col.getByRole("button", { name: T(/^Record a shipping guarantee$/) });
  ok(await offer.count() > 0 && T(/the original \{x\} are with \{x\}/).test(await main(col)), `the goods in and the originals with the bank, the file offers to record a shipping guarantee (${(await main(col)).split("\n").filter((l) => /guarantee|still with/i.test(l)).slice(0, 4).join(" / ")})`);
  await col.screenshot({ path: `${t.OUT}/plant-2-offer.png`, fullPage: true });
  await offer.first().click(); await col.waitForTimeout(400);
  await col.fill("#sg-ref", "BB-SG-26-0417");
  await col.getByRole("dialog").getByRole("button", { name: T(/^Review and sign$/) }).click();
  await signHere(col, PW.colleague, /^Sign and record/);
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.guarantee?.ref === "BB-SG-26-0417");
  ok(st.shipments.find((x) => x.id === fileId)?.guarantee?.ref === "BB-SG-26-0417", "the importer records Банк «Санкт-Петербург»'s shipping guarantee, signed");

  // ---- the agent issues the delivery order against it, from its link
  const agentReq = st.requests.find((r) => r.shipment === fileId && st.orgs[r.to]?.email === "do@nevabridge.example");
  const ag = await page("agent"); ag.link = agentReq?.token;
  await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
  ok(T(/shipping guarantee BB-SG-26-0417/).test(await main(ag)), `the agent's link says the delivery order is issued against the guarantee (${(await main(ag)).split("\n").slice(0, 5).join(" / ")})`);
  if (await openOnLink(ag, agentReq?.token, "Delivery order")) {
    await ag.fill("#e-number", "GB-DO-26-0417");
    ok(await send(ag, "Yuri Kondratiev", "Delivery order"), "the agent sends the delivery order, signed");
  } else ok(false, `the agent's link has no delivery order to send: ${(await main(ag)).split("\n").slice(0, 20).join(" / ")}`);
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the delivery order is in, before the bank has released the originals");

  // ---- the bank presents, the importer pays, the bank releases the originals
  await openBankFile();
  if (!(await bk.getByRole("button", { name: T(/^Upload the request$/) }).count())) ok(false, `the bank's link has no request to upload: ${(await main(bk)).split("\n").slice(0, 16).join(" / ")}`);
  await bk.getByRole("button", { name: T(/^Upload the request$/) }).first().click(); await bk.waitForTimeout(500);
  await bk.locator("input[type=file]").first().setInputFiles(t.file("Bank-advice-BB-P-0417.pdf", "Advice of documents BB-P-0417")); await bk.waitForTimeout(1500);
  await bk.fill("#e-number", "BB-P-0417"); await bk.selectOption("#e-currency", "RUB"); await bk.fill("#e-total", "5952000");
  await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
  await signHere(bk, "Марина Фадеева");
  await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "presented")));
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.getByRole("link", { name: T(/^Open the request$|^Open$/) }).first().click(); await col.waitForTimeout(1800);
  await col.getByRole("button", { name: T(/^Mark it paid$/) }).click();
  await col.getByRole("button", { name: T(/^Confirm$/) }).click();
  await until(col, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.drawee?.pay));
  await openBankFile();
  await bk.locator("label").filter({ hasText: T(/^Paid, documents released to the importer$/) }).first().click();
  await bk.locator("input[id^=ref-]").first().fill("BB-R-0417");
  await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
  await signHere(bk, "Марина Фадеева");
  st = await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "released")));
  ok(st?.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "released")), "paid, the bank releases the documents, the original bills with them");

  // ---- an original bill to the agent, which returns the guarantee to the bank (the delivery order sent on to the broker
  // first: the importer's documents to send lead its steps)
  await release(col, PW.colleague, fileId, [/^Customs/]);
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const step = await col.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(seq(T(/^Hand \{anOriginal\} to \{agentName\}/), "Neva Bridge").test(step), `the importer's step: hand an original bill to the agent (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await col.screenshot({ path: `${t.OUT}/plant-3-hand-in.png`, fullPage: true });
  await col.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record it handed in$/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.back);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.back, "the importer records the original handed in: the agent returns the guarantee to the bank");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  // ---- the agent gave the guarantee back: the importer returns it to Банк «Санкт-Петербург», which cancels it from its link (the
  // owner, 6 November: the guarantee keeps the file on their desks until then)
  { const step = await col.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(T(/^Return shipping guarantee \{ref\} to \{gBank\}/).test(step) && T(/You handed an original \{bill\} to \{agent\} on \{d\}/).test(step) && /BB-SG-26-0417/.test(step),
      `the importer's step: return the guarantee it has back to the bank (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await col.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record it returned$/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.returned);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.returned, "the importer records the guarantee returned to the bank");
  // (the collection's proceeds go to the seller first, under the bank's reference: then it cancels its guarantee)
  await openBankFile();
  await bk.locator("input[id^=ref-]").first().fill("BB-T-0417");
  await bk.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
  await signHere(bk, "Марина Фадеева");
  st = await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "remitted")));
  ok(st?.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "remitted")), "the bank remits the proceeds to the seller");
  await openBankFile();
  { const step = await bk.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(T(/Record shipping guarantee BB-SG-26-0417 cancelled/).test(step), `the bank's step, on its link: record the guarantee cancelled (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await bk.screenshot({ path: `${t.OUT}/plant-4-bank-cancels.png`, fullPage: true });
  await bk.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record it cancelled$/) }).click(); await bk.waitForTimeout(400);
  await bk.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(bk, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.cancelled);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.cancelled, "the bank records the guarantee cancelled: its liability under it ends");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  ok(T(/Банк «Санкт-Петербург» cancelled shipping guarantee BB-SG-26-0417 on /).test(await main(col)), "the importer's file says the bank cancelled the guarantee");

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
