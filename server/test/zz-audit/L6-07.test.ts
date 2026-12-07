// Audit 2026-12-07, L6-07: PDF декларации: на обложке тот же таможенный орган, что на листе
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-07.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { declaringOffice } from "@core/catalog";
import { fresh, pdfOf, setup } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-07: the declaration PDF names the declaring office the sheet names", () => {
  it("Saint Petersburg by sea: the PDF's «Таможенный пост» is the ЦЭД with its code, not the port", async () => {
    const text = await pdfOf("SF-26-0361");
    expect(text).not.toMatch(/Таможенный пост Большой порт Санкт-Петербург/);
    expect(text).toContain(declaringOffice("spb")!.code);
  }, 120_000);
});
