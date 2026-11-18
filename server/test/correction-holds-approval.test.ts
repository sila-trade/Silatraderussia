import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { approveBlockers, refusals } from "@core/procedure";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A document the declaration is made from that a person sent back for correction holds the broker's approval until the
// corrected one is in: the value and the goods declared come from it (WTO Valuation Agreement Art. 1). One a check sent
// back for a difference that isn't a plain error only flags: the broker may approve without it (engine.ts holdsApproval).
// The walks reach this only on some openings, so it is held here on its own.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((x) => x.id === id)!;
const actorOf = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const invoice = (s: Shipment) => s.checklist.find((i) => i.type === "INV")!;
const codes = (s: Shipment) => approveBlockers(st, s, actorOf(s.broker!)).map((b) => b.code);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a document out for correction, at the broker's approval", () => {
  // the air shipment of spices: its declaration prepared, the supplier's invoice in and checked
  const ID = "SF-26-0398";

  it("holds the approval when a person sent it back, named once and not again as missing", () => {
    const s = file(ID);
    expect(s.declaration.state).toBe("draft");
    expect(invoice(s).state).toBe("checked");
    COMMANDS.returnItem(st, actorOf(s.broker!), ID, invoice(s).key, { en: "The unit price of line 2 is wrong", ar: "سعر الوحدة في البند 2 غير صحيح" });
    const f = file(ID);
    expect(invoice(f).state).toBe("needs_correction");
    const held = refusals(approveBlockers(st, f, actorOf(f.broker!)));
    expect(held.filter((b) => b.code === "correction_open")).toHaveLength(1);
    expect(held.find((b) => b.code === "correction_open")!.reason.en).toMatch(/commercial invoice is back with .+ for correction\. Approve the declaration once the corrected one is in/i);
    expect(codes(f)).not.toContain("missing");
  });

  it("only flags when a check sent it back for a difference", () => {
    const f = file(ID);
    const it_ = invoice(f);
    it_.state = "needs_correction";
    it_.reason = { en: "The weights differ from the packing list", ar: "الأوزان تختلف عن قائمة التعبئة" };
    expect(it_.returnedBy).toBeUndefined();
    const all = approveBlockers(st, f, actorOf(f.broker!));
    expect(all.map((b) => b.code)).not.toContain("correction_open");
    expect(all.find((b) => b.code === "flagged")?.reason.en).toMatch(/The weights differ from the packing list\. Sila asked .+ for a corrected commercial invoice/);
    expect(refusals(all).some((b) => b.code === "flagged")).toBe(false);
  });
});
