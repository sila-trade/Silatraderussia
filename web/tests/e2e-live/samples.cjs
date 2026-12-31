// Goods of no commercial value, from an empty database: LED panel samples
// flown from China, CIP, sent free of charge. No deal comes first and nothing is paid: the supplier's link asks at once
// for its proforma invoice stating their value for customs, with its packing list; the broker's sheet says nothing is
// paid, and estimates the duty on that value. BASE=http://localhost:8080 node tests/e2e-live/samples.cjs
const { T, K, money } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send } = t;
  const { brk, col } = await parties(t);

  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Zhongshan Brightway Lighting Co., Ltd."); await col.fill("#new-email", "export@brightway-led.example"); await col.selectOption("#new-country", "CN");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9405420039"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Air$/) }).click();
  await col.selectOption("#post", "airport").catch(() => {});
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^CIP/) }).click();
  { const ncv = col.getByRole("button", { name: T(/^No commercial value/) });
    ok(await ncv.count() > 0 && T(/Samples, or goods replaced free of charge/).test(await main(col)), "the opening offers goods of no commercial value beside the ways of paying");
    await ncv.click(); await col.waitForTimeout(300);
    ok(T(/Nothing is paid: the supplier sends its proforma invoice, stating the goods' value, with its shipping documents. That is the starting value/).test(await main(col)), "chosen, the form says what it means: nothing paid, the proforma invoice states the starting value, not the customs value"); }
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(-1), day(0));
  let st = await until(col, (x) => x.shipments.some((s) => s.id === fileId && s.payment === "ncv" && !!s.eta));
  const s0 = st.shipments.find((x) => x.id === fileId);
  ok(s0?.payment === "ncv" && !s0.checklist.some((i) => ["PROFORMA", "SETTLE", "LC"].includes(i.type)), `the file (${fileId}) asks no deal and no payment: ${s0?.checklist.map((i) => i.type).join(", ")}`);
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Zhongshan Brightway") || (o.name.ru ?? "").startsWith("Zhongshan Brightway")));
  const tok = st.requests.find((r) => r.shipment === fileId && r.to === sup?.id)?.token;
  const sp = await page("supplier"); sp.link = tok;
  await sp.goto(`${B}/request/?t=${tok}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/Proforma invoice \(no commercial value\)/).test(await main(sp)), `the supplier's link asks at once for its proforma invoice for customs (${(await main(sp)).split("\n").filter((l) => /invoice|list|waybill/i.test(l)).slice(0, 4).join(" / ")})`);

  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok, name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Liang Wei", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Proforma invoice (no commercial value)", async () => {
    await sp.fill("#e-number", "BW-NCV-26-0611"); await sp.fill("#e-date", day(-2)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "LED panel lights, samples"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039"); await sp.fill("#l0-qty", "12"); await sp.fill("#l0-unitPrice", "2800");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "BW-PL-26-0611"); await sp.fill("#e-date", day(-2)); await sp.fill("#l0-desc", "LED panel lights, samples");
    await sp.fill("#l0-packages", "2"); await sp.fill("#l0-netKg", "36"); await sp.fill("#l0-grossKg", "41");
  });
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.checklist.find((i) => i.type === "INV")?.state === "checked");
  ok(st.shipments.find((x) => x.id === fileId)?.checklist.find((i) => i.type === "INV")?.state === "checked", "the proforma invoice is in and checked");

  // the importer sends them on to its broker
  await t.release(col, PW.colleague, fileId, [/^Customs/]);
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(2000);
  const sheet = await main(brk);
  ok(T(/Terms of payment\s+No commercial value/).test(sheet), `the broker's sheet says nothing is paid (${sheet.split("\n").filter((l) => /payment|commercial/i.test(l)).slice(0, 3).join(" / ")})`);
  ok(T(/Proforma invoice/).test(sheet) && money("", 33600).test(sheet), "the sheet reads the value from the proforma invoice, 33 600 ₽");
  await brk.screenshot({ path: `${t.OUT}/samples-1-sheet.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
