// Choices made, or corrected, after a file opens, from an empty database, each by the
// party that makes it in practice: under CFR the supplier, contracting the carriage, says from its link that the rice goes
// in bulk on a chartered vessel; the importer corrects the country of origin and agrees a telex release with it; on open
// account, a supplier holding the original bills has the bill released by telex at origin in place of a courier; the
// importer moves a file from sea to air before the bill is in; and leaves the clearance of a file with no broker to its
// forwarder.
// BASE=http://localhost:8080 node tests/e2e-live/choices.cjs
const { T, K } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send } = t;
  const { brk, col } = await parties(t);

  const opening = async ({ name, email, country, codes, terms, pay, bill = /^Paper bill of lading/, mode = /^Sea$/, post = "spb", later = false }) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: T(/A new supplier/) }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", country);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(mode)}).click();
    await col.getByRole("button", { name: T(terms)}).click();
    await col.getByRole("button", { name: T(pay)}).click();
    if (bill) await col.getByRole("button", { name: T(bill)}).click();
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.selectOption("#post", post).catch(() => {});
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    // (the broker's step on a small phone: a long broker's name is cut short in its choice, the page never scrolls sideways)
    const size = col.viewportSize();
    await col.setViewportSize({ width: 320, height: 640 }); await col.waitForTimeout(300);
    const wide = await col.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    // (the suite's broker names are short: each choice may also shrink below its name, so a long one is cut short)
    const rigid = await col.locator("main button.rounded-xl").evaluateAll((xs) => xs.filter((x) => getComputedStyle(x).minWidth !== "0px").map((x) => x.innerText.split("\n")[0]));
    ok(wide <= 1 && !rigid.length, `the broker's step fits a small phone's width${wide > 1 ? ` (it scrolls sideways by ${wide}px)` : ""}${rigid.length ? ` (choices that can't shrink below their name: ${rigid.join(", ")})` : ""}`);
    await col.setViewportSize(size);
    if (later) {
      await col.getByRole("button", { name: T(/^Choose later/) }).click();
      // (no broker or forwarder named yet: the sending choice lists nobody, and says so in a whole sentence)
      const auto = await col.locator("label").filter({ hasText: T("Send them on automatically") }).innerText();
      ok(!/:\s*$/.test(auto.trim()), `with nobody named yet, sending on automatically reads as a whole sentence ("${auto.trim().split("\n").pop()}")`);
    }
    await col.getByRole("button", { name: T(/^Open the file/) }).click();
    if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    if (!later) await t.takeShipment(brk, id);
    return id;
  };
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);
  const details = async (id, fill) => {
    await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${id}`); await col.waitForTimeout(1800);
    await col.getByRole("button", { name: T(/^Correct the details$/) }).first().click(); await col.waitForTimeout(500);
    await fill();
    await col.getByRole("button", { name: T(/^Save the corrections$/) }).click(); await col.waitForTimeout(1500);
  };

  // ---- rice from India, CFR: the supplier charters the vessel, and says so from its link
  const rice = await opening({ name: "Kohinoor Agro Exports Pvt. Ltd.", email: "exports@kohinoor-agro.example", country: "IN", codes: ["1006309809"], terms: /^CFR/, pay: /^Open account/ });
  let st = await until(col, (x) => !!fileOf(x, rice));
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Kohinoor") || (o.name.ru ?? "").startsWith("Kohinoor")));
  const sp = await page("supplier"); sp.link = st.requests.find((r) => r.shipment === rice && r.to === sup?.id)?.token;
  await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  { const card = await sp.locator("#carriage").innerText().catch(() => "");
    ok(T(/In containers\./).test(card) && T(/In bulk, on a chartered vessel\?/).test(card), `under CFR the supplier's link asks how the goods travel (${card.split("\n").join(" / ")})`); }
  await sp.locator("#carriage").getByRole("button", { name: T(/In bulk, on a chartered vessel/) }).click(); await sp.waitForTimeout(1200);
  st = await until(col, (x) => !!fileOf(x, rice)?.bulk);
  { const s = fileOf(st, rice);
    ok(s?.bulk === true && s.checklist.find((i) => i.type === "BL")?.label.en === "Charter party bill of lading" && s.checklist.some((i) => i.type === "WEIGHT") && !s.checklist.some((i) => i.type === "PL"),
      `the supplier says the rice goes in bulk: a charter party bill of lading and a weight certificate, no packing list (${s?.checklist.map((i) => i.label.en).join(", ")})`); }
  await sp.screenshot({ path: `${t.OUT}/choices-1-supplier-bulk.png`, fullPage: true });
  ok(st.notices.some((n) => /How the goods travel/.test(n.title.en)) || /In bulk on a chartered vessel/.test(JSON.stringify(fileOf(st, rice)?.events.at(-1) ?? {})), "the importer hears how the goods now travel");

  // the importer: the rice is Thai, shipped from India; the originals surrendered at origin, as agreed with the supplier
  await details(rice, async () => {
    await col.selectOption("#cd-origin", "TH");
    await col.selectOption("#cd-originals", "telex");
  });
  st = await until(col, (x) => fileOf(x, rice)?.origin.country === "TH");
  { const s = fileOf(st, rice);
    ok(s?.origin.country === "TH" && s.origin.from === "IN", `the importer corrects the origin: Thailand, the goods still leaving India (${JSON.stringify(s?.origin)})`);
    // the telex release changes the order the supplier accepted: put to the supplier, the order standing until it
    // answers (the owner's choice A, 31 October)
    ok(s?.originals?.how !== "telex" && s?.order?.change?.c?.telex === true, `the telex release is put to the supplier, which accepted the order (${JSON.stringify(s?.order?.change?.lines?.map((l) => l.en))})`); }
  ok(T(/Change to the order, waiting for Kohinoor/).test(await main(col)), "the importer's file says the change waits for the supplier");
  await col.screenshot({ path: `${t.OUT}/choices-2-importer-corrects.png`, fullPage: true });
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${sp.link}`); await sp.waitForTimeout(1800);
  const change = await sp.locator("#order-change").innerText().catch(() => "");
  ok(T(/changed its order/).test(change) && T(/^Original bills of lading$/).test(change.split(":")[0].split("\n").pop() ?? "") && T(/^by courier$/i).test((change.split(":").pop() ?? "").split("→")[0].trim()) && T(/^released by telex at origin$/i).test((change.split("→").pop() ?? "").split("\n")[0].trim()),
    "the supplier's link shows the change, from what to what");
  await sp.locator("#order-change").getByRole("button", { name: T(/^Accept the change$/) }).click(); await sp.waitForTimeout(1500);
  st = await until(col, (x) => fileOf(x, rice)?.originals?.how === "telex");
  ok(fileOf(st, rice)?.originals?.how === "telex" && !fileOf(st, rice)?.order?.change, `the supplier accepts it: the telex release stands (${JSON.stringify(fileOf(st, rice)?.originals)})`);

  // ---- LED panels on open account: the supplier holds the original bills, and has the bill released by telex at release
  const leds = await opening({ name: "Ningbo Brightway Lighting Co., Ltd.", email: "export@brightway.example", country: "CN", codes: ["9405420039"], terms: /^CIF/, pay: /^Open account/ });
  st = await until(col, (x) => !!fileOf(x, leds));
  const sup2 = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Ningbo Brightway") || (o.name.ru ?? "").startsWith("Ningbo Brightway")));
  const sp2 = await page("supplier2"); sp2.link = st.requests.find((r) => r.shipment === leds && r.to === sup2?.id)?.token;
  await t.proformaOnLink(sp2, sp2.link, "Chen Hao", { number: "BW-PI-26-1027", desc: "LED panel lights, 600 x 600 mm", hs: "9405420039", qty: 2400, unitPrice: 31, origin: "CN", bank: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", account: "6217 0040 0000 8812 1027" });
  if (await openOnLink(sp2, sp2.link, "Bill of lading")) {
    for (const [sel, v] of [["#e-number", "OOLU2610271"], ["#e-date", day(-1)], ["#e-vessel", "OOCL NINGBO"], ["#e-voyage", "027W"], ["#e-container", "OOLU2610273"], ["#e-packages", "400"], ["#e-grossKg", "8100"]]) if (await sp2.locator(sel).count()) await sp2.fill(sel, v);
    if (await sp2.locator("#e-pol").count() && !(await sp2.locator("#e-pol").inputValue()).trim()) await t.pickPort(sp2, "Ningbo").catch(() => {});
    if (await sp2.locator("#e-pod").count()) await sp2.selectOption("#e-pod", "spb").catch(() => {});
    if (await sp2.locator("#sail-containers").count() && !(await sp2.locator("#sail-containers").inputValue())) await sp2.fill("#sail-containers", "OOLU2610273");
    // (the file has no dates yet: the sailing from the bill, the arrival from the carrier's schedule)
    if (await sp2.locator("#sail-etd").count() && !(await sp2.locator("#sail-etd").inputValue())) await sp2.fill("#sail-etd", day(-1));
    if (await sp2.locator("#sail-eta").count() && !(await sp2.locator("#sail-eta").inputValue())) await sp2.fill("#sail-eta", day(18));
    if (await sp2.locator("#sail-agent").count()) { await sp2.selectOption("#sail-agent", "__new"); await sp2.fill("#sail-agent-name", "ООО «Нева Бридж Шиппинг»"); await sp2.fill("#sail-agent-email", "do@nevabridge.example"); }
    // (to the shipper's order: the supplier holds the original bills until it has the bill released)
    { const order = await sp2.locator("#e-consignee option").filter({ hasText: T(/^To order of the shipper/) }).first().getAttribute("value").catch(() => null);
      if (order) await sp2.selectOption("#e-consignee", order); }
    ok(await send(sp2, "Chen Hao", "Bill of lading"), "the supplier sends the bill of lading, signed");
  } else ok(false, `the supplier's link has no bill of lading to send: ${(await main(sp2)).split("\n").slice(0, 20).join(" / ")}`);
  await sp2.goto("about:blank"); await sp2.goto(`${B}/request/?t=${sp2.link}`); await sp2.waitForTimeout(1800); await acceptOrder(sp2);
  { const card = await sp2.locator("#originals").innerText().catch(() => "");
    ok(T(/Or surrender them at the carrier's office at origin/).test(card), `the supplier may send the originals by courier, or have the bill released by telex (${card.split("\n").join(" / ")})`); }
  await sp2.locator("#originals").getByRole("button", { name: T(/^Released by telex$/) }).click(); await sp2.waitForTimeout(300);
  await sp2.fill("#telex-ref", "OOCL-NGB-TLX-1027");
  await sp2.locator("#originals").getByRole("button", { name: T(/^Record the telex release$/) }).click(); await sp2.waitForTimeout(1500);
  st = await until(col, (x) => fileOf(x, leds)?.originals?.how === "telex");
  ok(fileOf(st, leds)?.originals?.how === "telex" && fileOf(st, leds)?.originals?.ref === "OOCL-NGB-TLX-1027", `the supplier records the telex release with the carrier's reference (${JSON.stringify(fileOf(st, leds)?.originals)})`);
  await sp2.screenshot({ path: `${t.OUT}/choices-3-supplier-telex.png`, fullPage: true });
  ok(st.notices.some((n) => /released by telex/.test(n.title.en)), "the importer hears the bill is released by telex");

  // ---- the importer moves a file from sea to air before the bill is in
  const air = await opening({ name: "Shenzhen Rapid Electronics Co., Ltd.", email: "sales@rapid-elec.example", country: "CN", codes: ["9405420039"], terms: /^CPT/, pay: /^Open account/ });
  await details(air, async () => {
    await col.selectOption("#cd-mode", "air");
    await col.selectOption("#cd-post", "airport");
  });
  st = await until(col, (x) => fileOf(x, air)?.mode === "air");
  { const s = fileOf(st, air);
    ok(s?.mode === "air" && s.post === "airport" && s.checklist.some((i) => i.type === "AWB") && !s.checklist.some((i) => i.type === "BL"),
      `the importer moves the goods to air freight: an air waybill in place of the bill of lading (${s?.checklist.map((i) => i.label.en).join(", ")})`); }

  // ---- no broker yet: the importer leaves the clearance to its forwarder from the file
  const clr = await opening({ name: "Guangzhou Lumen Trading Co., Ltd.", email: "trade@lumen-gz.example", country: "CN", codes: ["9405420039"], terms: /^FOB/, pay: /^Open account/, later: true });
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${clr}#broker`); await col.waitForTimeout(1800);
  const dlg = col.getByRole("dialog");
  ok(T(/Or another party arranges it/).test(await dlg.innerText().catch(() => "")), "the file without a broker offers to leave the clearance to another party");
  await dlg.getByRole("button", { name: T(/^Your forwarder/) }).click(); await col.waitForTimeout(300);
  await col.selectOption("#clr-org", "__new");
  await col.fill("#clr-name", "ООО «Волга Логистика»"); await col.fill("#clr-email", "air@volga-freight.example"); await col.selectOption("#clr-country", "RU");
  await dlg.getByRole("button", { name: T(/^Ask (your forwarder|the shipping line|the supplier) to arrange it$/) }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, clr)?.clearance);
  ok(fileOf(st, clr)?.clearance?.as === "forwarder" && st.orgs[fileOf(st, clr)?.clearance?.by]?.email === "air@volga-freight.example", `the importer leaves the clearance to its forwarder, which names the broker (${JSON.stringify(fileOf(st, clr)?.clearance)})`);
  await col.screenshot({ path: `${t.OUT}/choices-4-arranges.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
