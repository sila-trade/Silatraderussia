// PS stand repro for PS-03, PS-05, PS-08, PS-09 and PS-12: run against a local stand with the demo seeded with sign-ins
// (server: TEST_ROUTES=true, SANDBOX=on, MAIL_TRANSPORT=log). Prints PASS or FAIL per card; FAIL while the defect stands.
// Run: BASE=http://localhost:8107 FIXTURE_PASSWORD=… node PS-stand.cjs   (needs playwright)
const { chromium } = require("playwright");
const B = process.env.BASE || "http://localhost:8107", PW = process.env.FIXTURE_PASSWORD;
const say = (card, ok, what) => console.log(`${ok ? "PASS" : "FAIL"} ${card} ${what}`);
(async () => {
  const b = await chromium.launch();
  const signIn = async (user, lang = "ru") => {
    const c = await b.newContext({ viewport: { width: 1360, height: 900 } });
    await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
    const p = await c.newPage();
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3000);
    return { c, p };
  };
  // PS-03: an operator member (not admin) reads Sila's books, which «Финансы» keeps to the operator's admin
  { const { c, p } = await signIn("i.tarasov@sila.ru");
    const r = await p.request.get(B + "/api/admin/billing");
    say("PS-03", r.status() === 403, `GET /api/admin/billing as an operator member: ${r.status()}`);
    // PS-09: the same member opening «Финансы» by its address is told it is not theirs, not shown a blank page
    await p.goto(B + "/admin/finances/"); await p.waitForTimeout(3000);
    const main = (await p.locator("main").last().innerText().catch(() => "")).trim();
    say("PS-09", main.length > 0, `/admin/finances/ as an operator member: main says ${JSON.stringify(main.slice(0, 80))}`);
    await c.close(); }
  // PS-08: a link page opened without its token says so, rather than waiting for ever
  for (const route of ["/request/", "/request/bank-set/", "/request/bl/", "/accept/", "/verify-email/", "/join/"]) {
    const c = await b.newContext(); await c.addInitScript(() => { try { localStorage.setItem("lang", "ru"); } catch {} });
    const p = await c.newPage(); await p.goto(B + route); await p.waitForTimeout(15000);
    const t = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    say("PS-08", !/Загрузка…|Подождите…/.test(t), `${route} with no token after 15 s: ${JSON.stringify(t.slice(0, 80))}`);
    await c.close();
  }
  // PS-05: the importer's documents at phone width (390 px) scroll no sideways: the list question's two buttons wrap
  for (const lang of ["ru", "en"]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } });
    await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
    const p = await c.newPage();
    await p.goto(B + "/login/"); await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
    await p.fill("#username", "s.lebedev@dalprodukt.ru"); await p.fill("#password", PW); await p.click("#kc-login"); await p.waitForTimeout(3000);
    await p.goto(B + "/trade/shipment/?id=SF-26-0389"); await p.waitForTimeout(3000);
    await p.getByRole("tab", { name: lang === "ru" ? /^Документы/ : /^Documents/ }).first().click(); await p.waitForTimeout(1500);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    say("PS-05", wide <= 1, `SF-26-0389 Documents at 390 px (${lang}): ${wide} px wider than the screen`);
    await c.close();
  }
  // PS-12: a demo person's own name on the Russian account page is in Russian
  { const { c, p } = await signIn("o.smirnova@rpn.example");
    await p.goto(B + "/account/"); await p.waitForTimeout(3000);
    const t = await p.locator("body").innerText();
    say("PS-12", !/Olga Smirnova/.test(t), `/account/ in Russian names ${/Olga Smirnova/.test(t) ? "Olga Smirnova" : "the person in Russian"}`);
    await c.close(); }
  await b.close();
})();
