import { beforeAll, describe, expect, it } from "vitest";
import { permitsFor } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { lineOf, tariffLines } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Weapons come in only under Rosgvardia's licence (the EAEU's single list, sections 1.6 and 2.22, Решение Коллегии ЕЭК
// № 30): the goods search names it beside the duty while the bodies aren't on Sila; the list names the weapons in part,
// so the file shows the requirement for Rosgvardia to apply, never asks it of everyone.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); resetEnv(); });

describe("weapons, under Rosgvardia's licence", () => {
  it("the goods search names the licence beside the duty, while the bodies aren't on Sila", () => {
    const pistols = lineOf("9302000000")!;
    expect(permitsFor(pistols).map((x) => x.ru)).toEqual(["Росгвардия: лицензия"]);
    // goods no body licenses: nothing named
    expect(permitsFor(lineOf("6907211000")!)).toEqual([]);
  });

  it("the requirement is the body's to apply from its list: shown, never asked", () => {
    const st = seed("2026-10-01T09:00:00.000Z");
    const s = structuredClone(st.shipments[0]);
    s.lines = [{ ...s.lines[0], hs: "9302000000" }];
    expect(st.rules.some((r) => r.law?.includes("weapons"))).toBe(false);
    expect(tariffLines(s.lines)![0].agencies).toContain(10);
  });
});
