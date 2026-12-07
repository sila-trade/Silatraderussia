// Audit 2026-12-07, L2-05: Дополнительные единицы ЕТТ «1000 л» и «кг NaOH» потеряны при сборке тарифа
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-05.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { lineOf } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// Audit L2 (7 December 2026): amounts worked out by hand from the ЕТТ ЕАЭС, ПП РФ № 2240, the FTA decisions, the
// system of preferences, the anti-dumping decisions, НК РФ ст. 160/164 and ПП РФ № 1637 (ред. № 1638), then compared
// with what Sila gives. EUR = 100, USD = 80 (round rates in the Bank of Russia's form).



describe("L2 defects (each asserts the lawful amount; a failure here is the finding)", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });



  it("L2-05 the ЕТТ's supplementary units «1000 л» and «кг NaOH»", () => {
    expect(lineOf("2710124110")?.unit.ru).toBe("1000 л");
    expect(lineOf("2815120000")?.unit.ru).toBe("кг NaOH");
  });
});


