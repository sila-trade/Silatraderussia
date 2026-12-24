// The public site's small screens (components/site/product-shot.tsx, lib/scenes.ts) as still pictures: every screen a
// page of the built site names (data-show-src), opened at /show/ as the product draws it, at a laptop's size, in Russian
// and in English (a computer's screen on every device), kept as WebP in public/media/screens (and
// in out/, so the build already in place shows them). Run after
// `npm run build`, then build again to ship them; rerun when a screen the site shows changes.
//   NODE_PATH=/opt/node22/lib/node_modules node scripts/screens.cjs
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const sharp = require("sharp");

const WEB = path.resolve(__dirname, ".."), ROOT = path.join(WEB, "out");
const DEST = [path.join(WEB, "public/media/screens"), path.join(ROOT, "media/screens")];
const SIZE = { width: 1280, height: 800 };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json", ".mp4": "video/mp4" };

function* pages(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) yield* pages(p); else if (e.name.endsWith(".html")) yield p; } }
// each scene's crop (lib/scenes.ts): the part of the page the site shows, at 1280 wide; the height follows the window
// where none is given; and the narrower part a phone shows (pcrop), taken as <scene>-<lang>-p.webp
const SCENES_TS = fs.readFileSync(path.join(WEB, "src/lib/scenes.ts"), "utf8");
const cropsOf = (key) => Object.fromEntries([...SCENES_TS.matchAll(new RegExp(`^ {2}"?([a-z-]+)"?: \\{.*\\b${key}: \\[(\\d+), (\\d+), (\\d+)(?:, (\\d+))?\\]`, "gm"))]
  .map((m) => [m[1], m.slice(2, 6).filter(Boolean).map(Number)]));
const CROPS = cropsOf("crop"), PCROPS = cropsOf("pcrop");
// a still made of parts of its page stacked (lib/scenes.ts parts)
const PARTS = Object.fromEntries([...SCENES_TS.matchAll(/^ {2}"?([a-z-]+)"?: \{.*\bparts: (\[\[[\d, \[\]]+\]\])/gm)].map((m) => [m[1], JSON.parse(m[2])]));
const WINDOW = 440 / 764;
// a crop measured from an element (lib/scenes.ts anchor): its pattern, and where it stands on the Russian page
const ANCHORS = Object.fromEntries([...SCENES_TS.matchAll(/^ {2}"?([a-z-]+)"?: \{.*\banchor: \["((?:[^"\\]|\\.)*)", (\d+)\]/gm)].map((m) => [m[1], [m[2], Number(m[3])]]));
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
  for (const lang of ["ru", "en"]) {
    // tall enough for any crop, at twice the pixels so a crop shown larger stays sharp
    const ctx = await browser.newContext({ viewport: { width: SIZE.width, height: 1600 }, deviceScaleFactor: 2, reducedMotion: "reduce", locale: lang === "ru" ? "ru-RU" : "en-GB" });
    await ctx.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch { /* a still without the setting */ } }, lang);
    const p = await ctx.newPage();
    for (const [scene, src] of scenes) {
      // tall enough for the crop: 1600 px, more where a crop reaches further down its page (a dialog stays centred as
      // it is at 1600)
      const reach = Math.max(...[CROPS[scene], PCROPS[scene], ...(PARTS[scene] ?? [])].filter(Boolean).map(([, y, w, h]) => y + (h ?? Math.round(w * WINDOW))));
      await p.setViewportSize({ width: SIZE.width, height: Math.max(1600, reach + 40) });
      await p.goto(base + src, { waitUntil: "networkidle" });
      // the scenario made, the page drawn, and the part it opens at scrolled to
      await p.waitForTimeout(2500);
      const text = (await p.locator("body").innerText()).trim();
      if (text.length < 100) throw new Error(`${scene} (${lang}): the screen didn't draw`);
      // the scene's crop from the top of its page
      await p.evaluate(() => { document.documentElement.style.overflow = "visible"; window.scrollTo(0, 0); });
      await p.waitForTimeout(200);
      // the rows the crop starts on, wherever the language puts them: every part that reaches past the anchor moves with it
      let dy = 0;
      const anchor = ANCHORS[scene];
      if (anchor) {
        const top = await p.evaluate((src) => {
          const re = new RegExp(src);
          const el = [...document.querySelectorAll("h1,h2,h3,h4,div,span,p,a")].find((e) => re.test([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim()));
          return el ? el.getBoundingClientRect().top + window.scrollY : null;
        }, anchor[0]);
        if (top == null) throw new Error(`${scene} (${lang}): its anchor isn't on the page`);
        dy = Math.round(top - anchor[1]);
      }
      const at = ([x0, y, w, h]) => [x0, anchor && y + (h ?? Math.round(w * WINDOW)) > anchor[1] ? y + dy : y, w, h];
      if (PARTS[scene]) {
        const shots = [];
        for (const [x0, y, w, h] of PARTS[scene].map(at)) shots.push(await p.screenshot({ type: "png", clip: { x: x0, y, width: w, height: h } }));
        let top = 0;
        const layers = shots.map((input, i) => { const l = { input, top, left: 0 }; top += PARTS[scene][i][3] * 2; return l; });
        const webp = await sharp({ create: { width: PARTS[scene][0][2] * 2, height: top, channels: 3, background: "#f3f6fb" } }).composite(layers).webp({ quality: 82 }).toBuffer();
        const name = `${scene}-${lang}.webp`;
        for (const d of DEST) fs.writeFileSync(path.join(d, name), webp);
        console.log(name, `${Math.round(webp.length / 1024)} KB`, "(parts)");
        continue;
      }
      for (const [suffix, crop] of [["", CROPS[scene] ?? [0, 0, 1092]], ["-p", PCROPS[scene]]]) {
        if (!crop) continue;
        const [x0, y, w, h] = at(crop);
        const clip = { x: x0, y, width: w, height: h ?? Math.round(w * WINDOW) };
        const webp = await sharp(await p.screenshot({ type: "png", clip })).webp({ quality: 82 }).toBuffer();
        const name = `${scene}-${lang}${suffix}.webp`;
        for (const d of DEST) fs.writeFileSync(path.join(d, name), webp);
        console.log(name, `${Math.round(webp.length / 1024)} KB`);
      }
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
