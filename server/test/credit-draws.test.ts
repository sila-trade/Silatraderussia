import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM, saleIn } from "./form";
import { againstTerms, creditOf } from "@core/bank";
import { presentCard } from "@core/bank-card";
import { drawnElsewhere, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { creditsToDraw } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// One letter of credit over several shipments: a credit allows partial
// shipments unless it says otherwise (field 43P; UCP 600 Art. 31 a). A further shipment under a credit already on
// another of the importer's files, to the same supplier, opens with the importer's copy of that credit and no proforma
// of its own; the supplier is asked at once for what it ships and presents. Each file's invoice draws on the credit:
// the checks show what the others drew and what is left, within the credit and its tolerance (Art. 30 a).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const asked = (id: string) => st.requests.find((r) => r.shipment === id && r.to === "ningbo");
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb", ...more,
})) as string;
/** the first file: its credit issued by the importer's bank, on its link */
const first = (credit: Record<string, unknown> = {}) => {
  const id = open();
  saleIn(st, id);
  COMMANDS.shareWithBank(st, imp, id, "severny", [], [item(id, "LC").key]);
  const bank = file(id).bank!, desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
  FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc-1"), "link", undefined,
    { number: "ILC-26-9", currency: "USD", total: 30000, latestShipment: "2027-03-31", validUntil: "2027-04-30", ...credit });
  return id;
};
const invoice = (id: string, total: number, n: string) => FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf(n), "link", undefined, { number: n, currency: "USD", total });
const amountRow = (id: string) => againstTerms(st, file(id)).find((r) => r.label.en === "Amount")!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the importer's bank, on Sila)
const fresh = () => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; };
beforeEach(fresh);

describe("one letter of credit over several shipments", () => {
  it("a further shipment opens under the credit: no proforma of its own, the credit's copy in, the supplier asked at once", () => {
    const a = first();
    expect(creditsToDraw(st, "gorizont", "ningbo")).toEqual([{ file: a, ref: "ILC-26-9" }]);
    // another supplier's files can't draw on it
    expect(creditsToDraw(st, "gorizont", "everbright")).toEqual([]);
    const b = open({ credit: a });
    expect(file(b).drawnUnder).toEqual({ file: a, ref: "ILC-26-9" });
    expect(file(b).checklist.some((i) => i.type === "PROFORMA")).toBe(false);
    expect(creditOf(st, file(b))).toMatchObject({ ref: "ILC-26-9", amount: 30000, expiry: "2027-04-30", partials: true });
    expect(file(b).bank).toBe(file(a).bank);
    // asked once, for everything: its invoice among them, and never for a proforma
    expect(asked(b)?.keys).toContain(item(b, "INV").key);
    const told = st.notices.filter((n) => n.org === "ningbo" && n.body.en.includes(b));
    expect(told.some((n) => /proforma/i.test(n.title.en))).toBe(false);
    // the importer's bank sees the file; the broker doesn't see under which credit it is drawn
    expect(viewFor(st, file(b).bank!).shipments.some((x) => x.id === b)).toBe(true);
    expect(viewFor(st, "tpartner").shipments.find((x) => x.id === b)?.drawnUnder).toBeUndefined();
    // and works it from its own space on this file, as on the first
    expect(st.requests.some((r) => r.shipment === b && r.to === file(b).bank && !!r.token && r.state === "open")).toBe(true);
  });

  it("a further shipment financed by the bank: the bank is asked for this shipment's financing, and decides it here", () => {
    const a = first();
    const b = open({ credit: a, financing: "trust_receipt" } as Partial<NewShipment>);
    expect(file(b).financing).toMatchObject({ kind: "trust_receipt" });
    expect(file(b).events.some((e) => /asked .* for an import loan/.test(e.action.en))).toBe(true);
    const bank = file(b).bank!, desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
    COMMANDS.answerFinancing(st, desk, b, true, "QB-TR-B", "2027-05-01");
    expect(file(b).financing?.answer).toMatchObject({ granted: true, ref: "QB-TR-B" });
  });

  it("each invoice draws on the credit: the checks show what the other file drew and what is left", () => {
    const a = first();
    invoice(a, 20000, "INV-A");
    const b = open({ credit: a });
    expect(drawnElsewhere(st, file(b))).toEqual([{ file: a, amount: 20000 }]);
    invoice(b, 9000, "INV-B");
    expect(amountRow(b)).toMatchObject({ ok: true });
    expect(amountRow(b).detail.en).toBe(`Invoice USD 9,000; credit USD 30,000, USD 20,000 drawn on ${a}: USD 10,000 left`);
    expect(againstTerms(st, file(b)).find((r) => r.label.en === "Partial shipments")).toMatchObject({ ok: true });
    // and the first file sees the second's drawing the same way
    expect(amountRow(a).detail.en).toBe(`Invoice USD 20,000; credit USD 30,000, USD 9,000 drawn on ${b}: USD 21,000 left`);
    expect(runChecks(st, file(b)).find((c) => c.key === "credit")?.detail.en).toMatch(/^Invoice within the USD 10,000 the credit has left/);
  });

  it("an invoice over what the credit has left is flagged, within its tolerance", () => {
    const a = first({ tolerance: 10 });
    invoice(a, 20000, "INV-A");
    const b = open({ credit: a });
    // ("about" USD 30,000: up to USD 33,000 in all)
    invoice(b, 13500, "INV-B");
    expect(amountRow(b)).toMatchObject({ ok: false });
    expect(amountRow(b).detail.en).toMatch(/USD 20,000 drawn on .*: USD 13,000 left$/);
    expect(runChecks(st, file(b)).find((c) => c.key === "credit")?.detail.en).toMatch(/USD 20,000 of the credit's USD 30,000 \(±10%\) is drawn on .*, leaving USD 13,000: the credit can be amended, or the invoice corrected$/);
    // the supplier reads it on its documents for the bank as the invoice comes in, not once the last is in (by hand, 30 Nov)
    const calls = presentCard(st, file(b), "ningbo", supplier, AT)?.calls ?? [];
    expect(calls.find((c) => c.call.type === "INV")?.finding?.en).toBe(amountRow(b).detail.en);
  });

  it("a credit that doesn't allow partial shipments, or has expired, takes no further shipment", () => {
    const a = first({ partials: "not allowed" });
    expect(creditsToDraw(st, "gorizont", "ningbo")).toEqual([]);
    expect(() => open({ credit: a })).toThrow(expect.objectContaining({ code: "no_credit_to_draw" }));
    // the same credit put on a second file anyway: the check says it doesn't allow it
    const b = open();
    FORM.submitDocument(st, imp, b, item(b, "LC").key, pdf("lc-2"), "member", undefined, { number: "ILC-26-9", currency: "USD", total: 30000, partials: "not allowed" });
    expect(againstTerms(st, file(b)).find((r) => r.label.en === "Partial shipments")).toMatchObject({ ok: false, credit: true });
    // an expired credit isn't offered
    fresh();
    const c = first({ validUntil: "2026-09-30", latestShipment: "2026-09-15" });
    expect(creditsToDraw(st, "gorizont", "ningbo")).toEqual([]);
    expect(() => open({ credit: c })).toThrow(expect.objectContaining({ code: "no_credit_to_draw" }));
    // nor is one under another payment
    expect(() => open({ credit: c, payment: "open" })).toThrow(expect.objectContaining({ code: "no_credit_to_draw" }));
  });
});
