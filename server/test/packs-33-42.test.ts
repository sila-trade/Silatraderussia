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

// Tawfiq's packs 33 to 42 replayed through Sila's rules (scripts/packs/nour-33-42.cjs), as packs-23-32 does for 23 to
// 32: each shipment opened as its select sheet says, each document sent with what the sheet has the sender type, the
// planted defect caught by the check the sheet names, its corrected copy clearing it, and nothing else failing.
// PACKS_LOG=<file> writes what each step asked and found.
const P = createRequire(import.meta.url)("../../scripts/packs/nour-33-42.cjs");
const SUP = P.SUPPLIER;
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-09T08:00:00.000Z";
type A = { org: string; person: string };
const imp: A = { org: "gulf", person: "p-fatima" }, sup: A = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => { const i = [...file(id).checklist].reverse().find((x) => x.type === t && !x.doc) ?? file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${asked(id)}`); return i; };
const asked = (id: string) => file(id).checklist.map((i) => `${i.type}(${i.owner}${i.doc ? "" : ", open"})`).join(", ");
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const all = (id: string, tag: string) => log(`-- ${tag}\n` + runChecks(st, file(id)).map((c) => `   ${c.state} ${c.key}: ${c.label.en} :: ${c.detail?.en ?? ""}`).join("\n"));
const rows = (id: string) => againstTerms(st, file(id)).map((r) => `${r.ok} ${r.label.en}: ${r.detail.en}`).join(" | ");
const row = (id: string, label: string) => againstTerms(st, file(id)).find((r) => r.label.en === label);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const actorOf = (org: string): A => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const send = (id: string, a: A, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
const lines = (ls: F[], { model = false, prices = {} as Record<number, number> } = {}) => ls.map((l: F, i: number) => {
  const price = prices[i] ?? l.price;
  return { desc: { en: l.desc, ar: l.desc }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: price, value: Math.round(l.qty * price * 100) / 100,
    netKg: l.net, grossKg: l.gross, packages: l.packages, origin: l.origin, ...(model ? { model: l.model } : {}) };
});
const open = (f: F, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: f.lines[0].origin, from: "SA", exporter: "tawfiq", currency: f.currency, incoterm: f.incoterm, codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "mirqab", autoRelease: true, ...more } as NewShipment) as string;
const pay = { payBank: SUP.bank.name, payBic: SUP.bank.bic, payAccount: SUP.bank.account };
const rule = (f: F) => f.incoterm.split(" ")[0];
const proforma = (id: string, f: F, withBank = true) => send(id, sup, "PROFORMA", { number: f.proformaNo, date: f.dates.pi, currency: f.currency, incoterm: rule(f), total: f.total, lines: lines(f.lines), ...(withBank ? pay : {}) });
const invoice = (id: string, f: F, o: { tag?: string; model?: boolean; prices?: Record<number, number>; total?: number; number?: string; more?: Record<string, unknown>; ls?: F[] } = {}) => {
  const ls = o.ls ?? f.lines, ln = lines(ls, o);
  return send(id, sup, "INV", { number: o.number ?? f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: rule(f), total: o.total ?? Math.round(ln.reduce((a, l) => a + l.value, 0) * 100) / 100, marks: f.marks, lines: ln, ...pay, ...o.more }, o.tag ?? "INV");
};
const coo = (id: string, f: F, o: { number?: string; form?: string; date?: string; tag?: string; ls?: F[] } = {}) =>
  send(id, sup, "COO", { number: o.number ?? f.coo.number, date: o.date ?? f.dates.coo ?? f.dates.inv, form: o.form ?? "gcc", issuedIn: "SA", issuingBody: f.coo?.chamber ?? "وزارة الصناعة والثروة المعدنية", producerName: f.producer.ar, lines: lines(o.ls ?? f.lines) }, o.tag ?? "COO");
const LINE = "pearl";
const bankId = () => Object.values(st.orgs).find((o) => o.kind === "bank")!.id;
const has = (id: string, t: string) => file(id).checklist.some((i) => i.type === t && !i.doc);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(NOW) }); st = seed(NOW);
  st.orgs.tawfiq = { ...st.orgs.ningbo, id: "tawfiq", name: { en: "Nour test supplier", ar: "Nour test supplier" }, short: { en: "Nour test supplier", ar: "Nour test supplier" }, country: "SA", email: "export@nour-supply.example" };
  st.people["p-tawfiq"] = { ...st.people["p-chen"], id: "p-tawfiq", org: "tawfiq", email: "tawfiq@nour-supply.example" };
});

describe("packs 33 to 42 through Sila's rules", () => {
  it("33 (easy): bed linen by sea, telex release: the towels' price against the proforma", () => {
    const f = P.S33;
    const id = open(f, { mode: "sea", post: "spb", payment: "open", billKind: "paper", telex: true });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    log(`33 asked: ${asked(id)}`);
    invoice(id, f, { prices: { 1: f.badPrice }, tag: "inv-v1" });
    const v1 = check(id, "proforma"); log(`33 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*12\.50 on the invoice/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "proforma")[0]).toMatch(/^pass/);
    coo(id, f);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    log(`33 originals: ${JSON.stringify(file(id).originals)}`);
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0233", date: f.dates.do });
    all(id, "33 at the end");
    log(`33 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("34 (easy): handbags by air, CIP: the air waybill's check digit", () => {
    const f = P.S34;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    log(`34 asked: ${asked(id)}`);
    coo(id, f);
    if (has(id, "INSCERT")) send(id, sup, "INSCERT", { number: f.insurance.number, date: f.dates.ins, currency: f.currency, total: f.insurance.sum, effective: f.dates.awb });
    const awbDoc = (no: string, tag: string) => send(id, sup, "AWB", { number: no, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Jeddah", polCode: "SAJED", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, tag, { etd: f.dates.awb, eta: f.dates.eta });
    awbDoc(f.badAwb, "awb-v1");
    const v1 = check(id, "references"); log(`34 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: .*last digit should be/);
    awbDoc(f.awb, "awb-v2");
    expect(check(id, "references")[0]).toMatch(/^pass/);
    send(id, imp, "DO", { number: "KACS-DO-26-31402", date: f.dates.do });
    all(id, "34 at the end");
    log(`34 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("35: rugs by road, DDP, the supplier names the broker: pack 33's invoice number", () => {
    // pack 33 first, its invoice on the importer's earlier file
    const f33 = P.S33, prior = open(f33, { mode: "sea", post: "spb", payment: "open", billKind: "paper", telex: true });
    COMMANDS.answerOrder(st, sup, prior, true);
    invoice(prior, f33, { tag: "inv-33" });
    const f = P.S35;
    setEnv({ fabricate: false, now: () => Date.parse(NOW) + 3600_000 });
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open", broker: undefined, clearance: { as: "supplier" } });
    COMMANDS.answerOrder(st, sup, id, true);
    log(`35 clearance: ${JSON.stringify(file(id).clearance)} broker ${file(id).broker ?? file(id).awaitingBroker}`);
    COMMANDS.nameBroker(st, sup, id, "mirqab");
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-khalid" }, id);
    log(`35 broker: ${file(id).broker}; asked: ${asked(id)}`);
    proforma(id, f, false);
    invoice(id, f, { number: f.badNo, tag: "inv-v1", more: { afterImport: f.afterImport } });
    const v1 = check(id, "duplicate"); log(`35 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*also on file/);
    invoice(id, f, { tag: "inv-v2", more: { afterImport: f.afterImport } });
    expect(check(id, "duplicate")[0]).toMatch(/^pass/);
    coo(id, f);
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: f.plate, packages: f.packages, grossKg: f.gross, consignee: "gulf" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    all(id, "35 at the end");
    log(`35 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("36: irons and toasters by sea, FOB, paid in advance: the type-examination certificate runs out before arrival", () => {
    const f = P.S36;
    const id = open(f, { mode: "sea", post: "spb", payment: "advance", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    send(id, imp, "SETTLE", { number: f.transfer.ref, date: f.transfer.date, currency: f.currency, total: f.total, payAccount: SUP.bank.account });
    COMMANDS.confirmPayment(st, sup, id);
    invoice(id, f, { model: true });
    log(`36 asked: ${asked(id)}`);
    if (has(id, "PL")) send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f.lines, { model: true }) });
    coo(id, f);
    const g = (c: F, tag: string) => send(id, sup, "GTEC", { number: c.number, date: c.date, validUntil: c.until, issuingBody: f.gmark.body, verifyRef: c.gcts, covers: { models: f.lines.map((l: F) => l.model) } }, tag);
    g(f.gmark.old, "gtec-v1");
    send(id, has(id, "BL") && item(id, "BL").owner === "tawfiq" ? sup : actorOf(item(id, "BL").owner), "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Jeddah", polCode: "SAJED", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    const v1 = [...check(id, "validity"), ...check(id, "gmark")]; log(`36 v1 ${v1.join(" || ")}`);
    expect(v1.join(" ")).toMatch(/^fail: .*runs out/);
    g(f.gmark, "gtec-v2");
    expect(check(id, "validity")[0]).toMatch(/^pass/);
    expect(check(id, "gmark")[0]).toMatch(/^pass/);
    log(`36 asked after: ${asked(id)}`);
    if (has(id, "FREIGHT")) send(id, item(id, "FREIGHT").owner === "gulf" ? imp : actorOf(item(id, "FREIGHT").owner), "FREIGHT", { number: f.freight.number, date: f.dates.fi, currency: f.currency, total: f.freight.amount });
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0236", date: f.dates.do });
    all(id, "36 at the end");
    log(`36 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("37: gypsum boards in two trucks under one invoice: the second truck's packing list over the invoice", () => {
    const f = P.S37;
    const truck = (t: F, plLines: F[], later = 0) => {
      setEnv({ fabricate: false, now: () => Date.parse(NOW) + later * 3600_000 });
      const id = open(f, { mode: "land", post: "verkhny_lars", payment: "open" });
      COMMANDS.answerOrder(st, sup, id, true);
      proforma(id, f, false);
      invoice(id, f, { more: { partial: true }, tag: `inv-${t.plate}` });
      log(`37 ${t.plate} asked: ${asked(id)}`);
      send(id, sup, "PL", { number: t.plNo, date: t.cmrDate, lines: lines(plLines) }, `pl-${t.plate}`);
      coo(id, { ...f, dates: { coo: t.cmrDate } }, { number: t.coo, ls: t.lines, tag: `coo-${t.plate}` });
      send(id, sup, "CMR", { number: t.cmr, date: t.cmrDate, plate: t.plate, packages: t.packages, grossKg: t.gross, consignee: "gulf" }, `cmr-${t.plate}`, { etd: t.cmrDate, eta: t.eta });
      return id;
    };
    const [a, b2] = f.trucks;
    const first = truck(a, a.lines);
    all(first, "37 truck 1");
    expect(failing(first)).toEqual([]);
    const second = truck(b2, b2.badPart.lines, 2);
    const v1 = check(second, "duplicate"); log(`37 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*partial shipment/);
    send(second, sup, "PL", { number: b2.plNo, date: b2.cmrDate, lines: lines(b2.lines) }, "pl-v2");
    expect(check(second, "duplicate")[0]).toMatch(/^pass/);
    all(second, "37 truck 2");
    log(`37 open: ${asked(second)}`);
    expect(failing(second)).toEqual([]);
  });

  it("38: routers from China by air: CITRA's type approval misses a model", () => {
    const f = P.S38;
    const id = open(f, { mode: "air", post: "airport", payment: "open", from: "CN" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { model: true });
    log(`38 asked: ${asked(id)}`);
    const ty = (models: string[], tag: string) => send(id, item(id, "TYPE").owner === "gulf" ? imp : actorOf(item(id, "TYPE").owner), "TYPE", { number: f.type.number, date: f.type.date, validUntil: f.type.until, covers: { models } }, tag);
    ty([f.lines[0].model], "type-v1");
    const v1 = check(id, "type-approval"); log(`38 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*LX-MESH2/);
    ty(f.type.models, "type-v2");
    expect(check(id, "type-approval")[0]).toMatch(/^pass/);
    log(`38 asked after: ${asked(id)}`);
    if (has(id, "AGENCY")) send(id, imp, "AGENCY", { number: f.moi.number, date: f.moi.date, issuingBody: "وزارة الإعلام، قطاع الشؤون الهندسية" });
    if (has(id, "DOCONF")) send(id, sup, "DOCONF", { number: f.doc.number, date: f.dates.inv, basis: "lab", body: f.doc.body, ter: { number: f.doc.ter, tested: f.doc.tested }, covers: { models: f.type.models } });
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Shenzhen", polCode: "CNSZX", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    send(id, imp, "DO", { number: "KACS-DO-26-31455", date: f.dates.do });
    all(id, "38 at the end");
    log(`38 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("39: rebar in bulk to Shuaiba under a credit: the bill doesn't say it is subject to the charter party", () => {
    const f = P.S39;
    const id = open(f, { mode: "sea", post: "novorossiysk", payment: "lc", billKind: "paper", bulk: true });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    send(id, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "WEIGHT", "BL", "COO"], consigneeAsked: "order_issuing_bank", partials: "not allowed" }, "LC");
    log(`39 asked: ${asked(id)}`);
    invoice(id, f, { more: { creditRef: f.credit.number } });
    coo(id, f);
    if (has(id, "WEIGHT")) send(id, sup, "WEIGHT", { number: f.weight.number, date: f.weight.date, issuingBody: f.weight.body, netKg: f.net, grossKg: f.gross });
    if (has(id, "PL")) send(id, sup, "PL", { number: "NTS-PL-26-0239", date: f.dates.inv, lines: lines(f.lines) });
    const bl = (cp: string | undefined, tag: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, packages: f.packages, grossKg: f.gross, pol: "Jubail", polCode: "SAJUB", pod: "Port of Novorossiysk", podCode: "RUNVS", consignee: bank, ...(cp ? { charterParty: cp } : {}) }, tag, { etd: f.dates.bl, eta: f.dates.eta });
    bl(undefined, "bl-v1");
    const v1 = row(id, "Charter party"); log(`39 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    bl(f.charter.date, "bl-v2");
    expect(row(id, "Charter party")?.ok).toBe(true);
    log(`39 bank rows: ${rows(id)}`);
    log(`39 asked after: ${asked(id)}`);
    if (has(id, "KTIR")) log("39 KTIR asked");
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    all(id, "39 at the end");
    log(`39 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("40: kitchenware from China on a multimodal bill under a credit: the invoice made out to another company", () => {
    const f = P.S40;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "lc", multimodal: true, from: "CN" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    const bank = bankId();
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    send(id, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "FBL"], consigneeAsked: "order_issuing_bank" }, "LC");
    log(`40 asked: ${asked(id)}`);
    const impName = st.orgs.gulf.name.en;
    invoice(id, f, { tag: "inv-v1", more: { creditRef: f.credit.number, buyerName: f.badBuyer.name } });
    const v1 = row(id, "Invoice made out to the applicant"); log(`40 v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    invoice(id, f, { tag: "inv-v2", more: { creditRef: f.credit.number, buyerName: impName } });
    expect(row(id, "Invoice made out to the applicant")?.ok).toBe(true);
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f.lines) });
    // the goods entered the GCC at Dammam in transit, duty suspended: Kuwait collects it
    send(id, sup, "ENTRYDECL", { number: f.transit.number, date: f.transit.date, issuedIn: "SA", issuingBody: f.transit.office, dutyPaid: false });
    const tr = file(id).checklist.find((i) => ["FBL", "BL", "CMR"].includes(i.type) && !i.doc)!;
    log(`40 transport row: ${tr?.type} (${tr?.owner})`);
    send(id, sup, tr.type, { number: f.fbl, date: f.dates.board, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Shanghai", polCode: "CNSHA", pod: "Nuwaiseeb", consignee: bank }, "FBL", { etd: f.dates.board, eta: f.dates.eta });
    log(`40 bank rows: ${rows(id)}`);
    all(id, "40 at the end");
    log(`40 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("41: bags by sea, D/P with an eBL: the general certificate of origin, not the GCC one", () => {
    const f = P.S41;
    const id = open(f, { mode: "sea", post: "spb", payment: "cad", collection: "dp", billKind: "ebl" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    COMMANDS.nameBank(st, imp, id, bankId());
    invoice(id, f);
    log(`41 asked: ${asked(id)}`);
    if (has(id, "PL")) send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f.lines) });
    coo(id, f, { number: f.coo.general, form: "general", tag: "coo-v1" });
    const v1 = check(id, "origin"); log(`41 v1 ${v1}`);
    expect(v1[0]).toMatch(/^(warn|fail)/);
    coo(id, f, { tag: "coo-v2" });
    expect(check(id, "origin")[0]).toMatch(/^pass/);
    COMMANDS.askLine(st, sup, id, LINE);
    const line = actorOf(LINE);
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: f.ebl, booking: "NSH-BK-26-0241", vessel: f.vessel, voyage: f.voyage, pol: "Dammam", polCode: "SADMM", onBoard: `${f.dates.board}T10:00:00.000Z`, eta: `${f.dates.eta}T08:00:00.000Z`,
      goods: f.lines.map((l: F) => ({ desc: l.desc, packages: l.packages, kind: "cartons", grossKg: l.gross, cbm: 60, hs: l.hs.slice(0, 6) })), containers: f.containers.map((c: string, i: number) => ({ no: c, seal: `${f.seal.slice(0, -1)}${i}` })) } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, LINE as never);
    log(`41 after the eBL: ${asked(id)}`);
    all(id, "41 at the end");
    log(`41 open: ${asked(id)}`);
    expect(failing(id)).toEqual([]);
  });

  it("42: doors in two sailings under one credit: the second invoice over what the credit has left", () => {
    const f = P.S42;
    const bank = bankId();
    const [a, b2] = f.parts;
    const bl = (id: string, p: F) => send(id, sup, "BL", { number: p.bl, date: p.dates.bl, vessel: p.vessel, voyage: p.voyage, container: p.containers.join(", "), packages: p.packages, grossKg: p.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bank }, `bl-${p.invoiceNo}`, { etd: p.dates.bl, eta: p.dates.eta });
    const docs = (id: string, p: F, prices: Record<number, number> = {}) => {
      invoice(id, { ...f, invoiceNo: p.invoiceNo, marks: p.marks, dates: p.dates }, { ls: p.lines, prices, more: { creditRef: f.credit.number }, tag: `inv-${p.invoiceNo}-${Object.keys(prices).length}` });
      if (has(id, "PL")) send(id, sup, "PL", { number: p.plNo, date: p.dates.inv, lines: lines(p.lines) }, `pl-${p.invoiceNo}`);
      if (has(id, "COO")) coo(id, { ...f, coo: { chamber: "وزارة الصناعة والثروة المعدنية" }, dates: p.dates }, { number: p.coo, ls: p.lines, tag: `coo-${p.invoiceNo}` });
    };
    const first = open(f, { mode: "sea", post: "spb", payment: "lc", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, first, true);
    proforma(first, f);
    COMMANDS.shareWithBank(st, imp, first, bank, [item(first, "PROFORMA").doc!], [item(first, "LC").key]);
    send(first, actorOf(bank), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "BL", "COO"], consigneeAsked: "order_issuing_bank", partials: "allowed" }, "LC");
    log(`42a asked: ${asked(first)}`);
    docs(first, a);
    bl(first, a);
    log(`42a bank rows: ${rows(first)}`);
    all(first, "42a at the end");
    expect(failing(first)).toEqual([]);
    const second = open({ ...f, total: b2.total }, { mode: "sea", post: "spb", payment: "lc", billKind: "paper", credit: first });
    COMMANDS.answerOrder(st, sup, second, true);
    log(`42b asked: ${asked(second)}`);
    docs(second, b2, { 1: b2.badPrice });
    const v1 = row(second, "Amount"); log(`42b v1 ${v1?.ok} ${v1?.detail.en}`);
    expect(v1?.ok).toBe(false);
    setEnv({ fabricate: false, now: () => Date.parse(NOW) + 2 * 3600_000 });
    invoice(second, { ...f, invoiceNo: b2.invoiceNo, marks: b2.marks, dates: b2.dates }, { ls: b2.lines, more: { creditRef: f.credit.number }, tag: "inv-42b-v2" });
    const v2 = row(second, "Amount"); log(`42b v2 ${v2?.ok} ${v2?.detail.en}`);
    expect(v2?.ok).toBe(true);
    bl(second, b2);
    log(`42b bank rows: ${rows(second)}`);
    all(second, "42b at the end");
    log(`42b open: ${asked(second)}`);
    expect(failing(second)).toEqual([]);
  });
});
