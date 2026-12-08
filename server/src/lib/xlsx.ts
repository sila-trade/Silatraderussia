import zlib from "node:zlib";
import { XMLParser } from "fast-xml-parser";
import type { TextLine, Word } from "../reader/text";

// An Excel workbook (.xlsx), the form in which brokers' invoices, packing lists and breakdowns mostly arrive (В-43). It is a
// ZIP of XML parts; Sila reads it from the ZIP's own directory, each part inflated within a cap, and never runs it: cached
// values only (no formula is calculated), no entity is expanded. A workbook with macros (.xlsm, a VBA project), links to other
// files, or embedded objects or controls is refused as a PDF with active content is. The older .xls is another format and
// stays a spreadsheet Sila doesn't take.

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// ---------------------------------------------------------------- the ZIP, from its central directory

type Entry = { name: string; method: number; csize: number; usize: number; at: number };
const MAX_ENTRIES = 1000;
/** the most one part may inflate to, and all the parts read together */
const MAX_PART = 24 * 1024 * 1024, MAX_PARTS = 64 * 1024 * 1024;

/** A ZIP's parts by name, from its central directory (no ZIP64, no encryption); null when it isn't one Sila reads. */
function zipEntries(b: Buffer): Map<string, Entry> | null {
  const lo = Math.max(0, b.length - 66_000);
  let e = -1;
  for (let i = b.length - 22; i >= lo; i--) if (b.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) return null;
  const count = b.readUInt16LE(e + 10), size = b.readUInt32LE(e + 12), at = b.readUInt32LE(e + 16);
  if (count > MAX_ENTRIES || at + size > e || count === 0xffff || at === 0xffffffff) return null;
  const out = new Map<string, Entry>();
  for (let i = 0, p = at; i < count; i++) {
    if (p + 46 > b.length || b.readUInt32LE(p) !== 0x02014b50) return null;
    const n = b.readUInt16LE(p + 28), x = b.readUInt16LE(p + 30), c = b.readUInt16LE(p + 32);
    const ent: Entry = { name: b.subarray(p + 46, p + 46 + n).toString("utf8"), method: b.readUInt16LE(p + 10), csize: b.readUInt32LE(p + 20), usize: b.readUInt32LE(p + 24), at: b.readUInt32LE(p + 42) };
    if (b.readUInt16LE(p + 8) & 1) return null;
    out.set(ent.name, ent);
    p += 46 + n + x + c;
  }
  return out;
}

/** A part's bytes, inflated within the cap (a part that grows past it is a bomb, never a document); undefined when absent or unreadable. */
function part(b: Buffer, parts: Map<string, Entry>, name: string, budget?: { left: number }): Buffer | undefined {
  const en = parts.get(name);
  if (!en || en.usize > MAX_PART || (budget && en.usize > budget.left) || en.at + 30 > b.length || b.readUInt32LE(en.at) !== 0x04034b50) return undefined;
  const from = en.at + 30 + b.readUInt16LE(en.at + 26) + b.readUInt16LE(en.at + 28), raw = b.subarray(from, from + en.csize);
  try {
    const data = en.method === 0 ? raw : en.method === 8 ? zlib.inflateRawSync(raw, { maxOutputLength: Math.min(MAX_PART, budget?.left ?? MAX_PART) }) : undefined;
    if (budget && data) budget.left -= data.length;
    return data;
  } catch { return undefined; }
}

// ---------------------------------------------------------------- what kind of workbook it is

/** What carries code or reaches outside the file: a VBA project, ActiveX controls, embedded objects, links to other workbooks. */
const ACTIVE = /^xl\/(?:vbaProject\.bin|externalLinks\/|embeddings\/|activeX\/|ctrlProps\/|macrosheets\/|dialogsheets\/)/i;

/**
 * What an OOXML workbook is, by its ZIP's directory and its content types: a plain workbook (xlsx), one with macros
 * enabled or a binary one (xlsm, xlsb), or no workbook (null).
 */
export function workbookKind(b: Buffer): "xlsx" | "macro" | null {
  if (b.length < 30 || b.readUInt32LE(0) !== 0x04034b50) return null;
  const parts = zipEntries(b);
  if (!parts?.has("xl/workbook.xml") && ![...(parts?.keys() ?? [])].some((n) => /^xl\/workbook\.bin$/i.test(n))) return null;
  const types = parts && part(b, parts, "[Content_Types].xml")?.toString("utf8");
  if (!types) return null;
  return /spreadsheetml\.sheet\.main\+xml/.test(types) && !/macroEnabled|vbaProject/i.test(types) ? "xlsx" : "macro";
}

/** Why a workbook can't be kept though it is a plain one: it carries macros, objects or links to other files, or can't be read within bounds. */
export function workbookActive(b: Buffer): string | undefined {
  const parts = zipEntries(b);
  if (!parts) return "can't be read";
  if ([...parts.keys()].some((n) => ACTIVE.test(n))) return "carries macros, embedded objects or links to other files";
  return undefined;
}

// ---------------------------------------------------------------- its cells as the lines of a page

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", parseTagValue: false, parseAttributeValue: false, trimValues: false, processEntities: false,
  isArray: (n) => ["sheet", "Relationship", "si", "r", "row", "c", "col", "xf", "numFmt"].includes(n) });
const arr = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
/** a text as the XML holds it, its five predefined entities and character references read (no other entity is ever expanded) */
const plain = (s: string) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, (_, d, h, n) => (n ? ENT[n.toLowerCase()] : String.fromCodePoint(Number(d ?? parseInt(h, 16)) || 32)));
/** the text of a `<t>` element, plain or with attributes */
const tx = (t: unknown): string => (t === undefined || t === null ? "" : typeof t === "object" ? tx((t as { "#text"?: unknown })["#text"]) : plain(String(t)));
/** a shared or inline string: its text, or its rich runs' */
const si = (n: { t?: unknown; r?: { t?: unknown }[] }): string => (n.r?.length ? n.r.map((r) => tx(r.t)).join("") : tx(n.t));

/** the most a sheet may hold that Sila reads */
const MAX_SHEETS = 12, MAX_ROWS = 3000, MAX_CELLS = 60_000, MAX_COLS = 200;
const BUILTIN_DATES = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const colNo = (ref: string) => [...ref.replace(/\d+$/, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
const isoDay = (serial: number) => new Date(Math.round((Math.floor(serial) - 25569) * 86_400_000)).toISOString().slice(0, 10);
/**
 * A number as the cell holds it, never as a spreadsheet shows it: whole, or with a point and the places it has (a third
 * place is never the last: "1.234" is read by the reader as a thousand two hundred thirty-four wherever the page writes
 * its decimals with a comma, so it is written "1.2340").
 */
const figure = (v: string) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  const s = String(Number(n.toPrecision(12)));
  return /\.\d{3}$/.test(s) ? `${s}0` : s;
};

/** A workbook's sheets as the lines of pages, each non-empty row a line and each cell a word where its column stands, so the rules read them as they read a PDF's. */
export function workbookLines(b: Buffer): TextLine[] {
  const parts = zipEntries(b);
  if (!parts) return [];
  const budget = { left: MAX_PARTS };
  const read = (name: string) => { const d = part(b, parts, name, budget); return d ? xml.parse(d.toString("utf8")) : undefined; };
  const book = read("xl/workbook.xml")?.workbook, rels = new Map(arr<{ "@Id": string; "@Target": string }>(read("xl/_rels/workbook.xml.rels")?.Relationships?.Relationship).map((r) => [r["@Id"], r["@Target"]]));
  const strings = arr<{ t?: unknown; r?: { t?: unknown }[] }>(read("xl/sharedStrings.xml")?.sst?.si).map(si);
  const styles = read("xl/styles.xml")?.styleSheet;
  const custom = new Map(arr<{ "@numFmtId": string; "@formatCode": string }>(styles?.numFmts?.numFmt).map((f) => [Number(f["@numFmtId"]), f["@formatCode"]]));
  const dateStyle = arr<{ "@numFmtId"?: string }>(styles?.cellXfs?.xf).map((x) => {
    const id = Number(x["@numFmtId"] ?? 0), code = custom.get(id);
    return BUILTIN_DATES.has(id) || (code !== undefined && /[dmyhs]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "")));
  });
  const lines: TextLine[] = [];
  let cells = 0, page = 0;
  for (const sh of arr<Record<string, string>>(book?.sheets?.sheet).slice(0, MAX_SHEETS)) {
    const target = rels.get(sh["@r:id"]);
    if (!target || sh["@state"] === "hidden" || sh["@state"] === "veryHidden") continue;
    const sheet = read(`xl/${target.replace(/^\/?(?:xl\/)?/, "")}`)?.worksheet;
    if (!sheet) continue;
    // the columns' left edges, from their widths (a character is about 5 points)
    const widths: number[] = [];
    for (const c of arr<Record<string, string>>(sheet.cols?.col)) for (let i = Number(c["@min"]) - 1; i < Math.min(Number(c["@max"]), MAX_COLS); i++) widths[i] = Number(c["@width"]) * 5.2;
    const left: number[] = [];
    for (let i = 0, x = 0; i <= MAX_COLS; i++) { left[i] = x; x += widths[i] ?? 8.43 * 5.2; }
    page++;
    for (const row of arr<{ "@r"?: string; c?: Record<string, unknown>[] }>(sheet.sheetData?.row).slice(0, MAX_ROWS)) {
      const words: Word[] = [], y = 20_000 - (Number(row["@r"]) || 0) * 12;
      for (const c of arr<Record<string, unknown>>(row.c)) {
        if (++cells > MAX_CELLS) return lines;
        const ref = String(c["@r"] ?? ""), at = colNo(ref), t = c["@t"] as string | undefined, v = c.v === undefined ? undefined : tx(c.v);
        if (!ref || at < 0 || at > MAX_COLS || (v === undefined && t !== "inlineStr")) continue;
        const s = t === "s" ? strings[Number(v)] ?? "" : t === "inlineStr" ? si(c.is as { t?: unknown }) : t === "str" || t === "d" ? v! : t === "b" || t === "e" ? "" : dateStyle[Number(c["@s"] ?? 0)] && Number.isFinite(Number(v)) ? isoDay(Number(v)) : figure(v!);
        const text = s.replace(/\s+/g, " ").trim();
        if (!text) continue;
        const w = Math.max(4, Math.min(text.length * 4.6, (widths[at] ?? 8.43 * 5.2) - 12));
        words.push({ s: text, x: left[at] + 1, y, w, h: 9 });
      }
      if (words.length) lines.push({ page, y, words, text: words.map((x) => x.s).join("\t") });
    }
  }
  return lines;
}
