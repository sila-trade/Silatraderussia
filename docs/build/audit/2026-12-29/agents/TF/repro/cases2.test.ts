// TF repro (not part of any suite): cases 19, 22, 23, 29 and 30 as their parties live them, on the rules core.
// Run: cd <stand>/server && npx vitest run --root . --dir <this folder> cases2
import { appendFileSync, writeFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/src/core/env";
import { withProducts } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/products";
import { FORM } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/form";
const OUT = "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/cases2.out";
const log = (x: string) => appendFileSync(OUT, x + "\n");
const AT = "2026-10-01T09:00:00.000Z"; let now = Date.parse(AT), n = 500;
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const pdf = (tag: string) => ({ name: `${tag}.pdf`, size: 1000, sha256: (++n).toString(16).padStart(64, "0") });
const words = { L: (b: { ru: string }) => b.ru, lang: "ru" as const, tx: (_en: string, ru: string) => ru };
const lead = (org: string, id: string) => { const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id); if (!s) return `${org}: (не видит)`;
  const o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const pl = planFor(s, { ws: o.kind === "broker" ? "broker" : o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, now, words as never);
  return `${org}: ${pl.title}${pl.body ? " | " + String(pl.body).slice(0, 220) : ""}`; };
const tryIt = (name: string, f: () => unknown) => { try { const r = f(); log(`- ${name}: ok${r !== undefined ? " " + JSON.stringify(r).slice(0, 120) : ""}`); } catch (e) { log(`- ${name}: REFUSED ${(e as Error).message}`); } };
const open = (imp: string, d: Record<string, unknown>) => COMMANDS.createShipment(st, as(imp), withProducts({ share: true, broker: "tpartner", etd: "2026-10-05T00:00:00.000Z", eta: "2026-10-12T00:00:00.000Z", ...d }) as never) as string;
const send = (id: string, t: string, e: Record<string, unknown>) => FORM.submitDocument(st, as(item(id, t)!.owner), id, item(id, t)!.key, pdf(t), "link", undefined, e as Entered);
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); writeFileSync(OUT, ""); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); });
describe("TF cases 2", () => {
  it("22: one truck from Turkey for three buyers, one TIR carnet", () => {
    log("\n### 22 one truck, three buyers");
    const ids = ["gorizont", "dalprodukt", "yugstroy"].map((imp) => open(imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "toros", currency: "USD", incoterm: "DAP Moscow", codes: ["1905311100"], payment: "open" }));
    ids.forEach((id, k) => { tryIt(`${id} answerOrder`, () => COMMANDS.answerOrder(st, as("toros"), id, true));
      tryIt(`${id} CMR ${k + 1}`, () => send(id, "CMR", { number: `TR-CMR-88${k}`, plate: "34 ABC 123", trailer: "34 XY 456", issuingBody: "Toros Lojistik" }));
      if (item(id, "ENTRYDECL")) tryIt(`${id} one transit declaration`, () => send(id, "ENTRYDECL", { number: "10803040/051026/0001234", issuedIn: "RU", entryPost: "10803040" })); });
    ids.forEach((id) => { const c = runChecks(st, file(id)).find((x) => x.key === "duplicate"); log(`  ${id} duplicate check: ${c ? c.state + " " + c.detail.ru : "none"}`); });
  });
  it("23: the supplier changes the invoice after the broker prepared the declaration", () => {
    log("\n### 23 invoice changed after the declaration was prepared");
    const s = st.shipments.find((x) => x.declaration.state === "draft" && x.broker && !x.cancelled && st.orgs[x.importer]?.kind === "trading")!;
    const inv = item(s.id, "INV")!, d = st.docs[inv.doc!];
    log(`  file ${s.id}, declaration ${s.declaration.state}, invoice ${d.number} lines ${(d.lines ?? []).reduce((a, l) => a + l.value, 0)} ${d.currency}, owner ${inv.owner}`); for (const o of [s.broker!]) log("  before: " + lead(o, s.id));
    tryIt("supplier sends a corrected invoice of its own accord", () => FORM.submitDocument(st, as(inv.owner), s.id, inv.key, pdf("inv2"), "link", undefined, { ...d, number: d.number ?? "MSE-INV-1", currency: d.currency ?? "USD", total: Math.round((d.lines ?? []).reduce((a, l) => a + l.value, 0) * 0.9 * 100) / 100, lines: (d.lines ?? []).map((l) => ({ ...l, unitPrice: Math.round(l.unitPrice * 90) / 100, value: Math.round(l.value * 90) / 100 })) } as Entered));
    log(`  declaration now: ${file(s.id).declaration.state}; last events: ${file(s.id).events.slice(-3).map((e) => e.action.ru).join(" / ")}`);
    for (const o of [s.importer, s.broker!, s.exporter]) log("  " + lead(o, s.id));
  });
  it("29: open account, the line wants the original bill, the importer has a copy", () => {
    log("\n### 29 original bill missing");
    const id = open("gorizont", { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "CNY", incoterm: "CIF Saint Petersburg", codes: ["9405420039"], payment: "open", billKind: "paper" });
    COMMANDS.answerOrder(st, as("ningbo"), id, true);
    tryIt("seller's bill", () => send(id, "BL", { number: "COSU6221", consignee: "gorizont", vessel: "FESCO Dalnegorsk", voyage: "26W", pol: "Ningbo", pod: "Saint Petersburg", packages: 300, grossKg: 5900, container: "FESU1234567" }));
    now = Date.parse("2026-10-13T09:00:00.000Z");
    tryIt("arrival dates", () => COMMANDS.updateDates(st, as("gorizont"), id, { ata: "2026-10-12T00:00:00.000Z" } as never));
    log("  " + lead("gorizont", id));
    tryIt("importer records its bank's shipping guarantee", () => COMMANDS.recordGuarantee(st, as("gorizont"), id, "SK-SG-41", ""));
    tryIt("importer adds a letter of indemnity", () => COMMANDS.addDocument(st, as("gorizont"), id, "LOI", pdf("loi"), { number: "LOI-1" } as Entered));
    log("  " + lead("gorizont", id));
  });
  it("30: rail, the wagon replaced at the gauge change; 19: short on arrival", () => {
    log("\n### 30 gauge change, 19 shortage");
    const id = open("gorizont", { mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", forwarder: "severput", currency: "CNY", incoterm: "FCA Manzhouli", codes: ["9405420039"], payment: "open" });
    COMMANDS.answerOrder(st, as("ningbo"), id, true);
    tryIt("forwarder's SMGS note, Chinese wagon", () => send(id, "CIM", { number: "SMGS-24117", container: "CN 4611207", packages: 300, grossKg: 5900, consignee: "gorizont" }));
    log(`  wagons on the file: ${st.docs[item(id, "CIM")!.doc!].container}`);
    log(`  what the forwarder is asked now: ${lead("severput", id)}`);
    tryIt("forwarder sends the note corrected after the reload", () => send(id, "CIM", { number: "SMGS-24117", container: "95012340", packages: 300, grossKg: 5900, consignee: "gorizont" }));
    log(`  wagons on the file: ${st.docs[item(id, "CIM")!.doc!].container}`);
    tryIt("importer adds a damage report for 12 cartons short", () => COMMANDS.addDocument(st, as("gorizont"), id, "DMG", pdf("dmg"), { number: "КА-17" } as Entered));
    log("  " + lead("gorizont", id)); log("  " + lead("tpartner", id));
  });
});
