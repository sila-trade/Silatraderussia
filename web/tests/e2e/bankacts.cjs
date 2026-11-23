// A credit's documents through the banks, in Sila: the importer's bank is named on the file; the seller presents its
// document set to it, through its own bank; the bank, on its link, records what it did, with its own reference
// (refused for discrepancies, then released to the importer). The seller and the importer each see the bank's record.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "bankacts";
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
    const sign = async (label) => { const d = p.getByLabel(t("Review and sign", "المراجعة والتوقيع")); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: label }).click(); await p.waitForTimeout(3300); };
    const set = async () => ((await st()).bankSets ?? []).find((x) => x.shipment === "SF-26-0415" && x.org === "siam");
    await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", l); localStorage.removeItem("sila_session"); }, lang);
    await go("/trade/");

    // the seller makes its set: the importer's bank on the file is where it is presented
    await as("trade", "siam", "p-somchai"); await go("/trade/bank-set/?id=SF-26-0415");
    // (its own bank, if it presents through one, it names when it presents the set)
    ok(new RegExp(t("Presented to\\s+Severny Kapital Bank", "يُقدَّم إلى\\s+بنك القبلة")).test(await body()), `${lang} maker: presented to the importer's bank`);
    await p.getByRole("button", { name: t("Make the set", "أعدّ المجموعة") }).click(); await p.waitForURL(/set=BDS-/); await p.waitForTimeout(600);
    ok(await p.getByRole("button", { name: t("Present to Severny Kapital Bank", "قدّمها إلى بنك القبلة") }).count() === 1, `${lang} set: the seller presents it from here`);
    await p.getByRole("button", { name: t("Present to Severny Kapital Bank", "قدّمها إلى بنك القبلة") }).click(); await p.waitForTimeout(400);
    await p.getByRole("dialog").locator("#ps-through").fill("Bangkok Commercial Bank");
    await p.getByRole("button", { name: t("Review and sign", "راجع ووقّع") }).click(); await p.waitForTimeout(500);
    await sign(t("Sign and present", "وقّع وقدّم"));
    let x = await set();
    ok(x && x.to === "severny" && x.through === "Bangkok Commercial Bank" && !!x.presentedAt, `${lang} presented to Severny Kapital Bank through the seller's bank`);
    ok(new RegExp(t("Presented to Severny Kapital Bank", "قُدّمت إلى بنك القبلة")).test(await body()), `${lang} set: shows where it was presented`);
    // the originals go by courier, through its bank; the issuing bank records them received, under its reference
    await p.locator(`#oc-${x.id}`).fill("DHL"); await p.locator(`#ot-${x.id}`).fill("DHL-4471");
    await p.getByRole("button", { name: t("Record sending them", "سجّل الإرسال") }).click(); await p.waitForTimeout(400);
    x = await set();
    ok(x.originalsSent?.courier === "DHL", `${lang} seller: the originals sent, by courier`);

    // the bank, on its link: the presentation is the one thing it does here
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go("/request/?t=t-0415-bank");
    ok(new RegExp(t("Presented under the credit", "مقدّمة بموجب الاعتماد")).test(await body()) && (await body()).includes(x.id), `${lang} bank link: the presented set`);
    await p.getByRole("link", { name: new RegExp(x.id) }).click(); await p.waitForURL(/request\/bank-set/); await p.waitForTimeout(700);
    await p.locator(`#or-${x.id}`).fill("QB-IN-26-0415");
    await p.getByRole("button", { name: t("Record them received", "سجّلوا الاستلام") }).click(); await p.waitForTimeout(500);
    ok((await set()).received?.ref === "QB-IN-26-0415", `${lang} bank: the originals received, under its reference`);
    ok(new RegExp(t("Record what you did", "سجّلوا ما قمتم به")).test(await body()), `${lang} bank: records what it did`);
    await p.locator("label", { hasText: t("Discrepant, refused", "غير مطابق، مرفوض") }).locator("input").check();
    await p.locator(`#ref-${x.id}`).fill("QB-TF-26-4471");
    await p.locator(`#note-${x.id}`).fill(t("Invoice weight differs from the bill of lading", "وزن الفاتورة يختلف عن بوليصة الشحن"));
    // what the bank does with the documents, as its notice states it (UCP 600 Art. 16 c iii)
    await p.locator("label", { hasText: t("Holding the documents pending further instructions", "تحتفظ بالمستندات بانتظار تعليمات") }).locator("input").check();
    await p.getByRole("button", { name: t("Review and sign", "راجع ووقّع") }).click(); await p.waitForTimeout(500);
    await sign(t("Sign and record", "وقّع وسجّل"));
    x = await set();
    ok(x.acts?.length === 1 && x.acts[0].kind === "discrepant" && x.acts[0].ref === "QB-TF-26-4471", `${lang} the bank's refusal, with its reference`);
    await p.screenshot({ path: `${OUT}/${lang}-1-bank.png`, fullPage: true });
    ok(await flat(), `${lang} bank: no sideways scroll`);

    // the importer and the seller each see the bank's record
    await as("trade", "kap", "p-kap"); await go(`/trade/bank-set/?id=SF-26-0415&set=${x.id}`);
    let b = await body();
    ok(new RegExp(t("Discrepant, refused", "غير مطابق، مرفوض")).test(b) && b.includes("QB-TF-26-4471"), `${lang} importer: the bank's refusal and reference`);
    await go("/trade/shipment/?id=SF-26-0415");
    ok(new RegExp(t("Severny Kapital Bank found discrepancies", "وجد بنك القبلة أوجه عدم مطابقة")).test(await body()) || new RegExp(t("Release", "أفرج")).test(await body()), `${lang} importer: its next step follows the bank`);
    await as("trade", "siam", "p-somchai"); await go(`/trade/bank-set/?id=SF-26-0415&set=${x.id}`);
    ok((await body()).includes("QB-TF-26-4471"), `${lang} seller: the bank's reference`);

    // the importer waives; the bank releases the documents to it
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go(`/request/bank-set/?t=t-0415-bank&set=${x.id}`);
    await p.locator(`#ref-${x.id}`).fill("QB-TF-26-4480");
    await p.getByRole("button", { name: t("Review and sign", "راجع ووقّع") }).click(); await p.waitForTimeout(500);
    await sign(t("Sign and record", "وقّع وسجّل"));
    x = await set();
    ok(x.acts?.map((a) => a.kind).join() === "discrepant,released", `${lang} released to the importer`);
    ok(!new RegExp(t("Record what you did", "سجّلوا ما قمتم به")).test(await body()), `${lang} bank: nothing left to record`);
    await as("trade", "kap", "p-kap"); await go(`/trade/bank-set/?id=SF-26-0415&set=${x.id}`);
    await p.screenshot({ path: `${OUT}/${lang}-2-importer.png`, fullPage: true });
  }
  ok(!errs.length, `no page errors (${errs.slice(0, 2).join(" | ")})`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
