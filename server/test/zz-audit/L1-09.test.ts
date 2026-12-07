// Audit 2026-12-07, L1-09: Семь требований помечены basis «text», хотя библиотека не держит текст ни одного из актов, на которые они ссылаются
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-09.test.ts
import { describe, expect, it } from "vitest";
import { INSTRUMENT } from "@core/law";
import { REQUIREMENTS } from "@core/regulation";

// Audit L1 (temporary): the library's texts as the citations read them. Each `it` states what the norm and the
// product's own contract expect; a failure is the defect.




describe("L1 library: titles and editions", () => {


  it("L1-BASIS: a requirement marked basis 'text' cites at least one act whose text the library holds", () => {
    const bad = REQUIREMENTS.filter((r) => r.basis === "text" && r.cite.length && r.cite.every((c) => INSTRUMENT[c.law]?.text === "reference"))
      .map((r) => `${r.id}: ${r.cite.map((c) => c.law).join(",")}`);
    console.log("basis text on reference-only acts:", bad);
    expect(bad).toEqual([]);
  });
});
