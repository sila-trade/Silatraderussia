import { describe, expect, it } from "vitest";
import { companyPapersWords, deviceZoneWords, emailLinkSentWords, keyDatesWords } from "@core/account-words";
import { fmtDate } from "../../web/src/lib/format";

// What a person's own account page says, from the rules core (account-words.ts): the company's papers by its kind, an
// API key's dates, a change of e-mail and the device's time zone.

describe("the account page's words", () => {
  it("names the company's papers by its kind, and a key's dates", () => {
    expect(companyPapersWords(true, "Tamozhenny Partner").en).toBe("Tamozhenny Partner's registration, broker licence and signatories, as Sila holds them.");
    expect(companyPapersWords(false, "Gulf").ar).toBe("سجل Gulf ورخصة الاستيراد والمفوّضون بالتوقيع وعضوية الغرفة، كما تحفظها صلة.");
    const until = "2027-01-01T09:00:00Z", used = "2026-11-02T09:00:00Z";
    expect(keyDatesWords({ expiresAt: until, lastUsedAt: null })).toEqual({ en: `until ${fmtDate(until, "en")} · not used yet`, ar: `حتى ${fmtDate(until, "ar")} · لم يُستخدم بعد` });
    expect(keyDatesWords({ expiresAt: until, lastUsedAt: used }).en).toBe(`until ${fmtDate(until, "en")} · last used ${fmtDate(used, "en")}`);
  });

  it("says where the e-mail link went, and the device's zone by its name", () => {
    expect(emailLinkSentWords("new@x.test").en).toBe("Open the link sent to new@x.test");
    expect(emailLinkSentWords(null).en).toBe("Open the link sent to the new address");
    expect(deviceZoneWords("Europe/Moscow")).toEqual({ en: "Your device's (Europe/Moscow)", ar: "منطقة جهازكم (Europe/Moscow)" });
    expect(deviceZoneWords("America/New_York").en).toBe("Your device's (America/New York)");
    expect(deviceZoneWords(undefined).en).toBe("Your device's");
  });
});
