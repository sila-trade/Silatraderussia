import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testsOwed } from "@core/conformity";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// While the agencies have no desks on Sila, customs is the one government party on the file: it gets the documents the
// goods' own rules ask for (the tests and certificates an agency checks), and a short note of the tests an agency still
// makes in Kuwait that no document on the file answers (the owner, 2 November).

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

  it("is told of the tests still to come, and only where no document answers them", () => {
    const dates = st.shipments.find((x) => x.id === "SF-26-0389")!;
    expect(testsOwed(st, dates).map((x) => x.en).join(" ")).toMatch(/inspects the food on arrival|takes samples from this shipment/);
    // tiles whose KUCAS report is on the file: nothing owed for them
    const tiles = st.shipments.find((x) => x.id === "SF-26-0353")!;
    expect(testsOwed(st, tiles)).toEqual([]);
    // lamps without the report: the port inspection and the sample test
    const lamps = st.shipments.find((x) => x.id === "SF-26-0412")!;
    expect(lamps.checklist.find((i) => i.type === "KTIR")?.doc).toBeUndefined();
    expect(testsOwed(st, lamps).map((x) => x.en).join(" ")).toMatch(/no inspection report on the file|no lab test report on the file/);
  });

  it("a food authority's measure sampling every consignment of the goods: customs reads that this shipment is sampled and held (R20 on Test)", () => {
    const dates = st.shipments.find((x) => x.id === "SF-26-0389")!;
    expect(testsOwed(st, dates).map((x) => x.en).join(" ")).toMatch(/inspects the food on arrival/);
    const l = dates.lines[0];
    st.measures = [...(st.measures ?? []).filter((m) => !(m.org === "pafn" && l.hs.replace(/\D/g, "").startsWith(m.hs))), { id: "PM-R20", org: "pafn", ref: "PAFN-M-2026-048", hs: l.hs.replace(/\D/g, "").slice(0, 6), country: l.origin || dates.origin.country,
      product: { en: "Dates", ar: "تمور" }, action: "test", hazard: { en: "lead chromate", ar: "كرومات الرصاص" }, since: AT, by: "p-mariam" }];
    expect(testsOwed(st, dates).map((x) => x.en)).toContain("Public Authority for Food and Nutrition (PAFN) takes samples from this shipment and holds the food until the results");
  });
});
