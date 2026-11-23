import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { agencyFiles } from "@core/agency";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// In the MVP the agencies only view (docs/build/MVP-PLAN.md §1): each desk gets its files at their time and shows them as
// the product will, and every act of an agency is refused, so nothing in the trade's or the broker's path can wait on
// one. A body's decision reaches the file as the broker records it from the body's notice, and the agency sees its own.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
const RICE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["1006302100"], payment: "open" as const, billKind: "paper" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const rsn = () => ({ org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn")!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });
// agencies on Sila and what follows the filing: built for a later stage, off in the MVP (env.ts)
beforeEach(() => { setEnv({ agencies: true, afterFiling: true }); });

/** Rice, its documents in and the goods shipped, sent on as they come: the file reaches Rosselkhoznadzor's desk. */
function sentIn() {
  const id = COMMANDS.createShipment(st, imp, { ...RICE, share: true, broker: "tpartner" }) as string;
  const s = file(id);
  if (s.awaitingBroker) COMMANDS.acceptShipment(st, broker, id);
  for (const t of ["INV", "PL", "PHYTO", "BL"]) {
    const it = file(id).checklist.find((i) => i.type === t)!;
    const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by === supplier ? "link" : "member", undefined, { number: `${t}-1` });
  }
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
}

describe("agencies only view", () => {
  it("the desk gets the file at its time and shows it; every act of the agency is refused, with where it acts", () => {
    const id = sentIn();
    expect(agencyFiles(st, st.orgs.rsn).map((s) => s.id)).toContain(id);
    const acts: [string, () => unknown][] = [
      ["check", () => COMMANDS.markAgencyChecked(st, rsn(), id)],
      ["plan", () => COMMANDS.planAgency(st, rsn(), id, "sample")],
      ["ask for documents", () => COMMANDS.askDocuments(st, rsn(), id, [{ type: "PL", text: { en: "A corrected one", ar: "نسخة مصحّحة" } }])],
      ["ask a question", () => COMMANDS.askQuestion(st, rsn(), id, { en: "Which cold store?", ar: "أي مخزن مبرد؟" })],
      ["record its outcome", () => COMMANDS.recordOutcome(st, rsn(), id, "released", "RSN-R-1")],
      ["set when files reach it", () => COMMANDS.setBackstop(st, { org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn" && st.people[p.id]?.admin)?.id ?? rsn().person }, 10)],
    ];
    for (const [what, act] of acts) expect(act, what).toThrow(expect.objectContaining({ code: "view_only" }));
    // customs still asks
    const officer = { org: "fts", person: Object.values(st.people).find((p) => p.org === "fts")!.id };
    expect(() => COMMANDS.askQuestion(st, officer, id, { en: "Which vessel?", ar: "ما السفينة؟" })).not.toThrow();
  });

  it("the agency sees its own decision as the broker recorded it, and nothing else of what follows the declaration", () => {
    const id = sentIn();
    const s = file(id);
    s.declaration = { ...s.declaration, state: "filed", approvedAt: AT, approvedBy: "p-orlov", tempNo: "T-26-0001", filedAt: AT, duty: { amount: 120 } };
    COMMANDS.recordStep(st, broker, id, "decision:ru-rsn", { ref: "RSN-R-26-1", kind: "released" });
    const seen = viewFor(st, "rsn").shipments.find((x) => x.id === id)!;
    expect(Object.keys(seen.after ?? {})).toEqual(["decision:ru-rsn"]);
    // and its desk counts it decided
    expect(agencyFiles(st, st.orgs.rsn).find((x) => x.id === id)).toBeTruthy();
  });
});

describe("agencies set aside after a file reached a desk (the files on Sila from before)", () => {
  it("the desk gets no notice and its people no e-mail: none of them can open it", () => {
    const id = sentIn();
    expect(file(id).customs.agencies).toContain("rsn");
    const officer = rsn().person;
    // what it had before, unread and addressed to its officer
    st.notices.unshift({ id: "N-RSN-OLD", ws: "agency", org: "rsn", person: officer, at: "2026-10-01T10:00:00.000Z", title: { en: "Your question was answered", ar: "أُجيب عن سؤالكم" }, body: { en: "The certificate follows", ar: "تتبع الشهادة" }, href: `/agency/file/?id=${id}`, read: false });
    setEnv({ agencies: false, afterFiling: false });
    const notices = st.notices.filter((n) => n.org === "rsn").length, mails = st.mails.length;
    COMMANDS.cancelShipment(st, imp, id, "Order cancelled by the buyer");
    expect(st.notices.filter((n) => n.org === "rsn").length).toBe(notices);
    COMMANDS.sendDigests(st, { org: "sila", person: "p-grigorieva" });
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "rsn")).toEqual([]);
    // the broker still hears of it
    expect(st.notices.some((n) => n.org === "tpartner" && n.title.en.includes(id))).toBe(true);
  });
});
