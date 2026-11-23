import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { dutySaid, sheetDuty, sheetRows } from "@core/filing";
import { canRecordDutyExempt, exemptLines } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Beside the VAT exemption for process equipment, the other bodies' duty exemptions a shipment may carry (Customs Union Commission Decision No. 130, the EAEU Customs Code's procedures,
// Section VIII): a licensed investment's under the Ministry of Economic Development's incentives (Law 116/2013), the armed and security forces' by
// resolution (Art. 102), diplomatic missions' on reciprocity (Arts. 99–101), registered charities' case by case on the
// competent authority's letter (Art. 104; Rules of Implementation Arts. 22–25), and goods returned (Art. 105): Russian
// goods exported before, foreign goods re-exported and back within a year, and goods repaired abroad, charged only on the
// value the repair added. The body decides, in its own system; the importer records it with the body's reference (the
// export declaration's for goods returned), and the estimate and the broker's sheet follow it.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, broker = { org: "deklarant", person: "p-belov" };
const words = { L: (b: Bi) => b.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const hs = () => file().lines.map((l) => l.hs);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a body's duty exemption for a shipment", () => {
  it("is the importer's to record, once, before the declaration, with the body's reference: the broker is told and claims it", () => {
    expect(exemptLines(st, file(), "military")).toEqual([...new Set(hs())]);
    expect(canRecordDutyExempt(st, file(), broker)).toBe(false);
    expect(() => COMMANDS.recordDutyExempt(st, broker, FILE, "military", "MOD-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "military", " ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "military", "MOD-1", "2099-01-01")).toThrow(expect.objectContaining({ code: "bad_day" }));
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "military", "MOD-1", "", ["0000000000"])).toThrow(expect.objectContaining({ code: "bad_lines" }));
    COMMANDS.recordDutyExempt(st, imp, FILE, "military", "MOD-1");
    expect(file().dutyExempt).toMatchObject({ basis: "military", ref: "MOD-1", codes: [...new Set(hs())], by: imp.person });
    expect(file().events.some((e) => /recorded the defence and security exemption MOD-1 for this shipment/.test(e.action.en))).toBe(true);
    const told = st.notices.find((n) => n.org === "deklarant" && n.title.en.endsWith(`recorded the defence and security exemption · ${FILE}`));
    expect(told?.body.en).toMatch(/which the duty estimate leaves out: claim it on the declaration/);
    // once
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "charity", "MOSA-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    // the broker sees it; its sheet cites it, and the estimate charges nothing on what it covers
    expect(viewFor(st, "deklarant").shipments.find((s) => s.id === FILE)?.dutyExempt?.ref).toBe("MOD-1");
    expect(sheetRows(st, file(), st.orgs.deklarant, words).find((r) => r.k === "Defence and security exemption")?.v).toMatch(/^MOD-1 · /);
    expect(sheetDuty(st, file()).each.every((x) => x.exempt || x.free)).toBe(true);
    expect(dutySaid(st, file(), words)).toMatch(/^None, under the defence and security exemption MOD-1$/);
  });

  it("may cover some of the lines only: the estimate charges the rest", () => {
    const lines = [...new Set(hs())];
    if (lines.length < 2) return;
    COMMANDS.recordDutyExempt(st, imp, FILE, "investment", "the Ministry of Economic Development-77", "", [lines[0]]);
    expect(file().dutyExempt?.codes).toEqual([lines[0]]);
    expect(sheetDuty(st, file()).each.some((x) => !x.exempt && !x.free)).toBe(true);
  });

  it("goods returned: the export declaration's number and day; foreign goods only within a year of their re-export", () => {
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "returned", "EXP-1")).toThrow(expect.objectContaining({ code: "no_day" }));
    const foreign = file().lines.some((l) => l.origin !== "RU");
    if (foreign) expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "returned", "EXP-1", new Date(Date.parse(AT) - 400 * DAY).toISOString())).toThrow(expect.objectContaining({ code: "over_a_year" }));
    // (its day is the export's, before the file)
    COMMANDS.recordDutyExempt(st, imp, FILE, "returned", "EXP-1", new Date(Date.parse(AT) - 90 * DAY).toISOString());
    expect(sheetRows(st, file(), st.orgs.deklarant, words).find((r) => r.k === "Re-import (exported before)")?.v).toMatch(/^EXP-1 · /);
  });

  it("goods returned after repair abroad: duty only on the value the repair added", () => {
    const full = sheetDuty(st, file());
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "repaired", "EXP-2", new Date(Date.parse(AT) - 60 * DAY).toISOString())).toThrow(expect.objectContaining({ code: "no_added" }));
    COMMANDS.recordDutyExempt(st, imp, FILE, "repaired", "EXP-2", new Date(Date.parse(AT) - 60 * DAY).toISOString(), undefined, 1000);
    const part = sheetDuty(st, file());
    // the estimate is a share of the full one, the lines not exempt
    expect(part.each.some((x) => x.exempt)).toBe(false);
    if (full.rub > 0) expect(part.rub).toBeLessThan(full.rub);
    if (part.rated && part.rub > 0) expect(dutySaid(st, file(), words)).toMatch(/on the value the repair added \(goods returned after processing abroad EXP-2\)/);
    expect(sheetRows(st, file(), st.orgs.deklarant, words).find((r) => r.k === "Returned after processing abroad")?.v).toMatch(/value added USD 1,000/);
  });
});
