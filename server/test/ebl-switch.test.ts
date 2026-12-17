import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { billChoices } from "@core/catalog";
import { suggestKind } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// eBLs issued in Sila stay off in production until Sila's eBL rulebook is in force (EBL=off): no file asks for one, no
// line issues one, none comes in from another platform or a carrier's system, and a bill is on paper or a sea waybill.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const OPEN = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open" as const, share: false, broker: "tpartner" };
let st: State;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

describe("the eBL switch", () => {
  it("on (the default): a file asks for an eBL, and an open-account bill is suggested as one", () => {
    expect(billChoices().map((k) => k.k)).toEqual(["ebl", "paper", "swb"]);
    expect(suggestKind({ payment: "open" })).toBe("ebl");
    expect(() => COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, billKind: "ebl" }))).not.toThrow();
  });

  it("off: no file asks for an eBL, none is suggested or offered, and a file can't be changed to one", () => {
    setEnv({ ebl: false });
    expect(billChoices().map((k) => k.k)).toEqual(["paper", "swb"]);
    // a file that already asks for one keeps its form in the choices it is shown
    expect(billChoices("ebl").map((k) => k.k)).toContain("ebl");
    expect(suggestKind({ payment: "open" })).toBe("swb");
    expect(suggestKind({ payment: "lc", bank: "nbk" }, () => true)).toBe("paper");
    expect(() => COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, billKind: "ebl" }))).toThrow(expect.objectContaining({ code: "ebl_off" }));
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, billKind: "paper" })) as string;
    expect(() => COMMANDS.correctDetails(st, imp, id, { billKind: "ebl" })).toThrow(expect.objectContaining({ code: "ebl_off" }));
  });

  it("off: an eBL from another platform or a carrier's own system is not taken in", () => {
    setEnv({ ebl: false });
    const r = { td: "TD-1", number: "EBL-1", holder: "gorizont", shipper: "ningbo", carrier: "msc", platform: "WAVE", history: [] };
    expect(COMMANDS.receiveEbl(st, null, r as never)).toBeUndefined();
    expect(COMMANDS.eblIssuedByCarrier(st, null, "msc", r as never)).toBeUndefined();
  });
});
