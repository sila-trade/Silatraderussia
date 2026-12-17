import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { stepDetail, stepRank, stepsOf } from "@core/process";
import { cmpDate } from "@core/engine";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { guideBy, guideSteps } from "@core/file-page";
import { laterWords } from "@core/item-words";
import { homeStart } from "../../web/src/lib/format";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The import's steps on a file (process.ts stepsOf) in the order the trade runs the file's own choices in
// (workflow/flows.ts): the broker's appointment where it was signed or is due, never first by default; what each step
// says it does follows the payment, the bill, the financing and who arranges the clearance.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const steps = (id: string) => stepsOf(file(id), now, true, st.bankSets ?? [], st.docs);
const keys = (id: string) => steps(id).map((x) => x.key);
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD",
  incoterm: "FOB Ningbo", codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more }) as NewShipment) as string;
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
// (the broker accepts the shipment, then the importer signs its appointment for it)
const sign = (id: string) => { COMMANDS.acceptShipment(st, as("tpartner"), id); COMMANDS.appointBroker(st, imp, "tpartner", true, id); };
const later = (days: number) => { now += days * 86_400_000; setEnv({ fabricate: false, now: () => now }); };
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
// (what a party is told on a file, as its own view of it reads)
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
};
const told = (org: string, id: string) => planOf(org, id)?.title;
const before = (id: string, a: string, b: string) => expect(keys(id).indexOf(a as never)).toBeLessThan(keys(id).indexOf(b as never));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("the file's steps, in the order the trade runs its choices", () => {
  it("a reader who can't see when the transport document came in still reads the loading after the order and the supplier's documents done that day (D380)", () => {
    // (run H: the broker, before the importer sent the documents on, read "Loading and the sea waybill" first, dated by
    // the sailing day alone, above the order's acceptance and the supplier's documents done that same day)
    const id = open({ etd: AT.slice(0, 10), payment: "advance", incoterm: "CFR Big Port of Saint Petersburg" });
    later(0.01);
    COMMANDS.answerOrder(st, sup, id, true);
    // (the supplier's documents and the bill in, as the broker sees them: without the sale's payment papers, and with
    // none of the documents in hand, nor their history)
    const s = { ...file(id), events: [], checklist: file(id).checklist.filter((i) => !["PROFORMA", "SETTLE"].includes(i.type))
      .map((i) => (["INV", "PL", "BL", "FREIGHT", "INS"].includes(i.type) ? { ...i, state: "checked" as const } : i)) };
    const done = stepsOf(s, now, true, [], {}).filter((x) => x.state === "done").map((x) => x.key);
    expect(done.indexOf("shipping")).toBeGreaterThan(done.indexOf("order"));
    expect(done.indexOf("order")).toBeGreaterThanOrEqual(0);
  });

  it("the sailing day typed in a date field, kept as Moscow's midnight, still reads after that day's order and documents (manual run 2)", () => {
    // (run 2, 15 November: the forwarder typed the sailing day, kept as 21:00 the day before in UTC; the broker, without
    // the proforma's step that holds the order above it on the importer's file, read the loading first)
    const id = open({ etd: "2026-09-30T21:00:00.000Z", payment: "open", incoterm: "FOB Jebel Ali" });
    later(0.01);
    COMMANDS.answerOrder(st, sup, id, true);
    const s = { ...file(id), events: [], checklist: file(id).checklist.filter((i) => !["PROFORMA"].includes(i.type))
      .map((i) => (["INV", "PL", "BL", "FREIGHT"].includes(i.type) ? { ...i, state: "checked" as const } : i)) };
    const done = stepsOf(s, now, true, [], {}).filter((x) => x.state === "done").map((x) => x.key);
    expect(done.indexOf("order")).toBeGreaterThanOrEqual(0);
    expect(done.indexOf("shipping")).toBeGreaterThan(done.indexOf("order"));
  });

  it("every party reads the file's steps in the one order the whole file has them (manual run 2)", () => {
    // (run 2, 15 November: open account, FOB, the importer's forwarder booking; the order, the proforma, the supplier's
    // documents and the sailing all on one day, the sailing typed in a date field. The importer read the order first;
    // the broker, shown neither the proforma nor when the documents came in, read the loading first)
    const id = open({ etd: undefined, eta: undefined, forwarder: "severput", payment: "open", incoterm: "FOB Ningbo" });
    later(0.01);
    COMMANDS.answerOrder(st, sup, id, true);
    later(0.01);
    FORM.submitDocument(st, sup, id, item(id, "PROFORMA").key, pdf("pi2"), "link", undefined, { number: "PI-2", currency: "USD", total: 9000 });
    for (const t of ["INV", "PL"]) { const it = item(id, t); if (it && it.owner === "ningbo") { later(0.01); FORM.submitDocument(st, sup, id, it.key, pdf(`d${t}`), "link", undefined, { number: `${t}-2`, currency: "USD", total: 9000 }); } }
    later(0.01);
    const day = new Date(now).toISOString().slice(0, 10);
    COMMANDS.updateDates(st, as("severput"), id, homeStart(day), homeStart(new Date(now + 20 * 86_400_000).toISOString().slice(0, 10)));
    COMMANDS.acceptShipment(st, as("tpartner"), id);
    const whole = steps(id).map((x) => x.key);
    for (const org of ["gorizont", "tpartner", "severput", "ningbo"]) {
      const v = viewFor(st, org), seen = v.shipments.find((x) => x.id === id);
      if (!seen) continue;
      const mine = guideSteps(v, seen, org, now).map((x) => x.key), at = mine.map((k) => whole.indexOf(k)).filter((i) => i >= 0);
      expect(at, `${org}: ${mine.join(" > ")} against ${whole.join(" > ")}`).toEqual([...at].sort((x, y) => x - y));
    }
    // and the order is the trade's: the order's acceptance before the loading
    expect(whole.indexOf("order")).toBeLessThan(whole.indexOf("shipping"));
  });

  it("the credit before the proforma is no bar: usually after it, and said as asked without it once it was (M1210 A-02)", () => {
    const id = open({ payment: "lc", bank: "severny" } as Partial<NewShipment>);
    const lc = () => item(id, "LC");
    expect(laterWords(lc(), file(id), st).ru).toMatch(/^Обычно после поступления документа «.*» от .*, можно и сейчас$/);
    file(id).wentAhead = [{ step: "bank:lc", at: AT, org: "gorizont", by: "p-sokolova", open: [{ code: "no_proforma", reason: { en: "", ru: "" } }] }];
    expect(laterWords(lc(), file(id), st).ru).toMatch(/^Запрошен без документа «/);
  });

  it("the broker's appointment stands where it is due until signed: just before the declaration, not first", () => {
    const id = open();
    expect(keys(id).at(-2)).toBe("papers");
    expect(keys(id).at(-1)).toBe("declaration");
  });

  it("signed as the file opens, it is the file's first step; signed later, it stands where it was signed", () => {
    // (the importer's papers for the declaration: its broker's appointment and the contract the goods are bought under)
    const contract = (id: string) => FORM.submitDocument(st, imp, id, item(id, "CONTRACT").key, pdf(`c${id}`), "link", undefined, { number: "RU-77/2026" });
    const first = open();
    sign(first);
    // due once the invoice is in, and sent before it: the row says it may go now (QA LB-04)
    expect(laterWords(item(first, "CONTRACT"), file(first), st).ru).toMatch(/^Можно представить сразу, не дожидаясь документа «/);
    contract(first);
    expect(keys(first)[0]).toBe("papers");
    const second = open();
    later(2);
    FORM.submitDocument(st, sup, second, item(second, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 9000 });
    later(2);
    sign(second);
    contract(second);
    before(second, "proforma", "papers");
    // and the finished steps are dated by when they finished, so the dates run forward
    const done = steps(second).filter((x) => x.state === "done").map((x) => Date.parse(x.when!));
    expect(done).toEqual([...done].sort((a, b) => a - b));
  });

  it("until the deal stands the supplier and whoever books the carriage wait: neither step is under way", () => {
    const state = (id: string, k: string) => steps(id).find((x) => x.key === k)!.state;
    const deal = open();
    expect([state(deal, "supplier"), state(deal, "shipping")]).toEqual(["upcoming", "upcoming"]);
    const lc = open({ payment: "lc" });
    expect([state(lc, "supplier"), state(lc, "shipping")]).toEqual(["upcoming", "upcoming"]);
  });

  it("under a credit: the credit before the supplier's documents and the loading, the payment before the arrival", () => {
    const id = open({ payment: "lc" });
    // (the importer applies for it, its bank issues it: the supplier's proforma is in the step, not the supplier)
    expect(steps(id).find((x) => x.key === "credit")!.who).not.toContain("ningbo");
    expect(steps(id).find((x) => x.key === "credit")!.who[0]).toBe("gorizont");
    before(id, "credit", "supplier");
    before(id, "credit", "shipping");
    before(id, "shipping", "payment");
    before(id, "supplier", "payment");
    // (the delivery order is issued against the original bill the bank releases once paid: КТМ РФ ст. 148, 158)
    before(id, "payment", "arrival");
  });

  it("paid in advance: the payment before the supplier's documents and the loading", () => {
    const id = open({ payment: "advance" });
    before(id, "advance", "supplier");
    before(id, "advance", "shipping");
  });

  it("what each step says it does follows the file's choices", () => {
    const id = open();
    // a paper bill outside the banks: its originals by courier; through the banks, released by the bank
    expect(stepDetail(file(id), "arrival").en).toMatch(/by courier/);
    // (released as the file is paid: a credit's issuing bank once reimbursed, a collection's against payment or acceptance)
    expect(stepDetail({ ...file(id), payment: "lc" }, "arrival").en).toMatch(/issuing bank releases the originals to the importer once it is reimbursed/);
    expect(stepDetail({ ...file(id), payment: "cad", collection: "da" }, "arrival").en).toMatch(/releases the originals against acceptance of the draft/);
    expect(stepDetail({ ...file(id), payment: "cad" }, "arrival").en).not.toMatch(/acceptance/);
    // the financing asked of the importer's bank, decided by it under its own reference
    const credit = { ...file(id), payment: "lc" as const };
    expect(stepDetail(credit, "payment").en).not.toMatch(/trust receipt|drawdown/);
    // the clearance arranged by another party: it names the brokerage, the importer signs
    expect(stepDetail({ ...file(id), clearance: { by: "severput", as: "forwarder", at: AT } }, "papers").en).toMatch(/^The forwarder arranges the clearance and names the brokerage/);
    expect(stepDetail(file(id), "papers").en).toMatch(/^Your appointment of your broker, signed once in Sila, covers this shipment/);
    // the supplier's documents: before the goods ship; under a credit by the last day to present them; on a file
    // opened after the goods left, for goods on their way
    expect(stepDetail(file(id), "supplier").en).toMatch(/before the goods ship/);
    expect(stepDetail(credit, "supplier").en).toMatch(/by the last day to present them under the credit/);
    expect(stepDetail({ ...file(id), shippedAtOpening: true }, "supplier").en).toMatch(/^The goods have shipped/);
    // paid in advance: whether more is owed later is the sale's own, never a step of Sila's
    expect(stepDetail({ ...file(id), payment: "advance" }, "advance").en).not.toMatch(/balance/);
  });

  it("before the goods are loaded, whoever owes the transport document is told to send it once they are", () => {
    // (the seller books under C terms and names the line, which issues the bill once it has the goods)
    const id = open({ incoterm: "CFR Saint Petersburg", payment: "open" });
    FORM.submitDocument(st, sup, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 9000 });
    COMMANDS.askLine(st, sup, id, "pearl");
    expect(told("pearl", id)).toBe("Issue the bill of lading once the goods are loaded");
    // (and the seller isn't told the line is sending it meanwhile)
    expect(planOf("ningbo", id)?.body).not.toMatch(/Pearl Eurasia Line is sending/);
    // (the importer booking under EXW, the dates on the file: it tells the seller when its carrier collects)
    const exw = open({ incoterm: "EXW Ningbo", payment: "open" });
    FORM.submitDocument(st, sup, exw, item(exw, "PROFORMA").key, pdf("pi2"), "link", undefined, { number: "PI-2", currency: "USD", total: 9000 });
    // (its certificate of conformity sent, to every regulation the lamps' rows name: of its own acts, the one in Sila
    // leads, and this is about the booking's words)
    const coc = file(exw).checklist.find((i) => i.type === "COC" && i.owner === "gorizont");
    if (coc) FORM.submitDocument(st, { org: "gorizont", person: "p-sokolova" }, exw, coc.key, pdf("coc"), "member", undefined, { number: "ЕАЭС RU C-CN.АБ12.В.00001/26", regs: "ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019" });
    expect(told("gorizont", exw)).toBe("Tell Ningbo Everbright Lighting when your carrier collects the goods");
  });

  it("a file opened once the goods left asks for what was due before from the day it opened; one opened before is late once the ship date passes", () => {
    // (opened on 1 October for goods that shipped on 25 September: nothing overdue from before Sila was asked)
    const late = open({ etd: "2026-09-25", eta: "2026-10-15" });
    expect(file(late).shippedAtOpening).toBe(true);
    expect(file(late).checklist.filter((i) => i.dueAt && i.dueAt.slice(0, 10) < AT.slice(0, 10))).toEqual([]);
    // (opened before the goods left, the ship date then moved back past: the supplier's documents are late)
    const early = open({ etd: "2026-10-10", eta: "2026-10-30" });
    COMMANDS.updateDates(st, imp, early, "2026-09-29T06:00:00.000Z");
    expect(item(early, "INV").dueAt!.slice(0, 10) < AT.slice(0, 10)).toBe(true);
  });

  it("a step the broker does says so while no broker has the file: never \"you\" alone", () => {
    const id = open({ broker: undefined });
    const v = viewFor(st, "gorizont"), seen = v.shipments.find((x) => x.id === id)!;
    const by = (key: string) => { const x = guideSteps(v, seen, "gorizont", now).find((y) => y.key === key)!; return guideBy(v, seen, "gorizont", x)?.ru; };
    expect(by("declaration")).toBe("Кто выполняет: таможенный представитель (пока не выбран) и вы");
  });

  it("a file opened once the goods left asks the supplier for its shipping documents first: the deal is behind it", () => {
    for (const payment of ["open", "cad", "advance"] as const) {
      const late = open({ etd: "2026-09-25", eta: "2026-10-15", payment, ...(payment === "cad" ? { collection: "dp" } : {}) });
      const t = told("ningbo", late) ?? "";
      expect(t, payment).not.toMatch(/proforma/i);
      expect(item(late, "PROFORMA")?.dueAt, payment).toBeUndefined();
    }
  });

  it("dates sort earliest first and one not known yet last, whatever the locale's order of symbols and digits", () => {
    const xs = [{ d: "2026-10-02" }, { d: undefined }, { d: "2026-10-01" }, { d: "2026-10-01T09:00:00.000Z" }];
    expect(xs.sort((a, b) => cmpDate(a.d, b.d)).map((x) => x.d)).toEqual(["2026-10-01", "2026-10-01T09:00:00.000Z", "2026-10-02", undefined]);
  });

  it("of two documents due the same day, the broker's appointment comes last, as it does in the steps", () => {
    for (const t of ["PROFORMA", "LC", "INV", "BL", "DO"]) expect(stepRank({ type: "MANDATE" })).toBeGreaterThan(stepRank({ type: t as never }));
  });
});
