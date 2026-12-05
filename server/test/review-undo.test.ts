import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { canUndoReview } from "@core/policy";
import { reviewRecordWords } from "@core/customs-words";
import { progress } from "@core/engine";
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

  it("a record, not a bare mark: its number, the documents and checks it covered, customs' questions still open (PP-01)", () => {
    file().checklist.find((i) => i.state === "checked")!.state = "needs_correction";
    COMMANDS.askQuestion(st, officer, FILE, { en: "Which plant made the tiles?", ru: "Какой завод изготовил плитку?" });
    COMMANDS.markReviewed(st, officer, FILE);
    const r = file().customs.reviewed!;
    expect(r.no).toMatch(/^REV-26-0416-[0-9A-F]{6}$/);
    expect(r.docs!.length).toBeGreaterThan(0);
    expect(r.docs!.every((id) => file().docs.includes(id))).toBe(true);
    expect(r.checks).toBeGreaterThan(0);
    expect(r.remarks).toBe(1);
    // the scope counts the documents the line "N of M" counts: those in and checked, none sent back for correction
    expect(r.docs!.length).toBe(progress(file()).done);
    // what it is, for whoever reads it: never the release, customs' own decision (PP-11)
    const w = reviewRecordWords(file())!;
    expect(w.result.ru).toBe("Открыт 1 вопрос таможни");
    expect(w.note.ru).toMatch(/О выпуске таможня решает в своей системе/);
  });

  it("not the next day in Russia", () => {
    COMMANDS.markReviewed(st, officer, FILE);
    clock += 24 * 3600_000;
    expect(refusal(() => COMMANDS.undoReview(st, officer, FILE))).toBe("not_yours");
    expect(file().customs.reviewed?.by).toBe("p-vasiliev");
  });
});
