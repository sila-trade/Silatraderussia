// A2-01: the last day to present under a credit (UCP 600 Art. 6(e), 14(c), 29(a)) is worked out in three places that
// disagree. presentBy extends a last day falling on a day the bank is closed, but not when the credit names the bank
// it is available with (field 41a), even when that bank is the issuing bank in Russia; againstTerms never extends it.
import { beforeEach, describe, expect, it } from "vitest";
import { againstTerms, presentBy } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const doc = (type: string) => st.docs[file().checklist.find((i) => i.type === type)!.doc!];
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("A2-01 the last day to present on a day the bank is closed (UCP 600 Art. 29 a)", () => {
  // the credit expires on Sunday 3 January 2027, inside the New Year holidays (closed 1-10 January 2027):
  // the first following banking day is Monday 11 January 2027
  const setUp = (availableWith?: string) => {
    const k = doc("LC");
    k.validUntil = "2027-01-03";
    k.availableWith = availableWith;
    k.presentationDays = 120;
  };

  it("presentBy extends the expiry for a credit available with the issuing bank in Russia (41a names it)", () => {
    setUp("PJSC Severny Bank, Moscow");
    expect(presentBy(st, file())?.slice(0, 10)).toBe("2027-01-11");
  });

  it("againstTerms finds a set presented on the first banking day after the expiry presented in time", () => {
    setUp(undefined);
    expect(presentBy(st, file())?.slice(0, 10)).toBe("2027-01-11"); // holds today
    const set = { docs: ["INV", "PL", "COO", "BL"].map((t) => doc(t).id), at: "2027-01-11T09:00:00.000Z" };
    const rows = againstTerms(st, file(), set);
    const expiry = rows.find((r) => r.label.en === "Presented before expiry")!;
    expect(expiry.ok).toBe(true);
  });

  it("againstTerms counts the presentation period to the first banking day after a closed last day", () => {
    setUp(undefined);
    const k = doc("LC"); k.validUntil = "2027-03-31"; k.presentationDays = 21;
    // shipped 13 December 2026: 21 days run to Sunday 3 January 2027, closed; presented Monday 11 January 2027
    const bl = doc("BL"); bl.onBoard = "2026-12-13"; bl.date = "2026-12-13";
    expect(presentBy(st, file())?.slice(0, 10)).toBe("2027-01-11"); // holds today
    const set = { docs: ["INV", "PL", "COO", "BL"].map((t) => doc(t).id), at: "2027-01-11T09:00:00.000Z" };
    const period = againstTerms(st, file(), set).find((r) => /21/.test(r.label.en))!;
    expect(period.ok).toBe(true);
  });
});
