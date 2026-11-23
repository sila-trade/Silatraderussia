// One letter of credit over several shipments (docs/build/WORKFLOW-GAPS.md §5.2, row 11), from an empty database: LED
// panels from China by sea, CIF, under a credit Volga Credit Bank issues from its link that allows partial shipments (UCP
// 600 Art. 31 a). The supplier ships a first part under it; the importer opens the next shipment under the same credit:
// no proforma and no new credit, the supplier asked at once for its documents, and the checks show what the first file
// drew and what the credit has left. BASE=http://localhost:8080 node tests/e2e-live/credit-draws.cjs
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, signHere, until, day, openOnLink, send } = t;
  const { brk, col } = await parties(t);

  // a file opened from the new-shipment screen: the supplier (new, or one shipped with before), LED panels by sea, CIF,
  // by letter of credit on a sea waybill; `credit`, the choice under a credit already issued
  const openFile = async (supplier, credit) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    if (supplier) await col.getByRole("button", { name: supplier }).first().click();
    else {
      await col.getByRole("button", { name: /A new supplier/ }).click();
      await col.fill("#new-name", "Ningbo Brightway Lighting Co., Ltd."); await col.fill("#new-email", "export@brightway.example"); await col.selectOption("#new-country", "CN");
    }
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, ["940542000000"]);
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: /^Sea$/ }).click();
    await col.getByRole("button", { name: /^CIF/ }).click();
    await col.getByRole("button", { name: /Letter of credit/ }).click(); await col.waitForTimeout(300);
    if (credit) await credit();
    await col.getByRole("button", { name: /^Sea waybill/ }).click();
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.selectOption("#post", "spb").catch(() => {});
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: /^Open the file/ }).click();
    if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    await t.setDates(col, day(2), day(20));
    return id;
  };
  const invoiceOnLink = async (sp, tok, number, qty) => {
    if (!(await openOnLink(sp, tok, "Commercial invoice"))) return ok(false, `the supplier's link has no commercial invoice to upload: ${(await main(sp)).split("\n").slice(0, 20).join(" / ")}`);
    await sp.fill("#e-number", number); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "USD");
    await sp.fill("#l0-desc", "LED panel lights, 600 x 600 mm"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "940542000000"); await sp.fill("#l0-qty", String(qty)); await sp.fill("#l0-unitPrice", "20");
    if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN");
    await t.certifyOrigin(sp);
    return ok(await send(sp, "Liang Wei", "Commercial invoice"), `the supplier sends its commercial invoice ${number} for USD ${(qty * 20).toLocaleString("en-GB")}, signed`);
  };

  // ---- the first shipment: Volga Credit Bank issues the credit from its link; the supplier draws USD 20,000 on it
  const a = await openFile();
  await t.shareWithBank(col, PW.colleague, a, { name: "Volga Credit Bank", email: "tradefinance@volgacredit.example", ask: ["Letter of credit"] });
  const bankUrl = await t.bankLink(col, a, "tradefinance@volgacredit.example");
  const bk = await page("bank"); bk.link = bankUrl ? new URL(t.local(bankUrl)).searchParams.get("t") : undefined;
  if (bk.link) await t.creditOnLink(bk, bk.link, "Hamad Al-Ghanim", { number: "BB-ILC-26-007731", date: day(-2), bank: "Volga Credit Bank K.P.S.C.", currency: "USD", amount: 30000, latest: day(40), expiry: day(60),
    calls: ["Commercial invoice", "Packing list", "Sea waybill"] });
  let st = await until(col, (x) => !!x.shipments.find((s) => s.id === a)?.checklist.find((i) => i.type === "LC")?.doc);
  const sup = Object.values(st.orgs).find((o) => o.name.en.startsWith("Ningbo Brightway"));
  const tokOf = (x, id) => x.requests.find((r) => r.shipment === id && r.to === sup?.id)?.token;
  st = await until(col, (x) => !!tokOf(x, a));
  const sp = await page("supplier"); sp.link = tokOf(st, a);
  await invoiceOnLink(sp, tokOf(st, a), "BW-INV-26-0731", 1000);
  st = await until(col, (x) => x.docs[x.shipments.find((s) => s.id === a)?.checklist.find((i) => i.type === "INV")?.doc]?.total === 20000);

  // ---- the next shipment, opened under the same credit
  const b = await openFile(/Ningbo Brightway/, async () => {
    const under = col.getByRole("button", { name: /^Under letter of credit BB-ILC-26-007731/ });
    ok(await under.count() > 0 && /it allows partial shipments/.test(await under.first().innerText()), `under a credit, the opening offers the one already issued on ${a} (${(await main(col)).split("\n").filter((l) => /letter of credit/i.test(l)).slice(0, 3).join(" / ")})`);
    await under.first().click(); await col.waitForTimeout(300);
    ok(/A further shipment under letter of credit BB-ILC-26-007731: no proforma invoice/.test(await main(col)), "chosen, the form says what it means: no proforma, the supplier asked at once, what the other files drew comes off the credit");
  });
  st = await until(col, (x) => !!x.shipments.find((s) => s.id === b)?.drawnUnder && !!tokOf(x, b));
  { const s = st.shipments.find((x) => x.id === b), lc = st.docs[s?.checklist.find((i) => i.type === "LC")?.doc];
    ok(s?.drawnUnder?.file === a && !s.checklist.some((i) => i.type === "PROFORMA") && lc?.number === "BB-ILC-26-007731" && lc?.total === 30000,
      `${b} opens under the credit: its copy in, no proforma of its own (${JSON.stringify(s?.drawnUnder)}, ${s?.checklist.map((i) => i.type).join(", ")})`);
    const req = st.requests.find((r) => r.shipment === b && r.to === sup?.id);
    ok(!!req && req.keys.includes(s.checklist.find((i) => i.type === "INV")?.key), "the supplier is asked at once for its documents for the next shipment"); }

  // ---- its invoice for USD 12,000: more than the USD 10,000 the credit has left
  sp.link = tokOf(st, b);
  await invoiceOnLink(sp, tokOf(st, b), "BW-INV-26-0812", 600);
  await until(col, (x) => x.docs[x.shipments.find((s) => s.id === b)?.checklist.find((i) => i.type === "INV")?.doc]?.total === 12000);
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${b}#documents`); await col.waitForTimeout(2000);
  { const text = await main(col);
    ok(new RegExp(`USD 20,000 of the credit's USD 30,000 is drawn on ${a}, leaving USD 10,000`).test(text) || new RegExp(`USD 20,000 drawn on ${a}: USD 10,000 left`).test(text),
      `the importer's file says what ${a} drew on the credit and what it has left (${text.split("\n").filter((l) => /drawn|credit/i.test(l)).slice(0, 4).join(" / ")})`); }
  await col.screenshot({ path: `${t.OUT}/credit-draws-1-file.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
