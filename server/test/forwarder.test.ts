import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Who names the forwarder follows who books the main transport: the importer under E and F terms (from the new
// shipment), the supplier under C and D terms (from its link, while the transport document is still its to send).

const AT = "2026-10-01T09:00:00.000Z";
const TRANSPORT = ["BL", "EBL", "HBL", "FBL", "SWB", "BIMCO", "AWB", "HAWB", "CMR", "TIR"];
let st: State;
const transportOf = (s: Shipment) => s.checklist.find((i) => TRANSPORT.includes(i.type))!;
const personAt = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;
/** a file of the seed's, as the supplier books its transport under the terms given, with no forwarder yet */
const fileUnder = (terms: string) => {
  const s = st.shipments.find((x) => !x.cancelled && x.checklist.some((i) => TRANSPORT.includes(i.type) && !i.doc))!;
  s.incoterm = terms; s.forwarder = undefined; s.agent = undefined;
  const it = transportOf(s); it.owner = s.exporter; it.state = "to_submit"; it.doc = undefined;
  return s;
};

describe("naming the forwarder", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

  it("under C and D terms the supplier names its forwarder, which gets its own request for the transport document", () => {
    const s = fileUnder("CIP Pogranichny road crossing");
    const sup = { org: s.exporter, person: personAt(s.exporter) };
    const imp = { org: s.importer, person: personAt(s.importer) };
    expect(() => COMMANDS.nameForwarder(st, imp, s.id, { name: "Najd Reefer Transport", email: "ops@najdreefer.example", country: "SA" })).toThrow(/supplier names its forwarder/);
    COMMANDS.nameForwarder(st, sup, s.id, { name: "Najd Reefer Transport", email: "ops@najdreefer.example", country: "SA" });
    const fwd = s.forwarder!;
    expect(st.orgs[fwd]).toMatchObject({ kind: "trading", profile: "forwarder", email: "ops@najdreefer.example" });
    expect(transportOf(s).owner).toBe(fwd);
    const req = st.requests.find((r) => r.shipment === s.id && r.to === fwd && r.state === "open")!;
    expect(req.keys).toContain(transportOf(s).key);
    expect(st.requests.filter((r) => r.shipment === s.id && r.to === s.exporter).every((r) => !r.keys.includes(transportOf(s).key))).toBe(true);
    // once named, it stays the supplier's forwarder
    expect(() => COMMANDS.nameForwarder(st, sup, s.id, { name: "Another", email: "x@another.example", country: "SA" })).toThrow(/supplier names its forwarder/);
  });

  it("under E and F terms it is the importer's to name, not the supplier's", () => {
    const s = fileUnder("FOB Ningbo");
    const sup = { org: s.exporter, person: personAt(s.exporter) };
    expect(() => COMMANDS.nameForwarder(st, sup, s.id, { name: "Ocean Link", email: "ops@oceanlink.example", country: "CN" })).toThrow(/supplier names its forwarder/);
  });

  it("not once the transport document is in", () => {
    const s = fileUnder("CFR Saint Petersburg");
    const sup = { org: s.exporter, person: personAt(s.exporter) };
    transportOf(s).state = "checked"; transportOf(s).doc = "D-X";
    expect(() => COMMANDS.nameForwarder(st, sup, s.id, { name: "Late Forwarder", email: "ops@late.example", country: "CN" })).toThrow(/supplier names its forwarder/);
  });
});
