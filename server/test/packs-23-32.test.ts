import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { againstTerms } from "@core/bank";
import { runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Tawfiq's packs 23 to 32 replayed through Sila's rules (scripts/packs/nour-23-32.cjs), as packs-20-22 does for 20 to
// 22: each shipment opened as its select sheet says, each document sent with what the sheet has the sender type, the
// planted defect caught by the check the sheet names, its corrected copy clearing it, and nothing else failing. The
// parties take the parts the sheets give them: his supplier, his brokerage, Sila's test bank on its link and his
// carrier as the shipping agent, or the line that issues the eBL (31). PACKS_LOG=<file> writes what each step asked and
// found.
const P = createRequire(import.meta.url)("../../scripts/packs/nour-23-32.cjs");
const SUP = P.SUPPLIER;
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-06T08:00:00.000Z";
type A = { org: string; person: string };
const imp: A = { org: "gulf", person: "p-fatima" }, sup: A = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => { const i = [...file(id).checklist].reverse().find((x) => x.type === t && !x.doc) ?? file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${asked(id)}`); return i; };
const asked = (id: string) => file(id).checklist.map((i) => `${i.type}(${i.owner}${i.doc ? "" : ", open"})`).join(", ");
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const all = (id: string, tag: string) => log(`-- ${tag}\n` + runChecks(st, file(id)).map((c) => `   ${c.state} ${c.key}: ${c.label.en} :: ${c.detail?.en ?? ""}`).join("\n"));
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const actorOf = (org: string): A => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const send = (id: string, a: A, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
const lines = (f: F, { batch = false, model = false, year = false, hs = {} as Record<number, string>, prices = {} as Record<number, number>, origin = undefined as string | undefined } = {}) => f.lines.map((l: F, i: number) => {
  const price = prices[i] ?? l.price;
  return { desc: { en: l.desc, ar: l.desc }, hs: hs[i] ?? l.hs, qty: l.qty, unit: l.unit, unitPrice: price, value: Math.round(l.qty * price * 100) / 100,
    netKg: l.net, grossKg: l.gross, packages: l.packages, origin: origin ?? l.origin, ...(batch ? { batch: l.batch, produced: l.produced, expires: l.expires } : {}),
    ...(model ? { model: l.model } : {}), ...(year ? { year: l.year } : {}) };
});
const open = (f: F, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: f.lines[0].origin, from: "SA", exporter: "tawfiq", currency: f.currency, incoterm: f.incoterm, codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "mirqab", autoRelease: true, ...more } as NewShipment) as string;
const pay = { payBank: SUP.bank.name, payBic: SUP.bank.bic, payAccount: SUP.bank.account };
const rule = (f: F) => f.incoterm.split(" ")[0];
const proforma = (id: string, f: F, withBank = true) => send(id, sup, "PROFORMA", { number: f.proformaNo, date: f.dates.pi, currency: f.currency, incoterm: rule(f), total: f.total, lines: lines(f), ...(withBank ? pay : {}) });
const invoice = (id: string, f: F, o: Parameters<typeof lines>[1] & { tag?: string; incoterm?: string; total?: number; credit?: boolean; producer?: boolean } = {}) =>
  send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: o.incoterm ?? rule(f), total: o.total ?? f.total, marks: f.marks, lines: lines(f, o), ...pay,
    ...(o.producer ? { producerName: f.producer.ar } : {}) }, o.tag ?? "INV");
const coo = (id: string, f: F) => send(id, sup, "COO", { number: f.coo.number, date: f.dates.coo ?? f.dates.inv, form: "gcc", issuedIn: "SA", issuingBody: f.coo.chamber, producerName: f.producer.ar, lines: lines(f) });
const LINE = "pearl";
const bankId = () => Object.values(st.orgs).find((o) => o.kind === "bank")!.id;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(NOW) }); st = seed(NOW);
  st.orgs.tawfiq = { ...st.orgs.ningbo, id: "tawfiq", name: { en: "Nour test supplier", ar: "Nour test supplier" }, short: { en: "Nour test supplier", ar: "Nour test supplier" }, country: "SA", email: "export@nour-supply.example" };
  st.people["p-tawfiq"] = { ...st.people["p-chen"], id: "p-tawfiq", org: "tawfiq", email: "tawfiq@nour-supply.example" };
});

describe("packs 23 to 32 through Sila's rules", () => {
  it("23 (easy): tissues by road, paid in advance: the invoice's Incoterm", () => {
    const f = P.S23;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "advance" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    COMMANDS.markPaid(st, imp, id);
    COMMANDS.confirmPayment(st, sup, id);
    log(`23 asked: ${asked(id)}`);
    invoice(id, f, { incoterm: "EXW", tag: "inv-v1" });
    const v1 = check(id, "terms"); log(`23 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "terms")[0]).toMatch(/^pass/);
    log(`23 asked after the invoice: ${asked(id)}`);
    coo(id, f);
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: f.plate, packages: f.packages, grossKg: f.gross, consignee: "gulf" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    all(id, "23 at the end");
    log(`23 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("24 (easy): car parts by air, open account: the air waybill's gross weight", () => {
    const f = P.S24;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    log(`24 asked: ${asked(id)}`);
    coo(id, f);
    const awbDoc = (gross: number, tag: string) => send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: gross, pol: "Jeddah", polCode: "SAJED", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, tag, { etd: f.dates.awb, eta: f.dates.eta });
    awbDoc(f.badGross, "awb-v1");
    const v1 = check(id, "weights"); log(`24 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    awbDoc(f.gross, "awb-v2");
    expect(check(id, "weights")[0]).toMatch(/^pass/);
    send(id, imp, "DO", { number: "KACS-DO-26-31240", date: f.dates.do });
    all(id, "24 at the end");
    log(`24 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("25: stationery from China by sea waybill, open account: the waybill's consignee", () => {
    const f = P.S25;
    const id = open(f, { mode: "sea", post: "spb", payment: "open", billKind: "swb", from: "CN" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    log(`25 asked: ${asked(id)}`);
    send(id, sup, "INSCERT", { number: f.insurance.number, date: f.dates.ins, currency: f.currency, total: f.insurance.sum, effective: f.dates.board });
    const swb = (consignee: string, tag: string) => send(id, sup, "BL", { number: f.swb, date: f.dates.board, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee }, tag, { etd: f.dates.board, eta: f.dates.eta });
    swb(f.badConsignee.name, "swb-v1");
    const v1 = check(id, "consignee"); log(`25 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    swb("gulf", "swb-v2");
    expect(check(id, "consignee")[0]).toMatch(/^pass/);
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0225", date: f.dates.board });
    all(id, "25 at the end");
    log(`25 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("26: pasta by sea, D/A: the health certificate dated after the goods left", () => {
    const f = P.S26;
    const id = open(f, { mode: "sea", post: "spb", payment: "cad", collection: "da", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { batch: true });
    log(`26 asked: ${asked(id)}`);
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f, { batch: true }) });
    coo(id, f);
    COMMANDS.nameBank(st, imp, id, bankId());
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "tawfiq" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    const hc = (date: string, tag: string) => send(id, sup, "HEALTH", { number: f.health.number, date, verifyRef: f.health.verify, produced: "2026-10-19", covers: { batches: f.lines.map((l: F) => l.batch) } }, tag);
    hc("2026-11-04", "hc-v1");
    const v1 = check(id, "certificate-goods"); log(`26 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*after the goods left/);
    hc(f.health.date, "hc-v2");
    expect(check(id, "certificate-goods")[0]).toMatch(/^pass/);
    log(`26 asked after: ${asked(id)}`);
    send(id, sup, "BOE", { number: f.draft.number, date: f.dates.bl, currency: f.currency, total: f.total });
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0226", date: f.dates.do });
    all(id, "26 at the end");
    log(`26 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("27: shampoo and cream by air, paid in advance: one batch without its analysis", () => {
    const f = P.S27;
    const id = open(f, { mode: "air", post: "airport", payment: "advance" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    send(id, imp, "SETTLE", { number: f.transfer.ref, date: f.transfer.date, currency: f.currency, total: f.total, payAccount: SUP.bank.account });
    log(`27 transfer ${check(id, "transfer")}`);
    COMMANDS.confirmPayment(st, sup, id);
    invoice(id, f, { batch: true, producer: true });
    log(`27 asked: ${asked(id)}`);
    coo(id, f);
    const coa = (batches: string[], tag: string) => send(id, sup, "COA", { number: f.coa.number, date: f.coa.date, issuingBody: f.coa.lab, covers: { batches } }, tag);
    coa([f.lines[0].batch], "coa-v1");
    const v1 = check(id, "analysis-batches"); log(`27 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*RP-2610-C/);
    coa(f.lines.map((l: F) => l.batch), "coa-v2");
    expect(check(id, "analysis-batches")[0]).toMatch(/^pass/);
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Riyadh", polCode: "SARUH", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    send(id, imp, "RELREQ", { number: f.relreq.number, date: f.relreq.date });
    send(id, imp, "DO", { number: "KACS-DO-26-31288", date: f.dates.do });
    all(id, "27 at the end");
    log(`27 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("28: used cars by road from Saudi stock: one car's year", () => {
    const f = P.S28;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    const inv = (year: number, tag: string) => send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: rule(f), total: f.total, marks: f.marks, lines: lines(f, { year: true }).map((l: F, i: number) => (i === 1 ? { ...l, year } : l)), ...pay }, tag);
    inv(f.badYear, "inv-v1");
    const v1 = check(id, "vehicle-age"); log(`28 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*2015/);
    inv(f.lines[1].year, "inv-v2");
    expect(check(id, "vehicle-age")[0]).toMatch(/^pass/);
    log(`28 asked: ${asked(id)}`);
    send(id, sup, "ENTRYDECL", { number: f.entry.number, date: f.entry.date, issuedIn: "SA", issuingBody: f.entry.office, entitlement: f.entry.entitlement, dutyPaid: true });
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: f.plate, packages: f.packages, grossKg: f.gross, consignee: "gulf" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    all(id, "28 at the end");
    log(`28 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("29: water heaters, credit and trust receipt: the bill to the shipper's order", () => {
    const f = P.S29;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper", financing: "trust_receipt" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    send(id, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "BL", "COO", "GTEC"], consigneeAsked: "order_issuing_bank" }, "LC");
    log(`29 asked: ${asked(id)}`);
    invoice(id, f, { model: true });
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f, { model: true }) });
    coo(id, f);
    send(id, sup, "GTEC", { number: f.gmark.number, date: f.gmark.date, validUntil: f.gmark.until, issuingBody: f.gmark.body, verifyRef: f.gmark.gcts, covers: { models: f.lines.map((l: F) => l.model) } });
    const bl = (consignee: string, tag: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee }, tag, { etd: f.dates.bl, eta: f.dates.eta });
    const asks = () => againstTerms(st, file(id)).find((r) => r.label.en === "Consignee the credit asks for");
    bl("tawfiq", "bl-v1");
    const v1 = asks(); log(`29 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    bl(bank, "bl-v2");
    const v2 = asks(); log(`29 v2 ${v2?.ok} ${v2?.detail.en}`);
    expect(v2?.ok).toBe(true);
    log(`29 bank rows: ${againstTerms(st, file(id)).map((r) => `${r.ok} ${r.label.en}: ${r.detail.en}`).join(" | ")}`);
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0229", date: f.dates.bl });
    all(id, "29 at the end");
    log(`29 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("30: frozen chicken by sea, D/P: the wings' expiry on the packing list", () => {
    const f = P.S30;
    const id = open(f, { mode: "sea", post: "spb", payment: "cad", collection: "dp", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { batch: true });
    log(`30 asked: ${asked(id)}`);
    coo(id, f);
    COMMANDS.nameBank(st, imp, id, bankId());
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "tawfiq" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    const pl = (bad: boolean, tag: string) => send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f, { batch: true }).map((l: F, i: number) => (bad && i === 1 ? { ...l, expires: f.badExpiry } : l)) }, tag);
    pl(true, "pl-v1");
    const v1 = check(id, "shelf-life"); log(`30 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    pl(false, "pl-v2");
    expect(check(id, "shelf-life")[0]).toMatch(/^pass/);
    send(id, sup, "HEALTH", { number: f.health.number, date: f.health.date, verifyRef: f.health.verify, produced: "2026-10-21", covers: { batches: f.lines.map((l: F) => l.batch) } });
    send(id, sup, "HALAL", { number: f.halal.number, date: f.halal.date, issuingBody: f.halal.body });
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    // (the temperature records come from the carrier's side: once the agent is named, it sends them from its link)
    send(id, actorOf(LINE), "TEMP", { number: "NSH-TR-26-0230", date: f.dates.temp });
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0230", date: f.dates.bl });
    all(id, "30 at the end");
    log(`30 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("31: tiles, credit with Murabaha and an eBL: the invoice over the credit", () => {
    const f = P.S31;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "ebl", financing: "murabaha" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    send(id, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "BL", "INSCERT", "COO"], consigneeAsked: "order_issuing_bank", rules: "eUCP" }, "LC");
    log(`31 asked: ${asked(id)}`);
    COMMANDS.askLine(st, sup, id, LINE);
    const line = actorOf(LINE);
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "NSH-EBL-26-0231", booking: "NSH-BK-26-0231", vessel: f.vessel, voyage: f.voyage, pol: "Dammam", polCode: "SADMM", onBoard: `${f.dates.board}T10:00:00.000Z`, eta: `${f.dates.eta}T08:00:00.000Z`,
      goods: f.lines.map((l: F) => ({ desc: l.desc, packages: l.packages, kind: "pallets", grossKg: l.gross, cbm: 40, hs: l.hs.slice(0, 6) })), containers: f.containers.map((c: string, i: number) => ({ no: c, seal: `${f.seal.slice(0, -1)}${i}` })) } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, LINE as never);
    log(`31 after the eBL: ${asked(id)}`);
    invoice(id, f, { prices: { 0: f.badPrice }, total: 124000, tag: "inv-v1" });
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f) });
    coo(id, f);
    send(id, sup, "INSCERT", { number: f.insurance.number, date: f.dates.ins, currency: f.currency, total: f.insurance.sum, effective: f.dates.board });
    const v1 = check(id, "credit"); log(`31 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    setEnv({ fabricate: false, now: () => Date.parse(NOW) + 2 * 3600_000 });
    invoice(id, f, { tag: "inv-v2" });
    const v2 = check(id, "credit"); log(`31 v2 ${v2}`);
    expect(v2[0]).toMatch(/^(pass|pending)/);
    all(id, "31 at the end");
    log(`31 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("32: chairs from Saudi stock, credit, guarantee: the invoice's origin", () => {
    const f = P.S32;
    const id = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    send(id, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "BL"], consigneeAsked: "order_issuing_bank" }, "LC");
    const ref = () => againstTerms(st, file(id)).find((r) => r.label.en === "Credit number on the invoice");
    send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: rule(f), total: f.total, marks: f.marks, lines: lines(f), ...pay, creditRef: f.credit.badRef }, "inv-v1");
    log(`32 asked: ${asked(id)}`);
    const v1 = ref(); log(`32 v1 ${v1?.ok} ${v1?.detail.en} | credit ${check(id, "credit")}`);
    expect(v1?.ok).toBe(false);
    send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: rule(f), total: f.total, marks: f.marks, lines: lines(f), ...pay, creditRef: f.credit.number }, "inv-v2");
    expect(ref()?.ok).toBe(true);
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f) });
    send(id, sup, "ENTRYDECL", { number: f.entry.number, date: f.entry.date, issuedIn: "SA", issuingBody: f.entry.office, entitlement: f.entry.entitlement, dutyPaid: true });
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Jeddah", polCode: "SAJED", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bank }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    log(`32 bank rows: ${againstTerms(st, file(id)).map((r) => `${r.ok} ${r.label.en}: ${r.detail.en}`).join(" | ")}`);
    all(id, "32 at the end");
    log(`32 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });
});
