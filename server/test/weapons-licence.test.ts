import { beforeAll, describe, expect, it } from "vitest";
import { itemFor, permitsFor } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { lineOf, tariffLines } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Weapons and ammunition come in only under the Minister of Interior's licence (Decree-Law 13/1991, Art. 16): the goods
// search names it beside the duty, and the file asks for it by that name (the owner, 2 November: D49).

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); });

describe("weapons, under the Minister of Interior's licence", () => {
  it("the goods search names the licence beside the duty, while the agencies aren't on Sila", () => {
    const pistols = lineOf("930200000001")!;
    expect(permitsFor(pistols).map((x) => x.en)).toEqual(["Ministry of Interior (MOI) licence before shipping"]);
    expect(permitsFor(pistols).map((x) => x.ar)).toEqual(["ترخيص وزارة الداخلية قبل الشحن"]);
    // goods no body licenses: nothing named
    expect(permitsFor(lineOf("940542000000")!)).toEqual([]);
  });

  it("the file asks for the import licence, by the name the law gives it", () => {
    const st = seed("2026-10-01T09:00:00.000Z");
    const s = structuredClone(st.shipments[0]);
    s.lines = [{ ...s.lines[0], hs: "930200000001" }];
    const r = st.rules.find((x) => x.id === "G-AGENCY")!;
    const it = itemFor(r, s, tariffLines(s.lines));
    expect(it.label.en).toMatch(/^Import licence from the Ministry of Interior/);
    expect(it.label.ar).toMatch(/^ترخيص استيراد من وزارة الداخلية/);
  });
});
