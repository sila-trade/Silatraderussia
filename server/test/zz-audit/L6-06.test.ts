// Audit 2026-12-07, L6-06: Графа 2: отправитель по транспортному документу
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-06.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sheetRows } from "@core/filing";
import { docOf } from "@core/engine";
import { fresh, file, p1, RU, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);
const rows = (id: string) => Object.fromEntries(sheetRows(world.st, file(id), world.st.orgs.tpartner, RU).map((r) => [r.k, r.v]));

describe("L6-06: box 2 names the shipper of the transport document", () => {
  it("the sea waybill's shipper is a forwarder: box 2 names it", () => {
    const id = p1();
    const tr = docOf(world.st, file(id), "SWB") ?? docOf(world.st, file(id), "BL");
    expect(tr?.shipper).toMatch(/HAITIAN/);
    expect(rows(id)["Отправитель, экспортер (гр. 2)"]).toMatch(/HAITIAN/i);
  });
});
