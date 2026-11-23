import { describe, expect, it } from "vitest";
import { customsFee, importVat, IMPORT_VAT_RATE } from "@core/payments";

// The customs payments besides the duty: import VAT at 22 % (НК РФ ст. 164 п. 3, 425-ФЗ) on the value with the duty, and
// the customs fee by the declaration's customs value (ПП РФ от 28.11.2024 № 1637, п. 1, from 1 January 2026), each at its
// scale's edges.

describe("the customs fee, by the declaration's customs value in roubles", () => {
  it("at each step of the scale, the edge in the lower step", () => {
    expect([1, 200_000, 200_000.01, 450_000, 450_000.01, 1_200_000, 1_200_000.01, 2_700_000, 4_200_000, 5_500_000, 5_500_000.01, 10_000_000, 10_000_000.01].map(customsFee))
      .toEqual([1_231, 1_231, 2_462, 2_462, 4_924, 4_924, 13_541, 13_541, 18_465, 21_344, 49_240, 49_240, 73_860]);
  });
});

describe("import VAT", () => {
  it("is 22 % of the customs value with the duty, to the kopeck", () => {
    expect(IMPORT_VAT_RATE).toBe(0.22);
    expect(importVat(800_000, 80_000)).toBe(193_600);
    expect(importVat(1000.5, 0)).toBe(220.11);
  });
});
