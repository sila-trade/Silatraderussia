// Audit walkthrough: a new import with a forwarder by sea, cash against documents, FOB, from the importer's first
const { pickGoods, transport, setDates, DESKS } = require("./goods.cjs");
// click to the empty container going back, through every party, on a phone. Logs what each person is told.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "aud";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let n = 0;
// opening a file with a broker signs that shipment's appointment (EAEU Common Customs Law Art. 111)
const signOpening = async (p) => { const d = p.getByRole("dialog", { name: /Review and sign|المراجعة والتوقيع/ }); if (!(await d.waitFor({ state: "visible", timeout: 2500 }).then(() => true).catch(() => false))) return; await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /Sign appointment|توقيع التفويض/ }).click(); await p.waitForTimeout(3300); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const errs = []; const log = (...a) => console.log(...a);
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); });
  const as = async (ws, org, person) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); };
  const go = async (u) => { await p.goto(B + u, { waitUntil: "networkidle" }); await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const shot = async (name) => { n++; await p.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}-${name}.png`, fullPage: true }); };
  const card = async () => (await p.locator("section[aria-label='Next step']").innerText().catch(() => "(no next-step card)")).replace(/\n+/g, " | ");
  const next = (name) => p.locator("section[aria-label='Next step']").getByRole("button", { name });
  const sign = async (confirm) => { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: confirm }).click(); await p.waitForTimeout(3300); };
  const upload = async (label, btn = /^(Upload|Fix|Submit)$/) => {
    await p.locator("li", { hasText: label }).getByRole("button", { name: btn }).first().click();
    await p.getByRole("button", { name: /Use an example document/ }).click();
    await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 });
    await sign("Sign and send");
  };
  const imp = () => as("trade", "gorizont", "p-sokolova"), brk = () => as("broker", "tpartner", "p-orlov"), clerk = () => as("broker", "tpartner", "p-kozlova");
  let id;
  try {
    // 1. the importer opens the shipment
    await imp(); await go("/trade/");
    await go("/trade/new/");
    await p.getByRole("button", { name: /A new supplier/ }).click();
    await p.locator("input").nth(0).fill("Foshan Office Furniture Co."); await p.locator("input").nth(1).fill("sales@foshanoffice.cn"); await p.locator("#new-country").selectOption("CN");
    await p.getByRole("button", { name: "Continue" }).click();
    await pickGoods(p, [DESKS]);
    await p.getByRole("button", { name: "Continue" }).click();
    await transport(p, "Foshan", { term: /^FOB/, payment: /Documentary collection/, forwarder: "Volga Logistics" });
    await p.getByRole("button", { name: "Continue" }).click();
    await shot("imp-new-step4");
    await p.getByRole("button", { name: /Open the file and ask/ }).click(); await signOpening(p); await p.waitForURL(/shipment/); await p.waitForLoadState("networkidle");
    id = new URL(p.url()).searchParams.get("id");
    log("FILE", id); log("IMP 1:", await card()); await shot("imp-file-opened");
    let s = (await st()).shipments.find((x) => x.id === id);
    log("CHECKLIST:", s.checklist.map((i) => `${i.type}:${i.owner}:${i.due}`).join(" "), "| agent", s.agent, "| forwarder", s.forwarder);
    const reqs = (await st()).requests.filter((r) => r.shipment === id);
    log("REQUESTS:", reqs.map((r) => `${r.to}[${r.keys}] ${r.token}`).join(" ; "));
    await p.getByRole("tab", { name: /Documents/ }).click(); await shot("imp-documents");
    // 2. the supplier on its link
    const sup = reqs.find((r) => r.to !== "severput");
    await go(`/request/?t=${sup.token}`); await shot("sup-link");
    for (const l of ["Commercial invoice", "Packing list", "Certificate of origin", "Insurance certificate"]) { try { await upload(l); } catch (e) { log("SUP upload fail", l, e.message.split("\n")[0]); } }
    s = (await st()).shipments.find((x) => x.id === id);
    log("AFTER SUPPLIER:", s.checklist.map((i) => `${i.type}:${i.state}`).join(" "), "| checks fail:", s.checks.filter((c) => c.state === "fail").map((c) => c.key).join(","));
    await shot("sup-after");
    // 3. the importer, then dates move: shipped 2 days ago, arriving in 2 days
    await imp(); await go(`/trade/shipment/?id=${id}`); log("IMP 2:", await card());
    await setDates(p, -2, 2);
    log("IMP 3 (after dates):", await card());
    // 4. the forwarder: house bill of lading, paper, through the banks
    const fw = (await st()).requests.find((r) => r.shipment === id && r.to === "severput");
    await go(`/request/?t=${fw.token}`); await shot("fw-link");
    log("FW LINK:", (await p.locator("main").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    await p.getByRole("link", { name: /^(Issue the bill of lading|Issue it in Sila)$/ }).click(); await p.waitForTimeout(700); await shot("fw-bl-choose");
    await p.getByRole("button", { name: /Use an example/ }).click(); await p.waitForTimeout(1800);
    if (!(await p.locator("#bl-vessel").inputValue())) await p.fill("#bl-vessel", "Gulf Pearl");
    if (!(await p.locator("#bl-voyage").inputValue())) await p.fill("#bl-voyage", "GP214E");
    if ((await p.locator("#bl-p0").inputValue()) === "0") { await p.fill("#bl-p0", "86"); await p.fill("#bl-w0", "2140"); }
    // the port of loading, from UN/LOCODE's list (FOB named no place here)
    if (!(await p.locator("#bl-pol").inputValue())) { await p.fill("#bl-pol", "Foshan"); await p.locator("ul[aria-label] button").first().click(); await p.waitForTimeout(150); }
    await shot("fw-bl-read");
    await p.getByRole("button", { name: /^Send to / }).click(); await p.waitForTimeout(400);
    { const x = (await st()); const sh = x.shipments.find((y) => y.id === id); const sup = x.requests.find((r) => r.shipment === id && r.to === sh.exporter); await go(`/request/?t=${sup.token}`); }
    await p.getByRole("button", { name: "Approve the draft" }).click(); await p.waitForTimeout(400);
    await go(`/request/bl/?t=${fw.token}`);
    log("SUGGESTED:", (await p.locator("main").innerText()).match(/Suggested[^\n]*/)?.[0]);
    await p.getByRole("button", { name: "Sign and issue" }).click(); await sign("Issue");
    s = (await st()).shipments.find((x) => x.id === id); log("ORIGINALS:", JSON.stringify(s.originals), "| agent:", s.agent);
    // 5. the importer: originals at the bank
    await imp(); await go(`/trade/shipment/?id=${id}`); log("IMP 4:", await card()); await shot("imp-originals");
    // 6. the broker, then the forwarder as the agent: the delivery order
    await brk(); await go(`/broker/file/?id=${id}`); log("BRK 1:", await card()); await shot("brk-file");
    await imp(); await go(`/trade/shipment/?id=${id}`); log("IMP 5:", await card());
    await go(`/request/?t=${fw.token}`); try { await upload("Delivery order"); } catch (e) { log("FW DO fail", e.message.split("\n")[0]); }
    s = (await st()).shipments.find((x) => x.id === id); log("STAGE ITEMS:", s.checklist.map((i) => `${i.type}:${i.state}`).join(" "));
    // 7. clerk prepares, licensed approves (filed in the customs system, outside Sila)
    await clerk(); await go(`/broker/file/?id=${id}`); log("CLERK 1:", await card()); await shot("clerk-file");
    await go(`/broker/declaration/?id=${id}`); await shot("clerk-sheet");
    await p.getByRole("button", { name: "Prepare the declaration" }).click().catch(() => log("no prepare")); await p.waitForTimeout(400);
    await brk(); await go(`/broker/file/?id=${id}`); log("BRK 5:", await card());
    await go(`/broker/declaration/?id=${id}`);
    if (await p.getByRole("button", { name: "Approve and sign" }).count()) {
      await p.getByRole("button", { name: "Approve and sign" }).click(); await p.waitForTimeout(400);
      { const d = p.getByLabel("Review and sign"); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: "Approve declaration" }).click(); await p.waitForTimeout(3300); }
    } else log("no approval yet:", await card());
    // 8. customs at Saint Petersburg
    await as("customs", "fts", "p-petrov"); await go("/customs/"); log("CUSTOMS HOME:", (await p.locator("main").innerText()).slice(0, 400).replace(/\n+/g, " | "));
    await go(`/customs/pack/?id=${id}`); await shot("customs-pack");
    log("CUSTOMS PACK:", (await p.locator("main").innerText()).slice(0, 600).replace(/\n+/g, " | "));
    // 9. the importer, once the declaration is approved
    await imp(); await go(`/trade/shipment/?id=${id}`); log("IMP 6:", await card()); await shot("imp-declared");
    // 10. the supplier claims an account; admin verifies
    await go(`/request/?t=${sup.token}`); await shot("sup-claim");
    await as("admin", "sila", "p-grigorieva"); await go("/admin/verifications/"); await shot("admin-verif");
  } catch (e) { log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  log("page errors:", errs.slice(0, 3).join(" | ") || "none");
  await browser.close(); srv.close();
})();
