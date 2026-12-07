// Audit 2026-12-07, L5-10: Решения Коллегии ЕЭК о распределении расходов на перевозку не в библиотеке
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-10.test.ts
import { describe, expect, it } from "vitest";
import { INSTRUMENTS } from "@core/law";

describe("L5-10: the Board decisions the customs value rests on are in the library", () => {
  it("Decision No. 83 of 22.05.2018 (the carriage costs to the place of arrival) and No. 11 of 24.01.2023 are held", () => {
    const has = (re: RegExp) => INSTRUMENTS.some((x) => re.test(`${x.id} ${x.title.ru ?? ""}`));
    expect({ "№ 83 (2018)": has(/22\.05\.2018 № 83|board-83-2018|eec-83-2018/), "№ 11 (2023)": has(/24\.01\.2023 № 11|board-11-2023|eec-11-2023/) })
      .toEqual({ "№ 83 (2018)": true, "№ 11 (2023)": true });
  });
});
