import { dateFormat, figure, isoDay, SHEET_LIMITS, type Sheet } from "./xlsx";

// An Excel workbook of the 1997-2003 format (.xls), which brokers' and suppliers' older systems still save invoices and
// packing lists in (В-43). It is a compound file (the OLE2 format) holding a "Workbook" stream of BIFF8 records. Sila reads
// it from the file's own sector tables, every chain bounded, and never runs it: the cells' stored values only (a formula's
// result as Excel saved it, never calculated). A workbook carrying a VBA project or macro sheets, embedded objects or links
// to other files, or protected by a password, is refused as an .xlsx with them is. Excel 5/95 (BIFF5) isn't read.

export const XLS_MIME = "application/vnd.ms-excel";

const OLE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const END = 0xfffffffe;
/** the most the workbook stream may be, as an .xlsx part may inflate to */
const MAX_STREAM = 24 * 1024 * 1024;

type Entry = { name: string; type: number; start: number; size: number };
type Compound = { entries: Entry[]; stream: (e: Entry) => Buffer | undefined };

/** A compound file's directory and a reader of its streams, from its sector tables; null when it isn't one Sila reads. */
function compound(b: Buffer): Compound | null {
  if (b.length < 512 || !b.subarray(0, 8).equals(OLE) || b.readUInt16LE(28) !== 0xfffe) return null;
  const shift = b.readUInt16LE(30);
  if ((shift !== 9 && shift !== 12) || b.readUInt16LE(32) !== 6) return null;
  const size = 1 << shift, count = Math.floor(b.length / size) - 1;
  const nFat = b.readUInt32LE(44), dirStart = b.readUInt32LE(48), cutoff = b.readUInt32LE(56), miniFatStart = b.readUInt32LE(60), difStart = b.readUInt32LE(68);
  if (nFat > count || count <= 0) return null;
  const sector = (n: number) => (n < count ? b.subarray((n + 1) * size, (n + 2) * size) : undefined);
  // the sectors of the allocation table: the header's 109, then the chain of the table's own index sectors
  const fatAt: number[] = [];
  for (let i = 0; i < 109 && fatAt.length < nFat; i++) fatAt.push(b.readUInt32LE(76 + 4 * i));
  for (let d = difStart, n = 0; fatAt.length < nFat && d < count && n <= count; n++) {
    const s = sector(d)!;
    for (let i = 0; i < size / 4 - 1 && fatAt.length < nFat; i++) fatAt.push(s.readUInt32LE(4 * i));
    d = s.readUInt32LE(size - 4);
  }
  if (fatAt.length < nFat) return null;
  const fat: number[] = [];
  for (const at of fatAt) { const s = sector(at); if (!s) return null; for (let j = 0; j < size / 4; j++) fat.push(s.readUInt32LE(4 * j)); }
  /** a chain of sectors from `start`, each once: none when it loops, runs past the file or past `max` sectors */
  const chain = (table: number[], start: number, limit: number, max: number): number[] | undefined => {
    const out: number[] = [], seen = new Set<number>();
    for (let n = start; n !== END; n = table[n]) {
      if (n >= limit || n >= table.length || seen.has(n) || out.length >= max) return undefined;
      seen.add(n); out.push(n);
    }
    return out;
  };
  const big = (start: number, len?: number) => {
    const c = chain(fat, start, count, Math.ceil(MAX_STREAM / size) + 1);
    if (!c) return undefined;
    const all = Buffer.concat(c.map((n) => sector(n)!));
    return len === undefined ? all : all.length >= len ? all.subarray(0, len) : undefined;
  };
  const dir = big(dirStart);
  if (!dir) return null;
  const entries: Entry[] = [];
  for (let p = 0; p + 128 <= dir.length; p += 128) {
    const type = dir[p + 66], nl = Math.min(64, dir.readUInt16LE(p + 64));
    if (type !== 1 && type !== 2 && type !== 5) continue;
    entries.push({ name: dir.subarray(p, p + Math.max(0, nl - 2)).toString("utf16le"), type, start: dir.readUInt32LE(p + 116), size: dir.readUInt32LE(p + 120) });
  }
  const root = entries.find((e) => e.type === 5);
  if (!root) return null;
  // the small streams, in 64-byte sectors of the root's own stream
  let mini: { data: Buffer; fat: number[] } | null | undefined;
  const small = () => {
    if (mini !== undefined) return mini;
    const data = root.size ? big(root.start, root.size) : Buffer.alloc(0), table = big(miniFatStart);
    const mf: number[] = [];
    if (table) for (let j = 0; j + 4 <= table.length; j += 4) mf.push(table.readUInt32LE(j));
    return (mini = data && table ? { data, fat: mf } : null);
  };
  const stream = (e: Entry): Buffer | undefined => {
    if (e.type !== 2 || e.size > MAX_STREAM) return undefined;
    if (e.size >= cutoff) return big(e.start, e.size);
    const m = small();
    if (!m) return undefined;
    const c = chain(m.fat, e.start, Math.floor(m.data.length / 64), Math.ceil(cutoff / 64) + 1);
    if (!c) return undefined;
    const all = Buffer.concat(c.map((n) => m.data.subarray(n * 64, n * 64 + 64)));
    return all.length >= e.size ? all.subarray(0, e.size) : undefined;
  };
  return { entries, stream };
}

// ---------------------------------------------------------------- the workbook stream's records

type Rec = { type: number; at: number; parts: Buffer[] };

/** The stream's records in order, each with the CONTINUE records that carry its rest; null when a record runs past the stream. */
function records(s: Buffer): Rec[] | null {
  const out: Rec[] = [];
  for (let p = 0; p + 4 <= s.length;) {
    const type = s.readUInt16LE(p), len = s.readUInt16LE(p + 2);
    if (p + 4 + len > s.length) return null;
    const data = s.subarray(p + 4, p + 4 + len);
    if (type === 0x003c && out.length) out[out.length - 1].parts.push(data);
    else out.push({ type, at: p, parts: [data] });
    p += 4 + len;
  }
  return out;
}

/** Reads a record's data across its CONTINUE records; a string's characters that cross into one start with its own flag byte. */
class Cursor {
  private i = 0;
  private o = 0;
  constructor(private parts: Buffer[]) {}
  private get cur() { return this.parts[this.i]; }
  private next() { if (this.o >= (this.cur?.length ?? 0)) { this.i++; this.o = 0; } }
  get done() { this.next(); return this.i >= this.parts.length; }
  bytes(n: number): Buffer {
    const out: Buffer[] = [];
    while (n > 0) {
      this.next();
      if (this.i >= this.parts.length) throw new RangeError("record ends");
      const take = Math.min(n, this.cur.length - this.o);
      out.push(this.cur.subarray(this.o, this.o + take)); this.o += take; n -= take;
    }
    return out.length === 1 ? out[0] : Buffer.concat(out);
  }
  u8() { return this.bytes(1)[0]; }
  u16() { return this.bytes(2).readUInt16LE(0); }
  u32() { return this.bytes(4).readUInt32LE(0); }
  skip(n: number) { this.bytes(n); }
  /** `cch` characters, one byte each or two by `wide`; where they cross into a CONTINUE record, its first byte says which */
  chars(cch: number, wide: boolean): string {
    let s = "";
    while (cch > 0) {
      if (this.o >= this.cur.length) { this.i++; this.o = 0; if (this.i >= this.parts.length) throw new RangeError("record ends"); wide = (this.u8() & 1) === 1; }
      const fit = Math.min(cch, Math.floor((this.cur.length - this.o) / (wide ? 2 : 1)));
      if (fit <= 0) throw new RangeError("a character split across records");
      const raw = this.cur.subarray(this.o, this.o + fit * (wide ? 2 : 1));
      s += wide ? raw.toString("utf16le") : raw.toString("latin1");
      this.o += raw.length; cch -= fit;
    }
    return s;
  }
  /** a string as BIFF8 writes it: its length (`short`, one byte), its flags, its characters, and any runs and extra data after them */
  text(short = false): string {
    const cch = short ? this.u8() : this.u16(), flags = this.u8();
    const runs = flags & 0x08 ? this.u16() : 0, ext = flags & 0x04 ? this.u32() : 0;
    const s = this.chars(cch, (flags & 1) === 1);
    if (runs) this.skip(runs * 4);
    if (ext) this.skip(ext);
    return s;
  }
}

/** an RK number: an integer or the top of a double, either perhaps a hundredth */
const rk = (v: number) => {
  let n: number;
  if (v & 2) n = v >> 2;
  else { const d = Buffer.alloc(8); d.writeUInt32LE((v & 0xfffffffc) >>> 0, 4); n = d.readDoubleLE(0); }
  return v & 1 ? n / 100 : n;
};

/** Directory names that carry code or reach outside the file: a VBA project, embedded objects (and their pool). */
const CODE = /^(?:_VBA_PROJECT_CUR|_VBA_PROJECT|VBA)$/i, OBJECTS = /^(?:MBD[0-9A-F]{8}|ObjectPool)$/i;

type Book = { sheets: Sheet[]; why?: undefined } | { sheets?: undefined; why: "macro" | "active" | "unreadable"; active?: string };

/** A workbook's sheets, or why it isn't read: it carries code (macro), objects or links (active), or can't be read. */
function book(b: Buffer): Book | null {
  const cf = compound(b);
  if (!cf) return null;
  const wb = cf.entries.find((e) => e.type === 2 && e.name === "Workbook");
  if (!wb) return cf.entries.some((e) => e.type === 2 && e.name === "Book") ? { why: "unreadable" } : null;
  if (cf.entries.some((e) => CODE.test(e.name))) return { why: "macro" };
  const s = cf.stream(wb), recs = s && records(s);
  if (!recs?.length || recs[0].type !== 0x0809 || recs[0].parts[0].length < 4 || recs[0].parts[0].readUInt16LE(0) !== 0x0600) return { why: "unreadable" };
  const at = new Map(recs.map((r, i) => [r.at, i]));
  try {
    // the workbook's own part: its strings, formats, styles, date system and sheets
    let y1904 = false, strings: string[] = [], links = false;
    const formats = new Map<number, string>(), xfs: number[] = [], bound: { pos: number; state: number; kind: number; name: string }[] = [];
    for (let i = 1; i < recs.length && recs[i].type !== 0x000a; i++) {
      const r = recs[i], c = new Cursor(r.parts);
      if (r.type === 0x002f) return { why: "unreadable" };
      else if (r.type === 0x0022) y1904 = c.u16() === 1;
      else if (r.type === 0x041e) { const id = c.u16(); formats.set(id, c.text()); }
      else if (r.type === 0x00e0) { c.skip(2); xfs.push(c.u16()); }
      else if (r.type === 0x0085) { const pos = c.u32(), state = c.u8(), kind = c.u8(); bound.push({ pos, state, kind, name: c.text(true) }); }
      else if (r.type === 0x01ae) { c.skip(2); const k = c.u16(); if (k !== 0x0401 && k !== 0x3a01) links = true; }
      else if (r.type === 0x00fc) {
        c.skip(4);
        const n = Math.min(c.u32(), SHEET_LIMITS.cells * 4);
        strings = [];
        for (let k = 0; k < n && !c.done; k++) strings.push(c.text());
      }
    }
    if (bound.some((x) => x.kind === 1 || x.kind === 6)) return { why: "macro" };
    if (cf.entries.some((e) => OBJECTS.test(e.name))) return { why: "active", active: "carries macros, embedded objects or links to other files" };
    if (links) return { why: "active", active: "carries macros, embedded objects or links to other files" };
    const isDate = (xf: number) => { const id = xfs[xf] ?? 0; return dateFormat(id, formats.get(id)); };
    const sheets: Sheet[] = [];
    let cells = 0;
    for (const sh of bound.filter((x) => x.kind === 0).slice(0, SHEET_LIMITS.sheets)) {
      const start = at.get(sh.pos);
      if (sh.state !== 0 || start === undefined || recs[start].type !== 0x0809) continue;
      const one: Sheet = { name: sh.name, widths: [], rows: [] }, rows = new Map<number, Sheet["rows"][number]["cells"]>();
      sheets.push(one);
      const put = (row: number, col: number, text: string, num: boolean) => {
        if (col > SHEET_LIMITS.cols) return;
        const t = text.replace(/\s+/g, " ").trim();
        if (!t) return;
        if (!rows.has(row)) { if (rows.size >= SHEET_LIMITS.rows) return; rows.set(row, []); }
        rows.get(row)!.push({ col, text: t, num });
      };
      const number = (row: number, col: number, xf: number, v: number) => (isDate(xf) && Number.isFinite(v) ? put(row, col, isoDay(v, y1904), false) : put(row, col, figure(String(v)), true));
      let pending: { row: number; col: number } | undefined;
      let full = false;
      for (let i = start + 1; i < recs.length && recs[i].type !== 0x000a && !full; i++) {
        const r = recs[i], c = new Cursor(r.parts);
        const cell = () => { if (++cells > SHEET_LIMITS.cells) { full = true; return false; } return true; };
        if (r.type === 0x007d) { const a = c.u16(), z = c.u16(), w = c.u16(); for (let k = a; k <= Math.min(z, SHEET_LIMITS.cols); k++) one.widths[k] = w / 256; }
        else if (r.type === 0x00fd) { if (!cell()) break; const row = c.u16(), col = c.u16(); c.skip(2); put(row, col, strings[c.u32()] ?? "", false); }
        else if (r.type === 0x0204 || r.type === 0x00d6) { if (!cell()) break; const row = c.u16(), col = c.u16(); c.skip(2); put(row, col, c.text(), false); }
        else if (r.type === 0x0203) { if (!cell()) break; const row = c.u16(), col = c.u16(), xf = c.u16(); number(row, col, xf, c.bytes(8).readDoubleLE(0)); }
        else if (r.type === 0x027e) { if (!cell()) break; const row = c.u16(), col = c.u16(), xf = c.u16(); number(row, col, xf, rk(c.u32())); }
        else if (r.type === 0x00bd) {
          const row = c.u16(), first = c.u16(), n = Math.floor((r.parts[0].length - 6) / 6);
          for (let k = 0; k < n; k++) { if (!cell()) break; const xf = c.u16(); number(row, first + k, xf, rk(c.u32())); }
        }
        else if (r.type === 0x0006) {
          if (!cell()) break;
          const row = c.u16(), col = c.u16(), xf = c.u16(), v = c.bytes(8);
          pending = undefined;
          if (v.readUInt16LE(6) !== 0xffff) number(row, col, xf, v.readDoubleLE(0));
          else if (v[0] === 0) pending = { row, col };
        }
        else if (r.type === 0x0207 && pending) { put(pending.row, pending.col, c.text(), false); pending = undefined; }
      }
      one.rows = [...rows.entries()].sort((a, z) => a[0] - z[0]).map(([row, got]) => ({ r: row + 1, cells: got.sort((a, z) => a.col - z.col) }));
      if (full) break;
    }
    return { sheets };
  } catch { return { why: "unreadable" }; }
}

/** What an .xls file is: a workbook Sila reads, one carrying code (a VBA project or macro sheets), one it can't read (Excel 5/95, a password), or none. */
export function xlsKind(b: Buffer): "xls" | "macro" | "unreadable" | null {
  const x = book(b);
  return !x ? null : x.sheets ? "xls" : x.why === "active" ? "xls" : x.why;
}

/** Why a workbook Sila reads can't be kept: it carries embedded objects or links to other files. */
export function xlsActive(b: Buffer): string | undefined {
  const x = book(b);
  return x?.why === "active" ? x.active : !x || x.why ? "can't be read" : undefined;
}

/** An .xls workbook's visible sheets, from its cells' stored values, within the limits an .xlsx is read in. */
export function xlsSheets(b: Buffer): Sheet[] {
  return book(b)?.sheets ?? [];
}
