import { describe, expect, it } from "vitest";
import { readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// A goods table whose origin cell wraps a country's name over two lines ("Saudi" over "Arabia"), as run D's invoice on
// Test printed it (10 November): the reader read the description on but left the origin empty.

const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });

const table = (second: string) => readRows("invoice", [
  line(700, [["Invoice no.", 46, 90]]), line(689, [["QPI-INV-26-0451", 46, 120]]),
  line(513, [["Description", 45, 87], ["HS code", 171, 201], ["Origin", 246, 268], ["Quantity", 293, 324], ["Unit price", 343, 380], ["Amount", 395, 430], ["Packages", 442, 477], ["Net kg", 489, 513], ["Gross kg", 525, 555]]),
  line(490, [["Polyethylene water storage", 45, 161], ["392510000000", 171, 237], ["Saudi", 246, 270], ["60 pcs", 294, 324], ["420.00", 343, 375], ["25,200.00", 387, 433], ["60 units", 443, 477], ["1,380", 487, 513], ["1,440", 525, 551]]),
  line(479, [["tank, 1,000 litres, vertical", 45, 151], [second, 246, 274]]),
  line(460, [["Polyethylene water storage", 45, 161], ["392510000000", 171, 237], ["China", 246, 270], ["30 pcs", 294, 324], ["780.00", 343, 375], ["23,400.00", 387, 433], ["30 units", 443, 477], ["1,260", 487, 513], ["1,320", 525, 551]]),
]);

describe("a wrapped origin cell", () => {
  it("is read whole, the description run on as before", () => {
    const l = table("Arabia").lines!;
    expect(l[0].origin?.value).toBe("SA");
    expect(l[0].desc?.value).toBe("Polyethylene water storage tank, 1,000 litres, vertical");
    expect(l[1].origin?.value).toBe("CN");
  });
  it("a second line that doesn't complete a country leaves the origin to the sender", () => {
    expect(table("Xyz").lines![0].origin).toBeUndefined();
  });
});

// A certificate of origin whose one block names the exporter and the producer ("Exporter / producer"), as run D's GCC
// certificate printed it: the reader left the producer empty, so the duty-free claim read "the certificate names no producer".
describe("a certificate's exporter and producer in one block", () => {
  const coo = (label: string) => readRows("origin", [
    line(720, [["Certificate no.", 46, 110]]), line(708, [["BCCI-COO-26-88142", 46, 140]]),
    line(650, [[label, 46, 130], ["Consignee", 304, 360]]),
    line(638, [["Qassim Polymer Industries Co.", 46, 170], ["Hawalli Office Furniture Co. W.L.L. w6", 304, 470]]),
  ]).producerName?.value;
  it("is read as the producer, in either order", () => {
    for (const l of ["Exporter / producer", "Producer / exporter", "Exporter and manufacturer", "Producer & exporter", "Producer"]) expect(coo(l), l).toBe("Qassim Polymer Industries Co.");
  });
  it("an exporter's block alone names no producer", () => expect(coo("Exporter")).toBeUndefined());
});
