import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { agencyChecks, agencyLive, agencyPlans, deciders, deskTab, lineRisk, planMeaning, refusals, releaseOf, sidesFor, suggestPath } from "@core/agency";
import { resetEnv, setEnv } from "@core/env";
import { numbersOf } from "@core/law";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import type { ChecklistItem, Line, Measure, Org, State } from "@core/types";

// The paths the agencies' rules suggest on a file, each as its regulation sets it, and the agency's own part on the file
// (its approval issued, the files it still acts on): PAFN by Resolution 6/2023 (the food's risk class, a measure on the
// product, the grounds to seize), PAI by its conformity scheme (the G-mark for List 2 goods, the KUCAS inspection report).
// Each agency decides in its own system; these are the suggestions its officer starts from.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((x) => x.id === id)!;
const pafn = () => st.orgs.pafn as Org, pai = () => st.orgs.pai as Org;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

describe("PAFN: the food's risk (Resolution 6/2023 Art. 1, 6)", () => {
  const SPICES = "SF-26-0398";
  const line = (hs: string, desc: string) => ({ ...file(SPICES).lines[0], hs, desc: { en: desc, ar: desc } }) as Line;
  const KINDS: [string, string, string][] = [
    ["040120000000", "Pasteurised milk", "medium"], ["020714000000", "Frozen chicken cuts", "high"], ["100630000000", "Rice", "low"],
    ["070200000000", "Tomatoes", "medium"], ["180632000000", "Chocolate", "medium"], ["150910000000", "Olive oil", "low"],
    ["170490000000", "Sweets", "low"], ["220210000000", "Soft drink", "low"], ["210690000000", "Food preparation", "unset"],
  ];

  it("high on a first import whatever the food; once imported before, by its kind", () => {
    const s = file(SPICES);
    expect(lineRisk(st, s, line("100630000000", "Rice"), pafn())).toMatchObject({ risk: "high", reason: { en: expect.stringMatching(/^first import/) } });
    st.orgs[s.importer].imported = KINDS.map(([hs]) => hs.slice(0, 6));
    for (const [hs, desc, risk] of KINDS) expect(lineRisk(st, s, line(hs, desc), pafn()).risk, desc).toBe(risk);
  });

  it("high again where more than one consignment from the supplier was refused, the latest first", () => {
    const s = file(SPICES);
    // (no measure on the product: the record decides)
    st.measures = [];
    st.orgs[s.importer].imported = ["091030", "090421"];
    const refused = (at: string, ref: string) => ({ org: "pafn", at, ref, outcome: "reexport" as const, goods: { en: "Spices", ar: "بهارات" } });
    st.orgs[s.exporter].refused = [refused("2026-06-01T09:00:00.000Z", "R-1"), refused("2026-08-01T09:00:00.000Z", "R-2"), { ...refused("2026-09-01T09:00:00.000Z", "R-3"), org: "pai" }];
    expect(refusals(st, s.exporter, "pafn").map((r) => r.ref)).toEqual(["R-2", "R-1"]);
    expect(lineRisk(st, s, s.lines[0], pafn()).reason.en).toMatch(/2 consignments .* refused/);
    const p = suggestPath(st, s, pafn())!;
    expect(p).toMatchObject({ path: "sample", set: true });
    expect(p.triggers?.map((t) => t.text.en).join(" ")).toMatch(/2 consignments from .* refused .*repeated non-compliance/);
  });

  it("a measure on the product decides the path: a ban sends it back, a test samples every consignment", () => {
    const s = file(SPICES);
    const m: Measure = { id: "M-1", org: "pafn", ref: "PAFN-PM-26-001", hs: "0910", product: { en: "Ginger", ar: "زنجبيل" }, action: "ban", hazard: { en: "Aflatoxin", ar: "أفلاتوكسين" }, since: AT, by: "p-pafn" };
    st.measures = [m];
    expect(suggestPath(st, s, pafn())).toMatchObject({ set: true, why: { en: expect.stringMatching(/^PAFN-PM-26-001: /) }, required: { en: expect.stringMatching(/re-exported/) } });
    st.measures = [{ ...m, action: "test" }];
    expect(suggestPath(st, s, pafn())).toMatchObject({ path: "sample", set: true, why: { en: expect.stringMatching(/^PAFN-PM-26-001: /) } });
  });

  it("a packing list without batches and expiry dates, and meat without its halal certificate, are grounds to seize", () => {
    const s = file(SPICES);
    const pl = Object.values(st.docs).find((d) => d.shipment === s.id && d.type === "PL")!;
    pl.lines = (pl.lines ?? s.lines).map((l) => ({ ...l, batch: undefined, expires: undefined }));
    const check = agencyChecks(st, s, pafn()).find((c) => c.key === "pl");
    expect(check).toMatchObject({ state: "fail", detail: { en: expect.stringMatching(/^No batch number or expiry date for/) } });
    const p = suggestPath(st, s, pafn())!;
    expect(p.seizure?.map((x) => x.text.en).join(" ")).toMatch(/the packing list is incomplete/);
  });
});

describe("PAI: the conformity route", () => {
  it("List 2 goods without a G-mark certificate in force on arrival: inspected locally", () => {
    const s = file("SF-26-0377");
    const g = Object.values(st.docs).find((d) => d.shipment === s.id && d.type === "GTEC")!;
    g.validUntil = "2020-01-01";
    expect(agencyChecks(st, s, pai()).find((c) => c.key === "gmark")?.state).toBe("fail");
    expect(suggestPath(st, s, pai())).toMatchObject({ path: "inspection", set: true, why: { en: expect.stringMatching(/^No valid G-mark certificate/) } });
  });

  it("no inspection report on the file and none asked: the local route", () => {
    const s = file("SF-26-0405");
    s.checklist = s.checklist.filter((i) => i.type !== "KTIR");
    expect(suggestPath(st, s, pai())).toMatchObject({ path: "inspection", set: true, why: { en: expect.stringMatching(/^No inspection report from .*approved body on the file/) } });
  });

  it("the report asked and not in yet: the local route unless it arrives", () => {
    const s = file("SF-26-0405");
    const it = s.checklist.find((i) => i.type === "KTIR")!;
    s.docs = s.docs.filter((d) => d !== it.doc); it.doc = undefined; it.state = "to_submit";
    expect(suggestPath(st, s, pai())).toMatchObject({ path: "inspection", why: { en: expect.stringMatching(/unless one arrives$/) } });
  });

  it("what each path means for the importer and its broker", () => {
    expect(planMeaning(pafn(), "sample").en).toMatch(/^Samples go to the lab/);
    expect(planMeaning(pai(), "inspection").en).toMatch(/inspected at the point of entry/);
    expect(planMeaning(pai(), "documents").en).toBeTruthy();
  });
});

describe("the agency's part on a file", () => {
  it("acts on it until its approval is issued or it decides on the goods; the sides working on an approval", () => {
    const s = file("SF-26-0412");
    // PAI's own approval on the file: its certificate of conformity
    const coc: ChecklistItem = { ...s.checklist.find((i) => i.type === "KTIR")!, key: "coc-pai", type: "COC", owner: "pai", doc: undefined, state: "to_submit" };
    s.checklist.push(coc);
    const approvals = [coc];
    expect(releaseOf(s, pai())).toBeUndefined();
    expect(agencyLive(s, pai())).toBe(true);
    for (const i of approvals) i.state = "checked";
    expect(releaseOf(s, pai())?.type).toBe("COC");
    expect(agencyLive(s, pai())).toBe(false);
    s.agencies = { pai: { checked: AT } as never };
    expect(sidesFor(st, s, approvals[0]).map((x) => x.o.id)).toEqual(["pai"]);
    expect(sidesFor(st, s, s.checklist.find((i) => i.type === "KTIR")!).map((x) => x.o.id)).toEqual(["pai"]);
    expect(sidesFor(st, s, s.checklist.find((i) => i.type === "INV")!)).toEqual([]);
  });

  it("sits on the desk by what is left: an agency that plans waits for its plan, any other body only for its check", () => {
    const s = file("SF-26-0398");
    // an agency put on Sila before its desk was written (the civil aviation authority): it checks the documents and
    // decides in its own system
    const paaf = { ...pafn(), id: "paaf", name: { en: "Directorate General of Civil Aviation", ar: "" }, short: { en: "DGCA", ar: "" }, agencies: numbersOf("dgca") } as Org;
    expect([agencyPlans(pafn()), agencyPlans(pai()), agencyPlans(paaf)]).toEqual([true, true, false]);
    s.agencies = {};
    expect([deskTab(s, pafn()), deskTab(s, paaf)]).toEqual(["todo", "todo"]);
    const sides: NonNullable<typeof s.agencies> = { pafn: { views: [], checked: { by: "p-x", at: AT } }, paaf: { views: [], checked: { by: "p-y", at: AT } } };
    s.agencies = sides;
    // checked: PAFN still plans the arrival; PAAF has nothing more before the goods come
    expect([deskTab(s, pafn()), deskTab(s, paaf)]).toEqual(["todo", "planned"]);
    sides.pafn.plan = { path: "documents", by: "p-x", at: AT };
    expect(deskTab(s, pafn())).toBe("planned");
    sides.paaf.outcome = { kind: "released", ref: "PAAF-1", by: "p-y", at: AT };
    expect(deskTab(s, paaf)).toBe("finished");
  });
});

describe("the importer's file once its declaration is approved", () => {
  const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
  const importerPlan = (id: string) => {
    const org = file(id).importer, v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
    const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(v.shipments.find((x) => x.id === id)!, me, Date.parse(AT), words as never);
  };

  it("leaves the goods to the agency until it records its release from its own system; the steps to the goods free to sell follow", () => {
    const s = file("SF-26-0398");
    const agency = deciders(st, s).find((d) => d.org)!.org!;
    s.declaration = { ...s.declaration, state: "approved", approvedAt: AT };
    // (its own step once approved: marking its goods released, the owner, 6 November)
    const before = importerPlan(s.id);
    expect(before).toMatchObject({ tone: "do", title: "Mark the goods released once customs releases them" });
    expect(before.body).not.toMatch(/Nothing more is needed/);
    // a re-test keeps the goods held: still the agency's
    s.agencies = { ...s.agencies, [agency.id]: { ...s.agencies?.[agency.id], outcome: { kind: "retest", ref: "LAB-1", by: "p-x", at: AT } } } as never;
    expect(importerPlan(s.id).body).toMatch(/The goods stay held until the results\.$/);
    (s.agencies as Record<string, { outcome?: unknown }>)[agency.id].outcome = { kind: "released", ref: "LAB-2", by: "p-x", at: AT };
    // (after the filing the importer records the duty, the release and the goods received: ending.ts)
    expect(importerPlan(s.id).body).toMatch(/decided: released \(LAB-2\)\.$/);
  });
});
