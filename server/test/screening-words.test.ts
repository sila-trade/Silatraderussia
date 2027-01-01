import { describe, expect, it } from "vitest";
import { lastScreenedWords, listingMeansWords, screenedWords, screeningActWords, showMatchesWords } from "@core/screening-words";
import type { KybAlert } from "@core/types";
import { screenAgainstLists } from "@core/kyb";

// What the screening page says to Sila's reviewer, from the rules core (screening-words.ts): when the parties were
// last screened, what each decision is called, and what confirming a US listing does (it suspends nothing).

describe("the screening page's words", () => {
  it("names each decision by what it is, with the party", () => {
    const org = { en: "Ningbo" };
    expect(screeningActWords("clear", org).en).toBe("Clear the alert: Ningbo");
    expect(screeningActWords("listing", org).en).toBe("Confirm the listing: Ningbo");
    expect(screeningActWords({ review: "egrul" }, org).ru).toBe("ЕГРЮЛ: Ningbo");
    expect(screeningActWords({ review: "egrul" }).ru).toBe("ЕГРЮЛ: ");
    expect([showMatchesWords(1).ru, showMatchesWords(3).en]).toEqual(["Показать совпадение", "Show the 3 matches"]);
    // (Russia's lists connected, RC-10: the screening is only yet to run; with none, it says so)
    expect(lastScreenedWords(null).en).toBe("Not screened yet");
    screenAgainstLists([]);
    expect(lastScreenedWords(null).en).toBe("Not screened: Sila hasn't read the sanctions lists yet");
    screenAgainstLists(["rfm", "un", "pp851"]);
    expect(screenedWords(40, 1)).toEqual({ en: "40 companies and signatories screened · 1 possible matches raised" });
  });

  it("says a confirmed listing is a flag on the record and suspends nothing", () => {
    // Rosfinmonitoring's among them: a flag, and the banks, not Sila, freeze property
    const a = { id: "a1", kind: "sanctions", state: "open", at: "2026-11-01T09:00:00Z", matches: [{ list: "rfm" }] } as unknown as KybAlert;
    expect(listingMeansWords(a).en).toMatch(/^The same company, on Rosfinmonitoring.+It is a flag on its record.+nothing is suspended/);
  });
});
