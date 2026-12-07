// Audit 2026-12-07, L6-02: Графа 44: признак представления документа («/1», «/3»)
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-02.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { box44 } from "@core/filing";
import { fresh, file, p1, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-02: each box 44 line carries the sign of presentation after its code", () => {
  it("a document held on the file reads «код/1 номер ОТ дата»", () => {
    const lines = box44(world.st, file(p1())).map((x) => x.line.ru ?? x.line.en);
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l, "code / sign of presentation").toMatch(/^\d{5}\/[0-3] /);
  });
});
