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




  it("lists the requirements that fire on the line, the bodies' lists' conditions among them", () => {
    const r = lineReference("2903140000")!;
    const ids = [...r.always, ...r.depends].map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["restricted", "ntm-bans"]));
    // and none on a line no body controls
    expect(lineReference("6907211000")!.always.map((x) => x.id)).not.toContain("restricted");
  });

  it("puts the line in the group of the body that controls it at the border, with the proof it accepts", () => {
    const r = lineReference("0201300004")!;
    expect(r.groups.map((g) => g.group.agency)).toEqual(["ru-rsn"]);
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
    const m = lineCard(lineReference("7306402009", "2026-10-29")!);
    expect(m.duty.value.en).toMatch(/% of the customs value$/);
    expect(m.antiDumping.map((a) => a.data.law)).toEqual(["eec-board-12-2021"]);
    expect(m.antiDumping[0].origins.every((o) => o.others.rate > 0)).toBe(true);
    // a line with requirements lists them with who asks and when, and what follows where one is unmet
    const chem = lineCard(lineReference("2903140000")!);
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
