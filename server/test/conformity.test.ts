import { describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { GROUPS, groupFor, groupsOn, standingOf } from "@core/conformity";
import { loadTariffFile, tariffPath } from "../src/core/env";
import { seed } from "@core/seed";
import type { Line, State } from "@core/types";
import { withProducts } from "./products";

// Proof of conformity at the border: each kind of controlled goods is matched to the way Россельхознадзор takes proof
// for it (food of animal origin: the exporting country's veterinary certificate, laboratory control by risk; animals,
// feed and plants: what Решения КТС № 317, 318 ask), and the file's documents are read against it: what is on the file,
// what is missing, and whether testing is the way to conformity or only what a sample would be checked for.

const line = (hs: string): Line => ({ hs, desc: { en: hs }, qty: 1, unit: "pcs", unitPrice: 1, netKg: 1, grossKg: 1, packages: 1 } as Line);

describe("the groups", () => {
  it("matches by the tariff code, the most specific first", () => {
    expect(groupFor("ru-rsn", "0201300004")?.id).toBe("meat");
    expect(groupFor("ru-rsn", "0207121001")?.id).toBe("poultry");
    expect(groupFor("ru-rsn", "0402211100")?.id).toBe("dairy");
    expect(groupFor("ru-rsn", "0407110000")?.id).toBe("germplasm");
    expect(groupFor("ru-rsn", "0104103000")?.id).toBe("live-animals");
  });

  it("falls back to the body's general rules", () => {
    expect(groupFor("ru-rsn", "1905311100")?.id).toBe("food");
    expect(groupFor("customs", "0910300000")).toBeUndefined();
    expect(groupsOn("ru-rsn", [line("0201300004"), line("0202300001"), line("0402211100")]).map((x) => [x.group.id, x.lines.length])).toEqual([["meat", 2], ["dairy", 1]]);
  });

  it("gives every test its basis, every check and test its Russian, every group a source", () => {
    for (const g of GROUPS) {
      expect(g.sources.length, g.id).toBeGreaterThan(0);
      for (const x of g.sources) expect(x.url, g.id).toMatch(/^https:\/\//);
      for (const x of g.tests) { expect(x.basis, g.id).not.toBe(""); expect(x.what.en && x.what.ru, g.id).toBeTruthy(); }
      expect(g.inspect.length, g.id).toBeGreaterThan(0);
      for (const x of g.inspect) expect(x.en && x.ru, g.id).toBeTruthy();
    }
    // the body has a general group for any other line of its food, and one for any other good it controls
    expect(GROUPS.filter((g) => g.hs.length === 0).map((g) => `${g.agency}:${g.scheme}`).sort()).toEqual(["ru-rsn:food", "ru-rsn:law"]);
    // every test of a food group rests on a technical regulation's provisions
    for (const g of GROUPS.filter((x) => x.scheme === "food")) for (const t of g.tests) expect(t.cite?.[0]?.law, g.id).toMatch(/^tr-ts-0(21|33|34)$/);
  });
});

describe("on the files", () => {
  const AT = "2026-10-01T09:00:00.000Z";
  const beef = (st: State, country = "BR") => {
    loadTariffFile(tariffPath());
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["0201300004"], payment: "open", billKind: "paper", share: true, broker: "tpartner" })) as string;
    return st.shipments.find((x) => x.id === id)!;
  };

  it("meat: the veterinary certificate is the proof; until it is in, it is missing; the body's risk system says when it samples", () => {
    const st: State = seed(AT);
    st.measures = [];
    const s = beef(st);
    const [g] = standingOf(st, s, st.orgs.rsn).groups;
    expect(g.group.id).toBe("meat");
    // (the exporting country's certificate, on Rosselkhoznadzor's import permit: Положение о ветконтроле, п. 6.1, 6.3)
    expect(g.missing.map((p) => p.doc)).toEqual(["VET", "IMPPERMIT"]);
    expect(g.tests).toBe("if-sampled");
    expect(g.testing.ru).toMatch(/системе управления рисками/);
    expect(g.held).toBeUndefined();
  });

  it("the spices on the example file: the plants' group, from the quarantine acts", () => {
    const st: State = seed(AT);
    const groups = standingOf(st, st.shipments.find((x) => x.id === "SF-26-0398")!, st.orgs.rsn).groups;
    expect(groups.map((g) => g.group.id)).toEqual(["plants"]);
    expect(groups[0].group.sources.map((x) => x.url).join(" ")).toMatch(/docs\.eaeunion\.org\/documents\//);
  });

  it("says why a consignment is under enhanced laboratory control as a sentence of its own: a capital first, one full stop", () => {
    const st: State = seed(AT);
    st.measures = [];
    const s = beef(st);
    // a supplier whose company name ends in a full stop, with a consignment the body refused before
    st.orgs[s.exporter] = { ...st.orgs[s.exporter], short: { en: "Frigorifico S.A.", ru: "Frigorifico S.A." },
      refused: [{ org: "rsn", at: "2026-08-01T09:00:00.000Z", ref: "R-1", outcome: "reexport", goods: { en: "Beef", ru: "Говядина" } }] } as never;
    const [g] = standingOf(st, s, st.orgs.rsn).groups;
    expect(g.held).toBe(true);
    expect(g.testing.en).toMatch(/^Enhanced laboratory control: samples for the lab; the goods held until the results\. [0-9A-Z]/);
    for (const t of [g.testing.en, g.testing.ru!]) expect(t).not.toMatch(/\.\.$/);
  });
});
