// Walkthrough films in Arabic, made from the real product (the demo build in web/out) so they are re-cut whenever the
// product changes (docs/build/FILMS_AND_SITE.md). Each scene is a narration line, its caption and what happens on
// screen. The line is spoken first, so the scene holds exactly as long as it; the screen is captured frame by frame
// over CDP (sharper than Playwright's own recorder) and ffmpeg lays the lines on at their scenes' starts.
//
//   cd web && npm run build
//   FFMPEG=ffmpeg PIPER=piper VOICE=ar_JO-kareem-medium.onnx node brand/film/walkthrough.cjs importer
//
// Out: brand/renders/walkthrough-<actor>/<actor>-ar.mp4 (H.264 + AAC). PIPER is any command that reads text on stdin
// and writes a WAV with -f (Piper, for drafts); the final voice replaces it (see the doc).
const http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const ACTOR = process.argv[2] || "importer";
const ROOT = path.resolve(__dirname, "../../web/out"), OUT = path.resolve(__dirname, "../renders", `walkthrough-${ACTOR}`);
const FFMPEG = process.env.FFMPEG || "ffmpeg", PIPER = process.env.PIPER || "piper", VOICE = process.env.VOICE;
const W = 1600, H = 900;
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".json": "application/json" };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html");
  const size = fs.statSync(f).size, range = q.headers.range;
  if (range) { const [a, b] = range.replace("bytes=", "").split("-"); const s = +a, e = b ? +b : size - 1; r.writeHead(206, { "content-type": T[path.extname(f)] || "application/octet-stream", "content-range": `bytes ${s}-${e}/${size}`, "accept-ranges": "bytes", "content-length": e - s + 1 }); fs.createReadStream(f, { start: s, end: e }).pipe(r); return; }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream", "accept-ranges": "bytes", "content-length": size }); fs.createReadStream(f).pipe(r);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wavSeconds = (f) => { const b = fs.readFileSync(f); return b.readUInt32LE(40) / b.readUInt32LE(28); };

const IMPORTER = { user: "demo", ws: "trade", org: "gulf", person: "p-fatima" };

/** each actor's film; the importer's first: one shipment file, from the checklist to the release */
const FILMS = { importer: [
  { say: "صلة ملف واحد لكل شحنة، من المورد إلى الجمارك. هذه جولة في عمل المستورد.", cap: "صلة: ملف واحد لكل شحنة، من المورد إلى الجمارك",
    go: async (p, B) => { await p.goto(B + "/#parties", { waitUntil: "networkidle" }); await p.evaluate(() => scrollTo(0, 0)); await sleep(2600); await p.click("button[aria-label='تابع إلى الموقع']").catch(() => {}); } },
  { say: "تبدأ المستوردة من صفحتها الرئيسية: ما ينتظرها اليوم، وشحناتها في الطريق.", cap: "الصفحة الرئيسية للمستورد: ما ينتظرك اليوم، وشحناتك",
    as: IMPORTER, go: async (p, B) => { await p.goto(B + "/trade/", { waitUntil: "networkidle" }); await sleep(1500); await glide(p, 360); } },
  { say: "في ملف الشحنة تحدد صلة المستندات التي تتطلبها البضاعة، ومن عليه كل مستند، وموعده.", cap: "ملف الشحنة: كل مستند تتطلبه البضاعة، ومن عليه، وموعده",
    go: async (p, B) => { await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" }); await sleep(1800); await tab(p, /المستندات/); await sleep(800); await glide(p, 420); } },
  { say: "يُفحص كل مستند فور وصوله. وإن لم يطابق بقية الملف، يعود إلى من أصدره ليصححه قبل وصول البضاعة.", cap: "يُفحص كل مستند فور وصوله، ويصحّحه من أصدره",
    go: async (p) => { await tab(p, /الفحوص/); await sleep(900); await glide(p, 300); } },
  { say: "ويقدّم المورد مستنداته عبر رابط آمن، دون حساب، ويرى ما عليه وحده.", cap: "المورد يقدّم عبر رابط آمن، دون حساب",
    as: null, go: async (p, B) => { await p.goto(B + "/request/?t=t-0412", { waitUntil: "networkidle" }); await sleep(1500); await glide(p, 380); } },
  { say: "تصل المستندات إلى المستوردة أولاً، فتُفرج عن كل منها لمخلّصها أو بنكها أو الجمارك.", cap: "تصلك المستندات أولاً، وتُفرج عنها لمن تختار",
    as: IMPORTER, go: async (p, B) => { await p.goto(B + "/trade/shipment/?id=SF-26-0412", { waitUntil: "networkidle" }); await sleep(1200); await tab(p, /الجمارك|المشاركة|نظرة عامة/); await sleep(600); await glide(p, 300); } },
  { say: "صلة. ابدأ بشحنتك القادمة.", cap: "ابدأ بشحنتك القادمة",
    as: null, go: async (p, B) => { await p.goto(B + "/", { waitUntil: "networkidle" }); await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(400); } },
] };
const SCENES = FILMS[ACTOR];
if (!SCENES) { console.error(`No film for ${ACTOR}: ${Object.keys(FILMS).join(", ")}`); process.exit(1); }
if (!VOICE) { console.error("VOICE: the voice model for PIPER"); process.exit(1); }

/** a slow scroll, as a person reads */
async function glide(p, by) { await p.evaluate(async (by) => { const s = scrollY, t0 = performance.now(); await new Promise((done) => { const f = (n) => { const t = Math.min(1, (n - t0) / 1400); scrollTo(0, s + by * (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)); t < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); }, by); }
/** the pointer moves to a tab and clicks it */
async function tab(p, name) {
  const el = p.getByRole("tab", { name }).first(); if (!(await el.count())) return;
  const b = await el.boundingBox(); if (!b) return;
  await p.evaluate(({ x, y }) => window.__cursor?.(x, y), { x: b.x + b.width / 2, y: b.y + b.height / 2 }); await sleep(700);
  await el.click(); await p.evaluate(() => window.__ripple?.()); await sleep(300);
}

const OVERLAY = () => {
  if (document.getElementById("__film")) return;
  const s = document.createElement("style");
  s.textContent = `#__film{position:fixed;inset-inline:0;bottom:34px;display:flex;justify-content:center;z-index:2147483647;pointer-events:none}
  #__film span{max-width:80%;background:rgb(10 31 59/.86);color:#fff;font:600 26px/1.5 "IBM Plex Sans Arabic",Inter,sans-serif;padding:12px 26px;border-radius:14px;direction:rtl;text-align:center;box-shadow:0 10px 30px rgb(8 28 56/.3)}
  #__cur{position:fixed;width:22px;height:22px;border-radius:50%;background:rgb(255 255 255/.85);border:2px solid #16406f;box-shadow:0 2px 10px rgb(8 28 56/.35);z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%);transition:left .6s cubic-bezier(.3,.7,.2,1),top .6s cubic-bezier(.3,.7,.2,1);left:-40px;top:-40px}
  #__cur.r{animation:__r .45s ease-out}@keyframes __r{0%{box-shadow:0 0 0 0 rgb(22 64 111/.5)}100%{box-shadow:0 0 0 22px rgb(22 64 111/0)}}`;
  document.head.appendChild(s);
  const d = document.createElement("div"); d.id = "__film"; d.innerHTML = "<span></span>"; document.body.appendChild(d);
  const c = document.createElement("div"); c.id = "__cur"; document.body.appendChild(c);
  window.__cursor = (x, y) => { c.style.left = x + "px"; c.style.top = y + "px"; };
  window.__ripple = () => { c.classList.remove("r"); void c.offsetWidth; c.classList.add("r"); };
  window.__caption = (t) => { d.firstChild.textContent = t; d.style.display = t ? "flex" : "none"; };
};

(async () => {
  fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
  // 1. the narration, line by line
  SCENES.forEach((s, i) => {
    const wav = path.join(OUT, `say-${i}.wav`);
    execFileSync(PIPER, ["-m", VOICE, "-f", wav, "--length-scale", "1.08", "--sentence-silence", "0.25"], { input: s.say });
    s.wav = wav; s.secs = wavSeconds(wav);
  });
  // 2. the screen
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  const p = await ctx.newPage();
  await p.goto(B + "/verify/"); await p.evaluate(() => { localStorage.clear(); localStorage.setItem("lang", "ar"); });
  const cdp = await ctx.newCDPSession(p);
  const frames = []; let n = 0;
  cdp.on("Page.screencastFrame", async (f) => {
    const file = path.join(OUT, "frames", `f${String(n++).padStart(6, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, "base64")); frames.push({ file, t: f.metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  const marks = [];
  let session;
  for (const [i, s] of SCENES.entries()) {
    if (s.as !== undefined && s.as !== session) {
      session = s.as;
      await p.evaluate((ss) => { if (ss) localStorage.setItem("sila_session", JSON.stringify({ ...ss, exp: Date.now() + 36e5 })); else localStorage.removeItem("sila_session"); }, session);
    }
    if (i === 0) await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    const t0 = Date.now() / 1000; marks.push({ t: t0, wav: s.wav });
    // the page loads under the caption, then the scene plays out for as long as its line
    const playing = (async () => { await s.go(p, B); })();
    const caption = (async () => { for (let k = 0; k < 30; k++) { await sleep(150); await p.evaluate(OVERLAY).catch(() => {}); await p.evaluate((c) => window.__caption?.(c), s.cap).catch(() => {}); } })();
    await playing; await caption;
    const left = s.secs + 0.6 - (Date.now() / 1000 - t0);
    if (left > 0) { await p.evaluate(OVERLAY); await p.evaluate((c) => window.__caption(c), s.cap); await sleep(left * 1000); }
  }
  await sleep(500);
  await cdp.send("Page.stopScreencast"); const tEnd = Date.now() / 1000;
  await br.close(); srv.close();
  // 3. the frames as a video at their own times; the lines laid on at their scenes' starts
  const t0 = frames[0].t;
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${(((frames[i + 1]?.t ?? tEnd) - f.t)).toFixed(4)}`).join("\n") + `\nfile '${frames.at(-1).file}'\n`;
  fs.writeFileSync(path.join(OUT, "frames.txt"), list);
  const inputs = marks.flatMap((m) => ["-i", m.wav]);
  const delays = marks.map((m, i) => `[${i + 1}:a]adelay=${Math.max(0, Math.round((m.t - t0) * 1000))}:all=1[a${i}]`).join(";");
  const mix = `${delays};${marks.map((_, i) => `[a${i}]`).join("")}amix=inputs=${marks.length}:normalize=0,apad[aout]`;
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(OUT, "frames.txt"), ...inputs,
    "-filter_complex", mix, "-map", "0:v", "-map", "[aout]", "-shortest",
    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
    path.join(OUT, `${ACTOR}-ar.mp4`)]);
  console.log(`frames ${frames.length}, ${(tEnd - t0).toFixed(1)}s, scenes ${SCENES.map((s) => s.secs.toFixed(1)).join(" ")}`);
})().catch((e) => { console.error(e); process.exit(1); });
