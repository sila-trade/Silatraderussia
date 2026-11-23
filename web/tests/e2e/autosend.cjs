// Besides releasing documents by hand, the importer can set a file to send them automatically: each that comes in goes
// to the parties that use it. The file has three tabs; its history opens from the header, beside Messages.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "autosend";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; fs.mkdirSync(OUT, { recursive: true });
  const br = await chromium.launch(); const errs = [];
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  for (const lang of ["en", "ar"]) {
    const t = (en, ar) => (lang === "ar" ? ar : en);
    const p = await (await br.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    const as = async (ws, org, person, url) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person }); await p.goto(B + url, { waitUntil: "networkidle" }); await p.waitForTimeout(800); };
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const file = async () => (await st()).shipments.find((s) => s.id === "SF-26-0412");
    await p.goto(B + "/login/"); await p.evaluate((lang) => { localStorage.clear(); localStorage.setItem("lang", lang); }, lang);

    // three tabs; History beside Messages in the header
    await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412");
    const tabs = (await p.getByRole("tab").allInnerTexts()).map((x) => x.split("\n")[0].trim());
    ok(tabs.length === 3 && tabs[0] === t("Overview", "نظرة عامة") && tabs[1] === t("Documents", "المستندات") && tabs[2] === t("Customs", "الجمارك"), `${lang}: three tabs (${tabs.join(" · ")})`);
    await p.screenshot({ path: `${OUT}/${lang}-1-overview.png` });
    await p.getByRole("button", { name: t("History", "السجل"), exact: true }).click(); await p.waitForTimeout(400);
    const dlg = p.getByRole("dialog");
    ok(/SF-26-0412/.test(await dlg.locator("h2").innerText()) && (await dlg.locator("li").count()) > 3, `${lang}: History opens from the header, every step in order`);
    await p.screenshot({ path: `${OUT}/${lang}-2-history.png` });
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    // an old link to the checks or the goods opens the tab they are on now
    await p.goto(B + "/trade/shipment/?id=SF-26-0412#checks", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    ok((await p.locator("[role=tab][aria-selected=true]").innerText()).startsWith(t("Documents", "المستندات")) && /Checks|الفحوصات/.test(await p.locator("main").innerText()), `${lang}: #checks opens Documents, with the checks on it`);
    await p.goto(B + "/trade/shipment/?id=SF-26-0412#goods", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    const customs = await p.locator("main").innerText();
    ok((await p.locator("[role=tab][aria-selected=true]").innerText()).startsWith(t("Customs", "الجمارك")) && /Goods and duty|البضاعة والرسوم/.test(customs) && /Declaration|البيان/.test(customs), `${lang}: #goods opens Customs: the goods, the declaration, customs`);
    await p.screenshot({ path: `${OUT}/${lang}-3-customs.png`, fullPage: true });
    await p.goto(B + "/trade/shipment/?id=SF-26-0412#history", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
    ok(await p.getByRole("dialog").count() === 1, `${lang}: #history opens the history`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);

    // the importer sets the file to send automatically
    await p.goto(B + "/trade/shipment/?id=SF-26-0412#documents", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
    const sw = p.getByRole("switch", { name: t("Send documents automatically", "إرسال المستندات تلقائياً") });
    ok(await sw.getAttribute("aria-checked") === "false", `${lang}: documents wait for the importer by default`);
    await sw.click(); await p.waitForTimeout(400);
    ok(await sw.getAttribute("aria-checked") === "true" && !!(await file()).autoRelease, `${lang}: switched on, the file sends automatically`);
    await p.screenshot({ path: `${OUT}/${lang}-4-documents.png`, fullPage: true });

    // the supplier sends the inspection report on its link: it goes straight to the broker
    await p.goto(B + "/request/?t=t-0412", { waitUntil: "networkidle" });
    await p.locator("li", { hasText: t("Technical inspection report", "تقرير الفحص الفني") }).getByRole("button", { name: t(/^Upload$/, /^رفع$/) }).first().click();
    await p.getByRole("button", { name: t(/Use an example document/, /استخدم مستنداً مثالاً/) }).click();
    await p.getByRole("button", { name: t("Sign and send into the file", "وقّع وأرسل إلى الملف") }).click({ timeout: 5000 });
    { const d = p.getByLabel(t("Review and sign", "المراجعة والتوقيع")); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: t("Sign and send", "وقّع وأرسل") }).click(); await p.waitForTimeout(3300); }
    const f = await file();
    const ktir = f.checklist.find((i) => i.type === "KTIR");
    const sent = (f.releases ?? []).find((r) => r.auto && r.docs.includes(ktir.doc));
    ok(!!sent && sent.to.includes("tpartner"), `${lang}: the report went to the broker as it came in (${sent ? sent.to.join(", ") : "not sent"})`);
    await as("broker", "tpartner", "p-orlov", "/broker/file/?id=SF-26-0412#documents");
    const k = (await st()).shipments.find((s) => s.id === "SF-26-0412").checklist.find((i) => i.type === "KTIR");
    ok(!!k.doc && !k.held, `${lang}: the broker has it, nothing to wait for`);
    await as("trade", "gorizont", "p-sokolova", "/trade/shipment/?id=SF-26-0412");
    ok(!/Send the technical inspection report/.test(await p.locator("section[aria-label='Next step']").innerText().catch(() => "")), `${lang}: no release step for the importer`);
    await p.getByRole("button", { name: t("History", "السجل"), exact: true }).click(); await p.waitForTimeout(300);
    ok(new RegExp(t("Sent automatically 1 document to", "أُرسل تلقائياً مستنداً واحداً إلى")).test(await p.getByRole("dialog").innerText()), `${lang}: the history says it was sent automatically`);
    await p.close();
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ") : "none");
  await br.close(); srv.close();
})();
