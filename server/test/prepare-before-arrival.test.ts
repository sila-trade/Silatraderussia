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

// By sea and air the customs system takes a declaration only after arrival, against the delivery order the shipping agent issues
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

describe("the declaration before the goods arrive (preliminary declaration, ТК ЕАЭС ст. 114)", () => {
  it("is prepared without the delivery order, and the licensed broker signs it as soon as it is", () => {
    const s = file();
    expect(isOpen(s.checklist.find((i) => i.type === "DO")!)).toBe(true);
    expect(preparable(s)).toBe(true);
    expect(prepareBlockers(st, s, brokerActor()).map((b) => b.code)).toEqual([]);
    // (signing approves it too: nothing waits for the line's order or the arrival)
    expect(planOf(s.broker!)?.title).toBe("Approve and sign the declaration");
  });

  it("is approved and filed without the delivery order; the order collects the goods once they have arrived", () => {
    COMMANDS.prepareDeclaration(st, brokerActor(), FILE);
    const s = file();
    expect(s.declaration.state).toBe("draft");
    expect(outOfOrder(st).filter((x) => x.shipment === FILE).map((x) => x.code)).not.toContain("prepared_without");
    expect(approveBlockers(st, s, brokerActor()).map((b) => b.code)).not.toContain("no_delivery_order");
    expect(approveBlockers(st, s, brokerActor()).map((b) => b.code)).not.toContain("not_arrived");
    COMMANDS.approveDeclaration(st, brokerActor(), FILE);
    expect(file().declaration.state).toBe("approved");
    expect(planOf(file().broker!)?.title).toMatch(/^File the (customs )?declaration in the customs system/);
    COMMANDS.recordFiled(st, brokerActor(), FILE, "10216170/011026/0012345");
    // the goods are in and the agent's order is due: the broker, who clears the goods, collects it at the agent's
    // counter (outside Sila), and the agent issues it into the file
    file().eta = new Date(Date.parse(AT) - 86_400_000).toISOString();
    const q = planOf(file().broker!);
    expect(q?.title).toMatch(/^Collect the delivery order from /);
    expect(q?.offline).toBe(true);
  });
});

