import { beforeAll, describe, expect, it } from "vitest";
import { tariffQty } from "@core/filing";
import { lineOf } from "@core/tariff";
import type { Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Each declared line carries its quantity in the tariff code's unit (the supplementary quantity): the net weight for a
// code counted in kilograms, the packages for one counted in packages, otherwise the invoiced quantity when the invoice
// counts in that unit. Nothing is guessed when the invoice counts another way.

const line = (hs: string, qty: number, unit: string, more: Partial<Line> = {}): Line => ({
  desc: { en: "x" }, hs, qty, unit, unitPrice: 1, value: qty, netKg: 0, grossKg: 0, packages: 0, origin: "IN", ...more,
});

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("tariffQty", () => {
  it("a code counted in kilograms takes the packing list's net weight, then the invoice's", () => {
    expect(tariffQty(line("1006302100", 1000, "bag", { netKg: 25000 }), line("1006302100", 1000, "bag", { netKg: 24900 }))).toMatchObject({ qty: 24900, unit: { en: "kg" } });
    expect(tariffQty(line("1006302100", 1000, "bag", { netKg: 25000 }))).toMatchObject({ qty: 25000 });
    expect(tariffQty(line("1006302100", 25, "t"))).toMatchObject({ qty: 25000 });
    expect(tariffQty(line("1006302100", 1000, "bag"))).toBeUndefined();
  });
  it("a code counted in units takes the invoiced count only when the invoice counts pieces", () => {
    expect(tariffQty(line("0101210000", 12, "pcs"))).toMatchObject({ qty: 12, unit: { en: "unit" } });
    expect(tariffQty(line("0101210000", 12, "ctn"))).toBeUndefined();
    // live animals by the head
    expect(tariffQty(line("0104103000", 4200, "head"))).toMatchObject({ qty: 4200, unit: { en: "unit" } });
  });
  it("litres and thousands of pieces", () => {
    expect(tariffQty(line("2201101100", 500, "Ltr."))).toMatchObject({ qty: 500, unit: { en: "litre" } });
    expect(tariffQty(line("6904100000", 20000, "pcs"))).toMatchObject({ qty: 20, unit: { en: "1,000 pieces" } });
  });
  it("the ЕТТ's «1000 л» and «кг NaOH», as the chapters print them (L2-05)", () => {
    expect(lineOf("2710124110")?.unit).toMatchObject({ en: "1,000 litres", ru: "1000 л" });
    expect(lineOf("2815120000")?.unit.ru).toBe("кг NaOH");
    expect(tariffQty(line("2710124110", 5000, "Ltr."))).toMatchObject({ qty: 5, unit: { en: "1,000 litres" } });
  });
  it("a code not in the tariff gives nothing", () => {
    expect(tariffQty(line("9999999999", 5, "pcs"))).toBeUndefined();
  });
});
