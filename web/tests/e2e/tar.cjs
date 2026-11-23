const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "tar";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", "en"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "gorizont", person: "p-sokolova", exp: Date.now() + 36e5 })); });
  // a seeded file after the tariff loads: no checklist changes, HS check reads the tariff
  await p.goto(B + "/trade/shipment/?id=SF-26-0398", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const added = st.shipments.flatMap((s) => s.events.filter((e) => /the EAEU tariff/.test(e.action.en)).map((e) => `${s.id}: ${e.action.en}`));
  ok(added.length === 0, "no seeded file changes when the tariff loads " + JSON.stringify(added));
  const hs = st.shipments.map((s) => `${s.id} ${s.checks.find((c) => c.key === "hs")?.state} ${s.checks.find((c) => c.key === "hs")?.detail.en}`);
  console.log(hs.join("\n"));
  await p.screenshot({ path: `${OUT}/0398.png`, fullPage: true });
  // the goods step
  await p.goto(B + "/trade/new/", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /A new supplier/ }).click();
  await p.fill("#new-name", "Al Rajhi Dates Co."); await p.fill("#new-email", "sales@rajhidates.sa"); await p.locator("#new-country").selectOption("SA");
  // a EAEU supplier's country isn't assumed as the origin (a duty-free claim): the importer states it
  await p.locator("#origin").selectOption("SA");
  await p.getByRole("button", { name: "Continue" }).click();
  ok(await p.getByRole("button", { name: "Continue" }).isDisabled(), "continue disabled until the goods are picked from the tariff");
  await p.fill("#goods-search", "080410"); await p.waitForTimeout(500);
  ok(await p.getByRole("list", { name: "Lines in the EAEU tariff" }).getByRole("button").count() > 1, "a short code lists the lines under it");
  await p.screenshot({ path: `${OUT}/goods-short.png`, fullPage: true });
  await p.getByRole("button", { name: /0804\.10\.29/ }).click(); await p.waitForTimeout(300);
  const body2 = await p.locator("main").innerText();
  ok(/released by .*(Rospotrebnadzor|Food and Nutrition).*(Rosselkhoznadzor|Agricultur)/i.test(body2), "picked line shows its releases");
  ok(/free of duty/.test(body2), "dates are free of duty");
  ok(!(await p.getByRole("button", { name: "Continue" }).isDisabled()), "continue enabled with a 12-digit line");
  const side = await p.locator("aside, .xl\\:sticky").first().innerText().catch(() => "");
  ok(/Phytosanitary/.test(body2 + side) && /Import permit \(Rosselkhoznadzor\)/.test(body2 + side), "the checklist adds Rosselkhoznadzor and the phytosanitary certificate");
  await p.fill("#goods-search", "swine"); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/goods-search.png`, fullPage: true });
  const res = await p.locator("main").innerText();
  ok(/0203|0206|0210|1601|1602/.test(res), "search by words finds lines");
  const swine = p.getByRole("list", { name: "Lines in the EAEU tariff" }).getByRole("button", { name: /^02(03|06|10)\./ }).first();
  ok(/Import prohibited/.test(await swine.innerText()) && await swine.isDisabled(), "swine meat shows as prohibited, and can't be picked");
  await p.screenshot({ path: `${OUT}/goods-prohibited.png`, fullPage: true });
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ") : "none");
  await browser.close(); srv.close();
})();
