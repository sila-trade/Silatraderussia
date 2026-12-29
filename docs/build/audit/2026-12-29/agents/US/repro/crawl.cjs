// US crawl: every page a user can reach, by following every link the shell and each page offer (BFS), plus each file's
// pages; each tab of a page clicked. Records what each page shows and the inspection metrics; screenshots per page.
// Usage: node crawl.cjs <userKey|all> [combos]   (combos: ru-1440,ru-1280,ru-390,en-1440,en-1280,en-390)
// Reads users.json. Writes out/<user>/<combo>.jsonl and shots/<user>/<combo>/<slug>.jpg (viewport) + full/<slug>.jpg (ru-1440)
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const fs = require("fs"), path = require("path");
const B = process.env.BASE || "http://localhost:8204", PW = process.env.FIXTURE_PASSWORD;
const OUT = path.join(__dirname, "out"), SH = path.join(__dirname, "shots");
const USERS = JSON.parse(fs.readFileSync(path.join(__dirname, "users.json"), "utf8"));
const ALL_COMBOS = ["ru-1440", "ru-1280", "ru-390", "en-1440", "en-1280", "en-390"];
const TAB_COMBOS = new Set((process.env.TAB_COMBOS || "ru-1440,ru-390,en-1440").split(","));
const MAXP = +(process.env.MAXP || 160);
const slug = (s) => s.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 90) || "home";
const PUBLIC = /^\/($|about|contact|faq|privacy|terms|solutions|platform|ebl-rulebook|show|analytics)/;

async function signIn(p, user) {
  await p.goto(B + "/login/");
  await p.locator("#kc-form-login").waitFor({ timeout: 30000 });
  await p.fill("#username", user); await p.fill("#password", PW); await p.click("#kc-login");
  await p.waitForURL((u) => !String(u).includes(":8284"), { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(2500);
}

const INSPECT = () => {
  const W = window.innerWidth, H = window.innerHeight;
  const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none"; };
  const txt = (e) => (e.innerText || e.value || e.getAttribute("aria-label") || e.getAttribute("title") || "").replace(/\s+/g, " ").trim();
  const main = document.querySelector("main") || document.body;
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const rgba = (css) => { if (memo.has(css)) return memo.get(css); cx.clearRect(0, 0, 1, 1); cx.fillStyle = "rgba(0,0,0,0)"; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); const d = [...cx.getImageData(0, 0, 1, 1).data]; memo.set(css, d); return d; };
  const lum = (css) => { const d = rgba(css); const [r, g, b] = d.slice(0, 3).map((v) => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const alpha = (css) => rgba(css)[3] / 255;
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && alpha(c) > 0.5) return c; } return "rgb(255,255,255)"; };
  const out = { issues: [] };
  out.title = document.title;
  out.h1 = [...document.querySelectorAll("h1")].filter(vis).map(txt);
  out.headings = [...main.querySelectorAll("h1,h2,h3")].filter(vis).map((e) => ({ t: e.tagName, s: txt(e), w: getComputedStyle(e).fontWeight, tt: getComputedStyle(e).textTransform, fs: getComputedStyle(e).fontStyle, ff: getComputedStyle(e).fontFamily, y: Math.round(e.getBoundingClientRect().top + scrollY) }));
  out.buttons = [...main.querySelectorAll("button,[role=button]")].filter(vis).map((e) => ({ s: txt(e).slice(0, 120), dis: e.disabled || e.getAttribute("aria-disabled") === "true", y: Math.round(e.getBoundingClientRect().top + scrollY), h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width), primary: /bg-accent|bg-fg|primary|bg-ink/.test(String(e.className)) }));
  out.links = [...document.querySelectorAll("a[href]")].filter(vis).map((e) => ({ s: txt(e).slice(0, 100), href: e.getAttribute("href"), inMain: main.contains(e) }));
  out.tabs = [...main.querySelectorAll("[role=tab]")].filter(vis).map(txt);
  const labelFor = (e) => { if (e.labels && e.labels.length) return txt(e.labels[0]); return e.getAttribute("aria-label") || e.getAttribute("placeholder") || ""; };
  out.fields = [...main.querySelectorAll("input,select,textarea")].filter((e) => vis(e) && e.type !== "hidden").map((e) => ({ type: e.type || e.tagName.toLowerCase(), label: (labelFor(e) || "").slice(0, 100), req: e.required, named: !!(e.labels?.length || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.getAttribute("title")) }));
  out.badges = [...main.querySelectorAll("[class*=rounded-full],[class*=badge]")].filter((e) => vis(e) && txt(e) && txt(e).length < 40 && e.children.length < 3).map(txt).slice(0, 60);
  out.text = (main.innerText || "").slice(0, 6000);
  out.bodyText = (document.body.innerText || "").slice(0, 12000);
  out.scrollX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  out.height = document.documentElement.scrollHeight;
  // design
  const els = [...document.querySelectorAll("body *")].filter(vis);
  const textEls = els.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1));
  const caps = textEls.filter((e) => getComputedStyle(e).textTransform === "uppercase").map(txt).filter(Boolean);
  if (caps.length) out.issues.push({ k: "allcaps", n: caps.length, ex: [...new Set(caps)].slice(0, 6) });
  const ital = textEls.filter((e) => getComputedStyle(e).fontStyle === "italic").map(txt).filter(Boolean);
  if (ital.length) out.issues.push({ k: "italic", n: ital.length, ex: [...new Set(ital)].slice(0, 6) });
  const fonts = new Set(textEls.slice(0, 400).map((e) => getComputedStyle(e).fontFamily.split(",")[0].replace(/["']/g, "").trim()));
  const nonInter = [...fonts].filter((f) => !/inter|ui-monospace|mono|menlo|courier|consolas|sfmono/i.test(f));
  if (nonInter.length) out.issues.push({ k: "font", ex: nonInter });
  out.fonts = [...fonts];
  const spaced = textEls.filter((e) => { const c = getComputedStyle(e); const ls = parseFloat(c.letterSpacing); return !isNaN(ls) && ls > 0.06 * parseFloat(c.fontSize); }).map(txt).filter(Boolean);
  if (spaced.length) out.issues.push({ k: "letterspaced", n: spaced.length, ex: [...new Set(spaced)].slice(0, 6) });
  const dark = els.filter((e) => { const r = e.getBoundingClientRect(); if (r.width * r.height < 30000) return false; const c = getComputedStyle(e).backgroundColor; if (alpha(c) < 0.5) return false; const l = lum(c); return l !== null && l < 0.12; }).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(" ").slice(0, 3).join(".")}`);
  if (dark.length) out.issues.push({ k: "dark", n: dark.length, ex: dark.slice(0, 4) });
  const lowWeight = out.headings.filter((h) => +h.w < 600).map((h) => `${h.t}:${h.s}`);
  if (lowWeight.length) out.issues.push({ k: "heading-weight", ex: lowWeight.slice(0, 6) });
  // contrast
  const lowC = [];
  for (const e of textEls.slice(0, 600)) {
    const c = getComputedStyle(e); const fg = lum(c.color), bg = lum(bgOf(e)); if (fg === null || bg === null) continue;
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05); const size = parseFloat(c.fontSize); const bold = +c.fontWeight >= 700;
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    if (ratio < need && alpha(c.color) > 0.3) lowC.push(`${ratio.toFixed(2)} ${Math.round(size)}px "${txt(e).slice(0, 40)}"`);
  }
  if (lowC.length) out.issues.push({ k: "contrast", n: lowC.length, ex: [...new Set(lowC)].slice(0, 8) });
  // access
  const unnamedBtn = [...document.querySelectorAll("button,[role=button],a[href]")].filter((e) => vis(e) && !txt(e) && !e.querySelector("img[alt]:not([alt=''])")).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(" ").slice(0, 3).join(".")}`);
  if (unnamedBtn.length) out.issues.push({ k: "unnamed-control", n: unnamedBtn.length, ex: unnamedBtn.slice(0, 5) });
  const unnamedField = out.fields.filter((f) => !f.named && !f.label).map((f) => f.type);
  if (unnamedField.length) out.issues.push({ k: "unlabelled-field", n: unnamedField.length, ex: unnamedField.slice(0, 5) });
  const clickDivs = els.filter((e) => getComputedStyle(e).cursor === "pointer" && !e.closest("a,button,label,input,select,textarea,summary,[role=button],[role=tab],[role=link],[role=option],[role=menuitem],[tabindex]") && !["A", "BUTTON", "INPUT", "SELECT", "LABEL", "SUMMARY", "TEXTAREA"].includes(e.tagName)).map((e) => `${e.tagName.toLowerCase()} "${txt(e).slice(0, 40)}"`);
  if (clickDivs.length) out.issues.push({ k: "pointer-not-focusable", n: clickDivs.length, ex: clickDivs.slice(0, 5) });
  if (W < 500) {
    const small = [...document.querySelectorAll("main button, main a[href], main input, main select, main [role=tab]")].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 24 || r.width < 24) && e.type !== "checkbox" && e.type !== "radio"; }).map((e) => `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} "${txt(e).slice(0, 30)}"`);
    if (small.length) out.issues.push({ k: "tap-target<24", n: small.length, ex: small.slice(0, 6) });
    const mid = [...document.querySelectorAll("main button, main a[href], main [role=tab]")].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return r.height >= 24 && r.height < 40; }).length;
    out.tap40 = mid;
  }
  // truncated with ellipsis
  const cut = els.filter((e) => getComputedStyle(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1).map(txt).filter(Boolean);
  if (cut.length) out.issues.push({ k: "ellipsis-cut", n: cut.length, ex: [...new Set(cut)].slice(0, 6) });
  const clamp = els.filter((e) => { const c = getComputedStyle(e); return c.webkitLineClamp && c.webkitLineClamp !== "none" && e.scrollHeight > e.clientHeight + 2; }).map(txt).filter(Boolean);
  if (clamp.length) out.issues.push({ k: "clamped", n: clamp.length, ex: [...new Set(clamp)].slice(0, 4) });
  // above the fold
  const acts = out.buttons.filter((b) => !b.dis && b.s);
  out.firstAction = acts.length ? acts.sort((a, b) => a.y - b.y)[0] : null;
  out.primaryY = (out.buttons.find((b) => b.primary) || {}).y ?? null;
  out.h1y = out.headings.length ? out.headings[0].y : null;
  out.foldH = H;
  return out;
};

const PAST = /Something went wrong|Application error|could not be found|Unhandled Runtime Error|Что-то пошло не так|Страница не найдена/i;

async function inspect(p, lang, rec) {
  const d = await p.evaluate(INSPECT);
  Object.assign(rec, d);
  // words leaking: Latin in Russian, Cyrillic in English (kept raw, judged later)
  const t = d.bodyText;
  if (lang === "ru") rec.latin = [...new Set((t.match(/\b[A-Za-z][A-Za-z'’-]{2,}\b/g) || []))].slice(0, 200);
  else rec.cyr = [...new Set((t.match(/[А-Яа-яЁё][А-Яа-яЁё-]+/g) || []))].slice(0, 200);
  rec.isoDates = [...new Set(t.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [])].slice(0, 10);
  if (lang === "ru") rec.enNums = [...new Set(t.match(/\b\d{1,3},\d{3}(\.\d+)?\b/g) || [])].slice(0, 10);
  if (lang === "en") rec.ruNums = [...new Set(t.match(/\b\d{1,3} \d{3},\d+\b/g) || [])].slice(0, 10);
  rec.unavailable = (t.match(/[^\n]*(Пока недоступно|Not available yet)[^\n]*/g) || []).slice(0, 10);
  rec.errorScreen = (t.match(PAST) || [null])[0];
}

async function crawlUser(b, key, u, combo) {
  const [lang, w] = combo.split("-"); const width = +w;
  const ctx = await b.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, locale: lang === "ru" ? "ru-RU" : "en-GB", timezoneId: "Europe/Moscow" });
  await ctx.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(`pageerror: ${String(e).slice(0, 160)}`));
  p.on("console", (m) => { if (m.type() === "error") errs.push(`console: ${m.text().slice(0, 160)}`); });
  p.on("response", (r) => { if (r.url().includes("/api/") && r.status() >= 400 && !(r.status() === 401 && r.url().endsWith("/api/auth/me"))) errs.push(`${r.status()} ${r.request().method()} ${r.url().replace(B, "")}`); });
  const dir = path.join(OUT, key); fs.mkdirSync(dir, { recursive: true });
  const sdir = path.join(SH, key, combo); fs.mkdirSync(sdir, { recursive: true });
  const fdir = path.join(SH, key, "full"); fs.mkdirSync(fdir, { recursive: true });
  const jf = path.join(dir, `${combo}.jsonl`); fs.writeFileSync(jf, "");
  let home = null, st = null, extra = {};
  if (u.user) { await signIn(p, u.user); home = p.url().replace(B, ""); }
  if (u.link) { p.link = u.link; }
  const headers = u.link ? { "x-sila-link": u.link } : {};
  try { const r = await (await p.request.get(B + "/api/state", { headers })).json(); st = r.state; extra = { me: r.me }; } catch { }
  const seeds = [...(u.routes || [])];
  if (home && !seeds.includes(home)) seeds.unshift(home);
  const files = (st?.shipments ?? []).map((s) => s.id);
  if (u.file) for (const id of files) for (const f of u.file) seeds.push(f.replace("{id}", id));
  if (u.client) { const clients = Object.values(st?.orgs ?? {}).filter((o) => (st?.mandates ?? []).some((m) => m.importer === o.id)).map((o) => o.id); for (const id of clients) seeds.push(u.client.replace("{id}", id)); }
  const keyOf = (href) => { try { const x = new URL(href, B); if (x.origin !== new URL(B).origin) return null; const q = [...x.searchParams.entries()].filter(([k]) => ["id", "set", "t", "tab"].includes(k)).map(([k, v]) => `${k}=${v}`).join("&"); return x.pathname.replace(/\/?$/, "/") + (q ? "?" + q : ""); } catch { return null; } };
  const queue = seeds.map(keyOf).filter(Boolean), seen = new Set(queue);
  let n = 0;
  while (queue.length && n < MAXP) {
    const route = queue.shift(); n++;
    if (u.user && PUBLIC.test(route) && !u.publicToo) continue;
    if (/\/api\/|logout|sign-?out|\.pdf|\.csv|\.xlsx|download/i.test(route)) { fs.appendFileSync(jf, JSON.stringify({ user: key, combo, route, skipped: "download or api" }) + "\n"); continue; }
    errs.length = 0;
    const rec = { user: key, combo, route, at: new Date().toISOString() };
    try {
      await p.goto(B + route, { waitUntil: "domcontentloaded", timeout: 30000 });
      await p.waitForFunction(() => { const m = document.querySelector("main"); const t = (m || document.body).innerText || ""; return t.length > 40 && !/^\s*(Загрузка|Loading|Подождите|One moment)/.test(t) && !document.querySelector("[aria-busy=true]"); }, null, { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(700);
      rec.landed = p.url().replace(B, "");
      await inspect(p, lang, rec);
      rec.errs = [...new Set(errs)];
      const s = slug(route);
      rec.shot = `${key}/${combo}/${s}.jpg`;
      await p.screenshot({ path: path.join(sdir, `${s}.jpg`), type: "jpeg", quality: 55 });
      if (combo === "ru-1440" || combo === "ru-390") await p.screenshot({ path: path.join(fdir, `${combo}-${s}.jpg`), type: "jpeg", quality: 50, fullPage: true });
      // new links
      for (const l of rec.links) { const k = keyOf(l.href); if (!k || seen.has(k)) continue; if (u.user && PUBLIC.test(new URL(k, B).pathname) && !u.publicToo) continue; seen.add(k); queue.push(k); }
      // tabs
      if (TAB_COMBOS.has(combo) && rec.tabs.length > 1) {
        rec.tabRecs = [];
        const names = rec.tabs;
        for (let i = 0; i < names.length; i++) {
          try {
            const t = p.locator("main [role=tab]").nth(i);
            await t.click({ timeout: 4000 }); await p.waitForTimeout(500);
            errs.length = 0;
            const tr = { tab: names[i] };
            await inspect(p, lang, tr);
            tr.errs = [...new Set(errs)];
            delete tr.bodyText; delete tr.links;
            const ts = `${s}--tab${i}-${slug(names[i].split(" ")[0] || String(i))}`;
            tr.shot = `${key}/${combo}/${ts}.jpg`;
            await p.screenshot({ path: path.join(sdir, `${ts}.jpg`), type: "jpeg", quality: 55 });
            if (combo === "ru-1440" || combo === "ru-390") await p.screenshot({ path: path.join(fdir, `${combo}-${ts}.jpg`), type: "jpeg", quality: 50, fullPage: true });
            rec.tabRecs.push(tr);
            // links inside tabs
            const tl = await p.evaluate(() => [...document.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href")));
            for (const h of tl) { const k = keyOf(h); if (!k || seen.has(k)) continue; seen.add(k); queue.push(k); }
          } catch (e) { rec.tabRecs.push({ tab: names[i], fail: String(e).slice(0, 100) }); }
        }
      }
    } catch (e) { rec.fail = String(e).slice(0, 200); }
    delete rec.bodyText;
    fs.appendFileSync(jf, JSON.stringify(rec) + "\n");
  }
  fs.writeFileSync(path.join(dir, `${combo}.meta.json`), JSON.stringify({ home, files, me: extra.me, visited: n, left: queue.length }, null, 1));
  await ctx.close();
  return n;
}

(async () => {
  const which = process.argv[2] || "all";
  const combos = (process.argv[3] || ALL_COMBOS.join(",")).split(",");
  const keys = which === "all" ? Object.keys(USERS) : which.split(",");
  const b = await chromium.launch();
  for (const key of keys) for (const combo of combos) {
    const t0 = Date.now();
    try { const n = await crawlUser(b, key, USERS[key], combo); console.log(`${key} ${combo}: ${n} pages in ${Math.round((Date.now() - t0) / 1000)} s`); }
    catch (e) { console.log(`${key} ${combo}: FAILED ${String(e).slice(0, 200)}`); }
  }
  await b.close();
})();
