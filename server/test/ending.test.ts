import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { agencyDecides, deciders, decisionOf } from "@core/agency";
import { endingOf, workingDaysAfter } from "@core/ending";
import { addBankingDays, bankOpenFrom } from "@core/bank";
import { CALENDAR } from "@core/home";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// After the declaration the file goes on to the goods free to sell (docs/build/STAGE-B-PLAN.md §4.3): each
// body's decision, customs' release and the gate pass, the goods received, then the holds that outlast the release and
// the dated obligations of the bodies that act once the goods are here. The importer and its broker record each step
// with the reference the body or system gave it, a body's decision from its notice: an agency on Sila only views
// (docs/build/MVP-PLAN.md §1), and nothing waits on it.

const AT = "2026-10-01T09:00:00.000Z";
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
/** A file for these goods, declared and filed in the customs system, arriving in ten days. */
const filed = (codes: string[]) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "BR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
    codes, payment: "open", billKind: "paper", etd: day(-10), eta: day(10), share: true, broker: "tpartner" })) as string;
  const s = file(id);
  if (s.awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  s.declaration = { ...s.declaration, state: "filed", approvedAt: AT, approvedBy: "p-orlov", tempNo: "T-26-0001", filedAt: AT, duty: { amount: 120 } };
  return id;
};
const steps = (id: string) => endingOf(st, file(id)).map((x) => `${x.id}:${x.state}`);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

const BEEF = ["0201300004"];

describe("the file's ending", () => {
  it("is nothing before the declaration, and goes on to the goods free to sell once it is filed", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "BR", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: BEEF, payment: "open", billKind: "paper", share: true, broker: "tpartner" })) as string;
    expect(endingOf(st, file(id))).toEqual([]);
    // beef: Rosselkhoznadzor's decision at the border post (on Sila), then customs' release
    const f = filed(BEEF);
    expect(steps(f)).toEqual(["decision:ru-rsn:now", "release:later", "gate:later", "delivered:later", "free:later"]);
  });

  it("each step is recorded by the importer or its broker with its reference, in order, until the goods are free to sell", () => {
    const id = filed(BEEF);
    // the duty is paid in the customs system, part of its release: Sila only estimates it, before the filing
    expect(() => COMMANDS.recordStep(st, imp, id, "duty", { ref: "FTS-PAY-26-5512" })).toThrow(expect.objectContaining({ code: "no_such_step" }));
    // Rosselkhoznadzor's desk has the file but only views it: its decision is refused there, and the broker records it
    // from its notice
    file(id).customs = { ...file(id).customs, shared: true, reachedAt: AT, agencies: ["rsn"] };
    expect(() => COMMANDS.recordOutcome(st, { org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn")!.id }, id, "released", "RSN-26-0918"))
      .toThrow(expect.objectContaining({ code: "view_only" }));
    COMMANDS.recordStep(st, broker, id, "decision:ru-rsn", { ref: "RSN-26-0918", kind: "released" });
    expect(steps(id)).toContain("release:now");
    COMMANDS.recordAfterFiling(st, broker, id, "release", { ref: "10228020/011026/5077810" });
    COMMANDS.recordStep(st, broker, id, "gate", { ref: "PP-26-4410" });
    expect(steps(id)).toContain("delivered:now");
    const notices = st.notices.length;
    COMMANDS.recordStep(st, imp, id, "delivered", {});
    expect(steps(id).at(-1)).toBe("free:done");
    // the importer and its broker hear it once
    const free = st.notices.slice(0, st.notices.length - notices).filter((n) => n.title.en === `Free to sell · ${id}`);
    expect(free.map((n) => n.org).sort()).toEqual(["gorizont", "tpartner"]);
  });

  it("reads a body's decision as the broker recorded it wherever the file says what the bodies decided", () => {
    const id = filed(BEEF);
    const rsn = deciders(st, file(id)).find((x) => x.id === "ru-rsn")!;
    expect(decisionOf(st, file(id), rsn)).toBeUndefined();
    COMMANDS.recordStep(st, broker, id, "decision:ru-rsn", { ref: "RSN-26-0918", kind: "released" });
    // customs' list and its agencies card, the importer's and the broker's plan, and the file's events read it from here
    expect(decisionOf(st, file(id), rsn)).toMatchObject({ kind: "released", ref: "RSN-26-0918", by: "p-orlov", from: "record" });
    expect(agencyDecides(st, file(id)).en).toMatch(/decided: import allowed \(RSN-26-0918\)/i);
  });

  it("the supplier can't record a step, nor anyone before the filing; a step is recorded once, with a reference", () => {
    const id = filed(BEEF);
    expect(() => COMMANDS.recordStep(st, supplier, id, "decision:ru-rsn", { ref: "X-123", kind: "released" })).toThrow(expect.objectContaining({ code: "not_yours" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:ru-rsn", { kind: "released" })).toThrow(expect.objectContaining({ code: "bad_number" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:ru-rsn", { ref: "RSN-1" })).toThrow(expect.objectContaining({ code: "no_kind" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "release", { ref: "REL-1" })).toThrow(expect.objectContaining({ code: "no_such_step" }));
    COMMANDS.recordStep(st, imp, id, "decision:ru-rsn", { ref: "RSN-1", kind: "released" });
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:ru-rsn", { ref: "RSN-2", kind: "released" })).toThrow(expect.objectContaining({ code: "already_recorded" }));
    const other = filed(BEEF);
    file(other).declaration.state = "approved";
    expect(() => COMMANDS.recordStep(st, imp, other, "decision:ru-rsn", { ref: "RSN-3", kind: "released" })).toThrow(expect.objectContaining({ code: "not_yours" }));
  });

  it("a refusal recorded from the body's notice turns the ending to the re-export or the destruction", () => {
    const id = filed(BEEF);
    COMMANDS.recordStep(st, broker, id, "decision:ru-rsn", { ref: "RSN-26-0115", kind: "refused" });
    expect(steps(id).at(-1)).toBe("disposal:now");
    COMMANDS.recordAfterFiling(st, broker, id, "reexport", { ref: "RX-26-0042" });
    expect(steps(id).at(-1)).toBe("disposal:done");
  });

  it("counts working days by the home country's weekend, Saturday and Sunday", () => {
    // Thursday 1 October: ten working days run to Thursday 15 October; Friday 2 October's next working day is Monday 5
    expect(workingDaysAfter("2026-10-01T09:00:00.000Z", 10).slice(0, 10)).toBe("2026-10-15");
    expect(workingDaysAfter("2026-10-02T09:00:00.000Z", 1).slice(0, 10)).toBe("2026-10-05");
    // a day off in the year's production calendar is closed, a Saturday worked in exchange open (QA CF-01), for the banks'
    // days as for the offices': from Wednesday 30 December 2026 the next working day is Monday 11 January 2027 (31
    // December moved by Decree 1466, the New Year holidays); Saturday 20 February 2027 is worked, its day off moved to
    // Monday 22 February (Decree 1187); 11 May 2026 is off for Victory Day on a Saturday (ТК РФ ст. 112 ч. 2)
    expect(CALENDAR["2027"].source).toContain("ru-pp-1187-2026");
    expect(workingDaysAfter("2026-12-30T09:00:00.000Z", 1).slice(0, 10)).toBe("2027-01-11");
    expect(workingDaysAfter("2027-02-18T09:00:00.000Z", 2).slice(0, 10)).toBe("2027-02-20");
    expect(addBankingDays("2027-02-19T09:00:00.000Z", 2).slice(0, 10)).toBe("2027-02-24");
    expect(bankOpenFrom("2026-05-09T09:00:00.000Z").slice(0, 10)).toBe("2026-05-12");
  });
});
