// Audit 2026-12-07, L2-04: Ставка примечания «с даты вступления в силу Решения ЕЭК» применяется с даты подписания решения, на 10–60 дней раньше
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-04.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { ettRateOn } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// Audit L2 (7 December 2026): amounts worked out by hand from the ЕТТ ЕАЭС, ПП РФ № 2240, the FTA decisions, the
// system of preferences, the anti-dumping decisions, НК РФ ст. 160/164 and ПП РФ № 1637 (ред. № 1638), then compared
// with what Sila gives. EUR = 100, USD = 80 (round rates in the Bank of Russia's form).



describe("L2 defects (each asserts the lawful amount; a failure here is the finding)", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });


  it("L2-04 a note «с даты вступления в силу Решения»: 800С (Решение Совета ЕЭК № 110 of 09.09.2026, in force 01.11.2026) not before it", () => {
    // 6102 30 100 0: base 10 %, но не менее 2,25 EUR/kg; note 800С: 15 %, но не менее 2,25 EUR/kg
    expect(ettRateOn("6102301000", "2026-10-15")?.rate).toBe(10);
    expect(ettRateOn("6102301000", "2026-11-01")?.rate).toBe(15);
  });

});


