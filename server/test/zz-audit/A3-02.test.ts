import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readWithRules } from "../../src/reader/rules";
import { sureReads } from "../../src/reader/fields";
import { readOtherwise } from "@core/form-reading";
import type { Doc } from "@core/types";

// A3-02 (QA RD-02, partly reopened): what a document's file reads, sure, is held against what its sender stated only for
// six fields (consignee, number, packages, gross weight, plate, container). An invoice whose file reads USD 23 520.00 under
// CFR Saint Petersburg, sent with EUR 2 352.00 under FOB Ningbo typed on the form, leaves no signal: the checks, the
// declaration sheet (boxes 20, 22, 42) and customs see only the typed figures.
async function invoice() {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  const put = (x: number, y: number, s: string, size = 9) => p.drawText(s, { x, y: 842 - y, size, font: f });
  put(48, 50, "Ningbo Bright Lighting Co., Ltd.", 14); put(48, 70, "Commercial invoice", 16);
  [["Invoice no.", 48], ["Date", 200], ["Terms", 320], ["Currency", 460]].forEach(([s, x]) => put(x as number, 100, s as string));
  [["NBL-2026-0417", 48], ["12 November 2026", 200], ["CFR Saint Petersburg", 320], ["USD", 460]].forEach(([s, x]) => put(x as number, 114, s as string));
  [["Description", 48], ["HS code", 250], ["Qty", 330], ["Unit price", 400], ["Amount", 480]].forEach(([s, x]) => put(x as number, 150, s as string));
  [["LED panel lights 600x600", 48], ["9405420039", 250], ["2400", 330], ["9.80", 400], ["23,520.00", 480]].forEach(([s, x]) => put(x as number, 164, s as string));
  put(400, 190, "Total"); put(480, 190, "23,520.00");
  return Buffer.from(await d.save());
}

describe("A3-02: the file's sure reading against what the sender stated", () => {
  it("an invoice's currency, total and Incoterms typed otherwise than its file reads are held as read otherwise", async () => {
    const { reading } = await readWithRules("INV", await invoice());
    // (the reader is sure of them: they would be laid on the form unmarked)
    expect([reading.currency?.value, reading.total?.value, reading.incoterm?.value]).toEqual(["USD", 23520, "CFR Saint Petersburg"]);
    expect(Math.min(reading.currency!.confidence, reading.total!.confidence, reading.incoterm!.confidence)).toBeGreaterThanOrEqual(0.9);
    const stated = { id: "D-1", type: "INV", number: "NBL-2026-0417", currency: "EUR", total: 2352, incoterm: "FOB Ningbo" } as unknown as Doc;
    const fields = readOtherwise({ orgs: {} }, stated, sureReads(reading, 0.9)).map((x) => x.field as string);
    expect(fields).toEqual(expect.arrayContaining(["currency", "total", "incoterm"]));
  });
});
