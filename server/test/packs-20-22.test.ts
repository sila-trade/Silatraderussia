import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Tawfiq's packs 20 to 22 replayed through Sila's rules (scripts/packs/nour-20-22.cjs), as packs-17-19 does for his
// first three: each shipment opened as its select sheet says, each document sent with what the sheet has the sender
// type, the planted defect caught by the check the sheet names, its corrected copy clearing it, and nothing else
// failing. The parties take the parts the sheets give them: the supplier, the brokerage, his bank on its link (21, 22)
// and his carrier as the shipping agent (20, 21) and the line that issues the eBL (22). PACKS_LOG=<file> writes what
// each step asked and found.
const P = createRequire(import.meta.url)("../../scripts/packs/nour-20-22.cjs");
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-05T08:00:00.000Z";
type A = { org: string; person: string };
const imp: A = { org: "gulf", person: "p-fatima" }, sup: A = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i; };
const asked = (id: string) => file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ");
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const all = (id: string, tag: string) => log(`-- ${tag}\n` + runChecks(st, file(id)).map((c) => `   ${c.state} ${c.key}: ${c.label.en} :: ${c.detail?.en ?? ""}`).join("\n"));
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const actorOf = (org: string): A => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const send = (id: string, a: A, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
const lines = (f: F, { batch = false, amounts = {} as Record<number, number> } = {}) => f.lines.map((l: F, i: number) => ({
  desc: { en: l.desc, ar: l.desc }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.price, value: amounts[i] ?? Math.round(l.qty * l.price * 100) / 100,
  netKg: l.net, grossKg: l.gross, packages: l.packages, origin: l.origin, ...(batch ? { batch: l.batch, produced: l.produced, expires: l.expires } : {}) }));
const open = (f: F, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: "SA", from: "SA", exporter: "tawfiq", currency: f.currency, incoterm: f.incoterm, codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "mirqab", autoRelease: true, mode: "sea", post: "spb", ...more } as NewShipment) as string;
const pay = { payBank: P.SUPPLIER.bank.name, payBic: P.SUPPLIER.bank.bic, payAccount: P.SUPPLIER.bank.account };
const proforma = (id: string, f: F, withBank = true) => send(id, sup, "PROFORMA", { number: f.proformaNo, date: f.dates.pi, currency: f.currency, incoterm: f.incoterm.split(" ")[0], total: f.total, lines: lines(f), ...(withBank ? pay : {}) });
const invoice = (id: string, f: F, { batch = false, amounts = {} as Record<number, number>, tag = "INV" } = {}) =>
  send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: f.incoterm.split(" ")[0], total: f.total, marks: f.marks, lines: lines(f, { batch, amounts }), ...pay }, tag);
const coo = (id: string, f: F, number: string, body: string) => send(id, sup, "COO", { number, date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: body, producerName: f.producer.ar, lines: lines(f) });
// the carrier on the file (his Nour shipping on the site): the seed's line, its people acting from its link
const LINE = "pearl";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(NOW) }); st = seed(NOW);
  st.orgs.tawfiq = { ...st.orgs.ningbo, id: "tawfiq", name: { en: "Nour test supplier", ar: "Nour test supplier" }, short: { en: "Nour test supplier", ar: "Nour test supplier" }, country: "SA", email: "export@nour-supply.example" };
  st.people["p-tawfiq"] = { ...st.people["p-chen"], id: "p-tawfiq", org: "tawfiq", email: "tawfiq@nour-supply.example" };
});

describe("packs 20 to 22 through Sila's rules", () => {
  it("20 (easy): food containers by sea, open account: line 2's amount with its digits swapped", () => {
    const f = P.S20;
    const id = open(f, { payment: "open", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { amounts: { 1: f.badAmount }, tag: "inv-v1" });
    const v1 = check(id, "math"); log(`20 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*Line 2: 3,600 × 12 is 43,200, the invoice says 42,300/);
    invoice(id, f, { tag: "inv-v2" });
    expect(check(id, "math")[0]).toMatch(/^pass/);
    log(`20 asked: ${asked(id)}`);
    coo(id, f, "JCC-GCC-26-11820", "وزارة الصناعة والثروة المعدنية");
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Jeddah", polCode: "SAJED", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    // the importer names its shipping agent, which sends the delivery order from its link once the goods are in
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    expect(item(id, "DO").owner).toBe(LINE);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0220", date: f.dates.do });
    all(id, "20 at the end");
    expect(check(id, "origin")[0]).toMatch(/^pass/);
    expect(failing(id)).toEqual([]);
  });

  it("21 (medium): long-life milk by sea, documents against payment: the health certificate names last month's batch", () => {
    const f = P.S21;
    const id = open(f, { payment: "cad", collection: "dp", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f, { batch: true });
    log(`21 asked: ${asked(id)}`);
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f, { batch: true }) });
    coo(id, f, "ECC-GCC-26-40512", "وزارة الصناعة والثروة المعدنية");
    send(id, sup, "HEALTH", { number: f.health.number, date: f.health.date, verifyRef: f.health.verify, produced: "2026-10-21", covers: { batches: ["KH-2610-01", f.health.wrongBatch] } }, "hc-v1");
    const v1 = check(id, "certificate-goods"); log(`21 v1 ${v1}`);
    expect(v1[0]).toMatch(new RegExp(`^fail: .*${f.health.wrongBatch}`));
    send(id, sup, "HEALTH", { number: f.health.number, date: f.health.date, verifyRef: f.health.verify, produced: "2026-10-21", covers: { batches: ["KH-2610-01", "KH-2610-02"] } }, "hc-v2");
    expect(check(id, "certificate-goods")[0]).toMatch(/^pass/);
    // his bank, named by the importer, collects; the bill goes to the shipper's order through the banks
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank")!;
    COMMANDS.nameBank(st, imp, id, bank.id);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "tawfiq" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    log(`21 consignee ${check(id, "consignee")}`);
    expect(check(id, "shelf-life")[0] ?? "pass").toMatch(/^pass/);
    COMMANDS.correctDetails(st, imp, id, { agent: LINE });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, actorOf(LINE), "DO", { number: "NSH-DO-26-0221", date: f.dates.do });
    all(id, "21 at the end");
    expect(failing(id)).toEqual([]);
  });

  it("22 (hard): cabinets by sea under a credit, an eBL issued in Sila: the insurance dated after loading", () => {
    const f = P.S22;
    const id = open(f, { payment: "lc", billKind: "ebl" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    // "Name your bank", then "Name it and ask for the credit": the proforma goes to it with the credit asked of it
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank")!;
    COMMANDS.shareWithBank(st, imp, id, bank.id, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    log(`22 asked: ${asked(id)}`);
    // the bank issues the credit from its link: what its MT700 says
    send(id, actorOf(bank.id), "LC", { number: f.credit.number, date: f.dates.lc, currency: f.currency, total: f.total, latestShipment: f.credit.latest, validUntil: f.credit.expiry,
      availableWith: "Any bank", presentationDays: f.credit.days, calls: ["INV", "PL", "BL", "INSCERT", "COO"] }, "LC");
    // the supplier names the line, which drafts the eBL from the file, has it checked and issues it once loaded
    COMMANDS.askLine(st, sup, id, LINE);
    const line = actorOf(LINE);
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "NSH-EBL-26-0222", booking: "NSH-BK-26-0222", vessel: f.vessel, voyage: f.voyage, pol: "Dammam", polCode: "SADMM", onBoard: `${f.dates.board}T10:00:00.000Z`, eta: `${f.dates.eta}T08:00:00.000Z`,
      goods: f.lines.map((l: F) => ({ desc: l.desc, packages: l.packages, kind: "packages", grossKg: l.gross, cbm: 30, hs: l.hs.slice(0, 6) })), containers: [{ no: f.container, seal: f.seal }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, LINE as never);
    log(`22 after the eBL: ${asked(id)}`);
    invoice(id, f);
    // (the credit lists the packing list: it is asked whatever the invoice gives)
    send(id, sup, "PL", { number: f.plNo, date: f.dates.inv, lines: lines(f) });
    coo(id, f, "ECC-GCC-26-40588", "وزارة الصناعة والثروة المعدنية");
    const ins = (late: boolean) => ({ number: f.insurance.number, date: late ? f.dates.insLate : f.dates.ins, currency: f.currency, total: f.insurance.sum, ...(late ? {} : { effective: f.dates.board }) });
    send(id, sup, "INSCERT", ins(true), "ins-v1");
    const v1 = check(id, "credit"); log(`22 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*insurance is dated/);
    // (the corrected copy comes later, as the supplier sends it after the bank's refusal: the file's insurance is its latest)
    setEnv({ fabricate: false, now: () => Date.parse(NOW) + 2 * 3600_000 });
    send(id, sup, "INSCERT", ins(false), "ins-v2");
    const v2 = check(id, "credit"); log(`22 v2 ${v2}`);
    expect(v2[0]).toMatch(/^(pass|pending)/);
    all(id, "22 at the end");
    expect(failing(id)).toEqual([]);
  });
});
