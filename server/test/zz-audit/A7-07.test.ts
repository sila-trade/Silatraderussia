import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A7-07: the plan says a mandatory, fee-bearing pre-check of every import through Sila "may be introduced by a
// Government decision", citing as its precedents federal laws (140-ФЗ, 101-ФЗ) and marking, which rests on a law.
const plan = fs.readFileSync(path.resolve(__dirname, "../../../brand/deck/build_plan_ru.py"), "utf8");

describe("A7-07 the plan's legal route for the mandatory pre-check", () => {
  it("is not a Government decision alone", () => {
    expect(plan).not.toMatch(/может быть введ[её]н решением Правительства/);
  });
});
