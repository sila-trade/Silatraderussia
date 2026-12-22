// From an empty database, as production starts: the base scenario (Sila, customs, the agencies, the posts, the
// document rules) and one Sila staff account. Nothing else exists; everything below is done through the screens.
// Sila's reviewer brings in the head of a customs post; a brokerage and an importer register, confirm their e-mail,
// upload their papers and are verified; the importer appoints the brokerage; opens a file with a supplier abroad, who
// sends its documents from its link, which reach the importer first and go to the broker once it releases them; the
// broker prepares and approves the declaration sheet; customs sees the file and the documents released to it.
// BASE=http://localhost:8080 node tests/e2e-live/empty.cjs
const { T, K } = require("./ru.cjs");
const fs = require("fs"); const path = require("path"); const { chromium } = require("playwright");
// signing in and signing are Keycloak's pages (docs/adr/0015)
const { acceptOrder, addBroker, certifyOrigin, innFor, keycloak, signHere: kcSign, signIn, pickGoods, pickPort, setDates, onPages } = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", OUT = path.resolve(__dirname, "out");
const STAFF = "harbour-staff-2026-k", IMP = "baltika-imports-2026-r", BRK = "waha-clearing-2026-t", HEAD = "harbour-watch-2026-q";
const PDF = (tag) => Buffer.from(`%PDF-1.7\n% ${tag}\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`);

const out = [];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // (SHOTS=<dir>: every window kept as it opens and after each check, for the review by hand: shots.cjs)
  const shotPages = [];
  const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").step(shotPages, `${c ? "" : "FAIL "}${m}`); }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "base", staff: { email: "reviewer@sila.example", name: "Людмила Соколова", username: "admin", password: STAFF } }) });
  ok(reset.ok, "an empty database: the base scenario and one Sila staff account");
  const file = (name, tag) => { const f = path.join(OUT, name); fs.writeFileSync(f, PDF(tag)); return f; };

  const browser = await chromium.launch();
  const page = async () => { const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); if (process.env.SHOTS) { const who = `person ${shotPages.length + 1}`; require("./shots.cjs").watch(p, who); shotPages.push({ who, p }); } p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript(() => { try { localStorage.setItem("lang", "ru"); } catch {} }); return p; };
  const main = (p) => p.locator("main").innerText();
  const signHere = (p, secret, button = /^Sign/) => kcSign(p, secret, button);
  const until = async (p, f, ms = 12000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = (await (await p.request.get(`${B}/api/state`, { headers: p.link ? { "x-sila-link": p.link } : {} })).json()).state; if (last && f(last)) return last; await p.waitForTimeout(400); } return last; };
  const mailTo = async (to) => (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}`)).json())?.payload?.data?.url;
  const local = (url) => url.replace(/^https?:\/\/[^/]+/, B);

  // ---- Sila's reviewer signs in with the staff account, by username
  const adm = await page();
  await signIn(adm, "admin", STAFF, /\/admin\/$/);
  ok(T(/Overview/).test(await main(adm)) && T(/Needs you/).test(await main(adm)), "Sila's reviewer is in the Sila workspace");

  // ---- and brings in the head of a customs post, who accepts and works in customs
  await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1000);
  // (by its full name: a brokerage's name or its "Customs broker" says Customs too, and has "Add a person" as well)
  await adm.getByPlaceholder(T("Search by name, e-mail or identifier")).fill("Federal Customs Service"); await adm.waitForTimeout(300);
  await adm.locator("tr").filter({ hasText: T("Customs") }).filter({ has: adm.getByRole("button", { name: T("Add a person") }) }).first().getByRole("button", { name: T("Add a person") }).click(); await adm.waitForTimeout(300);
  await adm.fill("#m-name", "Степан Гусев"); await adm.fill("#m-email", "s.gusev@customs.example"); await adm.fill("#m-title", "Начальник поста");
  const post = "spb";
  await adm.selectOption("#m-post", post);
  await adm.getByRole("button", { name: T("Add and invite") }).click(); await adm.waitForTimeout(1500);
  const head = await page();
  await head.goto(local(await mailTo("s.gusev@customs.example"))); await head.waitForTimeout(1200);
  await head.fill("#password", HEAD); await head.fill("#again", HEAD);
  await head.getByRole("button", { name: T(/^Accept$/) }).click();
  await keycloak(head, null, HEAD); await head.waitForURL(/\/customs\//, { timeout: 20000 });
  ok(/\/customs\//.test(head.url()), `the head of the post (${post}) is in customs`);

  // ---- a brokerage registers, confirms its e-mail, uploads its papers
  const register = async (p, kind, f) => {
    await p.goto(`${B}/register/`); await p.waitForTimeout(800);
    await p.getByRole("button", { name: T(kind)}).click();
    await p.fill("#r-name", f.name); await p.fill("#r-cr", f.cr); await p.fill("#r-city", f.city); await p.fill("#r-email", f.email);
    if (f.licence) await p.fill("#r-licence", f.licence);
    if (await p.locator("#r-customsCode").count()) await p.fill("#r-customsCode", f.customsCode ?? innFor(f.cr));
    if (await p.locator("#r-consent").count()) await p.check("#r-consent");
    await p.fill("#r-person", f.person); await p.fill("#r-role", f.role); await p.fill("#r-personEmail", f.personEmail);
    await p.fill("#r-pw", f.pw); await p.fill("#r-pw2", f.pw);
    await p.getByRole("button", { name: T(/Register and start/) }).click(); await p.waitForTimeout(1500);
    const ask = T(/Check your e-mail/).test(await main(p));
    await p.goto(local(await mailTo(f.personEmail)));
    await keycloak(p, null, f.pw);
    await p.waitForURL((u) => !/\/realms\/|verify-email/.test(u.toString()), { timeout: 20000 }); await p.waitForTimeout(2500);
    return ask;
  };
  const brk = await page();
  ok(await register(brk, /Customs brokerage/, { name: "ООО «Оазис Таможенный Брокер»", cr: "1127847518809", city: "Санкт-Петербург", email: "office@oazis.example", licence: "0417/00", person: "Кирилл Морозов", role: "Уполномоченный подписант", personEmail: "orlov@oazis.example", pw: BRK }), "a brokerage registers and is asked to confirm its e-mail");
  ok(/\/broker\//.test(brk.url()) && T(/Оазис/).test(await brk.locator("body").innerText()), "it confirms and lands in the broker workspace");

  const imp = await page();
  ok(await register(imp, /Trading company/, { name: "ООО «Балтика Фудс Трейдинг»", cr: "1127847412230", city: "Котляково", email: "info@baltikafoods.example", person: "Раиса Кондратьева", role: "Генеральный директор", personEmail: "r.kondratieva@baltikafoods.example", pw: IMP }), "an importer registers");
  ok(/\/trade\//.test(imp.url()) && T(/Балтика Фудс/).test(await imp.locator("body").innerText()), "it confirms and lands in its workspace");

  // registering's second step: each uploads its papers
  const papers = async (p, pw, base, nums = {}) => {
    await p.goto(`${B}${base}/`); await p.waitForTimeout(1500);
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const up = p.locator("main").getByRole("button", { name: T(/^Add$/) });
      if (!(await up.count())) break;
      await up.first().click(); await p.waitForTimeout(400);
      await p.locator("input[type=file]").first().setInputFiles(file(`paper-${base.slice(1)}-${i}.pdf`, `${base} paper ${i}`)); await p.waitForTimeout(1500);
      await p.fill("#e-number", [nums.cr, nums.licence][i] ?? `P-${base.slice(1)}-${i}`);
      if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", "2027-06-30");
      await p.getByRole("button", { name: T(/^Sign and add$/) }).click(); await p.waitForTimeout(400);
      await signHere(p, pw); await p.waitForTimeout(1500); n++;
    }
    return n;
  };
  ok(await papers(imp, IMP, "/trade", { cr: "1127847412230", licence: "POA-2026-0112" }) === 2, "the importer finishes registering with its two papers");
  ok(await papers(brk, BRK, "/broker", { cr: "1127847518809", licence: "0417/00" }) === 3, "the brokerage finishes registering with its three papers");
  await imp.screenshot({ path: `${OUT}/empty-1-papers.png`, fullPage: true });

  // ---- Sila's reviewer verifies both, signed
  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
  ok(await (await onPages(adm, "Балтика Фудс")).count() > 0 && await (await onPages(adm, "Оазис")).count() > 0, "both wait in Sila's verification queue");
  await adm.screenshot({ path: `${OUT}/empty-2-verifications.png`, fullPage: true });

  for (const name of ["ООО «Балтика Фудс Трейдинг»", "ООО «Оазис Таможенный Брокер»"]) {
    await onPages(adm, name);
    { const card = adm.locator("div").filter({ has: adm.getByText(T(name), { exact: true }) }).filter({ has: adm.getByRole("button", { name: T("Verify") }) }).last(); for (let i = 0; i < 12 && await card.getByRole("button", { name: T("Checked with the issuer") }).count(); i++) { await card.getByRole("button", { name: T("Checked with the issuer") }).first().click(); await adm.waitForTimeout(1200); } await card.getByRole("button", { name: T("Verify") }).click(); } await adm.waitForTimeout(300);
    await adm.getByRole("dialog").getByRole("button").last().click(); await adm.waitForTimeout(1200);
  }
  const verified = await until(imp, (st) => Object.values(st.orgs).some((o) => [o.name.en, o.name.ru].includes("ООО «Балтика Фудс Трейдинг»") && o.verified === "verified"));
  ok(Object.values(verified.orgs).some((o) => [o.name.en, o.name.ru].includes("ООО «Балтика Фудс Трейдинг»") && o.verified === "verified"), "Sila verifies the importer, signed");
  const brkOrg = Object.values(verified.orgs).find((o) => [o.name.en, o.name.ru].includes("ООО «Оазис Таможенный Брокер»"));
  ok(brkOrg?.verified === "verified", "and the brokerage");

  // ---- the importer appoints the brokerage, signed
  await addBroker(imp, B, brkOrg);
  await signHere(imp, IMP); await imp.waitForTimeout(1500);
  const asked = await until(imp, (st) => st.mandates.some((m) => m.broker === brkOrg.id && m.state === "requested"));
  ok(asked.mandates.some((m) => m.broker === brkOrg.id && m.state === "requested"), "the importer appoints the brokerage: it waits for the broker's answer");
  // the brokerage accepts it in its requests
  await brk.goto(`${B}/broker/requests/`); await brk.waitForTimeout(1500);
  await brk.getByRole("button", { name: T(/^Accept$/) }).first().click(); await brk.waitForTimeout(1200);
  const appointed = await until(imp, (st) => st.mandates.some((m) => m.broker === brkOrg.id && m.state === "active"));
  ok(appointed.mandates.some((m) => m.broker === brkOrg.id && m.state === "active"), "the brokerage accepts: the appointment is in force");

  // ---- the importer opens a file: a supplier in China who isn't on Sila, LED panels by sea to its post
  await imp.goto(`${B}/trade/new/`); await imp.waitForTimeout(1500);
  await imp.getByRole("button", { name: T(/A new supplier/) }).click();
  await imp.fill("#new-name", "Ningbo Brightway Lighting Co., Ltd."); await imp.fill("#new-email", "export@brightway.example"); await imp.selectOption("#new-country", "CN");
  await imp.getByRole("button", { name: T(/^Continue/) }).click(); await imp.waitForTimeout(400);
  await pickGoods(imp, ["9405420039"]); // LED luminaires
  await imp.getByRole("button", { name: T(/^Continue/) }).click(); await imp.waitForTimeout(400);
  await imp.getByRole("button", { name: T(/^Sea$/) }).click();
  await imp.getByRole("button", { name: T(/^CFR/) }).click();
  await imp.getByRole("button", { name: T(/^Open account/) }).click();
  await imp.getByRole("button", { name: T(/^Paper bill of lading/) }).click();
  await imp.getByRole("button", { name: T(/^Continue/) }).click(); await imp.waitForTimeout(400);
  await imp.selectOption("#post", "spb");
  // (a day in Russia, as Sila counts them, from the run's start: a run across midnight keeps its dates together)
  const T0 = Date.now(), day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(T0 + n * 864e5));
  await imp.getByRole("button", { name: T(/^Continue/) }).click(); await imp.waitForTimeout(400);
  await imp.screenshot({ path: `${OUT}/empty-3-new.png`, fullPage: true });
  await imp.getByRole("button", { name: T(/^Open the file/) }).click();
  // a broker not yet appointed is signed for as the file opens; one appointed already takes it unsigned (the owner, 7 November)
  if (await imp.getByLabel(T("Review and sign")).waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) await signHere(imp, IMP, /^Sign appointment/);
  await imp.waitForURL(/trade\/shipment/, { timeout: 15000 }); await imp.waitForTimeout(1500);
  const fileId = new URL(imp.url()).searchParams.get("id");
  // the broker takes the shipment on from its requests: each shipment is its to accept or decline
  { const asked = await until(brk, (st) => (st.asked ?? []).some((x) => x.id === fileId));
    ok((asked?.asked ?? []).some((x) => x.id === fileId && x.askedAt), "the broker is asked to take the shipment on");
    await brk.goto(`${B}/broker/requests/`); await brk.waitForTimeout(1500);
    await onPages(brk, fileId);
    await brk.locator("li").filter({ hasText: T(fileId)}).getByRole("button", { name: T(/^Accept$/) }).click(); await brk.waitForTimeout(1200);
    ok(!!(await until(brk, (st) => st.shipments.some((x) => x.id === fileId && x.broker)))?.shipments.some((x) => x.id === fileId && x.broker), "the broker accepts it: the file is theirs"); }
  // it ships and arrives today, so the whole file can be walked through in one run
  await setDates(imp, day(0), day(0));
  ok(/^SF-\d{2}-\d{5}$/.test(fileId ?? ""), `the file is opened under the server's number (${fileId})`);
  const opened = await until(imp, (st) => st.shipments.some((x) => x.id === fileId) && st.requests.some((r) => r.shipment === fileId));
  const sup = Object.values(opened.orgs).find((o) => (o.name.en.startsWith("Ningbo Brightway") || (o.name.ru ?? "").startsWith("Ningbo Brightway")));
  const req = opened.requests.find((r) => r.shipment === fileId && r.to === sup?.id);
  ok(!!sup?.kyb && Object.values(sup.kyb.checks).every((c) => c.state === "missing"), "the supplier is in Sila, its verification still to make");
  ok(!!req?.token, "the supplier gets its request link");
  await imp.screenshot({ path: `${OUT}/empty-4-file.png`, fullPage: true });

  // ---- the supplier sends its documents from its link, signed with its name: nothing it hasn't stated
  // (signing on a link asks the code Sila e-mails the company, read from the link's own state)
  const sp = await page(); sp.link = req.token;
  const open = async (name) => {
    await sp.goto(`${B}/request/?t=${req.token}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
    const row = sp.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
    if (!(await row.count())) return false;
    await row.first().click(); await sp.waitForTimeout(500);
    await sp.locator("input[type=file]").first().setInputFiles(file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await sp.waitForTimeout(1500);
    return true;
  };
  const send = async (what) => {
    // (the seller's bank, where the document asks it: the commercial invoice on open account, asksBank)
    for (const [id, v] of [["#e-payBank", "Bank of Ningbo"], ["#e-payBic", "BKNBCN2N"], ["#e-payAccount", "7182 5560 3301 4497"]])
      if (await sp.locator(id).count() && !(await sp.locator(id).inputValue())) await sp.fill(id, v);
    const b = sp.getByRole("button", { name: T(/Sign and send into the file/) });
    if (await b.isDisabled()) { ok(false, `${what}: can't be signed: ${(await sp.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`); return; }
    await b.click(); await sp.waitForTimeout(400);
    await signHere(sp, "Wang Lei", /Sign and send/); await sp.waitForTimeout(1500);
  };
  // the deal first (TRADE-FLOWS S3): its proforma invoice, with the bank it is paid through; the rest follows it
  ok(await open("Proforma invoice"), "the supplier's link asks for its proforma invoice first");
  await sp.fill("#e-number", "BW-PI-26-0117"); await sp.fill("#e-date", day(-3)); await sp.selectOption("#e-currency", "RUB");
  await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039");
  await sp.fill("#l0-qty", "2400"); await sp.fill("#l0-unitPrice", "784");
  if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN").catch(() => sp.fill("#l0-origin", "CN"));
  if (await sp.locator("#e-payBank").count()) { await sp.fill("#e-payBank", "Bank of Ningbo"); await sp.fill("#e-payBic", "BKNBCN2N"); await sp.fill("#e-payAccount", "7182 5560 3301 4497"); }
  await send("the proforma invoice");
  // (the supplier is at work on its link when its shipping documents are asked: the importer isn't told the request
  // "hasn't been opened yet". The link page sent only its first opening: the audit of 15 November, D606)
  { await imp.goto(`${B}/trade/shipment/?id=${fileId}`); await imp.waitForTimeout(1800); const lead = await main(imp);
    ok(!T(/hasn't been opened yet/).test(lead), `the importer's file doesn't call the request unopened while the supplier works on its link (${(lead.match(T(/Sila e-mailed[^.]*\./)) ?? ["no line"])[0]})`); }
  ok(await open("Commercial invoice"), "then its link asks for the commercial invoice");
  await sp.fill("#e-number", "BW-INV-26-0117"); await sp.fill("#e-date", day(0)); await sp.selectOption("#e-currency", "RUB");
  if (await sp.locator("#e-incoterm").count()) { await sp.selectOption("#e-incoterm-rule", "CFR"); await sp.fill("#e-incoterm", "Saint Petersburg"); }
  await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); if (await sp.locator("#l0-hs").count()) await sp.fill("#l0-hs", "9405420039");
  await sp.fill("#l0-qty", "2400"); await sp.fill("#l0-unitPrice", "784");
  if (await sp.locator("#l0-origin").count()) await sp.locator("#l0-origin").selectOption("CN").catch(() => sp.fill("#l0-origin", "CN"));
  // (the invoice certifies the goods' origin: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
  await certifyOrigin(sp);
  await send("the invoice");
  ok(await open("Packing list"), "then the packing list");
  await sp.fill("#e-number", "BW-PL-26-0117"); await sp.fill("#e-date", day(0));
  await sp.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); await sp.fill("#l0-packages", "240"); await sp.fill("#l0-netKg", "6240"); await sp.fill("#l0-grossKg", "6860");
  await send("the packing list");
  // (no certificate of origin: goods from China need none, the invoice stating their origin, ТК ЕАЭС ст. 29, Решение
  // Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  ok(!(await open("Certificate of origin")), "and no certificate of origin: the invoice states the goods' origin");
  await sp.screenshot({ path: `${OUT}/empty-5-supplier.png`, fullPage: true });
  const sent = await until(imp, (st) => ["BW-INV-26-0117", "BW-PL-26-0117"].every((n) => Object.values(st.docs).some((d) => d.number === n)));
  const inv = Object.values(sent.docs).find((d) => d.number === "BW-INV-26-0117");
  ok(inv?.lines?.length === 1 && inv.lines[0].value === 1881600 && inv.total === 1881600 && /^[0-9a-f]{64}$/.test(inv.file?.sha256 ?? ""), `the importer has the invoice as stated (${inv?.lines?.length} line, ${inv?.total}), with its file`);
  ok(Object.values(sent.docs).some((d) => d.number === "BW-PL-26-0117"), "and the packing list");

  // ---- the supplier writes to the importer from its link; the importer reads it on the file and answers
  sp.link = req.token;
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${req.token}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  await sp.locator("textarea").first().fill("Booked on MSC AURORA, loading today. Telex release as agreed.");
  await sp.getByRole("button", { name: T("Send", { exact: true }), exact: true }).first().click(); await sp.waitForTimeout(1200);
  const heard = await until(imp, (st) => st.messages.some((m) => /MSC AURORA/.test(m.text.en)));
  ok(heard.messages.some((m) => /MSC AURORA/.test(m.text.en) && m.from === sup.id && m.to === heard.shipments.find((x) => x.id === fileId)?.importer), "the supplier's message from its link reaches the importer");
  await imp.goto(`${B}/trade/messages/?file=${fileId}&with=${sup.id}`); await imp.waitForTimeout(1800);
  ok(/Booked on MSC AURORA/.test(await main(imp)), "it shows in the shipment's messages with the supplier");
  const box = imp.locator("main textarea").first();
  if (await box.count()) {
    await box.fill("Thank you. Please send the test reports for our EAEU declaration of conformity as soon as they are issued.");
    await imp.getByRole("button", { name: T("Send", { exact: true }), exact: true }).first().click(); await imp.waitForTimeout(1200);
  }
  const answered = await until(sp, (st) => st.messages.some((m) => /test reports for our EAEU declaration of conformity as soon/.test(m.text.en)));
  ok(answered.messages.some((m) => /test reports for our EAEU declaration of conformity as soon/.test(m.text.en) && m.to === sup.id), "the importer answers on the file, and the supplier reads it on its link");

  // ---- the bill of lading: the paper bill the line gave the supplier, naming the agent at the arrival port
  ok(await open("Bill of lading"), "the supplier uploads the bill of lading");
  await sp.fill("#e-number", "MEDUNB264417"); await sp.fill("#e-date", day(0));
  await sp.fill("#e-vessel", "MSC AURORA"); await sp.fill("#e-voyage", "FA642W");
  await pickPort(sp, "Ningbo"); await sp.selectOption("#e-pod", "spb");
  await sp.fill("#e-container", "MSKU1234565"); await sp.fill("#e-packages", "240"); await sp.fill("#e-grossKg", "6860");
  await sp.locator("#e-consignee").selectOption({ label: "ООО «Балтика Фудс Трейдинг»" });
  // the bill's own form asks the containers; the sailing asks them only when it doesn't
  if (await sp.locator("#sail-containers").count() && !(await sp.locator("#sail-containers").inputValue())) await sp.fill("#sail-containers", "MSKU1234565");
  await sp.selectOption("#sail-agent", "__new");
  await sp.fill("#sail-agent-name", "Saint Petersburg Maritime Agency"); await sp.fill("#sail-agent-email", "do@spbmaritime.example");
  await send("the bill of lading");
  await sp.screenshot({ path: `${OUT}/empty-6-supplier-done.png`, fullPage: true });

  // ---- the importer's papers are its account's: the file lists none of them
  {
    await imp.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await imp.waitForTimeout(1800);
    const listed = [];
    for (const name of ["State registration", "Authority to sign"]) if (await imp.locator("main li").filter({ hasText: T(name)}).count()) listed.push(name);
    ok(listed.length === 0, `the file asks for none of the company's papers ${listed.join(", ")}`);
  }
  // the goods' conformity to the EAEU's technical regulations is the importer's document, in the unified register, before
  // the declaration (ТК ЕАЭС ст. 108; the declaration or certificate of conformity): on the file's list, the importer's
  {
    const st = await until(imp, (x) => x.shipments.some((y) => y.id === fileId && y.checklist.some((i) => ["DOCONF", "COC"].includes(i.type)))), s = st.shipments.find((x) => x.id === fileId);
    const conf = s?.checklist.find((i) => ["DOCONF", "COC"].includes(i.type));
    ok(!!conf && conf.owner === s.importer && conf.due === "before_declaration", `the file lists the EAEU conformity document, the importer's, before the declaration (${conf ? `${conf.type} ${conf.owner} ${conf.due}` : s?.checklist.map((i) => i.type).join(", ")})`);
  }

  // ---- the original bills of lading: the supplier sends them by courier and the importer records them received; a paper
  // bill's delivery order is issued against one handed in (КТМ РФ ст. 148, 158; the owner, 21 December 2026, audit R2-70)
  await sp.goto("about:blank"); await sp.goto(`${B}/request/?t=${req.token}`); await sp.waitForTimeout(1800); await acceptOrder(sp);
  if (await sp.locator("#orig-courier").count()) {
    await sp.fill("#orig-courier", "DHL Express"); await sp.fill("#orig-ref", "DHL-1726052611");
    await sp.locator("#originals").getByRole("button", { name: T(/^Record sending them$/) }).click(); await sp.waitForTimeout(1200);
  } else ok(false, `the supplier has no originals to send: ${(await sp.locator("#originals").innerText().catch(() => "no card"))}`);
  await until(imp, (x) => !!x.shipments.find((s) => s.id === fileId)?.originalsSent);
  await imp.goto("about:blank"); await imp.goto(`${B}/trade/shipment/?id=${fileId}`); await imp.waitForTimeout(1800);
  { const b = imp.getByRole("button", { name: T(/^Record the originals received$/) });
    ok(await b.count() > 0, "the importer records the original bills received");
    if (await b.count()) { await b.first().click(); await imp.waitForTimeout(400); await imp.getByRole("dialog").getByRole("button", { name: T(/^Record them received$/) }).click(); await imp.waitForTimeout(1200); } }
  ok(!!(await until(imp, (x) => !!x.shipments.find((s) => s.id === fileId)?.originals?.receivedAt)), "the original bills of lading are in the importer's hands");

  // ---- the agent at the arrival port, from its link: the delivery order
  const withAgent = await until(imp, (st) => st.requests.some((r) => r.shipment === fileId && [st.orgs[r.to]?.name.en, st.orgs[r.to]?.name.ru].includes("Saint Petersburg Maritime Agency")));
  const agentReq = withAgent.requests.find((r) => r.shipment === fileId && [withAgent.orgs[r.to]?.name.en, withAgent.orgs[r.to]?.name.ru].includes("Saint Petersburg Maritime Agency"));
  ok(!!agentReq?.token, "the agent the bill of lading named gets its own request link");
  const ag = await page(); ag.link = agentReq?.token;
  for (const [name, number] of [["Delivery order", "SMA-DO-26-3391"]]) {
    await ag.goto("about:blank"); await ag.goto(`${B}/request/?t=${agentReq?.token}`); await ag.waitForTimeout(1800);
    const row = ag.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
    if (!(await row.count())) { ok(false, `the agent's link has no ${name.toLowerCase()} to upload`); continue; }
    await row.first().click(); await ag.waitForTimeout(500);
    await ag.locator("input[type=file]").first().setInputFiles(file(`${name.replace(/\W+/g, "-")}.pdf`, name)); await ag.waitForTimeout(1500);
    await ag.fill("#e-number", number);
    const b = ag.getByRole("button", { name: T(/Sign and send into the file/) });
    if (await b.isDisabled()) { ok(false, `${name}: can't be signed: ${(await ag.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`); continue; }
    await b.click(); await ag.waitForTimeout(400);
    await signHere(ag, "Filipp Shamshin", /Sign and send/); await ag.waitForTimeout(1500);
    ok(true, `the agent sends the ${name.toLowerCase()}`);
  }

  // ---- what came in reaches the importer first: it sends each document on to the parties that use it (docs/adr/0014)
  const release = async () => {
    await imp.goto("about:blank"); await imp.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await imp.waitForTimeout(1800);
    const open = imp.getByRole("button", { name: T(/^Send documents$/) }).first();
    if (!(await open.count())) return;
    await open.click(); await imp.getByRole("dialog").waitFor(); await imp.waitForTimeout(1200);
    // nothing left to send (sharing with customs sent what it uses): the dialog says so and closes
    const next = imp.getByRole("dialog").getByRole("button", { name: T(/^Send$/) });
    if (await next.isDisabled()) { await imp.getByRole("dialog").getByRole("button", { name: T(/^Cancel$/) }).click(); return; }
    await next.click(); await imp.waitForTimeout(1500);
  };
  const held = (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter((i) => i.held).length ?? 0;
  // (the broker appointed on the file has them as they come in: the owner, 21 December 2026; audit R2-43)
  await release();
  ok(held(await until(brk, (st) => held(st) === 0)) === 0, "the broker has the supplier's documents as they come in");

  // ---- the importer uploads the foreign trade contract the declaration is made from (ТК ЕАЭС ст. 108 п. 1 пп. 1), and the
  // EAEU conformity document it holds as the applicant
  {
    const st = await until(imp, () => true), s = st.shipments.find((x) => x.id === fileId);
    const dayAgo = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    for (const it of (s?.checklist ?? []).filter((i) => ["CONTRACT", "DOCONF", "COC"].includes(i.type) && i.owner === s.importer && i.state === "to_submit")) {
      await imp.goto("about:blank"); await imp.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await imp.waitForTimeout(1800);
      const up = imp.locator("li").filter({ hasText: T(it.label.en)}).getByRole("button", { name: T(/^(Submit|Upload)$/) });
      if (!(await up.count())) { ok(false, `the importer has no ${it.label.en.toLowerCase()} to upload`); continue; }
      await up.first().click(); await imp.waitForTimeout(500);
      await imp.locator("input[type=file]").first().setInputFiles(file(`${it.type.toLowerCase()}-${fileId}.pdf`, it.label.en)); await imp.waitForTimeout(1500);
      const number = { CONTRACT: `BF-${fileId}`, COC: "ЕАЭС RU С-CN.АД07.В.04417/26", DOCONF: "ЕАЭС N RU Д-CN.РА01.В.12877/26" }[it.type];
      for (const [sel, v] of [["#e-number", number], ["#e-date", dayAgo(-20)], ["#e-validUntil", dayAgo(700)], ["#e-issuingBody", it.type === "CONTRACT" ? "" : "Accredited certification body RA.RU.11АД07"]])
        if (v && await imp.locator(sel).count() && !(await imp.locator(sel).inputValue())) await imp.fill(sel, v);
      if (await imp.locator("#e-basis").count() && !(await imp.locator("#e-basis").inputValue())) await imp.selectOption("#e-basis", "own").catch(() => {});
      const b = imp.getByRole("button", { name: T(/Sign and (send into the file|add)/) });
      if (await b.isDisabled()) { ok(false, `${it.label.en}: can't be signed: ${(await imp.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`); continue; }
      await b.click(); await imp.waitForTimeout(400);
      await signHere(imp, IMP); await imp.waitForTimeout(1500);
      ok(true, `the importer uploads its ${it.label.en.toLowerCase()}, signed`);
    }
  }

  // ---- the importer shares the file with customs; the head of the post sees it before the goods are cleared
  await imp.goto(`${B}/trade/shipment/?id=${fileId}#customs`); await imp.waitForTimeout(1800);
  // the appointment shares the importer's files with customs; otherwise it shares this one here
  const share = imp.getByRole("switch", { name: T(/^Customs sees this file/) }).first();
  // one step: the documents in now that customs uses go with it
  let sharedHere = false;
  if (await share.count() && (await share.getAttribute("aria-checked")) !== "true") { await share.click(); await imp.waitForTimeout(2300); sharedHere = true; }
  ok((await share.getAttribute("aria-checked")) === "true", "the file is shared with customs, with the importer's consent");
  if (!sharedHere) await release([/^Customs/]);
  await head.goto(`${B}/customs/pack/?id=${fileId}`); await head.waitForTimeout(2200);
  const pack = await main(head);
  ok(/LED panel lights|Светильники|Светодиодные панели/.test(pack) && T(/ООО «Балтика Фудс Трейдинг»/).test(pack) && T(/Ningbo Brightway/).test(pack), "customs at the post sees the shared file, its parties and its goods");
  await head.goto(`${B}/customs/pack/?id=${fileId}#documents`); await head.waitForTimeout(1500);
  ok(T(/BW-INV-26-0117/).test(await main(head)), "and the documents the importer released to it");
  await head.screenshot({ path: `${OUT}/empty-8-customs.png`, fullPage: true });

  // ---- every document in and checked: the broker prepares the declaration sheet and approves it, signed
  // everything the declaration is made from
  const before = (i) => i.type !== "COC";
  const ready = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.checklist.filter(before).every((i) => i.state === "checked"), 20000);
  const rs = ready.shipments.find((x) => x.id === fileId);
  ok(rs?.checklist.filter(before).every((i) => i.state === "checked"), `every document the declaration is made from is in and checked (${rs?.checklist.filter((i) => before(i) && i.state !== "checked").map((i) => `${i.type} ${i.state}`).join(", ") || "all"})`);
  await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
  // (an authorised signatory approves and signs the sheet as Sila fills it in: nothing to prepare; the owner, 2 November)
  { const send = brk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) }); if (await send.count()) { await send.click(); await brk.waitForTimeout(1500); } }
  // a flag on the file (a sender not yet verified, say) is shown first; the broker goes ahead past it
  { const anyway = brk.getByRole("button", { name: T(/Prepare it anyway|Send it anyway/) }); if (await anyway.count()) { await anyway.click(); await brk.waitForTimeout(1500); } }
  await brk.getByRole("button", { name: T(/Approve and sign/) }).click();
  await signHere(brk, BRK, /Approve declaration/); await brk.waitForTimeout(1500);
  const approved = await until(brk, (st) => st.shipments.find((x) => x.id === fileId)?.declaration.state === "approved");
  ok(approved.shipments.find((x) => x.id === fileId)?.declaration.state === "approved", "the authorised signatory approves the declaration sheet, signed, ready to file in the customs system: Sila's last step");
  await brk.screenshot({ path: `${OUT}/empty-7-declaration.png`, fullPage: true });
  // the filing package to attach in the customs system: Sila's own PDF, made from the documents' files, kept and verifiable
  await brk.goto(`${B}/broker/package/?id=${fileId}`); await brk.waitForTimeout(1800);
  const [dl] = await Promise.all([brk.waitForEvent("download", { timeout: 60000 }).catch(() => null), brk.getByRole("button", { name: T(/Save as PDF/) }).click()]);
  const pkg = dl ? fs.readFileSync(await dl.path()) : Buffer.alloc(0);
  const pkgSha = require("crypto").createHash("sha256").update(pkg).digest("hex");
  const pkgSeen = await (await brk.request.get(`${B}/api/verify?q=${pkgSha}`)).json().catch(() => ({}));
  ok(pkg.subarray(0, 5).toString() === "%PDF-" && pkgSeen.by === "package" && /^SCR-/.test(pkgSeen.package?.report ?? ""), `the broker saves the filing package as Sila's PDF, verifiable by its SHA-256 (${pkgSeen.package?.report}, ${pkgSeen.package?.pages} pages)`);

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  if (process.env.SHOTS) await require("./shots.cjs").done();
  await browser.close();
})().catch((e) => { console.log(out.join("\n")); console.log("ERROR " + e.message); process.exit(1); });
