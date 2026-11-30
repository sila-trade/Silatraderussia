// The by-hand review of the live suites (SHOTS=<dir>): every person's window, kept as it changes, to be looked at one by
// one. A window is kept when its page opens or moves, and after every step the suite checks, each time its visible text
// differs from the last kept of that person, so every state each person saw is kept once. <dir>/index.jsonl says, for
// each picture, whose window it is, the step the suite had reached and the address.
//
//   SHOTS=/tmp/shots node tests/e2e-live/everyone.cjs
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DIR = process.env.SHOTS;

// An English word on a Russian screen: a word of the app's own English (any sentence of the core, ru.cjs) standing as
// English stands in a sentence (lowercase, or a capitalised word alone), not in a name (a run of capitalised Latin words:
// "Ningbo Haishu Office Furniture Co., Ltd."), an e-mail or an address, nor written in Latin in Russian practice too
// (Incoterms, currency codes, the ICC's rules). Kept beside each window that has one: there should be none.
const LATIN_IN_PRACTICE = new Set(`exw fca fas fob cfr cif cpt cip dap dpu ddp incoterms usd eur cny rub gbp jpy aed try inr ucp urc isbp
  eucp swift iban bic mt103 mt700 mt760 pdf ebl dcsa sila api erp cmr awb smgs cim eav eam eae teu ldm vin imo iso json xml wco ogrn
  png jpg jpeg http https www com example led`.split(/\s+/));
let VOCAB;
/** the English words a window's text holds where they stand as English */
function leaks(text) {
  // (the app's own words: the demo data the seed writes is data, as a file's is)
  try { VOCAB ??= new Set(Object.entries(require("./ru.cjs").WORDS).filter(([at]) => !/^seed[.:]/.test(at)).map(([, v]) => v).flatMap((v) => v.en.replace(/\{[^{}]*\}/g, " ").match(/\b[a-z][a-z'’-]{2,}/g) ?? [])); }
  catch { return []; }
  const clean = text.replace(/\S+@\S+|https?:\/\/\S+|\b[\w.-]+:\d+\/\S*|\b[\w.-]+\.(example|com|ru|org|net)\b\S*/g, " ");
  const out = new Set();
  // (each run of Latin words, in order: a name is two or more capitalised words together)
  for (const run of clean.match(/[A-Za-z][A-Za-z'’.&-]*(?:,?[ \t]+[A-Za-z][A-Za-z'’.&-]*)*/g) ?? []) {
    const ws = run.split(/,?[ \t]+/), caps = ws.filter((w) => /^[A-Z]/.test(w)).length;
    if (caps >= 2 && caps === ws.filter((w) => w.length > 2).length) continue;
    for (const w of ws) {
      const l = w.replace(/[.’'&-]+$/, "").toLowerCase();
      if (l.length > 2 && VOCAB.has(l) && !LATIN_IN_PRACTICE.has(l)) out.add(w.replace(/[.’'&-]+$/, ""));
    }
  }
  return [...out].sort();
}
/** the runs of Russian words an English window still shows, but for a company's name in «…» (data people gave) */
function russianIn(text) {
  const clean = text.replace(/(?:[А-ЯЁ]{2,4}\s+)?«[^»]*»+/g, " ");
  return [...new Set(clean.match(/[А-Яа-яЁё][А-Яа-яЁё.\-]*(?:[ \t,]+[А-Яа-яЁё][А-Яа-яЁё.\-]*)*/g) ?? [])];
}
const SUITE = path.basename(process.argv[1] ?? "suite", ".cjs");
let n = 0, last = "";
const seen = new Map(), queue = new Map();
if (DIR) fs.mkdirSync(DIR, { recursive: true });

/** keep what `p` shows now, unless it shows what it showed when last kept (one at a time per page) */
function keep(p, who, why) {
  if (!DIR || p.isClosed()) return;
  const prev = queue.get(p) ?? Promise.resolve();
  const next = prev.then(async () => {
    if (p.isClosed()) return;
    await p.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
    const text = await p.evaluate(() => document.body?.innerText ?? "").catch(() => "");
    // (a window someone switched to English from the language menu speaks English: none of it is a leak)
    const chosen = await p.evaluate(() => document.documentElement.lang).catch(() => "ru");
    const url = p.url();
    if (!text.trim() || url === "about:blank") return;
    const h = crypto.createHash("sha1").update(`${url}\n${text}`).digest("hex");
    if (seen.get(p) === h) return;
    const k = ++n, f = `${SUITE}-${String(k).padStart(4, "0")}-${who.replace(/[^\w]+/g, "_")}.png`;
    // (a page that moves while it is taken: once more when it settles; kept only once it is on disk)
    const shot = () => p.screenshot({ path: path.join(DIR, f), fullPage: true }).then(() => true, () => false);
    if (!(await shot())) { await p.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {}); if (p.isClosed() || !(await shot())) return; }
    seen.set(p, h);
    const english = chosen === "en" ? [] : leaks(text);
    fs.appendFileSync(path.join(DIR, "index.jsonl"), `${JSON.stringify({ n: k, suite: SUITE, who, step: last, why, url, file: f, ...(english.length ? { english } : {}) })}\n`);
    if (english.length) fs.appendFileSync(path.join(DIR, "english.txt"), `${f}\t${url}\t${english.join(" ")}\n`);
    // (the window's words beside its picture, to read a check against what the screen said)
    fs.writeFileSync(path.join(DIR, f.replace(/\.png$/, ".txt")), text);
    // (SHOTS_EN=1: the same window turned to English for a moment, as a party abroad reads it, and back: the Russian it
    // still shows, beside the names and data people gave in Russian, is kept in russian.txt: there should be none)
    if (process.env.SHOTS_EN && chosen !== "en") {
      const en = await p.evaluate(async () => {
        const turn = (l) => { localStorage.setItem("lang", l); window.dispatchEvent(new Event("sila-lang")); };
        turn("en"); await new Promise((r) => setTimeout(r, 450));
        const t = document.body?.innerText ?? "";
        turn("ru"); await new Promise((r) => setTimeout(r, 450));
        return t;
      }).catch(() => "");
      // (and Russian again whatever happened meanwhile: a page that moved while it read in English keeps no choice)
      await p.evaluate(() => { localStorage.removeItem("lang"); window.dispatchEvent(new Event("sila-lang")); }).catch(() => {});
      if (en) {
        fs.writeFileSync(path.join(DIR, f.replace(/\.png$/, ".en.txt")), en);
        const ru = russianIn(en);
        if (ru.length) fs.appendFileSync(path.join(DIR, "russian.txt"), `${f}\t${url}\t${ru.join(" | ")}\n`);
      }
    }
  });
  queue.set(p, next.catch(() => {}));
}

module.exports = {
  /** a person's page as it opens: kept each time it moves */
  watch(p, who) {
    if (!DIR) return;
    p.on("framenavigated", (fr) => { if (fr === p.mainFrame()) keep(p, who, "opened"); });
  },
  /** a step the suite checked: every person's window as it stands */
  step(pages, msg) {
    if (!DIR) return;
    last = msg;
    for (const { who, p } of pages) keep(p, who, "step");
  },
  /** the English words a text holds (each window's are kept beside it) */
  leaks,
  /** every picture taken before the suite ends */
  async done() { await Promise.all([...queue.values()]); },
};
