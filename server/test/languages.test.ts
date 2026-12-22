import { beforeAll, describe, expect, it } from "vitest";
import { langOfCountry, langsOfCountry, mailLang } from "@core/countries";
import { inviteChat, requestChat } from "@core/request-message";
import { seed } from "@core/seed";
import { enHeadingName, goodsName, lineOf } from "@core/tariff";
import { loadTariffFile, tariffPath } from "../src/core/env";

// Russian first, English beside it for a party abroad (the owner, 30 November): the languages Sila and the importer
// write to a company in. One test of the rule's outcomes, and of a message the importer sends being written by it.
const st0 = seed("2026-11-30T09:00:00Z");

describe("the languages a company is written to in", () => {
  it("Russian first wherever it is; a message the importer sends abroad carries English after it", () => {
    // (Sila's e-mails: both languages, Russian first unless the reader chose English; server/src/mail/templates.ts)
    // (В-34: Russian first in Russia and the CIS, English first elsewhere; the address's remembered choice before either)
    for (const c of ["RU", "KZ", "AM", undefined]) expect(langOfCountry(c)).toBe("ru");
    for (const c of ["CN", "DE", "TR"]) expect(langOfCountry(c)).toBe("en");
    expect(mailLang("CN", "ru")).toBe("ru");
    expect(mailLang("RU", "en")).toBe("en");
    expect(mailLang("CN", undefined)).toBe("en");
    // (the importer's own message: Russian alone where business is done in it, Russian then English elsewhere)
    for (const c of ["RU", "BY", "KZ", "KG", "AM", "UZ", "TJ", "AZ", "MD", undefined]) expect(langsOfCountry(c)).toEqual(["ru"]);
    for (const c of ["CN", "IN", "TR", "DE"]) expect(langsOfCountry(c)).toEqual(["ru", "en"]);
  });

  it("a request the importer shares with a supplier abroad reads in Russian, then in English", () => {
    const st = structuredClone(st0);
    const s = st.shipments[0], sup = s.exporter;
    const r = { id: "R1", shipment: s.id, from: s.importer, to: sup, keys: s.checklist.filter((i) => i.owner === sup).map((i) => i.key), at: "2026-11-30T09:00:00Z", token: "t", via: "link", state: "open" } as never;
    st.orgs[sup] = { ...st.orgs[sup], country: "CN" };
    const [ru, en] = requestChat(st, s, r, "https://sila.example/request/?t=t").split("— — —");
    expect(ru).toMatch(/Здравствуйте/);
    expect(en).toMatch(/^\s*Hello /);
    expect(en).not.toMatch(/Здравствуйте|Загрузите/);
    // (a supplier in the EAEU: Russian alone)
    st.orgs[sup] = { ...st.orgs[sup], country: "KZ" };
    expect(requestChat(st, s, r, "https://sila.example/request/?t=t")).not.toContain("— — —");
    expect(inviteChat(st, s.importer, sup, "https://sila.example/x")).not.toContain("— — —");
  });
});

describe("a file's goods named in English", () => {
  beforeAll(() => { loadTariffFile(tariffPath()); });
  it("by each line's subheading as the Harmonized System names it, short; the Russian stays the tariff's own line", () => {
    expect(enHeadingName("Luminaires and light fittings; including searchlights, spotlights and parts thereof, n.e.c.")).toBe("Luminaires and light fittings");
    expect(enHeadingName("Medicaments (excluding goods of heading no. 3002, 3005 or 3006); consisting of mixed products")).toBe("Medicaments");
    expect(enHeadingName("Automatic data processing machines and units thereof, magnetic or optical readers, machines for transcribing data")).toBe("Automatic data processing machines and units thereof");
    expect(enHeadingName("Furniture and parts thereof, n.e.c. in chapter 94")).toBe("Furniture and parts thereof");
    const lamp = lineOf("9405420039")!, rice = lineOf("1006309809")!, fan = lineOf("8414510000")!;
    expect(goodsName([lamp])).toEqual({ en: "Luminaires and light fittings, electric", ru: expect.stringMatching(/^Светильники/) });
    expect(goodsName([lamp, rice]).en).toBe("Luminaires and light fittings, electric and rice, semi-milled or wholly milled");
    expect(goodsName([lamp, rice, fan]).en).toBe("Luminaires and light fittings, electric and 2 more");
  });
});
