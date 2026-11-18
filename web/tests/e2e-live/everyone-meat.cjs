// Every party to a food import whose health certificate Sila finds wanting twice, from an empty database: frozen bovine half-carcasses
// from Saudi Arabia by truck through the Nuwaiseeb border, paid in advance, the supplier booking the transport. The
// supplier's packing list can't be signed without what Kuwait's food rules require of it (each item's batch and expiry,
// marked red with the article), and the health certificate without its reference. Two defects are planted: the
// certificate names the wrong batch, which Sila's own check sends back to the supplier at once; the one sent in its
// place is dated before the goods were made, which Sila's check sends back too. The supplier sends it put right, the
// importer sends the documents on to its broker and customs.
// BASE=http://localhost:8080 node tests/e2e-live/everyone-meat.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, until, day, openOnLink, send, release } = t;
  const { brk, col } = await parties(t);
  // what each party sees, kept for the report beside the checks
  const seen = (who, text) => console.log(`SEE ${who}: ${text.replace(/\s+/g, " ").trim().slice(0, 600)}`);

  // ================================================================ the file: frozen meat from Saudi Arabia by road
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: /A new supplier/ }).click();
  await col.fill("#new-name", "Al-Safi Meat Processing Co."); await col.fill("#new-email", "export@alsafimeat.example"); await col.selectOption("#new-country", "SA");
  // a GCC supplier's country isn't assumed to be the origin (that origin is a duty-free claim): the importer states it
  await col.selectOption("#origin", "SA");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["020210000002"]); // frozen half-carcasses of bovine animals
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^(Land|Road)/ }).click();
  await col.getByRole("button", { name: /^DAP/ }).first().click();
  await col.getByRole("button", { name: /^Advance payment/ }).click();
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  if (await col.locator("#post option[value=nuwaiseeb]").count()) await col.selectOption("#post", "nuwaiseeb");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Open the file/ }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await t.signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(2));
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  const sup = Object.values(opened.orgs).find((o) => o.name.en.startsWith("Al-Safi Meat"));
  const tok = (st) => st.requests.find((r) => r.shipment === fileId && r.to === sup?.id && r.state === "open")?.token ?? st.requests.find((r) => r.shipment === fileId && r.to === sup?.id)?.token;
  ok(s0?.mode === "land" && s0?.payment === "advance" && !!tok(opened), `the colleague opens the file (${fileId}): frozen meat by road from Saudi Arabia, paid in advance, the supplier on a link`);
  // PAFN's release comes in MicroClear after the declaration, so it is not a document Sila asks for
  ok(["HEALTH", "HALAL", "PL"].every((ty) => s0.checklist.some((i) => i.type === ty)) && !s0.checklist.some((i) => i.type === "FOOD"),
    `the checklist asks for the health and halal slaughter certificates, not PAFN's release (${s0.checklist.map((i) => i.type).join(", ")})`);

  // ================================================================ paid in advance, in the trade's order: the proforma, the
  // importer's transfer through its bank, the seller's confirmation the money arrived; then the shipping documents. A GCC
  // producer isn't asked to verify its company for it (only an eBL passing through it would)
  const sp = await page("supplier"); sp.link = tok(opened);
  await sp.goto(`${B}/request/?t=${tok(opened)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(/Proforma invoice/.test(await main(sp)) && !(await sp.getByRole("button", { name: "Give the details" }).count()), "the supplier's link asks for its proforma invoice first, not its company's details");
  await t.proformaOnLink(sp, tok(opened), "Khalid Al-Safi", { number: "ASM-PI-26-1207", currency: "SAR", desc: "Frozen bovine half-carcasses, halal slaughtered", hs: "020210000002", qty: 120, unitPrice: 1450, origin: "SA", bank: "Saudi National Bank", bic: "NCBKSAJE" });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const mt103 = col.locator("li").filter({ hasText: "Bank transfer confirmation" }).getByRole("button", { name: /^(Submit|Upload)$/ });
  if (await mt103.count()) {
    await mt103.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file("MT103.pdf")); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", "NBK-MT103-26-1207"], ["#e-date", day(0)], ["#e-total", "174000"]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "SAR");
    ok(await send(col, PW.colleague, "the transfer confirmation"), "the importer pays through its bank and uploads the transfer confirmation (MT103), signed");
  } else ok(false, `the importer has no transfer confirmation to upload: ${(await main(col)).split("\n").slice(0, 30).join(" / ")}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(opened)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const arrived = sp.getByRole("button", { name: /^Confirm the payment arrived$/ });
  if (await arrived.count()) { await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: /^Confirm$/ }).click(); await sp.waitForTimeout(1200); }
  const paid = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.advanceReceived);
  ok(!!paid.shipments.find((x) => x.id === fileId)?.advanceReceived, "the supplier confirms the payment arrived: it is asked for its shipping documents now");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(paid)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const asked = (await sp.locator("main li").allInnerTexts()).map((x) => x.split("\n")[0]).filter(Boolean);
  seen("supplier's link asks for", asked.join(" / "));
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok(await t.state(col)), name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 30).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Khalid Al-Safi", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  const fillIf = async (pairs) => { for (const [id, v] of pairs) if (await sp.locator(id).count()) await sp.fill(id, v); };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "ASM-INV-26-1207"); await sp.fill("#e-date", day(0)); await sp.locator("#e-currency").selectOption("SAR");
    await sp.fill("#l0-desc", "Frozen bovine half-carcasses, halal slaughtered"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "020210000002"); await sp.fill("#l0-qty", "120"); await sp.fill("#l0-unitPrice", "1450");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("SA");
    await t.certifyOrigin(sp);
  });
  // the packing list: Kuwait's food rules require each item's batch and expiry, so the form won't sign without them
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "ASM-PL-26-1207"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Frozen bovine half-carcasses, halal slaughtered");
    await sp.fill("#l0-packages", "120"); await sp.fill("#l0-netKg", "9600"); await sp.fill("#l0-grossKg", "9900");
    await sp.waitForTimeout(400);
    const dlg = sp.locator("[role=dialog]").last();
    const form = await dlg.innerText();
    seen("supplier's packing list form, batch and expiry empty", form.split("\n").filter((l) => /batch|expir|Required|marked red/i.test(l)).join(" / "));
    const signBtn = dlg.getByRole("button", { name: /Sign and (send into the file|add)/ });
    ok(/Required for food in Kuwait: Resolution 6\/2023 of the Public Authority for Food and Nutrition, Art\. 15/.test(form) && /Fill the fields marked red/.test(form) && await signBtn.isDisabled(),
      "the batch and expiry are marked required, red, with the article that requires them, and the form can't be signed without them");
    ok(!/can seize|what follows/i.test(form), "no warning about what follows: only what the law requires, where it is required");
    await sp.screenshot({ path: `${t.OUT}/meat-0-supplier-form.png`, fullPage: true });
    await sp.fill("#l0-batch", "ASM-B-2610-07"); await sp.fill("#l0-produced", day(-10)); await sp.fill("#l0-expires", day(360));
    await sp.waitForTimeout(300);
    ok(await signBtn.isEnabled(), "filled in, it can be signed");
  });
  await docOnLink("Certificate of origin", async () => {
    await sp.fill("#e-number", "RCC-GCC-26-44190");
    if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "Riyadh Chamber");
    await sp.selectOption("#e-form", "gcc"); await sp.selectOption("#e-issuedIn", "SA");
    await sp.fill("#l0-desc", "Frozen bovine half-carcasses"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "020210"); await sp.selectOption("#l0-origin", "SA");
    const producer = sp.getByText("as the producer", { exact: false }); if (await producer.count()) await producer.click();
  });
  // the health certificate: its reference is required to verify it; the batches it covers are good to add. It names the
  // wrong batch: ASM-B-2610-06, where the packing list has ASM-B-2610-07
  await docOnLink("Health certificate", async () => {
    await sp.fill("#e-number", "MEWA-HC-26-33012");
    await fillIf([["#e-issuingBody", "Ministry of Environment, Water and Agriculture"], ["#e-validUntil", day(30)], ["#e-produced", day(-10)], ["#e-date", day(0)], ["#c-packages", "120"], ["#c-net", "9600"]]);
    await sp.waitForTimeout(300);
    const dlg = sp.locator("[role=dialog]").last();
    const form = await dlg.innerText();
    seen("supplier's health certificate form", form.split("\n").filter((l) => /Required|Good to add|marked red/i.test(l)).join(" / "));
    ok(/Required in Kuwait, to check the certificate with the authority that issued it/.test(form) && await dlg.getByRole("button", { name: /Sign and (send into the file|add)/ }).isDisabled(),
      "the certificate's reference is required, with why, and the form waits for it");
    ok(/Good to add: the batches let the Public Authority for Food and Nutrition match the certificate to the packing list/.test(form), "the batches it covers are marked good to add, with what they're for");
    await sp.fill("#e-verifyRef", "MEWA-HC-26-33012"); await sp.fill("#c-batches", "ASM-B-2610-06");
  });
  for (const name of asked.filter((n) => /halal/i.test(n))) await docOnLink(name, async () => {
    await sp.fill("#e-number", "SAHC-HS-26-0778");
    await fillIf([["#e-issuingBody", "Saudi Halal Center"], ["#e-validUntil", day(60)], ["#e-date", day(0)], ["#e-produced", day(-10)]]);
  });
  for (const name of asked.filter((n) => /CMR|consignment note/i.test(n))) await docOnLink(name, async () => {
    await sp.fill("#e-number", "ASM-CMR-26-1207"); await sp.selectOption("#e-consignee", s0.importer); await fillIf([["#e-plate", "KSA 7713 RBD"], ["#e-date", day(0)], ["#l0-packages", "120"], ["#l0-grossKg", "9900"]]);
  });
  await sp.screenshot({ path: `${t.OUT}/meat-1-supplier.png`, fullPage: true });
  // nothing said in advance on either side: no warnings before anyone asks
  ok(!/can seize|what follows/i.test(await main(sp)), "the supplier's link carries no warnings once the documents are sent");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(2200);
  { const docs = await main(col); ok(!/can seize/i.test(docs) && !/(^|\n)To note(\n|$)/.test(docs), "nor does the importer's file"); }

  // ================================================================ Sila's check sends the certificate back: the wrong batch
  const back = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "HEALTH")?.state === "needs_correction");
  const hcBack = back.shipments.find((x) => x.id === fileId).checklist.find((i) => i.type === "HEALTH");
  ok(/names batch ASM-B-2610-06, not on the packing list \(ASM-B-2610-07\)/.test(hcBack?.reason?.en ?? ""), `Sila's check sends the health certificate back to the supplier at once: ${hcBack?.reason?.en ?? hcBack?.state}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(back)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(/ASM-B-2610-06/.test(await main(sp)), "the supplier's link says why, on the certificate");
  // the supplier puts the batch right; the certificate it sends is dated before the goods were made
  await docOnLink("Health certificate", async () => {
    await sp.fill("#e-number", "MEWA-HC-26-33012");
    await fillIf([["#e-issuingBody", "Ministry of Environment, Water and Agriculture"], ["#e-validUntil", day(30)], ["#e-verifyRef", "MEWA-HC-26-33012"], ["#e-produced", day(-2)], ["#e-date", day(-6)], ["#c-packages", "120"], ["#c-net", "9600"], ["#c-batches", "ASM-B-2610-07"]]);
  });

  // ================================================================ Sila's check sends it back again: dated before the goods were made
  const back2 = await until(col, (st) => { const i = st.shipments.find((x) => x.id === fileId)?.checklist.find((y) => y.type === "HEALTH"); return i?.state === "needs_correction" && /before the goods were made/.test(i?.reason?.en ?? ""); });
  const hcBack2 = back2?.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "HEALTH");
  ok(/before the goods were made/.test(hcBack2?.reason?.en ?? ""), `Sila's check sends the second certificate back too: ${hcBack2?.reason?.en ?? hcBack2?.state}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(back2 ?? await t.state(col))}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  await sp.screenshot({ path: `${t.OUT}/meat-2-supplier-back.png`, fullPage: true });
  ok(/before the goods were made/.test(await main(sp)), "the supplier's link says why, on the certificate");

  // ================================================================ the supplier puts it right; the importer sends them on
  await docOnLink("Health certificate", async () => {
    await sp.fill("#e-number", "MEWA-HC-26-33012-R");
    await fillIf([["#e-issuingBody", "Ministry of Environment, Water and Agriculture"], ["#e-validUntil", day(30)], ["#e-verifyRef", "MEWA-HC-26-33012-R"], ["#e-produced", day(-2)], ["#e-date", day(0)], ["#c-packages", "120"], ["#c-net", "9600"], ["#c-batches", "ASM-B-2610-07"]]);
  });
  const right = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "HEALTH")?.state === "checked");
  ok(right?.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "HEALTH")?.state === "checked", "the certificate put right passes Sila's checks");
  await release(col, PW.colleague, fileId, [/^Customs/]);
  await until(col, (st) => !st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held));

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
