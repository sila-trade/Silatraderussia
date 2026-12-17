import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { docsWithBank } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { canRecordGuarantee, canReturnGuarantee, bankActFrom, exemptionFrom } from "@core/policy";
import { approveBlockers, billAtBank, refusals, submitBlockers } from "@core/procedure";
import { heldByBank, isActionable } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { bankKeeps, bankSpace, viewFor } from "@core/view";
import { observe } from "@core/workflow/trace";

// The goods arrive before the original bills of lading, still with the importer's bank under a credit or a collection:
// the bank issues its shipping guarantee to the carrier, and the shipping agent issues the delivery order against it
// instead of an original (КТМ РФ ст. 147, 158; common bank practice, TRADE-FLOWS P4.x). The importer records it under
// the bank's reference; the broker declares from the copies, the importer undertaking to customs to produce the
// originals (ТК ЕАЭС ст. 108). Once the bank releases the originals, one goes to the agent, which
// returns the guarantee to the bank.

const AT = "2026-10-01T09:00:00.000Z", ARRIVED = Date.parse("2026-10-08T09:00:00.000Z");
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, broker = { org: "deklarant", person: "p-belov" };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const meFor = (org: string, v: State) => {
  const p = Object.values(v.people).find((x) => x.org === org)!;
  return { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
};
const planOf = (org: string, at = ARRIVED) => { const v = viewFor(st, org); return planFor(v.shipments.find((s) => s.id === FILE)!, meFor(org, v), at, EN); };
const codes = (org: { org: string; person: string }) => approveBlockers(st, file(), org).map((b) => b.code);

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("the bank's shipping guarantee", () => {
  it("is offered to the importer once the goods are in and the original bills are still with its bank", () => {
    // a credit with Severny Kapital Bank, not on Sila: the original bills come to the importer once it settles there
    expect(docsWithBank(st, file())).toMatchObject({ bank: "severny", ask: "settle" });
    // (not before the goods are in)
    setEnv({ now: () => Date.parse(AT) });
    expect(canRecordGuarantee(st, file(), imp)).toBe(false);
    setEnv({ now: () => ARRIVED });
    expect(canRecordGuarantee(st, file(), imp)).toBe(true);
    expect(canRecordGuarantee(st, file(), broker)).toBe(false);
    expect([planOf("kap").primary?.kind, planOf("kap").secondary?.kind]).toContain("guarantee");
    // until then the delivery order waits for an original; the declaration doesn't wait for the bank (ТК ЕАЭС ст. 80
    // п. 6, ст. 108 п. 3: made on the copies the file holds)
    expect(billAtBank(st, file()).map((b) => b.code)).toEqual(["bill_at_bank"]);
    expect(codes(broker)).not.toContain("bank_documents");
  });

  it("is recorded once by the importer under the bank's reference: the delivery order and the declaration go ahead on it", () => {
    setEnv({ now: () => ARRIVED });
    expect(() => COMMANDS.recordGuarantee(st, broker, FILE, "QB-SG-77")).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    expect(() => COMMANDS.recordGuarantee(st, imp, FILE, " ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    expect(() => COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77", "2099-01-01")).toThrow(expect.objectContaining({ code: "bad_day" }));
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77", "2026-10-07T12:00:00.000Z");
    expect(file().guarantee).toMatchObject({ bank: "severny", ref: "QB-SG-77", by: imp.person, on: "2026-10-07T12:00:00.000Z" });
    expect(file().events.some((e) => /recorded Severny Kapital Bank's shipping guarantee to the carrier.*QB-SG-77/.test(e.action.en))).toBe(true);
    // the delivery order no longer waits for an original bill
    expect(billAtBank(st, file())).toEqual([]);
    // the broker approves from the copies, as it could before the guarantee
    expect(refusals(approveBlockers(st, file(), broker)).map((b) => b.code)).not.toContain("bank_documents");
    // the workflow reads it as what the delivery order and the approval may follow
    expect([...observe(st, file(), ARRIVED)]).toContain("guarantee");
    // the broker is told, without the bank's name, and sees the guarantee without it
    const told = st.notices.find((n) => n.org === "deklarant" && n.title.en.endsWith(`bank issued a shipping guarantee · ${FILE}`));
    expect(told?.body.en).toMatch(/QB-SG-77/);
    expect(told?.body.en).not.toMatch(/Severny/);
    const seen = viewFor(st, "deklarant").shipments.find((s) => s.id === FILE)!;
    expect(seen.guarantee).toMatchObject({ ref: "QB-SG-77" });
    expect(seen.guarantee?.bank).toBeUndefined();
    expect(codes(broker)).toEqual(approveBlockers(viewFor(st, "deklarant"), seen, broker).map((b) => b.code));
    // customs doesn't see it
    expect(viewFor(st, "fts").shipments.find((s) => s.id === FILE)?.guarantee).toBeUndefined();
    // once
    expect(canRecordGuarantee(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-78")).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("is given back once the bank releases the originals and one is handed to the agent", () => {
    setEnv({ now: () => ARRIVED });
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77");
    // nothing to give back before the delivery order is in against it
    expect(canReturnGuarantee(st, file(), imp)).toBe(false);
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered ??= AT;
    // nor while the bank still holds the originals: the importer settles and records its release first
    expect(canReturnGuarantee(st, file(), imp)).toBe(false);
    expect(planOf("kap").primary?.kind).toBe("bankRelease");
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    expect(canReturnGuarantee(st, file(), imp)).toBe(true);
    expect(canReturnGuarantee(st, file(), broker)).toBe(false);
    const p = planOf("kap");
    expect(p.primary?.kind).toBe("guaranteeBack");
    expect(p.title).toMatch(/^Hand an original bill of lading to/);
    COMMANDS.returnGuarantee(st, imp, FILE);
    expect(file().guarantee?.back?.by).toBe(imp.person);
    expect(file().events.some((e) => /An original bill of lading was handed to .*, which gave Severny Kapital Bank's shipping guarantee \(QB-SG-77\) back to /.test(e.action.en))).toBe(true);
    // once; the bank isn't on Sila, so Sila tells it nothing
    expect(() => COMMANDS.returnGuarantee(st, imp, FILE)).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(st.notices.some((n) => n.org === "severny")).toBe(false);
    expect(planOf("kap").primary?.kind).not.toBe("guaranteeBack");
    // the guarantee back in its hands, the importer returns it to its bank (the owner, 6 November)
    expect(planOf("kap").primary?.kind).toBe("guaranteeToBank");
    COMMANDS.returnGuaranteeToBank(st, imp, FILE);
    expect(file().guarantee?.returned?.by).toBe(imp.person);
    // the bank, working on the file through its link (the credit is its), records it cancelled there, once
    expect(() => COMMANDS.cancelGuarantee(st, imp, FILE)).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.cancelGuarantee(st, { org: "severny", person: "p-romanova" }, FILE);
    expect(file().guarantee?.cancelled?.by).toBe("p-romanova");
    expect(st.notices.some((n) => n.org === "kap" && n.title.en === `Severny Kapital Bank cancelled its shipping guarantee · ${FILE}`)).toBe(true);
    expect(() => COMMANDS.cancelGuarantee(st, { org: "severny", person: "p-romanova" }, FILE)).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("stands on the issuing bank's own screen until it comes back, whatever else the bank has done on the file", () => {
    setEnv({ now: () => ARRIVED });
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77");
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered ??= AT;
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    // (its part isn't done while the guarantee is out: it waits for it to come back; manual run E7 read "Your part on this
    // file is done" over it)
    expect(planOf("severny")).toMatchObject({ tone: "wait", title: "Waiting for shipping guarantee QB-SG-77 to come back" });
    expect(planOf("severny").body).toMatch(/against your shipping guarantee QB-SG-77 of .*\. It stands until an original bill of lading is handed in in its place\. Once it is back with you, cancel it and record it\.$/);
    COMMANDS.returnGuarantee(st, imp, FILE);
    // (an original handed in: the agent gives it back to the importer, which returns it to the bank; the owner, 6 November)
    expect(planOf("severny").body).not.toMatch(/stands until/);
    expect(planOf("severny").body).toMatch(/An original bill of lading was handed to .* on .*, which gave your shipping guarantee QB-SG-77 back to .* to return to you\. Once it is back with you, cancel it and record it\.$/);
    // (working on the file through its link, it records the cancellation there)
    expect(planOf("severny")).toMatchObject({ tone: "wait", primary: { kind: "guaranteeCancel" } });
  });

  it("keeps the file before the issuing bank after its space closes, until the guarantee comes back", () => {
    setEnv({ now: () => ARRIVED });
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77");
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered ??= AT;
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    // its part on the credit is over and, its space's month past, no space is open to it: the file stays before it for
    // its guarantee
    // (as a bank on Sila records its own release: its part on the credit ends, and its space with its month)
    file().bankSettled = new Date(ARRIVED).toISOString();
    st.requests.find((r) => r.shipment === FILE && r.to === "severny")!.until = new Date(ARRIVED - 86_400_000).toISOString();
    expect(bankSpace(st, file(), "severny")).toBeUndefined();
    expect(bankKeeps(st, file(), "severny")).toBe(true);
    COMMANDS.returnGuarantee(st, imp, FILE);
    // (still the bank's until it is back with it: a bank outside Sila cancels it in its own system once it is)
    expect(bankKeeps(st, file(), "severny")).toBe(true);
    COMMANDS.returnGuaranteeToBank(st, imp, FILE);
    // a bank working on the file from its link keeps it before it until it records it cancelled there
    expect(bankKeeps(st, file(), "severny")).toBe(true);
    COMMANDS.cancelGuarantee(st, { org: "severny", person: "p-romanova" }, FILE);
    expect(bankKeeps(st, file(), "severny")).toBe(false);
  });

  it("the shipping agent on Sila issues the delivery order against it, and may record the original it took", () => {
    setEnv({ now: () => ARRIVED });
    file().agent = "gma";
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.owner = "gma";
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77");
    const told = st.notices.find((n) => n.org === "gma" && /^Severny Kapital Bank issued a shipping guarantee for .+ · /.test(n.title.en));
    expect(told?.body.en).toMatch(/Guarantee QB-SG-77 stands in for an original bill of lading/);
    const p = planOf("gma");
    expect(p.title).toMatch(/^Issue the delivery order for/);
    expect(p.body).toMatch(/against Severny Kapital Bank's shipping guarantee QB-SG-77, in place of an original bill of lading/);
    // (issued by the agent: a document the agent's own view keeps)
    const inv = st.docs[file().checklist.find((i) => i.type === "INV")!.doc!];
    st.docs["doc-do-test"] = { ...inv, id: "doc-do-test", type: "DO", number: "DO-77", issuer: "gma", submittedBy: "gma" };
    file().docs.push("doc-do-test");
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered ??= AT;
    // the agent holds the guarantee until an original is handed in, and is told so
    const holding = planOf("gma");
    expect([holding.title, holding.primary?.kind]).toEqual(["Waiting for an original bill of lading", "message"]);
    expect(holding.body).toMatch(/against Severny Kapital Bank's shipping guarantee QB-SG-77 of .*, and hold it until an original bill of lading is handed in\. Once the bank releases the original bills/);
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    const agent = { org: "gma", person: Object.values(st.people).find((x) => x.org === "gma" && !x.left)!.id };
    expect(canReturnGuarantee(st, file(), agent)).toBe(true);
    expect(planOf("gma").primary?.kind).toBe("guaranteeBack");
    COMMANDS.returnGuarantee(st, agent, FILE);
    expect(st.notices.some((n) => n.org === "kap" && n.title.en.endsWith(`gave the shipping guarantee back to you · ${FILE}`) && /took an original bill of lading for Severny Kapital Bank's guarantee QB-SG-77: return the guarantee to the bank, which cancels it/.test(n.body.en))).toBe(true);
    // its part done, said so with the guarantee it gave back, never "nothing needed"
    const back = planOf("gma");
    expect([back.tone, back.title]).toEqual(["done", "An original bill of lading was handed in"]);
    expect(back.body).toMatch(/^An original bill of lading was handed in to you on .*, and you gave Severny Kapital Bank's shipping guarantee QB-SG-77 back to .*\.$/);
  });

  it("stands in for the release of goods consigned to the bank: the bill to its order, as a credit's often is", () => {
    setEnv({ now: () => ARRIVED });
    file().bankHold = { bank: "severny" };
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    expect(heldByBank(file())).toBe(true);
    expect(isActionable(dlv, file(), ARRIVED)).toBe(false);
    expect(canRecordGuarantee(st, file(), imp)).toBe(true);
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-77");
    // the agent delivers against it: nothing holds the delivery order for the bank's release
    expect(heldByBank(file())).toBe(false);
    expect(isActionable(dlv, file(), ARRIVED)).toBe(true);
    expect(submitBlockers(st, file(), imp, dlv).map((b) => b.code)).not.toContain("bank_release");
  });

  it("isn't for a bill that needs no original", () => {
    setEnv({ now: () => ARRIVED });
    file().originals = { ...file().originals!, how: "telex" };
    expect(canRecordGuarantee(st, file(), imp)).toBe(false);
    file().originals = { ...file().originals!, how: "bank" };
    file().billKind = "swb";
    expect(canRecordGuarantee(st, file(), imp)).toBe(false);
  });
});

describe("a guarantee bears the day its bank issued it (manual run 13, M150)", () => {
  it("from the bill of lading's date, though the file was opened after it; never before the bill", () => {
    setEnv({ now: () => ARRIVED });
    const s = file(), bl = s.checklist.find((i) => i.type === "BL")!;
    // the file opened in Sila after the goods sailed and the bank issued its guarantee
    st.docs[bl.doc!].date = "2026-09-20T00:00:00.000Z";
    s.createdAt = "2026-10-08T06:00:00.000Z";
    expect(bankActFrom(st, s)).toBe("2026-09-20");
    expect(() => COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-78", "2026-09-19T12:00:00.000Z")).toThrow(expect.objectContaining({ code: "bad_day" }));
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-78", "2026-10-07T12:00:00.000Z");
    expect(file().guarantee).toMatchObject({ ref: "QB-SG-78", on: "2026-10-07T12:00:00.000Z" });
  });
  it("a body's exemption likewise from the invoice it rests on, where the file was opened after it", () => {
    const s = file(), inv = s.checklist.find((i) => i.type === "INV" && i.doc);
    s.createdAt = "2026-10-08T06:00:00.000Z";
    if (inv) { st.docs[inv.doc!].date = "2026-09-15T00:00:00.000Z"; expect(exemptionFrom(st, s)).toBe("2026-09-15"); }
    // (an invoice after the opening leaves the opening the floor)
    if (inv) { st.docs[inv.doc!].date = "2026-10-09T00:00:00.000Z"; expect(exemptionFrom(st, s)).toBe("2026-10-08"); }
    expect(inv).toBeTruthy();
  });
});

describe("once the guarantee frees the goods, the bank's release no longer holds the declaration (manual run 13, M151)", () => {
  it("the importer's lead asks for the release without saying the broker declares on it, and says where the guarantee stands", () => {
    setEnv({ now: () => ARRIVED });
    expect(planOf("kap").body).toMatch(/so that .* can declare the goods/);
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-79", "2026-10-07T12:00:00.000Z");
    const p = planOf("kap");
    expect(p.primary?.kind).toBe("bankRelease");
    expect(p.body).not.toMatch(/can declare the goods/);
    expect(p.body).toMatch(/QB-SG-79/);
    expect(codes(broker)).not.toContain("bank_documents");
  });
  it("names its bank as the guarantor where the file carries none (paid in advance, the bank not on Sila)", () => {
    setEnv({ now: () => ARRIVED });
    file().agent = "gma"; file().broker = "deklarant";
    file().checklist.find((i) => i.type === "DO")!.owner = "gma";
    COMMANDS.recordGuarantee(st, imp, FILE, "NBK-SG-26");
    file().guarantee!.bank = undefined;
    // the agent's delivery order: the broker collects it against the importer's bank's guarantee, never "its" (the broker's)
    expect(planOf("gma").body).toMatch(/collects it against the importer's bank's shipping guarantee NBK-SG-26/);
    const dlv = file().checklist.find((i) => i.type === "DO")!;
    dlv.doc = "doc-do-test"; dlv.state = "checked"; file().guarantee!.delivered ??= AT;
    COMMANDS.recordBankRelease(st, imp, FILE, "NBK-REL-1");
    file().bank = undefined;
    // the importer hands an original in for its bank's guarantee: never named as the guarantor itself
    const p = planOf("kap");
    expect(p.primary?.kind).toBe("guaranteeBack");
    expect(p.body).toMatch(/shipping guarantee NBK-SG-26 from your bank\./);
  });
});
