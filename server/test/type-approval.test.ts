import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { OPERATOR } from "@core/gov";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// CITRA's type approval comes from the tariff (agency 28): the importer's, before the declaration. Nothing more is
// asked of the supplier for it, and a file opened while a supplier's declaration of conformity was asked loses it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org && r.state === "open").flatMap((r) => r.keys)
  .map((k) => file(id).checklist.find((i) => i.key === k)?.type);
const phones = () => {
  const id = COMMANDS.createShipment(st, imp, {
    mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "CPT Kuwait Airport",
    codes: ["851713000000"], share: true, broker: "mirqab", payment: "open",
  }) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: "mirqab", person: "p-khalid" }, id);
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("CITRA's type approval", () => {
  it("is the importer's, before the declaration; the supplier isn't asked for a declaration of conformity", () => {
    const id = phones();
    expect(item(id, "TYPE")).toMatchObject({ owner: "gulf", due: "before_declaration" });
    expect(item(id, "DOCONF")).toBeUndefined();
    expect(asked(id, "ningbo")).not.toContain("DOCONF");
  });

  it("a file opened while the declaration was asked loses it, unless it was sent", () => {
    const id = phones(), s = file(id);
    st.rules.push({ ...st.rules.find((r) => r.id === "G-SDS")!, id: "G-DOCONF", type: "DOCONF", active: true });
    s.checklist.push({ ...item(id, "INV")!, key: "k-doconf", rule: "G-DOCONF", type: "DOCONF", owner: "ningbo", addedBy: "rules", state: "to_submit", doc: undefined });
    const out = COMMANDS.publishRules(st, { org: OPERATOR, person: "" }) as { retired: string[] };
    expect(out.retired).toEqual(["G-DOCONF"]);
    expect(item(id, "DOCONF")).toBeUndefined();
    expect(item(id, "TYPE")).toBeTruthy();
  });
});
