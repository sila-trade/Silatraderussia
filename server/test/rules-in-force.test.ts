import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { LIBRARY } from "@core/library";
import { antiDumping } from "@core/regulation/antidumping";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import { lineOf } from "@core/tariff";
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
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB", incoterm: "CIF Shuwaikh",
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
    { number: `INV-${id}`, currency: "RUB", incoterm: "CIF Shuwaikh", total: value, lines: [{ hs, desc: { en: "Goods", ar: "بضاعة" }, unit: "PCE", origin, qty: 10, unitPrice: value / 10, value, netKg: 90, grossKg: 100, packages: 10 }] });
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
    const s = file(open(["2815110000"]));
    // (the importer's, Gorizont Trade's, due before the declaration)
    expect(s.checklist.find((i) => i.type === "NODISPOSE")).toMatchObject({ owner: "gulf", due: "before_declaration" });
    expect(file(open(["9405420039"])).checklist.some((i) => i.type === "NODISPOSE")).toBe(false);
  });

  it("only a company licensed to trade chemicals, or by PAI to import them, may import chemicals (K13)", () => {
    expect(REQUIREMENTS.find((r) => r.id === "chem-trader")).toMatchObject({ kind: "licence", by: "importer", cite: [{ law: "kgac-instr-69-2022" }] });
  });

  it("the anti-dumping duty in force: the named producer's margin, the rate for the others, only on its lines, origins and dates (K15)", () => {
    const day = "2026-10-01";
    expect(antiDumping("6910100000", "CN", ["Huida Sanitary Ware Co., Ltd"], day)).toMatchObject({ rate: 38.7, named: "Huida Sanitary Ware Co. Ltd." });
    expect(antiDumping("6910900000", "CN", ["Some Other Ceramics Co"], day)).toMatchObject({ rate: 51, named: undefined });
    // the annex's cooperating companies, written with "Limited" where the instruction writes "Ltd"
    expect(antiDumping("6910100000", "IN", ["SOMANY CERAMICS LTD"], day)).toMatchObject({ rate: 36.2 });
    expect(antiDumping("6910100000", "IN", [], day)).toMatchObject({ rate: 83.4 });
    // coated aluminium sheet only: the uncoated line under the same code carries none
    expect(antiDumping("7606129201", "CN", [], day)).toMatchObject({ rate: 20 });
    expect(antiDumping("7606122008", "CN", [], day)).toBeUndefined();
    // another origin, or before the measure applies
    expect(antiDumping("6910100000", "TR", [], day)).toBeUndefined();
    expect(antiDumping("6910100000", "CN", [], "2025-07-07")).toBeUndefined();
  });

  it("every line Customs Instruction 26/2026 lists is released under the Ministry of Health (its Occupational Health Department)", () => {
    // the list as the instruction's annex gives it: tobacco and its substitutes, nicotine products, electronic smoking devices
    const LISTED = [
      "2401103500", "2401106000", "2401107000", "2401108500", "2401109500", "2401203500",
      "2401206000", "2401207000", "2401208501", "2401208509", "2401209500", "2401300000",
      "2401300000", "2401300000", "2401300000", "2402100000", "2402100000", "2402201000",
      "2402900000", "2402900000", "2403110000", "2403191000", "2403199000", "2403191000",
      "2403191000", "2403199000", "2403910000", "2403991000", "2403999002", "2403999008",
      "2403999008", "2403991000", "2403991000", "2403991000", "2403999008", "2404110001",
      "2404110009", "2404120000", "2404120000", "2404120000", "2404120000", "2404120000",
      "2404120000", "2404190009", "2404910001", "2404910009", "2404920000", "2404990000",
      "3824999608", "8543400000", "8543400000", "8543400000", "8543400000",
    ];
    expect(LISTED).toHaveLength(53);
    for (const c of LISTED) expect(lineOf(c)?.agencies, c).toContain(4);
    // the six KGAC's copy left without the Ministry carry the instruction
    expect(lineOf("8543400000")).toMatchObject({ law: ["kgac-instr-26-2026"] });
    expect(lineOf("2401103500")?.law).toBeUndefined();
  });







  it("customs sees the anti-dumping duty on the goods from the file's codes and origin, before any document; its amount once the invoice gives the value (the owner, 30 October)", () => {
    const id = open(["6910100000"]);
    const sig = () => signalsOf(st, file(id)).find((x) => x.key === "antidumping-6910100000");
    // from the file as it opens: the rate for the producers the instruction doesn't name, the exporter not being one
    expect(sig()).toMatchObject({ level: "medium", why: { en: "Because a GCC anti-dumping duty in force covers these goods from this origin" } });
    expect(sig()!.stake).toBeUndefined();
    expect(sig()!.text.en).toMatch(/: anti-dumping duty: 51% of the CIF value on top of the duty, the rate for producers the instruction doesn't name \(.+\)$/);
    expect(sig()!.more!.en).toMatch(/^Ceramic sinks, .+, from 8 Jul 2025 to 7 Jul 2030$/);
    // with the invoice, its amount: 51% of 1,000, beside the tariff's 5% on the same value
    invoice(id, "6910100000", "CN", 1000);
    expect(sig()!.text.en).toMatch(/\. About RUB 510$/);
    // the same goods from another origin, or another line from the same: none
    expect(signalsOf(st, file(open(["6910100000"], { country: "TR" }))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    expect(signalsOf(st, file(open(["9405420039"]))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    // tiles from China: the instruction's two measures, each signalled with its own goods; with no end, until the review
    const tiles = signalsOf(st, file(open(["6907211000"]))).find((x) => x.key === "antidumping-6907211000")!;
    expect(tiles.text.en).toMatch(/: anti-dumping duty: 76% of the CIF value on top of the duty, the rate for producers the instruction doesn't name; 23\.5% for the cooperating companies its annex lists \(Customs Instruction 22\/2025\)$/);
    expect(tiles.more!.en).toMatch(/^Ceramic and porcelain flags, paving and wall tiles, from 8 May 2025 until the GCC's expiry review of it ends$/);
  });

  it("the sheet carries the entitlement number of the duty paid at the first point of entry, which the broker enters in the customs system (K8)", () => {
    const id = open(["9405420039"], { mode: "land", post: "pogranichny", incoterm: "CIP Nuwaiseeb", billKind: undefined });
    const item = file(id).checklist.find((i) => i.type === "ENTRYDECL")!;
    FORM.submitDocument(st, { org: item.owner, person: Object.values(st.people).find((p) => p.org === item.owner)!.id }, id, item.key, pdf(`ENTRY-${id}`), "member", undefined,
      { number: "SA-IMP-2026-118842", issuedIn: "SA", issuingBody: "Batha", dutyPaid: true, entitlement: "4410298813" });
    const EN = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
    expect(sheetRows(st, file(id), st.orgs.mirqab, EN as never).find((r) => r.k === "Entitlement number (first point of entry)")?.v).toBe("4410298813");
  });
});
