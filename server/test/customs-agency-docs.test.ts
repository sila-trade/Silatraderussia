import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { testsRequired } from "@core/conformity";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// While the agencies have no desks on Sila, customs is the one government party on the file: it gets the documents the
// goods' own rules ask for (the tests and certificates a body checks), and a short note of the control a body still
// makes at the border that no document on the file answers (the owner, 2 November).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("customs, while the agencies aren't on Sila", () => {
  it("sees every document the goods' own rules ask for, once it is on the file and sent", () => {
    const v = viewFor(st, CUSTOMS);
    let seen = 0;
    for (const s of st.shipments.filter((x) => x.customs.shared && !x.cancelled)) {
      const cv = v.shipments.find((x) => x.id === s.id);
      if (!cv) continue;
      for (const it of s.checklist.filter((i) => i.layer === "goods" && !!i.doc)) {
        const mine = cv.checklist.find((i) => i.key === it.key);
        expect(mine, `${s.id} ${it.type}`).toBeDefined();
        if (mine?.doc) seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  /** chilled beef from Brazil, opened by the importer with its broker */
  const beef = () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country: "BR", post: "spb", exporter: "ningbo", currency: "USD",
      incoterm: "CFR Saint Petersburg", codes: ["0201300004"], payment: "open", billKind: "paper", share: true, broker: "tpartner" })) as string;
    return st.shipments.find((x) => x.id === id)!;
  };

  it("is told of the control still to come, and only where no document answers it", () => {
    const owed = testsRequired(st, beef());
    expect(owed.map((x) => x.line.en).join(" ")).toMatch(/inspects the food on arrival/);
    // what a sample is tested for, each on the provision that sets its limit, and what the inspector checks
    expect(owed[0].goods.en).toBe("Meat and meat products");
    expect(owed[0].tests.map((t) => t.what.en).join(" ")).toMatch(/salmonella.*Toxic elements.*Veterinary drug residues/);
    expect(owed[0].tests.every((t) => t.cite?.[0]?.law === "tr-ts-034")).toBe(true);
    expect(owed[0].inspect.map((t) => t.en).join(" ")).toMatch(/veterinary certificate/);
    // tiles no body controls at the border, and lamps whose certificate of conformity customs checks itself: nothing owed
    expect(testsRequired(st, st.shipments.find((x) => x.id === "SF-26-0353")!)).toEqual([]);
    expect(testsRequired(st, st.shipments.find((x) => x.id === "SF-26-0412")!)).toEqual([]);
  });

  it("a measure sampling every consignment of the goods: customs reads that this shipment is sampled and held (R20 on Test)", () => {
    const s = beef(), l = s.lines[0];
    st.measures = [...(st.measures ?? []).filter((m) => !(m.org === "rsn" && l.hs.replace(/\D/g, "").startsWith(m.hs))), { id: "PM-R20", org: "rsn", ref: "RSN-M-2026-048", hs: l.hs.replace(/\D/g, "").slice(0, 6), country: s.origin.country,
      product: { en: "Beef", ru: "Говядина" }, action: "test", hazard: { en: "residues of veterinary drugs", ru: "остатки ветеринарных препаратов" }, since: AT, by: "p-belova" }];
    expect(testsRequired(st, s).map((x) => x.line.en)).toContain("Rosselkhoznadzor takes samples from this shipment and holds the food until the results");
  });
});
