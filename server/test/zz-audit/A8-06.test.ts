import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A8-06 (regression of QA CW-06, part): German laptops released for domestic consumption in Kazakhstan are goods of the
// Union (ТК ЕАЭС ст. 134: goods placed under release for domestic consumption acquire the status of goods of the Union)
// and move to Russia without a customs declaration or duty, on the заявление о ввозе. Sila has no way to say the goods
// were released in a member state: such a file asks a broker, a ДТ and the duty again. Rewritten on the owner's decision
// (В-46, 8 December): nobody is asked whether the goods were released; the country of dispatch, a member state outside a free
// zone, says it, and the ДТ of that country is a document the file asks (U-RELDECL).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("A8-06: foreign goods already released in another member state", () => {
  it("German laptops shipped from Kazakhstan ask no broker and no ДТ of ours: the заявление о ввозе and the ДТ of release instead", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country: "DE", from: "KZ", post: "moscow_rail", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
      codes: ["8471300000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15" }) as never) as string;
    const types = st.shipments.find((x) => x.id === id)!.checklist.map((i) => i.type);
    expect(types, "a broker's mandate asked for goods of the Union").not.toContain("MANDATE");
    expect(types, "no заявление о ввозе").toContain("TAXAPP");
    expect(types, "the ДТ of the country that released the goods isn't asked").toContain("RELDECL");
  });
});
