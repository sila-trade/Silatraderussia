// The regulation watcher, live (ADR 0016): a stand-in mirror serves the government sources Sila's rules rest on, each
// with its own page's layout. Sila's admin reads them (the first read is the baseline); KGAC publishes a new circular;
// the next read raises it on the rules page with the lines that changed; the reviewer says what it means for Sila's
// rules, signed. Nobody else sees any of it. Needs the app server with REGULATION_WATCH=on and
// REGULATION_MIRROR=http://127.0.0.1:8096.
// BASE=http://localhost:8080 node tests/e2e-live/regulation.cjs
const http = require("http");
const { start, B } = require("./lib.cjs");
const PW = "sila-dev-password-2026", PORT = Number(process.env.REGULATION_MIRROR_PORT || 8096);

// each source's page, as its publisher lays it out: a menu, the content between the markers sources.ts names, a footer
const shell = (body) => `<!doctype html><html><head><title>t</title></head><body><nav><a href="/">Home</a></nav>${body}<p>زوار الموقع</p><p>${Math.floor(Math.random() * 1e6)}</p></body></html>`;
const circular = (rows) => shell(`<form action="/CustomAnnouncement/Search"><table><tr><th>موضوع المستند الجمركي</th><th>النوع</th><th>التاريخ</th><th>الرقم</th></tr>
  ${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></form><div>النظام الجمركي</div>`);
const ROWS = [["بشأن تحديد تعرفة أتعاب عمليات التخليص الجمركي", "تعليمات", "28/4/2025", "16"], ["بشأن حظر تصدير واعادة تصدير نفايات ورق الكرتون", "تعليمات", "14/5/2025", "22"]];
const NEW = ["بشأن الربط الالكتروني مع الصندوق الوطني لرعاية وتنمية المشروعات الصغيرة والمتوسطة", "تعليمات", "2/10/2026", "33"];
// a law's page (or file): its articles where its publisher puts them, the same bytes on every read. The server cuts
// each publisher's page its own way (server/src/regulation/sources.ts, LAW_PAGES): naserlawyer.com's between its share
// bars, mesferlaw.com's from its "Download PDF" link to its note on the app; the page carries both, one inside the other
const law = (id) => `<!doctype html><html><body><p>Facebook X Email LinkedIn WhatsApp</p><p>Download PDF</p><p>${id}: Article 1</p><p>الموقع متاح حاليا خلال التطبيق فقط</p><p>Facebook X Email LinkedIn WhatsApp</p></body></html>`;
const pages = {
  "kgac-circulars": circular(ROWS),
  "kpa-shipping-agents": shell("<h2>Shipping Agent Process</h2><p>Contact the shipping agent to pay the fees, then receive the delivery order.</p><p>The Official Kuwait Ports Authority App</p>"),
  "pafn-procedures": shell("<h2>دليل الإجراءات</h2><p>المستندات المطلوبة لفتح معاملة عند وصول الارسالية</p><p>Social Media</p>"),
  "pafn-news": shell("<div><a href=\"?q=\">مسح</a></div><h3>تحذير غذائي</h3><p>سحب احترازي لمنتج من الأسواق</p><p>التواصل الاجتماعي</p>"),
  "ita-kuwait-import": shell("<p>Select Country Guide</p><h1>Import Requirements and Documentation</h1><p>Last published date: 2026-04-29</p><p>Kuwait documentation procedures require a commercial invoice, certificate of origin, packing list, and a bill of lading.</p><p>Global Business Navigator Chatbot Beta</p>"),
};

(async () => {
  const t = await start();
  const { ok, page, main, signHere, signIn, state, until } = t;
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  const served = [];
  const mirror = http.createServer((req, res) => {
    const id = decodeURIComponent(req.url.split("/").pop()); served.push(id);
    // the laws the corpus holds are watched too (law:<id>): each as its publisher serves it, unchanged through the run
    if (!pages[id] && id.startsWith("law:")) { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(law(id)); }
    if (!pages[id]) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(pages[id]);
  });
  await new Promise((r) => mirror.listen(PORT, "127.0.0.1", r));

  // ---- Sila's admin reads the sources: the first read of each is its baseline
  const adm = await page("admin");
  await signIn(adm, "mariam@sila.kw", PW, /\/admin\/$/);
  await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  await adm.getByRole("tab", { name: /^Sources/ }).click(); await adm.waitForTimeout(400);
  await adm.getByRole("button", { name: "Read them now" }).click();
  await adm.getByText(/^Nothing changed/).waitFor({ timeout: 30000 }).catch(() => {});
  let txt = await main(adm);
  ok(/Nothing changed/.test(txt) && Object.keys(pages).every((id) => served.includes(id)), `every source is read from its publisher (${[...new Set(served)].length} read)`);
  ok(/Customs circulars and instructions/.test(txt) && /General Administration of Customs/.test(txt) && /Read every week/.test(txt) && !/Unreachable/.test(txt), `Rules › Sources: each source, who publishes it, the rules that cite it, read every week${/Unreachable/.test(txt) ? ` (${txt.split("\n").filter((l) => /Couldn't be read/.test(l)).join(" / ")})` : ""}`);
  await adm.screenshot({ path: `${t.OUT}/regulation-1-sources.png`, fullPage: true });

  // ---- KGAC publishes a new circular: the next read raises it, with the lines that changed
  pages["kgac-circulars"] = circular([NEW, ...ROWS]);
  await adm.getByRole("button", { name: "Read them now" }).click();
  await adm.getByText(/^1 changed/).waitFor({ timeout: 30000 }).catch(() => {});
  ok(/1 changed/.test(await main(adm)), "the next read finds the circulars changed");
  const st = await until(adm, (s) => (s.regChanges ?? []).some((c) => c.state === "open"));
  const change = (st.regChanges ?? []).find((c) => c.state === "open");
  ok(change?.source === "kgac-circulars" && change.added.length === 1 && change.added[0].includes("الصندوق الوطني") && !change.removed.length, "what changed is the new circular, line for line (the visitor counter and the menu don't count)");
  ok(st.notices.some((n) => /Customs circulars and instructions changed/.test(n.title.en)), "Sila's admin hears of it");
  await adm.goto("about:blank"); await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  const card = adm.locator("li").filter({ hasText: "Customs circulars and instructions" }).filter({ has: adm.getByRole("button", { name: "No change to the rules" }) });
  // (the page fills in a moment after it loads, longer on a busy machine)
  await card.first().waitFor({ timeout: 15000 }).catch(() => {});
  ok(await card.count() === 1, "the rules page leads with the change to review");
  await card.getByText(/lines? changed/).click(); await adm.waitForTimeout(300);
  ok((await card.innerText()).includes("الصندوق الوطني"), "its lines open on demand");
  await adm.screenshot({ path: `${t.OUT}/regulation-2-change.png`, fullPage: true });

  // ---- nobody else sees it
  const imp = await page("importer");
  await signIn(imp, "fatima@gulfhorizon.com.kw", PW, /\/trade\/$/);
  const theirs = await state(imp);
  ok(theirs.regChanges === undefined && theirs.regulation === undefined, "an importer's view carries none of it");

  // ---- the reviewer: no change to Sila's rules, and why, signed
  await card.getByRole("button", { name: "No change to the rules" }).click(); await adm.waitForTimeout(300);
  await adm.fill("#reg-note", "Circular 33 links customs to the SME fund's systems; no document an import needs changes.");
  await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  const done = await until(adm, (s) => (s.regChanges ?? []).every((c) => c.state !== "open"));
  ok(done.regChanges?.[0]?.state === "no_change" && done.regChanges[0].decided?.by === "p-mariam", "the reviewer's decision is recorded, signed, with who and why");
  ok(done.audit.some((a) => /Reviewed the change to Customs circulars and instructions .*no change to the rules/.test(a.what.en)), "and in the audit");
  await adm.goto("about:blank"); await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  ok(!(await adm.getByRole("button", { name: "No change to the rules" }).count()), "nothing left to review");
  await adm.getByRole("tab", { name: /^Sources/ }).click(); await adm.waitForTimeout(400);
  ok(/Reviewed[\s\S]*Customs circulars and instructions · no change to the rules/.test(await main(adm)), "Sources › Reviewed: the decision in one line");
  await adm.screenshot({ path: `${t.OUT}/regulation-3-reviewed.png`, fullPage: true });

  mirror.close();
  await t.finish();
})().catch((e) => { console.log("ERROR " + e.message); process.exit(1); });
