// The regulation watcher, live (ADR 0016): a stand-in mirror serves the government sources Sila's rules rest on, each
// with its own page's layout. Sila's admin reads them (the first read is the baseline); FCS publishes a new circular;
// the next read raises it on the rules page with the lines that changed; the reviewer says what it means for Sila's
// rules, signed. Nobody else sees any of it. Needs the app server with REGULATION_WATCH=on and
// REGULATION_MIRROR=http://127.0.0.1:8096.
// BASE=http://localhost:8080 node tests/e2e-live/regulation.cjs
const { T, K, seq } = require("./ru.cjs");
const http = require("http");
const { start, B } = require("./lib.cjs");
const PW = "sila-dev-password-2026", PORT = Number(process.env.REGULATION_MIRROR_PORT || 8096);

// each source's page, as its publisher lays it out: a menu, the content between the markers sources.ts names, a footer
const shell = (body) => `<!doctype html><html><head><title>t</title></head><body><nav><a href="/">Home</a></nav>${body}<p>Посетителей сайта</p><p>${Math.floor(Math.random() * 1e6)}</p></body></html>`;
const circular = (rows) => shell(`<form action="/press/federal"><table><tr><th>Тема</th><th>Вид</th><th>Дата</th><th>Номер</th></tr>
  ${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></form><div>Таможенное регулирование</div>`);
const ROWS = [["Об утверждении порядка представления таможенным представителем сведений", "Письмо", "28.04.2025", "16"], ["О временном запрете вывоза отходов картона", "Письмо", "14.05.2025", "17"]];
const NEW = ["Об электронном взаимодействии с Корпорацией МСП при таможенном декларировании", "Письмо", "02.10.2026", "33"];
// a law the corpus holds (law:<id>): its official publication as its publisher serves it, the same on every read: an act
// on the EAEU's legal portal by its page listing the act's files, one on pravo.gov.ru by its service's list of wordings,
// one its publication service published by the file's bytes (server/src/regulation/sources.ts corpusSources)
const fs = require("fs"), path = require("path");
const law = (id) => {
  const key = id.slice("law:".length);
  let url = "";
  try { url = JSON.parse(fs.readFileSync(path.join(__dirname, "../../public/law", `${key}.json`), "utf8")).source.url; } catch { /* not in the corpus: a page */ }
  const host = url ? new URL(url).host : "";
  if (host === "actual.pravo.gov.ru") return { type: "application/json", body: JSON.stringify({ redactions: [{ redid: 1, redcaption: `${key}: редакция`, actual: true }] }) };
  if (host === "docs.eaeunion.org") return { type: "text/html; charset=utf-8", body: `<!doctype html><html><body><a href="/upload/iblock/0/${key}.docx">${key}</a></body></html>` };
  return { type: "text/html; charset=utf-8", body: `<!doctype html><html><body><p>${key}: Статья 1</p></body></html>` };
};
const pages = {
  "fts-news": circular(ROWS),
  "fsvps-news": shell("<h2>Новости</h2><p>Об усилении лабораторного контроля продукции предприятия</p><p>Подписаться на новости</p>"),
  "eec-ntm": shell("<h1>Единый перечень товаров, к которым применяются меры нетарифного регулирования</h1><p>Решение Коллегии ЕЭК от 21.04.2015 № 30</p>"),
  "eec-technical-regulations": shell("<h1>Технические регламенты ЕАЭС</h1><p>ТР ТС 004/2011 О безопасности низковольтного оборудования</p>"),
  // each free trade agreement's page of rates on the Commission's site: its title, the decision and its list as files,
  // the ministry's name its content ends at (sources.ts FTA_PAGES)
  ...Object.fromEntries([["vn", "Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Социалистической Республики Вьетнам", "Vietnam"],
    ["ir", "Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Исламской Республики Иран", "Iran"],
    ["rs", "Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Республики Сербия", "Serbia"],
    ["mn", "Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Монголии", "Mongolia"],
    ["ae", "Объединенные Арабские Эмираты", "UAE"]].map(([cc, title, dir]) => [`eec-fta-${cc}`,
      shell(`<p>${title}</p><p><a href="/comission/department/catr/ttr/Preferences/${dir}/decision.pdf">Решение Коллегии</a></p><p><a href="/comission/department/catr/ttr/Preferences/${dir}/list.pdf">Перечень</a></p><p>Министерство экономики Республики Армения</p>`)])),
  // the official portal's acts amending Government Decree 736, as its search lists them
  "pravo-pp-736-amendments": JSON.stringify({ items: [{ eoNumber: "0001202204280011", name: "О внесении изменений в некоторые акты Правительства Российской Федерации" }], itemsTotalCount: 1 }),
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
    if (!pages[id] && id.startsWith("law:")) { const l = law(id); res.writeHead(200, { "content-type": l.type }); return res.end(l.body); }
    if (!pages[id]) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(pages[id]);
  });
  await new Promise((r) => mirror.listen(PORT, "127.0.0.1", r));

  // ---- Sila's admin reads the sources: the first read of each is its baseline
  const adm = await page("admin");
  await signIn(adm, "a.grigorieva@sila.ru", PW, /\/admin\/$/);
  await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  await adm.getByRole("tab", { name: T(/^Sources/) }).click(); await adm.waitForTimeout(400);
  await adm.getByRole("button", { name: T("Read them now") }).click();
  await adm.getByText(T(/^Nothing changed/)).waitFor({ timeout: 30000 }).catch(() => {});
  // (the sources fold to one line; the list opens on demand, the owner, c13)
  await adm.getByRole("button", { name: T("Show the sources") }).click(); await adm.waitForTimeout(300);
  let txt = await main(adm);
  ok(T(/Nothing changed/).test(txt) && Object.keys(pages).every((id) => served.includes(id)), `every source is read from its publisher (${[...new Set(served)].length} read)`);
  ok(T(/News and explanations for foreign trade participants/).test(txt) && T(/Federal Customs Service/).test(txt) && T(/every week/).test(txt) && !T(/Unreachable/).test(txt), `Rules › Sources: each source, who publishes it, the rules that cite it, read every week${T(/Unreachable/).test(txt) ? ` (${txt.split("\n").filter((l) => T(/Couldn't be read/).test(l)).join(" / ")})` : ""}`);
  await adm.screenshot({ path: `${t.OUT}/regulation-1-sources.png`, fullPage: true });

  // ---- FCS publishes a new circular: the next read raises it, with the lines that changed
  pages["fts-news"] = circular([NEW, ...ROWS]);
  await adm.getByRole("button", { name: T("Read them now") }).click();
  // (the read's own status line: the live announcement of the change, "Изменение: …", reads like it and would end the wait early)
  await adm.locator("p[role=status]").filter({ hasText: T(/^1 changed$/) }).waitFor({ timeout: 30000 }).catch(() => {});
  const said = await main(adm);
  ok(T(/1 changed/).test(said), `the next read finds the circulars changed${T(/1 changed/).test(said) ? "" : ` (${said.split("\n").slice(0, 40).filter((l) => /изменил|Изменено|прочитать|Ошибка|ошибка/.test(l)).join(" / ")})`}`);
  const st = await until(adm, (s) => (s.regChanges ?? []).some((c) => c.state === "open"));
  const change = (st.regChanges ?? []).find((c) => c.state === "open");
  ok(change?.source === "fts-news" && change.added.length === 1 && change.added[0].includes("Корпорацией МСП") && !change.removed.length, "what changed is the new circular, line for line (the visitor counter and the menu don't count)");
  ok(st.notices.some((n) => /News and explanations for foreign trade participants changed/.test(n.title.en)), "Sila's admin hears of it");
  await adm.goto("about:blank"); await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  const card = adm.locator("li").filter({ hasText: T("News and explanations for foreign trade participants") }).filter({ has: adm.getByRole("button", { name: T("No change to the rules") }) });
  // (the page fills in a moment after it loads, longer on a busy machine)
  await card.first().waitFor({ timeout: 15000 }).catch(() => {});
  ok(await card.count() === 1, "the rules page leads with the change to review");
  await card.getByText(T(/lines? changed/)).click(); await adm.waitForTimeout(300);
  ok((await card.innerText()).includes("Корпорацией МСП"), "its lines open on demand");
  await adm.screenshot({ path: `${t.OUT}/regulation-2-change.png`, fullPage: true });

  // ---- nobody else sees it
  const imp = await page("importer");
  await signIn(imp, "e.sokolova@gorizont-trade.ru", PW, /\/trade\/$/);
  const theirs = await state(imp);
  ok(theirs.regChanges === undefined && theirs.regulation === undefined, "an importer's view carries none of it");

  // ---- the reviewer: no change to Sila's rules, and why, signed
  await card.getByRole("button", { name: T("No change to the rules") }).click(); await adm.waitForTimeout(300);
  await adm.fill("#reg-note", "Изменение касается только обмена данными между ведомствами; документы, нужные для ввоза, не меняются.");
  await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  const done = await until(adm, (s) => (s.regChanges ?? []).every((c) => c.state !== "open"));
  ok(done.regChanges?.[0]?.state === "no_change" && done.regChanges[0].decided?.by === "p-grigorieva", "the reviewer's decision is recorded, signed, with who and why");
  ok(done.audit.some((a) => /Reviewed the change to News and explanations for foreign trade participants .*no change to the rules/.test(a.what.en)), "and in the audit");
  await adm.goto("about:blank"); await adm.goto(`${B}/admin/rules/`); await adm.waitForTimeout(1500);
  ok(!(await adm.getByRole("button", { name: T("No change to the rules") }).count()), "nothing left to review");
  await adm.getByRole("tab", { name: T(/^Sources/) }).click(); await adm.waitForTimeout(400);
  ok(seq(T(/^Reviewed$/), T(/News and explanations for foreign trade participants/), T(/^no change to the rules$/)).test(await main(adm)), "Sources › Reviewed: the decision in one line");
  await adm.screenshot({ path: `${t.OUT}/regulation-3-reviewed.png`, fullPage: true });

  mirror.close();
  await t.finish();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
