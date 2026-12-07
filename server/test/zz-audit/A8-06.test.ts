import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// A8-06 (regression of QA CW-06, part): German laptops released for domestic consumption in Kazakhstan are goods of the
// Union (ТК ЕАЭС ст. 134: goods placed under release for domestic consumption acquire the status of goods of the Union)
// and move to Russia without a customs declaration or duty, on the заявление о ввозе. Sila has no way to say the goods
// were released in a member state: such a file asks a broker, a ДТ and the duty again. (The field name below is the
// proof's suggestion; the fix names it.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("A8-06: foreign goods already released in another member state", () => {
  it("German laptops released in Kazakhstan (its ДТ given) ask no broker and no ДТ: the заявление о ввозе instead", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "rail", country: "DE", from: "KZ", post: "moscow_rail", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
      codes: ["8471300000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15",
      releasedIn: { country: "KZ", declaration: "50508010/011026/0012345" } } as never) as string;
    const types = st.shipments.find((x) => x.id === id)!.checklist.map((i) => i.type);
    expect(types, "a broker's mandate asked for goods of the Union").not.toContain("MANDATE");
    expect(types, "no заявление о ввозе").toContain("TAXAPP");
  });
});
