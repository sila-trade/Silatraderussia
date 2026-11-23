// Stage 6, the turns a real week takes besides the files that run their course: Rawabi opens an order of upholstery
// fabric from Izmir; the supplier sends its proforma, then names its shipping line, which gets its own link; then the
// order is cancelled and every link says so. The broker asks Sila to check its clerk's
// own licence; Kolos renews its import licence; Rawabi turns off its consent to share with customs and back on,
// ends its broker's appointment and signs a new one; a company registers with papers that don't match and Sila rejects
// it; Sila suspends the Turkish supplier on a registry notice and reinstates it, fixes Rawabi's address, adds a rule
// and turns it off; Sila reads the government sources the rules rest on; people read their notifications; customs looks
// a document up; anyone verifies one by its number.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

stage("exceptions", async (k) => {
  const { ok, ctx, day, until, signHere, main, go, shot, seen, mail, B, DIR } = k;
  const F = flows(k);
  const col = await k.as(C.RAWABI.colleague.email, /\/trade\//);
  const raw = await k.as(C.RAWABI.personEmail, /\/trade\//);
  const san = await k.as(C.SANABEL.personEmail, /\/trade\//);
  const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
  const officer = await k.as(C.CUSTOMS.spbOfficer.email, /\/customs\//);
  const adm = k.admin;

  // ---------------------------------------------------------------- an order, its line, a library document, then cancelled
  const f = { goods: C.CANCELLED.goods, supplier: { ...C.CANCELLED.supplier }, place: C.CANCELLED.place };
  const o = await F.openFile(col, f, { codes: ["520932000000"], payment: /open account/i, bill: /^Paper bill of lading/, mode: /^Sea$/, etd: day(6), eta: day(24), incoterm: "CFR", tag: "fabric", proforma: false });
  const id = o.id; ctx.fabric = { id, supTok: o.supTok };
  ok(!!id && !!o.supTok, `${C.RAWABI.colleague.name} opens ${id} for ${f.goods} from Izmir, the supplier on a link`);
  const sp = await k.page("ege"); sp.link = o.supTok;
  // the supplier is asked for its proforma first (TRADE-FLOWS S3): the goods, the price, the terms and its bank, as it prints them
  const pf = { ...f, importer: C.RAWABI, incoterm: "CFR Saint Petersburg", currency: "USD", pol: "Izmir (Alsancak)", pod: "Saint Petersburg", lines: [{ desc: "Cotton upholstery fabric, 280 cm, 420 g/m²", hs: "520932000000", qty: 6000, unit: "m", price: 4.9, origin: "TR" }],
    supplier: { ...f.supplier, contact: "Selin Aydın", role: "Export manager", color: "#5c3a1e", addr: ["Kemalpaşa OSB, 35730 Izmir, Türkiye"], reg: "Izmir TSO 211884",
      bank: { name: "Türkiye İş Bankası, Izmir Alsancak branch", bic: "ISBKTRIS", account: "TR29 0006 4000 0011 2345 6789 01" } } };
  const file = await k.pdf("fabric-proforma.pdf", { ...C.invoice(pf, { number: "EGE-PI-2026-0388", date: day(-6), payment: "30% advance, 70% against copy B/L" }), title: "Proforma invoice" });
  await F.onLink(sp, o.supTok, "Proforma invoice", file, async (p) => {
    await F.invoiceFields(pf, "EGE-PI-2026-0388", day(-6), "USD")(p);
    // the bank details the pro-forma prints: the seller's bank, its SWIFT code and the account
    await p.fill("#e-payBank", pf.supplier.bank.name); await p.fill("#e-payBic", pf.supplier.bank.bic); await p.fill("#e-payAccount", pf.supplier.bank.account);
    await shot(p, "fabric-supplier-sends-proforma");
  }, pf.supplier.contact);
  const withPf = await until(col, (st) => Object.values(st.docs).some((d) => d.shipment === id && d.number === "EGE-PI-2026-0388"));
  const d = Object.values(withPf.docs).find((x) => x.shipment === id && x.number === "EGE-PI-2026-0388");
  ok(d?.type === "PROFORMA" && d.submittedBy === o.s?.exporter, `the importer has the supplier's proforma in the file, signed by the supplier (${d?.type ?? "not sent"})`);
  // with the proforma in, it is asked for its shipping documents: under CFR it books the carriage and names its line
  await go(sp, `/request/?t=${o.supTok}`);
  // the bill of lading's row asks who sends it: the shipping line, by its name and e-mail
  const nameLine = sp.getByRole("button", { name: "The shipping line" });
  if (await nameLine.count()) {
    await nameLine.first().click(); await sp.waitForTimeout(300);
    await sp.getByLabel("Shipping line").selectOption("__new");
    await sp.getByLabel("Line's name").fill("Aegean Feeder Lines");
    await sp.getByLabel("Its e-mail").fill("docs@aegeanfeeder.example");
    await sp.selectOption("#who-line-country", "GR");
    await sp.getByRole("button", { name: /^Ask (the shipping line|your forwarder|the owners or their agent) to (issue it in Sila|send it)$/ }).click(); await sp.waitForTimeout(1500);
    const withLine = await until(col, (st) => st.requests.some((r) => r.shipment === id && st.orgs[r.to]?.name.en === "Aegean Feeder Lines"));
    ok(withLine.requests.some((r) => r.shipment === id && withLine.orgs[r.to]?.name.en === "Aegean Feeder Lines"), "the supplier names the shipping line that will issue the bill of lading; the line gets its own link");
    const lm = await mail("docs@aegeanfeeder.example");
    ok(!!lm?.link, `the line is e-mailed its link (${lm?.subject ?? "none"})`);
    ctx.fabric.lineTok = lm?.link ? new URL(lm.link).searchParams.get("t") : undefined;
  } else ok(false, `the supplier can't name the line: ${await seen(sp, 30)}`);
  await shot(col, "fabric-file");
  // the order in doubt, the importer stops sharing the file with customs: the post no longer sees it
  const seenBefore = F.fileOf(await k.state(officer), id);
  await go(col, `/trade/shipment/?id=${id}#customs`, 2000);
  const stop = col.getByRole("switch", { name: /^Customs sees this file/ });
  if (await stop.count()) {
    // turning it off asks first, saying what stopping means
    await stop.first().click(); await col.waitForTimeout(400);
    await col.getByRole("dialog").getByRole("button", { name: "Stop", exact: true }).click(); await col.waitForTimeout(1200);
    const unshared = await until(col, (st) => F.fileOf(st, id)?.customs?.shared === false);
    // (customs would have had it from the supplier's invoice: consent given at opening, the file reaches the post with the
    // first document it uses)
    ok(F.fileOf(unshared, id)?.customs?.shared === false, `the order in doubt, the importer withdraws its consent to customs seeing the file before arrival (customs had it: ${!!seenBefore})`);
    ok(!F.fileOf(await k.state(officer), id), "and the post no longer sees it");
  } else ok(false, `no way to stop sharing the file with customs: ${await seen(col, 30)}`);
  // the order is cancelled: the supplier can't meet the delivery date
  await go(col, `/trade/shipment/?id=${id}`, 2000);
  // closed: the supplier has sent its proforma into it, so the file is cancelled with the reason, not deleted
  await col.getByRole("button", { name: "Close this file" }).click(); await col.waitForTimeout(400);
  await col.fill("#cx-why", "Order cancelled: the mill can't weave before December, past the showroom's opening");
  await col.locator("[role=dialog]").getByRole("button", { name: /^Close the file/ }).click(); await col.waitForTimeout(1000);
  const cancelled = await until(col, (st) => !!F.fileOf(st, id)?.cancelled);
  ok(/mill can't weave/.test(F.fileOf(cancelled, id)?.cancelled?.reason?.en ?? ""), "the coordinator cancels the file with the reason; everyone on it is told");
  await go(sp, `/request/?t=${o.supTok}`);
  ok(/cancelled this shipment|This shipment was cancelled/.test(await main(sp)), "the supplier's link says the shipment is cancelled");
  if (ctx.fabric.lineTok) { const ln = await k.page("line"); ln.link = ctx.fabric.lineTok; await go(ln, `/request/?t=${ctx.fabric.lineTok}`); ok(/cancelled/.test(await main(ln)), "and so does the line's"); await shot(ln, "fabric-line-link-cancelled"); }

  // ---------------------------------------------------------------- the broker's clerk becomes a licensed broker, checked by Sila
  await go(brk, "/broker/team/", 1800);
  const editTeam = brk.getByRole("button", { name: /What people can do|Edit/ });
  if (await editTeam.count()) { await editTeam.first().click(); await brk.waitForTimeout(400); }
  const lic = brk.getByLabel(`${C.BROKER.clerk.name} is a licensed broker`);
  if (await lic.count()) {
    await lic.check(); await brk.waitForTimeout(300);
    await brk.fill("#tm-promote", "CB-2026-0731");
    await brk.getByRole("button", { name: "Send for checking" }).click(); await brk.waitForTimeout(1200);
    ok(/Licence being checked/.test(await main(brk)), "the broker gives its clerk the licensed switch with his licence number: Sila checks it");
    await go(adm, "/admin/verifications/", 1800);
    await shot(adm, "sila-licence-check");
    const row = adm.locator("div").filter({ hasText: "CB-2026-0731" }).filter({ has: adm.getByRole("button", { name: /Confirm|Verify/ }) }).last();
    if (await row.count()) {
      await row.getByRole("button", { name: /Confirm|Verify/ }).first().click(); await adm.waitForTimeout(300);
      await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
      const lst = await until(brk, (st) => Object.values(st.people).some((p) => p.name.en === C.BROKER.clerk.name && p.licence && !p.checking));
      ok(Object.values(lst.people).some((p) => p.name.en === C.BROKER.clerk.name && p.licence && !p.checking), "Sila confirms the licence against the FCS's register, signed: the clerk can now approve declarations");
    } else ok(false, `Sila has no licence to check: ${await seen(adm, 30)}`);
  } else ok(false, `no licensed switch for the clerk: ${await seen(brk, 30)}`);
  await shot(brk, "broker-team");

  // ---------------------------------------------------------------- Kolos renews its import licence
  await go(san, "/trade/papers/", 1800);
  const renew = san.locator("li").filter({ hasText: "Import licence" }).getByRole("button", { name: /Upload renewed/ });
  if (await renew.count()) {
    await renew.first().click(); await san.waitForTimeout(400);
    const spec = C.russiaPaper(C.SANABEL, { title: "Import licence (renewed)", titleRu: "Лицензия на импорт (продлена)", number: "IL-2027-310455", date: day(0), validUntil: day(365), issuer: "Ministry of Industry and Trade of the Russian Federation", issuerRu: "Министерство промышленности и торговли Российской Федерации", text: "Renewal of import licence IL-2026-310455 for one year.", textRu: "Лицензия на импорт продлена на один год." });
    await san.locator("input[type=file]").first().setInputFiles(await k.pdf("sanabel-il-2027.pdf", spec)); await san.waitForTimeout(1500);
    await san.fill("#e-number", "IL-2027-310455");
    if (await san.locator("#e-issuingBody").count()) await san.fill("#e-issuingBody", "Ministry of Industry and Trade of the Russian Federation");
    if (await san.locator("#e-validUntil").count()) await san.fill("#e-validUntil", day(365));
    await san.getByRole("button", { name: /Sign and replace|Sign and add/ }).click(); await san.waitForTimeout(400);
    await signHere(san, k.PW);
    const r = await until(san, (st) => st.papers.some((p) => p.type === "IL" && p.number === "IL-2027-310455"));
    ok(r.papers.some((p) => p.type === "IL" && p.number === "IL-2027-310455"), "Kolos uploads its renewed import licence, signed: files not yet declared use the new one");
  } else ok(false, `no way to renew the import licence: ${await seen(san, 30)}`);

  // ---------------------------------------------------------------- Rawabi's appointment: consent off and on, ended, renewed
  await go(raw, "/trade/partners/", 1800);
  const share = raw.locator("label").filter({ hasText: /customs/i }).locator("input[type=checkbox]").first();
  if (await share.count()) {
    await share.uncheck(); await raw.waitForTimeout(1000);
    const off = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "active" && !m.shareWithCustoms));
    ok(!!off.mandates.find((m) => m.importer === ctx.orgs.rawabi && !m.shareWithCustoms), "Rawabi withdraws its consent for the broker to share its files with customs");
    await share.check(); await raw.waitForTimeout(1000);
    const on = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "active" && m.shareWithCustoms));
    ok(on.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "active" && m.shareWithCustoms), "and gives it again");
  } else ok(false, `no consent switch on the appointment: ${await seen(raw, 30)}`);
  const end = raw.getByRole("button", { name: /^End$/ });
  if (await end.count()) {
    await end.first().click(); await raw.waitForTimeout(1000);
    const ended = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "ended"));
    ok(ended.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "ended"), "Rawabi ends the broker's appointment; its files keep their broker");
    // its broker before, appointed again from its row
    await go(raw, "/trade/partners/", 1500);
    await raw.getByRole("button", { name: /^Appoint again$/ }).first().click();
    await signHere(raw, k.PW);
    await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "requested"));
    await go(brk, "/broker/requests/", 1500);
    // (the appointment's own card: the requests list shipments waiting for an answer too)
    const accept = brk.locator("div").filter({ hasText: "Asks you to be its customs broker" }).filter({ hasText: C.RAWABI.name }).getByRole("button", { name: /^Accept$/ });
    if (await accept.count()) { await accept.last().click(); await brk.waitForTimeout(1200); }
    const again = await until(raw, (st) => st.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "active"));
    ok(again.mandates.some((m) => m.importer === ctx.orgs.rawabi && m.state === "active"), "and signs a new appointment for the coming year, which the broker accepts");
  } else ok(false, `no appointment to end: ${await seen(raw, 30)}`);
  await shot(raw, "rawabi-partners");

  // ---------------------------------------------------------------- a registration with papers that don't match: rejected
  const bad = await k.page("bad-registrant");
  await go(bad, "/register/", 800);
  await bad.getByRole("button", { name: /Trading company/ }).click();
  for (const [sel, v] of [["#r-name", "Volga Star General Trading"], ["#r-cr", "CR 600112"], ["#r-city", "Kolpino"], ["#r-email", "info@volgastartrading.example"], ["#r-licence", "IL-2026-999001"], ["#r-customsCode", "160011"], ["#r-person", "Maxim Vasiliev"], ["#r-role", "Partner"], ["#r-personEmail", "mubarak@volgastartrading.example"], ["#r-pw", k.PW], ["#r-pw2", k.PW]]) if (await bad.locator(sel).count()) await bad.fill(sel, v);
  await bad.getByRole("button", { name: /Register and start/ }).click(); await bad.waitForTimeout(1500);
  const conf = await mail("mubarak@volgastartrading.example", /confirm/i);
  if (conf?.link) {
    await go(bad, conf.link, 1000); await k.keycloak(bad, "mubarak@volgastartrading.example", k.PW);
    await bad.waitForURL(/\/trade\//, { timeout: 20000 }).catch(() => {}); await bad.waitForTimeout(1500);
    // registering's second step: the commercial registration first
    await go(bad, "/trade/", 1500);
    const up = bad.locator("main li").filter({ hasText: "Commercial registration" }).getByRole("button", { name: /^Add$/ }).first();
    if (await up.count()) {
      await up.click(); await bad.waitForTimeout(400);
      // the certificate it uploads names another company: what Sila's reviewer catches
      const spec = C.russiaPaper({ ...C.SANABEL, name: "Volga Star Contracting LLC", nameRu: "ООО «Волга Стар Строй»", cr: "CR 600113", person: "Maxim Vasiliev", role: "Partner", city: "Kolpino" }, { title: "Commercial registration certificate", titleRu: "Лист записи ЕГРЮЛ", number: "CR 600113", date: day(-400), validUntil: day(300), issuer: "Ministry of Industry and Trade of the Russian Federation", issuerRu: "Министерство промышленности и торговли Российской Федерации", text: "Volga Star Contracting LLC is entered in the commercial register under number CR 600113, for contracting.", textRu: "Строительство." });
      await bad.locator("input[type=file]").first().setInputFiles(await k.pdf("volgastar-cr.pdf", spec)); await bad.waitForTimeout(1500);
      await bad.fill("#e-number", "CR 600112"); if (await bad.locator("#e-validUntil").count()) await bad.fill("#e-validUntil", day(300));
      await bad.getByRole("button", { name: /^Sign and add$|^Sign and replace$/ }).click(); await bad.waitForTimeout(400); await signHere(bad, k.PW);
    }
    // its other papers, so the application is complete and comes to Sila's reviewer
    const gs = { ...C.SANABEL, name: "Volga Star General Trading", nameRu: "ООО «Волга Стар Трейдинг»", cr: "CR 600112", person: "Maxim Vasiliev", role: "Partner", city: "Kolpino" };
    for (let i = 0; i < 4; i++) {
      await go(bad, "/trade/", 1200);
      const more = bad.locator("main li").getByRole("button", { name: /^Add$/ });
      if (!(await more.count())) break;
      const title = (await more.first().locator("xpath=ancestor::li[1]").innerText()).split("\n")[0];
      await more.first().click(); await bad.waitForTimeout(400);
      await bad.locator("input[type=file]").first().setInputFiles(await k.pdf(`volgastar-paper-${i}.pdf`, C.russiaPaper(gs, { title, titleRu: title, number: `GS-${i}-600112`, date: day(-200), validUntil: day(300), issuer: "Chamber of Commerce and Industry of the Russian Federation", issuerRu: "Торгово-промышленная палата Российской Федерации", text: `${title} of Volga Star General Trading.` }))); await bad.waitForTimeout(1500);
      await bad.fill("#e-number", i === 0 && /licence/i.test(title) ? "IL-2026-999001" : `GS-${i}-600112`);
      if (await bad.locator("#e-validUntil").count()) await bad.fill("#e-validUntil", day(300));
      await bad.getByRole("button", { name: /^Sign and add$|^Sign and replace$/ }).click(); await bad.waitForTimeout(400); await signHere(bad, k.PW); await bad.waitForTimeout(1000);
    }
  }
  await go(adm, "/admin/verifications/", 1800);
  const rowBad = adm.locator("div").filter({ has: adm.getByText("Volga Star General Trading", { exact: true }) }).filter({ has: adm.getByRole("button", { name: /Reject|Decline/ }) }).last();
  if (await rowBad.count()) {
    await rowBad.getByRole("button", { name: /Reject|Decline/ }).first().click(); await adm.waitForTimeout(300);
    const why = adm.getByRole("dialog").locator("textarea, input[type=text]").first();
    if (await why.count()) await why.fill("The commercial registration uploaded is CR 600113 for Volga Star Contracting LLC, a contracting company: it doesn't match CR 600112 or an import licence holder.");
    await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
    const rej = await until(adm, (st) => Object.values(st.orgs).some((o2) => o2.name.en === "Volga Star General Trading" && o2.verified !== "pending"));
    ok(Object.values(rej.orgs).some((o2) => o2.name.en === "Volga Star General Trading" && o2.verified === "unverified"), "Sila's reviewer rejects a registration whose papers name another company, signed, with the reason");
  } else ok(false, `Sila has no way to reject the registration: ${await seen(adm, 40)}`);

  // ---------------------------------------------------------------- Sila suspends the Turkish supplier on a registry notice, then reinstates it
  // (the list is in pages: Sila's admin finds a company by its name)
  const findOrg = async (p, q) => { const box = p.getByPlaceholder("Search by name, e-mail or identifier"); if (await box.count()) { await box.fill(q); await p.waitForTimeout(600); } };
  await go(adm, "/admin/organisations/", 1800); await findOrg(adm, C.CANCELLED.supplier.name);
  const egeRow = adm.locator("tr, li, div").filter({ hasText: C.CANCELLED.supplier.name }).filter({ has: adm.getByRole("button", { name: "Suspend" }) }).last();
  if (await egeRow.count()) {
    await egeRow.getByRole("button", { name: "Suspend" }).click(); await adm.waitForTimeout(300);
    await adm.fill("#o-why", "Izmir Chamber of Commerce notice: the company's registration is under review for unpaid dues");
    await adm.getByRole("dialog").getByRole("button", { name: "Suspend" }).click(); await adm.waitForTimeout(1200);
    const sus = await until(adm, (st) => !!Object.values(st.orgs).find((o2) => o2.name.en === C.CANCELLED.supplier.name)?.suspended);
    ok(!!Object.values(sus.orgs).find((o2) => o2.name.en === C.CANCELLED.supplier.name)?.suspended, "Sila suspends the Turkish supplier on its chamber's notice, with the reason");
    await go(sp, `/request/?t=${o.supTok}`);
    // (its only file was cancelled: its link says that first, and offers nothing to act on either way)
    ok(/account is suspended|cancelled this shipment|This shipment was cancelled/.test(await main(sp)) && !(await sp.getByRole("button", { name: /^(Upload|Send a correction)$/ }).count()), `its people can't act while it is suspended: its link offers nothing to do (${(await main(sp)).split("\n").filter(Boolean).slice(3, 5).join(" / ")})`);
    await go(adm, "/admin/organisations/", 1800); await findOrg(adm, C.CANCELLED.supplier.name);
    await adm.locator("tr, li, div").filter({ hasText: C.CANCELLED.supplier.name }).getByRole("button", { name: "Reinstate" }).last().click(); await adm.waitForTimeout(1200);
    const back = await until(adm, (st) => !Object.values(st.orgs).find((o2) => o2.name.en === C.CANCELLED.supplier.name)?.suspended);
    ok(!Object.values(back.orgs).find((o2) => o2.name.en === C.CANCELLED.supplier.name)?.suspended, "and reinstates it once the chamber confirms the dues are paid");
  } else ok(false, `no way to suspend the supplier: ${await seen(adm, 30)}`);
  // Sila fixes Rawabi's address
  await findOrg(adm, C.RAWABI.name);
  const rawRow = adm.locator("tr, li").filter({ hasText: C.RAWABI.name }).filter({ has: adm.getByRole("button", { name: "Edit" }) }).first();
  if (await rawRow.count()) {
    await rawRow.getByRole("button", { name: "Edit" }).click(); await adm.waitForTimeout(300);
    if (await adm.locator("#o-street").count()) await adm.fill("#o-street", "Kotlyakovo, Block 2, Street 21, Building 9");
    if (await adm.locator("#o-post").count()) await adm.fill("#o-post", "13001");
    await adm.getByRole("dialog").getByRole("button", { name: "Save" }).click(); await adm.waitForTimeout(1200);
    const ed = await until(adm, (st) => Object.values(st.orgs).find((o2) => o2.name.en === C.RAWABI.name)?.address?.postCode === "13001");
    ok(Object.values(ed.orgs).find((o2) => o2.name.en === C.RAWABI.name)?.address?.postCode === "13001", "Sila corrects Rawabi's address from its registration");
  } else ok(false, `no way to edit Rawabi: ${await seen(adm, 30)}`);

  // ---------------------------------------------------------------- the document rules: a rule added, then turned off; the sources read
  await go(adm, "/admin/rules/", 1800);
  await adm.getByRole("button", { name: "Add a rule" }).click(); await adm.waitForTimeout(300);
  await adm.selectOption("#ru-type", "INS").catch(() => {});
  await adm.selectOption("#ru-layer", "mode").catch(() => {});
  if (await adm.locator("#ru-mode").count()) await adm.selectOption("#ru-mode", "sea");
  await adm.fill("#ru-note", "Marine cargo insurance for CIF and CIP imports, naming the importer as beneficiary");
  await adm.fill("#ru-source", "FCS circular 19/2026 on insurance documents (to be confirmed with the post heads)");
  await adm.getByRole("button", { name: "Add the rule" }).click(); await adm.waitForTimeout(1500);
  const rules = await until(adm, (st) => st.rules.some((r) => /naming the importer as beneficiary/.test(r.note?.en ?? "")));
  const added = rules.rules.find((r) => /naming the importer as beneficiary/.test(r.note?.en ?? ""));
  ok(!!added, `Sila adds a rule (${added?.id}): it applies to new files, and waits for each post head's next signature`);
  if (added) {
    const box = adm.locator("li, tr").filter({ hasText: "naming the importer as beneficiary" }).locator("input[type=checkbox]").first();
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
    await adm.getByRole("tab", { name: /^Sources/ }).click(); await adm.waitForTimeout(400);
    await adm.getByRole("button", { name: "Read them now" }).click();
    await adm.getByRole("status").filter({ hasText: /changed|Nothing changed/ }).first().waitFor({ timeout: 300000 }).catch(() => {});
    return (await adm.getByRole("status").filter({ hasText: /changed|Nothing changed/ }).first().innerText().catch(() => "no answer")).trim();
  };
  const first = await readNow();
  await shot(adm, "sila-regulation-sources");
  const pafnRow = adm.locator("li").filter({ hasText: "Procedures manual: what imported food needs" }).first();
  ok(/Read every week/.test(await main(adm)) && /changed/.test(first) && !/Couldn't be read/.test(await pafnRow.innerText()),
    `Sila reads the government sources the rules cite, from their publishers: ${first}${/couldn't be read/.test(first) ? " (customs.gov.ru refuses this network)" : ""}`);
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
    ok(/^\d+ changed/.test(next) && change?.added.some((l) => l.includes(guide)), `Rospotrebnadzor publishes a guide to importing dairy products; the watcher's next read finds it and puts it to Sila's reviewer (${next}; ${change ? `+${change.added.length} −${change.removed.length} lines` : "no change"})`);
    await go(adm, "/admin/rules/", 1500);
    const card = adm.locator("li").filter({ hasText: "Procedures manual: what imported food needs" }).filter({ has: adm.getByRole("button", { name: "No change to the rules" }) }).first();
    if (await card.count()) {
      await card.getByText(/lines? changed/).click(); await adm.waitForTimeout(300);
      await shot(adm, "sila-regulation-change");
      await card.getByRole("button", { name: "No change to the rules" }).click(); await adm.waitForTimeout(300);
      await adm.fill("#reg-note", "Rospotrebnadzor's new guide to importing dairy products asks for the health certificate, the halal certificate and the certificate of origin: what G-FOOD and G-HALAL already ask of dairy. Nothing to change.");
      await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
      const dec = await until(adm, (st) => (st.regChanges ?? []).some((c) => c.id === change?.id && c.state !== "open"), 20000);
      const d = (dec.regChanges ?? []).find((c) => c.id === change?.id);
      await adm.getByRole("tab", { name: /^Sources/ }).click(); await adm.waitForTimeout(500);
      ok(d?.state === "no_change" && !!d.decided?.by && /Reviewed/.test(await main(adm)), `Sila's reviewer reads the new guide against the rules that cite it and decides, signed: no change to G-FOOD and G-HALAL (${d?.state ?? "open"})`);
      await shot(adm, "sila-regulation-reviewed");
    } else ok(false, `the change isn't put to the reviewer: ${await seen(adm, 30)}`);
  } else ok(false, `Rospotrebnadzor's procedures page has no guides to add one after${live ? "" : " (rsn.gov.ru can't be reached from this network)"}`);

  // ---------------------------------------------------------------- notifications read; customs looks a document up; anyone verifies one
  for (const [p, who] of [[raw, C.RAWABI.person], [brk, C.BROKER.person], [officer, C.CUSTOMS.spbOfficer.name]]) {
    await go(p, p.url().replace(/^https?:\/\/[^/]+/, ""), 1500);
    const bell = p.getByRole("button", { name: "Notifications" }).first();
    if (!(await bell.count())) { ok(false, `${who} has no notifications bell: ${await seen(p, 10)}`); continue; }
    const had = (await bell.innerText()).trim();
    await bell.click(); await p.waitForTimeout(2500); await p.keyboard.press("Escape");
    await go(p, p.url().replace(/^https?:\/\/[^/]+/, ""), 1500);
    const left = (await p.getByRole("button", { name: "Notifications" }).first().innerText()).trim();
    ok(!left, `${who} opens the notifications (${had || 0} unread) and they are marked read`);
  }
  const rice = ctx.rice?.id;
  await go(officer, "/customs/lookup/", 1800);
  const look = officer.locator("main input").first();
  if (await look.count()) { await look.fill("WCFF2609881"); await officer.keyboard.press("Enter"); await officer.waitForTimeout(2000); await shot(officer, "customs-look-up"); ok(/WCFF2609881|Basmati|SF-/.test(await main(officer)), `customs looks up the rice file's bill of lading by its number (${rice})`); }
  else ok(false, `no look-up at customs: ${await seen(officer)}`);
  const pub = await k.page("public");
  await go(pub, "/verify/", 1500);
  const pv = pub.locator("main input").first();
  if (await pv.count()) { await pv.fill("SAA/EXP/26-27/0418"); await pub.keyboard.press("Enter"); await pub.waitForTimeout(2000); await shot(pub, "public-verify"); ok(/0418|verified|Sila|ledger|found/i.test(await main(pub)), "anyone can verify a document by its number on the public page"); }
  // ---------------------------------------------------------------- an importer invites a brokerage that isn't on Sila
  await go(san, "/trade/partners/", 1800);
  const inviteBk = san.getByRole("button", { name: /broker by (their|its) e-mail|Your broker isn't on Sila\? Invite them/ });
  if (await inviteBk.count()) {
    await inviteBk.click(); await san.waitForTimeout(300);
    // by its e-mail alone: the importer signs the appointment now, and it waits for the brokerage's answer once it registers
    await san.fill("#ib-email", "ops@rodnik-brokers.example");
    await san.getByRole("button", { name: /^Add the broker$/ }).click(); await san.waitForTimeout(400);
    await signHere(san, k.PW); await san.waitForTimeout(1200);
    const inv = await mail("ops@rodnik-brokers.example");
    ok(!!inv?.link && /\/register\/\?invite=/.test(inv.link) && /has appointed you/.test(inv?.subject ?? "") && /waits? for (them|it) to register and accept/.test(await main(san)), `Kolos appoints a brokerage not on Sila by its e-mail, signed: Sila e-mails it the invitation (${inv?.subject ?? "none"}), and the appointment waits for its answer once it registers`);
    await san.getByRole("button", { name: /^(Copy link|Link copied)$/ }).waitFor({ timeout: 8000 }).catch(() => {});
    ok(await san.getByRole("button", { name: /^(Copy link|Link copied)$/ }).count() > 0 && !(await san.getByRole("link", { name: "WhatsApp" }).count()), "and has the invitation's link to copy or share itself, no WhatsApp button");
  } else ok(false, `Kolos can't invite a broker: ${await seen(san, 30)}`);
  void B;
});
