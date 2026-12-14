// RL-08 repro (red while the defect stands): a unit read as a UN/ECE Rec. 20 code is written in Russian.
// Run: cd server && npx vitest run --dir <this folder> RL-08
import { expect, it } from "vitest";
import { unitIn } from "../../../../../../web/src/lib/i18n";

it("PCE, KGM, SET, MTR read in Russian", () => {
  for (const u of ["PCE", "KGM", "SET", "MTR"]) expect(unitIn(u, "ru"), u).not.toBe(u);
});
