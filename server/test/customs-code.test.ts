import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import type { State } from "@core/types";

// An importer's code in Russian customs' system: given at registration (or later, from its own settings), kept on the
// company, and on every declaration sheet its broker files from.

const AT = "2026-10-01T09:00:00.000Z";
const words = { L: (b: { en: string }) => b.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("the importer's taxpayer number (INN)", () => {
  it("is kept from registration and shown on the declaration sheet", () => {
    const reg = COMMANDS.registerCompany(st, null, { kind: "trading", name: "Volga Trading", cr: "1127746100063", city: "Russia", email: "ops@severput.example", customsCode: " 7710000079 ",
      person: { name: "Natalia Volkova", role: "Director", email: "ivanova@severput.example" } });
    expect(st.orgs[reg.org].ids.customsCode).toBe("7710000079");
    // Sila's reviewer checks it with the rest of the registration
    expect(st.verifications.find((v) => v.org === reg.org)?.evidence.map((e) => e.label.en)).toContain("Taxpayer number (INN)");
    const s = st.shipments.find((x) => x.importer === "gorizont" && x.broker)!;
    const row = sheetRows(st, s, st.orgs[s.broker!], words).find((r) => r.k === "Taxpayer number (INN)");
    expect(row).toMatchObject({ v: `${st.orgs.gorizont.ids.customsCode}/${st.orgs.gorizont.ids.kpp}`, group: "parties" });
  });
  it("is refused at registration with its check digits wrong, as is an ОГРН (RA-07)", () => {
    const reg = (cr: string, customsCode?: string) => () => COMMANDS.registerCompany(st, null, { kind: "trading", name: "Volga Trading", cr, city: "Russia", email: "ops@severput.example", customsCode,
      person: { name: "Natalia Volkova", role: "Director", email: "ivanova@severput.example" } });
    expect(reg("123", "7710000079")).toThrow(/OGRN/);
    expect(reg("1127746100063", "7710000071")).toThrow(/INN/);
  });
  it("is the importer's own to give later; a broker can't set one", () => {
    delete st.orgs.gorizont.ids.customsCode; delete st.orgs.gorizont.ids.kpp;
    COMMANDS.setCustomsCode(st, { org: "gorizont", person: "p-sokolova" }, "7704123450");
    expect(st.orgs.gorizont.ids.customsCode).toBe("7704123450");
    expect(st.audit[0].what.en).toBe("Set the company's taxpayer number (INN) to 7704123450");
    expect(() => COMMANDS.setCustomsCode(st, { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner")!.id }, "1")).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    expect(() => COMMANDS.setCustomsCode(st, { org: "gorizont", person: "p-sokolova" }, " ")).toThrow(expect.objectContaining({ code: "bad_customs_code" }));
  });
  it("is 10 digits, or 12, with its check digits right, and nothing else; a changed one goes back to Sila's reviewer (DR-03)", () => {
    const imp = { org: "gorizont", person: "p-sokolova" };
    for (const bad of ["ab", "7704123451", "ИНН 7704123450", "7704123450‮", "77041234501"]) expect(() => COMMANDS.setCustomsCode(st, imp, bad), bad).toThrow(expect.objectContaining({ code: "bad_customs_code" }));
    COMMANDS.setCustomsCode(st, imp, "7704123450");
    st.orgs.gorizont.verified = "verified";
    COMMANDS.setCustomsCode(st, imp, "5001007329");
    expect(st.orgs.gorizont.verified).toBe("pending");
    expect(st.verifications[0]).toMatchObject({ org: "gorizont", state: "pending_review" });
    expect(st.verifications[0].evidence.map((e) => e.label.en)).toEqual(["Taxpayer number (INN)"]);
    // (and a company the reviewer refused, which corrects it, goes back to the reviewer: the owner, 22 December, R2-30)
    st.verifications[0].state = "rejected"; st.orgs.gorizont.verified = "unverified";
    const before = st.verifications.length;
    COMMANDS.setCustomsCode(st, imp, "7704123450");
    expect(st.verifications.length).toBe(before + 1);
    expect([st.orgs.gorizont.verified, st.verifications[0].state]).toEqual(["pending", "pending_review"]);
  });
});

describe("the importer's registration reason code (KPP, DR-16)", () => {
  it("follows its INN on the declaration sheet, «ИНН/КПП»; 9 characters, a company's alone", () => {
    const imp = { org: "gorizont", person: "p-sokolova" };
    COMMANDS.setCustomsCode(st, imp, "7704123450", "770401001");
    const s = st.shipments.find((x) => x.importer === "gorizont" && x.broker)!;
    expect(sheetRows(st, s, st.orgs[s.broker!], words).find((r) => r.k === "Taxpayer number (INN)")?.v).toBe("7704123450/770401001");
    // (given the ИНН alone, the КПП stays; "" clears it)
    COMMANDS.setCustomsCode(st, imp, "7704123450");
    expect(st.orgs.gorizont.ids.kpp).toBe("770401001");
    COMMANDS.setCustomsCode(st, imp, "7704123450", "");
    expect(st.orgs.gorizont.ids.kpp).toBeUndefined();
    for (const bad of ["77040100", "77O401001", "770401001X"]) expect(() => COMMANDS.setCustomsCode(st, imp, "7704123450", bad), bad).toThrow(expect.objectContaining({ code: "bad_kpp" }));
    // (a sole trader's 12-digit number has no КПП)
    expect(() => COMMANDS.setCustomsCode(st, imp, "500100732964", "770401001")).toThrow(expect.objectContaining({ code: "bad_kpp" }));
  });
});
