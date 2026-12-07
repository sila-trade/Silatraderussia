// Audit 2026-12-07, L5-08: Курс ЦБ выше 100 ₽ за единицу хранится округленным до шести значащих цифр
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L5-08.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates, setRatesByDay } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// L5 audit probes: which day's Bank of Russia rate (ТК ЕАЭС ст. 38 п. 8), ДТС-1 against the value, the УНК threshold.
// Rates are the bank's own tables (cbr.ru XML_daily.asp, read 7 December 2026).
const AT = "2026-12-07T09:00:00.000Z";
const CBR = { "2025-12-31": { USD: 78.2267 }, "2026-01-13": { USD: 78.7913 }, "2026-12-04": { USD: 82.838 }, "2026-12-05": { USD: 83.3782 }, "2026-12-08": { USD: 83.2502 } };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); seed(AT);
  // the server holds each table under its own day (fx.ts storeRates); the latest, fetched Monday after 15:30, is Tuesday's
  setRatesByDay(CBR); setRates({ USD: 83.2502 }, { date: "2026-12-08", source: "Bank of Russia" });
});





describe("L5: the rate as the bank sets it (four decimal places)", () => {
  it("GBP 108.2253, OMR 216.5155 (cbr.ru, 08.12.2026): kept to six significant figures", async () => {
    const { toRub } = await import("@core/tariff");
    setRates({ GBP: 108.2253, OMR: 216.5155 }, { date: "2026-12-08", source: "Bank of Russia" });
    console.log("GBP:", toRub(1, "GBP"), "OMR:", toRub(1, "OMR"), "GBP 500,000:", toRub(500000, "GBP"), "want", 500000 * 108.2253);
    expect(toRub(1, "GBP")).toBe(108.2253);
  });
});
