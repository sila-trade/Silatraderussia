// Audit 2026-12-07, L4-01: Маркировка «Честный знак»: сборщик перечня 792-р теряет коды позиции после строки с исключением — печенье, томаты, кетчуп, шампунь, зубная паста, мыло, макароны, сухие смеси без условия маркировки
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-01.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { lawConditions, recheck } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { MARKED } from "@core/regulation/marking";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Audit L4 (temporary): each test states what the law asks; a failing test proves the defect.
const AT = "2026-12-07T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
let st: State;
type O = { mode?: "sea" | "air" | "land" | "rail"; post?: string; incoterm?: string };
const open = (codes: string[], country: string, o: O = {}) => {
  const mode = o.mode ?? "sea";
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode, country, post: o.post ?? "spb", exporter: "ningbo", currency: "USD", incoterm: o.incoterm ?? "CFR Saint Petersburg",
    codes, payment: "open", ...(mode === "sea" ? { billKind: "paper" } : {}), etd: day(10), eta: day(30), share: false }) as never) as string;
  const s = st.shipments.find((x) => x.id === id)!;
  recheck(st, s);
  return s;
};
const conds = (s: ReturnType<typeof open>) => lawConditions(s).map((r) => r.id);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("L4-01 marking: every code of Распоряжение № 792-р's items", () => {
  // 24.3 Сладости: 1905; 23 Консервированные: 2002, 2008; 24.2 Соусы: 2103; 39.1 Косметика: 3305, 3306, 3401; 24.5: 1902; 79: 3824 50 900 0
  for (const [code, country] of [["1905311100", "TR"], ["2002101000", "TR"], ["2008701900", "CN"], ["2103200000", "TR"], ["3305100000", "KR"], ["3306100000", "IN"], ["3401110001", "TR"], ["1902191000", "IT"], ["3824509000", "TR"]] as const)
    it(`${code} carries the marking condition`, () => { expect(conds(open([code], country))).toContain("marking"); });
  it("item 23 doesn't take an exception's code as its own (1604 32 001 0 is excluded from it)", () => {
    expect(MARKED.find((m) => m.item === "23")!.codes).not.toContain("1604320010");
  });
});





