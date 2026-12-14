// FD repro (not part of any suite): the seller's "present through your own bank" form against its rule.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD seller-bank-button
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { canNameSellerBank } from "@core/policy";
import { sellerBankCard } from "@core/bank-card";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const f = (id: string) => st.shipments.find((s) => s.id === id)!;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the seller's own-bank form shows only where the seller may name its bank", () => {
  for (const [why, mark] of [["cancelled", (s: any) => { s.cancelled = AT; }], ["settled through the banks", (s: any) => { s.bankSettled = AT; }]] as const) {
    it(`FD: a file ${why}: the card and the rule agree`, () => {
      const s = f("SF-26-0415");
      mark(s);
      const seller = { org: s.exporter, person: "p-somchai" };
      const rule = canNameSellerBank(st, s, seller);
      const card = sellerBankCard(st, s, s.exporter);
      // before the fix: rule false, card shown (its button opens a form the server refuses)
      expect({ rule, cardShown: !!card && !card.named }).toEqual({ rule, cardShown: rule });
    });
  }
});
