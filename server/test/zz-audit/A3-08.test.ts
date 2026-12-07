import { describe, expect, it } from "vitest";
import { dateIn } from "../../src/reader/rules";

// A3-08: dates as Chinese suppliers, English-language documents and Russian ones commonly print them are not read at all
// (the field is left blank for the sender to type): "2026年12月5日", "5th December 2026", "December 5th, 2026",
// "5 дек. 2026", "05-DEC-26".
describe("A3-08: dates in the forms the documents print", () => {
  it("(as a Russian dotted date already reads)", () => expect(dateIn("05.12.2026")?.s).toBe("2026-12-05"));
  it.each([["2026年12月5日"], ["5th December 2026"], ["December 5th, 2026"], ["5 дек. 2026"], ["05-DEC-26"]])("%s reads as 5 December 2026", (s) => {
    expect(dateIn(s)?.s ?? null).toBe("2026-12-05");
  });
});
