// Every kind of party on Sila, from an empty database: Sila's staff brings in customs (the head of Saint Petersburg, who
// signs the post's document rules and adds an officer; the pre-arrival desk), Minpromtorg and Rospotrebnadzor; a brokerage (an authorised signatory
// who adds a clerk) and an importer (a manager who adds a colleague) register, upload their papers and are verified;
// the importer appoints the brokerage. Shared by the runs that take one import from start to end (everyone*.cjs).

const PW = { staff: "harbour-staff-2026-k", head: "harbour-watch-2026-q", officer: "quay-watch-2026-m", desk: "desk-watch-2026-n", rpn: "conformity-desk-2026-p", rsn: "food-desk-2026-f",
  broker: "waha-clearing-2026-t", clerk: "waha-clerk-2026-c", imp: "baltika-imports-2026-r", colleague: "baltika-logistics-2026-l" };

async function parties(t) {
  const { B, ok, page, main, signHere, until, signIn, accept, register, papers } = t;
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "base", staff: { email: "reviewer@sila.example", name: "Lyudmila Sokolova", username: "admin", password: PW.staff } }) });
  ok(reset.ok, "an empty database: the base scenario and one Sila staff account");

  // ================================================================ Part 1: every organisation and person
  const adm = await page("Sila");
  await signIn(adm, "admin", PW.staff, /\/admin\/$/);
  const addPerson = async (orgRow, name, email, title, post) => {
    await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1000);
    await adm.getByPlaceholder("Search by name, e-mail or identifier").fill(orgRow); await adm.waitForTimeout(300);
    // (the search leaves the one company: a row shows its short name)
    await adm.locator("tr").filter({ has: adm.getByRole("button", { name: "Add a person" }) }).first().getByRole("button", { name: "Add a person" }).click(); await adm.waitForTimeout(300);
    await adm.fill("#m-name", name); await adm.fill("#m-email", email); await adm.fill("#m-title", title);
    if (post !== undefined) await adm.selectOption("#m-post", post);
    await adm.getByRole("button", { name: "Add and invite" }).click(); await adm.waitForTimeout(1500);
  };
  // customs: the head of Saint Petersburg customs, and an officer at the pre-arrival desk (every post)
  await addPerson("Federal Customs Service", "Stepan Gusev", "s.gusev@customs.example", "Head of post", "spb");
  const head = await accept("s.gusev@customs.example", PW.head, /\/customs\//);
  ok(/\/customs\//.test(head.url()), "Sila adds the head of Saint Petersburg customs, who accepts");
  await addPerson("Federal Customs Service", "Natalia Morozova", "ivanova.desk@customs.example", "Pre-arrival desk", "");
  const desk = await accept("ivanova.desk@customs.example", PW.desk, /\/customs\//);
  ok(/\/customs\//.test(desk.url()), "and an officer at the pre-arrival desk, for every post");
  // the head sets the post's notice; the document rules are the law's, shown as they stand, the same at every post
  await head.goto(`${B}/customs/post/`); await head.waitForTimeout(1500);
  await head.fill("#notice", "3"); await head.waitForTimeout(300);
  const set = await until(head, (st) => st.posts?.spb?.notice === 3);
  const shown = await main(head);
  ok(set.posts?.spb?.noticeBy && !/Sign the rules|Not signed/.test(shown) && /the same at every post/.test(shown) && (await head.locator('input[type="checkbox"]').count()) === 0,
    "the head of Saint Petersburg sets the post's notice (3 days); the document rules show as the law sets them, with nothing to sign or switch");
  // the head adds an officer at the post
  await head.goto(`${B}/customs/officers/`); await head.waitForTimeout(1500);
  await head.getByRole("button", { name: /Add an officer/ }).click(); await head.waitForTimeout(300);
  await head.fill("#tm-name", "Andrey Vasiliev"); await head.fill("#tm-email", "a.vasiliev@customs.example"); await head.fill("#tm-title", "Inspection officer");
  await head.getByRole("button", { name: "Send the invitation" }).click(); await head.waitForTimeout(1500);
  const officer = await accept("a.vasiliev@customs.example", PW.officer, /\/customs\//);
  ok(/\/customs\//.test(officer.url()), "the head adds an officer at the post, who accepts");
  // (no agency on Sila in the MVP: docs/build/MVP-PLAN.md §1)

  // a brokerage: its authorised signatory registers it; the broker adds a clerk who prepares declarations
  const brk = await register(/Customs brokerage/, { name: "Oazis Customs Clearance", cr: "1127847518809", city: "Saint Petersburg", email: "office@oazis.example", licence: "0417/00", person: "Kirill Morozov", role: "Authorised signatory", personEmail: "orlov@oazis.example", pw: PW.broker });
  ok(/\/broker\//.test(brk.url()), "a brokerage registers and confirms its e-mail");
  ok(await papers(brk, PW.broker, "/broker", { cr: "1127847518809", licence: "0417/00" }) === 3, "it finishes registering with its three papers: its state register record, its entry in the register of customs representatives, its signatory's authority");
  await brk.goto(`${B}/broker/team/`); await brk.waitForTimeout(1500);
  await brk.getByRole("button", { name: /Add a (colleague|person|member)|Add someone|Invite/ }).first().click(); await brk.waitForTimeout(300);
  await brk.fill("#tm-name", "Marina Savelyeva"); await brk.fill("#tm-email", "kozlova@oazis.example"); await brk.fill("#tm-title", "Declarations clerk");
  await brk.getByRole("button", { name: "Send the invitation" }).click(); await brk.waitForTimeout(1500);
  const clerk = await accept("kozlova@oazis.example", PW.clerk, /\/broker\//);
  ok(/\/broker\//.test(clerk.url()), "the broker adds a clerk, who accepts");

  // an importer: its manager registers it; she adds a colleague in logistics
  const imp = await register(/Trading company/, { name: "Baltika Foods Trading", cr: "1127847412230", city: "Kotlyakovo", email: "info@baltikafoods.example", person: "Raisa Kondratieva", role: "General manager", personEmail: "r.kondratieva@baltikafoods.example", pw: PW.imp });
  ok(/\/trade\//.test(imp.url()), "an importer registers and confirms its e-mail");
  ok(await papers(imp, PW.imp, "/trade", { cr: "1127847412230", licence: "POA-2026-0112" }) === 2, "it finishes registering with its two papers: its state register record and its signatory's authority");
  await imp.goto(`${B}/trade/settings/`); await imp.waitForTimeout(1500);
  await imp.getByRole("button", { name: /Add a (colleague|person|member)|Add someone|Invite/ }).first().click(); await imp.waitForTimeout(300);
  await imp.fill("#tm-name", "Fedor Orekhov"); await imp.fill("#tm-email", "ilebedev@baltikafoods.example"); await imp.fill("#tm-title", "Logistics");
  await imp.getByRole("button", { name: "Send the invitation" }).click(); await imp.waitForTimeout(1500);
  const col = await accept("ilebedev@baltikafoods.example", PW.colleague, /\/trade\//);
  ok(/\/trade\//.test(col.url()), "the importer adds a colleague, who accepts");

  // Sila verifies both, signed; the importer appoints the brokerage
  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
  for (const name of ["Baltika Foods Trading", "Oazis Customs Clearance"]) {
    await require("./lib.cjs").onPages(adm, name);
    { const card = adm.locator("div").filter({ has: adm.getByText(name, { exact: true }) }).filter({ has: adm.getByRole("button", { name: "Verify" }) }).last(); for (let i = 0; i < 12 && await card.getByRole("button", { name: "Checked with the issuer" }).count(); i++) { await card.getByRole("button", { name: "Checked with the issuer" }).first().click(); await adm.waitForTimeout(1200); } await card.getByRole("button", { name: "Verify" }).click(); } await adm.waitForTimeout(300);
    await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  }
  const v = await until(imp, (st) => ["Baltika Foods Trading", "Oazis Customs Clearance"].every((n) => Object.values(st.orgs).some((o) => o.name.en === n && o.verified === "verified")));
  const brokerOrg = Object.values(v.orgs).find((o) => o.name.en === "Oazis Customs Clearance");
  ok(!!brokerOrg && Object.values(v.orgs).some((o) => o.name.en === "Baltika Foods Trading" && o.verified === "verified"), "Sila verifies the importer and the brokerage");
  await require("./lib.cjs").addBroker(imp, B, brokerOrg);
  await signHere(imp, PW.imp);
  const asked = await until(imp, (st) => st.mandates.some((m) => m.broker === brokerOrg.id && m.state === "requested"));
  ok(asked.mandates.some((m) => m.broker === brokerOrg.id && m.state === "requested"), "the importer appoints the brokerage, signed: it waits for the broker's answer");
  await brk.goto(`${B}/broker/requests/`); await brk.waitForTimeout(1500);
  await brk.getByRole("button", { name: /^Accept$/ }).first().click(); await brk.waitForTimeout(1200);
  const appointed = await until(imp, (st) => st.mandates.some((m) => m.broker === brokerOrg.id && m.state === "active"));
  ok(appointed.mandates.some((m) => m.broker === brokerOrg.id && m.state === "active"), "the brokerage accepts: the appointment is in force");

  return { adm, head, desk, officer, brk, clerk, imp, col, brokerOrg };
}

module.exports = { parties, PW };
