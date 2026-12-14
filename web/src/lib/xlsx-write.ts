// An Excel workbook (.xlsx) of one sheet, written in the browser or on the server without a library: a ZIP of five XML
// parts, stored without compression. Each cell is a number (a number in the sheet, whatever the reader's locale) or a
// text (kept as written: a code with a leading zero stays a code). PS-01: a CSV opened in a Russian-locale spreadsheet
// read the decimals as text and dropped the code's leading zero.

export type XlsxCell = string | number | undefined;

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** A ZIP of the given parts, each stored (method 0). */
function zip(parts: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder(), local: Uint8Array[] = [], central: Uint8Array[] = [];
  let at = 0;
  for (const p of parts) {
    const name = enc.encode(p.name), crc = crc32(p.data);
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x0800, true); head.setUint16(8, 0, true);
    head.setUint32(14, crc, true); head.setUint32(18, p.data.length, true); head.setUint32(22, p.data.length, true); head.setUint16(26, name.length, true);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, true); dir.setUint16(8, 0x0800, true);
    dir.setUint32(16, crc, true); dir.setUint32(20, p.data.length, true); dir.setUint32(24, p.data.length, true); dir.setUint16(28, name.length, true);
    dir.setUint32(42, at, true);
    local.push(new Uint8Array(head.buffer), name, p.data);
    central.push(new Uint8Array(dir.buffer), name);
    at += 30 + name.length + p.data.length;
  }
  const size = central.reduce((n, x) => n + x.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, parts.length, true); end.setUint16(10, parts.length, true);
  end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...local, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of all) { out.set(x, o); o += x.length; }
  return out;
}

const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const colName = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : colName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));

/** One sheet of rows, the first its heading, as an .xlsx workbook's bytes; `widths` in characters per column. */
export function xlsxOf(sheet: string, rows: XlsxCell[][], widths: number[] = []): Uint8Array {
  const cell = (v: XlsxCell, ref: string) => v === undefined || v === "" ? ""
    : typeof v === "number" && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>`
    : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`;
  const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
  const data = rows.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => cell(v, `${colName(j)}${i + 1}`)).join("")}</row>`).join("");
  const enc = new TextEncoder(), x = (s: string) => enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${s}`);
  const NS = "http://schemas.openxmlformats.org", REL = `${NS}/officeDocument/2006/relationships`;
  return zip([
    { name: "[Content_Types].xml", data: x(`<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`) },
    { name: "_rels/.rels", data: x(`<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { name: "xl/workbook.xml", data: x(`<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="${esc(sheet.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`) },
    { name: "xl/_rels/workbook.xml.rels", data: x(`<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`) },
    { name: "xl/worksheets/sheet1.xml", data: x(`<worksheet xmlns="${NS}/spreadsheetml/2006/main">${cols}<sheetData>${data}</sheetData></worksheet>`) },
  ]);
}
