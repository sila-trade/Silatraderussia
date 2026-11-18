// The product views on the public site (web/src/lib/scenes.ts): every screen any page of the site shows opens as a real
// screen of Sila, with content, without errors and without a "not found", in English and in Arabic; opening them leaves
// the visitor's own demo and sign-in exactly as they were; and the site shows each as a still (scripts/screens.cjs), in
// the visitor's language, already loaded when the page opens.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out"), OUT = "scenes";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
// every frame the built site holds, from its pages' HTML
function* pages(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) yield* pages(p); else if (e.name.endsWith(".html")) yield p; } }
const frames = new Map();
for (const f of pages(ROOT)) for (const m of fs.readFileSync(f, "utf8").matchAll(/data-show-src="(\/show\/\?scene=[^"]+)"/g)) {
  const src = m[1].replace(/&amp;/g, "&"); if (!frames.has(src)) frames.set(src, path.relative(ROOT, f));
}
const BAD = /not found|isn't valid|is not valid|غير موجود|غير صالح|undefined|NaN|\[object Object\]/i;
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  fs.mkdirSync(OUT, { recursive: true });
  ok(frames.size >= 10, `the site shows ${frames.size} product views`);
  const ctx = await browser.newContext({ viewport: { width: 620, height: 640 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(`${p.url()}: ${e.message}`));
  // the visitor's own demo and session, which no frame may touch
  await p.goto(B + "/login/");
  await p.evaluate(() => { localStorage.setItem("sila_state", "{\"visitor\":1}"); localStorage.setItem("sila_session", "{\"visitor\":1}"); });
  for (const lang of ["en", "ar"]) {
    await p.evaluate((l) => localStorage.setItem("lang", l), lang);
    for (const [src, page] of frames) {
      await p.goto(B + src, { waitUntil: "networkidle" }); await p.waitForTimeout(1300);
      const text = await p.locator("body").innerText();
      const scene = new URLSearchParams(src.split("?")[1]).get("scene");
      const bad = text.match(BAD);
      ok(fs.existsSync(path.join(ROOT, `media/screens/${scene}-${lang}.webp`)), `${scene} (${lang}): its still is in the build`);
      ok(text.trim().length > 200 && !bad, `${scene} (${lang}, on ${page}): a real screen${bad ? `; says "${text.slice(Math.max(0, bad.index - 40), bad.index + 40).replace(/\s+/g, " ")}"` : ""}`);
      if (lang === "en") await p.screenshot({ path: `${OUT}/${scene}.png` });
    }
  }
  const after = await p.evaluate(() => [localStorage.getItem("sila_state"), localStorage.getItem("sila_session")]);
  ok(after[0] === "{\"visitor\":1}" && after[1] === "{\"visitor\":1}", "the visitor's own demo and sign-in are untouched");
  // pages of the site: every screen loaded before any scrolling, in the visitor's language
  const sctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const site = await sctx.newPage(); site.on("pageerror", (e) => errs.push(e.message));
  const shots = () => site.locator("figure img[data-show-src]").evaluateAll((els) => els.map((el) => ({ src: el.getAttribute("src"), done: el.complete && el.naturalWidth > 0 })));
  await site.goto(B + "/solutions/banks/", { waitUntil: "load" });
  const bank = await shots();
  ok(bank.length === 1 && bank[0].src === "/media/screens/credit-en.webp" && bank[0].done, "the banks page shows the bank's own link, loaded with the page");
  await site.goto(B + "/", { waitUntil: "load" });
  const home = await shots();
  ok(home.length >= 6 && home.every((s) => s.done), `home: all ${home.length} screens loaded with the page, before any scrolling`);
  await site.evaluate(() => localStorage.setItem("lang", "ar")); await site.goto(B + "/solutions/banks/", { waitUntil: "load" }); await site.waitForTimeout(500);
  const ar = await shots();
  ok(ar[0] && ar[0].src === "/media/screens/credit-ar.webp", "in Arabic the screen is the Arabic one");
  console.log(out.join("\n")); console.log("errors:", errs.length ? errs.join(" | ").slice(0, 2000) : "none");
  await browser.close(); srv.close();
})();
