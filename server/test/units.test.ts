import { beforeAll, describe, expect, it } from "vitest";
import { loadTariffFile, tariffPath } from "../src/core/env";
import { tariffQty } from "@core/filing";
import type { Line } from "@core/types";

// A quantity in a weight unit is a weight, however the document writes the unit: hosted run M1 (12 November) had steel
// pipes invoiced in "TNE" (UN/ECE Rec. 20): the declaration's quantity reads the line as 64,000 kg.

beforeAll(() => loadTariffFile(tariffPath()));

const line = (qty: number, unit: string, more: Partial<Line> = {}) => ({ desc: "Welded steel pipes", hs: "7306301100", qty, unit, unitPrice: 1350, value: qty * 1350, origin: "TR", ...more }) as Line;

describe("a quantity in a weight unit", () => {
  it("counts as kilos for the declaration's quantity, in every way a document writes the unit", () => {
    expect(tariffQty(line(64, "tne"))?.qty).toBe(64000);
    expect(tariffQty(line(64, "KGM"))?.qty).toBe(64);
  });
});
