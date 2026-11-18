import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { findCirculars, lineReference, type Circulars } from "@core/kb";
import { INSTRUMENT } from "@core/law";
import { circularRow, lineCard } from "@core/library-page";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The library (docs/build/LEGAL-LIBRARY-PLAN.md): a goods line's page is what Sila already applies to it, nothing of its
// own, and customs' circulars are customs' list, each linked to the instrument Sila applies where it applies one.

const DATA = path.resolve(import.meta.dirname, "../../web/public/data/kw-circulars.json");
const circulars = JSON.parse(readFileSync(DATA, "utf8")) as Circulars;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("a goods line in the library", () => {
  it("carries the anti-dumping measure in force on it, by its instruction", () => {
    const r = lineReference("691010000000", "2026-10-29")!;
    expect(r.antiDumping.map((m) => m.law)).toEqual(["kgac-instr-25-2025"]);
    // and none once the measure's five years are over
    expect(lineReference("691010000000", "2030-07-08")!.antiDumping).toEqual([]);
    // the aluminium measure is on the coated lines only
    expect(lineReference("760612100002", "2026-10-29")!.antiDumping.map((m) => m.law)).toEqual(["kgac-instr-16-2025"]);
    expect(lineReference("760612100001", "2026-10-29")!.antiDumping).toEqual([]);
    // a 70 Ah car battery: the Korean measure and the Chinese and Malaysian one; a battery of another capacity, the latter
    expect(lineReference("850710000010", "2026-10-29")!.antiDumping.map((m) => m.law)).toEqual(["kgac-instr-41-2023", "kgac-instr-64-2025"]);
    expect(lineReference("850710009999", "2026-10-29")!.antiDumping.map((m) => m.law)).toEqual(["kgac-instr-64-2025"]);
    // tiles but mosaic cubes
    expect(lineReference("690723000000", "2026-10-29")!.antiDumping.map((m) => m.goods.en)).toEqual(["Ceramic and porcelain flags, paving and wall tiles"]);
    expect(lineReference("690730000000", "2026-10-29")!.antiDumping).toEqual([]);
  });

  it("says when the tariff's rate is postponed", () => {
    expect(lineReference("240412110000")!.postponed).toBe("kgac-instr-101-2022");
    expect(lineReference("691010000000")!.postponed).toBeUndefined();
  });

  it("lists the requirements that fire on the line, the chemicals' undertaking and licence among them", () => {
    const r = lineReference("290511000000")!;
    const ids = [...r.always, ...r.depends].map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["epa-undertaking", "chem-trader"]));
    // and none on a line no body releases
    expect(lineReference("691010000000")!.always.map((x) => x.id)).not.toContain("epa-undertaking");
  });

  it("puts the line in the group its releasing authority's desk puts it in, with the proof it accepts", () => {
    const r = lineReference("850440110000")!;
    expect(r.groups.map((g) => g.group.agency)).toEqual(["pai"]);
    expect(r.groups[0].accepts.length).toBeGreaterThan(0);
  });

  it("answers nothing for a code the tariff doesn't hold", () => {
    expect(lineReference("999999999999")).toBeUndefined();
  });
});

describe("customs' circulars", () => {
  it("are customs' list: each once, dated, with its PDF on customs' site and a subject the list names", () => {
    const urls = circulars.items.map((c) => c.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const c of circulars.items) {
      expect(c.date).toMatch(/^20\d\d-\d\d-\d\d$/);
      expect(c.url).toMatch(/^https:\/\/www\.customs\.gov\.kw\//);
      expect(circulars.subjects[c.subject], c.url).toBeDefined();
      expect(c.title.ar.length, c.url).toBeGreaterThan(0);
      expect(c.title.en.length, c.url).toBeGreaterThan(0);
    }
  });

  it("link only to instruments Sila holds", () => {
    for (const c of circulars.items.filter((x) => x.law)) expect(INSTRUMENT[c.law!], c.law).toBeDefined();
  });

  it("are found by number and year, by words in either language, and by subject, newest first", () => {
    expect(findCirculars(circulars.items, "24/2024").some((c) => c.kind === "instruction" && c.number === 24 && c.date.startsWith("2024"))).toBe(true);
    const found = findCirculars(circulars.items, "anti-dumping");
    expect(found.length).toBeGreaterThan(0);
    expect(found.map((c) => c.date)).toEqual([...found.map((c) => c.date)].sort().reverse());
    expect(findCirculars(circulars.items, "", "bans").every((c) => c.subject === "bans")).toBe(true);
  });
});

describe("the library's pages as data (library-page.ts)", () => {
  it("a line's card says its duty, who releases it, its measures and what the bodies require, each once", () => {
    const m = lineCard(lineReference("691010000000", "2026-10-29")!);
    expect(m.duty.value.en).toMatch(/% of the CIF value$/);
    expect(m.antiDumping.map((a) => a.data.law)).toEqual(["kgac-instr-25-2025"]);
    expect(m.antiDumping[0].origins.every((o) => o.others.rate > 0)).toBe(true);
    // a line with requirements lists them with who asks and when, and what follows where one is unmet
    const chem = lineCard(lineReference("290511000000")!);
    expect(chem.requirements.count).toBe(chem.requirements.rows.length);
    expect(chem.requirements.empty).toBeUndefined();
    expect(chem.requirements.rows.some((x) => / · otherwise: /.test(x.line.en) && / · وإلا: /.test(x.line.ar))).toBe(true);
  });
  it("a circular's row names its subject only outside the subject's own list", () => {
    const c = circulars.items[0];
    expect(circularRow(c, circulars.subjects, false).line.en).toContain(circulars.subjects[c.subject].en);
    expect(circularRow(c, circulars.subjects, true).line.en).not.toContain(` · ${circulars.subjects[c.subject].en}`);
  });
});
