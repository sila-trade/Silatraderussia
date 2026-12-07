import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// A8-02 (regression of QA LB-11): the broker's sheet for the declaration has box 30 (location of the goods) but no
// box 29 (Орган въезда/выезда: the code of the customs office through which the goods arrived into the Union,
// Решение Комиссии ТС № 257, Инструкция, графа 29), though the file knows its arrival post.
const AT = "2026-10-01T09:00:00.000Z";
const RU = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("A8-02: the declaration sheet states box 29", () => {
  it("names the customs office of arrival (гр. 29) beside the location of the goods (гр. 30)", () => {
    const s = st.shipments.find((x) => x.id === "SF-26-0398")!;
    const rows = sheetRows(st, s, st.orgs[s.broker ?? Object.keys(st.orgs).find((o) => st.orgs[o].kind === "broker")!], RU);
    const keys = rows.map((r) => String((r as { k: unknown }).k));
    expect(keys.some((k) => /гр\. 30/.test(k))).toBe(true);
    expect(keys.some((k) => /гр\. 29/.test(k))).toBe(true);
  });
});
