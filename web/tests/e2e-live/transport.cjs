// Two transport documents beyond the liner bill and the road consignment note (docs/build/WORKFLOW-GAPS.md §5.2, rows 13
// and 14), from an empty database: rice from India in bulk on a chartered vessel, under a charter party bill of lading
// (UCP 600 Art. 22) with the seller's weight certificate in place of a packing list; and LED panels from China by sea to
// Dammam and on by truck to Pogranichny, under one multimodal bill of lading from origin (UCP 600 Art. 19).
// BASE=http://localhost:8080 node tests/e2e-live/transport.cjs
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, main, signHere, until } = t;
  const { brk, col } = await parties(t);

  const opening = async (name, email, country, codes, choose) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: /A new supplier/ }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", country);
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await choose();
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
  };
  const open = async (post) => {
    await col.selectOption("#post", post).catch(() => {});
    await col.getByRole("button", { name: /^Continue/ }).click(); await col.waitForTimeout(400);
    await col.getByRole("button", { name: /^Open the file/ }).click();
    if (await col.getByLabel("Review and sign").waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
    await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
    const id = new URL(col.url()).searchParams.get("id");
    await t.takeShipment(brk, id);
    return id;
  };
  const items = (st, id) => st.shipments.find((s) => s.id === id)?.checklist ?? [];

  // ---- rice in bulk on a chartered vessel
  await opening("Kohinoor Agro Exports Pvt. Ltd.", "exports@kohinoor-agro.example", "IN", ["100630000000"], async () => {
    await col.getByRole("button", { name: /^Sea$/ }).click();
    await col.getByRole("button", { name: /^CFR/ }).click();
    await col.getByRole("button", { name: /^Open account/ }).click();
    await col.getByRole("button", { name: /^Paper bill of lading/ }).click(); await col.waitForTimeout(300);
    const bulk = col.getByRole("button", { name: /^In bulk, on a chartered vessel/ });
    ok(await bulk.count() > 0 && await col.getByRole("button", { name: /^In containers/ }).count() > 0, "on a paper bill, the opening asks whether the goods go in containers or in bulk on a chartered vessel");
    await bulk.click(); await col.waitForTimeout(300);
    ok(/In bulk on a chartered vessel: the transport document is a charter party bill of lading, and .* sends a weight certificate in place of a packing list/.test(await main(col)), "chosen, the form says what it means: a charter party bill, a weight certificate");
  });
  const bulkId = await open("spb");
  { const st = await until(col, (x) => x.shipments.some((s) => s.id === bulkId));
    const s = st.shipments.find((x) => x.id === bulkId), list = items(st, bulkId);
    ok(s?.bulk === true && list.find((i) => i.type === "BL")?.label.en === "Charter party bill of lading" && list.some((i) => i.type === "WEIGHT") && !list.some((i) => i.type === "PL"),
      `${bulkId} opens in bulk: a charter party bill of lading and a weight certificate, no packing list (${list.map((i) => i.label.en).join(", ")})`); }
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${bulkId}#documents`); await col.waitForTimeout(1800);
  ok(/Charter party bill of lading/.test(await main(col)) && /Weight certificate/.test(await main(col)), "the importer's file lists the charter party bill of lading and the weight certificate");
  await col.screenshot({ path: `${t.OUT}/transport-1-bulk.png`, fullPage: true });

  // ---- LED panels from China by sea to Dammam, then by truck, under one multimodal bill
  await opening("Ningbo Brightway Lighting Co., Ltd.", "export@brightway.example", "CN", ["940542000000"], async () => {
    await col.getByRole("button", { name: /^(Land|Road)$/ }).click();
    await col.getByRole("button", { name: /^CPT/ }).click();
    await col.getByRole("button", { name: /^Open account/ }).click(); await col.waitForTimeout(300);
    const fbl = col.getByRole("button", { name: /^Multimodal bill of lading/ });
    ok(await fbl.count() > 0 && await col.getByRole("button", { name: /^Road consignment note \(CMR\)/ }).count() > 0, "by road, the opening asks for the truck's consignment note or one multimodal bill from origin");
    await fbl.click(); await col.waitForTimeout(300);
    ok(/One multimodal bill of lading from origin covers the sea leg to the EAEU port and the road leg to the border/.test(await main(col)), "chosen, the form says what it means: both legs on one bill, its originals by courier or through the banks");
  });
  const mmId = await open("pogranichny");
  { const st = await until(col, (x) => x.shipments.some((s) => s.id === mmId));
    const s = st.shipments.find((x) => x.id === mmId), list = items(st, mmId);
    ok(s?.multimodal === true && list.find((i) => i.type === "FBL")?.label.en === "Multimodal bill of lading" && !list.some((i) => i.type === "CMR"),
      `${mmId} opens by road under one multimodal bill of lading, no road consignment note (${list.map((i) => i.label.en).join(", ")})`); }
  await col.screenshot({ path: `${t.OUT}/transport-2-multimodal.png`, fullPage: true });

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message); process.exit(1); });
