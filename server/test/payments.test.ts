import { describe, expect, it } from "vitest";
import { customsFee, importVat, IMPORT_VAT_RATE } from "@core/payments";

// The customs payments besides the duty: import VAT at 22 % (НК РФ ст. 164 п. 3, 425-ФЗ) on the value with the duty, and
// the customs fee by the declaration's customs value (ПП РФ от 26.03.2020 № 342, п. 1), each at its scale's edges.

describe("the customs fee, by the declaration's customs value in roubles", () => {
  it("at each step of the scale, the edge in the lower step", () => {
    expect([1, 200_000, 200_000.01, 450_000, 1_200_000, 2_700_000, 4_200_000, 5_500_000, 7_000_000, 8_000_000, 9_000_000, 10_000_000, 10_000_000.01].map(customsFee))
      .toEqual([775, 775, 1_550, 1_550, 3_100, 8_530, 12_000, 15_500, 20_000, 23_000, 25_000, 27_000, 30_000]);
  });
});

describe("import VAT", () => {
  it("is 22 % of the customs value with the duty, to the kopeck", () => {
    expect(IMPORT_VAT_RATE).toBe(0.22);
    expect(importVat(800_000, 80_000)).toBe(193_600);
    expect(importVat(1000.5, 0)).toBe(220.11);
  });
});
