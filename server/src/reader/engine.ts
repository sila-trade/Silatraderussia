import { AsyncLocalStorage } from "node:async_hooks";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { arabicText, linesOf, readingOrder, rightToLeftPage, Unfinished, wordsOf, type PdfText, type TextLine, type Word } from "./text";

// Sila's own OCR, on the server it runs on (nothing leaves it): Tesseract 5 reads each page image twice, with its
// Russian model and with its English one, and each word is taken from the reading that fits it. One model reads its own
// script well and the other's badly (a Latin code read in Cyrillic look-alikes by the Russian one, "Получатель" as
// Latin letters by the English one), so a page that mixes them, a Russian contract or certificate with its numbers,
// codes and English lines, reads as printed. Where the PDF carries its own text, that text says which script stands
// where and is the letters and figures as stored; what the page shows and what the PDF stores agree, or the word is
// marked for the sender to check. Arabic a PDF stores is kept as stored, right to left (text.ts), and marked: no model
// here reads it. No generative model: an engine that writes out what it believes is on the page can give a clean,
// wrong value.
//
// Uploaded files are untrusted: the page is drawn by poppler and read by Tesseract as separate processes, as Sila's
// user, without a shell, each within a time limit, one file at a time.

/** pixels per inch a PDF page is drawn at: small print needs about 300 */
const DPI = 300;
/**
 * The longest side a page is read at: an A4 page at DPI. A larger one (a page saved at the wrong size, a drawing, a
 * 40-megapixel photo) is drawn down to it: at DPI, a 1,654-point page is 67 million pixels, and Tesseract took 814 MB
 * to read it, more than Test's whole server (6 November); an A4 page takes about 190 MB.
 */
export const MAX_SIDE = 3508;
/** How pdftoppm draws a page of `pt` points: at DPI, or, clearly larger than A4 (by over 5%) at DPI, its longest
 * side down to MAX_SIDE. */
export const drawSize = (pt?: { w: number; h: number }) =>
  pt && (Math.max(pt.w, pt.h) * DPI) / 72 > MAX_SIDE * 1.05 ? ["-scale-to", String(MAX_SIDE)] : ["-r", String(DPI)];
/** How a photo of w × h pixels is resized to be read: one smaller than a page at 300 dpi enlarged for the small print
 * (to at most twice its width), one larger than MAX_SIDE brought down to it. */
export const fitImage = (w: number, h: number): { width?: number; height?: number } | undefined =>
  w && w < 2400 ? { width: Math.round(Math.min(2, 2480 / w) * w) }
    : Math.max(w, h) > MAX_SIDE ? (w >= h ? { width: MAX_SIDE } : { height: MAX_SIDE })
    : undefined;
const TIMEOUT_MS = 60_000;
/**
 * How much the engine takes on (QA RD-10): the pages it reads of one document (as many as Sila reads of a PDF's own
 * text, unless a small server is set to fewer), and the files it reads at once (one: about 150 MB a page, and the CPU's
 * time). Set from the server's settings (reader.ts readerFrom).
 */
const LIMITS = { pages: 12, atOnce: 1 };
export function engineLimits(x: { pages?: number; atOnce?: number }) {
  if (x.pages) LIMITS.pages = Math.max(1, Math.min(12, Math.floor(x.pages)));
  if (x.atOnce) LIMITS.atOnce = Math.max(1, Math.floor(x.atOnce));
}
/** the pages the engine reads of a document now */
export const ocrPages = () => LIMITS.pages;

/** a program the system stopped: its time ran out (SIGKILL at TIMEOUT_MS), or it was killed for memory */
const stopped = (e: unknown) => !!e && typeof e === "object" && (!!(e as { killed?: boolean }).killed || (e as { signal?: string }).signal === "SIGKILL");
const run = (cmd: string, args: string[], timeout = TIMEOUT_MS) => new Promise<string>((resolve, reject) => {
  execFile(cmd, args, { timeout, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, OMP_THREAD_LIMIT: "1" }, killSignal: "SIGKILL" }, (err, out) => (err ? reject(err) : resolve(out)));
});

let probed: Promise<boolean> | undefined;
/** The model for the country's own script (Tesseract's Russian, which reads Cyrillic), read beside the English one. */
export const HOME_MODEL = "rus";
/** The model for the Chinese characters a supplier's papers in China print (simplified; audit 3 TF-02): the Russian and
 * English models read them as other letters, so a scan's Chinese labels found no field. */
export const ZH_MODEL = "chi_sim";
let zhProbed: Promise<boolean> | undefined;
/** Whether this machine has the engine: Tesseract with its Russian and English models, and poppler to draw a PDF's pages. */
export const engineHere = () => (probed ??= Promise.all([run("tesseract", ["--list-langs"], 10_000), run("pdftoppm", ["-v"], 10_000).catch((e: { stderr?: string }) => e.stderr ?? "")])
  .then(([langs]) => new RegExp(`\\b${HOME_MODEL}\\b`).test(langs) && /\beng\b/.test(langs)).catch(() => false));
/** whether it has the Chinese one too (a machine without it reads as before) */
const zhHere = () => (zhProbed ??= run("tesseract", ["--list-langs"], 10_000).then((l) => new RegExp(`\\b${ZH_MODEL}\\b`).test(l)).catch(() => false));

/** a read nobody is waiting on (the background measure of a stated document): it waits while a sender's read is queued */
const behind = new AsyncLocalStorage<boolean>();
export const inBackground = <T>(f: () => Promise<T>): Promise<T> => behind.run(true, f);
/**
 * The engine's turns (QA RD-10): as many files at once as it is set to, a sender's read (Autofill, a filed declaration's
 * number) first, then the background's in the order they came. A read the background started is never stopped for a
 * sender's; the sender's goes next.
 */
let busy = 0;
const waiting: { background: boolean; go: () => void }[] = [];
const next = () => {
  while (busy < LIMITS.atOnce && waiting.length) {
    const i = waiting.findIndex((w) => !w.background);
    waiting.splice(i >= 0 ? i : 0, 1)[0].go();
  }
};
export const inTurn = <T>(f: () => Promise<T>): Promise<T> => new Promise<T>((resolve, reject) => {
  waiting.push({ background: !!behind.getStore(), go: () => { busy++; f().then(resolve, reject).finally(() => { busy--; next(); }); } });
  next();
});

/** A word as Tesseract gives it (a TSV row of level 5): its box in the image's pixels, from the top left. */
export type Seen = { s: string; x0: number; y0: number; x1: number; y1: number; c: number };
export function tsvWords(tsv: string): Seen[] {
  const out: Seen[] = [];
  for (const row of tsv.split("\n").slice(1)) {
    const f = row.split("\t");
    if (f.length < 12 || f[0] !== "5") continue;
    const s = f.slice(11).join("\t").trim(), [x, y, w, h, c] = f.slice(6, 11).map(Number);
    if (!s || ![x, y, w, h, c].every(Number.isFinite) || w <= 0 || h <= 0) continue;
    out.push({ s, x0: x, y0: y, x1: x + w, y1: y + h, c: Math.max(0, Math.min(1, c / 100)) });
  }
  return out;
}

/** Arabic letters: a PDF may store them (a supplier's document), read right to left; no model here reads them */
const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-\uFEFF]/;
/** the country's own script, the one HOME_MODEL reads */
const HOME = /\p{Script=Cyrillic}/u;
const LATIN = /\p{Script=Latin}/u;
const count = (s: string, re: RegExp) => (s.match(new RegExp(re.source, "gu")) ?? []).length;
/** "home", "la" or neither (figures and marks): the script most of a text's letters are in */
const scriptOf = (s: string) => { const a = count(s, HOME), l = count(s, LATIN); return a > l ? "home" : l > a ? "la" : a ? "home" : "none"; };
/** a word's letters and figures as it reads (punctuation aside) */
const bare = (s: string) => arabicText(s).replace(/[ً-ٰٟ]/g, "").replace(/[^\p{L}\p{Nd}]/gu, "");
/** the same, in no order */
const letters = (s: string) => [...bare(s)].sort().join("");
/** Cyrillic letters that print like Latin ones: the Russian model reads a Latin word in them ("INVOICE" as "ІNVОІСЕ") */
const LOOK_ALIKE: Record<string, string> = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", У: "Y", І: "I", Ј: "J", Ѕ: "S", а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ј: "j", ѕ: "s" };
/** a reading's letters with Cyrillic look-alikes as the Latin letters they print as */
const asLatin = (s: string) => [...bare(s)].map((ch) => LOOK_ALIKE[ch] ?? ch).join("").toLowerCase();

/** Russian letters the English model reads as the Latin ones nearest them in print ("г" as "r", "п" as "n") */
const NEAR: Record<string, string> = { г: "r", п: "n", и: "u", т: "m", ь: "b", к: "k", н: "h" };
/** Whether the English model's Latin reading is the Russian model's Cyrillic letter for letter, in their twins or near
 * twins ("Xoproc", "Хоргос"). */
export function nearTwins(home: string, en: string): boolean {
  if (home.length !== en.length) return false;
  return [...home].every((h, i) => { const e = en[i]; return h === e || (LOOK_ALIKE[h] ?? NEAR[h.toLowerCase()] ?? h).toLowerCase() === e.toLowerCase(); });
}
/** Cyrillic letters that print like no Latin one: only the Russian model reads them */
const OWN_CYRILLIC = /[БбГгДдЖжЗзИиЙйЛлПпФфЦцЧчШшЩщЪъЫыЬьЭэЮюЯя]/u;
/**
 * A code read by both models, letter for letter, where they differ: each takes what it reads well. A letter only
 * Cyrillic has is the Russian model's ("Д", "Б", "И", which the English one reads as "O", "B", "M"); a Latin letter the
 * Russian model read as another twin ("N" as "М") is the English model's; a figure read as a letter by one ("О1" for
 * "01") is the figure. A run of letters with a letter only Cyrillic has is Cyrillic throughout ("ИМ", "АБ"), one with a
 * letter only Latin has, Latin. Undefined where the two differ otherwise, or not at all.
 */
export function mixedCode(home: string, en: string): string | undefined {
  if (home.length !== en.length || home === en) return undefined;
  const out: string[] = [];
  for (let i = 0; i < en.length; i++) {
    const h = home[i], e = en[i];
    if ((LOOK_ALIKE[h] ?? h).toLowerCase() === e.toLowerCase()) out.push(e);
    else if (OWN_CYRILLIC.test(h) && /[A-Za-z]/.test(e)) out.push(h);
    else if (HOME.test(h) && /[A-Za-z]/.test(e)) out.push(e);
    else if (/\p{L}/u.test(h) && /\d/.test(e)) out.push(e);
    else if (/\d/.test(h) && /\p{L}/u.test(e)) out.push(h);
    else return undefined;
  }
  // each run of letters in one script: Cyrillic where it has a letter only Cyrillic has, else as read
  const twin = Object.fromEntries(Object.entries(LOOK_ALIKE).map(([c, l]) => [l, c]));
  return out.join("").replace(/\p{L}+/gu, (run) => (OWN_CYRILLIC.test(run) ? [...run].map((ch) => twin[ch] ?? ch).join("") : run));
}

/**
 * A word with a table's rule read into it ("775|шт", "|8413702100|", "412,00]"): the rule is no letter (no trade
 * document prints "|" in its text), so the word is split at it, each part its share of the width, and a rule or a
 * bracket left at either end goes. Figures lose a closing bracket they never opened ("300,00)").
 */
export function unboxed(w: Seen): Seen[] {
  const parts = w.s.split(/[|¦]+/);
  const out: Seen[] = [];
  let at = 0;
  for (const part of parts) {
    const from = w.s.indexOf(part, at); at = from + part.length;
    let t = part.replace(/^[[\]]+|[[\]]+$/g, "");
    if (/^[\d\s.,]+\)$/.test(t)) t = t.slice(0, -1);
    if (/^\([\d\s.,]+$/.test(t)) t = t.slice(1);
    if (!t.trim()) continue;
    const k = (w.x1 - w.x0) / w.s.length, start = from + part.indexOf(t);
    out.push({ ...w, s: t, x0: w.x0 + k * start, x1: w.x0 + k * (start + t.length) });
  }
  return out;
}

const overlap = (a: Seen, b: Seen) => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
};
const inside = (p: Seen, box: Seen) => { const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2; return cx >= box.x0 - 2 && cx <= box.x1 + 2 && cy >= box.y0 - 2 && cy <= box.y1 + 2; };
const mean = (ws: Seen[]) => (ws.length ? ws.reduce((n, w) => n + w.c * w.s.length, 0) / ws.reduce((n, w) => n + w.s.length, 0) : 0);
const byX = (a: Seen, b: Seen) => a.x0 - b.x0;

const HAN = /\p{Script=Han}/u;
/**
 * A scan's Chinese words (audit 3 TF-02). Where the other two models read a word over Chinese characters (as Latin or
 * Cyrillic letters: "2026411803H" for "2026年11月03日"), the word is the Chinese model's reading of that place, its pieces
 * together; Chinese characters no word covers are words of their own, each run of them on a line one word (it reads
 * "发票号" as three). Only on a page it reads at least four runs of two or more of them on: on a Russian or an English
 * page it reads stray characters, one by one, and the page keeps its own reading. A word only one model reads is never sure.
 */
export function withHan(words: Seen[], zh: Seen[]): Seen[] {
  const han = zh.filter((w) => HAN.test(w.s) && w.c >= 0.4);
  // (one run per line: the next character starts within a little of where the run ends, never behind its start)
  const runs: Seen[] = [];
  for (const w of [...han].sort(byX)) {
    const tall = w.y1 - w.y0;
    const r = runs.find((o) => Math.min(o.y1, w.y1) - Math.max(o.y0, w.y0) >= Math.min(tall, o.y1 - o.y0) * 0.5 && w.x0 - o.x1 <= tall * 0.6 && w.x0 >= o.x0);
    if (r) { r.s += w.s; r.c = Math.min(r.c, w.c); r.x1 = Math.max(r.x1, w.x1); r.y0 = Math.min(r.y0, w.y0); r.y1 = Math.max(r.y1, w.y1); }
    else runs.push({ ...w });
  }
  // (runs of two characters or more: a word of Chinese. A stamp or a signature on a Russian scan reads as single ones,
  // "重", "同", "过", four of them or more, and the page's words then took the Chinese model's readings, "山TencenbHan"
  // for "Штепсельная"; the real shipments' run)
  if (runs.filter((r) => [...r.s].filter((ch) => HAN.test(ch)).length >= 2).length < 4) return words;
  const out: Seen[] = [], used = new Set<Seen>();
  for (const w of words) {
    const there = zh.filter((z) => inside(z, w)).sort(byX);
    if (!there.some((z) => HAN.test(z.s))) { out.push(w); continue; }
    there.forEach((z) => used.add(z));
    out.push({ ...w, s: there.map((z) => z.s).join(""), c: Math.min(0.85, ...there.map((z) => z.c)) });
  }
  // (a run some word already took is that word)
  for (const r of runs) if (!out.some((o) => overlap(o, r) >= 0.5)) out.push({ ...r, c: Math.min(r.c, 0.85) });
  return out;
}

/**
 * A scan's words from its two readings (`home`, the Russian model's; `en`, the English one's), in the image's pixels.
 * The two readings' words that cover the same place are one word on the page; the reading taken is the surer one in its
 * own script (the Russian model's Latin words, and the English model's Cyrillic, are their usual misreadings). A word
 * the Russian model reads in Cyrillic look-alikes where the English one reads the same Latin letters is Latin, and sure.
 * Read alike by both, a word is sure; else as sure as the model says, and a Cyrillic word, which only one model reads,
 * is never sure.
 */
export function merged(home: Seen[], en: Seen[]): Seen[] {
  const all = [...home.map((w) => ({ w, from: "home" as const })), ...en.map((w) => ({ w, from: "en" as const }))];
  const up = all.map((_, i) => i);
  const top = (i: number): number => (up[i] === i ? i : (up[i] = top(up[i])));
  for (let i = 0; i < home.length; i++) for (let j = home.length; j < all.length; j++) if (overlap(all[i].w, all[j].w) >= 0.5) up[top(i)] = top(j);
  const groups = new Map<number, { home: Seen[]; en: Seen[] }>();
  all.forEach((x, i) => { const g = groups.get(top(i)) ?? { home: [], en: [] }; g[x.from].push(x.w); groups.set(top(i), g); });
  const out: Seen[] = [], alike: { home: Seen[]; en: Seen[] }[] = [], short: { home: Seen[]; en: Seen[] }[] = [];
  for (const g of groups.values()) {
    const homeText = g.home.map((w) => w.s).join(""), enText = g.en.map((w) => w.s).join("");
    // (the number sign, which the English model reads as letters: "Ne", "No")
    if (/^№[:.]?$/.test(homeText)) { for (const w of g.home) out.push({ ...w, c: 1 }); continue; }
    // the same letters in both scripts ("ООО", "INVOICE"): Latin where it has figures (a code), else as its line is
    if (g.home.length && g.en.length && scriptOf(enText) === "la" && asLatin(homeText) === asLatin(enText)) {
      // (a code whose every letter Cyrillic prints alike, "РС-26" or "PC-26", is Latin, but sure only on a Latin line)
      // (and a word the Russian model too reads mostly in Latin letters is Latin)
      if ((/\p{Nd}/u.test(enText) && /[^ABEKMHOPCTXYIJSaeopcyxijs\P{L}]/u.test(enText)) || scriptOf(homeText) === "la") for (const w of g.en) out.push({ ...w, c: 1 });
      else alike.push(g);
      continue;
    }
    // a code that mixes the scripts ("С-CN.АБ10.В"): the English model reads it, but a Cyrillic letter that prints like
    // no Latin one ("Б" read as "B") only the Russian model reads, so that letter is its; not sure, the sender checks it
    // (a code has figures in both readings: a Russian word the English model reads with a "3" for its "З" is no code)
    const mixed = g.home.length === 1 && g.en.length === 1 && /\p{Nd}/u.test(enText) && /\p{Nd}/u.test(homeText) ? mixedCode(homeText, enText) : undefined;
    if (mixed && mixed !== enText) { out.push({ ...g.en[0], s: mixed, c: Math.min(0.85, g.en[0].c, g.home[0].c) }); continue; }
    // a code the two read differently, in Latin and in Cyrillic ("TLT-CMR-26-1400", "ТЯ-СМВ-26-1400"): most codes on the
    // papers of a shipment are Latin (a supplier's, a carrier's, a container's), so the English model's, where it is
    // half sure; the Russian model reads Latin letters as Cyrillic ones as surely as its own. Marked either way.
    if (/\p{Nd}/u.test(enText) && /\p{Nd}/u.test(homeText) && scriptOf(enText) === "la" && scriptOf(homeText) === "home" && mean(g.en) >= 0.5) {
      // (as sure as the English model is where the code has a letter Cyrillic has no twin of: "NIN-INV" is Latin)
      const latin = /[^ABEKMHOPCTXYIJSaeopcyxijs\P{L}]/u.test(enText);
      for (const w of g.en) out.push({ ...w, c: latin ? w.c : Math.min(0.85, w.c) });
      continue;
    }
    // a short Russian word the English model reads in Latin ("по" as "no", "до" as "go"): as the words beside it are
    // and a Russian word the English model reads in its near twins ("Хоргос" as "Xoproc"): as the words beside it are
    if (g.home.length === 1 && g.en.length === 1 && scriptOf(homeText) === "home" && scriptOf(enText) === "la" && !/\p{Nd}/u.test(enText) && (/^[A-Za-z]{1,3}[.:,;]?$/.test(enText) || nearTwins(homeText, enText))) { short.push(g); continue; }
    const a = scriptOf(homeText) === "home" ? mean(g.home) : mean(g.home) * 0.5, e = scriptOf(enText) === "home" ? 0 : mean(g.en);
    const take = !g.en.length || (g.home.length && a >= e) ? g.home : g.en, other = take === g.home ? g.en : g.home;
    // (a Cyrillic word only the Russian model can read, nothing on a scan confirms: never sure, the sender checks it)
    for (const w of take) out.push({ ...w, c: other.some((o) => overlap(o, w) >= 0.5 && bare(o.s) === bare(w.s)) ? 1 : HOME.test(w.s) ? Math.min(w.c, 0.85) : w.c });
  }
  // a word both scripts print alike, in the script of the words beside it on its line (Latin where they are), sure; a
  // code of such letters is Latin, and sure only on a Latin line (a Russian permit's "РС" is Cyrillic, an invoice's "PC" not)
  // the script of the words beside a word in its phrase (on its line, a word's gap away): "home", "la", or undecided
  const beside = (w: Seen) => {
    const tall = w.y1 - w.y0, gap = tall * 1.5;
    const line = out.filter((o) => Math.min(o.y1, w.y1) - Math.max(o.y0, w.y0) >= tall * 0.5 && /\p{L}/u.test(o.s));
    const left = line.filter((o) => o.x1 <= w.x0 + 2 && w.x0 - o.x1 <= gap).sort((x, y) => y.x1 - x.x1)[0];
    const right = line.filter((o) => o.x0 >= w.x1 - 2 && o.x0 - w.x1 <= gap).sort(byX)[0];
    const sides = [left, right].filter(Boolean).map((o) => scriptOf(o!.s));
    return sides.includes("home") && !sides.includes("la") ? "home" : sides.includes("la") && !sides.includes("home") ? "la" : undefined;
  };
  // a word both scripts print alike, in the script of its phrase ("ООО «Балтика»", "Hoppa Lojistik"), else of its line,
  // sure; a code of such letters likewise, but sure only on a Latin line (a Russian permit's "РС" or a supplier's "PC")
  for (const g of alike) {
    const w0 = g.en[0], h = w0.y1 - w0.y0;
    const line = out.filter((o) => Math.min(o.y1, w0.y1) - Math.max(o.y0, w0.y0) >= h * 0.5).map((o) => o.s).join(" ");
    const home = (beside(w0) ?? (count(line, HOME) > count(line, LATIN) ? "home" : "la")) === "home";
    if (/\p{Nd}/u.test(g.en.map((w) => w.s).join(""))) for (const w of home ? g.home : g.en) out.push({ ...w, c: home ? Math.min(0.85, w.c) : 1 });
    else for (const w of home ? g.home : g.en) out.push({ ...w, c: 1 });
  }
  // a short Russian word, or one read in its near twins, as its phrase is, else as its line ("мест" over "кг кг"), else
  // the surer reading
  for (const g of short) {
    const [h, e] = [g.home[0], g.en[0]], tall = e.y1 - e.y0;
    // (in capitals, "ОРГАН MO СЕРТИФИКАЦИИ" for "ПО": Russian only between Russian words on both sides, a code beside a
    // sign, "Серия RU №", staying as read)
    if (/^[A-Z]{1,3}[.:,;]?$/.test(e.s)) {
      const line2 = out.filter((o) => Math.min(o.y1, e.y1) - Math.max(o.y0, e.y0) >= tall * 0.5 && /\p{L}/u.test(o.s));
      const left = line2.filter((o) => o.x1 <= e.x0 + 2 && e.x0 - o.x1 <= tall * 1.5).sort((x, y) => y.x1 - x.x1)[0], right = line2.filter((o) => o.x0 >= e.x1 - 2 && o.x0 - e.x1 <= tall * 1.5).sort(byX)[0];
      out.push(...(left && right && scriptOf(left.s) === "home" && scriptOf(right.s) === "home" ? [{ ...h, c: Math.min(0.85, h.c) }] : mean(g.en) > mean(g.home) ? g.en : g.home));
      continue;
    }
    const line = out.filter((o) => Math.min(o.y1, e.y1) - Math.max(o.y0, e.y0) >= tall * 0.5).map((o) => o.s).join(" ");
    const side = beside(e) ?? (count(line, HOME) > count(line, LATIN) ? "home" : count(line, LATIN) > count(line, HOME) ? "la" : undefined);
    if (side === "home") out.push({ ...h, c: Math.min(0.85, h.c) });
    else if (side === "la") out.push(e);
    else out.push(...(mean(g.en) > mean(g.home) ? g.en : g.home));
  }
  // (two readings of one glyph kept side by side, the Russian model's "С" and the English one's "C" a little apart: words
  // never overlap on a page, so a short reading inside another's box, its letters the other's, goes)
  const kept = out.filter((w) => !(bare(w.s).length <= 2 && out.some((o) => o !== w && (o.x1 - o.x0) * (o.y1 - o.y0) >= (w.x1 - w.x0) * (w.y1 - w.y0) && overlap(o, w) >= 0.6
    && (asLatin(o.s).includes(asLatin(w.s)) || (bare(o.s).length <= 2 && asLatin(o.s) === asLatin(w.s) && (o.c > w.c || (o.c === w.c && out.indexOf(o) < out.indexOf(w))))))));
  // (a table's rules and a stamp's specks read as marks, or as a letter or two neither model is sure of: not words)
  return kept.flatMap(unboxed).filter((w) => !/^[|¦[\]{}=_~—–<>«»©®°*•]+$/.test(w.s) && !(bare(w.s).length <= 2 && w.c < 0.4)).sort((a, b) => a.y0 - b.y0 || byX(a, b));
}

/**
 * A page of a PDF that carries text: its own words (`own`), as the page shows them by the two readings. The PDF's own
 * text has every letter and figure the page prints, but a program that makes PDFs may store them in another order than
 * they read (the figures among right-to-left words): a word in letters is as stored; figures a reading confirms are
 * sure, figures in another order are as the page shows them, marked for the sender to check, and so are figures no
 * reading confirms. Arabic, which no model here reads, is as stored and marked for the sender.
 */
export function checked(home: Seen[], en: Seen[], own: Seen[]): Seen[] {
  const out: Seen[] = [];
  const read = [...home, ...en];
  for (const p of own) {
    if (AR.test(p.s)) { out.push({ ...p, c: 0.7 }); continue; }
    // the readings of this word's place (Arabic aside)
    const seen = read.filter((o) => overlap(o, p) >= 0.5 && !AR.test(o.s));
    if (!/\p{Nd}/u.test(p.s)) { out.push({ ...p, c: 1 }); continue; }
    // figures: a reading of this place that has them, alone or with its neighbours ("1-3000 / 0217" read as one)
    const near = (o: Seen) => own.filter((q) => !AR.test(q.s) && inside(q, o)).sort(byX).map((q) => q.s).join("");
    if (seen.some((o) => bare(o.s) === bare(p.s) || bare(o.s) === bare(near(o)))) { out.push({ ...p, c: 1 }); continue; }
    const turned = seen.find((o) => letters(o.s) === letters(p.s));
    if (turned) { out.push({ ...p, s: turned.s, c: 0.8 }); continue; }
    out.push({ ...p, c: seen.length ? 0.8 : 1 });
  }
  return out.sort((a, b) => a.y0 - b.y0 || byX(a, b));
}

/**
 * The PDF's own text on a page as words where they stand (wordsOf, text.ts), each split where it has spaces ("IBAN SA80
 * 1000" is three, each its share of the run's width by its letters; an Arabic run's first word at its right), in the
 * pixels of the page drawn at `k` pixels a point.
 */
export function ownWords(raw: Word[], pageH: number, k: number): Seen[] {
  const out: Seen[] = [];
  for (const l of linesOf(0, raw)) for (const w of wordsOf(l)) {
    const x0 = Math.min(...w.ps.map((p) => p.x)), x1 = Math.max(...w.ps.map((p) => p.x + p.w)), y = Math.min(...w.ps.map((p) => p.y)), h = Math.max(...w.ps.map((p) => p.h));
    const parts = w.s.split(/(\s+)/), n = w.s.length || 1, rtl = AR.test(w.s);
    let at = 0;
    for (const part of parts) {
      if (part.trim()) {
        const a = (x1 - x0) * (at / n), b = (x1 - x0) * ((at + part.length) / n);
        const [px0, px1] = rtl ? [x1 - b, x1 - a] : [x0 + a, x0 + b];
        out.push({ s: part, x0: px0 * k, x1: px1 * k, y0: (pageH - y - h * 0.8) * k, y1: (pageH - y + h * 0.25) * k, c: 1 });
      }
      at += part.length;
    }
  }
  return out;
}

/** A page's words back in points from the bottom left, as a PDF's own text gives them, read into lines. */
function asLines(page: number, words: Seen[], k: number, heightPx: number, widthPx: number): TextLine[] {
  const ws: Word[] = words.map((w) => ({ s: w.s, x: w.x0 / k, y: (heightPx - w.y1) / k, w: (w.x1 - w.x0) / k, h: (w.y1 - w.y0) / k, c: w.c, word: true }));
  const ls = linesOf(page, ws), rtl = rightToLeftPage(ls);
  return ls.map((l) => readingOrder(l, widthPx / k, rtl));
}

/**
 * The angle a scan or a photo is turned by (degrees, within four either way): the one at which its ink falls into the
 * sharpest rows, each dark pixel projected on to the page's height at that slant. Its lines and a table's rows then
 * stand level, as the rules read them.
 */
export async function skewOf(file: string): Promise<number> {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(file).greyscale().resize({ width: 800 }).raw().toBuffer({ resolveWithObject: true });
  const xs: number[] = [], ys: number[] = [];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] < 110) { xs.push(x - info.width / 2); ys.push(y); }
  if (xs.length < 500) return 0;
  const score = (deg: number) => {
    const t = Math.tan((deg * Math.PI) / 180), bins = new Float64Array(info.height + info.width);
    for (let i = 0; i < xs.length; i++) { const b = Math.round(ys[i] + xs[i] * t + info.width / 2); if (b >= 0 && b < bins.length) bins[b]++; }
    let s = 0; for (const n of bins) s += n * n; return s;
  };
  let best = 0, top = score(0);
  for (let d = -4; d <= 4.001; d += 0.25) { const v = score(d); if (v > top) { top = v; best = d; } }
  for (let d = best - 0.25; d <= best + 0.25; d += 0.05) { const v = score(d); if (v > top) { top = v; best = d; } }
  return Math.round(best * 100) / 100;
}

/**
 * A scan's page turned upright: a page fed in sideways or upside down, an image saved turned without the orientation that
 * would turn it back. Tesseract's orientation model (OSD) tells how far it is turned, by the shapes of its letters; turned
 * where it is sure. Where it isn't (a dense form upside down it took for Greek at 0°, the real shipments' run), the page
 * is read on a small copy both ways up, and turned a half where its words read surer by a clear margin (a page the right
 * way up read 72 to 31, one upside down 28 to 43); a page with too little text tells nothing, and stays as it is.
 */
export async function upright(file: string): Promise<number> {
  const said = await run("tesseract", [file, "stdout", "--psm", "0"], 30_000).catch(() => "");
  let turn = Number(/Rotate:\s*(\d+)/.exec(said)?.[1] ?? 0);
  const sure = Number(/Orientation confidence:\s*([\d.]+)/.exec(said)?.[1] ?? 0);
  const { default: sharp } = await import("sharp");
  if (![90, 180, 270].includes(turn) || sure < 2) turn = (await readsSurerTurned(file, sharp)) ? 180 : 0;
  if (!turn) return 0;
  await sharp(file).rotate(turn).png().toFile(`${file}.up.png`);
  await fs.rename(`${file}.up.png`, file);
  return turn;
}

/** How sure the words of a page read, on average, over those of three letters or more (none: 0). */
const sureness = (ws: Seen[]) => { const long = ws.filter((w) => [...w.s].length >= 3); return long.length >= 40 ? long.reduce((n, w) => n + w.c, 0) / long.length : 0; };
/** Whether a page reads surer upside down: its small copy read both ways up, the turned one by a third more. */
async function readsSurerTurned(file: string, sharp: typeof import("sharp").default): Promise<boolean> {
  const small = `${file}.small.png`, turned = `${file}.turned.png`;
  try {
    await sharp(file).resize({ width: 1200, withoutEnlargement: true }).png().toFile(small);
    await sharp(small).rotate(180).png().toFile(turned);
    const read = async (f: string) => sureness(tsvWords(await run("tesseract", [f, "stdout", "-l", `${HOME_MODEL}+eng`, "--psm", "6", "tsv"], 60_000)));
    const [up, down] = [await read(small), await read(turned)];
    return up > 0 && down > up * 1.3;
  } catch { return false; } finally { await fs.rm(small, { force: true }); await fs.rm(turned, { force: true }); }
}

/**
 * How far a page's columns lean once its lines are level (a photo taken a little from the side: its verticals slant
 * where its lines don't), as x shifted per pixel down the page: the lean at which its ink falls into the sharpest
 * columns, each dark pixel projected across at that lean (the margins, a table's rules and edges, the letters' stems).
 */
export async function leanOf(file: string): Promise<number> {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(file).greyscale().resize({ width: 800 }).raw().toBuffer({ resolveWithObject: true });
  const xs: number[] = [], ys: number[] = [];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] < 110) { xs.push(x); ys.push(y - info.height / 2); }
  if (xs.length < 500) return 0;
  const score = (k: number) => {
    const bins = new Float64Array(info.width * 2);
    for (let i = 0; i < xs.length; i++) { const b = Math.round(xs[i] - ys[i] * k + info.width / 2); if (b >= 0 && b < bins.length) bins[b]++; }
    let s = 0; for (const n of bins) s += n * n; return s;
  };
  let best = 0, top = score(0);
  for (let k = -0.06; k <= 0.0601; k += 0.004) { const v = score(k); if (v > top) { top = v; best = k; } }
  for (let k = best - 0.004; k <= best + 0.004; k += 0.001) { const v = score(k); if (v > top) { top = v; best = k; } }
  // (a lean that sharpens the columns by under one part in a hundred is none: a levelled scan's best lean gained at most
  // 0.2%, a photo's at least 2.3%, 25 November)
  return top < 1.01 * score(0) ? 0 : Math.round(best * 1000) / 1000;
}

/** A page whose columns lean (leanOf) set upright, its lines kept level: a table's columns and a form's boxes stand one
 * under another again, as the rules read them (a photographed invoice read 10 of its 19 fields, 16 set upright). */
async function unlean(file: string) {
  const k = await leanOf(file).catch(() => 0);
  if (Math.abs(k) < 0.008) return;
  const { default: sharp } = await import("sharp");
  // x' = x - k·y: the page sheared back, on a canvas sharp widens to hold all of it
  await sharp(file).affine([[1, -k], [0, 1]], { background: "#ffffff" }).png().toFile(`${file}.lean.png`);
  await fs.rename(`${file}.lean.png`, file);
}

/** A scan's page made level (skewOf) where it is turned enough to split a table's rows. */
async function level(file: string) {
  const deg = await skewOf(file).catch(() => 0);
  if (Math.abs(deg) < 0.15) return;
  const { default: sharp } = await import("sharp");
  const out = `${file}.level.png`;
  await sharp(file).rotate(deg, { background: "#ffffff" }).png().toFile(out);
  await fs.rename(out, file);
}

/**
 * Specks on a page, per million pixels: dark dots with paper all round them two pixels away (a dirty scanner's glass, a
 * fax's grain), which no letter or stroke makes. A clean page or a photo has a few dozen at most; a speckled scan
 * thousands (measured 25 November: 2,100 on the generated scans, under 40 on the photos, none on a drawn PDF page).
 */
export async function specksOf(file: string): Promise<number> {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, ring = [-2 * W - 2, -2 * W, -2 * W + 2, -2, 2, 2 * W - 2, 2 * W, 2 * W + 2];
  let n = 0;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x, v = data[i];
    if (v > 170) continue;
    let light = 255;
    for (const d of ring) if (data[i + d] < light) light = data[i + d];
    if (light - v > 60) n++;
  }
  return n / ((W * H) / 1e6);
}
/** specks per million pixels above which a page is cleaned of them before it is read */
const SPECKLED = 300;
/** A speckled page cleaned of its specks (a median of three pixels, which takes a dot and leaves a stroke): read as it
 * is, Tesseract takes the specks for marks over the letters and reads the words round them wrong (on the generated
 * scans, a third of the fields to over half). A page without them is left as it is: the median softens a photo's
 * letters, already soft, and reads it worse. */
async function despeckle(file: string) {
  if ((await specksOf(file).catch(() => 0)) < SPECKLED) return;
  const { default: sharp } = await import("sharp");
  await sharp(file).median(3).png().toFile(`${file}.clean.png`);
  await fs.rename(`${file}.clean.png`, file);
}

/** The paper's light in each part of a page (the light end of each tile's pixels), the page drawn small. */
async function paperOf(file: string, width?: number) {
  const { default: sharp } = await import("sharp");
  const img = sharp(file).greyscale();
  const { data, info } = await (width ? img.resize({ width }) : img).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, T = 32, tw = Math.ceil(W / T), th = Math.ceil(H / T), paper = new Uint8Array(tw * th);
  const hist = new Uint32Array(256);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    hist.fill(0);
    let n = 0;
    for (let y = ty * T; y < Math.min(H, ty * T + T); y++) for (let x = tx * T; x < Math.min(W, tx * T + T); x++) { hist[data[y * W + x]]++; n++; }
    let k = 0, acc = 0;
    while (k < 255 && acc + hist[k] < n * 0.9) acc += hist[k++];
    paper[ty * tw + tx] = k;
  }
  return { data, W, H, T, tw, paper };
}

/**
 * How unevenly a page is lit: how far the paper's light differs across it (the lightest tenth of its parts against the
 * darkest tenth). A scan's paper is one light (0 on the generated scans and on a drawn page); a phone's photo falls off
 * across the page (about 55 on the generated photos, 25 November). One threshold over the whole page (Otsu's) tells
 * the ink from an evenly lit page best; a page lit unevenly is read with a threshold by area (Sauvola's), which keeps the
 * words in its darker parts and on a table's shaded headings (the photos read 46.5% of their fields right with one
 * threshold, 63.6% with one by area).
 */
export async function unevenLight(file: string): Promise<number> {
  const { paper } = await paperOf(file, 1240);
  const lv = [...paper].sort((a, b) => a - b);
  return lv[Math.floor(lv.length * 0.9)] - lv[Math.floor(lv.length * 0.1)];
}
/** the light's spread above which a page is read with a threshold by area */
const UNEVEN = 25;

/**
 * A scan's table without its rules: every unbroken run of ink across a fifteenth of the page's width, or down a
 * twentieth of it, which no letter makes, is paper again, with the pixel either side. Tesseract reads a ruled table's
 * rows badly, the rules taken for letters or the cells for pictures (on the generated invoices, the goods' rows went
 * unread); without them it reads each cell's words where they stand, which is what the rules read a table by.
 */
export async function eraseRules(file: string): Promise<number> {
  const { default: sharp } = await import("sharp");
  const { data, W, H, T, tw, paper } = await paperOf(file);
  const out = Buffer.from(data);
  const ink = (x: number, y: number) => data[y * W + x] < paper[Math.floor(y / T) * tw + Math.floor(x / T)] - 70;
  const across = Math.round(W / 15), down = Math.round(W / 20);
  let erased = 0;
  for (let y = 0; y < H; y++) {
    let run = 0;
    for (let x = 0; x <= W; x++) {
      if (x < W && ink(x, y)) { run++; continue; }
      if (run >= across) for (let i = x - run; i < x; i++) for (let yy = Math.max(0, y - 1); yy <= Math.min(H - 1, y + 1); yy++) { out[yy * W + i] = 255; erased++; }
      run = 0;
    }
  }
  for (let x = 0; x < W; x++) {
    let run = 0;
    for (let y = 0; y <= H; y++) {
      if (y < H && ink(x, y)) { run++; continue; }
      if (run >= down) for (let i = y - run; i < y; i++) for (let xx = Math.max(0, x - 1); xx <= Math.min(W - 1, x + 1); xx++) { out[i * W + xx] = 255; erased++; }
      run = 0;
    }
  }
  if (erased) {
    await sharp(out, { raw: { width: W, height: H, channels: 1 } }).png().toFile(`${file}.open.png`);
    await fs.rename(`${file}.open.png`, file);
  }
  return erased;
}

/** A scan's or a photo's page made ready to read: cleaned of specks, its table's rules taken out; how unevenly it is lit. */
async function prepare(file: string): Promise<boolean> {
  await despeckle(file);
  await eraseRules(file).catch(() => 0);
  return (await unevenLight(file).catch(() => 0)) > UNEVEN;
}

const pngSize = (b: Buffer) => (b.subarray(1, 4).toString("latin1") === "PNG" ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null);

/** A page image read by both models, and by the Chinese one where the machine has it. */
async function readImage(file: string, uneven = false): Promise<{ home: Seen[]; en: Seen[]; zh: Seen[] }> {
  // one block of text: the page's words where they stand (columns, tables), read in lines across it (ink told from paper
  // over the whole page, Otsu's, on an evenly lit page: read better than per letter or per tile, measured 4 November; a
  // page lit unevenly, by area, Sauvola's: unevenLight). Page segmentation 3 (blocks found first) read the same Russian
  // scans 55.6% as images and 78.3% as PDFs, 6 the same within a point either way (25 November).
  const args = (l: string) => [file, "stdout", "-l", l, "--psm", "6", ...(uneven ? ["-c", "thresholding_method=2"] : []), "tsv"];
  const home = tsvWords(await run("tesseract", args(HOME_MODEL)));
  const en = tsvWords(await run("tesseract", args("eng")));
  const zh = (await zhHere()) ? tsvWords(await run("tesseract", args(ZH_MODEL))) : [];
  return { home, en, zh };
}

/**
 * The text of a file by OCR: a PDF's pages (only these, when given), or an image. A PDF's own text (`own`: its pieces
 * per page and its pages' sizes, from pdfText) checks what the OCR reads. Null when the engine isn't here or can't read
 * the file.
 */
export async function engineText(bytes: Buffer, pages?: number[], own?: { raw: Word[][]; sizes: { w: number; h: number }[] }): Promise<PdfText | null> {
  if (!(await engineHere())) return null;
  return inTurn(async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "sila-ocr-"));
    try {
      const isPdf = bytes.subarray(0, 5).toString("latin1") === "%PDF-";
      const lines: TextLine[] = [];
      if (isPdf) {
        await fs.writeFile(path.join(dir, "in.pdf"), bytes);
        const want = (pages?.length ? pages : Array.from({ length: own?.sizes.length ?? LIMITS.pages }, (_, i) => i + 1)).slice(0, LIMITS.pages);
        for (const p of want) {
          const out = path.join(dir, `p${p}`);
          const pt = own?.sizes[p - 1];
          try { await run("pdftoppm", [...drawSize(pt), "-gray", "-png", "-f", String(p), "-l", String(p), "-singlefile", path.join(dir, "in.pdf"), out]); } catch (e) { if (stopped(e)) throw e; if (!own) break; continue; }
          const png = await fs.readFile(`${out}.png`).catch(() => null), size = png && pngSize(png);
          if (!size) continue;
          const k = pt ? size.w / pt.w : DPI / 72;
          const stored = pt && own?.raw[p - 1] ? ownWords(own.raw[p - 1], pt.h, k) : [];
          // (a page with no text of its own is a scan, perhaps turned: a quarter or a half, or a little)
          if (!stored.length) { await upright(`${out}.png`); await level(`${out}.png`); await unlean(`${out}.png`); }
          const uneven = !stored.length && (await prepare(`${out}.png`));
          const { home, en, zh } = await readImage(`${out}.png`, uneven);
          lines.push(...asLines(p, stored.length ? checked(home, en, stored) : withHan(merged(home, en), zh), k, size.h, size.w));
          await fs.rm(`${out}.png`, { force: true });
        }
        return { pages: own?.sizes.length ?? want.length, lines, text: lines.map((l) => l.text).join("\n") };
      }
      // an image: upright as the camera held it, in grey, at a size to read (fitImage); each page of a TIFF a scanner's
      // feeder saved several in (a covering letter first, the document after it)
      const { default: sharp } = await import("sharp");
      const count = Math.max(1, Math.min(LIMITS.pages, (await sharp(bytes, { limitInputPixels: 40_000_000 }).metadata()).pages ?? 1));
      for (let p = 0; p < count; p++) {
        const img = sharp(bytes, { limitInputPixels: 40_000_000, page: p }).rotate();
        const meta = await img.metadata();
        const w = meta.autoOrient?.width ?? meta.width ?? 0, h = meta.autoOrient?.height ?? meta.height ?? 0;
        const file = path.join(dir, `img${p}.png`);
        // (its contrast left as it is: stretched, a page with little ink turns the paper's specks into ink)
        await img.resize(fitImage(w, h)).grayscale().png().toFile(file);
        await upright(file);
        await level(file);
        await unlean(file);
        const uneven = await prepare(file);
        const size = pngSize(await fs.readFile(file));
        if (!size) continue;
        const { home, en, zh } = await readImage(file, uneven);
        lines.push(...asLines(p + 1, withHan(merged(home, en), zh), DPI / 72, size.h, size.w));
      }
      return lines.length ? { pages: count, lines, text: lines.map((l) => l.text).join("\n") } : null;
    } catch (e) {
      // (stopped before it finished is no file without text: read again later, QA RD-13)
      if (stopped(e)) throw new Unfinished("the OCR stopped before it finished");
      return null;
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  });
}
