import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { canUndoReview } from "@core/policy";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv } from "../src/core/env";

// The officer who marked a file reviewed before arrival takes the mark back the same day (the owner, 1 November: a
// slip shouldn't stay on the record); a colleague doesn't, nor anyone the next day. The history keeps both.

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0416";
const officer = { org: "fts", person: "p-vasiliev" }, head = { org: "fts", person: "p-petrov" };
let st: State;
let clock = Date.parse(AT);
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };
const file = () => st.shipments.find((s) => s.id === FILE)!;

beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); clock = Date.parse(AT); setEnv({ fabricate: false, now: () => clock }); st = seed(AT); });

describe("taking back a review mark", () => {
  it("the officer who marked it, the same day: the file is to review again", () => {
    COMMANDS.markReviewed(st, officer, FILE);
    expect(canUndoReview(file(), head)).toBe(false);
    expect(refusal(() => COMMANDS.undoReview(st, head, FILE))).toBe("not_yours");
    expect(canUndoReview(file(), officer)).toBe(true);
    COMMANDS.undoReview(st, officer, FILE);
    expect(file().customs.reviewed).toBeUndefined();
    expect(file().events.slice(-2).map((e) => e.action.en)).toEqual(["Reviewed by customs before arrival", "Customs took back its review mark"]);
  });

  it("not the next day in Russia", () => {
    COMMANDS.markReviewed(st, officer, FILE);
    clock += 24 * 3600_000;
    expect(refusal(() => COMMANDS.undoReview(st, officer, FILE))).toBe("not_yours");
    expect(file().customs.reviewed?.by).toBe("p-vasiliev");
  });
});
