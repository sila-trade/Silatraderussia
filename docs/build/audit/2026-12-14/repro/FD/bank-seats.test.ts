// FD repro (not part of any suite): the seller's bank and a bank in two roles, as their seats read the file.
// Run: cd server && npx vitest run --dir ../docs/build/audit/2026-12-14/repro/FD bank-seats
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { leadAct } from "@core/workflow/acts";
import { messageable } from "@core/policy";
import { bankRoleWords } from "@core/desk-page";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const f = (id: string) => st.shipments.find((s) => s.id === id)!;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the seller's bank, named before any set is presented (S-14, S-15)", () => {
  it("FD: its lead is not 'your part is done' before its part began", () => {
    COMMANDS.nameSellerBank(st, { org: "siam", person: "p-somchai" }, "SF-26-0415", { name: "Chao Phraya Export Bank", country: "TH", email: "lc@cpexportbank.example" });
    const bank = f("SF-26-0415").sellerBank!;
    const lead = leadAct(st, f("SF-26-0415"), Date.parse(AT), bank);
    // before the fix: { tone: "done", finished: true }
    expect(lead).not.toEqual({ tone: "done", finished: true });
  });
  it("FD: the seller and the bank it presents through may write to each other about the file", () => {
    COMMANDS.nameSellerBank(st, { org: "izmir", person: "p-emre" }, "SF-26-0405", { name: "Aegean Trade Bank", country: "TR", email: "collections@aegeantrade.example" });
    const s = f("SF-26-0405");
    // before the fix: false both ways
    expect([messageable(st, "izmir", s.sellerBank!, s), messageable(st, s.sellerBank!, "izmir", s)]).toEqual([true, true]);
  });
});

describe("a bank holding two roles on one file (S-19)", () => {
  it("FD: the issuing bank the goods are consigned to reads its role as the credit's issuing bank, and that the goods are consigned to it", () => {
    const s = f("SF-26-0415");
    s.bankHold = { bank: s.bank! };
    const words = bankRoleWords(s, s.bank!)!;
    // before the fix: "The goods are consigned to you" alone
    expect(words.en).toMatch(/Issuing bank/);
  });
});
