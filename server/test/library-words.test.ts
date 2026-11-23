import { describe, expect, it } from "vitest";
import { eblActWords, linkUpWords, stepsStampedWords, stepsWords } from "@core/chain-words";
import { changedItsWords, unmatchedWords } from "@core/screening-words";
import { changeDecidedWords, linesChangedWords, readEveryWords, readFoundWords } from "@core/watch-words";
import { fmtDate } from "../../web/src/lib/format";

// What the rules library, a file's record and a supplier's verification say, from the rules core (watch-words.ts,
// chain-words.ts, screening-words.ts): how often the watcher reads and what it found, the record's steps and anchors,
// an eBL's act on the chain, and a supplier's change.

describe("the rules library's and the record's words", () => {
  it("say how often the watcher reads and what a read found", () => {
    expect(readEveryWords(24).en).toBe("Read every day");
    expect(readEveryWords(168).en).toBe("Read every week");
    expect(readEveryWords(72).en).toBe("Read every 3 days");
    expect(readEveryWords(6)).toEqual({ en: "Read every 6 hours", ar: "تُقرأ كل 6 ساعات" });
    expect(readFoundWords(0, 0).en).toBe("Nothing changed");
    expect(readFoundWords(2, 1).en).toBe("2 changed · 1 couldn't be read");
    expect(linesChangedWords(1).en).toBe("1 line changed");
    expect(changeDecidedWords("measure", "Imports suspended").en).toBe("ban recorded: Imports suspended");
    expect(changeDecidedWords("rules", undefined, ["R12", "R14"]).en).toBe("rules R12, R14");
  });

  it("say the record's steps and anchors, and an eBL's act on the chain", () => {
    expect(stepsWords(1).en).toBe("1 step");
    expect(stepsStampedWords(5, 3, 2).en).toBe("5 steps · 3 time-stamped · 2 waiting");
    expect(stepsStampedWords(5, 5, 0).en).toBe("5 steps · 5 time-stamped");
    expect(linkUpWords(9, 7, 2).en).toBe("9 recorded events link up, and 7 of them are anchored on the public chain, 2 waiting for the next anchor.");
    expect(eblActWords("MAEU1", { en: "Transfer of possession", ar: "نقل الحيازة" }, "Baltic Trade Bank").en).toBe("eBL MAEU1: Transfer of possession to Baltic Trade Bank");
    expect(eblActWords(undefined, { en: "Issued", ar: "صدر" }).ar).toBe("سند الشحن الإلكتروني: صدر");
  });

  it("say what a verified supplier changed, from where, and whether Sila checks it", () => {
    const at = "2026-11-01T09:00:00Z";
    expect(changedItsWords({ en: "bank account", ar: "الحساب البنكي" }, at, true, true).en).toBe(`Changed its bank account on ${fmtDate(at, "en")} from its request link. Sila is checking the new details.`);
    expect(changedItsWords({ en: "signatory", ar: "المفوض" }, at, false, false).en).toBe(`Changed its signatory on ${fmtDate(at, "en")} in its workspace.`);
    expect(unmatchedWords(["Trading"], ["LLC"]).en).toBe("Trading (ours) · LLC (listed)");
  });
});
