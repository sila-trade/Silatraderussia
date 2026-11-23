import { beforeEach, describe, expect, it } from "vitest";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { creditOnly, uncertifiedInvoices } from "@core/engine";
import { CUSTOMS } from "@core/gov";
import type { State } from "@core/types";
import { brokerUses, needsDoc, usersOf, viewFor } from "@core/view";

// A document the letter of credit calls for, and customs as well: one row on the file serves both (repack and reorigin
// add no second), so the broker and customs take it as any document they use. What only the credit calls for stays
// the sale's and its banks'. Hosted run M1 (12 November): the credit came before the invoice, so its packing list row
// was the only one; the invoice gave no packages or weights, yet the broker's checklist left the packing list out,
// while the importer's "Send documents" sent the certificate of origin only the credit asked for to customs.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type && !i.question)!;
beforeEach(() => {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false }); setEnv({ now: () => Date.parse(AT) + 86_400_000 });
  // the credit's packing list row came first, as when the credit is issued before the invoice
  Object.assign(itemOf("PL"), { addedBy: "credit", key: "credit-PL", rule: undefined });
});

describe("what the credit and customs both call for", () => {
  it("a packing list the invoice doesn't stand in for is the broker's and customs', though the credit's row asks it", () => {
    // the invoice gives no shipping marks: it doesn't stand in for the packing list (графы 31, 35 и 38 ДТ, Решение КТС
    // № 257)
    expect(st.docs[itemOf("INV").doc!].marks).toBeFalsy();
    expect(creditOnly(st, file(), "PL")).toBe(false);
    expect(brokerUses(st, file(), "PL")).toBe(true);
    expect(needsDoc(st, file(), CUSTOMS, itemOf("PL").doc!)).toBe(true);
    const broker = file().broker!;
    expect(viewFor(st, broker).shipments.find((x) => x.id === FILE)!.checklist.some((i) => i.type === "PL")).toBe(true);
  });

  it("a certificate of origin only the credit calls for goes to the bank alone, not to customs or the broker", () => {
    // the invoice certifies the origin: customs needs no certificate (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23)
    expect(uncertifiedInvoices(st, file())).toHaveLength(0);
    expect(itemOf("COO").addedBy).toBe("credit");
    expect(creditOnly(st, file(), "COO")).toBe(true);
    expect(needsDoc(st, file(), CUSTOMS, itemOf("COO").doc!)).toBe(false);
    const broker = file().broker!;
    expect(usersOf(st, file(), "COO")).not.toContain(broker);
    expect(needsDoc(st, file(), broker, itemOf("COO").doc!)).toBe(false);
    expect(viewFor(st, broker).shipments.find((x) => x.id === FILE)!.checklist.some((i) => i.type === "COO")).toBe(false);
  });
});
