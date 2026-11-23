// The importer's bank works through a link, like a supplier: an exchange space the importer opens on a file. It shares
// documents on click and asks the bank for what it needs (the letter of credit); the bank sees and uploads through its
// link only, until the space closes. No bank workspace, no decision by the bank in Sila.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "bank";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const [vp, lang] of [[{ width: 1360, height: 900 }, "en"], [{ width: 390, height: 844 }, "ar"]]) {
    const p = await (await browser.newContext(vp.width < 500 ? { viewport: vp, isMobile: true, hasTouch: true } : { viewport: vp })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    const ar = lang === "ar", t = (en, a) => (ar ? a : en);
    const as = (ws, org, person) => p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const go = async (u) => { await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(700); };
    const body = () => p.locator("main").innerText();
    const flat = async () => !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1));
    const file = async () => (await st()).shipments.find((x) => x.id === "SF-26-0415");
    await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", l); localStorage.removeItem("sila_session"); }, lang);
    await go("/trade/");

    // the importer: its space with its bank on the letter of credit's file
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415#documents");
    let b = await body();
    ok(new RegExp(t("Your bank", "بنكك")).test(b) && /Severny Kapital Bank|بنك القبلة/.test(b) && new RegExp(t("Open", "مفتوحة")).test(b) && new RegExp(t("3 sent", "3 مرسلة")).test(b), `${lang} importer: its bank's space, open, three documents sent`);
    // (open while its credit runs: no closing date; the credit itself is with the done documents, and in the key facts)
    await go("/trade/shipment/?id=SF-26-0415");
    ok(/LC-26-QB-01188/.test(await body()), `${lang} importer: the credit the bank sent is in the file`);
    await go("/trade/shipment/?id=SF-26-0415#documents");
    ok(await flat(), `${lang} importer: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-1-importer.png`, fullPage: true });

    // the bank on its link: what was shared, and what it was asked for; nothing else, no account to make
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go("/request/?t=t-0415-bank");
    b = await body();
    ok(new RegExp(t("Russia Auto Parts' letter of credit", "الاعتماد المستندي للكويت لقطع الغيار")).test(b) && new RegExp(t("From Russia Auto Parts", "من روسيا لقطع الغيار")).test(b), `${lang} bank link: the importer's credit, and what it sent`);
    ok(new RegExp(t("Commercial invoice", "الفاتورة التجارية")).test(b) && new RegExp(t("Packing list", "قائمة التعبئة")).test(b) && new RegExp(t("Certificate of origin", "شهادة المنشأ")).test(b), `${lang} bank link: the shared documents, and the credit's own as they come in`);
    ok(new RegExp(t("Asked of you by Russia Auto Parts", "المطلوب منكم من روسيا لقطع الغيار")).test(b) && new RegExp(t("Letter of credit", "الاعتماد المستندي")).test(b), `${lang} bank link: the letter of credit asked of it, by whom`);
    ok(!new RegExp(t("Verify your company", "وثّق شركتك")).test(b), `${lang} bank link: no account to make`);
    ok(await flat(), `${lang} bank link: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-2-bank.png`, fullPage: true });

    // the importer shares one more on click, signed
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415#documents");
    await p.getByRole("button", { name: t("Send more", "أرسل المزيد") }).click(); await p.waitForTimeout(400);
    await p.getByRole("dialog").locator("label", { hasText: t("Certificate of origin", "شهادة المنشأ") }).locator("input").check();
    await p.getByRole("dialog").getByRole("button", { name: t("Send", "أرسل"), exact: true }).click(); await p.waitForTimeout(800);
    let s = await file();
    const coo = s.checklist.find((i) => i.type === "COO").doc;
    ok(s.releases.some((r) => r.to.includes("severny") && r.docs.includes(coo) && r.until), `${lang} shared: the certificate of origin goes to the bank until the space closes`);
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go("/request/?t=t-0415-bank");
    ok(new RegExp(t("Certificate of origin", "شهادة المنشأ")).test(await body()), `${lang} bank link: now with the certificate of origin`);

    // the importer can't close the space while the bank's credit runs: the link stays open (a2-04)
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415#documents");
    ok(!(await p.getByRole("button", { name: t("Close the space", "أغلق المساحة") }).count()), `${lang} importer: no closing the space while the credit runs`);
    ok((await st()).requests.find((r) => r.token === "t-0415-bank").state === "open", `${lang} the bank's link stays open`);

    // another bank, named by its e-mail: Sila e-mails it the link
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415#documents");
    await p.locator("#bank").getByRole("button", { name: t("Send", "أرسل"), exact: true }).click(); await p.waitForTimeout(400);
    const dlg = p.getByRole("dialog");
    if (await dlg.locator("#bs-which").count()) await dlg.locator("#bs-which").selectOption("__new");
    await dlg.locator("#bs-name").selectOption("Baltic Trade Bank"); await dlg.locator("#bs-email").fill("lc.desk@nevatrade.example");
    await dlg.locator("label", { hasText: t("Packing list", "قائمة التعبئة") }).locator("input").check();
    await p.getByRole("dialog").getByRole("button", { name: t("Send", "أرسل"), exact: true }).click(); await p.waitForTimeout(800);
    const x = await st();
    const gtb = Object.values(x.orgs).find((o) => o.kind === "bank" && o.email === "lc.desk@nevatrade.example");
    ok(!!gtb && x.mails.some((m) => m.to === gtb.id && m.email === "lc.desk@nevatrade.example" && m.token), `${lang} the new bank is named by e-mail and gets its link`);
    await p.screenshot({ path: `${OUT}/${lang}-3-second-bank.png`, fullPage: true });
  }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
