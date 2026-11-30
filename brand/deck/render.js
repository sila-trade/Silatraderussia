// Prints deck.html to a 1920x1080-per-page PDF with Chromium, plus PNG previews of every slide.
// Run from this folder: NODE_PATH=$(npm root -g) node render.js [--previews]; DECK=plan prints plan.html (the business plan),
// DECK=plan-ar its Arabic (plan-ar.html, from DECK_LANG=ar python3 build_plan.py), DECK=plan-ru the plan for Russia (plan-ru.html, from build_plan_ru.py); DECK=plan-kw the plan for Kuwait in the same form (plan-kw.html, from build_plan_kw.py) and DECK=plan-kw-ar its Arabic; DECK=gov and DECK=gov-ar the deck for government, DECK=broker and DECK=broker-ar the deck for customs brokers, DECK=timeline and DECK=timeline-ar the action plan
// Every deck keeps Chromium's own text, so it selects line by line as it reads, and each wrapped paragraph is one text
// object, as a word processor writes it (onebox.py). copyable() below, which redrew wrapped paragraphs as outlines under
// one invisible line, made a paragraph select only as a whole: COPY_WHOLE=1 still turns it on for a deck.
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const os = require("os");
const path = require("path");
const fs = require("fs");

// A PDF keeps text line by line, so a wrapped paragraph copies with a break at every line end. Each paragraph that wraps
// is drawn instead as the outlines of the glyphs Chromium set (copytext.py reads them from a probe print), and its text is
// put on one invisible line over the same box, in a font as tall as the paragraph: it looks the same, pressing anywhere
// in it lands on its text, and copying gives the paragraph unbroken. Text on one line stays as it is.
async function copyable(page, here) {
  const texts = await page.evaluate(() => {
    const inline = (el) => getComputedStyle(el).display === "inline";
    const out = [];
    document.querySelectorAll("section.slide").forEach((slide, si) => {
      const byBlock = new Map();
      const w = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.data.trim() || n.parentElement.closest("svg")) continue;
        let b = n.parentElement;
        while (inline(b)) b = b.parentElement;
        if (!byBlock.has(b)) byBlock.set(b, []);
        byBlock.get(b).push(n);
      }
      for (const [b, nodes] of byBlock) {
        const rects = nodes.flatMap((n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0); });
        const tol = Math.min(...nodes.map((n) => parseFloat(getComputedStyle(n.parentElement).fontSize))) / 2;
        const lines = [];
        for (const r of rects) { const m = (r.top + r.bottom) / 2; if (!lines.some((x) => Math.abs(x - m) < tol)) lines.push(m); }
        if (lines.length < 2) continue;
        // the block's own text in order (a block inside it keeps its own; a line break is a space)
        let text = "";
        const walk = (el) => { for (const c of el.childNodes) { if (c.nodeType === 3) text += c.data; else if (c.nodeName === "BR") text += " "; else if (c.nodeType === 1 && inline(c)) walk(c); } };
        walk(b);
        b.dataset.wraps = JSON.stringify({ text: text.replace(/\s+/g, " ").trim(), left: Math.min(...rects.map((r) => r.left)), top: Math.min(...rects.map((r) => r.top)),
          right: Math.max(...rects.map((r) => r.right)), bottom: Math.max(...rects.map((r) => r.bottom)) });
        out.push({ slide: si + 1, text: JSON.parse(b.dataset.wraps).text });
      }
    });
    return out;
  });
  // the probe: only the wrapped paragraphs' own text shows
  const fill = (on) => page.evaluate((on) => {
    const set = (el, v) => (v ? el.style.setProperty("-webkit-text-fill-color", v, "important") : el.style.removeProperty("-webkit-text-fill-color"));
    document.querySelectorAll("section.slide").forEach((s) => set(s, on ? "transparent" : null));
    let st = document.getElementById("probe");
    if (on && !st) { st = document.head.appendChild(document.createElement("style")); st.id = "probe"; st.textContent = "svg text,svg tspan{fill:transparent!important}"; }
    if (!on && st) st.remove();
    for (const b of document.querySelectorAll("[data-wraps]")) {
      set(b, on ? "currentcolor" : "transparent");
      for (const d of b.querySelectorAll("*")) if (!d.dataset.wraps && getComputedStyle(d).display !== "inline") set(d, on ? "transparent" : "currentcolor");
    }
  }, on);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "plan-"));
  await fill(true);
  await page.pdf({ path: path.join(tmp, "probe.pdf"), width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true });
  await fill(false);
  const py = (...a) => execFileSync("python3", [path.join(here, "copytext.py"), ...a], { cwd: here }).toString().trim();
  console.log(py("outline", path.join(tmp, "probe.pdf"), path.join(tmp, "glyphs.json")));
  py("fonts", path.join(tmp, "fonts.json"));
  const layers = JSON.parse(fs.readFileSync(path.join(tmp, "glyphs.json"), "utf8"));
  const fonts = JSON.parse(fs.readFileSync(path.join(tmp, "fonts.json"), "utf8"));
  fs.rmSync(tmp, { recursive: true });
  await page.evaluate(async (fonts) => {
    const st = document.head.appendChild(document.createElement("style"));
    st.textContent = Object.entries(fonts).map(([r, b]) => `@font-face{font-family:"SilaCopy ${r}";src:url(data:font/ttf;base64,${b}) format("truetype")}`).join("");
    await Promise.all(Object.keys(fonts).map((r) => document.fonts.load(`100px "SilaCopy ${r}"`)));
  }, fonts);
  const boxes = await page.evaluate(([layers, heights]) => {
    const boxes = [];
    const slides = document.querySelectorAll("section.slide");
    if (slides.length !== layers.length) throw new Error(`${slides.length} slides, ${layers.length} pages`);
    for (const b of document.querySelectorAll("[data-wraps]")) {
      const w = JSON.parse(b.dataset.wraps), h = w.bottom - w.top;
      const t = b.appendChild(document.createElement("span"));
      t.textContent = w.text;
      t.style.cssText = `position:absolute;margin:0;padding:0;border:0;white-space:pre;width:max-content;font:400 100px/normal "SilaCopy ${heights[0]}";` +
        "font-style:normal;letter-spacing:0;word-spacing:0;text-indent:0;text-transform:none;text-align:left;pointer-events:none;" +
        "color:rgba(0,0,0,.004);-webkit-text-fill-color:rgba(0,0,0,.004);transform-origin:0 0";
      // set large (glyph positions round to whole pixels, which would eat the spaces of small text) and scaled down whole
      // to the paragraph's width, in the font as tall as fits the paragraph; Chromium leaves out glyphs over about 500px
      const fit = (w.right - w.left) / t.getBoundingClientRect().width;
      const tall = heights.filter((r) => r <= h / (100 * fit)).pop() ?? heights[0];
      t.style.font = `400 ${Math.min(100, 400 / tall)}px/normal "SilaCopy ${tall}"`;
      const k = (w.right - w.left) / t.getBoundingClientRect().width;
      // laid out from the slide's top and moved down by the transform: a box that reaches past the page's foot before
      // it is scaled goes to the next page, where the slide clips it
      const cb = t.offsetParent, r = cb.getBoundingClientRect(), sl = t.closest("section.slide").getBoundingClientRect(), top = sl.top;
      t.style.left = `${w.left - r.left - cb.clientLeft}px`;
      t.style.top = `${top - r.top - cb.clientTop}px`;
      t.style.transform = `translateY(${w.top - top + (h - t.getBoundingClientRect().height * k) / 2}px) scale(${k})`;
      boxes.push([w.left - sl.left, w.top - top, w.right - w.left, h].map(Math.round));
    }
    slides.forEach((s, i) => {
      if (!layers[i]) return;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 1920 1080");
      svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:visible");
      svg.innerHTML = layers[i];
      s.appendChild(svg);
    });
    return boxes;
  }, [layers, Object.keys(fonts).map(Number).sort((a, b) => a - b)]);
  // for checking the PDF: each paragraph's slide, text and box on the slide (CSS px)
  if (process.env.COPY_LOG) fs.writeFileSync(process.env.COPY_LOG, JSON.stringify(texts.map((t, i) => ({ ...t, box: boxes[i] }))));
  console.log("paragraphs copyable", texts.length);
}

/** Every paragraph that wraps, as printed: its slide, its box on the slide (CSS px) and its text in one line. */
async function wrapped(page) {
  return page.evaluate(() => {
    const inline = (el) => getComputedStyle(el).display === "inline";
    const out = [];
    document.querySelectorAll("section.slide").forEach((slide, si) => {
      const byBlock = new Map();
      const w = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.data.trim() || n.parentElement.closest("svg")) continue;
        let b = n.parentElement;
        while (inline(b)) b = b.parentElement;
        if (!byBlock.has(b)) byBlock.set(b, []);
        byBlock.get(b).push(n);
      }
      const top = slide.getBoundingClientRect().top;
      for (const [b, nodes] of byBlock) {
        const rects = nodes.flatMap((n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0); });
        if (!rects.length) continue;
        let text = "";
        const walk = (el) => { for (const c of el.childNodes) { if (c.nodeType === 3) text += c.data; else if (c.nodeName === "BR") text += " "; else if (c.nodeType === 1 && inline(c)) walk(c); } };
        walk(b);
        out.push({ slide: si, text: text.replace(/\s+/g, " ").trim(), top: Math.min(...rects.map((r) => r.top)) - top, bottom: Math.max(...rects.map((r) => r.bottom)) - top,
          left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)) });
      }
    });
    return out;
  });
}

(async () => {
  const here = __dirname;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const deck = process.env.DECK || "deck";
  await page.goto("file://" + path.join(here, `${deck}.html`), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const out = path.join(here, { plan: "Sila-Business-Plan.pdf", "plan-ar": "Sila-Business-Plan-AR.pdf", gov: "Sila-for-Government.pdf", "gov-ar": "Sila-for-Government-AR.pdf", broker: "Sila-for-Brokers.pdf", "broker-ar": "Sila-for-Brokers-AR.pdf", timeline: "Sila-Timeline.pdf", "timeline-ar": "Sila-Timeline-AR.pdf", "plan-ru": "Sila-Business-Plan-RU.pdf", "plan-kw": "Sila-Business-Plan-KW.pdf", "plan-kw-ar": "Sila-Business-Plan-KW-AR.pdf" }[deck] || "Sila-Trusted-Trade-Lane.pdf");
  if (process.env.COPY_WHOLE && (deck === "plan" || deck === "gov" || deck === "broker")) await copyable(page, here);  // the copy fonts are Inter's, so the Arabic keeps Chromium's own text
  // the timeline is one page, taller than a slide: printed at its own height, its paragraphs left as printed
  const tall = /^timeline/.test(deck);
  const paras = process.env.COPY_WHOLE || tall ? [] : await wrapped(page);
  const height = tall ? `${await page.$eval("section.slide", (s) => s.offsetHeight)}px` : "1080px";
  await page.pdf({ path: out, width: "1920px", height, printBackground: true, preferCSSPageSize: true });
  // each wrapped paragraph as one text object (onebox.py)
  if (paras.length) {
    const tmp = path.join(os.tmpdir(), `paras-${process.pid}.json`);
    fs.writeFileSync(tmp, JSON.stringify(paras));
    console.log(execFileSync("python3", [path.join(here, "onebox.py"), out, tmp, out], { cwd: here }).toString().trim());
    fs.rmSync(tmp);
  }
  console.log("PDF", out, (fs.statSync(out).size / 1e6).toFixed(1) + " MB");
  if (process.argv.includes("--previews")) {
    const dir = path.join(here, /^(plan|gov|broker|timeline)/.test(deck) ? `previews-${deck}` : "previews");
    fs.mkdirSync(dir, { recursive: true });
    const n = await page.$$eval("section.slide", (s) => s.length);
    for (let i = 0; i < n; i++) {
      const el = (await page.$$("section.slide"))[i];
      await el.screenshot({ path: path.join(dir, `slide-${String(i + 1).padStart(2, "0")}.png`) });
    }
    console.log("previews", n);
  }
  await browser.close();
})();
