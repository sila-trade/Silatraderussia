// The customs workspace restructure: overview first, sub-tabs in the address, missing documents in yellow, honest value compare.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  const as = async (ws, org, person, u) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(700); };
  const sel = async () => (await p.locator("main [role=tab][aria-selected=true]").first().innerText()).split("\n")[0];
  const screens = () => p.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "en"); });

  // look-up: a number finds its files; the scan tab opens from the address
  await as("customs", "fts", "p-petrov", "/customs/lookup/?q=CL-2026-0871");
  ok((await sel()) === "Look up a number" && /match/.test(await p.locator("main").innerText()), "look-up opens on the results for a number in the address");
  // the desk: one list, its location filter picks a post or all of them
  await as("customs", "fts", "p-ivanova", "/customs/");
  await p.getByRole("combobox").first().selectOption("airport"); await p.waitForTimeout(400);
  const airportRows = await p.locator("main a[href*='/customs/pack/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href").split("id=")[1]))]);
  ok(airportRows.length > 0 && airportRows.every((id) => id === "SF-26-0398"), `desk: the location filter shows one post's files (${airportRows.join(", ")})`);
  await p.getByRole("combobox").first().selectOption("all"); await p.waitForTimeout(300);
  ok((await p.locator("main a[href*='/customs/pack/']").count()) > airportRows.length, "desk: all posts together on the one list");

  // tabs live in the address: links and reloads open them
  for (const [u, want] of [["/customs/", "All"], ["/customs/officers/#log", "Access log"], ["/customs/brief/#problems", "Problems and signals"], ["/customs/post/#origin", "Origin"], ["/customs/lookup/?scan=1", "Scan a QR"]]) {
    await as("customs", "fts", "p-petrov", u);
    ok((await sel()) === want, `${u} opens ${want}`);
  }
  await as("customs", "fts", "p-petrov", "/customs/arrivals/");
  await p.getByRole("tab", { name: /Reviewed/ }).click(); await p.waitForTimeout(200);
  ok(/#reviewed$/.test(p.url()), "picking a tab writes it to the address");
  await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(700);
  ok((await sel()) === "Reviewed", "a reload keeps the tab");
  ok(await p.getByLabel(/^E-mail me each morning how many files arrive soon/).isVisible(), "the shift e-mail option stays on arrivals");
  // questions open where the work is
  await as("customs", "fts", "p-petrov", "/customs/questions/");
  ok((await sel()) === "Answered", "questions: none waiting, so it opens on the answers");
  await as("customs", "fts", "p-ivanova", "/customs/pack/?id=SF-26-0416#questions");
  await p.locator("main textarea").first().fill("Is the conformity certificate applied for?");
  await p.getByRole("button", { name: "Send", exact: true }).last().click(); await p.waitForTimeout(500);
  await as("customs", "fts", "p-ivanova", "/customs/questions/");
  ok((await sel()) === "Waiting on the importer's side" && /Is the conformity certificate applied for/.test(await p.locator("main").innerText()), "a question waiting: it opens on Waiting on the importer's side");

  // the file: missing documents in yellow, the agent's delivery order after arrival; Minpromtorg's certificate is Minpromtorg's, after
  // the declaration in its own system, so not on the list
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0416#documents");
  const rowOf = (name) => p.locator("main li").filter({ has: p.getByText(name, { exact: true }) }).first();
  const badge = async (name) => { const b = rowOf(name).locator("span.rounded-md").filter({ hasText: /Not in yet|After arrival|After the declaration|To be submitted|Checked|Needs correction|Returned for correction|Overdue/ }).first(); return { text: await b.innerText(), cls: await b.getAttribute("class") }; };
  ok(!(await rowOf("Certificate of conformity (EAEU conformity)").count()), "no EAEU conformity certificate on the list: Minpromtorg gives it in its own system");
  const dO = await badge("Delivery order");
  ok(dO.text === "After arrival" && !/warn/.test(dO.cls), "delivery order: After arrival, grey");
  // the agent's arrival notice is the consignee's, not a customs document: customs isn't shown it
  ok(!(await rowOf("Arrival notice").count()), "no arrival notice in customs' documents");
  // the trader still sees its own wording
  await as("trade", "yugstroy", "p-akuznetsov", "/trade/shipment/?id=SF-26-0416");
  const tradeText = await p.locator("main").innerText();
  ok(!/Not in yet|After arrival\b/.test(tradeText), "the trader's file keeps its own wording");
  // goods: the value comes from the officer, not from the customs system
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0416#goods");
  const g = await p.locator("main").innerText();
  ok(/Compare with the declaration in the customs system/.test(g) && /Enter the invoice value declared in the customs system/.test(g) && /Not declared yet/.test(g), "value compare: entered from the the customs system declaration, not declared yet");
  ok((await p.locator("#declared").getAttribute("placeholder")) === "Declared value" && (await p.locator("#declared").inputValue()) === "", "value box starts empty, no invoice figure in it");
  await p.fill("#declared", "30000"); await p.waitForTimeout(200);
  ok(/below the exporter's invoice\. Possible undervaluation/.test(await p.locator("main").innerText()), "a low declared value shows the undervaluation signal");

  // the checks panel: rule, evidence, status and an action, no explainer paragraphs
  await as("customs", "fts", "p-petrov", "/customs/pack/?id=SF-26-0416#checks");
  const ck = await p.locator("main").innerText();
  ok(/Invoice CL-2026-0871 and packing list CL-2026-0871 are also on file SF-26-0353/.test(ck) && /Rule\s*Each consignment's own invoice, packing list, transport document and certificates, on no other file\./.test(ck) && /Status\s*Returned for correction to/.test(ck) && /Ask the broker/.test(ck), "reused papers: finding, rule, status, Ask the broker");
  ok(!/What Sila compared|Why it matters|What happens next/.test(ck), "no explainer paragraphs under the check");
  await p.getByRole("link", { name: "Ask the broker" }).first().click(); await p.waitForTimeout(500);
  ok((await sel()) === "Questions", "Ask the broker opens the Questions tab");
  // no internal or positioning text anywhere in the customs workspace (the Value card's "What Sila compared it with"
  // heads the comparisons it lists, not an explainer)
  const BANNED = /decision stays|Advisory|Aggregates only|What Sila compared(?! it with)|Why it matters|instead of calling|Sila doesn't read|nobody in between|isn't connected|No phone calls|joining Sila|hash-chained|counts and a link only/i;
  const hits = [];
  for (const [person, u] of [["p-petrov", "/customs/"], ["p-petrov", "/customs/arrivals/"], ["p-petrov", "/customs/lookup/"], ["p-petrov", "/customs/questions/"], ["p-petrov", "/customs/brief/"], ["p-petrov", "/customs/officers/"], ["p-petrov", "/customs/post/"], ["p-petrov", "/customs/pack/?id=SF-26-0416"], ["p-ivanova", "/customs/pack/?id=SF-26-0389"], ["p-ivanova", "/customs/"]]) {
    await as("customs", "fts", person, u);
    const tabs = p.locator("main [role=tablist]").first().locator("[role=tab]"); const n = await tabs.count();
    for (let i = 0; i < Math.max(1, n); i++) {
      if (n) { await tabs.nth(i).click(); await p.waitForTimeout(250); }
      const t = await p.locator("main").innerText(); const m = t.match(BANNED);
      if (m) hits.push(`${u}${n ? "#" + (await tabs.nth(i).innerText()).split("\n")[0] : ""}: "${m[0]}"`);
    }
  }
  ok(!hits.length, `no internal text on any customs page or tab${hits.length ? ": " + hits.join("; ") : ""}`);

  // post settings: one count for the rules that apply here
  await as("customs", "fts", "p-petrov", "/customs/post/");
  const ps = await p.locator("main").innerText();
  ok(/Rules at this post\s*24/.test(ps) && /: 24 rules\./.test(ps), "post settings: 24 rules apply, 24 signed (the freight invoice under E and F terms; the seller's insurance certificate under CIF and CIP)");
  console.log(out.join("\n")); console.log("errors:", errs.length ? [...new Set(errs)].join(" | ") : "none");
  await browser.close(); srv.close();
})();
