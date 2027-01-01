// The reader, live (research/21): a stand-in model answers like Anthropic's Messages API. Every type starts on senders'
// forms: a supplier presses Autofill, the form fills with the uncertain field marked, and it confirms, corrects and
// signs; Sila measures the reading against what was signed. Sila's admin sets the type back to measuring only: the
// next supplier's Autofill reads nothing onto the form, it types the fields, and the file is read in the background and
// measured; then Sila turns the type onto forms again. Needs the app server with READER_PROVIDER=claude,
// ANTHROPIC_BASE_URL=http://127.0.0.1:8098, READER_MIN=1 and READER_BAR=0.9.
// BASE=http://localhost:8080 node tests/e2e-live/reader.cjs
const { T, K, figuresOf } = require("./ru.cjs");
const fs = require("fs"); const path = require("path"); const http = require("http"); const { chromium } = require("playwright");
// signing in and signing are Keycloak's pages (docs/adr/0015)
const kc = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", OUT = path.resolve(__dirname, "out");
const PORT = Number(process.env.MODEL_PORT || 8098);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").stepAll(`${c ? "" : "FAIL "}${m}`); }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");

  // ---- the stand-in model: it answers with the reading the test set for the next file, as a filled record_fields tool
  let next = null; const asked = [];
  const model = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const b = JSON.parse(body); asked.push(b);
      const v = (value, confidence = 0.98) => ({ value, confidence, page: 1 });
      const r = next ?? {};
      const field = (x) => (Array.isArray(x) ? v(x[0], x[1]) : v(x));
      const input = { ...Object.fromEntries(Object.entries(r).filter(([k]) => k !== "lines").map(([k, x]) => [k, field(x)])), lines: (r.lines ?? []).map((l) => Object.fromEntries(Object.entries(l).map(([k, x]) => [k, field(x)]))) };
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ model: "claude-stand-in", content: [{ type: "tool_use", id: "t", name: b.tool_choice.name, input }], usage: { input_tokens: 1000, output_tokens: 200 } }));
    });
  });
  await new Promise((r) => model.listen(PORT, "127.0.0.1", r));

  const browser = await chromium.launch();
  if (process.env.SHOTS) require("./shots.cjs").browser(browser);
  const page = async () => { const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript(() => localStorage.setItem("lang", "ru")); await kc.answerLinkCode(p); return p; };
  const signHere = kc.signHere;
  // (one blank A4 page: enough for the form's preview to draw it)
  const PDF = (tag) => Buffer.from(`%PDF-1.7\n% ${tag}\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`);
  /** open the packing list's upload on a supplier's link and choose the file */
  // (a supplier with its account on Sila works there: its link signs it in and opens the file in the account)
  const uploadPl = async (p, token, file, email) => {
    p.link = token; await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800); await kc.acceptOrder(p);
    const signIn = p.getByRole("link", { name: T("Sign in") });
    if (email && T(/Open it in your Sila account/).test(await p.locator("main").innerText()) && await signIn.count()) {
      await signIn.first().click(); await kc.keycloak(p, email, PW); p.inAccount = true;
      await p.waitForURL(/\/trade\/shipment\//, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1800); await kc.acceptOrder(p);
    }
    await p.locator("li").filter({ hasText: T("Packing list") }).getByRole("button", { name: T(/^(Upload|Send a correction)$/) }).first().click(); await p.waitForTimeout(500);
    await p.locator("input[type=file]").first().setInputFiles(file);
    await p.locator("#e-number").waitFor({ timeout: 30000 });
  };

  // ---- every type starts on senders' forms: Ningbo presses Autofill, the form fills with the uncertain field marked;
  // it confirms, corrects that field and signs
  const nb = await page();
  fs.writeFileSync(path.join(OUT, "pl-nb.pdf"), PDF("packing list NB"));
  next = { number: "NB-PL-0091", date: "2026-10-01", packages: 40, netKg: 900, grossKg: 1000, lines: [{ desc: "LED panel lights 600x600 mm, 40 W", hs: "9405420039", packages: [40, 0.55], netKg: 900, grossKg: 1000 }] };
  await uploadPl(nb, "t-0412", path.join(OUT, "pl-nb.pdf"), "chen.wei@everbright-light.cn");
  ok(await nb.locator("#e-number").inputValue() === "", "nothing is filled until the sender asks");
  // the file beside the form is drawn page by page: a phone, and any browser without a PDF viewer, shows nothing in a frame
  await nb.locator("[role=dialog] img").first().waitFor({ timeout: 15000 }).catch(() => {});
  ok(await nb.locator("[role=dialog] img").count() === 1 && await nb.locator("[role=dialog] iframe").count() === 0, "the chosen PDF shows beside the form as its page, not in a frame");
  await nb.getByRole("button", { name: T("Autofill from the document") }).click();
  await nb.getByText(T(/^Sila filled .* from the document/)).first().waitFor({ timeout: 15000 });
  ok(await nb.locator("#e-number").inputValue() === "NB-PL-0091" && await nb.locator("#l0-grossKg").inputValue() === "1000", "Autofill fills the form with what Sila read");
  // (the count is of the fields the sender checks on this form, each tinted or marked: not a value the form has no field for)
  // (counted once the form is drawn: a moment after the reading lands)
  let said = -1, tinted = 0;
  for (let i = 0; i < 20 && said !== tinted; i++) {
    await nb.waitForTimeout(150);
    said = figuresOf("Sila filled {x} from the document", await nb.locator("[role=dialog]").innerText())?.[0] ?? -1;
    tinted = await nb.locator('[role=dialog] :is(input,select,textarea):is([class*="bg-info-soft"],[class*="ring-warn"])').count();
  }
  ok(said === tinted, `"Sila filled ${said} fields" counts the fields it filled on the form (${tinted} tinted or marked)`);
  ok(T(/1 is marked where Sila isn't sure/).test(await nb.locator("[role=dialog]").innerText()) && await nb.getByText(T("Read with low confidence: check it against the document.")).count() === 1, "the field read with low confidence is marked to check");
  await nb.screenshot({ path: `${OUT}/reader-1-prefilled.png`, fullPage: true });
  await nb.fill("#l0-packages", "42");
  for (let i = 1; i < await nb.locator("[id^=l][id$=-desc]").count(); i++) await nb.getByRole("button", { name: T(`Remove line ${i + 1}`) }).click().catch(() => {});
  await nb.getByRole("button", { name: T(/Sign and send into the file/) }).click(); await nb.waitForTimeout(400);
  await signHere(nb, nb.inAccount ? PW : "Chen Wei", /Sign and send/);
  const signed = async (p, token, number) => { const end = Date.now() + 15000; let s; while (Date.now() < end) { s = (await (await p.request.get(`${B}/api/state`, { headers: p.inAccount ? {} : { "x-sila-link": token } })).json()).state; if (Object.values(s.docs).some((d) => d.number === number)) break; await p.waitForTimeout(500); } return Object.values(s.docs).find((d) => d.number === number); };
  ok((await signed(nb, "t-0412", "NB-PL-0091"))?.lines?.[0]?.packages === 42, "what was signed is what the sender confirmed, not what was read");

  // ---- Sila's admin sees the reading measured against what was signed, and sets the type back to measuring only
  const adm = await page();
  await kc.signIn(adm, "a.grigorieva@sila.ru", PW, /\/admin\/$/);
  const measured = async (n) => { let x; const end = Date.now() + 30000; while (Date.now() < end) { x = (await (await adm.request.get(`${B}/api/reader/stats`)).json()).types?.find((t) => t.type === "PL"); if (x && x.documents >= n) break; await adm.waitForTimeout(800); } return x; };
  let pl = await measured(1);
  ok(asked.length === 1 && asked[0].messages[0].content[0].type === "document" && pl?.documents === 1 && pl.total > 0 && pl.agreed === pl.total - 1,
    `the file was read once, at Autofill, and measured: ${pl?.agreed}/${pl?.total} fields as the sender signed them (the one it corrected counts against the reading)`);
  await adm.goto(`${B}/admin/reviews/`); await adm.waitForTimeout(1200);
  const row = adm.locator("li").filter({ hasText: T("Packing list") });
  ok(T(/\b1 document\b/).test(await row.innerText()) && T(/Fills forms/).test(await row.innerText()), "Admin › Autofill shows the type's measure, filling senders' forms");
  await row.getByRole("button", { name: T("Stop filling forms") }).click(); await adm.waitForTimeout(800);
  ok(!T(/Fills forms/).test(await row.innerText()) && await row.getByRole("button", { name: T("Fill senders' forms") }).count() === 1, "Sila sets it back to measuring only");
  await adm.screenshot({ path: `${OUT}/reader-2-admin.png`, fullPage: true });

  // ---- measuring only: Izmir's Autofill fills nothing and it types the fields; the file is read in the background
  // and measured against what it signed
  const iz = await page();
  fs.writeFileSync(path.join(OUT, "pl-iz.pdf"), PDF("packing list IZ"));
  next = null;
  await uploadPl(iz, "izm-7f3k2", path.join(OUT, "pl-iz.pdf"), "export@izmirsteel.com.tr");
  await iz.getByRole("button", { name: T("Autofill from the document") }).click();
  await iz.getByText(T("Sila doesn't read this kind of document. Type its details.")).waitFor({ timeout: 15000 });
  ok(await iz.locator("#e-number").inputValue() === "" && asked.length === 1, "a type measured only: Autofill reads nothing onto the form and the sender types the fields");
  await iz.fill("#e-number", "IZ-PL-0042"); await iz.fill("#e-date", "2026-10-02");
  const lines = await iz.locator("[id^=l][id$=-desc]").count();
  const fileLines = (await (await iz.request.get(`${B}/api/state`, { headers: iz.inAccount ? {} : { "x-sila-link": "izm-7f3k2" } })).json()).state.shipments.flatMap((x) => x.lines ?? []);
  const typed = [];
  for (let i = 0; i < lines; i++) {
    await iz.fill(`#l${i}-desc`, "Refrigerators, double door, 450L"); const askCode = (await iz.locator(`#l${i}-hs`).count()) > 0; if (askCode) await iz.fill(`#l${i}-hs`, "8418211000");
    await iz.fill(`#l${i}-packages`, String(64 + i)); await iz.fill(`#l${i}-netKg`, String(3100 + i)); await iz.fill(`#l${i}-grossKg`, String(3400 + i));
    typed.push({ desc: await iz.locator(`#l${i}-desc`).inputValue(), hs: askCode ? await iz.locator(`#l${i}-hs`).inputValue() : fileLines[i]?.hs, packages: 64 + i, netKg: 3100 + i, grossKg: 3400 + i });
  }
  // what the model will read from this file once it's signed: what the sender typed
  const sum = (k) => typed.reduce((n, l) => n + l[k], 0);
  next = { number: "IZ-PL-0042", date: "2026-10-02", packages: sum("packages"), netKg: sum("netKg"), grossKg: sum("grossKg"), lines: typed };
  await iz.getByRole("button", { name: T(/Sign and send into the file/) }).click(); await iz.waitForTimeout(400);
  await signHere(iz, iz.inAccount ? PW : "Selin Kaya", /Sign and send/);
  pl = await measured(2);
  ok(asked.length === 2 && pl?.documents === 2, `signed, the file was read in the background and measured (${pl?.agreed}/${pl?.total} fields over ${pl?.documents} documents)`);

  // ---- and Sila turns the type onto senders' forms again
  await adm.goto(`${B}/admin/reviews/`); await adm.waitForTimeout(1200);
  await row.getByRole("button", { name: T("Fill senders' forms") }).click(); await adm.waitForTimeout(800);
  ok(T(/Fills forms/).test(await row.innerText()) && T(/2 documents/).test(await row.innerText()), "Sila turns it onto senders' forms again");

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); model.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
