import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

// The supplier answers the order before anything it sends (D594): on a file whose bill of lading is due at once (goods of
// no commercial value: no proforma before it), its step named the line for the eBL while its page showed the order to
// answer. Found by the walks' check that a step's link lands on a place its page shows (D593).
describe("the order leads the supplier's steps", () => {
  it("on a file of no commercial value with an eBL: the order first, then the line", async () => {
    const { planFor } = await import("@core/plan");
    const { viewFor } = await import("@core/view");
    const EN = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
    const imp = { org: "gorizont", person: "p-sokolova" };
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "ncv", billKind: "ebl" } as never) as string;
    const s0 = file(id);
    if (s0.awaitingBroker && s0.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s0.awaitingBroker), id);
    const step = () => {
      const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!, p = Object.values(v.people).find((x) => x.org === "ningbo")!;
      return planFor(s, { ws: "trade", org: v.orgs.ningbo, person: p, actor: { org: "ningbo", person: p.id }, st: v } as never, Date.parse(AT), EN as never).title;
    };
    expect(step()).toMatch(/^Accept or decline .* order$/);
    COMMANDS.answerOrder(st, actor("ningbo"), id, true);
    expect(step()).toBe("Name the line that issues the eBL");
  });
});
