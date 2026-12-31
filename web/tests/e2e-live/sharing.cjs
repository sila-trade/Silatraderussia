// Who sends what, and who finances it, from an empty database, each party on its own screens: the supplier hands its
// documents to its forwarder at origin, which sends them for it; the importer adds a second supplier's invoice, whose
// supplier gets its own link; and the importer asks its bank for post-financing on a file paid by letter of credit, recording
// the bank's decision from its letter (the bank not on Sila).
// BASE=http://localhost:8080 node tests/e2e-live/sharing.cjs
const { T, K, seq } = require("./ru.cjs");
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, signHere, until } = t;
  const { brk, col } = await parties(t);

  const opening = async ({ name, email, country, codes, terms, pay, bill = /^Paper bill of lading/, finance }) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: T(/A new supplier/) }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", country);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(/^Sea$/) }).click();
    await col.selectOption("#post", "spb").catch(() => {});
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(terms)}).click();
    await col.getByRole("button", { name: T(pay)}).click();
    if (finance) await col.getByRole("button", { name: T(finance)}).click();
    if (bill) await col.getByRole("button", { name: T(bill)}).click();
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: T(/^Open the file/) }).click();
    if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    return id;
  };
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);

  // ---- LED panels on open account: the supplier hands its documents to its forwarder at origin
  const leds = await opening({ name: "Ningbo Brightway Lighting Co., Ltd.", email: "export@brightway.example", country: "CN", codes: ["9405420039"], terms: /^CIF/, pay: /^Open account/ });
  let st = await until(col, (x) => !!fileOf(x, leds));
  const sup = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Ningbo Brightway") || (o.name.ru ?? "").startsWith("Ningbo Brightway")));
  const sp = await page("supplier"); const link = st.requests.find((r) => r.shipment === leds && r.to === sup?.id)?.token;
  await t.proformaOnLink(sp, link, "Chen Hao", { number: "BW-PI-26-1028", desc: "LED panel lights, 600 x 600 mm", hs: "9405420039", qty: 2400, unitPrice: 31, origin: "CN", bank: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", account: "6217 0040 0000 8812 1028" });
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(T(/Does another company send your documents for you/).test(await sp.locator("#hand-over").innerText().catch(() => "")), "the supplier's link offers to hand its documents to another company");
  await sp.locator("#hand-over").getByRole("button", { name: T(/^Let it send them$/) }).first().click(); await sp.waitForTimeout(300);
  if (await sp.locator("#hand-to").count()) await sp.selectOption("#hand-to", "__new");
  await sp.fill("#hand-name", "Ningbo Ocean Link Logistics"); await sp.fill("#hand-email", "ops@oceanlink.example");
  await sp.locator("#hand-over").getByRole("button", { name: T(/^Hand them over$/) }).last().click(); await sp.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, leds)?.handedTo?.length);
  const fwd = fileOf(st, leds)?.handedTo?.[0]?.to;
  ok(!!fwd && st.orgs[fwd]?.email === "ops@oceanlink.example", `the supplier hands its documents to its forwarder (${JSON.stringify(fileOf(st, leds)?.handedTo)})`);
  // the link is between the supplier and its forwarder: the importer's screens don't carry it, the forwarder's e-mail does
  const fl = await t.mailTo("ops@oceanlink.example");
  ok(!!fl && /\/request\/\?t=/.test(fl), `the forwarder gets its own link by e-mail (${fl})`);
  const fp = await page("forwarder"); await fp.goto(t.local(fl)); await fp.waitForTimeout(1800);
  const fwdMain = await t.main(fp);
  // (a company abroad opens its e-mailed link in the e-mail's language, English: the owner's В-34)
  ok((/^Send the .* for /m.test(fwdMain) || T(/^Send the .* for \{/m).test(fwdMain)) && /Ningbo Brightway/.test(fwdMain), `the forwarder is told to send the supplier's documents for it (${fwdMain.slice(0, 120).replace(/\s+/g, " ")})`);
  // the supplier's rows it handed over say who sends them, with nothing to upload or reassign (audit C2)
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800);
  const handedRow = sp.locator("#asked li", { hasText: T("Commercial invoice") }).first();
  const rowText = await handedRow.innerText().catch(() => "");
  ok(T(/Ningbo Ocean Link Logistics sends it for you/).test(rowText) && !(await handedRow.getByRole("button", { name: T(/^Upload$/) }).count()) && !T(/Who sends it/).test(await t.main(sp)),
    `the supplier's handed-over rows say the forwarder sends them, without Upload or "Who sends it?" (${rowText.replace(/\s+/g, " ").slice(0, 160)})`);
  await sp.screenshot({ path: `${t.OUT}/sharing-1-handed.png`, fullPage: true });

  // ---- the importer adds a second supplier's invoice on the same file
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${leds}#documents`); await col.waitForTimeout(1800);
  await col.getByRole("button", { name: T(/^Another supplier's invoice$/) }).click(); await col.waitForTimeout(300);
  await col.selectOption("#inv-supplier", "__new");
  await col.fill("#inv-name", "Yiwu Sunrise Trading Co., Ltd."); await col.fill("#inv-email", "sales@sunrise-trading.example"); await col.selectOption("#inv-country", "CN");
  // (its goods, picked in the EAEU tariff as the first supplier's were: the owner, 6 November)
  await t.pickGoods(col, ["9503009500"]);
  await col.getByRole("button", { name: T(/^Add its invoice$/) }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, leds)?.suppliers?.length);
  const b2 = fileOf(st, leds)?.suppliers?.[0];
  ok(!!b2 && st.orgs[b2]?.email === "sales@sunrise-trading.example" && st.requests.some((r) => r.shipment === leds && r.to === b2 && r.state === "open"), "a second supplier joins with its own link for its invoice and packing list");
  ok(fileOf(st, leds)?.lines?.some((l) => l.hs === "9503009500" && l.part === 2), "its goods stand in for its invoice, as the importer picked them");
  await col.screenshot({ path: `${t.OUT}/sharing-2-second-supplier.png`, fullPage: true });
  // (a document good to add asked of each supplier for its own goods: in Russia only the certificate of origin naming the
  // producer is one, where an anti-dumping duty names producers, engine.ts goodToAdd; these goods call for none)
  // suppliers on one file are strangers (the owner, 9 November): the importer sees both; neither supplier sees the other,
  // its documents or the bill naming the first as shipper, and only the importer's side takes the other's invoice off
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${leds}`); await col.waitForTimeout(1800);
  ok(seq(T(/^Supplier$/), "Yiwu Sunrise Trading").test(await t.main(col)), "the importer's Who's on this file names the second supplier");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800);
  const first = await t.main(sp);
  ok(!/Yiwu Sunrise/.test(first) && !T("Take invoice 2 off").test(first), "the first supplier's link shows nothing of the second supplier, and can't take its invoice off");
  const l2 = st.requests.find((r) => r.shipment === leds && r.to === b2 && r.state === "open")?.token;
  const p2 = await page("supplier2"); await p2.goto(`${B}/request/?t=${l2}`); await p2.waitForTimeout(1800);
  const second2 = await t.main(p2);
  ok(!!l2 && T(/Asked of you/).test(second2) && !/Ningbo|Oceanlink/i.test(second2) && !T("Bill of lading").test(second2), `the second supplier's link shows nothing of the first supplier, its forwarder or the bill (${second2.slice(0, 160).replace(/\s+/g, " ")})`);

  // ---- post-financed by the bank on a credit; the bank's decision recorded from its letter
  const desks = await opening({ name: "Foshan Grand Office Furniture Co., Ltd.", email: "export@grandoffice.example", country: "CN", codes: ["9403301100"], terms: /^CFR/, pay: /^Letter of credit/, finance: /^Import loan \(post-financing\)/ });
  st = await until(col, (x) => !!fileOf(x, desks));
  ok(fileOf(st, desks)?.financing?.kind === "trust_receipt", `the importer asks for post-financing as it opens the file (${JSON.stringify(fileOf(st, desks)?.financing)})`);
  // (the bank's decision needs its bank named on the file: the importer names Банк «Санкт-Петербург», asking it for the credit)
  await t.shareWithBank(col, PW.colleague, desks, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", ask: ["Letter of credit"] });
  await until(col, (x) => !!fileOf(x, desks)?.bank);
  // (the financing sits under the step leading the page while it carries the importer's act, on its Documents tab
  // after: own-page.ts ownFilePage, D867)
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}`); await col.waitForTimeout(1800);
  const card = col.locator("#financing");
  await card.getByRole("button", { name: T(/^Granted$/) }).click(); await col.waitForTimeout(200);
  // the grant is recorded from the bank's letter, added first and seen by the importer and the bank only (owner, 3 Nov)
  await card.getByRole("button", { name: T(/^Add the bank's letter$/) }).click(); await col.waitForTimeout(500);
  await col.locator("input[type=file]").first().setInputFiles(t.file("Volga-post-financing-approval.pdf", "Банк «Санкт-Петербург» post-financing approval BRG-TR-26-0412")); await col.waitForTimeout(1500);
  for (const [id, v] of [["#e-number", "BRG-TR-26-0412"], ["#e-date", new Date().toISOString().slice(0, 10)]]) if (await col.locator(id).count()) await col.fill(id, v);
  await col.getByRole("button", { name: T(/^Review and sign$/) }).first().click();
  await signHere(col, PW.colleague, /^Sign and send$/);
  st = await until(col, (x) => Object.values(x.docs ?? {}).some((d) => d.type === "FINLETTER" && d.shipment === desks));
  ok(Object.values(st.docs ?? {}).some((d) => d.type === "FINLETTER" && d.shipment === desks), "the importer adds Банк «Санкт-Петербург»'s letter granting the post-financing, signed");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}`); await col.waitForTimeout(1800);
  await card.getByRole("button", { name: T(/^Granted$/) }).click(); await col.waitForTimeout(200);
  await col.fill("#fin-ref", "BRG-TR-26-0412");
  await card.getByRole("button", { name: T(/^Record it$/) }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, desks)?.financing?.answer);
  ok(fileOf(st, desks)?.financing?.answer?.granted && fileOf(st, desks)?.financing?.answer?.ref === "BRG-TR-26-0412", "the importer records the bank's post-financing from its letter, under the bank's reference");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}#documents`); await col.waitForTimeout(1800);
  ok(T(/Granted by/).test(await card.innerText().catch(() => "")), "the file says the financing is granted, once");
  await col.screenshot({ path: `${t.OUT}/sharing-3-financing.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
