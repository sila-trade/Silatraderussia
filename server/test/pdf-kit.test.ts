import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { Doc, State } from "@core/types";
import { addPages, documentPages, fontsOf, plainPdf, say, splitPdf } from "../src/pdf/kit";
import { PAGES_PIXELS, pngPixels } from "../src/lib/image";
import { ITEM_COLUMNS } from "../src/pdf/filing";
import { XLS_MIME } from "../src/lib/xls";
import { pdfText } from "../src/reader/text";
import { PDF_UI } from "@core/pdf-ui";

// A document's own file in the PDFs Sila makes (the filing package, the bank set): its pages, or its photo on a page.

describe("a document's file in Sila's PDFs", () => {
  it("puts a photo of a few KB on its page, as it does a large one", async () => {
    const jpg = await sharp({ create: { width: 120, height: 160, channels: 3, background: "#5a5a5a" } }).jpeg().toBuffer();
    // as the database gives a small file back: inside memory Node shares between small buffers
    const kept = Buffer.concat([jpg]);
    expect(kept.buffer.byteLength).toBeGreaterThan(kept.length);
    const out = await PDFDocument.create();
    const d = { id: "d-1", type: "INV", number: "INV-1", file: { sha256: "a".repeat(64) } } as unknown as Doc;
    const st = { shipments: [], orgs: {} } as unknown as State;
    expect(await documentPages(out, await fontsOf(out), st, d, async () => ({ bytes: kept, mime: "image/jpeg" }))).toBe(1);
    // the photo itself on the page, not the page of its details
    const saved = await PDFDocument.load(await out.save());
    const images = saved.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
    expect(images).toHaveLength(1);
  });

  it("puts a PNG on its page as a JPEG made off the main thread, and counts photos' pixels before decoding any (SEC-21)", async () => {
    // a flat 25-megapixel PNG is a few KB, and decoded whole it would be 100 MB held until the PDF is saved
    const png = await sharp({ create: { width: 5000, height: 5000, channels: 3, background: "#f0f0f0" } }).png().toBuffer();
    expect(png.length).toBeLessThan(200_000);
    const out = await PDFDocument.create();
    const d = { id: "d-2", type: "INV", number: "INV-2", file: { sha256: "b".repeat(64) } } as unknown as Doc;
    expect(await documentPages(out, await fontsOf(out), { shipments: [], orgs: {} } as unknown as State, d, async () => ({ bytes: png, mime: "image/png" }))).toBe(1);
    const saved = await PDFDocument.load(await out.save());
    const images = saved.context.enumerateIndirectObjects().map(([, o]) => o).filter((o): o is PDFRawStream => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
    expect(images.map((o) => String(o.dict.get(PDFName.of("Filter"))))).toEqual(["/DCTDecode"]);
    // ten such photos are past what one PDF of photos is made from (api.ts, /api/blobs/pages); a JPEG's aren't counted
    const photo = { bytes: png, mime: "image/png" }, jpg = { bytes: await sharp(png).jpeg().toBuffer(), mime: "image/jpeg" };
    expect(pngPixels(Array(10).fill(photo))).toBeGreaterThan(PAGES_PIXELS);
    expect(pngPixels([photo, photo, jpg])).toBe(50_000_000);
  });

  it("puts an Excel workbook on its pages as its print form: each visible sheet under its name, its cells' values, nothing cut (В-43)", async () => {
    const xls = readFileSync(path.join(import.meta.dirname, "fixtures/xls/pl.xls"));
    const out = await PDFDocument.create();
    const d = { id: "d-3", type: "PL", number: "PL-26-0217", file: { sha256: "c".repeat(64) } } as unknown as Doc;
    const pages = await documentPages(out, await fontsOf(out), { shipments: [], orgs: {} } as unknown as State, d, async () => ({ bytes: xls, mime: XLS_MIME }));
    const text = await pdfText(Buffer.from(await out.save()));
    expect(text!.pages).toBe(pages);
    const words = text!.lines.map((l) => l.text).join(" ").replace(/\s+/g, " ");
    for (const w of ["Упаковочный лист", "PL-26-0217", "2026-11-12", "0406908800", "1.234", "Примечания", say(PDF_UI.workbookPrint)]) expect(words).toContain(w);
    expect(words).not.toContain("не читать");
    // (the note's 700 phrases, wrapped over the lines and pages it takes, every one of them)
    expect(words.match(/длинный текст/g)).toHaveLength(700);
    expect(pages).toBeGreaterThan(2);
  });

  it("puts a PDF protected only against changes on its pages, from a copy without the protection; one needing a password, its details (A3-05)", async () => {
    const pdf = (n: string) => readFileSync(path.join(import.meta.dirname, `fixtures/pdf/${n}.pdf`));
    for (const n of ["owner-only-aes128", "owner-only-aes256"]) {
      const out = await PDFDocument.create();
      const d = { id: "d-4", type: "INV", number: "INV-1", file: { sha256: "d".repeat(64) } } as unknown as Doc;
      expect(await documentPages(out, await fontsOf(out), { shipments: [], orgs: {} } as unknown as State, d, async () => ({ bytes: pdf(n), mime: "application/pdf" })), n).toBe(1);
      const text = (await pdfText(Buffer.from(await out.save())))!.text;
      expect(text, n).toContain("Invoice INV-1");
      expect(text, n).not.toContain(say(PDF_UI.imageNotCarried));
    }
    expect(await plainPdf(pdf("user-password-aes128"))).toBeUndefined();
  });

  it("joins a document sent a page a file into one PDF in the order chosen: scanned PDFs' pages as they are, photos on pages (RD-16)", async () => {
    const pdfOf = async (...sizes: [number, number][]) => { const p = await PDFDocument.create(); sizes.forEach((s) => p.addPage(s)); return { bytes: Buffer.from(await p.save()), mime: "application/pdf" }; };
    const jpg = { bytes: await sharp({ create: { width: 120, height: 160, channels: 3, background: "#5a5a5a" } }).jpeg().toBuffer(), mime: "image/jpeg" };
    const out = await PDFDocument.create();
    for (const f of [await pdfOf([300, 400]), jpg, await pdfOf([500, 600], [700, 800])]) expect(await addPages(out, f)).toBeUndefined();
    const saved = await PDFDocument.load(await out.save());
    expect(saved.getPages().map((p) => Math.round(p.getWidth()))).toEqual([300, 595, 500, 700]);
    // (a file that says it is a PDF and doesn't open: said, never a page short)
    expect(await addPages(out, { bytes: Buffer.from("not a pdf"), mime: "application/pdf" })).toBe("unreadable_pdf");
  });
  // QA RD-08: a combined PDF split into the pages of each document it holds
  it("splits a PDF into the page ranges asked, each its own PDF, one at a time within the room it is given", async () => {
    const p = await PDFDocument.create();
    [300, 400, 500, 600].forEach((w) => p.addPage([w, 800]));
    const asked: number[] = [];
    const parts = (await splitPdf(Buffer.from(await p.save()), [{ from: 1, to: 1 }, { from: 2, to: 4 }], (n) => (asked.push(n), true))) as Buffer[];
    // each part took its room as it was made (audit 14.12, SR-03)
    expect(asked).toEqual(parts.map((b) => b.length));
    // a room that won't take the next part: no split, and nothing more is made
    const refused: number[] = [];
    expect(await splitPdf(Buffer.from(await p.save()), [{ from: 1, to: 1 }, { from: 2, to: 2 }, { from: 3, to: 4 }], (n) => (refused.push(n), refused.length < 2))).toBe("no_room");
    expect(refused).toHaveLength(2);
    const widths = await Promise.all(parts.map(async (b) => (await PDFDocument.load(b)).getPages().map((g) => Math.round(g.getWidth()))));
    expect(widths).toEqual([[300], [400, 500, 600]]);
    // (ranges that overlap, run backwards or leave the file: no split)
    expect(await splitPdf(Buffer.from(await p.save()), [{ from: 1, to: 2 }, { from: 2, to: 4 }])).toBeNull();
    expect(await splitPdf(Buffer.from(await p.save()), [{ from: 3, to: 9 }])).toBeNull();
  });
});

describe("the filing package's goods table", () => {
  it("prints an item's three-digit number and the packages' total on one line, never cut across two (DR-10)", async () => {
    const f = await fontsOf(await PDFDocument.create());
    const [no, , , , packages] = ITEM_COLUMNS;
    expect(f.r.widthOfTextAtSize("999", 8)).toBeLessThanOrEqual(no.w);
    expect(f.b.widthOfTextAtSize("299 700", 8)).toBeLessThanOrEqual(packages.w);
    // (the columns don't overlap, and the last ends at the margin)
    ITEM_COLUMNS.slice(1).forEach((c, i) => expect(c.x).toBeGreaterThanOrEqual(ITEM_COLUMNS[i].x + ITEM_COLUMNS[i].w));
  });
});
