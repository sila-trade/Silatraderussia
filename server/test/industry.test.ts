import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { dutySaid, sheetDuty, sheetRows, sheetVat } from "@core/filing";
import { canRecordDutyExempt, exemptLines } from "@core/policy";
import { seed } from "@core/seed";
import { settingsPage } from "@core/settings-page";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Process equipment with no Russian analogue is imported free of VAT (НК РФ ст. 150 п. 7; ПП РФ № 372), on Minpromtorg's
// conclusion, which names the equipment; the importer claims it and customs applies it on the declaration. The duty
// stays. The conclusion goes on the shipment file with that equipment, not the company's settings (the owner's answer 9,
// 21 December): its number, its day and the file's lines it covers. The VAT estimate leaves those lines out, and the
// declaration sheet cites it.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0409", TYRES = "SF-26-0415";
const imp = { org: "yugstroy", person: "p-akuznetsov" }, broker = { org: "tpartner", person: "p-orlov" };
const words = { L: (b: Bi) => b.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id = FILE) => st.shipments.find((s) => s.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("the VAT exemption for process equipment", () => {
  it("is not kept on the company: its settings have no such row", () => {
    expect(JSON.stringify(settingsPage(st.orgs.yugstroy))).not.toMatch(/industry|Minpromtorg/);
  });

  it("is offered on a file of equipment only (chapters 84 to 90), whatever their duty", () => {
    expect(exemptLines(st, file(), "industry")).toEqual([file().lines[0].hs]);
    expect(exemptLines(st, file(TYRES), "industry")).toEqual([]);
    expect(canRecordDutyExempt(st, file(TYRES), { org: "kap", person: "p-kap" }, "industry")).toBe(false);
  });

  it("is recorded on the file with the conclusion's number, its day and the lines it covers: the VAT estimate leaves them out, the duty stays, the sheet cites it", () => {
    expect(canRecordDutyExempt(st, file(), imp, "industry")).toBe(true);
    // (the file's broker, not running it for its client, doesn't)
    expect(canRecordDutyExempt(st, file(), broker, "industry")).toBe(false);
    const before = sheetDuty(st, file()), vatBefore = sheetVat(st, file())!;
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "industry", " ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    // (the conclusion on the equipment's contract may be older than the invoice)
    COMMANDS.recordDutyExempt(st, imp, FILE, "industry", "MPT-ZK-2026-0417", "2026-03-02T12:00:00.000Z");
    expect(file().dutyExempt).toMatchObject({ basis: "industry", ref: "MPT-ZK-2026-0417", codes: [file().lines[0].hs], by: imp.person });
    expect(file().dutyExempt?.cert).toBeUndefined();
    expect(file().events.some((e) => /recorded the VAT exemption for process equipment MPT-ZK-2026-0417 for this shipment: 1 of its/.test(e.action.en))).toBe(true);
    // the lines it covers owe no VAT in Sila's estimate; their duty stays
    const after = sheetDuty(st, file());
    expect(after.each.some((x) => x.exempt)).toBe(false);
    expect(after.rub).toBe(before.rub);
    expect(sheetVat(st, file())!).toBeLessThan(vatBefore);
    expect(dutySaid(st, file(), words)).not.toMatch(/exemption/);
    // the broker is told and claims it on the declaration, from the sheet
    expect(st.notices.some((n) => n.org === "tpartner" && /claim it on the declaration/.test(n.body.en))).toBe(true);
    const row = sheetRows(st, file(), st.orgs.tpartner, words).find((r) => r.k === "VAT exemption for process equipment (Minpromtorg)");
    expect(row).toMatchObject({ v: expect.stringMatching(/^MPT-ZK-2026-0417 · /), group: "documents" });
    // once
    expect(canRecordDutyExempt(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordDutyExempt(st, imp, FILE, "industry", "MPT-ZK-2026-0418")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(viewFor(st, "tpartner").shipments.find((s) => s.id === FILE)?.dutyExempt?.ref).toBe("MPT-ZK-2026-0417");
  });
});
