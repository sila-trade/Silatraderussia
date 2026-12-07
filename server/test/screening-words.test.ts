import { describe, expect, it } from "vitest";
import { lastScreenedWords, listingMeansWords, screenedWords, screeningActWords } from "@core/screening-words";
import type { KybAlert } from "@core/types";
import { screenAgainstLists } from "@core/kyb";

// What the screening page says to Sila's reviewer, from the rules core (screening-words.ts): when the parties were
// last screened, what each decision is called, and what confirming a US listing does (it suspends nothing).

describe("the screening page's words", () => {
  it("names each decision by what it is, with the party", () => {
    const org = { en: "Ningbo" };
    expect(screeningActWords("clear", org).en).toBe("Clear the alert: Ningbo");
    expect(screeningActWords("suspend").en).toBe("Suspend the company");
    // (none of Russia's lists connected yet, RC-10: it says so; once one is, the screening is only yet to run)
    expect(lastScreenedWords(null).en).toBe("Not screened: Rosfinmonitoring's lists aren't connected to Sila yet");
    screenAgainstLists(["un"]);
    expect(lastScreenedWords(null).en).toBe("Not screened yet");
    screenAgainstLists([]);
    expect(screenedWords(40, 1)).toEqual({ en: "40 companies and signatories screened · 1 possible matches raised" });
  });

  it("says a confirmed US listing stays on the record and suspends nothing", () => {
    const a = { id: "a1", kind: "sanctions", state: "open", at: "2026-11-01T09:00:00Z", matches: [{ list: "us" }] } as unknown as KybAlert;
    expect(listingMeansWords(a).en).toMatch(/^The same company, on .+\. It stays on its record and raises its risk\. Nothing is suspended/);
  });
});
