import { describe, expect, it } from "vitest";
import { eblActWords, linkUpWords, stepsStampedWords, stepsWords, unchangedWords } from "@core/chain-words";
import { changedItsWords, unmatchedWords } from "@core/screening-words";
import { changeDecidedWords, citingRulesWords, couldntBeReadWords, linesChangedWords, readEveryWords, readFoundWords, sourcesSummaryWords } from "@core/watch-words";
import { RULES } from "@core/catalog";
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
    const read = [{ checked: "2026-10-30T09:00:00Z" }, { checked: at, error: "timeout" }, ...Array.from({ length: 10 }, () => ({ checked: null }))];
    expect(sourcesSummaryWords(read).en).toBe(`12 sources, last read ${fmtDate(at, "en")}; read errors: 1`);
    expect(sourcesSummaryWords(Array.from({ length: 12 }, () => ({}))).en).toBe("12 sources, not read yet");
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

describe("why a source couldn't be read, and the rules that cite it", () => {
  // (the rules page read «404 from 127.0.0.1:8096» and «ntm-bans, B-INV»: the network's text and the rules' ids)
  it("says who didn't answer or what came back, never the network's own text", () => {
    const why = (e: string) => couldntBeReadWords(e).ru;
    expect([why("404 from 127.0.0.1"), why("HTTP 500"), why("egrul.nalog.ru answered 503")]).toEqual(Array(3).fill(0).map((_, i) => `Не удалось прочитать: источник ответил кодом ${["404", "500", "503"][i]}`));
    expect(why("only 12 listed (was 4000)")).toMatch(/^Не удалось прочитать: в списке только 12 \(было/);
    expect(why("getaddrinfo ENOTFOUND www.fedsfm.ru")).toBe("Не удалось прочитать: адрес www.fedsfm.ru не найден");
    expect(why("connect ETIMEDOUT www.fedsfm.ru")).toBe("Не удалось прочитать: www.fedsfm.ru не ответил вовремя");
    expect(why("connect ECONNREFUSED www.fedsfm.ru")).toBe("Не удалось прочитать: www.fedsfm.ru не отвечает");
    expect([why("the source listed no act"), why("the page's layout changed"), why("the content was empty"), why("unexpected token")])
      .toEqual(["источник не показал ни одного акта", "изменилась разметка страницы", "страница пуста", "ответ источника не в том виде, который читает Sila"].map((x) => `Не удалось прочитать: ${x}`));
  });
  it("names each rule by its document or the body that applies it, each once, and no id", () => {
    const names = citingRulesWords(["B-INV", "B-INV", "phyto-certificate", "ntm-bans", "no-such-rule"], RULES).ru!;
    expect(names).not.toMatch(/B-INV|phyto|ntm|no-such/);
    expect(names.split(", ").length).toBe(3);
  });
});
