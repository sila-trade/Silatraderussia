// Duty at stake: invoice values against Russia's imports of the same product from the same country (UN Comtrade).
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch(); const p = await (await br.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m);
  const as = async (ws, org, person, url) => { await p.evaluate((s) => localStorage.setItem("sila_session", JSON.stringify({ user: "demo", ...s, exp: Date.now() + 36e5 })), { ws, org, person }); await p.goto(B + url); await p.waitForTimeout(1100); };
  const text = () => p.locator("main").innerText();
  await p.goto(B + "/login/"); await p.evaluate(() => localStorage.clear());

  await as("customs", "fts", "p-petrov", "/customs/");
  let t = await text();
  // the desk leads each row with its first signal: the desks' duty-free claim with its stake, the tiles with the reused invoice
  ok(/SF-26-0418[\s\S]*Duty-free origin claim not met · about RUB 1,087 at stake/.test(t), "look closely: the unbacked duty-free claim, with the duty at stake, on its row");
  ok(/SF-26-0416[\s\S]*Invoice CL-2026-0871 and packing list CL-2026-0871 are also on file SF-26-0353/.test(t), "look closely: the tiles lead with the reused papers; the stake opens on the file");
  await p.goto(B + "/customs/pack/?id=SF-26-0416"); await p.waitForTimeout(1000);
  t = await text();
  ok(/Duty at stake: about RUB 277/.test(t), "tiles: the stake on the signals card, from the export declaration");
  // (the stake heads the card; the signal says what was compared)
  ok(/Porcelain tiles 60×60, matt: declared for export from Spain at EUR 60,480 [A-Z]{3}; the invoice says EUR 43,920 [A-Z]{3}, 27% less/.test(t), "tiles: the signal compares the export declaration with the invoice");
  ok(!/57% of the RUB 3\.57/.test(t), "tiles: the benchmark signal gives way to the export declaration");
  await p.goto(B + "/customs/pack/?id=SF-26-0416#goods"); await p.waitForTimeout(800);
  t = await text();
  ok(/Russia's imports from Spain: RUB 3\.57 \(UN Comtrade, 2023–2024, CIF\), 57%/.test(t) && !/Russia's imports from Spain[^\n]*at stake/.test(t), "goods: the line against the benchmark, the stake left to the export declaration");
  ok(/Export: 7,200 m² · EUR 60,480/.test(t) && /Invoice: 7,200 m² · EUR 43,920/.test(t) && /about RUB 277 of duty at stake/.test(t), "goods: the export declaration against the invoice");
  await p.goto(B + "/customs/pack/?id=SF-26-0415"); await p.waitForTimeout(1000);
  ok(!/Duty at stake/.test(await text()), "tyres: no stake (the kinder measure, per kilo, is 89% of the benchmark)");
  await p.goto(B + "/customs/brief/"); await p.waitForTimeout(1000);
  t = await text();
  ok(/Duty at stake\s+RUB/.test(t) && /of duty rests on/.test(t), "integrity brief: the stake and the summary line");
  // traders don't see customs' signals
  await as("trade", "yugstroy", "p-akuznetsov", "/trade/shipment/?id=SF-26-0416");
  ok(!/UN Comtrade|Duty at stake/.test(await p.locator("body").innerText()), "importer: no benchmark or stake");

  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.slice(0, 3).join(" | ") : "none");
  await br.close(); srv.close();
})();
