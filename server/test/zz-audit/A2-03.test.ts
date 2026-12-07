// A2-03: a complying presentation under a credit is recorded as "оплачено" (paid). Under UCP 600 Art. 2 the bank
// honours, which is paying at sight only for a credit available by sight payment; available by deferred payment or by
// acceptance it incurs a deferred payment undertaking or accepts a draft and pays at maturity. ГК РФ ст. 867, 871 name
// the act "исполнение аккредитива". Sila's Russian name says the money was paid when the bank only took the documents up.
import { describe, expect, it } from "vitest";
import { actName } from "@core/bank";

const lc = { payment: "lc" } as never;

describe("A2-03 the name of a complying presentation under a credit", () => {
  it("doesn't say the documents were paid: the bank honours them, by the credit's availability", () => {
    expect(actName(lc, "complying").ru).not.toMatch(/оплачен/i);
  });
  it("honoured on the applicant's waiver doesn't say paid either", () => {
    expect(actName(lc, "complying", [{ kind: "discrepant" }, { kind: "complying" }]).ru).not.toMatch(/оплачен/i);
  });
});
