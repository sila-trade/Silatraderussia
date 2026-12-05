import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { approveBlockers, refusals } from "@core/procedure";
import { declarationCard } from "@core/declaration-card";
import { isLicensed } from "@core/roles";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A document the declaration is made from that a person sent back for correction holds the broker's approval until the
// corrected one is in: the value and the goods declared come from it (WTO Valuation Agreement Art. 1). One a check sent
// back for a difference that isn't a plain error only flags: the broker may approve without it (engine.ts holdsApproval).
// The walks reach this only on some openings, so it is held here on its own.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((x) => x.id === id)!;
const actorOf = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const invoice = (s: Shipment) => s.checklist.find((i) => i.type === "INV")!;
const codes = (s: Shipment) => approveBlockers(st, s, actorOf(s.broker!)).map((b) => b.code);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a document out for correction, at the broker's approval", () => {
  // the air shipment of spices: its declaration prepared, the supplier's invoice in and checked
  const ID = "SF-26-0398";

  it("holds the approval when a person sent it back, named once and not again as missing", () => {
    const s = file(ID);
    expect(s.declaration.state).toBe("draft");
    expect(invoice(s).state).toBe("checked");
    COMMANDS.returnItem(st, actorOf(s.broker!), ID, invoice(s).key, { en: "The unit price of line 2 is wrong" });
    const f = file(ID);
    expect(invoice(f).state).toBe("needs_correction");
    const held = refusals(approveBlockers(st, f, actorOf(f.broker!)));
    expect(held.filter((b) => b.code === "correction_open")).toHaveLength(1);
    expect(held.find((b) => b.code === "correction_open")!.reason.en).toMatch(/commercial invoice is back with .+ for correction\. Approve the declaration once the corrected one is in/i);
    expect(codes(f)).not.toContain("missing");
  });

  it("only flags when a check sent it back for a difference", () => {
    const f = file(ID);
    const it_ = invoice(f);
    it_.state = "needs_correction";
    it_.reason = { en: "The weights differ from the packing list" };
    expect(it_.returnedBy).toBeUndefined();
    const all = approveBlockers(st, f, actorOf(f.broker!));
    expect(all.map((b) => b.code)).not.toContain("correction_open");
    expect(all.find((b) => b.code === "flagged")?.reason.en).toMatch(/The weights differ from the packing list\. Sila asked .+ for a corrected commercial invoice/);
    expect(refusals(all).some((b) => b.code === "flagged")).toBe(false);
  });

  // the broker's sheet reads the signing from its own view of the file: a plain error on a document the importer hasn't
  // sent it yet is the server's refusal all the same, so the sheet holds the signing and says why, never "every document
  // is in and checked" over a refusal (LB-09: an invoice already on another file, flagged before it was sent on)
  it("a plain error on a document the broker isn't sent yet holds the signing on its sheet too, with the true reason", () => {
    const f = file(ID), inv = invoice(f), doc = inv.doc!;
    for (const r of f.releases ?? []) r.docs = r.docs.filter((d) => d !== doc);
    f.checks.push({ key: "duplicate", label: { en: "Documents not used on another file" }, state: "fail", detail: { en: "The commercial invoice is already on SF-26-01003", ru: "Коммерческий инвойс уже есть в досье SF-26-01003" }, docs: [doc], reused: [doc] });
    inv.state = "needs_correction"; inv.reason = { en: "It is on another file" };
    const a = actorOf(f.broker!), server = refusals(approveBlockers(st, f, a));
    expect(server.some((b) => b.code === "plain_error")).toBe(true);
    const v = viewFor(st, f.broker!), vf = v.shipments.find((x) => x.id === ID)!;
    expect(refusals(approveBlockers(v, vf, a)).map((b) => b.code)).toEqual(server.map((b) => b.code));
    const sign = declarationCard(v, vf, a).sign!;
    expect(sign.held.map((x) => x.ru).join(" ")).toMatch(/уже есть в досье SF-26-01003/);
    expect(sign.lead.ru).not.toMatch(/^Все документы получены и проверены/);
    // (and the document is said once, by what holds it: never flagged beside it as differing from the others)
    expect(sign.flagged.map((x) => x.ru).join(" ")).not.toMatch(/расходится с другими документами|It is on another file|находится в другом досье/);
    expect(v.shipments.find((x) => x.id === ID)!.checks.find((c) => c.key === "duplicate")?.reused).toEqual([]);
  });

  // a refusal before the declaration is prepared holds the one-go signing as well: its button is off, the refusal said
  // above it (LB-09: the button was live over a refusal the server then gave)
  it("a refusal before preparing turns the signing off, with its reason", () => {
    const f = file("SF-26-0416");
    expect(f.declaration.state).toBe("not_ready");
    const signer = Object.values(st.people).find((p) => p.org === f.broker && !p.left && isLicensed(p))!;
    const a = { org: f.broker!, person: signer.id };
    f.cancelled = { at: AT, by: "p-akuznetsov", reason: { en: "Order withdrawn" } } as never;
    const c = declarationCard(st, f, a), sign = c.sign!;
    // (nothing held at the approval, which isn't reached: the refusal is the preparing's)
    expect(c.data.held).toEqual([]);
    expect(sign.blocked).toBe(true);
    expect(sign.lead.en).toMatch(/cancel/i);
  });
});
