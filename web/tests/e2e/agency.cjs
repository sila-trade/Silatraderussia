// Agencies (Rospotrebnadzor, Minpromtorg) see shared files before arrival; exporters are verified and monitored all the time.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".json": "application/json" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const as = async (ws, org, person, url) => {
    await page.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person });
    await page.goto(base + url); await page.waitForTimeout(900);
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const ship = async (id) => (await state()).shipments.find((s) => s.id === id);
  const text = () => page.locator("main").innerText();

  // (the sign-in page loads in full first, so the next page's navigation doesn't cut across it)
  await page.goto(base + "/login/", { waitUntil: "networkidle" }); await page.evaluate(() => localStorage.clear());
  await page.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })));
  try {

  // the LED lamps reach Minpromtorg with the supplier's invoice: the supplier sends the invoice, the importer sends it on
  await page.goto(base + "/request/?t=t-0412"); await page.waitForTimeout(900);
  await page.locator("li", { hasText: "Commercial invoice" }).getByRole("button", { name: /^Upload$/ }).first().click();
  await page.getByRole("button", { name: /Use an example document/ }).click();
  await page.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
  { const d = page.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Sign and send" }).click(); await page.waitForTimeout(3300); }
  // the example invoice is back for a correction, so it waits; the importer sends it on by hand all the same
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412#documents");
  await page.getByRole("button", { name: "Send documents" }).first().click(); await page.waitForTimeout(400);
  if (await page.getByRole("dialog").getByRole("button", { name: "Choose documents" }).count()) await page.getByRole("dialog").getByRole("button", { name: "Choose documents" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "Commercial invoice" }).check(); await page.waitForTimeout(300);
  await page.getByRole("dialog").getByRole("button", { name: /^Send$/ }).click(); await page.waitForTimeout(600);
  ok(!!(await ship("SF-26-0412")).customs.agencies?.includes("rpn"), "the LED lamps reach Minpromtorg with the supplier's invoice, sent on");
  await page.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })));

  // the workspace chooser offers the agencies, each opened as its head
  await page.goto(base + "/workspaces/"); await page.waitForTimeout(700);
  ok(await page.getByRole("heading", { name: "Government agencies" }).count() === 1, "chooser: Government agencies is offered");
  await page.getByLabel("Agency").selectOption({ label: "EAEU conformity conformity: Minpromtorg" });
  await page.locator("section", { hasText: "Government agencies" }).getByRole("button", { name: "Open" }).click(); await page.waitForTimeout(1200);
  ok(/\/agency\/?$/.test(page.url()), `Minpromtorg opens on its desk (${page.url()})`);

  // Minpromtorg's desk: the EAEU conformity files that reached it; not the steel (nothing sent to Minpromtorg yet), not the food
  let t = await text();
  ok(["SF-26-0412", "SF-26-0416", "SF-26-0377"].every((id) => t.includes(id)) && !t.includes("SF-26-0405") && !t.includes("SF-26-0398") && !t.includes("SF-26-0389"), "Minpromtorg's desk: the LED lamps, the tiles and the fridges to check and plan; not the steel, nothing sent to Minpromtorg yet, nor the food");
  ok(/1 document problem/.test(t) && /To check and plan/.test(t) && /Documents to come/.test(t), "rows show document problems and what's still to plan");
  await page.locator("main button", { hasText: /^Planned/ }).first().click(); await page.waitForTimeout(400);
  t = await text();
  ok(t.includes("SF-26-0415") && /pneumatic tires/i.test(t), "planned: the tyres, named by their tariff line");

  // the LED lamps: no inspection report yet, so the documents can't be signed off; the rules' plan is an inspection at
  // the port, which Minpromtorg books for its own day
  await page.goto(base + "/agency/file/?id=SF-26-0412"); await page.waitForTimeout(900);
  t = await text();
  ok(!(await page.getByRole("button", { name: "Mark the documents checked" }).count()) && /Not sent yet: Technical inspection report \(EAEU conformity\)/.test(t) && /You mark them checked once they're all in/.test(t), "no inspection report yet: the checks wait, nothing to sign off");
  // one step at a time: the plan follows the documents' check, unless Minpromtorg plans ahead of them
  ok(/Plan on arrival\s+Once the documents are checked\. Plan now/.test(t), "the plan follows the documents' check, or is made ahead on demand");
  await page.getByRole("button", { name: "Plan now" }).click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Why this plan" }).click(); await page.waitForTimeout(200);
  t = await text();
  ok(/Plan on arrival\s+Technical inspection at the port/.test(t) && /waiting for the technical inspection report/.test(t) && /Required by law ·/.test(t) && !/Record a different plan/.test(t), "the rules' plan: inspection at the port, required by law, the report being missing");
  await page.getByRole("button", { name: "Your system set another plan" }).click(); await page.waitForTimeout(300);
  await page.getByRole("radio", { name: "Technical inspection at the port" }).check();
  await page.getByLabel("Expected on").fill("2026-10-23");
  await page.getByRole("button", { name: "Save the plan" }).click(); await page.waitForTimeout(600);
  let s = await ship("SF-26-0412");
  ok(s.agencies?.rpn?.plan?.path === "inspection" && s.agencies.rpn.booked?.on.startsWith("2026-10-23") && s.agencies.rpn.booked.kind === "inspection", `planned, expected 23 Oct (${s.agencies?.rpn?.booked?.on})`);
  ok(s.agencies.rpn.views.some((v) => v.by === "p-smirnova"), "the agency's view is logged on the file");
  ok(s.events.some((e) => /Minpromtorg plans: Technical inspection at the port, expected 23 Oct 2026/.test(e.action.en)), "the plan is on the file's history");
  ok((await page.getByText("the importer and broker see it").count()) === 1, "the plan shows with who sees it");

  // the tiles: the inspection report was already used on the earlier shipment; Minpromtorg asks for a replacement, which goes
  // to the importer to decide (it passes it on to the supplier, or answers otherwise)
  await page.goto(base + "/agency/file/?id=SF-26-0416"); await page.waitForTimeout(900);
  t = await text();
  ok(/BV-ES-26-1187 was already used on SF-26-0353/.test(t), "tiles: the reused inspection report is caught");
  await page.getByRole("button", { name: "Plan now" }).click(); await page.waitForTimeout(300); t = await text();
  ok(/Plan on arrival\s+Local procedures: technical inspection, and a sample tested in full in the laboratory/.test(t) && /Required by law/.test(t), "tiles: the law's plan is inspection and testing, said once, as required by law");
  await page.getByRole("button", { name: "Ask for a replacement technical inspection report (EAEU conformity)" }).click(); await page.waitForTimeout(500);
  s = await ship("SF-26-0416");
  const corr = s.customs.questions.find((q) => q.org === "rpn" && q.type === "KTIR" && q.state === "open");
  ok(corr && s.checklist.some((i) => i.question === corr.id && i.owner === "yugstroy" && i.from === "levante"), "the request goes to the importer, naming the supplier that issues it");
  ok(/Technical inspection report \(EAEU conformity\)\s+Requested \d+ \w+ 20\d\d/.test(await text()), "the check shows when the replacement was asked for");

  // ask the broker a question on the LED lamps
  await page.goto(base + "/agency/file/?id=SF-26-0412#questions"); await page.waitForTimeout(900);
  await page.locator("textarea").fill("Does the inspection report cover the 18 W panel lights as well?");
  await page.getByRole("button", { name: "Send", exact: true }).click(); await page.waitForTimeout(500);
  s = await ship("SF-26-0412");
  const q = s.customs.questions.find((x) => x.org === "rpn");
  const qi = s.checklist.find((i) => i.question === q?.id);
  // a question in words is a conversation on the file, not a document to send
  ok(q && q.state === "open" && !qi, "Minpromtorg's question is on the file, to answer in words (nothing added to the checklist)");

  // Rospotrebnadzor sees the food files and not the LED lamps
  await as("agency", "rsn", "p-belova", "/agency/");
  t = await text();
  await page.locator("main button", { hasText: /^Planned/ }).first().click(); await page.waitForTimeout(400);
  const planned = await text();
  ok(t.includes("SF-26-0389") && planned.includes("SF-26-0398") && !t.includes("SF-26-0412") && !planned.includes("SF-26-0412"), "Rospotrebnadzor sees the dates to plan and the turmeric planned, not the LED lamps");
  await page.goto(base + "/agency/file/?id=SF-26-0412"); await page.waitForTimeout(800);
  ok(/Not sent to you/.test(await text()), "Rospotrebnadzor can't open the LED lamps file");
  // the turmeric and chillies: a first import of chillies, so high risk; Rospotrebnadzor planned samples; its release follows the
  // declaration, in its own system
  await page.goto(base + "/agency/file/?id=SF-26-0398"); await page.waitForTimeout(900);
  await page.getByRole("button", { name: /What Sila checked/ }).click(); await page.waitForTimeout(300);
  t = await text();
  ok(/Health certificate covers the goods and their batches/.test(t) && /Export Inspection Council of India/.test(t), "turmeric file: health certificate checked against the batches, verifiable with EIC");
  // (Rospotrebnadzor decides on the filed declaration: until it is filed in the customs system, an outcome its system gave early is recorded on demand)
  ok(/Samples for the lab; goods held until the results\s+Sampling on \d+ Oct 2026/.test(t) && /Arrived on \d+ Oct 2026/.test(t) && /Not filed in the customs system yet: the decision is on the filed declaration/.test(t) && /Record it now/.test(t) && !/Save the plan/.test(t), "turmeric file: samples planned; the goods are here, the outcome follows the filed declaration");
  await page.goto(base + "/agency/file/?id=SF-26-0398#goods"); await page.waitForTimeout(600);
  ok(/High risk/.test(await text()) && /[Ff]irst import by Dalprodukt/.test(await text()), "turmeric goods: the chillies are a first import, high risk");

  // the dates and molasses: medium risk, the molasses short-dated; samples for the lab, visual inspection the alternative
  await page.goto(base + "/agency/file/?id=SF-26-0389"); await page.waitForTimeout(800);
  await page.getByRole("button", { name: /What Sila checked/ }).click(); await page.waitForTimeout(300);
  t = await text();
  ok(/Date molasses, 12 × 900 g has \d+ days of shelf life left on arrival/.test(t), "dates: the short-dated molasses is flagged");
  await page.getByRole("button", { name: "Plan now" }).click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Why this plan" }).click(); await page.waitForTimeout(200); t = await text();
  ok(/Plan on arrival\s+Samples for the lab after the visual inspection; the food held until the results\s+Default under the law ·/.test(t) && /medium risk food/.test(t) && /Or visual inspection, no samples: where the risk programme/.test(t), "dates: medium risk, samples for the lab, said once as the law's default, visual inspection where Rospotrebnadzor's programme provides for it");
  await page.goto(base + "/agency/file/?id=SF-26-0389#questions"); await page.waitForTimeout(800);
  t = await text();
  ok(/same producer/.test(t) && /Najd Food Industries makes both/.test(t), "Rospotrebnadzor's answered question on the dates shows");
  // the inspector keeps the rules' plan: samples, booked at the border
  await page.goto(base + "/agency/file/?id=SF-26-0389"); await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Plan now" }).click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Samples for the lab", exact: true }).click(); await page.waitForTimeout(600);
  s = await ship("SF-26-0389");
  ok(s.agencies?.rsn?.plan?.path === "sample" && s.agencies.rsn.booked?.kind === "sample", "Rospotrebnadzor plans samples for the lab and books them");

  // the importer sees Rospotrebnadzor's plan and what it means
  await as("trade", "dalprodukt", "p-slebedev", "/trade/shipment/?id=SF-26-0389#customs");
  t = await page.locator("body").innerText();
  ok(/Samples for the lab; goods held until the results/.test(t), "importer: sees Rospotrebnadzor's plan and what it means");

  // the broker sees the agency's question, named, and answers it
  await as("broker", "tpartner", "p-orlov", "/broker/questions/");
  t = await text();
  ok(/Government questions/.test(await page.locator("h1").innerText()) && /Svetlana Kotova, Ministry of Industry and Trade \(Minpromtorg\)/.test(t), "broker: Government questions, with Minpromtorg named in full");
  const li = page.locator("li", { hasText: "18 W panel lights" });
  await li.locator("input").fill("Yes, the report lists both models.");
  await li.getByRole("button", { name: "Answer" }).click(); await page.waitForTimeout(500);
  s = await ship("SF-26-0412");
  const st1 = await state();
  ok(s.customs.questions.find((x) => x.org === "rpn").state === "answered" && st1.notices.some((n) => n.ws === "agency" && n.org === "rpn" && /answered/.test(n.title.en)), "answered; Minpromtorg is told");

  // customs doesn't see the agency's question; the importer sees the booking on its approval
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0412#questions");
  t = await text();
  ok(!/18 W panel lights/.test(t), "customs' questions don't include Minpromtorg's");
  await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412#documents");
  t = await text();
  ok(/Ministry of Industry and Trade \(Minpromtorg\): Technical inspection at the port · Inspection expected 23 Oct 2026, Inspection yard, Saint Petersburg/.test(t), "importer: the plan and its expected day show on the inspection report");
  await page.goto(base + "/trade/shipment/?id=SF-26-0412#customs"); await page.waitForTimeout(800);
  ok(/Customs at Saint Petersburg and Ministry of Industry and Trade \(Minpromtorg\) see it and the documents they use\. Turn off to stop/.test(await page.locator("body").innerText()), "importer: told Minpromtorg also sees the file it was sent, where it can turn that off");

  // monitoring: no signal on Levante's account at customs; Sila's reviewers see what screening found
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0416");
  t = await text();
  ok(!/changed the bank account/.test(t), "customs: no bank-account signal on Levante");
  await as("admin", "sila", "p-grigorieva", "/admin/monitoring/");
  t = await text();
  ok(/Possible match with a name on a sanctions list/.test(t) && /A different company: registration, address and directors don't match/.test(t), "admin: the cleared screening alert listed, with the reviewer's note");

  // a supplier changes its bank account: the account on its record from then, nothing held, no one alerted
  await page.goto(base + "/request/?t=t-0412"); await page.waitForTimeout(1000);
  ok(/Your company on Sila/.test(await page.locator("body").innerText()), "Ningbo's link shows its company checks");
  await page.getByRole("button", { name: "Change the bank account on your invoices" }).click();
  await page.getByLabel("Bank and SWIFT code").fill("Bank of Hangzhou, HZCBCN2H"); await page.getByLabel("IBAN or account number").fill("6222 0210 0112 3456 789");
  await page.getByRole("button", { name: "Change the account" }).click(); await page.waitForTimeout(600);
  const nb = (await state()).orgs.ningbo;
  ok(nb.kyb.checks.bank.state === "ok" && nb.kyb.given.iban === "6222021001123456789" && !nb.kyb.alerts.some((x) => x.state === "open"), "the account is changed: nothing held, no alert");
  await as("trade", "gorizont", "p-sokolova", "/trade/partners/");
  ok(!/Don't pay the new account/.test(await text()), "importer: no warning");
  await as("admin", "sila", "p-grigorieva", "/admin/monitoring/");
  const badgeCount = await page.locator("nav a", { hasText: "Monitoring" }).innerText();
  // what waits for a reviewer: open alerts (on a foreign company's checks or on the company) and due diligence's findings
  const waiting = Object.values((await state()).orgs).reduce((n, o) => n + [...(o.kyb?.alerts ?? []), ...(o.alerts ?? [])].filter((a) => a.state === "open").length + (o.dd?.checks ?? []).filter((c) => c.state === "found" && !c.review).length, 0);
  ok(waiting === 1 && new RegExp(`\\b${waiting}\\b`).test(badgeCount), `admin: Monitoring counts what waits for a reviewer (${badgeCount.replace(/\s+/g, " ")}; ${waiting})`);
  // due diligence on every party: Jebel Ali's domain, registered last month, waits for the reviewer
  t = await text();
  ok(/New e-mail domain/.test(t) && /jadist\.ae was registered 41 days ago/.test(t), "admin: due diligence's finding is listed with what it found");
  await page.locator("main div", { hasText: "jadist.ae was registered 41 days ago" }).getByRole("button", { name: "Not a concern" }).last().click(); await page.waitForTimeout(300);
  if (await page.getByRole("dialog").count()) {
    await page.getByRole("dialog").locator("textarea").fill("Domain moved from jebelalidist.com in August; the trade licence and bank letter name the new one");
    await page.getByRole("dialog").getByRole("button", { name: /^(Save|Not a concern)$/ }).last().click(); await page.waitForTimeout(500);
  }
  const jebel = (await state()).orgs.jebel;
  ok(jebel.dd.checks.find((c) => c.key === "domain").review?.relevant === false, "admin reviews it: not relevant, with the reason");

  await page.getByRole("tab", { name: /Parties/ }).click(); await page.waitForTimeout(300);
  t = await text();
  ok(/Due diligence/.test(t) && /Low risk/.test(t) && /Standard diligence/.test(t), "admin: every party's due diligence, its risk and level");
  ok(!(await page.getByRole("button", { name: "Mark checked" }).count()), "admin: no checks to mark by hand");

  // a supplier's application: Sila's reviewer verifies it and records what its extract shows it does
  await as("admin", "sila", "p-grigorieva", "/admin/verifications/");
  { const card = page.getByText("Izmir Steel Profiles", { exact: true }).first().locator("xpath=ancestor::*[.//button[normalize-space()='Verify']][1]"); for (let i = 0; i < 12 && await card.getByRole("button", { name: "Checked with the issuer" }).count(); i++) { await card.getByRole("button", { name: "Checked with the issuer" }).first().click(); await page.waitForTimeout(400); } await card.getByRole("button", { name: "Verify", exact: true }).click(); await page.waitForTimeout(300); }
  await page.selectOption("#v-activity", "maker");
  await page.getByRole("dialog").locator("textarea").fill("Extract: steel profile mill, Izmir Chamber of Commerce record");
  await page.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click(); await page.waitForTimeout(500);
  const iz = (await state()).orgs.izmir;
  ok(iz.verified === "verified" && iz.activity === "maker", `admin verifies Izmir as the producer of its goods (${iz.verified}, ${iz.activity})`);

  // Arabic and the phone
  await page.evaluate(() => localStorage.setItem("lang", "ar"));
  await as("agency", "rpn", "p-smirnova", "/agency/");
  ok(/^الملفات$/.test((await page.locator("h1").innerText()).trim()), "Arabic: the agency overview");
  await page.evaluate(() => localStorage.setItem("lang", "en"));
  await page.setViewportSize({ width: 390, height: 844 });
  await as("agency", "rpn", "p-smirnova", "/agency/file/?id=SF-26-0415");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok(!wide, "phone: no sideways scroll on the agency file");

  // proof of conformity: what Russia accepts for the goods, what is on the file, and the one thing missing asked for once
  await page.setViewportSize({ width: 1440, height: 1000 });
  await as("agency", "rpn", "p-smirnova", "/agency/file/?id=SF-26-0377#goods");
  const fridges = await page.locator("[data-show=agency-tests]").innerText();
  ok(/Certificates and tests/.test(fridges) && /G-mark certificate GTEC/.test(fridges) && /Inspection report KTIR/.test(fridges) && !/Missing/.test(fridges), "proof: the fridges' G-mark certificate and inspection report on file, nothing missing");
  ok(/No test needed/.test(fridges), "proof: with the certificate, no test needed");
  await as("agency", "rpn", "p-smirnova", "/agency/file/?id=SF-26-0412#goods");
  const proof = page.locator("[data-show=agency-tests]");
  ok(/This shipment/.test(await proof.innerText()) && /Test needed/.test(await proof.innerText()) && await proof.getByRole("button", { name: "Ask the broker" }).count() === 1, "proof: the missing inspection report is the shipment's, asked for once; a test is needed");
  const before = (await ship("SF-26-0412")).customs.questions.length;
  await proof.getByRole("button", { name: "Ask the broker" }).click(); await page.waitForTimeout(500);
  const asked = (await ship("SF-26-0412")).customs.questions;
  ok(asked.length === before + 1 && asked.at(-1).type === "KTIR" && asked.at(-1).org === "rpn" && /Asked/.test(await proof.innerText()), "proof: Ask the broker puts the question on the file, and says when it was asked");
  // the details open on demand: what Russia accepts in place of testing again, the checks, the tests with their standards
  await proof.getByRole("button", { name: /^Details/ }).first().click(); await page.waitForTimeout(200);
  const acc = await proof.innerText();
  ok(/IEC 62560/.test(acc) && /CISPR 15/.test(acc), "proof: the tests open on demand, each with its standard");
  ok(/Russia Quality Mark/.test(acc) && /CB certificate/.test(acc) && /ISO\/IEC 17025/.test(acc), "proof: EAEU conformity goods list the Quality Mark, CB certificates and accredited labs as accepted");
  await as("agency", "rpn", "p-smirnova", "/agency/file/?id=SF-26-0377#goods");
  await page.locator("[data-show=agency-tests]").getByRole("button", { name: /^Details/ }).first().click(); await page.waitForTimeout(200);
  ok(/notified body/.test(await page.locator("[data-show=agency-tests]").innerText()), "proof: G-mark goods accept the notified body's certificate");
  } catch (e) { out.push("ERROR " + e.message.split("\n")[0]); await page.screenshot({ path: "agency-error.png", fullPage: true }); }

  console.log(out.join("\n"));
  console.log("errors:", errors.length ? errors.slice(0, 5).join(" | ") : "none");
  await browser.close(); srv.close();
})();
