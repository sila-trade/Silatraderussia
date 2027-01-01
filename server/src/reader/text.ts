// A PDF's own text, read on Sila's server (no model, nothing leaves it): each page's words where they stand, grouped
// into lines from top to bottom. Most documents a company's system makes (invoices, packing lists, bills of lading,
// certificates printed from a registry) carry their text this way; a scan carries none, and is said to.
//
// Uploaded files are untrusted: pdf.js (6, which compiles no code from a file) runs with no fonts loaded and no
// scripts or forms, on a bounded number of pages, within a time limit.

import { pdfTooComplex } from "../lib/scan";

/** a word where it stands; `c` is how sure the text is when an OCR read it from an image (a PDF's own text is sure) */
/** (`word`: one word as Sila's own OCR reads it, where an OCR service's box is a phrase) */
export type Word = { s: string; x: number; y: number; w: number; h: number; c?: number; word?: true;
  /** a workbook's number, as its cell holds it: with a point for its decimal mark, whatever the sheet's other text writes */
  num?: true };
export type TextLine = { page: number; y: number; words: Word[]; text: string };
/** (and, from a PDF, each page's pieces of text where they stand, before they are read into lines, and its size in
 * points: what Sila's OCR checks its reading against, reader/engine.ts) */
export type PdfText = { pages: number; lines: TextLine[]; text: string; raw?: Word[][]; sizes?: { w: number; h: number }[];
  /** the pages whose text is drawn invisible over the page's image: a scanner's OCR laid under the scan (`underImage`) */
  under?: number[] };

export const MAX_PAGES = 12;
const TIMEOUT_MS = 20_000;
/** text runs read, a page and a document: a trade document has a few hundred a page; tens of thousands is a file made
 * to tie the reader up, and it is unreadable */
export const MAX_RUNS_PAGE = 5_000, MAX_RUNS = 20_000;

/** Words on one line: the same baseline within half a word's height, or (an OCR's boxes, whose bottoms wander) boxes
 * that mostly overlap in height; then left to right. */
export function linesOf(page: number, words: Word[]): TextLine[] {
  const sorted = [...words].sort((a, b) => b.y - a.y || a.x - b.x);
  const out: TextLine[] = [];
  const shared = (l: TextLine, w: Word) => { const f = l.words[0]; return (Math.min(f.y + f.h, w.y + w.h) - Math.max(f.y, w.y)) / Math.min(f.h, w.h); };
  for (const w of sorted) {
    const tol = Math.max(2, w.h * 0.5);
    // the lines go down the page as the words do: only the last ones are near enough to share this word's baseline or
    // box (a line's y is its first word's, above or level with this word), so the search starts where they begin
    let k = out.length;
    while (k > 0 && out[k - 1].y - w.y <= Math.max(tol, w.h)) k--;
    let line: TextLine | undefined;
    for (let i = k; i < out.length && !line; i++) if (Math.abs(out[i].y - w.y) <= tol || (w.c !== undefined && shared(out[i], w) >= 0.5)) line = out[i];
    if (line) line.words.push(w);
    else out.push({ page, y: w.y, words: [w], text: "" });
  }
  for (const l of out) {
    l.words.sort((a, b) => a.x - b.x);
    l.text = joined(l.words);
  }
  return out.filter((l) => l.text).sort((a, b) => b.y - a.y);
}

/** A line's words as text: a space where they stand apart; a cell's gap (wide) kept as a tab so columns stay apart. */
export const joined = (words: Word[]) => words.reduce((t, w, i) => {
  if (!i) return w.s;
  const prev = words[i - 1], gap = w.x - (prev.x + prev.w);
  return t + (gap > Math.max(6, w.h * 1.2) ? "\t" : gap > w.h * 0.15 && !t.endsWith(" ") && !w.s.startsWith(" ") ? " " : "") + w.s;
}, "").replace(/[ ]{2,}/g, " ").trim();

/** Arabic letters, and the shapes a page prints them in (initial, medial, final, joined). */
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN = /\p{Script=Latin}/u, FIGURE = /\p{Nd}/u;
/** the Arabic letters that join the letter after them (all but ا أ إ آ ء ؤ ة د ذ ر ز و ى) */
const JOINS = /[ئبت-خس-غف-هي]/;
/**
 * Arabic as it is written: its printed shapes as its letters; the Persian forms of yeh and kaf some fonts print (ی, ک)
 * as the Arabic letters they show; its digits (Arabic-Indic, Persian) and separators as the digits and separators Sila
 * keeps. And lam-alef, the one shape every font joins "لا" into, which a PDF made by a word processor gives back to front
 * after an alef ("اإلدارة", "االتصاالت"; two alefs never stand together in Arabic): "الإدارة", "الاتصالات".
 */
export const arabicText = (s: string) => s.replace(/[\uFB50-\uFDFF\uFE70-\uFEFF]+/g, (m) => m.normalize("NFKC"))
  .replace(/\u06CC/g, "\u064A").replace(/\u06A9/g, "\u0643").replace(/([\u0622\u0623\u0625\u0627])([\u0622\u0623\u0625\u0627])\u0644/g, "$1\u0644$2")
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6F0))
  .replace(/\u066B/g, ".").replace(/[\u066C\u060C]/g, ",").replace(/\u061B/g, ";").replace(/\u0640/g, "");

/** A page that reads right to left: more Arabic letters on it than Latin ones. */
export const rightToLeftPage = (lines: TextLine[]) => {
  let ar = 0, la = 0;
  for (const l of lines) for (const ch of l.text) if (ARABIC.test(ch)) ar++; else if (LATIN.test(ch)) la++;
  return ar > la;
};

/** A line's pieces as its words: the pieces that touch, one word (an Arabic word's shapes, a number, a Latin word), each
 * with its kind (Arabic R, Latin L, a number alone E, a mark N) and its text as it reads. */
export function wordsOf(l: TextLine): { k: string; ps: Word[]; s: string }[] {
  const pieces = [...l.words].sort((a, b) => a.x - b.x);
  const kind = (s: string) => (ARABIC.test(s) ? "R" : LATIN.test(s) ? "L" : FIGURE.test(s) ? "E" : "N");
  const words: { k: string; ps: Word[]; s: string }[] = [];
  for (const p of pieces) {
    const last = words[words.length - 1], prev = last?.ps[last.ps.length - 1], k = kind(p.s);
    const touches = prev && p.x - (prev.x + prev.w) <= Math.max(1, p.h * 0.15) && !/\s$/.test(prev.s) && !/^\s/.test(p.s);
    if (last && touches && (last.k === k || k === "N" || last.k === "N")) { last.ps.push(p); if (last.k === "N") last.k = k; } else words.push({ k, ps: [p], s: "" });
  }
  // a line given letter by letter: a piece of two or three Arabic letters is one shape joining them (a ligature: "لي",
  // and "لا", which every font joins), whose letters pdf.js turns back to front as it does a run's; they are put back in
  // their order. Shapes standing apart that pdf.js put together read as they are: each but the last is a letter that
  // joins nothing after it ("رة", "دي"), where a ligature's letters each join the next.
  const arabicPieces = pieces.filter((p) => ARABIC.test(p.s)), byLetter = arabicPieces.filter((p) => p.s.length === 1).length * 2 >= arabicPieces.length;
  const apart = (s: string) => [...s].slice(0, -1).every((c) => !JOINS.test(c)), joining = (s: string) => [...s].reverse().slice(0, -1).every((c) => JOINS.test(c));
  const ligature = (s: string) => byLetter && /^[ء-ي]{2,3}$/.test(s) && ((joining(s) && !apart(s)) || /^[اأإآ]ل$/.test(s));
  const piece = (s: string) => (ligature(s) ? [...s].reverse().join("") : s);
  for (const w of words) w.s = arabicText((w.k === "R" ? [...w.ps].reverse().map((p) => piece(p.s)) : w.ps.map((p) => p.s)).join(""));
  // (a bracket round Arabic words as it prints, mirrored: no Arabic word opens with ")" or closes with "(")
  for (const w of words) if (w.k === "R") w.s = w.s.replace(/^\)/, "(").replace(/\($/, ")");
  return words;
}

/**
 * A line with Arabic in it, as it reads. A page gives it piece by piece (a letter's printed shape, a run of figures)
 * left to right, as it shows. On a page that reads right to left, the line reads from the right: a run of Latin words
 * or figures in it still left to right, a mark between two runs (a colon, a slash) going with the Arabic, and its words
 * placed again from the page's right edge, so a label and the value after it (to its left on the page) read as they do
 * on a left-to-right line and a table's columns still stand under their headings. On a page that reads left to right,
 * only its Arabic runs (a name, a description) read right to left where they stand.
 */
export function readingOrder(l: TextLine, width: number, rtl: boolean): TextLine {
  // (a line with no Arabic on a page that reads right to left still stands where its cells do: a table's row of figures
  // and codes under its Arabic headings)
  if (!rtl && !l.words.some((w) => ARABIC.test(w.s))) return l;
  const words = wordsOf(l);
  // (a word's space is about a quarter of its height; a cell's gap, its padding on either side, more than half)
  const apartCells = (a: { ps: Word[] }, b: { ps: Word[] }) => { const p = a.ps[a.ps.length - 1], q = b.ps[0]; return q.x - (p.x + p.w) > Math.max(4, q.h * 0.6); };
  const box = (ps: Word[]) => { const x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x + p.w)); return { x0, x1 }; };
  const text = (w: { s: string }) => w.s;
  const out: Word[] = [];
  if (rtl) {
    // numbers read left to right with the Latin words beside them ("Model AC 18000", "IBAN … 4158 7022 0016"), a cell's
    // gap apart from them (a table's cells: "31.25", "12,500.00"); a mark between two of them is theirs, any other goes
    // with the Arabic
    words.forEach((w) => { if (w.k === "E") w.k = "L"; });
    words.forEach((w, i) => { if (w.k === "N") { w.k = words[i - 1]?.k === "L" && words[i + 1]?.k === "L" ? "L" : "R"; if (w.k === "R") w.s = arabicText([...w.ps].reverse().map((p) => p.s).join("")); } });
    for (let i = 0; i < words.length;) {
      if (words[i].k === "L") {
        // a left-to-right run: placed as a whole from the right edge, its words in their own order
        // (a run stops at a cell's gap: a table's cells each stand under their own heading, "DAP | 30/10/2026 | NTS-…")
        let j = i;
        while (j + 1 < words.length && words[j + 1].k === "L" && !apartCells(words[j], words[j + 1])) j++;
        const run = words.slice(i, j + 1), r = box(run.flatMap((w) => w.ps));
        for (const w of run) { const b = box(w.ps); out.push({ ...w.ps[0], s: text(w), x: width - r.x1 + (b.x0 - r.x0), w: b.x1 - b.x0 }); }
        i = j + 1;
      } else {
        // an Arabic word, its pieces right to left; a number alone as it is written
        const b = box(words[i].ps);
        out.push({ ...words[i].ps[0], s: text(words[i]), x: width - b.x1, w: b.x1 - b.x0 });
        i++;
      }
    }
  } else {
    for (let i = 0; i < words.length;) {
      // an Arabic run (its words, and the numbers and marks between them) read right to left within the room it takes
      let j = i;
      if (words[i].k === "R") { while (j + 1 < words.length && words[j + 1].k !== "L") j++; while (words[j].k !== "R") j--; }
      const run = words.slice(i, j + 1), r = box(run.flatMap((w) => w.ps));
      for (const w of run) { const b = box(w.ps); out.push({ ...w.ps[0], s: text(w), x: words[i].k === "R" ? r.x0 + (r.x1 - b.x1) : b.x0, w: b.x1 - b.x0 }); }
      i = j + 1;
    }
  }
  out.sort((a, b) => a.x - b.x);
  return { ...l, words: out, text: joined(out) };
}

/** The text of a PDF, or null when it isn't a PDF pdf.js can open. Pages without text count, with no lines. */
export async function pdfText(bytes: Buffer, upTo = MAX_PAGES): Promise<PdfText | null> {
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") return null;
  // one that would take more than its reading is worth (too many objects, or parts that grow past reason) is not read
  if (await pdfTooComplex(bytes)) return null;
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, enableXfa: false, useSystemFonts: false, verbosity: 0, stopAtErrors: false });
  const timer = setTimeout(() => { void task.destroy(); }, TIMEOUT_MS);
  try {
    const doc = await task.promise;
    const lines: TextLine[] = [], raw: Word[][] = [], sizes: { w: number; h: number }[] = [], under: number[] = [];
    let runs = 0;
    for (let p = 1; p <= Math.min(doc.numPages, upTo); p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      runs += tc.items.length;
      if (tc.items.length > MAX_RUNS_PAGE || runs > MAX_RUNS) return null;
      const words: Word[] = [];
      for (const it of tc.items) {
        if (!("str" in it) || !it.str.trim()) continue;
        const t = it.transform as number[];
        // (text set at a slant, a stamp's lettering round its rim or a watermark across the page, is no line of the
        // document: read with it, its letters joined the words beside them, "SEP.8,2026C")
        if (Math.abs(t[1]) > 0.05 * Math.abs(t[0] || 1) || Math.abs(t[2]) > 0.05 * Math.abs(t[3] || 1)) continue;
        words.push({ s: it.str.replace(/\s+/g, " "), x: t[4], y: t[5], w: it.width, h: it.height || Math.abs(t[3]) || 8 });
      }
      if (await underImage(page, pdfjs.OPS)) under.push(p);
      // (a line with Arabic in it in the order it reads, the page's own direction first)
      const { width, height } = page.getViewport({ scale: 1 }), on = linesOf(p, words), rtl = rightToLeftPage(on);
      lines.push(...on.map((l) => readingOrder(l, width, rtl)));
      raw.push(words); sizes.push({ w: width, h: height });
      page.cleanup();
    }
    return { pages: doc.numPages, lines, text: lines.map((l) => l.text).join("\n"), raw, sizes, ...(under.length ? { under } : {}) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    await task.destroy().catch(() => {});
  }
}

/**
 * Whether a page's text is a scanner's OCR laid under its scan: the page paints an image and draws its text (nine runs in
 * ten or more) invisible (render mode 3, or 7 as a clip) over it, so that it can be searched and copied. That text is what
 * the scanner's program guessed the image says, not what the document's issuer wrote: it is read as the scan it is
 * (textLinesOf), never as sure as a PDF's own text, however few of its words are junk (the real shipments' run: invoice
 * numbers with O for 0, a bank's name half in Cyrillic, weights without their decimals, at 3 to 5 % odd words).
 */
async function underImage(page: { getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[][] }> }, O: Record<string, number>): Promise<boolean> {
  const ol = await page.getOperatorList().catch(() => null);
  if (!ol) return false;
  const show = new Set([O.showText, O.showSpacedText, O.nextLineShowText, O.nextLineSetSpacingShowText]);
  const image = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageXObjectRepeat, O.paintJpegXObject].filter((x) => x !== undefined));
  let mode = 0, hidden = 0, shown = 0, images = 0;
  const kept: number[] = [];
  ol.fnArray.forEach((fn, i) => {
    if (fn === O.save) kept.push(mode);
    else if (fn === O.restore) mode = kept.pop() ?? 0;
    else if (fn === O.setTextRenderingMode) mode = Number(ol.argsArray[i]?.[0]) || 0;
    else if (show.has(fn)) { if (mode === 3 || mode === 7) hidden++; else shown++; }
    else if (image.has(fn)) images++;
  });
  return images > 0 && hidden >= 10 && hidden >= 9 * shown;
}

/**
 * A page's own text that can't be read as written: a font that draws a letter's dots apart from the letter (as some
 * Arabic fonts do) leaves its letters undotted in the PDF's text (ٮ, ں, ە) and its dots as nothing (U+0000)
 */
// eslint-disable-next-line no-control-regex -- NUL is what a font without a usable ToUnicode map gives: counted on purpose
export const garbled = (text: string) => (text.match(/[\u0000\u066E\u066F\u06A1\u06BA\u06D5]/g) ?? []).length >= 3
  // (or one that gives a shape's letters over and over, "يعتربربربو")
  || (text.match(/([\u0621-\u064A]{2})\1\1/g) ?? []).length >= 3
  // (or a scanner's own OCR laid under its image, its words junk: two alphabets in one word, signs amid the letters,
  // a Latin letter run into Cyrillic ones and a caret: the page is read by Sila's OCR instead, QA RD-05)
  || junkLayer(text);
/** a scanner's own OCR under its image whose words are junk (QA RD-05): never read as the PDF's own text */
export const junkLayer = (text: string) => {
  // (a compound's parts each a word of its own: "USB-\u043A\u0430\u0431\u0435\u043B\u044C")
  const words = text.split(/[\s\-\u2010-\u2014/]+/).filter((w) => (w.match(/\p{L}/gu) ?? []).length >= 3);
  // (a word of two alphabets, a sign or a figure amid its letters, a capital after a small letter: a PDF's own text has
  // under 1% such words, the junk layers of the broker's scans 5% to 40%; not a name's shape, "iPhone", "GmbH", nor a
  // formula's, "H2SO4")
  const odd = words.filter((w) => (/[A-Za-z]/.test(w) && /[\u0410-\u042F\u0430-\u044F\u0401\u0451]/.test(w))
    || /\p{L}[^\p{L}\p{M}\d\s\0.,;:'"()\u00AB\u00BB/\\\-\u2019\u2018\u201C\u201D@&+\u2116]+\p{L}/u.test(w) || (/\p{L}\d\p{L}/u.test(w) && /\p{Ll}/u.test(w))
    || (/\p{Ll}\p{Lu}/u.test(w) && !/^(\p{Ll}\p{Lu}\p{Ll}+|\p{Lu}\p{Ll}+\p{Lu})$/u.test(w)));
  return words.length >= 20 && odd.length >= words.length * 0.05;
};

/** The OCR stopped before it finished (its time ran out, the system stopped it, the service is busy): the file is read
 * again later, never kept as one Sila can't read (QA RD-13) */
export class Unfinished extends Error {}

/** Whether a PDF carries text to read (a scan has none, or only a few stray marks). */
export const hasText = (t: PdfText | null) => !!t && t.text.replace(/\s+/g, "").length >= 40;
