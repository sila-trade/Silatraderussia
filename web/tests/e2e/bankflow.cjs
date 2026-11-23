// Under a letter of credit, as banks work it: the bank refuses a presentation with the documents its discrepancies are
// on, and those go back to the seller as returned for correction, in the bank's words; the seller corrects them and
// presents again, which closes the refused set. Goods consigned to the bank are released by it, with its reference.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "bankflow";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  for (const lang of ["en", "ar"]) {
    const p = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
    const t = (en, a) => (lang === "ar" ? a : en);
    const as = (ws, org, person) => p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]);
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
    const file = async () => (await st()).shipments.find((s) => s.id === "SF-26-0415");
    const go = async (u) => { await p.goto("about:blank"); await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(700); };
    const body = () => p.locator("main").innerText();
    const sign = async (label) => { const d = p.getByLabel(t("Review and sign", "المراجعة والتوقيع")); await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: label }).click(); await p.waitForTimeout(3300); };
    const sets = async () => ((await st()).bankSets ?? []).filter((x) => x.shipment === "SF-26-0415" && x.org === "siam");
    const present = async () => {
      await as("trade", "siam", "p-somchai"); await go("/trade/bank-set/?id=SF-26-0415");
      await p.getByRole("button", { name: t("Make the set", "أعدّ المجموعة") }).click(); await p.waitForURL(/set=BDS-/); await p.waitForTimeout(600);
      await p.getByRole("button", { name: t("Present to Severny Kapital Bank", "قدّمها إلى بنك القبلة") }).click(); await p.waitForTimeout(400);
      const through = p.getByRole("dialog").locator("#ps-through");
      if (await through.count()) await through.fill("Bangkok Commercial Bank");
      await p.getByRole("button", { name: t("Review and sign", "راجع ووقّع") }).click(); await p.waitForTimeout(500);
      await sign(t("Sign and present", "وقّع وقدّم"));
    };
    await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", l); localStorage.removeItem("sila_session"); }, lang);
    await go("/trade/");
    try {

    // the seller presents; the bank refuses, the invoice back to the seller for correction
    await present();
    const first = (await sets())[0];
    // the originals follow by courier; the bank records them received before it examines them (UCP 600 Art. 14(b))
    await p.locator(`#oc-${first.id}`).fill("DHL"); await p.locator(`#ot-${first.id}`).fill("DHL-4471");
    await p.getByRole("button", { name: t("Record sending them", "سجّل الإرسال") }).click(); await p.waitForTimeout(400);
    ok((await sets())[0].originalsSent?.ref === "DHL-4471", `${lang} the seller records the originals sent`);
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go(`/request/bank-set/?t=t-0415-bank&set=${first.id}`);
    ok((await p.getByLabel(t("Record what you did", "سجّلوا ما قمتم به")).count()) === 0 && new RegExp(t("Record the originals received", "سجّلوا استلام الأصول")).test(await body()), `${lang} bank: nothing to examine before the originals are in`);
    await p.locator(`#or-${first.id}`).fill("QB-IN-26-0415");
    await p.getByRole("button", { name: t("Record them received", "سجّلوا الاستلام") }).click(); await p.waitForTimeout(500);
    ok((await sets())[0].received?.ref === "QB-IN-26-0415", `${lang} bank: the originals received, under its reference`);
    await p.locator("label", { hasText: t("Discrepant, refused", "غير مطابق، مرفوض") }).locator("input").check();
    await p.locator(`#ref-${first.id}`).fill("QB-TF-26-5120");
    await p.locator(`#note-${first.id}`).fill(t("Invoice amount exceeds the credit", "مبلغ الفاتورة يتجاوز الاعتماد"));
    const back = p.locator("fieldset", { hasText: t("Return for correction", "أعيدوها للتصحيح") });
    ok(await back.count() === 1, `${lang} bank: the refused documents can go back to their sender`);
    await back.locator("label", { hasText: t("Commercial invoice", "الفاتورة التجارية") }).locator("input").check();
    // the refusal says what the bank does with the documents (UCP 600, Art. 16(c)(iii)): here, held for the applicant's waiver
    await p.locator("label", { hasText: t("Holding the documents until the applicant waives", "تحتفظ بالمستندات حتى يتنازل طالب الاعتماد") }).locator("input").check();
    await p.getByRole("button", { name: t("Review and sign", "راجع ووقّع") }).click(); await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/${lang}-1-refuse.png`, fullPage: true });
    await sign(t("Sign and record", "وقّع وسجّل"));
    let s = await file();
    const inv = s.checklist.find((i) => i.type === "INV");
    ok(inv.state === "needs_correction" && inv.returnedBy === "p-romanova" && /exceeds|يتجاوز/.test(inv.reason.en), `${lang} the invoice is returned for correction, in the bank's words`);

    // the seller sees it returned, with what to correct; the importer hears what was returned and what it may do
    await as("trade", "siam", "p-somchai"); await go("/trade/shipment/?id=SF-26-0415#documents");
    let b = await body();
    ok(new RegExp(t("Returned for correction", "أُعيد للتصحيح")).test(b) && /exceeds|يتجاوز/.test(b), `${lang} seller: the invoice shows as returned for correction, with the bank's words`);
    await p.screenshot({ path: `${OUT}/${lang}-2-seller.png`, fullPage: true });
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415");
    b = await p.locator(`section[aria-label='${t("Next step", "الخطوة التالية")}']`).innerText().catch(() => "");
    ok(new RegExp(t("returned the commercial invoice to Siam", "أعاد الفاتورة التجارية إلى سيام")).test(b) && new RegExp(t("whether you waive them, or wait for Siam Tyre Industry to present corrected documents", "إن كنت تتنازل عنها، أو انتظر أن تقدّم سيام للإطارات مستندات مصحّحة")).test(b), `${lang} importer: told what the bank returned, and that it may waive or wait (${b.split("\n").slice(0, 3).join(" / ")})`);
    await p.screenshot({ path: `${OUT}/${lang}-3-importer.png` });

    // the seller corrects the invoice and presents again: the refused set is closed
    await as("trade", "siam", "p-somchai"); await go("/trade/shipment/?id=SF-26-0415#documents");
    await p.locator("li", { hasText: t("Commercial invoice", "الفاتورة التجارية") }).getByRole("button", { name: t(/^Fix$/, /^تصحيح$/) }).first().click(); await p.waitForTimeout(400);
    await p.getByRole("button", { name: t(/Use an example document/, /استخدم مستنداً مثالاً/) }).click(); await p.waitForTimeout(2200);
    await p.getByRole("button", { name: t("Sign and send into the file", "وقّع وأرسل إلى الملف") }).click({ timeout: 5000 });
    await sign(t("Sign and send", "وقّع وأرسل"));
    s = await file();
    ok(s.checklist.find((i) => i.type === "INV").state !== "needs_correction", `${lang} the corrected invoice is in`);
    await present();
    const [a, z] = (await sets()).sort((x, y) => x.at.localeCompare(y.at));
    ok(a.replacedBy === z.id && !!z.to, `${lang} the corrected set is presented in place of the refused one`);
    await go(`/trade/bank-set/?id=SF-26-0415&set=${a.id}`);
    ok(new RegExp(t(`Replaced by ${z.id}`, `حلّت محلها ${z.id}`)).test(await body()), `${lang} the refused set says what replaced it`);

    // goods consigned to the bank (the bill of lading names it): the bank releases them to the importer, with its reference
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem("sila_state")); const f = x.shipments.find((s) => s.id === "SF-26-0415"); const bl = f.checklist.find((i) => i.type === "BL"); x.docs[bl.doc].consignee = "severny"; f.bankHold = { bank: "severny" }; localStorage.setItem("sila_state", JSON.stringify(x)); });
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go("/request/?t=t-0415-bank");
    ok(new RegExp(t("Goods consigned to you", "بضاعة مرسلة إليكم")).test(await body()), `${lang} bank: the goods consigned to it, to release`);
    await p.locator("#gr-ref").fill("QB-REL-26-0415");
    // (a bill of lading to order is endorsed to the importer; a waybill takes the bank's release)
    await p.getByRole("button", { name: t(/^(Endorse the bill to|Give your release for) Russia Auto Parts$/, /^(ظهّروا البوليصة إلى|أعطوا إفراجكم لصالح) روسيا لقطع الغيار$/) }).click(); await p.waitForTimeout(500);
    await sign(t("Sign and release", "وقّع وأفرج"));
    s = await file();
    ok(s.bankHold?.released?.ref === "QB-REL-26-0415", `${lang} released by the bank, with its reference`);
    ok(new RegExp(t("Released to Russia Auto Parts", "أُفرج عنها إلى روسيا لقطع الغيار")).test(await body()), `${lang} bank: the release on its link`);
    await p.screenshot({ path: `${OUT}/${lang}-4-bank-release.png`, fullPage: true });
    } catch (e) { out.push(`ERROR ${lang} ${e.message.split("\n")[0]}`); await p.screenshot({ path: `${OUT}/error-${lang}.png`, fullPage: true }).catch(() => {}); }
    await p.close();
  }
  ok(!errs.length, `no page errors (${errs.slice(0, 2).join(" | ")})`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
