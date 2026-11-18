import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sheetDuty, sheetRows } from "@core/filing";
import { LIBRARY } from "@core/library";
import { antiDumping, antiDumpingSaid } from "@core/regulation/antidumping";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import { dutyLine, lineOf } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Sila follows the instrument in force, the newest where several speak to the same thing (the owner, 29 October;
// docs/build/KUWAIT-SOURCES-REVIEW.md): the signature authentication from the Public Authority for Manpower or the Ministry
// of Social Affairs (K3, Instruction 11/2024), the undertaking not to dispose of imported chemicals (K2, 1/2025), who may
// import chemicals (K13, 69/2022), the nicotine lines' postponed 100% (K14, 101/2022), and the anti-dumping duties in force
// on top of the tariff's (K15, 16/2025 and 25/2025).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-khalid" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[], more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "KWD", incoterm: "CIF Shuwaikh",
    codes, share: true, broker: "mirqab", payment: "open", billKind: "swb", ...more }) as string;
  COMMANDS.appointBroker(st, imp, "mirqab", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const seller = { org: "ningbo", person: "p-chen" };
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const invoice = (id: string, hs: string, origin: string, value: number) => {
  const item = file(id).checklist.find((i) => i.type === "INV" && !i.part && !i.question)!;
  FORM.submitDocument(st, seller, id, item.key, pdf(`INV-${id}`), "link", undefined,
    { number: `INV-${id}`, currency: "KWD", incoterm: "CIF Shuwaikh", total: value, lines: [{ hs, desc: { en: "Goods", ar: "بضاعة" }, unit: "PCE", origin, qty: 10, unitPrice: value / 10, value, netKg: 90, grossKg: 100, packages: 10 }] });
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the rules in force (the Kuwait sources review)", () => {
  it("the signature authentication comes from the Public Authority for Manpower or the Ministry of Social Affairs, not the Chamber (K3)", () => {
    const sig = LIBRARY.find((e) => e.type === "SIG")!;
    expect(sig.name.en).toBe("Signature authentication");
    expect(sig.desc.en).toMatch(/Public Authority for Manpower or the Ministry of Social Affairs/);
    expect(sig.desc.en).not.toMatch(/^Kuwait Chamber/);
  });

  it("a chemical file asks the importer for the undertaking not to dispose, before the declaration (K2)", () => {
    const s = file(open(["281511000000"]));
    // (the importer's, Gulf Horizon Trading's, due before the declaration)
    expect(s.checklist.find((i) => i.type === "NODISPOSE")).toMatchObject({ owner: "gulf", due: "before_declaration" });
    expect(file(open(["940542000000"])).checklist.some((i) => i.type === "NODISPOSE")).toBe(false);
  });

  it("only a company licensed to trade chemicals, or by PAI to import them, may import chemicals (K13)", () => {
    expect(REQUIREMENTS.find((r) => r.id === "chem-trader")).toMatchObject({ kind: "licence", by: "importer", cite: [{ law: "kgac-instr-69-2022" }] });
  });

  it("the anti-dumping duty in force: the named producer's margin, the rate for the others, only on its lines, origins and dates (K15)", () => {
    const day = "2026-10-01";
    expect(antiDumping("691010000000", "CN", ["Huida Sanitary Ware Co., Ltd"], day)).toMatchObject({ rate: 38.7, named: "Huida Sanitary Ware Co. Ltd." });
    expect(antiDumping("691090000000", "CN", ["Some Other Ceramics Co"], day)).toMatchObject({ rate: 51, named: undefined });
    // the annex's cooperating companies, written with "Limited" where the instruction writes "Ltd"
    expect(antiDumping("691010000000", "IN", ["SOMANY CERAMICS LTD"], day)).toMatchObject({ rate: 36.2 });
    expect(antiDumping("691010000000", "IN", [], day)).toMatchObject({ rate: 83.4 });
    // coated aluminium sheet only: the uncoated line under the same code carries none
    expect(antiDumping("760612300002", "CN", [], day)).toMatchObject({ rate: 20 });
    expect(antiDumping("760612300001", "CN", [], day)).toBeUndefined();
    // another origin, or before the measure applies
    expect(antiDumping("691010000000", "TR", [], day)).toBeUndefined();
    expect(antiDumping("691010000000", "CN", [], "2025-07-07")).toBeUndefined();
  });

  it("every line Customs Instruction 26/2026 lists is released under the Ministry of Health (its Occupational Health Department)", () => {
    // the list as the instruction's annex gives it: tobacco and its substitutes, nicotine products, electronic smoking devices
    const LISTED = [
      "240110100000", "240110200000", "240110300000", "240110400000", "240110900000", "240120100000",
      "240120200000", "240120300000", "240120400000", "240120500000", "240120900000", "240130100000",
      "240130910000", "240130920000", "240130990000", "240210100000", "240210200000", "240220000000",
      "240290100000", "240290200000", "240311000000", "240319100000", "240319200000", "240319300000",
      "240319400000", "240319900000", "240391000000", "240399100000", "240399210000", "240399220000",
      "240399290000", "240399300000", "240399400000", "240399500000", "240399900000", "240411100000",
      "240411900000", "240412110000", "240412120000", "240412210000", "240412220000", "240412310000",
      "240412320000", "240419000000", "240491300000", "240491990000", "240492990000", "240499900000",
      "382499999999", "854340100000", "854340200000", "854340300000", "854340900000",
    ];
    expect(LISTED).toHaveLength(53);
    for (const c of LISTED) expect(lineOf(c)?.agencies, c).toContain(4);
    // the six KGAC's copy left without the Ministry carry the instruction
    expect(lineOf("854340200000")).toMatchObject({ law: ["kgac-instr-26-2026"] });
    expect(lineOf("240110100000")?.law).toBeUndefined();
  });

  it("the three measures from the full set fetched in Kuwait: batteries from Korea, cement and tiles, lead-acid batteries (K15)", () => {
    const day = "2026-10-01";
    // car batteries of 35 to 115 Ah from Korea: Kuwait's lines for those capacities, not "Other"; Atlas BX is Hankook since
    expect(antiDumping("850710000007", "KR", ["Atlas BX Co., Ltd."], day)).toMatchObject({ law: "kgac-instr-41-2023", rate: 21 });
    expect(antiDumping("850710000014", "KR", ["Hyundai Sungwoo Solite Co., Ltd"], day)).toMatchObject({ rate: 12 });
    expect(antiDumping("850710000002", "KR", [], day)).toMatchObject({ rate: 25, only: { en: "not on AGM or EFB batteries" } });
    expect(antiDumping("850710009999", "KR", [], day)).toBeUndefined();
    expect(antiDumping("850710000007", "KR", [], "2027-06-25")).toBeUndefined();
    // cement from Iran, and tiles from China and India but mosaic cubes: in force until the expiry review ends
    expect(antiDumping("252329100001", "IR", [], "2029-01-01")).toMatchObject({ law: "kgac-instr-22-2025", rate: 67.5 });
    expect(antiDumping("252329100001", "IR", [], "2025-05-07")).toBeUndefined();
    expect(antiDumping("690721000000", "CN", ["Enping FENGZE Ceramics Co. Ltd"], day)).toMatchObject({ rate: 58 });
    expect(antiDumping("690722000000", "IN", ["Comet Granito Private Limited"], day)).toMatchObject({ rate: 17.6 });
    // a producer the instruction doesn't name: the rate for the others, with the annex's for the cooperating companies
    expect(antiDumping("690723000000", "CN", [], day)).toMatchObject({ rate: 76, annex: 23.5 });
    expect(antiDumping("690730000000", "CN", [], day)).toBeUndefined();
    // lead-acid starter batteries from China and Malaysia, every capacity, from 13 January 2026
    expect(antiDumping("850710009999", "CN", ["Camel Group Huazhong Storage Battery Co., Ltd"], day)).toMatchObject({ law: "kgac-instr-64-2025", rate: 50.7 });
    expect(antiDumping("850710000007", "CN", ["Herou (Jiangxi) Power Supply Technology Co., Ltd."], day)).toMatchObject({ rate: 25.8 });
    expect(antiDumping("850710000007", "MY", ["Just Energy Sendirian Berhad"], day)).toMatchObject({ rate: 43.2 });
    expect(antiDumping("850710000007", "MY", [], day)).toMatchObject({ rate: 77, annex: undefined });
    expect(antiDumping("850710000007", "CN", [], "2026-01-12")).toBeUndefined();
    // in words: the annex's rate and what the code can't tell are said with the duty
    expect(antiDumpingSaid(antiDumping("690723000000", "IN", [], day)!).en).toBe("Anti-dumping duty: 106% of the CIF value on top of the duty, the rate for producers the instruction doesn't name; 41.2% for the cooperating companies its annex lists (Customs Instruction 22/2025)");
    expect(antiDumpingSaid(antiDumping("850710000005", "KR", ["Sebang Global Battery Co Ltd"], day)!).en).toBe("Anti-dumping duty: 19% of the CIF value on top of the duty, the rate for Sebang Global Battery Co., Ltd, not on AGM or EFB batteries (Customs Instruction 41/2023)");
  });

  it("the nicotine cartridges and liquids whose 100% customs postponed are estimated at 5%, saying so; the e-cigarettes that came later are not among them (K14)", () => {
    const line = (hs: string) => ({ hs, desc: { en: "", ar: "" }, unit: "PCE", origin: "CN", qty: 1, unitPrice: 100, value: 100, netKg: 1, grossKg: 1, packages: 1 });
    expect(dutyLine(line("240412110000"), { currency: "KWD" })).toMatchObject({ rate: 5, postponed: "kgac-instr-101-2022", kwd: 5 });
    expect(dutyLine(line("240412220000"), { currency: "KWD" })).toMatchObject({ rate: 5, postponed: "kgac-instr-101-2022" });
    expect(dutyLine(line("240412310000"), { currency: "KWD" })).toMatchObject({ rate: 100, postponed: undefined });
  });

  it("the file's duty estimate adds it to the tariff's duty on the same value (K15)", () => {
    const id = open(["691010000000"]);
    invoice(id, "691010000000", "CN", 1000);
    const est = sheetDuty(st, file(id));
    expect(est.each[0]).toMatchObject({ rate: 5, antiDumping: { rate: 51, law: "kgac-instr-25-2025" } });
    expect(est.kwd).toBe(560);
  });

  it("customs sees the anti-dumping duty on the goods from the file's codes and origin, before any document; its amount once the invoice gives the value (the owner, 30 October)", () => {
    const id = open(["691010000000"]);
    const sig = () => signalsOf(st, file(id)).find((x) => x.key === "antidumping-691010000000");
    // from the file as it opens: the rate for the producers the instruction doesn't name, the exporter not being one
    expect(sig()).toMatchObject({ level: "medium", why: { en: "Because a GCC anti-dumping duty in force covers these goods from this origin" } });
    expect(sig()!.stake).toBeUndefined();
    expect(sig()!.text.en).toMatch(/: anti-dumping duty: 51% of the CIF value on top of the duty, the rate for producers the instruction doesn't name \(.+\)$/);
    expect(sig()!.more!.en).toMatch(/^Ceramic sinks, .+, from 8 Jul 2025 to 7 Jul 2030$/);
    // with the invoice, its amount: 51% of 1,000, beside the tariff's 5% on the same value
    invoice(id, "691010000000", "CN", 1000);
    expect(sig()!.text.en).toMatch(/\. About KWD 510$/);
    // the same goods from another origin, or another line from the same: none
    expect(signalsOf(st, file(open(["691010000000"], { country: "TR" }))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    expect(signalsOf(st, file(open(["940542000000"]))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    // tiles from China: the instruction's two measures, each signalled with its own goods; with no end, until the review
    const tiles = signalsOf(st, file(open(["690721000000"]))).find((x) => x.key === "antidumping-690721000000")!;
    expect(tiles.text.en).toMatch(/: anti-dumping duty: 76% of the CIF value on top of the duty, the rate for producers the instruction doesn't name; 23\.5% for the cooperating companies its annex lists \(Customs Instruction 22\/2025\)$/);
    expect(tiles.more!.en).toMatch(/^Ceramic and porcelain flags, paving and wall tiles, from 8 May 2025 until the GCC's expiry review of it ends$/);
  });

  it("the sheet carries the entitlement number of the duty paid at the first point of entry, which the broker enters in the customs system (K8)", () => {
    const id = open(["940542000000"], { mode: "land", post: "nuwaiseeb", incoterm: "CIP Nuwaiseeb", billKind: undefined });
    const item = file(id).checklist.find((i) => i.type === "ENTRYDECL")!;
    FORM.submitDocument(st, { org: item.owner, person: Object.values(st.people).find((p) => p.org === item.owner)!.id }, id, item.key, pdf(`ENTRY-${id}`), "member", undefined,
      { number: "SA-IMP-2026-118842", issuedIn: "SA", issuingBody: "Batha", dutyPaid: true, entitlement: "4410298813" });
    const EN = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
    expect(sheetRows(st, file(id), st.orgs.mirqab, EN as never).find((r) => r.k === "Entitlement number (first point of entry)")?.v).toBe("4410298813");
  });
});
