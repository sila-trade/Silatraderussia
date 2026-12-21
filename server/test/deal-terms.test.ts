import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { runChecks, samePlace } from "@core/engine";
import { dutySaid, filingDocs, lineValues, sheetDuty } from "@core/filing";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { customsValue, valueUplift } from "@core/value";
import { CUSTOMS, govShare, releasePlan, seesDoc } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { setRates } from "@core/tariff";
import { rulesCoo } from "./coo";
import { withProducts } from "./products";

// The owner's calls of 7 October, second round: the Incoterm's named place is optional when the file opens and comes
// from the supplier's invoice; an invoice off the deal's terms is flagged; the value customs charges duty on is the
// invoice with the freight and insurance its terms leave out, from the documents' own figures; sharing a file with
// customs sends, in the same signed step, the documents customs and the agencies use, and nothing else.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const RICE = { desc: { en: "1121 Basmati rice" }, hs: "1006302100", qty: 1000, unit: "bag", unitPrice: 30, value: 30000, netKg: 25000, grossKg: 25200, packages: 1000, origin: "IN" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// the Central Bank's table, as the server installs it from its feed: the product converts at no other rate
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false, agenciesAct: true }); setRates({ USD: 0.3065, EUR: 0.335 }, { date: "2026-10-04", source: "Bank of Russia" }); });

// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const open = (incoterm: string, termsCode?: string, more: Record<string, unknown> = {}) => take(COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm, ...(termsCode ? { termsCode } : {}),
  codes: ["1006302100"], share: false, broker: "tpartner", payment: "open", ...more,
})) as string);
const invoice = (id: string, incoterm: string, total = 30000) =>
  FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, { name: "inv.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "INV-1", currency: "USD", incoterm, total, lines: [{ ...RICE, value: total }] });
const terms = (id: string) => runChecks(st, file(id)).find((c) => c.key === "terms")!;
/** A document from whoever owes it on the file (the packing list, the bill of lading). */
const put = (id: string, t: string) => {
  const it = item(id, t)!;
  const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
  FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000, sha256: t === "PL" ? "b".repeat(64) : "c".repeat(64) }, by === supplier ? "link" : "member", undefined, { number: `${t}-1` });
};

describe("the Incoterm's named place", () => {
  it("is optional when the file opens, and comes from the supplier's invoice", () => {
    const id = open("FOB");
    expect(file(id).incoterm).toBe("FOB");
    invoice(id, "FOB Mundra");
    expect(file(id).incoterm).toBe("FOB Mundra");
    expect(file(id).termsFrom).toBe("invoice");
    expect(terms(id).state).toBe("pass");
    // a place Sila filled reads in the reader's language in the check's line too (QA LB-10)
    const cif = open("CIF");
    invoice(cif, "CIF Big Port of Saint Petersburg");
    expect(terms(cif)).toMatchObject({ state: "pass", detail: { ru: "CIF Большой порт Санкт-Петербург в досье и в инвойсе" } });
  });

  it("named by the importer from UN/LOCODE's list, it is checked against the invoice's", () => {
    expect(() => open("FOB Nowhere", "INXXX")).toThrow(expect.objectContaining({ code: "place_from_list" }));
    expect(() => open("FOX Mundra")).toThrow(expect.objectContaining({ code: "incoterm_rule" }));
    const id = open("FOB Mundra", "INMUN");
    expect(file(id).termsCode).toBe("INMUN");
    invoice(id, "FOB Chennai");
    expect(file(id).incoterm).toBe("FOB Mundra");
    expect(terms(id)).toMatchObject({ state: "fail" });
    expect(terms(id).detail.en).toMatch(/FOB Chennai.*FOB Mundra/);
    // either side may be the wrong one: each is told what it can do (M1210 F-04)
    expect(terms(id).detail.en).toMatch(/the importer can correct the file's details; if the invoice is, the supplier can send a corrected one$/);
    // the supplier corrects its invoice: the same place, however it words it
    expect(item(id, "INV")!.state).toBe("needs_correction");
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, { name: "inv2.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined, { number: "INV-1", currency: "USD", incoterm: "FOB Mundra Port", total: 30000, lines: [RICE] });
    expect(terms(id).state).toBe("pass");
  });

  it("under a rule naming a place of destination, the post the file opened on is no place named: the invoice's door is taken, a place abroad is not (R10)", () => {
    // (as the new-shipment form opens a D-rule file: the place is the port the goods arrive at)
    const id = open("DDP Big Port of Saint Petersburg", "RULED");
    invoice(id, "DDP Kolpino, Block 2");
    expect(terms(id).state).toBe("pass");
    expect(file(id)).toMatchObject({ incoterm: "DDP Kolpino, Block 2", termsFrom: "invoice" });
    expect(item(id, "INV")!.state).not.toBe("needs_correction");
    // a delivery abroad is another deal: the carriage to Russia would be the buyer's
    const abroad = open("DAP Big Port of Saint Petersburg", "RULED");
    invoice(abroad, "DAP Jebel Ali, United Arab Emirates");
    expect(terms(abroad).state).toBe("fail");
    expect(file(abroad).incoterm).toBe("DAP Big Port of Saint Petersburg");
    // CIF names a port: the port the file opened on holds
    const cif = open("CIF Big Port of Saint Petersburg", "RULED");
    invoice(cif, "CIF Kolpino, Block 2");
    expect(terms(cif).state).toBe("fail");
  });

  it("flags an invoice on another rule; a country stands for any place in it", () => {
    const id = open("FOB India");
    invoice(id, "CIF Saint Petersburg");
    expect(terms(id).state).toBe("fail");
    expect(samePlace("India", "Mundra")).toBe(true);
    expect(samePlace("Jebel Ali", "Jebel Ali Port")).toBe(true);
    expect(samePlace("Ningbo", "Shanghai")).toBe(false);
  });

  it("the importer corrects the deal's terms; the documents they call for follow", () => {
    const id = open("FOB Mundra", "INMUN");
    expect(item(id, "FREIGHT")).toBeTruthy();
    COMMANDS.correctDetails(st, imp, id, { terms: { rule: "CFR" } });
    // under CFR the seller pays the freight: the port the goods arrive at is the place, and no freight invoice is owed
    expect(file(id).incoterm).toBe("CFR Big Port of Saint Petersburg");
    expect(item(id, "FREIGHT")).toBeUndefined();
    COMMANDS.correctDetails(st, imp, id, { terms: { rule: "FCA", place: "Mundra", code: "INMUN" } });
    expect(item(id, "FREIGHT")).toBeTruthy();
  });
});

describe("the freight invoice", () => {
  it("is the importer's forwarder's to send with the bill of lading; without a forwarder, the importer's", () => {
    const id = open("FOB Mundra", "INMUN", { forwarder: "severput" });
    expect(item(id, "FREIGHT")!.owner).toBe("severput");
    // the importer's forwarder books once the deal stands: asked nothing before the seller's proforma
    expect(st.requests.some((r) => r.shipment === id && r.to === "severput")).toBe(false);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, { name: "pi.pdf", size: 1000, sha256: "f".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", incoterm: "FOB Mundra", total: 30000, lines: [RICE] });
    // its freight invoice follows the loading: the request is for the bill of lading
    const keys = st.requests.find((r) => r.shipment === id && r.to === "severput")!.keys;
    expect(keys).toEqual(expect.arrayContaining([item(id, "BL")!.key]));
    expect(keys).not.toContain(item(id, "FREIGHT")!.key);
    COMMANDS.correctDetails(st, imp, id, { forwarder: null });
    expect(item(id, "FREIGHT")!.owner).toBe("gorizont");
    expect(item(id, "BL")!.owner).toBe("ningbo");
    // a forwarder named later takes what a forwarder issues, and nothing of the supplier's own
    const late = open("FOB Mundra", "INMUN");
    COMMANDS.correctDetails(st, imp, late, { forwarder: "severput" });
    expect([item(late, "FREIGHT")!.owner, item(late, "BL")!.owner, item(late, "INV")!.owner]).toEqual(["severput", "severput", "ningbo"]);
  });
});

describe("the value customs charges duty on", () => {
  it("under FOB: the invoice, the freight from its invoice, and the premium of the insurance the buyer took", () => {
    const id = open("FOB Mundra", "INMUN");
    invoice(id, "FOB Mundra", 30000);
    let v = customsValue(st, file(id));
    expect(v.freight.state).toBe("owed");
    expect(v.complete).toBe(false);
    expect(v.insurance.state).toBe("none");
    FORM.submitDocument(st, imp, id, item(id, "FREIGHT")!.key, { name: "freight.pdf", size: 1000, sha256: "d".repeat(64) }, "member", undefined, { number: "FW-9", currency: "USD", total: 1800 });
    FORM.addDocument(st, imp, id, "INSCERT", { name: "ins.pdf", size: 1000, sha256: "e".repeat(64) }, { number: "IC-3", currency: "USD", premium: 45 });
    v = customsValue(st, file(id));
    expect(v.complete).toBe(true);
    expect(v.freight).toMatchObject({ state: "in", amount: 1800, currency: "USD" });
    expect(v.insurance).toMatchObject({ state: "in", amount: 45 });
    expect(v.rub).toBeCloseTo(v.invoice!.rub * (31845 / 30000), 2);
    expect(valueUplift(v)).toBeCloseTo(31845 / 30000, 4);
    // the filing package carries the documents the value rests on, the insurance certificate among them
    expect(filingDocs(st, file(id)).map((d) => d.type)).toEqual(expect.arrayContaining(["FREIGHT", "INSCERT"]));
  });

  it("each item's: the freight shared by gross weight, the insurance by price; no item's value while one states no gross weight (DT-02)", () => {
    // (FOB Ningbo: lamps USD 20,000 at 600 kg, steel structures USD 5,000 at 9,400 kg; freight USD 3,000, insurance USD 100)
    setRates({ USD: 83.0415 }, { date: "2026-10-04", source: "Bank of Russia" });
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo",
      codes: ["9405420039", "7308909809"], share: false, broker: "tpartner", payment: "open" })) as string);
    const line = (hs: string, desc: string, value: number, grossKg: number) => ({ desc: { en: desc }, hs, qty: 1, unit: "set", unitPrice: value, value, netKg: grossKg - 50, grossKg, packages: 10, origin: "CN" });
    const lines = [line("9405420039", "LED ceiling panels 600x600, 40 W", 20000, 600), line("7308909809", "Steel structures", 5000, 9400)];
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, { name: "inv.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "INV-1", currency: "USD", incoterm: "FOB Ningbo", total: 25000, lines });
    FORM.submitDocument(st, imp, id, item(id, "FREIGHT")!.key, { name: "freight.pdf", size: 1000, sha256: "d".repeat(64) }, "member", undefined, { number: "FW-9", currency: "USD", total: 3000 });
    FORM.addDocument(st, imp, id, "INSCERT", { name: "ins.pdf", size: 1000, sha256: "e".repeat(64) }, { number: "IC-3", currency: "USD", premium: 100 });
    const [lamps, steel] = lineValues(st, file(id))!;
    expect(lamps).toBeCloseTo(1_682_420.79, 1);
    expect(steel).toBeCloseTo(651_045.36, 1);
    expect(sheetDuty(st, file(id)).each.map((x) => Math.round(x.valueRub * 100) / 100)).toEqual([1_682_420.79, 651_045.36]);
    // the second line's gross weight missing: no item's value, and the duty says why
    for (const l of [st.docs[item(id, "INV")!.doc!].lines![1], file(id).lines[1]]) l.grossKg = 0;
    expect(lineValues(st, file(id))).toBeUndefined();
    expect(sheetDuty(st, file(id))).toMatchObject({ rated: false, unweighed: true });
    expect(dutySaid(st, file(id), { L: (b) => b.ru ?? b.en, tx: (en, ru) => ru ?? en, lang: "ru" })).toBe("По товарам не рассчитана: фрахт распределяется по весу брутто, а вес брутто по позиции 2 не указан");
  });

  it("under CFR the freight is in the price; under CIF the insurance too", () => {
    const id = open("CFR Big Port of Saint Petersburg");
    invoice(id, "CFR Big Port of Saint Petersburg");
    expect(customsValue(st, file(id)).freight.state).toBe("included");
    expect(customsValue(st, file(id)).insurance.state).toBe("none");
    expect(item(id, "FREIGHT")).toBeUndefined();
    const cif = open("CIF Big Port of Saint Petersburg");
    invoice(cif, "CIF Big Port of Saint Petersburg");
    const v = customsValue(st, file(cif));
    expect([v.freight.state, v.insurance.state]).toEqual(["included", "included"]);
    expect(valueUplift(v)).toBe(1);
  });
});

describe("every Incoterms rule, by any transport", () => {
  it("CPT and CIP by sea: the freight in the price, and under CIP the insurance the supplier certifies", () => {
    const cip = open("CIP Big Port of Saint Petersburg");
    invoice(cip, "CIP Big Port of Saint Petersburg");
    const v = customsValue(st, file(cip));
    expect([v.freight.state, v.insurance.state]).toEqual(["included", "included"]);
    expect(item(cip, "INSCERT")?.owner).toBe("ningbo");
    expect(item(cip, "FREIGHT")).toBeUndefined();
  });

  it("DDP: everything in the price, and the value says the duty in it isn't the customs value's", () => {
    const id = open("DDP Big Port of Saint Petersburg");
    invoice(id, "DDP Big Port of Saint Petersburg");
    const v = customsValue(st, file(id));
    expect([v.freight.state, v.insurance.state]).toEqual(["included", "included"]);
    expect(v.dutyInPrice).toBe(true);
    expect(item(id, "FREIGHT")).toBeUndefined();
    expect(customsValue(st, file(open("DAP Big Port of Saint Petersburg"))).dutyInPrice).toBeUndefined();
  });
});

describe("the importer's release", () => {
  it("sends what came in with one signature, each document to the parties that use it", () => {
    const id = open("FOB Mundra", "INMUN", { forwarder: "severput" });
    invoice(id, "FOB Mundra");
    // (a certificate of origin the rules ask: Indian rice needs none, the invoice stating the origin, ТК ЕАЭС ст. 29,
    // Решение Совета ЕЭК № 49 п. 23)
    rulesCoo(st, id);
    FORM.submitDocument(st, supplier, id, item(id, "COO")!.key, { name: "co.pdf", size: 1000, sha256: "b".repeat(64) }, "link", undefined, { number: "CO-7" });
    const plan = releasePlan(st, file(id))!;
    const inv = item(id, "INV")!.doc!, co = item(id, "COO")!.doc!;
    const to = (d: string) => plan.plan.find((x) => x.doc === d)?.to ?? [];
    // the forwarder issuing the bill of lading needs the invoice, not the certificate of origin; the broker has both
    // already, as they came in (the owner, 21 December 2026, R2-43)
    expect(to(inv)).toContain("severput");
    expect([...to(inv), ...to(co)]).not.toContain("tpartner");
    expect(to(co)).not.toContain("severput");
    expect(() => COMMANDS.releaseDocuments(st, imp, id, ["severput"], [inv], [{ doc: inv, to: ["tpartner"] }])).toThrow(expect.objectContaining({ code: "plan_mismatch" }));
    COMMANDS.releaseDocuments(st, imp, id, plan.to, plan.docs, plan.plan);
    expect([seesDoc(st, file(id), "severput", inv), seesDoc(st, file(id), "severput", co), seesDoc(st, file(id), "tpartner", co)]).toEqual([true, false, true]);
    expect(releasePlan(st, file(id))).toBeUndefined();
  });

  it("is not asked again for the importer's own document: its signature sends it to the parties that use it", () => {
    const id = open("FOB Mundra", "INMUN");
    FORM.submitDocument(st, imp, id, item(id, "FREIGHT")!.key, { name: "freight.pdf", size: 1000, sha256: "d".repeat(64) }, "member", undefined, { number: "FW-9", currency: "USD", total: 1800 });
    const fr = item(id, "FREIGHT")!.doc!;
    expect(seesDoc(st, file(id), "tpartner", fr)).toBe(true);
    expect(releasePlan(st, file(id))).toBeUndefined();
    // not shared with customs: customs doesn't get it
    expect(seesDoc(st, file(id), CUSTOMS, fr)).toBe(false);
  });
});

describe("an agency's question", () => {
  it("its answer reaches the agency that asked; it may still ask once the file is declared, until it is cancelled", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = open("FOB Mundra", "INMUN", { share: true, etd: "2026-10-10", eta: "2026-10-30" });
    // the file reaches Rosselkhoznadzor once the goods ship, the supplier's invoice and packing list sent on
    invoice(id, "FOB Mundra");
    put(id, "PL"); put(id, "BL");
    const sent = releasePlan(st, file(id))!;
    COMMANDS.releaseDocuments(st, imp, id, sent.to, sent.docs, sent.plan);
    const rsn = Object.values(st.orgs).find((o) => o.kind === "agency" && o.short.en === "Rosselkhoznadzor")!.id;
    const officer = { org: rsn, person: Object.values(st.people).find((p) => p.org === rsn)!.id };
    COMMANDS.askQuestion(st, officer, id, { en: "Send the phytosanitary certificate", ru: "Пришлите фитосанитарный сертификат" }, "PHYTO");
    const q = file(id).checklist.find((i) => i.question)!;
    // the importer passes the request on to the supplier, who issues it
    COMMANDS.passOn(st, imp, id, [q.key]);
    FORM.submitDocument(st, supplier, id, q.key, { name: "phyto.pdf", size: 1000, sha256: "9".repeat(64) }, "link", undefined, { number: "PC-1", date: "2026-10-05" });
    const doc = file(id).checklist.find((i) => i.key === q.key)!.doc!;
    expect(releasePlan(st, file(id))!.plan.find((x) => x.doc === doc)!.to).toContain(rsn);
    file(id).declaration.state = "approved";
    // the body decides on the goods, and may ask for what it needs to
    COMMANDS.askQuestion(st, officer, id, { en: "Send the certificate of origin", ru: "Пришлите сертификат о происхождении" }, "COO");
    expect(file(id).checklist.filter((i) => i.question).length).toBe(2);
    file(id).cancelled = { at: new Date().toISOString(), by: imp.person, reason: { en: "Order cancelled" } };
    expect(() => COMMANDS.askQuestion(st, officer, id, { en: "Send the analysis" }, "COA")).toThrow();
  });
});

describe("sharing a file with customs", () => {
  it("sends, in the same signed step, the documents customs and the agencies use, and nothing else", () => {
    const id = open("FOB Mundra", "INMUN");
    invoice(id, "FOB Mundra");
    put(id, "PL");
    FORM.submitDocument(st, imp, id, item(id, "FREIGHT")!.key, { name: "freight.pdf", size: 1000, sha256: "d".repeat(64) }, "member", undefined, { number: "FW-9", currency: "USD", total: 1800 });
    FORM.addDocument(st, imp, id, "PO", { name: "po.pdf", size: 1000, sha256: "f".repeat(64) }, { number: "PO-5" });
    const share = govShare(st, file(id), imp.org);
    const types = share.docs.map((d) => st.docs[d].type).sort();
    // the invoice, the packing list and the freight invoice (the value), and the broker's appointment it declares under
    // (a copy of the importer's appointment in force, on the file once the broker took it), never the purchase order
    expect(types).toEqual(["FREIGHT", "INV", "MANDATE", "PL"]);
    expect(share.to).toContain(CUSTOMS);
    COMMANDS.releaseDocuments(st, imp, id, share.to, share.docs);
    expect(file(id).customs.shared).toBe(true);
    for (const d of share.docs) expect(seesDoc(st, file(id), CUSTOMS, d)).toBe(true);
    const po = file(id).docs.find((d) => st.docs[d].type === "PO")!;
    expect(seesDoc(st, file(id), CUSTOMS, po)).toBe(false);
    // nothing left to share now
    expect(govShare(st, file(id), imp.org).docs).toEqual([]);
  });
});

describe("the declaration's notices", () => {
  it("go to the importer and customs the file is shared with: the forwarder isn't told of the approval", () => {
    const id = "SF-26-0398", broker = { org: "tpartner", person: "p-orlov" };
    expect(file(id).forwarder).toBe("severput");
    COMMANDS.approveDeclaration(st, broker, id);
    const told = st.notices.filter((n) => n.href.includes(id) && /^Declaration approved ·/.test(n.title.en));
    expect(told.length).toBeGreaterThan(0);
    expect([...new Set(told.map((n) => n.org))].sort()).toEqual([file(id).importer, ...(file(id).customs.shared ? ["fts"] : [])].sort());
    expect(told.map((n) => n.org)).not.toContain("severput");
  });
});

describe("the contract's currency", () => {
  it("is one the Bank of Russia rates: a file in a currency its table lacks doesn't open, else no duty or tax is estimated (CW-09)", () => {
    expect(() => open("CIF Saint Petersburg", undefined, { currency: "ARS" })).toThrow(expect.objectContaining({ code: "no_rate" }));
    expect(() => open("CIF Saint Petersburg", undefined, { currency: "MAD" })).toThrow(expect.objectContaining({ code: "no_rate" }));
    expect(file(open("CIF Saint Petersburg", undefined, { currency: "EUR" })).currency).toBe("EUR");
  });
});
