// The public site's small screens (components/site/product-shot.tsx, lib/scenes.ts) as still pictures: every screen a
// page of the built site names (data-show-src), opened at /show/ as the product draws it, at a laptop's size, in Russian
// and in English, and again at a phone's size for the site on a phone, kept as WebP in public/media/screens (and in out/, so the build already in place shows them). Run after
// `npm run build`, then build again to ship them; rerun when a screen the site shows changes.
//   NODE_PATH=/opt/node22/lib/node_modules node scripts/screens.cjs
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const sharp = require("sharp");

const WEB = path.resolve(__dirname, ".."), ROOT = path.join(WEB, "out");
const DEST = [path.join(WEB, "public/media/screens"), path.join(ROOT, "media/screens")];
const SIZE = { width: 1280, height: 800 };
// a phone's still: the page as the product draws it on a phone, at twice its pixels so it stays sharp (the site shows it under 768 px)
const PHONE = { viewport: { width: 390, height: 720 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json", ".mp4": "video/mp4" };

function* pages(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) yield* pages(p); else if (e.name.endsWith(".html")) yield p; } }
const scenes = new Map();
for (const f of pages(ROOT)) for (const m of fs.readFileSync(f, "utf8").matchAll(/data-show-src="(\/show\/\?scene=[^"]+)"/g)) {
  const src = m[1].replace(/&amp;/g, "&");
  scenes.set(new URLSearchParams(src.split("?")[1].split("#")[0]).get("scene"), src);
}
if (!scenes.size) { console.error("no screens found in out/: build the site first"); process.exit(1); }

const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) f = path.join(ROOT, "404.html");
  r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  for (const d of DEST) fs.mkdirSync(d, { recursive: true });
  const browser = await chromium.launch();
  for (const [lang, phone] of [["ru", false], ["en", false], ["ru", true], ["en", true]]) {
    const ctx = await browser.newContext({ ...(phone ? PHONE : { viewport: SIZE, deviceScaleFactor: 1 }), reducedMotion: "reduce", locale: lang === "ru" ? "ru-RU" : "en-GB" });
    await ctx.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch { /* a still without the setting */ } }, lang);
    const p = await ctx.newPage();
    for (const [scene, src] of scenes) {
      await p.goto(base + src, { waitUntil: "networkidle" });
      // the scenario made, the page drawn, and the part it opens at scrolled to
      await p.waitForTimeout(2500);
      const text = (await p.locator("body").innerText()).trim();
      if (text.length < 100) throw new Error(`${scene} (${lang}): the screen didn't draw`);
      const webp = await sharp(await p.screenshot({ type: "png" })).webp({ quality: phone ? 78 : 82 }).toBuffer();
      const name = `${scene}-${lang}${phone ? "-phone" : ""}.webp`;
      for (const d of DEST) fs.writeFileSync(path.join(d, name), webp);
      console.log(name, `${Math.round(webp.length / 1024)} KB`);
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
