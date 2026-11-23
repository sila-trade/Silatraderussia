// Every page of every workspace, as each party an A–Z run leaves behind (run it after everyone*.cjs, on that database):
// no page error, no console error, no failed call to the API, no error screen, and nobody sent elsewhere; in English on
// a laptop, and in Arabic on a phone, where no page scrolls sideways, not even with a long company name in every place
// that cuts one short; on both, nothing fixed to the screen is placed by a
// card, no text is cut, and nothing lies past the screen's edge.
const { start, layoutProblems, longNameWidth, strandedStops } = require("./lib.cjs");
const { PW } = require("./parties.cjs");

(async () => {
  const t = await start();
  const { B, ok, page, signIn, state } = t;
  const people = [
    { who: "Sila's reviewer", user: "admin", pw: PW.staff, home: /\/admin\//, routes: ["/admin/", "/admin/audit/", "/admin/desks/", "/admin/monitoring/", "/admin/organisations/", "/admin/reviews/", "/admin/rules/", "/admin/verifications/", "/admin/health/", "/account/"] },
    { who: "the head of the post", user: "saad.azmi@customs.example", pw: PW.head, home: /\/customs\//, routes: ["/customs/", "/customs/arrivals/", "/customs/brief/", "/customs/lookup/", "/customs/officers/", "/customs/post/", "/customs/questions/"], file: (id) => [`/customs/pack/?id=${id}`] },
    { who: "the officer", user: "a.enezi@customs.example", pw: PW.officer, home: /\/customs\//, routes: ["/customs/", "/customs/arrivals/", "/customs/lookup/", "/customs/questions/"], file: (id) => [`/customs/pack/?id=${id}`] },
    { who: "the pre-arrival desk", user: "ivanova.desk@customs.example", pw: PW.desk, home: /\/customs\//, routes: ["/customs/", "/customs/arrivals/", "/customs/brief/", "/customs/lookup/"], file: (id) => [`/customs/pack/?id=${id}`] },
    { who: "the licensed broker", user: "orlov@oazis.example", pw: PW.broker, home: /\/broker\//, routes: ["/broker/", "/broker/files/", "/broker/requests/", "/broker/bank-set/", "/broker/messages/", "/broker/papers/", "/broker/questions/", "/broker/team/", "/account/"],
      file: (id) => [`/broker/file/?id=${id}`, `/broker/declaration/?id=${id}`, `/broker/package/?id=${id}`], client: (id) => [`/broker/clients/?id=${id}`] },
    { who: "the clerk", user: "kozlova@oazis.example", pw: PW.clerk, home: /\/broker\//, routes: ["/broker/", "/broker/files/", "/broker/requests/", "/broker/papers/"], file: (id) => [`/broker/file/?id=${id}`, `/broker/declaration/?id=${id}`], client: (id) => [`/broker/clients/?id=${id}`] },
    { who: "the importer", user: "reem@bayanfoods.example", pw: PW.imp, home: /\/trade\//, routes: ["/trade/", "/trade/documents/", "/trade/messages/", "/trade/new/", "/trade/papers/", "/trade/partners/", "/trade/settings/", "/trade/shipments/", "/trade/bank-set/", "/account/"], file: (id) => [`/trade/shipment/?id=${id}`] },
    { who: "the importer's colleague", user: "ilebedev@bayanfoods.example", pw: PW.colleague, home: /\/trade\//, routes: ["/trade/", "/trade/shipments/", "/trade/papers/"], file: (id) => [`/trade/shipment/?id=${id}`] },
  ];
  // ALL=1: each language on both screens (docs/build/MVP-PLAN.md Step 7); SHOTS=<dir>: a screenshot of every page, by
  // language and screen, then party
  const laptop = { width: 1360, height: 900 }, phone = { width: 390, height: 844 };
  const combos = process.env.ALL ? [["en", laptop], ["ar", laptop], ["en", phone], ["ar", phone]] : [["en", laptop], ["ar", phone]];
  const slug = (s) => s.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home";
  for (const [lang, viewport] of combos) for (const x of people) {
    const p = await page(x.who, { lang, viewport });
    const seen = [];
    p.on("console", (m) => { if (m.type() === "error") seen.push(`console: ${m.text().slice(0, 160)}`); });
    p.on("response", (r) => { if (r.url().includes("/api/") && r.status() >= 400) seen.push(`${r.status()} ${r.request().method()} ${r.url().replace(B, "")}`); });
    // in any language: the form, then Enter
    const enter = () => t.signIn(p, x.user, x.pw, x.home);
    try { await (lang === "en" ? signIn(p, x.user, x.pw, x.home) : enter()); } catch (e) { ok(false, `${x.who} signs in (${lang}: ${e.message.slice(0, 80)})`); continue; }
    const st = await state(p);
    const files = (st?.shipments ?? []).map((s) => s.id);
    const clients = Object.values(st?.orgs ?? {}).filter((o) => o.kind === "trading" && (st?.mandates ?? []).some((m) => m.importer === o.id)).map((o) => o.id);
    const routes = [...x.routes, ...(x.file ? files.flatMap(x.file) : []), ...(x.client ? clients.flatMap(x.client) : [])];
    const bad = [];
    for (const r of routes) {
      seen.length = 0;
      await p.goto(`${B}${r}`); await p.waitForTimeout(1500);
      const text = await p.locator("body").innerText().catch(() => "");
      const screen = text.match(/Something went wrong|Application error|could not be found|Unhandled Runtime Error/i)?.[0];
      if (screen) seen.push(`error screen: ${screen}`);
      if (!p.url().includes(r.split("?")[0])) seen.push(`sent to ${p.url().replace(B, "")}`);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 1) seen.push(`scrolls sideways by ${wide}px`);
      for (const x of await layoutProblems(p)) seen.push(x);
      if (lang === "ar") for (const x of await strandedStops(p)) seen.push(x);
      if (viewport === phone) { const long = await longNameWidth(p); if (long.px > 1) seen.push(`a long company name makes it scroll sideways by ${long.px}px (${long.where})`); }
      if (process.env.SHOTS) {
        const dir = require("path").join(process.env.SHOTS, `${lang}-${viewport === phone ? "phone" : "laptop"}`, slug(x.who));
        require("fs").mkdirSync(dir, { recursive: true });
        await p.screenshot({ path: require("path").join(dir, `${slug(r)}.png`), fullPage: true });
      }
      for (const e of new Set(seen)) bad.push(`${r}: ${e}`);
    }
    ok(!bad.length, `${x.who} opens every page of the workspace and each file they see (${routes.length} pages, ${lang === "ar" ? "Arabic" : "English"} on a ${viewport === phone ? "phone" : "laptop"})${bad.length ? `: ${bad.slice(0, 4).join(" | ")}` : ""}`);
    await p.context().close();
  }
  // the parties who work from a link (the supplier, the forwarder, the shipping agent, a bank not on Sila): each link the
  // importer's files sent, opened as its party opens it, with the same checks
  const imp = people.find((x) => x.who === "the importer");
  const ip = await page("links", {});
  await signIn(ip, imp.user, imp.pw, imp.home);
  const ist = await state(ip);
  await ip.context().close();
  const links = (ist?.requests ?? []).filter((r) => r.token).map((r) => ({ token: r.token, who: `${ist.orgs[r.to]?.name?.en ?? r.to} (link, ${r.shipment})` }));
  for (const [lang, viewport] of combos) for (const l of links) {
    const p = await page(l.who, { lang, viewport });
    const seen = [];
    // (nobody signs in to open a link: the page's check on who is signed in answers 401, which is how it says so, and
    // the browser logs it; any other call that fails is a finding)
    let others = 0;
    p.on("response", (r) => {
      if (!r.url().includes("/api/") || r.status() < 400) return;
      if (r.status() === 401 && r.url().endsWith("/api/auth/me")) return;
      if (r.status() === 401) others++;
      seen.push(`${r.status()} ${r.request().method()} ${r.url().replace(B, "")}`);
    });
    p.on("console", (m) => { if (m.type() === "error" && (others || !/status of 401/.test(m.text()))) seen.push(`console: ${m.text().slice(0, 160)}`); });
    p.link = l.token;
    await p.goto(`${B}/request/?t=${l.token}`); await p.waitForTimeout(1800);
    const text = await p.locator("body").innerText().catch(() => "");
    const screen = text.match(/Something went wrong|Application error|could not be found|Unhandled Runtime Error/i)?.[0];
    if (screen) seen.push(`error screen: ${screen}`);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 1) seen.push(`scrolls sideways by ${wide}px`);
    for (const x of await layoutProblems(p)) seen.push(x);
    if (lang === "ar") for (const x of await strandedStops(p)) seen.push(x);
    if (viewport === phone) { const long = await longNameWidth(p); if (long.px > 1) seen.push(`a long company name makes it scroll sideways by ${long.px}px (${long.where})`); }
    if (process.env.SHOTS) {
      const dir = require("path").join(process.env.SHOTS, `${lang}-${viewport === phone ? "phone" : "laptop"}`, "links");
      require("fs").mkdirSync(dir, { recursive: true });
      await p.screenshot({ path: require("path").join(dir, `${slug(l.who)}.png`), fullPage: true });
    }
    // a link that closed (its party owes nothing more after the declaration: view.ts linkLive) says so; the calls it
    // no longer answers are expected there
    const closed = /This link no longer works|لم يعد هذا الرابط يعمل|Nothing more is needed from you|لا شيء مطلوب منكم بعد الآن/.test(text);
    const bad = closed ? seen.filter((x) => !/status of (401|410)|^(401|410) /.test(x)) : seen;
    ok(!bad.length, `${l.who} opens its link${closed ? ", closed now and saying so" : ""} (${lang === "ar" ? "Arabic" : "English"} on a ${viewport === phone ? "phone" : "laptop"})${bad.length ? `: ${[...new Set(bad)].slice(0, 4).join(" | ")}` : ""}`);
    await p.context().close();
  }
  await t.finish();
})().catch((e) => { console.log(`ERROR ${e.message}`); process.exit(1); });
