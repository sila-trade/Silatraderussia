import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { advanceWords } from "@core/acts-words";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

// A confirm says what it confirms and what follows, never a bare "Confirm" under the same instruction (run K3 on Test,
// RUN-PLAN D420: the bank's request marked paid; D427: the advance payment marked paid, and its arrival confirmed).
// check-facts.mjs counts the screens' Confirm buttons: a new one is added only with its question.

const AT = "2026-11-11T09:00:00.000Z";
let st: State;
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("each confirm asks its question", () => {
  it("paid in advance: the importer is asked whether it has paid the supplier, the supplier whether the money is in", () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["7323930000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb" } as never) as string;
    const s = st.shipments.find((x) => x.id === id)!, w = advanceWords(st, s);
    const seller = st.orgs.ningbo.short, imp = st.orgs.gorizont.short;
    expect(w.askPaid.en).toMatch(new RegExp(`^Have you paid ${seller.en}\\? .*confirms once the money is in its account\\.$`));
    expect(w.askPaid.ar).toContain(`هل دفعتم إلى المورد ${seller.ar}؟`);
    expect(w.askReceived.en).toMatch(/^Is .* payment in your account\? .*shipping documents\.$/);
    expect(w.askReceived.en).toContain(imp.en);
    expect(w.askReceived.ar).toContain("؟");
  });
});
