// Who arranges the customs clearance, from an empty database: the importer opens a
// shipment by sea under CFR and leaves the clearance to its forwarder in Russia, new to Sila; the forwarder names the
// brokerage from its link, the importer's broker already: its appointment in force covers the shipment, which is asked
// of it at once with nothing for the importer to sign (the owner, 7 November); the broker takes the shipment. BASE=http://localhost:8080 node tests/e2e-live/clearance.cjs
const { T, K } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, main, until } = t;
  const { brk, col, brokerOrg } = await parties(t);

  // ---- the importer opens the shipment and leaves the clearance to its forwarder
  await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
  await col.getByRole("button", { name: T(/A new supplier/) }).click();
  await col.fill("#new-name", "Shenzhen Brightline Electronics"); await col.fill("#new-email", "export@brightline.example"); await col.selectOption("#new-country", "CN");
  // (an e-mail box: a phone shows the keyboard with @)
  ok(await col.getAttribute("#new-email", "type") === "email", "the new supplier's e-mail box is an e-mail box");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await t.pickGoods(col, ["9405420039"]);
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^Sea$/) }).click();
  await col.selectOption("#post", "spb");
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  await col.getByRole("button", { name: T(/^CFR/) }).click();
  await col.getByRole("button", { name: T(/^Open account/) }).click();
  await col.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
  ok(T(/Who arranges the customs clearance\?/).test(await main(col)), "the broker step asks who arranges the customs clearance");
  await col.getByRole("button", { name: T(/^Your forwarder/) }).click();
  await col.selectOption("#clr-org", "__new");
  await col.fill("#clr-name", "ООО «Невский Клиринг»"); await col.fill("#clr-email", "ops@spb-cd.example"); await col.selectOption("#clr-country", "RU");
  ok(T(/ООО «Невский Клиринг» is asked to name the customs broker/).test(await main(col)), "the summary says the forwarder names the broker");
  await col.getByRole("button", { name: T(/^Open the file/) }).click();
  await col.waitForURL(/trade\/shipment/, { timeout: 15000 }); await col.waitForTimeout(1500);
  const fileId = new URL(col.url()).searchParams.get("id");
  const opened = await until(col, (st) => st.shipments.some((x) => x.id === fileId && x.clearance));
  const s0 = opened.shipments.find((x) => x.id === fileId);
  const fwd = Object.values(opened.orgs).find((o) => [o.name.en, o.name.ru].includes("ООО «Невский Клиринг»"));
  ok(s0?.clearance?.by === fwd?.id && s0.clearance.as === "forwarder" && !s0.broker && !s0.awaitingBroker, `the file is opened with the clearance left to the forwarder (${JSON.stringify(s0?.clearance ?? null)})`);

  // ---- the forwarder names the brokerage from its link
  const tok = (await until(col, (st) => st.requests.some((r) => r.shipment === fileId && r.to === fwd?.id))).requests.find((r) => r.shipment === fileId && r.to === fwd?.id)?.token;
  const fp = await page("forwarder"); fp.link = tok;
  await fp.goto(`${B}/request/?t=${tok}`); await fp.waitForTimeout(1800);
  ok(T(/Name the customs broker for shipment/).test(await main(fp)), "the forwarder's link asks it to name the customs broker");
  await fp.getByRole("button", { name: T(/^Name the broker$/) }).click(); await fp.waitForTimeout(400);
  await fp.selectOption("#nb-broker", brokerOrg.id);
  await fp.getByRole("dialog").getByRole("button", { name: T(/^Name the broker$/) }).click(); await fp.waitForTimeout(1200);
  const named = await until(col, (st) => !!st.shipments.find((x) => x.id === fileId)?.clearance?.named);
  const asked = named.shipments.find((x) => x.id === fileId);
  ok(asked?.awaitingBroker === brokerOrg.id && !!asked?.brokerAskedAt, "the forwarder names the brokerage, the importer's broker already: the shipment is asked of it at once");

  // ---- nothing for the importer to sign: its appointment of the brokerage covers the shipment
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${fileId}`); await col.waitForTimeout(1800);
  ok(!T(/Confirm the broker|Sign the appointment/).test(await main(col)), "the importer has nothing to sign: its appointment in force covers the shipment");
  await t.takeShipment(brk, fileId);
  const done = await until(col, (st) => st.shipments.find((x) => x.id === fileId)?.broker === brokerOrg.id);
  ok(done.shipments.find((x) => x.id === fileId)?.broker === brokerOrg.id, "the broker takes the shipment: the file is its to declare");

  await t.finish();
})().catch(async (e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); if (t) await t.finish().catch(() => {}); process.exit(1); });
