import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readDeclarationNo } from "../src/reader/rules";

// The filing step takes the goods declaration's registration number from the broker's printout, by the same fixed
// rules as any document, for the broker to check; a page without one gives nothing.

async function page(lines: string[]) {
  const pdf = await PDFDocument.create();
  const f = await pdf.embedFont(StandardFonts.Helvetica);
  const p = pdf.addPage([595, 842]);
  lines.forEach((l, i) => p.drawText(l, { x: 50, y: 780 - i * 22, size: 11, font: f }));
  return Buffer.from(await pdf.save());
}

describe("the declaration number on the customs system's printout", () => {
  it("reads the registration number beside its label", async () => {
    const r = await readDeclarationNo(await page(["Declaration for goods", "Registration number: 10702070/111026/3012345", "Declarant: Gorizont Trade LLC", "Date: 11.10.2026"]));
    expect(r.number).toBe("10702070/111026/3012345");
  });
  it("reads a declaration number printed under its label", async () => {
    const r = await readDeclarationNo(await page(["Import Declaration", "Declaration No.", "10216170/111026/0047719", "Port: Saint Petersburg"]));
    expect(r.number).toBe("10216170/111026/0047719");
  });
  it("reads the number in box A without a label, by its shape", async () => {
    const r = await readDeclarationNo(await page(["DT", "A 10216170/111026/0047719", "IM 40 ED"]));
    expect(r.number).toBe("10216170/111026/0047719");
  });
  it("gives nothing for a page without one", async () => {
    expect(await readDeclarationNo(await page(["Commercial invoice", "Invoice No: ABDF/26/1407"]))).toEqual({});
  });
});
