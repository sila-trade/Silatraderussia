import { describe, expect, it } from "vitest";
import { isSigned } from "@core/actions";

// A signature is legal proof, not a confirmation: it goes on the acts that bind someone in law, and nowhere else.

describe("signed acts are the binding ones", () => {
  it("signs a document sent in, the broker's appointment, the declaration, title and the bank's presentation", () => {
    for (const n of ["submitDocument", "addDocument", "appointBroker", "approveDeclaration", "issueBl", "endorseEbl", "surrenderEbl", "presentBankSet", "recordBankAct"]) expect(isSigned(n), n).toBe(true);
  });
  it("doesn't sign routine acts: they stay in the history with who and when", () => {
    for (const n of ["releaseDocuments", "setShared", "shareWithBank", "markAgencyChecked", "markReviewed", "decideVerification", "decideAlert", "makeCheck", "decideRegChange", "sendMessage", "createShipment"]) expect(isSigned(n), n).toBe(false);
  });
});
