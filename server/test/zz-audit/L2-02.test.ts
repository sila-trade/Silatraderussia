// Audit 2026-12-07, L2-02: Примечание 32С к ЕТТ не прочитано: сиденья для промышленной сборки (9401 20 000 1) считаются по 5 % вместо 10 % плюс 0,17 евро/кг
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-02.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { dutyLine, ettRateOn, setRates } from "@core/tariff";
import type { Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// Audit L2 (7 December 2026): amounts worked out by hand from the ЕТТ ЕАЭС, ПП РФ № 2240, the FTA decisions, the
// system of preferences, the anti-dumping decisions, НК РФ ст. 160/164 and ПП РФ № 1637 (ред. № 1638), then compared
// with what Sila gives. EUR = 100, USD = 80 (round rates in the Bank of Russia's form).

const line = (hs: string, over: Partial<Line> = {}): Line => ({ desc: { en: "goods" }, hs, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 500, grossKg: 520, packages: 10, origin: "CN", ...over });
const RUB = { currency: "RUB" };
const on = (day: string) => ({ names: [] as string[], day });


describe("L2 defects (each asserts the lawful amount; a failure here is the finding)", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

  it("L2-02 note 32С: 9401 20 000 1 imported into Russia pays 10 % plus 0,17 EUR/kg = 64 000 ₽ on 300 000 ₽, 2000 kg", () => {
    setRates({ EUR: 100, USD: 80 }, { date: "2026-12-07", source: "Bank of Russia" });
    expect(ettRateOn("9401200001", "2026-12-07")).toMatchObject({ rate: 10, note: "плюс 0,17 евро за 1 кг" });
    expect(dutyLine(line("9401200001", { value: 300_000, netKg: 2000 }), RUB, false, on("2026-12-07")).rub).toBe(64_000);
  });


});


