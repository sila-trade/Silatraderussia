import { describe, expect, it } from "vitest";
import { storageEnds } from "@core/engine";
import { closedOn } from "@core/home";

// A1-03. Temporary storage lasts 4 months from the day after the customs office registered the documents the goods were
// placed on storage with (ТК ЕАЭС ст. 101 п. 1); a term in months ends on the corresponding date (ст. 4 п. 5), and one
// whose last day is a day off ends on the next working day (ст. 4 п. 6). storageEnds stops at the calendar date, though
// the working-day calendar it says isn't kept is in home.ts (CALENDAR, closedOn) and declarationDueBy already reads it.

describe("A1-03: the end of temporary storage on a day off", () => {
  it("a DO-1 registered on 4 December 2026 ends storage on Monday 5 April 2027, not Sunday 4 April", () => {
    expect(closedOn("2027-04-04")).toBe(true);
    expect(storageEnds("2026-12-04T10:00:00.000Z").slice(0, 10)).toBe("2027-04-05");
  });
  it("one registered on 8 January 2027 ends on Tuesday 11 May 2027, past the weekend and the 10 May holiday", () => {
    expect(storageEnds("2027-01-08T10:00:00.000Z").slice(0, 10)).toBe("2027-05-11");
  });
});
