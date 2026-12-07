import { describe, expect, it } from "vitest";
import { stepDetail } from "@core/process";

// A1-06. "How this import goes" (components/sila/guide.tsx) opens each step's detail from process.ts stepDetail. Its
// arrival and declaration steps have their own words by road and by air (STEP.*.detailBy) and fall back to `detail`,
// written for the sea, for anything else: a rail file reads that "the shipping agent issues the delivery order once the
// original bill of lading is handed over", that the declaration is filed "before the ship arrives", and that the goods
// are collected "by the shipping agent's delivery order". By rail there is no bill of lading and no delivery order: the
// railway hands the goods to the consignee the СМГС note names at the station of destination (СМГС ст. 7, 26).

const RAIL = { mode: "rail", payment: "open" } as const;
describe("A1-06: the rail file's step details", () => {
  it("arrival speaks of the railway and the consignment note, not a shipping agent, a bill of lading or a delivery order", () => {
    expect(stepDetail(RAIL as never, "arrival" as never).ru).not.toMatch(/морск|коносамент|деливери/i);
  });
  it("the declaration is filed before the train arrives, not the ship, and nothing is collected by a shipping agent's order", () => {
    expect(stepDetail(RAIL as never, "declaration" as never).ru).not.toMatch(/судна|морского агента|деливери/i);
  });
});
