// Audit 2026-12-07, L6-05: Графа 30: таможенный орган по месту нахождения товаров, а не ЦЭД
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-05.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sheetRows } from "@core/filing";
import { declaringOffice } from "@core/catalog";
import { fresh, file, p1, RU, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);
const rows = (id: string) => Object.fromEntries(sheetRows(world.st, file(id), world.st.orgs.tpartner, RU).map((r) => [r.k, r.v]));

describe("L6-05: box 30 names the customs office of the region the goods are in", () => {
  it("goods in Saint Petersburg's port: not the electronic declaration centre 10228020", () => {
    const r = rows(p1());
    expect(r["Местонахождение товаров (гр. 30)"]).toBeDefined();
    expect(r["Местонахождение товаров (гр. 30)"], "the ЦЭД is not where the goods are").not.toContain(declaringOffice("spb")!.code);
  });
});
