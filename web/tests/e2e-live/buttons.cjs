// Every button on every page, as each party an A–Z run leaves behind (run it after everyone*.cjs and crawl.cjs, on that
// database): each one pressed, with nothing allowed to change (every write to the server is stopped on its way), and
// whatever it opens checked: no page error, no error screen, and a dialog or drawer with no gap in its words. The walks
// check what each act does; this checks that each screen's buttons open what they should, in the states the run leaves
// (the gap audit of 7 November: 86 actions had a button no suite ever pressed). Not in CI: an hour and more for every
// party, so run by hand when a screen's buttons change (ONLY=<words> for one party); the runs by hand press them too.
//   BASE=http://localhost:8080 node tests/e2e-live/buttons.cjs
const { T, K } = require("./ru.cjs");
const { start } = require("./lib.cjs");
const { PW } = require("./parties.cjs");

const people = [
  { who: "Sila's reviewer", user: "admin", pw: PW.staff, home: /\/admin\//, routes: ["/admin/", "/admin/organisations/", "/admin/reviews/", "/admin/rules/", "/admin/monitoring/", "/admin/desks/", "/admin/suggestions/"] },
  { who: "the head of the post", user: "s.gusev@customs.example", pw: PW.head, home: /\/customs\//, routes: ["/customs/", "/customs/officers/", "/customs/arrivals/", "/customs/questions/"], file: (id) => [`/customs/pack/?id=${id}`] },
  { who: "the officer", user: "a.vasiliev@customs.example", pw: PW.officer, home: /\/customs\//, routes: ["/customs/", "/customs/questions/"], file: (id) => [`/customs/pack/?id=${id}`] },
  { who: "the authorised signatory", user: "orlov@oazis.example", pw: PW.broker, home: /\/broker\//, routes: ["/broker/", "/broker/requests/", "/broker/team/", "/broker/papers/", "/broker/messages/"],
    file: (id) => [`/broker/file/?id=${id}`, `/broker/declaration/?id=${id}`], client: (id) => [`/broker/clients/?id=${id}`] },
  { who: "the importer", user: "r.kondratieva@baltikafoods.example", pw: PW.imp, home: /\/trade\//, routes: ["/trade/", "/trade/partners/", "/trade/settings/", "/trade/papers/", "/trade/messages/", "/trade/documents/"], file: (id) => [`/trade/shipment/?id=${id}`] },
];
// (what leaves the page or the session, or only switches the view, isn't what this checks)
// a button already pressed on that kind of page (the same label on another file's page) isn't pressed again, and
// a party's files are the first eight (each state of a file a run leaves is among them): about ten minutes in all
const SKIP = T(/^(Sign out|Menu|Open menu|Close menu|Back|Next|Previous)$/i);
const GAPS = /undefined|NaN|\[object |\$\{|null\b/;

(async () => {
  const t = await start();
  const { ok, page, signIn, state, B } = t;
  // (ONLY=<words>: the people whose name has them, to look at one again)
  for (const x of people.filter((y) => !process.env.ONLY || y.who.includes(process.env.ONLY))) {
    const p = await page(x.who, {});
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
    try { await signIn(p, x.user, x.pw, x.home); } catch (e) { ok(false, `${x.who} signs in (${e.message.slice(0, 80)})`); continue; }
    const st = await state(p);
    const files = (st?.shipments ?? []).map((s) => s.id).slice(0, 8);
    const clients = Object.values(st?.orgs ?? {}).filter((o) => o.kind === "trading" && (st?.mandates ?? []).some((m) => m.importer === o.id)).map((o) => o.id);
    const routes = [...x.routes, ...(x.file ? files.flatMap(x.file) : []), ...(x.client ? clients.flatMap(x.client) : [])];
    // nothing changes: every write to the server is stopped (the screen says it couldn't, which is not what this reads)
    await p.route(`${B}/api/**`, (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
    const bad = [];
    let pressed = 0;
    const seen = new Set();
    for (const r of routes) {
      await p.goto(`${B}${r}`); await p.waitForTimeout(1200);
      if (process.env.TRACE) console.error(`${x.who} ${r} (${pressed} pressed)`);
      const n = Math.min(await p.locator("main button:visible").count(), 60);
      for (let i = 0; i < n; i++) {
        const b = p.locator("main button:visible").nth(i);
        const label = ((await b.getAttribute("aria-label").catch(() => null)) ?? (await b.innerText().catch(() => ""))).trim().split("\n")[0].slice(0, 60);
        const key = `${r.split("?")[0]}|${label}`;
        if (!label || SKIP.test(label) || seen.has(key) || !(await b.isEnabled().catch(() => false))) continue;
        seen.add(key);
        if (process.env.TRACE) console.error(`  pressing "${label}"`);
        errors.length = 0;
        // each press, with what it opens read, in 20 seconds at most: one that hangs is a finding, and the page is opened again
        const press = async () => {
        const chooser = p.waitForEvent("filechooser", { timeout: 600 }).then((c) => c, () => null);
        await b.click({ timeout: 2000 }).catch(() => {});
        await chooser; await p.waitForTimeout(350);
        pressed++;
        const text = await p.locator("body").innerText().catch(() => "");
        const screen = text.match(T(/Something went wrong|Application error|Unhandled Runtime Error/i))?.[0];
        const dialog = p.locator("[role=dialog]:visible").last();
        const opened = (await dialog.count()) ? await dialog.innerText().catch(() => "") : "";
        const gap = opened.split("\n").find((l) => GAPS.test(l));
        if (errors.length || screen || gap) bad.push(`${r} "${label}": ${[...errors, screen, gap && `dialog: ${gap.slice(0, 80)}`].filter(Boolean).join("; ")}`);
        if (opened) { await p.keyboard.press("Escape"); await p.waitForTimeout(250); }
        // whatever it left open or wherever it went, back to the page as it was
        if (!p.url().includes(r.split("?")[0]) || (await p.locator("[role=dialog]:visible").count())) { await p.goto(`${B}${r}`); await p.waitForTimeout(1000); }
        };
        const done = await Promise.race([press().then(() => true, () => true), new Promise((ok) => setTimeout(() => ok(false), 20000))]);
        if (!done) { bad.push(`${r} "${label}": still going after 20 seconds`); await p.goto(`${B}${r}`).catch(() => {}); await p.waitForTimeout(1000); }
      }
    }
    ok(!bad.length, `${x.who}: every button on ${routes.length} pages opens cleanly (${pressed} pressed)${bad.length ? `: ${bad.slice(0, 6).join(" | ")}` : ""}`);
    await p.context().close();
  }
  // (each write stopped is a "Not done" on the screen, by design here: the run's own check on those doesn't apply)
  console.log(t.out.join("\n"));
  await t.browser.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
