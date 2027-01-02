import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { FORM } from "./form";
import { exportGaps, recheck, runChecks, sealsAgree } from "@core/engine";
import { docFields } from "@core/doc-fields";
import { briefOf } from "@core/brief";
import { signalsOf } from "@core/signals";
import { packedLines } from "@core/filing";
import { statedNetKg } from "@core/valuation";
import { viewFor } from "@core/view";
import { correctionsOpen } from "@core/procedure";
import { sentBack } from "@core/rows";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Doc, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { REGISTRY } from "../src/core/registry";
import { rulesCoo } from "./coo";
import { withProducts } from "./products";

// The checks on a file's documents, as the real product runs them: each document holds only what its own sender
// stated, each check passes when the documents agree and fails on the one that doesn't, and sending one document never
// changes another. (The packing list goes in before the invoice: an invoice giving each line's packages and weights
// stands for one still to send, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257;
// and the certificate of origin, which goods from China need
// only where someone asks for one, is asked for by the importer.)

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
const supplier = { org: "ningbo", person: "p-chen" }, importer = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const docOf = (type: string) => st.docs[itemOf(type).doc!] as Doc;
const check = (key: string) => runChecks(st, file()).find((c) => c.key === key)!;

// the goods as the supplier's documents state them
const GOODS = [
  { desc: "LED panel lights 600x600 mm, 40 W", hs: "9405420039", qty: 2400, unit: "pcs", unitPrice: 9.8, netKg: 6240, grossKg: 6860, packages: 240 },
  { desc: "LED bulbs E27, 12 W", hs: "8539520001", qty: 18000, unit: "pcs", unitPrice: 0.92, netKg: 1980, grossKg: 2340, packages: 150 },
  { desc: "Aluminium fittings and drivers", hs: "9405990008", qty: 3000, unit: "sets", unitPrice: 2.7, netKg: 1520, grossKg: 1700, packages: 60 },
];
const line = (g: (typeof GOODS)[number], over: object = {}) => ({ desc: { en: g.desc }, hs: g.hs, qty: g.qty, unit: g.unit, unitPrice: g.unitPrice,
  value: Math.round(g.qty * g.unitPrice * 100) / 100, netKg: g.netKg, grossKg: g.grossKg, packages: g.packages, origin: "CN", ...over }) as NonNullable<Entered["lines"]>[number];
// (the invoice states the goods' origin, certified by the exporter: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23;
// графы 31, 35 и 38 ДТ, Решение КТС № 257)
const INV: Entered = { number: "NB-INV-26-0091", currency: "USD", incoterm: "CFR Saint Petersburg", lines: GOODS.map((g) => line(g)) };
const PL: Entered = { number: "NB-PL-26-0091", lines: GOODS.map((g) => line(g, { qty: 0, unitPrice: 0, value: 0 })) };
const COO: Entered = { number: "CCPIT-NB-26-44120", issuedIn: "CN", issuingBody: "CCPIT Ningbo", lines: GOODS.map((g) => line(g, { hs: g.hs.slice(0, 6), qty: 0, unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0 })) };
const send = (type: string, e: Entered) => FORM.submitDocument(st, supplier, FILE, itemOf(type).key, { name: `${type}.pdf`, size: 1000 }, "link", undefined, structuredClone(e));
// a correction, as in the product: the importer sends the document back and its sender sends a new version (one the
// checks sent back already is only sent again: it isn't sent back twice, policy.ts canReturn)
const resend = (type: string, e: Entered) => { if (!sentBack(itemOf(type))) COMMANDS.returnItem(st, importer, FILE, itemOf(type).key, { en: "Check it" }); send(type, e); };
const copy = (d: Doc) => JSON.parse(JSON.stringify(d));
const askCoo = () => rulesCoo(st, FILE);

describe("the checks on a file's documents", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

  it("each document holds only what its sender stated: nothing from the file or from another document", () => {
    send("PL", { number: "NB-PL-26-0091", lines: [line(GOODS[0], { qty: 0, unitPrice: 0, value: 0, hs: "" })] });
    send("INV", INV);
    const pl = docOf("PL");
    // the packing list gave one line and no currency, incoterm or total: it holds none of the invoice's
    expect(pl.lines).toHaveLength(1);
    expect(pl.currency).toBeUndefined();
    expect(pl.incoterm).toBeUndefined();
    expect(pl.total).toBeUndefined();
    expect(pl.packages).toBe(240);
    expect(pl.grossKg).toBe(6860);
  });

  // (QA DCT-08, DCT-04: both were read under a credit only, and an invoice made out to another company, insured for EUR 100
  // under CIF at USD 23,520, passed on an open account)
  it("the invoice made out to the importer, and under CIF or CIP its insurance for 110 % in its currency, whatever the payment", () => {
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = (k: string) => runChecks(st, s()).find((x) => x.key === k);
    const imp = st.orgs.gorizont.name.en;
    FORM.submitDocument(st, supplier, id, s().checklist.find((i) => i.type === "INV")!.key, { name: "inv.pdf", size: 1000 }, "link", undefined,
      { number: "NB-INV-26-0107", currency: "USD", incoterm: "CIF Saint Petersburg", total: 23520, buyerName: "Kolos Foods Co.", lines: [line(GOODS[0])] });
    const inv = st.docs[s().checklist.find((i) => i.type === "INV")!.doc!];
    expect(c("buyer")).toMatchObject({ state: "warn", docs: [inv.id] });
    expect(c("buyer")!.detail.en).toBe(`The invoice is made out to Kolos Foods Co., not the importer ${imp}`);
    // (a flag, the invoice isn't sent back)
    expect(s().checklist.find((i) => i.type === "INV")!.state).not.toBe("needs_correction");
    // the importer's name, its case and legal form aside: it stands
    inv.buyerName = `${imp.toUpperCase()} LLC`;
    expect(c("buyer")).toMatchObject({ state: "pass" });
    // the insurance: in the invoice's currency, for at least 110 % of it (Incoterms 2020 CIF A5); a flag, the deal's matter
    FORM.addDocument(st, supplier, id, "INSCERT", { name: "ins.pdf", size: 900 }, { number: "MC-26-0107", currency: "EUR", total: 100 });
    const ins = Object.values(st.docs).find((d) => d.type === "INSCERT" && d.shipment === id)!;
    expect(c("insurance")).toMatchObject({ state: "warn", docs: [ins.id] });
    expect(c("insurance")!.detail.en).toBe("The insurance is in EUR, but the invoice is in USD");
    ins.currency = "USD";
    expect(c("insurance")!.detail.en).toMatch(/^The insurance covers USD 100(\.00)?, under the 110 % of the invoice CIF calls for \(USD 25,872(\.00)?\)$/);
    ins.total = 25872;
    expect(c("insurance")).toMatchObject({ state: "pass" });
    // under CFR the seller insures nothing: no check
    s().incoterm = "CFR Saint Petersburg"; inv.incoterm = "CFR Saint Petersburg";
    expect(c("insurance")).toBeUndefined();
  });

  // (QA DCT-03: the contract's amount, currency, term and Incoterms rule were kept and read by no check: an invoice of USD
  // 23,520 under CIF, dated after a contract of EUR 1,000 under FOB had run out, passed)
  it("the invoice against the contract: within its term, in its currency, its amount and its Incoterms rule; a flag", () => {
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = () => runChecks(st, s()).find((x) => x.key === "contract");
    const key = (t: string) => s().checklist.find((i) => i.type === t)!.key;
    FORM.submitDocument(st, importer, id, key("CONTRACT"), { name: "contract.pdf", size: 1000 }, "member", undefined,
      { number: "GT-NB-25/07", date: "2025-01-15", currency: "EUR", total: 1000, validUntil: "2026-01-01", incoterm: "FOB Shanghai" });
    FORM.submitDocument(st, supplier, id, key("INV"), { name: "inv.pdf", size: 1000 }, "link", undefined,
      { number: "NB-INV-26-0108", date: "2026-09-30", currency: "USD", incoterm: "CIF Saint Petersburg", total: 23520, lines: [line(GOODS[0])] });
    const contract = st.docs[s().checklist.find((i) => i.type === "CONTRACT")!.doc!], inv = st.docs[s().checklist.find((i) => i.type === "INV")!.doc!];
    expect(c()).toMatchObject({ state: "warn", docs: [inv.id, contract.id] });
    expect(c()!.detail.en).toMatch(/dated 30 Sept? 2026, after contract GT-NB-25\/07 ran out on 1 Jan 2026/);
    expect(c()!.detail.en).toMatch(/in USD, the contract in EUR/);
    expect(c()!.detail.en).toMatch(/CIF, the contract FOB/);
    // in its term, currency and rule, but for more than it: said too
    contract.validUntil = "2027-12-31"; contract.currency = "USD"; contract.incoterm = "CIF Saint Petersburg";
    expect(c()!.detail.en).toMatch(/^The invoice's USD 23,520(\.00)? is more than contract GT-NB-25\/07's USD 1,000(\.00)?$/);
    contract.total = 50000;
    expect(c()).toMatchObject({ state: "pass" });
    // the same rule at another place (A3-07, графа 20): said; a place told another way ("Saint Petersburg Port") isn't another
    contract.incoterm = "CIF Novorossiysk";
    expect(c()).toMatchObject({ state: "warn" });
    expect(c()!.detail.en).toMatch(/^The invoice is under CIF Saint Petersburg, the contract CIF Novorossiysk$/);
    contract.incoterm = "CIF Saint Petersburg Port";
    expect(c()).toMatchObject({ state: "pass" });
    // an invoice dated before its contract: a flag that asks whether the contract reaches back, never an error (В-30, ГК РФ ст. 425 п. 2)
    contract.date = "2026-11-20"; inv.date = "2026-10-12";
    expect(c()).toMatchObject({ state: "warn" });
    expect(c()!.detail.en).toMatch(/dated 12 Oct 2026, before contract GT-NB-25\/07 of 20 Nov 2026: check that the contract covers it/);
    expect(c()!.detail.ru).toMatch(/раньше контракта GT-NB-25\/07 от 20 нояб/);
    contract.date = "2025-01-15";
    expect(c()).toMatchObject({ state: "pass" });
    // (flagged, never sent back: the deal's terms are the parties', customs reads them)
    expect(s().checklist.find((i) => i.type === "INV")!.state).not.toBe("needs_correction");
  });

  // (QA RC-11: an import contract of 3 million roubles or more is registered with the authorised bank, and box 44 states
  // its unique number with it; the registration is the bank's, so Sila only flags a missing number)
  it("a contract of 3 million roubles or more at the day's rate asks its unique number (УНК); a smaller one asks nothing", () => {
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = () => runChecks(st, s()).find((x) => x.key === "unk");
    FORM.submitDocument(st, importer, id, s().checklist.find((i) => i.type === "CONTRACT")!.key, { name: "contract.pdf", size: 1000 }, "member", undefined,
      { number: "GT-NB-26/03", date: "2026-03-01", currency: "RUB", total: 1_000_000, validUntil: "2027-12-31", incoterm: "CIF Saint Petersburg" });
    const contract = st.docs[s().checklist.find((i) => i.type === "CONTRACT")!.doc!];
    expect(c()).toBeUndefined();
    contract.total = 4_500_000;
    expect(c()).toMatchObject({ state: "warn", docs: [contract.id] });
    expect(c()!.detail.ru).toMatch(/^Сумма контракта по курсу Банка России на дату заключения контракта или последнего изменения его суммы — [\d\s\u00a0]+(,\d\d)?\s?₽: импортный контракт на сумму от 3 млн рублей ставится на учет/);
    contract.unk = "26030001/1481/0000/2/1";
    expect(c()).toMatchObject({ state: "pass" });
    expect(c()!.detail.ru).toBe("У контракта есть УНК 26030001/1481/0000/2/1: он указывается в графе 44 ДТ вместе с контрактом");
  });

  // (sugar's code turns on the day: flagged with the day's code, never held, QA RF-10)
  it("a sugar line declared under another period's or band's code is flagged with the code of the day", () => {
    // (a day before the arrivals it names: a passed arrival is read as today, and the code of the day with it)
    setEnv({ now: () => Date.parse("2026-12-07T09:00:00.000Z") });
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "BR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["1701131011"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = () => runChecks(st, s()).find((x) => x.key === "sugar");
    s().eta = "2026-12-10T08:00:00.000Z";
    expect(c()).toMatchObject({ state: "warn", docs: [] });
    expect(c()!.detail.ru).toBe("1701 13 101 1: при ввозе 10 дек. 2026 г. код — 1701 13 103 5 (ввоз с 1 августа по 31 декабря, среднемесячная цена сахара-сырца на Нью-Йоркской бирже за октябрь 2026 г. по данным ЕЭК — 445,74 долл. США за 1 т)");
    s().lines[0].hs = "1701131035";
    expect(c()).toMatchObject({ state: "pass" });
    // February 2027: the period's subheading is known, the band waits for December's price
    s().eta = "2027-02-10T08:00:00.000Z";
    expect(c()).toMatchObject({ state: "warn" });
    s().lines[0].hs = "1701131012";
    expect(c()).toMatchObject({ state: "pending" });
    expect(c()!.detail.ru).toMatch(/^Среднемесячную цену сахара-сырца за декабрь 2026 г\. ЕЭК публикует до 15-го числа/);
  });

  it("an invoice that codes a line differently keeps the file's code, and the declared check shows the difference", () => {
    // opened from the EAEU tariff: a fungicide; the supplier's invoice prints an insecticide's code
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "DE", post: "spb", exporter: "ningbo", currency: "EUR", incoterm: "CIF", payment: "open", billKind: "swb", share: true, codes: ["3808928000"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const inv = s().checklist.find((i) => i.type === "INV")!;
    const fungicide = { desc: { en: "Fungicide, azoxystrobin 250 g/L SC" }, qty: 8000, unit: "l", unitPrice: 14.2, value: 113600, netKg: 8800, grossKg: 9520, packages: 400, origin: "DE" };
    FORM.submitDocument(st, supplier, id, inv.key, { name: "inv.pdf", size: 1000 }, "link", undefined, { number: "RAC-INV-1", currency: "EUR", incoterm: "CIF Saint Petersburg", lines: [{ ...fungicide, hs: "3808918000" }] });
    // the classification stays the file's: the supplier's paper doesn't re-classify the goods or change the approvals
    expect(s().lines[0].hs).toBe("3808928000");
    expect(s().lines[0].qty).toBe(8000);
    expect(s().checklist.some((i) => i.type === "COA")).toBe(false);
    // (flagged for the importer and its broker, whose classification it is; nothing goes back for it: the owner, 8 November)
    const c = runChecks(st, s()).find((x) => x.key === "declared")!;
    expect(c.state).toBe("warn");
    expect(s().checklist.find((i) => i.type === "INV")!.state).toBe("checked");
    expect(c.detail.en).toContain("380891");
    expect(c.detail.en).toContain("380892");
    // the same invoice on another file too: it goes back for that alone, the code staying a flag
    const again = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "DE", post: "spb", exporter: "ningbo", currency: "EUR", incoterm: "CIF", payment: "open", billKind: "swb", share: true, codes: ["3808928000"] })) as string;
    const it2 = st.shipments.find((x) => x.id === again)!.checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, again, it2.key, { name: "inv2.pdf", size: 1000 }, "link", undefined, { number: "RAC-INV-1", currency: "EUR", incoterm: "CIF Saint Petersburg", lines: [{ ...fungicide, hs: "3808918000" }] });
    const reason = st.shipments.find((x) => x.id === again)!.checklist.find((i) => i.type === "INV")!.reason!.en;
    expect(reason).toContain(id);
    expect(reason).not.toContain("380891");
    // two of the invoice's lines under one line of the file: both keep their code, neither takes the file's other one
    const two = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "DE", post: "spb", exporter: "ningbo", currency: "EUR", incoterm: "CIF", payment: "open", billKind: "swb", share: true, codes: ["3808928000", "3808918000"] })) as string;
    const it3 = st.shipments.find((x) => x.id === two)!.checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, supplier, two, it3.key, { name: "inv3.pdf", size: 1000 }, "link", undefined, { number: "RAC-INV-3", currency: "EUR", incoterm: "CIF Saint Petersburg", lines: [{ ...fungicide, hs: "3808928000" }, { ...fungicide, desc: { en: "Fungicide, 500 g/L SC" }, hs: "3808928000" }] });
    expect(st.shipments.find((x) => x.id === two)!.lines.map((l) => l.hs)).toEqual(["3808928000", "3808928000"]);
  });

  it("sending or correcting one document never changes another", () => {
    send("PL", PL); send("INV", INV); askCoo(); send("COO", COO);
    const before = { inv: copy(docOf("INV")), pl: copy(docOf("PL")), coo: copy(docOf("COO")) };
    // the packing list is corrected: the invoice and the certificate stay as their senders stated them
    resend("PL", { ...PL, number: "NB-PL-26-0091-A", lines: GOODS.map((g) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: g.grossKg + 10 })) });
    expect(copy(st.docs[before.inv.id])).toEqual(before.inv);
    expect(copy(st.docs[before.coo.id])).toEqual(before.coo);
    expect(docOf("PL").version).toBe(2);
    // a corrected invoice stating fewer fields holds only those: the earlier version's total and incoterm don't carry over
    resend("INV", { number: "NB-INV-26-0091-A", currency: "USD", lines: [line(GOODS[0])] });
    const v2 = docOf("INV");
    expect(v2.total).toBe(23520);
    expect(v2.incoterm).toBeUndefined();
    expect(copy(st.docs[before.inv.id])).toEqual(before.inv);
    expect(copy(st.docs[before.coo.id])).toEqual(before.coo);
  });

  it("weights and packages: pass when the invoice, packing list and transport document agree; fail on the one that doesn't", () => {
    send("PL", PL); send("INV", INV);
    expect(check("weights").state).toBe("pass");
    resend("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: i === 0 ? g.grossKg + 400 : g.grossKg })) });
    const c = check("weights");
    expect(c.state).toBe("fail");
    expect(c.docs).toContain(docOf("PL").id);
  });

  it("weights and packages, two documents that differ: both go back to their senders, and the first corrected clears both", () => {
    send("PL", PL);
    send("INV", { ...INV, lines: GOODS.map((g, i) => line(g, { grossKg: i === 0 ? g.grossKg + 400 : g.grossKg, packages: i === 0 ? g.packages + 10 : g.packages })) });
    expect(check("weights").state).toBe("fail");
    expect([itemOf("INV").state, itemOf("PL").state]).toEqual(["needs_correction", "needs_correction"]);
    // each sender reads what the other document states
    expect(itemOf("PL").reason?.en).toBe(check("weights").detail.en);
    // the Arabic names what each document states without a verb that would have to agree with the document's name
    // the invoice corrected to the packing list's figures: both pass
    resend("INV", INV);
    expect([itemOf("INV").state, itemOf("PL").state, check("weights").state]).toEqual(["checked", "checked", "pass"]);
  });

  it("weights and packages: a document stating no weights is no party to it", () => {
    send("PL", PL);
    send("INV", { ...INV, lines: GOODS.map((g) => line(g, { grossKg: 0, netKg: 0, packages: 0 })) });
    expect(itemOf("PL").state).toBe("checked");
  });

  it("weights and packages: with three documents, the one that disagrees with the other two goes back alone", () => {
    send("PL", PL); send("INV", INV);
    const bl = file().checklist.find((i) => ["BL", "AWB", "CMR"].includes(i.type));
    expect(bl).toBeDefined();
    send(bl!.type, { number: "BL-0091", packages: 999, grossKg: 1 });
    expect(check("weights").state).toBe("fail");
    expect([itemOf("INV").state, itemOf("PL").state, itemOf(bl!.type).state]).toEqual(["checked", "checked", "needs_correction"]);
    // the same where the bill's row holds a sea waybill: it goes back, not the invoice and packing list (demo-3 run)
    st = seed(AT); file().billKind = "swb";
    send("PL", PL); send("INV", INV);
    send(bl!.type, { number: "SWB-0091", packages: 999, grossKg: 1 });
    expect(docOf(bl!.type).type).toBe("SWB");
    expect([itemOf("INV").state, itemOf("PL").state, itemOf(bl!.type).state]).toEqual(["checked", "checked", "needs_correction"]);
    // an invoice that states the packages alone is no party to a weight it doesn't state: the two that differ go back
    // (same run: it went back beside the packing list and the waybill)
    st = seed(AT); file().billKind = "swb";
    send("PL", PL); send("INV", { ...INV, lines: INV.lines!.map((l) => ({ ...l, grossKg: 0, netKg: 0 })) });
    send(bl!.type, { number: "SWB-0092", packages: GOODS.reduce((n, g) => n + g.packages, 0), grossKg: 1 });
    expect([itemOf("INV").state, itemOf("PL").state, itemOf(bl!.type).state]).toEqual(["checked", "needs_correction", "needs_correction"]);
  });

  it("cargo shut out: the bill states the packages left behind, which warns and sends nothing back; the bill is no party to the weights then (QA CF-08)", () => {
    send("PL", PL); send("INV", INV);
    const bl = file().checklist.find((i) => ["BL", "AWB", "CMR"].includes(i.type))!.type;
    const total = GOODS.reduce((n, g) => n + g.packages, 0);
    // (a bill that carries them all: nothing shut out)
    send(bl, { number: "BL-0091", packages: total });
    expect(check("shut-out")).toBeUndefined();
    // (a bill that carries 50 fewer, the rest shut out: warned, not sent back, and the bill's lesser weights no mismatch)
    resend(bl, { number: "BL-0091-A", packages: total - 50, grossKg: 1, shutOut: 50, shutOutBill: "BL-0091-B" });
    expect(check("shut-out")).toMatchObject({ state: "warn", docs: [docOf(bl).id] });
    expect(check("shut-out").detail.en).toMatch(/states 50 packages.+bill BL-0091-B/);
    expect(check("weights").state).toBe("pass");
    expect(itemOf(bl).state).toBe("checked");
    // (the packages it carries and the ones it left behind are all the invoice holds: fewer, and it is a difference)
    resend(bl, { number: "BL-0091-C", packages: total - 50, shutOut: 40 });
    expect(check("weights").state).toBe("fail");
  });

  it("weights and packages: either sender can correct, whichever document was wrong", () => {
    // the packing list is in heavier than the invoice: both go back
    send("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: i === 0 ? g.grossKg + 400 : g.grossKg })) });
    send("INV", INV);
    expect([itemOf("INV").state, itemOf("PL").state]).toEqual(["needs_correction", "needs_correction"]);
    // a new invoice stating the same weights: its sender stands by them, so the packing list is the one to correct
    resend("INV", { ...INV, number: "NB-INV-26-0091-B" });
    expect([itemOf("INV").state, itemOf("PL").state, check("weights").state]).toEqual(["checked", "needs_correction", "fail"]);
    // the packing list corrected: both pass
    send("PL", PL);
    expect([itemOf("INV").state, itemOf("PL").state, check("weights").state]).toEqual(["checked", "checked", "pass"]);
  });

  it("what a check caught before the declaration stays on the file once put right, and the post's integrity brief counts it", () => {
    send("INV", { ...INV, lines: GOODS.map((g, i) => line(g, i ? {} : { value: 99 })) });
    expect([check("math").state, itemOf("INV").state]).toEqual(["fail", "needs_correction"]);
    send("INV", INV);
    expect([check("math").state, itemOf("INV").state]).toEqual(["pass", "checked"]);
    expect(Object.keys(file().caught ?? {})).toContain("math");
    const g = briefOf(st, [file()], Date.parse(AT));
    expect([g.problems.math, g.caught >= 1]).toEqual([1, true]);
  });

  it("weights: under a kilogram apart is rounding (DOCDEX 241); a kilogram or more is a difference, however small a share", () => {
    send("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: i === 0 ? g.grossKg + 0.7 : g.grossKg })) });
    send("INV", INV);
    expect(check("weights").state).toBe("pass");
    resend("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: i === 0 ? g.grossKg + 30 : g.grossKg })) });
    expect(check("weights").state).toBe("fail");
  });

  it("weights: the net weight is compared between the documents that state it (графа 38), and one function gives a line's net to the declaration and to the value checks", () => {
    send("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, netKg: i === 0 ? g.netKg + 560 : g.netKg })) });
    send("INV", INV);
    expect(check("weights").state).toBe("fail");
    expect(check("weights").detail.en).toMatch(/10,300 kg net/);
    // (the packing list's net, where it states one, is the line's for the declaration)
    expect(statedNetKg({ netKg: 6240 }, { netKg: 6800 })).toBe(6800);
    expect(statedNetKg({ netKg: 6240 }, { netKg: 0 })).toBe(6240);
    expect(statedNetKg({ netKg: 6240 })).toBe(6240);
    expect(packedLines(st, file(), file().lines).lines[0].netKg).toBe(6800);
  });

  it("a certificate on the consignment states other packages or net weight than the packing list: a warning that sends nothing back", () => {
    send("PL", PL);
    send("INV", INV);
    expect(check("cover-weights")).toBeUndefined();
    const hc = { ...docOf("PL"), id: "D-HC", type: "VET" as const, covers: { packages: 450, netKg: 9740 } } as Doc;
    st.docs[hc.id] = hc; file().checklist.push({ ...itemOf("PL"), key: "x-vet", type: "VET", doc: hc.id } as never);
    expect(check("cover-weights")).toBeUndefined();
    hc.covers = { packages: 440, netKg: 9740 };
    expect(check("cover-weights")).toMatchObject({ state: "warn", docs: ["D-HC", docOf("PL").id] });
    // (a permit covers a quota, not these packages: no weights asked of it)
    const permit = { ...hc, id: "D-PERMIT", type: "IMPPERMIT" as const, covers: { packages: 1, netKg: 1 } } as Doc;
    st.docs[permit.id] = permit; file().checklist.push({ ...itemOf("PL"), key: "x-permit", type: "IMPPERMIT", doc: permit.id } as never);
    hc.covers = { packages: 450, netKg: 9740 };
    expect(check("cover-weights")).toBeUndefined();
    hc.covers = { packages: 450, netKg: 9000 };
    expect(check("cover-weights").detail.en).toMatch(/9,000 kg net, and the packing list states/);
  });

  it("a check only flags: its documents go back to their senders, but the declaration's approval isn't held; a document sent back by hand holds it", () => {
    send("PL", { ...PL, lines: GOODS.map((g, i) => line(g, { qty: 0, unitPrice: 0, value: 0, grossKg: i === 0 ? g.grossKg + 30 : g.grossKg })) });
    send("INV", INV);
    expect([itemOf("INV").state, itemOf("PL").state]).toEqual(["needs_correction", "needs_correction"]);
    const broker = file().broker!;
    expect(correctionsOpen(st, file(), broker)).toEqual([]);
    // an invoice whose sums don't add up: back to its sender, the approval not held either
    resend("INV", { ...INV, total: 99999 });
    expect([check("math").state, itemOf("INV").state]).toEqual(["fail", "needs_correction"]);
    expect(correctionsOpen(st, file(), broker)).toEqual([]);
    askCoo(); send("COO", COO);
    COMMANDS.returnItem(st, importer, FILE, itemOf("COO").key, { en: "Check it" });
    expect(correctionsOpen(st, file(), broker).map((i) => i.type)).toEqual(["COO"]);
  });

  it("the export declaration against the invoice, on the same basis: one currency, each value on its Incoterms rule", () => {
    send("INV", INV);
    const declare = (over: Partial<Doc>) => {
      const s = file(), id = "DOC-EXPORT-TEST";
      st.docs[id] = { id, type: "EXPORTDECL", number: "CN-EXP-26-1", date: AT, at: AT, version: 1, fingerprint: "x", source: "link", currency: "USD",
        lines: INV.lines!.map((l) => ({ ...l, desc: l.desc })), ...over } as Doc;
      if (!s.docs.includes(id)) s.docs.push(id);
      return exportGaps(st, s)!;
    };
    // no rule stated: FOB-type; the invoice is CFR, so it may be higher, never lower
    expect(declare({}).values).toEqual([]);
    const lower = declare({ lines: INV.lines!.map((l, i) => ({ ...l, value: i === 0 ? l.value + 500 : l.value })) });
    expect(lower.values.map((g) => g.hs)).toEqual(["940542"]);
    expect(lower.under).toHaveLength(1);
    // on the same rule: equal to rounding, so a higher invoice is a difference too
    expect(declare({ incoterm: "CFR Saint Petersburg", lines: INV.lines!.map((l, i) => ({ ...l, value: i === 0 ? l.value - 0.4 : l.value })) }).values).toEqual([]);
    const higher = declare({ incoterm: "CFR Saint Petersburg", lines: INV.lines!.map((l, i) => ({ ...l, value: i === 0 ? l.value - 50 : l.value })) });
    expect(higher.values).toHaveLength(1);
    expect(higher.under).toEqual([]);
    // in another currency, only the goods and their quantities are compared
    const cny = declare({ currency: "CNY", lines: INV.lines!.map((l) => ({ ...l, value: l.value * 7 })) });
    expect([cny.valued, cny.values]).toEqual([false, []]);
    const qty = declare({ lines: INV.lines!.map((l, i) => ({ ...l, qty: i === 1 ? l.qty + 1 : l.qty })) });
    expect(qty.qty.map((g) => g.hs)).toEqual(["853952"]);
  });

  it("invoice arithmetic: a line or a total that doesn't add up fails", () => {
    send("INV", INV);
    expect(check("math").state).toBe("pass");
    resend("INV", { ...INV, total: 99999 });
    expect(check("math").state).toBe("fail");
    resend("INV", { ...INV, lines: [line(GOODS[0], { value: 1 }), ...INV.lines!.slice(1)] });
    expect(check("math").state).toBe("fail");
  });

  it("invoice arithmetic agrees to the currency's smallest unit: a cent in dollars, a millime in Tunisian dinars", () => {
    const [first, ...rest] = INV.lines!;
    const sum = (ls: typeof rest) => ls.reduce((a, l) => a + l.value, 0);
    // a line 40 cents out, the total following it: no longer within half a dollar's slack
    const off = { ...first, value: first.qty * first.unitPrice + 0.4 };
    send("INV", { ...INV, lines: [off, ...rest], total: sum([off, ...rest]) });
    expect(check("math").state).toBe("fail");
    // a price with more decimals than the currency, its amount rounded to the cent: agrees
    const priced = { ...first, qty: 3, unitPrice: 3.333, value: 10.0 };
    resend("INV", { ...INV, lines: [priced, ...rest], total: sum([priced, ...rest]) });
    expect(check("math").state).toBe("pass");
    // in Tunisian dinars, a total one millime out
    resend("INV", { ...INV, currency: "TND", lines: [first, ...rest], total: sum([first, ...rest]) + 0.001 });
    expect(check("math").state).toBe("fail");
  });

  it("HS codes: a line the invoice gives no code for, or the same goods' shorter code, keeps the file's; another code is flagged, never sent back", () => {
    send("INV", INV);
    expect(check("hs").state).toBe("pass");
    const code = INV.lines![0].hs;
    resend("INV", { ...INV, lines: [line(GOODS[0], { hs: "" }), ...INV.lines!.slice(1)] });
    expect(check("hs").state).toBe("pass");
    resend("INV", { ...INV, lines: [line(GOODS[0], { hs: code.slice(0, 10) }), ...INV.lines!.slice(1)] });
    expect(check("hs").state).toBe("pass");
    // a supplier's own code that isn't a line of the EAEU tariff (its country's national digits): the file declares its
    // own line, so it is flagged and the invoice isn't sent back (the owner, 8 November; run E on Test, 10 November)
    resend("INV", { ...INV, lines: [line(GOODS[0], { hs: "9999999999" }), ...INV.lines!.slice(1)] });
    expect(check("hs").state).toBe("warn");
    expect(check("hs").detail.en).toMatch(/^9999999999 on the invoice isn't a line of the EAEU tariff: the file declares its own/);
    expect(itemOf("INV").state).not.toBe("needs_correction");
    expect(file().lines[0].hs).toBe(code);
  });

  it("an invoice line the file has none for, coded by the supplier's own twelve digits, takes the file's line under its heading (D349)", () => {
    // run E on Test: the file opened with one line (shop shelving); the invoice lists two kinds of shelving, both printed
    // 9403.20.90.00.00 by the Chinese supplier, which is no line of the EAEU tariff
    const own = `${GOODS[0].hs.slice(0, 6)}999999`;
    // (the importer's lines, as it gave them opening the file: estimates the invoice's lines replace)
    file().lines = file().lines.map((l) => ({ ...l, estimate: true as const }));
    send("INV", { ...INV, lines: [...INV.lines!, line(GOODS[0], { desc: { en: "LED panel lights 300x1200 mm, 36 W" }, hs: own, qty: 100, unitPrice: 10, value: 1000 })] });
    expect(file().lines.map((l) => l.hs)).toEqual([...GOODS.map((g) => g.hs), GOODS[0].hs]);
    // as a shorter code of the same goods: the invoice's line reads the file's code, nothing goes back, nothing is held
    expect(docOf("INV").lines!.at(-1)!.hs).toBe(GOODS[0].hs);
    expect(check("hs").state).toBe("pass");
    expect(itemOf("INV").state).not.toBe("needs_correction");
  });

  it("declared: the packing list and the certificate of origin name the codes the invoice does", () => {
    send("PL", PL); send("INV", INV); askCoo(); send("COO", COO);
    expect(check("declared").state).toBe("pass");
    resend("COO", { ...COO, lines: [{ ...COO.lines![0], hs: "940541" }, ...COO.lines!.slice(1)] });
    // (a code is flagged, naming the certificate, and nothing goes back for it: the owner, 8 November)
    const c = check("declared");
    expect(c.state).toBe("warn");
    expect(c.docs).toEqual([docOf("COO").id]);
  });

  it("origin: the invoice and the certificate of origin name the same country for each line", () => {
    send("INV", INV); askCoo(); send("COO", COO);
    expect(check("origin").state).toBe("pass");
    resend("COO", { ...COO, lines: [{ ...COO.lines![0], origin: "VN" }, ...COO.lines!.slice(1)] });
    const c = check("origin");
    expect(c.state).toBe("fail");
    expect(c.docs).toEqual([docOf("COO").id]);
  });

  it("duplicate: the same supplier's invoice number on an earlier file fails the later file; another supplier's doesn't", () => {
    send("INV", INV);
    expect(check("duplicate").state).toBe("pass");
    // a later file carrying the same invoice
    const later = structuredClone(file());
    Object.assign(later, { id: "SF-26-9999", createdAt: new Date(Date.parse(file().createdAt) + 864e5).toISOString() });
    st.shipments.push(later);
    const dup = () => runChecks(st, later).find((c) => c.key === "duplicate")!;
    expect(dup().state).toBe("fail");
    expect(dup().detail.en).toContain(FILE);
    // the earlier file is flagged too, naming the later one, whichever file the invoice reached first; nothing of its goes
    // back (QA DR-07: both read "only on this file" when the invoice reached the newer file first)
    expect(check("duplicate")).toMatchObject({ state: "warn", detail: { en: `Invoice NB-INV-26-0091 is also on file ${later.id}, opened after this one` } });
    expect(itemOf("INV").state).not.toBe("needs_correction");
    // the same number with an invisible character, a soft hyphen, another dash or "_", or Cyrillic letters for the Latin
    // ones, is the same paper; another number isn't (QA DR-06)
    const row = later.checklist.find((i) => i.type === "INV")!;
    const as = (number: string) => { st.docs["DOC-AS-TYPED"] = { ...copy(docOf("INV")), id: "DOC-AS-TYPED", number }; row.doc = "DOC-AS-TYPED"; return dup().state; };
    expect(["NB-INV-26\u200B-0091", "NB\u00ADINV\u201326_0091", "nb inv 26/0091", "N\u0412-INV-26-0091"].map(as)).toEqual(["fail", "fail", "fail", "fail"]);
    expect(as("NB-INV-26-0092")).toBe("pass");
    // another supplier's invoice that happens to carry the same number is no duplicate
    as("NB-INV-26-0091");
    later.exporter = "mumbai";
    expect(dup().state).toBe("pass");
  });

  // (QA RD-15: one PDF was taken as the contract and again as the proforma, both rows checked)
  it("one and the same file sent for two documents of the file: customs sees which", () => {
    const same = (type: string, e: Entered) => FORM.submitDocument(st, supplier, FILE, itemOf(type).key, { name: `${type}.pdf`, size: 1000, sha256: "f".repeat(64) }, "link", undefined, structuredClone(e));
    const signal = () => signalsOf(st, file()).find((x) => x.key.startsWith("samefile-"));
    same("INV", INV);
    expect(signal()).toBeUndefined();
    same("PL", PL);
    expect(signal()).toMatchObject({ level: "medium" });
    expect(signal()!.text.en).toMatch(/invoice and packing list: one and the same file/i);
  });

  it("duplicate: every paper issued for one consignment, not only the invoice; each goes back with its own reason", () => {
    send("PL", PL); send("INV", INV); askCoo(); send("COO", COO);
    expect(check("duplicate").detail.en).toBe("None of the 3 documents is on another file");
    // a later file carrying the same papers
    const later = structuredClone(file());
    Object.assign(later, { id: "SF-26-9998", createdAt: new Date(Date.parse(file().createdAt) + 864e5).toISOString() });
    st.shipments.push(later);
    const dup = () => runChecks(st, later).find((c) => c.key === "duplicate")!;
    const c = dup();
    expect(c.state).toBe("fail");
    for (const x of ["Invoice NB-INV-26-0091", "packing list NB-PL-26-0091", "certificate of origin CCPIT-NB-26-44120"]) expect(c.detail.en).toContain(x);
    expect(c.detail.en).toMatch(new RegExp(`are also on file ${FILE}$`));
    // each row is sent back with its own paper, not the whole list
    later.checks = c ? [c] : [];
    recheck(st, later);
    const row = (t: string) => later.checklist.find((i) => i.type === t)!;
    expect(row("PL")).toMatchObject({ state: "needs_correction", reason: { en: `Packing list NB-PL-26-0091 is also on file ${FILE}` } });
    expect(row("COO").reason?.en).toBe(`Certificate of origin CCPIT-NB-26-44120 is also on file ${FILE}`);
    expect(row("INV").reason?.en).toBe(`Invoice NB-INV-26-0091 is also on file ${FILE}`);
    // customs, shown some of the papers or none, reads the reuse by the papers' numbers; so does their sender (QA LB-08,
    // LB-07: the check went with the papers customs wasn't shown, and the supplier read only "Sent")
    for (const org of ["fts", "ningbo"]) {
      const seen = viewFor(st, org).shipments.find((x) => x.id === later.id)!;
      expect(seen.checks.find((x) => x.key === "duplicate")).toMatchObject({ state: "fail", detail: c.detail });
    }
    // a sea waybill on the transport row goes back on that row
    const tr = later.checklist.find((i) => i.type === "BL")!;
    const swb = { ...copy(docOf("INV")), id: "DOC-SWB-REUSED", type: "SWB", number: "GRL26DMM0533", lines: undefined, consignee: "gorizont" };
    st.docs[swb.id] = swb; tr.doc = swb.id; tr.state = "checked";
    const earlier = file().checklist.find((i) => i.type === "BL")!;
    st.docs["DOC-SWB-FIRST"] = { ...swb, id: "DOC-SWB-FIRST" }; earlier.doc = "DOC-SWB-FIRST";
    later.checks = [dup()]; recheck(st, later);
    expect(tr.state).toBe("needs_correction");
    expect(tr.reason?.en).toMatch(new RegExp(`GRL26DMM0533 is also on file ${FILE}$`));
    // another supplier's file: its own invoice and packing list may carry the same numbers, but a certificate from the same
    // chamber with the same number is the same certificate
    later.exporter = "mumbai";
    expect(dup().docs.map((id) => st.docs[id].type)).toEqual(["COO"]);
    // another chamber's certificate that happens to carry the same number is not
    const coo = later.checklist.find((i) => i.type === "COO")!;
    const other = { ...copy(st.docs[coo.doc!]), id: "DOC-OTHER-CHAMBER", issuingBody: { en: "CCPIT Shanghai" } };
    st.docs[other.id] = other; coo.doc = other.id;
    expect(dup().state).toBe("pass");
    // papers on a cancelled file were never used
    later.exporter = file().exporter;
    expect(dup().state).toBe("fail");
    file().cancelled = { at: AT, by: "p-sokolova", reason: { en: "Opened twice" } };
    expect(dup().state).toBe("pass");
  });

  it("consignee: the transport document names the importer, which holds the licence; anyone else fails", () => {
    const bl = itemOf("BL");
    const by = { org: bl.owner, person: Object.values(st.people).find((x) => x.org === bl.owner && !x.left)!.id };
    FORM.submitDocument(st, by, FILE, bl.key, { name: "BL.pdf", size: 1000 }, by.org === "gorizont" ? "member" : "link", undefined, { number: "PGLU6284410350", consignee: "gorizont" });
    expect(check("consignee").state).toBe("pass");
    COMMANDS.returnItem(st, importer, FILE, bl.key, { en: "Check it" });
    FORM.submitDocument(st, by, FILE, bl.key, { name: "BL.pdf", size: 1000 }, by.org === "gorizont" ? "member" : "link", undefined, { number: "PGLU6284410350", consignee: "" });
    const c = check("consignee");
    expect(c.state).toBe("fail");
    expect(c.docs).toEqual([docOf("BL").id]);
  });

  it("the server takes a packing list's line with no code or origin, as the list states it; a file's own lines keep both", () => {
    const args = (lines: unknown[]) => ["SF-26-0412", "k-pl", { name: "PL.pdf", size: 1 }, "link", undefined, { number: "PL-1", lines }];
    const plLine = { ...line(GOODS[0], { qty: 0, unitPrice: 0, value: 0 }), hs: "", origin: "" };
    expect(REGISTRY.submitDocument!.args.safeParse(args([plLine])).success).toBe(true);
    expect(REGISTRY.submitDocument!.args.safeParse(args([{ ...plLine, hs: "94" }])).success).toBe(false);
    expect(REGISTRY.submitDocument!.args.safeParse(args([{ ...plLine, origin: "China" }])).success).toBe(false);
  });

  it("a document dated tomorrow in Russia is taken at any hour, as the sender's form allows; two days ahead is not", () => {
    // half past midnight in Russia: tomorrow is the 11th
    setEnv({ now: () => Date.parse("2026-10-09T21:30:00.000Z") });
    expect(() => send("PL", { ...PL, date: "2026-10-12T06:00:00.000Z" })).toThrow(/after today/);
    send("INV", { ...INV, date: "2026-10-11T06:00:00.000Z" });
    expect(docOf("INV").date).toBe("2026-10-11T06:00:00.000Z");
  });
});

describe("a transport document's references, by their own check digits", () => {
  it("ISO 6346 for a container, IATA's remainder by seven for an air waybill's serial", async () => {
    const { containerDigit, containerNo, containerOk, containerList, wagonOk, awbOk } = await import("@core/engine");
    // a Cyrillic look-alike letter is the Latin one, in the list and in the form of one number (A3-06); a wagon's and an air waybill's digits are the core's (A1-05)
    expect(containerNo("МSCU 1234-567")).toBe("MSCU1234567");
    expect(containerList("МSCU1234567, CSQU 305438-3")).toEqual(["MSCU1234567", "CSQU3054383"]);
    expect([wagonOk("62847728"), wagonOk("62847720"), wagonOk("6284772"), awbOk("12345675"), awbOk("12345670")]).toEqual([true, false, false, true, false]);
    // ISO 6346's own example: CSQU305438, check digit 3
    expect(containerDigit("CSQU305438")).toBe(3);
    expect(containerOk("CSQU3054383")).toBe(true);
    expect(containerOk("CSQU3054384")).toBe(false);
    // the fourth letter is the category, U, J or Z (QA DCT-01): PELA2647118's check digit holds, its category doesn't
    expect(containerDigit("PELA264711")).toBe(8);
    expect(containerOk("PELA2647118")).toBe(false);
  });

  it("an air waybill whose serial fails its check digit is flagged, never held: the next digit to look at is named", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); st = seed(AT);
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "CPT", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const awb = () => s().checklist.find((i) => i.type === "AWB")!;
    const refs = () => runChecks(st, s()).find((c) => c.key === "references");
    // 3301884 leaves 5 by seven: 512-33018842 was mistyped
    FORM.submitDocument(st, supplier, id, awb().key, { name: "AWB.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-02" } }, { number: "512-33018842" });
    expect(refs()).toMatchObject({ state: "warn" });
    expect(refs()!.detail.en).toContain("should be 5");
    COMMANDS.returnItem(st, importer, id, awb().key, { en: "Check it" });
    FORM.submitDocument(st, supplier, id, awb().key, { name: "AWB.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-02" } }, { number: "512-33018845" });
    expect(refs()).toMatchObject({ state: "pass" });
    // a digit short, and a flight that is no flight number: both said, never let through unread (QA DCT-02)
    COMMANDS.returnItem(st, importer, id, awb().key, { en: "Check it" });
    FORM.submitDocument(st, supplier, id, awb().key, { name: "AWB.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-02" } }, { number: "555-1234567", flight: "XX" });
    expect(refs()).toMatchObject({ state: "warn" });
    expect(refs()!.detail.en).toContain("has 11 digits, this one 10");
    expect(refs()!.detail.en).toMatch(/flight XX on the air waybill isn't the airline's code and up to four digits/i);
    // a forwarder numbers its own house bill: the airline's 11 digits and check digit are the master bill's (M1210 C-01)
    st.docs[awb().doc!].issuer = "severput";
    expect(refs()!.detail.en).not.toMatch(/has 11 digits|check digit/);
  });

  it("containers on any transport document, each read whole: four letters, the fourth U, J or Z, seven digits, the last the check digit", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); setEnv({ fabricate: false }); st = seed(AT);
    // by rail (QA DCT-01): the note's containers are checked as a bill's are, its wagons' eight digits left alone
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", currency: "USD", incoterm: "CPT Zabaikalsk", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const cim = s().checklist.find((i) => i.type === "CIM")!;
    FORM.submitDocument(st, supplier, id, cim.key, { name: "CIM.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-20" } },
      { number: "SMGS-26-0047713", consignee: "gorizont", container: "PELA2647118, PELU264711, MSKU12345678, 95012340, 52123451, 9501234, TGHU 812044-2", seal: "ЗПУ 0123456" });
    // the seals the note states, as a bill's are (QA DCT-09)
    expect(docFields("CIM").map((f) => f.key)).toContain("seal");
    expect(st.docs[cim.doc!]).toMatchObject({ seal: "ЗПУ 0123456" });
    const refs = runChecks(st, s()).find((c) => c.key === "references");
    expect(refs).toMatchObject({ state: "warn" });
    for (const c of ["PELA2647118", "PELU264711", "MSKU12345678"]) expect(refs!.detail.en).toMatch(new RegExp(`container ${c} on the rail consignment note isn't an ISO 6346 number`, "i"));
    // (a wagon whose eighth digit is its check passes, one that isn't says what it should be: OSJD leaflet О 913, A1-05)
    expect(refs!.detail.en).not.toContain("95012340");
    expect(refs!.detail.en).toMatch(/wagon 52123451 on the rail consignment note: its check digit should be 2/i);
    // a wagon's number of other than eight digits is said (QA DCT-09)
    expect(refs!.detail.en).toMatch(/wagon 9501234 on the rail consignment note isn't eight digits/i);
    expect(refs!.detail.en).not.toContain("TGHU8120442");
    // by road (QA DCT-05): the tractor's and the trailer's plates apart, each a registration number, and the day of loading
    const road = COMMANDS.createShipment(st, importer, withProducts({ mode: "land", country: "CN", post: "pogranichny", exporter: "ningbo", currency: "USD", incoterm: "CPT Pogranichny", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const r = () => st.shipments.find((x) => x.id === road)!;
    expect(docFields("CMR").map((f) => f.key)).toEqual(expect.arrayContaining(["plate", "trailer", "onBoard", "attached"]));
    FORM.submitDocument(st, supplier, road, r().checklist.find((i) => i.type === "CMR")!.key, { name: "CMR.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-05" } },
      { number: "CMR-26-0012", consignee: "gorizont", plate: "?? не помню", trailer: "AB 1234 25", onBoard: "2026-09-30", attached: "Invoice 26-0044, packing list" });
    const plates = runChecks(st, r()).find((c) => c.key === "references");
    expect(plates).toMatchObject({ state: "warn" });
    expect(plates!.detail.en).toMatch(/plate \?\? не помню on the .* isn't a registration number/i);
    expect(plates!.detail.en).not.toContain("AB 1234 25");
    expect(st.docs[r().checklist.find((i) => i.type === "CMR")!.doc!]).toMatchObject({ trailer: "AB 1234 25", onBoard: "2026-09-30", attached: "Invoice 26-0044, packing list" });
    // the vehicle's papers, added where they apply (QA RL-06): the consignment note's plates are read against them
    expect(r().checklist.map((i) => i.type)).not.toContain("VEHDOC");
    FORM.addDocument(st, importer, road, "VEHDOC", { name: "veh.pdf", size: 800 }, { number: "SRTS-77", plate: "A123BC 25", trailer: "AB 1234 25" });
    expect(runChecks(st, r()).find((c) => c.key === "references")!.detail.en).toMatch(/plate \?\? не помню on the road consignment note isn't on the vehicle documents/i);
    // the TIR approval is the semi-trailer's: the tractor's plate isn't on it, and isn't asked (audit R2-83)
    FORM.addDocument(st, importer, road, "TIRAPPR", { name: "appr.pdf", size: 800 }, { number: "TR-IST-2026-004512", trailer: "AB 1234 25" });
    expect(runChecks(st, r()).find((c) => c.key === "references")!.detail.en).not.toMatch(/on the road consignment note isn't on the TIR approval/i);
    expect(runChecks(st, r()).find((c) => c.key === "references")!.detail.en).toMatch(/isn't on the vehicle documents/i);
  });
  // (QA DCT-10: a sea bill was accepted without its shipper, notify party, freight terms and day on board; "CIF in the invoice,
  // freight collect on the bill" passed)
  it("a sea bill's shipper, notify party, freight and day on board are asked, and the freight is read against the delivery terms", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); st = seed(AT);
    expect(docFields("BL").map((f) => f.key)).toEqual(expect.arrayContaining(["shipper", "notify", "freight", "onBoard"]));
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = () => runChecks(st, s()).find((x) => x.key === "freight");
    const swb = s().checklist.find((i) => i.type === "BL")!;
    const bill = (freight: "prepaid" | "collect") => ({ number: "PELNGB26047118", consignee: "gorizont", shipper: "Ningbo Lighting Co.", notify: "Gorizont", freight, onBoard: "2026-09-30" });
    FORM.submitDocument(st, supplier, id, swb.key, { name: "swb.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-20" } }, bill("collect"));
    expect(st.docs[swb.doc!]).toMatchObject({ shipper: "Ningbo Lighting Co.", notify: "Gorizont", freight: "collect", onBoard: "2026-09-30" });
    expect(c()).toMatchObject({ state: "warn", docs: [swb.doc!] });
    expect(c()!.detail.en).toBe("The sea waybill has the freight collect, but under CIF the seller pays the carriage");
    // prepaid agrees with a C term; under an F term the buyer pays it
    st.docs[swb.doc!].freight = "prepaid";
    expect(c()).toMatchObject({ state: "pass" });
    s().incoterm = "FCA Ningbo";
    expect(c()).toMatchObject({ state: "warn" });
    expect(c()!.detail.en).toBe("The sea waybill has the freight prepaid, but under FCA the buyer pays the carriage");
    delete st.docs[swb.doc!].freight;
    expect(c()).toBeUndefined();
  });
  // (QA LB-12: the delivery order held a number, a date and a last free day: one to another consignee or another container passed)
  it("the delivery order against the bill it is issued against: its number, consignee, containers and packages", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); st = seed(AT);
    expect(docFields("DO").map((f) => f.key)).toEqual(expect.arrayContaining(["against", "consignee", "container", "packages"]));
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const c = () => runChecks(st, s()).find((x) => x.key === "delivery-order");
    FORM.submitDocument(st, supplier, id, s().checklist.find((i) => i.type === "BL")!.key, { name: "swb.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-20" } },
      { number: "PELNGB26047118", consignee: "gorizont", container: "PELU2647118", packages: 150 });
    s().agent = "gma"; s().eta = "2026-09-20"; const doItem = s().checklist.find((i) => i.type === "DO")!; doItem.owner = "gma";
    const order = (e: Entered) => FORM.submitDocument(st, { org: "gma", person: Object.values(st.people).find((p) => p.org === "gma" && !p.left)!.id }, id, doItem.key, { name: "do.pdf", size: 1000 }, "link", undefined, { number: "DO-1", ...e });
    order({ against: "PELNGB26047119", consignee: "ningbo", container: "PELU2647118, MSKU1234565", packages: 160 });
    expect(c()).toMatchObject({ state: "fail" });
    expect(c()!.detail.en).toMatch(/issued against PELNGB26047119, but the sea waybill is numbered PELNGB26047118; the delivery order releases the goods to .*, neither the sea waybill's consignee nor the importer; container MSKU1234565 on the delivery order isn't on the sea waybill; the delivery order releases 160 packages, the sea waybill carries 150/);
    COMMANDS.returnItem(st, importer, id, doItem.key, { en: "Check it" });
    order({ against: "PELN-GB 26047118", consignee: "gorizont", container: "PELU2647118", packages: 150 });
    expect(c()).toMatchObject({ state: "pass" });
  });
  // (QA DCT-07: what a temporary-storage warehouse accepted was kept nowhere, so a shortage on acceptance had nothing to be read against)
  it("a warehouse's DO-1 report is weighed with the transport document: a shortage or an excess on acceptance fails the check", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); st = seed(AT);
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const weights = () => runChecks(st, s()).find((x) => x.key === "weights")!;
    FORM.submitDocument(st, supplier, id, s().checklist.find((i) => i.type === "BL")!.key, { name: "swb.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-20" } },
      { number: "PELNGB26047118", consignee: "gorizont", packages: 150, grossKg: 6000 });
    FORM.addDocument(st, importer, id, "DO1", { name: "do1.pdf", size: 900 }, { number: "DO1-77", storedOn: "2026-10-21T09:00:00.000Z", warehouse: "SVH Test", packages: 148, grossKg: 6000 });
    expect(weights()).toMatchObject({ state: "fail" });
    expect(weights().detail.en).toBe("The sea waybill states 150 packages and the temporary-storage acceptance report (DO-1) states 148 packages.");
  });
  // (В-29: the seals are customs' means of identification, ТК ЕАЭС ст. 341, 143; a number that differs between the documents is a flag)
  it("seals: the same numbers on every document that names them; a CMR's and the warehouse report's that differ are flagged, never held", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); st = seed(AT);
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "land", country: "CN", post: "pogranichny", exporter: "ningbo", currency: "USD", incoterm: "CPT Pogranichny", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const s = () => st.shipments.find((x) => x.id === id)!;
    const seals = () => runChecks(st, s()).find((x) => x.key === "seals");
    expect(docFields("CMR").map((f) => f.key)).toContain("seal");
    FORM.submitDocument(st, supplier, id, s().checklist.find((i) => i.type === "CMR")!.key, { name: "cmr.pdf", size: 1000 }, "link", { dates: { etd: "2026-10-01", eta: "2026-10-05" } },
      { number: "CMR-26-0012", consignee: "gorizont", plate: "A123BC 77", onBoard: "2026-09-30", seal: "ЗПУ 0123456, 0123457" });
    expect(seals()).toBeUndefined(); // (one document names seals: nothing to compare)
    FORM.addDocument(st, importer, id, "DO1", { name: "do1.pdf", size: 900 }, { number: "DO1-77", storedOn: "2026-10-21T09:00:00.000Z", warehouse: "SVH Test", packages: 148, grossKg: 6000, seal: "0123457; 0123456" });
    expect(seals()).toMatchObject({ state: "pass" }); // (any order, with or without the word before the number)
    expect(sealsAgree(st, s())).toMatchObject({ agree: true, docs: [expect.objectContaining({ type: "CMR" }), expect.objectContaining({ type: "DO1" })] });
    st.docs[s().docs.map((d) => st.docs[d]).find((d) => d?.type === "DO1")!.id].seal = "0123456, 0999999";
    expect(seals()).toMatchObject({ state: "warn" });
    expect(sealsAgree(st, s()).agree).toBe(false);
    expect(seals()!.detail.en).toMatch(/^The seals aren't the same on the documents: .*ЗПУ 0123456, 0123457; .*0123456, 0999999/);
    expect(s().checklist.find((i) => i.type === "CMR")!.state).not.toBe("needs_correction");
  });
  // (QA RL-09: the importer's contract with its supplier, held from an earlier file, was asked for again on every file)
  it("the importer's contract on an earlier file with the same supplier fills this file's contract row, while it runs", () => {
    installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); installServerEnv(); setEnv({ now: () => Date.parse("2026-10-05T09:00:00.000Z") }); st = seed(AT);
    const open = () => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes: ["9405420039"] })) as string;
    const first = open(), second = open();
    const row = (id: string) => st.shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === "CONTRACT")!;
    expect(() => COMMANDS.reuseContract(st, importer, second)).toThrow(/contract on an earlier file/);
    FORM.submitDocument(st, importer, first, row(first).key, { name: "contract.pdf", size: 1000 }, "member", undefined, { number: "GT-NB-25/07", date: "2025-01-15", currency: "USD", validUntil: "2026-10-01" });
    // run out four days ago: no
    expect(() => COMMANDS.reuseContract(st, importer, second)).toThrow(/contract on an earlier file/);
    st.docs[row(first).doc!].validUntil = "2027-01-01";
    COMMANDS.reuseContract(st, importer, second);
    expect(st.docs[row(second).doc!]).toMatchObject({ number: "GT-NB-25/07", currency: "USD", validUntil: "2027-01-01" });
    expect(row(second).doc).not.toBe(row(first).doc);
  });
});
