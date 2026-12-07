import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { kgIn, readWithRules } from "../../src/reader/rules";

// A3-04: a weight printed in pounds is read as that many kilograms, sure. A bill of lading's "Gross weight" column of
// "22,046 LBS" (10 000 kg) is laid on the form as 22 046 kg at 0.9; a cell printing both, "22046.000 LBS / 10000.000 KGS",
// reads the pounds. The declaration states weights in kilograms (Решение КТС № 257, графы 35 и 38).
async function bill(weight: string) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  const put = (x: number, y: number, s: string, size = 9) => p.drawText(s, { x, y: 842 - y, size, font: f });
  put(48, 50, "Pacific Coast Lines Inc.", 14); put(48, 70, "Bill of lading", 16);
  [["B/L no.", 48], ["Date", 200], ["Vessel", 330], ["Voyage", 460]].forEach(([s, x]) => put(x as number, 100, s as string));
  [["PCL-LAX-260417", 48], ["12 November 2026", 200], ["MSC ANNA", 330], ["FE645W", 460]].forEach(([s, x]) => put(x as number, 114, s as string));
  [["Container no.", 48], ["Seal no.", 200], ["Packages", 330], ["Gross weight", 460]].forEach(([s, x]) => put(x as number, 180, s as string));
  [["MSCU1234566", 48], ["ML-US1234567", 200], ["20 pallets", 330], [weight, 460]].forEach(([s, x]) => put(x as number, 192, s as string));
  return Buffer.from(await d.save());
}

describe("A3-04: weights printed in pounds", () => {
  it("a figure in pounds is kilograms at 0.4536 each, or no weight at all", () => {
    for (const s of ["22,046 LBS", "22046 lbs", "22046.000 LBS / 10000.000 KGS"]) {
      const kg = kgIn(s);
      expect(kg === undefined || Math.abs(kg - 10000) < 1, `${s} → ${kg}`).toBe(true);
    }
  });
  it("a bill's gross weight in pounds is never laid on the form as that many kilograms, sure", async () => {
    const { reading } = await readWithRules("BL", await bill("22,046 LBS"));
    const g = reading.grossKg;
    expect(!g || Math.abs(Number(g.value) - 10000) < 1 || g.confidence < 0.9, JSON.stringify(g)).toBe(true);
  });
});
