// RL-04 repro (red while the defect stands): every check a file shows has its rule line and its law (L1-13's fix).
// road.ts's "carriers" and "parts" checks have neither. Run: cd server && npx vitest run --dir <this folder> RL-04
import { expect, it } from "vitest";
import { checkLaw } from "@core/check-law";

it("the road checks have their law", () => {
  expect(checkLaw("carriers")).toBeDefined();
  expect(checkLaw("parts")).toBeDefined();
});
