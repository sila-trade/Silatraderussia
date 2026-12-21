import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { declStage } from "@core/engine";
import { resetEnv } from "@core/env";
import { canPrepare, refusals, signingAheadBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { ACT_RULES } from "@core/workflow/act-rules";
import { actsNow, leadAct } from "@core/workflow/acts";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// An authorised signatory's signing prepares and approves in one go: what would hold the approval once prepared holds
// the signing of a declaration not yet prepared, on its lead as on its sheet (RA-142: the lead said to sign while the
// sheet said it wasn't ready, the freight invoice missing).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const by = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  const s = file(), bl = s.checklist.find((i) => i.type === "BL")!;
  FORM.submitDocument(st, by(bl.owner), FILE, bl.key, { name: "BL-0412.pdf", size: 1000 }, "link", undefined, { number: "BL-0412", date: AT.slice(0, 10), consignee: s.importer });
  for (const i of s.checklist) if (i.type !== "DO") {
    if (!i.doc) { const id = `DOC-${i.type}-${FILE}`; st.docs[id] = { id, type: i.type, number: `${i.type}-0412`, shipment: FILE, issuer: i.owner, submittedBy: i.owner, at: AT } as never; i.doc = id; }
    i.state = "checked"; i.held = undefined;
  }
  s.checks = []; s.openElsewhere = undefined;
  COMMANDS.releaseDocuments(st, by(s.importer), FILE, [s.broker!], s.checklist.filter((i) => i.type !== "DO" && i.type !== "MANDATE").map((i) => i.doc!));
});

const approveOffered = () => { const s = file(); return ACT_RULES["declaration.approve"](st, s, by(s.broker!), Date.parse(AT)); };

describe("signing a declaration not yet prepared", () => {
  it("is offered when nothing would hold the prepared declaration, and not while a document it is made from is missing", () => {
    const s = file();
    expect(declStage(s)).toBe("not_ready");
    expect(refusals(signingAheadBlockers(st, s, by(s.broker!)))).toEqual([]);
    expect(approveOffered()).toBe(true);
    const inv = s.checklist.find((i) => i.type === "INV")!;
    inv.doc = undefined; inv.state = "to_submit";
    expect(canPrepare(st, s, by(s.broker!))).toBe(true);
    expect(refusals(signingAheadBlockers(st, s, by(s.broker!))).length).toBeGreaterThan(0);
    expect(approveOffered()).toBe(false);
    // (and its lead: in, but still with the importer to send on, the broker's signing waits on the importer, as the sheet
    // and the rule say; RA2 file 4, where the lead said to sign while the sheet said the waybill wasn't sent on)
    inv.doc = `DOC-INV-${FILE}`; inv.state = "checked"; inv.held = true;
    expect(refusals(signingAheadBlockers(st, s, by(s.broker!))).map((b) => b.code)).toEqual(["not_released"]);
    expect(approveOffered()).toBe(false);
    expect(actsNow(st, s, Date.parse(AT)).find((x) => x.act.id === "declaration.approve")?.state).toBe("waiting");
    const lead = leadAct(st, s, Date.parse(AT), s.broker!);
    expect(lead.tone === "do" && lead.act.act.id === "declaration.approve").toBe(false);
    inv.held = undefined;
    expect(actsNow(st, s, Date.parse(AT)).find((x) => x.act.id === "declaration.approve")?.state).toBe("open");
    // (the same on the whole file, where the server works out the acts and nothing is marked held: a document in but not
    // yet sent on to the broker holds the signing until the importer sends it; RA2 file 7)
    const id = `DOC-INV2-${FILE}`;
    st.docs[id] = { ...st.docs[inv.doc!], id, number: "INV-0412-2" } as never; inv.doc = id;
    expect(refusals(signingAheadBlockers(st, s, by(s.broker!))).map((b) => b.code)).toEqual(["not_released"]);
    expect(actsNow(st, s, Date.parse(AT)).find((x) => x.act.id === "declaration.approve")?.state).toBe("waiting");
    const lead2 = leadAct(st, s, Date.parse(AT), s.broker!);
    expect(lead2.tone === "do" && lead2.act.act.id === "declaration.approve").toBe(false);
    COMMANDS.releaseDocuments(st, by(s.importer), FILE, [s.broker!], [id]);
    expect(actsNow(st, s, Date.parse(AT)).find((x) => x.act.id === "declaration.approve")?.state).toBe("open");
  });
});
