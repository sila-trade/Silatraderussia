import { describe, expect, it } from "vitest";
import { packageKindOf } from "@core/catalog";
import { prefill } from "../src/reader/fields";
import { amountIn, decimalsIn, readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// What a packing list says the packages are and how they are marked: the declaration's "number and kind of packages"
// and its "marks and numbers". Read by the same fixed rules as every field, for the sender to confirm.

const line = (y: number, h: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h })) });

describe("the kind of packages", () => {
  it("names the codes customs declarations use, from the words documents print", () => {
    expect(["CTNS", "Cartons", "carton", "Pallets", "PLTS", "bags", "Drums", "jumbo bags", "BX", "pcs", ""].map(packageKindOf))
      .toEqual(["CT", "CT", "CT", "PX", "PX", "BG", "DR", "JB", "BX", undefined, undefined]);
  });
  it("from the word printed with the count, and the marks under their heading", () => {
    const r = readRows("packing", [
      line(710.1, 7.5, [["Packing list no.", 46, 97], ["Date", 174, 190]]),
      line(699.0, 9.1, [["SNB-PL-26-0101", 46, 122], ["2026-10-08", 174, 228]]),
      line(604.5, 7.5, [["Marks & Nos.", 45, 95], ["Description", 140, 190], ["Packages", 300, 340], ["Net kg", 360, 390], ["Gross kg", 410, 445]]),
      line(581.7, 9.1, [["KOLOS / RUSSIA", 45, 115], ["Dates, Khalas, pitted", 140, 240], ["900 CTNS", 300, 340], ["10,800", 360, 390], ["11,700", 410, 445]]),
      line(566.2, 9.1, [["Omani halwa with saffron", 140, 260], ["250 CTNS", 300, 340], ["3,000", 360, 390], ["3,350", 410, 445]]),
    ]);
    expect(r.lines?.map((l) => [l.packages?.value, l.kind?.value])).toEqual([[900, "CT"], [250, "CT"]]);
    expect(r.marks?.value).toBe("KOLOS / RUSSIA");
  });
  it("from the count's heading, and the marks in their own block", () => {
    const r = readRows("packing", [
      line(720.0, 9.1, [["Shipping marks:", 46, 110]]),
      line(708.0, 9.1, [["GORIZONT", 46, 120]]),
      line(697.0, 9.1, [["RUSSIA 1-40", 46, 110]]),
      line(604.5, 7.5, [["Description", 45, 87], ["Cartons", 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
      line(581.7, 9.1, [["Ceramic floor tiles 60x60", 45, 200], ["40", 280, 292], ["1,600", 302, 328], ["1,720", 343, 369]]),
    ]);
    expect(r.lines?.[0]).toMatchObject({ packages: { value: 40 }, kind: { value: "CT" } });
    expect(String(r.marks?.value)).toMatch(/^GORIZONT/);
  });
  it("from the document's total, for the sender to confirm, where the lines don't say", () => {
    const r = readRows("packing", [
      line(604.5, 7.5, [["Description", 45, 87], ["Packages", 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
      line(581.7, 9.1, [["Basmati rice 1121", 45, 200], ["40", 280, 292], ["24,000", 302, 328], ["24,400", 343, 369]]),
      line(560.0, 9.1, [["Total packages: 40 PALLETS", 45, 200]]),
    ]);
    expect(r.lines?.[0].kind).toEqual({ value: "PX", confidence: 0.85 });
    // the form gets the code; a kind read below the line Sila trusts is marked for the sender to check
    const { entered, doubt } = prefill(r, 0.9);
    expect(entered.lines?.[0].kind).toBe("PX");
    expect(doubt).toContain("lines.0.kind");
  });
  it("says nothing where the document doesn't", () => {
    const r = readRows("packing", [
      line(604.5, 7.5, [["Description", 45, 87], ["Packages", 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
      line(581.7, 9.1, [["Frozen bovine carcasses", 45, 200], ["16", 280, 292], ["1,920", 302, 328], ["2,010", 343, 369]]),
    ]);
    expect(r.lines?.[0].kind).toBeUndefined();
    expect(r.marks).toBeUndefined();
  });
  it("from any heading that names a kind: the column is the count, the heading its kind", () => {
    for (const [head, kind] of [["Cases", "CS"], ["No. of bags", "BG"], ["Pallets", "PX"], ["Drums", "DR"], ["Total cartons", "CT"], ["Bales", "BL"], ["CTNS", "CT"]]) {
      const r = readRows("packing", [
        line(604.5, 7.5, [["Description", 45, 87], [head, 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
        line(581.7, 9.1, [["Long life milk 1.5 L", 45, 200], ["3,200", 270, 292], ["40,000", 302, 328], ["41,920", 343, 369]]),
      ]);
      expect([head, r.lines?.[0].packages?.value, r.lines?.[0].kind?.value]).toEqual([head, 3200, kind]);
    }
  });
  it("a quantity counted in packages is the packages, where no column says them", () => {
    const r = readRows("packing", [
      line(604.5, 7.5, [["Description", 45, 87], ["Quantity", 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
      line(581.7, 9.1, [["Sunflower oil 5 L", 45, 200], ["1,200 CTNS", 250, 292], ["6,000", 302, 328], ["6,480", 343, 369]]),
    ]);
    expect(r.lines?.[0]).toMatchObject({ packages: { value: 1200 }, kind: { value: "CT" } });
  });
  it("the package the description counts its units in, where nothing else names the kind", () => {
    const r = readRows("packing", [
      line(604.5, 7.5, [["Description", 45, 87], ["Packages", 256, 292], ["Net kg", 303, 328], ["Gross kg", 343, 380]]),
      line(581.7, 9.1, [["UHT milk in 1.5 L cartons, 8 per case", 45, 230], ["3,200", 270, 292], ["40,000", 302, 328], ["41,920", 343, 369]]),
    ]);
    expect(r.lines?.[0]).toMatchObject({ packages: { value: 3200 }, kind: { value: "CS", confidence: 0.8 } });
  });
  it("a certificate's count keeps its thousands, however its label names the packages", () => {
    for (const [label, value, n] of [["Packages", "3,200 cases, 40,000 kg net", 3200], ["Number of cases", "1.600", 1600], ["Cartons", "12 000", 12000]] as const) {
      const r = readRows("certificate", [
        line(700, 9.1, [["Certificate no.", 46, 110], ["SFDA-REX-26-80331", 174, 280]]),
        line(680, 9.1, [["Produced", 46, 90], ["2026-08-18", 174, 230]]),
        line(660, 9.1, [[label, 46, 120], [value, 174, 320]]),
      ]);
      expect([label, r.covers?.packages?.value, r.produced?.value]).toEqual([label, n, "2026-08-18"]);
    }
  });
  it("a permit's quantity in kilograms is the weight it covers, not a count of packages", () => {
    const r = readRows("certificate", [
      line(700, 9.1, [["Permit number", 46, 120], ["RSN-PP-26-77318", 174, 280]]),
      line(660, 9.1, [["Quantity", 46, 120], ["27,000 kg", 174, 260]]),
    ]);
    expect([r.covers?.packages, r.covers?.netKg?.value]).toEqual([undefined, 27000]);
    expect(r.covers?.netKg?.confidence).toBeLessThan(0.7);
  });
  it("a scan's figures as an OCR misreads them: an O for a zero, an l for a one", () => {
    expect([amountIn("3,2O0"), amountIn("1O,000 kg"), amountIn("4l,920"), amountIn("10 Oct"), amountIn("2,010")]).toEqual([3200, 10000, 41920, 10, 2010]);
  });
  it("a decimal comma after more figures than a thousands group holds; one group alone, as the document writes its decimals", () => {
    // (a Russian CMR's "10310,840 KG", and a packing list's "162,840": 10 310,84 kg and 162,84 kg, M144's, 2 December)
    expect([amountIn("10310,840 KG"), amountIn("0,500"), amountIn("1,250,000"), amountIn("5.795,10"), amountIn("12345,6")]).toEqual([10310.84, 0.5, 1250000, 5795.1, 12345.6]);
    expect([decimalsIn("Итого 5.795,10"), decimalsIn("Total 24,400.00"), decimalsIn("толщина 0,9 мм"), decimalsIn("BGH-1.6 обогреватель, стенка 0,5 мм"), decimalsIn("BGH-1.6 heater, 0,5 mm"), decimalsIn("162,840")])
      .toEqual([",", ".", ",", ",", undefined, undefined]);
  });
});
