import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";

// A collection just opened, its order not answered and its bank not yet agreed to handle it: what the importer reads
// (R7 by hand on Test, 4 November). The supplier reads the order, it isn't "sending its documents"; and the bank's
// answer is among what the importer waits on.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "kap", person: "p-kap" }, bank = { org: "severny", person: "p-romanova" };
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State, id = "";
const planOf = (org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === org)!;
  return planFor(s, { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), words as never);
};

beforeEach(() => {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false });
  id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "TH", post: "novorossiysk", exporter: "siam", currency: "USD", incoterm: "CFR Novorossiysk",
    codes: ["8418102001"], share: false, billKind: "paper", payment: "cad", collection: "dp" } as NewShipment) as string;
  COMMANDS.nameBank(st, imp, id, "severny");
});

describe("a collection opened, its order and its bank's answer pending", () => {
  it("the supplier reads the order, and the importer sends the bank the link it agrees to handle the collection from", () => {
    // (the bank isn't on Sila: it hears of the file only by the link, which leads the importer's own documents; D515)
    const p = planOf("kap");
    expect(p.title).toBe("Send Severny Kapital Bank the link to this file");
    expect(p.body).toMatch(/It agrees to handle the collection there/);
    expect(p.body).not.toMatch(/sending its documents/);
    expect(p.also?.some((x) => x.startsWith("Waiting for Siam Tyre Industry to accept your order"))).toBe(true);
  });
  it("once the bank agrees, the line goes", () => {
    COMMANDS.answerCollection(st, bank, id, true, "QB-COL");
    expect(planOf("kap").also ?? []).not.toContain("Waiting for Severny Kapital Bank to agree to handle the collection");
  });
});
