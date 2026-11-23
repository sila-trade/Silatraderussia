import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { itemFor, paperOf } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { bankJoined } from "@core/policy";
import { planFor } from "@core/plan";
import { creditRequestGoes, nameBankWords } from "@core/bank-words";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { bankSpace, seesDoc, viewFor } from "@core/view";

// The importer's bank works through a link, like a supplier: an exchange space the importer opens on one file, with
// the documents it shares and those it asks the bank to upload (a letter of credit), until the space closes. The bank
// has no workspace and decides nothing in Sila.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0418";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
const BANK = { name: "Sberbank", email: "tf@sberbank.example", country: "RU" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const bankOrg = () => Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === BANK.email)!;
/** two of the documents on the file (the company's own papers are its account's, not the file's) */
const onFile = (n: number) => file().checklist.filter((i) => i.doc && i.type !== "MANDATE")[n].doc!;
const credit = () => file().checklist.find((i) => i.type === "LC")!;

beforeEach(() => {
  resetEnv(); st = seed(AT);
  // paid by letter of credit: the importer owes its copy of the credit
  const s = file();
  s.payment = "lc";
  s.checklist.push(itemFor(st.rules.find((r) => r.id === "P-LC")!, s));
});

// what Sila tells a party to do on the file now, as its screens show it
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (org: string) => {
  const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: v.orgs[org].kind === "broker" ? "broker" : "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(v.shipments.find((x) => x.id === FILE)!, me, Date.parse(AT), words as never);
};

describe("the importer's exchange space with its bank", () => {
  it("shares what the importer picks and asks the bank for the credit, by a link the importer sends it", () => {
    const cr = onFile(0), il = onFile(1);
    const token = COMMANDS.shareWithBank(st, imp, FILE, BANK, [cr], [credit().key]);
    const bank = bankOrg();
    expect(bank).toMatchObject({ kind: "bank", member: false, verified: "unverified" });
    const space = bankSpace(st, file(), bank.id)!;
    expect(space).toMatchObject({ token, to: bank.id, from: "gorizont", via: "link", keys: [credit().key] });
    expect(Date.parse(space.until!) - Date.now()).toBeGreaterThan(29 * 864e5);
    // a bank not on Sila hears of it from the importer, who sends it the link: Sila doesn't e-mail it, and the importer's
    // next step is to send it; the broker reads that the importer sends it
    expect(bankJoined(st, file(), bank.id)).toBe(false);
    expect(st.mails.some((m) => m.to === bank.id)).toBe(false);
    // (here the seller's documents are in already: settling with the bank leads, its link beside it)
    expect(planOf("gorizont")).toMatchObject({ primary: { kind: "bankRelease" }, secondary: { kind: "share", request: space.id } });
    expect(() => COMMANDS.requestItems(st, imp, FILE, bank.id, [credit().key])).toThrow(expect.objectContaining({ code: "send_the_link" }));
    // the bank sees what was shared, and nothing else on the file (Russia licenses no importer: no import licence goes
    // with a request for a credit)
    expect(paperOf(st, "gorizont", "IL")).toBeUndefined();
    expect(seesDoc(st, file(), bank.id, cr)).toBe(true);
    expect(seesDoc(st, file(), bank.id, il)).toBe(false);
    expect(Object.keys(viewFor(st, bank.id).docs).sort()).toEqual([cr]);
    // it owes the credit now, and uploads it from its link
    expect(credit().owner).toBe(bank.id);
    FORM.submitDocument(st, { org: bank.id, person: `p-${bank.id}` }, FILE, credit().key, { name: "lc.pdf", size: 1000 }, "link");
    const lc = credit().doc!;
    expect(st.docs[lc]).toMatchObject({ type: "LC", submittedBy: bank.id });
    expect(seesDoc(st, file(), "gorizont", lc)).toBe(true);
    expect(seesDoc(st, file(), "tpartner", lc)).toBe(false);
    // working on the file from its link, it has joined it: Sila e-mails it what follows
    expect(bankJoined(st, file(), bank.id)).toBe(true);
    // the same e-mail again is the same bank and the same space
    expect(COMMANDS.shareWithBank(st, imp, FILE, BANK, [il], [])).toBe(token);
    expect(st.mails[0]).toMatchObject({ to: bank.id, email: BANK.email, token, shipment: FILE });
    expect(Object.values(st.orgs).filter((o) => o.kind === "bank" && o.email === BANK.email)).toHaveLength(1);
    expect(seesDoc(st, file(), bank.id, il)).toBe(true);
  });

  it("before a bank is named, the step says what goes to it with the request, as naming it says; never how the bank works (manual run E5, F30)", () => {
    delete file().bank;
    const p = planOf("gorizont")!;
    expect(p.title).toMatch(/^Name your bank for the letter of credit/);
    // (one sentence, the step's and the bank's choice: a bank on Sila issues the credit from its account, one off Sila
    // through its link, and nothing is known of it before it is named)
    const goes = creditRequestGoes(file());
    expect(p.body).toBe(goes.en);
    expect(nameBankWords(file()).body.en.endsWith(goes.en)).toBe(true);
    expect(p.body).not.toMatch(/link/);
  });

  it("names a bank by an address at that bank, so its link and its signing code reach the bank", () => {
    const cr = onFile(0);
    setEnv({ fabricate: false });
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, { name: "Sberbank", email: "sber.tf@gmail.com", country: "RU" }, [cr], [])).toThrow(expect.objectContaining({ code: "not_the_banks_email" }));
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, { name: "Sberbank", email: "tf@notsberbank.ru", country: "RU" }, [cr], [])).toThrow(expect.objectContaining({ code: "not_the_banks_email" }));
    COMMANDS.shareWithBank(st, imp, FILE, { name: "Sberbank", email: "TradeFinance@Sberbank.ru", country: "RU" }, [cr], []);
    expect(Object.values(st.orgs).some((o) => o.kind === "bank" && o.email.toLowerCase() === "tradefinance@sberbank.ru")).toBe(true);
    // a branch's subdomain is the bank's too
    COMMANDS.nameBank(st, imp, FILE, { name: "ICBC Bank (Moscow)", email: "lc@icbcmoscow.ru", country: "RU" });
  });

  it("in a sandbox, Sila's test bank is listed and reached at any e-mail; never outside one", () => {
    setEnv({ fabricate: false });
    const test = { name: "Sila Test Bank", email: "lc-desk@mailbox.dev", country: "RU" };
    expect(() => COMMANDS.nameBank(st, imp, FILE, test)).toThrow(expect.objectContaining({ code: "bank_not_licensed" }));
    setEnv({ sandbox: true });
    COMMANDS.nameBank(st, imp, FILE, test);
    expect(st.orgs[file().bank!]?.email).toBe("lc-desk@mailbox.dev");
    // a licensed bank still only at its own domain
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, { name: "Sberbank", email: "sber.tf@gmail.com", country: "RU" }, [onFile(0)], [])).toThrow(expect.objectContaining({ code: "not_the_banks_email" }));
  });

  it("is the importer's alone, for documents it sees and documents it owes", () => {
    const cr = onFile(0);
    expect(() => COMMANDS.shareWithBank(st, broker, FILE, BANK, [cr], [])).toThrow(expect.objectContaining({ code: "not_importer" }));
    const supplierOwes = file().checklist.find((i) => i.owner !== "gorizont" && !i.doc)!;
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, BANK, [], [supplierOwes.key])).toThrow(expect.objectContaining({ code: "not_askable" }));
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, BANK, [], [])).toThrow(expect.objectContaining({ code: "nothing_shared" }));
    // a company that isn't a bank can't be named as one
    expect(() => COMMANDS.shareWithBank(st, imp, FILE, "ningbo", [cr], [])).toThrow(expect.objectContaining({ code: "not_a_bank" }));
  });

  it("closes: the bank no longer sees what was shared, and what it owed is the importer's again", () => {
    const cr = onFile(0);
    COMMANDS.shareWithBank(st, imp, FILE, BANK, [cr], [credit().key]);
    const bank = bankOrg();
    COMMANDS.closeBankSpace(st, imp, FILE, bank.id);
    expect(bankSpace(st, file(), bank.id)).toBeUndefined();
    expect(seesDoc(st, file(), bank.id, cr)).toBe(false);
    expect(credit().owner).toBe("gorizont");
    expect(() => COMMANDS.closeBankSpace(st, broker, FILE, bank.id)).toThrow(expect.objectContaining({ code: "not_importer" }));
  });

  it("runs out after its days, but the bank issuing the credit keeps its link while the credit runs", () => {
    const cr = onFile(0);
    COMMANDS.shareWithBank(st, imp, FILE, BANK, [cr], [credit().key]);
    const bank = bankOrg(), key = credit().key;
    const later = Date.now() + 31 * 864e5;
    setEnv({ now: () => later });
    // what was shared with it stays its own while its role on the credit runs, past the space's days
    expect(seesDoc(st, file(), bank.id, cr)).toBe(true);
    // the credit is its to issue and amend while the credit runs (UCP 600 Art. 10)
    expect(file().bank).toBe(bank.id);
    expect(bankSpace(st, file(), bank.id)).toBeDefined();
    // the importer closing it ends it
    COMMANDS.closeBankSpace(st, imp, FILE, bank.id);
    expect(bankSpace(st, file(), bank.id)).toBeUndefined();
    expect(seesDoc(st, file(), bank.id, cr)).toBe(false);
    expect(() => FORM.submitDocument(st, { org: bank.id, person: `p-${bank.id}` }, FILE, key, { name: "lc.pdf", size: 1000 }, "link")).toThrow();
  });
});
