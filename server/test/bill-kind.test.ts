import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// By sea, the bill of lading is what the buyer and seller agreed in their contract: an eBL, paper or a sea waybill. The
// importer records it when it opens the file (nothing is assumed) and may change it until the bill is in. The line or
// forwarder issues an eBL in Sila; a paper bill or a sea waybill it uploads as it issued it (carriers.test.ts). Only an
// eBL needs the parties it passes through on Sila (register.test.ts).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const fwd = { org: "severput", person: "p-smirnov" };
const supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const bill = (id: string) => file(id).checklist.find((i) => i.type === "BL" || i.type === "EBL")!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "FOB",
  codes: ["1006302100"], share: false, broker: "tpartner", payment: "open", ...more,
}) as string;
// the forwarder drafts its house eBL, the supplier approves it
const drafted = (id: string) => {
  COMMANDS.startBl(st, fwd, id, "form");
  COMMANDS.saveBl(st, fwd, id, { number: "WAF-26-0042", booking: "BK-0042", vessel: "MSC Aurora", voyage: "AR241E", pol: "Mundra", onBoard: "2026-09-30T06:00:00.000Z", eta: "2026-10-20T06:00:00.000Z",
    goods: [{ desc: "1121 Basmati rice", packages: 1000, kind: "bags", grossKg: 25200, cbm: 34, hs: "100630" }], containers: [{ no: "TCLU1234568", seal: "SL0042" }] });
  COMMANDS.sendBlForCheck(st, fwd, id);
  COMMANDS.answerBl(st, supplier, id, true);
};
// the forwarder uploads its paper house bill as it issued it
const uploaded = (id: string) => FORM.submitDocument(st, fwd, id, bill(id).key, { name: "bl.pdf", size: 1000 }, "member",
  { dates: { etd: "2026-09-30T06:00:00.000Z", eta: "2026-10-20T06:00:00.000Z" } }, { number: "WAF-26-0042" });

describe("the bill of lading the buyer and seller agreed", () => {
  it("is recorded when the file opens, never assumed, and only by sea", () => {
    expect(file(open({ billKind: "paper" })).billKind).toBe("paper");
    expect(file(open()).billKind).toBeUndefined();
    expect(() => open({ mode: "air", billKind: "paper" })).toThrow(expect.objectContaining({ code: "not_by_sea" }));
  });

  it("a sea waybill is called what it is on the file", () => {
    expect(bill(open({ billKind: "swb" })).label.en).toBe("Sea waybill");
    expect(bill(open({ billKind: "paper" })).label.en).toBe("Bill of lading");
    expect(bill(open({ billKind: "ebl" })).label.en).toBe("Bill of lading");
  });

  it("the importer changes it until the bill is in; everyone on the file is told", () => {
    const id = open({ billKind: "paper" });
    COMMANDS.correctDetails(st, imp, id, { billKind: "swb" });
    expect(file(id).billKind).toBe("swb");
    expect(bill(id).label.en).toBe("Sea waybill");
    expect(file(id).events.some((e) => /Details corrected: transport document/.test(e.action.en))).toBe(true);
    COMMANDS.correctDetails(st, imp, id, { billKind: "paper" });
    uploaded(id);
    expect(() => COMMANDS.correctDetails(st, imp, id, { billKind: "swb" })).toThrow(expect.objectContaining({ code: "bill_in" }));
  });

  it("a paper bill's originals travel by courier unless the banks are paid through", () => {
    const id = open({ billKind: "paper" });
    uploaded(id);
    expect(file(id).originals).toEqual({ how: "courier" });
    const sw = open({ billKind: "swb" });
    uploaded(sw);
    expect(file(sw).originals).toBeUndefined();
  });

  it("with an eBL agreed, the draft is to order and issues as an eBL, not another form", () => {
    const id = open({ billKind: "ebl" });
    drafted(id);
    expect(file(id).bl!).toMatchObject({ kind: "ebl", toOrder: true });
    expect(() => COMMANDS.issueBl(st, fwd, id, "swb")).toThrow(expect.objectContaining({ code: "bill_kind_agreed" }));
    COMMANDS.issueBl(st, fwd, id, "ebl", true);
    expect(st.docs[bill(id).doc!].ebl).toMatchObject({ holder: "ningbo" });
    expect(file(id).originals).toBeUndefined();
    expect(() => COMMANDS.correctDetails(st, imp, id, { billKind: "paper" })).toThrow(expect.objectContaining({ code: "bill_in" }));
  });
});
