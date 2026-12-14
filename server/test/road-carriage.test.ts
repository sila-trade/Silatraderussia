import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { carrierChain, chainCheck, decisionGiven, partsCheck } from "@core/road";
import { seed } from "@core/seed";
import { summarySpec, summarySpecCsv } from "@core/summary-spec";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";

// Анжелика's points of 14 December (docs/NEXT-STEPS.md TR-01 to TR-04): the road carrier's documents under customs
// transit, a change of truck on the way and its chain of carriers, one item in parts under its classification decision,
// and the summary specification of several invoices. One test per fact.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const rules = (id: string) => file(id).checklist.map((i) => i.rule);
const pdf = () => ({ name: "doc.pdf", size: 900 });
const road = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
  incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", ...more } as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the road carriage's documents (TR-01, TR-02)", () => {
  it("by road to a post inland the vehicle's papers are asked; a change of truck adds the chain's contracts, the power of attorney and the onward vehicle's papers, and goes with them", () => {
    const id = road();
    expect(rules(id)).toContain("M-VEHDOC-TRANSIT");
    expect(rules(id)).not.toContain("M-HANDOVER-CHAIN");
    COMMANDS.setCarriage(st, imp, id, { handover: true });
    expect(file(id).handover).toBe(true);
    expect(rules(id)).toEqual(expect.arrayContaining(["M-HANDOVER-CHAIN", "M-HANDOVER-POA", "M-HANDOVER-VEHDOC"]));
    COMMANDS.setCarriage(st, imp, id, { handover: false });
    expect(rules(id)).not.toContain("M-HANDOVER-POA");
    // (at a border crossing the vehicle's papers are good to add, not asked; by sea no truck changes)
    const border = road({ country: "GE", post: "verkhny_lars" });
    expect(rules(border)).not.toContain("M-VEHDOC-TRANSIT");
    const sea = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["8414510000"], share: true, payment: "open", billKind: "paper" } as NewShipment) as string;
    expect(() => COMMANDS.setCarriage(st, imp, sea, { handover: true })).toThrow(/change of truck/);
  });

  it("the chain of carriers runs from whoever ordered the carriage to the carrier that delivers, each carrier the next contract's customer; a gap fails it", () => {
    const id = road();
    COMMANDS.setCarriage(st, imp, id, { handover: true });
    expect(chainCheck(st, file(id))).toMatchObject({ key: "carriers", state: "pending" });
    const row = file(id).checklist.find((i) => i.rule === "M-HANDOVER-CHAIN")!.key;
    COMMANDS.submitDocument(st, imp, id, row, pdf(), "member", undefined, { number: "TR-1", orderedBy: "ООО «Горизонт»", carriedBy: "Anadolu Lojistik A.S." } as Entered);
    COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: "TR-3", orderedBy: "ООО «ТрансВосток»", carriedBy: "ИП Петров" } as Entered);
    expect(chainCheck(st, file(id))).toMatchObject({ state: "fail" });
    COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: "TR-2", orderedBy: "Anadolu Lojistik AS", carriedBy: "ТрансВосток" } as Entered);
    const c = carrierChain(st, file(id));
    expect(c.whole).toBe(true);
    expect(chainCheck(st, file(id))!.detail.en).toBe("From whoever ordered the carriage to the carrier that delivers: ООО «Горизонт» → Anadolu Lojistik A.S. → ООО «ТрансВосток» → ИП Петров");
    // (no change of truck: no chain to hold)
    COMMANDS.setCarriage(st, imp, id, { handover: false });
    expect(chainCheck(st, file(id))).toBeUndefined();
  });
});

describe("one item in parts (TR-03)", () => {
  it("in several consignments the decision, the notification and the specification are asked; the components check holds the lines, the heading, the term and the decision's number", () => {
    const id = road({ eta: "2026-10-20" });
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
    COMMANDS.setParts(st, imp, id, "one");
    expect(rules(id)).toContain("B-PARTS-SPEC");
    expect(rules(id)).not.toContain("B-PARTS-DECISION");
    COMMANDS.setParts(st, imp, id, "several");
    expect(rules(id)).toEqual(expect.arrayContaining(["B-PARTS-SPEC", "B-PARTS-DECISION", "B-PARTS-NOTICE"]));
    expect(partsCheck(st, file(id))).toMatchObject({ key: "parts", state: "pending" });
    const key = (rule: string) => file(id).checklist.find((i) => i.rule === rule)!.key;
    COMMANDS.submitDocument(st, imp, id, key("B-PARTS-DECISION"), pdf(), "member", undefined, { number: "10013000/150926/КР-0042", itemCode: "8414510000", validUntil: "2027-09-15" } as Entered);
    expect(partsCheck(st, file(id))).toMatchObject({ state: "pass" });
    FORM.submitDocument(st, broker, id, key("B-PARTS-NOTICE"), pdf(), "member", undefined, { number: "УВ-1", decisionNo: "10013000/150926/КР-0041" } as Entered);
    expect(partsCheck(st, file(id))).toMatchObject({ state: "fail", detail: { en: "The notification of planned supplies names decision 10013000/150926/КР-0041; the decision on the file is 10013000/150926/КР-0042" } });
    // (the decision's term before the goods arrive, and a code outside the list ст. 392 ч. 3 gives)
    file(id).eta = "2027-10-01T00:00:00.000Z";
    expect(partsCheck(st, file(id))!.detail.en).toMatch(/The decision's term ends on .*, before the goods arrive on/);
    expect(decisionGiven("8414510000")).toBe(true);
    expect(decisionGiven("8704101000")).toBe(true);
    expect(decisionGiven("8704210000")).toBe(false);
    expect(decisionGiven("9406101000")).toBe(false);
    expect(decisionGiven("9405420039")).toBe(false);
  });
});

describe("several invoices in one carriage (TR-04)", () => {
  it("the summary specification lists every confirmed invoice line with its invoice, in Russian, and totals the value per currency", () => {
    const id = road();
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
    const line = (hs: string, en: string, ru: string, value: number) => ({ hs, desc: { en, ru }, qty: 2, unit: "PCE", unitPrice: value / 2, value, origin: "TR", packages: 3, grossKg: 1500, netKg: 1400 });
    const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
    FORM.submitDocument(st, sup, id, inv, pdf(), "link", undefined, { number: "INV-A", currency: "USD", incoterm: "DAP", total: 1000, lines: [line("8414510000", "Press frame", "Рама пресса", 1000)] } as Entered);
    expect(summarySpec(st, file(id))).toBeUndefined();
    COMMANDS.addInvoice(st, imp, id);
    const second = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!.key;
    FORM.submitDocument(st, sup, id, second, pdf(), "link", undefined, { number: "INV-B", currency: "EUR", incoterm: "DAP", total: 500, lines: [line("8414510000", "Hydraulic unit", "Гидроагрегат", 500)] } as Entered);
    const spec = summarySpec(st, file(id))!;
    expect(spec.rows.map((r) => [r.invoice, r.desc, r.currency, r.value])).toEqual([["INV-A", "Рама пресса", "USD", 1000], ["INV-B", "Гидроагрегат", "EUR", 500]]);
    expect(spec).toMatchObject({ invoices: 2, packages: 6, grossKg: 3000, values: [{ currency: "USD", value: 1000 }, { currency: "EUR", value: 500 }] });
    expect(summarySpecCsv(spec).split("\n")[1]).toMatch(/^1;INV-A;.*;Рама пресса;8414510000;2;PCE;3;1500;1000;USD$/);
  });
});
