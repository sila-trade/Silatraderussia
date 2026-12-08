// Audit 2026-12-07, L6-07: PDF декларации: на обложке тот же таможенный орган, что на листе
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-07.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sheetRows } from "@core/filing";
import { fresh, file, pdfOf, RU, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-07: the declaration PDF names the declaring office the sheet names", () => {
  // (decision В-24, corrected 8 December: customs' system assigns the centre at registration, so neither names one before)
  it("Saint Petersburg by sea, not yet registered: the PDF names the office of registration as the sheet does, not the port", async () => {
    const text = await pdfOf("SF-26-0361");
    const sheet = Object.fromEntries(sheetRows(world.st, file("SF-26-0361"), world.st.orgs.tpartner, RU).map((r) => [r.k, r.v]));
    expect(text).not.toMatch(/Таможенный пост Большой порт Санкт-Петербург/);
    expect(text).toContain(String(sheet["Таможенный орган регистрации"]).replace(/\s+/g, " "));
  }, 120_000);
});
