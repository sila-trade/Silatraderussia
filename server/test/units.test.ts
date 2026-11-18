import { beforeAll, describe, expect, it } from "vitest";
import { loadTariffFile, tariffPath } from "../src/core/env";
import { lineKg } from "@core/valuation";
import { tariffQty } from "@core/filing";
import type { Line } from "@core/types";

// A quantity in a weight unit is a weight, however the document writes the unit: hosted run M1 (12 November) had steel
// pipes invoiced in "TNE" (UN/ECE Rec. 20), and customs' price comparison read "No net weight on the invoice or packing
// list line" while the declaration's quantity read the same line as 64,000 kg. One reading now serves both.

beforeAll(() => loadTariffFile(tariffPath()));

const line = (qty: number, unit: string, more: Partial<Line> = {}) => ({ desc: "Welded steel pipes", hs: "730630000002", qty, unit, unitPrice: 1350, value: qty * 1350, origin: "TR", ...more }) as Line;

describe("a quantity in a weight unit", () => {
  it("counts as kilos for the price comparison, in every way a document writes the unit", () => {
    for (const u of ["tne", "TNE", "t", "MT", "tonnes", "metric tons"]) expect(lineKg(line(64, u))).toBe(64000);
    for (const u of ["kg", "KGM", "kgs", "kilograms"]) expect(lineKg(line(640, u))).toBe(640);
    expect(lineKg(line(64, "pcs"))).toBe(0);
    // (the document's own net weight comes first)
    expect(lineKg(line(64, "tne", { netKg: 63500 }))).toBe(63500);
  });

  it("and the same for the declaration's quantity in kilos", () => {
    expect(tariffQty(line(64, "tne"))?.qty).toBe(64000);
    expect(tariffQty(line(64, "KGM"))?.qty).toBe(64);
  });
});
