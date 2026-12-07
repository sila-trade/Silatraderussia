// Audit 2026-12-07, L1-06: Название ПП № 778 в библиотеке неверно: указы № 576 (2020) и № 701 (2024) не продлевали меры, а № 730, 534, 725, 693, 807, 665 пропущены
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-06.test.ts
import { describe, expect, it } from "vitest";
import { INSTRUMENT } from "@core/law";

// Audit L1 (temporary): the library's texts as the citations read them. Each `it` states what the norm and the
// product's own contract expect; a failure is the defect.




describe("L1 library: titles and editions", () => {
  it("L1-778: ПП № 778 is titled with the decrees that actually extended it", () => {
    const t = INSTRUMENT["ru-pp-778-2014"].title.ru ?? "";
    console.log("ПП 778 title:", t);
    // the official list (ПП от 18.11.2026 № 1538, publication.pravo.gov.ru 0001202611200023)
    for (const no of ["№ 293", "№ 730", "№ 534", "№ 725", "№ 693", "№ 807", "№ 665"]) expect(t, no).toContain(no);
    for (const no of ["№ 576", "№ 701"]) expect(t, `${no} extended nothing`).not.toContain(no);
  });


});
