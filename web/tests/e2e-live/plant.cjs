// A plant's import, from an empty database (docs/build/WORKFLOW-GAPS.md §1.1–1.2): a carton plant in Russia imports
// unbleached kraftliner from China by sea, CIF, against a documentary collection through Volga Credit Bank, not on Sila. Its
// colleague gives Minpromtorg's industrial exemption certificate on the company page, and records Minpromtorg's exemption for the
// shipment on the file: the broker's sheet charges no duty on the line and cites it. The goods arrive before the
// original bills: the importer records the bank's shipping guarantee, signed; the shipping agent issues the delivery
// order against it from its link; once the bank has released the originals, the importer records one handed to the
// agent. BASE=http://localhost:8080 node tests/e2e-live/plant.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { brk, col } = await parties(t);

  // ---- Minpromtorg's certificate, on the company page
  await col.goto(`${B}/trade/settings/`); await col.waitForTimeout(1500);
  const row = col.locator("dl > div").filter({ hasText: "Industrial exemption (Minpromtorg)" });
  ok(await row.count() > 0, "the company page has the industrial exemption, for a plant to give Minpromtorg's certificate");
  await row.getByRole("button", { name: /^Add$/ }).click();
  await col.fill("#ind-ref", "MPT-IE-2026-0417"); await col.fill("#ind-on", day(-200)); await col.fill("#ind-codes", "4804, 3901");
  await row.getByRole("button", { name: /^Save$/ }).click();
  const certified = await until(col, (st) => Object.values(st.orgs).some((o) => o.industry?.ref === "MPT-IE-2026-0417"));
  const plant = Object.values(certified.orgs).find((o) => o.industry?.ref === "MPT-IE-2026-0417");
  // (the form closes on the server's answer, which can come a moment after the server holds the certificate)
  for (let i = 0; i < 20 && !/MPT-IE-2026-0417/.test(await row.innerText()); i++) await col.waitForTimeout(500);
  ok(plant?.industry?.codes.join(",") === "4804,3901" && /MPT-IE-2026-0417/.test(await row.innerText()), "the colleague gives Minpromtorg's certificate: its number, the day and the tariff codes it lists");

  // ---- the file: kraftliner by sea, CIF, against a documentary collection
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: /A new supplier/ }).click();
  await col.fill("#new-name", "Guangzhou Hengtai Paper Co., Ltd."); await col.fill("#new-email", "export@hengtai-paper.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["480411000000"]);
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Sea$/ }).click();
  await col.getByRole("button", { name: /^CIF/ }).click();
  await col.getByRole("button", { name: /Documentary collection/ }).click();
  await col.getByRole("button", { name: /^Paper bill of lading/ }).click();
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Open the file/ }).click();
  if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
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
  await t.proformaOnLink(sp, sp.link, "Zhao Min", { number: "HT-PI-26-0417", desc: "Unbleached kraftliner, 175 g/m2, in rolls", hs: "480411000000", qty: 120, unitPrice: 620, origin: "CN", bank: "Bank of China, Guangzhou Branch", bic: "BKCHCNBJ400" });
  await t.shareWithBank(col, PW.colleague, fileId, { name: "Volga Credit Bank", email: "tradefinance@volgacredit.example", nameOnly: true });
  const bankUrl = await t.bankLink(col, fileId, "tradefinance@volgacredit.example");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  const openBankFile = async () => {
    await bk.goto("about:blank"); await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
    const r = bk.locator("main a").filter({ hasText: fileId }).first();
    if (await r.count()) { await r.click(); await bk.waitForTimeout(1800); }
  };
  await bk.goto(t.local(bankUrl)); await bk.waitForTimeout(2000);
  await bk.getByRole("button", { name: /^Handle the collection$/ }).click(); await bk.waitForTimeout(1500);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  if (await sp.locator("#ct-account").count()) {
    // (a seller with accounts Sila verified names one of them, already chosen: only an unverified one is typed)
    if ((await sp.locator("#ct-account").evaluate((e) => e.tagName)) !== "SELECT") await sp.fill("#ct-account", "CN58 BKCH 4000 0000 8812 0417");
    await sp.fill("#ct-bank", "Bank of China, Guangzhou Branch");
    await sp.getByRole("button", { name: /^Give the instruction$/ }).click(); await sp.waitForTimeout(400);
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
    await sp.fill("#e-number", "HT-INV-26-0417"); await sp.fill("#e-date", day(-14)); await sp.selectOption("#e-currency", "USD");
    await sp.fill("#l0-desc", "Unbleached kraftliner, 175 g/m2, in rolls"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "480411000000"); await sp.fill("#l0-qty", "120"); await sp.fill("#l0-unitPrice", "620");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "HT-PL-26-0417"); await sp.fill("#e-date", day(-14)); await sp.fill("#l0-desc", "Unbleached kraftliner, 175 g/m2, in rolls");
    await sp.fill("#l0-packages", "48"); await sp.fill("#l0-netKg", "120000"); await sp.fill("#l0-grossKg", "121500");
  });
  // (no certificate of origin: goods from China need none, the invoice stating their origin, Customs Instruction 43/2024)
  ok(!(await openOnLink(sp, sp.link, "Certificate of origin")), "the supplier isn't asked for a certificate of origin: the invoice states the kraftliner's origin");
  await docOnLink("Bill of lading", async () => {
    for (const [sel, v] of [["#e-number", "COSU6417204"], ["#e-date", day(-12)], ["#e-vessel", "COSCO HARMONY"], ["#e-voyage", "041W"], ["#e-container", "CSNU6417201"], ["#e-packages", "48"], ["#e-grossKg", "121500"]]) if (await sp.locator(sel).count()) await sp.fill(sel, v);
    if (await sp.locator("#e-pol").count() && !(await sp.locator("#e-pol").inputValue()).trim()) await t.pickPort(sp, "Guangzhou").catch(() => {});
    if (await sp.locator("#e-pod").count()) await sp.selectOption("#e-pod", "spb").catch(() => {});
    // (a collecting bank isn't made consignee without its agreement: to the shipper's order, endorsed through the bank)
    const order = await sp.locator("#e-consignee option").filter({ hasText: /^To order of the shipper/ }).first().getAttribute("value").catch(() => null);
    if (order) await sp.selectOption("#e-consignee", order);
    if (await sp.locator("#sail-containers").count() && !(await sp.locator("#sail-containers").inputValue())) await sp.fill("#sail-containers", "CSNU6417201");
    if (await sp.locator("#sail-agent").count()) { await sp.selectOption("#sail-agent", "__new"); await sp.fill("#sail-agent-name", "Gulf Bridge Shipping Agencies"); await sp.fill("#sail-agent-email", "do@gulfbridge-kw.example"); }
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
    await bk.getByRole("button", { name: /^Record them received$/ }).first().click();
    await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.received?.ref === "BB-IN-0417"));
  } else ok(false, `the bank's link has no originals to record received: ${(await main(bk)).split("\n").slice(0, 16).join(" / ")}`);
  await release(col, PW.colleague, fileId, [/^Customs/]);

  // ---- Minpromtorg's exemption for the shipment, on the file; the broker's sheet charges no duty on the line and cites it
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const seen = await t.state(col), sx = seen.shipments.find((x) => x.id === fileId), text = await main(col);
    // (the authority's initials are spelled out the first time a text uses them)
    ok(/certificate covers 1 of the goods lines/.test(text), `the file says the plant's certificate covers the goods line (org ${JSON.stringify(seen.orgs[sx?.importer]?.industry ?? null)}, lines ${sx?.lines.map((l) => l.hs)}, declaration ${sx?.declaration.state}; ${text.split("\n").filter((l) => /declaration|Minpromtorg|Declar/i.test(l)).slice(0, 6).join(" / ")})`); }
  await col.getByRole("button", { name: /^Record (Minpromtorg's|Minpromtorg's) exemption$/ }).click(); await col.waitForTimeout(400);
  await col.fill("#ie-ref", "B9-2026-60417");
  await col.getByRole("dialog").getByRole("button", { name: /^Record it$/ }).click();
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.dutyExempt?.ref === "B9-2026-60417");
  { const ex = st.shipments.find((x) => x.id === fileId)?.dutyExempt;
    ok(ex?.basis === "industry" && ex?.cert === "MPT-IE-2026-0417", `the colleague records Minpromtorg's exemption for the shipment, under the certificate (${JSON.stringify(ex ?? null)})`); }
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(2000);
  const sheet = await main(brk);
  ok(/Industrial exemption \((Minpromtorg|Ministry of Industry and Trade)/.test(sheet) && /None, under (Minpromtorg's|Minpromtorg's) industrial exemption B9-2026-60417/i.test(sheet), `the broker's sheet cites Minpromtorg's exemption and charges no duty on the line (${sheet.split("\n").filter((l) => /exemption|Duty/i.test(l)).slice(0, 4).join(" / ")})`);
  await brk.screenshot({ path: `${t.OUT}/plant-1-sheet.png`, fullPage: true });

  // ---- the goods in, the originals still with the bank: the importer records the bank's shipping guarantee
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  // (beside the importer's next step where nothing else is, and on the file's arrival step always)
  const offer = col.getByRole("button", { name: /^Record a shipping guarantee$/ });
  ok(await offer.count() > 0 && /original bills of lading are with your bank/.test(await main(col)), `the goods in and the originals with the bank, the file offers to record a shipping guarantee (${(await main(col)).split("\n").filter((l) => /guarantee|still with/i.test(l)).slice(0, 4).join(" / ")})`);
  await col.screenshot({ path: `${t.OUT}/plant-2-offer.png`, fullPage: true });
  await offer.first().click(); await col.waitForTimeout(400);
  await col.fill("#sg-ref", "BB-SG-26-0417");
  await col.getByRole("dialog").getByRole("button", { name: /^Review and sign$/ }).click();
  await signHere(col, PW.colleague, /^Sign and record/);
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.guarantee?.ref === "BB-SG-26-0417");
  ok(st.shipments.find((x) => x.id === fileId)?.guarantee?.ref === "BB-SG-26-0417", "the importer records Volga Credit Bank's shipping guarantee, signed");

  // ---- the agent issues the delivery order against it, from its link
  const agentReq = st.requests.find((r) => r.shipment === fileId && st.orgs[r.to]?.email === "do@gulfbridge-kw.example");
  const ag = await page("agent"); ag.link = agentReq?.token;
  await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
  ok(/shipping guarantee BB-SG-26-0417/.test(await main(ag)), `the agent's link says the delivery order is issued against the guarantee (${(await main(ag)).split("\n").slice(0, 5).join(" / ")})`);
  if (await openOnLink(ag, agentReq?.token, "Delivery order")) {
    await ag.fill("#e-number", "GB-DO-26-0417");
    ok(await send(ag, "Yousef Al-Kandari", "Delivery order"), "the agent sends the delivery order, signed");
  } else ok(false, `the agent's link has no delivery order to send: ${(await main(ag)).split("\n").slice(0, 20).join(" / ")}`);
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the delivery order is in, before the bank has released the originals");

  // ---- the bank presents, the importer pays, the bank releases the originals
  await openBankFile();
  if (!(await bk.getByRole("button", { name: /^Upload the request$/ }).count())) ok(false, `the bank's link has no request to upload: ${(await main(bk)).split("\n").slice(0, 16).join(" / ")}`);
  await bk.getByRole("button", { name: /^Upload the request$/ }).first().click(); await bk.waitForTimeout(500);
  await bk.locator("input[type=file]").first().setInputFiles(t.file("Bank-advice-BB-P-0417.pdf", "Advice of documents BB-P-0417")); await bk.waitForTimeout(1500);
  await bk.fill("#e-number", "BB-P-0417"); await bk.selectOption("#e-currency", "USD"); await bk.fill("#e-total", "74400");
  await bk.getByRole("button", { name: /^Review and sign$/ }).first().click();
  await signHere(bk, "Mona Al-Fadhli");
  await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "presented")));
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.getByRole("link", { name: /^Open the request$|^Open$/ }).first().click(); await col.waitForTimeout(1800);
  await col.getByRole("button", { name: /^Mark it paid$/ }).click();
  await col.getByRole("button", { name: /^Confirm$/ }).click();
  await until(col, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.drawee?.pay));
  await openBankFile();
  await bk.locator("label").filter({ hasText: /^Paid, documents released to the importer$/ }).first().click();
  await bk.locator("input[id^=ref-]").first().fill("BB-R-0417");
  await bk.getByRole("button", { name: /^Review and sign$/ }).first().click();
  await signHere(bk, "Mona Al-Fadhli");
  st = await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "released")));
  ok(st?.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "released")), "paid, the bank releases the documents, the original bills with them");

  // ---- an original bill to the agent, which returns the guarantee to the bank (the delivery order sent on to the broker
  // first: the importer's documents to send lead its steps)
  await release(col, PW.colleague, fileId, [/^Customs/]);
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const step = await col.getByLabel("Next step").innerText().catch(() => "");
    ok(/Hand an original bill of lading to Gulf Bridge/.test(step), `the importer's step: hand an original bill to the agent (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await col.screenshot({ path: `${t.OUT}/plant-3-hand-in.png`, fullPage: true });
  await col.getByLabel("Next step").getByRole("button", { name: /^Record it handed in$/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("dialog").getByRole("button", { name: /^Record it$/ }).click();
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.back);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.back, "the importer records the original handed in: the agent returns the guarantee to the bank");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  // ---- the agent gave the guarantee back: the importer returns it to Volga Credit Bank, which cancels it from its link (the
  // owner, 6 November: the guarantee keeps the file on their desks until then)
  { const step = await col.getByLabel("Next step").innerText().catch(() => "");
    ok(/Return shipping guarantee BB-SG-26-0417 to Volga Credit Bank/.test(step) && /You handed an original bill of lading to .* on .*, and it gave shipping guarantee BB-SG-26-0417 back to you/.test(step),
      `the importer's step: return the guarantee it has back to the bank (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await col.getByLabel("Next step").getByRole("button", { name: /^Record it returned$/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("dialog").getByRole("button", { name: /^Record it$/ }).click();
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.returned);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.returned, "the importer records the guarantee returned to the bank");
  // (the collection's proceeds go to the seller first, under the bank's reference: then it cancels its guarantee)
  await openBankFile();
  await bk.locator("input[id^=ref-]").first().fill("BB-T-0417");
  await bk.getByRole("button", { name: /^Review and sign$/ }).first().click();
  await signHere(bk, "Mona Al-Fadhli");
  st = await until(bk, (x) => x.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "remitted")));
  ok(st?.bankSets?.some((y) => y.shipment === fileId && y.acts?.some((a) => a.kind === "remitted")), "the bank remits the proceeds to the seller");
  await openBankFile();
  { const step = await bk.getByLabel("Next step").innerText().catch(() => "");
    ok(/Record shipping guarantee BB-SG-26-0417 cancelled/.test(step), `the bank's step, on its link: record the guarantee cancelled (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await bk.screenshot({ path: `${t.OUT}/plant-4-bank-cancels.png`, fullPage: true });
  await bk.getByLabel("Next step").getByRole("button", { name: /^Record it cancelled$/ }).click(); await bk.waitForTimeout(400);
  await bk.getByRole("dialog").getByRole("button", { name: /^Record it$/ }).click();
  st = await until(bk, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.cancelled);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.cancelled, "the bank records the guarantee cancelled: its liability under it ends");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  ok(/Volga Credit Bank cancelled shipping guarantee BB-SG-26-0417 on /.test(await main(col)), "the importer's file says the bank cancelled the guarantee");

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
