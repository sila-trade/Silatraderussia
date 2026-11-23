// An approval from another agency, uploaded once the importer holds it: no application step in Sila. And the EAEU conformity
// goods: the exporter's inspection report is all Sila asks; Minpromtorg's certificate follows in its own system after the
// declaration.
const { pickGoods } = require("./goods.cjs");
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p5"; fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "gorizont", person: "p-sokolova", exp: Date.now() + 36e5 })); });
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const item = async (type) => (await st()).shipments.find((s) => s.id === "SF-26-0412").checklist.find((i) => i.type === type);
  const card = async () => (await p.locator("section[aria-label='Next step']").innerText()).replace(/\n+/g, " | ");
  const next = (name) => p.locator("section[aria-label='Next step']").getByRole("button", { name });
  try {
    await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" });
    let c = await card(); console.log("0:", c);
    ok(/Waiting on Ningbo/.test(c) && /inspection report/.test(c) && !/certificate of conformity/i.test(c) && !(await item("COC")), "EAEU conformity goods: the exporter's inspection report is asked; Minpromtorg's certificate isn't on the checklist");
    // the importer adds a line of mobile phones: Roskomnadzor's type approval, the importer's to apply for before the declaration
    await p.getByRole("button", { name: "Correct the details" }).click();
    await pickGoods(p, ["851713000000"]);
    await p.getByRole("button", { name: "Save the corrections" }).click(); await p.waitForTimeout(600);
    ok(!!(await item("TYPE")) && (await item("TYPE")).owner === "gorizont", "the phones bring Roskomnadzor's type approval, the importer's to apply for");
    c = await card(); console.log("1:", c);
    // nothing is asked of the supplier for it
    ok(!(await item("DOCONF")), "no declaration of conformity asked of the supplier");
    // the sheet asks for the approval itself: no application to record
    await p.getByRole("tab", { name: /Documents/ }).click(); await p.waitForTimeout(300);
    await p.locator("li").getByRole("button", { name: "Type approval (Roskomnadzor)", exact: true }).first().click(); await p.waitForTimeout(400);
    const sheet = p.getByRole("dialog");
    ok(await sheet.getByRole("button", { name: "Submit" }).count() > 0 && !/Mark applied|Application reference|The application/.test(await sheet.innerText()), "the sheet: submit the approval, no application step");
    await p.screenshot({ path: `${OUT}/sheet.png` });
    await p.keyboard.press("Escape");
    await p.screenshot({ path: `${OUT}/file-waiting.png`, fullPage: true });
  } catch (e) { console.log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
