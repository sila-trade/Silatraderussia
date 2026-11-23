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




  it("lists the requirements that fire on the line, the chemicals' undertaking and licence among them", () => {
    const r = lineReference("2905110000")!;
    const ids = [...r.always, ...r.depends].map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["epa-undertaking", "chem-trader"]));
    // and none on a line no body releases
    expect(lineReference("6910100000")!.always.map((x) => x.id)).not.toContain("epa-undertaking");
  });

  it("puts the line in the group its releasing authority's desk puts it in, with the proof it accepts", () => {
    const r = lineReference("8504403003")!;
    expect(r.groups.map((g) => g.group.agency)).toEqual(["pai"]);
    expect(r.groups[0].accepts.length).toBeGreaterThan(0);
  });

  it("answers nothing for a code the tariff doesn't hold", () => {
    expect(lineReference("9999999999")).toBeUndefined();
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
    const m = lineCard(lineReference("6910100000", "2026-10-29")!);
    expect(m.duty.value.en).toMatch(/% of the CIF value$/);
    expect(m.antiDumping.map((a) => a.data.law)).toEqual(["kgac-instr-25-2025"]);
    expect(m.antiDumping[0].origins.every((o) => o.others.rate > 0)).toBe(true);
    // a line with requirements lists them with who asks and when, and what follows where one is unmet
    const chem = lineCard(lineReference("2905110000")!);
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
