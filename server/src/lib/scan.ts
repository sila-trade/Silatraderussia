import net from "node:net";
import zlib from "node:zlib";
import { EncryptedPDFError, PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFRef, PDFStream, PDFString } from "pdf-lib";
import { otherKind, pngTooBig, sniff } from "./sniff";
import { isWorkbook, workbookRefused } from "./workbook";

// What an upload may carry. A trade document is a page to read: a PDF that runs code (JavaScript), starts a program
// (Launch), carries other files (embedded files), submits or imports data, or holds rich media or an XFA form is refused,
// whatever it says it is. Every object is read, those kept in compressed object streams included, so hiding a dictionary
// in one doesn't get it past; a file whose objects can't be read that way is refused, not passed. When an antivirus
// daemon (ClamAV's clamd) is configured, every upload is also scanned by it before it is kept, and refused if it finds
// anything or can't be reached.

/** The names that make a PDF do something rather than show something. */
const ACTIVE = new Map<string, string>([
  ["JavaScript", "JavaScript"], ["JS", "JavaScript"], ["Launch", "a launch action"], ["EmbeddedFile", "an embedded file"],
  ["EmbeddedFiles", "embedded files"], ["RichMedia", "rich media"], ["XFA", "an XFA form"], ["SubmitForm", "a form that submits data"],
  ["ImportData", "a data import"], ["GoToE", "a link into an embedded file"], ["GoToR", "a link into another file"],
]);

/**
 * Each name as the file may spell it: every letter as itself or its #xx escape, and the name ending there (not followed
 * by a letter or digit, written out or escaped). Read without unescaping a copy of the file first.
 */
const hex = (c: string) => c.charCodeAt(0).toString(16).replace(/[a-f]/g, (h) => `[${h}${h.toUpperCase()}]`);
const ALNUM_ESCAPED = "#(?:3[0-9]|4[1-9A-Fa-f]|5[0-9Aa]|6[1-9A-Fa-f]|7[0-9Aa])";
const ACTIVE_NAMES = [...ACTIVE].map(([name, kind]) =>
  ({ kind, re: new RegExp(`/${[...name].map((c) => `(?:${c}|#${hex(c)})`).join("")}(?![A-Za-z0-9]|${ALNUM_ESCAPED})`) }));

/** what a PDF's object streams may come to, decompressed, before the file is refused rather than read */
const MAX_INFLATED = 16 * 1024 * 1024;

/**
 * The PDF's bytes outside stream data (binary there can spell anything), and the decompressed content of its object
 * streams, where objects can be kept compressed: one pass, linear in the file's size, each stream's data skipped to the
 * first `endstream` after it. An object stream that can't be read (encrypted, an unknown filter, or decompressing
 * past the cap) is a reason to refuse: what it holds can't be checked.
 */
function readable(bytes: Buffer): { parts: string[]; unreadable?: string } {
  const raw = bytes.toString("latin1");
  const re = /stream\r?\n/g;
  let out = "", i = 0, m: RegExpExecArray | null, inflated = 0;
  const inner: string[] = [];
  const encrypted = /\/Encrypt\b/.test(raw);
  while ((m = re.exec(raw))) {
    const end = raw.indexOf("endstream", re.lastIndex);
    // a stream that never ends: no PDF writer makes one, and parsers (pdf-lib's among them) take quadratic time on many
    if (end < 0) return { parts: [], unreadable: "an incomplete part (the file may be damaged)" };
    const head = raw.slice(Math.max(i, m.index - 4096), m.index);
    const dict = head.slice(head.lastIndexOf("obj"));
    if (/\/Type\s*\/ObjStm\b/.test(dict)) {
      const data = bytes.subarray(re.lastIndex, end);
      if (encrypted) return { parts: [], unreadable: "protected (encrypted) contents" };
      // (one read through a predictor reads garbled: QA SEC-08)
      if (/\/DecodeParms/.test(dict) || (/\/Filter/.test(dict) && !/\/Filter\s*(\[\s*)?\/FlateDecode\s*\]?\s*[/>]/.test(dict))) return { parts: [], unreadable: "compressed contents Sila can't read" };
      let content: Buffer;
      try {
        const left = MAX_INFLATED - inflated;
        content = /\/FlateDecode/.test(dict) ? zlib.inflateSync(data, { finishFlush: zlib.constants.Z_SYNC_FLUSH, maxOutputLength: left }) : data;
      } catch (e) {
        return { parts: [], unreadable: (e as { code?: string }).code === "ERR_BUFFER_TOO_LARGE" ? "compressed contents too large to check" : "compressed contents Sila can't read" };
      }
      inflated += content.length;
      inner.push(content.toString("latin1"));
    }
    out += raw.slice(i, m.index) + "stream endstream";
    i = re.lastIndex = end + 9;
  }
  return { parts: [`${out}${raw.slice(i)}`, ...inner] };
}

/** The active content a PDF holds, by kind; empty when it only shows pages. */
export async function activePdf(bytes: Buffer): Promise<string[]> {
  // the bytes outside stream data and inside object streams, names read with their #xx escapes as what they spell: what
  // the parser might miss or not reach
  const r = readable(bytes);
  if (r.unreadable) return [r.unreadable];
  return [...new Set(ACTIVE_NAMES.filter((n) => r.parts.some((p) => n.re.test(p))).map((n) => n.kind))];
}

/** the page turns a reader offers; any other named action is a menu command of the viewer's */
const PAGE_TURNS = new Set(["NextPage", "PrevPage", "FirstPage", "LastPage"]);

/**
 * The actions a parsed PDF holds beyond moving within itself, by kind (QA SEC-08: the bytes alone can be made to hide
 * them, and a link to a file on a share sends the reader's Windows credentials to it). A jump to its own pages and a
 * page turn pass anywhere; a link to a web or mail address only where the reader clicks it, never opened by itself.
 */
export function pdfActions(doc: PDFDocument): string[] {
  const found = new Set<string>(), seen = new Set<PDFDict>();
  const look = (o: unknown) => (o instanceof PDFRef ? doc.context.lookup(o) : o);
  const action = (o: unknown, clicked: boolean): void => {
    const a = look(o);
    if (!(a instanceof PDFDict) || seen.has(a)) return;
    seen.add(a);
    const s = a.lookup(PDFName.of("S")), n = a.lookup(PDFName.of("N")), uri = a.lookup(PDFName.of("URI"));
    if (!(s instanceof PDFName)) return;
    const kind = s.decodeText();
    const safe = kind === "GoTo" || (kind === "Named" && n instanceof PDFName && PAGE_TURNS.has(n.decodeText()))
      || (clicked && kind === "URI" && (uri instanceof PDFString || uri instanceof PDFHexString) && /^(https?|mailto):/i.test(uri.decodeText()));
    if (!safe) found.add(ACTIVE.get(kind) ?? (kind === "URI" ? "a link to an address other than a web page or e-mail, or one opened by itself" : `an action (${kind})`));
    const next = look(a.get(PDFName.of("Next")));
    for (const x of next instanceof PDFArray ? next.asArray() : [next]) action(x, clicked);
  };
  const stack: unknown[] = doc.context.enumerateIndirectObjects().map(([, o]) => o);
  while (stack.length) {
    const o = stack.pop(), d = o instanceof PDFStream ? o.dict : o;
    // what no action leads to, as the bytes are read too: a script named for the document, a file carried inside
    if (d instanceof PDFName && ACTIVE.has(d.decodeText())) found.add(ACTIVE.get(d.decodeText())!);
    if (d instanceof PDFArray) stack.push(...d.asArray());
    else if (d instanceof PDFDict) for (const [k, v] of d.entries()) {
      const key = k.decodeText();
      if (ACTIVE.has(key)) found.add(ACTIVE.get(key)!);
      if (key === "A" || key === "OpenAction") action(v, key === "A");
      else if (key === "AA") { const aa = look(v); if (aa instanceof PDFDict) for (const [, t] of aa.entries()) action(t, false); }
      else stack.push(v);
    }
  }
  return [...found];
}

export type Clamd = { host: string; port: number; timeoutMs: number };

/** ClamAV's verdict on the bytes (clamd INSTREAM): clean, or the signature it found. Throws when clamd can't answer. */
export function clamScan(c: Clamd, bytes: Buffer): Promise<{ clean: true } | { clean: false; signature: string }> {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection({ host: c.host, port: c.port });
    let answer = "";
    const fail = (e: Error) => { sock.destroy(); reject(e); };
    sock.setTimeout(c.timeoutMs, () => fail(new Error("clamd timed out")));
    sock.on("error", fail);
    sock.on("data", (d) => { answer += d.toString("latin1"); });
    sock.on("end", () => {
      const line = answer.replace(/\0/g, "").trim();
      if (/:\s*OK$/.test(line)) resolve({ clean: true });
      else if (/FOUND$/.test(line)) resolve({ clean: false, signature: line.replace(/^.*?:\s*/, "").replace(/\s*FOUND$/, "") });
      else reject(new Error(`clamd: ${line || "no answer"}`));
    });
    sock.on("connect", () => {
      sock.write("zINSTREAM\0");
      const CHUNK = 64 * 1024;
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const part = bytes.subarray(i, i + CHUNK);
        const len = Buffer.alloc(4);
        len.writeUInt32BE(part.length);
        sock.write(len);
        sock.write(part);
      }
      sock.end(Buffer.alloc(4));
    });
  });
}

/**
 * Whether a PDF's compressed parts stay within reason when read: a part may grow to 16 MB, or to 100 times its own
 * size, and all of them together to 1.5 GB. A part that grows past that is a bomb (a little compressed data made to
 * fill the memory of whatever opens it), never a document. Read one part at a time, each stopped at its own limit, and
 * only counted as it is read, a piece at a time: a part is never held whole, so a bomb costs time, not memory.
 */
export async function pdfExpands(bytes: Buffer): Promise<boolean> {
  const raw = bytes.toString("latin1");
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null, total = 0, i = 0;
  while ((m = re.exec(raw))) {
    const end = raw.indexOf("endstream", re.lastIndex);
    if (end < 0) break;
    const dict = raw.slice(Math.max(i, m.index - 4096), m.index);
    const data = bytes.subarray(re.lastIndex, end);
    if (/\/FlateDecode/.test(dict.slice(dict.lastIndexOf("obj")))) {
      const most = Math.max(16 * 1024 * 1024, data.length * 100);
      const n = await inflatedSize(data, Math.min(most, 1536 * 1024 * 1024 - total));
      if (n > most) return true;
      total += n;
      if (total > 1536 * 1024 * 1024) return true;
    }
    i = re.lastIndex = end + 9;
  }
  return false;
}

/**
 * The objects a PDF may hold: far past any document (one of a thousand pages holds some tens of thousands), short of
 * what opening it takes (pdf-lib holds each: 100,000 tiny objects take 28 MB and two seconds, a million more than the
 * server has).
 */
const MAX_OBJECTS = 100_000;

/** How many objects a PDF holds: those written out, and those its object streams say they carry. */
export function pdfObjects(bytes: Buffer): number {
  const raw = bytes.toString("latin1");
  let n = 0;
  // one pass each, never the file searched again from each place (QA SEC-18: 512 KB held the server 12.7 s): a run of
  // digits is tried once, from its first; a dictionary is an object stream of N objects once it says both before its ">"
  const written = /(?<!\d)\d+\s+\d+\s+obj\b/g;
  while (written.exec(raw)) n++;
  let stm = false, of: number | undefined;
  for (const m of raw.matchAll(/>|\/Type\s*\/ObjStm\b|\/N\s+(\d+)/g)) {
    if (m[0] === ">") { stm = false; of = undefined; } else if (m[1] === undefined) stm = true; else of = Number(m[1]);
    if (stm && of !== undefined) { n += of; stm = false; of = undefined; }
  }
  return n;
}

/** Whether a PDF would take more than its reading is worth: too many objects, or parts that grow past reason. */
export async function pdfTooComplex(bytes: Buffer): Promise<boolean> {
  return pdfObjects(bytes) > MAX_OBJECTS || await pdfExpands(bytes);
}

/** What deflated data comes to, counted as it is read, never held: past `stop`, reading stops (and a size past it is given). */
function inflatedSize(data: Buffer, stop: number): Promise<number> {
  return new Promise((resolve) => {
    const z = zlib.createInflate({ finishFlush: zlib.constants.Z_SYNC_FLUSH, chunkSize: 64 * 1024 });
    let n = 0, done = false;
    const finish = () => { if (!done) { done = true; resolve(n); } };
    z.on("data", (c: Buffer) => { n += c.length; if (n > stop) { finish(); z.destroy(); } });
    // damaged data counts for what was read before it (the reader or the PDF library refuses the rest)
    z.on("end", finish); z.on("error", finish); z.on("close", finish);
    z.end(data);
  });
}

/**
 * Why a PDF opens as no document: protected by a password, damaged, or without a page; nothing when it opens. Read
 * after the checks on its cost, so a bomb is never parsed (QA RD-12: such a file was kept, and failed only when read).
 */
export async function pdfUnopened(bytes: Buffer): Promise<string | undefined> {
  const o = await pdfOpened(bytes);
  return "why" in o ? o.why : undefined;
}
/** The PDF as parsed, or why it opens as no document. */
async function pdfOpened(bytes: Buffer): Promise<{ doc: PDFDocument } | { why: string }> {
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    return doc.getPageCount() > 0 ? { doc } : { why: "The PDF has no pages. Save the document as a PDF again and upload that." };
  } catch (e) {
    // (one whose objects are encrypted too may fail to parse before it says it is protected)
    if (!(e instanceof EncryptedPDFError) && !pdfEncrypted(bytes)) return { why: "The PDF is damaged and can't be opened. Save the document as a PDF again and upload that." };
    // one that opens with no password (only its owner's restricts it) is kept as it is: the names that make a PDF act are
    // never encrypted, so its structure is checked as any file's, and one whose objects can't be read that way is refused (A3-05)
    if (!(await opensWithoutPassword(bytes))) return { why: "The PDF is protected by a password. Save it without one (print to PDF) and upload that." };
    try {
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      if (doc.getPageCount() > 0) return { doc };
    } catch { /* refused below */ }
    return { why: "The PDF is protected (encrypted) and can't be checked. Save it without protection (print to PDF) and upload that." };
  }
}

/** Whether a PDF is encrypted (its trailer names an encryption dictionary): a file kept so is read, never copied page by page. */
export const pdfEncrypted = (bytes: Buffer) => /\/Encrypt\b/.test(bytes.toString("latin1"));

/**
 * Whether pdf.js opens a PDF with no password: one whose user password is empty does, whatever its owner password
 * restricts (ISO 32000-1:2008, 7.6.3.1: such a file opens at once, and the owner password only governs what it allows).
 */
async function opensWithoutPassword(bytes: Buffer): Promise<boolean> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, enableXfa: false, useSystemFonts: false, verbosity: 0 });
  const timer = setTimeout(() => { void task.destroy(); }, 20_000);
  try { return (await task.promise).numPages > 0; } catch { return false; } finally { clearTimeout(timer); await task.destroy().catch(() => {}); }
}

/** Why a file isn't kept: a type Sila doesn't take, a PDF that does something or opens as no document, or what the antivirus says. */
export type Refusal = { code: "unsupported_file" | "spreadsheet_file" | "word_file" | "archive_file" | "heic_file" | "xml_file" | "macro_file" | "active_content" | "too_complex" | "unreadable_pdf" | "image_too_large" | "infected" | "scan_unavailable"; status: number; message: string; signature?: string };

/**
 * Whether a file may be kept, wherever it comes from (an upload, a partner platform's eBL, a carrier's issuance): what
 * its bytes are, never what it claims; a PDF with active content refused; the antivirus, when configured, has the
 * last word and refuses when it can't be reached.
 */
export async function admissible(bytes: Buffer, clamav?: string, workbooks = false): Promise<{ ok: true; mime: string } | ({ ok: false } & Refusal)> {
  // (an Excel workbook only where the caller takes one: a sender's invoice or packing list; a carrier's eBL is a PDF or an image, DCSA)
  const mime = isWorkbook(sniff(bytes)) && !workbooks ? null : sniff(bytes);
  // (a spreadsheet, a Word document, an archive or a HEIC photo: named, for the sender to know what to do, QA RD-01)
  const other = mime ? null : otherKind(bytes);
  if (!mime) return { ok: false, code: other ? `${other}_file` as const : "unsupported_file", status: 415, message: "PDF, PNG, JPEG, TIFF or WebP" };
  if (mime === "application/pdf") {
    const active = await activePdf(bytes);
    if (active.length) return { ok: false, code: "active_content", status: 422, message: `The PDF carries ${active.join(", ")}. Save it as a plain PDF (print to PDF) and upload that.` };
    if (await pdfTooComplex(bytes)) return { ok: false, code: "too_complex", status: 422, message: "The PDF can't be read safely. Save it as a plain PDF (print to PDF) and upload that." };
    const opened = await pdfOpened(bytes);
    if ("why" in opened) return { ok: false, code: "unreadable_pdf", status: 422, message: opened.why };
    const acts = pdfActions(opened.doc);
    if (acts.length) return { ok: false, code: "active_content", status: 422, message: `The PDF carries ${acts.join(", ")}. Save it as a plain PDF (print to PDF) and upload that.` };
  }
  // an Excel workbook is read as cells: one with objects, or links to other files, is refused as a PDF with active content is
  const active = isWorkbook(mime) ? workbookRefused(bytes, mime) : undefined;
  if (active) return { ok: false, code: "macro_file", status: 422, message: `The workbook ${active}. Save it as a plain workbook without them, or as a PDF, and upload that.` };
  if (mime === "image/png" && pngTooBig(bytes)) return { ok: false, code: "image_too_large", status: 422, message: "This image is too large to take. Save it as a JPEG, or smaller." };
  if (clamav) {
    const [host, port] = clamav.split(":");
    const v = await clamScan({ host, port: Number(port), timeoutMs: 15_000 }, bytes).catch(() => null);
    if (!v) return { ok: false, code: "scan_unavailable", status: 503, message: "The file can't be scanned right now. Try again in a moment." };
    if (!v.clean) return { ok: false, code: "infected", status: 422, message: "The antivirus found something in this file; it wasn't kept.", signature: v.signature };
  }
  return { ok: true, mime };
}
