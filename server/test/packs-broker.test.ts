import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { withProducts } from "./products";

// The broker account's run pack replayed through Sila's rules (scripts/packs/demo-3.cjs, PACK_SET=broker), as the owner's
// packs are (scripts/packs/README.md): each shipment opened as its select sheet says; the pack holding exactly the
// documents Sila asks of it, no more; each sent by whom Sila asks, with what it prints; the planted defect caught by the
// check the sheet names, its corrected copy clearing it, and nothing else failing. A rule that changes under the pack
// fails here, not in the owner's run.
process.env.PACK_SET = "broker";
process.env.PACK_DAY = "2026-12-01";
const P = createRequire(import.meta.url)("../../scripts/packs/demo-3.cjs");
const NOW = "2026-12-01T08:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, ningbo = { org: "ningbo", person: "p-chen" }, bank = { org: "severny", person: "p-romanova" };
const fwd = { org: "severput", person: "p-smirnov" }, agent = { org: "gma", person: "p-gma" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const row = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i; };
const check = (id: string, k: string) => runChecks(st, file(id)).find((c) => c.key === k);
// (what fails or warns, but the conditions the law sets for the goods, which the importer is told of on every such file:
// LED lamps' mandatory labelling)
const failing = (id: string) => runChecks(st, file(id)).filter((c) => (c.state === "fail" || c.state === "warn") && c.key !== "conditions").map((c) => `${c.key}: ${c.detail?.en}`);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const day = (d: string) => d.slice(0, 10);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
// the goods as an invoice prints them (no places or weights by line: those are the packing list's), and as a packing list does
const goods = (f: F) => f.lines.map((l: F) => ({ desc: { en: l.desc, ru: l.ru }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.price, value: Math.round(l.qty * l.price * 100) / 100, origin: l.origin }));
const packed = (f: F) => f.lines.map((l: F) => ({ desc: { en: l.desc, ru: l.ru }, hs: l.hs, qty: l.qty, unit: l.unit, netKg: l.net, grossKg: l.gross, packages: l.packages }));
const total = (f: F) => Math.round(f.lines.reduce((n: number, l: F) => n + l.qty * l.price, 0) * 100) / 100;
const sum = (f: F, k: string) => f.lines.reduce((n: number, l: F) => n + l[k], 0);
const sup = (f: F) => ({ payBank: f.supplier.bank, payBic: f.supplier.swift, payAccount: f.supplier.account });
const terms = (f: F) => `${f.incoterm} ${f.place}`;
const send = (id: string, a: { org: string; person: string }, t: string, tag: string, e: F, via: "member" | "link" = "member", confirmed?: F) =>
  FORM.submitDocument(st, a, id, row(id, t).key, pdf(`${id}-${tag}`), via, confirmed as never, e as never);
const take = (id: string) => { const s = file(id); if (s.awaitingBroker) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker)!.id }, id); return id; };
const open = (f: F, exporter: string, more: Partial<NewShipment>) => take(COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: f.lines[0].origin, post: "spb", exporter, currency: f.currency, incoterm: terms(f),
  codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[], value: total(f), share: true, broker: "tpartner", ...more }) as NewShipment) as string);
// the documents Sila asks of the shipment, by type, beside those its pack holds (the appointment of the broker is on the
// importer's account, never in a pack)
const asks = (id: string) => [...new Set(file(id).checklist.map((x) => x.type).filter((t) => t !== "MANDATE"))].sort();
const arrive = (id: string) => COMMANDS.updateDates(st, imp, id, undefined, NOW);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(NOW) }); st = seed(NOW); });

describe("the broker account's pack through Sila's rules", () => {
  it("1: LED panels by sea, open account: the waybill's gross weight", () => {
    const f = P.S1;
    const id = open(f, "ningbo", { payment: "open", billKind: "swb" });
    COMMANDS.answerOrder(st, ningbo, id, true);
    send(id, ningbo, "PROFORMA", "pf", { number: f.proformaNo, date: day(f.dates.pi), currency: f.currency, incoterm: terms(f), total: total(f), lines: goods(f), ...sup(f) });
    send(id, ningbo, "INV", "inv", { number: f.invoiceNo, date: day(f.dates.inv), currency: f.currency, incoterm: terms(f), total: total(f), marks: f.marks, lines: goods(f), ...sup(f) });
    send(id, ningbo, "PL", "pl", { number: f.plNo, date: day(f.dates.inv), marks: f.marks, lines: packed(f) });
    send(id, ningbo, "INSCERT", "ins", { number: f.insNo, date: day(f.dates.ins), currency: f.currency, total: Math.round(total(f) * 110) / 100 });
    const swb = (gross: number, tag: string, agentToo: boolean) => send(id, ningbo, "BL", tag,
      { number: f.bl, date: day(f.dates.bl), vessel: f.vessel, voyage: f.voyage, packages: sum(f, "packages"), grossKg: gross, container: f.containers[0], consignee: "gorizont" },
      "member", { dates: { etd: day(f.dates.bl), eta: "2026-12-22" }, ...(agentToo ? { agent: "gma" } : {}) });
    swb(3570, "swb-v1", true);
    expect(check(id, "weights")?.state).toBe("fail");
    swb(sum(f, "gross"), "swb-v2", false);
    expect(check(id, "weights")?.state).toBe("pass");
    send(id, imp, "CONTRACT", "contract", { number: `ГТ-NEL/26-${f.n}`, date: "2026-10-21" });
    // (one certificate for the panels' four regulations: ТР ЕАЭС 037/2016 asks a declaration, which its point 25 lets
    // certification replace, so the certificate stands for it, Решение Совета ЕЭК № 44, п. 76 «б»)
    expect(asks(id)).toContain("DOCONF");
    send(id, imp, "COC", "coc", { number: `ЕАЭС RU С-${f.certNo}`, date: "2026-11-21", validUntil: "2029-11-30", regs: "ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019" });
    expect(asks(id)).toEqual(["BL", "COC", "CONTRACT", "DO", "INSCERT", "INV", "PL", "PROFORMA"]);
    arrive(id);
    send(id, agent, "DO", "do", { number: f.doNo, date: day(NOW) });
    expect(failing(id)).toEqual([]);
  });

  it("2: polyethylene by sea under a credit: the invoice cites the credit's number with two figures swapped", () => {
    const f = P.S2, jebel = { org: "jebel", person: Object.values(st.people).find((p) => p.org === "jebel")!.id };
    const id = open(f, "jebel", { payment: "lc", billKind: "paper" });
    COMMANDS.answerOrder(st, jebel, id, true);
    send(id, jebel, "PROFORMA", "pf", { number: f.proformaNo, date: day(f.dates.pi), currency: f.currency, incoterm: terms(f), total: total(f), lines: goods(f), ...sup(f) }, "link");
    COMMANDS.shareWithBank(st, imp, id, "severny", [row(id, "PROFORMA").doc!], [row(id, "LC").key]);
    send(id, bank, "LC", "lc", { number: f.lc, date: day(f.dates.lc), currency: f.currency, total: f.lcAmount, latestShipment: "2026-12-06", validUntil: "2026-12-26", cover: 110 });
    const inv = (ref: string, tag: string) => send(id, jebel, "INV", tag, { number: f.invoiceNo, date: day(f.dates.inv), currency: f.currency, incoterm: terms(f), total: total(f), marks: f.marks, lines: goods(f), creditRef: ref, ...sup(f) }, "link");
    inv(f.lc.replace(/(\d)(\d)$/, "$2$1"), "inv-v1");
    send(id, jebel, "PL", "pl", { number: f.plNo, date: day(f.dates.inv), marks: f.marks, lines: packed(f) }, "link");
    send(id, jebel, "INSCERT", "ins", { number: f.insNo, date: day(f.dates.ins), currency: f.currency, total: Math.round(total(f) * 110) / 100 }, "link");
    send(id, jebel, "BL", "bl", { number: f.bl, date: day(f.dates.bl), vessel: f.vessel, voyage: f.voyage, packages: sum(f, "packages"), grossKg: sum(f, "gross"), container: f.containers.join(", "), consignee: "severny", originals: 3 },
      "link", { dates: { etd: day(f.dates.bl), eta: "2026-12-22" } });
    expect(check(id, "credit")?.state).toBe("fail");
    inv(f.lc, "inv-v2");
    expect(check(id, "credit")?.state).toBe("pass");
    send(id, imp, "CONTRACT", "contract", { number: `ГТ-JAD/26-${f.n}`, date: "2026-10-11" });
    // (the certificate of origin: Uzbekistan's high-density polyethylene is under an anti-dumping duty, so the same goods
    // of another origin confirm theirs, catalog O-COO-AD; the EAEU–UAE schedule lowers no duty on these codes)
    send(id, jebel, "COO", "coo", { number: f.cooNo, date: day(f.dates.coo), form: "general", issuedIn: "AE", issuingBody: "Dubai Chambers", producerName: f.producer.name }, "link");
    expect(asks(id)).toEqual(["BL", "CONTRACT", "COO", "DO", "INSCERT", "INV", "LC", "PL", "PROFORMA"]);
    arrive(id);
    const doer = row(id, "DO").owner;
    send(id, { org: doer, person: Object.values(st.people).find((p) => p.org === doer)!.id }, "DO", "do", { number: f.doNo, date: day(NOW) });
    expect(failing(id)).toEqual([]);
  });

  it("3: LED bulbs FOB, paid in advance: the transfer went to another account", () => {
    const f = P.S3;
    const id = open(f, "ningbo", { payment: "advance", billKind: "paper", forwarder: "severput" });
    COMMANDS.answerOrder(st, ningbo, id, true);
    send(id, ningbo, "PROFORMA", "pf", { number: f.proformaNo, date: day(f.dates.pi), currency: f.currency, incoterm: terms(f), total: total(f), lines: goods(f), ...sup(f) });
    const paid = (account: string, tag: string) => send(id, imp, "SETTLE", tag, { number: f.payRef, date: day(f.dates.pay), currency: f.currency, total: total(f), payAccount: account });
    paid("6012 0448 1937 5520", "mt103-v1");
    expect(check(id, "transfer")?.state).toBe("warn");
    paid(f.supplier.account, "mt103-v2");
    expect(check(id, "transfer")?.state).toBe("pass");
    COMMANDS.confirmPayment(st, ningbo, id);
    send(id, ningbo, "INV", "inv", { number: f.invoiceNo, date: day(f.dates.inv), currency: f.currency, incoterm: terms(f), total: total(f), marks: f.marks, lines: goods(f), ...sup(f) });
    send(id, ningbo, "PL", "pl", { number: f.plNo, date: day(f.dates.inv), marks: f.marks, lines: packed(f) });
    send(id, fwd, "BL", "hbl", { number: f.bl, date: day(f.dates.bl), vessel: f.vessel, voyage: f.voyage, packages: sum(f, "packages"), grossKg: sum(f, "gross"), container: f.containers[0], consignee: "gorizont" },
      "member", { dates: { etd: day(f.dates.bl), eta: "2026-12-22" } });
    send(id, fwd, "FREIGHT", "freight", { number: `${f.bl}-FI`, date: day(f.dates.fi), currency: f.currency, total: f.freight });
    send(id, imp, "CONTRACT", "contract", { number: `ГТ-NEL/26-${f.n}`, date: "2026-10-17" });
    send(id, imp, "COC", "coc", { number: `ЕАЭС RU С-${f.certNo}`, date: "2026-11-21", validUntil: "2029-11-30" });
    // (no insurance under FOB: the importer's to arrange, and the customs value takes it only where paid)
    expect(asks(id)).toEqual(["BL", "COC", "CONTRACT", "DO", "FREIGHT", "INV", "PL", "PROFORMA", "SETTLE"]);
    arrive(id);
    // (the original bills reached the importer by courier: the order is issued against one handed in)
    COMMANDS.receiveBills(st, imp, id);
    send(id, fwd, "DO", "do", { number: f.doNo, date: day(NOW) });
    expect(failing(id)).toEqual([]);
  });
});
