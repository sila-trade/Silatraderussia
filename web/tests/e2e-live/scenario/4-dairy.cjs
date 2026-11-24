// Stage 4, food from a EAEU country by road: Rospotrebnadzor's circular puts a precautionary measure on processed cheese from the UAE
// (every consignment sampled), which Sila's reviewer records. Kolos's coordinator opens a file for UHT milk and processed cheese from Al Ain,
// paid in advance, trucked by an overland carrier through the Pogranichny border, and corrects the goods' description.
// The CT-1 certificate of origin, issued by the producer's chamber, makes the goods duty-free; the producer is asked for nothing. The
// supplier sends its documents (the health certificate covering both batches), the carrier its CMR; Rospotrebnadzor's sampling,
// its own step at the border, stops nothing on the importer's file; the border post's head sees the file; the licensed
// broker approves the declaration without duty, Sila's last step, files it, and records Rospotrebnadzor's lab release from its
// notice. Rospotrebnadzor's next circular lifts the measure once the alert is closed, and Sila's reviewer records it.
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("dairy", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen } = k;
  const F = flows(k);
  const f = { ...C.DAIRY };
  for (const l of f.lines) { l.produced = day(l.producedDays); l.expires = day(l.expiresDays); }
  f.invoiceNo = "RDI/EX/2026/1187"; f.marks = "KOLOS RUSSIA";
  const D = { inv: day(-1), etd: day(0), eta: day(2) };

  const col = await k.as(C.KOLOS.colleague.email, /\/trade\//);
  const imp = await k.as(C.KOLOS.personEmail, /\/trade\//);
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const clerk = await k.as(C.BROKER.clerk.email, /\/broker\//);
  const border = await k.as(C.CUSTOMS.borderHead.email, /\/customs\//);
  const adm = k.admin;

  // ---------------------------------------------------------------- Rospotrebnadzor's precautionary measure, from a EAEU rapid alert
  // Rospotrebnadzor publishes its circular; Sila's reviewer records it with the circular's number (a measure comes onto Sila only
  // from the body's circular), and Rospotrebnadzor's desk shows it
  const circular = async (title, fill) => {
    await go(adm, "/admin/rules/", 1800);
    await adm.getByRole("tab", { name: /^Sources/ }).click().catch(() => adm.getByRole("button", { name: /^Sources/ }).click());
    await adm.waitForTimeout(800);
    await adm.getByRole("button", { name: "Check a circular" }).click(); await adm.waitForTimeout(300);
    await adm.fill("#circ-text", title);
    await adm.getByRole("button", { name: "Record a measure from it" }).click(); await adm.waitForTimeout(500);
    await fill();
    await adm.getByRole("dialog").getByRole("button", { name: "Record it" }).click(); await adm.waitForTimeout(1500);
  };
  await circular("Rospotrebnadzor Circular RPN-PM-26-044: every consignment of processed cheese (HS 0406) from the United Arab Emirates sampled, EAEU rapid alert 2026/118, Listeria monocytogenes", async () => {
    const pafnOrg = Object.values((await k.state(adm)).orgs).find((o) => o.kind === "agency" && o.short?.en === "Rospotrebnadzor");
    await adm.selectOption("#ban-body", pafnOrg.id);
    await adm.fill("#ban-ref", "RPN-PM-26-044");
    await adm.locator("label").filter({ hasText: "Every consignment sampled" }).click();
    await adm.fill("#ban-product", "Processed cheese"); await adm.fill("#ban-product-ru", "Плавленый сыр");
    await adm.fill("#ban-hazard", "Listeria monocytogenes: EAEU rapid alert 2026/118"); await adm.fill("#ban-hazard-ru", "Listeria monocytogenes: оперативное оповещение ЕАЭС 2026/118");
    await adm.fill("#ban-hs", "0406");
  });
  const measured = await until(adm, (st) => (st.measures ?? []).some((m) => m.ref === "RPN-PM-26-044"));
  ok((measured.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && !m.lifted && m.action === "test" && m.circular), "Sila records Rospotrebnadzor's circular on processed cheese: every consignment sampled");

  // ---------------------------------------------------------------- the file, and a correction to its details
  // the order starts as the milk alone; the cheese is added once the supplier confirms it
  const o = await F.openFile(col, f, { codes: [f.lines[0].hs], payment: /^Advance payment/, mode: /^(Land|Road)/, post: "pogranichny", etd: D.etd, eta: D.eta, incoterm: "DAP", tag: "dairy" });
  const id = o.id; ctx.dairy = { id, sup: o.sup?.id, fwd: o.fwd?.id, supTok: o.supTok, fwdTok: o.fwdTok };
  ok(o.s?.mode === "land" && o.s?.post === "pogranichny" && o.s?.payment === "advance", `${C.KOLOS.colleague.name} opens ${id}: dairy from Al Ain by road through Pogranichny, paid in advance`);
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  await col.getByRole("button", { name: "Correct the details" }).click(); await col.waitForTimeout(400);
  await k.pickGoods(col, [f.lines[1].hs]);
  await col.getByRole("button", { name: "Save the corrections" }).click(); await col.waitForTimeout(1200);
  const corrected = await until(col, (st) => F.fileOf(st, id)?.lines?.length === 2);
  const cs = F.fileOf(corrected, id);
  ok(cs?.lines?.map((l) => l.hs).join() === f.lines.map((l) => l.hs).join() && /and processed cheese/i.test(cs?.goods?.en ?? "") && cs.events.some((e) => /^Details corrected: goods/.test(e.action.en)),
    `the coordinator adds the cheese to the goods from the EAEU tariff (${cs?.goods?.en}); everyone on the file is told`);
  // the forwarder hasn't sent its CMR yet; the coordinator would remind it a day on (asked today, so not yet)
  await go(col, `/trade/shipment/?id=${id}#documents`, 2000);
  ok(/Asked today/.test(await main(col)) || !(await col.getByRole("button", { name: "Remind" }).count()), "a party asked today isn't reminded the same day");

  // ---------------------------------------------------------------- paid in advance: the proforma, the importer's transfer, the seller's confirmation
  const sp = await k.page("rawdah"); sp.link = o.supTok;
  await F.onLink(sp, o.supTok, "Proforma invoice", await k.pdf("dairy-proforma.pdf", { ...C.invoice(f, { number: "RDI/PI/2026/1187", date: day(-5), payment: "100% in advance by transfer before dispatch" }), title: "Proforma invoice" }),
    async (p) => { await F.invoiceFields(f, "RDI/PI/2026/1187", day(-5), "AED")(p); for (const [sel, v] of [["#e-payBank", f.supplier.bank.name], ["#e-payBic", f.supplier.bank.bic], ["#e-payAccount", f.supplier.bank.account]]) if (await p.locator(sel).count()) await p.fill(sel, v); }, f.supplier.contact);
  await F.onFile(imp, "/trade/shipment/", id, "Bank transfer confirmation", await k.pdf("dairy-mt103.pdf", C.certificate(null, { title: "MT103 single customer credit transfer", number: "NBK-MT103-26-77120", date: day(-1), issuer: "Russia commercial bank (ordering)", text: `Ordering customer ${C.KOLOS.name}; beneficiary ${f.supplier.name}, ${f.supplier.bank.account}; AED ${C.total(f.lines)}.` })),
    async (p) => { for (const [sel, v] of [["#e-number", "NBK-MT103-26-77120"], ["#e-date", day(-1)], ["#e-total", String(C.total(f.lines))]]) if (await p.locator(sel).count()) await p.fill(sel, v); if (await p.locator("#e-currency").count()) await p.selectOption("#e-currency", "AED"); }, "the importer");
  await go(sp, `/request/?t=${o.supTok}`, 1800);
  const arrived = sp.getByRole("button", { name: /^Confirm the payment arrived$/ });
  if (await arrived.count()) {
    await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: /^Confirm$/ }).click(); await sp.waitForTimeout(1200);
    const paid = await until(col, (st) => !!F.fileOf(st, id)?.advanceReceived);
    ok(!!F.fileOf(paid, id)?.advanceReceived, "the producer confirms the importer's transfer arrived: it is asked for its shipping documents now");
  } else ok(false, `the producer has no payment to confirm: ${await seen(sp, 30)}`);
  // DAP: the producer books the truck, and names its carrier from the CMR's row now it is asked for it
  const { fwdTok } = await F.supplierForwarder(col, id, f, o.supTok);
  ctx.dairy.fwdTok = fwdTok;

  // ---------------------------------------------------------------- the producer's documents and the carrier's CMR
  await F.onLink(sp, o.supTok, "Commercial invoice", await k.pdf("dairy-invoice.pdf", C.invoice(f, { number: f.invoiceNo, date: D.inv, payment: "Paid in advance by transfer, 3 October" })), F.invoiceFields(f, f.invoiceNo, D.inv, "AED"), f.supplier.contact);
  await F.onLink(sp, o.supTok, "Packing list", await k.pdf("dairy-packing.pdf", C.packing(f, { number: "RDI/PL/2026/1187", date: D.inv })), F.packingFields(f, "RDI/PL/2026/1187", D.inv), f.supplier.contact);
  await F.onLink(sp, o.supTok, "Certificate of origin", await k.pdf("dairy-origin.pdf", C.origin(f, { number: "ADCCI-EAEU-26-118870", date: D.inv, chamber: "Abu Dhabi Chamber of Commerce and Industry", issuedIn: "United Arab Emirates", form: "general", chamberColor: "#20506b" })),
    async (p) => { await p.fill("#e-number", "ADCCI-EAEU-26-118870"); if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", "Abu Dhabi Chamber of Commerce and Industry"); await p.selectOption("#e-form", "general"); await p.selectOption("#e-issuedIn", "AE"); await p.getByText("as the producer", { exact: false }).click(); await F.originLines(f)(p); }, f.supplier.contact);
  const hc = C.certificate(f, { title: "Health certificate for food exports", number: "ADAFSA-HC-26-55318", date: D.inv, issuer: "Abu Dhabi Agriculture and Food Safety Authority", issuerColor: "#2b5d34",
    lines: ["Food Safety Sector, Al Ain"], text: `The dairy products listed, batches ${f.lines.map((l) => l.batch).join(" and ")}, were produced in an approved establishment (ADAFSA-EST-0418), stored and transported under hygienic conditions, and are fit for human consumption. Verify with code ADAFSA-55318-QK.`, extra: [["Latest production", f.lines[0].produced]] });
  await F.onLink(sp, o.supTok, "Health certificate", await k.pdf("dairy-health.pdf", hc), async (p) => {
    await F.certFields("ADAFSA-HC-26-55318", "Abu Dhabi Agriculture and Food Safety Authority", day(90), D.inv)(p);
    if (await p.locator("#e-verifyRef").count()) await p.fill("#e-verifyRef", "ADAFSA-55318-QK");
    if (await p.locator("#e-produced").count()) await p.fill("#e-produced", f.lines[0].produced);
    if (await p.locator("#c-batches").count()) await p.fill("#c-batches", f.lines.map((l) => l.batch).join(", "));
    if (await p.locator("#c-packages").count()) await p.fill("#c-packages", "2200");
  }, f.supplier.contact);
  const fw = await k.page("overland"); fw.link = fwdTok;
  const cmr = C.certificate(null, { title: "CMR international consignment note", number: f.cmr, date: D.etd, issuer: f.forwarder.name, issuerColor: f.forwarder.color, lines: f.forwarder.addr,
    text: `Sender: ${f.supplier.name}, Al Ain. Consignee: ${C.KOLOS.name}, Russia. Place of taking over: Al Ain. Place of delivery: Pogranichny border, Russia, in transit through Saudi Arabia (Batha, Al Khafji). Refrigerated truck ${f.truck}, 4 °C. 2,200 cases, 26,120 kg gross.` });
  await F.onLink(fw, fwdTok, "CMR", await k.pdf("dairy-cmr.pdf", cmr), async (p) => {
    await p.fill("#e-number", f.cmr); if (await p.locator("#e-plate").count()) await p.fill("#e-plate", f.truck);
    if (await p.locator("#e-date").count()) await p.fill("#e-date", D.etd);
    for (const [sel, v] of [["#e-packages", "2200"], ["#e-grossKg", "26120"]]) if (await p.locator(sel).count()) await p.fill(sel, v);
    if (await p.locator("#e-consignee").count()) await p.locator("#e-consignee").selectOption({ label: C.KOLOS.name }).catch(() => {});
  }, f.forwarder.contact);
  const sent = await until(col, (st) => ["INV", "PL", "COO", "HEALTH", "CMR"].every((t) => F.item(st, id, t)?.doc));
  ok(["INV", "PL", "COO", "HEALTH", "CMR"].every((t) => F.item(sent, id, t)?.state === "checked"), `the producer's documents and the CMR are in (${["INV", "PL", "COO", "HEALTH", "CMR"].map((t) => `${t} ${F.item(sent, id, t)?.state}`).join(", ")})`);
  const s1 = F.fileOf(sent, id);
  ok(s1.checks.some((c) => /origin/i.test(c.label?.en ?? c.key) && c.state === "pass"), `the CIS free-trade origin is backed: ${s1.checks.filter((c) => /origin/i.test(c.label?.en ?? c.key)).map((c) => `${c.key} ${c.state}`).join(", ")}`);
  await F.release(col, id, [/^Customs/]);

  // ---------------------------------------------------------------- the measure on the importer's file
  const sig = F.item(await k.state(col), id, "SIG");
  ok(!sig || sig.state === "checked", `the importer's signature authentication comes from its company papers (${sig ? sig.state : "not asked per file"})`);
  await go(col, `/trade/shipment/?id=${id}`, 2200);
  await shot(col, "dairy-importer-measure");
  // sampling every consignment is Rospotrebnadzor's own step at the border, set aside with the agencies: nothing on the importer's
  // file waits on Rospotrebnadzor, and only a ban (a check before filing) would stop the goods
  ok(!/Rospotrebnadzor/.test(await main(col)) && !F.fileOf(await k.state(col), id)?.checks.some((c) => c.key === "measures" && c.state === "fail"), `Rospotrebnadzor's sampling measure stops nothing on the importer's file: it is the agency's step at the border (${await seen(col, 12)})`);

  // ---------------------------------------------------------------- the border post; the declaration before the truck arrives
  await go(border, "/customs/", 1800);
  await shot(border, "dairy-border-overview");
  await go(border, `/customs/pack/?id=${id}`, 2200);
  ok(/Long[- ]life milk/i.test(await main(border)), "the head of the Pogranichny border post sees the file before the truck arrives");
  await go(border, "/customs/arrivals/", 1800);
  const digest = border.getByRole("checkbox").first();
  if (await digest.count()) {
    if (!(await digest.isChecked())) await digest.check();
    const dg = await until(border, (st) => Object.values(st.people).some((p) => p.name.en === C.CUSTOMS.borderHead.name && p.digest));
    ok(Object.values(dg.people).some((p) => p.name.en === C.CUSTOMS.borderHead.name && p.digest), "the head turns on the shift-start e-mail of the post's arrivals");
  } else ok(false, `no shift-start e-mail switch on the arrivals: ${await seen(border, 20)}`);
  await shot(border, "dairy-border-arrivals");
  const ready = await until(brk, (st) => F.fileOf(st, id)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(F.fileOf(ready, id)?.checklist.every((i) => i.state === "checked") && !F.item(ready, id, "FOOD"), `every document is in; Rospotrebnadzor's release isn't on the file, Rospotrebnadzor gives it in its own system (${F.fileOf(ready, id)?.checklist.filter((i) => i.state !== "checked").map((i) => i.type).join(", ") || "all in"})`);
  // approved before the truck reaches the border: the broker files it in the customs system, its number the pre-clearance
  // reference the land post looks up (preliminary information, ТК ЕАЭС ст. 11; Решение Коллегии ЕЭК № 56)
  const { est } = await F.declare(clerk, brk, id);
  ok(/^none|RUB.0\.00/.test(est ?? ""), `Sila's duty estimate: none, CIS free-trade origin backed by the producer's certificate (${est})`);
  await go(col, `/trade/shipment/?id=${id}`, 1800);
  ok(/Mark the goods released once customs releases them/.test(await main(col)), `${id} is declared: its one step left is the importer marking the goods released`);
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  await shot(col, "dairy-done");
  // filed in the customs system with its number: Sila's part of the file ends there (docs/build/MVP-PLAN.md §1)
  await k.filed(brk, id, "10216170/111026/0001188", imp);

  // ---------------------------------------------------------------- the alert closes: Rospotrebnadzor's next circular lifts the measure
  await go(adm, "/admin/rules/", 1800);
  await adm.getByRole("tab", { name: /^Sources/ }).click().catch(() => adm.getByRole("button", { name: /^Sources/ }).click());
  await adm.waitForTimeout(800);
  const row = adm.locator("li").filter({ hasText: "RPN-PM-26-044" });
  if (await row.count()) {
    // the lift is recorded from Rospotrebnadzor's circular that lifts it, by its number
    await row.getByRole("button", { name: "The body lifted it" }).click(); await adm.waitForTimeout(500);
    await adm.fill("#lift-ref", "RPN-PM-26-051");
    await adm.getByRole("button", { name: "Record the lift" }).click(); await adm.waitForTimeout(1200);
    const lifted = await until(adm, (st) => (st.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && m.lifted));
    ok((lifted.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && m.lifted?.circular?.ref === "RPN-PM-26-051"), "Sila records Rospotrebnadzor's circular lifting the measure once the alert is closed, by its number");
  } else ok(false, `Sila's reviewer has no measure RPN-PM-26-044 to lift: ${await seen(adm)}`);
  void imp;
});
