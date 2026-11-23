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

describe("the importer's customs code", () => {
  it("is kept from registration and shown on the declaration sheet", () => {
    const reg = COMMANDS.registerCompany(st, null, { kind: "trading", name: "Volga Trading", cr: "CR-55120", city: "Russia", email: "ops@severput.example", licence: "IL-2026-55120", customsCode: " 104900 ",
      person: { name: "Natalia Volkova", role: "Director", email: "ivanova@severput.example" } });
    expect(st.orgs[reg.org].ids.customsCode).toBe("104900");
    // Sila's reviewer checks it with the rest of the registration
    expect(st.verifications.find((v) => v.org === reg.org)?.evidence.map((e) => e.label.en)).toContain("Taxpayer number (INN)");
    const s = st.shipments.find((x) => x.importer === "gorizont" && x.broker)!;
    const row = sheetRows(st, s, st.orgs[s.broker!], words).find((r) => r.k === "Importer's customs code");
    expect(row).toMatchObject({ v: st.orgs.gorizont.ids.customsCode, group: "parties" });
  });
  it("is the importer's own to give later; a broker can't set one", () => {
    delete st.orgs.gorizont.ids.customsCode;
    COMMANDS.setCustomsCode(st, { org: "gorizont", person: "p-sokolova" }, "104582");
    expect(st.orgs.gorizont.ids.customsCode).toBe("104582");
    expect(st.audit[0].what.en).toBe("Set the company's customs code to 104582");
    expect(() => COMMANDS.setCustomsCode(st, { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner")!.id }, "1")).toThrow(expect.objectContaining({ code: "not_yours" }));
    expect(() => COMMANDS.setCustomsCode(st, { org: "gorizont", person: "p-sokolova" }, " ")).toThrow(expect.objectContaining({ code: "bad_customs_code" }));
  });
});
