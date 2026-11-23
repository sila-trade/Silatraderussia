// End-to-end click test: one person per workspace; the exporter works through its request page.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
const OUT = process.argv[2] || "e2e-shots"; require("fs").mkdirSync(OUT, { recursive: true });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const as = (ws, org, person) => page.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
  await page.goto(base + "/login/"); await page.evaluate(() => localStorage.removeItem("sila_state"));
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const ship = async (id = "SF-26-0412") => (await state()).shipments.find((s) => s.id === id);
  const item = async (type) => (await ship()).checklist.find((i) => i.type === type);
  const sign = async (confirm) => { const d = page.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await page.waitForTimeout(3300); };
  const upload = async (label, btnName = /^(Upload|Fix|Submit)$/) => {
    const row = page.locator("li", { hasText: label }).filter({ has: page.getByRole("button", { name: btnName }) }).first();
    await row.getByRole("button", { name: btnName }).click();
    await page.getByRole("button", { name: /Use an example document/ }).click();
    await page.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
    await sign("Sign and send");
  };
  // 1. the importer opens the file and goes to the exporter's page from the request card
  await as("trade", "gorizont", "p-sokolova");
  await page.goto(base + "/trade/shipment/?id=SF-26-0412"); await page.waitForTimeout(900);
  // the goods have shipped, so the bill of lading can come in
  await page.getByRole("button", { name: "Change dates" }).click();
  await page.locator("input[type=date]").nth(0).fill(new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10));
  await page.locator("input[type=date]").nth(1).fill(new Date(Date.now() + 3 * 3600e3 + 2 * 864e5).toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Save the new dates" }).click(); await page.waitForTimeout(400);
  await page.goto(base + "/trade/shipment/?id=SF-26-0412#documents"); await page.reload(); await page.waitForTimeout(900);
  await page.getByRole("link", { name: /See what Ningbo/ }).click(); await page.waitForTimeout(900);
  console.log("on request page:", page.url().includes("/request/"));
  // 2. the exporter submits on its page
  await upload("Commercial invoice"); console.log("INV:", (await item("INV")).state);
  await upload("Packing list"); console.log("PL:", (await item("PL")).state);
  await upload("Commercial invoice"); await upload("Packing list");
  console.log("after fixes:", (await item("INV")).state, (await item("PL")).state);
  await upload("Certificate of origin");
  // the bill of lading: the supplier names the line, which issues it in Sila; the supplier checks the draft
  const ningboUrl = page.url();
  await page.getByRole("button", { name: "Name the line" }).click();
  await page.getByLabel("Shipping line").selectOption({ label: "Pearl Eurasia Line" });
  await page.getByRole("button", { name: "Ask them to issue it in Sila" }).click(); await page.waitForTimeout(500);
  const lineReq = (await state()).requests.find((r) => r.shipment === "SF-26-0412" && r.to === "pearl");
  await page.goto(base + `/request/bl/?t=${lineReq.token}`); await page.waitForTimeout(800);
  await page.getByRole("button", { name: /Fill in the form/ }).click(); await page.waitForTimeout(500);
  await page.getByRole("checkbox", { name: /To the order of the consignee/ }).check();
  if (!(await page.locator("#bl-vessel").inputValue())) await page.fill("#bl-vessel", "Pearl Horizon");
  if (!(await page.locator("#bl-voyage").inputValue())) await page.fill("#bl-voyage", "PH118W");
  await page.getByRole("button", { name: /Send to Ningbo/ }).click(); await page.waitForTimeout(500);
  await page.goto(ningboUrl); await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Approve the draft" }).click(); await page.waitForTimeout(400);
  await page.goto(base + `/request/bl/?t=${lineReq.token}`); await page.waitForTimeout(800);
  await page.getByRole("radio", { name: /eBL to order/ }).check();
  if (await page.getByText("We accept Sila's eBL terms", { exact: false }).count()) await page.getByText("We accept Sila's eBL terms", { exact: false }).click();
  await page.getByRole("button", { name: "Sign and issue" }).click();
  await sign("Issue");
  { const x = (await state()).shipments.find((y) => y.id === "SF-26-0412"); console.log("bill:", x.bl?.state, x.bl?.kind, x.payment, JSON.stringify(x.bl?.goods)); }
  await page.screenshot({ path: OUT + "/e2e2-issue.png", fullPage: true });
  await page.goto(ningboUrl); await page.waitForTimeout(800);
  if (await page.getByText("We accept Sila's eBL terms", { exact: false }).count()) await page.getByText("We accept Sila's eBL terms", { exact: false }).click();
  await page.getByRole("button", { name: /Transfer to Gorizont/ }).click();
  await sign("Endorse and transfer");
  const bl = await item("BL"); const st1 = await state(); const ebl = st1.docs[bl.doc];
  console.log("BL:", bl.state, ebl.type, "holder", ebl.ebl?.holder, "steps", ebl.ebl?.steps.map((x) => x.kind).join(">"), "issued by", ebl.ebl?.carrier, "on", ebl.ebl?.platform.en);
  await page.screenshot({ path: OUT + "/e2e2-request.png", fullPage: true });
  // 3. the importer submits its own document and surrenders the eBL
  await page.getByRole("link", { name: /This is the page/ }).click(); await page.waitForTimeout(900);
  await page.getByRole("tab", { name: /Documents/ }).click(); await page.waitForTimeout(400);
  console.log("back in file:", page.url().includes("/trade/shipment/"));
  await upload("Certificate of conformity");
  await page.getByRole("button", { name: /^Done/ }).first().click(); await page.waitForTimeout(300);
  const row = page.locator("li", { hasText: "Bill of lading" }).first();
  await row.getByRole("button", { name: /View/ }).click(); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + "/e2e2-ebl.png" });
  await page.getByRole("button", { name: "Surrender for delivery" }).first().click();
  await sign("Surrender for delivery");
  const st2 = await state(); const s2 = st2.shipments.find((s) => s.id === "SF-26-0412");
  console.log("eBL state:", st2.docs[bl.doc].ebl.state, "holder", st2.docs[bl.doc].ebl.holder, "| DO:", s2.checklist.find((i) => i.type === "DO").state);
  console.log("checklist:", s2.checklist.map((i) => `${i.type}:${i.state}`).join(" "));
  // 4. add any document to the file
  await page.goto(base + "/trade/shipment/?id=SF-26-0412#documents"); await page.reload(); await page.waitForTimeout(900);
  await page.getByRole("button", { name: /^Add$/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Insurance certificate/ }).click();
  await page.getByRole("button", { name: /Use an example document/ }).click();
  await page.getByRole("button", { name: "Sign and add to the file" }).click();
  await sign("Sign and add");
  const s3 = await ship(); const st3 = await state();
  console.log("added:", s3.docs.map((d) => st3.docs[d].type).includes("INSCERT"));
  // 5. customs asks a question; it lands on the exporter's page
  await as("customs", "fts", "p-petrov");
  await page.goto(base + "/customs/pack/?id=SF-26-0412#questions"); await page.waitForTimeout(900);
  await page.locator("textarea").fill("The certificate of origin is missing the embassy legalisation page");
  await page.locator("select").filter({ has: page.locator("option", { hasText: "About the file in general" }) }).selectOption("COO");
  await page.getByRole("button", { name: "Send question" }).click(); await page.waitForTimeout(500);
  const q = (await ship()).checklist.find((i) => i.addedBy === "customs");
  console.log("customs item:", q?.type, "owner", q?.owner, q?.state);
  await page.goto(base + "/request/?t=t-0412"); await page.waitForTimeout(900);
  await upload("customs question");
  console.log("question:", (await ship()).customs.questions.map((x) => x.state).join(","));
  // 6. the declared file shows its eBL history
  const s377 = await ship("SF-26-0377"); const st4 = await state();
  const e377 = st4.docs[s377.checklist.find((i) => i.type === "BL").doc];
  console.log("0377 eBL:", e377.type, e377.ebl.state, e377.ebl.steps.map((x) => x.kind).join(">"), "| DO by", st4.docs[s377.checklist.find((i) => i.type === "DO").doc].submittedBy);
  console.log("errors:", errors.length ? errors.slice(0, 5) : "none");
  await browser.close(); srv.close();
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
