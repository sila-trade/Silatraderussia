// Audit 2026-12-07, L6-04: Ставка по ЗСТ в графе 47 и в НДС позиции при неподтверждённом происхождении
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-04.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { itemBoxes } from "@core/item-boxes";
import { fresh, file, p1, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-04: an item's agreement rate waits for the proof of origin", () => {
  it("the Vietnamese item of a Chinese file, no certificate held: duty at the ЕТТ rate, and the certificate asked", () => {
    const s = file(p1());
    const ib = itemBoxes(world.st, s);
    expect(ib[1].box47.duty, "duty 0 at the agreement's rate with no certificate").toBeGreaterThan(0);
    expect(s.checklist.some((i) => i.type === "COO"), "the agreement's certificate (EAV) asked for the Vietnamese lines").toBe(true);
  });
});
