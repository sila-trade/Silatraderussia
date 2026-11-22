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
const P = createRequire(import.meta.url)("../../scripts/packs/vas-12-16.cjs");
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-02T08:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const key = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i.key; };
const owner = (id: string, t: string) => file(id).checklist.find((x) => x.type === t)?.owner;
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

describe("packs 12 to 16 through Sila's rules", () => {
  it("12: routers by air, open account: CITRA's type approval missing a model", () => {
    const f = P.S12;
    const id = open(f, { mode: "air", post: "airport", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    expect([owner(id, "TYPE"), owner(id, "AGENCY")]).toEqual(["gulf", "gulf"]);
    proforma(id, f, "PI-FWZ-26-0440", false);
    invoice(id, f, ["model"], true);
    const types = file(id).checklist.map((i) => i.type);
    log(`12 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    expect(types).not.toContain("PL"); expect(types).not.toContain("COO");
    send(id, sup, "AWB", { number: f.awb, date: f.dates.awb, flight: f.flight, packages: f.packages, grossKg: f.gross, pol: "Shenzhen", polCode: "CNSZX", pod: "Sheremetyevo Airport", podCode: "RUSVO", consignee: "gulf" }, "AWB", { etd: f.dates.awb, eta: f.dates.eta });
    send(id, imp, "AGENCY", { number: f.moi.number, date: f.moi.date });
    send(id, imp, "TYPE", { number: f.citra.number, date: f.citra.date, validUntil: f.citra.until, covers: { models: ["FW-AX3000"] } }, "type-v1");
    const v1 = check(id, "type-approval"); log(`12 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*FW-AP1800/);
    send(id, imp, "TYPE", { number: f.citra.number, date: f.citra.date, validUntil: f.citra.until, covers: { models: ["FW-AX3000", "FW-AP1800"] } }, "type-v2");
    expect(check(id, "type-approval")[0]).toMatch(/^pass/);
    send(id, imp, "DO", { number: "KACS-DO-26-30914", date: f.dates.do });
    all(id, "12 at the end");
    log(`12 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });

  it("13: chicken by sea, paid on the buyer's word: the health certificate names another batch", () => {
    const f = P.S13;
    const id = open(f, { mode: "sea", post: "spb", payment: "advance", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, "PI-FWZ-26-0441");
    COMMANDS.markPaid(st, imp, id);
    expect(file(id).advanceSent).toBeTruthy();
    COMMANDS.confirmPayment(st, sup, id);
    expect(file(id).advanceReceived).toBeTruthy();
    invoice(id, f, ["batch"]);
    log(`13 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "PL", { number: "FWZ-PL-26-1141", date: f.dates.inv, lines: lines(f, ["batch"]) });
    send(id, sup, "HEALTH", { number: f.health.number, date: f.health.date, verifyRef: f.health.verify, produced: "2026-10-08", covers: { batches: ["VV-2610-B", "VV-2601-T"] } }, "hc-v1");
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Santos", polCode: "BRSSZ", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    const v1 = check(id, "certificate-goods"); log(`13 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail: .*VV-2601-T/);
    send(id, sup, "HEALTH", { number: f.health.fixed.number, date: f.health.date, verifyRef: f.health.fixed.verify, produced: "2026-10-08", covers: { batches: ["VV-2610-B", "VV-2610-T"] } }, "hc-v2");
    expect(check(id, "certificate-goods")[0]).toMatch(/^pass/);
    expect(check(id, "shelf-life")[0]).toMatch(/^pass/);
    send(id, sup, "HALAL", { number: f.halal.number, date: f.halal.date, issuingBody: f.halal.body });
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, imp, "TEMP", { number: "SCRL-TR-26-04418", date: f.dates.temp });
    send(id, imp, "DO", { number: "SMA-DO-26-8402", date: f.dates.inv });
    all(id, "13 at the end");
    log(`13 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });

  it("14: Saudi-made goods by road: the GCC certificate names no producer", () => {
    const f = P.S14;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    expect(owner(id, "COO")).toBe("tawfiq");
    proforma(id, f, "PI-FWZ-26-0442", false);
    invoice(id, f, [], true);
    log(`14 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    expect(file(id).checklist.map((i) => i.type)).not.toContain("PL");
    send(id, sup, "COO", { number: "RC-GCC-26-31507", date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: "Ministry of Industry and Mineral Resources", lines: lines(f) }, "coo-v1");
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: "RKA 7712", packages: f.packages, grossKg: f.gross, consignee: "gulf" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    const v1 = check(id, "origin"); log(`14 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn: Duty-free origin claim .*names no producer/);
    send(id, sup, "COO", { number: "RC-GCC-26-31544", date: f.dates.coo, form: "gcc", issuedIn: "SA", issuingBody: "Ministry of Industry and Mineral Resources", producerName: f.producer.name, lines: lines(f) }, "coo-v2");
    const v2 = check(id, "origin"); log(`14 v2 ${v2}`);
    expect(v2[0]).toMatch(/^pass/);
    // the inspection company asked by e-mail: on the file only by what it was asked
    COMMANDS.askDocument(st, imp, id, "OTHER", { name: f.inspector.name, email: "inspect@rqi.example", country: "SA" }, "Pre-shipment inspection report");
    const rqi = Object.values(st.orgs).find((o) => o.email === "inspect@rqi.example")!;
    expect(file(id).checklist.some((i) => i.owner === rqi.id && i.asker === "gulf")).toBe(true);
    const it = file(id).checklist.find((i) => i.owner === rqi.id)!;
    FORM.submitDocument(st, { org: rqi.id, person: Object.values(st.people).find((p) => p.org === rqi.id)!.id }, id, it.key, pdf("rqi"), "link", undefined, { number: f.inspector.report, date: f.inspector.date } as never);
    log(`14 inspection report in: ${!!file(id).checklist.find((i) => i.key === it.key)?.doc}`);
    all(id, "14 at the end");
    log(`14 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });

  it("15: air conditioners by sea, D/P: the G-mark certificate ran out", () => {
    const f = P.S15;
    const id = open(f, { mode: "sea", post: "spb", payment: "cad", collection: "dp", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    expect([owner(id, "GTEC"), owner(id, "CHEM")]).toEqual(["tawfiq", "gulf"]);
    proforma(id, f, "PI-FWZ-26-0443", false);
    invoice(id, f, ["model"]);
    log(`15 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "GTEC", { number: f.gmark.number, date: f.gmark.date, validUntil: f.gmark.lapsed, issuingBody: f.gmark.body, verifyRef: f.gmark.gcts, covers: { models: ["FC-18K-T3", "FC-24K-T3"] } }, "gtec-v1");
    const v1 = check(id, "gmark"); log(`15 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    send(id, sup, "GTEC", { number: f.gmark.renewed.number, date: f.gmark.renewed.date, validUntil: f.gmark.renewed.until, issuingBody: f.gmark.body, verifyRef: f.gmark.renewed.gcts, covers: { models: ["FC-18K-T3", "FC-24K-T3"] } }, "gtec-v2");
    expect(check(id, "gmark")[0]).toMatch(/^pass/);
    send(id, imp, "CHEM", { number: f.epa.number, date: f.epa.date });
    const bk = Object.values(st.orgs).find((o) => o.kind === "bank")!; log(`15 bank ${bk.id} ${bk.member} ${bk.verified}`);
    COMMANDS.nameBank(st, imp, id, bk.id);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: bk.id }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    log(`15 consignee ${check(id, "consignee")}`);
    expect(check(id, "consignee")[0]).toMatch(/^pass/);
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, imp, "DO", { number: "SMA-DO-26-8419", date: f.dates.do });
    all(id, "15 at the end");
    log(`15 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });

  it("16: cookware by sea, paid in advance: the transfer went to another account", () => {
    const f = P.S16;
    const id = open(f, { mode: "sea", post: "spb", payment: "advance", billKind: "paper" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, "PI-FWZ-26-0444");
    send(id, imp, "SETTLE", { number: f.transfer.ref, date: f.transfer.date, currency: "USD", total: f.total, payAccount: P.OTHER_ACCOUNT.account }, "mt-v1");
    const v1 = check(id, "transfer"); log(`16 v1 ${v1}`);
    expect(v1[0]).toMatch(/^warn/);
    send(id, imp, "SETTLE", { number: "STB-OUT-26-57466", date: f.transfer.date, currency: "USD", total: f.total, payAccount: P.SUPPLIER.bank.account }, "mt-v2");
    const v2 = check(id, "transfer"); log(`16 v2 ${v2}`);
    expect(v2[0] ?? "pass").toMatch(/^pass/);
    COMMANDS.confirmPayment(st, sup, id);
    invoice(id, f);
    log(`16 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Mersin", polCode: "TRMER", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gulf" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    expect(file(id).checklist.map((i) => i.type)).not.toContain("PL");
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, imp, "DO", { number: "SMA-DO-26-8437", date: f.dates.bl });
    all(id, "16 at the end");
    log(`16 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });
});
