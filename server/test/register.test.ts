import { describe, expect, it } from "vitest";
import { eblFile, eblParties } from "@core/bills";
import { mustRegister } from "@core/policy";
import type { Shipment, State } from "@core/types";

// Who registers from its link before it takes part (research/26 §6): every company an eBL on the file passes through,
// when the buyer and seller agreed on one. Every other party works from its link, or from an account if it chooses.

const file = (x: Partial<Shipment> = {}) => ({
  id: "SF-1", mode: "sea", payment: "open", billKind: "ebl", importer: "imp", exporter: "sup", broker: "brk", agent: "agt", docs: [],
  checklist: [{ key: "INV", type: "INV", owner: "sup" }, { key: "BL", type: "BL", owner: "fwd" }], ...x,
}) as unknown as Shipment;
const org = (member = false) => ({ member });
const st = (docs: State["docs"] = {}) => ({
  orgs: { imp: org(true), brk: org(true), sup: org(), fwd: org(), agt: org(), line: org(), ib: org(), sb: org() }, docs,
}) as unknown as Pick<State, "orgs" | "docs">;

describe("who registers to take part", () => {
  it("an eBL agreed: whoever issues the bill, the shipper it is issued to and the agent it is surrendered to", () => {
    expect(eblFile(st(), file())).toBe(true);
    expect(eblParties(file()).sort()).toEqual(["agt", "fwd", "sup"]);
    for (const o of ["sup", "fwd", "agt"]) expect(mustRegister(st(), file(), o)).toBe(true);
    // paid in advance makes no difference: the form agreed decides
    expect(mustRegister(st(), file({ payment: "advance" }), "sup")).toBe(true);
    // the importer and its broker are on Sila already
    expect(mustRegister(st(), file(), "imp")).toBe(false);
  });
  it("under a credit or a collection, the banks it passes through too", () => {
    for (const payment of ["lc", "cad"] as const) {
      const s = file({ payment, bank: "ib", sellerBank: "sb" });
      expect(eblParties(s).sort()).toEqual(["agt", "fwd", "ib", "sb", "sup"]);
    }
  });
  it("with no forwarder, the line the supplier names issues it; before then the supplier holds the bill item and issues nothing", () => {
    const own = file({ checklist: [{ key: "BL", type: "BL", owner: "sup" }] as never });
    expect(eblParties(own).sort()).toEqual(["agt", "sup"]);
    expect(eblParties(file({ checklist: [{ key: "BL", type: "BL", owner: "line" }] as never })).sort()).toEqual(["agt", "line", "sup"]);
  });
  it("a straight eBL is issued to its shipper too, which transfers it to the consignee: the shipper registers as well (R22b)", () => {
    expect(eblParties(file({ bl: { issuer: "line", shipper: "sup", toOrder: false } as never })).sort()).toEqual(["agt", "line", "sup"]);
    expect(mustRegister(st(), file({ bl: { issuer: "line", shipper: "sup", toOrder: false } as never }), "sup")).toBe(true);
  });
  it("paper, a sea waybill, no form recorded, or not by sea: nobody has to, whatever the payment; each works from its link", () => {
    for (const s of [file({ billKind: "paper" }), file({ billKind: "swb" }), file({ billKind: undefined }), file({ billKind: "paper", payment: "lc", bank: "ib", sellerBank: "sb" }), file({ mode: "air" }), file({ mode: "land" })]) {
      expect(eblFile(st(), s)).toBe(false);
      expect(mustRegister(st(), s, "sup")).toBe(false);
    }
  });
  it("a bill that came in another way settles it; an eBL on the file keeps it so", () => {
    const paper = file({ checklist: [{ key: "BL", type: "BL", owner: "fwd", doc: "D1" }] as never });
    expect(eblFile(st({ D1: { id: "D1", type: "BL" } } as never), paper)).toBe(false);
    expect(eblFile(st({ D1: { id: "D1", type: "EBL", ebl: { holder: "sup" } } } as never), paper)).toBe(true);
    expect(eblFile(st(), file({ bl: { issuer: "fwd", state: "issued", kind: "swb", toOrder: false } as never }))).toBe(false);
  });
  it("a company that registered acts from its link as from its account", () => {
    const s = st();
    (s.orgs as Record<string, { member: boolean }>).sup.member = true;
    expect(mustRegister(s, file(), "sup")).toBe(false);
  });
});
