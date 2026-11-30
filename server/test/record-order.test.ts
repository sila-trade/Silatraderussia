import { beforeAll, describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { exemptible, inReleaseOrder } from "@core/engine";
import { outOfOrder, unrecorded } from "@core/procedure";
import { namedAs, signatoriesOf, validInn, validLei, validOgrn } from "@core/parties";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { withEnv } from "@core/env";

// The record held to the procedure, in memory (the database lane holds it on the database too: procedure.test.ts): a
// step on record before its time is found, by what the record holds and when; the rules read in the release's order,
// whatever order the database returns them in; and no requirement of Russia's lets its body lift it, so no document on
// a file is offered as one the body may lift.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("the record held to the procedure", () => {
  it("the demo's seed and the base every deployment starts from hold nothing out of order", () => {
    expect(outOfOrder(scenarioState("demo"))).toEqual([]);
    expect(unrecorded(scenarioState("demo"))).toEqual([]);
    expect(outOfOrder(scenarioState("base"))).toEqual([]);
  });

  it("a declaration approved unsigned and before it was prepared, and arrival before departure, are found", () => {
    const st = scenarioState("demo");
    const s = st.shipments.find((x) => x.id === "SF-26-0353")!;
    s.declaration = { state: "approved", preparedAt: new Date(Date.now() - 86_400_000).toISOString(), approvedAt: new Date(Date.now() - 2 * 86_400_000).toISOString() };
    s.etd = new Date(Date.now() + 5 * 86_400_000).toISOString(); s.eta = new Date(Date.now() + 2 * 86_400_000).toISOString();
    for (const i of s.checklist) if (i.type === "PL") { i.doc = undefined; i.state = "to_submit"; }
    const codes = (xs: { shipment: string; code: string }[]) => [...new Set(xs.filter((x) => x.shipment === s.id).map((x) => x.code))].sort();
    expect(codes(outOfOrder(st))).toEqual(expect.arrayContaining(["approved_before_prepared", "approved_unsigned", "dates_order", "prepared_without"]));
    // none of it went through the actions: no record of anyone going ahead
    expect(codes(unrecorded(st))).toEqual(codes(outOfOrder(st)));
    // a record that someone went ahead accounts for a step past a flag, never for what the record can't hold
    s.wentAhead = [{ step: "prepare", at: new Date().toISOString(), org: s.broker!, by: "p-kozlova", open: [] }];
    expect(codes(unrecorded(st))).not.toContain("prepared_without");
    expect(codes(unrecorded(st))).toContain("dates_order");
  });

  it("an agency's decision noted before the goods were here is found, where agencies are on Sila (env.ts agencies)", () => {
    withEnv({ agencies: true }, () => {
      const st = scenarioState("demo");
      const s = st.shipments.find((x) => x.id === "SF-26-0353")!;
      s.etd = new Date(Date.now() - 2 * 86_400_000).toISOString(); s.eta = new Date(Date.now() + 5 * 86_400_000).toISOString();
      for (const i of s.checklist) if (i.type === "DO") { i.doc = undefined; i.state = "to_submit"; }
      s.agencies = { rsn: { views: [], outcome: { kind: "released", ref: "RSN-REL-9", by: "p-belova", at: new Date().toISOString() } } };
      const codes = () => [...new Set(outOfOrder(st).filter((x) => x.shipment === s.id).map((x) => x.code))];
      expect(codes()).toContain("outcome_before_arrival");
      // (the goods here, their arrival come: nothing out of order in it)
      s.eta = new Date(Date.now() - 86_400_000).toISOString();
      expect(codes()).not.toContain("outcome_before_arrival");
    });
  });
});

describe("the rules in the release's order", () => {
  it("whatever order they come back in, Sila's own after them by id", () => {
    const back = [...RULES].reverse();
    expect(inReleaseOrder(back).map((r) => r.id)).toEqual(RULES.map((r) => r.id));
    const own = [{ id: "X-OWN-B" }, { id: "X-OWN-A" }, ...RULES.slice(0, 2).map((r) => ({ id: r.id }))];
    expect(inReleaseOrder(own).map((r) => r.id)).toEqual([RULES[0].id, RULES[1].id, "X-OWN-A", "X-OWN-B"]);
  });
});

describe("a requirement its body may lift", () => {
  it("none of Russia's: no document on the demo's files is offered as one its body may lift", () => {
    const st = scenarioState("demo");
    for (const s of st.shipments) for (const it of s.checklist) expect(exemptible(st, s, it)).toBeUndefined();
  });
});

describe("a company's identifiers and names, as Sila reads them", () => {
  it("a legal entity identifier: 18 characters and two check digits (ISO 17442)", () => {
    // (a made-up identifier, its check digits worked out as ISO 7064 mod 97-10 has them)
    expect(validLei("5299000SILATEST00034")).toBe(true);
    expect(validLei(" 5299000silatest00034 ")).toBe(true);
    expect(validLei("5299000SILATEST00035")).toBe(false);
    expect(validLei("5299000SILATEST0003")).toBe(false);
    expect(validLei("5299000SILATEST000AB")).toBe(false);
  });

  it("a company named as it is, whatever the case and punctuation; nothing named, no company", () => {
    const o = { name: { en: "Gorizont Trade LLC" }, short: { en: "Gorizont Trade" } };
    expect(namedAs(o, "gorizont-trade")).toBe(true);
    expect(namedAs(o, "GORIZONT TRADE, LLC")).toBe(true);
    expect(namedAs(o, undefined)).toBe(false);
    expect(namedAs(undefined, "Gorizont Trade")).toBe(false);
  });

  it("who signs for a company: its signatories and the one its verification gave, each once", () => {
    expect(signatoriesOf(undefined)).toEqual([]);
    expect(signatoriesOf({ signatories: ["Dmitry  Volkov", " Anna Sokolova"], kyb: { given: { signatory: "Dmitry Volkov" } } } as never)).toEqual(["Dmitry Volkov", "Anna Sokolova"]);
  });
});

describe("a Russian company's numbers, by their check digits", () => {
  it("an OGRN of 13 digits (a company) or 15 (an entrepreneur); an INN of 10 or 12", () => {
    // (made-up numbers, their check digits worked out as the Federal Tax Service's numbering has them)
    expect(validOgrn("1027800123450")).toBe(true);
    expect(validOgrn("1027800123451")).toBe(false);
    expect(validOgrn("CR 412233")).toBe(false);
    expect(validOgrn("ОГРН 1027800123450")).toBe(true);
    expect(validInn("7812012348")).toBe(true);
    expect(validInn("7812012349")).toBe(false);
    expect(validInn("100077")).toBe(false);
    expect(validInn("770712345633")).toBe(true);
    expect(validOgrn("312774600123451")).toBe(true);
    expect(validOgrn("312774600123452")).toBe(false);
  });
});
