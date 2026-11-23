// Goods and duty: each code against the tariff, the estimate, the broker confirming the codes.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p6"; fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); });
  const as = (ws, org, person) => p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  try {
    await as("broker", "tpartner", "p-orlov");
    await p.goto(B + "/broker/file/?id=SF-26-0405#goods", { waitUntil: "networkidle" });
    let card = await p.locator("h2", { hasText: "Goods and duty" }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]").innerText();
    ok(/Waiting for the supplier's invoice/.test(card), "before the invoice: says what it waits for");
    await p.goto(B + "/broker/file/?id=SF-26-0389#goods", { waitUntil: "networkidle" });
    card = await p.locator("h2", { hasText: "Goods and duty" }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]").innerText();
    console.log("0389:", card.replace(/\n+/g, " | "));
    ok(/0% · CIS free-trade origin/.test(card), "Saudi dates and date molasses: duty-free as CIS free-trade origin");
    ok(/Released by Rospotrebnadzor \(Rospotrebnadzor\), .*(Rosselkhoznadzor|Agricultur)/.test(card), "dates: released by Rospotrebnadzor and Rosselkhoznadzor (plant), from the EAEU tariff");
    await p.goto(B + "/broker/file/?id=SF-26-0398#goods", { waitUntil: "networkidle" });
    card = await p.locator("h2", { hasText: "Goods and duty" }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]").innerText();
    console.log("0398:", card.replace(/\n+/g, " | "));
    ok(/\b5%/.test(card) && /Released by Rospotrebnadzor/.test(card), "Indian spices: 5% and released by Rospotrebnadzor, from the EAEU tariff");
    await p.screenshot({ path: `${OUT}/broker-0398.png`, fullPage: true });
    // the demo file once the invoice is in: confirm the codes
    await as("trade", "gorizont", "p-sokolova");
    await p.goto(B + "/request/?t=t-0412", { waitUntil: "networkidle" });
    for (const label of ["Commercial invoice", "Commercial invoice"]) {
      await p.locator("li", { hasText: label }).getByRole("button", { name: /^(Upload|Fix)$/ }).first().click();
      await p.getByRole("button", { name: /Use an example document/ }).click();
      await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
      const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Sign and send" }).click(); await p.waitForTimeout(3300);
    }
    // the invoice reaches the importer first; the broker sees it once the importer releases it (docs/adr/0014)
    await as("broker", "tpartner", "p-orlov");
    await p.goto(B + "/broker/file/?id=SF-26-0412#goods", { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" });
    ok(/The invoice is with Gorizont Trading/.test(await p.locator("main").innerText()), "before the importer releases it, the broker's goods say the invoice is with the importer");
    await as("trade", "gorizont", "p-sokolova");
    await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" });
    await p.locator("section[aria-label='Next step']").getByRole("button", { name: "Send", exact: true }).click(); await p.waitForTimeout(800);
    await as("broker", "tpartner", "p-orlov");
    await p.goto(B + "/broker/file/?id=SF-26-0412#goods", { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" });
    card = await p.locator("h2", { hasText: "Goods and duty" }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]").innerText();
    console.log("0412:", card.replace(/\n+/g, " | "));
    ok(/Estimated duty/.test(card) && /RUB/.test(card), "estimate shown");
    await p.getByRole("button", { name: "Confirm the codes" }).click(); await p.waitForTimeout(400);
    ok(!!(await st()).shipments.find((s) => s.id === "SF-26-0412").codes, "codes confirmed");
    await p.screenshot({ path: `${OUT}/broker-0412.png`, fullPage: true });
    await as("trade", "gorizont", "p-sokolova");
    await p.goto(B + "/trade/shipment/?id=SF-26-0412#goods", { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" });
    ok(/Codes confirmed by Alexey Orlov/.test(await p.locator("main").innerText()), "importer sees who confirmed the codes");
    await p.goto(B + "/broker/declaration/?id=SF-26-0398", { waitUntil: "networkidle" });
    await as("broker", "tpartner", "p-orlov"); await p.reload({ waitUntil: "networkidle" });
    await p.screenshot({ path: `${OUT}/sheet-0398.png`, fullPage: true });
  } catch (e) { console.log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
