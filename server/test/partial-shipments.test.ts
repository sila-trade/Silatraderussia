import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { goodsLines, runChecks, shippedInvoice } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { customsValue } from "@core/value";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// One invoice shipped in parts, each part on a file of its own (decided 26 October, docs/build/MVP-PLAN.md §5): the
// supplier marks the invoice a partial shipment, the part a file carries is what its own packing list lists at the
// invoice's prices, and the same invoice on the earlier parts' files is no reuse while the parts stay within it.

const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State, day = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const keyOf = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question)!.key;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const fans = { hs: "8414510000", desc: { en: "Table fans" }, unit: "PCE", origin: "CN" };
const open = () => {
  // each part's file opened a day after the last
  setEnv({ fabricate: false, now: () => Date.parse("2026-10-01T09:00:00.000Z") + day++ * 86_400_000 });
  const id = COMMANDS.createShipment(st, imp, withProducts({
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["8414510000"], share: true, broker: "tpartner", payment: "open", billKind: "swb",
  })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const send = (id: string, type: string, entered: Record<string, unknown>) => FORM.submitDocument(st, seller, id, keyOf(id, type), pdf(`${type}-${id}`), "link", undefined, entered);
// the whole order: 1,000 fans at USD 10, 2,000 kg
const invoice = (id: string, partial = true) => send(id, "INV", { number: "NB-INV-9", currency: "USD", incoterm: "CIF Saint Petersburg", total: 10000, grossKg: 2000, packages: 100, partial,
  lines: [{ ...fans, qty: 1000, unitPrice: 10, value: 10000, netKg: 1800, grossKg: 2000, packages: 100 }] });
// the part this file carries
const packing = (id: string, qty: number) => send(id, "PL", { number: `NB-PL-${id}`, packages: qty / 10, grossKg: qty * 2,
  lines: [{ ...fans, qty, unitPrice: 0, value: 0, netKg: qty * 1.8, grossKg: qty * 2, packages: qty / 10 }] });
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); day = 0; st = seed("2026-10-01T09:00:00.000Z"); });

describe("an invoice shipped in parts", () => {
  it("declares the part its packing list lists, at the invoice's prices, once that list is in", () => {
    const id = open();
    invoice(id);
    // the part isn't known yet: nothing is declared or valued on the whole order
    expect(shippedInvoice(st, file(id))).toBeUndefined();
    expect(check(id, "declared").state).toBe("pending");
    expect(customsValue(st, file(id)).invoice).toBeUndefined();
    packing(id, 400);
    expect(goodsLines(st, file(id)).map((l) => [l.qty, l.value, l.grossKg])).toEqual([[400, 4000, 800]]);
    expect(customsValue(st, file(id)).invoice?.amount).toBe(4000);
    expect(check(id, "declared").state).toBe("pass");
    // the invoice's weights are the whole order's: the packing list's are compared with the transport document's
    expect(check(id, "weights").detail.en).not.toMatch(/2,000/);
    expect(check(id, "math").state).toBe("pass");
    expect(check(id, "duplicate")).toMatchObject({ state: "pass" });
    expect(check(id, "duplicate").detail.en).toMatch(/^Invoice NB-INV-9 ships in partial shipments: this is the first; NB-PL-/);
  });

  it("takes the same invoice on the next part's file, and stops the parts at what it lists", () => {
    const a = open();
    invoice(a); packing(a, 400);
    const b = open();
    invoice(b); packing(b, 500);
    expect(check(b, "duplicate")).toMatchObject({ state: "pass" });
    expect(check(b, "duplicate").detail.en).toMatch(/^Invoice NB-INV-9 ships in partial shipments: this one and the one before it stay within its quantities/);
    expect(customsValue(st, file(b)).invoice?.amount).toBe(5000);
    // a third part of 200 makes 1,100 of the 1,000 fans: its packing list goes back
    const c = open();
    invoice(c); packing(c, 200);
    const dup = check(c, "duplicate");
    expect(dup.state).toBe("fail");
    expect(dup.detail.en).toBe("Table fans: 1,100 PCE in this partial shipment and the 2 before it; invoice NB-INV-9 lists 1,000");
    expect(dup.docs).toEqual([file(c).checklist.find((i) => i.type === "PL" && !i.part)!.doc]);
    // the earlier parts stand
    expect(check(b, "duplicate").state).toBe("pass");
  });

  it("still finds the invoice used twice where the later file doesn't ship it in parts", () => {
    const a = open();
    invoice(a); packing(a, 400);
    const b = open();
    invoice(b, false);
    const dup = check(b, "duplicate");
    expect(dup.state).toBe("fail");
    expect(dup.detail.en).toMatch(new RegExp(`invoice NB-INV-9 is also on file ${a}`, "i"));
  });
});
