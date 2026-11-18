// The home page's film and sign-in's. The film plays for as long as the visitor watches it: the site slides up over it
// only on the visitor's first move (a scroll, a swipe, a key, a tap), the whole way in one movement. With every <video>
// refused, as iOS Low Power Mode refuses them, the film plays as its own frames on a canvas, at the video's 24 fps and
// full size, starting while they download; without a decoder for them, the still stays. A video that is only slow to
// load stays the video.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || path.resolve(__dirname, "../../out"), OUT = "film";
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json", ".bin": "application/octet-stream" };
/** frame streams served slowly (about a mobile connection), and when each finished arriving */
let slowFrames = false; const arrived = {};
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  const name = path.basename(f);
  if (slowFrames && f.endsWith(".bin")) {
    const all = fs.readFileSync(f); let at = 0;
    const next = () => { if (at >= all.length) { arrived[name] = Date.now(); return r.end(); } r.write(all.subarray(at, at + 32768)); at += 32768; setTimeout(next, 100); };
    return next();
  }
  fs.createReadStream(f).on("end", () => { arrived[name] = Date.now(); }).pipe(r);
}).listen(0);
/** the frame streams as the page reads them: every frame indexed, keyframes where the index says, the H.264 decoder's
 * description well formed (SPS and PPS, High profile's extension) */
function streamsOk(ok) {
  for (const name of ["sea-phone", "sea-desk"]) {
    const R = path.join(ROOT, "media/reel", name);
    const ix = JSON.parse(fs.readFileSync(R + ".frames.json", "utf8")), bin = fs.readFileSync(R + ".frames.bin");
    const d = Buffer.from(ix.description, "base64"), sl = d.readUInt16BE(6), sps = d.subarray(8, 8 + sl), pl = d.readUInt16BE(9 + sl);
    ok(ix.codec === "avc1.640029" && d[0] === 1 && (sps[0] & 0x1f) === 7 && d[8 + sl] === 1 && (d[11 + sl] & 0x1f) === 8 && d.subarray(11 + sl + pl).equals(Buffer.from([0xfd, 0xf8, 0xf8, 0])),
      `${name}: H.264 High 4.1, its SPS and PPS as the decoder's description`);
    let off = 0, frames = 0, idr = [];
    for (const [i, size] of ix.sizes.entries()) {
      let j = off; const types = [];
      while (j < off + size) { const n = bin.readUInt32BE(j); types.push(bin[j + 4] & 0x1f); j += 4 + n; }
      if (j !== off + size) break;
      if (types.includes(5)) idr.push(i);
      off += size; frames++;
    }
    ok(frames === 288 && off === bin.length && ix.fps === 24, `${name}: 288 frames at 24 fps, 12 s, every one whole (${frames})`);
    ok(JSON.stringify(idr) === JSON.stringify(ix.keys) && ix.keys[0] === 0, `${name}: a keyframe every 2 s, where the index says (${idr.join(", ")})`);
    const av1 = JSON.parse(fs.readFileSync(R + ".frames-av1.json", "utf8"));
    ok(av1.sizes.length === 288 && av1.sizes.reduce((a, b) => a + b, 0) === fs.statSync(R + ".frames-av1.bin").size && av1.keys[0] === 0, `${name}: the same 288 frames as AV1`);
  }
}
const PHONE = { width: 390, height: 760 }, DESK = { width: 1280, height: 800 };
const sizes = [["phone", PHONE], ["desk", DESK]];
const context = (browser, name, vp) => browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: name === "phone", hasTouch: name === "phone" });
/** every <video> refused, as iOS Low Power Mode refuses them; each frame painted on a canvas counted */
const refuseVideo = () => {
  HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException("refused", "NotAllowedError")); };
  window.__painted = 0;
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (this.canvas.classList.contains("film-frames")) window.__painted++; return draw.apply(this, a); };
};
(async () => {
  const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch();
  let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
  const sheetTop = (p) => p.evaluate(() => innerHeight);
  streamsOk(ok);

  // the video plays, and nothing moves the page until the visitor does; then one move takes the site up the whole way
  for (const [name, vp] of sizes) for (const how of name === "phone" ? ["swipe", "tap"] : ["wheel", "key"]) {
    const ctx = await context(browser, name, vp); const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(base + "/", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => (document.querySelector("video.film-video")?.currentTime ?? 0) > 0.5, null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(4500);
    ok(await p.evaluate(() => scrollY === 0), `${name} ${how}: after 5 s on its own, the film still fills the screen (no slide by itself)`);
    ok(await p.evaluate(() => (document.querySelector("video.film-video")?.currentTime ?? 0) > 3), `${name} ${how}: the video plays the whole time`);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".site-header")).visibility === "hidden"), `${name} ${how}: no header over the film`);
    if (how === "wheel") { await p.mouse.move(vp.width / 2, vp.height / 2); await p.mouse.wheel(0, 120); }
    else if (how === "key") await p.keyboard.press("ArrowDown");
    else if (how === "tap") await p.touchscreen.tap(vp.width / 2, vp.height / 3);
    else await p.evaluate(({ w, h }) => {
      const t = (y) => new Touch({ identifier: 1, target: document.body, clientX: w / 2, clientY: y });
      document.body.dispatchEvent(new TouchEvent("touchstart", { touches: [t(h * 0.7)], bubbles: true, cancelable: true }));
      for (const y of [h * 0.68, h * 0.64, h * 0.6]) document.body.dispatchEvent(new TouchEvent("touchmove", { touches: [t(y)], bubbles: true, cancelable: true }));
      document.body.dispatchEvent(new TouchEvent("touchend", { touches: [], bubbles: true, cancelable: true }));
    }, { w: vp.width, h: vp.height });
    await p.waitForTimeout(1800);
    const top = await sheetTop(p), y = await p.evaluate(() => scrollY);
    ok(Math.abs(y - top) <= 2, `${name} ${how}: one move takes the site up the whole way (scroll ${y}, sheet at ${top})`);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".site-header")).visibility === "visible"), `${name} ${how}: the header is in`);
    ok(await p.evaluate(() => document.querySelector("video.film-video")?.paused === true), `${name} ${how}: covered, the video pauses`);
    if (how === "wheel" || how === "swipe") await p.screenshot({ path: path.join(OUT, `${name}-after-${how}.png`) });
    ok(!errs.length, `${name} ${how}: no errors ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }

  // every <video> refused: the film's own frames on a canvas, at 24 fps and full size, on the home page and sign-in; the
  // video's own H.264 frames asked for first (this test browser has no H.264, so it plays the same frames as AV1)
  for (const [name, vp] of sizes) for (const route of ["/", "/login/"]) {
    const ctx = await context(browser, name, vp);
    await ctx.addInitScript(refuseVideo);
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    const asked = []; p.on("request", (r) => { if (/\/media\/reel\/.*\.(frames|webp)/.test(r.url())) asked.push(path.basename(r.url())); });
    await p.goto(base + route, { waitUntil: "domcontentloaded" });
    const cv = p.locator("canvas.film-frames");
    await cv.waitFor({ state: "attached", timeout: 8000 }).catch(() => {});
    ok(await cv.count() === 1, `${name} ${route}: the refused video gives way to the film's frames on a canvas`);
    await p.waitForFunction(() => window.__painted > 5, null, { timeout: 12000 }).catch(() => {});
    const size = await cv.evaluate((c) => [c.width, c.height]).catch(() => [0, 0]);
    ok(size[0] === (name === "phone" ? 1080 : 1920) && size[1] === (name === "phone" ? 1920 : 1080), `${name} ${route}: at the video's full size (${size.join("×")})`);
    const n0 = await p.evaluate(() => window.__painted); await p.waitForTimeout(3000); const n1 = await p.evaluate(() => window.__painted);
    const fps = (n1 - n0) / 3;
    ok(fps >= 20 && fps <= 25, `${name} ${route}: at the video's 24 fps (${fps.toFixed(1)} frames a second)`);
    const box = await cv.boundingBox();
    const clip = { x: 0, y: 0, width: Math.min(box?.width ?? vp.width, vp.width), height: Math.min(box?.height ?? vp.height, vp.height) };
    const a = await p.screenshot({ clip }); await p.waitForTimeout(700); const b = await p.screenshot({ clip });
    ok(!a.equals(b), `${name} ${route}: it moves`);
    fs.writeFileSync(path.join(OUT, `${name}${route === "/" ? "-home" : "-login"}-frames.png`), a);
    ok(asked[0] === `sea-${name}.frames.json` && !asked.some((u) => u.endsWith(".webp")) && asked.filter((u) => u.endsWith(".bin")).length === 1,
      `${name} ${route}: the video's H.264 frames asked for first, one stream downloaded (${asked.join(", ")})`);
    if (route === "/") {
      ok(await p.evaluate(() => scrollY === 0), `${name} /: no slide by itself`);
      await p.mouse.move(vp.width / 2, vp.height / 2); await p.mouse.wheel(0, 120); await p.waitForTimeout(1800);
      const c0 = await p.evaluate(() => window.__painted); await p.waitForTimeout(1000); const c1 = await p.evaluate(() => window.__painted);
      ok(c1 - c0 <= 1, `${name} /: covered, the frames stop (${c1 - c0} painted in a second)`);
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1200);
      const d0 = await p.evaluate(() => window.__painted); await p.waitForTimeout(1000); const d1 = await p.evaluate(() => window.__painted);
      ok(d1 - d0 >= 15, `${name} /: uncovered, they play again (${d1 - d0} in a second)`);
    }
    ok(!errs.length, `${name} ${route}: no errors ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }

  // refused, over a slow connection: the frames start playing while they download, as the video does
  slowFrames = true;
  for (const [name, vp] of sizes) {
    const ctx = await context(browser, name, vp);
    await ctx.addInitScript(refuseVideo);
    const p = await ctx.newPage();
    delete arrived[`sea-${name}.frames-av1.bin`];
    await p.goto(base + "/", { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => window.__painted > 5, null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => window.__painted > 5) && !arrived[`sea-${name}.frames-av1.bin`], `${name}: over a slow connection, the film plays before its frames have all arrived`);
    await p.waitForTimeout(3000);
    const n0 = await p.evaluate(() => window.__painted); await p.waitForTimeout(2000); const n1 = await p.evaluate(() => window.__painted);
    ok(n1 - n0 >= 10, `${name}: and goes on as they arrive (${n1 - n0} frames in 2 s)`);
    await ctx.close();
  }
  slowFrames = false;

  // refused and no decoder for the frames: the still stays, and nothing else is fetched in its place
  for (const [name, vp] of sizes) {
    const ctx = await context(browser, name, vp);
    await ctx.addInitScript(refuseVideo);
    await ctx.addInitScript(() => { delete window.VideoDecoder; delete window.EncodedVideoChunk; });
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    const asked = []; p.on("request", (r) => { if (/\/media\/reel\/.*\.(frames|webp)/.test(r.url())) asked.push(r.url()); });
    await p.goto(base + "/login/", { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(4000);
    ok(await p.evaluate((n) => [...document.images].some((i) => i.currentSrc.endsWith(`/media/reel/sea-${n}.jpg`) && i.complete && i.naturalWidth > 0), name), `${name}: without a decoder, the film's still`);
    ok(!asked.length && !errs.length, `${name}: nothing else fetched in its place, no errors ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }

  // a video that is slow to arrive is waited for, not swapped for anything else
  for (const [name, vp] of sizes) {
    const ctx = await context(browser, name, vp); const p = await ctx.newPage();
    await p.route("**/*.mp4", async (r) => { await new Promise((ok) => setTimeout(ok, 4500)); await r.continue().catch(() => {}); });
    await p.goto(base + "/login/", { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(3800);
    ok(await p.locator("canvas.film-frames").count() === 0 && await p.locator("video.film-video").count() === 1, `${name} slow video: still the video after 3.8 s`);
    await p.waitForFunction(() => { const v = document.querySelector("video.film-video"); return v && v.currentTime > 0.2; }, null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => (document.querySelector("video.film-video")?.currentTime ?? 0) > 0.2), `${name} slow video: it plays once it arrives`);
    await ctx.close();
  }
  await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
