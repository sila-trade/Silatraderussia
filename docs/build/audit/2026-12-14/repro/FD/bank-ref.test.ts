// FD repro (not part of any suite): a bank's act on a set presented to it, recorded with the bank's own reference.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD bank-ref
import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State;
const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === FILE);
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); setEnv({ now: () => Date.parse(AT) + 86_400_000 }); });

describe("the bank's decision on the documents carries its reference", () => {
  it("FD: the issuing bank's 'complying' without a reference is refused", () => {
    COMMANDS.resolveReview(st, seller, "RV-0415-COO");
    const set = sets()[0];
    COMMANDS.sendSetOriginals(st, seller, FILE, set.id, "DHL", "DHL-0415");
    // before the fix: both recorded, each act's ref ""; after it, each refused without the bank's reference
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, set.id, "")).toThrow(/reference/);
    COMMANDS.receiveOriginals(st, bank, FILE, set.id, "SB-IN-0415");
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, set.id, "complying", "")).toThrow(/reference/);
  });
});
