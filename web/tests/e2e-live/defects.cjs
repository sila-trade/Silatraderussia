// A shipment going wrong, and put right, from an empty database, each party on its own screens (docs/build/DEFECTS.md):
// the supplier's invoice states another Incoterms rule than the file's, and Sila's check sends it back (the correction
// typed as people do, "CIF Saint Petersburg" in the place); its packing list disagrees with the invoice on the packages, and both
// are flagged until it sends one that agrees; the importer asks for a certificate of origin the goods don't need (ТК
// ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257), and the broker sends it back
// with its reason; on a second file the supplier
// declines the order, and the importer names another. Every window where it goes wrong and where it is put right is kept
// in English on a laptop and in Russian on a phone (out/defects-*.png), to be read.
// BASE=http://localhost:8080 node tests/e2e-live/defects.cjs
const { T, K, seq } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send, release, signIn } = t;
  const { brk, col } = await parties(t);
  const PHONE = { width: 390, height: 844 };
  // the importer's colleague and the broker in Russian on a phone, for the same windows
  const colAr = await page("importer, Russian", { lang: "ru", viewport: PHONE });
  await signIn(colAr, "ilebedev@baltikafoods.example", PW.colleague, /\/trade\//);
  const supAr = await page("supplier, Russian", { lang: "ru", viewport: PHONE });
  let n = 0;
  // a window, as the party sees it in English on its laptop, and in Russian on a phone
  const shot = async (name, p, url, ar) => {
    n += 1; const tag = `${String(n).padStart(2, "0")}-${name}`;
    await p.goto("about:blank"); await p.goto(url); await p.waitForTimeout(1800);
    await p.screenshot({ path: `${t.OUT}/defects-${tag}-en.png`, fullPage: true });
    if (ar) { await ar.goto("about:blank"); await ar.goto(url); await ar.waitForTimeout(1800); await ar.screenshot({ path: `${t.OUT}/defects-${tag}-ar.png`, fullPage: true }); }
  };

  const opening = async ({ name, email, codes, terms, pay }) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: T(/A new supplier/) }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", "CN");
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(/^Sea$/) }).click();
    await col.selectOption("#post", "spb").catch(() => {});
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(terms)}).click();
    await col.getByRole("button", { name: T(pay)}).click();
    await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(/^Open the file/) }).click();
    if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    return id;
  };
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);
  const item = (st, id, type) => fileOf(st, id)?.checklist.find((i) => i.type === type);

  // ================================================================ a file on open account: LED panels, CIF
  const leds = await opening({ name: "Xiamen Lumen Optoelectronics Co., Ltd.", email: "export@lumen-opto.example", codes: ["9405420039"], terms: /^CIF/, pay: /^Open account/ });
  let st = await until(col, (x) => !!fileOf(x, leds));
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Xiamen Lumen") || (o.name.ru ?? "").startsWith("Xiamen Lumen")));
  const sp = await page("supplier"); const link = st.requests.find((r) => r.shipment === leds && r.to === sup?.id)?.token;
  const linkUrl = `${B}/request/?t=${link}`;
  await t.proformaOnLink(sp, link, "Lin Wei", { number: "XL-PI-26-0918", desc: "LED panel lights, 600 x 600 mm", hs: "9405420039", qty: 1800, unitPrice: 2240, origin: "CN", bank: "Bank of China, Xiamen Branch", bic: "BKCHCNBJ73A", account: "6217 0030 0000 4411 0918" });
  { const accept = sp.getByRole("button", { name: T(/^Accept the order$/) }); if (await accept.count()) { await accept.click(); await sp.waitForTimeout(800); } }

  // ---- 1. an invoice Sila's check sends back: another Incoterms rule than the deal's, and a line without its origin
  const invoice = async (number, rule, place, certified) => {
    await sp.fill("#e-number", number); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
    if (rule) await sp.selectOption("#e-incoterm-rule", rule);
    await sp.fill("#e-incoterm", place);
    await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039"); await sp.fill("#l0-qty", "1800"); await sp.fill("#l0-unitPrice", "2240");
    // (the invoice states its 150 cartons: a commercial invoice shows packages only where the sender adds them)
    if (!(await sp.locator("#l0-packages").count())) await sp.getByRole("button", { name: T(/^Add packages and weights$/) }).click().catch(() => {});
    await sp.fill("#l0-packages", "150");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp, certified);
  };
  if (await openOnLink(sp, link, "Commercial invoice")) {
    await invoice("XL-CI-26-0918", "FOB", "Xiamen", false);
    // (the form says what a line without its origin asks for: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
    { const said = await sp.locator("[role=dialog]").innerText();
      ok(seq(T(/^Certificate of origin$/), T(/^Needed, unless every line above gives its origin/)).test(said) && seq(T(/^Packing list$/), T(/^Needed, unless every line above gives its packages/)).test(said),
        "the invoice form says a certificate of origin and a packing list will be needed, and what would make each unnecessary"); }
    await sp.locator("#l0-origin").scrollIntoViewIfNeeded(); await sp.screenshot({ path: `${t.OUT}/defects-00-invoice-form-origin-unstated-en.png` });
    ok(await send(sp, "Lin Wei", "the flawed invoice"), "the supplier sends an invoice on FOB Xiamen, against a file on CIF, a line without its origin");
  }
  else ok(false, `the supplier's link has no invoice to upload: ${(await main(sp)).split("\n").slice(0, 12).join(" / ")}`);
  st = await until(col, (x) => { const i = item(x, leds, "INV"); return !!i?.doc && i.state !== "in_review"; }, 20000);
  const inv1 = item(st, leds, "INV");
  ok(inv1?.state === "needs_correction" || fileOf(st, leds)?.checks.some((c) => c.state === "fail"), `Sila's check finds the invoice's faults (${inv1?.state}; ${fileOf(st, leds)?.checks.filter((c) => c.state === "fail").map((c) => c.key).join(", ")})`);
  // a line without its origin: a certificate of origin is asked of the supplier to state it
  st = await until(col, (x) => item(x, leds, "COO")?.rule === "O-COO-INV", 20000);
  ok(item(st, leds, "COO")?.rule === "O-COO-INV" && item(st, leds, "COO")?.owner === sup.id, `the invoice gives no origin for a line: Sila asks the supplier for a certificate of origin (${item(st, leds, "COO")?.rule})`);
  await shot("certificate-of-origin-asked-supplier", sp, linkUrl, supAr);
  await shot("certificate-of-origin-asked-importer-documents", col, `${B}/trade/shipment/?id=${leds}#documents`, colAr);
  await shot("invoice-sent-back-supplier", sp, linkUrl, supAr);
  await shot("invoice-sent-back-importer", col, `${B}/trade/shipment/?id=${leds}`, colAr);
  await shot("invoice-sent-back-importer-documents", col, `${B}/trade/shipment/?id=${leds}#documents`, colAr);
  // (the rule typed in the place, as people do: it goes to the rule)
  if (await openOnLink(sp, link, "Commercial invoice")) { await invoice("XL-CI-26-0918-A", "", "CIF Saint Petersburg", true); ok(await send(sp, "Lin Wei", "the corrected invoice"), "the supplier sends the invoice corrected, typing \"CIF Saint Petersburg\" in the place, and certifying the goods' origin"); }
  else ok(false, `the link offers no correction: ${(await main(sp)).split("\n").slice(0, 12).join(" / ")}`);
  st = await until(col, (x) => item(x, leds, "INV")?.state === "checked", 20000);
  ok(item(st, leds, "INV")?.state === "checked" && /^CIF Saint Petersburg/.test(st.docs[item(st, leds, "INV")?.doc]?.incoterm ?? ""), `the corrected invoice says CIF Saint Petersburg and is checked (${st.docs[item(st, leds, "INV")?.doc]?.incoterm}; ${item(st, leds, "INV")?.state})`);
  ok(!item(st, leds, "COO") && fileOf(st, leds)?.events.some((e) => /^No longer needed: Certificate of origin/.test(e.action.en)), "the corrected invoice gives each line's origin: the certificate of origin comes off, unsent");

  // ---- 2. a packing list that disagrees with the invoice on the packages: both flagged, until one agrees
  const packing = async (number, packages) => {
    await sp.fill("#e-number", number); await sp.fill("#e-date", day(0));
    await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm"); await sp.fill("#l0-packages", String(packages)); await sp.fill("#l0-netKg", "5400");
    if (await sp.locator("#l0-grossKg").count()) await sp.fill("#l0-grossKg", "6100");
  };
  if (await openOnLink(sp, link, "Packing list")) { await packing("XL-PL-26-0918", 120); ok(await send(sp, "Lin Wei", "the packing list"), "the supplier sends a packing list of 120 cartons against an invoice of 150"); }
  else ok(false, "the supplier's link has no packing list to upload");
  st = await until(col, (x) => { const i = item(x, leds, "PL"); return !!i?.doc && i.state !== "in_review"; }, 20000);
  const fails = fileOf(st, leds)?.checks.filter((c) => c.state === "fail") ?? [];
  ok(fails.length > 0 || item(st, leds, "PL")?.state === "needs_correction", `the packing list and the invoice disagree, and Sila says so (${fails.map((c) => `${c.key}: ${c.detail?.en ?? ""}`).join("; ")})`);
  // (the weights agree: Sila names only the packages, which don't)
  const said = fails.map((c) => c.detail?.en ?? "").join(" ");
  ok(T(/150 packages/).test(said) && T(/120 packages/).test(said) && !T(/kg/).test(said), `Sila names only the figures that disagree (${said})`);
  await shot("packing-list-disagrees-supplier", sp, linkUrl, supAr);
  await shot("packing-list-disagrees-importer", col, `${B}/trade/shipment/?id=${leds}`, colAr);
  await shot("packing-list-disagrees-importer-documents", col, `${B}/trade/shipment/?id=${leds}#documents`, colAr);
  if (await openOnLink(sp, link, "Packing list")) { await packing("XL-PL-26-0918-A", 150); ok(await send(sp, "Lin Wei", "the corrected packing list"), "the supplier sends a packing list that agrees"); }
  else ok(false, `the link offers no correction of the packing list: ${(await main(sp)).split("\n").slice(0, 12).join(" / ")}`);
  st = await until(col, (x) => item(x, leds, "PL")?.state === "checked" && !fileOf(x, leds)?.checks.some((c) => c.state === "fail"), 20000);
  ok(item(st, leds, "PL")?.state === "checked" && !fileOf(st, leds)?.checks.some((c) => c.state === "fail"), `the documents agree now (${fileOf(st, leds)?.checks.filter((c) => c.state === "fail").map((c) => c.key).join(", ") || "no check failing"})`);
  await shot("put-right-importer", col, `${B}/trade/shipment/?id=${leds}`, colAr);

  // ---- 3. the importer asks the supplier for a certificate of origin of its own (the panels from China need none, the
  // invoice giving each line's origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС
  // № 257): it is between the two of them, and the broker
  // neither sees it nor is sent it (owner, 1 November); then the broker sends the packing list back, with its reason
  ok(!item(st, leds, "COO"), "the file asks no certificate of origin of goods from China");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${leds}`); await col.waitForTimeout(1800);
  await col.getByRole("button", { name: T("Request a document") }).click(); await col.waitForTimeout(300);
  await col.fill("#ask-title", "Certificate of origin"); await col.selectOption("#ask-from", sup.id);
  await col.getByRole("button", { name: T("Request it", { exact: true }) }).click(); await col.waitForTimeout(800);
  st = await until(col, (x) => item(x, leds, "COO")?.addedBy === "asked", 20000);
  ok(item(st, leds, "COO")?.owner === sup.id, "the importer asks the supplier for one, on its list");
  if (await openOnLink(sp, link, "Certificate of origin")) {
    await sp.fill("#e-number", "CCPIT-XM-26-71204"); await sp.selectOption("#e-issuedIn", "CN"); if (await sp.locator("#e-issuingBody").count()) await sp.fill("#e-issuingBody", "CCPIT Xiamen");
    await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940542"); await sp.selectOption("#l0-origin", "CN");
    ok(await send(sp, "Lin Wei", "the certificate of origin"), "the supplier sends its certificate of origin");
  } else ok(false, "the supplier's link has no certificate of origin to upload");
  st = await until(col, (x) => !!item(x, leds, "COO")?.doc && !!x.docs[item(x, leds, "COO").doc], 20000);
  ok(!!st.docs[item(st, leds, "COO")?.doc], "the importer, which asked for it, has the certificate");
  await release(col, PW.colleague, leds);
  // (a document the importer asked for goes on as its other documents do: its send proposes it to the broker, who
  // uses it for the declaration; the owner, 13 November, Q3; RUN-PLAN D589)
  const cooSent = (x) => Object.values(x.docs).some((d) => d.type === "COO" && d.shipment === leds);
  const brokers = await until(brk, (x) => !!item(x, leds, "PL") && !item(x, leds, "PL").held && cooSent(x));
  ok(cooSent(brokers), "the broker is sent the certificate of origin the importer asked for, as its other documents");
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/file/?id=${leds}#documents`); await brk.waitForTimeout(2000);
  { const done = brk.getByRole("button", { name: T(/^Done/) }); if (await done.count()) { await done.first().click(); await brk.waitForTimeout(400); } }
  const back = brk.locator("li").filter({ hasText: T("Packing list") }).getByRole("button", { name: T("Return for correction") });
  if (await back.count()) {
    await back.first().click(); await brk.waitForTimeout(400);
    await brk.locator("[role=dialog] textarea").fill("В упаковочном листе не указана маркировка на коробках.");
    await brk.screenshot({ path: `${t.OUT}/defects-${String(++n).padStart(2, "0")}-broker-returns-dialog-en.png`, fullPage: true });
    await brk.locator("[role=dialog]").getByRole("button", { name: T("Send back") }).click(); await brk.waitForTimeout(800);
  } else ok(false, `the broker has no way to send the packing list back: ${(await main(brk)).split("\n").slice(0, 16).join(" / ")}`);
  st = await until(col, (x) => item(x, leds, "PL")?.state === "needs_correction");
  ok(item(st, leds, "PL")?.state === "needs_correction" && /маркировка/.test(`${item(st, leds, "PL")?.reason?.en ?? ""} ${item(st, leds, "PL")?.reason?.ru ?? ""}`), "the broker sends the packing list back with its reason");
  await shot("broker-returned-supplier", sp, linkUrl, supAr);
  ok(T(/ООО «Оазис Таможенный Брокер» asked for the correction/).test(await main(sp)), "the supplier is told who asked for the correction");
  await shot("broker-returned-importer", col, `${B}/trade/shipment/?id=${leds}`, colAr);
  ok((await main(col)).split("\n").some((l) => T(/asked for the correction of the \{doc\}/).test(l) && l.includes("ООО «Оазис Таможенный Брокер»")), "the importer is told who asked for the correction");
  await shot("broker-returned-broker", brk, `${B}/broker/file/?id=${leds}`);

  // ================================================================ a second file: the supplier declines the order
  const desks = await opening({ name: "Hangzhou Grand Office Furniture Co., Ltd.", email: "export@grand-office.example", codes: ["9403301100"], terms: /^CIF/, pay: /^Open account/ });
  st = await until(col, (x) => !!fileOf(x, desks));
  const sup2 = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Hangzhou Grand") || (o.name.ru ?? "").startsWith("Hangzhou Grand")));
  const sp2 = await page("second supplier"); const link2 = st.requests.find((r) => r.shipment === desks && r.to === sup2?.id)?.token;
  // (it declines before it sends anything: its first document takes the order on)
  await sp2.goto("about:blank"); await sp2.goto(`${B}/request/?t=${link2}`); await sp2.waitForTimeout(1800);
  await shot("order-to-answer-supplier", sp2, `${B}/request/?t=${link2}`, supAr);
  const decline = sp2.getByRole("button", { name: T(/^Decline it$/) });
  if (await decline.count()) {
    await decline.click(); await sp2.waitForTimeout(300);
    await sp2.fill("#order-why", "Our factory is closed for the holiday until the end of next month; we can't ship in the dates asked.");
    await sp2.getByRole("button", { name: T(/^Decline the order$/) }).click(); await sp2.waitForTimeout(1200);
    // (its answer speaks for the company: the code Sila e-mailed it, the first time in this browser; policy.ts LINK_SPEAKS)
    await require("./lib.cjs").linkCode(sp2); await sp2.waitForTimeout(1200);
  } else ok(false, `the supplier's link offers no way to decline the order: ${(await main(sp2)).split("\n").slice(0, 16).join(" / ")}`);
  st = await until(col, (x) => !!fileOf(x, desks)?.events.some((e) => /declin/i.test(e.action.en)));
  ok(fileOf(st, desks)?.events.some((e) => /declin/i.test(e.action.en)), "the supplier declines the order, with its reason");
  await shot("supplier-declined-supplier", sp2, `${B}/request/?t=${link2}`, supAr);
  const gone = await main(sp2);
  ok((gone.match(T(/You declined this order/g)) ?? []).length === 1 && !T(/Asked of you|When does it ship/).test(gone), "the supplier that declined sees it once, and nothing more asked of it");
  await shot("supplier-declined-importer", col, `${B}/trade/shipment/?id=${desks}`, colAr);
  // (until the deal stands the loading isn't under way, so its step is folded: opened, the bill says what it waits for)
  await col.locator("li", { hasText: T(/^Loading and the bill of lading/) }).getByRole("button", { name: T(/^What happens/) }).click().catch(() => {});
  await col.waitForTimeout(300);
  const after = await main(col);
  ok(T(/once the proforma invoice is in/).test(after) && !T(/payment is confirmed/).test(after), "on open account the bill of lading waits for the proforma invoice, not a payment");

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
