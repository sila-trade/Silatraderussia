import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { isActionable } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { submitBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { ChecklistItem, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// What the carrier gives with the goods comes once they have arrived: the delivery order, the temperature records of
// the journey, the master's report. The delivery order is issued against the transport document, so it follows it.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000, now = Date.parse(AT);
const FILE = "SF-26-0412";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const codes = (it: ChecklistItem) => { const s = file(); return submitBlockers(st, s, { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner)!.id }, it).map((b) => b.code); };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("what the carrier gives with the goods", () => {
  it("is held until the goods arrive: the delivery order, the temperature records, the master's report", () => {
    const s = file(), order = s.checklist.find((i) => i.type === "DO")!;
    s.eta = new Date(now + 10 * DAY).toISOString();
    expect(codes(order)).toContain("do_before_arrival");
    for (const type of ["TEMP", "MASTER"] as const) {
      const it = { ...order, type, key: type };
      expect(codes(it)).toContain("before_arrival");
      expect(isActionable(it, s, now)).toBe(false);
    }
    s.eta = new Date(now - DAY).toISOString();
    expect(codes({ ...order, type: "TEMP", key: "TEMP" })).not.toContain("before_arrival");
  });

  it("the delivery order follows the transport document it is issued against", () => {
    const s = file(), order = s.checklist.find((i) => i.type === "DO")!;
    const bill = s.checklist.find((i) => ["BL", "EBL", "SWB", "AWB"].includes(i.type))!;
    s.eta = new Date(now - DAY).toISOString();
    bill.state = "to_submit"; bill.doc = undefined;
    expect(codes(order)).toContain("no_transport_doc");
    expect(isActionable(order, s, now)).toBe(false);
    // a bill sent, even one Sila's checks sent back for correction, was issued: the order can follow it
    bill.state = "needs_correction"; bill.doc = "d-bill";
    expect(codes(order)).not.toContain("no_transport_doc");
  });
});
