// Paid in advance, by sea on a paper bill, from an empty database: LED panels from China, CIF. The importer pays what the
// supplier's proforma asks and uploads the transfer confirmation; the supplier confirms the money arrived (only that:
// whether more is owed later is the parties' own, the owner, 5 November) and ships. It sends the original bills by
// courier; the goods arrive first, so the importer's bank's shipping guarantee stands in for them, and the agent issues
// the delivery order against it, returning it once an original is handed in.
// BASE=http://localhost:8080 node tests/e2e-live/advance-paper.cjs
const { T, K } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send } = t;
  const { brk, col } = await parties(t);
  const ACCOUNT = "6217 0040 0000 8812 0526";

  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Zhongshan Brightway Lighting Co., Ltd."); await col.fill("#new-email", "export@brightway-led.example"); await col.selectOption("#new-country", "CN");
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
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, fileId);
  // the vessel sailed yesterday and berths today
  await t.setDates(col, day(-1), day(0));
  let st = await until(col, (x) => x.shipments.some((s) => s.id === fileId && s.payment === "advance" && !!s.eta));
  const s0 = st.shipments.find((x) => x.id === fileId);
  ok(s0?.payment === "advance" && s0?.billKind === "paper", `the colleague opens the file (${fileId}): by sea on a paper bill, paid in advance`);
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Zhongshan Brightway") || (o.name.ru ?? "").startsWith("Zhongshan Brightway")));
  const tok = (x, org) => x.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;
  const sp = await page("supplier"); sp.link = tok(st, sup);

  // ---- the payment: what the proforma asks before shipment, in its own words. Sila holds no figure for it
  await t.proformaOnLink(sp, sp.link, "Liang Wei", { number: "BW-PI-26-0526", desc: "LED panel lights, 600 x 600 mm", hs: "9405420039", qty: 2400, unitPrice: 2480, origin: "CN", bank: "Bank of China, Zhongshan Branch", bic: "BKCHCNBJ45A", account: ACCOUNT });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const step = await col.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(T(/^Pay .+ against its .+$/m).test(step) && /Zhongshan Brightway/.test(step) && T(/Pay what the proforma asks before shipment/).test(step) && !/\d[\d\s]*\s₽/.test(step)
      // (the transfer confirmation is wanted, never the gate: the buyer may simply say it has paid)
      && T(/or mark it paid\./).test(step) && T(/^I have paid$/m).test(step),
      `the importer's step: pay what the proforma asks, no figure of Sila's, and it may say it has paid (${step.split("\n").slice(0, 3).join(" / ")})`); }
  // (its "I have paid" is said in the step itself, with a confirm, and no second card repeats it: D154, then W3)
  { await col.getByLabel(T("Next step")).getByRole("button", { name: T(/^I have paid$/) }).click(); await col.waitForTimeout(600);
    const card = col.locator("#payment");
    ok(await col.getByRole("button", { name: T(/^I have paid$/) }).count() === 0 && await card.getByRole("button", { name: T(/^Confirm$/) }).count() === 1
      && await card.getByRole("button", { name: T(/^Cancel$/) }).count() === 1,
      `the importer's "I have paid" asks for a confirm in its step, and no other card offers it (${(await card.innerText().catch(() => "no confirm")).split("\n").slice(0, 2).join(" / ")})`);
    await card.getByRole("button", { name: T(/^Cancel$/) }).click(); await col.waitForTimeout(300);
    ok(await col.getByRole("button", { name: T(/^I have paid$/) }).count() === 1, "cancelled, the step offers \"I have paid\" once again"); }
  const transfer = async (label, number, total) => {
    await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
    const up = col.locator("li").filter({ hasText: T(label)}).getByRole("button", { name: T(/^(Submit|Upload)$/) });
    if (!(await up.count())) return ok(false, `the importer has no ${label.toLowerCase()} to upload: ${(await main(col)).split("\n").slice(0, 30).join(" / ")}`);
    await up.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file(`${number}.pdf`, `MT103 ${number}`)); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", number], ["#e-date", day(0)], ["#e-total", String(total)], ["#e-payAccount", ACCOUNT]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "RUB");
    return ok(await send(col, PW.colleague, label), `the importer pays through its bank and uploads the ${label.toLowerCase()} (MT103), signed`);
  };
  await transfer("Bank transfer confirmation", "BOC-MT103-26-0526", 22320);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  // (the supplier confirms the money arrived, with the day, and nothing more: no figure, no balance)
  { const b = sp.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
    if (await b.count()) { await b.click(); await sp.waitForTimeout(300);
      ok(!T(/balance/i).test(await sp.locator("#payment").innerText()), "the supplier is asked only the day the money arrived");
      await sp.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await sp.waitForTimeout(1200); } }
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.advanceReceived);
  ok(!!st.shipments.find((x) => x.id === fileId)?.advanceReceived, "the supplier confirms the payment arrived");

  // ---- the supplier ships: its documents, the bill of lading to the shipper's order, naming the agent at Saint Petersburg
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, sp.link, name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Liang Wei", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "BW-INV-26-0526"); await sp.fill("#e-date", day(-2)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039"); await sp.fill("#l0-qty", "2400"); await sp.fill("#l0-unitPrice", "2480");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "BW-PL-26-0526"); await sp.fill("#e-date", day(-2)); await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm");
    await sp.fill("#l0-packages", "400"); await sp.fill("#l0-netKg", "7200"); await sp.fill("#l0-grossKg", "8100");
  });
  // (no certificate of origin: goods from China need none, the invoice stating their origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23)
  ok(!(await openOnLink(sp, sp.link, "Certificate of origin")), "the supplier isn't asked for a certificate of origin: the invoice states the LED panels' origin");
  await docOnLink("Bill of lading", async () => {
    for (const [sel, v] of [["#e-number", "OOLU2605261"], ["#e-date", day(-1)], ["#e-vessel", "OOCL GUANGZHOU"], ["#e-voyage", "026W"], ["#e-container", "OOLU2605261"], ["#e-packages", "400"], ["#e-grossKg", "8100"]]) if (await sp.locator(sel).count()) await sp.fill(sel, v);
    if (await sp.locator("#e-pol").count() && !(await sp.locator("#e-pol").inputValue()).trim()) await t.pickPort(sp, "Zhongshan").catch(() => {});
    if (await sp.locator("#e-pod").count()) await sp.selectOption("#e-pod", "spb").catch(() => {});
    // (to the shipper's order, endorsed to the buyer)
    const order = await sp.locator("#e-consignee option").filter({ hasText: T(/^To order of the shipper/) }).first().getAttribute("value").catch(() => null);
    if (order) await sp.selectOption("#e-consignee", order);
    if (await sp.locator("#sail-containers").count() && !(await sp.locator("#sail-containers").inputValue())) await sp.fill("#sail-containers", "OOLU2605261");
    if (await sp.locator("#sail-agent").count()) { await sp.selectOption("#sail-agent", "__new"); await sp.fill("#sail-agent-name", "ООО «Нева Бридж Шиппинг»"); await sp.fill("#sail-agent-email", "do@nevabridge.example"); }
  });
  if (await openOnLink(sp, sp.link, "Insurance certificate")) {
    await sp.fill("#e-number", "PICC-ZS-26-0526"); if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "PICC Property and Casualty, Zhongshan");
    ok(await send(sp, "Liang Wei", "Insurance certificate"), "the supplier sends the insurance certificate, signed (CIF)");
  }
  st = await until(col, (x) => { const s = x.shipments.find((y) => y.id === fileId); return s?.checklist.find((i) => i.type === "BL")?.state === "checked" && !!s.agent; }, 30000);
  ok(st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "BL")?.state === "checked", "the bill of lading is in, naming the agent at Saint Petersburg");

  // ---- the importer's documents go to its broker; the agent waits for an original bill to issue the delivery order
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  // (the importer's documents to send on to its broker come first, where any are)
  await t.release(col, PW.colleague, fileId, [/^Customs/]);
  const agentOrg = Object.values(st.orgs).find((o) => o.email === "do@nevabridge.example");
  const agentTok = st.requests.find((r) => r.shipment === fileId && r.to === agentOrg?.id)?.token;
  const ag = await page("agent"); ag.link = agentTok;
  await ag.goto(`${B}/request/?t=${agentTok}`); await ag.waitForTimeout(1800);
  ok(K("msg-catalogue.MESSAGES.lead.planOf.453").test(await main(ag)) && K("msg-catalogue.MESSAGES.plan.anOriginal").test(await main(ag)), `the agent waits for an original bill (${(await main(ag)).split("\n").slice(4, 8).join(" / ")})`);
  await ag.screenshot({ path: `${t.OUT}/advance-paper-1-agent-waits.png`, fullPage: true });

  // ---- the supplier sends the originals
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  // (asked once: the step above names the act, the card below is the form; FINDINGS 28)
  { const x = await sp.locator("main").innerText(); const n = (x.match(T(/Send the originals to/g)) ?? []).length; ok(n === 1, `the supplier is asked once to send the originals (${n} times)`); }
  if (await sp.locator("#orig-courier").count()) {
    await sp.fill("#orig-courier", "DHL Express"); await sp.fill("#orig-ref", "DHL-1726052605");
    await sp.locator("#originals").getByRole("button", { name: T(/^Record sending them$/) }).click(); await sp.waitForTimeout(1200);
  } else ok(false, `the supplier has no originals to send: ${(await sp.locator("#originals").innerText().catch(() => "no card"))}`);
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.originalsSent);
  ok(st.shipments.find((x) => x.id === fileId)?.originalsSent?.courier === "DHL Express", "the supplier sends the original bills of lading by courier");

  // ---- the goods are in before the originals: the importer's bank's shipping guarantee
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const step = await col.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(T(/^Record \{what\} received/).test(step) && T(/ sent them/).test(step) && /DHL Express/.test(step), `the importer's step: record the original bills received once they come (${step.split("\n").slice(0, 3).join(" / ")})`); }
  const sgOffer = col.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record a shipping guarantee$/) });
  ok(await sgOffer.count() > 0, "the goods in and the originals still on their way, the importer may record its bank's shipping guarantee");
  await col.screenshot({ path: `${t.OUT}/advance-paper-2-originals-late.png`, fullPage: true });
  if (await sgOffer.count()) {
    await sgOffer.first().click(); await col.waitForTimeout(400);
    await col.fill("#sg-ref", "NBK-SG-26-0526");
    await col.getByRole("dialog").getByRole("button", { name: T(/^Review and sign$/) }).click();
    await signHere(col, PW.colleague, /^Sign and record/);
  }
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.guarantee?.ref === "NBK-SG-26-0526");
  ok(st.shipments.find((x) => x.id === fileId)?.guarantee?.ref === "NBK-SG-26-0526", "the importer records its bank's shipping guarantee, signed");

  // ---- the agent issues the delivery order against it
  await ag.goto("about:blank"); await ag.goto(`${B}/request/?t=${agentTok}`); await ag.waitForTimeout(1800);
  ok(T(/shipping guarantee NBK-SG-26-0526/).test(await main(ag)), `the agent's link says the delivery order is issued against the guarantee (${(await main(ag)).split("\n").slice(4, 9).join(" / ")})`);
  if (await openOnLink(ag, agentTok, "Delivery order")) {
    await ag.fill("#e-number", "GB-DO-26-0526");
    ok(await send(ag, "Yuri Kondratiev", "Delivery order"), "the agent sends the delivery order, signed");
  } else ok(false, `the agent's link has no delivery order to send against the guarantee: ${(await main(ag)).split("\n").slice(0, 20).join(" / ")}`);
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked");
  ok(st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "DO")?.state === "checked", "the delivery order is in, before the originals");

  // ---- the originals arrive: recorded received, one goes to the agent, which returns the guarantee
  await t.release(col, PW.colleague, fileId, [/^Customs/]);
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const b = col.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record the originals received$/) });
    ok(await b.count() > 0, `the importer records the original bills received (${(await col.getByLabel(T("Next step")).innerText().catch(() => "")).split("\n").slice(0, 2).join(" / ")})`);
    if (await b.count()) { await b.first().click(); await col.waitForTimeout(400); await col.getByRole("dialog").getByRole("button", { name: T(/^Record them received$/) }).click(); } }
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.originals?.receivedAt);
  ok(!!st.shipments.find((x) => x.id === fileId)?.originals?.receivedAt, "the original bills of lading are recorded in the importer's hands");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  { const step = await col.getByLabel(T("Next step")).innerText().catch(() => "");
    ok(T(/^Hand \{original\} to \{agent\}/).test(step) && K("msg-catalogue.MESSAGES.plan.anOriginal").test(step) && /Нева Бридж/.test(step), `the importer's step: hand an original to the agent (${step.split("\n").slice(0, 3).join(" / ")})`); }
  await col.getByLabel(T("Next step")).getByRole("button", { name: T(/^Record it handed in$/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === fileId)?.guarantee?.back);
  ok(!!st.shipments.find((x) => x.id === fileId)?.guarantee?.back, "an original goes to the agent, which returns the guarantee to the bank");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1500); await acceptOrder(sp);
  ok(T(/You confirmed .* payment arrived, on /).test(await sp.locator("#payment").innerText().catch(() => "")), "the supplier's payment card closes to one line, with the day");

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
