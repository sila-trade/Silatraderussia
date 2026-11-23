// Every kind of party, one import by road from a EAEU country, from an empty database: steel office furniture from
// Saudi Arabia by truck through the Pogranichny border, paid in advance. The supplier's CT-1 certificate of origin makes
// it duty-free; the forwarder sends the CMR consignment note; the licensed broker approves the declaration, Sila's last
// step, and customs at the border sees it. BASE=http://localhost:8080 node tests/e2e-live/everyone-road.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release } = t;
  const { adm, brk, clerk, imp, col, desk, brokerOrg } = await parties(t);

  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: /A new supplier/ }).click();
  await col.fill("#new-name", "Al-Jazeera Steel Furniture Factory"); await col.fill("#new-email", "sales@jazeerasteel.example"); await col.selectOption("#new-country", "SA");
  // a EAEU supplier's country isn't assumed to be the origin (that origin is a duty-free claim): the importer states it
  await col.selectOption("#origin", "SA");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["940310100000"]); // metal office desks
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^(Land|Road)/ }).click();
  await col.getByRole("button", { name: /^DAP|^EXW|^FCA/ }).first().click().catch(() => {});
  await col.getByRole("button", { name: /^Advance payment/ }).click();
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  // by road the importer names the border post the trucks cross at
  await col.selectOption("#post", "pogranichny");
  await col.selectOption("#forwarder", "__new");
  await col.fill("#fwd-name", "Dammam Overland Transport"); await col.fill("#fwd-email", "ops@dammamoverland.example"); await col.selectOption("#fwd-country", "SA");
  await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: /^Open the file/ }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(0), day(0));
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.filter((r) => r.shipment === fileId).length >= 2);
  const s0 = opened.shipments.find((x) => x.id === fileId);
  ok(s0?.mode === "land" && s0?.payment === "advance", `the colleague opens the file (${fileId}): by road from Saudi Arabia, paid in advance (${s0?.mode}, ${s0?.post})`);
  ok(s0.post === "pogranichny" && s0.checklist.some((i) => i.type === "CMR") && !s0.checklist.some((i) => i.type === "PRE"), "by road: the Pogranichny border post and a CMR consignment note (the broker's pre-clearance is made in the customs system)");
  const orgNamed = (n) => Object.values(opened.orgs).find((o) => o.name.en.startsWith(n));
  const sup = orgNamed("Al-Jazeera Steel"), fwd = orgNamed("Dammam Overland");
  const tok = (org) => opened.requests.find((r) => r.shipment === fileId && r.to === org?.id)?.token;

  // a duty-free CIS free-trade origin rests on the certificate of origin its chamber vouches for: the supplier, the producer, isn't
  // asked to verify its company for it (only an eBL passing through it would)
  const sp = await page("supplier"); sp.link = tok(sup);
  await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(/Proforma invoice/.test(await main(sp)) && !(await sp.getByRole("button", { name: "Give the details" }).count()), "the supplier's link asks for its proforma invoice first, not its company's details");

  // paid in advance, in the trade's order: the proforma, the importer's transfer through its bank, the seller's
  // confirmation the money arrived; then the shipping documents
  await t.proformaOnLink(sp, tok(sup), "Faisal Al-Qahtani", { number: "JSF-PI-26-0814", currency: "SAR", desc: "Steel office desks, 160 x 80 cm", hs: "940310100000", qty: 60, unitPrice: 640, origin: "SA", bank: "Saudi National Bank", bic: "NCBKSAJE" });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await col.waitForTimeout(1800);
  const mt103 = col.locator("li").filter({ hasText: "Bank transfer confirmation" }).getByRole("button", { name: /^(Submit|Upload)$/ });
  if (await mt103.count()) {
    await mt103.first().click(); await col.waitForTimeout(500);
    await col.locator("input[type=file]").first().setInputFiles(t.file("MT103.pdf")); await col.waitForTimeout(1500);
    for (const [sel, v] of [["#e-number", "SNB-MT103-26-0814"], ["#e-date", day(0)], ["#e-total", "38400"]]) if (await col.locator(sel).count()) await col.fill(sel, v);
    if (await col.locator("#e-currency").count()) await col.selectOption("#e-currency", "SAR");
    ok(await send(col, PW.colleague, "the transfer confirmation"), "the importer pays through its bank and uploads the transfer confirmation (MT103), signed");
  } else ok(false, `the importer has no transfer confirmation to upload: ${(await main(col)).split("\n").slice(0, 30).join(" / ")}`);
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const arrived = sp.getByRole("button", { name: /^Confirm the payment arrived$/ });
  if (await arrived.count()) { await arrived.click(); await sp.waitForTimeout(300); await sp.locator("#payment").getByRole("button", { name: /^Confirm$/ }).click(); await sp.waitForTimeout(1200); }
  const paid = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.advanceReceived);
  ok(!!paid.shipments.find((x) => x.id === fileId)?.advanceReceived, "the supplier confirms the payment arrived: it is asked for its shipping documents now");
  // the forwarder is asked now too, on its own link
  const fwdTok = paid.requests.find((r) => r.shipment === fileId && r.to === fwd?.id && r.state === "open")?.token ?? tok(fwd);

  // the supplier's documents: a CT-1 certificate of origin makes the goods duty-free
  const docOnLink = async (who, token, signer, name, fill) => {
    if (!(await openOnLink(who, token, name))) return ok(false, `the link has no ${name.toLowerCase()} to upload: ${(await who.locator("main li").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").slice(0, 80)).join(" | ")}`);
    await fill();
    return ok(await send(who, signer, name), `${name.toLowerCase()} sent, signed`);
  };
  // two invoices on one truck (decided 26 October): the supplier adds the second, with its packing list, on its link
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${tok(sup)}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  const more = sp.getByRole("button", { name: "Add an invoice" });
  if (await more.count()) { await more.click(); await sp.waitForTimeout(1200); }
  const two = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter((i) => i.part === 2).length === 2);
  ok(!!two, "the supplier adds a second invoice, with its packing list, on its link: the truck carries goods under two invoices");
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "Commercial invoice", async () => {
    await sp.fill("#e-number", "JSF-INV-26-0814"); await sp.fill("#e-date", day(0));
    // a Saudi supplier invoices in riyals, whatever currency the importer opened the file in
    await sp.locator("#e-currency").selectOption("SAR");
    await sp.fill("#l0-desc", "Steel office desks, 160 x 80 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940310100000"); await sp.fill("#l0-qty", "60"); await sp.fill("#l0-unitPrice", "640");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("SA");
    await t.certifyOrigin(sp);
  });
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "Packing list", async () => {
    await sp.fill("#e-number", "JSF-PL-26-0814"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Steel office desks, 160 x 80 cm");
    await sp.fill("#l0-packages", "60"); await sp.fill("#l0-netKg", "3300"); await sp.fill("#l0-grossKg", "3720");
  });
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "Certificate of origin", async () => {
    await sp.fill("#e-number", "SCC-EAEU-26-118870");
    if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "Asharqia Chamber");
    await sp.selectOption("#e-form", "general"); await sp.selectOption("#e-issuedIn", "SA");
    await sp.fill("#l0-desc", "Steel office desks, 160 x 80 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940310"); await sp.selectOption("#l0-origin", "SA");
    { const producer = sp.getByText("as the producer", { exact: false }); if (await producer.count()) await producer.first().click(); }
  });
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "Commercial invoice 2", async () => {
    await sp.fill("#e-number", "JSF-INV-26-0815"); await sp.fill("#e-date", day(0));
    await sp.locator("#e-currency").selectOption("SAR");
    await sp.fill("#l0-desc", "Steel office desks, 120 x 60 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940310100000"); await sp.fill("#l0-qty", "20"); await sp.fill("#l0-unitPrice", "480");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("SA");
    await t.certifyOrigin(sp);
  });
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "Packing list 2", async () => {
    await sp.fill("#e-number", "JSF-PL-26-0815"); await sp.fill("#e-date", day(0)); await sp.fill("#l0-desc", "Steel office desks, 120 x 60 cm");
    await sp.fill("#l0-packages", "20"); await sp.fill("#l0-netKg", "1100"); await sp.fill("#l0-grossKg", "1280");
  });
  // each invoice's own certificate of origin, from the producer's chamber
  await docOnLink(sp, tok(sup), "Faisal Al-Qahtani", "certificate of origin 2", async () => {
    await sp.fill("#e-number", "SCC-EAEU-26-118871");
    if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "Asharqia Chamber");
    await sp.selectOption("#e-form", "general"); await sp.selectOption("#e-issuedIn", "SA");
    await sp.fill("#l0-desc", "Steel office desks, 120 x 60 cm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940310"); await sp.selectOption("#l0-origin", "SA");
    { const producer = sp.getByText("as the producer", { exact: false }); if (await producer.count()) await producer.first().click(); }
  });
  // the forwarder's CMR consignment note, with the truck: both invoices' goods
  const fw = await page("forwarder"); fw.link = fwdTok;
  await docOnLink(fw, fwdTok, "Saeed Al-Dosari", "CMR", async () => {
    await fw.fill("#e-number", "DOT-CMR-26-55102"); if (await fw.locator("#e-plate").count()) await fw.fill("#e-plate", "KSA 4721 RBA");
    if (await fw.locator("#e-date").count()) await fw.fill("#e-date", day(0));
    if (await fw.locator("#l0-packages").count()) { await fw.fill("#l0-packages", "80"); await fw.fill("#l0-grossKg", "5000"); }
    if (await fw.locator("#e-packages").count()) { await fw.fill("#e-packages", "80"); await fw.fill("#e-grossKg", "5000"); }
    await fw.selectOption("#e-pod", "pogranichny"); await fw.selectOption("#e-consignee", s0.importer);
  });
  // terms that leave the transport to the buyer: the haulage to Russia is part of the customs value
  if ((await t.state(col)).shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.type === "FREIGHT")) {
    await t.freightOnLink(fw, fwdTok, "Saeed Al-Dosari", { number: "DOT-FI-26-55102", issuer: "Dammam Overland Transport", currency: "SAR", total: 2900 });
  }
  const sent = await until(col, (st) => { const x = st.shipments.find((y) => y.id === fileId); return ["INV", "PL", "COO", "CMR"].every((ty) => x?.checklist.find((i) => i.type === ty)?.state === "checked") && !!x?.checklist.filter((i) => i.part).every((i) => i.state === "checked"); });
  const s1 = sent.shipments.find((x) => x.id === fileId);
  {
    const c = (k) => s1?.checks.find((x) => x.key === k);
    ok(s1?.checklist.filter((i) => i.part === 2).length === 3 && s1?.checklist.filter((i) => i.part === 2).every((i) => i.state === "checked"), "the second invoice, its packing list and its certificate of origin are in and checked");
    ok(c("weights")?.state === "pass" && c("math")?.state === "pass", `the checks read both invoices together: weights ${c("weights")?.state} (${c("weights")?.detail.en}), sums ${c("math")?.state} (${c("math")?.detail.en})`);
  }
  ok(["INV", "PL", "COO", "CMR"].every((ty) => s1.checklist.find((i) => i.type === ty)?.state === "checked"), `the supplier's documents and the CMR are in and checked (${s1.checklist.map((i) => `${i.type} ${i.state}`).join(", ")})`);
  const invoice = sent.docs[s1.checklist.find((i) => i.type === "INV")?.doc];
  ok(invoice?.currency === "SAR" && invoice?.total === 38400, `the invoice is in riyals (${invoice?.currency} ${invoice?.total}), the file in ${s1.currency}`);

  // everything reaches the importer first: released to the broker and customs at Pogranichny, signed
  await release(col, PW.colleague, fileId, [/^Customs/]);
  const rel = await until(brk, (st) => !st.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held));
  ok(!rel.shipments.find((x) => x.id === fileId)?.checklist.some((i) => i.held), "the importer's colleague releases the documents to the broker and customs, signed");
  // declared, with no duty (CIS free-trade origin)
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.every((i) => i.state === "checked"), `every document is in and checked (${rs?.checklist.filter((i) => i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await clerk.goto(`${B}/broker/declaration/?id=${fileId}`); await clerk.waitForTimeout(1800);
  await clerk.getByRole("button", { name: /Prepare the declaration|Send to a licensed broker to sign/ }).click().catch(() => {}); await clerk.waitForTimeout(1500);
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = clerk.getByRole("button", { name: /Prepare it anyway|Send it anyway/ }); if (await anyway.count()) { await anyway.click(); await clerk.waitForTimeout(1500); } }
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  await brk.getByRole("button", { name: /Approve and sign/ }).click();
  await signHere(brk, PW.broker, /Approve declaration/);
  await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1500);
  // the estimate as the sheet's duty row states it (and the filing step's sentence, where that step is open)
  const est = (await main(brk)).match(/Sila's duty estimate: (none[^.]*|RUB.[\d,.]+)|Duty, Sila's estimate\s+(None[^\n]*|RUB.[\d,.]+)/)?.slice(1).find(Boolean)?.replace(/^None/, "none");
  ok(/^none|RUB.0\.00/.test(est ?? ""), `Sila's duty estimate: none, goods of CIS free-trade origin (${est ?? (await main(brk)).match(/duty[^\n]*/gi)?.slice(0, 4).join(" / ")})`);
  const sheet = await main(brk);
  ok(/SAR 38,400|Value \(SAR\)[\s\S]*38,400/.test(sheet), "the declaration sheet totals the invoice in its own currency, riyals");
  // approved: Sila's last step; the broker files it in the customs system before the truck reaches the border
  await desk.goto(`${B}/customs/pack/?id=${fileId}`); await desk.waitForTimeout(2000);
  ok(/Desks/.test(await main(desk)) && /Approved/.test(await main(desk)), "customs' pre-arrival desk sees the declared file for the Pogranichny border");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  await col.screenshot({ path: `${t.OUT}/road-2-done.png`, fullPage: true });
  ok(/Declared|Declaration approved/.test(await main(col)) && /files it in the customs system/.test(await main(col)), "by road: declared, the broker files it in the customs system");

  await col.screenshot({ path: `${t.OUT}/road-1-file.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
