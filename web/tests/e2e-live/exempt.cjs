// A duty exemption other than Minpromtorg's, from an empty database: test equipment
// flown back from China after repair, on open account. The importer records it on the file as goods returned after
// repair abroad (ТК ЕАЭС, гл. 25, processing outside the customs territory), with the export declaration's number and day and the value the
// repair added: the broker's sheet cites it, and estimates the duty on that value alone.
// BASE=http://localhost:8080 node tests/e2e-live/exempt.cjs
const { T, K, among } = require("./ru.cjs");
const { start } = require("./lib.cjs");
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
  await col.getByRole("button", { name: T(/^Open account/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, fileId);
  await t.setDates(col, day(-1), day(0));
  let st = await until(col, (x) => x.shipments.some((s) => s.id === fileId && !!s.eta));
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Zhongshan Brightway") || (o.name.ru ?? "").startsWith("Zhongshan Brightway")));
  const tok = st.requests.find((r) => r.shipment === fileId && r.to === sup?.id)?.token;
  const sp = await page("supplier"); sp.link = tok;

  // the supplier's proforma, its invoice for the repair and its packing list
  await t.proformaOnLink(sp, tok, "Liang Wei", { number: "BW-PI-26-0702", desc: "LED test bench, repaired", hs: "9405420039", qty: 1, unitPrice: 336000, origin: "CN", bank: "Bank of China, Zhongshan Branch", bic: "BKCHCNBJ45A" });
  const docOnLink = async (name, fill) => {
    if (!(await openOnLink(sp, tok, name))) return ok(false, `the supplier's link has no ${name.toLowerCase()} to upload: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
    await fill();
    return ok(await send(sp, "Liang Wei", name), `the supplier sends the ${name.toLowerCase()}, signed`);
  };
  await docOnLink("Commercial invoice", async () => {
    await sp.fill("#e-number", "BW-INV-26-0702"); await sp.fill("#e-date", day(-2)); await sp.selectOption("#e-currency", "RUB");
    await sp.fill("#l0-desc", "LED test bench, repaired"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039"); await sp.fill("#l0-qty", "1"); await sp.fill("#l0-unitPrice", "336000");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
  });
  await docOnLink("Packing list", async () => {
    await sp.fill("#e-number", "BW-PL-26-0702"); await sp.fill("#e-date", day(-2)); await sp.fill("#l0-desc", "LED test bench, repaired");
    await sp.fill("#l0-packages", "1"); await sp.fill("#l0-netKg", "84"); await sp.fill("#l0-grossKg", "102");
  });
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.checklist.find((i) => i.type === "INV")?.state === "checked");

  // ---- the importer records the goods returned after repair abroad
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  const link = col.getByRole("button", { name: T(/^Exempt from duty or VAT\? Record the exemption$/) });
  ok(await link.count() > 0, `the file's declaration step offers to record a duty exemption (${(await main(col)).split("\n").filter((l) => /exempt|Declar/i.test(l)).slice(0, 4).join(" / ")})`);
  await link.first().click(); await col.waitForTimeout(400);
  const opts = await col.locator("#de-basis option").allInnerTexts();
  // (the exemptions the product offers, each with the law it rests on, exemptions.ts)
  ok(["Foreign founder's contribution to the charter capital", "Defence and security exemption", "Diplomatic exemption", "Charitable and humanitarian aid", "Re-import (exported before)", "Returned after processing abroad"].every((x) => among(opts, x)), `it offers each basis the law gives (${opts.join(", ")})`);
  await col.selectOption("#de-basis", "repaired"); await col.waitForTimeout(200);
  // (the law under the basis's "?", not in the dialog's text: the owner, c86)
  const why = col.getByRole("dialog").getByRole("button", { name: /^(What is .+\?|Что такое «.+»\?)$/ }).first();
  await why.click(); await col.waitForTimeout(300);
  ok(T(/гл\. 25|Chapter 25/).test((await col.getByRole("dialog").allInnerTexts()).join("\n")), "the basis is said with its law, under its \"?\": ТК ЕАЭС, гл. 25");
  await why.click(); await col.waitForTimeout(200);
  await col.fill("#ie-ref", "EXP-26-118807"); await col.fill("#ie-on", day(-40)); await col.fill("#ie-added", "1200");
  await col.getByRole("dialog").getByRole("button", { name: T(/^Record it$/) }).click();
  st = await until(col, (x) => x.shipments.find((s) => s.id === fileId)?.dutyExempt?.ref === "EXP-26-118807");
  const ex = st.shipments.find((x) => x.id === fileId)?.dutyExempt;
  ok(ex?.basis === "repaired" && ex?.added === 1200, `the importer records the goods returned after repair, with the value the repair added (${JSON.stringify(ex)})`);

  // ---- the importer sends the documents on to its broker: its sheet cites the exemption, and charges the value the
  // repair added alone
  await t.release(col, PW.colleague, fileId, [/^Customs/]);
  await brk.goto("about:blank"); await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(2000);
  const sheet = await main(brk);
  ok(T(/goods returned after processing abroad/i).test(sheet) && /EXP-26-118807/.test(sheet), `the broker's sheet cites the export declaration (${sheet.split("\n").filter((l) => /repair|Returned/i.test(l)).slice(0, 3).join(" / ")})`);
  { const at = sheet.split("\n").findIndex((l) => /Sila's estimate/.test(l));
    ok(T(/on the value the repair added/i).test(sheet), `the duty estimate falls on the value the repair added (${sheet.split("\n").slice(Math.max(0, at), at + 3).join(" / ")})`); }
  await brk.screenshot({ path: `${t.OUT}/exempt-1-sheet.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
