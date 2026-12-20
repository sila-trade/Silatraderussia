import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { itemFor } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { actsNow } from "@core/workflow/acts";

// An issued credit means it was applied for (UCP 600 Art. 2: the applicant is the party on whose request it is issued):
// the importer that puts the issued letter of credit on its file before naming its bank has no application left to make
// (live run, LED panels by rail under a credit, 20 December: the lead stayed on applying for the credit after filing).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0418";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const apply = () => actsNow(st, file(), Date.parse(AT)).find((a) => a.act.id === "credit.apply");

beforeEach(() => {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false });
  const s = file();
  s.payment = "lc";
  s.checklist.push(itemFor(st.rules.find((r) => r.id === "P-LC")!, s));
});

describe("applying for the letter of credit", () => {
  it("is done once the issued credit is on the file, whoever put it there", () => {
    expect(apply()?.state).not.toBe("done");
    const lc = file().checklist.find((i) => i.type === "LC")!;
    expect(lc.owner).toBe("gorizont");
    COMMANDS.submitDocument(st, imp, FILE, lc.key, { name: "lc.pdf", size: 1, sha256: "e".repeat(64) }, "member", undefined, { number: "ILC-26-0001", date: "2026-09-20", currency: "USD", total: 50000, validUntil: "2027-01-31", calls: ["INV"] } as never);
    expect(apply()?.state).toBe("done");
  });
});
