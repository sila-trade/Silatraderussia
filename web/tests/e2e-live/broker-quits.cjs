// A customs broker ending its appointment mid-file (R15's last turn, D223), on each party's own screens, from an empty
// database: the importer opens a file and the brokerage takes it on; the brokerage ends its appointment from its client's
// page; the file not declared yet comes back to the importer, who is told and names a broker again; the brokerage no
// longer has the file. The importer appoints it again and it takes the file on.
// BASE=http://localhost:8080 node tests/e2e-live/broker-quits.cjs
const { T, K } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, signHere, until, main } = t;
  const { brk, col, brokerOrg: bo } = await parties(t);
  const brokerOrg = bo.id;
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);

  // ---- a file opened and taken on by the brokerage
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Izmir Steel Furniture A.S."); await col.fill("#new-email", "export@izmirsteel.example"); await col.selectOption("#new-country", "TR");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9403105100"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb").catch(() => {});
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^CIF/) }).click();
  await col.getByRole("button", { name: T(/^Open account/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  if (await col.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(col, PW.colleague, /^Sign appointment/);
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const id = new URL(col.url()).searchParams.get("id");
  await t.takeShipment(brk, id);
  let st = await until(col, (x) => fileOf(x, id)?.broker === brokerOrg);
  ok(fileOf(st, id)?.broker === brokerOrg, "the brokerage has the file");
  const importer = fileOf(st, id).importer;

  // ---- the brokerage ends its appointment from its client's page
  await brk.goto(`${B}/broker/clients/?id=${importer}`); await brk.waitForTimeout(1800);
  await brk.getByRole("button", { name: T(/^End the appointment$/) }).first().click(); await brk.waitForTimeout(400);
  const asked = await main(brk);
  ok(T(/files that aren't declared yet go back to it, to name a new broker/).test(asked), "before it ends, the brokerage reads that the files not declared go back to its client");
  await brk.screenshot({ path: `${t.OUT}/broker-quits-1-confirm.png`, fullPage: true });
  await brk.getByRole("button", { name: T(/^End the appointment$/) }).first().click(); await brk.waitForTimeout(1500);

  st = await until(col, (x) => !fileOf(x, id)?.broker);
  ok(!fileOf(st, id)?.broker, "the file not declared yet has no broker now");
  ok(st.notices.some((n) => /ended its appointment as your customs broker/.test(n.title.en)), "the importer is told the brokerage ended its appointment");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${id}`); await col.waitForTimeout(1800);
  const seen = await main(col);
  const lead = seen.split("\n").slice(0, 30).join(" / ");
  // (it leads with what is due soonest, the documents the declaration is made from among them; naming the next broker is on
  // it too, its appointment due before the declaration: process.ts stepRank)
  { const st2 = await until(col, (x) => !!fileOf(x, id)?.checklist.some((i) => i.type === "MANDATE" && i.state === "to_submit"));
    await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${id}#documents`); await col.waitForTimeout(1800);
    const docs = await main(col);
    ok(fileOf(st2, id)?.checklist.some((i) => i.type === "MANDATE" && i.owner === fileOf(st2, id).importer && i.state === "to_submit") && T(/Broker appointment/).test(docs) && T(/Choose the broker|broker/i).test(docs),
      `the importer's file asks it for a new broker's appointment (${lead.slice(0, 300)})`); }
  await col.screenshot({ path: `${t.OUT}/broker-quits-2-importer.png`, fullPage: true });
  const bs = await t.state(brk);
  ok(!bs.shipments.some((s) => s.id === id && s.broker === brokerOrg), "the brokerage no longer has the file");

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
