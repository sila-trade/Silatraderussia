// Registering is two steps: the company and who signs for it, then its papers. Until they're in, the workspace asks
// for them and nothing else; after, no shipment lists them: they are the company's account's.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const { pickGoods, transport, CHAIRS } = require("./goods.cjs");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out"), OUT = path.join(__dirname, "out", "papers");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
const PAPER_TYPES = ["CR", "IL", "SIG", "CCI of Russia", "CBL", "EXTRACT"];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const sign = async () => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /^Sign/ }).last().click(); await p.waitForTimeout(3300); };
  const register = async (kind, fields) => {
    await p.goto(B + `/register/?kind=${kind}`, { waitUntil: "networkidle" });
    for (const [f, v] of Object.entries(fields)) await p.fill(f, v);
    // registering moves on to the workspace: wait for it before the next page, or the two navigations collide
    await p.getByRole("button", { name: "Register and start" }).click(); await p.waitForURL((u) => !u.pathname.startsWith("/register"), { timeout: 15000 }); await p.waitForTimeout(400);
  };
  const addAll = async () => {
    for (let i = 0; i < 6 && await p.getByRole("button", { name: /^Add$/ }).count(); i++) {
      await p.getByRole("button", { name: /^Add$/ }).first().click(); await p.waitForTimeout(300);
      await p.getByRole("button", { name: "Use an example document" }).click(); await p.waitForTimeout(200);
      await p.getByRole("button", { name: "Sign and add" }).click(); await p.waitForTimeout(300);
      await sign();
    }
  };
  try {
    await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "en"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })); });
    // an importer: the company and its signatory
    await register("trading", { "#r-name": "Bayan Foods Trading Co.", "#r-cr": "CR 412233", "#r-city": "Block 2, Street 21, Saint Petersburg Industrial", "#r-licence": "IL-2026-120044", "#r-customsCode": "141223", "#r-email": "info@bayanfoods.example", "#r-person": "Raisa Kondratieva", "#r-personEmail": "reem@bayanfoods.example" });
    ok(/\/trade\/?$/.test(new URL(p.url()).pathname), "registered: into the workspace");
    ok(await p.getByRole("heading", { name: "Finish registering" }).isVisible(), "the workspace asks for the company's papers first");
    const main = await p.locator("main").innerText();
    ok(["Commercial registration", "Import licence", "Signature authentication", "Chamber membership"].every((n) => main.includes(n)), "an importer's four papers: registration, import licence, signatory, chamber membership");
    await p.screenshot({ path: path.join(OUT, "finish.png") });
    let s = await st();
    const org = Object.values(s.orgs).find((o) => o.name.en === "Bayan Foods Trading Co.");
    // straight to a new shipment: the workspace still asks for the papers
    await p.goto(B + "/trade/new/", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    ok(await p.getByRole("heading", { name: "Finish registering" }).isVisible(), "no shipment before the papers are in");
    await addAll();
    s = await st();
    ok(["CR", "IL", "SIG", "CCI of Russia"].every((t) => s.papers.some((x) => x.org === org.id && x.type === t && s.docs[x.doc]?.file)), "each paper is on the company's account, with its file");
    ok(s.papers.find((x) => x.org === org.id && x.type === "IL")?.number === "IL-2026-120044", "the import licence's number is the one it registered with");
    ok(!(await p.getByRole("heading", { name: "Finish registering" }).count()), "registered: the papers are in");
    // then Sila verifies the company: until it has, no shipment either
    await p.goto(B + "/trade/new/", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    ok(/Sila is verifying your company/.test(await p.locator("main").innerText()), "no shipment before Sila has verified the company");
    const session = await p.evaluate(() => localStorage.getItem("sila_session"));
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "admin", org: "sila", person: "p-grigorieva", exp: Date.now() + 36e5 })));
    await p.goto(B + "/admin/verifications/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    { const card = p.getByText("Bayan Foods Trading Co.").first().locator("xpath=ancestor::*[.//button[normalize-space()='Verify']][1]"); for (let i = 0; i < 12 && await card.getByRole("button", { name: "Checked with the issuer" }).count(); i++) { await card.getByRole("button", { name: "Checked with the issuer" }).first().click(); await p.waitForTimeout(400); } await card.getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(300); }
    await p.getByRole("dialog").getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(500);
    ok((await st()).orgs[org.id].verified === "verified", "Sila verified it");
    await p.evaluate((x) => localStorage.setItem("sila_session", x), session);
    // a shipment now: it lists no company papers
    await p.goto(B + "/trade/new/", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
    const cont = p.getByRole("button", { name: "Continue" });
    await p.getByRole("button", { name: /A new supplier/ }).click();
    await p.fill("#new-name", "Ningbo Seating Co."); await p.fill("#new-email", "sales@ningboseating.cn"); await p.locator("#new-country").selectOption("CN");
    await cont.click(); await pickGoods(p, [CHAIRS]); await cont.click();
    await transport(p, "Ningbo", { term: /^FOB/, payment: /^Open account/ }); await cont.click();
    await p.getByRole("button", { name: /^Choose later/ }).click();
    await p.getByRole("button", { name: /^Open the file/ }).click(); await p.waitForURL(/trade\/shipment/); await p.waitForTimeout(800);
    const file = new URL(p.url()).searchParams.get("id");
    s = await st();
    ok(!s.shipments.find((x) => x.id === file).checklist.some((i) => PAPER_TYPES.includes(i.type)), "the new shipment lists no company papers");
    ok(!/Import licence|Commercial registration|Signature authentication/.test(await p.locator("main").innerText()), "and doesn't ask for them");
    // the papers from the account menu, as from the side menu
    await p.getByRole("button", { name: "Account", exact: true }).click(); await p.waitForTimeout(300);
    await p.locator("div.rise").getByRole("link", { name: "Company papers" }).click(); await p.waitForURL(/\/trade\/papers/); await p.waitForTimeout(500);
    ok(/Commercial registration/.test(await p.locator("main").innerText()), "the account menu opens the company's papers");

    // a brokerage: its own four
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })));
    await register("broker", { "#r-name": "Podolsk Clearing", "#r-cr": "CR 610044", "#r-city": "Block 3, Street 8, Podolsk", "#r-licence": "CB-2026-0711", "#r-email": "ops@podolsk-clearing.example", "#r-person": "Filipp Vasiliev", "#r-personEmail": "fahad@podolsk-clearing.example" });
    const bmain = await p.locator("main").innerText();
    ok(await p.getByRole("heading", { name: "Finish registering" }).isVisible() && ["Commercial registration", "Customs broker licence", "Signature authentication", "Chamber membership"].every((n) => bmain.includes(n)), "a brokerage's four: registration, customs broker licence, signatory, chamber membership");
    await addAll();
    ok(!(await p.getByRole("heading", { name: "Finish registering" }).count()), "registered: the brokerage's desk opens");
  } catch (e) { ok(false, "ERROR " + e.message); await p.screenshot({ path: path.join(OUT, "error.png") }).catch(() => {}); }
  console.log(out.join("\n")); console.log(errs.length ? "errors: " + errs.join(" | ") : "errors: none");
  await browser.close(); srv.close();
  process.exit(out.some((l) => l.startsWith("FAIL")) ? 1 : 0);
})();
