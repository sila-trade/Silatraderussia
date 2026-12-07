// Audit 2026-12-07, L6-01: Графа 44: коды видов документов по действующему классификатору
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-01.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { box44Code } from "@core/filing";
import { fresh, file, p1, setup } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-01: box 44 gives each document the code the classifier in force sets", () => {
  it("packing list 04131, veterinary certificate 01201, import permit 01202, phytosanitary certificate 01207, insurance policy 04113", () => {
    const s = file(p1());
    const codeOf = (type: string) => box44Code(s, { id: "x", type } as never);
    expect({ PL: codeOf("PL"), VET: codeOf("VET"), IMPPERMIT: codeOf("IMPPERMIT"), PHYTO: codeOf("PHYTO"), INSPOL: codeOf("INSPOL") })
      .toEqual({ PL: "04131", VET: "01201", IMPPERMIT: "01202", PHYTO: "01207", INSPOL: "04113" });
  });
});
