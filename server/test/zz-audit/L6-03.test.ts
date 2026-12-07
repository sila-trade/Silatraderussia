// Audit 2026-12-07, L6-03: Графа 36: коды классификатора льгот («ОООО-ОО»)
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-03.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { itemBoxes } from "@core/item-boxes";
import { fresh, file, p1, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-03: box 36 is the benefits classifier's code, element by element", () => {
  it("goods with no benefit and no excise: «ОООО-ОО»", () => {
    expect(itemBoxes(world.st, file(p1()))[0].box36).toBe("ОООО-ОО");
  });
});
