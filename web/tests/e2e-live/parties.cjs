// Every kind of party on Sila, from an empty database: Sila's staff brings in customs (the head of Saint Petersburg, who
// signs the post's document rules and adds an officer; the pre-arrival desk); a brokerage (an authorised signatory
// who adds a clerk) and an importer (a manager who adds a colleague) register, upload their papers and are verified;
// the importer appoints the brokerage. Shared by the runs that take one import from start to end (everyone*.cjs).
const { T, K } = require("./ru.cjs");

const PW = { staff: "harbour-staff-2026-k", head: "harbour-watch-2026-q", officer: "quay-watch-2026-m", desk: "desk-watch-2026-n", rpn: "conformity-desk-2026-p", rsn: "food-desk-2026-f",
  broker: "waha-clearing-2026-t", clerk: "waha-clerk-2026-c", imp: "baltika-imports-2026-r", colleague: "baltika-logistics-2026-l" };

async function parties(t) {
  const { B, ok, page, main, signHere, until, signIn, accept, register, papers } = t;
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "base", staff: { email: "reviewer@sila.example", name: "Людмила Соколова", username: "admin", password: PW.staff } }) });
  ok(reset.ok, "an empty database: the base scenario and one Sila staff account");

  // ================================================================ Part 1: every organisation and person
  const adm = await page("Sila");
  await signIn(adm, "admin", PW.staff, /\/admin\/$/);
  const addPerson = async (orgRow, name, email, title, post) => {
    await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1000);
    await adm.getByPlaceholder(T("Search by name, e-mail or identifier")).fill(orgRow); await adm.waitForTimeout(300);
    // (the search leaves the one company: a row shows its short name)
    await adm.locator("tr").filter({ has: adm.getByRole("button", { name: T("Add a person") }) }).first().getByRole("button", { name: T("Add a person") }).click(); await adm.waitForTimeout(300);
    await adm.fill("#m-name", name); await adm.fill("#m-email", email); await require("./lib.cjs").fillTitle(adm, "#m-title", title);
    if (post !== undefined) await adm.selectOption("#m-post", post);
    await adm.getByRole("button", { name: T("Add and invite") }).click(); await adm.waitForTimeout(1500);
  };
  // customs: the head of Saint Petersburg customs, and an officer at the pre-arrival desk (every post)
  await addPerson("Federal Customs Service", "Степан Гусев", "s.gusev@customs.example", "Начальник поста", "spb");
  const head = await accept("s.gusev@customs.example", PW.head, /\/customs\//);
  ok(/\/customs\//.test(head.url()), "Sila adds the head of Saint Petersburg customs, who accepts");
  await addPerson("Federal Customs Service", "Наталья Морозова", "ivanova.desk@customs.example", "Предварительный контроль", "");
  const desk = await accept("ivanova.desk@customs.example", PW.desk, /\/customs\//);
  ok(/\/customs\//.test(desk.url()), "and an officer at the pre-arrival desk, for every post");
  // the head adds an officer at the post
  await head.goto(`${B}/customs/officers/`); await head.waitForTimeout(1500);
  await head.getByRole("button", { name: T(/^Invite$/) }).click(); await head.waitForTimeout(300);
  await head.fill("#tm-name", "Андрей Васильев"); await head.fill("#tm-email", "a.vasiliev@customs.example"); await require("./lib.cjs").fillTitle(head, "#tm-title", "Инспектор");
  await head.getByRole("button", { name: T("Send the invitation") }).click(); await head.waitForTimeout(1500);
  const officer = await accept("a.vasiliev@customs.example", PW.officer, /\/customs\//);
  ok(/\/customs\//.test(officer.url()), "the head adds an officer at the post, who accepts");
  // (no agency on Sila in the MVP: docs/build/MVP-PLAN.md §1)

  // a brokerage: its authorised signatory registers it; the broker adds a clerk who prepares declarations
  const brk = await register(/Customs brokerage/, { name: "ООО «Оазис Таможенный Брокер»", cr: "1127847518809", city: "Санкт-Петербург", email: "office@oazis.example", licence: "0417/00", person: "Кирилл Морозов", role: "Уполномоченный подписант", personEmail: "orlov@oazis.example", pw: PW.broker });
  ok(/\/broker\//.test(brk.url()), "a brokerage registers and confirms its e-mail");
  ok(await papers(brk, PW.broker, "/broker", { cr: "1127847518809", licence: "0417/00" }) === 3, "it finishes registering with its three papers: its state register record, its entry in the register of customs representatives, its signatory's authority");
  await brk.goto(`${B}/broker/team/`); await brk.waitForTimeout(1500);
  await brk.getByRole("button", { name: T(/Add a (colleague|person|member)|Add someone|Invite/) }).first().click(); await brk.waitForTimeout(300);
  await brk.fill("#tm-name", "Марина Савельева"); await brk.fill("#tm-email", "kozlova@oazis.example"); await require("./lib.cjs").fillTitle(brk, "#tm-title", "Специалист по декларированию");
  await brk.getByRole("button", { name: T("Send the invitation") }).click(); await brk.waitForTimeout(1500);
  const clerk = await accept("kozlova@oazis.example", PW.clerk, /\/broker\//);
  ok(/\/broker\//.test(clerk.url()), "the broker adds a clerk, who accepts");

  // an importer: its manager registers it; she adds a colleague in logistics
  const imp = await register(/Trading company/, { name: "ООО «Балтика Фудс Трейдинг»", cr: "1127847412230", city: "Котляково", email: "info@baltikafoods.example", person: "Раиса Кондратьева", role: "Генеральный директор", personEmail: "r.kondratieva@baltikafoods.example", pw: PW.imp });
  ok(/\/trade\//.test(imp.url()), "an importer registers and confirms its e-mail");
  ok(await papers(imp, PW.imp, "/trade", { cr: "1127847412230", licence: "POA-2026-0112" }) === 2, "it finishes registering with its two papers: its state register record and its signatory's authority");
  await imp.goto(`${B}/trade/settings/`); await imp.waitForTimeout(1500);
  await imp.getByRole("button", { name: T(/Add a (colleague|person|member)|Add someone|Invite/) }).first().click(); await imp.waitForTimeout(300);
  await imp.fill("#tm-name", "Фёдор Орехов"); await imp.fill("#tm-email", "ilebedev@baltikafoods.example"); await require("./lib.cjs").fillTitle(imp, "#tm-title", "Логистика");
  await imp.getByRole("button", { name: T("Send the invitation") }).click(); await imp.waitForTimeout(1500);
  const col = await accept("ilebedev@baltikafoods.example", PW.colleague, /\/trade\//);
  ok(/\/trade\//.test(col.url()), "the importer adds a colleague, who accepts");

  // Sila verifies both, signed; the importer appoints the brokerage
  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
  for (const name of ["ООО «Балтика Фудс Трейдинг»", "ООО «Оазис Таможенный Брокер»"]) {
    await require("./lib.cjs").onPages(adm, name);
    { const card = adm.locator("div").filter({ has: adm.getByText(T(name), { exact: true }) }).filter({ has: adm.getByRole("button", { name: T("Verify") }) }).last(); for (let i = 0; i < 12 && await card.getByRole("button", { name: T("Checked with the issuer") }).count(); i++) { await card.getByRole("button", { name: T("Checked with the issuer") }).first().click(); await adm.waitForTimeout(1200); } await card.getByRole("button", { name: T("Verify") }).click(); } await adm.waitForTimeout(300);
    await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  }
  const v = await until(imp, (st) => ["ООО «Балтика Фудс Трейдинг»", "ООО «Оазис Таможенный Брокер»"].every((n) => Object.values(st.orgs).some((o) => [o.name.en, o.name.ru].includes(n) && o.verified === "verified")));
  const brokerOrg = Object.values(v.orgs).find((o) => [o.name.en, o.name.ru].includes("ООО «Оазис Таможенный Брокер»"));
  ok(!!brokerOrg && Object.values(v.orgs).some((o) => [o.name.en, o.name.ru].includes("ООО «Балтика Фудс Трейдинг»") && o.verified === "verified"), "Sila verifies the importer and the brokerage");
  await require("./lib.cjs").addBroker(imp, B, brokerOrg);
  await signHere(imp, PW.imp);
  const asked = await until(imp, (st) => st.mandates.some((m) => m.broker === brokerOrg.id && m.state === "requested"));
  ok(asked.mandates.some((m) => m.broker === brokerOrg.id && m.state === "requested"), "the importer appoints the brokerage, signed: it waits for the broker's answer");
  await brk.goto(`${B}/broker/requests/`); await brk.waitForTimeout(1500);
  await brk.getByRole("button", { name: T(/^Accept$/) }).first().click(); await brk.waitForTimeout(1200);
  const appointed = await until(imp, (st) => st.mandates.some((m) => m.broker === brokerOrg.id && m.state === "active"));
  ok(appointed.mandates.some((m) => m.broker === brokerOrg.id && m.state === "active"), "the brokerage accepts: the appointment is in force");

  return { adm, head, desk, officer, brk, clerk, imp, col, brokerOrg };
}

/**
 * The brokerage's authorised signatory, who runs its desk, hands a file to the clerk (c106: a person sees and is told of
 * the files they answer for; the desk's administrator sees all of them and names who answers), on the file's own page.
 */
async function handToClerk(t, brk, fileId) {
  await brk.goto(`${t.B}/broker/file/?id=${fileId}`); await brk.waitForTimeout(1500);
  await brk.getByLabel(T("Answers for the file")).selectOption({ label: "Марина Савельева" }); await brk.waitForTimeout(1200);
  const named = (x) => Object.values(x.shipments.find((f) => f.id === fileId)?.handler ?? {}).some((id) => [x.people[id]?.name?.ru, x.people[id]?.name?.en].includes("Марина Савельева"));
  const st = await t.until(brk, named);
  t.ok(!!st && named(st), "the authorised signatory hands the file to the clerk, who answers for it");
}

module.exports = { parties, PW, handToClerk };
