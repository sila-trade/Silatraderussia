// Sanctions screening, live: a stand-in mirror serves the UN, EU, US and UK lists (entries cut from the real files). Sila's
// admin fetches them and screens everyone; a company registering and a supplier an importer adds are screened; the
// possible matches reach the reviewer (the supplier's as an alert with its matches, the new company's on the evidence
// of its verification), and the reviewer clears the alert with a signature. Needs the app server with SCREENING=on and
// SANCTIONS_MIRROR=http://127.0.0.1:8097.
// BASE=http://localhost:8080 node tests/e2e-live/screening.cjs
const { T, K, count, seq, figuresOf } = require("./ru.cjs");
// (a possible match as the core says it, "Возможное совпадение с MAHAN AIR в списке «Санкционный список ЕС» (EU.12240.1)":
// the sentence, the name it matched and, where named, one of the lists, on one line)
const matchLine = (text, name, lists) => text.split("\n").some((l) => T("Possible match with").test(l) && name.test(l) && (!lists || lists.some((x) => T(x).test(l))));
const fs = require("fs"); const path = require("path"); const http = require("http"); const { chromium } = require("playwright");
// signing in and signing are Keycloak's pages (docs/adr/0015)
const kc = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", OUT = path.resolve(__dirname, "out");
const PORT = Number(process.env.MIRROR_PORT || 8097);
const FX = path.resolve(__dirname, "../../../server/test/fixtures/sanctions");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");

  // ---- the mirror: each list's file, as its body publishes it
  const fetched = [];
  const mirror = http.createServer((req, res) => {
    const file = path.basename(req.url), id = file.replace(/\.(xml|csv)$/, ""); fetched.push(id);
    const f = path.join(FX, file);
    if (!/^(un|eu|ofac|uk)\.xml$|^us\.csv$/.test(file) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": file.endsWith(".csv") ? "text/csv" : "application/xml" }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => mirror.listen(PORT, "127.0.0.1", r));

  const browser = await chromium.launch();
  const page = async () => { const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript(() => localStorage.setItem("lang", "ru")); return p; };
  const login = (p, email, home) => kc.signIn(p, email, PW, home);
  const signHere = (p, button) => kc.signHere(p, PW, button);
  const tab = async (p, name) => { await p.getByRole("tab", { name: T(new RegExp(`^${name}`))}).click(); await p.waitForTimeout(400); };

  // ---- Sila's admin fetches the lists and screens everyone
  const adm = await page();
  await login(adm, "a.grigorieva@sila.ru", /\/admin\/$/);
  await adm.goto(`${B}/admin/monitoring/`); await adm.waitForTimeout(1200);
  await tab(adm, "Sanctions lists");
  await adm.getByRole("button", { name: T("Screen now") }).click();
  // the five lists come in one by one: wait for all of them
  let lists = "";
  for (const end = Date.now() + 45000; Date.now() < end;) {
    lists = await adm.locator("main").innerText();
    if (new Set(fetched).size >= 5 && count(T("Published"), lists) >= 5 && T("7 listed").test(lists)) break;
    await adm.waitForTimeout(600);
  }
  // (a server up for a while may fetch a list again on its own schedule: each of the five, at least once)
  ok([...new Set(fetched)].sort().join() === "eu,ofac,uk,un,us" && seq(T("UN Security Council list"), T("Published"), T("EU sanctions list"), T("US SDN list"), T("UK Sanctions List"), T("US Consolidated Screening List")).test(lists) && T("7 listed").test(lists), "Admin › Monitoring › Sanctions lists: the five lists fetched, with when each was published");
  ok(figuresOf("{x} companies and signatories screened", lists)?.[1] === 0, "everyone on Sila screened, nothing raised");
  await adm.screenshot({ path: `${OUT}/screening-1-lists.png`, fullPage: true });

  // ---- a company registers; an importer adds a supplier
  const reg = await fetch(`${B}/api/auth/register`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ consent: true, kind: "trading", company: { name: "Al Rasheed Trust Co.", cr: "1027700901172", city: "Москва", email: "info@rasheed.example", customsCode: "7709011774" }, person: { name: "Galina Sokolova", role: "Owner", email: "owner@rasheed.example" }, password: "a-long-new-password-1" }) });
  ok(reg.status === 201, "a company registers");
  // it confirms its address and finishes registering with its papers: then its application, checked, is the reviewer's
  const RPW = "a-long-new-password-1";
  const own = await page();
  const confirm = (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent("owner@rasheed.example")}`)).json())?.payload;
  await own.goto(String(confirm?.data?.url ?? "").replace(/^https?:\/\/[^/]+/, B));
  await kc.keycloak(own, "owner@rasheed.example", RPW);
  await own.waitForURL((u) => !/\/realms\/|verify-email/.test(u.toString()), { timeout: 20000 }); await own.waitForTimeout(1500);
  await own.goto(`${B}/trade/`); await own.waitForTimeout(1500);
  let given = 0;
  for (let i = 0; i < 5; i++) {
    const add = own.locator("main").getByRole("button", { name: T(/^Add$/) });
    if (!(await add.count())) break;
    await add.first().click(); await own.waitForTimeout(400);
    const f = path.join(OUT, `rasheed-paper-${i}.pdf`); fs.writeFileSync(f, `%PDF-1.4\n% Al Rasheed paper ${i}\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`);
    await own.locator("input[type=file]").first().setInputFiles(f); await own.waitForTimeout(1500);
    await own.fill("#e-number", ["1027700901172", "SIG-2026-09"][i] ?? `RT-${i}-901177`);
    if (await own.locator("#e-validUntil").count()) await own.fill("#e-validUntil", "2027-06-30");
    await own.getByRole("button", { name: T(/^Sign and add$/) }).click(); await own.waitForTimeout(400);
    await kc.signHere(own, RPW); await own.waitForTimeout(1500); given++;
  }
  ok(given === 2, `the new company gives its two papers, its state registration and its signatory's authority (${given})`);
  const imp = await page();
  await login(imp, "e.sokolova@gorizont-trade.ru", /\/trade\//);
  const csrf = (await (await imp.request.get(`${B}/api/auth/me`)).json()).csrf;
  const invited = await imp.request.post(`${B}/api/commands/inviteOrg`, { headers: { "x-sila-csrf": csrf }, data: { args: ["Mahan Air", "IR", "cargo@mahan.example", "exporter"], key: `k-${Date.now()}` } });
  const org = (await invited.json()).result;
  ok(invited.ok() && /^org-/.test(org), "the importer adds a supplier");

  // ---- screened: the supplier's possible match is an alert; the new company's is on its verification
  await adm.getByRole("button", { name: T("Screen now") }).click();
  await adm.getByText(T(/[1-9] possible match/)).first().waitFor({ timeout: 30000 });
  await tab(adm, "To decide");
  const row = adm.locator("li").filter({ hasText: T("Mahan Air") }).filter({ hasText: T("Sanctions screening") }).first();
  await row.waitFor({ timeout: 15000 });
  ok(matchLine(await row.innerText(), /Mahan Air|MAHAN AIR/, ["EU sanctions list", "US SDN list"]), "Monitoring shows the supplier's possible match");
  // (the button names its count as the core counts it, "Show the 2 matches": the sentence, and the count in it)
  await row.getByRole("button", { name: T(/^Show the/) }).filter({ hasText: "2" }).first().click();
  ok(T(/EU sanctions list\s*EU\.12240\.1/).test(await row.innerText()) && T(/US SDN list\s*SDN-12927/).test(await row.innerText()), "the reviewer compares the matches: list, reference, name");
  await adm.screenshot({ path: `${OUT}/screening-2-alert.png`, fullPage: true });
  await tab(adm, "Parties");
  // (the parties are in pages: found by name)
  await adm.getByPlaceholder(T("Search by name, e-mail or country")).fill("Mahan Air"); await adm.waitForTimeout(600);
  const card = adm.locator("div").filter({ has: adm.getByText(T("Mahan Air", { exact: true }), { exact: true }) }).filter({ hasText: T(/Screened \{at\} against the \{lists\}\./) }).last();
  const cardText = await card.innerText();
  ok(matchLine(cardText, /Mahan Air|MAHAN AIR/) && !T(/On hold|Suspended/).test(cardText) && ["UN Security Council list", "EU sanctions list", "US SDN list", "UK Sanctions List", "US Consolidated Screening List"].reduce((ok2, l) => ok2 && T(l).test(cardText), T(/Screened \{at\} against the \{lists\}\./).test(cardText)) && !T(/Registry watched/).test(cardText), "its company card: the possible match for the reviewer, nothing held, screened against the five lists (and nothing it doesn't do)");

  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1200);
  await kc.onPages(adm, "Al Rasheed Trust Co.");
  const v = await adm.locator("main").innerText();
  ok(T(/Al Rasheed Trust Co\./).test(v) && T("Sanctions lists").test(v) && matchLine(v, /Trust/, ["UN Security Council list"]) && /QDe\.005/.test(v), "the new company's verification shows the possible match on its evidence");

  // ---- the reviewer clears the alert, signed
  await adm.goto(`${B}/admin/monitoring/`); await adm.waitForTimeout(1200);
  await adm.locator("li").filter({ hasText: T("Mahan Air") }).filter({ hasText: T("Sanctions screening") }).first().getByRole("button", { name: T("Not a match") }).click();
  await adm.getByRole("dialog").locator("textarea").fill("A different company: registration and address don't match.");
  await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  await adm.waitForTimeout(1500);
  // (decided, it is with the decided ones)
  await tab(adm, "Decided");
  const cleared = adm.locator("li").filter({ hasText: T("Mahan Air") }).filter({ hasText: T("Sanctions screening") }).first();
  ok(seq(T(/^Cleared$/), "·", "Анна Григорьева").test(await cleared.innerText()), "the reviewer cleared it, by name");
  await adm.screenshot({ path: `${OUT}/screening-3-cleared.png`, fullPage: true });

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); mirror.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
