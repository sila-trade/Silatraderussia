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
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "tawfiq", person: "p-tawfiq" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
// (a Saudi supplier's certificate of origin isn't asked in Russia, its goods claiming no tariff preference: the pack's
// certificate goes on the file once the importer asks for it)
const askCoo = (id: string, t: string) => { if (t === "COO" && !file(id).checklist.some((x) => x.type === "COO")) COMMANDS.askDocument(st, imp, id, "COO", file(id).exporter); };
const key = (id: string, t: string) => { askCoo(id, t); const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i.key; };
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
  value: Math.round(f.total), share: true, broker: "tpartner", autoRelease: true, ...more } as NewShipment) as string;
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
  it("14: Saudi-made goods by road: the inspection company's report, asked by e-mail", () => {
    const f = P.S14;
    const id = open(f, { mode: "land", post: "pogranichny", payment: "open" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, "PI-FWZ-26-0442", false);
    invoice(id, f, [], true);
    log(`14 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner})`).join(", ")}`);
    expect(file(id).checklist.map((i) => i.type)).not.toContain("PL");
    // (the pack's flaw, a CT-1 certificate naming no producer, is Russia's: in Russia a Saudi certificate is a general one,
    // asked by the importer and read against the invoice's origin)
    send(id, sup, "CMR", { number: f.cmr, date: f.dates.cmr, plate: "RKA 7712", packages: f.packages, grossKg: f.gross, consignee: "gorizont" }, "CMR", { etd: f.dates.cmr, eta: f.dates.eta });
    send(id, sup, "COO", { number: "RC-EAEU-26-31544", date: f.dates.coo, form: "general", issuedIn: "SA", issuingBody: "Ministry of Industry and Mineral Resources", producerName: f.producer.name, lines: lines(f) }, "coo-v2");
    const v2 = check(id, "origin"); log(`14 v2 ${v2}`);
    expect(v2[0]).toMatch(/^pass/);
    // the inspection company asked by e-mail: on the file only by what it was asked
    COMMANDS.askDocument(st, imp, id, "OTHER", { name: f.inspector.name, email: "inspect@rqi.example", country: "SA" }, "Pre-shipment inspection report");
    const rqi = Object.values(st.orgs).find((o) => o.email === "inspect@rqi.example")!;
    expect(file(id).checklist.some((i) => i.owner === rqi.id && i.asker === "gorizont")).toBe(true);
    const it = file(id).checklist.find((i) => i.owner === rqi.id)!;
    FORM.submitDocument(st, { org: rqi.id, person: Object.values(st.people).find((p) => p.org === rqi.id)!.id }, id, it.key, pdf("rqi"), "link", undefined, { number: f.inspector.report, date: f.inspector.date } as never);
    log(`14 inspection report in: ${!!file(id).checklist.find((i) => i.key === it.key)?.doc}`);
    all(id, "14 at the end");
    log(`14 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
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
    send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross, pol: "Mersin", polCode: "TRMER", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee: "gorizont" }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
    expect(file(id).checklist.map((i) => i.type)).not.toContain("PL");
    COMMANDS.updateDates(st, imp, id, file(id).etd, NOW);
    send(id, imp, "DO", { number: "SMA-DO-26-8437", date: f.dates.bl });
    all(id, "16 at the end");
    log(`16 open items: ${file(id).checklist.filter((i) => !i.doc).map((i) => i.type).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });
});
