import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { agencyDecides, deciders, decisionOf } from "@core/agency";
import { endingOf, workingDaysAfter } from "@core/ending";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// After the declaration the file goes on to the goods free to sell (docs/build/STAGE-B-PLAN.md §4.3): each
// body's decision, customs' release and the gate pass, the goods received, then the holds that outlast the release and
// the dated obligations of the bodies that act once the goods are here. The importer and its broker record each step
// with the reference the body or system gave it, a body's decision from its notice: an agency on Sila only views
// (docs/build/MVP-PLAN.md §1), and nothing waits on it.

const AT = "2026-10-01T09:00:00.000Z";
const day = (n: number) => new Date(Date.parse(AT) + n * 86_400_000).toISOString();
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-khalid" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
/** A file for these goods, declared and filed in the customs system, arriving in ten days. */
const filed = (codes: string[]) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "IN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
    codes, payment: "open", billKind: "paper", etd: day(-10), eta: day(10), share: true, broker: "mirqab" }) as string;
  const s = file(id);
  if (s.awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  s.declaration = { ...s.declaration, state: "filed", approvedAt: AT, approvedBy: "p-khalid", tempNo: "T-26-0001", filedAt: AT, duty: { amount: 120 } };
  return id;
};
const steps = (id: string) => endingOf(st, file(id)).map((x) => `${x.id}:${x.state}`);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

describe("the file's ending", () => {
  it("is nothing before the declaration, and goes on to the goods free to sell once it is filed", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "IN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["841810000000"], payment: "open", billKind: "paper", share: true, broker: "mirqab" }) as string;
    expect(endingOf(st, file(id))).toEqual([]);
    // fridges: PAI's decision (on Sila), and the ozone approval's body, EPA, not on Sila
    const f = filed(["841810000000"]);
    expect(steps(f)).toEqual(["decision:pai:now", "decision:epa:now", "release:later", "gate:later", "delivered:later", "free:later"]);
  });

  it("each step is recorded by the importer or its broker with its reference, in order, until the goods are free to sell", () => {
    const id = filed(["841810000000"]);
    // the duty is paid in the customs system, part of its release: Sila only estimates it, before the filing
    expect(() => COMMANDS.recordStep(st, imp, id, "duty", { ref: "KGAC-PAY-26-5512" })).toThrow(expect.objectContaining({ code: "no_such_step" }));
    // PAI's desk has the file but only views it: its release is refused there, and the broker records PAI's decision
    // from its notice, as it does EPA's (not on Sila)
    file(id).customs = { ...file(id).customs, shared: true, reachedAt: AT, agencies: ["pai"] };
    expect(() => COMMANDS.recordOutcome(st, { org: "pai", person: Object.values(st.people).find((p) => p.org === "pai")!.id }, id, "released", "PAI-CA-26-0918"))
      .toThrow(expect.objectContaining({ code: "view_only" }));
    COMMANDS.recordStep(st, broker, id, "decision:pai", { ref: "PAI-CA-26-0918", kind: "released" });
    COMMANDS.recordStep(st, broker, id, "decision:epa", { ref: "EPA-OZ-26-114", kind: "released" });
    expect(steps(id)).toContain("release:now");
    COMMANDS.recordAfterFiling(st, broker, id, "release", { ref: "REL-26-77810" });
    COMMANDS.recordStep(st, broker, id, "gate", { ref: "KPA-GP-26-4410" });
    expect(steps(id)).toContain("delivered:now");
    const notices = st.notices.length;
    COMMANDS.recordStep(st, imp, id, "delivered", {});
    expect(steps(id).at(-1)).toBe("free:done");
    // the importer and its broker hear it once
    const free = st.notices.slice(0, st.notices.length - notices).filter((n) => n.title.en === `Free to sell · ${id}`);
    expect(free.map((n) => n.org).sort()).toEqual(["gulf", "mirqab"]);
  });

  it("reads a body's decision as the broker recorded it wherever the file says what the bodies decided", () => {
    const id = filed(["841810000000"]);
    const pai = deciders(st, file(id)).find((x) => x.id === "pai")!;
    expect(decisionOf(st, file(id), pai)).toBeUndefined();
    COMMANDS.recordStep(st, broker, id, "decision:pai", { ref: "PAI-CA-26-0918", kind: "released" });
    // customs' list and its agencies card, the importer's and the broker's plan, and the file's events read it from here
    expect(decisionOf(st, file(id), pai)).toMatchObject({ kind: "released", ref: "PAI-CA-26-0918", by: "p-khalid", from: "record" });
    expect(agencyDecides(st, file(id)).en).toMatch(/decided: released \(PAI-CA-26-0918\)/i);
  });

  it("the supplier can't record a step, nor anyone before the filing; a step is recorded once, with a reference", () => {
    const id = filed(["841810000000"]);
    expect(() => COMMANDS.recordStep(st, supplier, id, "decision:epa", { ref: "X-123", kind: "released" })).toThrow(expect.objectContaining({ code: "not_yours" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:epa", { kind: "released" })).toThrow(expect.objectContaining({ code: "bad_number" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:epa", { ref: "EPA-1" })).toThrow(expect.objectContaining({ code: "no_kind" }));
    expect(() => COMMANDS.recordStep(st, imp, id, "release", { ref: "REL-1" })).toThrow(expect.objectContaining({ code: "no_such_step" }));
    COMMANDS.recordStep(st, imp, id, "decision:epa", { ref: "EPA-1", kind: "released" });
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:epa", { ref: "EPA-2", kind: "released" })).toThrow(expect.objectContaining({ code: "already_recorded" }));
    file(id).declaration.state = "approved";
    expect(() => COMMANDS.recordStep(st, imp, id, "decision:pai", { ref: "PAI-1", kind: "released" })).toThrow(expect.objectContaining({ code: "not_yours" }));
  });

  it("a refusal recorded from the body's notice turns the ending to the re-export or the destruction", () => {
    const id = filed(["841810000000"]);
    COMMANDS.recordStep(st, broker, id, "decision:epa", { ref: "EPA-OZ-26-115", kind: "refused" });
    expect(steps(id).at(-1)).toBe("disposal:now");
    COMMANDS.recordAfterFiling(st, broker, id, "reexport", { ref: "RX-26-0042" });
    expect(steps(id).at(-1)).toBe("disposal:done");
  });

  it("a body's decision means what its law says, whoever recorded it: the Ministry of Health's release keeps the goods in the licensed warehouse until its permission to circulate", () => {
    // medicines, with the Ministry on Sila (viewing) or not: the same steps, recorded by the broker from its notices
    for (const onSila of [false, true]) {
      st = seed(AT);
      if (onSila) COMMANDS.addOrg(st, { org: "sila", person: Object.values(st.people).find((p) => st.orgs[p.org]?.kind === "operator")!.id }, { kind: "agency", body: "moh", email: "drugs@moh.example" });
      const id = filed(["300410000001"]);
      COMMANDS.recordStep(st, broker, id, "decision:moh", { ref: "MOH-R-1", kind: "released" });
      expect(endingOf(st, file(id)).find((x) => x.id === "decision:moh")?.done.en).toMatch(/licensed warehouse/);
      expect(steps(id)).toContain("hold:moh:held");
      COMMANDS.recordAfterFiling(st, broker, id, "release", { ref: "REL-1" });
      COMMANDS.recordStep(st, broker, id, "gate", { ref: "GP-1" });
      COMMANDS.recordStep(st, imp, id, "delivered", {});
      expect(steps(id).at(-1)).toBe("free:later");
      COMMANDS.recordStep(st, broker, id, "hold:moh", { ref: "MOH-C-1", kind: "released" });
      expect(steps(id)).toContain("hold:moh:done");
      expect(steps(id).at(-1)).toBe("free:done");
    }
  });

  it("a release under undertaking, recorded from the body's notice, holds the goods until its results; results that refuse them turn the ending to re-export or destruction", () => {
    // biscuits: PAFN's release under undertaking pending the results
    const id = filed(["190531000000"]);
    COMMANDS.recordStep(st, broker, id, "decision:pafn", { ref: "PAFN-T-1", kind: "temporary" });
    expect(steps(id)).toContain("decision:pafn:done");
    expect(steps(id)).toContain("hold:pafn:held");
    COMMANDS.recordStep(st, broker, id, "hold:pafn", { ref: "PAFN-LAB-1", kind: "refused" });
    expect(steps(id).at(-1)).toBe("disposal:now");
  });

  it("the bodies that act once the goods are here: the printed-matter deposit within ten working days of receipt, the antiquity report within three days of arrival", () => {
    const books = filed(["490199190000"]);
    COMMANDS.recordStep(st, imp, books, "decision:moinfo", { ref: "MOI-P-1", kind: "released" });
    COMMANDS.recordAfterFiling(st, broker, books, "release", { ref: "REL-1" });
    COMMANDS.recordStep(st, broker, books, "gate", { ref: "GP-1" });
    COMMANDS.recordStep(st, imp, books, "delivered", { on: "2026-10-01" });
    const deposit = endingOf(st, file(books)).find((x) => x.id === "deposit")!;
    // received Thursday 1 October: ten working days, the Friday-Saturday weekends aside, run to Thursday 15 October
    expect([deposit.state, deposit.due?.slice(0, 10)]).toEqual(["now", workingDaysAfter("2026-10-01T09:00:00.000Z", 10).slice(0, 10)]);
    expect(workingDaysAfter("2026-10-01T09:00:00.000Z", 10).slice(0, 10)).toBe("2026-10-15");
    COMMANDS.recordStep(st, imp, books, "deposit", { ref: "DEP-26-1" });
    expect(steps(books).at(-1)).toBe("free:done");
    const antiques = filed(["970610000000"]);
    const report = endingOf(st, file(antiques)).find((x) => x.id === "antiquity")!;
    expect(report.due?.slice(0, 10)).toBe(day(13).slice(0, 10));
  });
});
