import { readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { activePdf, admissible, clamScan, pdfObjects, pdfUnopened } from "../src/lib/scan";
import { onePage } from "./one-page";
import { XLSX_MIME } from "../src/lib/xlsx";
import { XLS_MIME } from "../src/lib/xls";
import { workbook } from "./xlsx-fixture";

// What an upload may carry: a PDF that only shows pages passes; one that runs JavaScript, launches a program or carries
// another file is refused, however its objects are stored. And the antivirus daemon's answer is read as clamd gives it.

const plain = async () => { const d = await PDFDocument.create(); d.addPage().drawText("Commercial invoice INV-1"); return Buffer.from(await d.save()); };

describe("active content in PDFs", () => {
  it("passes a plain document", async () => {
    expect(await activePdf(await plain())).toEqual([]);
  });

  it("finds JavaScript, whether as a named script or an action on opening, stored plainly or in object streams", async () => {
    const d = await PDFDocument.create();
    d.addPage();
    d.addJavaScript("main", "app.alert('hi')");
    for (const objectStreams of [true, false]) expect(await activePdf(Buffer.from(await d.save({ useObjectStreams: objectStreams })))).toContain("JavaScript");
    const o = await PDFDocument.create();
    o.addPage();
    o.catalog.set(PDFName.of("OpenAction"), o.context.obj({ S: "Launch", F: PDFString.of("calc.exe") }));
    expect(await activePdf(Buffer.from(await o.save()))).toContain("a launch action");
  });

  it("finds a file carried inside", async () => {
    const d = await PDFDocument.create();
    d.addPage();
    await d.attach(Buffer.from("MZ not really a program"), "payload.exe", { mimeType: "application/octet-stream" });
    expect((await activePdf(Buffer.from(await d.save()))).join(" ")).toMatch(/embedded file/);
  });

  it("reads names written in hex escapes as what they spell", async () => {
    const d = await PDFDocument.create();
    d.addPage();
    const flat = Buffer.from(await d.save({ useObjectStreams: false })).toString("latin1");
    expect(flat).toMatch(/\/Type \/Catalog/);
    const raw = flat.replace("/Type /Catalog", "/Type /Catalog /OpenAction << /S /J#61vaScript /J#53 (app.alert(1)) >>");
    expect(await activePdf(Buffer.from(raw, "latin1"))).toContain("JavaScript");
    // the hex in either case; a name that goes on past one of them, written out or escaped, is another name
    expect(await activePdf(Buffer.from("%PDF-1.7\n /S /#4aS (app.alert(1))", "latin1"))).toEqual(["JavaScript"]);
    expect(await activePdf(Buffer.from("%PDF-1.7\n /JSX /JS#41 /Launch#30 /Launch#20", "latin1"))).toEqual(["a launch action"]);
  });

  it("refuses any action but moving within the document or a link clicked to a web or mail address, as the parsed document holds it (QA SEC-08)", async () => {
    type Lit = string | number | PDFString | Lit[] | { [k: string]: Lit };
    const linked = async (a: { [k: string]: Lit }, at = "A") => {
      const d = await PDFDocument.create();
      const p = d.addPage();
      p.node.set(PDFName.of("Annots"), d.context.obj([d.context.obj({ Type: "Annot", Subtype: "Link", Rect: [0, 0, 50, 50], [at]: a })]));
      return Buffer.from(await d.save({ useObjectStreams: false }));
    };
    expect(await admissible(await linked({ S: "URI", URI: PDFString.of("https://sila.example/doc") }))).toMatchObject({ ok: true });
    expect(await admissible(await linked({ S: "GoTo", D: [0, "Fit"] }))).toMatchObject({ ok: true });
    // a file on a share (Windows sends the account's credentials to fetch it), a local address, a menu command
    expect(await admissible(await linked({ S: "GoToR", F: PDFString.of("\\\\evil.example\\s\\x.pdf"), D: [0, "Fit"] }))).toMatchObject({ ok: false, code: "active_content" });
    expect(await admissible(await linked({ S: "URI", URI: PDFString.of("file://evil.example/s/x") }))).toMatchObject({ ok: false, code: "active_content" });
    expect(await admissible(await linked({ S: "Named", N: "Print" }))).toMatchObject({ ok: false, code: "active_content" });
    // an address opened by itself, not clicked
    expect(await admissible(await linked({ O: { S: "URI", URI: PDFString.of("https://evil.example") } }, "AA"))).toMatchObject({ ok: false, code: "active_content" });
    // a word of the file format in a comment hid what followed it from the bytes read
    const d = await PDFDocument.create();
    d.addPage();
    d.catalog.set(PDFName.of("OpenAction"), d.context.obj({ S: "JavaScript", JS: PDFString.of("app.alert(1)") }));
    const hide = (pdf: Uint8Array) => Buffer.from(Buffer.from(pdf).toString("latin1").replace("%PDF-1.7\n", "%PDF-1.7\n%stream\n").replace("%%EOF", "%endstream\n%%EOF"), "latin1");
    expect(await admissible(hide(await d.save({ useObjectStreams: false })))).toMatchObject({ ok: false, code: "active_content" });
    // and what no action leads to: a script named for the document, a file carried inside
    const named = await PDFDocument.create();
    named.addPage();
    named.addJavaScript("main", "app.alert(1)");
    const carried = await PDFDocument.create();
    carried.addPage();
    await carried.attach(Buffer.from("MZ"), "payload.exe", { mimeType: "application/octet-stream" });
    for (const x of [named, carried]) expect(await admissible(hide(await x.save({ useObjectStreams: false })))).toMatchObject({ ok: false, code: "active_content" });
    // an object stream read through a predictor reads garbled: what it holds can't be checked
    const z = zlib.deflateSync(Buffer.from("5 0 << /S /JavaScript >>", "latin1"));
    const predicted = Buffer.concat([Buffer.from("%PDF-1.5\n4 0 obj\n<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /DecodeParms << /Predictor 12 /Columns 4 >> >>\nstream\n", "latin1"), z, Buffer.from("\nendstream\nendobj\n%%EOF\n", "latin1")]);
    expect(await activePdf(predicted)).toEqual(["compressed contents Sila can't read"]);
  });

  it("judges a PDF it can't parse on its raw bytes", async () => {
    expect(await activePdf(Buffer.from("%PDF-1.7\n garbage /Launch /F (cmd) ", "latin1"))).toContain("a launch action");
    expect(await activePdf(Buffer.from("%PDF-1.7\n garbage only", "latin1"))).toEqual([]);
  });
});

describe("the check's own cost and blind spots", () => {
  it("refuses a PDF of more objects than any document holds, written out or packed in object streams", async () => {
    // once: 950,000 tiny objects in 25 MB took some 260 MB to open when a filing package was built
    const objects = (n: number) => {
      const parts = ["%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n"];
      for (let i = 2; i <= n; i++) parts.push(`${i} 0 obj ${i} endobj\n`);
      return Buffer.from(`${parts.join("")}trailer << /Root 1 0 R >>\n%%EOF\n`, "latin1");
    };
    expect(pdfObjects(objects(1000))).toBe(1000);
    expect((await admissible(objects(1000)) as { code?: string }).code).not.toBe("too_complex");
    expect(await admissible(objects(100_001))).toMatchObject({ ok: false, code: "too_complex" });
    const packed = zlib.deflateSync(Buffer.from("2 0 3 2 1 2", "latin1"));
    const claims = Buffer.concat([Buffer.from(`%PDF-1.7\n1 0 obj\n<< /Type /ObjStm /N 150000 /First 12 /Length ${packed.length} /Filter /FlateDecode >>\nstream\n`), packed, Buffer.from("\nendstream\nendobj\n%%EOF\n")]);
    expect(pdfObjects(claims)).toBe(150_001);
    expect(await admissible(claims)).toMatchObject({ ok: false, code: "too_complex" });
  });

  it("reads compressed objects full of names in little time and memory, and refuses more than it can check", async () => {
    // once: a 90 KB upload whose object stream held 63 MB of names took 22 seconds and 3 GB to check (the server has 512 MB)
    const objStm = (mb: number) => {
      const content = Buffer.alloc(mb * 1024 * 1024);
      for (let i = 0; i + 8 <= content.length; i += 8) content.write("/AB /CD ", i, "latin1");
      const z = zlib.deflateSync(content);
      return Buffer.concat([Buffer.from(`%PDF-1.7\n1 0 obj\n<< /Type /ObjStm /N 1 /First 0 /Length ${z.length} /Filter /FlateDecode >>\nstream\n`), z, Buffer.from("\nendstream\nendobj\n%%EOF\n")]);
    };
    const t = Date.now();
    expect(await activePdf(objStm(15))).toEqual([]);
    expect(Date.now() - t).toBeLessThan(2000);
    expect(await activePdf(objStm(17))).toEqual(["compressed contents too large to check"]);
  });

  it("refuses a file of stream starts with no ends, in linear time", async () => {
    // once quadratic: about 3 minutes at 2 MB, hours at the 25 MB upload limit, the whole server stalled meanwhile; and
    // kept, it would stall the PDF builds that read it later
    const bomb = Buffer.from("%PDF-1.4\n" + "stream\n".repeat(400_000), "latin1");
    const t = Date.now();
    expect(await activePdf(bomb)).toEqual(["an incomplete part (the file may be damaged)"]);
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it("counts and reads a file built to make the count search it again from each place, in linear time (QA SEC-18)", async () => {
    // once quadratic: a 512 KB upload held the server 12.7 seconds, 25 MB some 8 hours
    const half = (unit: string) => Buffer.from("%PDF-1.7\n" + unit.repeat(Math.ceil(512 * 1024 / unit.length)), "latin1");
    for (const bomb of [half("/Type /ObjStm "), half("/N 1 "), half("1")]) {
      const t = Date.now();
      pdfObjects(bomb);
      expect(Date.now() - t).toBeLessThan(500);
    }
    // many object streams: each read once, not the whole file searched again for each
    const one = zlib.deflateSync(Buffer.from("2 0 ", "latin1"));
    const many = Buffer.concat([Buffer.from("%PDF-1.7\n"), ...Array.from({ length: 20_000 }, () => Buffer.concat([Buffer.from(`1 0 obj << /Type /ObjStm /N 1 /Filter /FlateDecode >>\nstream\n`), one, Buffer.from("\nendstream\nendobj\n")])), Buffer.from("x".repeat(4 * 1024 * 1024))]);
    const t = Date.now();
    expect(await activePdf(many)).toEqual([]);
    expect(Date.now() - t).toBeLessThan(3000);
  });

  it("refuses an object stream that decompresses past the cap, without decompressing it all", async () => {
    const data = zlib.deflateSync(Buffer.alloc(80 * 1024 * 1024));
    const pdf = Buffer.concat([Buffer.from("%PDF-1.5\n4 0 obj\n<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length " + data.length + " >>\nstream\n", "latin1"), data, Buffer.from("\nendstream\nendobj\n%%EOF\n", "latin1")]);
    expect(await activePdf(pdf)).toEqual(["compressed contents too large to check"]);
  });

  it("finds a script kept in an object stream even where the PDF can't be parsed whole", async () => {
    const inner = zlib.deflateSync(Buffer.from("5 0 << /S /JavaScript /JS (app.alert(1)) >>", "latin1"));
    const pdf = Buffer.concat([Buffer.from("%PDF-1.5\n4 0 obj\n<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode >>\nstream\n", "latin1"), inner, Buffer.from("\nendstream\nendobj\ntrailer garbage", "latin1")]);
    expect(await activePdf(pdf)).toContain("JavaScript");
  });

  it("refuses a PDF whose object streams are encrypted: what they hold can't be checked", async () => {
    // AES-128, its JavaScript inside the encrypted object streams: passed before
    const pdf = readFileSync(path.join(import.meta.dirname, "fixtures/pdf/secured-aes128-script.pdf"));
    expect(await activePdf(pdf)).toEqual(["protected (encrypted) contents"]);
  });
});

describe("a PDF that opens as no document (QA RD-12)", () => {
  it("takes one that opens with a page; refuses one protected by a password, damaged, or without a page", async () => {
    const good = await plain();
    expect(await admissible(good)).toMatchObject({ ok: true });
    expect(await admissible(onePage("tag"))).toMatchObject({ ok: true });
    // (one whose objects are encrypted and can't be read to check them is refused as protected, not as damaged)
    expect(await pdfUnopened(readFileSync(path.join(import.meta.dirname, "fixtures/pdf/secured-aes128-script.pdf")))).toMatch(/protected/);
    expect(await pdfUnopened(readFileSync(path.join(import.meta.dirname, "fixtures/pdf/user-password-aes128.pdf")))).toMatch(/password/);
    // (cut short: refused, by whichever check reaches it first)
    expect(await admissible(good.subarray(0, Math.floor(good.length / 3)))).toMatchObject({ ok: false });
    expect(await admissible(Buffer.from("%PDF-1.7\n% nothing\n%%EOF\n"))).toMatchObject({ ok: false, code: "unreadable_pdf" });
  });
});

// A3-05: a PDF protected only against changes or copying (an owner password; its user password empty) opens without a
// password, so it is kept; one that asks for a password to open is refused. qpdf wrote them from one page.
describe("a PDF encrypted with an empty user password", () => {
  it("is kept as it is, AES-128 or AES-256, while one needing its user password is refused", async () => {
    const fixture = (n: string) => readFileSync(path.join(import.meta.dirname, `fixtures/pdf/${n}.pdf`));
    expect(await admissible(fixture("owner-only-aes128"))).toMatchObject({ ok: true, mime: "application/pdf" });
    expect(await admissible(fixture("owner-only-aes256"))).toMatchObject({ ok: true, mime: "application/pdf" });
    expect(await admissible(fixture("user-password-aes128"))).toMatchObject({ ok: false, code: "unreadable_pdf" });
  });
});

// QA RD-01: an Excel breakdown, a Word CMR, a ZIP or RAR archive and an iPhone's HEIC photo were refused with one
// "use a PDF or photos", nothing said of saving the table as a PDF or the photo as a JPEG
describe("a file of a kind Sila doesn't take", () => {
  it("is named, for its sender to be told what to do with it", async () => {
    const zip = (name: string) => Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(26), Buffer.from(name, "latin1")]);
    const ole = (part: string) => Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(64), Buffer.from(part, "utf16le")]);
    const code = async (b: Buffer) => ((await admissible(b)) as { code?: string }).code;
    expect(await code(zip("[Content_Types].xml xl/workbook.xml"))).toBe("spreadsheet_file");
    expect(await code(ole("Workbook"))).toBe("spreadsheet_file");
    expect(await code(zip("[Content_Types].xml word/document.xml"))).toBe("word_file");
    expect(await code(ole("WordDocument"))).toBe("word_file");
    expect(await code(ole("WordDocument Booking confirmation"))).toBe("word_file");
    expect(await code(zip("cmr.pdf"))).toBe("archive_file");
    expect(await code(Buffer.from("Rar!\x1a\x07\x01\x00", "latin1"))).toBe("archive_file");
    expect(await code(Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypheic", "latin1"), Buffer.alloc(16)]))).toBe("heic_file");
    expect(await code(Buffer.from("plain text"))).toBe("unsupported_file");
    // (В-43: an Excel workbook is taken, .xlsx and the old .xls; one with macros, .xlsm or an .xls with a VBA project, is refused with its own words, as one carrying objects or links to other files; an .xls Sila can't read, Excel 5's or under a password, is refused with what to do)
    expect(await admissible(workbook([["Invoice no.", "X-1"]]), undefined, true)).toMatchObject({ ok: true, mime: XLSX_MIME });
    const xls = readFileSync(path.join(import.meta.dirname, "fixtures/xls/pl.xls"));
    expect(await admissible(xls, undefined, true)).toMatchObject({ ok: true, mime: XLS_MIME });
    // (its summary's stream renamed as a VBA project's; its first record's version made Excel 5's)
    const named = (name: string) => { const b = Buffer.from(xls), at = b.indexOf(Buffer.from("\x05SummaryInformation", "utf16le")); b.fill(0, at, at + 64); b.write(name, at, "utf16le"); b.writeUInt16LE((name.length + 1) * 2, at + 64); return b; };
    const excel5 = Buffer.from(xls); excel5.writeUInt16LE(0x0500, excel5.indexOf(Buffer.from([0x09, 0x08, 0x10, 0x00])) + 4);
    expect(await admissible(named("_VBA_PROJECT_CUR"), undefined, true)).toMatchObject({ ok: false, code: "macro_file" });
    expect(await admissible(excel5, undefined, true)).toMatchObject({ ok: false, code: "spreadsheet_file" });
    expect(await code(xls)).toBe("spreadsheet_file");
    // (not where a carrier sends an eBL: a PDF or an image)
    expect(await code(workbook([["Invoice no.", "X-1"]]))).toBe("spreadsheet_file");
    expect(await code(workbook([["Invoice no.", "X-1"]], { macros: true }))).toBe("macro_file");
    expect(await admissible(workbook([["Invoice no.", "X-1"]], { links: true }), undefined, true)).toMatchObject({ ok: false, code: "macro_file", message: expect.stringMatching(/links to other files/) });
    // (В-28: an electronic waybill or a UPD as the tax service's XML, in its windows-1251 or UTF-8, with a byte order mark or none, or in UTF-16)
    const fns = (decl: string, enc: BufferEncoding) => Buffer.from(`${decl}<Файл/>`, enc);
    expect(await code(Buffer.concat([Buffer.from('<?xml version="1.0" encoding="windows-1251"?>', "latin1"), Buffer.from([0x3c, 0xd4, 0xe0, 0xe9, 0xeb]), Buffer.from("/>", "latin1")]))).toBe("xml_file");
    expect(await code(fns('<?xml version="1.0" encoding="UTF-8"?>', "utf8"))).toBe("xml_file");
    expect(await code(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), fns("", "utf8")]))).toBe("xml_file");
    expect(await code(Buffer.concat([Buffer.from([0x3c, 0xd4, 0xe0, 0xe9, 0xeb]), Buffer.from('/>', "latin1")]))).toBe("xml_file");
    expect(await code(Buffer.concat([Buffer.from([0xff, 0xfe]), fns('<?xml version="1.0"?>', "utf16le")]))).toBe("xml_file");
  });
});

describe("the antivirus daemon", () => {
  /** a stand-in clamd: reads the INSTREAM chunks and answers as clamd does */
  const clamd = (verdict: (bytes: Buffer) => string) => new Promise<net.Server>((resolve) => {
    const srv = net.createServer((s) => {
      let buf = Buffer.alloc(0);
      s.on("data", (d) => {
        buf = Buffer.concat([buf, d]);
        const head = buf.indexOf(0) + 1;
        if (!head) return;
        let i = head; const parts: Buffer[] = [];
        while (i + 4 <= buf.length) { const n = buf.readUInt32BE(i); if (n === 0) { s.end(`stream: ${verdict(Buffer.concat(parts))}\0`); return; } if (i + 4 + n > buf.length) return; parts.push(buf.subarray(i + 4, i + 4 + n)); i += 4 + n; }
      });
    }).listen(0, () => resolve(srv));
  });

  it("says clean, or names what it found, and fails when it can't be reached", async () => {
    const srv = await clamd((b) => (b.includes("EICAR") ? "Eicar-Test-Signature FOUND" : "OK"));
    const port = (srv.address() as net.AddressInfo).port;
    expect(await clamScan({ host: "127.0.0.1", port, timeoutMs: 5000 }, Buffer.alloc(200_000, 1))).toEqual({ clean: true });
    expect(await clamScan({ host: "127.0.0.1", port, timeoutMs: 5000 }, Buffer.from("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR"))).toEqual({ clean: false, signature: "Eicar-Test-Signature" });
    srv.close();
    await expect(clamScan({ host: "127.0.0.1", port, timeoutMs: 2000 }, Buffer.from("x"))).rejects.toThrow();
  });

  // an upload as the server takes it with the antivirus set (CLAMAV, as on Production): a clean file kept, one the
  // antivirus names refused with what it found, and none taken while it can't be reached (the gap audit of 7 November)
  it("decides an upload: clean taken, infected refused naming it, and nothing taken while it is down", async () => {
    const srv = await clamd((b) => (b.includes("EICAR") ? "Eicar-Test-Signature FOUND" : "OK"));
    const at = `127.0.0.1:${(srv.address() as net.AddressInfo).port}`;
    // (a one-pixel PNG)
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    expect(await admissible(png, at)).toMatchObject({ ok: true, mime: "image/png" });
    expect(await admissible(Buffer.concat([png, Buffer.from("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR")]), at)).toMatchObject({ ok: false, code: "infected", status: 422, signature: "Eicar-Test-Signature" });
    srv.close();
    expect(await admissible(png, at)).toMatchObject({ ok: false, code: "scan_unavailable", status: 503 });
  });
});
