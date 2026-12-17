import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { dueWords } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { canAcceptOrder, canDeclineOrder } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import type { Bi } from "../../web/src/lib/i18n";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What a party's screen says of a document's day and of the order, as stage 3 of the finish plan read it on screen
// (docs/build/FINDINGS.md 19, 21, 22): the proforma has no day of its own, documents due on different days each carry
// theirs, and an order whose goods have shipped is not put to the supplier to accept.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const BASE = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", share: true, broker: "tpartner", billKind: "paper" as const, codes: ["6907211000"] };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const day = (n: number) => new Date(now + n * DAY).toISOString().slice(0, 10);
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(v.shipments.find((s) => s.id === id)!, me, now, EN);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("the proforma's day (finding 19)", () => {
  it("is said nowhere: the seller issues it on accepting the order (the owner's decision A1)", () => {
    for (const pay of [{ payment: "open" }, { payment: "cad", collection: "dp" }, { payment: "cad", collection: "da" }, { payment: "advance" }, { payment: "lc" }] as const) {
      const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, ...pay, etd: day(10), eta: day(30) })) as string;
      COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
      COMMANDS.appointBroker(st, imp, "tpartner", true, id);
      expect(dueWords(item(id, "PROFORMA")), JSON.stringify(pay)).toBeUndefined();
      const p = planOf("gorizont", id);
      expect(`${p.title} ${p.body}`, JSON.stringify(pay)).not.toMatch(/before the goods ship/);
      // waiting on it alone: its name, and no day (after the supplier's acceptance of the order, which comes first: the
      // owner, 31 October)
      if (pay.payment === "open" || pay.payment === "advance") expect(p.body, JSON.stringify(pay)).toMatch(/^Once it accepts, it sends the proforma invoice\. /);
    }
  });

  it("every other document keeps its milestone in words", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, payment: "open", etd: day(10), eta: day(30) })) as string;
    expect(dueWords(item(id, "INV"))?.en).toBe("Before shipping");
  });
});

describe("a party waited on for documents due on different days (finding 21)", () => {
  it("names each day with its own documents", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, payment: "open", etd: day(10), eta: day(30) })) as string;
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, { name: "pi.pdf", size: 1000 }, "link", undefined, { number: "PI-1" });
    const bill = item(id, "BL");
    expect(bill.owner).toBe("ningbo");
    expect(bill.dueAt?.slice(0, 10)).not.toBe(item(id, "INV").dueAt?.slice(0, 10));
    const p = planOf("gorizont", id);
    expect(p.title).toMatch(/^Waiting for Ningbo Everbright Lighting('s documents| to send the commercial invoice and bill of lading)$/);
    // the invoice's day for the documents due with it, and the bill of lading's own
    // (no certificate of origin asked yet: the invoice stating the origin stands for it, ТК ЕАЭС ст. 29, Решение Совета
    // ЕЭК № 49 п. 23; the packing list with the invoice, графы 31, 35 и 38 ДТ, Решение КТС № 257)
    expect(p.body).toMatch(/^It still has to send the commercial invoice and packing list by [^,]+, and the bill of lading by /);
  });
});

describe("an order on a file opened after the goods shipped (finding 22)", () => {
  it("isn't put to the supplier to accept: the sale stands; it may still decline the file with its reason", () => {
    const late = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, payment: "open", etd: new Date(now - 10 * DAY).toISOString().slice(0, 10), eta: day(10) })) as string;
    expect(file(late).shippedAtOpening).toBe(true);
    expect(canAcceptOrder(file(late), supplier)).toBe(false);
    expect(canDeclineOrder(file(late), supplier)).toBe(true);
    expect(() => COMMANDS.answerOrder(st, supplier, late, true)).toThrow(expect.objectContaining({ code: "shipped" }));
    const usual = COMMANDS.createShipment(st, imp, withProducts({ ...BASE, payment: "open", etd: day(10), eta: day(30) })) as string;
    expect(canAcceptOrder(file(usual), supplier)).toBe(true);
  });
});
