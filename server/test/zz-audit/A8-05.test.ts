import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { withinUnion } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// A8-05 (regression of QA CW-06, part): Armenian brandy by road reaches Russia only through Georgia (Verkhny Lars).
// Goods of the Union carried from one part of the Union's territory to another through a non-member state are placed
// under customs transit (ТК ЕАЭС ст. 142 п. 2 пп. 2, ст. 302 п. 3): a transit declaration, delivery to a customs office of
// destination. Sila opens the file as goods of the Union with no post and no transit declaration.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("A8-05: goods of the Union through Georgia", () => {
  it("Armenian brandy by road at Verkhny Lars comes under customs transit: the transit declaration is asked", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "land", country: "AM", post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Vladikavkaz",
      codes: ["2208201200"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15" }) as never) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    expect(withinUnion(s)).toBe(true);
    // the crossing it comes in at, and the transit declaration
    expect(s.post, "the post at the Union's border dropped").not.toBe("");
    expect(s.checklist.map((i) => i.type), "no transit declaration (ТК ЕАЭС ст. 302 п. 3)").toContain("ENTRYDECL");
  });
});
