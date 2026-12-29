// US life walk, part 1: a newcomer from the public site to a verified company with a team (8.2 stages 1 to 5, 7, 11).
// Run: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:8204 TEST_ROUTES_SECRET=… FIXTURE_PASSWORD=… node life.cjs <stage...>
const path = require("path"), fs = require("fs");
const LIB = path.resolve(__dirname, "../app/web/tests/e2e-live/lib.cjs");
const { T } = require(path.resolve(__dirname, "../app/web/tests/e2e-live/ru.cjs"));
const { start, innFor } = require(LIB);
const SHOTS = path.resolve(__dirname, "life-shots"); fs.mkdirSync(SHOTS, { recursive: true });
const LOG = path.resolve(__dirname, "life-log.jsonl");
const PW = process.env.FIXTURE_PASSWORD, NEWPW = "Lf-" + (process.env.FIXTURE_PASSWORD || "").slice(3) + "x9";
const ogrnFor = (base12) => base12 + String(BigInt(base12) % 11n % 10n);
const innOrg = (nine) => { const w = [2, 4, 10, 3, 5, 9, 4, 6, 8]; return nine + String(w.reduce((a, k, i) => a + k * +nine[i], 0) % 11 % 10); };
const RUN = process.env.RUN || String(Date.now()).slice(-5);
const log = (o) => fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), run: RUN, ...o }) + "\n");
let t;
const snap = async (p, name, full = true) => {
  const f = path.join(SHOTS, `${name}.png`);
  await p.screenshot({ path: f, fullPage: full }).catch(() => {});
  const main = await p.locator("main").last().innerText().catch(() => p.locator("body").innerText().catch(() => ""));
  const fields = await p.locator("main input:visible, main select:visible, main textarea:visible").count().catch(() => 0);
  const buttons = (await p.locator("main button:visible").allInnerTexts().catch(() => [])).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  log({ snap: name, url: p.url().replace(/[?&]t(oken)?=[^&]+/, "?t=…"), fields, buttons: buttons.slice(0, 40), text: main.slice(0, 3000) });
  return main;
};
const mail = async (to, all) => { const r = await fetch(`${t.B}/api/test/mail?to=${encodeURIComponent(to)}${all ? "&all=1" : ""}`); return r.json(); };
const mailLog = async (to, tag) => {
  const ms = (await mail(to, true)) || [];
  for (const m of ms.slice(0, 6)) log({ mail: tag, to, status: m.status, template: m.payload?.template, subject: m.payload?.rendered?.subject, text: (m.payload?.rendered?.text || "").replace(/https?:\/\/\S+/g, "<link>").slice(0, 1500) });
  return ms;
};

const stages = {
  // 1: the public site as a newcomer: home, the importer's and broker's pages, prices, how to start
  async site() {
    for (const [lang, vw, tag] of [["ru", { width: 1440, height: 900 }, "ru-1440"], ["ru", { width: 390, height: 844 }, "ru-390"], ["en", { width: 1440, height: 900 }, "en-1440"]]) {
      const p = await t.page("visitor-" + tag, { lang, viewport: vw });
      await p.goto(`${t.B}/`); await p.waitForTimeout(2500);
      const txt = await snap(p, `s1-home-${tag}`, false);
      const ctas = await p.locator("a:visible").evaluateAll((as) => as.map((a) => `${(a.innerText || "").trim()} -> ${a.getAttribute("href")}`).filter((s) => /regist|регистр|start|начать|войти|sign|demo|демо|доступ|access|contact|связ/i.test(s)));
      log({ stage: "site", tag, ctas, words: txt.split(/\s+/).length });
      await p.context().close();
    }
  },
  // 2: registration of an importer, with the mistakes a newcomer makes
  async register() {
    const p = await t.page("newcomer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    const t0 = Date.now();
    await p.goto(`${t.B}/login/`); await p.waitForTimeout(2500);
    await snap(p, "s2-login-ru-1440");
    // the way from the sign-in to registering
    const reg = p.getByRole("link", { name: /Зарегистр|Register/ }).first();
    log({ stage: "register", note: "link to register on the sign-in page", count: await reg.count(), text: await reg.innerText().catch(() => "") });
    await p.goto(`${t.B}/register/`); await p.waitForTimeout(1500);
    await snap(p, "s2-register-empty-ru-1440");
    await p.getByRole("button", { name: /Торговая компания/ }).click(); await p.waitForTimeout(400);
    await snap(p, "s2-register-trading-ru-1440");
    // a wrong OGRN, a short password: what the newcomer is told
    const og = ogrnFor("1257700" + RUN), inn = innOrg("77" + RUN.padStart(7, "0").slice(0, 7));
    const name = `Общество с ограниченной ответственностью «Торгово-производственная компания Северо-Западный Импорт ${RUN}»`;
    await p.fill("#r-name", name); await p.fill("#r-cr", "1027700000001"); await p.fill("#r-city", "г. Москва, ул. Складочная, д. 1, стр. 4");
    await p.fill("#r-customsCode", "7700000000"); await p.fill("#r-email", `office${RUN}@example.com`);
    await p.fill("#r-person", "Анна Сергеевна Морозова"); await p.fill("#r-role", "Генеральный директор"); await p.fill("#r-personEmail", `a.morozova${RUN}@example.com`);
    await p.fill("#r-pw", "short1"); await p.fill("#r-pw2", "short1");
    await snap(p, "s2-register-mistakes-ru-1440");
    await p.fill("#r-cr", og); await p.fill("#r-customsCode", inn); await p.fill("#r-pw", NEWPW); await p.fill("#r-pw2", NEWPW);
    await snap(p, "s2-register-noconsent-ru-1440");
    await p.check("#r-consent");
    await p.getByRole("button", { name: /Зарегистрироваться и начать/ }).click(); await p.waitForTimeout(2500);
    await snap(p, "s2-register-sent-ru-1440");
    log({ stage: "register", importer: { name, og, inn, email: `a.morozova${RUN}@example.com` }, seconds: Math.round((Date.now() - t0) / 1000) });
    fs.writeFileSync(path.join(__dirname, `life-${RUN}.json`), JSON.stringify({ name, og, inn, email: `a.morozova${RUN}@example.com`, company: `office${RUN}@example.com` }));
    // the same company registered again by a colleague (same OGRN and INN, another person)
    const q = await t.page("colleague", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await q.goto(`${t.B}/register/`); await q.waitForTimeout(1500);
    await q.getByRole("button", { name: /Торговая компания/ }).click();
    await q.fill("#r-name", name); await q.fill("#r-cr", og); await q.fill("#r-city", "Москва"); await q.fill("#r-customsCode", inn); await q.fill("#r-email", `office${RUN}@example.com`);
    await q.fill("#r-person", "Игорь Петрович Сидоров"); await q.fill("#r-role", "Менеджер ВЭД"); await q.fill("#r-personEmail", `i.sidorov${RUN}@example.com`);
    await q.fill("#r-pw", NEWPW); await q.fill("#r-pw2", NEWPW); await q.check("#r-consent");
    await q.getByRole("button", { name: /Зарегистрироваться и начать/ }).click(); await q.waitForTimeout(2500);
    await snap(q, "s2-register-same-company-again-ru-1440");
    // the same person's e-mail a second time
    await q.goto(`${t.B}/register/`); await q.waitForTimeout(1500);
    await q.getByRole("button", { name: /Торговая компания/ }).click();
    await q.fill("#r-name", "ООО «Другая»"); await q.fill("#r-cr", ogrnFor("1257800" + RUN)); await q.fill("#r-city", "Москва"); await q.fill("#r-customsCode", innOrg("78" + RUN.padStart(7, "0").slice(0, 7))); await q.fill("#r-email", `x${RUN}@example.com`);
    await q.fill("#r-person", "Анна Морозова"); await q.fill("#r-role", "Директор"); await q.fill("#r-personEmail", `a.morozova${RUN}@example.com`);
    await q.fill("#r-pw", NEWPW); await q.fill("#r-pw2", NEWPW); await q.check("#r-consent");
    await q.getByRole("button", { name: /Зарегистрироваться и начать/ }).click(); await q.waitForTimeout(2500);
    await snap(q, "s2-register-same-email-again-ru-1440");
    // an ИП (OGRNIP 15 digits, INN 12)
    await q.goto(`${t.B}/register/`); await q.waitForTimeout(1500);
    await q.getByRole("button", { name: /Торговая компания/ }).click();
    await q.fill("#r-name", "Индивидуальный предприниматель Кузьмин Олег Викторович"); await q.fill("#r-cr", "304770000000012"); await q.fill("#r-customsCode", "500100732259");
    await snap(q, "s2-register-ip-ru-1440");
    // a foreign supplier: no OGRN, no INN
    const f = await t.page("supplier abroad", { lang: "en", viewport: { width: 1440, height: 900 } });
    await f.goto(`${t.B}/register/`); await f.waitForTimeout(1500);
    await f.getByRole("button", { name: /Trading company/ }).click();
    await f.fill("#r-name", "Shenzhen Brightline Electronics Co., Ltd."); await f.fill("#r-cr", "91440300MA5F0XXXXX"); await f.fill("#r-city", "Shenzhen, Guangdong, China");
    await f.fill("#r-email", "export@brightline.example");
    await snap(f, "s2-register-foreign-supplier-en-1440");
    // the form at phone width
    const m = await t.page("phone", { lang: "ru", viewport: { width: 390, height: 844 } });
    await m.goto(`${t.B}/register/`); await m.waitForTimeout(1500);
    await m.getByRole("button", { name: /Торговая компания/ }).click();
    await snap(m, "s2-register-trading-ru-390");
    await m.goto(`${t.B}/register/?kind=broker`); await m.waitForTimeout(1500);
    await snap(m, "s2-register-broker-ru-390");
    await mailLog(`a.morozova${RUN}@example.com`, "after registering");
    await mailLog(`i.sidorov${RUN}@example.com`, "colleague registering the same company");
    await mailLog(`office${RUN}@example.com`, "company address");
  },
  // 2b: the confirmation e-mail, its link, and the first sign-in
  async verify() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("newcomer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    const ms = await mailLog(me.email, "confirmation");
    const url = ms[0]?.payload?.data?.url ?? ms[0]?.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    log({ stage: "verify", hasLink: !!url });
    await p.goto(t.local(url)); await p.waitForTimeout(2500);
    await snap(p, "s2b-verify-landing-ru-1440");
    if (await p.locator("#kc-form-login").count()) { await snap(p, "s2b-keycloak-after-verify-ru-1440"); await t.keycloak(p, me.email, NEWPW); await p.waitForTimeout(4000); }
    await snap(p, "s3-first-landing-ru-1440");
    // the link opened again a week later
    const q = await t.page("again", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await q.goto(t.local(url)); await q.waitForTimeout(2500);
    await snap(q, "s2b-verify-link-again-ru-1440");
    // what the shell offers while the papers wait
    const nav = await p.locator("aside a:visible").allInnerTexts().catch(() => []);
    log({ stage: "waiting", nav });
    await p.goto(`${t.B}/trade/new/`); await p.waitForTimeout(2000); await snap(p, "s3-new-file-while-waiting-ru-1440");
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000); await snap(p, "s3-papers-ru-1440");
    await p.goto(`${t.B}/trade/settings/`); await p.waitForTimeout(2000); await snap(p, "s3-settings-while-waiting-ru-1440");
    await p.goto(`${t.B}/trade/partners/`); await p.waitForTimeout(2000); await snap(p, "s3-partners-while-waiting-ru-1440");
  },
  // 3: the papers given, Sila's reviewer refuses one, the company corrects it, the reviewer verifies
  async papers() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("newcomer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000);
    await snap(p, "s3-papers-before-ru-1440");
    const up = p.locator("main").getByRole("button", { name: T(/^Add$/) });
    log({ stage: "papers", addButtons: await up.count() });
    if (await up.count()) {
      await up.first().click(); await p.waitForTimeout(600);
      await snap(p, "s3-paper-drawer-ru-1440", false);
    }
    const n = await t.papers(p, NEWPW, "/trade", { cr: me.og });
    log({ stage: "papers", given: n });
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000);
    await snap(p, "s3-papers-given-ru-1440");
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2000);
    await snap(p, "s3-home-papers-given-ru-1440");
    await mailLog(me.email, "after papers");
    // Sila's reviewer
    const adm = await t.page("Sila", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(adm, "a.grigorieva@sila.ru", PW, /\/admin\//);
    await adm.goto(`${t.B}/admin/verifications/`); await adm.waitForTimeout(2500);
    await snap(adm, "s3-admin-queue-ru-1440");
  },
  // 2 (clean): the importer registers without mistakes, confirms, signs in, gives its papers
  async clean() {
    const og = ogrnFor("1257701" + RUN), inn = innOrg("77" + RUN.padStart(7, "0").slice(0, 7));
    const me = { name: `ООО «Балтийский Импорт ${RUN}»`, og, inn, email: `buyer${RUN}@example.com`, company: `info${RUN}@example.com` };
    fs.writeFileSync(path.join(__dirname, `life-${RUN}.json`), JSON.stringify(me));
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await p.goto(`${t.B}/register/`); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: /Торговая компания/ }).click();
    await p.fill("#r-name", me.name); await p.fill("#r-cr", og); await p.fill("#r-city", "г. Санкт-Петербург, Невский пр., д. 10");
    await p.fill("#r-customsCode", inn); await p.fill("#r-email", me.company);
    await p.fill("#r-person", "Ольга Викторовна Ершова"); await p.fill("#r-role", "Генеральный директор"); await p.fill("#r-personEmail", me.email);
    await p.fill("#r-pw", NEWPW); await p.fill("#r-pw2", NEWPW); await p.check("#r-consent");
    await p.getByRole("button", { name: /Зарегистрироваться и начать/ }).click(); await p.waitForTimeout(2500);
    const url = await t.mailTo(me.email);
    await p.goto(t.local(url)); await p.waitForTimeout(2000);
    await p.getByRole("link", { name: /Войти/ }).last().click().catch(() => {}); await p.waitForTimeout(2000);
    await snap(p, "s2c-after-verify-click-signin-ru-1440", false);
    if (await p.locator("#kc-form-login").count()) await t.keycloak(p, me.email, NEWPW);
    await p.waitForTimeout(3000);
    await snap(p, "s2c-first-landing-ru-1440");
    const n = await t.papers(p, NEWPW, "/trade", { cr: og });
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2000);
    const nav = await p.locator("aside a").allInnerTexts().catch(() => []);
    log({ stage: "clean", papers: n, navWhileWaiting: nav });
    await snap(p, "s3c-home-waiting-ru-1440");
    for (const r of ["/trade/new/", "/trade/settings/", "/trade/partners/", "/trade/documents/", "/trade/messages/"]) { await p.goto(t.B + r); await p.waitForTimeout(1800); await snap(p, "s3c-waiting" + r.replace(/\//g, "-") + "ru-1440", false); }
    await p.setViewportSize({ width: 390, height: 844 }); await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2000); await snap(p, "s3c-home-waiting-ru-390");
  },
  // 3: Sila's reviewer refuses a paper, the company resubmits, the reviewer verifies; the e-mails each way
  async admit() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const adm = await t.page("Sila", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(adm, "a.grigorieva@sila.ru", PW, /\/admin\//);
    await adm.goto(`${t.B}/admin/verifications/`); await adm.waitForTimeout(2500);
    await snap(adm, "s3-admin-queue2-ru-1440");
    const card = await t.onPages(adm, me.name);
    log({ stage: "admit", cardFound: await card.count() });
    // refuse first, with a reason
    await card.getByRole("button", { name: /^Отклонить$/ }).first().click(); await adm.waitForTimeout(800);
    await snap(adm, "s3-admin-refuse-dialog-ru-1440", false);
    const d = adm.getByRole("dialog");
    if (await d.count()) {
      const ta = d.locator("textarea"); if (await ta.count()) await ta.fill("Выписка из ЕГРЮЛ старше 30 дней: загрузите свежую.");
      await d.getByRole("button", { name: /Отклонить/ }).last().click(); await adm.waitForTimeout(1500);
    }
    await snap(adm, "s3-admin-after-refuse-ru-1440");
    await mailLog(me.email, "after refusal"); await mailLog(me.company, "company address after refusal");
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await snap(p, "s3-refused-home-ru-1440");
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000); await snap(p, "s3-refused-papers-ru-1440");
    const again = p.locator("main").getByRole("button", { name: /Загрузить новый|Добавить|Исправить/ });
    log({ stage: "admit", reuploadButtons: await again.allInnerTexts() });
    if (await again.count()) {
      await again.first().click(); await p.waitForTimeout(500);
      await p.locator("input[type=file]").first().setInputFiles(t.file(`paper-again-${RUN}.pdf`)); await p.waitForTimeout(1500);
      if (await p.locator("#e-number").count()) await p.fill("#e-number", me.og);
      await p.getByRole("button", { name: T(/^Sign and add$/) }).click().catch(() => {}); await p.waitForTimeout(400);
      await t.signHere(p, NEWPW).catch((e) => log({ stage: "admit", signErr: String(e).slice(0, 200) })); await p.waitForTimeout(1500);
      await snap(p, "s3-resubmitted-papers-ru-1440");
    }
    // the reviewer verifies now
    const ok = await t.verifyApp(adm, me.name, "Выписка свежая, полномочия подтверждены.").catch((e) => { log({ stage: "admit", verifyErr: String(e).slice(0, 300) }); return false; });
    log({ stage: "admit", verified: ok });
    await snap(adm, "s3-admin-after-verify-ru-1440");
    await mailLog(me.email, "after verification"); await mailLog(me.company, "company address after verification");
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2500); await snap(p, "s3-verified-home-ru-1440");
  },

  async resubmit() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000);
    await p.locator("main").getByRole("button", { name: /Загрузить новый/ }).first().click(); await p.waitForTimeout(800);
    await p.locator("input[type=file]").first().setInputFiles(t.file(`paper-again-${RUN}.pdf`)); await p.waitForTimeout(2000);
    await snap(p, "s3-reupload-drawer-ru-1440");
    const num = p.getByLabel(/ОГРН/).first(); if (await num.count()) await num.fill(me.og);
    await p.getByRole("button", { name: /Подписать и заменить/ }).click(); await p.waitForTimeout(800);
    await snap(p, "s3-reupload-sign-ru-1440", false);
    await t.signHere(p, NEWPW).catch((e) => log({ stage: "resubmit", signErr: String(e).slice(0, 300) })); await p.waitForTimeout(2000);
    await p.goto(`${t.B}/trade/papers/`); await p.waitForTimeout(2000);
    await snap(p, "s3-resubmitted-ru-1440");
    const adm = await t.page("Sila", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(adm, "a.grigorieva@sila.ru", PW, /\/admin\//);
    const ok = await t.verifyApp(adm, me.name, "Выписка свежая, полномочия подтверждены.").catch((e) => { log({ stage: "resubmit", verifyErr: String(e).slice(0, 300) }); return false; });
    log({ stage: "resubmit", verified: ok });
    await snap(adm, "s3-admin-after-verify2-ru-1440");
    await mailLog(me.email, "after verification"); await mailLog(me.company, "company after verification");
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2500); await snap(p, "s3-verified-home2-ru-1440");
    const nav = await p.locator("aside a").allInnerTexts().catch(() => []); log({ stage: "resubmit", navAfter: nav });
  },

  // 6 and 8: what each party gets straight after the first file opens; the supplier's link at phone width in English
  async links() {
    for (const to of ["export@brightline.example", "desk@tampartner.ru", "a.orlov@tampartner.ru", "buyer" + RUN + "@example.com", "colleague" + RUN + "@example.com"]) await mailLog(to, "after first file");
    const ms = await mail("export@brightline.example", true);
    const url = (ms || []).map((m) => m.payload?.data?.url ?? m.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0]).find(Boolean);
    log({ stage: "links", supplierLink: !!url });
    for (const [lang, w] of [["en", 390], ["ru", 1440], ["en", 1440]]) {
      const p = await t.page("supplier", { lang, viewport: { width: w, height: w < 500 ? 844 : 900 } });
      await p.goto(t.local(url)); await p.waitForTimeout(3000);
      await snap(p, `s6-supplier-link-${lang}-${w}`);
      await p.context().close();
    }
    // the same link opened by somebody else (forwarded to a colleague): what they can do
    const q = await t.page("forwarded", { lang: "zh", viewport: { width: 390, height: 844 } });
    await q.goto(t.local(url)); await q.waitForTimeout(3000); await snap(q, "s6-supplier-link-forwarded-zh-390");
    // the broker's side
    const b = await t.page("broker", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(b, "a.orlov@tampartner.ru", PW, /\/broker\//);
    await b.goto(`${t.B}/broker/requests/`); await b.waitForTimeout(2500); await snap(b, "s8-broker-requests-ru-1440");
    await b.goto(`${t.B}/broker/`); await b.waitForTimeout(2500); await snap(b, "s8-broker-home-ru-1440");
  },

  // 6: arriving by link: the supplier accepts the order and sends its proforma invoice from its phone, in English
  async supplier() {
    const ms = await mail("export@brightline.example", true);
    const url = (ms || []).map((m) => m.payload?.data?.url ?? m.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0]).find(Boolean);
    const token = new URL(url).searchParams.get("t");
    const p = await t.page("supplier", { lang: "en", viewport: { width: 390, height: 844 } });
    p.link = token;
    await p.goto(t.local(url)); await p.waitForTimeout(2500);
    await t.acceptOrder(p); await p.waitForTimeout(1500);
    await snap(p, "s6-supplier-accepted-en-390");
    await mailLog("buyer" + RUN + "@example.com", "after supplier accepted");
    const row = p.getByRole("button", { name: /^Upload$/ });
    log({ stage: "supplier", proformaRow: await row.count() });
    await row.first().click(); await p.waitForTimeout(800);
    await snap(p, "s6-supplier-proforma-upload-en-390", false);
    await p.locator("input[type=file]").first().setInputFiles(t.file("Proforma invoice.pdf")); await p.waitForTimeout(2000);
    await snap(p, "s6-supplier-proforma-form-en-390");
    await p.fill("#e-number", "PI-BL-2612"); await p.fill("#e-date", t.day(-3)); await p.selectOption("#e-currency", "USD");
    await p.fill("#l0-desc", "Projector, LCD, 1080p, model BL-P300"); if (await p.locator("#l0-hs").count()) await p.fill("#l0-hs", "8528721000");
    await p.fill("#l0-qty", "200"); await p.fill("#l0-unitPrice", "145");
    if (await p.locator("#l0-origin").count()) await p.locator("#l0-origin").selectOption("CN").catch(() => p.fill("#l0-origin", "CN"));
    await snap(p, "s6-supplier-proforma-filled-en-390");
    const b = p.getByRole("button", { name: /Sign and (send into the file|add)/ });
    log({ stage: "supplier", signDisabled: await b.isDisabled().catch(() => "none") });
    await b.click(); await p.waitForTimeout(800);
    await snap(p, "s6-supplier-sign-panel-en-390", false);
    { const sd = p.getByLabel(/Review and sign/); await sd.waitFor({ timeout: 10000 }).catch(() => {});
      await snap(p, "s6-supplier-sign-panel2-en-390", false);
      if (await sd.locator("#sign-name").count()) await sd.locator("#sign-name").fill("Chen Bo");
      const ms2 = await mail("export@brightline.example", true); const code = (ms2 || []).map((m) => m.payload?.rendered?.text?.match(/Code: (\d{6})/)?.[1]).find(Boolean);
      if (await sd.locator("#sign-code").count()) await sd.locator("#sign-code").fill(code || "");
      await sd.locator("input[type=checkbox]").check().catch(() => {});
      await snap(p, "s6-supplier-sign-panel3-en-390", false);
      await sd.getByRole("button").last().click().catch((e) => log({ stage: "supplier", signErr: String(e).slice(0, 300) })); }
    await p.waitForTimeout(2000);
    await snap(p, "s6-supplier-after-proforma-en-390");
    await mailLog("export@brightline.example", "supplier mails");
  },
  // 8: the broker takes the appointment and the file
  async broker() {
    const b = await t.page("broker", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(b, "a.orlov@tampartner.ru", PW, /\/broker\//);
    await b.goto(`${t.B}/broker/file/?id=SF-26-01001`); await b.waitForTimeout(3000);
    await snap(b, "s8-broker-file-ru-1440");
    await mailLog("buyer" + RUN + "@example.com", "after broker accepted");
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await p.goto(`${t.B}/trade/shipment/?id=SF-26-01001`); await p.waitForTimeout(3000);
    await snap(p, "s9-importer-file-after-proforma-ru-1440");
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2500);
    await snap(p, "s9-importer-home-ru-1440");
  },
  // 4: signing in: a wrong password, the forgotten password, the reset mail
  async signin() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("x", { lang: "ru", viewport: { width: 390, height: 844 } });
    await p.goto(`${t.B}/trade/`); await p.waitForTimeout(2500);
    await snap(p, "s4-signin-page-ru-390");
    await t.keycloak(p, me.email, "wrong-password-1"); await p.waitForTimeout(2000);
    await snap(p, "s4-wrong-password-ru-390");
    for (let i = 0; i < 4; i++) { await t.keycloak(p, me.email, "wrong-password-" + i).catch(() => {}); await p.waitForTimeout(800); }
    await snap(p, "s4-five-wrong-ru-390");
    await t.keycloak(p, me.email, NEWPW).catch(() => {}); await p.waitForTimeout(3000);
    await snap(p, "s4-right-after-five-wrong-ru-390");
    const q = await t.page("y", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await q.goto(`${t.B}/trade/`); await q.waitForTimeout(2500);
    const forgot = q.getByRole("link", { name: /Забыли пароль/ });
    log({ stage: "signin", forgot: await forgot.count(), links: await q.locator("a").allInnerTexts() });
    if (await forgot.count()) {
      await forgot.first().click(); await q.waitForTimeout(1500); await snap(q, "s4-forgot-ru-1440");
      await q.fill("#email", "colleague" + RUN + "@example.com"); await q.locator("input[type=submit], button[type=submit]").first().click(); await q.waitForTimeout(2000);
      await snap(q, "s4-forgot-sent-ru-1440");
      await mailLog("colleague" + RUN + "@example.com", "reset");
    }
  },

  // 7: one person in two companies: Gorizont's admin invites the colleague of company RUN, who already has an account
  async multi() {
    const col = "colleague" + RUN + "@example.com";
    const g = await t.page("gorizont", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(g, "e.sokolova@gorizont-trade.ru", PW, /\/trade\//);
    await g.goto(`${t.B}/trade/settings/`); await g.waitForTimeout(2000);
    await g.locator("main").getByRole("button", { name: /Пригласить|Добавить сотрудника/ }).first().click(); await g.waitForTimeout(700);
    const fill = async (re, v) => { const f = g.locator("main").getByLabel(re); if (await f.count()) await f.first().fill(v); };
    await fill(/ФИО|Имя/, "Павел Андреевич Логинов"); await fill(/почт/i, col); await fill(/Должность/, "Логист");
    await g.locator("main").getByRole("button", { name: /Направить приглашение/ }).last().click(); await g.waitForTimeout(2500);
    await snap(g, "s7-invite-existing-user-ru-1440");
    const ms = await mailLog(col, "second company invite");
    const url = ms[0]?.payload?.data?.url ?? ms[0]?.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    const c = await t.page("colleague", { lang: "ru", viewport: { width: 1440, height: 900 } });
    if (url) { await c.goto(t.local(url)); await c.waitForTimeout(2500); await snap(c, "s7-accept-second-ru-1440");
      if (await c.locator("#password").count()) { await c.fill("#password", NEWPW); await c.fill("#again", NEWPW); }
      await c.getByRole("button", { name: /Принять/ }).click().catch(() => {}); await c.waitForTimeout(1500);
      if (await c.locator("#kc-form-login").count()) await t.keycloak(c, col, NEWPW);
      await c.waitForTimeout(3000); await snap(c, "s7-after-accept-second-ru-1440"); }
    const d = await t.page("colleague2", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await d.goto(`${t.B}/trade/`); await d.waitForTimeout(1500);
    if (await d.locator("#kc-form-login").count()) await t.keycloak(d, col, NEWPW);
    await d.waitForTimeout(3500); await snap(d, "s7-signin-two-companies-ru-1440");
    await d.goto(`${t.B}/workspaces/`); await d.waitForTimeout(2500); await snap(d, "s7-workspaces-ru-1440");
    const sw = await d.locator("header button, header a").allInnerTexts().catch(() => []); log({ stage: "multi", header: sw });
  },
  // 10 and 11: the colleague who leaves, ending the file, the person's data, closing the company
  async leave() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await p.goto(`${t.B}/account/`); await p.waitForTimeout(2500); await snap(p, "s11-account-ru-1440");
    const r = await p.request.get(`${t.B}/api/auth/my-data`); const body = await r.text();
    log({ stage: "leave", myDataStatus: r.status(), myDataKeys: (() => { try { return Object.keys(JSON.parse(body)); } catch { return body.slice(0, 200); } })(), myDataBytes: body.length });
    fs.writeFileSync(path.join(__dirname, `life-${RUN}-mydata.json`), body);
    // close the company with a file still open
    const close = p.locator("main").getByRole("button", { name: /Закрыть учетную запись компании/ });
    log({ stage: "leave", closeButtons: await close.count() });
    if (await close.count()) { await close.first().click(); await p.waitForTimeout(1000); await snap(p, "s11-close-company-open-file-ru-1440", false); await p.keyboard.press("Escape"); }
    // the file: cancel it
    await p.goto(`${t.B}/trade/shipment/?id=SF-26-01001`); await p.waitForTimeout(3000);
    await p.locator("main").getByRole("button", { name: /Закрыть это досье/ }).first().click(); await p.waitForTimeout(1000);
    await snap(p, "s10-close-file-dialog-ru-1440", false);
    log({ stage: "leave", dialog: await p.getByRole("dialog").allInnerTexts().catch(() => []), labels: await p.locator("[aria-label]").evaluateAll((es) => es.filter((e) => e.offsetParent).map((e) => e.getAttribute("aria-label")).slice(-8)) });
  },

  // the broker's own start: registering as a customs representative, confirming, landing
  async brokerreg() {
    const p = await t.page("broker newcomer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await p.goto(`${t.B}/register/`); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: /Таможенный представитель/ }).click(); await p.waitForTimeout(500);
    await snap(p, "s2-register-broker-ru-1440");
    const ctrls = await p.evaluate(() => [...document.querySelectorAll("main input, main select")].filter((e) => e.offsetParent).map((e) => `${e.id}: ${(e.labels?.[0]?.innerText || "").replace(/\s+/g, " ").slice(0, 80)}`));
    log({ stage: "brokerreg", fields: ctrls });
    const og = ogrnFor("1257801" + RUN), inn = innOrg("78" + ("1" + RUN).padStart(7, "0").slice(0, 7)), email = `broker${RUN}@example.com`;
    const name = `ООО «Таможенный брокер Нева ${RUN}»`;
    const fill = async (sel, v) => { if (await p.locator(sel).count()) await p.fill(sel, v); };
    await fill("#r-name", name); await fill("#r-cr", og); await fill("#r-city", "г. Санкт-Петербург, ул. Корабельная, д. 6"); await fill("#r-customsCode", inn);
    await fill("#r-licence", "0001/" + RUN.slice(-2) + "0526"); await fill("#r-email", `desk${RUN}@example.com`);
    await fill("#r-person", "Кирилл Олегович Смирнов"); await fill("#r-role", "Генеральный директор"); await fill("#r-personEmail", email);
    await fill("#r-pw", NEWPW); await fill("#r-pw2", NEWPW); await p.check("#r-consent").catch(() => {});
    await snap(p, "s2-register-broker-filled-ru-1440");
    await p.getByRole("button", { name: /Зарегистрироваться и начать/ }).click(); await p.waitForTimeout(2500);
    await snap(p, "s2-register-broker-sent-ru-1440");
    const ms = await mailLog(email, "broker confirmation");
    const url = ms[0]?.payload?.data?.url ?? ms[0]?.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    if (url) { await p.goto(t.local(url)); await p.waitForTimeout(2500);
      if (await p.locator("#kc-form-login").count()) { await t.keycloak(p, email, NEWPW); await p.waitForTimeout(4000); }
      else { const go = p.getByRole("link", { name: /Войти/ }).first(); if (await go.count()) { await go.click(); await p.waitForTimeout(2000); if (await p.locator("#kc-form-login").count()) { await t.keycloak(p, email, NEWPW); await p.waitForTimeout(4000); } } } }
    await snap(p, "s3-broker-first-landing-ru-1440");
    log({ stage: "brokerreg", nav: await p.locator("aside a:visible").allInnerTexts().catch(() => []), name, og, inn, email });
    for (const r of ["/broker/clients/", "/broker/requests/", "/broker/new/"]) { await p.goto(`${t.B}${r}`); await p.waitForTimeout(2000); await snap(p, `s3-broker-waiting${r.replace(/\//g, "-")}ru-1440`); }
  },
  // 5: the team: a colleague invited, accepted, working; then removed (the one who left)
  async team() {
    const me = JSON.parse(fs.readFileSync(path.join(__dirname, `life-${RUN}.json`), "utf8"));
    const p = await t.page("importer", { lang: "ru", viewport: { width: 1440, height: 900 } });
    await t.signIn(p, me.email, NEWPW, /\/trade\//);
    await p.goto(`${t.B}/trade/settings/`); await p.waitForTimeout(2000);
    await snap(p, "s5-settings-ru-1440");
    const inv = p.locator("main").getByRole("button", { name: /Пригласить|Добавить сотрудника/ });
    log({ stage: "team", inviteButtons: await inv.allInnerTexts() });
    await inv.first().click(); await p.waitForTimeout(700);
    await snap(p, "s5-invite-drawer-ru-1440", false);
    const col = `colleague${RUN}@example.com`;
    const dlg = p.locator("main");
    const fill = async (re, v) => { const f = dlg.getByLabel(re); if (await f.count()) await f.first().fill(v); };
    await fill(/ФИО|Имя/, "Павел Андреевич Логинов"); await fill(/почт/i, col); await fill(/Должность/, "Менеджер по логистике");
    await snap(p, "s5-invite-filled-ru-1440", false);
    await dlg.getByRole("button", { name: /Направить приглашение/ }).last().click(); await p.waitForTimeout(2000);
    await snap(p, "s5-invited-ru-1440");
    const ms = await mailLog(col, "invitation");
    const url = ms[0]?.payload?.data?.url ?? ms[0]?.payload?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
    const c = await t.page("colleague", { lang: "ru", viewport: { width: 390, height: 844 } });
    await c.goto(t.local(url)); await c.waitForTimeout(2000);
    await snap(c, "s5-accept-page-ru-390");
    if (await c.locator("#password").count()) { await c.fill("#password", NEWPW); await c.fill("#again", NEWPW); }
    await c.getByRole("button", { name: /Принять/ }).click().catch(() => {}); await c.waitForTimeout(1500);
    if (await c.locator("#kc-form-login").count()) await t.keycloak(c, col, NEWPW);
    await c.waitForTimeout(3000);
    await snap(c, "s5-colleague-first-landing-ru-390");
    fs.writeFileSync(path.join(__dirname, `life-${RUN}-col.json`), JSON.stringify({ col }));
  },
};

(async () => {
  t = await start();
  for (const s of process.argv.slice(2)) {
    const t0 = Date.now();
    try { await stages[s](); log({ stage: s, done: true, seconds: Math.round((Date.now() - t0) / 1000) }); console.log(`stage ${s} done`); }
    catch (e) { log({ stage: s, error: String(e).slice(0, 400) }); console.log(`stage ${s} ERROR ${String(e).slice(0, 300)}`); }
  }
  await t.browser.close();
})();
