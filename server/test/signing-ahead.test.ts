import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { declStage } from "@core/engine";
import { resetEnv } from "@core/env";
import { canPrepare, refusals, signingAheadBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { ACT_RULES } from "@core/workflow/act-rules";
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
  });
});
