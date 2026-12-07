// Audit 2026-12-07, L1-14: В библиотеке нет Указания Банка России № 6819-У
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-14.test.ts
import { describe, expect, it } from "vitest";
import { INSTRUMENTS } from "@core/law";

describe("L1-14: the library holds Directive No. 6819-У, which wrote п. 4.3 into Instruction 181-И", () => {
  it("an instrument of the Bank of Russia numbered 6819-У is in the library", () => {
    const hit = INSTRUMENTS.filter((x) => /6819/.test(x.id) || /6819-У/.test(x.title.ru ?? ""));
    expect(hit.map((x) => x.id)).not.toEqual([]);
  });
});
