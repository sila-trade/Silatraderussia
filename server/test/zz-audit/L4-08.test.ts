// Audit 2026-12-07, L4-08: Всем сырам (0406) ставится госрегистрация Роспотребнадзора, и импортера обычного сыра просят свидетельство о госрегистрации (G-SGR)
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-08.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { recheck } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { lineOf } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Verify L4-2 (temporary, refuter): reproduce L4-07, L4-08, L4-09 independently.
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


describe("L4-08: ordinary cheese is asked a declaration of conformity (ТР ТС 033/2013), not state registration", () => {
  for (const [code, country] of [["0406907800", "NL"], ["0406900100", "CH"], ["0406103000", "RS"]] as const)
    it(`${code} from ${country}`, () => {
      const l = lineOf(code)!;
      const s = open([code], country);
      const items = s.checklist.map((i) => `${i.rule}:${i.type}:${i.owner}:${i.due}`);
      console.log("L4-08", code, country, "agencies", l.agencies, "checklist", JSON.stringify(items));
      if (code === "0406907800") expect(l.agencies, "the single list names no cheese line for state registration").not.toContain(4);
      expect(s.checklist.some((i) => i.rule === "G-SGR"), "G-SGR asked of an ordinary cheese").toBe(false);
      expect(s.checklist.some((i) => i.rule === "G-DOCONF"), "ТР ТС 033/2013 declaration of conformity").toBe(true);
    });
});

