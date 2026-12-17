import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { advancePending, heldBack } from "@core/bank";
import { isActionable, isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { canConfirmPayment, canMarkPaid } from "@core/policy";
import { flags, submitBlockers } from "@core/procedure";
import { stepsOf } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Paid in advance, as in practice: the seller's proforma first, which the buyer checks before
// paying; the importer pays against it through its bank, never in Sila, and uploads its bank's transfer confirmation
// (MT103); the seller confirms the money reached its account, and only then is asked for its shipping documents (and
// the importer's forwarder for its transport document). Files opened before the proforma came first run as they did.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["6907211000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb", ...more,
  })) as string;
  // the broker's appointment for this shipment, signed as the file opens
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  return id;
};
const send = (id: string, t: string, by = seller, extra: Record<string, unknown> = {}) =>
  FORM.submitDocument(st, by, id, item(id, t).key, pdf(`${t}-${id}`), "link", undefined, { number: `${t}-1`, currency: "USD", total: 48_000, ...extra });
const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org).flatMap((r) => r.keys).map((k) => file(id).checklist.find((i) => i.key === k)?.type).filter(Boolean);
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string, id: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); });

describe("advance payment, in the order practice runs it", () => {
  it("the importer that sent its transfer confirmation waits for the seller to confirm the money, even while its broker has yet to accept (W3)", () => {
    // (on Test, SF-26-01160: once the MT103 was in, the importer's file said only that it waited for the broker)
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["6907211000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb" })) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    expect(file(id).awaitingBroker).toBe("tpartner");
    send(id, "SETTLE", imp, { number: "STB-MT103-26-1160" });
    const p = planOf("gorizont", id);
    expect(p.title).toBe("Waiting for Ningbo Everbright Lighting to confirm your payment arrived");
    expect(p.body).toMatch(/has your bank's transfer confirmation STB-MT103-26-1160/);
    expect(p.also?.join(" ")).toMatch(/Waiting for Tamozhenny Partner to accept/);
    // confirmed, the payment leaves the importer's screen; the broker's acceptance is still awaited
    COMMANDS.confirmPayment(st, seller, id);
    expect(`${planOf("gorizont", id).title} ${planOf("gorizont", id).also?.join(" ") ?? ""}`).not.toMatch(/confirm your payment/);
  });


  it("opens asking the seller for its proforma only; the importer's transfer confirmation waits for the proforma", () => {
    const id = open();
    const s = file(id);
    expect(s.checklist.some((i) => i.type === "PROFORMA" && i.owner === "ningbo")).toBe(true);
    expect(s.checklist.some((i) => i.type === "SETTLE" && i.owner === "gorizont")).toBe(true);
    // (a fan's certificate of conformity is the importer's to obtain, as the applicant in the EAEU: nothing of the seller's)
    expect(asked(id, "ningbo").sort()).toEqual(["PROFORMA"]);
    expect(advancePending(s)).toBe(true);
    expect(heldBack(st, s, item(id, "INV"))).toBe(true);
    // (no certificate of origin as the file opens: the invoice stating each line's origin stands for it, ТК ЕАЭС ст. 29,
    // Решение Совета ЕЭК № 49 п. 23; the packing list is asked with the invoice, held back with it until the payment:
    // графы 31, 35 и 38 ДТ, Решение КТС № 257, ТК ЕАЭС ст. 108 п. 2)
    expect(s.checklist.some((i) => i.type === "COO")).toBe(false);
    expect(heldBack(st, s, item(id, "PL"))).toBe(true);
    expect(heldBack(st, s, item(id, "PROFORMA"))).toBe(false);
    expect(isActionable(item(id, "SETTLE"), s, now)).toBe(false);
    expect(s.events.some((e) => /is sent the order; once it accepts it, it is asked for its proforma invoice, and for its shipping documents once it confirms the payment/.test(e.action.en))).toBe(true);
    // the importer waits for the proforma, then pays against it
    expect(planOf("gorizont", id).body).toMatch(/Then you pay against it through your bank/);
    // the seller's step: the order first, then its proforma, said for what it is
    expect(planOf("ningbo", id).title).toMatch(/^Accept or decline .* order$/);
    COMMANDS.answerOrder(st, seller, id, true);
    expect(planOf("ningbo", id).title).toBe("Send your proforma invoice");
  });

  it("the sale sets the days, not Sila: no day for the proforma; the payment by the validity the proforma states, if any", () => {
    const etd = new Date(now + 20 * DAY).toISOString().slice(0, 10), id = open({ etd });
    expect(item(id, "PROFORMA").dueAt).toBeUndefined();
    expect(item(id, "SETTLE").dueAt).toBeUndefined();
    // a proforma that states no validity: the payment stays undated
    send(id, "PROFORMA");
    expect(item(id, "SETTLE").dueAt).toBeUndefined();
    // one that does: the importer pays within it
    const valid = new Date(now + 10 * DAY).toISOString().slice(0, 10), other = open({ etd });
    send(other, "PROFORMA", seller, { validUntil: valid });
    expect(item(other, "SETTLE").dueAt?.slice(0, 10)).toBe(valid);
  });

  it("the shipping documents are neither asked for nor reminded before the payment; the seller may still send early, and it is noted", () => {
    const id = open();
    expect(() => COMMANDS.requestItems(st, imp, id, "ningbo", [item(id, "INV").key])).toThrow(expect.objectContaining({ code: "wait_for_payment" }));
    expect(flags(submitBlockers(st, file(id), seller, item(id, "INV"))).map((f) => f.code)).toContain("before_payment");
    send(id, "INV");
    expect(item(id, "INV").doc).toBeTruthy();
    expect(file(id).wentAhead?.some((w) => w.step === "payment:early")).toBe(true);
  });

  it("the importer pays against the proforma outside Sila and uploads the transfer confirmation; the seller hears it and sees it", () => {
    const id = open();
    send(id, "PROFORMA");
    const p = planOf("gorizont", id);
    expect(p.title).toBe("Pay Ningbo Seating against its proforma invoice".replace("Ningbo Seating", st.orgs.ningbo.short.en));
    expect(p.body).toMatch(/Pay what the proforma asks before shipment through your bank, outside Sila/);
    // what it asks, and when, are the proforma's own terms: Sila names no amount (the owner, 1 November)
    expect(p.body).not.toMatch(/USD|48,000/);
    expect(p.primary).toMatchObject({ kind: "submit", key: item(id, "SETTLE").key });
    const mails = st.mails.length, notices = st.notices.length;
    send(id, "SETTLE", imp, { number: "MT103-778812" });
    const told = [...st.mails.slice(0, st.mails.length - mails), ...st.notices.slice(0, st.notices.length - notices)].find((x) => ("to" in x ? x.to : x.org) === "ningbo");
    expect(told).toBeTruthy();
    expect(seesDoc(st, file(id), "ningbo", item(id, "SETTLE").doc!)).toBe(true);
    // the broker declares with it: the goods were paid before they are declared (box 44, code 04023)
    expect(seesDoc(st, file(id), "tpartner", item(id, "SETTLE").doc!)).toBe(true);
    const q = planOf("ningbo", id);
    expect(q.tone).toBe("do");
    expect(q.title).toMatch(/payment reached you$/);
    expect(q.body).toMatch(/MT103-778812/);
    expect(q.primary).toMatchObject({ kind: "payment", act: "arrived" });
    expect(planOf("gorizont", id).title).toMatch(/to confirm your payment arrived$/);
  });

  it("only the seller confirms the payment, once, recorded on the day it says so; then it is asked for all it owes", () => {
    const id = open();
    send(id, "PROFORMA");
    send(id, "SETTLE", imp, { number: "MT103-1" });
    expect(() => COMMANDS.confirmPayment(st, imp, id)).toThrow(expect.objectContaining({ code: "not_now" }));
    now += 3 * DAY;
    COMMANDS.confirmPayment(st, seller, id);
    const s = file(id);
    // (no day of its own: when the money arrived is between the seller and its bank; the owner, 6 November)
    expect(s.advanceReceived?.on).toBe(new Date(now).toISOString());
    expect(advancePending(s)).toBe(false);
    expect(canConfirmPayment(st, s, seller)).toBe(false);
    expect(() => COMMANDS.confirmPayment(st, seller, id)).toThrow(expect.objectContaining({ code: "not_now" }));
    // (the invoice and the packing list together, as the declaration takes them: ТК ЕАЭС ст. 108)
    expect(asked(id, "ningbo")).toEqual(expect.arrayContaining(["INV", "PL"]));
    expect(heldBack(st, s, item(id, "INV"))).toBe(false);
    expect(st.notices.some((n) => n.org === "gorizont" && /confirmed your payment arrived/.test(n.title.en))).toBe(true);
    expect(planOf("ningbo", id).title).toMatch(/^(Submit|Send) /);
    // the file's stages: the payment done, the supplier's documents now
    const steps = stepsOf(s, now, true);
    expect(steps.find((x) => x.key === "advance")?.state).toBe("done");
    expect(steps.find((x) => x.key === "supplier")?.state).not.toBe("upcoming");
  });


  it("the order and the payment, open on a file just opened, show no date: the day it opened is no deadline (D376)", () => {
    const id = open();
    const steps = stepsOf(file(id), now, true);
    for (const k of ["order", "advance"] as const) {
      const x = steps.find((y) => y.key === k)!;
      expect(x.state).toBe("now");
      expect(x.when).toBeUndefined();
      // (it keeps its place in the order by the day the file opened)
      expect(x.since).toBe(file(id).createdAt);
    }
    expect(steps.map((x) => x.key).indexOf("order")).toBeLessThan(steps.map((x) => x.key).indexOf("advance"));
  });

  it("confirmed without the proforma or the transfer confirmation in Sila: neither is asked for any more", () => {
    const id = open();
    COMMANDS.confirmPayment(st, seller, id);
    const s = file(id);
    expect(s.checklist.some((i) => (i.type === "PROFORMA" || i.type === "SETTLE") && isOpen(i))).toBe(false);
    expect(asked(id, "ningbo")).not.toContain("PROFORMA");
  });

  it("confirmed by the seller before the buyer said it paid: the buyer is no longer asked to pay (matrix run, sheep, 17 December)", () => {
    const id = open();
    send(id, "PROFORMA");
    COMMANDS.confirmPayment(st, seller, id);
    expect(planOf("gorizont", id).title).not.toMatch(/advance|аванс|предоплат/i);
    expect(planOf("gorizont", id).primary?.kind).not.toBe("payment");
  });

  it("a transfer to another account than the proforma's: the new transfer is asked for until the seller confirms the money (matrix run, medicine, 17 December)", () => {
    const id = open();
    send(id, "PROFORMA", seller, { payAccount: "6222 0210 0998 7654" });
    send(id, "SETTLE", imp, { number: "MT103-2", payAccount: "7182 5560 3301 4497" });
    const label = (p: ReturnType<typeof planOf>) => [p.primary, p.secondary].map((x) => String((x as { label?: string } | undefined)?.label ?? ""));
    expect(label(planOf("gorizont", id))).toContain("Send the new transfer's confirmation");
    COMMANDS.confirmPayment(st, seller, id);
    expect(label(planOf("gorizont", id))).not.toContain("Send the new transfer's confirmation");
  });

  it("the broker, while the advance is unpaid, never reads that one document is all its declaration waits for (matrix run, sheep and fish, 17 December)", () => {
    const id = open();
    send(id, "PROFORMA");
    expect(planOf("tpartner", id).title).not.toMatch(/once the .* arrives/);
    expect(planOf("tpartner", id).title).toMatch(/payment to /);
    // (and under a letter of credit, the credit it waits for)
    const lc = open({ payment: "lc" });
    send(lc, "PROFORMA");
    expect(planOf("tpartner", lc).title).toBe("Waiting for the letter of credit");
  });

  it("the broker that sent its client's transfer confirmation reads it came from its client's bank, not its own (matrix run, drones, 17 December)", () => {
    const broker = { org: "tpartner", person: "p-orlov" };
    const client = COMMANDS.recordClient(st, broker, { name: "ООО «Балтика Фудс Трейдинг»", inn: "7801234560", kpp: "780101001", ogrn: "1027800000014", address: "Санкт-Петербург, Невский пр., д. 1", contract: { no: "ТП-17/26", on: "2026-08-01" } });
    const id = COMMANDS.createShipment(st, broker, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["6907211000"], importer: client, broker: "tpartner", payment: "advance", billKind: "swb", share: true })) as string;
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    send(id, "SETTLE", broker, { number: "STB-MT103-26-2001" });
    expect(planOf("tpartner", id).body).toMatch(/has your client's bank's transfer confirmation STB-MT103-26-2001/);
  });

  it("FOB with the importer's forwarder: the forwarder waits for the payment, then is asked for its transport document", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" });
    expect(asked(id, "severput")).toEqual([]);
    const v = viewFor(st, "severput").shipments.find((x) => x.id === id)!;
    expect(v.advancePending).toBe(true);
    expect(v.advanceReceived).toBeUndefined();
    // (the seller's proforma first: the importer pays against it; finding 70)
    expect(planOf("severput", id).title).toMatch(/^Waiting for Ningbo Everbright Lighting('s proforma invoice| to accept the order)$|^Book the carriage once the proforma invoice arrives$/);
    send(id, "PROFORMA");
    expect(planOf("severput", id).title).toMatch(/^Waiting for .* payment to /);
    COMMANDS.confirmPayment(st, seller, id);
    expect(asked(id, "severput").length).toBeGreaterThan(0);
    expect(viewFor(st, "severput").shipments.find((x) => x.id === id)!.advanceReceived).toBeUndefined();
  });

  it("another supplier named while the payment waits is asked for its proforma only", () => {
    const id = open();
    COMMANDS.answerOrder(st, seller, id, false, "We no longer make this model");
    COMMANDS.correctDetails(st, imp, id, { exporter: "izmir" });
    expect(asked(id, "izmir").sort()).toEqual(["PROFORMA"]);
  });

  it("a file opened before the proforma came first runs as it did: nothing held", () => {
    const id = open();
    const s = file(id);
    s.checklist = s.checklist.filter((i) => i.rule !== "P-PROFORMA" && i.rule !== "P-SETTLE");
    expect(advancePending(s)).toBe(false);
    expect(heldBack(st, s, item(id, "INV"))).toBe(false);
    expect(stepsOf(s, now, true).some((x) => x.key === "advance")).toBe(false);
    expect(() => COMMANDS.confirmPayment(st, seller, id)).toThrow(expect.objectContaining({ code: "not_now" }));
  });
});

// The buyer pays at its bank, outside Sila. Its bank's transfer confirmation (MT103) is worth having — the seller
// traces the payment with it, and Sila checks the account and the currency on it against the proforma — but a sale
// never waits on a document for money already sent: the buyer may simply say it has paid, with the day, and the seller
// confirms what reached its account either way (the owner, 1 November).
describe("the buyer says it has paid, with no document", () => {
  it("is open to the buyer once the proforma is in, to nobody else, and once only", () => {
    const id = open();
    COMMANDS.answerOrder(st, seller, id, true);
    // nothing to have paid against until the proforma is in
    expect(canMarkPaid(st, file(id), imp)).toBe(false);
    expect(() => COMMANDS.markPaid(st, imp, id)).toThrow(expect.objectContaining({ code: "not_now" }));
    send(id, "PROFORMA");
    expect(canMarkPaid(st, file(id), imp)).toBe(true);
    // the seller doesn't say the buyer paid, nor the broker
    expect(canMarkPaid(st, file(id), seller)).toBe(false);
    expect(canMarkPaid(st, file(id), { org: "tpartner", person: "p-orlov" })).toBe(false);
    now += 2 * DAY;
    COMMANDS.markPaid(st, imp, id);
    expect(file(id).advanceSent?.on).toBe(new Date(now).toISOString());
    expect(canMarkPaid(st, file(id), imp)).toBe(false);
    expect(() => COMMANDS.markPaid(st, imp, id)).toThrow(expect.objectContaining({ code: "not_now" }));
    // its own word, and nothing else: the day, the moment and the person, no figure (the owner, 1 November)
    expect(Object.keys(file(id).advanceSent!).sort()).toEqual(["at", "by", "on"]);
    expect(file(id).events.some((e) => /says it paid .* on .*, through its bank/.test(e.action.en))).toBe(true);
  });

  it("the transfer confirmation already in says it: there is nothing left to say", () => {
    const id = open();
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    send(id, "SETTLE", imp);
    expect(canMarkPaid(st, file(id), imp)).toBe(false);
  });

  it("the seller's own step leads with confirming the payment while it waits, nothing uploaded (the owner, 1 November)", () => {
    const id = open();
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    const p = planOf("ningbo", id);
    expect(p.title).toMatch(/^Waiting for Gorizont Trade('s payment| to pay the advance)$/);
    expect(p.primary).toMatchObject({ kind: "payment", act: "arrived", label: "Confirm the payment arrived" });
    expect(canConfirmPayment(st, file(id), seller)).toBe(true);
  });

  it("it is the seller's cue, and holds nothing: the seller confirms what reached its account as it always did", () => {
    const id = open();
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    // the buyer's step: pay at its bank, and say so or send the transfer confirmation
    expect(planOf("gorizont", id).title).toMatch(/^Pay Ningbo Everbright Lighting against its proforma invoice$/);
    expect(planOf("gorizont", id).secondary).toMatchObject({ kind: "payment", act: "paid", label: "I have paid" });
    COMMANDS.markPaid(st, imp, id);
    // the buyer waits, and may still send its bank's transfer confirmation
    expect(planOf("gorizont", id).title).toMatch(/^Waiting for Ningbo Everbright Lighting to confirm your payment( arrived)?$/);
    expect(planOf("gorizont", id).secondary).toMatchObject({ kind: "submit" });
    expect(st.notices.some((n) => n.org === "ningbo" && /says it paid/.test(n.title.en))).toBe(true);
    // the seller is told, and asked to confirm; it is not yet asked for its shipping documents
    expect(planOf("ningbo", id).title).toBe("Confirm Gorizont Trade's payment reached you");
    expect(planOf("ningbo", id).body).toMatch(/says it paid on /);
    expect(asked(id, "ningbo")).not.toContain("INV");
    expect(canConfirmPayment(st, file(id), seller)).toBe(true);
    COMMANDS.confirmPayment(st, seller, id);
    expect(file(id).advanceReceived).toBeTruthy();
    // the transfer confirmation never came and is no longer asked for: the money arrived
    expect(file(id).checklist.some((i) => i.type === "SETTLE" && i.rule === "P-SETTLE")).toBe(false);
    expect(asked(id, "ningbo").length).toBeGreaterThan(0);
  });

  it("what the buyer says is the sale's: the forwarder and the broker see only that the seller still has to confirm", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" });
    COMMANDS.answerOrder(st, seller, id, true);
    send(id, "PROFORMA");
    COMMANDS.markPaid(st, imp, id);
    for (const org of ["severput", "tpartner"]) {
      const v = viewFor(st, org).shipments.find((x) => x.id === id)!;
      expect(v.advanceSent, `${org} sees what the buyer said`).toBeUndefined();
      expect(v.advancePending).toBe(true);
    }
  });
});

describe("the supplier's part, once the goods are released", () => {
  it("is done, never open 'in case more is asked' on a file that is closed (matrix run, fish, 17 December)", () => {
    const id = open({ payment: "open" });
    COMMANDS.answerOrder(st, seller, id, true);
    for (const i of file(id).checklist.filter((x) => x.owner === "ningbo"))
      FORM.submitDocument(st, seller, id, i.key, pdf(`${i.type}-${id}`), "link", { dates: { etd: "2026-10-02T06:00:00.000Z", eta: "2026-10-30T06:00:00.000Z" } }, { number: `${i.type}-1`, currency: "USD", total: 48_000 });
    // (its documents in, the goods not yet released: the file stays open for it, in case more is asked)
    expect(planOf("ningbo", id)).toMatchObject({ title: "Nothing needed from you right now", body: expect.stringMatching(/stays open/) });
    file(id).declaration = { ...file(id).declaration, state: "released" };
    const p = planOf("ningbo", id);
    expect(p.title).toBe("Your part on this file is done");
    expect(p.body ?? "").not.toMatch(/stays open/);
  });
});
