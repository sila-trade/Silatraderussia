import { describe, expect, it } from "vitest";
import { jobsBehindWords, readAgreedWords, verifyQueueWords } from "@core/admin-words";
import { filesWords, matchesForWords, pageRangeWords, quietChecksWords } from "@core/count-words";
import { billsReachedWords, heldByWords, sendsForYouWords, sentOnToWords } from "@core/file-words";
import { datesNowWords } from "@core/link-words";
import { notAskedUntilWords } from "@core/sign-words";
import { learnMoreWords } from "@core/site-words";
import { autofillWords } from "@core/upload-words";
import { fmtDate } from "../../web/src/lib/format";

// The last lines the screens composed, now from the rules core: counts in passing, the admin's queue, documents sent on
// as they come in, a party sending for another, originals received, signing, the reader's fill and the site's links.

const AT = "2026-11-01T09:00:00.000Z";

describe("the last screen lines", () => {
  it("count in passing, in both languages", () => {
    expect(filesWords(1)).toEqual({ en: "1 file", ar: "ملف واحد" });
    expect(filesWords(12).ar).toBe("12 ملفاً");
    expect(pageRangeWords(11, 20, 54).en).toBe("11–20 of 54");
    expect(matchesForWords(2, "rice").en).toBe('2 matches for "rice"');
    expect(quietChecksWords(1, true).en).toBe("1 more check: nothing found");
    expect(verifyQueueWords(1).en).toBe("1 company waits for verification");
    expect(jobsBehindWords(3).en).toBe("3 of Sila's own jobs are behind");
    expect(readAgreedWords(2, 18, 20).en).toBe("2 documents · 18 of 20 fields as senders stated them");
  });

  it("say what goes where, who sends for whom, and what reached the reader", () => {
    const gov = { en: "Customs", ar: "الجمارك" };
    expect(sentOnToWords(["Broker", "Bank"], "share", gov).en).toBe("To Broker and Bank. Customs gets them once you share the file");
    // (customs one body; with the agencies, plural: N3, 15 November)
    expect(sentOnToWords(["Broker"], "share", { en: "Customs and the agencies", ar: "الجمارك والجهات" }).en).toBe("To Broker. Customs and the agencies get them once you share the file");
    // (customs' part says what customs does, never a fragment: run L6 on Test, D452)
    expect(sentOnToWords(["Broker"], "invoice", gov).en).toBe("To Broker. Customs gets them from the supplier's invoice on");
    expect(sentOnToWords(["Broker"], "invoice", gov).ar).toBe("إلى Broker. وتتلقاها الجمارك ابتداءً من فاتورة المورد");
    // (the dates card says only that its dates were saved: they are in its fields and the header, D453)
    expect(datesNowWords(false)).toBeUndefined();
    expect(datesNowWords(true)?.en).toBe("Saved. Everyone on the file is told.");
    expect(sentOnToWords(["Broker"], "", gov).ar).toBe("إلى Broker");
    expect(sendsForYouWords({ en: "Atlas", ar: "الوكيل Atlas" }, AT, 2).en).toBe(`Atlas sends 2 of your documents for you, since ${fmtDate(AT, "en")}.`);
    expect(billsReachedWords({ en: "the 3 original bills of lading", ar: "أصول سند الشحن الثلاثة" }, "Baltic Trade Bank", { courier: "DHL", ref: "123" }).en).toBe("The 3 original bills of lading, sent by DHL (123), reached you from Baltic Trade Bank.");
    expect(heldByWords([{ en: "Customs release", ar: "إفراج الجمارك" }]).en).toBe("Held: customs release");
  });

  it("sign, fill and link in the reader's language", () => {
    expect(notAskedUntilWords(AT, true).ar).toMatch(/^لا تُطلب مجدداً قبل /);
    expect(notAskedUntilWords(AT).ar).toMatch(/^لا يُطلب مجدداً قبل /);
    expect(autofillWords(1, 1).en).toBe("Sila filled 1 field from the document. Check each one against it and edit any that differ. 1 is marked where Sila isn't sure.");
    expect(autofillWords(0, 0).en).toBe("What Sila read matches the form. Check each field against the document and edit any that differ.");
    expect(learnMoreWords("Brokers").ru).toBe("Подробнее: Brokers");
  });
});
