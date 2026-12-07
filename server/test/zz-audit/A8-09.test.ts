import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A8-09 (regression of QA PP-12): the plan's competition slide says no system unites a deal's parties and the state, and
// never names the state's «Одно окно» in foreign trade (operator: the Russian Export Center). 4287fca0 added it; the
// rollback 8859a864 («бизнес часть не обсуждаем») restored the earlier slide.
describe("A8-09: the plan's competition slide names the state's single window", () => {
  it("names «Одно окно» and doesn't claim that no system unites the parties and the state", () => {
    const src = readFileSync(new URL("../../../brand/deck/build_plan_ru.py", import.meta.url), "utf8");
    expect(src).toMatch(/«Одно окно»/);
    expect(src).not.toMatch(/Ни одна система не объединяет участников сделки и государство/);
  });
});
