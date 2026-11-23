import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { OPERATOR } from "@core/gov";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 77 (fix F11): a rule a release turned off, because it stopped carrying it, came back with a later release
// still off: whether a rule is on stays Sila admin's to say, and the release didn't know who had turned it off. On
// hosted, G-AGENCY (the approval of each body a tariff line names, before the goods ship) was retired on 13 October and
// carried again from 27 October, still off: a weapon or radio-electronic equipment was asked no approval (Rosgvardia's
// permit, Roskomnadzor's document). Sila admin's off is now recorded on the rule; a release's comes back with the release.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sila = { org: OPERATOR, person: "p-tarasov" };
let st: State;
const rule = (id: string) => st.rules.find((r) => r.id === id)!;
// LED lamps, whose certificate of conformity the importer brings (ТР ТС 004/2011, 020/2011)
const drones = () => COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
  codes: ["9405420039"], share: true, payment: "open", etd: "2026-10-20", eta: "2026-11-10" } as NewShipment) as string;
const asked = (id: string) => st.shipments.find((s) => s.id === id)!.checklist.some((i) => i.type === "COC");

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a release and the rules Sila admin turned off", () => {
  it("brings back on a rule an earlier release turned off, and the files running take it", () => {
    rule("G-COC").active = false;
    const id = drones();
    expect(asked(id)).toBe(false);
    expect(COMMANDS.publishRules(st, sila)).toMatchObject({ back: ["G-COC"] });
    expect(rule("G-COC").active).toBe(true);
    expect(asked(id)).toBe(true);
    expect(asked(drones())).toBe(true);
  });
  it("leaves off a rule Sila admin turned off, until it turns it on again", () => {
    COMMANDS.toggleRule(st, sila, "G-COC");
    expect(rule("G-COC")).toMatchObject({ active: false, offByAdmin: true });
    expect(COMMANDS.publishRules(st, sila)).toMatchObject({ back: [] });
    expect(rule("G-COC").active).toBe(false);
    expect(asked(drones())).toBe(false);
    COMMANDS.toggleRule(st, sila, "G-COC");
    expect(rule("G-COC").active).toBe(true);
    expect(rule("G-COC").offByAdmin).toBeUndefined();
  });
});
