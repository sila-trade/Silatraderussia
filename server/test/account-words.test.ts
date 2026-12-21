import { describe, expect, it } from "vitest";
import { companyPapersWords, deviceZoneWords, emailLinkSentWords, keyDatesWords } from "@core/account-words";
import { fmtDate } from "../../web/src/lib/format";
import { zoneChoices, zoneLabel } from "../../web/src/lib/time-zone";

// What a person's own account page says, from the rules core (account-words.ts): the company's papers by its kind, an
// API key's dates, a change of e-mail and the device's time zone.

describe("the account page's words", () => {
  it("names the company's papers by its kind, and a key's dates", () => {
    expect(companyPapersWords(true, "Tamozhenny Partner").en).toBe("Tamozhenny Partner's registration, register entry and signatories, as Sila holds them.");
    const until = "2027-01-01T09:00:00Z", used = "2026-11-02T09:00:00Z";
    expect(keyDatesWords({ expiresAt: until, lastUsedAt: null })).toEqual({ en: `until ${fmtDate(until, "en")} · not used yet` });
    expect(keyDatesWords({ expiresAt: until, lastUsedAt: used }).en).toBe(`until ${fmtDate(until, "en")} · last used ${fmtDate(used, "en")}`);
  });

  it("says where the e-mail link went, and the device's zone by its name", () => {
    expect(emailLinkSentWords("new@x.test").en).toBe("Open the link sent to new@x.test");
    expect(emailLinkSentWords(null).en).toBe("Open the link sent to the new address");
    expect(deviceZoneWords("Москва (UTC+3)")).toEqual({ en: "Your device's (Москва (UTC+3))" });
    expect(deviceZoneWords(undefined).en).toBe("Your device's");
  });

  it("names the time zones in the viewer's language with their offset, Russia's eleven first (RA-167)", () => {
    const winter = new Date("2026-12-21T09:00:00Z"), list = zoneChoices("ru", ["Europe/Berlin", "Europe/Paris", "Asia/Kolkata", "Europe/Moscow", "Etc/UTC"], winter);
    expect(list.slice(0, 2).map((x) => x.label)).toEqual(["Калининград (UTC+2)", "Москва (UTC+3)"]);
    expect(list[10].label).toBe("Петропавловск-Камчатский (UTC+12)");
    // (one of each name and offset: Berlin and Paris read the same clock; after Russia's, by offset)
    expect(list.slice(11).map((x) => x.label)).toEqual(["Центральная Европа (UTC+1)", "Индия (UTC+5:30)"]);
    expect(zoneLabel("Europe/Moscow", "en", winter)).toBe("Moscow (UTC+3)");
  });
});
