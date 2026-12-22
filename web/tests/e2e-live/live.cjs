// Live mode against a running app server (server/ with WEB_ROOT=web/out-live and TEST_ROUTES=true): real sign-in,
// the server's state, uploads, a supplier on its link, live updates between the two, registration with e-mail
// confirmation, and the account page. BASE=http://localhost:8080 node tests/e2e-live/live.cjs
const { T, K, figuresOf } = require("./ru.cjs");
const fs = require("fs"); const path = require("path"); const { execFileSync } = require("child_process"); const { chromium } = require("playwright");
// signing in and signing are Keycloak's pages (docs/adr/0015)
const { acceptOrder, keycloak, signHere, signIn, enrol, onPages } = require("./lib.cjs");
// with a chain (ANCHOR_TEST_RPC: the node the server anchors to), the verify steps also prove the anchor
const RPC = process.env.ANCHOR_TEST_RPC;
// (the test chain's contract, pinned in the build as Sila's and given to the open verifier: QA SEC-22)
const PIN = process.env.NEXT_PUBLIC_SILA_ANCHORS;
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", OUT = path.resolve(__dirname, "out");
const PDF = Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");
/** A photo of a page, in miniature (PNG, one shade of grey): what a phone sends for a paper document, page by page. */
const photo = (shade) => {
  const zlib = require("zlib"), w = 120, h = 160, row = Buffer.alloc(1 + w * 3, shade); row[0] = 0;
  const chunk = (type, data) => { const t = Buffer.from(type, "latin1"), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.concat(Array(h).fill(row)))), chunk("IEND", Buffer.alloc(0))]);
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  fs.writeFileSync(path.join(OUT, "coc.pdf"), PDF); fs.writeFileSync(path.join(OUT, "pl.pdf"), Buffer.concat([PDF, Buffer.from("% pl\n")]));
  const browser = await chromium.launch();
  const page = async () => { const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript(() => localStorage.setItem("lang", "ru")); return p; };
  const main = (p) => p.locator("main").innerText();
  /** poll the server's state as this page's user until a condition holds */
  const until = async (p, f, ms = 12000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = (await (await p.request.get(`${B}/api/state`, { headers: p.link ? { "x-sila-link": p.link } : {} })).json()).state; if (f(last)) return last; await p.waitForTimeout(400); } return last; };

  // ---- the importer signs in and sees its own files only
  const imp = await page();
  await imp.goto(`${B}/login/`);
  ok(await imp.locator("#kc-form-login").waitFor({ timeout: 20000 }).then(() => /\/realms\/sila(_\w+)?\//.test(imp.url()), () => false), "Sila's sign-in is Keycloak's page");
  await keycloak(imp, "e.sokolova@gorizont-trade.ru", PW);
  await imp.waitForURL(/\/trade\/$/, { timeout: 20000 }); await imp.waitForTimeout(1200);
  let t = await main(imp);
  const mine = (await (await imp.request.get(`${B}/api/state`)).json()).state.shipments.map((x) => x.id).sort();
  ok(JSON.stringify(mine) === JSON.stringify(["SF-26-0361", "SF-26-0377", "SF-26-0412", "SF-26-0418", "SF-26-0421"]) && T(/Gorizont/).test(await imp.locator("body").innerText()), `the importer signs in and gets its own files only (${mine.join(", ")})`);
  await imp.screenshot({ path: `${OUT}/1-importer.png`, fullPage: true });

  // ---- the lamps come in on the EAEU certificate of conformity, presented with the declaration (Решение Совета ЕЭК № 130,
  // приложение 1; 184-ФЗ, ст. 29): the importer, its applicant, is asked for it before the declaration
  await imp.goto(`${B}/trade/shipment/?id=SF-26-0412#documents`); await imp.waitForTimeout(1500);
  ok(await imp.locator("main li").filter({ hasText: T("Certificate of conformity") }).count() > 0, "the certificate of conformity is asked for: customs releases the lamps on it, with the declaration");
  // ---- it adds its own document, the cargo insurance it took out (it insures under CFR): a real file, its details
  // stated, signed
  await imp.getByRole("button", { name: T(/^Add$/) }).first().click(); await imp.waitForTimeout(400);
  await imp.getByRole("dialog").getByRole("button", { name: T(/Insurance certificate/) }).click(); await imp.waitForTimeout(400);
  ok(!(await imp.getByRole("button", { name: T(/Use an example document/) }).count()), "no example documents in live mode");
  await imp.locator("input[type=file]").first().setInputFiles(path.join(OUT, "coc.pdf")); await imp.waitForTimeout(1500);
  ok(await imp.locator("#e-number").isVisible(), "after the upload, the document's details are asked for");
  const sign = imp.getByRole("button", { name: T(/Sign and add to the file/) });
  ok(await sign.isDisabled(), "it can't be signed without the document's number");
  await imp.fill("#e-number", "GIG-MC-2026-0091"); await imp.fill("#e-issuingBody", "Neva Marine Insurance");
  await sign.click(); await imp.waitForTimeout(400);
  const proofAsked = await imp.getByLabel(T("Review and sign")).getByText(T(/^Sign in again$/)).waitFor({ timeout: 10000 }).then(() => true, () => false);
  ok(proofAsked, "signing asks the signer to sign in again, for this statement");
  await signHere(imp, PW, /Sign and add/);
  const st1 = await until(imp, (st) => Object.values(st.docs).some((d) => d.number === "GIG-MC-2026-0091"));
  const coc = Object.values(st1.docs).find((d) => d.number === "GIG-MC-2026-0091");
  ok(!!coc && /^[0-9a-f]{64}$/.test(coc.fingerprint) && coc.file?.sha256 === coc.fingerprint, `the insurance certificate is on the server, fingerprinted by its bytes (${coc?.fingerprint?.slice(0, 12)})`);
  ok(coc?.issuingBody?.en === "Neva Marine Insurance", "with the details the sender stated");
  const inCount = (txt) => figuresOf("{n} of {length} in", txt)?.[0] ?? -1;
  await imp.waitForTimeout(800);
  const before = inCount(await main(imp));

  // ---- the supplier has its account on Sila: its link signs it in and opens the file there, in another browser
  const sup = await page();
  await sup.goto(`${B}/request/?t=t-0412`); await sup.waitForTimeout(1800); await acceptOrder(sup);
  ok(T(/Open it in your Sila account/).test(await main(sup)) && T(/SF-26-0412/).test(await main(sup)), "the supplier's link: open it in its account, where the link opens the file");
  await sup.getByRole("link", { name: T("Sign in") }).click();
  await keycloak(sup, "chen.wei@everbright-light.cn", PW);
  await sup.waitForURL(/\/trade\/shipment\//, { timeout: 20000 }).catch(() => {}); await sup.waitForTimeout(1800); await acceptOrder(sup);
  t = await main(sup);
  // (its packing list: the lamps from China need no certificate of origin, the invoice stating their origin, ТК ЕАЭС
  // ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
  ok(T(/SF-26-0412/).test(t) && T(/Packing list/).test(t) && !T(/Certificate of origin/).test(t), "signed in, the supplier sees what it is asked for on the file, in its account");
  const row = sup.locator("li").filter({ hasText: T("Packing list") }).getByRole("button", { name: T("Upload") });
  await ((await row.count()) ? row.first() : sup.getByRole("button", { name: T("Upload") }).first()).click(); await sup.waitForTimeout(500);
  // a PDF that runs a script on opening isn't taken, and the sender is told why and what to do about it
  fs.writeFileSync(path.join(OUT, "pl-script.pdf"), Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n"));
  await sup.locator("input[type=file]").first().setInputFiles(path.join(OUT, "pl-script.pdf")); await sup.waitForTimeout(1500);
  t = await sup.locator("body").innerText();
  ok(T(/carries what Sila doesn.t take/).test(t) && T(/print to PDF/).test(t), `a PDF that runs a script is refused, the sender told why and to save it as a plain PDF (${t.match(T(/[^\n]*(couldn.t be uploaded|doesn.t take)[^\n]*/))?.[0] ?? "no reason shown"})`);
  await sup.locator("input[type=file]").first().setInputFiles(path.join(OUT, "pl.pdf")); await sup.waitForTimeout(1500);
  await sup.fill("#e-number", "NB-PL-2026-0091");
  // the packing list lists the file's three lines, each with its packages and weights
  for (const [i, [desc, pk, net, gross]] of [["LED panel lights 600x600 mm, 40 W", "240", "6240", "6860"], ["LED bulbs E27, 12 W", "150", "1980", "2340"], ["Aluminium fittings and drivers", "60", "1520", "1700"]].entries()) {
    if (i > 0) await sup.getByRole("button", { name: T("Add a line") }).click();
    await sup.fill(`#l${i}-desc`, desc); await sup.fill(`#l${i}-packages`, pk); await sup.fill(`#l${i}-netKg`, net); await sup.fill(`#l${i}-grossKg`, gross);
  }
  const signPl = sup.getByRole("button", { name: T(/Sign and send into the file/) });
  if (await signPl.isDisabled()) throw new Error(`the packing list can't be signed: ${(await sup.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`);
  await signPl.click(); await sup.waitForTimeout(400);
  await signHere(sup, PW, /Sign and send/);
  await sup.waitForTimeout(3500);
  await sup.screenshot({ path: `${OUT}/2-supplier.png`, fullPage: true });

  // ---- and the commercial invoice, line by line: nothing is signed with a line missing its code, quantity or value
  await sup.goto(`${B}/request/?t=t-0412`); await sup.waitForURL(/\/trade\/shipment\//, { timeout: 15000 }).catch(() => {}); await sup.waitForTimeout(1800); await acceptOrder(sup);
  const invRow = sup.locator("li").filter({ hasText: T("Commercial invoice") }).getByRole("button", { name: T(/^(Upload|Send a correction)$/) });
  ok(await invRow.count() > 0, "the supplier's link asks for the commercial invoice");
  await invRow.first().click(); await sup.waitForTimeout(500);
  fs.writeFileSync(path.join(OUT, "inv.pdf"), Buffer.concat([PDF, Buffer.from("% inv\n")]));
  await sup.locator("input[type=file]").first().setInputFiles(path.join(OUT, "inv.pdf")); await sup.waitForTimeout(1500);
  ok(await sup.locator("#l0-desc").isVisible(), "the invoice asks for its goods lines");
  await sup.fill("#e-number", "NB-INV-26-0091"); await sup.selectOption("#e-currency", "RUB");
  await sup.fill("#l0-desc", "LED panel lights 600x600 mm, 40 W"); if (await sup.locator("#l0-hs").count()) await sup.fill("#l0-hs", "9405420039"); await sup.fill("#l0-qty", "2400"); await sup.fill("#l0-unitPrice", "784"); await sup.selectOption("#l0-origin", "CN");
  const lines = await sup.locator("[id^=l][id$=-desc]").count();
  await sup.getByRole("button", { name: T("Add a line") }).click();
  const signInv = sup.getByRole("button", { name: T(/Sign and send into the file/) });
  ok(await signInv.isDisabled() && T(/Line \d+: a description/).test(await sup.locator("[role=dialog]").innerText()), "an empty line holds the signature, and says why");
  await sup.fill(`#l${lines}-desc`, "LED driver units"); if (await sup.locator(`#l${lines}-hs`).count()) await sup.fill(`#l${lines}-hs`, "8504409100");
  await sup.fill(`#l${lines}-qty`, "400"); await sup.fill(`#l${lines}-unitPrice`, "260");
  // (a line without its origin: a certificate of origin is then needed; each line giving it, which the signature
  // certifies, none: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
  await sup.selectOption(`#l${lines}-origin`, "");
  { const said = await sup.locator("[role=dialog]").innerText();
    ok(T(/Needed, unless every line above gives its origin/).test(said) && T(/Required unless you send a certificate of origin/).test(said), "a line without its origin: the form says a certificate of origin is then needed"); }
  await sup.selectOption(`#l${lines}-origin`, "CN");
  ok(T(/Not needed: every line gives its origin, and your signature certifies it/).test(await sup.locator("[role=dialog]").innerText()), "every line giving its origin, the form says no certificate of origin is needed");
  await sup.locator(`#l${lines}-origin`).scrollIntoViewIfNeeded(); await sup.screenshot({ path: `${OUT}/2b-invoice-origin-stated.png` });
  ok(await sup.locator(`#l${lines}-value`).inputValue() === "104000", "the value follows quantity × price");
  ok(await signInv.isEnabled(), "a complete invoice can be signed");
  await signInv.click(); await sup.waitForTimeout(400);
  await signHere(sup, PW, /Sign and send/);
  const st3 = await until(imp, (st) => Object.values(st.docs).some((d) => d.number === "NB-INV-26-0091"));
  const inv = Object.values(st3.docs).find((d) => d.number === "NB-INV-26-0091");
  // (a line in the file's goods takes the file's code from the tariff; a code is asked only beyond them)
  const added = inv?.lines?.find((l) => l.desc?.en === "LED driver units");
  ok(inv?.lines?.length === lines + 1 && added?.value === 104000 && added?.qty === 400 && !inv.lines.some((l) => l.estimate), `the invoice's lines are the ones stated (${inv?.lines?.length} lines, total ${inv?.total})`);
  ok(inv?.total === inv?.lines?.reduce((n, l) => n + l.value, 0), "its total is the sum of its lines");
  ok(/^DOC-[0-9A-Z]{16}$/.test(inv?.id ?? ""), `the server's rules name it with the server's own random id (${inv?.id})`);

  // ---- the importer's open screen hears about it without reloading
  const st2 = await until(imp, (st) => Object.values(st.docs).some((d) => d.number === "NB-PL-2026-0091"));
  ok(Object.values(st2.docs).some((d) => d.number === "NB-PL-2026-0091"), "the supplier's packing list reached the importer's view of the server");
  // the importer's open file updates by itself (server-sent events), no reload
  let after = before;
  for (let i = 0; i < 30 && after <= before; i++) { await imp.waitForTimeout(400); after = inCount(await main(imp)); }
  const live = before >= 0 && after >= before + 1;
  ok(live, `the importer's open file counts it without reloading (${before} → ${after})`);

  // ---- a stranger's link and another company's file
  const other = await page();
  await other.goto(`${B}/request/?t=not-a-real-token`); await other.waitForTimeout(1500);
  ok(T(/This link is not valid/).test(await main(other)), "a made-up link opens nothing");

  // ---- a company registers, confirms its e-mail and lands in its workspace
  const reg = await page();
  await reg.goto(`${B}/register/`); await reg.waitForTimeout(800);
  await reg.getByRole("button", { name: T(/Trading company/) }).click();
  await reg.fill("#r-name", "ООО «Балтика Фудс Трейдинг»"); await reg.fill("#r-cr", "1027800123450"); await reg.fill("#r-city", "Saint Petersburg"); await reg.fill("#r-email", "info@baltikafoods.example"); await reg.fill("#r-customsCode", "7812012348"); await reg.check("#r-consent");
  await reg.fill("#r-person", "Раиса Кондратьева"); await reg.fill("#r-role", "Генеральный директор"); await reg.fill("#r-personEmail", "r.kondratieva@baltikafoods.example");
  // (both e-mail boxes are e-mail boxes: a phone shows the @ keyboard)
  ok(await reg.getAttribute("#r-email", "type") === "email" && await reg.getAttribute("#r-personEmail", "type") === "email", "the registration's e-mail boxes are e-mail boxes");
  await reg.fill("#r-pw", "harbour-lights-2026-x"); await reg.fill("#r-pw2", "harbour-lights-2026-x");
  await reg.getByRole("button", { name: T(/Register and start/) }).click(); await reg.waitForTimeout(1500);
  ok(T(/Check your e-mail/).test(await main(reg)), "registration asks to confirm the e-mail");
  // (the e-mail goes out once the registration's own work, its screening among it, is done: waited for)
  let url;
  for (let i = 0; i < 40 && !url; i++) { url = (await (await fetch(`${B}/api/test/mail?to=r.kondratieva@baltikafoods.example`)).json())?.payload?.data?.url; if (!url) await new Promise((r) => setTimeout(r, 500)); }
  ok(!!url && url.includes("/verify-email/?token="), "the confirmation e-mail carries its link");
  await reg.goto(url.replace(/^https?:\/\/[^/]+/, B));
  // (the link says the address is confirmed before the sign-in)
  ok(await reg.getByText(T("Your e-mail is confirmed")).waitFor({ timeout: 8000 }).then(() => true, () => false), "the confirmation link says the address is confirmed");
  await keycloak(reg, null, "harbour-lights-2026-x");
  await reg.waitForURL(/\/trade\/$/, { timeout: 20000 }); await reg.waitForTimeout(1200);
  ok(T(/Балтика Фудс/).test(await reg.locator("body").innerText()), "the confirmed company lands in its own workspace");
  await reg.screenshot({ path: `${OUT}/3-registered.png`, fullPage: true });

  // ---- registering's second step: its papers, the USRLE extract first, from the number it registered
  fs.writeFileSync(path.join(OUT, "cr.pdf"), Buffer.concat([PDF, Buffer.from("% cr\n")]));
  await reg.goto(`${B}/trade/`); await reg.waitForTimeout(1500);
  ok(T(/Finish registering/).test(await main(reg)), "the workspace asks for the company's papers before anything else");
  await reg.locator("main li").filter({ hasText: T("State registration") }).getByRole("button", { name: T(/^Add$/) }).click(); await reg.waitForTimeout(400);
  await reg.locator("input[type=file]").first().setInputFiles(path.join(OUT, "cr.pdf")); await reg.waitForTimeout(1500);
  ok(await reg.locator("#e-number").inputValue() === "" && await reg.locator("#e-issuingBody").inputValue() === "", "the paper's form starts empty: only what the paper states goes in");
  await reg.fill("#e-number", "1027800123450");
  // (an extract from the state register states no expiry: its form asks for none)
  if (await reg.locator("#e-validUntil").count()) await reg.fill("#e-validUntil", "2027-06-30");
  await reg.getByRole("button", { name: T(/^Sign and add$/) }).click(); await reg.waitForTimeout(400);
  await signHere(reg, "harbour-lights-2026-x", /^Sign/);
  const st4 = await until(reg, (st) => st.papers.some((p) => p.type === "CR" && st.docs[p.doc]?.file?.sha256));
  const crPaper = st4.papers.find((p) => p.type === "CR"), crSha = st4.docs[crPaper?.doc]?.file?.sha256;
  ok(!!crSha && (!crPaper.validUntil || crPaper.validUntil.startsWith("2027-06-30")), "the paper is on the server with its file (an extract from the register states no expiry)");

  // ---- the rest of its papers: its application, complete, is the reviewer's
  for (let i = 0; i < 4; i++) {
    await reg.goto(`${B}/trade/`); await reg.waitForTimeout(1200);
    const add = reg.locator("main li").getByRole("button", { name: T(/^Add$/) });
    if (!(await add.count())) break;
    await add.first().click(); await reg.waitForTimeout(400);
    fs.writeFileSync(path.join(OUT, `paper-${i}.pdf`), Buffer.concat([PDF, Buffer.from(`% paper ${i}\n`)]));
    // one paper photographed page by page, three photos chosen at once: Sila joins them into one PDF
    const pages = [0, 1, 2].map((n) => { const f = path.join(OUT, `paper-${i}-page-${n}.png`); fs.writeFileSync(f, photo(90 + n * 60)); return f; });
    await reg.locator("input[type=file]").first().setInputFiles(i === 0 ? pages : path.join(OUT, `paper-${i}.pdf`)); await reg.waitForTimeout(i === 0 ? 4000 : 1500);
    await reg.fill("#e-number", `P-${i}-412233`);
    if (await reg.locator("#e-validUntil").count()) await reg.fill("#e-validUntil", "2027-06-30");
    await reg.getByRole("button", { name: T(/^Sign and add$/) }).click(); await reg.waitForTimeout(400);
    await signHere(reg, "harbour-lights-2026-x", /^Sign/); await reg.waitForTimeout(1200);
  }

  const photographed = (await until(reg, (st) => st.papers.some((p) => p.number === "P-0-412233"))).papers.find((p) => p.number === "P-0-412233");
  const joined = photographed && (await until(reg, (st) => st.docs[photographed.doc]?.file)).docs[photographed.doc].file;
  ok(joined?.mime === "application/pdf", `a paper photographed page by page is kept as one PDF (${joined?.mime ?? "no paper"})`);

  // ---- Sila's reviewer opens it beside the company's case
  const adm = await page();
  await signIn(adm, "a.grigorieva@sila.ru", PW, /\/(admin|workspaces)\//);
  await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
  await onPages(adm, "Балтика Фудс");
  // a paper that passes Sila's checks is among the passed ones, opened on demand
  const passed = adm.locator("div").filter({ hasText: T("Балтика Фудс") }).filter({ hasText: T(/Sila's checks/) }).last().getByRole("button", { name: T(/\d+ passed/) });
  if (await passed.count()) { await passed.first().click(); await adm.waitForTimeout(300); }
  const card = adm.locator("div").filter({ hasText: T("Балтика Фудс") }).filter({ hasText: T("State registration") }).last();
  ok(await card.getByRole("button", { name: T("Open") }).count() > 0, "the case shows the uploaded paper to open");
  ok((await adm.request.get(`${B}/api/blobs/${crSha}`)).status() === 200 && (await imp.request.get(`${B}/api/blobs/${crSha}`)).status() === 404, "the reviewer can open it; another company can't");

  // ---- the directory: a shipping agent Sila adds is there for every importer to name (a bank is never added: it
  // works through the link an importer sends it)
  await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1200);
  await adm.getByRole("button", { name: T("Add a carrier or agent") }).click(); await adm.waitForTimeout(300); await adm.getByLabel(T("Sea", { exact: true }), { exact: true }).check();
  await adm.fill("#n-en", "Vesy Shipping Agency"); await adm.fill("#n-ru", "Весы Шиппинг Эйдженси"); await adm.fill("#n-email", "do@vesyagency.example");
  await adm.getByRole("button", { name: T(/^Add$/) }).click();
  const st5 = await until(reg, (st) => Object.values(st.orgs).some((o) => [o.name.en, o.name.ru].includes("Vesy Shipping Agency")));
  ok(Object.values(st5.orgs).some((o) => [o.name.en, o.name.ru].includes("Vesy Shipping Agency") && o.kind === "carrier" && o.verified === "verified"), "a shipping agent Sila adds is in every importer's directory, verified");

  // ---- Sila adds the head of a customs post, who accepts the invitation and works in customs
  await adm.goto(`${B}/admin/organisations/`); await adm.waitForTimeout(1000);
  // (by its full name: a brokerage's name or its "Customs broker" says Customs too, and has "Add a person" as well)
  await adm.getByPlaceholder(T("Search by name, e-mail or identifier")).fill("Federal Customs Service"); await adm.waitForTimeout(300);
  await adm.locator("tr").filter({ hasText: T("Customs") }).filter({ has: adm.getByRole("button", { name: T("Add a person") }) }).first().getByRole("button", { name: T("Add a person") }).click(); await adm.waitForTimeout(300);
  await adm.fill("#m-name", "Степан Гусев"); await adm.fill("#m-email", "s.gusev@customs.example"); await adm.fill("#m-title", "Начальник поста");
  await adm.selectOption("#m-post", { index: 1 });
  await adm.getByRole("button", { name: T("Add and invite") }).click(); await adm.waitForTimeout(1500);
  const invMail = await (await fetch(`${B}/api/test/mail?to=s.gusev@customs.example`)).json();
  const invUrl = invMail?.payload?.data?.url;
  ok(!!invUrl && invUrl.includes("/accept/?token="), "the new head gets an invitation by e-mail");
  const head = await page();
  await head.goto(invUrl.replace(/^https?:\/\/[^/]+/, B)); await head.waitForTimeout(1200);
  await head.fill("#password", "harbour-watch-2026-q"); await head.fill("#again", "harbour-watch-2026-q");
  await head.getByRole("button", { name: T(/^Accept$/) }).click();
  await keycloak(head, null, "harbour-watch-2026-q"); await head.waitForURL(/\/customs\//, { timeout: 20000 });
  ok(/\/customs\//.test(head.url()), "they set a password, sign in at Keycloak and land in the customs workspace");
  await adm.screenshot({ path: `${OUT}/5-admin.png`, fullPage: true });

  // ---- Sila's ledger: the certificate goes into a batch, the batch's root onto the chain, and anyone holding the file
  // proves it on the public verify page and with the open verifier, without an account
  const adminCall = (url) => adm.evaluate(async (u) => { const me = await (await fetch("/api/auth/me")).json(); const r = await fetch(u, { method: "POST", headers: { "x-sila-csrf": me.csrf } }); return { status: r.status, body: await r.json() }; }, url);
  const built = await adminCall("/api/ledger/batch");
  ok(built.status === 200 && built.body.batch?.n >= 1, `the waiting events go into batch ${built.body.batch?.n}`);
  const anchored = await adminCall("/api/ledger/anchor");
  // (the batch built is on the chain, whichever round anchored it: the server's own round may have taken it first)
  ok(RPC ? anchored.body.last >= built.body.batch?.n : anchored.status === 409, RPC ? "its root is anchored on the chain" : "anchoring is off without a chain");
  const pub = await page();
  await pub.goto(`${B}/verify/`); await pub.waitForTimeout(800);
  await pub.locator("input[type=file]").setInputFiles(path.join(OUT, "coc.pdf"));
  await pub.getByText(T("Genuine and unchanged")).waitFor({ timeout: 15000 }).catch(() => {});
  const proofLine = pub.locator("details summary");
  await proofLine.waitFor({ timeout: 15000 }).catch(() => {});
  const vt = await main(pub);
  ok(T(/Genuine and unchanged/).test(vt) && T(/GIG-MC-2026-0091/).test(vt), "the public verify page recognises the certificate from the file alone");
  // without an account, only that the ledger records it (QA SEC-14); the proof itself for whoever sees the file's history
  ok(T(/The proof itself is for the file's parties/).test(await proofLine.innerText()), `without an account, recorded and nothing more: ${await proofLine.innerText().catch(() => "")}`);
  await adm.goto(`${B}/verify/`); await adm.waitForTimeout(800);
  await adm.locator("input[type=file]").setInputFiles(path.join(OUT, "coc.pdf"));
  const fullLine = adm.locator("details summary");
  await fullLine.waitFor({ timeout: 15000 }).catch(() => {});
  ok(RPC ? T(/anchored on a public blockchain/).test(await fullLine.innerText()) : T(/Recorded in Sila's ledger, batch/).test(await fullLine.innerText()), `the proof, checked in the browser: ${await fullLine.innerText().catch(() => "")}`);
  await fullLine.click();
  const [dl] = await Promise.all([adm.waitForEvent("download"), adm.getByRole("button", { name: T("Download the proof") }).click()]);
  const proofFile = path.join(OUT, "proof.json"); await dl.saveAs(proofFile);
  let cli = "";
  try { cli = execFileSync("npm", ["run", "--silent", "verify-proof", "--", "--bundle", proofFile, "--file", path.join(OUT, "coc.pdf"), ...(RPC ? ["--rpc", RPC] : []), ...(PIN ? ["--anchor", PIN] : [])], { cwd: path.resolve(__dirname, "../../../server"), encoding: "utf8" }); }
  catch (e) { cli = `${e.stdout ?? ""}${e.message}`; }
  ok(/PASS file/.test(cli) && /PASS event/.test(cli) && /PASS batch/.test(cli) && (!RPC || /PASS anchor/.test(cli)), `the open verifier agrees, offline${RPC ? " and on the chain" : ""}`);
  await pub.screenshot({ path: `${OUT}/6-verify.png`, fullPage: true });

  // ---- the account page
  await reg.goto(`${B}/account/`); await reg.waitForTimeout(800);
  await reg.getByRole("link", { name: T(/Set it up/) }).click();
  await reg.locator("#kc-totp-settings-form, #kc-form-login").first().waitFor({ timeout: 20000 });
  if (await reg.locator("#kc-form-login").count()) await keycloak(reg, null, "harbour-lights-2026-x");
  ok(await reg.locator("#kc-totp-settings-form img, #kc-totp-secret-qr-code").first().waitFor({ timeout: 20000 }).then(() => true, () => false), "two-step sign-in opens Keycloak's page with a code to scan");
  await reg.screenshot({ path: `${OUT}/4-account-code.png`, fullPage: true });
  await enrol(reg, "harbour-lights-2026-x");
  await reg.waitForURL(/\/account\/\?done=1/, { timeout: 20000 }); await reg.waitForTimeout(1200);
  ok(T(/Saved/).test(await main(reg)) && T(/Two-step sign-in\s*On/).test(await main(reg)), "back on the account page, two-step sign-in is on");
  await reg.screenshot({ path: `${OUT}/4-account.png`, fullPage: true });

  // ---- signing out ends it
  await imp.goto(`${B}/account/`); await imp.waitForTimeout(600);
  await imp.getByRole("button", { name: T(/^Sign out$/) }).click(); await imp.waitForURL(/\/login\/|\/realms\/sila(_\w+)?\//);
  ok((await imp.request.get(`${B}/api/state`)).status() === 401, "signed out: the server answers no more");
  // and Keycloak's session ended with it: its page asks for the password again
  ok(await imp.locator("#kc-form-login #password").waitFor({ timeout: 20000 }).then(() => true, () => false), "signed out of Keycloak too: the next sign-in asks for the password");

  // ---- any account can be deleted. The only person at a shipping line is asked to close the company's account
  // instead; closing it, signed, takes everyone's access and, as they work nowhere else, their sign-in
  const line = await page();
  await signIn(line, "ebl@pearleurasia.ae", PW, /\/(trade|workspaces)\//);
  await line.goto(`${B}/account/`); await line.waitForTimeout(800);
  await line.getByRole("button", { name: T("Delete the account") }).click();
  await line.getByRole("button", { name: T("Sign in again to delete it") }).click(); await line.waitForTimeout(1200);
  ok(T(/You are the only person at .+: close the company's account instead/).test(await main(line)), "the only person at a company is asked to close the company's account first");
  await line.goto(`${B}/trade/settings/`); await line.waitForTimeout(1200);
  ok(T(/Close the company's account/).test(await main(line)), "its admin finds where to close the company's account, no file being in progress");
  await line.getByRole("button", { name: T("Close the account") }).click(); await line.waitForTimeout(400);
  await signHere(line, PW, /^Close the account$/);
  await line.waitForURL(/\/(workspaces|login)\/|\/realms\/sila(_\w+)?\//, { timeout: 20000 }).catch(() => {});
  const pearl = (await (await adm.request.get(`${B}/api/state`)).json()).state.orgs.pearl;
  ok(pearl?.removed?.reason === "Closed by the company", `the company is off Sila, closed by its admin (${JSON.stringify(pearl?.removed ?? null)})`);
  ok((await line.request.get(`${B}/api/state`)).status() === 401, "its only person is signed out: their sign-in went with their last seat");
  // a colleague deletes their own account: they sign in again, and back on the account page it goes
  const leaver = await page();
  await signIn(leaver, "d.volkov@gorizont-trade.ru", PW, /\/(trade|workspaces)\//);
  await leaver.goto(`${B}/account/`); await leaver.waitForTimeout(800);
  ok(T(/Delete your account/).test(await main(leaver)), "the account page offers deleting the account");
  await leaver.getByRole("button", { name: T("Delete the account") }).click();
  await leaver.getByRole("button", { name: T("Sign in again to delete it") }).click();
  await keycloak(leaver, null, PW);
  await leaver.waitForURL(/\/login\/\?deleted=1/, { timeout: 30000 }).catch(() => {});
  ok(T(/Your account is deleted/).test(await leaver.locator("body").innerText()), `deleted, and told so (${leaver.url().replace(B, "")})`);
  ok((await leaver.request.get(`${B}/api/state`)).status() === 401, "the deleted account's session answers no more");
  const volkov = (await (await adm.request.get(`${B}/api/state`)).json()).state.people["p-volkov"];
  ok(!!volkov?.left && !volkov.email && volkov.name?.en === "Dmitry Volkov", "their seat ended: the name stays on the record, the address is gone");

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close();
})().catch((e) => { console.log("ERROR " + e.message); process.exit(1); });
