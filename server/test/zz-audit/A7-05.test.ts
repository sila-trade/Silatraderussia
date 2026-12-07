import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readWithRules } from "../../src/reader/rules";

// A7-05: a Turkish exporter's invoice as the real broker packs carry it (made in Excel, saved as PDF, its own text in
// it): the number after "NO:", the total after "GENERAL TOTAL :", the weights and packages after "TOTAL NET WEIGHT,
// KGS :", "TOTAL GROSS WEIGHT, KGS :", "TOTAL PACKAGES, PCS :", the goods in a table whose article codes stand on their
// own line above each product. The values here are made up; the layout and the labels are the pack's. Sila's reader
// reads the date, the currency and the Incoterm, and none of the number, the total, the weights, the packages or the
// lines, though each is printed with its label: the sender types them all by hand.
type Put = { x: number; y: number; s: string; size?: number };
async function pdf(puts: Put[]) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([842, 595]);
  for (const x of puts) p.drawText(x.s, { x: x.x, y: 595 - x.y, size: x.size ?? 9, font: f });
  return Buffer.from(await d.save());
}
const INVOICE: Put[] = [
  { x: 360, y: 40, s: "COMMERCIAL INVOICE", size: 14 },
  { x: 360, y: 60, s: "NO: EXP2026000000042" },
  { x: 360, y: 72, s: "DATE: 31.07.2026" },
  { x: 40, y: 100, s: "SELLER :" }, { x: 460, y: 100, s: "BUYER :" },
  { x: 40, y: 114, s: "EXAMPLE MAKINE SANAYI DIS TICARET LIMITED SIRKETI" }, { x: 460, y: 114, s: "LLC \"EXAMPLE IMPORT\"" },
  { x: 40, y: 126, s: "ATATURK MAH. ORNEK SK. NO: 12 USKUDAR/ ISTANBUL" }, { x: 460, y: 126, s: "123456, Russia, Moscow, st. Primernaya" },
  { x: 40, y: 138, s: "TURKIYE" }, { x: 460, y: 138, s: "building 1" },
  { x: 40, y: 150, s: "TIN: 1234567890" }, { x: 460, y: 150, s: "TIN: 7700000000" },
  { x: 300, y: 180, s: "DESCRIPTION" }, { x: 560, y: 180, s: "UNIT PRICE" }, { x: 680, y: 180, s: "TOTAL PRICE" },
  { x: 40, y: 192, s: "No" }, { x: 70, y: 192, s: "ARTICLE" }, { x: 160, y: 192, s: "PRODUCT" }, { x: 460, y: 192, s: "QUANTITY" }, { x: 580, y: 192, s: "RUB" }, { x: 700, y: 192, s: "RUB" },
  { x: 70, y: 206, s: "100000000001" },
  { x: 40, y: 218, s: "1" }, { x: 160, y: 218, s: "Water heater COMFORT 100" }, { x: 460, y: 218, s: "10" }, { x: 490, y: 218, s: "pcs" }, { x: 560, y: 218, s: "1.000,00" }, { x: 680, y: 218, s: "10.000,00" },
  { x: 70, y: 232, s: "100000000002" },
  { x: 40, y: 244, s: "2" }, { x: 160, y: 244, s: "Water heater SMART 200" }, { x: 460, y: 244, s: "5" }, { x: 490, y: 244, s: "pcs" }, { x: 560, y: 244, s: "2.000,00" }, { x: 680, y: 244, s: "10.000,00" },
  { x: 460, y: 270, s: "GENERAL TOTAL :" }, { x: 680, y: 270, s: "20.000,00" },
  { x: 40, y: 300, s: "TOTAL NET WEIGHT, KGS :" }, { x: 200, y: 300, s: "150,50" },
  { x: 40, y: 312, s: "TOTAL GROSS WEIGHT, KGS :" }, { x: 200, y: 312, s: "170,00" },
  { x: 40, y: 324, s: "TOTAL PACKAGES, PCS :" }, { x: 200, y: 324, s: "15,00" },
  { x: 40, y: 336, s: "Delivery terms : FCA - ISTANBUL" },
  { x: 40, y: 348, s: "Payment terms : 100 % prepayment" },
];

describe("A7-05 a Turkish exporter's Excel invoice: values printed with their labels are read", () => {
  it("number, total, weights and packages", async () => {
    const { reading } = await readWithRules("INV" as never, await pdf(INVOICE), undefined);
    const got = Object.fromEntries(Object.entries(reading).map(([k, v]) => [k, (v as { value?: unknown })?.value]));
    console.log(JSON.stringify(got).slice(0, 600));
    expect(got.number).toBe("EXP2026000000042");
    expect(got.total).toBe(20000);
    expect(got.netKg).toBe(150.5);
    expect(got.grossKg).toBe(170);
    expect(got.packages).toBe(15);
  });
});
