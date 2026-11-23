import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { againstTerms } from "@core/bank";
import { runChecks } from "@core/engine";
import { seed } from "@core/seed";
import { canAskImporter, canAskSellerFor, canReturn } from "@core/policy";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Tawfiq's packs 43 to 47 (scripts/packs/nour-43-47.cjs, Arabic, his Nour companies) and the owner's 48 to 52
// (scripts/packs/vas-48-52.cjs, English, his Vas companies) replayed through Sila's rules, as packs-33-42 does: each
// shipment opened as its select sheet says, each document sent with what the sheet has the sender type, the planted
// defect caught by the check the sheet names, its corrected copy clearing it, and nothing else failing. The hard ones
// also take the credit's steps the sheet has each party take: the bank's refusal and the broker's request to the
// importer (46, 51), the amendment declined then issued (47, 52). PACKS_LOG=<file> writes what each step asked and found.
const R = createRequire(import.meta.url);
const A = R("../../scripts/packs/nour-43-47-data.cjs"), V = R("../../scripts/packs/vas-48-52-data.cjs");
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-18T08:00:00.000Z";
type Ac = { org: string; person: string };
const imp: Ac = { org: "gorizont", person: "p-sokolova" }, sup: Ac = { org: "tawfiq", person: "p-tawfiq" }, broker: Ac = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
// (a Saudi supplier's certificate of origin isn't asked in Russia, its goods claiming no tariff preference: the pack's
// certificate goes on the file once the importer asks for it)
const askCoo = (id: string, t: string) => { if (t === "COO" && !file(id).checklist.some((x) => x.type === "COO")) COMMANDS.askDocument(st, imp, id, "COO", file(id).exporter); };
const item = (id: string, t: string) => { askCoo(id, t); const i = [...file(id).checklist].reverse().find((x) => x.type === t && !x.doc) ?? file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${asked(id)}`); return i; };
const asked = (id: string) => file(id).checklist.map((i) => `${i.type}(${i.owner}${i.doc ? "" : ", open"})`).join(", ");
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const all = (id: string, tag: string) => log(`-- ${tag}\n` + runChecks(st, file(id)).map((c) => `   ${c.state} ${c.key}: ${c.label.en} :: ${c.detail?.en ?? ""}`).join("\n"));
const rows = (id: string) => againstTerms(st, file(id)).map((r) => `${r.ok} ${r.label.en}: ${r.detail.en}`).join(" | ");
const row = (id: string, label: string) => againstTerms(st, file(id)).find((r) => r.label.en === label);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const actorOf = (org: string): Ac => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const send = (id: string, a: Ac, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
type LineEdits = { prices?: Record<number, number>; hs?: Record<number, string>; origin?: string; packages?: Record<number, number>; gross?: Record<number, number> };
const lines = (ls: F[], { prices = {}, hs = {}, origin, packages = {}, gross = {} }: LineEdits = {}) => ls.map((l: F, i: number) => {
  const price = prices[i] ?? l.price;
  return { desc: { en: l.desc, ar: l.desc }, hs: hs[i] ?? l.hs, qty: l.qty, unit: l.unit, unitPrice: price, value: Math.round(l.qty * price * 100) / 100,
    netKg: l.net, grossKg: gross[i] ?? l.gross, packages: packages[i] ?? l.packages, origin: origin ?? l.origin };
});
const open = (f: F, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: f.lines[0].origin, from: f.from ?? "SA", exporter: "tawfiq", currency: f.currency, incoterm: f.incoterm, codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "tpartner", autoRelease: true, ...more } as NewShipment) as string;
let PAY: Record<string, string> = {};
const rule = (f: F) => f.incoterm.split(" ")[0];
const proforma = (id: string, f: F, withBank = true) => send(id, sup, "PROFORMA", { number: f.proformaNo, date: f.dates.pi, currency: f.currency, incoterm: rule(f), total: f.total, lines: lines(f.lines), ...(withBank ? PAY : {}) });
const invoice = (id: string, f: F, o: { tag?: string; hs?: Record<number, string>; origin?: string; more?: Record<string, unknown> } = {}) => {
  const ln = lines(f.lines, o);
  return send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: rule(f), total: Math.round(ln.reduce((a, l) => a + l.value, 0) * 100) / 100, marks: f.marks, lines: ln, ...PAY, ...o.more }, o.tag ?? "INV");
};
const coo = (id: string, f: F, tag = "COO") =>
  send(id, sup, "COO", { number: f.coo.number, date: f.coo.date ?? f.dates.coo ?? f.dates.inv, form: "general", issuedIn: "SA", issuingBody: f.coo.chamber ?? "Ministry of Industry and Mineral Resources", producerName: f.producer.ar ?? f.producer.name, lines: lines(f.lines) }, tag);
const pl = (id: string, f: F) => { if (has(id, "PL")) send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f.lines) }); };
const LINE = "pearl";
const bankId = () => Object.values(st.orgs).find((o) => o.kind === "bank")!.id;
const has = (id: string, t: string) => file(id).checklist.some((i) => i.type === t && !i.doc);
const sets = (id: string) => (st.bankSets ?? []).filter((x) => x.shipment === id);
const credit = (id: string, f: F, calls: string[], consigneeAsked: string, latest = f.credit.latest, more: Record<string, unknown> = {}, tag = "LC") =>
  send(id, actorOf(bankId()), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: latest, validUntil: f.credit.expiry,
    availableWith: "Any bank", presentationDays: f.credit.days, calls, consigneeAsked, partials: "not allowed", ...more }, tag);
const atArrival = (id: string) => { COMMANDS.updateDates(st, imp, id, file(id).etd, NOW); };
const seaDo = (id: string, n: string, f: F) => { COMMANDS.correctDetails(st, imp, id, { agent: LINE }); atArrival(id); send(id, actorOf(LINE), "DO", { number: n, date: f.dates.do }); };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const seeded = (name: string, bank: { name: string; bic: string; account: string }) => () => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(NOW) }); st = seed(NOW);
  st.orgs.tawfiq = { ...st.orgs.ningbo, id: "tawfiq", name: { en: name, ar: name }, short: { en: name, ar: name }, country: "SA", email: "export@tawfiq-supply.example" };
  st.people["p-tawfiq"] = { ...st.people["p-chen"], id: "p-tawfiq", org: "tawfiq", email: "tawfiq@tawfiq-supply.example" };
  PAY = { payBank: bank.name, payBic: bank.bic, payAccount: bank.account };
};

/** The broker takes the file (its invitation answered), so the documents go to it as they come in. */
const take = (id: string) => { if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, broker, id); expect(file(id).broker).toBe(broker.org); };

/** The bank refuses the presented set naming one document, held for corrected ones; the broker, reading the documents it
 * sees as sent, asks the importer for a correction of its own on `type`; the importer asks the supplier: the point added
 * to the supplier's correction of what the bank refused, or the document sent back. */
function refusedThenBrokerAsks(id: string, f: F, type: string, refusedDoc: string, brokerText: { en: string; ar: string }) {
  const bank = actorOf(bankId());
  // Sila's pre-check holds the presentation over what it found: the supplier presents the documents as they are
  if (!sets(id).some((x) => !x.replacedBy && x.to)) COMMANDS.presentAsTheyAre(st, sup, id);
  const set = sets(id).find((x) => !x.replacedBy && x.to)!;
  expect(set, `no set presented: ${asked(id)}`).toBeTruthy();
  if (set.to && !set.received) COMMANDS.receiveOriginals(st, bank, id, set.id);
  COMMANDS.recordBankAct(st, bank, id, set.id, "discrepant", f.refusal.ref, f.refusal.text, [refusedDoc], { disposal: "holding" });
  const row0 = file(id).checklist.find((i) => i.type === type)!;
  // the broker's view: the document as sent, its send back closed, its request to the importer open
  const v = viewFor(st, broker.org), vs = v.shipments.find((x) => x.id === id)!, vi = vs.checklist.find((i) => i.type === type)!;
  expect(vi.state).toBe("checked");
  expect(canReturn(v, broker, vs, vi)).toBe(false);
  expect(canAskImporter(v, broker, vs, vi)).toBe(true);
  COMMANDS.askImporter(st, broker, id, row0.key, brokerText);
  expect(canAskSellerFor(st, imp, file(id), row0)).toBe(true);
  const refused = row0.doc === refusedDoc;
  COMMANDS.answerBrokerAsk(st, imp, id, row0.key, { seller: true });
  const after = file(id).checklist.find((i) => i.type === type)!;
  if (refused) expect(after.alsoAsked?.reason.en).toBe(brokerText.en);
  else expect([after.state, after.reason?.en]).toEqual(["needs_correction", brokerText.en]);
  expect(after.brokerAsk?.answer?.seller).toBe(true);
}

/** The importer asks its bank to extend the latest day to ship; the bank declines the first, issues the second; the
 * supplier accepts it. */
function amendedCredit(id: string, f: F, calls: string[], consigneeAsked: string) {
  const bank = actorOf(bankId()), lc = () => file(id).checklist.find((i) => i.type === "LC")!;
  COMMANDS.returnItem(st, imp, id, lc().key, { en: f.amend.first, ar: f.amend.first });
  COMMANDS.declineAmendment(st, bank, id, lc().key, f.amend.declined.ref, f.amend.declined.reason);
  expect(lc().amendDeclined?.ref).toBe(f.amend.declined.ref);
  COMMANDS.returnItem(st, imp, id, lc().key, { en: f.amend.second, ar: f.amend.second });
  FORM.submitDocument(st, bank, id, lc().key, pdf(`${id}-lc-amended`), "member", undefined,
    { number: f.credit.number, date: f.dates.amend, currency: f.currency, total: f.total, latestShipment: f.credit.amended, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls, consigneeAsked, partials: "not allowed", amendment: f.credit.amendment } as never);
  COMMANDS.answerAmendment(st, sup, id, lc().doc!, true);
}

describe("Tawfiq's packs 43 to 47 through Sila's rules", () => {
  beforeEach(seeded("Nour test supplier", R("../../scripts/packs/nour-20-22.cjs").SUPPLIER.bank));

  it("43 (easy): glassware by air from China: the invoice says made in Vietnam", () => {
    const f = A.S43;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { origin: f.badOrigin, tag: "inv-v1" });
    log(`43 asked: ${asked(id)}`);
    const v1 = check(id, "origin"); log(`43 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*Vietnam/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "origin")[0]).toMatch(/^pass/);
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Guangzhou", polCode: "CNCAN", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gorizont" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    atArrival(id);
    send(id, imp, "DO", { number: "KACS-DO-26-31443", date: f.dates.do });
    all(id, "43 at the end"); log(`43 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("44 (easy): aluminium foil by road: the packing list added unasked, 800 kg under", () => {
    const f = A.S44;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    log(`44 asked: ${asked(id)}`);
    expect(has(id, "PL")).toBe(false);
    coo(id, f);
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: f.plate, packages: f.packages, grossKg: f.gross, consignee: "gorizont" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    const added = FORM.addDocument(st, sup, id, "PL", pdf(`${id}-pl-v1`), { number: f.plNo, date: f.dates.pl, lines: lines(f.lines, { gross: { 0: f.badGross } }) } as never) as unknown as string;
    const v1 = check(id, "added"); log(`44 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: /);
    const old = file(id).docs.find((d) => st.docs[d]?.type === "PL" && st.docs[d].number === f.plNo)!;
    FORM.addDocument(st, sup, id, "PL", pdf(`${id}-pl-v2`), { number: f.plNo, date: f.dates.pl, lines: lines(f.lines) } as never, old);
    log(`44 v2 ${check(id, "added")}`); void added;
    expect(check(id, "added")[0]).toMatch(/^pass/);
    atArrival(id);
    all(id, "44 at the end"); log(`44 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("45: cookware and tea sets by sea from China, paid in advance: the tea sets' code on the invoice", () => {
    const f = A.S45;
    const id = open(f, { mode: "sea", post: "spb", payment: "advance", billKind: "swb" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    send(id, imp, "SETTLE", { number: f.transfer.ref, date: f.transfer.date, currency: f.currency, total: f.total, payAccount: PAY.payAccount });
    COMMANDS.confirmPayment(st, sup, id);
    invoice(id, f, { hs: { 1: f.badHs }, tag: "inv-v1" });
    log(`45 asked: ${asked(id)}`);
    const v1 = check(id, "declared"); log(`45 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*691200/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "declared")[0]).toMatch(/^pass/);
    pl(id, f);
    const t = has(id, "SWB") ? "SWB" : "BL";
    send(id, sup, t, { number: f.swb, date: f.dates.board, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gorizont" }, t, { etd: f.dates.board, eta: f.dates.eta });
    seaDo(id, "NSH-DO-26-0245", f);
    all(id, "45 at the end"); log(`45 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("46 (hard): sanitaryware under a credit: the bill to the shipper's order; the broker asks the importer, the importer the supplier", () => {
    const f = A.S46;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper" });
    take(id);
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    credit(id, f, ["INV", "PL", "BL", "COO"], "order_issuing_bank");
    invoice(id, f, { more: { creditRef: f.credit.number } });
    pl(id, f);
    coo(id, f);
    log(`46 asked: ${asked(id)}`);
    const bl = (consignee: string, tag: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.containers.join(", "), packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee }, tag, { etd: f.dates.bl, eta: f.dates.eta });
    bl("tawfiq", "bl-v1");
    const v1 = row(id, "Consignee the credit asks for"); log(`46 v1 ${v1?.ok} ${v1?.detail.en} || ${rows(id)}`);
    expect(v1?.ok).toBe(false);
    refusedThenBrokerAsks(id, f, "INV", item(id, "BL").doc!, { en: f.broker.text, ar: f.broker.text });
    invoice(id, f, { tag: "inv-v2", more: { creditRef: f.credit.number } });
    bl(bank, "bl-v2");
    expect(row(id, "Consignee the credit asks for")?.ok).toBe(true);
    log(`46 after: ${rows(id)} :: ${asked(id)}`);
    all(id, "46 at the end"); log(`46 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("47 (the hardest): office furniture under a credit: its latest day to ship before the sailing; the amendment declined, then issued", () => {
    const f = A.S47;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId(), calls = ["INV", "PL", "BL", "COO"];
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    credit(id, f, calls, "order_issuing_bank");
    // the planted defect: against the credit as issued, the bill shipped on the sailing booked is late
    const bl = (tag: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.containers.join(", "), packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bank }, tag, { etd: f.dates.bl, eta: f.dates.eta });
    const before = structuredClone(st);
    bl("bl-probe");
    const v1 = row(id, "Shipped in time"); log(`47 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    st = before;
    amendedCredit(id, f, calls, "order_issuing_bank");
    invoice(id, f, { more: { creditRef: f.credit.number } });
    pl(id, f);
    coo(id, f);
    bl("bl");
    const v2 = row(id, "Shipped in time"); log(`47 v2 ${v2?.ok} ${v2?.detail.en} || ${rows(id)}`);
    expect(v2?.ok).toBe(true);
    all(id, "47 at the end"); log(`47 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });
});

describe("the owner's packs 48 to 52 through Sila's rules", () => {
  beforeEach(seeded("Tawfiq & co", V.SUPPLIER.bank));

  it("48 (easy): sunglasses and flasks by air: the flasks' code on the invoice", () => {
    const f = V.S48;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { hs: { 1: f.badHs }, tag: "inv-v1" });
    log(`48 asked: ${asked(id)}`);
    const v1 = check(id, "declared"); log(`48 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*732393/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "declared")[0]).toMatch(/^pass/);
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Shenzhen", polCode: "CNSZX", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gorizont" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    atArrival(id);
    send(id, imp, "DO", { number: "KACS-DO-26-31448", date: f.dates.do });
    all(id, "48 at the end"); log(`48 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("49 (easy): PVC pipes by road: the packing list added unasked, 50 bundles over", () => {
    const f = V.S49;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    log(`49 asked: ${asked(id)}`);
    expect(has(id, "PL")).toBe(false);
    coo(id, f);
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: "7745", packages: f.packages, grossKg: f.gross, consignee: "gorizont" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    FORM.addDocument(st, sup, id, "PL", pdf(`${id}-pl-v1`), { number: f.plNo, date: f.dates.pl, lines: lines(f.lines, { packages: { 0: f.badPackages } }) } as never);
    const v1 = check(id, "added"); log(`49 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: /);
    const old = file(id).docs.find((d) => st.docs[d]?.type === "PL" && st.docs[d].number === f.plNo)!;
    FORM.addDocument(st, sup, id, "PL", pdf(`${id}-pl-v2`), { number: f.plNo, date: f.dates.pl, lines: lines(f.lines) } as never, old);
    expect(check(id, "added")[0]).toMatch(/^pass/);
    atArrival(id);
    all(id, "49 at the end"); log(`49 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("50: towels and sheets by sea, documents against payment: the invoice says made in Pakistan", () => {
    const f = V.S50;
    const id = open(f, { mode: "sea", post: "spb", payment: "cad", collection: "dp", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    COMMANDS.nameBank(st, imp, id, bankId());
    invoice(id, f, { origin: f.badOrigin, tag: "inv-v1" });
    log(`50 asked: ${asked(id)}`);
    const v1 = check(id, "origin"); log(`50 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*Pakistan/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "origin")[0]).toMatch(/^pass/);
    pl(id, f);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Nhava Sheva", polCode: "INNSA", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bankId() }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    log(`50 after the bill: ${asked(id)}`);
    all(id, "50 at the end"); log(`50 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("51 (hard): tableware under a credit: the invoice without the credit's number; the broker asks the importer, the importer the supplier", () => {
    const f = V.S51;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper" });
    take(id);
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    credit(id, f, ["INV", "PL", "BL", "COO"], "order_issuing_bank");
    invoice(id, f, { tag: "inv-v1", more: { creditRef: f.badCredit } });
    pl(id, f);
    coo(id, f);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bank }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    log(`51 asked: ${asked(id)} :: ${rows(id)}`);
    const v1 = row(id, "Credit number on the invoice"); log(`51 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    refusedThenBrokerAsks(id, f, "INV", item(id, "INV").doc!, { en: f.broker.text, ar: f.broker.text });
    invoice(id, f, { tag: "inv-v2", more: { creditRef: f.credit.number } });
    expect(row(id, "Credit number on the invoice")?.ok).toBe(true);
    all(id, "51 at the end"); log(`51 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("52 (the hardest): luggage by air under a credit: its latest day to ship before the flight; the amendment declined, then issued", () => {
    const f = V.S52;
    const id = open(f, { mode: "air", post: "airport", payment: "lc" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId(), calls = ["INV", "AWB"];
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    credit(id, f, calls, "issuing_bank");
    const awbDoc = (tag: string) => send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Guangzhou", polCode: "CNCAN", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: bank }, tag, { etd: f.dates.awb, eta: f.dates.eta });
    const before = structuredClone(st);
    awbDoc("awb-probe");
    const v1 = row(id, "Shipped in time"); log(`52 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    st = before;
    amendedCredit(id, f, calls, "issuing_bank");
    invoice(id, f, { more: { creditRef: f.credit.number } });
    awbDoc("awb");
    const v2 = row(id, "Shipped in time"); log(`52 v2 ${v2?.ok} ${v2?.detail.en} || ${rows(id)}`);
    expect(v2?.ok).toBe(true);
    all(id, "52 at the end"); log(`52 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });
});
