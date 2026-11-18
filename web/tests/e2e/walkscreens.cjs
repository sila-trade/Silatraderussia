// Every party's screen at every step of a walked file, on a phone, in English and Arabic. The journeys write each
// step's state (server: JOURNEY_STATES=<dir> npx vitest run test/journeys.test.ts -t "<walks>"); this opens each state
// in the built app and, for each party on the file, opens its own screen of it (its workspace, or the link it works
// from) at phone width, whenever its step changed. What must hold: nothing wider than the
// screen, no broken text (undefined, NaN, an object), no error on the page, and the step Sila holds for the party leads
// its screen, with its action: the importer's and the broker's file, and the page every other party works from. A step
// whose action is on the page itself links to a card that is there.
// STATES=<dir> node walkscreens.cjs [walk-name-filter]
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out"), DIR = process.env.STATES, ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;
if (!DIR) { console.error("STATES=<dir of journey states> required"); process.exit(2); }
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|Infinity/;
const ws = (o) => (o.kind === "broker" ? "broker" : "trade");
const fileUrl = (w, id) => (w === "broker" ? `/broker/file/?id=${id}` : `/trade/shipment/?id=${id}`);
// a title compared as text: its dates and counts move with the clock the app runs on
const loose = (t) => (t || "").replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch();
  const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  let errs = [];
  p.on("pageerror", (e) => errs.push(`pageerror: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errs.push(`console: ${m.text()}`); });
  await p.goto(B + "/login/");
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json") && (!ONLY || ONLY.test(f))).sort();
  const issues = [], last = {}; let pages = 0;
  for (const f of files) {
    const step = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")), walk = f.replace(/-\d+\.json$/, ""), st = step.st;
    for (const org of step.parties) {
      const o = st.orgs[org], plan = step.plans?.[org];
      if (!o || !plan?.en) continue;
      // only when its step changed since the last state of this walk
      const k = `${walk}|${org}`;
      if (last[k] === plan.en) continue;
      last[k] = plan.en;
      const person = Object.values(st.people).find((x) => x.org === org && !x.left);
      const req = st.requests.filter((r) => r.shipment === step.id && r.to === org && r.state === "open").pop();
      const url = o.member ? fileUrl(ws(o), step.id) : req ? `/request/?t=${req.token}` : null;
      if (!url || !person) continue;
      for (const lang of ["en", "ar"]) {
        errs = [];
        await p.evaluate(([s, sess, l]) => { localStorage.setItem("sila_state", s); localStorage.setItem("sila_session", sess); localStorage.setItem("lang", l); },
          [JSON.stringify(st), JSON.stringify({ user: "demo", ws: ws(o), org, person: person.id, exp: Date.now() + 36e5 }), lang]);
        try { await p.goto(B + url, { waitUntil: "networkidle" }); } catch (e) { issues.push({ walk: f, org, lang, url, kind: "nav", detail: e.message.split("\n")[0] }); continue; }
        await p.waitForTimeout(350);
        pages++;
        const r = await p.evaluate(() => {
          const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
          const wide = sw <= W + 1 ? [] : [...document.querySelectorAll("body *")].filter((e) => { const b = e.getBoundingClientRect(); return b.right > W + 1 && b.width > 0; })
            .filter((e) => ![...e.children].some((c) => c.getBoundingClientRect().right > W + 1)).slice(0, 4)
            .map((e) => `${e.tagName.toLowerCase()} r=${Math.round(e.getBoundingClientRect().right)} "${(e.textContent || "").trim().slice(0, 60)}"`);
          // the step's links into the page: each lands on a card that is there
          const dead = [...document.querySelectorAll('section[aria-label] a[href^="#"]')].map((a) => a.getAttribute("href").slice(1)).filter((id) => id && !document.getElementById(id));
          return { W, sw, wide, dead, text: document.querySelector("main")?.innerText ?? document.body.innerText };
        });
        const where = { walk: f, org: o.short.en, lang, url };
        if (r.wide.length) issues.push({ ...where, kind: "wider than the screen", detail: `${r.sw}px on ${r.W}px: ${r.wide.join(" | ")}` });
        const m = r.text.match(BAD); if (m) issues.push({ ...where, kind: "broken text", detail: r.text.slice(Math.max(0, m.index - 80), m.index + 40).replace(/\s+/g, " ") });
        for (const e of errs) issues.push({ ...where, kind: "error", detail: e.slice(0, 200) });
        // (the party pages: the importer's and broker's file link to its tabs by their address)
        const party = o.kind !== "broker" && org !== st.shipments.find((x) => x.id === step.id)?.importer;
        if (party) for (const id of r.dead) issues.push({ ...where, kind: "step links to nothing", detail: `#${id} for "${plan.today?.en ?? plan.en}"` });
        // (the app runs on today's clock: the step as worked out for today, which the journeys record beside it)
        const shown = plan.today ?? plan, title = lang === "en" ? shown.en : shown.ar;
        const leads = !!plan.today || step.now <= Date.now();
        if (leads && title && !loose(r.text).includes(loose(title))) issues.push({ ...where, kind: "step not shown", detail: `"${title}"` });
        // and its lead action with it
        const act = lang === "en" ? shown.act : shown.actAr;
        if (leads && act && loose(r.text).includes(loose(title)) && !loose(r.text).includes(loose(act))) issues.push({ ...where, kind: "lead action not shown", detail: `"${act}" for "${title}"` });
      }
    }
  }
  console.log(JSON.stringify({ states: files.length, pages, issues }, null, 1));
  await br.close(); srv.close();
  process.exit(issues.length ? 1 : 0);
})();
