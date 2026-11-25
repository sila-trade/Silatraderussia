import { describe, expect, it } from "vitest";
import { DOC } from "@core/catalog";
import { breaches, record, type Trace } from "@core/workflow/check";
import { EVENTS, holds, ORDERS } from "@core/workflow/flows";
import { configurations, levels, table } from "@core/workflow/table";
import { recorded } from "@core/workflow/trace";

// The workflow corpus (web/src/lib/sila/workflow) holds the order an import runs in, as the trade runs it: each order is
// written in events Sila records, cites the step of TRADE-FLOWS.md and the rule it comes from, and no configuration's
// orders go round in a circle. The chronology each configuration follows is docs/build/WORKFLOW-TABLE.md: it is rebuilt
// here, and a change to it fails until reviewed (vitest -u). Every walk of every configuration is checked against the
// orders in journeys.test.ts.

const TYPES = Object.keys(DOC);
const events = (ev: string) => ev.split("|");

describe("the orders", () => {
  it("are each written in events Sila records, and named in words", () => {
    for (const o of ORDERS) for (const ev of [o.does, ...o.after].flatMap(events)) {
      expect(recorded(ev, TYPES), `${o.id}: ${ev} isn't an event Sila records`).toBe(true);
      expect(EVENTS[ev], `${o.id}: ${ev} has no words`).toBeTruthy();
    }
  });

  it("each cite the step they come from, the rule behind them and why, under one name", () => {
    expect(new Set(ORDERS.map((o) => o.id)).size).toBe(ORDERS.length);
    for (const o of ORDERS) {
      expect(o.step, o.id).toMatch(/^(S|P)\d|^S\d/);
      expect(o.rule.length, o.id).toBeGreaterThan(5);
      expect(o.why.length, o.id).toBeGreaterThan(20);
      expect(o.after.length, o.id).toBeGreaterThan(0);
    }
  });

  it("never go round in a circle, under any configuration", () => {
    for (const x of configurations()) expect(() => levels(x.orders), `${x.pay}; ${x.carriage}; ${x.books}`).not.toThrow();
  });

  it("hold by what the file was opened with: a collection's orders only under a collection, a credit's under a credit", () => {
    const of = (id: string) => ORDERS.find((o) => o.id === id)!;
    expect(holds(of("collection-instruction"), { payment: "cad", collection: "dp" })).toBe(true);
    expect(holds(of("collection-instruction"), { payment: "lc" })).toBe(false);
    expect(holds(of("collection-release-da"), { payment: "cad", collection: "dp" })).toBe(false);
    expect(holds(of("credit-ship"), { payment: "lc" })).toBe(true);
    expect(holds(of("forwarder-after-deal"), { payment: "open", books: "seller" })).toBe(false);
    expect(holds(of("do-title"), { payment: "cad", mode: "sea", bill: "swb" })).toBe(false);
    expect(holds(of("do-title"), { payment: "lc", mode: "sea", bill: "paper" })).toBe(true);
  });

  it("catch a walk out of order, and pass one in order", () => {
    // the declaration approved before the importer's contract is in (ТК ЕАЭС ст. 108 п. 1 пп. 1); and approved while
    // the collecting bank still holds the originals, which is in order (made from the copies, ст. 80 п. 6)
    const t: Trace = new Map();
    record(t, new Set(["open", "in:PROFORMA"]), 1);
    record(t, new Set(["in:seller-docs", "told:ready", "in:MANDATE"]), 2);
    record(t, new Set(["decl:approved"]), 3);
    record(t, new Set(["in:CONTRACT"]), 4);
    const c = { payment: "cad" as const, collection: "dp" as const, mode: "sea" as const, bill: "paper" as const, books: "seller" as const };
    expect(breaches(t, c).map((b) => b.order.id)).toContain("approve-after-contract");
    const ok: Trace = new Map();
    record(ok, new Set(["open", "in:PROFORMA"]), 1);
    record(ok, new Set(["in:seller-docs", "told:ready", "in:MANDATE", "in:CONTRACT"]), 2);
    record(ok, new Set(["decl:approved"]), 3);
    record(ok, new Set(["bank:presented", "importer:honoured"]), 4);
    record(ok, new Set(["bank:released"]), 5);
    expect(breaches(ok, c).map((b) => b.order.id)).not.toContain("approve-after-contract");
  });

  it("match the reviewed chronology of every configuration", async () => {
    await expect(table()).toMatchFileSnapshot("../../docs/build/WORKFLOW-TABLE.md");
  });
});
