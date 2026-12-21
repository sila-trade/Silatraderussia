import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { listQuestions, runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { withProducts } from "./products";

// The user account's two collection shipments (scripts/packs/demo-3.cjs, 4 and 5; its first three are the broker
// account's, replayed in packs-broker.test.ts) through Sila's rules: each opened as its select sheet says, the pack
// holding exactly the documents Sila asks of it, each sent by whom Sila asks, and nothing failing. A rule that changes
// under the pack fails here, not in the owner's run.
process.env.PACK_SET = "user";
process.env.PACK_DAY = "2026-12-12";
const P = createRequire(import.meta.url)("../../scripts/packs/demo-3.cjs");
const NOW = "2026-12-12T08:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, agent = { org: "gma", person: "p-gma" };
let st: State;
const who = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const row = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i; };
// (what fails or warns, but the conditions the law sets for the goods, which the importer is told of on every such file:
// tyres' mandatory labelling)
const failing = (id: string) => runChecks(st, file(id)).filter((c) => (c.state === "fail" || c.state === "warn") && c.key !== "conditions").map((c) => `${c.key}: ${c.detail?.en}`);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const day = (d: string) => d.slice(0, 10);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
const goods = (f: F) => f.lines.map((l: F) => ({ desc: { en: l.desc, ru: l.ru }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.price, value: Math.round(l.qty * l.price * 100) / 100, origin: l.origin }));
const packed = (f: F) => f.lines.map((l: F) => ({ desc: { en: l.desc, ru: l.ru }, hs: l.hs, qty: l.qty, unit: l.unit, netKg: l.net, grossKg: l.gross, packages: l.packages }));
const total = (f: F) => Math.round(f.lines.reduce((n: number, l: F) => n + l.qty * l.price, 0) * 100) / 100;
const sum = (f: F, k: string) => f.lines.reduce((n: number, l: F) => n + l[k], 0);
const sup = (f: F) => ({ payBank: f.supplier.bank, payBic: f.supplier.swift, payAccount: f.supplier.account });
const terms = (f: F) => `${f.incoterm} ${f.place}`;
const send = (id: string, a: { org: string; person: string }, t: string, tag: string, e: F, via: "member" | "link" = "member", confirmed?: F) =>
  FORM.submitDocument(st, a, id, row(id, t).key, pdf(`${id}-${tag}`), via, confirmed as never, e as never);
const take = (id: string) => { const s = file(id); if (s.awaitingBroker) COMMANDS.acceptShipment(st, who(s.awaitingBroker), id); return id; };
const open = (f: F, exporter: string, more: Partial<NewShipment>) => take(COMMANDS.createShipment(st, imp, withProducts({
  country: f.lines[0].origin, exporter, currency: f.currency, incoterm: terms(f), codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: total(f), share: true, broker: "tpartner", payment: "cad", ...more }) as NewShipment) as string);
const asks = (id: string) => [...new Set(file(id).checklist.map((x) => x.type).filter((t) => t !== "MANDATE"))].sort();
const sent = (id: string) => file(id).checklist.filter((x) => x.type !== "MANDATE" && !x.doc).map((x) => x.type);
const trade = (f: F) => ({ currency: f.currency, incoterm: terms(f), total: total(f), lines: goods(f), ...sup(f) });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(NOW) }); st = seed(NOW); });

describe("the user account's collection shipments through Sila's rules", () => {
  it("4: dried apricots by road under D/P: the phytosanitary certificate and the origin Decree 778 asks", () => {
    const f = P.S4, toros = who("toros");
    const id = open(f, "toros", { mode: "land", post: "verkhny_lars", collection: "dp" });
    COMMANDS.answerOrder(st, toros, id, true);
    send(id, toros, "PROFORMA", "pf", { number: f.proformaNo, date: day(f.dates.pi), ...trade(f) });
    send(id, toros, "INV", "inv", { number: f.invoiceNo, date: day(f.dates.inv), marks: f.marks, ...trade(f) });
    send(id, toros, "PL", "pl", { number: f.plNo, date: day(f.dates.inv), marks: f.marks, lines: packed(f) });
    send(id, toros, "PHYTO", "phyto", { number: f.phytoNo, date: day(f.dates.phyto), issuedIn: "TR" });
    send(id, toros, "COO", "coo", { number: f.cooNo, date: day(f.dates.coo), form: "general", issuedIn: "TR", issuingBody: "Mersin Chamber of Commerce and Industry" });
    send(id, toros, "CMR", "cmr", { number: f.cmr, date: day(f.dates.cmr), packages: sum(f, "packages"), grossKg: sum(f, "gross"), consignee: "gorizont", vehicle: f.truck },
      "member", { dates: { etd: day(f.dates.cmr), eta: day(NOW) } });
    send(id, imp, "CONTRACT", "contract", { number: `ГТ-TGS/26-${f.n}`, date: "2026-11-01" });
    // (the row of ТР ТС 027/2012's list the code doesn't settle: herbal instant teas, which dried apricots are not)
    for (const q of listQuestions(st, file(id)).filter((x) => !x.said)) COMMANDS.notListed(st, imp, id, q.hs, q.row.key);
    expect(asks(id)).toEqual(["CMR", "CONTRACT", "COO", "INV", "PHYTO", "PL", "PROFORMA"]);
    expect(sent(id)).toEqual([]);
    expect(failing(id)).toEqual([]);
  });

  it("5: passenger car tyres by sea under D/A: the draft, the certificate of conformity, the agent's delivery order", () => {
    const f = P.S5, siam = who("siam");
    const id = open(f, "siam", { mode: "sea", post: "spb", collection: "da", billKind: "paper" });
    COMMANDS.answerOrder(st, siam, id, true);
    send(id, siam, "PROFORMA", "pf", { number: f.proformaNo, date: day(f.dates.pi), ...trade(f) });
    send(id, siam, "INV", "inv", { number: f.invoiceNo, date: day(f.dates.inv), marks: f.marks, ...trade(f) });
    send(id, siam, "PL", "pl", { number: f.plNo, date: day(f.dates.inv), marks: f.marks, lines: packed(f) });
    send(id, siam, "INSCERT", "ins", { number: f.insNo, date: day(f.dates.ins), currency: f.currency, total: Math.round(total(f) * 110) / 100 });
    send(id, siam, "BL", "bl", { number: f.bl, date: day(f.dates.bl), vessel: f.vessel, voyage: f.voyage, packages: sum(f, "packages"), grossKg: sum(f, "gross"), container: f.containers.join(", "), consignee: "siam", originals: 3 },
      "member", { dates: { etd: day(f.dates.bl), eta: "2026-12-22" }, agent: "gma" });
    send(id, siam, "BOE", "boe", { number: f.draft, date: day(f.dates.bl), currency: f.currency, total: total(f) });
    send(id, imp, "CONTRACT", "contract", { number: `ГТ-STI/26-${f.n}`, date: "2026-10-20" });
    send(id, imp, "COC", "coc", { number: `ЕАЭС RU С-${f.certNo}`, date: "2026-12-02", validUntil: "2029-12-11", regs: "ТР ТС 018/2011" });
    expect(asks(id)).toEqual(["BL", "BOE", "COC", "CONTRACT", "DO", "INSCERT", "INV", "PL", "PROFORMA"]);
    COMMANDS.updateDates(st, imp, id, undefined, NOW);
    // (the bank hands the original bills over once the draft is accepted, and the agent issues the order against one)
    COMMANDS.nameBank(st, imp, id, { name: "VTB Bank", email: "tf@vtb.example", country: "RU" });
    COMMANDS.recordBankRelease(st, imp, id, `ACC-${f.draft}`);
    send(id, agent, "DO", "do", { number: f.doNo, date: day(NOW) });
    expect(sent(id)).toEqual([]);
    expect(failing(id)).toEqual([]);
  });
});
