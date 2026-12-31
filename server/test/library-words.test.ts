import { describe, expect, it } from "vitest";
import { eblActWords, linkUpWords, stepsStampedWords, stepsWords, unchangedWords } from "@core/chain-words";
import { changedItsWords, unmatchedWords } from "@core/screening-words";
import { changeDecidedWords, linesChangedWords, readEveryWords, readFoundWords, sourcesSummaryWords } from "@core/watch-words";
import { fmtDate } from "../../web/src/lib/format";

// What the rules library, a file's record and a supplier's verification say, from the rules core (watch-words.ts,
// chain-words.ts, screening-words.ts): how often the watcher reads and what it found, the record's steps and anchors,
// an eBL's act on the chain, and a supplier's change.

describe("the rules library's and the record's words", () => {
  it("say how often the watcher reads and what a read found", () => {
    expect(readEveryWords(24).en).toBe("Read every day");
    expect(readEveryWords(168).en).toBe("Read every week");
    expect(readEveryWords(72).en).toBe("Read every 3 days");
    expect(readEveryWords(6)).toEqual({ en: "Read every 6 hours" });
    expect(readFoundWords(0, 0).en).toBe("Nothing changed");
    expect(readFoundWords(2, 1).en).toBe("2 changed · 1 couldn't be read");
    expect(linesChangedWords(1).en).toBe("1 line changed");
    expect(changeDecidedWords("measure", "Imports suspended").en).toBe("ban recorded: Imports suspended");
    expect(changeDecidedWords("rules", undefined, ["R12", "R14"]).en).toBe("rules R12, R14");
    // (the sources in one line, the list on demand: the owner, c13)
    const at = "2026-11-01T09:00:00Z";
    expect(sourcesSummaryWords(12, at, 1).en).toBe(`12 sources, last read ${fmtDate(at, "en")}; read errors: 1`);
    expect(sourcesSummaryWords(12, undefined, 0).en).toBe("12 sources, not read yet");
  });

  it("say the record's steps and anchors, and an eBL's act on the chain", () => {
    expect(stepsWords(1).en).toBe("1 step");
    // (the check in the browser in one line with its day, no word of the chain: the owner, c28)
    expect(unchangedWords("2026-11-01T09:00:00Z").en).toBe(`Records unchanged · checked ${fmtDate("2026-11-01T09:00:00Z", "en")}`);
    expect(stepsStampedWords(5, 3, 2).en).toBe("5 steps · 3 time-stamped · 2 waiting");
    expect(stepsStampedWords(5, 5, 0).en).toBe("5 steps · 5 time-stamped");
    expect(linkUpWords(9, 7, 2).en).toBe("9 recorded events link up, and 7 of them are anchored in the public distributed ledger, 2 waiting for the next anchor.");
    expect(eblActWords("MAEU1", { en: "Transfer of possession" }, "Baltic Trade Bank").en).toBe("eBL MAEU1: Transfer of possession to Baltic Trade Bank");
  });

  it("say what a verified supplier changed, from where, and whether Sila checks it", () => {
    const at = "2026-11-01T09:00:00Z";
    expect(changedItsWords({ en: "bank account" }, at, true, true).en).toBe(`Changed its bank account on ${fmtDate(at, "en")} from its request link. Sila is checking the new details.`);
    expect(changedItsWords({ en: "signatory" }, at, false, false).en).toBe(`Changed its signatory on ${fmtDate(at, "en")} in its workspace.`);
    expect(unmatchedWords(["Trading"], ["LLC"]).en).toBe("Trading (ours) · LLC (listed)");
  });
});
