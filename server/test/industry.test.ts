import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { dutySaid, sheetDuty, sheetRows, sheetVat } from "@core/filing";
import { industryCoverWords } from "@core/guide-words";
import { canRecordIndustry, industryLines } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { beforeAll } from "vitest";

// Process equipment with no Russian analogue is imported free of VAT (НК РФ ст. 150 п. 7; ПП РФ № 372), on Minpromtorg's
// conclusion, by tariff code; each import is an exemption drawn on it, which the importer claims and customs applies on
// the declaration. The duty stays. The importer keeps the conclusion on its account and records each shipment's
// exemption on the file: the VAT estimate leaves out the lines it covers, and the declaration sheet cites it.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, broker = { org: "deklarant", person: "p-belov" };
const words = { L: (b: Bi) => b.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const code = () => file().lines[0].hs;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("the industrial exemption", () => {
  it("is the importer's certificate on its account, with the tariff codes it lists, its own to give and to read", () => {
    expect(() => COMMANDS.setIndustry(st, broker, { ref: "MPT-IE-1", on: AT, codes: ["9405"] })).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    expect(() => COMMANDS.setIndustry(st, imp, { ref: " ", on: AT, codes: ["9405"] })).toThrow(expect.objectContaining({ code: "no_ref" }));
    expect(() => COMMANDS.setIndustry(st, imp, { ref: "MPT-IE-1", on: AT, codes: ["94"] })).toThrow(expect.objectContaining({ code: "bad_codes" }));
    expect(() => COMMANDS.setIndustry(st, imp, { ref: "MPT-IE-1", on: "2099-01-01", codes: ["9405"] })).toThrow(expect.objectContaining({ code: "bad_day" }));
    COMMANDS.setIndustry(st, imp, { ref: "MPT-IE-1", on: AT, codes: [code().slice(0, 4), "3901"] });
    expect(st.orgs.kap.industry).toMatchObject({ ref: "MPT-IE-1", codes: [code().slice(0, 4), "3901"], by: imp.person });
    expect(industryLines(st, file())).toEqual([code()]);
    // removed, nothing is covered
    COMMANDS.setIndustry(st, imp, null);
    expect(st.orgs.kap.industry).toBeUndefined();
    expect(industryLines(st, file())).toEqual([]);
  });

  it("is recorded for a shipment once, under the certificate: the VAT estimate leaves its lines out, the duty stays, and the sheet cites it", () => {
    // nothing to record without a certificate covering the goods
    expect(canRecordIndustry(st, file(), imp)).toBe(false);
    COMMANDS.setIndustry(st, imp, { ref: "MPT-IE-1", on: AT, codes: ["3901"] });
    expect(canRecordIndustry(st, file(), imp)).toBe(false);
    COMMANDS.setIndustry(st, imp, { ref: "MPT-IE-1", on: AT, codes: [code().slice(0, 6)] });
    expect(canRecordIndustry(st, file(), imp)).toBe(true);
    expect(canRecordIndustry(st, file(), broker)).toBe(false);
    const before = sheetDuty(st, file()), vatBefore = sheetVat(st, file())!;
    expect(before.each.some((x) => x.exempt)).toBe(false);
    expect(() => COMMANDS.recordIndustry(st, imp, FILE, " ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    COMMANDS.recordIndustry(st, imp, FILE, "B9-2026-55101");
    expect(file().dutyExempt).toMatchObject({ basis: "industry", ref: "B9-2026-55101", cert: "MPT-IE-1", codes: [code()], by: imp.person });
    expect(file().events.some((e) => /recorded the VAT exemption for process equipment B9-2026-55101 for this shipment, under the Ministry's conclusion MPT-IE-1/.test(e.action.en))).toBe(true);
    // the lines it covers owe no VAT in Sila's estimate; their duty stays
    const after = sheetDuty(st, file());
    expect(after.each.some((x) => x.exempt)).toBe(false);
    expect(after.rub).toBe(before.rub);
    expect(sheetVat(st, file())!).toBeLessThan(vatBefore);
    expect(dutySaid(st, file(), words)).not.toMatch(/exemption/);
    // the broker is told and claims it on the declaration, from the sheet
    expect(st.notices.some((n) => n.org === "deklarant" && n.title.en.endsWith(`recorded the VAT exemption for process equipment · ${FILE}`) && /claim it on the declaration/.test(n.body.en))).toBe(true);
    const row = sheetRows(st, file(), st.orgs.deklarant, words).find((r) => r.k === "VAT exemption for process equipment (Minpromtorg)");
    expect(row).toMatchObject({ v: expect.stringMatching(/^B9-2026-55101 · .* · certificate MPT-IE-1$/), group: "documents" });
    // once
    expect(canRecordIndustry(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordIndustry(st, imp, FILE, "B9-2026-55102")).toThrow(expect.objectContaining({ code: "not_now" }));
    // the certificate itself is the importer's to read: the broker reads the shipment's exemption, not the certificate
    expect(viewFor(st, "deklarant").shipments.find((s) => s.id === FILE)?.dutyExempt?.ref).toBe("B9-2026-55101");
  });
  it("says how many of the goods lines the conclusion covers, out of how many", () => {
    expect(industryCoverWords(1, 3).en).toBe("Your Minpromtorg certificate covers 1 of 3 lines.");
    expect(industryCoverWords(1, 1).ru).toBe("Ваше заключение Минпромторга распространяется на 1 из 1 позиции.");
  });
});
