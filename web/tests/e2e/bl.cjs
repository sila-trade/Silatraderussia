// eBLs issued in Sila: the forwarder drafts from the file, the supplier checks it, the forwarder issues the eBL, the
// supplier transfers it to the buyer, the buyer asks for an amendment, the forwarder reissues; with no forwarder the
// supplier names the line, which issues it. A paper bill or a sea waybill is uploaded as issued (p3.cjs).
const { pickGoods, transport, setDates, DESKS } = require("./goods.cjs");
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
// the broker's appointment for the shipment, signed as the file opens
const signOpening = async (p) => { const d = p.getByRole("dialog", { name: /Review and sign|المراجعة والتوقيع/ }); if (!(await d.waitFor({ state: "visible", timeout: 2500 }).then(() => true).catch(() => false))) return; await d.locator("input[type=checkbox]").check(); await d.getByRole("button", { name: /Sign appointment|توقيع التفويض/ }).click(); await p.waitForTimeout(3300); };
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const as = async (ws, org, person, url) => { await p.evaluate(([ws, org, person]) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws, org, person, exp: Date.now() + 36e5 })), [ws, org, person]); await p.goto(base + url); await p.reload(); await p.waitForTimeout(900); };
  const link = async (url) => { await p.evaluate(() => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "admin", org: "sila", person: "p-grigorieva", exp: Date.now() + 36e5 }))); await p.goto(base + url); await p.reload(); await p.waitForTimeout(900); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const sign = async () => { const d = p.getByRole("dialog", { name: "Review and sign" }); await d.locator("input[type=checkbox]").check(); await d.locator("button").last().click(); await p.waitForTimeout(3300); };
  const newFile = async (payment, forwarder, bill) => {
    await as("trade", "gorizont", "p-sokolova", "/trade/new/");
    await p.getByRole("button", { name: /Ningbo Everbright/ }).first().click();
    await p.getByRole("button", { name: "Continue" }).click();
    await pickGoods(p, [DESKS]);
    await p.getByRole("button", { name: "Continue" }).click();
    await transport(p, "Ningbo", { payment, forwarder, bill });
    await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: /Open the file and ask/ }).click(); await signOpening(p); await p.waitForURL(/trade\/shipment/); await p.waitForTimeout(700);
    const s = await st(); return s.shipments[0];
  };
  // the deal first (TRADE-FLOWS S3): the supplier sends its proforma on its link; its shipping documents, and the
  // importer's forwarder, are asked for once it is in
  const proforma = async (id) => {
    const s = await st(); const sup = s.requests.find((r) => r.shipment === id && r.to === "ningbo");
    await link(`/request/?t=${sup.token}`);
    ok(/needs your proforma invoice first/i.test(await p.locator("main").innerText()), "the supplier is asked for its proforma invoice first");
    await p.locator("li", { hasText: "Proforma invoice" }).getByRole("button", { name: /^(Upload|Submit)$/ }).first().click();
    await p.getByRole("button", { name: /Use an example document/ }).click();
    await p.getByRole("button", { name: "Sign and send into the file" }).click({ timeout: 5000 }); await sign();
  };
  await p.goto(base + "/login/"); await p.evaluate(() => localStorage.removeItem("sila_state"));
  try {

  // 1. open account, with a forwarder, an eBL agreed: it issues a house bill as an eBL
  const f1 = await newFile(/^Open account/, "Volga Logistics", /^Electronic bill of lading/);
  await proforma(f1.id);
  let s = await st();
  const fw = s.requests.find((r) => r.shipment === f1.id && r.to === "severput");
  const sup = s.requests.find((r) => r.shipment === f1.id && r.to === "ningbo");
  await link(`/request/?t=${fw.token}`);
  await p.getByRole("link", { name: /^(Issue the eBL in Sila|Issue the bill of lading|Issue it in Sila)$/ }).click(); await p.waitForURL(/request\/bl/); await p.waitForTimeout(600);
  await p.getByRole("button", { name: /Fill in the form/ }).click(); await p.waitForTimeout(500);
  s = await st();
  let bl = s.shipments.find((x) => x.id === f1.id).bl;
  ok(bl && bl.issuer === "severput" && bl.house && bl.shipper === "ningbo" && bl.consignee === "gorizont" && bl.toOrder && bl.kind === "ebl", "draft pre-filled from the file: house bill, to order, the eBL agreed");
  ok(await p.getByRole("button", { name: /Send to Ningbo/ }).isDisabled(), "can't send before the vessel and voyage are in");
  // the booking's facts the file didn't have: the date the goods go on board
  await p.fill("#bl-onboard", new Date(Date.now()).toISOString().slice(0, 10));
  // the port of loading, from UN/LOCODE's list (the bill must state it, Art. 176(3)); FOB named no place here
  await p.fill("#bl-pol", "Ningbo"); await p.locator("ul[aria-label] button").first().click(); await p.waitForTimeout(150);
  await p.fill("#bl-vessel", "Gulf Pearl"); await p.fill("#bl-voyage", "GP214E"); await p.fill("#bl-p0", "120"); await p.fill("#bl-w0", "1850"); await p.fill("#bl-m0", "9.6");
  await p.screenshot({ path: "bl/1-editor.png", fullPage: true });
  await p.getByRole("button", { name: /Send to Ningbo/ }).click(); await p.waitForTimeout(500);
  s = await st(); bl = s.shipments.find((x) => x.id === f1.id).bl;
  ok(bl.state === "checking" && bl.vessel === "Gulf Pearl" && s.mails.some((m) => m.to === "ningbo" && /Check the draft bill of lading/.test(m.subject.en)), "draft sent to the supplier to check, by e-mail");
  // the importer sees where it stands
  await as("trade", "gorizont", "p-sokolova", `/trade/shipment/?id=${f1.id}#documents`);
  ok(await p.getByText("Draft with Ningbo Everbright Lighting to check").first().isVisible(), "importer: the draft is with the supplier to check");
  // the supplier asks for a change
  await link(`/request/?t=${sup.token}`);
  ok(await p.getByRole("heading", { name: "Check the draft bill of lading" }).isVisible(), "supplier: check the draft");
  await p.screenshot({ path: "bl/2-check.png", fullPage: true });
  await p.getByRole("button", { name: "Ask for a change" }).click();
  await p.fill("#bl-change", "Marks should read GHT/0417 only");
  await p.getByRole("button", { name: "Send to the issuer" }).click(); await p.waitForTimeout(400);
  s = await st(); bl = s.shipments.find((x) => x.id === f1.id).bl;
  ok(bl.state === "changes" && bl.notes.length === 1, "change asked");
  await link(`/request/bl/?t=${fw.token}`);
  ok(await p.getByText(/asked for a change: "Marks should read GHT\/0417 only"/).isVisible(), "issuer sees the change asked");
  await p.fill("#bl-marks", "GHT/0417");
  await p.getByRole("button", { name: /Send to Ningbo/ }).click(); await p.waitForTimeout(400);
  await link(`/request/?t=${sup.token}`);
  await p.getByRole("button", { name: "Approve the draft" }).click(); await p.waitForTimeout(400);
  s = await st(); ok(s.shipments.find((x) => x.id === f1.id).bl.state === "approved", "supplier approved the draft");
  // the forwarder issues the eBL
  await link(`/request/bl/?t=${fw.token}`);
  ok(await p.getByText("Issue it", { exact: true }).isVisible() && await p.getByText(/The form the buyer and seller agreed/).isVisible() && await p.locator("input[name=bl-kind]").count() === 1, "issue panel: the one form the file asks for");
  ok(await p.getByRole("button", { name: "Sign and issue" }).isDisabled(), "eBL needs Sila's eBL terms accepted");
  await p.getByText("We accept Sila's eBL terms", { exact: false }).click();
  await p.screenshot({ path: "bl/3-issue.png", fullPage: true });
  await p.getByRole("button", { name: "Sign and issue" }).click(); await p.waitForTimeout(300); await sign();
  s = await st(); let f = s.shipments.find((x) => x.id === f1.id); let doc = s.docs[f.bl.doc];
  ok(f.bl.state === "issued" && doc.type === "EBL" && doc.ebl.holder === "ningbo" && doc.ebl.platform.en === "Sila" && f.checklist.find((i) => i.type === "BL").state === "checked", "eBL issued in Sila to the supplier");
  ok(f.agent === "severput" && !f.originals, "the forwarder issues the delivery order; no originals to courier");
  await as("trade", "gorizont", "p-sokolova", `/trade/shipment/?id=${f1.id}`);
  // the supplier transfers it to the buyer
  await link(`/request/?t=${sup.token}`);
  ok(await p.getByRole("heading", { name: "You hold the eBL for this shipment" }).isVisible(), "supplier holds the eBL");
  if (await p.getByText("We accept Sila's eBL terms", { exact: false }).count()) await p.getByText("We accept Sila's eBL terms", { exact: false }).click();
  await p.getByRole("button", { name: /(Transfer|Endorse) to Gorizont/ }).click(); await p.waitForTimeout(300); await sign();
  s = await st(); doc = s.docs[s.shipments.find((x) => x.id === f1.id).bl.doc];
  ok(doc.ebl.holder === "gorizont" && doc.ebl.steps.map((x) => x.kind).join(">") === "issued>endorsed", "endorsed to the buyer, who now holds title");
  // the buyer asks for an amendment; the forwarder reissues
  await as("trade", "gorizont", "p-sokolova", `/trade/shipment/?id=${f1.id}#documents`);
  const showDone = p.getByRole("button", { name: /^Done/ }); if (await showDone.count() && /Show/.test(await showDone.first().innerText())) await showDone.first().click();
  await p.locator("li", { hasText: "Bill of lading" }).getByRole("button", { name: "View" }).first().click();
  await p.waitForTimeout(600);
  const askBtn = p.getByRole("button", { name: "Ask for an amendment" });
  if (await askBtn.count()) {
    await askBtn.click(); await p.getByLabel("What should change").fill("Notify party: our broker, Tamozhenny Partner");
    await p.getByRole("button", { name: "Send to the issuer" }).click(); await p.waitForTimeout(400);
  }
  s = await st(); f = s.shipments.find((x) => x.id === f1.id);
  ok(!!f.bl.amend && f.bl.state === "draft", "importer asked for an amendment");
  const fw2 = s.requests.filter((r) => r.shipment === f1.id && r.to === "severput" && r.state === "open").pop() ?? fw;
  await link(`/request/bl/?t=${fw2.token}`);
  ok(await p.getByRole("heading", { name: /Amend the bill of lading/ }).isVisible(), "issuer sees the amendment");
  await p.getByRole("button", { name: /Reissue as version 2/ }).click(); await p.waitForTimeout(300); await sign();
  s = await st(); f = s.shipments.find((x) => x.id === f1.id); doc = s.docs[f.bl.doc];
  ok(f.bl.version === 2 && doc.version === 2 && doc.ebl.steps.some((x) => x.kind === "amended") && doc.ebl.holder === "gorizont", "reissued as version 2, the holder unchanged");

  // 2. on open account, an eBL agreed; without a forwarder the supplier names the line
  // (paid in advance, the supplier is asked for its shipping documents only once the money is in)
  const f2 = await newFile(/^Open account/, undefined, /^Electronic bill of lading/);
  await proforma(f2.id);
  s = await st();
  const sup2 = s.requests.find((r) => r.shipment === f2.id && r.to === "ningbo");
  await link(`/request/?t=${sup2.token}`);
  ok(!(await p.getByText("Or upload it yourselves.").count()), "an eBL isn't uploaded: the supplier names who issues it");
  await p.getByRole("button", { name: "The shipping line" }).click();
  await p.getByLabel("Shipping line").selectOption({ label: "Pearl Eurasia Line" });
  await p.getByRole("button", { name: "Ask them to issue it in Sila" }).click(); await p.waitForTimeout(400);
  s = await st(); f = s.shipments.find((x) => x.id === f2.id);
  const lineReq = s.requests.find((r) => r.shipment === f2.id && r.to === "pearl");
  ok(f.line === "pearl" && f.checklist.find((i) => i.type === "BL").owner === "pearl" && !!lineReq && s.mails.some((m) => m.to === "pearl" && m.shipment === f2.id), "the line gets its own link to issue it");
  await link(`/request/?t=${lineReq.token}`);
  ok(await p.getByRole("link", { name: /^(Issue the eBL in Sila|Issue the bill of lading|Issue it in Sila)$/ }).isVisible(), "the line's link offers to issue it");
  await p.goto(base + `/request/bl/?t=${lineReq.token}`); await p.waitForTimeout(600);
  await p.getByRole("button", { name: /Fill in the form/ }).click(); await p.waitForTimeout(600);
  s = await st(); f = s.shipments.find((x) => x.id === f2.id);
  ok(f.bl && f.bl.issuer === "pearl" && !f.bl.house && f.bl.kind === "ebl" && f.bl.shipper === "ningbo", "the line's own bill, drafted from the file; the eBL agreed");

  // phone, Arabic
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const q = await ph.newPage(); q.on("pageerror", (e) => errors.push(e.message));
  await q.goto(base + "/login/");
  await q.evaluate((state) => localStorage.setItem("sila_state", state), JSON.stringify(await st()));
  for (const [lang, url] of [["en", `/request/bl/?t=${fw.token}`], ["ar", `/request/bl/?t=${lineReq.token}`], ["ar", `/request/?t=${sup.token}`], ["en", "/platform/ebl/"], ["ar", "/platform/ebl/"]]) {
    await q.evaluate((l) => { localStorage.setItem("lang", l); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ws: "admin", org: "sila", person: "p-grigorieva", exp: Date.now() + 36e5 })); }, lang);
    await q.goto(base + url); await q.reload(); await q.waitForTimeout(900);
    ok(!(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `phone ${lang} ${url.split("?")[0]}: no sideways overflow`);
    await q.screenshot({ path: `bl/ph-${lang}-${url.replace(/[^a-z0-9]+/gi, "_").slice(0, 40)}.png`, fullPage: true });
  }
  } catch (e) { out.push("ERROR " + e.message.split("\n")[0]); await p.screenshot({ path: "bl/error.png", fullPage: true }); }
  console.log(out.join("\n")); console.log("errors:", errors.length ? errors : "none");
  await browser.close(); srv.close();
})();
