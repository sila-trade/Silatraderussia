import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { clock, resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { isLicensed } from "@core/roles";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 75 (fix F9): the supplier's documents are asked together, on the same day; its step names one first. It named
// the packing list, the checklist's first, before the commercial invoice: the invoice comes first, as it says whether the
// packing list and the certificate of origin are still asked (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23; графы 31,
// 35 и 38 ДТ, Решение КТС № 257).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
const plan = (id: string, org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return planFor(s, { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: isLicensed(p), st: v } as never, clock(), words as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the supplier's step", () => {
  it("names the commercial invoice before the packing list", () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["0904220000"], share: true, payment: "open", billKind: "paper", etd: "2026-10-20", eta: "2026-11-10" } as NewShipment) as string;
    COMMANDS.answerOrder(st, { org: "ningbo", person: "p-chen" }, id, true);
    const s = st.shipments.find((x) => x.id === id)!;
    // the deal's proforma first (open account), then its shipping documents; the commercial invoice after the packing list
    // on the checklist, as a file on hosted had it (SF-26-01052)
    const pf = s.checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, pf.key, { name: "pi.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 1000 } as never);
    const inv = s.checklist.findIndex((i) => i.type === "INV");
    s.checklist.push(...s.checklist.splice(inv, 1));
    expect(plan(id, "ningbo")?.title).toBe("Submit the commercial invoice");
  });
});
