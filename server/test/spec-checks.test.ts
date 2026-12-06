import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { plainError } from "@core/engine";
import type { Check } from "@core/types";
import { CHECKS } from "./spec/checks";

// The document checks' spec (spec/checks.ts, FINISH-PLAN stage 1) against the app: whether a failed check holds the
// authorised signatory's approval or only flags it (the owner's decision of 18 October), and that every card is a check
// the engine runs. `required` is the missing-document rule (procedure.ts), not a check of its own.

const ENGINE = readFileSync(new URL("../../web/src/lib/sila/engine.ts", import.meta.url), "utf8");
const failed = (key: string, docs: string[] = ["DOC-1"]): Check => ({ key, label: { en: key }, state: "fail", detail: { en: "" }, docs });

describe("each check holds or flags as its card says", () => {
  for (const c of CHECKS.filter((x) => x.key !== "required")) {
    it(`${c.key}: ${c.fails}`, () => {
      expect(ENGINE.includes(`"${c.key}"`)).toBe(true);
      expect(plainError(failed(c.key))).toBe(c.fails === "holds");
    });
  }
  // a bar on the goods (a barred origin, prohibited goods, a body's ban) is said, never held (the owner, 6 December)
  it("a bar on the goods never holds", () => {
    for (const key of ["origin", "hs", "measures"]) expect(plainError({ ...failed(key, []), bars: { en: "" } })).toBe(false);
  });
});
