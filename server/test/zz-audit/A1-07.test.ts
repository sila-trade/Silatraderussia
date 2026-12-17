import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { stepDetail } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A1-07. By air the file asks no delivery order (catalog.ts M-DO: sea only), the goods being delivered to the consignee
// the air waybill names on payment of the charges due (Montreal Convention 1999 art. 13 п. 1) and handed out by the
// airport's temporary storage warehouse once customs released them. "How this import goes" tells an air file's parties
// the opposite: "the airline's cargo agent issues the delivery order" (process.ts STEP.arrival.detailBy.air,
// STEP.declaration.detailBy.air), and flows.ts orders the "in:DO" act after arrival for "sea" and "air" on the Merchant
// Shipping Code (КТМ РФ ст. 147), which governs carriage by sea.

const AT = "2026-12-01T09:00:00.000Z";
let st: State;
const IMP = { org: "gorizont", person: "p-sokolova" };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A1-07: the delivery order by air", () => {
  it("what the guide says of the delivery order matches what the file asks", () => {
    const id = COMMANDS.createShipment(st, IMP, withProducts({ mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow", payment: "open", share: true, codes: ["9405420039"] })) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    const asksOrder = s.checklist.some((i) => i.type === "DO");
    expect(asksOrder).toBe(false);
    const said = `${stepDetail(s, "arrival" as never).ru} ${stepDetail(s, "declaration" as never).ru}`;
    expect(/деливери|распоряжению грузового агента/i.test(said)).toBe(asksOrder);
  });
});
