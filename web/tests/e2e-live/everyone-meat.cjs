// Every party to a food import under veterinary control whose veterinary certificate Sila finds wanting twice, from an
// empty database: frozen Alaska pollock fillets processed in China, by truck through the Pogranichny border, paid in
// advance, the supplier booking the transport. The supplier's packing list gives each item's batch and expiry, and the
// exporting country's veterinary certificate, one for each consignment (Решение КТС № 317, п. 3.8, 6.3), is checked
// against it. Two defects are planted: the certificate names the wrong batch, which Sila's own check
// sends back to the supplier at once; the one sent in its place is dated before the goods were made, which Sila's check
// sends back too. The supplier sends it put right, the importer sends the documents on to its broker and customs.
// BASE=http://localhost:8080 node tests/e2e-live/everyone-meat.cjs
const { T, K } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, until, day, openOnLink, send, release } = t;
  const { brk, col } = await parties(t);
  // what each party sees, kept for the report beside the checks
  const seen = (who, text) => console.log(`SEE ${who}: ${text.replace(/\s+/g, " ").trim().slice(0, 600)}`);

  // ================================================================ the file: frozen fish fillets from China by road
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Dalian Haiyang Seafood Co., Ltd."); await col.fill("#new-email", "export@haiyangseafood.example"); await col.selectOption("#new-country", "CN");
  // the importer states where the goods were made, where the form asks it
  if (await col.locator("#origin").count()) await col.selectOption("#origin", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["0304750000"]); // frozen fillets of Alaska pollock
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^(Land|Road)/) }).click();
  if (await col.locator("#post option[value=pogranichny]").count()) await col.selectOption("#post", "pogranichny");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^DAP/) }).first().click();
  await col.getByRole("button", { name: T(/^Advance payment/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await t.signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(2));
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  const sup = Object.values(opened.orgs).find((o) => (o.name.en.startsWith("Dalian Haiyang") || (o.name.ru ?? "").startsWith("Dalian Haiyang")));
  const tok = (st) => st.requests.find((r) => r.shipment === fileId && r.to === sup?.id && r.state === "open")?.token ?? st.requests.find((r) => r.shipment === fileId && r.to === sup?.id)?.token;
  ok(s0?.mode === "land" && s0?.payment === "advance" && !!tok(opened), `the colleague opens the file (${fileId}): frozen fish fillets by road from China, paid in advance, the supplier on a link`);
  // Rospotrebnadzor's release comes in the customs system after the declaration, so it is not a document Sila asks for
  ok(s0.checklist.some((i) => i.type === "VET") && !s0.checklist.some((i) => ["FOOD", "HEALTH", "HALAL"].includes(i.type)),
    `the checklist asks for the exporting country's veterinary certificate, not a release Rosselkhoznadzor gives in its own system (${s0.checklist.map((i) => i.type).join(", ")})`);

  // ================================================================ paid in advance, in the trade's order: the proforma, the
  // importer's transfer through its bank, the seller's confirmation the money arrived; then the shipping documents. The
  // producer isn't asked to verify its company for it (only an eBL passing through it would)
  const sp = await page("supplier"); sp.link = tok(opened);
  await sp.goto(`${B}/request/?t=${tok(opened)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/Proforma invoice/).test(await main(sp)) && !(await sp.getByRole("button", { name: T("Give the details") }).count()), "the supplier's link asks for its proforma invoice first, not its company's details");
  await t.proformaOnLink(sp, tok(opened), "Zhang Wei", { number: "HYS-PI-26-1207", currency: "RUB", desc: "Frozen Alaska pollock fillets, skinless, boneless, IQF", hs: "0304750000", qty: 20000, unitPrice: 256, origin: "CN", bank: "Dalian Commercial Bank", bic: "DLCBCNBD" });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const mt103 = col.locator("li").filter({ hasText: T("Bank transfer confirmation") }).getByRole("button", { name: T(/^(Submit|Upload)$/) });
  if (await mt103.count()) {
    await mt103.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file("MT103.pdf")); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", "KFB-MT103-26-1207"], ["#e-date", day(0)], ["#e-total", "5120000"]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "RUB");
    ok(await send(col, PW.colleague, "the transfer confirmation"), "the importer pays through its bank and uploads the transfer confirmation (MT103), signed");
  } else ok(false, `the importer has no transfer confirmation to upload: ${(await main(col)).split("\n").slice(0, 30).join(" / ")}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(opened)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const arrived = sp.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
  if (await arrived.count()) { await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await sp.waitForTimeout(1200); }
  const paid = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.advanceReceived);
  ok(!!paid.shipments.find((x) => x.id === fileId)?.advanceReceived, "the supplier confirms the payment arrived: it is asked for its shipping documents now");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(paid)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const asked = (await sp.locator("main li").allInnerTexts()).map((x) => x.split("\n")[0]).filter(Boolean);
  seen("supplier's link asks for", asked.join(" / "));
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok(await t.state(col)), name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 30).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Zhang Wei", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  const fillIf = async (pairs) => { for (const [id, v] of pairs) if (await sp.locator(id).count()) await sp.fill(id, v); };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "HYS-INV-26-1207"); await sp.fill("#e-date", day(0)); await sp.locator("#e-currency").selectOption("RUB");
    await sp.fill("#l0-desc", "Frozen Alaska pollock fillets, skinless, boneless, IQF"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "0304750000"); await sp.fill("#l0-qty", "20000"); await sp.fill("#l0-unitPrice", "256");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  // the packing list: each item's batch and expiry, which the veterinary certificate is matched to, so the form won't sign without them
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "HYS-PL-26-1207"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Frozen Alaska pollock fillets, skinless, boneless, IQF");
    await sp.fill("#l0-packages", "2000"); await sp.fill("#l0-netKg", "20000"); await sp.fill("#l0-grossKg", "21000");
    await sp.waitForTimeout(400);
    const dlg = sp.locator("[role=dialog]").last();
    const form = await dlg.innerText();
    seen("supplier's packing list form, batch and expiry empty", form.split("\n").filter((l) => /batch|expir|Required|marked red/i.test(l)).join(" / "));
    const signBtn = dlg.getByRole("button", { name: T(/Sign and (send into the file|add)/) });
    // (no Russian rule requires them on a packing list: they are offered, as the veterinary certificate is matched to them)
    ok(await sp.locator("#l0-batch").count() > 0 && await sp.locator("#l0-produced").count() > 0 && await sp.locator("#l0-expires").count() > 0,
      "the packing list offers each item's batch, production and expiry date, which the veterinary certificate is matched to");
    ok(!T(/what follows/i).test(form), "no warning about what follows: only what the law requires, where it is required");
    await sp.screenshot({ path: `${t.OUT}/meat-0-supplier-form.png`, fullPage: true });
    await sp.fill("#l0-batch", "HYS-B-2610-07"); await sp.fill("#l0-produced", day(-10)); await sp.fill("#l0-expires", day(360));
    await sp.waitForTimeout(300);
    ok(await signBtn.isEnabled(), "filled in, it can be signed");
  });
  // the veterinary certificate: its reference to verify it with the issuer, the batches it covers. It names the wrong
  // batch: HYS-B-2610-06, where the packing list has HYS-B-2610-07
  await docOnLink("Veterinary certificate", async () => {
    await sp.fill("#e-number", "GACC-VC-26-33012");
    await fillIf([["#e-issuingBody", "General Administration of Customs of China"], ["#e-validUntil", day(30)], ["#e-produced", day(-10)], ["#e-date", day(0)], ["#c-packages", "2000"], ["#c-net", "20000"]]);
    await sp.waitForTimeout(300);
    const dlg = sp.locator("[role=dialog]").last();
    const form = await dlg.innerText();
    seen("supplier's veterinary certificate form", form.split("\n").filter((l) => /Required|Good to add|marked red/i.test(l)).join(" / "));
    ok(T(/Good to add: the batches let Rosselkhoznadzor match the certificate to the packing list/).test(form), "the batches it covers are marked good to add, with what they're for");
    await sp.fill("#e-verifyRef", "GACC-VC-26-33012"); await sp.fill("#c-batches", "HYS-B-2610-06");
  });
  for (const name of asked.filter((n) => T(/CMR|consignment note/i).test(n))) await docOnLink(name, async () => {
    await sp.fill("#e-number", "HYS-CMR-26-1207"); await sp.selectOption("#e-consignee", s0.importer); await fillIf([["#e-plate", "HL C47713"], ["#e-date", day(0)], ["#l0-packages", "2000"], ["#l0-grossKg", "21000"]]);
  });
  await sp.screenshot({ path: `${t.OUT}/meat-1-supplier.png`, fullPage: true });
  // nothing said in advance on either side: no warnings before anyone asks
  ok(!T(/what follows/i).test(await main(sp)), "the supplier's link carries no warnings once the documents are sent");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(2200);
  { const docs = await main(col); ok(!T(/what follows/i).test(docs), "nor does the importer's file"); }

  // ================================================================ Sila's check sends the veterinary certificate back: the wrong batch
  const back = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "VET")?.state === "needs_correction");
  const hcBack = back.shipments.find((x) => x.id === fileId).checklist.find((i) => i.type === "VET");
  ok(/names batch HYS-B-2610-06, while the packing list has batch HYS-B-2610-07/.test(hcBack?.reason?.en ?? ""), `Sila's check sends the veterinary certificate back to the supplier at once: ${hcBack?.reason?.en ?? hcBack?.state}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(back)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/HYS-B-2610-06/).test(await main(sp)), "the supplier's link says why, on the certificate");
  // the supplier puts the batch right; the certificate it sends is dated before the goods were made
  await docOnLink("Veterinary certificate", async () => {
    await sp.fill("#e-number", "GACC-VC-26-33012");
    await fillIf([["#e-issuingBody", "General Administration of Customs of China"], ["#e-validUntil", day(30)], ["#e-verifyRef", "GACC-VC-26-33012"], ["#e-produced", day(-2)], ["#e-date", day(-6)], ["#c-packages", "2000"], ["#c-net", "20000"], ["#c-batches", "HYS-B-2610-07"]]);
  });

  // ================================================================ Sila's check sends it back again: dated before the goods were made
  const back2 = await until(col, (st) => { const i = st.shipments.find((x) => x.id === fileId)?.checklist.find((y) => y.type === "VET"); return i?.state === "needs_correction" && /before the goods were made/.test(i?.reason?.en ?? ""); });
  const hcBack2 = back2?.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "VET");
  ok(/before the goods were made/.test(hcBack2?.reason?.en ?? ""), `Sila's check sends the second certificate back too: ${hcBack2?.reason?.en ?? hcBack2?.state}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(back2 ?? await t.state(col))}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  await sp.screenshot({ path: `${t.OUT}/meat-2-supplier-back.png`, fullPage: true });
  ok(T(/before the goods were made/).test(await main(sp)), "the supplier's link says why, on the certificate");

  // ================================================================ the supplier puts it right; the importer sends them on
  await docOnLink("Veterinary certificate", async () => {
    await sp.fill("#e-number", "GACC-VC-26-33012-R");
    await fillIf([["#e-issuingBody", "General Administration of Customs of China"], ["#e-validUntil", day(30)], ["#e-verifyRef", "GACC-VC-26-33012-R"], ["#e-produced", day(-2)], ["#e-date", day(0)], ["#c-packages", "2000"], ["#c-net", "20000"], ["#c-batches", "HYS-B-2610-07"]]);
  });
  const right = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "VET")?.state === "checked");
  ok(right?.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "VET")?.state === "checked", "the certificate put right passes Sila's checks");
  await release(col, PW.colleague, fileId, [/^Customs/]);
  await until(col, (st) => !st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held));

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
