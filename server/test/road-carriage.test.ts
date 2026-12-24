import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { docsOf, ownerOf } from "@core/engine";
import { INCOTERM_RULES } from "@core/incoterms";
import { carrierChain, chainCheck, partyKey, trucksOf, vehicleCheck, componentFeature, componentFiles, decisionGiven, earlierComponentDecls, partsAsked, partsCheck, partsSeveral } from "@core/road";
import { box44, componentTotals } from "@core/filing";
import { seed } from "@core/seed";
import { SPEC_WIDTHS, summarySpec, summarySpecTable } from "@core/summary-spec";
import { xlsxOf } from "../../web/src/lib/xlsx-write";
import { workbookSheets } from "../src/lib/xlsx";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { withProducts } from "./products";

// Анжелика's points of 14 December (docs/NEXT-STEPS.md TR-01 to TR-04): the road carrier's documents under customs
// transit, a change of truck on the way and its chain of carriers, one item in parts under its classification decision,
// and the summary specification of several invoices. One test per fact.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const rules = (id: string) => file(id).checklist.map((i) => i.rule);
const pdf = () => ({ name: "doc.pdf", size: 900 });
const road = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
  incoterm: "DAP", codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", ...more }) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the road carriage's documents (TR-01, TR-02)", () => {
  it("the carrier's own papers go to the forwarder, else to whoever contracts the carriage under the terms (FD-01, Incoterms 2020 A4/B4)", () => {
    const parties = { importer: "gorizont", exporter: "ningbo" };
    const owners = Object.fromEntries(Object.keys(INCOTERM_RULES).map((rule) => [rule, ownerOf("carriage", { ...parties, incoterm: `${rule} Kazan` })]));
    expect(owners).toEqual({ EXW: "gorizont", FCA: "gorizont", FAS: "gorizont", FOB: "gorizont", CFR: "ningbo", CIF: "ningbo", CPT: "ningbo", CIP: "ningbo", DAP: "ningbo", DPU: "ningbo", DAT: "ningbo", DDP: "ningbo" });
    expect(ownerOf("carriage", { ...parties, forwarder: "fwd", incoterm: "FCA Kazan" })).toBe("fwd");
    // on a file: every row of the carrier's own papers, under FCA with no forwarder, is the importer's
    const id = road({ incoterm: "FCA Ningbo" });
    COMMANDS.setCarriage(st, imp, id, { handover: true });
    const carrierRows = file(id).checklist.filter((i) => st.rules.find((r) => r.id === i.rule)?.owner === "carriage");
    expect(carrierRows.length).toBeGreaterThan(3);
    expect(new Set(carrierRows.map((i) => i.owner))).toEqual(new Set(["gorizont"]));
  });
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
    const sea = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["8414510000"], share: true, payment: "open", billKind: "paper" }) as NewShipment) as string;
    expect(() => COMMANDS.setCarriage(st, imp, sea, { handover: true })).toThrow(/change of truck/);
  });

  it("the importer and its broker mark a change of truck, before or after the Union's border; the declaration names the truck at the border and the one on arrival (box 21, box 18)", () => {
    const id = road();
    expect(() => COMMANDS.setCarriage(st, sup, id, { handover: true })).toThrow(/importer or its customs broker/);
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
    COMMANDS.setCarriage(st, broker, id, { handover: true, inUnion: true });
    expect(file(id)).toMatchObject({ handover: true, handoverInUnion: true });
    const cmr = { plate: "34 ABC 123", trailer: "34 TR 456" };
    expect(trucksOf(st, file(id), cmr)).toMatchObject({ atBorder: "34 ABC 123 / 34 TR 456", onArrival: "34 ABC 123 / 34 TR 456" });
    const row = file(id).checklist.find((i) => i.rule === "M-HANDOVER-VEHDOC")!.key;
    COMMANDS.submitDocument(st, imp, id, row, pdf(), "member", undefined, { number: "STS-1", plate: "А123ВС77", trailer: "34 TR 456" } as Entered);
    expect(trucksOf(st, file(id), cmr)).toMatchObject({ atBorder: "34 ABC 123 / 34 TR 456", onArrival: "А123ВС77 / 34 TR 456" });
    // (changed before the border: the onward truck crossed it)
    COMMANDS.setCarriage(st, imp, id, { handover: true, inUnion: false });
    expect(trucksOf(st, file(id), cmr)).toMatchObject({ atBorder: "А123ВС77 / 34 TR 456", onArrival: "А123ВС77 / 34 TR 456" });
    COMMANDS.setCarriage(st, imp, id, { handover: false });
    expect(file(id).handoverInUnion).toBeUndefined();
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
    // (names as contracts write them: a legal form in full or short, Cyrillic or Latin, a sole trader by initials or in
    // full; a forwarder that contracts each leg; the same contract twice: one chain, FD-02)
    expect(partyKey("Общество с ограниченной ответственностью «ТрансВосток»")).toBe(partyKey("TransVostok LLC"));
    expect(partyKey("ИП Петров П.П.")).toBe(partyKey("Индивидуальный предприниматель Петров Петр Петрович"));
    COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: "TR-2", orderedBy: "Anadolu Lojistik AS", carriedBy: "ТрансВосток" } as Entered);
    COMMANDS.addDocument(st, imp, id, "CARRCONTRACT", pdf(), { number: "TR-4", orderedBy: "ООО «Горизонт»", carriedBy: "Kaya Nakliyat" } as Entered);
    expect(chainCheck(st, file(id))).toMatchObject({ state: "pass", detail: { en: expect.stringContaining("ООО «Горизонт» → Kaya Nakliyat") } });
    // (no change of truck: no chain to hold)
    COMMANDS.setCarriage(st, imp, id, { handover: false });
    expect(chainCheck(st, file(id))).toBeUndefined();
  });
});

describe("the carrier's right to the vehicle (TR-01)", () => {
  it("a vehicle on lease waits for its lease, one on a power of attorney for the power of attorney; the carrier's own needs neither", () => {
    const id = road();
    expect(rules(id)).not.toContain("M-VEHLEASE");
    const row = file(id).checklist.find((i) => i.rule === "M-VEHDOC-TRANSIT")!.key;
    COMMANDS.submitDocument(st, imp, id, row, pdf(), "member", undefined, { number: "STS-1", plate: "A123BC77", held: "own" } as Entered);
    expect(vehicleCheck(st, file(id))).toBeUndefined();
    COMMANDS.addDocument(st, imp, id, "VEHDOC", pdf(), { number: "STS-2", plate: "AB1234 77", held: "lease" } as Entered);
    expect(vehicleCheck(st, file(id))).toMatchObject({ key: "vehicle", state: "pending" });
    COMMANDS.addDocument(st, imp, id, "VEHLEASE", pdf(), { number: "AR-7" } as Entered);
    expect(vehicleCheck(st, file(id))).toMatchObject({ state: "pass" });
    COMMANDS.addDocument(st, imp, id, "VEHDOC", pdf(), { number: "STS-3", held: "poa" } as Entered);
    expect(vehicleCheck(st, file(id))!.detail.ru).toContain("доверенность");
    expect(vehicleCheck(st, file(id))).toMatchObject({ state: "pending" });
  });
});

describe("one item in parts (TR-03)", () => {
  it("is asked at the opening only for goods that can come so, and in several consignments only where customs gives the decision", () => {
    expect([partsAsked(["8414510000"]), partsAsked(["9405420039"]), partsAsked(["9403600000"]), partsAsked(["3808911000"]), partsAsked(["1006300000"])]).toEqual([true, true, true, false, false]);
    expect([partsSeveral(["8414510000"]), partsSeveral(["9405420039"]), partsSeveral(["9406101000", "8414510000"])]).toEqual([true, false, true]);
    expect(() => road({ codes: ["3808911000"], parts: "one" })).toThrow(/Only machinery, equipment/);
    expect(() => road({ codes: ["9405420039"], parts: "several" })).toThrow(/no classification decision/);
    const lamps = road({ codes: ["9405420039"], parts: "one" });
    expect([file(lamps).parts, file(lamps).partsLast]).toEqual(["one", undefined]);
    const last = road({ parts: "last" });
    expect([file(last).parts, file(last).partsLast]).toEqual(["several", true]);
  });

  it("in several consignments the decision, the notification and the specification are asked; the components check holds the lines, the heading, the term and the decision's number", () => {
    const one = road({ eta: "2026-10-20", parts: "one" });
    expect(rules(one)).toContain("B-PARTS-SPEC");
    expect(rules(one)).not.toContain("B-PARTS-DECISION");
    const id = road({ eta: "2026-10-20", parts: "several" });
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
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
    // (the decision is the declarant's, each component declared to one customs office: ТК ЕАЭС ст. 117 п. 3, RL-02)
    file(id).eta = "2026-10-20";
    const notice = docsOf(st, file(id), "PLANNOTICE").at(-1)!;
    notice.decisionNo = "10013000/150926/КР-0042";
    const dec = docsOf(st, file(id), "CLASSDEC").at(-1)!;
    dec.holderInn = "7714052367";
    expect(partsCheck(st, file(id))).toMatchObject({ state: "pass" });
    dec.holderInn = "7700000001";
    expect(partsCheck(st, file(id))!.detail.en).toMatch(/^The decision was issued to the company with taxpayer number 7700000001; the declarant's is 7714052367/);
    dec.holderInn = "7714052367"; dec.declPost = "10013160";
    file(id).declaration.tempNo = "10132110/011026/5000001";
    expect(partsCheck(st, file(id))!.detail.en).toMatch(/^The decision names customs office 10013160 for the declarations; this one is registered at 10132110/);
  });

  it("a component's declaration: box 7, the earlier components' declarations, the decision and the notification in box 44, and the item's totals on the last", () => {
    const component = (no: string, last: boolean) => {
      const id = road({ eta: "2026-10-20", parts: last ? "last" : "several" });
      if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
      const key = (rule: string) => file(id).checklist.find((i) => i.rule === rule)!.key;
      COMMANDS.submitDocument(st, imp, id, key("B-PARTS-DECISION"), pdf(), "member", undefined, { number: "10013000/150926/КР-0042", date: "2026-09-15", itemCode: "8414510000" } as Entered);
      FORM.submitDocument(st, broker, id, key("B-PARTS-NOTICE"), pdf(), "member", undefined, { number: "УВ-1", date: "2026-09-20", decisionNo: "10013000/150926/КР-0042" } as Entered);
      const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
      FORM.submitDocument(st, sup, id, inv, pdf(), "link", undefined, { number: `INV-${no}`, currency: "USD", incoterm: "DAP", total: 1000,
        lines: [{ hs: "8414510000", desc: { en: "Press frame", ru: "Рама пресса" }, qty: 1, unit: "pcs", unitPrice: 1000, value: 1000, origin: "TR", packages: 1, grossKg: 500, netKg: 450 }] } as Entered);
      return id;
    };
    const first = component("A", false);
    file(first).declaration.tempNo = "10132110/011026/5000001";
    const last = component("B", true);
    expect([componentFeature(file(first)), componentFeature(file(last))]).toEqual(["ОКТ", "ЗПК"]);
    expect(componentFiles(st, file(last)).map((x) => x.id)).toEqual([first]);
    expect(earlierComponentDecls(st, file(last))).toEqual(["10132110/011026/5000001"]);
    expect(componentTotals(st, file(first))).toBeUndefined();
    expect(componentTotals(st, file(last))).toMatchObject({ files: 2, grossKg: 1000, netKg: 900, invoice: [{ amount: 2000, currency: "USD" }] });
    expect(box44(st, file(last)).map((b) => b.line.ru)).toEqual(expect.arrayContaining(["05012/1 10013000/150926/КР-0042 ОТ 15.09.2026", "05031/1 УВ-1 ОТ 20.09.2026"]));
    // (customs' decision amending it: the decision as first taken, then the amendment, 05014)
    const key = file(last).checklist.find((i) => i.rule === "B-PARTS-DECISION")!.key;
    COMMANDS.submitDocument(st, imp, last, key, pdf(), "member", undefined, { number: "10013000/011026/КР-0050", date: "2026-10-01", itemCode: "8414510000" } as Entered);
    expect(box44(st, file(last)).map((b) => b.line.ru)).toEqual(expect.arrayContaining(["05012/1 10013000/150926/КР-0042 ОТ 15.09.2026", "05014/1 10013000/011026/КР-0050 ОТ 01.10.2026"]));
    expect(componentFiles(st, file(last)).map((x) => x.id)).toEqual([first]);
    expect(partsCheck(st, file(last))).toMatchObject({ state: "pass" });
  });
});

describe("several invoices in one carriage (TR-04)", () => {
  it("the summary specification lists every confirmed invoice line with its invoice, origin, net weight and declaration item, in Russian, totals the value per currency, and saves as an Excel file", () => {
    const id = road();
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
    const line = (hs: string, en: string, ru: string, value: number) => ({ hs, desc: { en, ru }, qty: 2, unit: "PCE", unitPrice: value / 2, value, origin: "TR", packages: 3, grossKg: 1500, netKg: 1400 });
    const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
    FORM.submitDocument(st, sup, id, inv, pdf(), "link", undefined, { number: "INV-A", currency: "USD", incoterm: "DAP", total: 1000, lines: [line("8414510000", "Press frame", "Рама пресса", 1000)] } as Entered);
    expect(summarySpec(st, file(id))).toBeUndefined();
    // (a second supplier's, loaded in the same truck: one invoice per supplier, the owner, 24 December 2026)
    COMMANDS.addInvoice(st, imp, id, "jebel");
    const second = file(id).checklist.find((i) => i.type === "INV" && i.part === 2)!.key;
    FORM.submitDocument(st, { org: "jebel", person: "p-rashid" }, id, second, pdf(), "link", undefined, { number: "INV-B", currency: "EUR", incoterm: "DAP", total: 500, lines: [line("8414510000", "Hydraulic unit", "Гидроагрегат", 500)] } as Entered);
    const spec = summarySpec(st, file(id))!;
    expect(spec.rows.map((r) => [r.invoice, r.desc, r.origin, r.netKg, r.item, r.currency, r.value])).toEqual([["INV-A", "Рама пресса", "TR", 1400, 1, "USD", 1000], ["INV-B", "Гидроагрегат", "TR", 1400, 1, "EUR", 500]]);
    expect(spec).toMatchObject({ invoices: 2, packages: 6, grossKg: 3000, netKg: 2800, values: [{ currency: "USD", value: 1000 }, { currency: "EUR", value: 500 }] });
    // (the workbook: numbers as numbers, the code as text, the unit in Russian; PS-01, RL-08)
    const [sheet] = workbookSheets(Buffer.from(xlsxOf("Спецификация", summarySpecTable(spec), SPEC_WIDTHS)));
    expect(sheet.rows[0].cells.map((c) => c.text)).toEqual(expect.arrayContaining(["№ товара в ДТ", "Страна происхождения", "Вес нетто, кг"]));
    expect(sheet.rows[1].cells.map((c) => [c.text, c.num])).toEqual([["1", true], ["1", true], ["INV-A", false], ["01.10.2026", false], ["Рама пресса", false], ["8414510000", false], ["TR", false],
      ["2", true], ["шт.", false], ["3", true], ["1500", true], ["1400", true], ["1000", true], ["USD", false]]);
  });
});
