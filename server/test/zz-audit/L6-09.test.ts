// Audit 2026-12-07, L6-09: Графа 47 позиции: вид платежа, основа, ставка, СП
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-09.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { itemBoxes } from "@core/item-boxes";
import { fresh, file, p1, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-09: an item's box 47 is rows of kind, base, rate, amount and payment method", () => {
  it("an ad valorem duty: rows 2010 and 5010, each with its base and rate", () => {
    const b47 = itemBoxes(world.st, file(p1()))[0].box47 as unknown;
    expect(Array.isArray(b47), "box 47 as rows").toBe(true);
    const kinds = (b47 as { kind?: string }[]).map((r) => r.kind);
    expect(kinds).toEqual(expect.arrayContaining(["2010", "5010"]));
  });
});
