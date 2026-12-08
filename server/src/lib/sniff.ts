// Files are what their first bytes say, never what a name or a sender claims.

import { workbookKind, XLSX_MIME } from "./xlsx";
import { XLS_MIME, xlsKind } from "./xls";

/** What an upload may be, by its first bytes: PDF, PNG, JPEG, TIFF, WebP, an Excel workbook (.xlsx or .xls, without macros). */
export function sniff(b: Buffer): string | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 0x2a)) return "image/tiff";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b[0] === 0x50 && b[1] === 0x4b && workbookKind(b) === "xlsx") return XLSX_MIME;
  if (b[0] === 0xd0 && b[1] === 0xcf && xlsKind(b) === "xls") return XLS_MIME;
  return null;
}

/**
 * An XML file by its first bytes (В-28: the electronic waybill, ЭТрН, and the UPD exist as XML in the tax service's formats,
 * windows-1251 or UTF-8, with a byte order mark or none, UTF-16 too): its declaration, or the tax service's root element
 * "Файл" in either encoding.
 */
function xmlStart(b: Buffer): boolean {
  const h = b.subarray(0, 256);
  const t = h[0] === 0xff && h[1] === 0xfe ? h.subarray(2).toString("utf16le") : h[0] === 0xfe && h[1] === 0xff ? Buffer.from(h.subarray(2)).swap16().toString("utf16le")
    : h.toString("latin1").replace(/^\xEF\xBB\xBF/, "");
  return /^\s*<\?xml\b/.test(t) || /^\s*<(?:Ð¤Ð°Ð¹Ð»|Ôàéë|Файл)/.test(t);
}

/**
 * A file Sila doesn't take, by its first bytes, for the sender to be told what to do with it (QA RD-01): a spreadsheet
 * or a Word document saved as PDF, an archive unpacked, an iPhone's HEIC photo saved as JPEG.
 */
export function otherKind(b: Buffer): "spreadsheet" | "macro" | "word" | "archive" | "heic" | "xml" | null {
  const zip = b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  // (an Office file of the 1997-2003 format names its main part in the directory, in UTF-16)
  const ole = b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (xmlStart(b)) return "xml";
  // (an Excel workbook that carries macros, .xlsm or an .xls with a VBA project or macro sheets, or is binary, .xlsb: not
  // the workbook Sila takes; an .xls it can't read, Excel 5/95's or one under a password)
  if (zip && workbookKind(b) === "macro") return "macro";
  if (ole && xlsKind(b) === "macro") return "macro";
  if (zip && b.includes("xl/")) return "spreadsheet";
  if (zip && b.includes("word/")) return "word";
  if (ole && b.includes(Buffer.from("WordDocument", "utf16le"))) return "word";
  if (ole && (b.includes(Buffer.from("Workbook", "utf16le")) || b.includes(Buffer.from("Book", "utf16le")))) return "spreadsheet";
  if (zip || b.subarray(0, 4).toString("latin1") === "Rar!" || b.subarray(0, 6).equals(Buffer.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]))) return "archive";
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heim", "heis"].includes(b.subarray(8, 12).toString("latin1"))) return "heic";
  return null;
}

/**
 * A PNG's pixels, read from its header without decoding it; null when it can't be read, or is an animated PNG (whose
 * frames are decoded at sizes the header doesn't bound). Decoding costs several bytes a pixel, so a small file that
 * declares a vast image could take the server's memory.
 */
export function pngSize(b: Buffer): { w: number; h: number } | null {
  if (b.length < 33 || b.subarray(12, 16).toString("latin1") !== "IHDR") return null;
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (!w || !h || b.includes(Buffer.from("acTL")) || b.includes(Buffer.from("fcTL"))) return null;
  return { w, h };
}
/**
 * The most a PNG may be: libvips' standard limit, 268 megapixels (16,383 pixels square). Sila's PDFs carry it as a
 * JPEG made line by line (`lib/image.ts`); an interlaced PNG can't be read line by line, so one of those is taken up to
 * 25.
 */
export const PNG_MAX_PIXELS = 0x3fff * 0x3fff;
export const PNG_EMBED_PIXELS = 25_000_000;
/** Adam7 interlacing, from the header's last byte */
export const pngInterlaced = (b: Buffer) => b.length > 28 && b[28] === 1;
export const pngTooBig = (b: Buffer) => {
  const s = pngSize(b);
  return !s || s.w * s.h > PNG_MAX_PIXELS || (pngInterlaced(b) && s.w * s.h > PNG_EMBED_PIXELS);
};
