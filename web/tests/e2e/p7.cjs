// Registration, the supplier's page (messages and ship date), and the guide's order.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const { finishRegistering } = require("./registering.cjs");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p7"; fs.mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })); });
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(800); // the login page sends a signed-in visitor on
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const sess = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_session")));
  try {
    // the guide in date order on the demo file
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "trade", org: "gorizont", person: "p-sokolova", exp: Date.now() + 36e5 })));
    await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" });
    const steps = await p.locator("ol").filter({ hasText: "Company papers" }).locator(":scope > li h3").allInnerTexts().catch(() => []);
    const titles = steps.length ? steps : await p.locator("text=/^(Company papers|The supplier|Approvals from|Loading|Arrival and|The customs declaration|Duty payment|Customs check|Collection)/").allInnerTexts();
    console.log("ORDER:", titles.join(" > "));
    const ia = titles.findIndex((x) => /Arrival and/.test(x)), id = titles.findIndex((x) => /The customs declaration/.test(x)), il = titles.findIndex((x) => /Loading/.test(x));
    ok(il >= 0 && il < ia && ia < id && id === titles.length - 1 && !titles.some((x) => /Duty payment|Customs check|Collection/.test(x)), "loading, then arrival, then the declaration, the last step");

    // the supplier's page: message the buyer, move the ship date
    await p.goto(B + "/request/?t=t-0412", { waitUntil: "networkidle" });
    await p.locator("textarea").fill("The order is ready a week later than planned: the new sailing is on the 11th.");
    await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    let s = await st();
    ok(s.messages.some((m) => m.from === "ningbo" && m.to === "gorizont" && /new sailing/.test(m.text.en)), "supplier messaged the buyer from its link");
    const etd0 = s.shipments.find((x) => x.id === "SF-26-0412").etd, eta0 = s.shipments.find((x) => x.id === "SF-26-0412").eta;
    await p.locator("input[aria-label='New ship date']").fill(new Date(new Date(etd0).getTime() + 3 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10));
    await p.getByRole("button", { name: "Update" }).click(); await p.waitForTimeout(400);
    s = await st(); const x = s.shipments.find((y) => y.id === "SF-26-0412");
    ok(Math.round((new Date(x.etd) - new Date(etd0)) / 864e5) === 7 && Math.round((new Date(x.eta) - new Date(eta0)) / 864e5) === 7, "a week later sailing moves the arrival a week too");
    await p.screenshot({ path: `${OUT}/supplier-page.png`, fullPage: true });

    // register a trading company
    await p.goto(B + "/workspaces/", { waitUntil: "networkidle" });
    await p.getByRole("link", { name: "Register your company" }).click(); await p.waitForURL(/register/);
    await p.getByRole("button", { name: /Trading company/ }).click();
    await p.locator("#r-name").fill("Volga Office Supplies Co."); await p.locator("#r-cr").fill("CR 501122"); await p.locator("#r-licence").fill("IL-2026-140221"); await p.locator("#r-customsCode").fill("150112");
    await p.locator("#r-city").fill("Kotlyakovo"); await p.locator("#r-email").fill("info@volgaoffice.ru");
    await p.locator("#r-person").fill("Nina Sokolova"); await p.locator("#r-role").fill("General manager"); await p.locator("#r-personEmail").fill("noor@volgaoffice.ru");
    await p.screenshot({ path: `${OUT}/register.png`, fullPage: true });
    await p.getByRole("button", { name: "Register and start" }).click();
    await p.waitForURL(/\/trade\/?$/); await p.waitForLoadState("networkidle");
    const ses = await sess(); s = await st();
    ok(ses.ws === "trade" && s.orgs[ses.org]?.verified === "pending", `signed in as the new company (${s.orgs[ses.org]?.name.en}, pending)`);
    ok(await p.getByRole("heading", { name: "Finish registering" }).isVisible(), "registering's second step: the company's papers, before anything else");
    ok(await finishRegistering(p), "its papers added and signed");
    s = await st();
    ok(/Sila is verifying your company/.test(await p.locator("main").innerText()) && !(await p.getByRole("link", { name: "New shipment" }).count()), "until Sila verifies it, it works on no shipment: what it can do meanwhile");
    ok(s.verifications.some((v) => v.org === ses.org && v.state === "pending_review"), "in the verification queue");
    ok(["CR", "IL", "SIG", "CCI of Russia"].every((t) => s.papers.some((pp) => pp.org === ses.org && pp.type === t)), "registration, import licence, signatory and chamber membership on its account");
    await p.screenshot({ path: `${OUT}/new-home.png`, fullPage: true });
    // Sila approves it
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "admin", org: "sila", person: "p-grigorieva", exp: Date.now() + 36e5 })));
    await p.goto(B + "/admin/verifications/", { waitUntil: "networkidle" });
    ok((await p.locator("main").innerText()).includes("Volga Office Supplies"), "admin sees the new company to verify");
    // a brokerage
    await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })));
    await p.goto(B + "/register/", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: /Customs brokerage/ }).click();
    await p.locator("#r-name").fill("Krepost Customs Clearance"); await p.locator("#r-cr").fill("CR 488810"); await p.locator("#r-city").fill("Block 1, Street 5, Saint Petersburg"); await p.locator("#r-licence").fill("CB-2590");
    await p.locator("#r-email").fill("desk@alsour.ru"); await p.locator("#r-person").fill("Fedor Surkov"); await p.locator("#r-personEmail").fill("faisal@alsour.ru");
    await p.getByRole("button", { name: "Register and start" }).click();
    await p.waitForURL(/\/broker\/?$/); await p.waitForLoadState("networkidle");
    ok((await sess()).ws === "broker", "brokerage lands in its workspace");
    ok(/Customs broker licence/.test(await p.locator("main").innerText()) && await finishRegistering(p), "its papers, the customs broker licence among them, added");
    ok(/Sila is verifying your company/.test(await p.locator("main").innerText()), "its desk opens once Sila has verified it");
    await p.screenshot({ path: `${OUT}/new-broker.png`, fullPage: true });
  } catch (e) { console.log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
