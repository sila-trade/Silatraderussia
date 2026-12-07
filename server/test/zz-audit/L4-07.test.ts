// Audit 2026-12-07, L4-07: Лекарственные средства: не сказано, кто вправе их ввозить (61-ФЗ ст. 48 — производители, организации оптовой торговли и др.)
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-07.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// Audit L4 (temporary): each test states what the law asks; a failing test proves the defect.
const AT = "2026-12-07T09:00:00.000Z";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); seed(AT); });





describe("L4-06/07 medicines for human use", () => {
  it("some requirement says who may import medicines (61-ФЗ ст. 48)", () => {
    expect(REQUIREMENTS.some((r) => r.cite.some((c) => JSON.stringify(c).includes("ru-fz-61-2010") && JSON.stringify(c).includes("\"48\"")))).toBe(true);
  });
});

