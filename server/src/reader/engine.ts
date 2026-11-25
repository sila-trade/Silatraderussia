import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { arabicText, linesOf, readingOrder, rightToLeftPage, wordsOf, type PdfText, type TextLine, type Word } from "./text";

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
/** pages read by OCR, a document: as many as Sila reads of a PDF's own text */
const MAX_PAGES = 12;

const run = (cmd: string, args: string[], timeout = TIMEOUT_MS) => new Promise<string>((resolve, reject) => {
  execFile(cmd, args, { timeout, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, OMP_THREAD_LIMIT: "1" }, killSignal: "SIGKILL" }, (err, out) => (err ? reject(err) : resolve(out)));
});

let probed: Promise<boolean> | undefined;
/** The model for the country's own script (Tesseract's Russian, which reads Cyrillic), read beside the English one. */
export const HOME_MODEL = "rus";
/** Whether this machine has the engine: Tesseract with its Russian and English models, and poppler to draw a PDF's pages. */
export const engineHere = () => (probed ??= Promise.all([run("tesseract", ["--list-langs"], 10_000), run("pdftoppm", ["-v"], 10_000).catch((e: { stderr?: string }) => e.stderr ?? "")])
  .then(([langs]) => new RegExp(`\\b${HOME_MODEL}\\b`).test(langs) && /\beng\b/.test(langs)).catch(() => false));

/** one file at a time: the engine's memory (about 150 MB a page) stays within a small server's */
let queue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T>(f: () => Promise<T>): Promise<T> => { const p = queue.then(f, f); queue = p.catch(() => {}); return p; };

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
const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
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

const overlap = (a: Seen, b: Seen) => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
};
const inside = (p: Seen, box: Seen) => { const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2; return cx >= box.x0 - 2 && cx <= box.x1 + 2 && cy >= box.y0 - 2 && cy <= box.y1 + 2; };
const mean = (ws: Seen[]) => (ws.length ? ws.reduce((n, w) => n + w.c * w.s.length, 0) / ws.reduce((n, w) => n + w.s.length, 0) : 0);
const byX = (a: Seen, b: Seen) => a.x0 - b.x0;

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
  const out: Seen[] = [], alike: { home: Seen[]; en: Seen[] }[] = [];
  for (const g of groups.values()) {
    const homeText = g.home.map((w) => w.s).join(""), enText = g.en.map((w) => w.s).join("");
    // (the number sign, which the English model reads as letters: "Ne", "No")
    if (homeText === "№") { for (const w of g.home) out.push({ ...w, c: 1 }); continue; }
    // the same letters in both scripts ("ООО", "INVOICE"): Latin where it has figures (a code), else as its line is
    if (g.home.length && g.en.length && scriptOf(enText) === "la" && asLatin(homeText) === asLatin(enText)) {
      if (/\p{Nd}/u.test(enText)) for (const w of g.en) out.push({ ...w, c: 1 });
      else alike.push(g);
      continue;
    }
    const a = scriptOf(homeText) === "home" ? mean(g.home) : mean(g.home) * 0.5, e = scriptOf(enText) === "home" ? 0 : mean(g.en);
    const take = !g.en.length || (g.home.length && a >= e) ? g.home : g.en, other = take === g.home ? g.en : g.home;
    // (a Cyrillic word only the Russian model can read, nothing on a scan confirms: never sure, the sender checks it)
    for (const w of take) out.push({ ...w, c: other.some((o) => overlap(o, w) >= 0.5 && bare(o.s) === bare(w.s)) ? 1 : HOME.test(w.s) ? Math.min(w.c, 0.85) : w.c });
  }
  // a word both scripts print alike, in the script of the words beside it on its line (Latin where they are), sure
  for (const g of alike) {
    const w0 = g.en[0], h = w0.y1 - w0.y0;
    const line = out.filter((o) => Math.min(o.y1, w0.y1) - Math.max(o.y0, w0.y0) >= h * 0.5).map((o) => o.s).join(" ");
    for (const w of count(line, HOME) > count(line, LATIN) ? g.home : g.en) out.push({ ...w, c: 1 });
  }
  // (a table's rules and a stamp's specks read as marks, or as a letter or two neither model is sure of: not words)
  return out.filter((w) => !/^[|¦[\]{}=_~—–\<>«»©®°*•]+$/.test(w.s) && !(bare(w.s).length <= 2 && w.c < 0.4)).sort((a, b) => a.y0 - b.y0 || byX(a, b));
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

/** A scan's page made level (skewOf) where it is turned enough to split a table's rows. */
async function level(file: string) {
  const deg = await skewOf(file).catch(() => 0);
  if (Math.abs(deg) < 0.15) return;
  const { default: sharp } = await import("sharp");
  const out = `${file}.level.png`;
  await sharp(file).rotate(deg, { background: "#ffffff" }).png().toFile(out);
  await fs.rename(out, file);
}

const pngSize = (b: Buffer) => (b.subarray(1, 4).toString("latin1") === "PNG" ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null);

/** A page image read by both models. */
async function readImage(file: string): Promise<{ home: Seen[]; en: Seen[] }> {
  // one block of text: the page's words where they stand (columns, tables), read in lines across it (ink told from paper
  // over the whole page, Otsu's: read better here than per letter or per tile, photos too, measured 4 November)
  const args = (l: string) => [file, "stdout", "-l", l, "--psm", "6", "tsv"];
  const home = tsvWords(await run("tesseract", args(HOME_MODEL)));
  const en = tsvWords(await run("tesseract", args("eng")));
  return { home, en };
}

/**
 * The text of a file by OCR: a PDF's pages (only these, when given), or an image. A PDF's own text (`own`: its pieces
 * per page and its pages' sizes, from pdfText) checks what the OCR reads. Null when the engine isn't here or can't read
 * the file.
 */
export async function engineText(bytes: Buffer, pages?: number[], own?: { raw: Word[][]; sizes: { w: number; h: number }[] }): Promise<PdfText | null> {
  if (!(await engineHere())) return null;
  return oneAtATime(async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "sila-ocr-"));
    try {
      const isPdf = bytes.subarray(0, 5).toString("latin1") === "%PDF-";
      const lines: TextLine[] = [];
      if (isPdf) {
        await fs.writeFile(path.join(dir, "in.pdf"), bytes);
        const want = (pages?.length ? pages : Array.from({ length: own?.sizes.length ?? MAX_PAGES }, (_, i) => i + 1)).slice(0, MAX_PAGES);
        for (const p of want) {
          const out = path.join(dir, `p${p}`);
          const pt = own?.sizes[p - 1];
          try { await run("pdftoppm", [...drawSize(pt), "-gray", "-png", "-f", String(p), "-l", String(p), "-singlefile", path.join(dir, "in.pdf"), out]); } catch { if (!own) break; continue; }
          const png = await fs.readFile(`${out}.png`).catch(() => null), size = png && pngSize(png);
          if (!size) continue;
          const k = pt ? size.w / pt.w : DPI / 72;
          const stored = pt && own?.raw[p - 1] ? ownWords(own.raw[p - 1], pt.h, k) : [];
          // (a page with no text of its own is a scan, perhaps turned a little)
          if (!stored.length) await level(`${out}.png`);
          const { home, en } = await readImage(`${out}.png`);
          lines.push(...asLines(p, stored.length ? checked(home, en, stored) : merged(home, en), k, size.h, size.w));
          await fs.rm(`${out}.png`, { force: true });
        }
        return { pages: own?.sizes.length ?? want.length, lines, text: lines.map((l) => l.text).join("\n") };
      }
      // an image: upright as the camera held it, in grey, at a size to read (fitImage)
      const { default: sharp } = await import("sharp");
      const img = sharp(bytes, { limitInputPixels: 40_000_000 }).rotate();
      const meta = await img.metadata();
      const w = meta.autoOrient?.width ?? meta.width ?? 0, h = meta.autoOrient?.height ?? meta.height ?? 0;
      const file = path.join(dir, "img.png");
      // (its contrast left as it is: stretched, a page with little ink turns the paper's specks into ink)
      await img.resize(fitImage(w, h)).grayscale().png().toFile(file);
      await level(file);
      const size = pngSize(await fs.readFile(file));
      if (!size) return null;
      const { home, en } = await readImage(file);
      lines.push(...asLines(1, merged(home, en), DPI / 72, size.h, size.w));
      return { pages: 1, lines, text: lines.map((l) => l.text).join("\n") };
    } catch {
      return null;
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  });
}
