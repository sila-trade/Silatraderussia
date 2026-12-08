// Audit 2026-12-07, L1-13: 13 проверок показываются без строки «Правило» и ссылки на норму
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-13.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { CHECK, runChecks } from "@core/engine";
import { CHECK_LAW } from "@core/check-law";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("L1-13: every check Sila runs shows its rule and the norm (or practice) behind it", () => {
  it("the thirteen checks keyed through CHECK.* have a CHECK_LAW entry", () => {
    const named = [CHECK.shutOut, CHECK.post, CHECK.sugar, CHECK.freight, CHECK.deliveryOrder, CHECK.applicant, CHECK.establishment, CHECK.buyer,
      CHECK.insurance, CHECK.contract, CHECK.unk, CHECK.added, CHECK.listed];
    expect(named.filter((k) => !CHECK_LAW[k]).sort()).toEqual([]);
  });

  it("no check the seeded files produce is shown without its rule", () => {
    resetEnv(); setEnv({ fabricate: false, now: () => Date.parse("2026-12-07T09:00:00.000Z") });
    const st = seed("2026-12-07T09:00:00.000Z") as State;
    const keys = new Set(st.shipments.flatMap((s) => runChecks(st, s).map((c) => c.key)));
    expect([...keys].filter((k) => !(CHECK_LAW as Record<string, unknown>)[k]).sort()).toEqual([]);
  });
});
