import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { docNamed } from "@core/catalog";
import { fmtDate } from "../../../web/src/lib/format";
import { HOME } from "@core/home";
import { type Bi, inLangOf } from "../../../web/src/lib/i18n";
import { type Msg, msg, renderBi } from "@core/msg";
import { PDF_UI } from "@core/pdf-ui";
import type { Doc, State } from "@core/types";
import { pdfEncrypted, pdfTooComplex } from "../lib/scan";
import { forPdf } from "../lib/image";
import { isWorkbook, sheetsOf } from "../lib/workbook";
import { columnPoints, type Sheet } from "../lib/xlsx";

// What Sila's PDFs are drawn with (ADR 0020): A4 pages, Inter (and JetBrains Mono for numbers and fingerprints)
// embedded with their Cyrillic, text that flows down pages, rows of cells, and a document's own pages as its sender
// uploaded it. Every word is the core's (pdf-ui.ts, the catalogue's `pdf.*`), in the platform's language.

export type Bytes = (sha256: string) => Promise<{ bytes: Buffer; mime: string } | null>;

export const A4 = { w: 595.28, h: 841.89 }, M = 48;
export const INK = rgb(0.06, 0.09, 0.16), MUTED = rgb(0.38, 0.42, 0.5), LINE = rgb(0.85, 0.88, 0.92);
export const OK = rgb(0.05, 0.5, 0.3), BAD = rgb(0.75, 0.15, 0.15), WARN = rgb(0.7, 0.45, 0.05);

export type Fonts = { r: PDFFont; b: PDFFont; m: PDFFont };

/** A text in the platform's language (home.ts HOME.language): every PDF speaks it. */
export const say = (x: Bi) => inLangOf(x, HOME.language);
/** A catalogue sentence, its values filled, in the platform's language. */
export const said = (m: Msg) => say(renderBi(m));
/** The words for the core's sentences with values that take them as a whole (filing.ts sheetRows). */
export const WORDS = { L: say, tx: (en: string, ru?: string) => (HOME.language === "ru" ? ru ?? en : en), lang: HOME.language };

/** Latin letters a font lacks with no accent to drop: written as the letter they stand for. */
const BARE: Record<string, string> = { "ı": "i", "Ł": "L", "ł": "l", "Đ": "D", "đ": "d", "Ħ": "H", "ħ": "h", "ŀ": "l", "Ŀ": "L", "ĸ": "k", "ŉ": "n", "Ŋ": "N", "ŋ": "n", "Ŧ": "T", "ŧ": "t" };

const CHARSETS = new WeakMap<PDFFont, Set<number>>();
/**
 * The text as the embedded fonts can draw it. A letter they lack is written as its plain letter, as bank messages carry
 * such names (SWIFT's character set): "Sanayi A.S.", never "A.?."; what has no letter they hold becomes "?".
 */
export function plain(f: PDFFont, x: string) {
  // (a font's letters read once, not for every line drawn: DR-09)
  const ok = CHARSETS.get(f) ?? new Set(f.getCharacterSet());
  CHARSETS.set(f, ok);
  const t = x.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, "->").replace(/\u00a0/g, " ");
  const fits = (c: string) => [...c].every((y) => ok.has(y.codePointAt(0)!));
  return [...t].map((c) => {
    if (ok.has(c.codePointAt(0)!)) return c;
    const base = BARE[c] ?? c.normalize("NFD").replace(/\p{M}/gu, "");
    return base && base !== c && fits(base) ? base : "?";
  }).join("");
}

/** the most a cell says: a longer text is cut, so one row never outgrows a page */
const CELL = 600;
/** A text as the lines it takes in `width`; one longer than CELL is cut unless `whole` (a print form cuts nothing). */
function wrap(f: PDFFont, size: number, text: string, width: number, whole = false): string[] {
  const out: string[] = [];
  for (const para of plain(f, text.length > CELL && !whole ? `${text.slice(0, CELL)}...` : text).split("\n")) {
    let line = "";
    // (a no-break space holds a figure's groups and its sign together: "3 696 000 ₽" never breaks)
    for (const word of para.split(/[ \t]+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      // a word wider than the cell (a document's number) breaks after a hyphen or a slash where one fits, so the number
      // reads in its own parts ("TRANSFORMERS-INV-" / "13031"); else where it reaches the edge, measured one character
      // at a time (linear)
      if (f.widthOfTextAtSize(line, size) > width) {
        let cur = "", w = 0, cut = -1;
        for (const ch of line) {
          const cw = f.widthOfTextAtSize(ch, size);
          if (cur && w + cw > width) {
            const rest = cut > 0 ? cur.slice(cut) : "";
            out.push(cut > 0 ? cur.slice(0, cut) : cur); cur = rest; w = rest ? f.widthOfTextAtSize(rest, size) : 0; cut = -1;
          }
          cur += ch; w += cw;
          if (ch === "-" || ch === "/") cut = cur.length;
        }
        line = cur;
      }
    }
    out.push(line);
  }
  return out;
}

export const day = (iso?: string) => (iso ? fmtDate(iso, HOME.language) : "-");
export const shortHash = (h?: string) => (h ? `${h.slice(0, 8)}...${h.slice(-6)}` : "-");

/** A writer that flows text down pages, starting a new one when the space runs out. */
export function writer(pdf: PDFDocument, f: Fonts) {
  let page: PDFPage = pdf.addPage([A4.w, A4.h]);
  let y = A4.h - M;
  const room = (h: number) => { if (y - h < M + 24) { page = pdf.addPage([A4.w, A4.h]); y = A4.h - M; } };
  const text = (t: string, o: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; x?: number; width?: number; gap?: number } = {}) => {
    const size = o.size ?? 9.5, font = o.font ?? f.r, x = o.x ?? M, width = o.width ?? A4.w - M - x;
    for (const line of wrap(font, size, t, width)) {
      room(size * 1.35);
      page.drawText(line, { x, y: y - size, size, font, color: o.color ?? INK });
      y -= size * 1.35;
    }
    y -= o.gap ?? 0;
  };
  const rule = (gap = 6) => { room(gap * 2); y -= gap; page.drawLine({ start: { x: M, y }, end: { x: A4.w - M, y }, thickness: 0.6, color: LINE }); y -= gap; };
  /** A row of cells at fixed x positions; the tallest cell sets the row's height. */
  const row = (cells: { t: string; x: number; w: number; font?: PDFFont; color?: ReturnType<typeof rgb> }[], size = 8.5) => {
    const lines = cells.map((c) => wrap(c.font ?? f.r, size, c.t, c.w));
    const h = Math.max(...lines.map((l) => l.length)) * size * 1.3 + 3;
    room(h);
    cells.forEach((c, i) => lines[i].forEach((l, j) => page.drawText(l, { x: c.x, y: y - size - j * size * 1.3, size, font: c.font ?? f.r, color: c.color ?? INK })));
    y -= h;
  };
  return { text, rule, row, space: (h: number) => { y -= h; }, keep: room, pages: () => pdf.getPageCount() };
}

/**
 * A PDF whose pages can be copied: as it is, or, encrypted though it opens with no password (its owner's password only
 * restricts what it allows: ISO 32000-1, 7.6.3.1; A3-05), a copy with the same pages and no encryption, drawn by poppler
 * (the reader's engine, reader/engine.ts) in a process of its own within a time limit. Undefined for one that needs a
 * password, or where poppler isn't installed.
 */
export async function plainPdf(bytes: Buffer): Promise<Buffer | undefined> {
  if (!pdfEncrypted(bytes)) return bytes;
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "sila-pdf-"));
  try {
    const [from, to] = [path.join(dir, "in.pdf"), path.join(dir, "out.pdf")];
    await fs.promises.writeFile(from, bytes);
    await new Promise<void>((ok, no) => execFile("pdftocairo", ["-pdf", from, to], { timeout: 60_000, killSignal: "SIGKILL" }, (e) => (e ? no(e) : ok())));
    const copy = await fs.promises.readFile(to);
    return pdfEncrypted(copy) ? undefined : copy;
  } catch { return undefined; } finally { await fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {}); }
}

/** One document's pages: its uploaded PDF as it is, a photo on a page, or (no file, or one a PDF can't carry) its details. */
export async function documentPages(out: PDFDocument, f: Fonts, st: State, d: Doc, bytes: Bytes): Promise<number> {
  const sha = d.file?.sha256;
  const file = sha ? await bytes(sha) : null;
  // an Excel workbook by its print form, drawn from its cells (В-43)
  if (file && isWorkbook(file.mime)) { const n = sheetPages(out, f, sheetsOf(file.bytes, file.mime)); if (n) return n; }
  // a PDF opened only when its objects and parts are within reason (one stored before the upload check was there may not be)
  // (one encrypted though it opens with no password, its owner's password only restricting it: its pages from a copy
  // without the encryption, A3-05; one that can't be copied so, its details instead)
  const pdf = file?.mime === "application/pdf" && !(await pdfTooComplex(file.bytes)) ? await plainPdf(file.bytes) : undefined;
  if (pdf) {
    try {
      const src = await PDFDocument.load(pdf, { updateMetadata: false });
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach((p) => out.addPage(p));
      if (pages.length) return pages.length;
    } catch { /* not a PDF we can open: its details instead */ }
  }
  // an image too large to include safely, or one that doesn't read, gets its details page instead
  const pic = file ? await forPdf(file.bytes, file.mime).catch(() => null) : null;
  if (pic) {
    try {
      // (a copy of its own: pdf-lib reads a JPEG from the start of its memory, and Node keeps a small file inside a shared one)
      const own = new Uint8Array(pic.bytes);
      const img = await out.embedJpg(own);
      const page = out.addPage([A4.w, A4.h]);
      const scale = Math.min((A4.w - 2 * M) / img.width, (A4.h - 2 * M) / img.height, 1);
      page.drawImage(img, { x: (A4.w - img.width * scale) / 2, y: (A4.h - img.height * scale) / 2, width: img.width * scale, height: img.height * scale });
      return 1;
    } catch { /* its details instead */ }
  }
  const w = writer(out, f);
  w.text(say(docNamed(st.shipments.find((x) => x.id === d.shipment), d)), { size: 15, font: f.b, gap: 4 });
  w.text(say(file ? PDF_UI.imageNotCarried : PDF_UI.noFile), { size: 9, color: MUTED, gap: 6 });
  const name = (b?: Bi) => (b ? say(b) : "-");
  const rows: [Bi, string, boolean?][] = [[PDF_UI.number, d.number || "-"], [PDF_UI.dated, day(d.date)], [PDF_UI.issuedBy, st.orgs[d.issuer] ? name(st.orgs[d.issuer].name) : name(d.issuingBody)],
    [PDF_UI.sentBy, name(st.orgs[d.submittedBy]?.name)], [PDF_UI.fingerprint, d.file?.sha256 ?? d.fingerprint ?? "-", true]];
  for (const [l, v, mono] of rows) w.row([{ t: say(l), x: M, w: 130, color: MUTED }, { t: v, x: M + 140, w: A4.w - 2 * M - 140, font: mono ? f.m : f.r }], 9.5);
  return w.pages();
}

/**
 * A workbook's print form (В-43): each visible sheet on pages of its own, its cells' values in their columns as Excel lays
 * them out (each column's width; a text running on over the empty cells to its right, to the page's edge when the row has
 * nothing further right; a number at its column's right edge),
 * the sheet's name and what the pages are at the head of each. Nothing is cut: a text longer than its room wraps, and a row
 * taller than a page runs on to the next. A sheet wider than a page is drawn across, on pages turned on their side if that
 * holds it better, scaled to fit. The pages added.
 */
export function sheetPages(out: PDFDocument, f: Fonts, sheets: Sheet[]): number {
  const before = out.getPageCount();
  for (const sh of sheets) {
    if (!sh.rows.length) continue;
    const last = Math.max(...sh.rows.flatMap((r) => r.cells.map((c) => c.col)));
    const widths = Array.from({ length: last + 1 }, (_, c) => columnPoints(sh.widths[c]));
    const total = widths.reduce((a, w) => a + w, 0);
    const [pw, ph] = total > A4.w - 2 * M ? [A4.h, A4.w] : [A4.w, A4.h];
    const k = Math.min(1, (pw - 2 * M) / total), size = Math.max(5, 8 * k), lead = size * 1.4;
    const left: number[] = [];
    for (let c = 0, x = M; c <= last + 1; c++) { left[c] = x; x += (widths[c] ?? 0) * k; }
    let page!: PDFPage, y = 0;
    const head = () => {
      page = out.addPage([pw, ph]);
      y = ph - M;
      page.drawText(plain(f.b, sh.name), { x: M, y: y - 10, size: 10, font: f.b, color: INK });
      page.drawText(plain(f.r, say(PDF_UI.workbookPrint)), { x: M, y: y - 22, size: 7, font: f.r, color: MUTED });
      y -= 34;
    };
    head();
    let prev: number | undefined;
    for (const row of sh.rows) {
      // (a run of empty rows shows as one)
      if (prev !== undefined && row.r - prev > 1) y -= lead;
      prev = row.r;
      const taken = new Set(row.cells.map((c) => c.col));
      const cells = row.cells.map((c) => {
        let end = c.col + 1;
        if (!c.num) while (end <= last && !taken.has(end)) end++;
        // (nothing to its right in the row: on to the page's edge)
        const room = Math.max(10, (end > last && !c.num ? pw - M : left[end]) - left[c.col] - 4);
        return { c, lines: c.num ? [plain(f.r, c.text)] : wrap(f.r, size, c.text, room, true) };
      });
      const n = Math.max(...cells.map((x) => x.lines.length));
      for (let i = 0; i < n; i++) {
        if (y - lead < M) head();
        for (const { c, lines } of cells) {
          const t = lines[i];
          if (!t) continue;
          const x = c.num ? left[c.col] + Math.max(2, widths[c.col] * k - 2 - f.r.widthOfTextAtSize(t, size)) : left[c.col] + 2;
          page.drawText(t, { x, y: y - size, size, font: f.r, color: INK });
        }
        y -= lead;
      }
      page.drawLine({ start: { x: M, y: y + lead * 0.15 }, end: { x: pw - M, y: y + lead * 0.15 }, thickness: 0.3, color: LINE });
    }
  }
  return out.getPageCount() - before;
}

/** A workbook Sila holds as its print form alone (sheetPages), for the document's page to show it as it shows a PDF. */
export async function sheetPdf(bytes: Bytes, sha: string): Promise<{ bytes: Uint8Array; pages: number }> {
  const file = await bytes(sha);
  if (!file || !isWorkbook(file.mime)) throw new Error("not a workbook");
  const out = await PDFDocument.create();
  const pages = sheetPages(out, await fontsOf(out), sheetsOf(file.bytes, file.mime));
  if (!pages) throw new Error("an empty workbook");
  out.setTitle(say(PDF_UI.workbookPrint)); out.setCreator("Sila"); out.setProducer("Sila"); out.setLanguage(HOME.locale[HOME.language]);
  return { bytes: await out.save(), pages };
}

/**
 * A file of a document sent page by page, as Sila joins them into one PDF (api.ts, /api/blobs/pages), in the order
 * chosen: a PDF's own pages as they are (a scanner's page a file, RD-16), a photo on a page of its width. Why it can't
 * be, else (a PDF that doesn't open or is past what Sila opens, a photo too large or that doesn't read).
 */
export async function addPages(out: PDFDocument, f: { bytes: Buffer; mime: string }): Promise<"unreadable_pdf" | "image_too_large" | "unreadable_image" | undefined> {
  if (f.mime === "application/pdf") {
    const pdf = (await pdfTooComplex(f.bytes)) ? undefined : await plainPdf(f.bytes);
    if (!pdf) return "unreadable_pdf";
    try {
      const src = await PDFDocument.load(pdf, { updateMetadata: false });
      (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
      return undefined;
    } catch { return "unreadable_pdf"; }
  }
  // a photo as a page carries it: a PNG made a JPEG first, line by line, never decoded whole (lib/image.ts)
  const pic = await forPdf(f.bytes, f.mime).catch(() => null);
  if (!pic) return "image_too_large";
  try {
    // (a copy of its own: pdf-lib reads a JPEG from the start of its memory, and Node keeps a small file inside a shared one)
    const img = await out.embedJpg(new Uint8Array(pic.bytes));
    const h = (img.height * 595) / img.width;
    out.addPage([595, h]).drawImage(img, { x: 0, y: 0, width: 595, height: h });
    return undefined;
  } catch { return "unreadable_image"; }
}

/** A PDF cut into the page ranges given (1-based, in order, none overlapping), a PDF each; null when it can't be (QA RD-08). */
export async function splitPdf(bytes: Buffer, ranges: { from: number; to: number }[], room: (n: number) => boolean = () => true): Promise<Buffer[] | null | "no_room"> {
  const pdf = (await pdfTooComplex(bytes)) ? undefined : await plainPdf(bytes);
  if (!pdf) return null;
  try {
    const src = await PDFDocument.load(pdf, { updateMetadata: false });
    let end = 0;
    if (ranges.some((r) => !(r.from > end && r.to >= r.from && r.to <= src.getPageCount() && (end = r.to)))) return null;
    // one part at a time, each taking its room before the next is made: a part carries every object its pages use, so
    // thirty parts of one page can each be as large as the whole (audit 14.12, SR-03)
    const parts: Buffer[] = [];
    for (const r of ranges) {
      const out = await PDFDocument.create();
      (await out.copyPages(src, Array.from({ length: r.to - r.from + 1 }, (_, i) => r.from - 1 + i))).forEach((p) => out.addPage(p));
      const part = Buffer.from(await out.save());
      if (!room(part.length)) return "no_room";
      parts.push(part);
    }
    return parts;
  } catch { return null; }
}

/** The fonts' files: beside the source (server/assets/fonts) or the bundle (dist/fonts, scripts/build.mjs). */
let FONTS: { r: Buffer; b: Buffer; m: Buffer } | undefined;
function fontFiles() {
  if (FONTS) return FONTS;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dir = [path.resolve(here, "../../assets/fonts"), path.resolve(here, "fonts")].find((d) => fs.existsSync(path.join(d, "Inter-Regular.ttf")));
  if (!dir) throw new Error("Sila's PDF fonts not found (server/assets/fonts)");
  const read = (f: string) => fs.readFileSync(path.join(dir, f));
  FONTS = { r: read("Inter-Regular.ttf"), b: read("Inter-SemiBold.ttf"), m: read("JetBrainsMono-Regular.ttf") };
  return FONTS;
}

/** The fonts a PDF is drawn in, each embedded with the glyphs it uses only. */
export async function fontsOf(pdf: PDFDocument): Promise<Fonts> {
  pdf.registerFontkit(fontkit);
  const f = fontFiles();
  return { r: await pdf.embedFont(f.r, { subset: true }), b: await pdf.embedFont(f.b, { subset: true }), m: await pdf.embedFont(f.m, { subset: true }) };
}

/** Every page says what it belongs to and where it is in it. */
export function stamp(out: PDFDocument, f: Fonts, ref: string) {
  const total = out.getPageCount();
  out.getPages().forEach((p, i) => {
    const { width } = p.getSize();
    const label = plain(f.r, said(msg("pdf.pageOf", { ref: { code: ref }, n: { code: String(i + 1) }, total: { code: String(total) } })));
    p.drawText(label, { x: width - M - f.r.widthOfTextAtSize(label, 7), y: 18, size: 7, font: f.r, color: MUTED });
  });
  return total;
}

/** The documents' pages into a PDF of their own, and how many pages each took. */
export async function documentsPdf(st: State, docs: Doc[], bytes: Bytes) {
  const body = await PDFDocument.create();
  const f = await fontsOf(body);
  const counts: number[] = [];
  for (const d of docs) { const before = body.getPageCount(); await documentPages(body, f, st, d, bytes); counts.push(body.getPageCount() - before); }
  return { body, counts };
}

/** Where each document starts, after `lead` pages of Sila's own. */
export const startsAfter = (lead: number, counts: number[]) => counts.reduce<number[]>((acc, _n, i) => [...acc, i === 0 ? lead + 1 : acc[i - 1] + counts[i - 1]], []);
