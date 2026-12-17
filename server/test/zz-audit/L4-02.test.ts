// Audit 2026-12-07, L4-02: СИТЕС не доходит до досье: требование cites отбрасывают и условия на товары, и чек-лист — на осетровой икре, попугаях, слоновой кости разрешение СИТЕС не спрашивается и не названо
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-02.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { lawConditions, recheck } from "@core/engine";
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
const conds = (s: ReturnType<typeof open>) => lawConditions(s).map((r) => r.id);
const rules = (s: ReturnType<typeof open>) => s.checklist.map((i) => i.rule ?? "");

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });


describe("L4-02 CITES reaches the file of a listed species' goods", () => {
  it("sturgeon caviar from Iran: the CITES condition or the G-CITES item", () => {
    const s = open(["1604310000"], "IR", { post: "astrakhan", incoterm: "CFR Astrakhan" });
    expect(conds(s).includes("cites") || rules(s).includes("G-CITES")).toBe(true);
  });
});




