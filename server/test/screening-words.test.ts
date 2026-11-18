import { describe, expect, it } from "vitest";
import { lastScreenedWords, listingMeansWords, screenedWords, screeningActWords } from "@core/screening-words";
import type { KybAlert } from "@core/types";

// What the screening page says to Sila's reviewer, from the rules core (screening-words.ts): when the parties were
// last screened, what each decision is called, and what confirming a US listing does (it suspends nothing).

describe("the screening page's words", () => {
  it("names each decision by what it is, with the party", () => {
    const org = { en: "Ningbo", ar: "نينغبو" };
    expect(screeningActWords("clear", org).en).toBe("Clear the alert: Ningbo");
    expect(screeningActWords("listing", org).ar).toBe("تأكيد الإدراج: نينغبو");
    expect(screeningActWords("suspend").en).toBe("Suspend the company");
    expect(lastScreenedWords(null).en).toBe("Not screened yet");
    expect(screenedWords(40, 1)).toEqual({ en: "40 companies and signatories screened · 1 possible matches raised", ar: "فُحص 40 من الشركات والمفوضين بالتوقيع · تطابق محتمل واحد" });
  });

  it("says a confirmed US listing stays on the record and suspends nothing", () => {
    const a = { id: "a1", kind: "sanctions", state: "open", at: "2026-11-01T09:00:00Z", matches: [{ list: "us" }] } as unknown as KybAlert;
    expect(listingMeansWords(a).en).toMatch(/^The same company, on .+\. It stays on its record and raises its risk\. Nothing is suspended/);
  });
});
