import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { docsWithBank } from "@core/bank";
import { presentedCard } from "@core/bank-card";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { canRecordBankRelease, canRecordBankReleaseFromNotice } from "@core/policy";
import { approveBlockers } from "@core/procedure";
import { stepsOf } from "@core/process";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { viewFor } from "@core/view";
import { observe } from "@core/workflow/trace";
import { leadAct } from "@core/workflow/acts";

// A bank not on Sila works in its own system: it examines the documents, the importer settles there, and the bank
// releases them to it (the bill of lading endorsed, its release letter). Nothing in Sila records that unless the importer
// does, under the bank's reference; the broker approves the declaration from the copies meanwhile (procedure.ts docsAtBank). A
// bank on Sila records its release itself, and the importer may still record it from the bank's notice: the file never
// waits on a bank acting on Sila (docs/build/MVP-PLAN.md §1).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, broker = { org: "deklarant", person: "p-belov" };
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const meFor = (org: string, v: State) => {
  const p = Object.values(v.people).find((x) => x.org === org)!;
  return { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
};

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("the release by a bank not on Sila", () => {
  it("follows the documents: not before the transport document is in, and never on an eBL, whose title passes in Sila", () => {
    const bl = file().checklist.find((i) => i.type === "BL")!;
    const doc = bl.doc;
    // the bank releases the documents presented to it, the bill among them: none in yet, nothing to release
    bl.doc = undefined;
    expect(canRecordBankRelease(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    bl.doc = doc;
    expect(canRecordBankRelease(st, file(), imp)).toBe(true);
    // an eBL: the bank endorses it to the importer in Sila, which is the release; nothing for the importer to record
    file().billKind = "ebl";
    expect(canRecordBankRelease(st, file(), imp)).toBe(false);
    expect(canRecordBankReleaseFromNotice(st, file(), imp)).toBe(false);
  });

  it("once customs has the declaration, marking the release leads the importer before settling with the bank", () => {
    // (the file's work ends at customs' release; the bank's release stays in the list below it: the owner, 21 December 2026)
    const lead = () => { const l = leadAct(st, file(), Date.parse(AT), imp.org); return "act" in l ? l.act.act.id : l.tone; };
    expect(lead()).toBe("bank.settle");
    // (the goods in, the declaration signed and in customs' hands, as the broker's own acts leave it)
    file().eta = "2026-09-30T09:00:00.000Z";
    expect(lead()).toBe("bank.settle");
    file().declaration = { ...file().declaration, state: "approved", approvedAt: AT };
    expect(lead()).toBe("release.record");
  });

  it("is recorded by the importer under the bank's reference; the broker approves from the copies all along", () => {
    expect(st.orgs[file().bank!].member).toBe(false);
    expect(docsWithBank(st, file())).toMatchObject({ bank: file().bank, ask: "settle" });
    // (the declaration doesn't wait for the bank: made on the copies the file holds, ТК ЕАЭС ст. 80 п. 6, ст. 108 п. 3)
    expect(approveBlockers(st, file(), broker).map((b) => b.code)).not.toContain("bank_documents");
    // the importer's to record, not the broker's
    expect(canRecordBankRelease(st, file(), imp)).toBe(true);
    expect(canRecordBankRelease(st, file(), broker)).toBe(false);
    expect(() => COMMANDS.recordBankRelease(st, broker, FILE, "QB-REL-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    // with the bank's reference, on a day from the file's opening to today
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "  ")).toThrow(expect.objectContaining({ code: "no_ref" }));
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1", "2099-01-01")).toThrow(expect.objectContaining({ code: "bad_day" }));
    const payment = () => stepsOf(file(), Date.parse(AT), true, st.bankSets).find((x) => x.key === "payment")?.state;
    expect(payment()).not.toBe("done");
    // (the bill to the bank's order, as the credit asks: the goods are its to release, by endorsing the bill it releases)
    file().bankHold = { bank: file().bank! };
    expect([...observe(st, file(), Date.parse(AT))]).not.toContain("goods:free");
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    expect(file().bankRelease).toMatchObject({ bank: file().bank, ref: "QB-REL-1", by: imp.person });
    // the import's payment step is done: the bank released the documents
    expect(payment()).toBe("done");
    expect(docsWithBank(st, file())).toBeUndefined();
    expect(approveBlockers(st, file(), broker).map((b) => b.code)).not.toContain("bank_documents");
    expect(file().events.some((e) => /recorded that Severny Kapital Bank released the documents to it.*QB-REL-1/.test(e.action.en))).toBe(true);
    // the workflow reads it as the bank's release, after what that release follows
    expect([...observe(st, file(), Date.parse(AT))]).toEqual(expect.arrayContaining(["set:sent", "bank:complying", "importer:honoured", "bank:released", "goods:free"]));
    // once
    expect(canRecordBankRelease(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-2")).toThrow(expect.objectContaining({ code: "not_now" }));
    // the broker reads that the documents are out of the bank, not the bank's reference
    const b = viewFor(st, "deklarant").shipments.find((s) => s.id === FILE)!;
    expect(b.bankRelease).toBeUndefined();
    expect(b.bankDocs).toBe(false);
    expect(docsWithBank(viewFor(st, "deklarant"), b)).toBeUndefined();
  });

  it("where the bank is on Sila it records the release itself: the importer's record is refused while the set lies with it (В-25); a paper set at a bank off Sila is recorded", () => {
    // (the bank off Sila: the importer records, as above)
    expect(canRecordBankReleaseFromNotice(st, file(), imp)).toBe(true);
    st.orgs[file().bank!].member = true;
    // nothing presented to it on Sila yet: it doesn't have them to release
    expect(canRecordBankReleaseFromNotice(st, file(), imp)).toBe(false);
    st.bankSets = [...(st.bankSets ?? []), { id: "BDS-TEST", shipment: FILE, to: file().bank!, docs: file().checklist.filter((i) => i.owner === "siam" && i.doc).map((i) => i.doc!), presentedAt: AT, by: "p-somchai" } as never];
    expect(canRecordBankReleaseFromNotice(st, file(), imp)).toBe(false);
    st.bankSets!.find((x) => x.id === "BDS-TEST")!.received = { at: AT, by: "p-x" } as never;
    // the set with the bank on Sila, its originals in: the bank's act is the record, the importer's is refused
    expect(canRecordBankRelease(st, file(), imp)).toBe(false);
    expect(canRecordBankReleaseFromNotice(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(file().bankRelease).toBeUndefined();
  });

  it("while a bank on Sila holds the documents, the importer waits on it: no release of its own to record (В-25)", () => {
    st.orgs[file().bank!].member = true;
    const s = file();
    COMMANDS.resolveReview(st, { org: "siam", person: "p-somchai" }, "RV-0415-COO");
    st.bankSets = [...(st.bankSets ?? []), { id: "BDS-TEST", shipment: FILE, to: s.bank!, docs: s.checklist.filter((i) => i.owner === "siam" && i.doc).map((i) => i.doc!), presentedAt: AT, by: "p-somchai", received: { at: AT, by: "p-x" } } as never];
    const v = viewFor(st, "kap"), p = planFor(v.shipments.find((x) => x.id === FILE)!, meFor("kap", v), Date.parse(AT), EN as never);
    expect(p.tone).toBe("wait");
    expect(p.secondary?.kind).not.toBe("bankRelease");
  });

  it("is the importer's next step once the seller's documents are in, presented outside Sila", () => {
    const planOf = () => { const v = viewFor(st, "kap"); return planFor(v.shipments.find((s) => s.id === FILE)!, meFor("kap", v), Date.parse(AT), EN as never); };
    const coo = file().checklist.find((i) => i.type === "COO")!;
    COMMANDS.resolveReview(st, { org: "siam", person: "p-somchai" }, "RV-0415-COO");
    expect(coo.state).toBe("checked");
    expect((st.bankSets ?? []).some((x) => x.shipment === FILE)).toBe(false);
    const p = planOf();
    expect(p).toMatchObject({ tone: "do", title: "Settle with Severny Kapital Bank to receive the documents", primary: { kind: "bankRelease" } });
    // (the bank issued the credit from its link: it isn't told it isn't on Sila, and settles here or in its own system)
    expect(p.body).toMatch(/^The bank is examining the documents presented under your letter of credit\. .*record the release with the bank's reference/);
    expect(p.body).not.toMatch(/isn't on Sila/);
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    // the documents are the importer's: nothing more waits on the bank
    expect(planOf().primary?.kind).not.toBe("bankRelease");
    expect(planOf().title).not.toMatch(/Settle with|Waiting for the (originals|presentation)|examining/);
  });

  it("once recorded, the importer's step no longer waits on a set presented in Sila", () => {
    // the seller presented its documents to the bank's link, and the bank recorded nothing there
    const s = file();
    COMMANDS.resolveReview(st, { org: "siam", person: "p-somchai" }, "RV-0415-COO");
    st.bankSets = [...(st.bankSets ?? []), { id: "BDS-TEST", shipment: FILE, to: s.bank!, docs: s.checklist.filter((i) => i.owner === "siam" && i.doc).map((i) => i.doc!), presentedAt: AT, by: "p-somchai" } as never];
    const planOf = () => { const v = viewFor(st, "kap"); return planFor(v.shipments.find((x) => x.id === FILE)!, meFor("kap", v), Date.parse(AT), EN as never); };
    // the bank releases the originals it holds: still with the seller, there is nothing to release (matrix run, 7 December)
    expect(canRecordBankRelease(st, file(), imp)).toBe(false);
    expect(planOf().primary?.kind).not.toBe("bankRelease");
    st.bankSets.find((x) => x.id === "BDS-TEST")!.originalsSent = { at: AT, by: "p-somchai", courier: "DHL", ref: "1234567890" };
    // (the bank's own page from its link: the documents are before it, in its own system,
    // never "your part is done"; fish and strips runs, 17 December)
    const bankPlan = () => { const v = viewFor(st, s.bank!); return planFor(v.shipments.find((x) => x.id === FILE)!, { ...meFor(s.bank!, v), licensed: false, via: "link" } as never, Date.parse(AT), EN as never); };
    expect(bankPlan().title).not.toMatch(/Your part on this file is done/);
    expect(planOf()).toMatchObject({ title: "Settle with Severny Kapital Bank to receive the documents", primary: { kind: "bankRelease" } });
    COMMANDS.recordBankRelease(st, imp, FILE, "QB-REL-1");
    expect(planOf().title).not.toMatch(/Settle with|Waiting for the (originals|presentation)|examining/);
    expect(bankPlan().title).not.toMatch(/presented to you|Record the originals/);
    // nor does its presentation still wait for the originals there (fish run, 17 December)
    const v = viewFor(st, s.bank!);
    expect(presentedCard(v as never, v.shipments.find((x) => x.id === FILE)!, s.bank!)?.sets.map((x) => x.todo)).toEqual([undefined]);
  });

  it("isn't offered while a document of the seller's is still owed", () => {
    const coo = file().checklist.find((i) => i.type === "COO")!;
    COMMANDS.returnItem(st, imp, FILE, coo.key, { en: "The consignee isn't the one on the credit" });
    const v = viewFor(st, "kap"), p = planFor(v.shipments.find((s) => s.id === FILE)!, meFor("kap", v), Date.parse(AT), EN as never);
    expect(p.primary?.kind).not.toBe("bankRelease");
  });
});
