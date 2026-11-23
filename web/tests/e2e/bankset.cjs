// A document set for the bank: under a letter of credit the seller's documents are presented with the last one in, and a
// set is made on request from the file; the pre-check against the credit's terms; who sees which set; the supplier's
// link; the public verify page; and no set on a file that isn't paid through the banks.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "bankset";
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
    // when a check fails, what the page showed: a screenshot and the start of its text in the log
    const seen = async (c, name) => { if (c) return; await p.screenshot({ path: `${OUT}/fail-${lang}-${name}.png`, fullPage: true }).catch(() => {}); out.push(`NOTE ${lang} ${name} at ${p.url()}: ${(await body().catch(() => "")).slice(0, 240).replace(/\s+/g, " ")}`); };
    const flat = async () => !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await p.goto(B + "/login/"); await p.evaluate((l) => { localStorage.removeItem("sila_state"); localStorage.setItem("lang", l); localStorage.removeItem("sila_session"); }, lang);
    await go("/trade/");
    try {

    // the seller under the letter of credit: the card on the file, and the guide's link once every document is in
    await as("trade", "siam", "p-somchai"); await go("/trade/shipment/?id=SF-26-0415#documents");
    let b = await body();
    ok(new RegExp(t("Document set for the bank", "مجموعة مستندات للبنك")).test(b) && /LC-26-QB-01188/.test(b), `${lang} seller: the card on the file`);
    await go("/trade/shipment/?id=SF-26-0415");
    // the stamp Sila read with low confidence comes first; once confirmed, every document is in: the documents reached the
    // bank as they came in, and are presented to it with the last one (no set to make first)
    await p.getByRole("button", { name: /Thai Chamber of Commerce/ }).first().click(); await p.waitForTimeout(600);
    { const next = p.locator(`section[aria-label="${t("Next step", "الخطوة التالية")}"]`);
      // (the scans go at once; the originals follow by courier, for the bank to examine)
      ok(new RegExp(t("^Send the originals to Severny Kapital Bank", "^أرسل الأصول إلى بنك القبلة")).test(await next.innerText()) && await next.getByRole("link", { name: t("Record sending them", "سجّل الإرسال") }).count() === 1,
        `${lang} seller: once every document the credit calls for is in, they are presented to the bank with the last one, and it sends the originals`); }

    // making it: what the credit calls for is picked
    await go("/trade/bank-set/?id=SF-26-0415");
    const boxes = p.locator("main input[type=checkbox]");
    const n = await boxes.count(), on = await p.locator("main input[type=checkbox]:checked").count();
    // the four the credit calls for are picked; the EAEU conformity inspection report on the file is offered, not picked
    ok(n === 5 && on === 4, `${lang} maker: the four documents the credit calls for, all picked, and the inspection report offered (${on}/${n})`);
    ok(new RegExp(t("Issuing bank", "البنك المصدر")).test(await body()), `${lang} maker: the credit and its issuing bank`);
    ok(await flat(), `${lang} maker: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-1-maker.png`, fullPage: true });
    await p.getByRole("button", { name: t("Make the set", "أعدّ المجموعة") }).click(); await p.waitForURL(/set=BDS-/); await p.waitForTimeout(500);
    const url = p.url();
    let s = await st();
    const mine = (s.bankSets ?? [])[0];
    ok(!!mine && /set=BDS-26-0415-/.test(url) && mine.org === "siam" && mine.docs.length === 4, `${lang} the set is made and opened (${mine?.id})`);
    ok(mine && mine.terms.length === 7 && mine.terms.every((r) => r.ok === true), `${lang} the pre-check: all seven terms agree (${mine?.terms.map((r) => `${r.label.en}=${r.ok}`).join(", ")})`);
    ok(s.shipments.find((x) => x.id === "SF-26-0415").events.some((e) => e.action.en.includes(mine?.id)), `${lang} recorded in the file's history`);
    b = await body();
    ok(new RegExp(t("Documents presented under a letter of credit", "مستندات مقدّمة بموجب اعتماد مستندي")).test(b) && new RegExp(t("Within 21 days of shipment", "خلال 21 يوماً من الشحن")).test(b), `${lang} the schedule: title and the 21-day rule`);
    ok(await p.locator(".pkg-page").count() === 5, `${lang} the schedule and the four documents, a page each`);
    ok(new RegExp(t("present the originals on paper", "قدّم الأصول الورقية")).test(b), `${lang} the paper bill is marked as a copy`);
    ok(await flat(), `${lang} set: no sideways scroll`);
    await p.screenshot({ path: `${OUT}/${lang}-2-set.png`, fullPage: true });

    // the public verify page finds the set by its reference
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go(`/verify/?q=${mine.id}`); await p.waitForTimeout(1200);
    b = await body();
    ok(new RegExp(t("Document set for a bank", "مجموعة مستندات لبنك")).test(b) && /STI-EX-26-3318/.test(b), `${lang} verify: the set and its documents`);
    await p.screenshot({ path: `${OUT}/${lang}-3-verify.png`, fullPage: true });

    // the importer follows the presentation from its next step: its bank examines the documents
    await as("trade", "kap", "p-kap"); await go("/trade/shipment/?id=SF-26-0415");
    ok(new RegExp(t("^Waiting for the originals at Severny Kapital Bank", "^بانتظار وصول الأصول إلى بنك القبلة")).test(await p.locator(`section[aria-label="${t("Next step", "الخطوة التالية")}"]`).innerText()), `${lang} importer: its bank examines the seller's presentation once the originals reach it`);
    // its broker has no set to make: the banking is the sale's
    const bp = Object.values(s.people).find((x) => x.org === "deklarant" && !x.left)?.id;
    await as("broker", "deklarant", bp); await go("/broker/bank-set/?id=SF-26-0415");
    ok(new RegExp(t("Set not found", "المجموعة غير موجودة")).test(await body()) && !(await p.getByRole("button", { name: t("Make the set", "أعدّ المجموعة") }).count()), `${lang} broker: no document set for the bank`);

    // the seller sees its own sets
    await as("trade", "siam", "p-somchai"); await go("/trade/shipment/?id=SF-26-0415#documents");
    await p.getByText(mine.id).first().waitFor({ timeout: 15000 }).catch(() => {});
    ok((await body()).includes(mine.id), `${lang} the seller sees its set on the file`);

    // a supplier on its link, under a collection, before its documents are in
    await p.evaluate(() => localStorage.removeItem("sila_session"));
    await go("/request/?t=izm-7f3k2");
    ok(!new RegExp(t("Document set for the bank", "مجموعة مستندات للبنك")).test(await body()), `${lang} supplier link: no card before any of its documents is in`);
    await go("/request/bank-set/?t=izm-7f3k2");
    ok(await p.getByRole("button", { name: t("Make the set", "أعدّ المجموعة") }).isDisabled() && new RegExp(t("Not in the file yet", "لم يصل إلى الملف بعد")).test(await body()), `${lang} supplier link: nothing to put in a set yet`);
    await p.screenshot({ path: `${OUT}/${lang}-4-link.png`, fullPage: true });

    // paid in advance: no set
    await as("trade", "gorizont", "p-sokolova"); await go("/trade/shipment/?id=SF-26-0412#documents");
    ok(!new RegExp(t("Document set for the bank", "مجموعة مستندات للبنك")).test(await body()), `${lang} paid in advance: no card`);
    await go("/trade/bank-set/?id=SF-26-0412");
    ok(new RegExp(t("Set not found", "المجموعة غير موجودة")).test(await body()), `${lang} paid in advance: no maker`);
    // not on the file at all
    await as("trade", "dalprodukt", Object.values(s.people).find((x) => x.org === "dalprodukt")?.id); await go("/trade/bank-set/?id=SF-26-0415");
    ok(new RegExp(t("Shipment not found", "الشحنة غير موجودة")).test(await body()), `${lang} another company: not found`);
    } catch (e) { out.push(`ERROR ${lang} ${e.message.split("\n")[0]}`); await p.screenshot({ path: `${OUT}/error-${lang}.png`, fullPage: true }).catch(() => {}); }
  }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
