import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { collectionCard } from "@core/bank-card";
import { resetEnv, setEnv } from "@core/env";
import { runChecks } from "@core/engine";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { lowerStart } from "@core/workflow/text-props";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Shatura's first three shipments (scripts/packs/shatura-1-3.cjs) replayed through Sila's rules, as the other packs are:
// each opened as its sheet says, each document sent with what the sheet has the sender type, the planted defect caught
// and its corrected copy clearing it, nothing else failing; and, at each step the sheet gives a party, the step Sila
// shows that party is the one the sheet names. A rule that moves under a sheet fails here, not in Shatura's run.
// PACKS_LOG=<file> writes each party's step as the replay goes.
const P = createRequire(import.meta.url)("../../scripts/packs/shatura-1-3.cjs");
const OUT = process.env.PACKS_LOG;
const log = (x: string) => { if (OUT) appendFileSync(OUT, x + "\n"); };
const NOW = "2026-11-08T08:00:00.000Z";
type A = { org: string; person: string };
const imp: A = { org: "gorizont", person: "p-sokolova" }, sup: A = { org: "ningbo", person: "p-chen" }, bank: A = { org: "severny", person: "p-romanova" };
let st: State, now = Date.parse(NOW);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => { const i = [...file(id).checklist].reverse().find((x) => x.type === t && !x.doc) ?? file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(", ")}`); return i; };
const check = (id: string, k: string) => runChecks(st, file(id)).filter((c) => c.key === k).map((c) => `${c.state}: ${c.label.en} :: ${c.detail?.en ?? ""}`);
const failing = (id: string) => runChecks(st, file(id)).filter((c) => c.state === "fail" || c.state === "warn").map((c) => `${c.key}: ${c.detail?.en}`);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const send = (id: string, a: A, t: string, e: Record<string, unknown>, tag = t, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${tag}`), "member", dates ? { dates } as never : undefined, e as never);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type F = Record<string, any>;
const lines = (f: F, amounts: Record<number, number> = {}) => f.lines.map((l: F, i: number) => ({ desc: { en: l.desc, ar: l.desc }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.price,
  value: amounts[i] ?? Math.round(l.qty * l.price * 100) / 100, netKg: l.net, grossKg: l.gross, packages: l.packages, origin: l.origin }));
const open = (f: F, more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, {
  country: "CN", from: "CN", exporter: "ningbo", currency: f.currency, incoterm: f.incoterm.split(" ")[0], codes: [...new Set(f.lines.map((l: F) => l.hs))] as string[],
  value: Math.round(f.total), share: true, broker: "tpartner", autoRelease: true, mode: "sea", post: "spb", ...more } as NewShipment) as string;
const pay = { payBank: P.SUPPLIER.bank.name, payBic: P.SUPPLIER.bank.bic, payAccount: P.SUPPLIER.bank.account };
const proforma = (id: string, f: F, withBank = true) => send(id, sup, "PROFORMA", { number: f.proformaNo, date: f.dates.pi, currency: f.currency, incoterm: f.incoterm.split(" ")[0], total: f.total, lines: lines(f), ...(withBank ? pay : {}) });
const invoice = (id: string, f: F, tag = "INV", amounts: Record<number, number> = {}) => send(id, sup, "INV", { number: f.invoiceNo, date: f.dates.inv, currency: f.currency, incoterm: f.incoterm.split(" ")[0],
  total: f.total, marks: f.marks, lines: lines(f, amounts), ...pay }, tag);
const bill = (id: string, f: F, consignee: string) => send(id, sup, "BL", { number: f.bl, date: f.dates.bl, vessel: f.vessel, voyage: f.voyage, container: f.container, packages: f.packages, grossKg: f.gross,
  pol: "Ningbo", polCode: "CNNGB", pod: "Big Port of Saint Petersburg", podCode: "RULED", consignee }, "BL", { etd: f.dates.bl, eta: f.dates.eta });
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
/** The step Sila shows a company on the file: its title and the button in the top box. */
const stepOf = (id: string, org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id), o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  if (!s) return undefined;
  const plan = planFor(s, { ws: org === "tpartner" ? "broker" : o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, now, words as never);
  log(`   ${org}: ${plan?.tone} · ${plan?.title} · ${plan?.primary?.label ?? ""} ${plan?.primary?.kind ?? ""} ${(plan?.primary as { href?: string })?.href ?? ""}`);
  return plan;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(NOW); setEnv({ fabricate: false, now: () => now }); st = seed(NOW); });

describe("Shatura's first three shipments through Sila's rules", () => {
  it("1: food containers, pay later, a sea waybill: nothing to catch", () => {
    const f = P.S1;
    const id = open(f, { payment: "open", billKind: "swb" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f, false);
    invoice(id, f);
    bill(id, f, "gorizont");
    log(`1 asked: ${file(id).checklist.map((i) => `${i.type}(${i.owner}${i.doc ? "" : ", open"})`).join(", ")}`);
    expect(failing(id)).toEqual([]);
  });

  it("2: cookware, paid in advance: line 2's swapped digits caught, the corrected invoice clears it", () => {
    const f = P.S2;
    const id = open(f, { payment: "advance", billKind: "swb" });
    COMMANDS.answerOrder(st, sup, id, true);
    proforma(id, f);
    send(id, imp, "SETTLE", { number: f.transfer.ref, date: f.transfer.date, currency: "USD", total: f.total, payAccount: P.SUPPLIER.bank.account });
    COMMANDS.confirmPayment(st, sup, id);
    invoice(id, f, "inv-v1", { 1: f.badAmount });
    const v1 = check(id, "math"); log(`2 v1 ${v1}`);
    expect(v1[0]).toMatch(/^fail/);
    invoice(id, f, "inv-v2");
    expect(check(id, "math")[0]).toMatch(/^pass/);
    bill(id, f, "gorizont");
    expect(failing(id)).toEqual([]);
  });

  it("3: towels, documents against payment through the bank: each party's step is the one its sheet names", () => {
    const f = P.S3;
    const id = open(f, { payment: "cad", collection: "dp", billKind: "paper" });
    const ORG: Record<string, string> = { Importer: "gorizont", Supplier: "ningbo", Bank: "severny", Broker: "tpartner" };
    const setOf = () => (st.bankSets ?? []).find((x) => x.shipment === id)!.id;
    // the sheet's steps from the broker's acceptance to the bank's last act: who acts, the step Sila shows it first (its
    // title), and the act. Only the steps that wait on another party's (the supplier's documents) carry no title.
    const steps: [string, string, RegExp | undefined, () => void][] = [
      ["10", "Broker", /^Accept or decline shipment/, () => COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id)],
      ["11", "Importer", /^Name your bank for the collection/, () => COMMANDS.nameBank(st, imp, id, "severny")],
      ["12", "Bank", /^Handle the collection, or decline it/, () => COMMANDS.answerCollection(st, bank, id, true, f.collection.ref)],
      ["13", "Supplier", /^Accept or decline Gorizont Trade.s order/, () => COMMANDS.answerOrder(st, sup, id, true)],
      ["14", "Supplier", /^Send your proforma invoice/, () => proforma(id, f, false)],
      ["15", "Supplier", undefined, () => invoice(id, f)],
      // (made out to the order of the shipper, as the sheet's bill says)
      ["16", "Supplier", undefined, () => bill(id, f, "ningbo")],
      ["17", "Supplier", /^Give Severny Kapital Bank your collection instruction/, () => {
        COMMANDS.setCollectionTerms(st, sup, id, { account: P.SUPPLIER.bank.account, charges: "drawer", protest: false, onUnpaid: "hold" });
        expect(stepOf(id, "ningbo")?.title).toMatch(/^Send the originals to Severny Kapital Bank/);
        COMMANDS.sendSetOriginals(st, sup, id, setOf(), "DHL", "DHL-1234567890");
      }],
      ["18", "Bank", /^Record the originals received/, () => COMMANDS.receiveOriginals(st, bank, id, setOf(), f.collection.ref)],
      ["19", "Bank", /^Present the documents to Gorizont Trade/, () => {
        COMMANDS.sendAdvice(st, bank, id, setOf(), pdf(`${id}-advice`) as never, { number: f.collection.ref, currency: "USD", total: f.total } as never);
        // until the importer answers it, the bank may send a new request in its place, said plainly (run K3, 10 Nov)
        expect(collectionCard(st, file(id), "severny", bank)?.sendAdvice?.sub).toEqual({
          en: `Until the importer answers ${f.collection.ref}, you can send a new request in its place.`,
          ar: `إلى أن يجيب المستورد على ${f.collection.ref}، يمكنكم إرسال طلب جديد بديلاً عنه.` });
      }],
      ["20", "Importer", /^Pay Severny Kapital Bank USD 35,000 for the documents/, () => COMMANDS.honourCollection(st, imp, id, setOf())],
      ["21", "Bank", /^Confirm Gorizont Trade's payment and release the documents/, () => {
        // the importer's mark is said once on the bank's file, by its step: the collecting card under it doesn't say it
        // again (run K3 on Test, 10 November)
        expect(String(stepOf(id, "severny")?.body)).toMatch(/^It marked your request as paid/);
        expect(JSON.stringify(collectionCard(st, file(id), "severny", bank)!.words)).not.toMatch(/marked your request as paid/);
        COMMANDS.recordBankAct(st, bank, id, setOf(), "released", f.collection.ref);
      }],
      ["22", "Bank", /^Remit the proceeds to Ningbo Everbright Lighting/, () => COMMANDS.recordBankAct(st, bank, id, setOf(), "remitted", f.collection.ref)],
    ];
    // the sheet names the same party at each of these steps, in the same order
    const sheet = P.SHEETS.s3.sections[0].rows as string[][];
    for (const [n, who] of steps) expect(sheet.find((r) => r[0] === n)?.[1], `sheet 3, step ${n}`).toBe(who);
    for (const [n, who, title, act] of steps) {
      log(`3, ${n}: ${who}`);
      if (title) expect(stepOf(id, ORG[who])?.title, `sheet 3, step ${n}: ${who}'s step`).toMatch(title);
      act();
    }
    // the bank's part done: the supplier is paid, the importer holds the documents
    expect(stepOf(id, "ningbo")?.title).toBe("Proceeds remitted to you");
    expect(stepOf(id, "severny")?.tone).not.toBe("do");
    expect(failing(id)).toEqual([]);
    // no message's line starts in lower case ("arrived 11 Nov", "by …"; run K3's e-mails)
    for (const n of st.notices.filter((x) => x.title.en.includes(id))) expect(lowerStart(n.body.en), `${n.title.en} | ${n.body.en}`).toBeUndefined();
  });
});
