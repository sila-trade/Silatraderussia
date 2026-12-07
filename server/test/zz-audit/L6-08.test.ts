// Audit 2026-12-07, L6-08: Графа 54: номер реестра не выводится как документ полномочий
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L6-08.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sheetRows } from "@core/filing";
import { fresh, file, RU, setup, world } from "./l6-file";

beforeAll(setup);
beforeEach(fresh);

describe("L6-08: box 54 never gives the register entry as the signer's authority", () => {
  it("the head of the brokerage signs: no «Доверенность или запись в реестре» row holding the register number", () => {
    const st = world.st, s = file("SF-26-0361");
    st.people["p-orlov"].licence = st.orgs.tpartner.ids.brokerLicence;
    const b54 = sheetRows(st, s, st.orgs.tpartner, RU).filter((r) => /гр\. 54/.test(r.k));
    const authority = b54.find((r) => /Доверенность/.test(r.k));
    expect(authority?.v ?? "", "the customs representatives' register number shown as the person's authority").not.toContain(st.orgs.tpartner.ids.brokerLicence!);
  });
});
