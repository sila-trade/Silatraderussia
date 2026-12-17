// Audit 2026-12-07, L4-03: Живые животные: «нет пункта ветеринарного контроля» на 10 пунктах пропуска, где Россельхознадзор указывает ветеринарный контроль
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-03.test.ts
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

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });



describe("L4-03 live animals at posts with veterinary control", () => {
  for (const [post, mode, country, incoterm] of [["naushki", "rail", "MN", "FCA Sukhbaatar"], ["derbent", "rail", "AZ", "FCA Yalama"], ["zabaikalsk", "rail", "CN", "FCA Manzhouli"],
    ["astrakhan", "sea", "IR", "CFR Astrakhan"], ["grodekovo", "rail", "CN", "FCA Suifenhe"]] as const)
    it(`${post}: no "entry" fail`, () => {
      const s = open(["0102291000"], country, { mode, post, incoterm });
      expect(s.checks.find((k) => k.key === "entry")?.state).not.toBe("fail");
    });
});



