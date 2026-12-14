// FD re-check of A7-01 (not part of any suite): a Russian surname written in Latin, as a foreign party's papers write
// it, against a Cyrillic entry one vowel away on Rosfinmonitoring's list.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD A7-01-latin
import { describe, expect, it } from "vitest";
import { Index, nameMatch, words } from "../../../../../../server/src/screening/match";

describe("A7-01 across scripts", () => {
  it("Kotov (Latin) against КИТОВ БОРИС ПЕТРОВИЧ (Cyrillic): one letter apart, as A7-01's Котов — Китов", () => {
    const m = nameMatch("person", words("Boris Kotov"), words("КИТОВ БОРИС ПЕТРОВИЧ"));
    const ix = new Index([{ list: "rfm", entries: [{ kind: "person", ref: "RFM-1", names: ["КИТОВ БОРИС ПЕТРОВИЧ"], programs: ["national"], countries: [] } as never] }]);
    const hits = ix.screen({ kind: "person", name: "Boris Kotov" });
    // before the fix: a match, the surname graded "spelling"; once fixed at the rule (howSame), none, as in Cyrillic
    expect({ match: !!m, hits: hits.length, how: m?.words.map((w) => w.how) }).toEqual({ match: false, hits: 0, how: undefined });
  });
});
