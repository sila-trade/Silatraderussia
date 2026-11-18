import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { isOpen, preparable } from "@core/engine";
import { resetEnv } from "@core/env";
import { planFor } from "@core/plan";
import { approveBlockers, outOfOrder, prepareBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// By sea and air MicroClear takes a declaration only after arrival, against the delivery order the shipping agent issues
// then. The broker prepares it before: as soon as everything it is made from is in and checked. The licensed broker
// approves it, and it is filed, against the order.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const brokerActor = () => { const s = file(); return { org: s.broker!, person: Object.values(st.people).find((p) => p.org === s.broker && !p.left)!.id }; };
const planOf = (org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  // everything the declaration is made from is in and checked; the goods are still at sea
  const s = file();
  for (const i of s.checklist) if (i.type !== "DO") { i.state = "checked"; i.held = undefined; }
  s.checks = []; s.openElsewhere = undefined;
});

describe("the declaration before the goods arrive", () => {
  it("is prepared without the delivery order, and the licensed broker signs once the order is in", () => {
    const s = file();
    expect(isOpen(s.checklist.find((i) => i.type === "DO")!)).toBe(true);
    expect(preparable(s)).toBe(true);
    expect(prepareBlockers(st, s, brokerActor()).map((b) => b.code)).toEqual([]);
    const p = planOf(s.broker!);
    // (signing approves it too: the licensed broker signs once the delivery order is in)
    expect(p?.title).toBe("Approve the declaration once the delivery order arrives");
    expect(p?.tone).toBe("wait");
    expect(p?.body).toMatch(/requires the delivery order/);
  });

  it("is approved and filed against the delivery order: the approval waits for it, the order check finds nothing early", () => {
    COMMANDS.prepareDeclaration(st, brokerActor(), FILE);
    const s = file();
    expect(s.declaration.state).toBe("draft");
    expect(outOfOrder(st).filter((x) => x.shipment === FILE).map((x) => x.code)).not.toContain("prepared_without");
    expect(approveBlockers(st, s, brokerActor()).map((b) => b.code)).toContain("no_delivery_order");
    // the broker waits for the order, the declaration prepared
    const p = planOf(s.broker!);
    expect(p?.title).toBe("Waiting for the delivery order to approve the declaration");
    expect(p?.body).toMatch(/only after arrival, against the delivery order/);
    // the goods are in and the agent's order is due: the broker, who clears the goods, collects it at the agent's
    // counter (outside Sila), and the agent issues it into the file
    s.eta = new Date(Date.parse(AT) - 86_400_000).toISOString();
    const q = planOf(s.broker!);
    expect(q?.title).toMatch(/^Collect the delivery order from /);
    expect(q?.offline).toBe(true);
  });
});
