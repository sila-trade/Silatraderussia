import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { recheck, ruleNote } from "@core/engine";
import { RULES } from "@core/catalog";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A body that licenses before import has no desk on Sila: the importer obtains its approval, licence or permit in the
// body's own system and puts it on the file before the goods ship, and Sila checks it against the consignment. One item
// names every body the goods need it from: the agencies the tariff names on their lines, and the bodies a law names
// whatever the line says (a drone: the Civil Aviation Authority's permit and the Interior Ministry's approval,
// Decree-Law 89/2026 Art. 12). CITRA's type approval covers the models it names (Decision 153/2021, Art. 11).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" };
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[]) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
  codes, payment: "open", billKind: "paper", etd: day(10), eta: day(30), share: false }) as string;
const approval = (s: Shipment) => s.checklist.find((i) => i.type === "AGENCY");
const agencyRule = RULES.find((r) => r.id === "G-AGENCY")!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a licensing body's approval is a document the importer puts on the file before the goods ship", () => {
  it("drones: the Civil Aviation Authority's permit and the Interior Ministry's approval, whatever the tariff names on the line", () => {
    // (the tariff names only the Directorate General of Civil Aviation on drones without a camera)
    const s = file(open(["880621900000"])), it = approval(s)!;
    expect(it.label.en).toBe("Approval from the Ministry of Interior (MOI) and the Directorate General of Civil Aviation (DGCA)");
    expect(it.agencies).toEqual([8, 13]);
    expect(it).toMatchObject({ owner: "gulf", due: "before_shipping", rule: "G-AGENCY" });
    // a drone with a camera: the tariff's security systems department stands for the ministry
    expect(approval(file(open(["880621100000"])))!.agencies).toEqual([13, 83]);
  });

  it("weapons: the Minister of Interior's import licence, valid a year, and in force when the goods arrive", () => {
    const id = open(["820810000000"]), it = approval(file(id))!;
    expect(it.agencies).toEqual([85]);
    expect(ruleNote(agencyRule, file(id)).en).toBe("The Minister of Interior's licence to import the weapons or ammunition, valid one year, before the goods ship.");
    // a licence that runs out before the goods arrive is no licence for them
    FORM.submitDocument(st, imp, id, it.key, { name: "licence.pdf", size: 1000 }, "member", undefined, { number: "MOI-WL-26-0114", validUntil: day(20).slice(0, 10), issuingBody: "Ministry of Interior" });
    const s = file(id);
    recheck(st, s);
    expect(s.checks.find((c) => c.key === "validity")).toMatchObject({ state: "fail" });
    expect(s.checks.find((c) => c.key === "validity")!.detail.en).toMatch(/^Import licence from the Ministry of Interior \(MOI\), General Department of Weapons Investigations MOI-WL-26-0114 (runs|ran) out on /);
  });

  it("goods no licensing body is named on need no approval on the file", () => {
    expect(approval(file(open(["841810000000"])))).toBeUndefined();
    // gold is assayed and hallmarked after arrival: nothing for the importer to bring before shipping
    expect(approval(file(open(["710110000000"])))).toBeUndefined();
  });
});

describe("CITRA's type approval covers the models it names", () => {
  it("a type approval that leaves out a model on the invoice goes back to the importer", () => {
    const id = open(["851711000000"]);
    const s = file(id), type = s.checklist.find((i) => i.type === "TYPE")!;
    FORM.submitDocument(st, imp, id, type.key, { name: "type.pdf", size: 1000 }, "member", undefined, { number: "CITRA-TA-25-3310", validUntil: day(700).slice(0, 10), covers: { models: ["X-100"] } });
    // the invoice's telephone sets are models X-100 and X-200
    const inv = s.checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, inv.key, { name: "inv.pdf", size: 1000 }, "link", undefined, {
      number: "INV-1", date: day(0).slice(0, 10), currency: "USD", incoterm: "CFR Shuwaikh",
      lines: ["X-100", "X-200"].map((model) => ({ desc: { en: "Cordless telephone sets", ar: "أجهزة هاتف لاسلكية" }, hs: "851711000000", model, qty: 100, unit: "pcs", unitPrice: 50, value: 5000, netKg: 20, grossKg: 25, packages: 5, origin: "CN" })) });
    recheck(st, file(id));
    const c = file(id).checks.find((x) => x.key === "type-approval")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toBe("Type approval CITRA-TA-25-3310 doesn't cover model X-200 on the invoice");
    expect(file(id).checklist.find((i) => i.type === "TYPE")!.state).toBe("needs_correction");
    (st.docs[file(id).checklist.find((i) => i.type === "TYPE")!.doc!] as Doc).covers = { models: ["X-100", "X-200"] };
    recheck(st, file(id));
    expect(file(id).checks.find((x) => x.key === "type-approval")!.state).toBe("pass");
  });
});
