import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { goodsLines, originClaim, recheck, runChecks, shippedInvoice } from "@core/engine";
import { customsValue, valuationUses } from "@core/value";
import { sheetDuty } from "@core/filing";
import { seed } from "@core/seed";
import { attentionOf, dutyAtStake, signalsOf, valueReview } from "@core/signals";
import { setRates, toRub } from "@core/tariff";
import type { Doc, State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Customs' value and the duty at stake on it, as the file pays duty (findings 58, 59, 60 and 49; coverage G4, G5): a
// line's price against imports of the product carries the duty a file would pay on the gap, so none under its
// exemption, or on goods repaired abroad; of an invoice
// shipped in parts, the part the file carries; the estimate every screen shows is the declaration sheet's.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const itemOf = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const fans = (origin: string) => ({ hs: "8516101100", desc: { en: "Instantaneous water heaters" }, unit: "PCE", origin });
const open = (o: { country?: string; mode?: "sea" | "land"; post?: string; incoterm?: string; codes?: string[] } = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: o.mode ?? "sea", country: o.country ?? "CN", post: o.post ?? "spb", exporter: "ningbo", currency: "USD",
    incoterm: o.incoterm ?? "CIF Saint Petersburg", codes: o.codes ?? ["8516101100"], share: true, broker: "tpartner", payment: "open", ...(o.mode === "land" ? {} : { billKind: "swb" }) })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const send = (id: string, type: string, entered: Record<string, unknown>) => FORM.submitDocument(st, seller, id, itemOf(id, type).key, pdf(`${type}-${id}`), "link", undefined, entered);
// 1,000 water heaters at USD 10 (USD 5.56 a kilo), against imports of them from China at USD 20 a kilo (8516 10 110 0: 10% under the ЕТТ)
const invoice = (id: string, o: { partial?: boolean; origin?: string; incoterm?: string } = {}) => send(id, "INV", { number: `NB-INV-${id}`, currency: "USD", incoterm: o.incoterm ?? "CIF Saint Petersburg",
  total: 10000, grossKg: 2000, packages: 100, partial: !!o.partial, lines: [{ ...fans(o.origin ?? "CN"), qty: 1000, unitPrice: 10, value: 10000, netKg: 1800, grossKg: 2000, packages: 100 }] });
const packing = (id: string, qty: number, origin = "CN") => send(id, "PL", { number: `NB-PL-${id}`, packages: qty / 10, grossKg: qty * 2,
  lines: [{ ...fans(origin), qty, unitPrice: 0, value: 0, netKg: qty * 1.8, grossKg: qty * 2, packages: qty / 10 }] });
// (the invoice first, without the shipping marks: the packing list is then asked, ТК ЕАЭС ст. 29, Решение Совета ЕЭК
// № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
const valuation = (id: string) => signalsOf(st, file(id)).find((x) => x.key.startsWith("valuation-"));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  setEnv({ fabricate: false, now: () => Date.parse(AT) });
  setRates({ USD: 0.307 }, { date: "2026-10-01", source: "Bank of Russia" });
  st.benchmarks = { "851610-CN": { usdKg: 20, years: "2024–2025" } };
});

describe("why there is no price to compare (manual run 2, 15 November)", () => {
  it("with the value complete and no exchange rate, says the rate, not the freight invoice", () => {
    // an invoice in a currency the rate table doesn't have, the value otherwise complete (CIF: no freight owed)
    const id = open();
    send(id, "INV", { number: `NB-INV-${id}`, currency: "MYR", incoterm: "CIF Saint Petersburg", total: 47000, grossKg: 2000, packages: 100,
      lines: [{ ...fans("CN"), qty: 1000, unitPrice: 47, value: 47000, netKg: 1800, grossKg: 2000, packages: 100 }] });
    packing(id, 1000);
    expect(customsValue(st, file(id))).toMatchObject({ complete: true, rated: false });
    expect(valueReview(st, file(id))!.lines[0].bench.text.en).toBe("No exchange rate for one of the file's currencies, so no CIF price to compare");
  });
});

describe("the duty at stake, as the file pays duty", () => {
  it("on an ordinary file, the tariff's rate on the gap: (RUB 6.14 − 1.71) a kilo × 1,800 kg × 10%", () => {
    const id = open(); invoice(id); packing(id, 1000);
    expect(valuation(id)).toMatchObject({ level: "high", stake: 798.2 });
    // the desk's order and its figure: the file leads, with its duty at stake (G5)
    expect(attentionOf(signalsOf(st, file(id)))).toBe("high");
    expect(dutyAtStake(signalsOf(st, file(id)))).toBe(798);
  });



  it("none on goods repaired abroad: their duty falls on the repair's value, which no price of the goods measures", () => {
    const id = open(); invoice(id); packing(id, 1000);
    COMMANDS.recordDutyExempt(st, imp, id, "repaired", "EXP-2", "2026-08-01T09:00:00.000Z", undefined, 1000);
    expect(valuation(id)).toBeUndefined();
    // the sheet charges the repair's share alone
    expect(sheetDuty(st, file(id)).rub).toBe(30.7);
  });

  it("a tariff preference: what it takes off the duty is at stake (on a least developed country's goods the whole duty, a developing one's a quarter of it)", () => {
    const brushes = (origin: string) => ({ hs: "9603401000", desc: { en: "Paint brushes" }, unit: "PCE", origin, qty: 1000, unitPrice: 10, value: 10000, netKg: 1800, grossKg: 2000, packages: 100 });
    const claim = (country: string) => {
      const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", codes: ["9603401000"],
        share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
      send(id, "INV", { number: `NB-INV-${id}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 10000, grossKg: 2000, packages: 100, lines: [brushes(country)] });
      return originClaim(st, file(id))!;
    };
    // (paint brushes, 11% under the ЕТТ, on both lists: USD 10,000 at 0.307)
    expect(claim("BD").stake).toBe(338);
    expect(claim("EG").stake).toBe(84);
  });

  it("a duty per kilogram on the packing list's net weight, where the invoice's lines state none (by-hand review, 30 Nov)", () => {
    // 20 steel office desks, USD 4,000, 1,000 kg net: 9403 10 510 0 is 10 % plus 0,06 euro a kilogram under the ЕТТ
    const desks = { hs: "9403105100", desc: { en: "Steel office desks" }, unit: "PCE", origin: "CN" };
    setRates({ EUR: 0.35 });
    const id = open({ codes: ["9403105100"] });
    send(id, "INV", { number: `NB-INV-${id}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: 4000, grossKg: 1100, packages: 20, lines: [{ ...desks, qty: 20, unitPrice: 200, value: 4000 }] });
    send(id, "PL", { number: `NB-PL-${id}`, packages: 20, grossKg: 1100, lines: [{ ...desks, qty: 20, unitPrice: 0, value: 0, netKg: 1000, grossKg: 1100, packages: 20 }] });
    const est = sheetDuty(st, file(id));
    expect(est.open).toBe(0);
    expect(est.rub).toBeCloseTo(toRub(400, "USD") + toRub(60, "EUR"), 2);
  });

  it("of an invoice shipped in parts, the part the file carries: its lines, its duty at stake, its value (59)", () => {
    const id = open(); invoice(id, { partial: true }); packing(id, 400);
    expect(valueReview(st, file(id))!.lines.map((x) => x.line.qty)).toEqual([400]);
    // 400 fans, 720 kg: (6.14 − 1.71) × 720 × 10%
    expect(valuation(id)?.stake).toBe(319.28);
    // what the declared value is compared with on customs' value card, and what the sheet declares
    expect(shippedInvoice(st, file(id))!.total).toBe(4000);
    expect(goodsLines(st, file(id)).map((l) => l.qty)).toEqual([400]);
    expect(sheetDuty(st, file(id)).rub).toBe(122.8);
  });

  it("a D-term price shipped in parts takes off its part's share of what it shows after import; two suppliers' invoices each their own (review, 9 Nov)", () => {
    const ddp = (n: string, total: number, after: number, qty: number, partial = false) => ({ number: n, currency: "USD", incoterm: "DDP Khimki", total, afterImport: after, grossKg: qty * 2, packages: qty / 10, partial,
      lines: [{ ...fans("CN"), qty, unitPrice: 10, value: total, netKg: qty * 1.8, grossKg: qty * 2, packages: qty / 10 }] });
    // 400 of the invoice's 1,000 fans: USD 4,000 of its USD 10,000, and so USD 400 of the USD 1,000 it shows after import
    const id = open({ incoterm: "DDP Khimki" });
    send(id, "INV", ddp(`NB-INV-${id}`, 10000, 1000, 1000, true)); packing(id, 400);
    expect(shippedInvoice(st, file(id))!.total).toBe(4000);
    expect(customsValue(st, file(id)).afterImport?.amount).toBe(400);
    // two suppliers, each invoice showing its own: both come off
    const two = open({ incoterm: "DDP Khimki" });
    send(two, "INV", ddp(`NB-INV-${two}`, 10000, 1000, 1000));
    COMMANDS.addInvoice(st, imp, two, { name: "Yiwu Sunrise Toys Co., Ltd.", email: "sales@sunrise-toys.example", country: "CN" });
    const o = file(two).suppliers![0], it2 = file(two).checklist.find((i) => i.type === "INV" && i.part === 2)!;
    FORM.submitDocument(st, { org: o, person: Object.values(st.people).find((p) => p.org === o)!.id }, two, it2.key, pdf(`SR-${two}`), "link", undefined, ddp("SR-INV-1", 5000, 500, 500));
    expect(customsValue(st, file(two)).afterImport?.amount).toBe(1500);
  });
});

describe("the export declaration's signal (G4)", () => {
  // the export declaration states USD 15,000 FOB: the invoice's USD 10,000 CIF is lower on a rule that includes more
  const declared = (id: string) => {
    const s = file(id), doc = "DOC-EXPORT-VAL";
    st.docs[doc] = { id: doc, type: "EXPORTDECL", number: "CN-EXP-26-9", date: AT, at: AT, version: 1, fingerprint: "x", source: "link", currency: "USD", incoterm: "FOB Ningbo",
      lines: [{ ...fans("CN"), qty: 1000, unitPrice: 15, value: 15000, netKg: 1800, grossKg: 2000, packages: 100 }] } as Doc;
    s.docs.push(doc);
    recheck(st, s);
  };

  it("an invoice under it carries the duty on the difference, and the import price's signal stands aside for that product", () => {
    const id = open(); invoice(id); packing(id, 1000);
    declared(id);
    const sig = signalsOf(st, file(id));
    // (USD 5,000 × 0.307 × 10%)
    expect(sig.find((x) => x.key === "check-export")).toMatchObject({ level: "high", stake: 153.5 });
    expect(sig.some((x) => x.key.startsWith("valuation-"))).toBe(false);
    expect(valueReview(st, file(id))!.stake).toBe(153.5);
  });


});

describe("customs' request for proof of the price paid (60)", () => {
  it("is held in customs' own view of the file, open until the importer's remittance answers it", () => {
    const id = open(); invoice(id); packing(id, 1000);
    const officer = Object.values(st.people).find((p) => p.org === "fts")!;
    COMMANDS.releaseDocuments(st, imp, id, ["fts"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    COMMANDS.askDocuments(st, { org: "fts", person: officer.id }, id, [{ type: "REMIT", text: { en: "Proof of the price paid" } }]);
    // what the value card reads: the request in customs' own questions (the item it opens is the importer's)
    const seen = () => viewFor(st, "fts").shipments.find((x) => x.id === id)!;
    expect(seen().checklist.some((i) => i.type === "REMIT")).toBe(false);
    expect(seen().customs.questions.filter((q) => q.type === "REMIT" && !q.org).map((q) => q.state)).toEqual(["open"]);
    const item = file(id).checklist.find((i) => i.type === "REMIT" && i.question)!;
    FORM.submitDocument(st, imp, id, item.key, pdf("remit"), "member", undefined, { number: "MT103-777", date: "2026-10-01T06:00:00.000Z", currency: "USD", total: 10000 });
    expect(seen().customs.questions.filter((q) => q.type === "REMIT" && !q.org).map((q) => q.state)).toEqual(["answered"]);
  });
});

// What the price leaves out of the cost of bringing the goods to the Union, from actual documents (ТК ЕАЭС ст. 40 п. 1 пп. 4–6, п. 3;
// audit L5-01, L5-06, L5-07, A7-04, В-17): the carriage to the place a C or D term names, and from it where it lies outside
// the Union; the insurance the buyer took, due once its document is in; every freight invoice; each supplier's own terms.
describe("what the customs value adds to the price", () => {
  beforeEach(() => { setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });
  let k = 0;
  const addDoc = (id: string, type: string, fields: Record<string, unknown>) => {
    const doc = `DOC-CV-${++k}`;
    st.docs[doc] = { id: doc, type, number: `${type}-${k}`, date: "2026-09-20", at: new Date(Date.parse("2026-09-01T00:00:00Z") + k * 3_600_000).toISOString(), version: 1, fingerprint: "x", source: "link", ...fields } as never;
    file(id).docs.push(doc);
    return doc;
  };
  const sea = (incoterm: string) => { const id = open({ incoterm }); invoice(id, { incoterm }); return id; };
  const value = (id: string) => customsValue(st, file(id));

  it("a C or D term carries the goods to its place only: a place outside the Union leaves the rest to the buyer", () => {
    // seller to the Union's border post / port / city: in the price, no freight asked
    for (const t of ["DAP Zabaikalsk", "CIF Saint Petersburg", "CPT Moscow"]) {
      const id = sea(t);
      expect(valuationUses(st, file(id), "FREIGHT"), t).toBe(false);
      expect(value(id)).toMatchObject({ freight: { state: "included" }, rub: 10000 * 80, complete: true });
    }
    // seller to a place abroad: the carriage from it is the buyer's, owed until its invoice is in, then added
    for (const [t, usd] of [["DAP Manzhouli", 400], ["CFR Bandar Abbas", 2500]] as const) {
      const id = sea(t);
      expect(valuationUses(st, file(id), "FREIGHT"), t).toBe(true);
      expect(value(id)).toMatchObject({ freight: { state: "owed" }, complete: false });
      addDoc(id, "FREIGHT", { currency: "USD", total: usd });
      expect(value(id)).toMatchObject({ freight: { state: "in" }, rub: (10000 + usd) * 80, complete: true });
    }
    // E and F terms as before
    const id = sea("FCA Manzhouli");
    addDoc(id, "FREIGHT", { currency: "USD", total: 400 });
    expect(value(id).rub).toBe(10400 * 80);
  });

  it("the buyer's insurance with no premium on its document is owed, not taken as none; none at all adds nothing", () => {
    const id = sea("FOB Ningbo");
    addDoc(id, "FREIGHT", { currency: "USD", total: 1000 });
    expect(value(id)).toMatchObject({ insurance: { state: "none" }, complete: true });
    const cert = addDoc(id, "INSCERT", { currency: "USD", total: 11000 });
    expect(value(id)).toMatchObject({ insurance: { state: "owed" }, complete: false });
    (st.docs[cert] as Doc).premium = 55;
    expect(value(id)).toMatchObject({ insurance: { state: "in" }, rub: (10000 + 1000 + 55) * 80, complete: true });
  });

  it("every freight invoice of the file is added, each in its own currency; a newer version replaces its earlier one, a number sent twice counts once", () => {
    setRates({ USD: 80, EUR: 100 }, { date: "2026-10-01", source: "Bank of Russia" });
    const id = sea("FCA Shenzhen");
    addDoc(id, "FREIGHT", { currency: "USD", total: 300 });
    const sea1 = addDoc(id, "FREIGHT", { currency: "EUR", total: 250 });
    expect(value(id)).toMatchObject({ rub: 10000 * 80 + 300 * 80 + 250 * 100, freight: { items: [{ amount: 300 }, { amount: 250 }] } });
    const v2 = addDoc(id, "FREIGHT", { currency: "EUR", total: 200, supersedes: sea1 });
    expect(value(id).rub).toBe(10000 * 80 + 300 * 80 + 200 * 100);
    st.docs[v2].number = st.docs[Object.keys(st.docs).find((x) => st.docs[x].type === "FREIGHT" && st.docs[x].total === 300)!].number;
    expect(value(id).rub).toBe(10000 * 80 + 200 * 100);
  });

  it("a freight invoice for a whole truck is shared by gross weight among the buyers' files; the buyer's own invoice replaces its share", () => {
    const a = sea("FCA Shenzhen"), b = sea("FCA Shenzhen");
    // the truck: 6 t of this file's goods, 4 t of another buyer's, one invoice of USD 1,000 for the truck
    for (const [id, kg] of [[a, 6000], [b, 4000]] as const) {
      FORM.submitDocument(st, seller, id, itemOf(id, "INV").key, pdf(`inv-${id}-w`), "link", undefined, { number: `W-${id}`, currency: "USD", incoterm: "FCA Shenzhen", total: 10000, grossKg: kg, packages: 100,
        lines: [{ ...fans("CN"), qty: 1000, unitPrice: 10, value: 10000, netKg: kg * 0.9, grossKg: kg, packages: 100 }] });
      addDoc(id, "FREIGHT", { currency: "USD", total: 1000, truckKg: 10000 });
    }
    expect(value(a).freight.items![0].amount).toBe(600);
    expect(value(b).freight.items![0].amount).toBe(400);
    expect(value(a).rub).toBe((10000 + 600) * 80);
    // its own invoice from the forwarder, for its part alone, is the one that counts
    addDoc(b, "FREIGHT", { currency: "USD", total: 380 });
    expect(value(b).freight.items!.map((x) => x.amount)).toEqual([380]);
  });

  it("each supplier of a groupage truck sells on its own terms: freight is added for the goods whose price leaves it out, by gross weight", () => {
    const id = COMMANDS.createShipment(st, { org: "yugstroy", person: "p-akuznetsov" }, withProducts({ share: true, broker: "tpartner", exporter: "toros", currency: "USD", post: "verkhny_lars", mode: "land", country: "TR", incoterm: "FCA Istanbul",
      codes: ["4011100003"], payment: "open", others: [{ exporter: "izmir", codes: ["9405420039"], origin: "TR", incoterm: "DAP Verkhny Lars", currency: "RUB" }] }) as never) as string;
    expect(file(id).supplierTerms).toEqual({ izmir: { incoterm: "DAP Verkhny Lars", currency: "RUB" } });
    const sup = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
    const lot = (hs: string, v: number, kg: number) => [{ desc: { en: "Goods" }, hs, qty: 10, unit: "kg", unitPrice: v / 10, value: v, netKg: kg, grossKg: kg, packages: 1, origin: "TR" }];
    const rows = file(id).checklist.filter((i) => i.type === "INV");
    const [first, second] = [rows.find((i) => i.owner === "toros")!, rows.find((i) => i.owner === "izmir")!];
    FORM.submitDocument(st, sup("toros"), id, first.key, pdf("t1"), "link", undefined, { number: "T-1", currency: "USD", incoterm: "FCA Istanbul", total: 5000, grossKg: 6000, packages: 1, lines: lot("4011100003", 5000, 6000) });
    FORM.submitDocument(st, sup("izmir"), id, second.key, pdf("t2"), "link", undefined, { number: "I-1", currency: "USD", incoterm: "DAP Verkhny Lars", total: 3000, grossKg: 4000, packages: 1, lines: lot("9405420039", 3000, 4000) });
    addDoc(id, "FREIGHT", { currency: "USD", total: 1000 });
    // the FCA goods are 6 of the truck's 10 tonnes: 60 % of the freight is theirs to add; the DAP price carries its own
    expect(value(id)).toMatchObject({ freight: { state: "in", items: [{ amount: 600 }] }, rub: (5000 + 3000 + 600) * 80 });
    expect(runChecks(st, file(id)).find((c) => c.key === "terms")!.state).not.toBe("fail");
  });
});
