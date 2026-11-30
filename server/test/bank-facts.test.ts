import { describe, expect, it } from "vitest";
import { collectionDueOf, creditCallsUsual, creditCurrency, heldBy, titleBankStep } from "@core/bank";
import { seed } from "@core/seed";
import type { BankSet, Doc, Org, Shipment, State } from "@core/types";

// The bank's facts the screens read and the core's other tests don't reach since the act table drew the leads (the
// coverage floor, release run of 30 November): one test each, of its outcomes.
const st0 = seed("2026-11-30T09:00:00Z");
const file = (over: Partial<Shipment>): Shipment => ({ ...st0.shipments[0], ...over });
const org = (id: string, kind: Org["kind"]): Org => ({ ...Object.values(st0.orgs).find((o) => o.kind === kind)!, id, short: { en: id, ru: id } });

describe("the bank's facts", () => {
  it("who holds an active eBL: the banks for the seller under a collection, the issuing bank until reimbursed under a credit honoured, else its holder", () => {
    const orgs = { bnk: org("bnk", "bank"), imp: org("imp", "trading"), exp: org("exp", "trading") };
    const cad = file({ id: "SF-X", payment: "cad", bank: "bnk", importer: "imp", exporter: "exp" });
    expect(heldBy({ orgs, bankSets: [] }, cad, "bnk").en).toBe("Held by bnk for exp");
    const lc = file({ id: "SF-X", payment: "lc", bank: "bnk", importer: "imp", exporter: "exp" });
    const honoured = [{ id: "S1", shipment: "SF-X", to: "bnk", acts: [{ kind: "complying" }] } as unknown as BankSet];
    expect(heldBy({ orgs, bankSets: honoured }, lc, "bnk").en).toBe("Held by bnk until imp reimburses it");
    const financed = { ...lc, financing: { kind: "trust_receipt", answer: { granted: true } } } as unknown as Shipment;
    expect(heldBy({ orgs, bankSets: honoured }, financed, "bnk").en).toBe("Held by bnk until it releases the documents to imp");
    // (not yet honoured, or held by a trader: its holder, plainly)
    expect(heldBy({ orgs, bankSets: [] }, lc, "bnk").en).toBe("Held by bnk");
    expect(heldBy({ orgs, bankSets: honoured }, lc, "imp").en).toBe("Held by imp");
  });

  it("what a collection asks: the bank's advice, else the draft's amount over the invoice's, the seller's new terms over both", () => {
    const docs = {
      inv: { id: "inv", type: "INV", total: 1000, currency: "USD" } as unknown as Doc,
      boe: { id: "boe", type: "BOE", total: 900, currency: "USD" } as unknown as Doc,
    };
    expect(collectionDueOf({ docs }, { docs: ["inv", "boe"], advice: { amount: 950, currency: "EUR" } as BankSet["advice"] })).toEqual({ amount: 950, currency: "EUR" });
    expect(collectionDueOf({ docs }, { docs: ["inv", "boe"] })).toEqual({ amount: 900, currency: "USD" });
    expect(collectionDueOf({ docs }, { docs: ["inv"] })).toEqual({ amount: 1000, currency: "USD" });
    expect(collectionDueOf({ docs }, { docs: ["inv"], amended: { amount: 800 } as BankSet["amended"] })).toEqual({ amount: 800, currency: "USD" });
    expect(collectionDueOf({ docs }, { docs: [] })).toBeUndefined();
  });

  it("the set presented to a bank, its latest, and the bank's decision on it so far, by the rules of its payment", () => {
    const orgs = { bnk: org("bnk", "bank"), imp: org("imp", "trading") };
    const sets = [
      { id: "old", shipment: "SF-X", to: "bnk", presentedAt: "2026-11-01", acts: [{ kind: "discrepant" }] },
      { id: "new", shipment: "SF-X", to: "bnk", presentedAt: "2026-11-05", acts: [{ kind: "discrepant" }, { kind: "complying" }] },
      { id: "gone", shipment: "SF-X", to: "bnk", presentedAt: "2026-11-09", declined: { at: "2026-11-09" } },
    ] as unknown as BankSet[];
    const lc = titleBankStep({ orgs, bankSets: sets }, file({ id: "SF-X", payment: "lc" }), "bnk");
    expect([lc.set?.id, lc.decided]).toEqual(["new", "complying"]);
    // (under a collection, presented to the buyer or unpaid: a credit's decisions are none of its)
    expect(titleBankStep({ orgs, bankSets: sets }, file({ id: "SF-X", payment: "cad" }), "bnk").decided).toBeUndefined();
    // (a trading company is no bank: nothing presented to it)
    expect(titleBankStep({ orgs, bankSets: sets }, file({ id: "SF-X", payment: "lc" }), "imp")).toEqual({ set: undefined, decided: undefined });
  });

  it("a credit's currency, and the documents its form offers: what it calls for, then the file's own a credit may call for", () => {
    const s = st0.shipments.find((x) => x.payment === "lc" && x.checklist.some((i) => i.type === "LC" && i.doc))!;
    const st = st0 as Pick<State, "docs">;
    expect(creditCurrency(st, s)).toBe(st0.docs[s.checklist.find((i) => i.type === "LC")!.doc!].currency ?? s.currency);
    expect(creditCurrency(st, { ...s, payment: "open" })).toBe(s.currency);
    const usual = creditCallsUsual(st, s);
    expect(new Set(usual).size).toBe(usual.length);
    expect(usual).toEqual(expect.arrayContaining(s.checklist.map((i) => i.type).filter((t) => ["INV", "PL", "INSCERT"].includes(t))));
    expect(usual).not.toContain("LC");
  });
});
