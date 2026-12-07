// A4-01 (audit, 7 Dec 2026): customs' pre-arrival review is recorded on a file whose goods have arrived. The card hides
// the button (customs-card.ts standsCard: canReview = !r && !arrived && !declared), but markReviewed checks only that
// customs sees the file, so the server records "Reviewed by customs before arrival" after arrival, filing or release,
// and tells the importer and its broker so. The rule belongs in policy.ts, read by the command and the button alike.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { hasArrived } from "@core/engine";
import { standsCard } from "@core/customs-card";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0398";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });
const f = () => st.shipments.find((s) => s.id === FILE)!;

describe("A4-01 the pre-arrival review is customs' only before the goods arrive", () => {
  it("refuses the review on a file whose goods have arrived, as its button does", () => {
    expect(hasArrived(f())).toBe(true);
    expect(standsCard(st, f(), officer).canReview).toBe(false);
    expect(() => COMMANDS.markReviewed(st, officer, FILE)).toThrow();
    expect(f().customs.reviewed).toBeUndefined();
  });
});
