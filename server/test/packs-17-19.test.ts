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

// The manual-run packs replayed through Sila's rules (scripts/packs): each shipment opened as its select sheet says, each
// document sent with what the sheet has the sender type, the planted defect caught by the check the sheet names, its
// corrected copy clearing it, and nothing else failing. A rule that changes under a pack fails here, not in the owner's
// run. PACKS_LOG=<file> writes what each step asked and found.
const P = createRequire(import.meta.url)("../../scripts/packs/nour-17-19.cjs");
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-02T08:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const key = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i.key; };
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const all = (id: string, tag: string) => log(`-- ${tag}\n` + runChecks(st, file(id)).map((c) => `   ${c.state} ${c.key}: ${c.label.en} :: ${c.detail?.en ?? ""}`).join("\n"));
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const send = (id: string, a: typeof imp, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) => FORM.submitDocument(st, a, id, key(id, t), pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lines = (f: Record<string, any>, keep: string[] = []) => f.lines.map((l: Record<string, any>) => ({
  desc: { en: l.desc, ar: l.desc }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.price, value: Math.round(l.qty * l.price * 100) / 100,
  netKg: l.net, grossKg: l.gross, packages: l.packages, origin: l.origin, ...(keep.includes("model") ? { model: l.model } : {}),
  ...(keep.includes("batch") ? { batch: l.batch, produced: l.produced, expires: l.expires } : {}) }));
const open = (f: Record<string, any>, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: f.lines[0].origin, from: f.lines[0].origin, exporter: "tawfiq", currency: f.currency, incoterm: f.incoterm, codes: [...new Set(f.lines.map((l: { hs: string }) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "mirqab", autoRelease: true, ...more } as NewShipment) as string;
const bank = { payBank: P.SUPPLIER.bank.name, payBic: P.SUPPLIER.bank.bic, payAccount: P.SUPPLIER.bank.account };
const proforma = (id: string, f: Record<string, any>, n: string, withBank = true) => send(id, sup, "PROFORMA", { number: n, date: f.dates.pi, currency: f.currency, incoterm: f.incoterm.split(" ")[0], total: f.total, lines: lines(f), ...(withBank ? bank : {}) });
const invoice = (id: string, f: Record<string, any>, keep: string[] = [], open = false) => send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: f.incoterm.split(" ")[0], total: f.total, marks: f.marks, lines: lines(f, keep), ...(open ? bank : {}) });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(NOW) }); st = seed(NOW);
  st.orgs.tawfiq = { ...st.orgs.ningbo, id: "tawfiq", name: { en: "Tawfiq & co", ar: "Tawfiq & co" }, short: { en: "Tawfiq & co", ar: "Tawfiq & co" }, country: "SA", email: "export@tawfiq-co.example" };
  st.people["p-tawfiq"] = { ...st.people["p-chen"], id: "p-tawfiq", org: "tawfiq", email: "tawfiq@tawfiq-co.example" };
});

describe("packs 17 to 19 through Sila's rules", () => {
  it("17: dates by road to Salmi: the consignment note counts 2,950 cartons", () => {
    const f = P.S17;
    const id = open(f, { mode: "land", post: "verkhny_lars", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, "NTS-PI-26-0217", false);
    invoice(id, f, ["batch"], true);
    log(`17 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "PL", { number: "NTS-PL-26-0217", date: f.dates.inv, lines: lines(f, ["batch"]) });
    send(id, sup, "COO", { number: "QCC-GCC-26-08814", date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: "وزارة الصناعة والثروة المعدنية", producerName: f.producer.ar, lines: lines(f) });
    send(id, sup, "HEALTH", { number: f.health.number, date: f.health.date, verifyRef: f.health.verify, produced: "2026-10-14", covers: { batches: ["QS-2610-S", "QS-2610-K"] } });
    send(id, sup, "PHYTO", { number: f.phyto.number, date: f.phyto.date });
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: "5821", packages: 2950, grossKg: f.gross, consignee: "gulf" }, "cmr-v1", { etd: f.dates.cmr, eta: f.dates.eta });
    const v1 = check(id, "weights"); log(`17 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: "5821", packages: f.packages, grossKg: f.gross, consignee: "gulf" }, "cmr-v2", { etd: f.dates.cmr, eta: f.dates.eta });
    expect(check(id, "weights")[0]).toMatch(/^pass/);
    send(id, imp, "PAAF", { number: f.permit.number, date: f.permit.date });
    all(id, "17 at the end");
    expect(failing(id)).toEqual([]);
    log(`17 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
  });

  it("18: chairs by sea, paid on the buyer's word: the container's check digit", () => {
    const f = P.S18;
    const id = open(f, { mode: "sea", post: "spb", payment: "advance", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "NTS-PI-26-0218", date: f.dates.pi, currency: f.currency, incoterm: "CFR", total: f.total, lines: lines(f), payBank: P.SUPPLIER.bank.name, payBic: P.SUPPLIER.bank.bic, payAccount: P.SUPPLIER.bank.account });
    COMMANDS.markPaid(st, imp, id);
    COMMANDS.confirmPayment(st, sup, id);
    expect(file(id).advanceReceived).toBeTruthy();
    send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: "CFR", total: f.total, marks: f.marks, lines: lines(f) });
    log(`18 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "COO", { number: "ECC-GCC-26-40377", date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: "وزارة الصناعة والثروة المعدنية", producerName: f.producer.ar, lines: lines(f) });
    const bl = (c: string, tag: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: c, packages: f.packages, grossKg: f.gross, pol: "Dammam", polCode: "SADMM", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, tag, { etd: f.dates.bl, eta: f.dates.eta });
    bl(f.badContainer, "bl-v1");
    const v1 = check(id, "references"); log(`18 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn/);
    bl(f.container, "bl-v2");
    expect(check(id, "references")[0]).toMatch(/^pass/);
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, imp, "DO", { number: "SMA-DO-26-8466", date: f.dates.do });
    all(id, "18 at the end");
    expect(failing(id)).toEqual([]);
    log(`18 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
  });

  it("19: perfume by air: the invoice without batches and dates", () => {
    const f = P.S19;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, "NTS-PI-26-0219", false);
    let refused = "";
    try { invoice(id, f, [], true); } catch (e) { refused = (e as Error).message; }
    log(`19 v1 refused: ${refused}`);
    if (!refused) { const v1 = check(id, "invoice-maker"); log(`19 v1 ${v1}`); expect(v1[0]).toMatch(/^warn/); }
    send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: "CPT", total: f.total, marks: f.marks, producerName: f.producer.ar, lines: lines(f, ["batch"]), ...bank }, "inv-v2");
    log(`19 v2 ${check(id, "invoice-maker")}`);
    log(`19 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "COO", { number: "RC-GCC-26-31702", date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: "وزارة الصناعة والثروة المعدنية", producerName: f.producer.ar, lines: lines(f) });
    send(id, sup, "COA", { number: f.coa.number, date: f.coa.date, issuingBody: f.coa.lab });
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Riyadh", polCode: "SARUH", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    send(id, imp, "RELREQ", { number: f.relreq.number, date: f.relreq.date });
    send(id, imp, "DO", { number: "KACS-DO-26-31157", date: f.dates.do });
    all(id, "19 at the end");
    expect(failing(id)).toEqual([]);
    log(`19 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
  });
});
