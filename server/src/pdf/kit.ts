import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { docNamed } from "@core/catalog";
import type { Doc, State } from "@core/types";
import { pdfTooComplex } from "../lib/scan";
import { forPdf } from "../lib/image";
import { HOME } from "@core/home";

// What Sila's PDFs are drawn with (ADR 0020): A4 pages, the standard PDF fonts, text that flows down pages, rows of
// cells, and a document's own pages as its sender uploaded it.

export type Bytes = (sha256: string) => Promise<{ bytes: Buffer; mime: string } | null>;

export const A4 = { w: 595.28, h: 841.89 }, M = 48;
export const INK = rgb(0.06, 0.09, 0.16), MUTED = rgb(0.38, 0.42, 0.5), LINE = rgb(0.85, 0.88, 0.92);
export const OK = rgb(0.05, 0.5, 0.3), BAD = rgb(0.75, 0.15, 0.15), WARN = rgb(0.7, 0.45, 0.05);

export type Fonts = { r: PDFFont; b: PDFFont; m: PDFFont };

/** Latin letters with no accent to drop that the standard fonts lack: written as the letter they stand for. */
const BARE: Record<string, string> = { "ı": "i", "Ł": "L", "ł": "l", "Đ": "D", "đ": "d", "Ħ": "H", "ħ": "h", "ŀ": "l", "Ŀ": "L", "ĸ": "k", "ŉ": "n", "Ŋ": "N", "ŋ": "n", "Ŧ": "T", "ŧ": "t" };

/**
 * The text as the standard PDF fonts can draw it. A Latin letter they lack (Turkish Ş, Ğ, ı; Polish Ł; Czech Č) is
 * written as its plain letter, as bank messages carry such names (SWIFT's character set): "Sanayi A.S.", never "A.?.".
 * What has no Latin letter (Arabic, say) becomes "?".
 */
export function plain(f: PDFFont, x: string) {
  const ok = new Set(f.getCharacterSet());
  const t = x.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, "->").replace(/ /g, " ");
  const fits = (c: string) => [...c].every((y) => ok.has(y.codePointAt(0)!));
  return [...t].map((c) => {
    if (ok.has(c.codePointAt(0)!)) return c;
    const base = BARE[c] ?? c.normalize("NFD").replace(/\p{M}/gu, "");
    return base && base !== c && fits(base) ? base : "?";
  }).join("");
}

/** the most a cell says: a longer text is cut, so one row never outgrows a page */
const CELL = 600;
function wrap(f: PDFFont, size: number, text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of plain(f, text.length > CELL ? `${text.slice(0, CELL)}...` : text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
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

export const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: HOME.timeZone }) : "-");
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
  return { text, rule, row, space: (h: number) => { y -= h; }, pages: () => pdf.getPageCount() };
}

/** One document's pages: its uploaded PDF as it is, a photo on a page, or (no file, or one a PDF can't carry) its details. */
export async function documentPages(out: PDFDocument, f: Fonts, st: State, d: Doc, bytes: Bytes): Promise<number> {
  const sha = d.file?.sha256;
  const file = sha ? await bytes(sha) : null;
  // a PDF opened only when its objects and parts are within reason (one stored before the upload check was there may not be)
  if (file?.mime === "application/pdf" && !(await pdfTooComplex(file.bytes))) {
    try {
      const src = await PDFDocument.load(file.bytes, { ignoreEncryption: true, updateMetadata: false });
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
      const img = pic.mime === "image/png" ? await out.embedPng(own) : await out.embedJpg(own);
      const page = out.addPage([A4.w, A4.h]);
      const scale = Math.min((A4.w - 2 * M) / img.width, (A4.h - 2 * M) / img.height, 1);
      page.drawImage(img, { x: (A4.w - img.width * scale) / 2, y: (A4.h - img.height * scale) / 2, width: img.width * scale, height: img.height * scale });
      return 1;
    } catch { /* its details instead */ }
  }
  const w = writer(out, f);
  w.text(docNamed(st.shipments.find((x) => x.id === d.shipment), d).en, { size: 15, font: f.b, gap: 4 });
  w.text(file ? "The file of this document is an image a PDF can't carry (TIFF or WebP): open it in Sila by its number or fingerprint." : "This document has no uploaded file in Sila (an electronic record): its details as Sila holds them.", { size: 9, color: MUTED, gap: 6 });
  const rows: [string, string][] = [["Number", d.number || "-"], ["Dated", day(d.date)], ["Issued by", st.orgs[d.issuer]?.name.en ?? d.issuingBody?.en ?? "-"],
    ["Sent by", st.orgs[d.submittedBy]?.name.en ?? "-"], ["Fingerprint (SHA-256)", d.file?.sha256 ?? d.fingerprint ?? "-"]];
  for (const [l, v] of rows) w.row([{ t: l, x: M, w: 130, color: MUTED }, { t: v, x: M + 140, w: A4.w - 2 * M - 140, font: l.startsWith("Fingerprint") ? f.m : f.r }], 9.5);
  return w.pages();
}

export const fontsOf = async (pdf: PDFDocument): Promise<Fonts> => ({ r: await pdf.embedFont(StandardFonts.Helvetica), b: await pdf.embedFont(StandardFonts.HelveticaBold), m: await pdf.embedFont(StandardFonts.Courier) });

/** Every page says what it belongs to and where it is in it. */
export function stamp(out: PDFDocument, f: Fonts, ref: string) {
  const total = out.getPageCount();
  out.getPages().forEach((p, i) => {
    const { width } = p.getSize();
    const label = plain(f.r, `${ref} · page ${i + 1} of ${total}`);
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
