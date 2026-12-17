import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { FORM } from "../form";
import { withProducts } from "../products";

// A1-08. A consignee may change the station of destination within the country of destination while the goods are at its
// entry border station (СМГС ст. 25 § 1, 3: переадресовка); a sea consignment is diverted to another port the same way,
// through the carrier, which amends its bill. Sila refuses any change of the post once the transport document is in
// (actions.ts setCarriage: need(!shipped(s) …, "transport_in")), and a corrected note or bill doesn't lift it: the file
// keeps the post the goods no longer go to (its customs office, box 29/30 of the sheet, the post's notices), and the only
// way out is to cancel it and open another.

const AT = "2026-12-01T09:00:00.000Z";
let st: State;
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" }, broker = { org: "tpartner", person: "p-orlov" };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A1-08: the train re-forwarded at the border station", () => {
  it("the importer re-forwards the wagons from Zabaikalsk to a Moscow station once the СМГС note is in", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", currency: "USD", incoterm: "CPT Zabaikalsk", codes: ["9405420039"], share: true, broker: "tpartner", payment: "open" }) as never) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id); COMMANDS.acceptShipment(st, broker, id);
    const s = () => st.shipments.find((x) => x.id === id)!;
    FORM.submitDocument(st, seller, id, s().checklist.find((i) => i.type === "CIM")!.key, { name: "CIM.pdf", size: 1000 }, "link", { dates: { etd: "2026-11-20", eta: "2026-12-10" } } as never,
      { number: "SMGS-26-0047713", consignee: "gorizont", container: "TGHU1234567" } as never);
    expect(() => COMMANDS.setCarriage(st, imp, id, { post: "moscow_rail" } as never)).not.toThrow();
    expect(s().post).toBe("moscow_rail");
    expect(s().transit).toBe(true);
  });
});
