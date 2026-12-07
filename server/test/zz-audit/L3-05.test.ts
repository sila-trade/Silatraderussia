// Audit 2026-12-07, L3-05: Прямая поставка по преференциям ссылается на отменённую редакцию Правил происхождения
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L3-05.test.ts
import { describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";

describe("L3-05: direct consignment for the tariff preferences cites the Rules of origin in force (as amended by Decision No. 49 of 14.05.2024)", () => {
  it("O-DIRECT names the points of the wording in force, not paras 22, 24, 26, 28 of 2018", () => {
    const r = RULES.find((x) => x.id === "O-DIRECT")!;
    expect(r.source.ru).not.toMatch(/пп\. 22, 24, 26, 28/);
    expect(r.source.ru).toMatch(/№ 49/);
  });
});
