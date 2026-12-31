// The consolidation of 6 November, on each party's own screens, from an empty database: a file opened with goods from two
// suppliers, each with its goods picked in the EAEU tariff and each asked for its own invoice on its own link (a
// supplier's goods with the origin the importer states, never assumed); and a credit asked of another bank before the
// first issued it, the first bank's request withdrawn and the second asked with the same documents.
// BASE=http://localhost:8080 node tests/e2e-live/consolidation.cjs
const { T, K } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { parties, PW } = require("./parties.cjs");

let t;
(async () => {
  t = await start();
  const { B, ok, page, signHere, until, main } = t;
  const { brk, col } = await parties(t);
  const fileOf = (st, id) => st.shipments.find((s) => s.id === id);

  const opening = async ({ name, email, country, codes, terms, pay, others = [] }) => {
    await col.goto(`${B}/trade/new/`); await col.waitForTimeout(1500);
    await col.getByRole("button", { name: T(/A new supplier/) }).click();
    await col.fill("#new-name", name); await col.fill("#new-email", email); await col.selectOption("#new-country", country);
    await col.getByRole("button", { name: T(/^Continue/) }).click(); await col.waitForTimeout(400);
    await t.pickGoods(col, codes);
    for (const [k, o] of others.entries()) {
      await col.getByRole("button", { name: T(/^Add another supplier$/) }).click(); await col.waitForTimeout(300);
      await col.getByRole("combobox", { name: T("Which supplier") }).nth(k).selectOption("__new");
      await col.getByRole("textbox", { name: T("Company name") }).nth(k).fill(o.name);
      await col.getByRole("textbox", { name: T("Its e-mail") }).nth(k).fill(o.email);
      await col.getByRole("combobox", { name: T("Country") }).nth(k).selectOption(o.country);
      if (o.origin) await col.getByRole("combobox", { name: T(/^Where its goods are made$|^Its own country$/) }).nth(k).selectOption(o.origin);
      await t.pickGoods(col, o.codes, `goods-search-${k + 2}`);
    }
    if (others.length) await col.screenshot({ path: `${t.OUT}/consolidation-1-two-suppliers.png`, fullPage: true });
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

  // ---- desks and chairs from two suppliers, consolidated in one container at Nansha, on open account: the second is in
  // Vietnam, its chairs trucked to the consolidator, and the importer states where its goods are made
  const two = await opening({ name: "Foshan Desk Works Co., Ltd.", email: "export@foshandesk.example", country: "CN", codes: ["9403301100"], terms: /^CIF/, pay: /^Open account/,
    others: [{ name: "Hai Phong Office Seating Co., Ltd.", email: "sales@haiphongseating.example", country: "VN", origin: "VN", codes: ["9401390000"] }] });
  let st = await until(col, (x) => (fileOf(x, two)?.suppliers?.length ?? 0) > 0);
  const s = fileOf(st, two);
  const first = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Foshan Desk") || (o.name.ru ?? "").startsWith("Foshan Desk"))), second = Object.values(st.orgs).find((o) => (o.name.en.startsWith("Hai Phong Office") || (o.name.ru ?? "").startsWith("Hai Phong Office")));
  ok(!!second && s?.suppliers?.includes(second.id), `the file opens with the second supplier on it (${JSON.stringify(s?.suppliers)})`);
  ok(s?.lines?.some((l) => l.hs === "9401390000" && l.part === 2 && l.origin === "VN") && s?.lines?.some((l) => l.hs === "9403301100" && !l.part),
    `each supplier's goods stand in for its invoice, the second's made where the importer said (${JSON.stringify(s?.lines?.map((l) => [l.hs, l.part, l.origin]))})`);
  const inv2 = s?.checklist.find((i) => i.type === "INV" && i.part === 2);
  ok(!!inv2 && inv2.owner === second?.id, "the second supplier owes its own commercial invoice");
  const link2 = st.requests.find((r) => r.shipment === two && r.to === second?.id && r.state === "open")?.token;
  ok(!!link2 && !!(await t.mailTo("sales@haiphongseating.example")), "the second supplier is asked on its own link, by e-mail");
  const sp2 = await page("second supplier"); sp2.link = link2;
  await sp2.goto(`${B}/request/?t=${link2}`); await sp2.waitForTimeout(1800);
  const seen2 = await main(sp2);
  ok(T(/commercial invoice/i).test(seen2) && !/Foshan Desk Works/.test(seen2.split("\n").slice(0, 3).join(" ")), `its link asks its own invoice (${seen2.split("\n").slice(0, 4).join(" / ")})`);
  const v2 = await t.state(sp2);
  ok((fileOf(v2, two)?.lines ?? []).every((l) => l.part === 2), `the second supplier sees only its own goods (${JSON.stringify(fileOf(v2, two)?.lines?.map((l) => [l.hs, l.part]))})`);
  await sp2.screenshot({ path: `${t.OUT}/consolidation-2-second-link.png`, fullPage: true });
  const link1 = st.requests.find((r) => r.shipment === two && r.to === first?.id && r.state === "open")?.token;
  if (link1) {
    const sp1 = await page("first supplier"); sp1.link = link1;
    await sp1.goto(`${B}/request/?t=${link1}`); await sp1.waitForTimeout(1500);
    const v1 = await t.state(sp1);
    ok((fileOf(v1, two)?.lines ?? []).every((l) => !l.part), `the first supplier sees only its own goods (${JSON.stringify(fileOf(v1, two)?.lines?.map((l) => [l.hs, l.part]))})`);
  } else ok(false, "the first supplier has its link");

  // ---- a credit asked of Банк «Санкт-Петербург», then of Банк ВТБ instead before Банк «Санкт-Петербург» issued it
  const lc = await opening({ name: "Ningbo Brightway Lighting Co., Ltd.", email: "export@brightway.example", country: "CN", codes: ["9405420039"], terms: /^CFR/, pay: /^Letter of credit/ });
  await t.shareWithBank(col, PW.colleague, lc, { name: "Банк «Санкт-Петербург»", email: "tradefinance@bspb.example", ask: ["Letter of credit"] });
  st = await until(col, (x) => !!fileOf(x, lc)?.bank);
  const volgacredit = fileOf(st, lc)?.bank;
  const volgaLink = await t.bankLink(col, lc, "tradefinance@bspb.example");
  // beside the letter of credit step on the file's overview too, not only on the bank's card (the owner, 8 November)
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${lc}`); await col.waitForTimeout(1800);
  const guide = col.getByRole("heading", { name: T(/^How this import goes$/) }).locator("xpath=ancestor::div[contains(@class,'glass')][1]");
  ok(await guide.getByRole("button", { name: T(/^Ask another bank for the credit$/) }).count() > 0, "the overview offers another bank beside the letter of credit step");
  await col.goto("about:blank"); await col.goto(`${B}/trade/shipment/?id=${lc}#documents`); await col.waitForTimeout(1800);
  const another = col.locator("#bank").getByRole("button", { name: T(/^Ask another bank for the credit$/) });
  ok(await another.count() > 0, "the credit not issued yet, the importer may ask another bank for it");
  await another.first().click(); await col.waitForTimeout(400);
  const dlg = col.getByRole("dialog");
  await dlg.waitFor({ timeout: 10000 }).catch(() => {}); await col.waitForTimeout(300);
  const said = await dlg.innerText().catch(() => "");
  ok(T(/Your request to [^.]+ is withdrawn/).test(said), `the window says the first request is withdrawn and the new bank asked with the same documents (${said.split("\n").slice(0, 6).join(" / ")})`);
  if (await dlg.locator("#ab-which").count()) await dlg.locator("#ab-which").selectOption("__new");
  const named = await dlg.locator("#ab-name option").filter({ hasText: /^Банк ВТБ \(ПАО\)$/ }).count();
  if (named) await dlg.locator("#ab-name").selectOption({ label: "Банк ВТБ (ПАО)" }); else await dlg.locator("#ab-name").selectOption({ index: 2 });
  await dlg.locator("#ab-email").fill("tradefinance@vtb.example");
  await col.screenshot({ path: `${t.OUT}/consolidation-3-another-bank.png`, fullPage: true });
  await dlg.getByRole("button", { name: T(/^Ask this bank$/) }).click(); await col.waitForTimeout(1500);
  st = await until(col, (x) => !!fileOf(x, lc)?.bank && fileOf(x, lc).bank !== volgacredit);
  const now = fileOf(st, lc)?.bank;
  ok(!!now && now !== volgacredit, `the credit is now asked of the bank picked (${now && st.orgs[now]?.name.en})`);
  ok(!st.requests.some((r) => r.shipment === lc && r.to === volgacredit && r.state === "open"), "Банк «Санкт-Петербург»'s request is withdrawn");
  const nevaLink = await t.bankLink(col, lc, "tradefinance@vtb.example");
  ok(!!nevaLink, "the bank picked has its link to the file");
  if (nevaLink) {
    const gb = await page("Банк ВТБ"); await gb.goto(t.local(nevaLink)); await gb.waitForTimeout(2000);
    ok(T(/Letter of credit|letter of credit/).test(await main(gb)), `its link asks it for the credit (${(await main(gb)).split("\n").slice(0, 4).join(" / ")})`);
    await gb.screenshot({ path: `${t.OUT}/consolidation-4-second-bank.png`, fullPage: true });
  }
  if (volgaLink) {
    const bk = await page("Банк «Санкт-Петербург»"); await bk.goto(t.local(volgaLink)); await bk.waitForTimeout(2000);
    const was = await main(bk);
    ok(T(/This request was withdrawn/).test(was) && T(/The importer withdrew its request/).test(was) && !T(/Issue the letter of credit|Upload the letter of credit/).test(was),
      `Банк «Санкт-Петербург»'s link says the importer withdrew its request (${was.split("\n").slice(0, 4).join(" / ")})`);
    await bk.screenshot({ path: `${t.OUT}/consolidation-5-first-bank-withdrawn.png`, fullPage: true });
  }

  await t.finish();
})().catch(async (e) => { if (t) { console.log(t.out.join("\n")); } console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
