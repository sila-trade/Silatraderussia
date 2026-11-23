// Customs refinements: signals on shared files, the arrivals list by day and attention, the head assigns files,
const { pickGoods, transport, setDates, DESKS } = require("./goods.cjs");
// the officer's own list and shift e-mail, the post's rules and notice signed by its head, the admin's view of them.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
fs.mkdirSync("cust", { recursive: true });
// opening a file with a broker signs that shipment's appointment (EAEU Common Customs Law Art. 111)
const signOpening = async (p) => { const d = p.getByRole("dialog", { name: /Review and sign|المراجعة والتوقيع/ }); if (!(await d.waitFor({ state: "visible", timeout: 2500 }).then(() => true).catch(() => false))) return; await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /Sign appointment|توقيع التفويض/ }).click(); await p.waitForTimeout(3300); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const as = async (ws, org, person, url) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); await p.goto(base + url); await p.reload(); await p.waitForTimeout(900); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const sign = async () => { const d = p.getByRole("dialog", { name: "Review and sign" }); await d.locator("input[type=checkbox]").check(); await d.locator("button").last().click(); await p.waitForTimeout(3300); };
  const newFile = async () => {
    await as("trade", "gorizont", "p-sokolova", "/trade/new/");
    await p.getByRole("button", { name: /Ningbo Everbright/ }).first().click();
    await p.getByRole("button", { name: "Continue" }).click();
    await pickGoods(p, [DESKS]);
    await p.getByRole("button", { name: "Continue" }).click();
    await transport(p, "Ningbo");
    await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: /Open the file and ask/ }).click(); await signOpening(p); await p.waitForURL(/trade\/shipment/); await p.waitForTimeout(700);
    const s = await st(); return s.shipments[0];
  };
  await p.goto(base + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
  try {

  // 1. the head of Saint Petersburg: the desk opens on the post, by arrival day, the reused invoice first; nobody assigns files
  await as("customs", "fts", "p-petrov", "/customs/");
  ok(await p.getByRole("heading", { name: "Pre-arrival" }).isVisible(), "the pre-arrival desk");
  ok(await p.getByRole("combobox").filter({ has: p.locator("option", { hasText: /^Saint Petersburg/ }) }).inputValue() === "spb", "the location opens on the head's own post");
  ok(await p.getByRole("tab", { name: /^All/ }).isVisible() && await p.getByRole("tab", { name: /Look closely/ }).isVisible() && await p.getByRole("tab", { name: /Reviewed/ }).isVisible(), "tabs: all, then by what to do (look closely first), reviewed");
  const ids = await p.locator("main a[href*='/customs/pack/']").evaluateAll((as) => as.map((a) => a.getAttribute("href").split("id=")[1]));
  ok(ids.indexOf("SF-26-0416") >= 0 && ids.indexOf("SF-26-0416") < ids.indexOf("SF-26-0415"), "within the week, the reused invoice comes before the tyres (look closely first)");
  await p.getByRole("tab", { name: /Look closely/ }).click(); await p.waitForTimeout(400);
  ok((await p.locator("main a[href*='/customs/pack/']").first().getAttribute("href")).includes("SF-26-0416"), "Look closely: the reused invoice first");
  await p.getByRole("tab", { name: /^All/ }).click(); await p.waitForTimeout(300);
  await p.screenshot({ path: "cust/1-head-arrivals.png", fullPage: true });

  // 2. the pack: signals, and the declaration from what the broker recorded
  await p.goto(base + "/customs/pack/?id=SF-26-0416"); await p.waitForTimeout(900);
  const sigCard = p.locator("main").getByRole("heading", { name: "Signals" }).locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
  ok(await sigCard.getByText(/Invoice CL-2026-0871 and packing list CL-2026-0871 are also on file SF-26-0353/).isVisible() && await sigCard.getByText("Look closely", { exact: true }).first().isVisible(), "signals: the reused papers, look closely");
  // Minpromtorg gives the certificate on the filed declaration, after arrival: not a missing document before it
  ok(!(await sigCard.getByText(/Certificate of conformity \(EAEU conformity\) not in yet/).count()), "signals: no 'not in yet' for the certificate Minpromtorg gives after the declaration");
  let s = await st();
  ok(await p.getByText(/Morskoy Clearing prepares the declaration from the documents|Arrived, not declared yet|Pre-arrival review/).first().isVisible(), "where it stands: not declared yet");
  ok(!(await p.getByPlaceholder(/the customs system/).count()), "no box for officers to retype the customs system");
  await p.screenshot({ path: "cust/2-head-pack.png", fullPage: true });
  await p.goto(base + "/customs/pack/?id=SF-26-0377"); await p.waitForTimeout(900);
  await p.screenshot({ path: "cust/2b-pack-0377.png", fullPage: true });
  { const card = await p.locator("main").innerText();
    ok(/Approved\s+Alexey Orlov/.test(card) && /Customs decides in the customs system|files it in the customs system and records its number/.test(card) && !/Temporary number/.test(card), "where it stands: approved by the licensed broker, then the customs system"); }

  // 3. the customs home: look at first
  await p.goto(base + "/customs/"); await p.waitForTimeout(900);
  ok((await p.locator("main a[href*='/customs/pack/']").first().getAttribute("href")).includes("SF-26-0416"), "home: the desk opens on all files, the reused invoice first");

  // 4. the head's post settings: notice and rules
  ok(await p.getByRole("link", { name: "Post settings" }).isVisible(), "the head has Post settings");
  await p.getByRole("link", { name: "Post settings" }).click(); await p.waitForURL(/customs\/post/); await p.waitForTimeout(700);
  { const t = await p.locator("main").innerText(); const here = t.match(/Rules at this post\s*(\d+)/)?.[1];
    ok(await p.getByText(/Signed by Filipp Rodionov on .*: 24 rules/).isVisible() && here === "24", `the post's rules were signed by its head (the ${here} that apply here)`); }
  ok(await p.getByRole("tab", { name: /Overview/ }).getAttribute("aria-selected") === "true", "post settings open on the overview");
  await p.getByRole("tab", { name: /Baseline/ }).click(); await p.waitForTimeout(200);
  ok(await p.getByText("Always on").first().isVisible(), "baseline rules are always on");
  await p.getByRole("tab", { name: /Overview/ }).click(); await p.waitForTimeout(200);
  await p.fill("#notice", "25"); await p.waitForTimeout(300);
  s = await st();
  ok(s.posts.spb.notice === 25, "notice set to 25 days");
  // (the desks reached the post 12 days before they arrive)
  await p.goto(base + "/customs/pack/?id=SF-26-0418"); await p.waitForTimeout(900);
  ok(await p.getByText(/Sent to customs \d+ days before arrival; the post asks for 25 days/).isVisible(), "a file shared with less notice shows a signal");
  await p.goto(base + "/customs/post/"); await p.waitForTimeout(800);
  await p.fill("#notice", "5"); await p.waitForTimeout(200);
  await p.getByRole("tab", { name: /Origin/ }).click(); await p.waitForTimeout(200);
  await p.getByLabel("Certificate of origin applies at this post").first().uncheck(); await p.waitForTimeout(300);
  s = await st();
  ok(s.posts.spb.off.includes("O-COO") && !s.posts.spb.off.some((id) => id.startsWith("B-")), "certificate of origin (non-EAEU) turned off; the baseline can't be");
  await p.getByRole("tab", { name: /Overview/ }).click(); await p.waitForTimeout(200);
  ok(await p.getByText(/Origin\s*2 apply · 1 off here/).isVisible(), "the overview shows the rule turned off");
  await p.getByRole("button", { name: /^(Sign the rules for this post|Sign again)$/ }).click(); await sign();
  s = await st();
  ok(s.posts.spb.approved.by === "p-petrov" && !s.posts.spb.approved.rules.includes("O-COO") && s.audit.some((a) => /Approved the document rules for Saint Petersburg/.test(a.what.en)), "the head signs: the rules on now apply, in the access log");
  await p.screenshot({ path: "cust/3-post-settings.png", fullPage: true });

  // 5. Sila adds a rule: off where turned off, waiting where the head signed
  await as("admin", "sila", "p-grigorieva", "/admin/rules/");
  await p.getByRole("tab", { name: /Origin/ }).click(); await p.waitForTimeout(200);
  ok(await p.getByText("Off at Saint Petersburg").first().isVisible(), "admin sees the rule off at Saint Petersburg");
  await p.getByRole("button", { name: "Add a rule" }).click();
  await p.locator("#ru-type").selectOption("INSCERT"); await p.locator("#ru-layer").selectOption("mode"); await p.locator("#ru-mode").selectOption("sea");
  await p.fill("#ru-note", "Insurance certificate for every sea shipment"); await p.fill("#ru-source", "Circular 12/2026");
  await p.getByRole("button", { name: "Add the rule" }).click(); await p.waitForTimeout(400);
  s = await st();
  const added = s.rules.find((r) => r.note.en === "Insurance certificate for every sea shipment");
  ok(added && await p.getByText(/Waiting for the head's signature at Saint Petersburg/).first().isVisible(), "a new rule waits for the head's signature at Saint Petersburg");
  // a new file at Saint Petersburg: no certificate of origin, and nothing yet from the new rule (the seller's insurance certificate
  // the terms call for is the law's own rule, not this one)
  let f = await newFile();
  ok(f.post === "spb", "the new file goes to Saint Petersburg");
  ok(!f.checklist.some((c) => c.type === "COO") && !f.checklist.some((c) => c.rule === added.id) && f.checklist.some((c) => c.type === "INV"), "new file: the post's signed rules (no certificate of origin, new rule not signed yet)");
  // the head sees the new rule and signs it in
  await as("customs", "fts", "p-petrov", "/customs/post/");
  ok(await p.getByText(/1 new, not signed yet/).isVisible() && await p.getByText(/1 new rule to sign/).isVisible(), "the overview shows the new rule waiting");
  await p.getByRole("tab", { name: /Transport/ }).click(); await p.waitForTimeout(200);
  ok(await p.getByText("New · not signed").isVisible(), "the head sees the new rule waiting");
  await p.getByRole("tab", { name: /Overview/ }).click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: /^(Sign the rules for this post|Sign again)$/ }).click(); await sign();
  f = await newFile();
  ok(f.checklist.some((c) => c.rule === added.id) && !f.checklist.some((c) => c.type === "COO"), "after signing, new files carry the new rule");

  // 6. the officer: the same desk, opening on the officer's post; no settings; shift e-mail
  await as("customs", "fts", "p-vasiliev", "/customs/");
  ok((await p.locator("main a[href*='/customs/pack/']").count()) > 0, "the officer sees the files at the post without anyone assigning them");
  ok(!(await p.getByRole("link", { name: "Post settings" }).count()), "an officer has no Post settings");
  await p.getByLabel(/^E-mail me each morning how many files arrive soon/).check(); await p.waitForTimeout(300);
  s = await st();
  ok(s.people["p-vasiliev"].digest === true, "shift e-mail switched on");
  await p.screenshot({ path: "cust/4-officer-mine.png", fullPage: true });
  await p.goto(base + "/customs/post/"); await p.waitForTimeout(800);
  ok(await p.getByText("For the head of the post.").isVisible(), "post settings are for the head only");

  // 7. the all-posts desk and the brief
  await as("customs", "fts", "p-ivanova", "/customs/arrivals/");
  ok(await p.getByRole("combobox").first().inputValue() === "all", "pre-arrival desk sees every post");
  await as("customs", "fts", "p-petrov", "/customs/brief/");
  ok(await p.getByRole("heading", { name: "Summary" }).isVisible() && !(await p.getByRole("heading", { name: "Signals on the files" }).isVisible()), "brief: opens on its overview");
  await p.emulateMedia({ media: "print" });
  ok(await p.getByRole("heading", { name: "Signals on the files" }).isVisible() && await p.getByRole("heading", { name: "Where the files come from" }).isVisible() && !(await p.locator("[role=tablist]").isVisible()), "brief: printing includes every section, without the tabs");
  await p.emulateMedia({ media: "screen" });
  await p.getByRole("tab", { name: /Problems and signals/ }).click(); await p.waitForTimeout(300);
  ok(await p.getByRole("heading", { name: "Signals on the files" }).isVisible() && await p.getByText("A check failed").isVisible(), "brief: signals on the files");

  // 8. phone and Arabic: no sideways scroll
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 } }); const q = await ph.newPage(); q.on("pageerror", (e) => errors.push(e.message));
  await q.goto(base + "/login/", { waitUntil: "networkidle" });
  for (const [lang, person, url] of [["en", "p-petrov", "/customs/arrivals/"], ["ar", "p-petrov", "/customs/arrivals/"], ["ar", "p-petrov", "/customs/pack/?id=SF-26-0416"], ["ar", "p-petrov", "/customs/post/"], ["en", "p-petrov", "/customs/post/"], ["ar", "p-petrov", "/customs/brief/"], ["ar", "p-ivanova", "/customs/"]]) {
    await q.evaluate(([lang, person]) => { localStorage.setItem("lang", lang); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "customs", org: "fts", person, exp: Date.now() + 36e5 })); }, [lang, person]);
    await q.goto(base + url); await q.reload(); await q.waitForTimeout(900);
    const w = await q.evaluate(() => document.documentElement.scrollWidth);
    ok(w <= 390, `phone ${lang} ${url}: width ${w}`);
  }
  await q.screenshot({ path: "cust/5-phone-ar-home.png", fullPage: true });
  await q.evaluate(() => { localStorage.setItem("lang", "ar"); }); await q.goto(base + "/customs/pack/?id=SF-26-0416"); await q.waitForTimeout(900);
  await q.screenshot({ path: "cust/6-phone-ar-pack.png", fullPage: true });

  } catch (e) { out.push("ERROR " + e.message.split("\n")[0]); await p.screenshot({ path: "cust/error.png", fullPage: true }); }
  console.log(out.join("\n"));
  console.log("errors:", errors.length ? errors.join(" | ") : "none");
  console.log(`cust: ${out.filter((x) => x.startsWith("PASS")).length} pass, ${out.filter((x) => !x.startsWith("PASS")).length} fail`);
  await browser.close(); srv.close();
})();
