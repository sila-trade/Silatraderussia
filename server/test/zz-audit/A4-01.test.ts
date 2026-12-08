// A4-01 (audit, 7 Dec 2026; rewritten after decision В-31): customs' review mark is internal to its own officers and is
// recorded while the file is at its desk and the goods are not released: before arrival, or after arrival and before
// release, saying which. After release (or on a cancelled file) the command refuses, as the button does; both read
// policy.ts canMarkReviewed. No party is told, and the importer, its broker and the agencies never read the mark.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { customsReview, hasArrived } from "@core/engine";
import { standsCard } from "@core/customs-card";
import { canMarkReviewed } from "@core/policy";
import { viewFor } from "@core/view";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });
const f = (id: string) => st.shipments.find((s) => s.id === id)!;
const told = (id: string) => st.notices.filter((n) => JSON.stringify(n).includes(id)).length;

describe("A4-01 customs' review mark: until release, said when, told to no one", () => {
  it("refuses the review once the goods are released, as its button does", () => {
    const id = "SF-26-0398";
    Object.assign(f(id).declaration, { state: "released" });
    expect(canMarkReviewed(st, officer, f(id))).toBe(false);
    expect(standsCard(st, f(id), officer).canReview).toBe(false);
    expect(() => COMMANDS.markReviewed(st, officer, id)).toThrow(expect.objectContaining({ code: "not_due" }));
    expect(f(id).customs.reviewed).toBeUndefined();
  });
  it("records it after arrival, before release, as such, and tells neither the importer nor its broker", () => {
    const id = "SF-26-0398", before = told(id);
    expect(hasArrived(f(id))).toBe(true);
    expect(standsCard(st, f(id), officer).canReview).toBe(true);
    COMMANDS.markReviewed(st, officer, id);
    expect(customsReview(f(id))).toMatchObject({ by: "p-vasiliev", late: true });
    expect(f(id).events.at(-1)).toMatchObject({ audience: "customs", action: { ru: "Проверено таможней после прибытия, до выпуска" } });
    expect(told(id)).toBe(before);
    // the mark is customs' own: the importer's and the broker's views carry neither it nor its step
    for (const org of [f(id).importer, f(id).broker!]) {
      const v = viewFor(st, org).shipments.find((x) => x.id === id)!;
      expect(v.customs.reviewed).toBeUndefined();
      expect(v.events.some((e) => e.audience === "customs")).toBe(false);
    }
    const v = viewFor(st, "fts").shipments.find((x) => x.id === id)!;
    expect(v.customs.reviewed).toBeDefined();
    expect(v.events.some((e) => e.audience === "customs")).toBe(true);
  });
  it("records it before arrival as one made before arrival", () => {
    const id = "SF-26-0416";
    expect(hasArrived(f(id))).toBe(false);
    COMMANDS.markReviewed(st, officer, id);
    expect(customsReview(f(id))?.late).toBeUndefined();
    expect(f(id).events.at(-1)).toMatchObject({ audience: "customs", action: { ru: "Проверено таможней до прибытия" } });
  });
});
