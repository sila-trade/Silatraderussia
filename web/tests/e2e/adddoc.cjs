// Add a document: what the company owes first, then its role's extras for this file, then general documents.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "ad";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "en"); });
  const as = async (s, u) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), s); await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(800); };
  const ship = (id) => p.evaluate((id) => JSON.parse(localStorage.getItem("sila_state")).shipments.find((x) => x.id === id), id);
  const openAdd = async () => { await p.getByRole("button", { name: /^Add$/ }).first().click(); await p.waitForTimeout(400); return p.getByRole("dialog"); };
  const IMP = { ws: "trade", org: "gorizont", person: "p-sokolova" }, BRK = { ws: "broker", org: "tpartner", person: "p-orlov" };

  // the importer, a sea file
  await as(IMP, "/trade/shipment/?id=SF-26-0412#documents");
  let s = await ship("SF-26-0412");
  let d = await openAdd(); let t = (await d.innerText()).replace(/\s+/g, " ");
  const mine = s.checklist.filter((i) => i.owner === "gorizont" && (i.state === "to_submit" || i.state === "needs_correction"));
  ok(/Still needed from you\s*\d+/.test(t) && mine.every((i) => t.includes(i.label.en)), `importer: still needed from you lists its ${mine.length} open items (${mine.map((i) => i.type).join(", ")})`);
  ok(/Also for this shipment/.test(t) && /Purchase order/.test(t) && /Sales contract/.test(t), "importer: purchase order and sales contract offered");
  ok(!/Land pre-clearance|Road consignment|Air waybill|Customs declaration|Customs release|Gate pass|Proforma invoice|Booking confirmation/.test(t), "importer, sea: nothing for road or air, nothing a broker or exporter issues");
  ok(/Something else.*Cover letter.*Note.*Verified copy.*Other document/.test(t), "something else: cover letter, note, verified copy, other");
  ok(/Insurance certificate/.test(t) === !/^(CIF|CIP)/.test(s.incoterm) && !/Insurance policy/.test(t), `insurance offered to the importer only when it insures, once (${s.incoterm})`);
  ok(t.indexOf("Purchase order") < t.indexOf("Inspection certificate"), "commercial documents first");
  ok(/Remittance advice/.test(t) === (s.payment === "advance"), `remittance advice only under advance payment (${s.payment})`);
  await p.screenshot({ path: `${OUT}/importer-sea.png`, fullPage: true });
  // an owed item whose time hasn't come says what it usually waits for (Minpromtorg's certificate follows the declaration, and is
  // applied for with the supplier's inspection report first); sending it now is the owner's call
  const coc = mine.find((i) => i.type === "COC");
  if (coc) {
    const row = d.locator("li").filter({ hasText: coc.label.en }).first(), rt = await row.innerText();
    ok(/is made from the technical inspection report|declaration/.test(rt), `the certificate says what it usually waits for: "${rt.replace(/\n+/g, " | ")}"`);
  }
  // an owed item that is due opens its own submit step
  if (await d.getByRole("button", { name: /^(Submit|Send a correction)$/ }).count()) {
    await d.getByRole("button", { name: /^(Submit|Send a correction)$/ }).first().click(); await p.waitForTimeout(600);
    const sub = await p.getByRole("dialog").last().innerText();
    ok(mine.some((i) => sub.includes(i.label.en)), "Submit opens that item's own submit step");
  }
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  // an extra document: chosen, example, signed, in the file
  d = await openAdd(); await d.getByRole("button", { name: /Purchase order/ }).click(); await p.waitForTimeout(300);
  ok(/Purchase order/.test(await d.innerText()) && await d.getByRole("button", { name: /All documents/ }).isVisible(), "a chosen document opens on its own, with a way back");
  await d.getByRole("button", { name: /Use an example document/ }).click(); await d.getByRole("button", { name: /Sign and add to the file/ }).click(); await p.waitForTimeout(400);
  const sd = p.getByLabel("Review and sign"); await sd.locator("input[type=checkbox]").check(); await sd.getByRole("button", { name: /Sign and add/ }).click(); await p.waitForTimeout(3400);
  s = await ship("SF-26-0412");
  const docs = await p.evaluate((ids) => { const st = JSON.parse(localStorage.getItem("sila_state")); return ids.map((i) => st.docs[i]?.type); }, s.docs);
  ok(docs.includes("PO"), "the purchase order is signed into the file");
  ok(/Purchase order/.test(await p.locator("main").innerText()), "and listed under Other documents");

  // the broker: customs papers only once declared, none for the wrong transport
  for (const id of ["SF-26-0412", "SF-26-0398", "SF-26-0389", "SF-26-0377"]) {
    s = await ship(id); if (!s || s.broker !== "tpartner") continue;
    await as(BRK, `/broker/file/?id=${id}#documents`);
    d = await openAdd(); t = (await d.innerText()).replace(/\s+/g, " ");
    const declared = !!s.declaration.tempNo, released = !!(s.declaration.releasedAt || s.declaration.finalNo);
    ok(/Customs declaration/.test(t) === declared && /Customs release/.test(t) === (released) && /Gate pass/.test(t) === (released && s.mode === "sea"), `broker ${id} (${s.mode}, ${declared ? "declared" : "not declared"}${released ? ", released" : ""}): customs papers match its stage`);
    ok(!/Purchase order|Sales contract|Proforma invoice|Insurance policy/.test(t), `broker ${id}: no importer or exporter documents`);
    if (s.mode !== "land") ok(!/Land pre-clearance|TIR carnet/.test(t), `broker ${id}: nothing for road`);
    await p.screenshot({ path: `${OUT}/broker-${id}.png`, fullPage: true });
    await p.keyboard.press("Escape");
  }
  console.log(out.join("\n")); console.log("errors:", errs.length ? [...new Set(errs)].join(" | ") : "none"); await browser.close(); srv.close();
})();
