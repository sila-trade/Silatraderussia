import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { draweeSaidWords } from "@core/bank-words";
import { packFactsCard } from "@core/customs-card";
import { lotOf, noticeDays } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { stepDocsWords } from "@core/guide-words";
import { handOverAskWords, linkClosedWords } from "@core/link-words";
import { MAIL } from "@core/mail";
import { modeTerms, OTHER_MODES_WORDS } from "@core/mode-words";
import { stepRank } from "@core/process";
import { seed } from "@core/seed";
import { issueDeliveryWords } from "@core/sheet-words";
import type { BankSet, Doc, Line, Mode, Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The by-hand review on Test after batch AC, run C (10 Nov, SF-26-01227: documents against acceptance of a 60-day draft
// by air, the air waybill consigned to the collecting bank, the airline's cargo agent by its link, an airport officer).
// What the screens read wrongly, held here; the walks hold the same on every party's screens at every step.

const AT = "2026-11-09T09:00:00.000Z";
let st: State;
const air = (extra: Partial<Shipment> = {}): Shipment => ({ ...st.shipments[0], mode: "air", payment: "cad", collection: "da", bank: "severny", ...extra });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("review after batch AC, run C", () => {
  it("the supplier is asked for the bill of exchange after the transport document it is drawn with (D347)", () => {
    for (const t of ["AWB", "BL", "CMR", "SWB", "FBL"] as const) expect(stepRank({ type: "BOE" })).toBeGreaterThan(stepRank({ type: t }));
    expect(stepRank({ type: "BOE" })).toBeGreaterThan(stepRank({ type: "INV" }));
    expect(stepRank({ type: "BOE" })).toBeLessThan(stepRank({ type: "DO" }));
  });

  it("each mode's words never name another mode's places (D322, D324)", () => {
    for (const m of ["sea", "air", "land"] as Mode[]) {
      const t = modeTerms(m);
      for (const w of Object.values(t)) expect(OTHER_MODES_WORDS[m].exec(w.en)?.[0]).toBeUndefined();
    }
    expect(modeTerms("air").theAgent.en).toBe("the airline's cargo agent");
  });

  it("the agent issues the delivery order on the consignee bank's release it recorded, by air (D328)", () => {
    const released = air({ bankHold: { bank: "severny", released: { at: "2026-11-09T23:30:00.000Z", ref: "STB-ACC-26-1227", by: "p-x" } } });
    const w = issueDeliveryWords(st, released).en;
    expect(w).toContain("released the goods to");
    expect(w).toContain("STB-ACC-26-1227");
    expect(w).not.toMatch(/air waybill is presented/);
    // before the release: what the air waybill calls for, its bank's release named
    expect(issueDeliveryWords(st, air({ bankHold: { bank: "severny" } })).en).toMatch(/release of the bank the air waybill names as consignee/);
  });

  it("the airline's cargo agent is never asked whether its agent sends its documents (D348)", () => {
    const s = air({ agent: "kac", forwarder: "fwd" });
    expect(handOverAskWords(s, "kac").en).toBe("Does another company send your documents for you?");
    expect(handOverAskWords(s, "fwd").en).toMatch(/such as your agent\?$/);
    expect(handOverAskWords(s, s.exporter).en).toMatch(/such as your forwarder\?$/);
  });

  it("the importer reads its own acts at the bank as its own (D325)", () => {
    const s = air(), set = { id: "set-1", shipment: s.id, docs: [], drawee: { pay: true, at: AT, on: AT, by: "p-sokolova" } } as unknown as BankSet;
    // (the day it marked it is on the row's line under it, with who: not said again in its heading, run K3 on Test)
    expect(draweeSaidWords(st, s, set, false, s.importer)!.en).toBe("You marked the draft accepted");
    expect(draweeSaidWords(st, s, set, false, s.importer)!.ar).toBe("علّمتم الكمبيالة مقبولة");
    // the bank reads the importer by name
    expect(draweeSaidWords(st, s, set, false, "severny")!.en).toMatch(/marked the draft accepted$/);
    expect(draweeSaidWords(st, s, set, false, "severny")!.en).not.toMatch(/^You/);
    // a day it says it did it, other than the day it marked it: said
    const earlier = { ...set, drawee: { ...set.drawee!, on: "2026-09-01T09:00:00.000Z" } } as BankSet;
    expect(draweeSaidWords(st, s, earlier, false, s.importer)!.en).toMatch(/^You marked the draft accepted on 1 Sept? 2026$/);
  });

  it("a company's link page, signed out, never names the company as someone else (D326)", () => {
    const s = st.shipments[0], o = st.orgs[s.exporter];
    const w = linkClosedWords(st, s, o).signedOut;
    expect(w.title.en).not.toContain(o.short.en);
    expect(w.sub.en).toContain(s.id);
  });

  it("customs' notice is counted in Moscow days, and none is said once with its day (D330)", () => {
    // reached the post at 01:00 Moscow time on the day the goods land at 23:00: 22 hours, the same day
    const s = air({ eta: "2026-11-10T20:00:00.000Z", customs: { ...st.shipments[0].customs, sharedAt: "2026-11-09T22:00:00.000Z", reachedAt: "2026-11-09T22:00:00.000Z" } });
    expect(noticeDays(s)).toBe(0);
    const f = packFactsCard(st, s, Date.parse("2026-11-10T21:00:00.000Z"));
    expect(f.notice.en).toBe("None: it reached you on 10 Nov 2026, the day the goods arrived");
    expect(f.sent).toBeUndefined();
    // two days' notice: the count and the day it was sent
    const early = air({ eta: "2026-11-12T08:00:00.000Z", customs: { ...st.shipments[0].customs, sharedAt: "2026-11-09T22:00:00.000Z" } });
    expect(noticeDays(early)).toBe(2);
    expect(packFactsCard(st, early, Date.parse(AT)).sent?.en).toBe("sent 10 Nov 2026");
  });

  it("packing list lines under one code count against their own invoice line, not the first (#216)", () => {
    const line = (desc: string, qty: number, unitPrice: number) => ({ hs: "8302420000", desc: { en: desc, ar: desc }, qty, unit: "PCE", unitPrice, value: qty * unitPrice, origin: "CN" }) as unknown as Line;
    const inv = { lines: [line("Steel shelf brackets, adjustable, zinc plated", 2400, 2.1), line("Steel cabinet hinges and drawer runners", 1800, 2.52)] } as unknown as Doc;
    // named by its description
    const pl = { lines: [line("Steel cabinet hinges and drawer runners", 900, 0), line("Steel shelf brackets, adjustable, zinc plated", 1200, 0)] } as unknown as Doc;
    expect(lotOf(inv, pl)!.map((x) => [x.of, x.line.qty, x.line.value])).toEqual([[1, 900, 2268], [0, 1200, 2520]]);
    // no description in common: by its place among the lines under that code
    const plain = { lines: [line("Item A", 100, 0), line("Item B", 50, 0)] } as unknown as Doc;
    expect(lotOf(inv, plain)!.map((x) => x.of)).toEqual([0, 1]);
  });

  it("the e-mail asking for documents says what to upload (D329)", () => {
    expect(MAIL.documents_asked.ask?.en).toMatch(/^Upload what is asked above to the file in Sila\./);
  });

  it("two documents all in agree in Arabic (D331)", () => {
    expect(stepDocsWords(2).allIn.ar).toBe("مستندان، كلاهما مقدّم");
    expect(stepDocsWords(1).allIn.ar).toBe("مستند واحد، مقدّم");
  });
});
