import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A7-06: the business plan names as Sila's own, today, what the product has not built: hosting in Russia and the
// qualified electronic signature (README: "Open: qualified electronic signatures (УКЭП, 63-ФЗ)"; render.yaml: frankfurt).
const root = path.resolve(__dirname, "../../..");
const plan = fs.readFileSync(path.join(root, "brand/deck/build_plan_ru.py"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

describe("A7-06 the plan claims as built only what the product has", () => {
  it("no qualified signature or Russian hosting stated as Sila's while the README holds them open", () => {
    const open = /Open:\*\* qualified electronic signatures/.test(readme);
    expect(open).toBe(true);
    expect(plan).not.toMatch(/Хостинг в России, квалифицированная подпись/);
    expect(plan).not.toMatch(/квалифицированная электронная подпись там, где её требует закон/);
  });
});
