import { beforeAll, describe, expect, it } from "vitest";
import { lineReference } from "@core/kb";
import { lineCard } from "@core/library-page";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The library (docs/build/LEGAL-LIBRARY-PLAN.md): a goods line's page is what Sila already applies to it, nothing of its
// own.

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

describe("the library's pages as data (library-page.ts)", () => {
  it("a line's card says its duty, who releases it, its measures and what the bodies require, each once", () => {
    const m = lineCard(lineReference("7306402009", "2026-10-29")!);
    expect(m.duty.value.en).toMatch(/% of the customs value$/);
    // (China's welded stainless pipes; Ukraine's pipes of headings 7304 to 7306, by code and name: Решение КТС № 702)
    expect(m.antiDumping.map((a) => a.data.law)).toEqual(["eec-board-12-2021", "cu-702-2011"]);
    expect(m.antiDumping[0].origins.every((o) => o.others.rate > 0)).toBe(true);
    // a line with requirements lists them with who asks and when, and what follows where one is unmet
    const chem = lineCard(lineReference("2903140000")!);
    expect(chem.requirements.count).toBe(chem.requirements.rows.length);
    expect(chem.requirements.empty).toBeUndefined();
    expect(chem.requirements.rows.some((x) => / · otherwise: /.test(x.line.en))).toBe(true);
  });
});
