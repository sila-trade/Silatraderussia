// Every kind of party, one import by road, from an empty database: steel office furniture from China by truck through
// the Pogranichny border, paid in advance, at the tariff's rate for the goods (China doesn't use the EAEU's
// preferences); the forwarder sends the CMR consignment note; the authorised signatory approves the declaration, Sila's last
// step, and customs at the border sees it. BASE=http://localhost:8080 node tests/e2e-live/everyone-road.cjs
const { T, K, dutyOnSheet, money } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW, handToClerk } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release, fillDeclarationBoxes } = t;
  const { adm, brk, clerk, imp, col, desk, brokerOrg } = await parties(t);

  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Suifenhe Steel Furniture Co., Ltd."); await col.fill("#new-email", "sales@suifenhe-steel.example"); await col.selectOption("#new-country", "CN");
  // the importer states the goods' origin
  await col.selectOption("#origin", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9403105100"]); // metal office desks
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^(Land|Road)/) }).click();
  // by road the importer names the border post the trucks cross at
  await col.selectOption("#post", "pogranichny");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^DAP|^EXW|^FCA/) }).first().click().catch(() => {});
  await col.getByRole("button", { name: T(/^Advance payment/) }).click();
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Suifenhe Overland Transport"); await col.fill("#fwd-email", "ops@suifenhe-overland.example"); await col.selectOption("#fwd-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(0));
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.filter((r) => r.shipment === fileId).length >= 2);
  const s0 = opened.shipments.find((x) => x.id === fileId);
  ok(s0?.mode === "land" && s0?.payment === "advance", `the colleague opens the file (${fileId}): by road from China, paid in advance (${s0?.mode}, ${s0?.post})`);
  ok(s0.post === "pogranichny" && s0.checklist.some((i) => i.type === "CMR") && !s0.checklist.some((i) => i.type === "PRE"), "by road: the Pogranichny border post and a CMR consignment note (the broker's pre-clearance is made in the customs system)");
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => (o.name.en.startsWith(n) || (o.name.ru ?? "").startsWith(n)));
  const sup = orgNamed("Suifenhe Steel"), fwd = orgNamed("Suifenhe Overland");
  const tok = (org) => opened.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;

  // the supplier, the producer, isn't asked to verify its company (only an eBL passing through it would)
  const sp = await page("supplier"); sp.link = tok(sup);
  await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/Proforma invoice/).test(await main(sp)) && !(await sp.getByRole("button", { name: T("Give the details") }).count()), "the supplier's link asks for its proforma invoice first, not its company's details");

  // paid in advance, in the trade's order: the proforma, the importer's transfer through its bank, the seller's
  // confirmation the money arrived; then the shipping documents
  await t.proformaOnLink(sp, tok(sup), "Wang Lei", { number: "JSF-PI-26-0814", currency: "CNY", desc: "Steel office desks, 160 x 80 cm", hs: "9403105100", qty: 60, unitPrice: 640, origin: "CN", bank: "Heilongjiang Trade Bank", bic: "HLTBCNBH" });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const mt103 = col.locator("li").filter({ hasText: T("Bank transfer confirmation") }).getByRole("button", { name: T(/^(Submit|Upload)$/) });
  if (await mt103.count()) {
    await mt103.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file("MT103.pdf")); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", "HTB-MT103-26-0814"], ["#e-date", day(0)], ["#e-total", "38400"]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "CNY");
    ok(await send(col, PW.colleague, "the transfer confirmation"), "the importer pays through its bank and uploads the transfer confirmation (MT103), signed");
  } else ok(false, `the importer has no transfer confirmation to upload: ${(await main(col)).split("\n").slice(0, 30).join(" / ")}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const arrived = sp.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
  if (await arrived.count()) { await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await sp.waitForTimeout(1200); }
  const paid = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.advanceReceived);
  ok(!!paid.shipments.find((x) => x.id === fileId)?.advanceReceived, "the supplier confirms the payment arrived: it is asked for its shipping documents now");
  // the forwarder is asked now too, on its own link
  const fwdTok = paid.requests.find((r) => r.shipment === fileId && r.to === fwd?.id && r.state === "open")?.token ?? tok(fwd);

  // the supplier's documents: no certificate of origin (no preference is claimed on goods of Chinese origin)
  const docOnLink = async (who, token, signer, name, fill) => {
    if (!(await openOnLink(who, token, name))) return ok(false, `the link has no ${name.toLowerCase()} to upload: ${(await who.locator("main li").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").slice(0, 80)).join(" | ")}`);
    await fill();
    return ok(await send(who, signer, name), `${name.toLowerCase()} sent, signed`);
  };
  // one invoice per supplier (the owner, c64): the link offers no second invoice of the supplier's own
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(!(await sp.getByRole("button", { name: /^(Add an invoice|Добавить инвойс)/ }).count()), "the supplier's link offers no second invoice of its own (c64)");
  await docOnLink(sp, tok(sup), "Wang Lei", "Commercial invoice", async () => {
    await sp.fill("#e-number", "JSF-INV-26-0814"); await sp.fill("#e-date", day(0));
    // a Chinese supplier invoices in yuan, whatever currency the importer opened the file in
    await sp.locator("#e-currency").selectOption("CNY");
    await sp.fill("#l0-desc", "Steel office desks, 160 x 80 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9403105100"); await sp.fill("#l0-qty", "60"); await sp.fill("#l0-unitPrice", "640");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink(sp, tok(sup), "Wang Lei", "Packing list", async () => {
    await sp.fill("#e-number", "JSF-PL-26-0814"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Steel office desks, 160 x 80 cm");
    await sp.fill("#l0-packages", "60"); await sp.fill("#l0-netKg", "3300"); await sp.fill("#l0-grossKg", "3720");
  });
  // the forwarder's CMR consignment note, with the truck: the invoice's goods
  const fw = await page("forwarder"); fw.link = fwdTok;
  await docOnLink(fw, fwdTok, "Zhao Peng", "Road consignment note (CMR)", async () => {
    await fw.fill("#e-number", "SOT-CMR-26-55102"); if (await fw.locator("#e-plate").count()) await fw.fill("#e-plate", "HLJ C47215");
    if (await fw.locator("#e-date").count()) await fw.fill("#e-date", day(0));
    if (await fw.locator("#l0-packages").count()) { await fw.fill("#l0-packages", "60"); await fw.fill("#l0-grossKg", "3720"); }
    if (await fw.locator("#e-packages").count()) { await fw.fill("#e-packages", "60"); await fw.fill("#e-grossKg", "3720"); }
    await fw.selectOption("#e-pod", "pogranichny"); await fw.selectOption("#e-consignee", s0.importer);
  });
  // terms that leave the transport to the buyer: the haulage to Russia is part of the customs value
  if ((await t.state(col)).shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "FREIGHT")) {
    await t.freightOnLink(fw, fwdTok, "Zhao Peng", { number: "SOT-FI-26-55102", issuer: "Suifenhe Overland Transport", currency: "CNY", total: 2900 });
  }
  const sent = await until(col, (st) => { const x = st.shipments.find((y) => y.id === fileId); return ["INV", "PL", "CMR"].every((ty) => x?.checklist.find((i) => i.type === ty)?.state === "checked") && !!x?.checklist.filter((i) => i.part).every((i) => i.state === "checked"); });
  const s1 = sent.shipments.find((x) => x.id === fileId);
  {
    const c = (k) => s1?.checks.find((x) => x.key === k);
    ok(c("weights")?.state === "pass" && c("math")?.state === "pass", `the checks read the invoice and packing list against the CMR: weights ${c("weights")?.state} (${c("weights")?.detail.en}), sums ${c("math")?.state} (${c("math")?.detail.en})`);
  }
  ok(["INV", "PL", "CMR"].every((ty) => s1.checklist.find((i) => i.type === ty)?.state === "checked"), `the supplier's documents and the CMR are in and checked (${s1.checklist.map((i) => `${i.type} ${i.state}`).join(", ")})`);
  const invoice = sent.docs[s1.checklist.find((i) => i.type === "INV")?.doc];
  ok(invoice?.currency === "CNY" && invoice?.total === 38400, `the invoice is in yuan (${invoice?.currency} ${invoice?.total}), the file in ${s1.currency}`);

  // everything reaches the importer first: released to the broker and customs at Pogranichny, signed
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const rel = await until(brk, (st) => !st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held));
  ok(!rel.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held), "the importer's colleague releases the documents to the broker and customs, signed");
  // declared at the tariff's rate for the goods (no preference on goods of Chinese origin)
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${rs?.checklist.filter((i) => i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await handToClerk(t, brk, fileId);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: T(/Send it anyway/) }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  // by road the broker states the preliminary information's number, which no document gives; signing waits for it
  ok(await fillDeclarationBoxes(brk), "the broker states what the documents don't give: the preliminary information's number");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await t.approveDeclaration(brk);
  await signHere(brk, PW.broker, /Approve declaration/);
  await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  // the estimate as the sheet's duty row states it (and the filing step's sentence, where that step is open)
  const duty = dutyOnSheet(await main(brk)), est = duty?.said;
  // (10 % plus 0,06 euro a kilogram of the packing list's net weight: never "duty-free", which it read while the weights
  // didn't reach the estimate; by-hand review, 30 November)
  ok(duty?.rub > 0, `Sila's duty estimate at the tariff's rate: steel office desks (9403 10 510 0) pay 10 % plus 0,06 euro a kilogram (${est ?? (await main(brk)).match(/duty[^\n]*/gi)?.slice(0, 4).join(" / ")})`);
  const sheet = await main(brk);
  ok(money("CNY", 38400).test(sheet) || (/\(CNY\)/.test(sheet) && money("", 38400).test(sheet)), "the declaration sheet totals the invoice in its own currency, yuan");
  // approved: Sila's last step; the broker files it in the customs system before the truck reaches the border
  await desk.goto(`${B}/customs/pack/?id=${fileId}`); await desk.waitForTimeout(2000);
  ok(T(/Столы письменные/).test(await main(desk)) && T(/Approved/).test(await main(desk)), "customs' pre-arrival desk sees the declared file for the Pogranichny border, its goods by the tariff's name");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/road-2-done.png`, fullPage: true });
  ok(T(/Declared|Declaration approved/).test(await main(col)) && T(/files it in the customs system/).test(await main(col)), "by road: declared, the broker files it in the customs system");

  await col.screenshot({ path: `${t.OUT}/road-1-file.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
