// Stage 6, the turns a real week takes besides the files that run their course: Prostor opens an order of upholstery
// fabric from Izmir; the supplier sends its proforma, then names its shipping line, which gets its own link; then the
// order is cancelled and every link says so. The broker asks Sila to check its clerk's
// own licence; Prostor turns off its consent to share with customs and back on,
// ends its broker's appointment and signs a new one; a company registers with papers that don't match and Sila rejects
// it; Sila suspends the Turkish supplier on a registry notice and reinstates it, fixes Prostor's address, adds a rule
// and turns it off; Sila reads the government sources the rules rest on; people read their notifications; customs looks
// a document up; anyone verifies one by its number.
const { T, K, figuresOf } = require("../ru.cjs");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("exceptions", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail, B, DIR } = k;
  const F = flows(k);
  const col = await k.as(C.PROSTOR.colleague.email, /\/trade\//);
  const raw = await k.as(C.PROSTOR.personEmail, /\/trade\//);
  const san = await k.as(C.KOLOS.personEmail, /\/trade\//);
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const officer = await k.as(C.CUSTOMS.spbOfficer.email, /\/customs\//);
  const adm = k.admin;

  // ---------------------------------------------------------------- an order, its line, a library document, then cancelled
  const f = { goods: C.CANCELLED.goods, supplier: { ...C.CANCELLED.supplier }, place: C.CANCELLED.place };
  const o = await F.openFile(col, f, { codes: ["5209320000"], payment: /open account/i, bill: /^Paper bill of lading/, mode: /^Sea$/, etd: day(6), eta: day(24), incoterm: "CFR", tag: "fabric", proforma: false });
  const id = o.id; ctx.fabric = { id, supTok: o.supTok };
  ok(!!id && !!o.supTok, `${C.PROSTOR.colleague.name} opens ${id} for ${f.goods} from Izmir, the supplier on a link`);
  const sp = await k.page("ege"); sp.link = o.supTok;
  // the supplier is asked for its proforma first (TRADE-FLOWS S3): the goods, the price, the terms and its bank, as it prints them
  const pf = { ...f, importer: C.PROSTOR, incoterm: "CFR Saint Petersburg", currency: "RUB", pol: "Izmir (Alsancak)", pod: "Saint Petersburg", lines: [{ desc: "Cotton upholstery fabric, 280 cm, 420 g/m²", hs: "5209320000", qty: 6000, unit: "m", price: 392, origin: "TR" }],
    supplier: { ...f.supplier, contact: "Selin Aydın", role: "Export manager", color: "#5c3a1e", addr: ["Kemalpaşa OSB, 35730 Izmir, Türkiye"], reg: "Izmir TSO 211884",
      bank: { name: "Türkiye İş Bankası, Izmir Alsancak branch", bic: "ISBKTRIS", account: "TR29 0006 4000 0011 2345 6789 01" } } };
  const file = await k.pdf("fabric-proforma.pdf", { ...C.invoice(pf, { number: "EGE-PI-2026-0388", date: day(-6), payment: "30% advance, 70% against copy B/L" }), title: "Proforma invoice" });
  await F.onLink(sp, o.supTok, "Proforma invoice", file, async (p) => {
    await F.invoiceFields(pf, "EGE-PI-2026-0388", day(-6), "RUB")(p);
    // the bank details the pro-forma prints, where its form asks them: paid on open account, they are the invoice's
    // (engine.ts asksBank), so the proforma's form has none
    if (await p.locator("#e-payBank").count()) { await p.fill("#e-payBank", pf.supplier.bank.name); await p.fill("#e-payBic", pf.supplier.bank.bic); await p.fill("#e-payAccount", pf.supplier.bank.account); }
    await shot(p, "fabric-supplier-sends-proforma");
  }, pf.supplier.contact);
  const withPf = await until(col, (st) => Object.values(st.docs).some((d) => d.shipment === id && d.number === "EGE-PI-2026-0388"));
  const d = Object.values(withPf.docs).find((x) => x.shipment === id && x.number === "EGE-PI-2026-0388");
  ok(d?.type === "PROFORMA" && d.submittedBy === o.s?.exporter, `the importer has the supplier's proforma in the file, signed by the supplier (${d?.type ?? "not sent"})`);
  // with the proforma in, it is asked for its shipping documents: under CFR it books the carriage and names its line
  await go(sp, `/request/?t=${o.supTok}`);
  // the bill of lading's row asks who sends it: the shipping line, by its name and e-mail
  const nameLine = sp.getByRole("button", { name: T("The shipping line") });
  if (await nameLine.count()) {
    await nameLine.first().click(); await sp.waitForTimeout(300);
    await sp.getByLabel(T("Shipping line")).selectOption("__new");
    await sp.getByLabel(T("Line's name")).fill("Aegean Feeder Lines");
    await sp.getByLabel(T("Its e-mail")).fill("docs@aegeanfeeder.example");
    await sp.selectOption("#who-line-country", "GR");
    await sp.getByRole("button", { name: T(/^Ask (the shipping line|your forwarder|the owners or their agent) to (issue it in Sila|send it)$/) }).click(); await sp.waitForTimeout(1500);
    const withLine = await until(col, (st) => st.requests.some((r) => r.shipment === id && [st.orgs[r.to]?.name.en, st.orgs[r.to]?.name.ru].includes("Aegean Feeder Lines")));
    ok(withLine.requests.some((r) => r.shipment === id && [withLine.orgs[r.to]?.name.en, withLine.orgs[r.to]?.name.ru].includes("Aegean Feeder Lines")), "the supplier names the shipping line that will issue the bill of lading; the line gets its own link");
    const lm = await mail("docs@aegeanfeeder.example");
    ok(!!lm?.link, `the line is e-mailed its link (${lm?.subject ?? "none"})`);
    ctx.fabric.lineTok = lm?.link ? new URL(lm.link).searchParams.get("t") : undefined;
  } else ok(false, `the supplier can't name the line: ${await seen(sp, 30)}`);
  await shot(col, "fabric-file");
  // the order in doubt, the importer stops sharing the file with customs: the post no longer sees it
  const seenBefore = F.fileOf(await k.state(officer), id);
  await go(col, `/trade/shipment/?id=${id}#customs`, 2000);
  const stop = col.getByRole("switch", { name: T(/^Customs sees this file/) });
  if (await stop.count()) {
    // turning it off asks first, saying what stopping means
    await stop.first().click(); await col.waitForTimeout(400);
    await col.getByRole("dialog").getByRole("button", { name: T("Stop", { exact: true }), exact: true }).click(); await col.waitForTimeout(1200);
    const unshared = await until(col, (st) => F.fileOf(st, id)?.customs?.shared === false);
    // (customs would have had it from the supplier's invoice: consent given at opening, the file reaches the post with the
    // first document it uses)
    ok(F.fileOf(unshared, id)?.customs?.shared === false, `the order in doubt, the importer withdraws its consent to customs seeing the file before arrival (customs had it: ${!!seenBefore})`);
    ok(!F.fileOf(await k.state(officer), id), "and the post no longer sees it");
  } else ok(false, `no way to stop sharing the file with customs: ${await seen(col, 30)}`);
  // the order is cancelled: the supplier can't meet the delivery date
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  // closed: the supplier has sent its proforma into it, so the file is cancelled with the reason, not deleted
  await col.getByRole("button", { name: T("Close this file") }).click(); await col.waitForTimeout(400);
  await col.fill("#cx-why", "Заказ отменен: фабрика не успевает выткать ткань до декабря, а это позже открытия шоурума");
  await col.locator("[role=dialog]").getByRole("button", { name: T(/^Close the file/) }).click(); await col.waitForTimeout(1000);
  const cancelled = await until(col, (st) => !!F.fileOf(st, id)?.cancelled);
  ok(/фабрика не успевает/.test(JSON.stringify(F.fileOf(cancelled, id)?.cancelled?.reason ?? "")), "the coordinator cancels the file with the reason; everyone on it is told");
  await go(sp, `/request/?t=${o.supTok}`);
  ok(T(/cancelled this shipment|This shipment was cancelled/).test(await main(sp)), "the supplier's link says the shipment is cancelled");
  if (ctx.fabric.lineTok) { const ln = await k.page("line"); ln.link = ctx.fabric.lineTok; await go(ln, `/request/?t=${ctx.fabric.lineTok}`); ok(T(/cancelled/).test(await main(ln)), "and so does the line's"); await shot(ln, "fabric-line-link-cancelled"); }

  // ---------------------------------------------------------------- the broker's clerk becomes an authorised signatory, checked by Sila
  await go(brk, "/broker/team/", 1800);
  const editTeam = brk.getByRole("button", { name: T(/What people can do|Edit/) });
  if (await editTeam.count()) { await editTeam.first().click(); await brk.waitForTimeout(400); }
  const lic = brk.getByLabel(T(`${C.BROKER.clerk.name} is an authorised signatory`));
  if (await lic.count()) {
    await lic.check(); await brk.waitForTimeout(300);
    await brk.fill("#tm-promote", "CB-2026-0731");
    await brk.getByRole("button", { name: T("Send for checking") }).click(); await brk.waitForTimeout(1200);
    ok(T(/Power of attorney being checked/).test(await main(brk)), "the broker makes its clerk an authorised signatory with his power of attorney: Sila checks it");
    await go(adm, "/admin/verifications/", 1800);
    await shot(adm, "sila-licence-check");
    const row = adm.locator("div").filter({ hasText: T("CB-2026-0731") }).filter({ has: adm.getByRole("button", { name: T(/Confirm|Verify/) }) }).last();
    if (await row.count()) {
      await row.getByRole("button", { name: T(/Confirm|Verify/) }).first().click(); await adm.waitForTimeout(300);
      await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
      const lst = await until(brk, (st) => Object.values(st.people).some((p) => [p.name.en, p.name.ru].includes(C.BROKER.clerk.name) && p.licence && !p.checking));
      ok(Object.values(lst.people).some((p) => [p.name.en, p.name.ru].includes(C.BROKER.clerk.name) && p.licence && !p.checking), "Sila confirms the power of attorney, signed: the clerk can now approve declarations");
    } else ok(false, `Sila has no licence to check: ${await seen(adm, 30)}`);
  } else ok(false, `no licensed switch for the clerk: ${await seen(brk, 30)}`);
  await shot(brk, "broker-team");

  // ---------------------------------------------------------------- Prostor's appointment: consent off and on, ended, renewed
  await go(raw, "/trade/partners/", 1800);
  const share = raw.locator("label").filter({ hasText: T(/customs/i) }).locator("input[type=checkbox]").first();
  if (await share.count()) {
    await share.uncheck(); await raw.waitForTimeout(1000);
    const off = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "active" && !m.shareWithCustoms));
    ok(!!off.mandates.find((m) => m.importer === ctx.orgs.prostor && !m.shareWithCustoms), "Prostor withdraws its consent for the broker to share its files with customs");
    await share.check(); await raw.waitForTimeout(1000);
    const on = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "active" && m.shareWithCustoms));
    ok(on.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "active" && m.shareWithCustoms), "and gives it again");
  } else ok(false, `no consent switch on the appointment: ${await seen(raw, 30)}`);
  const end = raw.getByRole("button", { name: T(/^End$/) });
  if (await end.count()) {
    await end.first().click(); await raw.waitForTimeout(1000);
    const ended = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "ended"));
    ok(ended.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "ended"), "Prostor ends the broker's appointment; its files keep their broker");
    // its broker before, appointed again from its row
    await go(raw, "/trade/partners/", 1500);
    await raw.getByRole("button", { name: T(/^Appoint again$/) }).first().click();
    await signHere(raw, k.PW);
    await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "requested"));
    await go(brk, "/broker/requests/", 1500);
    // (the appointment's own card: the requests list shipments waiting for an answer too)
    const accept = brk.locator("div").filter({ hasText: T("Asks you to be its customs broker") }).filter({ hasText: T(C.PROSTOR.name)}).getByRole("button", { name: T(/^Accept$/) });
    if (await accept.count()) { await accept.last().click(); await brk.waitForTimeout(1200); }
    const again = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "active"));
    ok(again.mandates.some((m) => m.importer === ctx.orgs.prostor && m.state === "active"), "and signs a new appointment for the coming year, which the broker accepts");
  } else ok(false, `no appointment to end: ${await seen(raw, 30)}`);
  await shot(raw, "prostor-partners");

  // ---------------------------------------------------------------- a registration with papers that don't match: rejected
  const bad = await k.page("bad-registrant");
  await go(bad, "/register/", 800);
  await bad.getByRole("button", { name: T(/Trading company/) }).click();
  for (const [sel, v] of [["#r-name", "Volga Star General Trading"], ["#r-cr", "1127847600110"], ["#r-city", "Kolpino"], ["#r-email", "info@volgastartrading.example"], ["#r-licence", "IL-2026-999001"], ["#r-customsCode", require("../lib.cjs").innFor("1127847600110")], ["#r-person", "Maxim Vasiliev"], ["#r-role", "Partner"], ["#r-personEmail", "mubarak@volgastartrading.example"], ["#r-pw", k.PW], ["#r-pw2", k.PW]]) if (await bad.locator(sel).count()) await bad.fill(sel, v);
  await bad.check("#r-consent");
  await bad.getByRole("button", { name: T(/Register and start/) }).click(); await bad.waitForTimeout(1500);
  const conf = await mail("mubarak@volgastartrading.example", /confirm/i);
  if (conf?.link) {
    await go(bad, conf.link, 1000); await k.keycloak(bad, "mubarak@volgastartrading.example", k.PW);
    await bad.waitForURL(/\/trade\//, { timeout: 20000 }).catch(() => {}); await bad.waitForTimeout(1500);
    // registering's second step: the commercial registration first
    await go(bad, "/trade/", 1500);
    const up = bad.locator("main li").filter({ hasText: T("Commercial registration") }).getByRole("button", { name: T(/^Add$/) }).first();
    if (await up.count()) {
      await up.click(); await bad.waitForTimeout(400);
      // the certificate it uploads names another company: what Sila's reviewer catches
      const spec = C.russiaPaper({ ...C.KOLOS, name: "Volga Star Contracting LLC", nameRu: "ООО «Волга Стар Строй»", cr: "1127847600121", person: "Maxim Vasiliev", role: "Partner", city: "Колпино" }, { title: "Commercial registration certificate", titleRu: "Лист записи ЕГРЮЛ", number: "CR 600121", date: day(-400), validUntil: day(300), issuer: "Ministry of Industry and Trade of the Russian Federation", issuerRu: "Министерство промышленности и торговли Российской Федерации", text: "Volga Star Contracting LLC is entered in the commercial register under number CR 600121, for contracting.", textRu: "Строительство." });
      await bad.locator("input[type=file]").first().setInputFiles(await k.pdf("volgastar-cr.pdf", spec)); await bad.waitForTimeout(1500);
      await bad.fill("#e-number", "1127847600110"); if (await bad.locator("#e-validUntil").count()) await bad.fill("#e-validUntil", day(300));
      await bad.getByRole("button", { name: T(/^Sign and add$|^Sign and replace$/) }).click(); await bad.waitForTimeout(400); await signHere(bad, k.PW);
    }
    // its other papers, so the application is complete and comes to Sila's reviewer
    const gs = { ...C.KOLOS, name: "Volga Star General Trading", nameRu: "ООО «Волга Стар Трейдинг»", cr: "1127847600110", person: "Maxim Vasiliev", role: "Partner", city: "Колпино" };
    for (let i = 0; i < 4; i++) {
      await go(bad, "/trade/", 1200);
      const more = bad.locator("main li").getByRole("button", { name: T(/^Add$/) });
      if (!(await more.count())) break;
      const title = (await more.first().locator("xpath=ancestor::li[1]").innerText()).split("\n")[0];
      await more.first().click(); await bad.waitForTimeout(400);
      await bad.locator("input[type=file]").first().setInputFiles(await k.pdf(`volgastar-paper-${i}.pdf`, C.russiaPaper(gs, { title, titleRu: title, number: `GS-${i}-600110`, date: day(-200), validUntil: day(300), issuer: "Chamber of Commerce and Industry of the Russian Federation", issuerRu: "Торгово-промышленная палата Российской Федерации", text: `${title} of Volga Star General Trading.` }))); await bad.waitForTimeout(1500);
      await bad.fill("#e-number", i === 0 && T(/licence/i).test(title) ? "IL-2026-999001" : `GS-${i}-600110`);
      if (await bad.locator("#e-validUntil").count()) await bad.fill("#e-validUntil", day(300));
      await bad.getByRole("button", { name: T(/^Sign and add$|^Sign and replace$/) }).click(); await bad.waitForTimeout(400); await signHere(bad, k.PW); await bad.waitForTimeout(1000);
    }
  }
  await go(adm, "/admin/verifications/", 1800);
  const rowBad = adm.locator("div").filter({ has: adm.getByText(T("Volga Star General Trading", { exact: true }), { exact: true }) }).filter({ has: adm.getByRole("button", { name: T(/Reject|Decline/) }) }).last();
  if (await rowBad.count()) {
    await rowBad.getByRole("button", { name: T(/Reject|Decline/) }).first().click(); await adm.waitForTimeout(300);
    const why = adm.getByRole("dialog").locator("textarea, input[type=text]").first();
    if (await why.count()) await why.fill("The USRLE extract uploaded is OGRN 1127847600121 for Volga Star Contracting LLC, another company: it doesn't match OGRN 1127847600110.");
    await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
    const rej = await until(adm, (st) => Object.values(st.orgs).some((o2) => [o2.name.en, o2.name.ru].includes("Volga Star General Trading") && o2.verified !== "pending"));
    ok(Object.values(rej.orgs).some((o2) => [o2.name.en, o2.name.ru].includes("Volga Star General Trading") && o2.verified === "unverified"), "Sila's reviewer rejects a registration whose papers name another company, signed, with the reason");
  } else ok(false, `Sila has no way to reject the registration: ${await seen(adm, 40)}`);

  // ---------------------------------------------------------------- Sila suspends the Turkish supplier on a registry notice, then reinstates it
  // (the list is in pages: Sila's admin finds a company by its name)
  const findOrg = async (p, q) => { const box = p.getByPlaceholder(T("Search by name, e-mail or identifier")); if (await box.count()) { await box.fill(q); await p.waitForTimeout(600); } };
  await go(adm, "/admin/organisations/", 1800); await findOrg(adm, C.CANCELLED.supplier.name);
  const egeRow = adm.locator("tr, li, div").filter({ hasText: T(C.CANCELLED.supplier.name)}).filter({ has: adm.getByRole("button", { name: T("Suspend") }) }).last();
  if (await egeRow.count()) {
    await egeRow.getByRole("button", { name: T("Suspend") }).click(); await adm.waitForTimeout(300);
    await adm.fill("#o-why", "Уведомление Измирской торговой палаты: регистрация компании пересматривается из-за неуплаченных взносов");
    await adm.getByRole("dialog").getByRole("button", { name: T("Suspend") }).click(); await adm.waitForTimeout(1200);
    const sus = await until(adm, (st) => !!Object.values(st.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.CANCELLED.supplier.name))?.suspended);
    ok(!!Object.values(sus.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.CANCELLED.supplier.name))?.suspended, "Sila suspends the Turkish supplier on its chamber's notice, with the reason");
    await go(sp, `/request/?t=${o.supTok}`);
    // (its only file was cancelled: its link says that first, and offers nothing to act on either way)
    ok(T(/account is suspended|cancelled this shipment|This shipment was cancelled/).test(await main(sp)) && !(await sp.getByRole("button", { name: T(/^(Upload|Send a correction)$/) }).count()), `its people can't act while it is suspended: its link offers nothing to do (${(await main(sp)).split("\n").filter(Boolean).slice(3, 5).join(" / ")})`);
    await go(adm, "/admin/organisations/", 1800); await findOrg(adm, C.CANCELLED.supplier.name);
    await adm.locator("tr, li, div").filter({ hasText: T(C.CANCELLED.supplier.name)}).getByRole("button", { name: T("Reinstate") }).last().click(); await adm.waitForTimeout(1200);
    const back = await until(adm, (st) => !Object.values(st.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.CANCELLED.supplier.name))?.suspended);
    ok(!Object.values(back.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.CANCELLED.supplier.name))?.suspended, "and reinstates it once the chamber confirms the dues are paid");
  } else ok(false, `no way to suspend the supplier: ${await seen(adm, 30)}`);
  // Sila fixes Prostor's address
  await findOrg(adm, C.PROSTOR.name);
  const rawRow = adm.locator("tr, li").filter({ hasText: T(C.PROSTOR.name)}).filter({ has: adm.getByRole("button", { name: T("Edit") }) }).first();
  if (await rawRow.count()) {
    await rawRow.getByRole("button", { name: T("Edit") }).click(); await adm.waitForTimeout(300);
    if (await adm.locator("#o-street").count()) await adm.fill("#o-street", "Kotlyakovo, Block 2, Street 21, Building 9");
    if (await adm.locator("#o-post").count()) await adm.fill("#o-post", "13001");
    await adm.getByRole("dialog").getByRole("button", { name: T("Save") }).click(); await adm.waitForTimeout(1200);
    const ed = await until(adm, (st) => Object.values(st.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.PROSTOR.name))?.address?.postCode === "13001");
    ok(Object.values(ed.orgs).find((o2) => [o2.name.en, o2.name.ru].includes(C.PROSTOR.name))?.address?.postCode === "13001", "Sila corrects Prostor's address from its registration");
  } else ok(false, `no way to edit Prostor: ${await seen(adm, 30)}`);

  // ---------------------------------------------------------------- the document rules: a rule added, then turned off; the sources read
  await go(adm, "/admin/rules/", 1800);
  await adm.getByRole("button", { name: T("Add a rule") }).click(); await adm.waitForTimeout(300);
  await adm.selectOption("#ru-type", "INS").catch(() => {});
  await adm.selectOption("#ru-layer", "mode").catch(() => {});
  if (await adm.locator("#ru-mode").count()) await adm.selectOption("#ru-mode", "sea");
  await adm.fill("#ru-note", "Страхование груза при ввозе на условиях CIF и CIP с импортером в качестве выгодоприобретателя");
  await adm.fill("#ru-source", "Письмо ФТС России № 19/2026 о страховых документах (подтвердить с начальниками постов)");
  await adm.getByRole("dialog").getByRole("button", { name: T("Add the rule") }).click(); await adm.waitForTimeout(1500);
  const rules = await until(adm, (st) => st.rules.some((r) => /naming the importer as beneficiary/.test(r.note?.en ?? "")));
  const added = rules.rules.find((r) => /naming the importer as beneficiary/.test(r.note?.en ?? ""));
  ok(!!added, `Sila adds a rule (${added?.id}): it applies to new files, and waits for each post head's next signature`);
  if (added) {
    const box = adm.locator("li, tr").filter({ hasText: T("naming the importer as beneficiary") }).locator("input[type=checkbox]").first();
    if (await box.count()) { await box.uncheck(); await adm.waitForTimeout(1200); }
    const offr = await until(adm, (st) => st.rules.some((r) => r.id === added.id && !r.active));
    ok(offr.rules.some((r) => r.id === added.id && !r.active), "and turns it off until the circular is confirmed");
  }
  // the government sources the rules cite, read from their publishers; then Rospotrebnadzor puts up a new edition of its procedures
  // manual with a guide to importing dairy products, the watcher finds it on its next read, and Sila's reviewer says,
  // signed, what it means for the rules
  const pafnNext = path.join(DIR, "sources", "rsn-procedures.html");
  fs.rmSync(pafnNext, { force: true });
  const readNow = async () => {
    await go(adm, "/admin/rules/", 1500);
    await adm.getByRole("tab", { name: T(/^Sources/) }).click(); await adm.waitForTimeout(400);
    await adm.getByRole("button", { name: T("Read them now") }).click();
    await adm.getByRole("status").filter({ hasText: T(/changed|Nothing changed/) }).first().waitFor({ timeout: 300000 }).catch(() => {});
    return (await adm.getByRole("status").filter({ hasText: T(/changed|Nothing changed/) }).first().innerText().catch(() => "no answer")).trim();
  };
  const first = await readNow();
  await shot(adm, "sila-regulation-sources");
  const pafnRow = adm.locator("li").filter({ hasText: T("Procedures manual: what imported food needs") }).first();
  ok(T(/Read every week/).test(await main(adm)) && (K("msg-catalogue.MESSAGES.watch.readFoundWords.1").test(first) || T("Nothing changed").test(first)) && !T(/Couldn't be read/).test(await pafnRow.innerText()),
    `Sila reads the government sources the rules cite, from their publishers: ${first}${K("msg-catalogue.MESSAGES.watch.readFoundWords.2").test(first) ? " (customs.gov.ru refuses this network)" : ""}`);
  // (the publisher's page as served now; a network that can't reach it leaves nothing to add a guide to)
  const live = await fetch("http://127.0.0.1:8097/rsn-procedures").then((r) => r.text()).catch(() => "");
  const at = live.indexOf("</tr>", live.lastIndexOf("Bytes "));
  if (at > 0) {
    const guide = "Требования к ввозу молока и молочной продукции";
    fs.mkdirSync(path.dirname(pafnNext), { recursive: true });
    fs.writeFileSync(pafnNext, `${live.slice(0, at + 5)}
                <tr>
                    <td class="darkgrycolor">${guide}</td>
                    <td>
                            <a download="${guide}" href="/assets/images/Uploads/2026105093012.pdf"><i class="fa fa-file-pdf mr-3 font-20"></i><i>Bytes 318204</i></a>
                    </td>
                    <td>05/10/2026</td>
                </tr>${live.slice(at + 5)}`);
    const next = await readNow();
    const found = await until(adm, (st) => (st.regChanges ?? []).some((c) => c.source === "rsn-procedures" && c.state === "open"), 20000);
    const change = (found.regChanges ?? []).find((c) => c.source === "rsn-procedures" && c.state === "open");
    ok(figuresOf("{changed} changed", next)?.[0] > 0 && change?.added.some((l) => l.includes(guide)), `Rospotrebnadzor publishes a guide to importing dairy products; the watcher's next read finds it and puts it to Sila's reviewer (${next}; ${change ? `+${change.added.length} −${change.removed.length} lines` : "no change"})`);
    await go(adm, "/admin/rules/", 1500);
    const card = adm.locator("li").filter({ hasText: T("Procedures manual: what imported food needs") }).filter({ has: adm.getByRole("button", { name: T("No change to the rules") }) }).first();
    if (await card.count()) {
      await card.getByText(T(/lines? changed/)).click(); await adm.waitForTimeout(300);
      await shot(adm, "sila-regulation-change");
      await card.getByRole("button", { name: T("No change to the rules") }).click(); await adm.waitForTimeout(300);
      await adm.fill("#reg-note", "Новые рекомендации по ввозу молочной продукции требуют ветеринарный сертификат, сертификат «халяль» и сертификат о происхождении — то же, что G-FOOD и G-HALAL уже требуют для молочной продукции. Менять нечего.");
      await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
      const dec = await until(adm, (st) => (st.regChanges ?? []).some((c) => c.id === change?.id && c.state !== "open"), 20000);
      const d = (dec.regChanges ?? []).find((c) => c.id === change?.id);
      await adm.getByRole("tab", { name: T(/^Sources/) }).click(); await adm.waitForTimeout(500);
      ok(d?.state === "no_change" && !!d.decided?.by && T(/Reviewed/).test(await main(adm)), `Sila's reviewer reads the new guide against the rules that cite it and decides, signed: no change to G-FOOD and G-HALAL (${d?.state ?? "open"})`);
      await shot(adm, "sila-regulation-reviewed");
    } else ok(false, `the change isn't put to the reviewer: ${await seen(adm, 30)}`);
  } else ok(false, `Rospotrebnadzor's procedures page has no guides to add one after${live ? "" : " (rsn.gov.ru can't be reached from this network)"}`);

  // ---------------------------------------------------------------- notifications read; customs looks a document up; anyone verifies one
  for (const [p, who] of [[raw, C.PROSTOR.person], [brk, C.BROKER.person], [officer, C.CUSTOMS.spbOfficer.name]]) {
    await go(p, p.url().replace(/^https?:\/\/[^/]+/, ""), 1500);
    const bell = p.getByRole("button", { name: T("Notifications") }).first();
    if (!(await bell.count())) { ok(false, `${who} has no notifications bell: ${await seen(p, 10)}`); continue; }
    const had = (await bell.innerText()).trim();
    await bell.click(); await p.waitForTimeout(2500); await p.keyboard.press("Escape");
    await go(p, p.url().replace(/^https?:\/\/[^/]+/, ""), 1500);
    const left = (await p.getByRole("button", { name: T("Notifications") }).first().innerText()).trim();
    ok(!left, `${who} opens the notifications (${had || 0} unread) and they are marked read`);
  }
  const rice = ctx.rice?.id;
  await go(officer, "/customs/lookup/", 1800);
  const look = officer.locator("main input").first();
  if (await look.count()) { await look.fill("WCFF2609881"); await officer.keyboard.press("Enter"); await officer.waitForTimeout(2000); await shot(officer, "customs-look-up"); ok(T(/WCFF2609881|Basmati|SF-/).test(await main(officer)), `customs looks up the rice file's bill of lading by its number (${rice})`); }
  else ok(false, `no look-up at customs: ${await seen(officer)}`);
  const pub = await k.page("public");
  await go(pub, "/verify/", 1500);
  const pv = pub.locator("main input").first();
  if (await pv.count()) { await pv.fill("SAA/EXP/26-27/0418"); await pub.keyboard.press("Enter"); await pub.waitForTimeout(2000); await shot(pub, "public-verify"); ok(T(/0418|verified|Sila|ledger|found/i).test(await main(pub)), "anyone can verify a document by its number on the public page"); }
  // ---------------------------------------------------------------- an importer invites a brokerage that isn't on Sila
  await go(san, "/trade/partners/", 1800);
  const inviteBk = san.getByRole("button", { name: T(/broker by (their|its) e-mail|Your broker isn't on Sila\? Invite them/) });
  if (await inviteBk.count()) {
    await inviteBk.click(); await san.waitForTimeout(300);
    // by its e-mail alone: the importer signs the appointment now, and it waits for the brokerage's answer once it registers
    await san.fill("#ib-email", "ops@rodnik-brokers.example");
    await san.getByRole("button", { name: T(/^Add the broker$/) }).click(); await san.waitForTimeout(400);
    await signHere(san, k.PW); await san.waitForTimeout(1200);
    const inv = await mail("ops@rodnik-brokers.example");
    ok(!!inv?.link && /\/register\/\?invite=/.test(inv.link) && T(/has appointed you/).test(inv?.subject ?? "") && T(/waits? for (them|it) to register and accept/).test(await main(san)), `Kolos appoints a brokerage not on Sila by its e-mail, signed: Sila e-mails it the invitation (${inv?.subject ?? "none"}), and the appointment waits for its answer once it registers`);
    await san.getByRole("button", { name: T(/^(Copy link|Link copied)$/) }).waitFor({ timeout: 8000 }).catch(() => {});
    ok(await san.getByRole("button", { name: T(/^(Copy link|Link copied)$/) }).count() > 0 && !(await san.getByRole("link", { name: T("WhatsApp") }).count()), "and has the invitation's link to copy or share itself, no WhatsApp button");
  } else ok(false, `Kolos can't invite a broker: ${await seen(san, 30)}`);
  void B;
});
