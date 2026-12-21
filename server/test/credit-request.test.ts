import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { observe } from "@core/workflow/trace";
import { creditDetails } from "@core/credit";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { stepRank, stepsOf } from "@core/process";
import { seesDoc, toRelease, usersOf } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The importer asks its bank for a credit with what the file already holds: the supplier's pro-forma, its own import
// licence and the credit's details. The bank asks for anything else it needs as every party asks (bank-asks.test.ts).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.charCodeAt(0).toString(16).padStart(2, "0").repeat(32) });
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const open = (incoterm = "CFR Saint Petersburg") => take(COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm,
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "paper",
})) as string);
// the supplier's pro-forma in, then the importer names its bank and asks for the credit with it
const asked = (incoterm?: string) => {
  const id = open(incoterm);
  FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-1", currency: "USD", total: 30000 });
  const pf = item(id, "PROFORMA")!.doc!;
  COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [pf], [item(id, "LC")!.key]);
  const bank = file(id).bank!;
  const desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
  return { id, bank, desk };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true }); st = seed(AT); });

describe("goods that need an import permit before they ship, under a credit", () => {
  // live turkeys: Rosselkhoznadzor's import permit, applied for with the proforma; the bank opens the credit against it
  const turkeys = () => take(COMMANDS.createShipment(st, imp, withProducts({
    mode: "sea", country: "SA", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Dammam",
    codes: ["0105120000"], share: true, broker: "tpartner", payment: "lc", billKind: "swb",
  })) as string);

  it("the permit comes after the proforma and before the credit, in the importer's order of work and in the steps", () => {
    const id = turkeys();
    // (the permit is the importer's own item with its own term: no bank or payment waits for it, A2-02)
    const permit = file(id).checklist.filter((i) => i.type === "IMPPERMIT" && i.due === "before_shipping");
    expect(permit.map((i) => i.type)).toEqual(["IMPPERMIT"]);
    expect(stepRank(item(id, "PROFORMA")!)).toBeLessThan(stepRank(permit[0]));
    expect(stepRank(permit[0])).toBeLessThan(stepRank(item(id, "LC")!));
    const steps = stepsOf(file(id), Date.parse(AT)), keys = steps.map((x) => x.key);
    // the proforma in a step of its own, before the permit; the credit after it
    expect(keys.indexOf("proforma")).toBeLessThan(keys.indexOf("approvals"));
    expect(keys.indexOf("approvals")).toBeLessThan(keys.indexOf("credit"));
    expect(steps.find((x) => x.key === "proforma")!.items.map((i) => i.type)).toEqual(["PROFORMA"]);
    expect(steps.find((x) => x.key === "credit")!.items.map((i) => i.type)).not.toContain("PROFORMA");
    // the freight invoice goes with the carriage, not among the supplier's documents; the payment under the credit
    // shows after loading and before arrival even while no bank is named yet
    expect(steps.find((x) => x.key === "shipping")!.items.map((i) => i.type)).toContain("FREIGHT");
    expect(steps.find((x) => x.key === "supplier")!.items.map((i) => i.type)).not.toContain("FREIGHT");
    expect(file(id).bank).toBeUndefined();
    expect(keys.indexOf("shipping")).toBeLessThan(keys.indexOf("payment"));
    // (the supplier presents, and the importer settles: run F, 10 November)
    expect(steps.find((x) => x.key === "payment")!.who).toEqual(["ningbo", file(id).importer]);
  });

  it("the permit goes to the supplier: its country's certificate is issued to the permit's conditions", () => {
    const id = turkeys();
    expect(usersOf(st, file(id), "IMPPERMIT")).toContain("ningbo");
    // (its term is asked: a permit without one was never read against the arrival, QA DOP-03)
    expect(() => COMMANDS.submitDocument(st, imp, id, item(id, "IMPPERMIT")!.key, pdf("rsn"), "member", undefined, { number: "RSN-AH-26-2" })).toThrow(/Enter the date the permit runs to/);
    FORM.submitDocument(st, imp, id, item(id, "IMPPERMIT")!.key, pdf("rsn"), "member", undefined, { number: "RSN-AH-26-2", validUntil: "2026-12-31" });
    const permit = item(id, "IMPPERMIT")!.doc!;
    expect(seesDoc(st, file(id), "ningbo", permit) || toRelease(st, file(id)).some((r) => r.doc === permit && r.to.includes("ningbo"))).toBe(true);
  });

  it("a credit asked before the permit is in is no step ahead of anything; the permit in isn't sent to the bank with the request (A2-02)", () => {
    const id = turkeys();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-1", currency: "USD", total: 30000 });
    const pf = item(id, "PROFORMA")!.doc!;
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [pf], [item(id, "LC")!.key]);
    expect(file(id).wentAhead?.some((w) => w.step === "bank:permit")).toBeFalsy();
    // another file: the permit first, then the credit
    const id2 = turkeys();
    FORM.submitDocument(st, supplier, id2, item(id2, "PROFORMA")!.key, pdf("pf2"), "link", undefined, { number: "PI-2", currency: "USD", total: 30000 });
    FORM.submitDocument(st, imp, id2, item(id2, "IMPPERMIT")!.key, pdf("rsn"), "member", undefined, { number: "RSN-AH-26-1", validUntil: "2026-12-31" });
    const permitDoc = item(id2, "IMPPERMIT")!.doc!;
    expect(permitDoc).toBeTruthy();
    COMMANDS.shareWithBank(st, imp, id2, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [item(id2, "PROFORMA")!.doc!], [item(id2, "LC")!.key]);
    expect(file(id2).wentAhead?.some((w) => w.step === "bank:permit")).toBeFalsy();
    expect(seesDoc(st, file(id2), file(id2).bank!, permitDoc)).toBe(false);
  });
});

describe("the goods loaded under a credit", () => {
  it("the sailing day passed before the credit is in loads nothing: the seller ships against the credit (TRADE-FLOWS P4.9)", () => {
    const { id, desk } = asked();
    file(id).etd = "2026-09-30T09:00:00.000Z";
    expect([...observe(st, file(id), Date.parse(AT))]).not.toContain("loaded");
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "LC-1", currency: "USD", total: 30000 });
    expect([...observe(st, file(id), Date.parse(AT))]).toEqual(expect.arrayContaining(["credit:in", "loaded"]));
  });
});

describe("the request for a credit", () => {
  it("carries the pro-forma, which goes nowhere else", () => {
    const { id, bank } = asked();
    const pf = item(id, "PROFORMA")!.doc!;
    expect(seesDoc(st, file(id), bank, pf)).toBe(true);
    expect(seesDoc(st, file(id), "ningbo", pf)).toBe(true);
  });

  it("states the credit as the file has it, for the bank's form", () => {
    const { id } = asked();
    const rows = creditDetails(st, file(id));
    const row = (k: string) => rows.find((r) => r.k.en === k)?.v.en ?? "";
    expect(row("Applicant")).toBe("Gorizont Trade LLC · OGRN 1187746512348 · INN 7714052367");
    expect(rows.find((r) => r.k.en === "Applicant")?.v.ru).toBe("ООО «Горизонт Трейд» · ОГРН 1187746512348 · ИНН 7714052367");
    expect(row("Amount")).toMatch(/^USD 30,000/);
    expect(row("Delivery terms")).toBe("CFR Saint Petersburg (Incoterms 2020)");
    // the place of final destination (MT700 44B): where the seller's carriage ends, the named place of a C or D rule;
    // under an F rule the post the file names (audit Obs-18f: DAP Moscow read the post of entry)
    expect(row("Shipment")).toBe("Sea, from India to Saint Petersburg");
    // the buyer insures under CFR, the policy to its bank in the bank's favour (the goods are its security)
    expect(row("Insurance")).toBe("By Gorizont Trade; the policy to Sila Test Bank, in its favour");
    // what the credit calls for is the beneficiary's, presented after shipment: not the import papers. The invoice states
    // each line's origin, so no certificate of origin (rice from India: no duty-free origin), and no packing list where
    // the invoice gives each line's packages and weights (the owner, 31 October)
    // the bill as practice words it: to the bank's order, its freight marking from the terms (CFR: the seller paid it), and
    // the applicant to notify (ISBP 821 E25-E26; B1, 8 Nov)
    expect(row("Documents required (field 46A)")).toMatch(/ presents them after shipment: Commercial invoice stating each line's origin and each line's packages, net and gross weight, and the shipping marks; bill of lading to the order of Sila Test Bank, marked freight prepaid, notify Gorizont Trade$/);
    // under FOB the buyer pays the freight: marked freight collect
    file(id).incoterm = "FOB Ningbo";
    const pf = st.docs[item(id, "PROFORMA")!.doc!]; pf.incoterm = "FOB Ningbo";
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Documents required (field 46A)")?.v.en).toMatch(/bill of lading to the order of Sila Test Bank, marked freight collect, notify Gorizont Trade$/);
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Shipment")?.v.en).toBe("Sea, from India to Big Port of Saint Petersburg");
    file(id).incoterm = pf.incoterm = "DAP Moscow";
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Shipment")?.v.ru).toBe("Море, пункт отправления — Индия, пункт назначения — Moscow");
    // the beneficiary's bank as its pro-forma states it (its form asks it under a credit: entry-rules.ts asksBank)
    expect(row("Beneficiary's bank (advising bank)")).toMatch(/^Bank of Ningbo, Trade Finance · SWIFT BKNBCN2NXXX/);
    // and none on the pro-forma (one sent before the form asked it): no row made up
    Object.assign(pf, { payBank: undefined, payBic: undefined, payAccount: undefined });
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Beneficiary's bank (advising bank)")?.v.en ?? "").toBe("");
  });

  it("in bulk, calls for the weight certificate and the charter party bill's freight marking, never packages or marks (manual run 18)", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({
      mode: "sea", country: "IN", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "FOB Kandla",
      codes: ["1003900000"], share: true, broker: "tpartner", payment: "lc", billKind: "paper", bulk: true,
    }) as never) as string);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-B", currency: "USD", total: 684000, incoterm: "FOB Kandla" });
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [item(id, "PROFORMA")!.doc!], [item(id, "LC")!.key]);
    const calls = creditDetails(st, file(id)).find((r) => r.k.en === "Documents required (field 46A)")?.v.en ?? "";
    expect(calls).not.toMatch(/packages|shipping marks|freight collect/);
    expect(calls).toMatch(/Commercial invoice stating each line's origin; weight certificate; charter party bill of lading to the order of Sila Test Bank, marked freight payable as per charter party, notify Gorizont Trade$/);
  });

  it("lists the goods the pro-forma offers, with the file's codes and origin, and says an eBL is presented electronically", () => {
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-2", currency: "USD", total: 30000,
      lines: [{ desc: { en: "Basmati rice, 1121 steam" }, hs: "", qty: 500, unit: "bag", unitPrice: 60, value: 30000, origin: "", packages: 0, netKg: 0, grossKg: 0 }] } as never);
    // the pro-forma gives neither the code nor the origin: the file's stand in (TRADE-FLOWS S3)
    const goods = creditDetails(st, file(id)).filter((r) => r.k.en === "Goods").map((r) => r.v.en);
    expect(goods).toHaveLength(1);
    expect(goods[0]).toBe("Basmati rice, 1121 steam · HS 1006302100 · 500 bag at USD 60 · origin India");
    // an eBL is presented electronically, so the credit says so in its rules (eUCP 2.1)
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Applicable rules (field 40E)")).toBeUndefined();
    file(id).billKind = "ebl";
    expect(creditDetails(st, file(id)).find((r) => r.k.en === "Applicable rules (field 40E)")?.v.en)
      .toBe("EUCP LATEST VERSION: the eBL is presented electronically");
  });

  it("names the beneficiary's bank as its pro-forma states it: where the credit is advised and paid", () => {
    const { id } = asked();
    Object.assign(st.docs[item(id, "PROFORMA")!.doc!], { payBank: "Ningbo Commercial Bank", payBic: "nbcbcnbn", payAccount: "CN-0012-3456-7890" });
    const rows = creditDetails(st, file(id));
    expect(rows.find((r) => r.k.en === "Beneficiary's bank (advising bank)")?.v.en).toBe("Ningbo Commercial Bank · SWIFT NBCBCNBN · account CN-0012-3456-7890");
  });
});

describe("the credit's payment and insurance", () => {
  it("follows the payment under the credit: the supplier presents once its documents and the bill are in, then the bank decides", () => {
    const { id, bank } = asked();
    const at = (s: ReturnType<typeof file>) => stepsOf(s, Date.parse(AT), true, sets).find((x) => x.key === "payment")!;
    let sets: Parameters<typeof stepsOf>[3] = [];
    expect(at(file(id))).toMatchObject({ state: "upcoming", who: ["ningbo", bank, file(id).importer], items: [] });
    // everything in: the supplier's turn to present
    const all = { ...file(id), checklist: file(id).checklist.map((i) => ({ ...i, state: "checked" as const })) };
    expect(at(all).state).toBe("now");
    // presented: the bank's turn; honoured and released: done
    sets = [{ id: "BS-1", shipment: id, to: bank, presentedAt: "2026-10-20T08:00:00.000Z", acts: [] }];
    expect(at(all)).toMatchObject({ state: "now", when: "2026-10-20T08:00:00.000Z" });
    sets = [{ ...sets[0], acts: [{ kind: "complying", ref: "R-1", at: "2026-10-22T08:00:00.000Z", by: "p" }, { kind: "released", ref: "R-2", at: "2026-10-22T09:00:00.000Z", by: "p" }] }];
    expect(at(all).state).toBe("done");
    // a file paid on open account has no such step
    expect(stepsOf({ ...all, payment: "open" }, Date.parse(AT), true, sets).some((x) => x.key === "payment")).toBe(false);
  });

  it("under CIF the seller insures: the credit calls for its insurance certificate, not the applicant's cover", () => {
    const { id: cif } = asked("CIF Saint Petersburg");
    const rows = creditDetails(st, file(cif));
    expect(rows.some((r) => r.k.en === "Insurance")).toBe(false);
    expect(rows.find((r) => r.k.en === "Documents required (field 46A)")!.v.en).toMatch(/insurance certificate for at least 110% of the CIF value/);
  });
});
