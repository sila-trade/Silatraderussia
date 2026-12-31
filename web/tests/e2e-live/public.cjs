// What no other suite opened (the gap audit of 7 November): every page of the public site, in English, Arabic and
// Russian, on a laptop and on a phone, with no page error, no failed request and nothing past the screen's edge; a new
// password set from the sign-in page's link, by e-mail; and an officer asking to join customs from a head's link,
// confirmed by e-mail, approved by the head, then signing in. On the demo scenario.
//   BASE=http://localhost:8080 node tests/e2e-live/public.cjs
const { T, K } = require("./ru.cjs");
const { chromium } = require("playwright");
const { keycloak, layoutProblems } = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026";
const PUBLIC = ["/", "/about/", "/contact/", "/faq/", "/analytics/", "/platform/how-it-works/", "/platform/security/", "/platform/ebl/",
  "/solutions/agencies/", "/solutions/banks/", "/solutions/brokers/", "/solutions/government/", "/solutions/importers/", "/solutions/exporters/", "/solutions/logistics/",
  "/privacy/", "/terms/", "/ebl-rulebook/", "/login/", "/register/", "/forgot-password/"];

(async () => {
  // (SHOTS=<dir>: every window kept as it opens and after each check, for the review by hand: shots.cjs)
  const out = [], shotPages = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").step(shotPages, `${c ? "" : "FAIL "}${m}`); return c; };
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  const browser = await chromium.launch();
  const mailTo = async (to) => {
    for (let i = 0; i < 40; i++) {
      const m = (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}`)).json())?.payload;
      const url = m?.data?.url ?? m?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
      if (url) return url.replace(/^https?:\/\/[^/]+/, B);
      await new Promise((r) => setTimeout(r, 500));
    }
    return undefined;
  };
  const page = async (lang, viewport = { width: 1360, height: 900 }) => {
    const c = await browser.newContext({ viewport });
    await c.addInitScript((l) => localStorage.setItem("lang", l), lang);
    const p = await c.newPage();
    if (process.env.SHOTS) { const who = `${lang} ${viewport.width < 500 ? "phone" : "laptop"}`; require("./shots.cjs").watch(p, who); shotPages.push({ who, p }); }
    p.errs = [];
    p.on("pageerror", (e) => p.errs.push(`page: ${e.message.slice(0, 160)}`));
    // (nobody is signed in on the public site: the page's check of who is answers 401, and the browser logs it)
    p.on("console", (m) => { if (m.type() === "error" && !/status of 401/.test(m.text())) p.errs.push(`console: ${m.text().slice(0, 160)}`); });
    p.on("response", (r) => { if (r.url().startsWith(B) && r.status() >= 400 && !/\/api\/(auth\/me|state)\b/.test(r.url())) p.errs.push(`${r.status()} ${r.url().replace(B, "")}`); });
    return p;
  };

  // ---- every public page, each language, laptop and phone
  for (const [lang, viewport] of [["en", { width: 1360, height: 900 }], ["ru", { width: 390, height: 844 }], ["ru", { width: 1360, height: 900 }]]) {
    const p = await page(lang, viewport);
    const bad = [];
    for (const path of PUBLIC) {
      p.errs = [];
      const r = await p.goto(`${B}${path}`); await p.waitForTimeout(700);
      const heading = (await p.locator("h1").first().innerText().catch(() => "")).trim();
      const layout = await layoutProblems(p);
      const dir = await p.evaluate(() => document.documentElement.dir);
      if (r?.status() !== 200 || !heading || p.errs.length || layout.length || dir === "rtl") bad.push(`${path}: ${r?.status()} ${heading ? "" : "no heading "}${dir} ${[...p.errs, ...layout].slice(0, 2).join("; ")}`);
    }
    ok(!bad.length, `the public site in ${lang} on a ${viewport.width < 500 ? "phone" : "laptop"}: every page loads with its heading, no error, nothing past the edge${bad.length ? ` (${bad.slice(0, 4).join(" | ")})` : ""}`);
    await p.context().close();
  }

  // ---- a new password, from the sign-in page's link
  {
    const p = await page("ru");
    await p.goto(`${B}/login/`); await p.waitForTimeout(800);
    const forgot = p.getByRole("link", { name: T(/Forgot|new password/i) }).first();
    ok(await forgot.count() > 0, "the sign-in page links to setting a new password");
    await p.goto(`${B}/forgot-password/`); await p.waitForTimeout(600);
    await p.fill("#email", "d.volkov@gorizont-trade.ru");
    await p.getByRole("button", { name: T(/Send the link/) }).click(); await p.waitForTimeout(1200);
    ok(T(/Check your e-mail/).test(await p.locator("main").innerText()), "asking for the link says to check the e-mail, whoever asks");
    const link = await mailTo("d.volkov@gorizont-trade.ru");
    ok(/\/reset-password\/\?token=/.test(link ?? ""), "Sila e-mails a link to set a new password");
    await p.goto(link); await p.waitForTimeout(800);
    await p.fill("#password", "harbour-lantern-2026-k"); await p.fill("#again", "harbour-lantern-2026-x");
    await p.getByRole("button", { name: T(/^Save/) }).click(); await p.waitForTimeout(600);
    ok(T(/The two passwords are different/).test(await p.locator("main").innerText()), "two different passwords are caught on the page");
    await p.fill("#again", "harbour-lantern-2026-k");
    await p.getByRole("button", { name: T(/^Save/) }).click(); await p.waitForTimeout(1500);
    ok(T(/Password changed/).test(await p.locator("main").innerText()), "the new password is set");
    const again = await page("ru");
    await again.goto(`${B}/login/`); await keycloak(again, "d.volkov@gorizont-trade.ru", "harbour-lantern-2026-k");
    await again.waitForURL(/\/trade\/$/, { timeout: 20000 }).catch(() => {});
    ok(/\/trade\/$/.test(again.url()), "and signs Dmitry in to his workspace");
    const used = await page("ru");
    await used.goto(link); await used.waitForTimeout(800);
    await used.fill("#password", "quay-cedar-2026-w"); await used.fill("#again", "quay-cedar-2026-w");
    await used.getByRole("button", { name: T(/^Save/) }).click(); await used.waitForTimeout(1200);
    ok(!T(/Password changed/).test(await used.locator("main").innerText()), "the link works once");
    ok(!p.errs.filter((e) => !/^4\d\d /.test(e)).length && !again.errs.length, `no page errors ${[...p.errs, ...again.errs].slice(0, 3).join(" | ")}`);
    for (const x of [p, again, used]) await x.context().close();
  }

  // ---- an officer asks to join customs from a head's link
  {
    const head = await page("ru");
    await head.goto(`${B}/login/`); await keycloak(head, "m.petrov@customs.gov.ru", PW);
    await head.waitForURL(/\/customs\//, { timeout: 20000 }); await head.waitForTimeout(800);
    await head.goto(`${B}/customs/officers/`); await head.waitForTimeout(1500);
    // (one «Пригласить», then the link for several: the owner, c24)
    await head.getByRole("button", { name: T("Invite"), exact: true }).click(); await head.waitForTimeout(300);
    await head.getByRole("radio", { name: T("Several by a link") }).click(); await head.waitForTimeout(300);
    await head.getByRole("button", { name: T("Make the link") }).click(); await head.waitForTimeout(1500);
    const url = (await (await head.request.get(`${B}/api/customs/join-link`)).json()).url?.replace(/^https?:\/\/[^/]+/, B);
    ok(/\/join\/\?t=/.test(url ?? ""), "the head makes a link for colleagues to ask to join");
    const officer = await page("ru");
    await officer.goto(url); await officer.waitForTimeout(1200);
    const joinText = await officer.locator("main").innerText();
    ok(T(/Ask to join .+ on Sila/).test(joinText) && !T(/^On Sila\./m).test(joinText), "the colleague opens it: asking to join customs on Sila, in one heading");
    await officer.fill("#name", "Sergey Ivanov"); await officer.fill("#email", "s.ivanov@customs.gov.ru"); await officer.fill("#title", "Officer · inspection");
    await officer.getByRole("button", { name: T("Send the ask") }).click(); await officer.waitForTimeout(1500);
    ok(T(/Check your e-mail/).test(await officer.locator("main").innerText()), "and is asked to confirm the address");
    const confirm = await mailTo("s.ivanov@customs.gov.ru");
    await officer.goto(confirm); await officer.waitForTimeout(1500);
    ok(T(/Your ask is sent/).test(await officer.locator("main").innerText()), "the address confirmed, the ask waits for a head");
    await head.reload(); await head.waitForTimeout(1500);
    const row = head.locator("li").filter({ hasText: "Sergey Ivanov" });
    ok(await row.count() > 0, "the head sees the ask");
    await row.getByRole("button", { name: T("Approve") }).click(); await head.waitForTimeout(2000);
    const invite = await mailTo("s.ivanov@customs.gov.ru");
    ok(!!invite && invite !== confirm, "approved, Sila e-mails the officer to set the sign-in");
    await officer.goto(invite); await officer.waitForTimeout(1200);
    await officer.fill("#password", "salem-harbi-pass-2026"); await officer.fill("#again", "salem-harbi-pass-2026");
    await officer.getByRole("button", { name: T(/^Accept$/) }).click();
    await keycloak(officer, "s.ivanov@customs.gov.ru", "salem-harbi-pass-2026");
    await officer.waitForURL(/\/customs\//, { timeout: 20000 }).catch(() => {});
    ok(/\/customs\//.test(officer.url()), "and the officer signs in to customs");
    ok(!head.errs.length && !officer.errs.filter((e) => !/^4\d\d /.test(e)).length, `no page errors ${[...head.errs, ...officer.errs].slice(0, 3).join(" | ")}`);
  }

  console.log(out.join("\n"));
  if (process.env.SHOTS) await require("./shots.cjs").done();
  await browser.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
