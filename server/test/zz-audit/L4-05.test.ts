// Audit 2026-12-07, L4-05: Сельскохозяйственным тракторам (8701 91–95) в чек-листе спрашивается ОТТС или СБКТС по ТР ТС 018/2011
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-05.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { recheck } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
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
const rules = (s: ReturnType<typeof open>) => s.checklist.map((i) => i.rule ?? "");

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });




describe("L4-05 a farm tractor is not asked ТР ТС 018's type approval", () => {
  for (const code of ["8701921000", "8701951009", "8701911000"])
    it(`${code}: no G-TYPE`, () => { expect(rules(open([code], "CN"))).not.toContain("G-TYPE"); });
});


