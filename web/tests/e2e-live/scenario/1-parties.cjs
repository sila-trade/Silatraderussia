// Stage 1, every party, the way production starts: an empty database (the base scenario) and one Sila staff account.
// Sila's admin brings in customs (the heads of four posts and the pre-arrival desk), Rospotrebnadzor and Minpromtorg, and a shipping agent
// (banks aren't added: each works through the link the importer sends it); each head signs the post's document rules and manages its officers. Two importers and a brokerage
// register, confirm their e-mail, upload their papers (printed as the ministry and the chamber issue them) and are
// verified; each importer appoints the brokerage; the broker invites a client, who registers from the invitation.
// SCENARIO_PW=… BASE=http://localhost:8080 node tests/e2e-live/scenario/1-parties.cjs
const { stage } = require("./kit.cjs");
const C = require("./cast.cjs");
const { onboard } = require("./onboard.cjs");

stage("parties", async (k) => {
  const { B, ok, PW, ctx, day, until, signHere, main, go, shot, mail, seen } = k;
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "base", staff: { email: C.SILA.email, name: C.SILA.name, username: C.SILA.username, password: PW } }) });
  ok(reset.ok, "an empty database: the base scenario (Sila, customs, the agencies, the posts, the rules) and one Sila staff account");
  for (const key of Object.keys(ctx)) delete ctx[key];
  const adm = k.admin = await k.as("admin", /\/admin\/$/);
  ctx.adminReady = true;
  await shot(adm, "sila-admin-first-sign-in");

  // ---------------------------------------------------------------- an invitation, accepted from its e-mail
  const { accept, addPerson, register, papers, addColleague, verify, appoint } = onboard(k);

  // ---------------------------------------------------------------- customs: four heads of post and the pre-arrival desk
  const heads = {};
  for (const [key, who] of [["spb", C.CUSTOMS.spbHead], ["airport", C.CUSTOMS.airportHead], ["pogranichny", C.CUSTOMS.borderHead], ["novorossiysk", C.CUSTOMS.novorossiyskHead]]) {
    await addPerson("Customs", who);
    heads[key] = await accept(who.email, /\/customs\//);
  }
  await addPerson("Customs", C.CUSTOMS.desk);
  const desk = await accept(C.CUSTOMS.desk.email, /\/customs\//);
  await shot(adm, "sila-admin-organisations");

  // each head sets how much notice the post asks for; the document rules are the law's, the same at every post, with
  // nothing for a head to sign or switch
  for (const [key, p] of Object.entries(heads)) {
    if (!p) continue;
    await go(p, "/customs/post/");
    await p.fill("#notice", "3"); await p.waitForTimeout(300);
    const set = await until(p, (st) => st.posts?.[key]?.notice === 3);
    const page = await main(p);
    ok(!!set.posts?.[key]?.noticeBy && !/Sign the rules|Not signed/.test(page) && /the same at every post/.test(page), `the head of ${key} sets the post's notice; its document rules show as the law sets them`);
  }
  const sh = heads.spb;
  if (sh) await shot(sh, "customs-post-settings");

  // Saint Petersburg's head adds three officers; one moves to another post the same week and is removed
  const addOfficer = async (head, who) => {
    await go(head, "/customs/officers/", 1500);
    await head.getByRole("button", { name: /Add an officer/ }).click(); await head.waitForTimeout(300);
    await head.fill("#tm-name", who.name); await head.fill("#tm-email", who.email); await head.fill("#tm-title", who.title);
    await head.getByRole("button", { name: "Send the invitation" }).click(); await head.waitForTimeout(1500);
    return accept(who.email, /\/customs\//);
  };
  const officer = sh && await addOfficer(sh, C.CUSTOMS.spbOfficer);
  const valuer = sh && await addOfficer(sh, C.CUSTOMS.spbValuer);
  const leaver = sh && await addOfficer(sh, C.CUSTOMS.spbLeaver);
  if (sh && leaver) {
    await go(sh, "/customs/officers/", 1500);
    const row = sh.locator("li, tr").filter({ hasText: C.CUSTOMS.spbLeaver.name }).first();
    const remove = row.getByRole("button", { name: /Remove/ });
    if (await remove.count()) {
      await remove.first().click(); await sh.waitForTimeout(400);
      const confirm = sh.getByRole("dialog").getByRole("button", { name: /Remove/ });
      if (await confirm.count()) await confirm.first().click();
      await sh.waitForTimeout(1200);
      const gone = await until(sh, (st) => Object.values(st.people).some((p) => p.name.en === C.CUSTOMS.spbLeaver.name && p.left));
      ok(Object.values(gone.people).some((p) => p.name.en === C.CUSTOMS.spbLeaver.name && p.left), "the head removes an officer who moved to another post; their seat is gone");
      await go(leaver, "/customs/", 1500);
      ok(!/\/customs\/$/.test(leaver.url()) || /seat|signed out|sign in/i.test(await main(leaver).catch(() => "")), `the removed officer can't work at the post any more (${leaver.url()})`);
    } else ok(false, `no way to remove an officer: ${await seen(sh)}`);
    await shot(sh, "customs-officers");
  }
  const airportOfficer = heads.airport && await addOfficer(heads.airport, C.CUSTOMS.airportOfficer);

  // ---------------------------------------------------------------- the agencies
  // (no agency on Sila in the MVP: docs/build/MVP-PLAN.md §1)

  // ---------------------------------------------------------------- the directory: a shipping agent
  await go(adm, "/admin/organisations/", 1200);
  await adm.getByRole("button", { name: "Add a carrier or agent" }).click(); await adm.waitForTimeout(300); await adm.getByLabel("Sea", { exact: true }).check();
  await adm.fill("#n-en", C.DESKS.agent.name); await adm.fill("#n-ru", "Нева Бридж Шиппинг Эйдженсиз"); await adm.fill("#n-email", C.DESKS.agent.email); await adm.fill("#n-city", "Moscow");
  await adm.getByRole("button", { name: /^Add$/ }).click(); await adm.waitForTimeout(1200);
  const dir = await until(adm, (st) => Object.values(st.orgs).some((o) => o.name.en === C.DESKS.agent.name));
  ok(Object.values(dir.orgs).some((o) => o.name.en === C.DESKS.agent.name && o.kind === "carrier"), "Sila adds a shipping agent to the directory");

  // ---------------------------------------------------------------- companies register themselves

  const brk = await register(C.BROKER);
  await papers(brk, C.BROKER, "/broker");
  const clerk = await addColleague(brk, "/broker", C.BROKER.clerk);
  const san = await register(C.SANABEL);
  await papers(san, C.SANABEL, "/trade");
  const sanCol = await addColleague(san, "/trade", C.SANABEL.colleague);
  const raw = await register(C.RAWABI);
  await papers(raw, C.RAWABI, "/trade");
  const rawCol = await addColleague(raw, "/trade", C.RAWABI.colleague);

  // ---------------------------------------------------------------- Sila's reviewer verifies each, signed
  await go(adm, "/admin/verifications/", 1500);
  await shot(adm, "sila-verifications-queue");
  for (const co of [C.BROKER, C.SANABEL, C.RAWABI]) await verify(co.name);
  const v = await until(adm, (st) => [C.BROKER, C.SANABEL, C.RAWABI].every((co) => Object.values(st.orgs).some((o) => o.name.en === co.name && o.verified === "verified")));
  ok([C.BROKER, C.SANABEL, C.RAWABI].every((co) => Object.values(v.orgs).some((o) => o.name.en === co.name && o.verified === "verified")), "Sila verifies the brokerage and both importers against their papers, signed");
  const orgId = (name) => Object.values(v.orgs).find((o) => o.name.en === name)?.id;
  ctx.orgs = { broker: orgId(C.BROKER.name), sanabel: orgId(C.SANABEL.name), rawabi: orgId(C.RAWABI.name), kronshtadt: orgId(C.DESKS.agent.name) };
  // the broker's licence: Sila checks the licensed broker's own licence
  const lic = v.verifications.find((x) => x.state === "pending_review");
  if (lic) {
    await go(adm, "/admin/verifications/", 1500);
    const btn = adm.getByRole("button", { name: /Confirm|Verify/ }).first();
    if (await btn.count()) { await btn.click(); await adm.waitForTimeout(300); await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200); }
  }

  // ---------------------------------------------------------------- each importer appoints the brokerage, with consent to share with customs
  await appoint(san, C.SANABEL.name);
  await appoint(raw, C.RAWABI.name);
  // the brokerage answers each in its requests: accepted, the appointment is in force and the client hears it
  await go(brk, "/broker/requests/", 1500);
  ok(/Kolos/.test(await main(brk)) && /Rawabi/.test(await main(brk)), "the broker's requests: both appointments to answer");
  await shot(brk, "broker-requests");
  for (let i = 0; i < 2; i++) { await brk.getByRole("button", { name: /^Accept$/ }).first().click(); await brk.waitForTimeout(1200); }
  const acc = await until(brk, (s) => [ctx.orgs.sanabel, ctx.orgs.rawabi].every((o) => s.mandates.some((m) => m.importer === o && m.broker === ctx.orgs.broker && m.state === "active")));
  ok([ctx.orgs.sanabel, ctx.orgs.rawabi].every((o) => acc.mandates.some((m) => m.importer === o && m.state === "active")), "the broker accepts both: the appointments are in force");
  const heard = await until(san, (s) => s.notices.some((n) => /accepted your appointment/.test(n.title.en)));
  ok(heard.notices.some((n) => /accepted your appointment/.test(n.title.en)), "Kolos is told the broker accepted");
  await go(brk, "/broker/clients/", 1500);
  ok([C.SANABEL.name, C.RAWABI.name].every((n) => (async () => true)()) && /Kolos/.test(await main(brk)) && /Rawabi/.test(await main(brk)), "the broker sees both clients");
  await shot(brk, "broker-clients");

  // ---------------------------------------------------------------- the broker invites a client, who registers from the invitation
  await go(brk, "/broker/clients/", 1500);
  const inviteBtn = brk.getByRole("button", { name: /Invite a client|Add a client/ });
  if (await inviteBtn.count()) {
    await inviteBtn.first().click(); await brk.waitForTimeout(300);
    const dlg = brk.getByRole("dialog");
    await dlg.getByLabel("Company name").fill(C.FANAR.name);
    await dlg.getByLabel("Its e-mail").fill(C.FANAR.personEmail);
    await shot(brk, "broker-invites-client");
    await dlg.getByRole("button", { name: "Send the invitation" }).click(); await brk.waitForTimeout(1500);
    // the broker can send the invitation itself too: a one-time link of its own, copied or shared
    const copy = dlg.getByRole("button", { name: /^(Copy link|Link copied)$/ });
    await copy.waitFor({ timeout: 8000 }).catch(() => {});
    ok(await copy.count() > 0 && !(await dlg.getByRole("link", { name: "WhatsApp" }).count()), "after inviting, the broker has the invitation's link to copy or share itself");
    await dlg.getByRole("button", { name: "Done" }).click().catch(() => {});
    const m = await mail(C.FANAR.personEmail);
    if (m?.link) {
      const fan = await k.page(C.FANAR.personEmail);
      await go(fan, m.link, 1500);
      for (const [id, v2] of [["#r-name", C.FANAR.name], ["#r-cr", C.FANAR.cr], ["#r-city", C.FANAR.city], ["#r-email", C.FANAR.email], ["#r-licence", C.FANAR.licence], ["#r-customsCode", `1${C.FANAR.cr.replace(/\D/g, "").slice(-5)}`], ["#r-person", C.FANAR.person], ["#r-role", C.FANAR.role], ["#r-personEmail", C.FANAR.personEmail], ["#r-pw", PW], ["#r-pw2", PW]]) if (await fan.locator(id).count() && await fan.locator(id).isEditable()) await fan.fill(id, v2);
      await shot(fan, "client-registers-from-invitation");
      await fan.getByRole("button", { name: /Register|Accept|Join/ }).last().click(); await fan.waitForTimeout(1500);
      const conf = await mail(C.FANAR.personEmail, /confirm/i);
      if (conf?.link && conf.link !== m.link) { await go(fan, conf.link, 1000); await fan.locator("#kc-form-login").waitFor({ timeout: 10000 }).catch(() => {}); }
      if (/\/realms\//.test(fan.url()) || await fan.locator("#kc-form-login").count()) await k.keycloak(fan, C.FANAR.personEmail, PW);
      await fan.waitForURL(/\/trade\//, { timeout: 20000 }).catch(() => {}); await fan.waitForTimeout(1500);
      ok(/\/trade\//.test(fan.url()), `${C.FANAR.name} registers from the broker's invitation and signs in (${fan.url()})`);
      if (/\/trade\//.test(fan.url())) { await papers(fan, C.FANAR, "/trade"); await verify(C.FANAR.name); }
      const fv = await until(adm, (st) => Object.values(st.orgs).some((o) => o.name.en === C.FANAR.name && o.verified === "verified"));
      ctx.orgs.yugbroker = Object.values(fv.orgs).find((o) => o.name.en === C.FANAR.name)?.id;
      const mandate = await until(brk, (st) => st.mandates.some((x) => x.importer === ctx.orgs.yugbroker));
      const mm = mandate.mandates.find((x) => x.importer === ctx.orgs.yugbroker);
      ok(!!mm, `the invitation made a pending appointment the client confirms (${mm?.state})`);
      if (mm && mm.state !== "active") {
        // the client comes back to it from its partners page, signed in afresh
        const fan2 = await k.as(C.FANAR.personEmail, /\/trade\//);
        await go(fan2, "/trade/partners/", 1500);
        const sign = fan2.getByRole("button", { name: /^Sign the appointment$/ });
        if (await sign.count()) { await sign.first().click(); await signHere(fan2, PW); }
        else ok(false, `no appointment for the client to sign: ${await seen(fan2, 30)}`);
        const act = await until(fan2, (st) => st.mandates.some((x) => x.importer === ctx.orgs.yugbroker && x.state === "active"));
        ok(act.mandates.some((x) => x.importer === ctx.orgs.yugbroker && x.state === "active"), "the client signs the appointment the broker proposed");
      }
    } else ok(false, `no invitation e-mail reached ${C.FANAR.personEmail}`);
  } else ok(false, `the broker has no way to invite a client: ${await seen(brk)}`);

  // ---------------------------------------------------------------- the people, for the next stages
  const fin = await k.state(adm);
  ctx.people = Object.fromEntries(Object.values(fin.people).filter((p) => !p.left).map((p) => [p.email, p.id]));
  ok(!!ctx.orgs.broker && !!ctx.orgs.sanabel && !!ctx.orgs.rawabi, `the parties: ${Object.values(fin.orgs).length} organisations, ${Object.values(fin.people).filter((p) => !p.left).length} people`);
  await go(adm, "/admin/organisations/", 1500);
  await shot(adm, "sila-admin-organisations-all");
  void [officer, valuer, desk, sanCol, rawCol, clerk, airportOfficer];
});
