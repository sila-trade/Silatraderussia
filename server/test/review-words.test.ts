import { describe, expect, it } from "vitest";
import { brokerLicenceWords, checkPapersWords, highFindingsWords, reviewLineWords, stillToGiveWords } from "@core/review-words";

// What Sila's reviewer reads on an application, from the rules core (review-words.ts): what is still to give, the
// checks in one line, the papers to check with their issuers, and what a high finding asks of the reviewer.

describe("the reviewer's words", () => {
  it("puts Sila's checks in one line, what weighs high first, and only what there is", () => {
    expect(reviewLineWords({ high: 1, medium: 0, pass: 6, manual: 2, waiting: 0 })).toEqual({ en: "Sila's checks: 1 high · 2 to check by hand · 6 passed", ar: "فحوص صلة: 1 عالية · 2 للتحقق يدوياً · 6 اجتازت" });
    expect(reviewLineWords({ high: 0, medium: 0, pass: 0, manual: 0, waiting: 3 }).en).toBe("Sila's checks: 3 still coming in");
  });

  it("says what an application lacks, the papers to check and what a high finding asks", () => {
    expect(stillToGiveWords(true, 0).en).toBe("hasn't given its checklist yet");
    expect(stillToGiveWords(false, 1).en).toBe("1 paper still to upload");
    expect(stillToGiveWords(false, 3).ar).toBe("3 أوراق لم تُرفع بعد");
    expect(brokerLicenceWords({ en: "Khalid Al-Mutairi", ar: "خالد المطيري" }).en).toBe("Khalid Al-Mutairi's broker licence");
    expect(checkPapersWords([{ en: "Commercial licence", ar: "الرخصة التجارية" }, { en: "Signatories", ar: "المفوّضون" }]).en).toBe("Check each paper with its issuer to verify: Commercial licence, Signatories.");
    expect(highFindingsWords(1).en).toBe("1 finding weighs high. Say why you verify it. It stays on the record with your name.");
    // (two take the dual, as Arabic counts: "نتيجتان", never "2 نتائج"; the catalogue's count, msg-catalogue.ts)
    expect(highFindingsWords(2).ar).toMatch(/^نتيجتان وزنهما عالٍ/);
    expect(highFindingsWords(3).ar).toMatch(/^3 نتائج وزنها عالٍ/);
    expect(highFindingsWords(11).ar).toMatch(/^11 نتيجة وزنها عالٍ/);
  });
});
