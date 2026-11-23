// A field Sila read with low confidence goes to the company that uploaded the document: it confirms or corrects it.
// Nobody else can, Sila's admin included.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch(); const p = await (await br.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const as = async (ws, org, person, url) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person }); await p.goto(B + url); await p.waitForTimeout(900); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("sila_state")));
  const text = () => p.locator("main").innerText();
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.clear());

  // Sila's admin sees what waits, and can't change it
  await as("admin", "sila", "p-grigorieva", "/admin/reviews/");
  let t = await text();
  ok(/Uncertain reads/.test(await p.locator("h1").innerText()) && /Waiting for the sender to confirm/.test(t) && /Siam Tyre Industry/.test(t) && /Hansa/.test(t), "admin: uncertain reads, waiting for the sender");
  ok(!(await p.getByRole("button", { name: /^Confirm$|^Correct$/ }).count()) && !(await p.locator("main input").count()), "admin: no confirm, no correct, no field to edit");

  // the importer sees whom it waits on
  await as("trade", "kap", "p-kap", "/trade/shipment/?id=SF-26-0415#documents");
  t = await text();
  ok(/Waiting for Siam Tyre Industry to confirm the legalisation stamp/.test(t), "importer: waits on Siam to confirm the stamp");

  // Siam is asked first thing, and confirms
  await as("trade", "siam", "p-somchai", "/trade/");
  t = await text();
  ok(/Confirm the legalisation stamp on your certificate of origin/.test(t), "Siam: Needs you asks it to confirm the stamp");
  await p.goto(B + "/trade/shipment/?id=SF-26-0415"); await p.waitForTimeout(900);
  await p.getByRole("button", { name: "It says Thai Chamber of Commerce" }).first().click(); await p.waitForTimeout(500);
  let s = await st();
  let r = s.reviews.find((x) => x.shipment === "SF-26-0415");
  ok(r.state === "confirmed" && r.by === "p-somchai" && s.shipments.find((x) => x.id === "SF-26-0415").checklist.find((i) => i.type === "COO").state === "checked", "Siam confirmed; the certificate is checked");
  ok(s.shipments.find((x) => x.id === "SF-26-0415").events.some((e) => /Siam Tyre Industry confirmed the legalisation stamp/.test(e.action.en)), "the confirmation is on the file's history");

  // Hansa corrects the origin it was asked about, in its Documents
  await as("trade", "hansa", "p-jonas", "/trade/shipment/?id=SF-26-0409#documents");
  t = await text();
  ok(/To confirm/.test(t) && /Sila read the country of origin as "DE" \(71% sure\)/.test(t), "Hansa: the read to confirm is at the top of its documents");
  await p.getByRole("button", { name: "Correct it" }).first().click();
  await p.getByLabel("The country of origin on the document").fill("AT");
  await p.getByRole("button", { name: "Save the correction" }).click(); await p.waitForTimeout(500);
  s = await st();
  r = s.reviews.find((x) => x.shipment === "SF-26-0409");
  const coo = s.docs[s.shipments.find((x) => x.id === "SF-26-0409").checklist.find((i) => i.type === "COO").doc];
  ok(r.state === "corrected" && r.value === "AT" && (coo.lines ?? []).every((l) => l.origin === "AT"), "Hansa's correction is recorded and applied to the certificate");

  // and now the file's own check sees the corrected origin against what the file declares; the certificate goes back
  await as("trade", "yugstroy", "p-akuznetsov", "/trade/shipment/?id=SF-26-0409#checks");
  ok(/Origin agrees and is certified/.test(await text()) && /Germany on the file and the invoice, Austria on the certificate of origin/.test(await text()), "importer: the origin check shows the certificate differs");
  s = await st();
  ok(s.shipments.find((x) => x.id === "SF-26-0409").checklist.find((i) => i.type === "COO").state === "needs_correction", "the certificate of origin goes back to Hansa to correct");
  await as("admin", "sila", "p-grigorieva", "/admin/reviews/");
  t = await text();
  ok(/Confirmed by the sender/.test(t) && /Corrected/.test(t) && /read as DE/.test(t), "admin: the history shows the correction");

  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.slice(0, 3).join(" | ") : "none");
  await br.close(); srv.close();
})();
