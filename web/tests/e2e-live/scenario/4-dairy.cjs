// Stage 4, food by road: Rospotrebnadzor's circular puts a precautionary measure on processed cheese from Türkiye (every
// consignment sampled), which Sila's reviewer records. Kolos's coordinator opens a file for UHT milk and processed cheese from
// Lüleburgaz, paid in advance, trucked by an overland carrier through Georgia to the Verkhny Lars road crossing, and corrects
// the goods' description. The invoice states the goods' Turkish origin, so no certificate of origin is asked (no tariff
// preference is claimed). The supplier sends its documents (the health certificate covering both batches), the carrier its
// CMR; Rospotrebnadzor's sampling, its own step at the border, stops nothing on the importer's file; the border post's head
// sees the file; the broker's authorised signatory approves the declaration with the tariff's duty, Sila's last step, files
// it, and records Rospotrebnadzor's lab release from its notice. Rospotrebnadzor's next circular lifts the measure once the
// alert is closed, and Sila's reviewer records it.
const { T, K } = require("../ru.cjs");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("dairy", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen } = k;
  const F = flows(k);
  const f = { ...C.DAIRY };
  for (const l of f.lines) { l.produced = day(l.producedDays); l.expires = day(l.expiresDays); }
  f.invoiceNo = "TSU/EX/2026/1187"; f.marks = "KOLOS RUSSIA";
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
    await adm.getByRole("tab", { name: T(/^Sources/) }).click().catch(() => adm.getByRole("button", { name: T(/^Sources/) }).click());
    await adm.waitForTimeout(800);
    await adm.getByRole("button", { name: T("Check a circular") }).click(); await adm.waitForTimeout(300);
    await adm.fill("#circ-text", title);
    await adm.getByRole("button", { name: T("Record a measure from it") }).click(); await adm.waitForTimeout(500);
    await fill();
    await adm.getByRole("dialog").getByRole("button", { name: T("Record it") }).click(); await adm.waitForTimeout(1500);
  };
  await circular("Rospotrebnadzor Circular RPN-PM-26-044: every consignment of processed cheese (HS 0406) from Türkiye sampled, EAEU rapid alert 2026/118, Listeria monocytogenes", async () => {
    const pafnOrg = Object.values((await k.state(adm)).orgs).find((o) => o.kind === "agency" && o.short?.en === "Rospotrebnadzor");
    await adm.selectOption("#ban-body", pafnOrg.id);
    await adm.fill("#ban-ref", "RPN-PM-26-044");
    await adm.locator("label").filter({ hasText: T("Every consignment sampled") }).click();
    await adm.fill("#ban-product", "Processed cheese"); await adm.fill("#ban-product-ru", "Плавленый сыр");
    await adm.fill("#ban-hazard", "Listeria monocytogenes: EAEU rapid alert 2026/118"); await adm.fill("#ban-hazard-ru", "Listeria monocytogenes: оперативное оповещение ЕАЭС 2026/118");
    await adm.fill("#ban-hs", "0406");
  });
  const measured = await until(adm, (st) => (st.measures ?? []).some((m) => m.ref === "RPN-PM-26-044"));
  ok((measured.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && !m.lifted && m.action === "test" && m.circular), "Sila records Rospotrebnadzor's circular on processed cheese: every consignment sampled");

  // ---------------------------------------------------------------- the file, and a correction to its details
  // the order starts as the milk alone; the cheese is added once the supplier confirms it
  const o = await F.openFile(col, f, { codes: [f.lines[0].hs], payment: /^Advance payment/, mode: /^(Land|Road)/, post: "verkhny_lars", etd: D.etd, eta: D.eta, incoterm: "DAP", tag: "dairy" });
  const id = o.id; ctx.dairy = { id, sup: o.sup?.id, fwd: o.fwd?.id, supTok: o.supTok, fwdTok: o.fwdTok };
  ok(o.s?.mode === "land" && o.s?.post === "verkhny_lars" && o.s?.payment === "advance", `${C.KOLOS.colleague.name} opens ${id}: dairy from Lüleburgaz by road through Verkhny Lars, paid in advance`);
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  await col.getByRole("button", { name: T("Correct the details") }).click(); await col.waitForTimeout(400);
  await k.pickGoods(col, [f.lines[1].hs]);
  await col.getByRole("button", { name: T("Save the corrections") }).click(); await col.waitForTimeout(1200);
  const corrected = await until(col, (st) => F.fileOf(st, id)?.lines?.length === 2);
  const cs = F.fileOf(corrected, id);
  ok(cs?.lines?.map((l) => l.hs).join() === f.lines.map((l) => l.hs).join() && /плавлен/i.test(cs?.goods?.ru ?? cs?.goods?.en ?? "") && cs.events.some((e) => /^Details corrected: goods/.test(e.action.en)),
    `the coordinator adds the cheese to the goods from the EAEU tariff (${cs?.goods?.ru ?? cs?.goods?.en}); everyone on the file is told`);
  // the forwarder hasn't sent its CMR yet; the coordinator would remind it a day on (asked today, so not yet)
  await go(col, `/trade/shipment/?id=${id}#documents`, 2000);
  ok(T(/Asked today/).test(await main(col)) || !(await col.getByRole("button", { name: T("Remind") }).count()), "a party asked today isn't reminded the same day");

  // ---------------------------------------------------------------- paid in advance: the proforma, the importer's transfer, the seller's confirmation
  const sp = await k.page("trakya"); sp.link = o.supTok;
  await F.onLink(sp, o.supTok, "Proforma invoice", await k.pdf("dairy-proforma.pdf", { ...C.invoice(f, { number: "TSU/PI/2026/1187", date: day(-5), payment: "100% in advance by transfer before dispatch" }), title: "Proforma invoice" }),
    async (p) => { await F.invoiceFields(f, "TSU/PI/2026/1187", day(-5), "RUB")(p); for (const [sel, v] of [["#e-payBank", f.supplier.bank.name], ["#e-payBic", f.supplier.bank.bic], ["#e-payAccount", f.supplier.bank.account]]) if (await p.locator(sel).count()) await p.fill(sel, v); }, f.supplier.contact);
  await F.onFile(imp, "/trade/shipment/", id, "Bank transfer confirmation", await k.pdf("dairy-mt103.pdf", C.certificate(null, { title: "MT103 single customer credit transfer", number: "KFB-MT103-26-77120", date: day(-1), issuer: "Банк ВТБ (ordering)", text: `Ordering customer ${C.KOLOS.name}; beneficiary ${f.supplier.name}, ${f.supplier.bank.account}; EUR ${C.total(f.lines)}.` })),
    async (p) => { for (const [sel, v] of [["#e-number", "KFB-MT103-26-77120"], ["#e-date", day(-1)], ["#e-total", String(C.total(f.lines))]]) if (await p.locator(sel).count()) await p.fill(sel, v); if (await p.locator("#e-currency").count()) await p.selectOption("#e-currency", "RUB"); }, "the importer");
  await go(sp, `/request/?t=${o.supTok}`, 1800);
  const arrived = sp.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
  if (await arrived.count()) {
    await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await sp.waitForTimeout(1200);
    const paid = await until(col, (st) => !!F.fileOf(st, id)?.advanceReceived);
    ok(!!F.fileOf(paid, id)?.advanceReceived, "the producer confirms the importer's transfer arrived: it is asked for its shipping documents now");
  } else ok(false, `the producer has no payment to confirm: ${await seen(sp, 30)}`);
  // DAP: the producer books the truck, and names its carrier from the CMR's row now it is asked for it
  const { fwdTok } = await F.supplierForwarder(col, id, f, o.supTok);
  ctx.dairy.fwdTok = fwdTok;

  // ---------------------------------------------------------------- the producer's documents and the carrier's CMR
  await F.onLink(sp, o.supTok, "Commercial invoice", await k.pdf("dairy-invoice.pdf", C.invoice(f, { number: f.invoiceNo, date: D.inv, payment: "Paid in advance by transfer, 3 October" })), F.invoiceFields(f, f.invoiceNo, D.inv, "RUB"), f.supplier.contact);
  await F.onLink(sp, o.supTok, "Packing list", await k.pdf("dairy-packing.pdf", C.packing(f, { number: "TSU/PL/2026/1187", date: D.inv })), F.packingFields(f, "TSU/PL/2026/1187", D.inv), f.supplier.contact);
  const hc = C.certificate(f, { title: "Veterinary certificate for milk and dairy products", number: "TOB-HC-26-55318", date: D.inv, issuer: "Ministry of Agriculture and Forestry of Türkiye", issuerColor: "#2b5d34",
    lines: ["Kırklareli Provincial Directorate of Agriculture and Forestry"], text: `The dairy products listed, batches ${f.lines.map((l) => l.batch).join(" and ")}, were produced in an approved establishment (TR-39-K-0418), stored and transported under hygienic conditions, and are fit for human consumption. Verify with code TOB-55318-QK.`, extra: [["Latest production", f.lines[0].produced]] });
  // (dairy is under veterinary control, Решение КТС № 317: the exporting country's veterinary certificate)
  await F.onLink(sp, o.supTok, "Veterinary certificate", await k.pdf("dairy-health.pdf", hc), async (p) => {
    await F.certFields("TOB-HC-26-55318", "Ministry of Agriculture and Forestry of Türkiye", day(90), D.inv)(p);
    if (await p.locator("#e-verifyRef").count()) await p.fill("#e-verifyRef", "TOB-55318-QK");
    if (await p.locator("#e-produced").count()) await p.fill("#e-produced", f.lines[0].produced);
    if (await p.locator("#e-establishment").count()) await p.fill("#e-establishment", "TR-39-K-0418");
    if (await p.locator("#c-batches").count()) await p.fill("#c-batches", f.lines.map((l) => l.batch).join(", "));
    if (await p.locator("#c-packages").count()) await p.fill("#c-packages", "2200");
  }, f.supplier.contact);
  const fw = await k.page("overland"); fw.link = fwdTok;
  const cmr = C.certificate(null, { title: "CMR international consignment note", number: f.cmr, date: D.etd, issuer: f.forwarder.name, issuerColor: f.forwarder.color, lines: f.forwarder.addr,
    text: `Sender: ${f.supplier.name}, Lüleburgaz. Consignee: ${C.KOLOS.name}, Russia. Place of taking over: Lüleburgaz. Place of delivery: Verkhny Lars road crossing, Russia, in transit through Georgia (Sarpi, Kazbegi). Refrigerated truck ${f.truck}, 4 °C. 2,200 cases, 26,120 kg gross.` });
  await F.onLink(fw, fwdTok, "Road consignment note (CMR)", await k.pdf("dairy-cmr.pdf", cmr), async (p) => {
    await p.fill("#e-number", f.cmr); if (await p.locator("#e-plate").count()) await p.fill("#e-plate", f.truck);
    if (await p.locator("#e-date").count()) await p.fill("#e-date", D.etd);
    for (const [sel, v] of [["#e-packages", "2200"], ["#e-grossKg", "26120"]]) if (await p.locator(sel).count()) await p.fill(sel, v);
    if (await p.locator("#e-consignee").count()) await p.locator("#e-consignee").selectOption({ label: C.KOLOS.name }).catch(() => {});
  }, f.forwarder.contact);
  const sent = await until(col, (st) => ["INV", "PL", "VET", "CMR"].every((t) => F.item(st, id, t)?.doc));
  ok(["INV", "PL", "VET", "CMR"].every((t) => F.item(sent, id, t)?.state === "checked"), `the producer's documents and the CMR are in (${["INV", "PL", "VET", "CMR"].map((t) => `${t} ${F.item(sent, id, t)?.state}`).join(", ")})`);
  // the original veterinary certificate goes with the truck (Решение КТС № 317: each consignment travels with the
  // exporting country's certificate, shown at the border post): the producer records it sent with the truck
  await go(sp, `/request/?t=${o.supTok}`, 1800);
  const sendOrig = sp.getByRole("button", { name: /Отметить отправку|Record sending them/ });
  if (await sendOrig.count()) {
    if (await sp.locator("#orig-ref").count()) await sp.fill("#orig-ref", f.cmr);
    await sendOrig.first().click(); await sp.waitForTimeout(800);
    const orig = await until(col, (st) => !!F.fileOf(st, id)?.originalsSent || !!Object.keys(F.fileOf(st, id)?.originalsSentBy ?? {}).length);
    const fo = F.fileOf(orig, id);
    ok(!!fo?.originalsSent || !!Object.keys(fo?.originalsSentBy ?? {}).length, "the producer records the original veterinary certificate sent with the truck; the importer and its broker are told");
  } else ok(false, `the producer's link offers no way to record the originals sent: ${await seen(sp)}`);
  const s1 = F.fileOf(sent, id);
  ok(!F.item(sent, id, "COO") && s1.lines?.every((l) => l.origin === "TR"), `the invoice states the goods' Turkish origin: no certificate of origin is asked, no preference claimed (${s1.lines?.map((l) => l.origin).join(", ")})`);
  await F.release(col, id, [/^Customs/]);

  // ---------------------------------------------------------------- the measure on the importer's file
  const sig = F.item(await k.state(col), id, "SIG");
  ok(!sig || sig.state === "checked", `the importer's signature authentication comes from its company papers (${sig ? sig.state : "not asked per file"})`);
  await go(col, `/trade/shipment/?id=${id}`, 2200);
  await shot(col, "dairy-importer-measure");
  // sampling every consignment is Rospotrebnadzor's own step at the border, set aside with the agencies: nothing on the importer's
  // file waits on Rospotrebnadzor, and only a ban (a check before filing) would stop the goods
  ok(!T(/Rospotrebnadzor/).test(await main(col)) && !F.fileOf(await k.state(col), id)?.checks.some((c) => c.key === "measures" && c.state === "fail"), `Rospotrebnadzor's sampling measure stops nothing on the importer's file: it is the agency's step at the border (${await seen(col, 12)})`);

  // ---------------------------------------------------------------- the border post; the declaration before the truck arrives
  await go(border, "/customs/", 1800);
  await shot(border, "dairy-border-overview");
  await go(border, `/customs/pack/?id=${id}`, 2200);
  ok(T(/Молоко/).test(await main(border)), "the head of the Verkhny Lars road crossing customs post sees the file before the truck arrives");
  await go(border, "/customs/arrivals/", 1800);
  const digest = border.getByRole("checkbox").first();
  if (await digest.count()) {
    if (!(await digest.isChecked())) await digest.check();
    const dg = await until(border, (st) => Object.values(st.people).some((p) => [p.name.en, p.name.ru].includes(C.CUSTOMS.borderHead.name) && p.digest));
    ok(Object.values(dg.people).some((p) => [p.name.en, p.name.ru].includes(C.CUSTOMS.borderHead.name) && p.digest), "the head turns on the shift-start e-mail of the post's arrivals");
  } else ok(false, `no shift-start e-mail switch on the arrivals: ${await seen(border, 20)}`);
  await shot(border, "dairy-border-arrivals");
  const ready = await until(brk, (st) => F.fileOf(st, id)?.checklist.every((i) => i.state === "checked"), 20000);
  ok(F.fileOf(ready, id)?.checklist.every((i) => i.state === "checked") && !F.item(ready, id, "FOOD"), `every document is in; Rospotrebnadzor's release isn't on the file, Rospotrebnadzor gives it in its own system (${F.fileOf(ready, id)?.checklist.filter((i) => i.state !== "checked").map((i) => i.type).join(", ") || "all in"})`);
  // approved before the truck reaches the border: the broker files it in the customs system, its number the pre-clearance
  // reference the land post looks up (preliminary information, ТК ЕАЭС ст. 11; Решение Коллегии ЕЭК № 56)
  const { est, rub } = await F.declare(clerk, brk, id);
  ok(rub > 0, `Sila's duty estimate: the tariff's duty on goods of Turkish origin (${est})`);
  // filed in the customs system with its number before the truck reaches the post: Sila's part of the file ends there
  // (docs/build/MVP-PLAN.md §1), but for the release, which customs gives once the goods have arrived (the owner, 6 November)
  await k.filed(brk, id, "10228020/DDMMYY/0001188");
  await go(col, `/trade/shipment/?id=${id}`, 1800);
  ok(T(/Once they have and customs releases them, mark it/).test(await main(col)) && !(await col.getByRole("button", { name: T(/^Mark as released$/) }).count()),
    `${id} is declared before the truck arrives: the importer is told it marks the release once the goods are in and customs releases them, and isn't offered it yet`);
  await shot(col, "dairy-declared");
  // the truck reaches Verkhny Lars: the importer moves the arrival to the day (the run's day, as the packs do: scripts/packs/README.md)
  await col.getByRole("button", { name: T(/^Change dates$/) }).first().click(); await col.waitForTimeout(300);
  const dates = col.getByRole("dialog");
  await dates.locator("input[data-day]").nth(1).fill(day(0).slice(0, 10));
  await dates.getByRole("button", { name: T(/^Save the new dates$/) }).click(); await col.waitForTimeout(1200);
  await go(col, `/trade/shipment/?id=${id}`, 1800);
  const rel = col.getByRole("button", { name: T(/^Mark as released$/) });
  ok(await rel.count() > 0, "the truck is in: the importer's step is to mark the goods released once customs releases them");
  if (await rel.count()) {
    await rel.first().click(); await col.waitForTimeout(600);
    const dlg = col.getByRole("dialog");
    ok(T(/Only once customs has released the goods/).test(await dlg.innerText().catch(() => "")), "marking it released asks to confirm, with the day customs released them");
    await dlg.locator("#rel-ref").fill("REL-10228020-0001188");
    await dlg.getByRole("button", { name: T(/^Mark as released$/) }).click(); await col.waitForTimeout(1200);
  }
  const done = await until(col, (st) => !!F.fileOf(st, id)?.declaration.release);
  ok(!!F.fileOf(done, id)?.declaration.release, "the importer marks its goods released by customs: the file closes on it");
  await shot(col, "dairy-done");

  // ---------------------------------------------------------------- the alert closes: Rospotrebnadzor's next circular lifts the measure
  await go(adm, "/admin/rules/", 1800);
  await adm.getByRole("tab", { name: T(/^Sources/) }).click().catch(() => adm.getByRole("button", { name: T(/^Sources/) }).click());
  await adm.waitForTimeout(800);
  const row = adm.locator("li").filter({ hasText: T("RPN-PM-26-044") });
  if (await row.count()) {
    // the lift is recorded from Rospotrebnadzor's circular that lifts it, by its number
    await row.getByRole("button", { name: T("The body lifted it") }).click(); await adm.waitForTimeout(500);
    await adm.fill("#lift-ref", "RPN-PM-26-051");
    await adm.getByRole("button", { name: T("Record the lift") }).click(); await adm.waitForTimeout(1200);
    const lifted = await until(adm, (st) => (st.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && m.lifted));
    ok((lifted.measures ?? []).some((m) => m.ref === "RPN-PM-26-044" && m.lifted?.circular?.ref === "RPN-PM-26-051"), "Sila records Rospotrebnadzor's circular lifting the measure once the alert is closed, by its number");
  } else ok(false, `Sila's reviewer has no measure RPN-PM-26-044 to lift: ${await seen(adm)}`);
  void imp;
});
