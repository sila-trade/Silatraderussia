// The live suites drive the platform in Russian, the one language it speaks (home.ts HOME.language), and name each
// control and each text by the rules core's own sentence, never by words of their own:
//
//   T(x)  an English string or pattern, as a suite names a control or a text, turned into the pattern of the Russian of
//         every sentence of the core whose English it names (a string: the sentences that read it whole, else those
//         that hold it; a pattern: those it matches), each sentence's placeholders standing for any text. A name the
//         core doesn't hold is data (a company, a number) and stays as it is.
//   K(p)  one sentence's Russian, by its path in the index (module.export.key…), where a suite means that sentence alone.
//
// The index (out/words.json) is written from the core's sources by words.ts whenever one is newer: the same sources
// give the same index, and the same index the same selectors, run after run.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const WEB = path.resolve(__dirname, "../..");
// (SILA_WORDS: an index written when the build under test was made, so sources edited since don't move the selectors
// off the screens that build serves)
const INDEX = process.env.SILA_WORDS || path.join(__dirname, "out", "words.json");
// (every source of the web app, and the index's own writer)
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
const newest = () => Math.max(...[...files(path.join(WEB, "src")), path.join(__dirname, "words.ts")].map((f) => fs.statSync(f).mtimeMs));
if (!process.env.SILA_WORDS && (!fs.existsSync(INDEX) || fs.statSync(INDEX).mtimeMs < newest())) {
  execFileSync("npx", ["tsx", path.join(__dirname, "words.ts"), INDEX], { cwd: WEB, stdio: ["ignore", "ignore", "inherit"] });
}
const WORDS = JSON.parse(fs.readFileSync(INDEX, "utf8"));

// (every browser a suite opens is a Russian user's: Russian locale, Moscow time, as the people Sila serves see it; a
// suite's own options go over these)
try {
  const { chromium } = require("playwright");
  if (!chromium.__russian) {
    const launch = chromium.launch.bind(chromium);
    chromium.launch = async (o) => {
      const b = await launch(o), make = b.newContext.bind(b);
      b.newContext = (x = {}) => make({ locale: "ru-RU", timezoneId: "Europe/Moscow", ...x });
      return b;
    };
    chromium.__russian = true;
  }
} catch { /* (no Playwright: the index alone) */ }
const PAIRS = Object.entries(WORDS).map(([at, v]) => ({ at, en: v.en, ru: v.ru }));

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** the end of the block a "{" at `i` opens */
function close(t, i) {
  let d = 0;
  for (let j = i; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}" && --d === 0) return j; }
  return t.length - 1;
}

/** a sentence as a pattern: a placeholder any text; a select or plural block each of its wordings (a plural's "#" a
 * number); spaces any spacing; its first letter in either case (a sentence starts a line or follows another's words) */
function pattern(t, first = true) {
  let out = "", i = 0;
  while (i < t.length) {
    const c = t[i];
    if (c === "{") {
      const j = close(t, i), inner = t.slice(i + 1, j);
      const m = /^\s*\w+\s*,\s*(select|plural|selectordinal)\s*,/.exec(inner);
      if (m) {
        // (each branch: its key, then its wording in braces)
        const alts = [];
        let k = m[0].length;
        while (k < inner.length) {
          const open = inner.indexOf("{", k);
          if (open < 0) break;
          const end = close(inner, open);
          alts.push(pattern(inner.slice(open + 1, end), first).replace(/#/g, "\\d[\\d\\s]*"));
          k = end + 1;
        }
        out += `(?:${[...new Set(alts)].join("|")})`;
      } else out += "[\\s\\S]*?";
      i = j + 1; first = false; continue;
    }
    if (/\s/.test(c)) { out += "\\s+"; while (i < t.length && /\s/.test(t[i])) i++; continue; }
    out += first && c.toLowerCase() !== c.toUpperCase() ? `[${esc(c.toUpperCase())}${esc(c.toLowerCase())}]` : esc(c);
    first = false; i++;
  }
  return out;
}

/** an English sentence's wordings, as a suite's pattern would meet them: each select branch, each plural branch with
 * its number (one: 1; the others: 2 and 5), its plain placeholders as written ("{org}"); at most 40 */
function wordings(t, hash) {
  let outs = [""];
  let i = 0;
  while (i < t.length) {
    const c = t[i];
    if (c === "{") {
      const j = close(t, i), inner = t.slice(i + 1, j);
      const m = /^\s*\w+\s*,\s*(select|plural|selectordinal)\s*,/.exec(inner);
      if (m) {
        const opts = [];
        let k = m[0].length;
        while (k < inner.length) {
          const open = inner.indexOf("{", k);
          if (open < 0) break;
          const end = close(inner, open), keyword = inner.slice(k, open).trim();
          for (const w of wordings(inner.slice(open + 1, end), hash)) {
            if (m[1] === "select") opts.push(w);
            else for (const n of hash ? [hash] : keyword === "one" || keyword === "=1" ? ["1"] : /^=\d+$/.test(keyword) ? [keyword.slice(1)] : ["2", "5"]) opts.push(w.replace(/#/g, n));
          }
          k = end + 1;
        }
        outs = outs.flatMap((o) => opts.map((x) => o + x)).slice(0, 40);
      } else outs = outs.map((o) => o + t.slice(i, j + 1));
      i = j + 1; continue;
    }
    outs = outs.map((o) => o + c); i++;
  }
  return outs;
}

// (letters a sentence says of its own, its placeholders aside, as its pattern finds it: one that is only placeholders
// and a colon says nothing to find it by)
const own = (t) => pattern(t).replace(/\[\\s\\S\]\*\?|\\[sSdD][+*]?|\[(.)(.)\]/gu, "$1").replace(/[^\p{L}]/gu, "").length;

/** a value's figures as Russian writes them (format.ts fmtMoney): "USD 20,000" is "20 000 USD", "RUB 1,440,000" is
 * "1 440 000 ₽", "EUR 3,166.40" is "3 166,40 EUR"; a figure grouped by thousands alone, "38,400", is "38 400" */
const ruFigure = (x) => { const d = (x.split(".")[1] ?? "").length; return Number(x.replace(/,/g, "")).toLocaleString("ru-RU", d ? { minimumFractionDigits: d, maximumFractionDigits: d } : {}); };
const figures = (v) => v === undefined ? v : v
  .replace(/\b([A-Z]{3})\s(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)(?![\d,])/g, (_, cur, x) => `${ruFigure(x)} ${cur === "RUB" ? "₽" : cur}`)
  .replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\d,])/g, ruFigure);

/** a sentence's Russian with the values a text gives its English placeholders, where the text is that English whole;
 * placeholders by name (the catalogue's) or, where they are all "{x}" (a source's template), in their order */
function filled(p, s) {
  if (!p.ru) return undefined;
  const names = [...p.en.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  if (!names.length || /\{\w+,/.test(p.en) || /\{\w+,/.test(p.ru)) return undefined;
  const re = new RegExp(`^${p.en.split(/\{\w+\}/).map(esc).join("(.+?)")}$`, "i");
  const m = re.exec(s);
  if (!m) return undefined;
  let i = 0;
  const byName = Object.fromEntries(names.map((n, k) => [n, figures(m[k + 1])]));
  const ru = p.ru.replace(/\{(\w+)\}/g, (_, n) => (n === "x" ? figures(m[++i]) : byName[n]) ?? "");
  return ru;
}

/** a pattern's text where it is only text (its escapes undone, its anchors aside); undefined where it says more */
function literal(re) {
  const s = re.source.replace(/^\^/, "").replace(/(?<!\\)\$$/, "");
  if (/(?<!\\)[.*+?()[\]{}|^$]/.test(s)) return undefined;
  return s.replace(/\\(.)/g, "$1");
}
/** a sentence's own words, between its placeholders and blocks */
function segments(t) {
  const out = [];
  let cur = "", i = 0;
  while (i < t.length) {
    if (t[i] === "{") { out.push(cur); cur = ""; i = close(t, i) + 1; continue; }
    cur += t[i++];
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

const missing = new Set(), memo = new Map();
/** the Russian of the sentences an English string or pattern names, as one pattern; the input itself where none */
function T(x, o = {}) {
  // (anything but a text or a pattern, a value already turned, is what it is)
  if (!(x instanceof RegExp) && typeof x !== "string") return x;
  if (x instanceof RegExp && TURNED.has(x)) return x;
  const key = x instanceof RegExp ? `/${x.source}/${x.flags}${o.exact ? "!" : ""}` : `"${x}"${o.exact ? "!" : ""}`;
  if (memo.has(key)) { const m = memo.get(key); return m instanceof RegExp ? new RegExp(m.source, m.flags) : m; }
  let hits, re = x, valueAt;
  // (one token that is data, an address, a link, a number or a reference, "team@sila.example", "BB-P-1": as it is, though
  // a sentence may quote it)
  const token = x instanceof RegExp ? literal(x) : x.trim();
  if (token !== undefined && !/\s/.test(token) && /[@\d\/]|^[A-Z]{2,}-/.test(token) && !/^\p{L}+\d?$/u.test(token)) { memo.set(key, x); return x; }
  if (x instanceof RegExp) {
    const r = new RegExp(x.source, x.flags.replace(/[gy]/g, ""));
    // (a pattern that reaches into a value, "through \w": the sentence with a value where its placeholder is)
    // (a value a word, "Xx0", or a figure, "1" or "2")
    const valued = (en) => [en.replace(/\{\w+\}/g, "Xx0"), en.replace(/\{\w+\}/g, "1"), en.replace(/\{\w+\}/g, "2")];
    hits = PAIRS.filter((p) => own(p.en) > 1 && (r.test(p.en) || (/\{\w+\}/.test(p.en) && valued(p.en).some((v) => r.test(v))) || (/\{\w+,/.test(p.en) && wordings(p.en).some((w) => r.test(w) || valued(w).some((v) => r.test(v))))));
    // (a pattern of a sentence with a value at its end, "^(Endorse|Hand over) to Kolos": the sentences its words open,
    // their placeholder where the value is, and the value anywhere in the Russian, whose word order is its own)
    if (!hits.length) {
      const src = x.source;
      for (let i = src.lastIndexOf(" "); i > 0 && !hits.length; i = src.lastIndexOf(" ", i - 1)) {
        const tail = src.slice(i + 1).replace(/(?<!\\)\$$/, "");
        let head;
        try { head = new RegExp(`${src.slice(0, i + 1)}\\{`, x.flags.replace(/[gy]/g, "")); } catch { continue; }
        const value = literal(new RegExp(tail));
        // (a name: each of its words a capital, a figure or a quote first, or one of the small words names carry, "Bank
        // of China"; "4 documents under …" or "letter of credit" are a sentence's own words, not a value)
        if (!value || !/\p{L}/u.test(value) || !value.split(/\s+/).every((w) => /^[\p{Lu}\d«"'(]/u.test(w) || /^(of|and|de|der|du|la|le|&)$/.test(w)) || !/^[\p{Lu}\d«"']/u.test(value)) continue;
        hits = PAIRS.filter((p) => own(p.en) > 1 && head.test(p.en));
        if (hits.length) valueAt = value;
      }
    }
    // (a pattern of a sentence with a value at its start, "ООО «Оазис Таможенный Брокер» asked for the correction": the
    // sentences its words close, their placeholder where the value is, and the value anywhere in the Russian)
    if (!hits.length) {
      const src = x.source.replace(/^\^/, "");
      const named = (v) => !!v && /\p{L}/u.test(v) && v.split(/\s+/).every((w) => /^[\p{Lu}\d«"'(]/u.test(w) || /^(of|and|de|der|du|la|le|&)$/.test(w)) && /^[\p{Lu}\d«"']/u.test(v);
      for (let i = src.indexOf(" "); i > 0 && !hits.length; i = src.indexOf(" ", i + 1)) {
        let rest;
        try { rest = new RegExp(`^\\{\\w+\\} ${src.slice(i + 1)}`, x.flags.replace(/[gy]/g, "")); } catch { continue; }
        let value;
        try { value = literal(new RegExp(src.slice(0, i))); } catch { continue; }
        // (a name of two words at least, or with a quote or a figure: a sentence's first word alone, "Granted by", is its own)
        if (!named(value) || !(value.split(/\s+/).length >= 2 || /[«"\d]/.test(value))) continue;
        hits = PAIRS.filter((p) => own(p.en) > 1 && rest.test(p.en));
        if (hits.length) valueAt = value;
      }
    }
    // (a label and what stands beside it, "Two-step sign-in\s*On", "eBLs you hold\s*1": each part a whole sentence of its
    // own where it is one, a value as it is, the spacing between them kept)
    if (!hits.length && /\\s[*+]/.test(x.source) && !/[()|[\]]/.test(x.source.replace(/\\./g, ""))) {
      const parts = x.source.replace(/^\^/, "").replace(/(?<!\\)\$$/, "").split(/(\\s[*+])/);
      let any = false;
      const turned = parts.map((part, i) => {
        if (i % 2) return part;
        const text = literal(new RegExp(part));
        if (!text || !/\p{L}{2}/u.test(text)) return part;
        const r = T(new RegExp(`^${part}$`, x.flags.replace(/[gy]/g, "")));
        if (!TURNED.has(r)) return part;
        any = true;
        return r.source.replace(/^\^/, "").replace(/(?<!\\)\$$/, "");
      });
      if (any) {
        const out = new RegExp(`${x.source.startsWith("^") ? "^" : ""}${turned.join("")}${/(?<!\\)\$$/.test(x.source) ? "$" : ""}`, x.flags);
        memo.set(key, out); TURNED.add(out);
        return new RegExp(out.source, out.flags);
      }
    }
    // (a pattern that is plain text holding a value of its own, "Saint Petersburg Clearing & Delivery is asked to name
    // the customs broker": the sentences whose own words, a placeholder aside, it holds)
    const plain = literal(x);
    if (!hits.length && plain) {
      // (a run of 16 characters the text shares with a sentence's own words: the text's every such run)
      const l = plain.toLowerCase(), runs = new Set();
      for (let i = 0; i + 16 <= l.length; i++) if (/\p{L}{3}/u.test(l.slice(i, i + 16))) runs.add(l.slice(i, i + 16));
      // (each of the sentence's wordings, its plurals counted out: "presented 4 documents under …")
      const shares = (s) => { const sl = s.toLowerCase(); if (sl.length >= 8 && l.includes(sl)) return true; for (const r of runs) if (sl.includes(r)) return true; return false; };
      // (how much of the text a sentence's own words cover, whole segments the text holds: the best covering ones only)
      const cover = (p) => Math.max(0, ...(/\{\w+,/.test(p.en) ? wordings(p.en, "{n}") : [p.en]).map((w) => segments(w).filter((s) => s.length >= 4 && l.includes(s.toLowerCase())).reduce((n, s) => n + s.length, 0)));
      const near = PAIRS.filter((p) => /\{/.test(p.en) && (/\{\w+,/.test(p.en) ? wordings(p.en, "{n}").some((w) => segments(w).some(shares)) : segments(p.en).some(shares)));
      const best = Math.max(0, ...near.map(cover));
      hits = best >= 12 ? near.filter((p) => cover(p) === best) : [];
    }
  } else {
    const s = x.trim().toLowerCase();
    hits = PAIRS.filter((p) => p.en.trim().toLowerCase() === s);
    // (a sentence the text is one of, its placeholders filled: "Remove Office laptop" is "Remove {x}" with its value)
    // (its own words a third of the text at least: "{x} of {x}" holds any two values with "of" between them, and names nothing)
    const letters = (x.match(/\p{L}/gu) ?? []).length;
    if (!hits.length) hits = PAIRS.filter((p) => /\{/.test(p.en) && own(p.en) > 1 && own(p.en) * 3 >= letters && filled(p, x.trim()) !== undefined).map((p) => ({ ...p, ru: filled(p, x.trim()) }));
    // (a text with words in it only: a code or a number, "1006 30 980", is data even where an example sentence quotes it)
    if (!hits.length && /\p{L}{2}/u.test(s)) hits = PAIRS.filter((p) => own(p.en) > 1 && p.en.toLowerCase().includes(s));
  }
  // (a sentence whose Russian is all placeholders says nothing to find it by)
  hits = hits.filter((p) => own(p.ru ?? p.en) > 1);
  // (a name with its number after it, as a file numbers a second document of a kind: "Commercial invoice 2" is the
  // name's Russian, then the number)
  // (a name, in words: a code with a figure at its end, "1006 30 980 9", is data)
  const numbered = !hits.length && typeof x === "string" ? /^(.*\p{L}{3}.*?)\s+(\d+)$/u.exec(x.trim()) : null;
  if (numbered) {
    const name = T(numbered[1], { exact: true });
    if (name instanceof RegExp) {
      const out = new RegExp(`${o.exact ? "^" : ""}${name.source.replace(/^\^/, "").replace(/\$$/, "")}\\s+${numbered[2]}${o.exact ? "$" : "(?!\\d)"}`, "i");
      memo.set(key, out); TURNED.add(out);
      return new RegExp(out.source, out.flags);
    }
  }
  if (hits.length) {
    for (const p of hits) if (!p.ru) missing.add(p.at);
    // (each Russian once, the longest first: a pattern tries its alternatives in order)
    const alts = [...new Set(hits.map((p) => (p.literal ? esc(p.ru) : pattern(p.ru ?? p.en))))].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
    let src = `(?:${alts.join("|")})`;
    if (valueAt) src = `(?=[\\s\\S]*?${esc(valueAt)})${src}`;
    if (x instanceof RegExp) {
      if (x.source.startsWith("^")) src = `^${src}`;
      if (/(^|[^\\])\$$/.test(x.source)) src = `${src}$`;
      re = new RegExp(src, x.flags);
    } else re = new RegExp(o.exact ? `^${src}$` : src, "i");
  }
  memo.set(key, re);
  if (!(re instanceof RegExp)) return re;
  const out = new RegExp(re.source, re.flags);
  TURNED.add(out);
  return out;
}
// (patterns T or K made: turned once, never again, where a helper turns what a suite already did)
const TURNED = new WeakSet();

/** one sentence's Russian, by its path in the index, as a pattern (`exact`: the whole of a control's name) */
function K(at, o = {}) {
  const p = WORDS[at];
  if (!p) throw new Error(`ru.cjs: no sentence ${at} in the index`);
  if (!p.ru) missing.add(at);
  const out = new RegExp(o.exact ? `^${pattern(p.ru ?? p.en)}$` : pattern(p.ru ?? p.en));
  TURNED.add(out);
  return out;
}

/** an amount as the platform writes it in Russian (format.ts fmtMoney): the figure grouped as Russian groups it, then
 * the currency, the rouble as its sign ("3 696 000 ₽", "38 400 CNY", "3 166,40 EUR"); without a currency, the figure */
function money(currency, n) {
  const digits = Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  const figure = esc(n.toLocaleString("ru-RU", digits)).replace(/\s/g, "\\s");
  const out = new RegExp(`(?<![\\d,])${figure}${currency ? `\\s${currency === "RUB" ? "₽" : esc(currency)}` : "(?![\\d,])"}`);
  TURNED.add(out);
  return out;
}

/** a figure in roubles as the platform writes it ("12 345,67 ₽"), as a number; undefined where the text has none */
const rubles = (t) => { const m = /(\d[\d\s]*(?:,\d+)?)\s*₽/.exec(t ?? ""); return m ? Number(m[1].replace(/\s/g, "").replace(",", ".")) : undefined; };

/** Sila's duty estimate as the declaration sheet's duty row states it: its words, and the figure in roubles where it
 * names one (none: duty-free, or no rate) */
function dutyOnSheet(text) {
  const at = T("Duty, Sila's estimate").exec(text ?? "");
  if (!at) return undefined;
  const rest = text.slice(at.index + at[0].length).split("\n").map((l) => l.trim());
  const said = rest[0] || rest.find(Boolean) || "";
  return { said, rub: rubles(said) };
}

/** whether a list read off a screen (its options, its rows' first lines) holds the item an English name names, whole */
const among = (xs, en) => xs.some((x) => T(en, { exact: true }).test(String(x).trim()));

/** a short sentence's Russian wordings as plain text, where a suite needs the words themselves (an XPath): each Russian
 * of the sentences whose English is it whole; an error where there is none */
function words(en) {
  const ru = [...new Set(PAIRS.filter((p) => p.en === en && p.ru).map((p) => p.ru))].sort();
  if (!ru.length) throw new Error(`ru.cjs: "${en}" has no Russian`);
  return ru;
}
/** an XPath test that a button reads one of a sentence's Russian wordings: "[.//button[normalize-space(.)='Открыть' or …]]" */
const xbutton = (en) => `.//button[${words(en).map((w) => `normalize-space(.)='${w}'`).join(" or ")}]`;

/** how many times a pattern is met in a text */
const count = (re, text) => ((text ?? "").match(new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`)) ?? []).length;

/** patterns and values one after the other, any spacing between them: seq(T(/^Supplier$/), "Yiwu Sunrise Trading") */
function seq(...parts) {
  const out = new RegExp(parts.map((x) => (x instanceof RegExp ? x.source.replace(/^\^/, "").replace(/(?<!\\)\$$/, "") : esc(String(x)))).join("[\\s\\S]*?"), "i");
  TURNED.add(out);
  return out;
}

/** the figures a sentence of the core states in a text, its placeholders in order: the sentence the English opens (one
 * only), in Russian, each placeholder a figure; undefined where the text doesn't hold it */
function figuresOf(enStart, text) {
  const hits = PAIRS.filter((p) => p.ru && p.en.startsWith(enStart) && !/\{\w+,/.test(p.ru));
  for (const p of hits) {
    // (a placeholder: a figure and the words after it, "7 полей"; or nothing, where it adds nothing to the sentence)
    const re = new RegExp(p.ru.split(/\{\w+\}/).map((s) => pattern(s, false)).join("(?:(\\d[\\d\\s]*(?:,\\d+)?)[^\\n]*?)?"));
    const m = re.exec(text ?? "");
    if (m) return m.slice(1).map((x) => (x === undefined ? undefined : Number(x.replace(/\s/g, "").replace(",", "."))));
  }
  return undefined;
}

/** the sentences a suite named that have no Russian: each an English text on a Russian screen */
const untranslated = () => [...missing].sort();

module.exports = { T, K, words, xbutton, money, rubles, dutyOnSheet, among, count, seq, figuresOf, untranslated, WORDS };
