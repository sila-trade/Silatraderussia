import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { itemFor } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { importerBanksCard } from "@core/bank-card";
import { creditPending } from "@core/bank";
import { stepsOf } from "@core/process";
import { canAskAnotherBank } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { bankSpace, linkLive, seesDoc } from "@core/view";
import { withdrawnWords } from "@core/link-words";

// The importer may ask another bank for its credit until one is issued (the owner, 6 November: "is anyone restricted
// from it? No"): a credit binds its issuing bank only from issue (UCP 600 Art. 7(b)), and nothing binds the applicant
// to the bank it asked first. The first bank's request leaves its desk, withdrawn by the applicant.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0418";
const imp = { org: "gulf", person: "p-fatima" };
const FIRST = { name: "Burgan Bank", email: "tf@burgan.example", country: "KW" };
const OTHER = { name: "Industrial and Commercial Bank of China", email: "lc@kw.icbc.com.cn", country: "KW" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const credit = () => file().checklist.find((i) => i.type === "LC")!;
const bankBy = (email: string) => Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === email)!;

beforeEach(() => {
  resetEnv(); st = seed(AT); setEnv({ fabricate: false });
  const s = file();
  s.payment = "lc";
  s.checklist.push(itemFor(st.rules.find((r) => r.id === "P-LC")!, s));
});

describe("asking another bank for the credit", () => {
  it("withdraws the request from the first bank and asks the other with what the first was sent", () => {
    const sent = file().checklist.find((i) => i.doc && i.type !== "MANDATE")!.doc!;
    COMMANDS.nameBank(st, imp, FILE, FIRST);
    COMMANDS.shareWithBank(st, imp, FILE, FIRST, [sent], [credit().key]);
    const first = bankBy(FIRST.email).id;
    expect(credit().owner).toBe(first);
    expect(canAskAnotherBank(st, file(), imp)).toBe(true);
    expect(importerBanksCard(st, file(), "gulf", imp)!.banks.find((x) => x.bank === first)?.another).toBe(true);
    // and beside the letter of credit step, under way, in "How this import goes" (guide.tsx; the owner, 8 November)
    expect(stepsOf(file(), Date.parse(AT), !creditPending(st, file()), st.bankSets ?? [], st.docs).find((x) => x.key === "credit")?.state).toBe("now");
    // the same bank again is no move
    expect(() => COMMANDS.askAnotherBank(st, imp, FILE, first)).toThrow(expect.objectContaining({ code: "same_bank" }));
    COMMANDS.askAnotherBank(st, imp, FILE, OTHER);
    const other = bankBy(OTHER.email).id;
    // the other bank is the file's bank, asked for the credit, with the document the first was sent
    expect(file().bank).toBe(other);
    expect(credit().owner).toBe(other);
    expect(bankSpace(st, file(), other)?.keys).toContain(credit().key);
    expect(seesDoc(st, file(), other, sent)).toBe(true);
    // the first: its space closed and the documents it was sent no longer open to it
    expect(bankSpace(st, file(), first)).toBeUndefined();
    expect((file().releases ?? []).filter((r) => r.to.includes(first)).every((r) => r.closed)).toBe(true);
    expect(file().events.some((e) => /withdrew its request for the letter of credit from Burgan Bank/.test(e.action.en))).toBe(true);
    expect(importerBanksCard(st, file(), "gulf", imp)!.banks.find((x) => x.bank === first)?.another).toBeFalsy();
    // its link says the request was withdrawn, not only that the link no longer works (D244); the other's opens
    const reqOf = (bank: string) => st.requests.filter((r) => r.shipment === FILE && r.to === bank).at(-1)!;
    expect(linkLive(file(), reqOf(first), Date.parse(AT))).toBe("withdrawn");
    expect(linkLive(file(), reqOf(other), Date.parse(AT))).toBe("live");
    expect(withdrawnWords().sub.en).toMatch(/^The importer withdrew its request/);
  });

  it("isn't offered once the credit is issued, nor before it was asked of a bank", () => {
    expect(canAskAnotherBank(st, file(), imp)).toBe(false);
    COMMANDS.nameBank(st, imp, FILE, FIRST);
    // named but not asked yet: naming another bank is enough
    expect(canAskAnotherBank(st, file(), imp)).toBe(false);
    COMMANDS.shareWithBank(st, imp, FILE, FIRST, [], [credit().key]);
    expect(canAskAnotherBank(st, file(), imp)).toBe(true);
    // the bank issued it: bound by it from issue, another bank only once it is cancelled
    const first = bankBy(FIRST.email).id, lc = credit();
    st.docs["doc-lc-test"] = { ...st.docs[file().checklist.find((i) => i.doc)!.doc!], id: "doc-lc-test", type: "LC", number: "LC-1", submittedBy: first };
    file().docs.push("doc-lc-test");
    lc.doc = "doc-lc-test"; lc.state = "checked";
    expect(canAskAnotherBank(st, file(), imp)).toBe(false);
    expect(() => COMMANDS.askAnotherBank(st, imp, FILE, OTHER)).toThrow(expect.objectContaining({ code: "not_now" }));
  });
});
