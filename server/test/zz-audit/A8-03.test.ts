import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A8-03 (regression of QA PP-14): the business plan compares Sila's 3 000 ₽ a shipment with CargoX's share of one
// (31–35 $ at 83,21 ₽/$ = 2 580–2 912 ₽). Slide 24 was corrected to «сопоставима»; slide 27 still says «равны».
describe("A8-03: the plan's price comparison with CargoX says the same on every slide", () => {
  it("never calls 3 000 ₽ equal to CargoX's share", () => {
    const src = readFileSync(new URL("../../../brand/deck/build_plan_ru.py", import.meta.url), "utf8");
    expect(src).toMatch(/сопоставима с долей CargoX/);
    expect(src).not.toMatch(/3 000 ₽ равны доле CargoX/);
  });
});
