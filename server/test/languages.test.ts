import { describe, expect, it } from "vitest";
import { langOfCountry, langsOfCountry } from "@core/countries";
import { inviteChat, requestChat } from "@core/request-message";
import { seed } from "@core/seed";

// Russian first, English beside it for a party abroad (the owner, 30 November): the languages Sila and the importer
// write to a company in. One test of the rule's outcomes, and of a message the importer sends being written by it.
const st0 = seed("2026-11-30T09:00:00Z");

describe("the languages a company is written to in", () => {
  it("Russian first wherever it is; a message the importer sends abroad carries English after it", () => {
    // (Sila's e-mails: both languages, Russian first unless the reader chose English; server/src/mail/templates.ts)
    for (const c of ["RU", "KZ", "CN", "DE", undefined]) expect(langOfCountry(c)).toBe("ru");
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
