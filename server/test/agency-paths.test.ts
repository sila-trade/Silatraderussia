import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { agencyLive, agencyPlans, bookingKind, deciders, deskTab, lineRisk, needsBooking, planMeaning, refusals, suggestPath } from "@core/agency";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import type { Measure, Org, State } from "@core/types";

// The plans Россельхознадзор's rules suggest on a file, each as its law sets it (desk.ts: Решение КТС № 317 and its
// Regulation, Решение КТС № 318), and the body's own part on the file (the files it still acts on): a measure on the
// goods, enhanced laboratory control on a supplier it refused before, live animals to quarantine, samples of
// germplasm, inspection at the border post otherwise. The body decides in its own system; these are the suggestions its
// officer starts from.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((x) => x.id === id)!;
const rsn = () => st.orgs.rsn as Org, rpn = () => st.orgs.rpn as Org;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

describe("Rosselkhoznadzor: the plan for the goods", () => {
  const SPICES = "SF-26-0398";

  it("by default its risk management system sets the control; inspection at the border post, samples where it finds cause", () => {
    const s = file(SPICES);
    // (no measure on the goods, and nothing of the supplier's refused before: the seed's refusal taken off)
    st.measures = [];
    st.orgs[s.exporter].refused = [];
    expect(lineRisk(st, s, s.lines[0], rsn()).risk).toBe("unset");
    expect(suggestPath(st, s, rsn())).toMatchObject({ path: "inspection", alt: "sample", set: false });
  });

  it("a supplier it refused before: enhanced laboratory control, every consignment sampled, the latest refusal named", () => {
    const s = file(SPICES);
    st.measures = [];
    const refused = (at: string, ref: string) => ({ org: "rsn", at, ref, outcome: "reexport" as const, goods: { en: "Spices", ru: "Пряности" } });
    st.orgs[s.exporter].refused = [refused("2026-06-01T09:00:00.000Z", "R-1"), refused("2026-08-01T09:00:00.000Z", "R-2"), { ...refused("2026-09-01T09:00:00.000Z", "R-3"), org: "rpn" }];
    expect(refusals(st, s.exporter, "rsn").map((r) => r.ref)).toEqual(["R-2", "R-1"]);
    expect(lineRisk(st, s, s.lines[0], rsn())).toMatchObject({ risk: "high", reason: { en: expect.stringMatching(/2 shipments from .* refused, the last on/) } });
    const p = suggestPath(st, s, rsn())!;
    expect(p).toMatchObject({ path: "sample", set: true });
    expect(p.basis.ru).toMatch(/№ 317/);
  });

  it("a measure on the goods decides the plan: a ban has them taken out, a test samples every consignment", () => {
    const s = file(SPICES);
    const m: Measure = { id: "M-1", org: "rsn", ref: "RSN-M-26-001", hs: "0910", product: { en: "Turmeric", ru: "Куркума" }, action: "ban", hazard: { en: "Quarantine pest", ru: "Карантинный объект" }, since: AT, by: "p-belova" };
    st.measures = [m];
    expect(suggestPath(st, s, rsn())).toMatchObject({ set: true, why: { en: expect.stringMatching(/^RSN-M-26-001: /) }, required: { en: expect.stringMatching(/taken out by their owner/) } });
    st.measures = [{ ...m, action: "test" }];
    expect(suggestPath(st, s, rsn())).toMatchObject({ path: "sample", set: true, why: { en: expect.stringMatching(/^RSN-M-26-001: /) } });
  });

  it("what each plan means for the importer and its broker", () => {
    expect(planMeaning(rsn(), "sample").en).toMatch(/^Samples go to the lab/);
    expect(planMeaning(rsn(), "inspection").en).toMatch(/inspected at the point of entry/);
    expect(planMeaning(rsn(), "quarantine").en).toMatch(/quarantine/);
  });

  it("what each plan books: samples a sampling, the others an inspection; documents alone, a booking only where the body books one", () => {
    expect(["sample", "inspection", "quarantine"].map((p) => bookingKind(p as never))).toEqual(["sample", "inspection", "inspection"]);
    expect(needsBooking(rsn(), "sample")).toBe(true);
    expect(needsBooking(rsn(), "documents")).toBe(true);
    // (a body with no desk of its own: as the default, it books)
    expect(needsBooking({ id: "x" } as Org, "documents")).toBe(true);
  });
});

describe("the body's part on a file", () => {
  it("acts on it until it decides on the goods", () => {
    const s = file("SF-26-0398");
    expect(agencyLive(s, rsn())).toBe(true);
    s.agencies = { rsn: { views: [], outcome: { kind: "quarantine", ref: "RSN-1", by: "p-belova", at: AT } } };
    expect(agencyLive(s, rsn())).toBe(true);
    s.agencies = { rsn: { views: [], outcome: { kind: "released", ref: "RSN-2", by: "p-belova", at: AT } } };
    expect(agencyLive(s, rsn())).toBe(false);
  });

  it("sits on the desk by what is left: a body that plans waits for its plan, any other only for its check", () => {
    const s = file("SF-26-0398");
    // Роспотребнадзор, on Sila without a desk of its own: it checks the documents and decides in its own system
    expect([agencyPlans(rsn()), agencyPlans(rpn())]).toEqual([true, false]);
    s.agencies = {};
    expect([deskTab(s, rsn()), deskTab(s, rpn())]).toEqual(["todo", "todo"]);
    const sides: NonNullable<typeof s.agencies> = { rsn: { views: [], checked: { by: "p-x", at: AT } }, rpn: { views: [], checked: { by: "p-y", at: AT } } };
    s.agencies = sides;
    // checked: Rosselkhoznadzor still plans the arrival; Rospotrebnadzor has nothing more before the goods come
    expect([deskTab(s, rsn()), deskTab(s, rpn())]).toEqual(["todo", "planned"]);
    sides.rsn.plan = { path: "inspection", by: "p-x", at: AT };
    expect(deskTab(s, rsn())).toBe("planned");
    sides.rpn.outcome = { kind: "released", ref: "RPN-1", by: "p-y", at: AT };
    expect(deskTab(s, rpn())).toBe("finished");
  });
});

describe("the importer's file once its declaration is approved", () => {
  const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
  const importerPlan = (id: string) => {
    const org = file(id).importer, v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
    const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(v.shipments.find((x) => x.id === id)!, me, Date.parse(AT), words as never);
  };

  it("leaves the goods to the body until it records its decision from its own system; the steps to the goods free to sell follow", () => {
    const s = file("SF-26-0398");
    const agency = deciders(st, s).find((d) => d.org)!.org!;
    s.declaration = { ...s.declaration, state: "approved", approvedAt: AT };
    // (its own step once approved: marking its goods released, the owner, 6 November)
    const before = importerPlan(s.id);
    expect(before).toMatchObject({ tone: "do", title: "Mark the goods released once customs releases them" });
    expect(before.body).not.toMatch(/Nothing more is needed/);
    // a re-test keeps the goods held: still the body's
    s.agencies = { ...s.agencies, [agency.id]: { ...s.agencies?.[agency.id], outcome: { kind: "retest", ref: "LAB-1", by: "p-x", at: AT } } } as never;
    expect(importerPlan(s.id).body).toMatch(/The goods stay held until the results\.$/);
    (s.agencies as Record<string, { outcome?: unknown }>)[agency.id].outcome = { kind: "released", ref: "LAB-2", by: "p-x", at: AT };
    // (after the filing the importer records the duty, the release and the goods received: ending.ts)
    expect(importerPlan(s.id).body).toMatch(/decided: import allowed \(LAB-2\)\.$/);
  });
});
