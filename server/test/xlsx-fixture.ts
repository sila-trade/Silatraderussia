import zlib from "node:zlib";

// An Excel workbook made as Excel's file is: a ZIP of XML parts (a stand-in for a broker's invoice saved as .xlsx).

/** A ZIP of the given parts, each deflated, with its central directory. */
export function zip(files: Record<string, string | Buffer>): Buffer {
  const out: Buffer[] = [], dir: Buffer[] = [];
  let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const raw = Buffer.from(data), packed = zlib.deflateRawSync(raw), n = Buffer.from(name), crc = zlib.crc32(raw);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(n.length, 26);
    const head = Buffer.alloc(46); head.writeUInt32LE(0x02014b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(20, 6); head.writeUInt16LE(8, 10); head.writeUInt32LE(crc, 16); head.writeUInt32LE(packed.length, 20); head.writeUInt32LE(raw.length, 24); head.writeUInt16LE(n.length, 28); head.writeUInt32LE(at, 42);
    out.push(local, n, packed); dir.push(head, n);
    at += 30 + n.length + packed.length;
  }
  const cd = Buffer.concat(dir), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...out, cd, end]);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** a cell: text (shared), a number, or a date (a serial under the date style) */
export type Cell = string | number | { date: number };
/** A workbook of one sheet: rows of cells from column A; `macros` makes it .xlsm, `links` carries a link to another file. */
export function workbook(rows: (Cell | undefined)[][], opts: { macros?: boolean; links?: boolean; widths?: number[]; bomb?: boolean } = {}): Buffer {
  const strings: string[] = [];
  const col = (i: number) => String.fromCharCode(65 + i);
  const sheet = rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => {
    if (c === undefined) return "";
    const ref = `${col(x)}${y + 1}`;
    if (typeof c === "number") return `<c r="${ref}"><v>${c}</v></c>`;
    if (typeof c === "object") return `<c r="${ref}" s="1"><v>${c.date}</v></c>`;
    strings.push(c);
    return `<c r="${ref}" t="s"><v>${strings.length - 1}</v></c>`;
  }).join("")}</row>`).join("");
  const main = opts.macros ? "application/vnd.ms-excel.sheet.macroEnabled.main+xml" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml";
  return zip({
    "[Content_Types].xml": `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/xl/workbook.xml" ContentType="${main}"/></Types>`,
    "xl/workbook.xml": `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Invoice" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/styles.xml": `<?xml version="1.0"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`,
    "xl/sharedStrings.xml": `<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${strings.map((s) => `<si><t>${esc(s)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": opts.bomb ? Buffer.concat([Buffer.from("<worksheet><sheetData>"), Buffer.alloc(40 * 1024 * 1024, 0x20), Buffer.from("</sheetData></worksheet>")]) : `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${opts.widths ? `<cols>${opts.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}"/>`).join("")}</cols>` : ""}<sheetData>${sheet}</sheetData></worksheet>`,
    ...(opts.macros ? { "xl/vbaProject.bin": "binary" } : {}),
    ...(opts.links ? { "xl/externalLinks/externalLink1.xml": "<externalLink/>" } : {}),
  });
}
