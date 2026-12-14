// FD repro (not part of any suite): by road with no forwarder on the file, the carriage's own papers (contract of
// carriage, vehicle's documents, power of attorney at a change of truck) are asked of the party that contracts the
// carriage under the terms of sale (Incoterms 2020 A4/B4): the buyer under EXW and FCA, the seller under CPT, CIP and D terms.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD road-owner-fca
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const road = (incoterm: string) => COMMANDS.createShipment(st, imp, { mode: "land", country: "TR", post: "lvovsky", exporter: "ningbo", currency: "USD",
  incoterm, codes: ["8414510000"], share: true, broker: "tpartner", payment: "open" } as NewShipment) as string;
const OWN = ["M-VEHDOC-TRANSIT", "M-HANDOVER-CHAIN", "M-HANDOVER-POA", "M-HANDOVER-VEHDOC"];

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the carriage's own papers, by who contracts the carriage", () => {
  for (const [incoterm, who] of [["EXW", "gorizont"], ["FCA", "gorizont"], ["CPT", "ningbo"], ["DAP", "ningbo"]] as const) {
    it(`FD: ${incoterm}, no forwarder: asked of ${who}`, () => {
      const id = road(incoterm);
      COMMANDS.setCarriage(st, imp, id, { handover: true });
      const owners = Object.fromEntries(file(id).checklist.filter((i) => OWN.includes(i.rule)).map((i) => [i.rule, i.owner]));
      // before the fix, FCA: every row asked of ningbo (the seller)
      expect(owners).toEqual(Object.fromEntries(OWN.map((r) => [r, who])));
    });
  }
});
