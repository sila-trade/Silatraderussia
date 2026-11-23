import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { advancePending, proformaPending } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A file opened once the goods had already left (docs/build/DEFECTS.md, gap 3): the importer comes to Sila mid-shipment.
// The deal was struck long ago and, paid in advance, paid: nothing waits for the proforma or the payment, and the
// supplier is asked for its shipping documents at once.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org).flatMap((r) => r.keys);
const open = (more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", ...more } as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a file opened after the goods left", () => {
  it("on open account: the supplier is asked for its shipping documents at once, not its proforma first", () => {
    const id = open({ etd: "2026-09-05", eta: "2026-09-29" });
    expect(file(id).shippedAtOpening).toBe(true);
    expect(proformaPending(file(id))).toBe(false);
    const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
    expect(asked(id, "ningbo")).toContain(inv);
  });

  it("paid in advance: nothing waits for the payment, made before the goods left; the supplier is asked for everything", () => {
    const id = open({ payment: "advance", etd: "2026-09-20" });
    expect(advancePending(file(id))).toBe(false);
    const inv = file(id).checklist.find((i) => i.type === "INV")!.key;
    expect(asked(id, "ningbo")).toContain(inv);
  });

  it("opened before the goods leave: the deal still comes first", () => {
    const id = open({ etd: "2026-10-10", eta: "2026-10-30" });
    expect(file(id).shippedAtOpening).toBeUndefined();
    expect(proformaPending(file(id))).toBe(true);
    expect(asked(id, "ningbo")).toEqual([file(id).checklist.find((i) => i.type === "PROFORMA")!.key]);
  });
});
