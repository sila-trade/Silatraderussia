import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { OPERATOR } from "@core/gov";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A wheeled vehicle's type approval (ОТТС), or its design's safety certificate (СБКТС), under ТР ТС 018/2011: the
// importer's, before the declaration. Nothing more is asked of the supplier for it, and a file opened while a rule a
// release retired was asked loses it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org && r.state === "open").flatMap((r) => r.keys)
  .map((k) => file(id).checklist.find((i) => i.key === k)?.type);
const cars = () => {
  const id = COMMANDS.createShipment(st, imp, {
    mode: "sea", country: "DE", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", billKind: "paper",
    codes: ["8703231981"], share: true, broker: "mirqab", payment: "open",
  }) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-khalid" }, id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a vehicle's type approval", () => {
  it("is the importer's, before the declaration; the supplier isn't asked for it", () => {
    const id = cars();
    expect(item(id, "TYPE")).toMatchObject({ owner: "gulf", due: "before_declaration" });
    expect(asked(id, "ningbo")).not.toContain("TYPE");
  });

  it("a file opened while a rule a release retired was asked loses it, unless it was sent", () => {
    const id = cars(), s = file(id);
    st.rules.push({ ...st.rules.find((r) => r.id === "G-COC")!, id: "G-KTIR", type: "KTIR", active: true });
    s.checklist.push({ ...item(id, "INV")!, key: "k-ktir", rule: "G-KTIR", type: "KTIR", owner: "ningbo", addedBy: "rules", state: "to_submit", doc: undefined });
    const out = COMMANDS.publishRules(st, { org: OPERATOR, person: "" }) as { retired: string[] };
    expect(out.retired).toEqual(["G-KTIR"]);
    expect(item(id, "KTIR")).toBeUndefined();
    expect(item(id, "TYPE")).toBeTruthy();
  });
});
