// Who sends what, and who finances it, from an empty database, each party on its own screens: the supplier hands its
// documents to its forwarder at origin, which sends them for it; the importer adds a second supplier's invoice, whose
// supplier gets its own link; and the importer asks its bank for trust receipt on a file paid by letter of credit, recording
// the bank's decision from its letter (the bank not on Sila).
// BASE=http://localhost:8080 node tests/e2e-live/sharing.cjs
const { start, acceptOrder } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, signHere, until } = t;
  const { brk, col } = await parties(t);

  const opening = async ({ name, email, country, codes, terms, pay, bill = /^Paper bill of lading/, finance }) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: /A new supplier/ }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", country);
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: /^Sea$/ }).click();
    await col.getByRole("button", { name: terms }).click();
    await col.getByRole("button", { name: pay }).click();
    if (finance) await col.getByRole("button", { name: finance }).click();
    if (bill) await col.getByRole("button", { name: bill }).click();
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.selectOption("#post", "spb").catch(() => {});
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: /^Open the file/ }).click();
    if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    return id;
  };
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);

  // ---- LED panels on open account: the supplier hands its documents to its forwarder at origin
  const leds = await opening({ name: "Ningbo Brightway Lighting Co., Ltd.", email: "export@brightway.example", country: "CN", codes: ["940542000000"], terms: /^CIF/, pay: /^Open account/ });
  let st = await until(col, (x) => !!fileOf(x, leds));
  const sup = Object.values(st.orgs).find((o) => o.name.en.startsWith("Ningbo Brightway"));
  const sp = await page("supplier"); const link = st.requests.find((r) => r.shipment === leds && r.to === sup?.id)?.token;
  await t.proformaOnLink(sp, link, "Chen Hao", { number: "BW-PI-26-1028", desc: "LED panel lights, 600 x 600 mm", hs: "940542000000", qty: 2400, unitPrice: 31, origin: "CN", bank: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", account: "6217 0040 0000 8812 1028" });
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  ok(/Does another company send your documents for you/.test(await sp.locator("#hand-over").innerText().catch(() => "")), "the supplier's link offers to hand its documents to another company");
  await sp.locator("#hand-over").getByRole("button", { name: /^Let it send them$/ }).first().click(); await sp.waitForTimeout(300);
  if (await sp.locator("#hand-to").count()) await sp.selectOption("#hand-to", "__new");
  await sp.fill("#hand-name", "Ningbo Ocean Link Logistics"); await sp.fill("#hand-email", "ops@oceanlink.example");
  await sp.locator("#hand-over").getByRole("button", { name: /^Hand them over$/ }).last().click(); await sp.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, leds)?.handedTo?.length);
  const fwd = fileOf(st, leds)?.handedTo?.[0]?.to;
  ok(!!fwd && st.orgs[fwd]?.email === "ops@oceanlink.example", `the supplier hands its documents to its forwarder (${JSON.stringify(fileOf(st, leds)?.handedTo)})`);
  // the link is between the supplier and its forwarder: the importer's screens don't carry it, the forwarder's e-mail does
  const fl = await t.mailTo("ops@oceanlink.example");
  ok(!!fl && /\/request\/\?t=/.test(fl), `the forwarder gets its own link by e-mail (${fl})`);
  const fp = await page("forwarder"); await fp.goto(t.local(fl)); await fp.waitForTimeout(1800);
  const fwdMain = await t.main(fp);
  ok(/Send the .* for Ningbo Brightway/.test(fwdMain), `the forwarder is told to send the supplier's documents for it (${fwdMain.slice(0, 120).replace(/\s+/g, " ")})`);
  // the supplier's rows it handed over say who sends them, with nothing to upload or reassign (audit C2)
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800);
  const handedRow = sp.locator("#asked li", { hasText: "Commercial invoice" }).first();
  const rowText = await handedRow.innerText().catch(() => "");
  ok(/Ningbo Ocean Link Logistics sends it for you/.test(rowText) && !(await handedRow.getByRole("button", { name: /^Upload$/ }).count()) && !/Who sends it/.test(await t.main(sp)),
    `the supplier's handed-over rows say the forwarder sends them, without Upload or "Who sends it?" (${rowText.replace(/\s+/g, " ").slice(0, 160)})`);
  await sp.screenshot({ path: `${t.OUT}/sharing-1-handed.png`, fullPage: true });

  // ---- the importer adds a second supplier's invoice on the same file
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${leds}#documents`); await col.waitForTimeout(1800);
  await col.getByRole("button", { name: /^Another supplier's invoice$/ }).click(); await col.waitForTimeout(300);
  await col.selectOption("#inv-supplier", "__new");
  await col.fill("#inv-name", "Yiwu Sunrise Trading Co., Ltd."); await col.fill("#inv-email", "sales@sunrise-trading.example"); await col.selectOption("#inv-country", "CN");
  // (its goods, picked in the EAEU tariff as the first supplier's were: the owner, 6 November)
  await t.pickGoods(col, ["950300100001"]);
  await col.getByRole("button", { name: /^Add its invoice$/ }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, leds)?.suppliers?.length);
  const b2 = fileOf(st, leds)?.suppliers?.[0];
  ok(!!b2 && st.orgs[b2]?.email === "sales@sunrise-trading.example" && st.requests.some((r) => r.shipment === leds && r.to === b2 && r.state === "open"), "a second supplier joins with its own link for its invoice and packing list");
  ok(fileOf(st, leds)?.lines?.some((l) => l.hs === "950300100001" && l.part === 2), "its goods stand in for its invoice, as the importer picked them");
  await col.screenshot({ path: `${t.OUT}/sharing-2-second-supplier.png`, fullPage: true });
  // the EAEU conformity report added to the list is asked of each supplier whose goods call for it, each for its own goods (manual
  // run M8, D542); the importer can still say which sends the first one, from its row under that supplier's heading
  // (audit C2: the heading had hidden the choice)
  await col.locator("li", { hasText: "Technical inspection report (EAEU conformity)" }).getByRole("button", { name: /^Ask .+ for it, each for its own goods$/ }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => (fileOf(x, leds)?.checklist?.filter((i) => i.type === "KTIR").length ?? 0) === 2);
  { const ktir = fileOf(st, leds)?.checklist?.filter((i) => i.type === "KTIR") ?? [];
    ok(ktir.some((i) => i.owner === fileOf(st, leds).exporter) && ktir.some((i) => i.owner === b2 && st.requests.some((r) => r.shipment === leds && r.to === b2 && r.keys.includes(i.key))),
      `both suppliers are asked for a EAEU conformity report, each for its own goods (${ktir.map((i) => `${st.orgs[i.owner]?.name.en}`).join(", ")})`); }
  const who = col.locator("li", { hasText: "Technical inspection report (EAEU conformity)" }).getByLabel("Who sends it");
  ok(await who.count() === 1, "the importer can say which supplier sends the EAEU conformity report");
  if (await who.count()) await who.selectOption(b2);
  st = await until(col, (x) => fileOf(x, leds)?.checklist?.find((i) => i.type === "KTIR")?.owner === b2);
  ok(fileOf(st, leds)?.checklist?.find((i) => i.type === "KTIR")?.owner === b2 && st.requests.some((r) => r.shipment === leds && r.to === b2 && r.keys.includes(fileOf(st, leds).checklist.find((i) => i.type === "KTIR").key)), "the second supplier is asked for the EAEU conformity report instead");
  // suppliers on one file are strangers (the owner, 9 November): the importer sees both; neither supplier sees the other,
  // its documents or the bill naming the first as shipper, and only the importer's side takes the other's invoice off
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${leds}`); await col.waitForTimeout(1800);
  ok(/Supplier\s+Yiwu Sunrise Trading/.test(await t.main(col)), "the importer's Who's on this file names the second supplier");
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${link}`); await sp.waitForTimeout(1800);
  const first = await t.main(sp);
  ok(!/Yiwu Sunrise|Take invoice 2 off/.test(first), "the first supplier's link shows nothing of the second supplier, and can't take its invoice off");
  const l2 = st.requests.find((r) => r.shipment === leds && r.to === b2 && r.state === "open")?.token;
  const p2 = await page("supplier2"); await p2.goto(`${B}/request/?t=${l2}`); await p2.waitForTimeout(1800);
  const second2 = await t.main(p2);
  ok(!!l2 && /Asked of you/.test(second2) && !/Ningbo|Oceanlink|bill of lading/i.test(second2), `the second supplier's link shows nothing of the first supplier, its forwarder or the bill (${second2.slice(0, 160).replace(/\s+/g, " ")})`);

  // ---- financed by trust receipt on a credit; the bank's decision recorded from its letter
  const desks = await opening({ name: "Foshan Grand Office Furniture Co., Ltd.", email: "export@grandoffice.example", country: "CN", codes: ["940330100000"], terms: /^CFR/, pay: /^Letter of credit/, finance: /^trust receipt/ });
  st = await until(col, (x) => !!fileOf(x, desks));
  ok(fileOf(st, desks)?.financing?.kind === "trust_receipt", `the importer asks for trust receipt as it opens the file (${JSON.stringify(fileOf(st, desks)?.financing)})`);
  // (the bank's decision needs its bank named on the file: the importer names Volga Credit Bank, asking it for the credit)
  await t.shareWithBank(col, PW.colleague, desks, { name: "Volga Credit Bank", email: "tradefinance@volgacredit.example", ask: ["Letter of credit"] });
  await until(col, (x) => !!fileOf(x, desks)?.bank);
  // (the financing sits under the step leading the page while it carries the importer's act, on its Documents tab
  // after: own-page.ts ownFilePage, D867)
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}`); await col.waitForTimeout(1800);
  const card = col.locator("#financing");
  await card.getByRole("button", { name: /^Granted$/ }).click(); await col.waitForTimeout(200);
  // the grant is recorded from the bank's letter, added first and seen by the importer and the bank only (owner, 3 Nov)
  await card.getByRole("button", { name: /^Add the bank's letter$/ }).click(); await col.waitForTimeout(500);
  await col.locator("input[type=file]").first().setInputFiles(t.file("Volga-trust receipt-approval.pdf", "Volga Credit Bank trust receipt approval BRG-TR-26-0412")); await col.waitForTimeout(1500);
  for (const [id, v] of [["#e-number", "BRG-TR-26-0412"], ["#e-date", new Date().toISOString().slice(0, 10)]]) if (await col.locator(id).count()) await col.fill(id, v);
  await col.getByRole("button", { name: /^Review and sign$/ }).first().click();
  await signHere(col, PW.colleague, /^Sign and send$/);
  st = await until(col, (x) => Object.values(x.docs ?? {}).some((d) => d.type === "FINLETTER" && d.shipment === desks));
  ok(Object.values(st.docs ?? {}).some((d) => d.type === "FINLETTER" && d.shipment === desks), "the importer adds Volga Credit Bank's letter granting the trust receipt, signed");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}`); await col.waitForTimeout(1800);
  await card.getByRole("button", { name: /^Granted$/ }).click(); await col.waitForTimeout(200);
  await col.fill("#fin-ref", "BRG-TR-26-0412");
  await card.getByRole("button", { name: /^Record it$/ }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, desks)?.financing?.answer);
  ok(fileOf(st, desks)?.financing?.answer?.granted && fileOf(st, desks)?.financing?.answer?.ref === "BRG-TR-26-0412", "the importer records the bank's trust receipt from its letter, under the bank's reference");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${desks}#documents`); await col.waitForTimeout(1800);
  ok(/Granted by/.test(await card.innerText().catch(() => "")), "the file says the financing is granted, once");
  await col.screenshot({ path: `${t.OUT}/sharing-3-financing.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
