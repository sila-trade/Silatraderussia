// How a party comes onto Sila, as stage 1 brings in the first ones and later stages bring in more: an invitation
// accepted from its e-mail, a person Sila's admin adds to an organisation, a company that registers itself and uploads
// its papers (printed as the ministry and the chamber issue them), a colleague it invites, Sila's reviewer verifying it
// once the sanctions screening is on its evidence, and an importer appointing the brokerage.
const { T, K } = require("../ru.cjs");
const C = require("./cast.cjs");

function onboard(k) {
  const { B, ok, PW, ctx, day, until, signHere, go, shot, mail, seen } = k;
  const accept = async (email, home) => {
    const m = await mail(email, /added you|invit/i);
    if (!m?.link) { ok(false, `no invitation e-mail for ${email}`); return null; }
    const p = await k.page(email);
    await go(p, m.link, 1200);
    await p.fill("#password", PW); await p.fill("#again", PW);
    await p.getByRole("button", { name: T(/^Accept$/) }).click();
    await k.keycloak(p, email, PW);
    await p.waitForURL(home, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800);
    return ok(home.test(p.url()), `${email} accepts the invitation e-mailed to them, sets a password and signs in`) ? p : null;
  };
  const addPerson = async (orgRow, who) => {
    await go(k.admin, "/admin/organisations/", 1200);
    // (the list is in pages: found by its name)
    const box = k.admin.getByPlaceholder(T("Search by name, e-mail or identifier"));
    if (typeof orgRow === "string" && await box.count()) { await box.fill(orgRow); await k.admin.waitForTimeout(600); }
    const row = k.admin.locator("tr").filter({ hasText: T(orgRow)}).filter({ has: k.admin.getByRole("button", { name: T("Add a person") }) }).first();
    await row.getByRole("button", { name: T("Add a person") }).click(); await k.admin.waitForTimeout(300);
    await k.admin.fill("#m-name", who.name); await k.admin.fill("#m-email", who.email); await k.admin.fill("#m-title", who.title);
    if (who.post !== undefined) await k.admin.selectOption("#m-post", who.post);
    await k.admin.getByRole("button", { name: T("Add and invite") }).click(); await k.admin.waitForTimeout(1500);
  };
  const register = async (co) => {
    const p = await k.page(co.personEmail);
    await go(p, "/register/", 800);
    await p.getByRole("button", { name: T(co.kind)}).click();
    await p.fill("#r-name", co.name); await p.fill("#r-cr", co.cr); await p.fill("#r-city", co.city); await p.fill("#r-email", co.email);
    if (co.licence && (await p.locator("#r-licence").count())) await p.fill("#r-licence", co.licence);
    if (await p.locator("#r-customsCode").count()) await p.fill("#r-customsCode", co.customsCode ?? `1${co.cr.replace(/\D/g, "").slice(-5)}`);
    await p.fill("#r-person", co.person); await p.fill("#r-role", co.role); await p.fill("#r-personEmail", co.personEmail);
    await p.fill("#r-pw", PW); await p.fill("#r-pw2", PW);
    await shot(p, `register-${co.mark ?? co.name.split(" ")[0]}`);
    await p.getByRole("button", { name: T(/Register and start/) }).click(); await p.waitForTimeout(1500);
    const m = await mail(co.personEmail, /confirm/i);
    if (!m?.link) { ok(false, `no confirmation e-mail for ${co.personEmail}`); return p; }
    await go(p, m.link, 1000);
    await k.keycloak(p, co.personEmail, PW);
    await p.waitForURL((u) => !/\/realms\/|verify-email/.test(u.toString()), { timeout: 20000 }); await p.waitForTimeout(2000);
    ok(/\/(trade|broker)\//.test(p.url()), `${co.name} registers, confirms its e-mail from the message Sila sent, and signs in`);
    return p;
  };
  /** registering's second step: each paper the workspace asks for, printed as its issuer would issue it, uploaded and signed */
  const papers = async (p, co, base) => {
    await go(p, `${base}/`, 1500);
    ok(await p.getByRole("heading", { name: T("Finish registering") }).count() > 0, `${co.name}: the workspace asks for its papers before anything else`);
    const PAPERS = {
      // (by the names the papers step lists them under, library.ts: a Russian company's state registration and the
      // authority of whoever signs for it; a customs representative's entry in the FCS's register besides)
      "State registration (USRLE extract)": () => C.russiaPaper(co, { title: "Extract from the Unified State Register of Legal Entities", titleRu: "Выписка из Единого государственного реестра юридических лиц", number: co.cr, date: day(-30), validUntil: day(335), issuer: "Federal Tax Service", issuerRu: "Федеральная налоговая служба",
        text: `${co.name} is entered in the Unified State Register of Legal Entities under OGRN ${co.cr}, at ${co.city}, Russia.`, textRu: `${co.nameRu} внесена в Единый государственный реестр юридических лиц, ОГРН ${co.cr}.` }),
      "Authority to sign": () => C.russiaPaper(co, { title: "Decision appointing the general director", titleRu: "Решение о назначении генерального директора", number: `SIG-${co.cr.replace(/\D/g, "")}`, date: day(-400), validUntil: day(695), issuer: co.name, issuerRu: co.nameRu,
        text: `${co.person} is appointed ${co.role} of ${co.name} and signs for it without a power of attorney.`, textRu: `${co.person} назначен(а) на должность единоличного исполнительного органа и действует от имени общества без доверенности.` }),
      "Entry in the register of customs representatives": () => C.russiaPaper(co, { title: "Entry in the register of customs representatives", titleRu: "Свидетельство о включении в реестр таможенных представителей", number: co.licence, date: day(-150), validUntil: day(215), issuer: "Federal Customs Service", issuerRu: "Федеральная таможенная служба",
        text: `${co.name} is entered in the register of customs representatives and makes customs operations for others, its authorised signatory ${co.person}.`, textRu: "Компания включена в реестр таможенных представителей и вправе совершать таможенные операции от имени декларантов." }),
    };
    let n = 0;
    for (let i = 0; i < 8; i++) {
      // the next paper the step asks for
      const row = p.locator("main li").filter({ has: p.getByRole("button", { name: T(/^Add$/) }) }).first();
      if (!(await row.count())) break;
      const name = (await row.innerText()).split("\n")[0].trim();
      // (the row names the paper in Russian; the map holds it by the core's English name)
      const paper = Object.keys(PAPERS).find((x) => T(x, { exact: true }).test(name));
      if (!paper) { ok(false, `${co.name}: no printed paper for "${name}"`); break; }
      await row.getByRole("button", { name: T(/^Add$/) }).click(); await p.waitForTimeout(400);
      const spec = PAPERS[paper]();
      await p.locator("input[type=file]").first().setInputFiles(await k.pdf(`${co.cr.replace(/\W/g, "")}-${paper.replace(/\W+/g, "-")}.pdf`, spec)); await p.waitForTimeout(1500);
      await p.fill("#e-number", spec.meta[0][1]);
      if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", spec.issuer.name);
      if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", spec.meta[2][1]);
      await p.getByRole("button", { name: T(/^Sign and add$|^Sign and replace$/) }).click(); await p.waitForTimeout(400);
      await signHere(p, PW); n++;
    }
    const st = await until(p, (s) => s.papers.filter((x) => s.docs[x.doc]?.file).length >= n);
    ok(n >= 2 && st.papers.filter((x) => st.docs[x.doc]?.file).length >= n, `${co.name} uploads its ${n} papers, each signed`);
    await go(p, `${base}/`, 1500);
    ok(!(await p.getByRole("heading", { name: T("Finish registering") }).count()), `${co.name} has finished registering: its workspace opens`);
    await shot(p, `papers-${co.mark ?? co.name.split(" ")[0]}`);
  };
  const addColleague = async (p, base, who) => {
    await go(p, `${base}/${base === "/broker" ? "team" : "settings"}/`, 1500);
    await p.getByRole("button", { name: T(/Add a (colleague|person|member)|Add someone|Invite/) }).first().click(); await p.waitForTimeout(300);
    await p.fill("#tm-name", who.name); await p.fill("#tm-email", who.email); await p.fill("#tm-title", who.title);
    await p.getByRole("button", { name: T("Send the invitation") }).click(); await p.waitForTimeout(1500);
    return accept(who.email, new RegExp(`\\${base}\\/`));
  };
  const verify = async (name) => {
    // the reviewer decides once the sanctions screening (every two minutes) has put its result on the evidence; while no
    // list is connected to screen on (Russia's only, none yet: RC-10), the evidence says so and nothing waits for it
    const line = (st) => { const o = Object.values(st.orgs).find((x) => x.name.en === name); const v = o && st.verifications.find((x) => x.org === o.id && !x.person && x.state === "pending_review"); return v?.evidence.find((e) => e.label.en === "Sanctions lists"); };
    const NONE = /^Not screened: Rosfinmonitoring's lists aren't connected/;
    const sc = line(await until(k.admin, (st) => line(st)?.ok === true || line(st)?.ok === false || NONE.test(line(st)?.note.en ?? ""), 240000));
    ok(sc?.ok === true ? sc.note.en === "No match on the lists" : sc?.ok === null && NONE.test(sc.note.en), `${name}: Sila's reviewer sees its sanctions screening before deciding (${sc ? sc.note.en : "no screening line"})`);
    await go(k.admin, "/admin/verifications/", 1500);
    const row = k.admin.locator("div").filter({ has: k.admin.getByText(T(name), { exact: true }) }).filter({ has: k.admin.getByRole("button", { name: T("Verify") }) }).last();
    if (!(await row.count())) return ok(false, `Sila has no ${name} to verify: ${await seen(k.admin)}`);
    for (let i = 0; i < 12 && await row.getByRole("button", { name: T("Checked with the issuer") }).count(); i++) { await row.getByRole("button", { name: T("Checked with the issuer") }).first().click(); await k.admin.waitForTimeout(1200); }
    await row.getByRole("button", { name: T("Verify") }).click(); await k.admin.waitForTimeout(300);
    await k.admin.getByRole("dialog").getByRole("button").last().click(); await k.admin.waitForTimeout(1200);
  };
  const appoint = async (p, who) => {
    // added by the brokerage's e-mail: the importer sees only the brokers it added
    await require("../lib.cjs").addBroker(p, B, (await until(p, (s) => !!s.orgs[ctx.orgs.broker])).orgs[ctx.orgs.broker]);
    await signHere(p, PW);
    const st = await until(p, (s) => s.mandates.some((m) => m.broker === ctx.orgs.broker && m.state === "requested"));
    ok(st.mandates.some((m) => m.broker === ctx.orgs.broker && m.state === "requested"), `${who} appoints ${C.BROKER.name}, signed: it waits for the broker's answer`);
  };
  return { accept, addPerson, register, papers, addColleague, verify, appoint };
}

module.exports = { onboard };
