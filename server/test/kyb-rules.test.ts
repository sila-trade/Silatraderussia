import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, onBoardYet, type Diligenced } from "@core/actions";
import { docOf, runChecks } from "@core/engine";
import { accountOf, bicOf, givenProblems } from "@core/diligence";
import { clock, resetEnv } from "@core/env";
import { eblReady, kybKeysOf, kybStatus, UNCHECKED, verifiedAccounts } from "@core/kyb";
import { handChecks, reviewOf, reviewSummary } from "@core/review";
import { seed } from "@core/seed";
import type { DdCheck, Org, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { readText } from "../src/diligence/extract";
import { vatOf } from "../src/registries/vies";
import { withProducts } from "./products";

// A foreign supplier's three checks made by fixed rules: the registry from the extract's own text (or the EU's VAT
// register), the signatory named on the extract, the bank account by its digits and its bank's letter. What the rules
// can't make says why, with its weight (high: it can't be right as given; medium: a look), and the supplier hears what
// would settle it. The checklist it gave is its application: Sila's reviewer decides it.

const AT = "2026-10-01T09:00:00.000Z";
const chen = { org: "ningbo", person: "p-chen" };
const grigorieva = { org: "sila", person: "p-grigorieva" };
const application = () => st.verifications.find((v) => v.org === "ningbo" && !v.person && v.state === "pending_review");
const pdf = (name: string) => ({ name, size: 48_000, sha256: "a".repeat(63) + name.length.toString(16).slice(-1), mime: "application/pdf" });
const given = { registryNo: "91330212MA2H000006", authority: "Ningbo Administration for Market Regulation", signatory: "Chen Wei", title: "Legal representative", iban: "6222 0210 0112 3456 789", bank: "Bank of Ningbo, BKNBCN2N" };
let st: State;
const nb = () => st.orgs.ningbo;
/** what the papers check found: each paper the company's own, these read with their number printed */
const papers = (read: string[], items: DdCheck["items"] = []): DdCheck => ({ key: "papers", state: items.length ? "found" : "clear", at: AT, source: { en: "" }, note: { en: "" }, read, ...(items.length ? { items } : {}) });
const ran = (r: Partial<Diligenced>) => COMMANDS.diligenced(st, null, "ningbo", { checks: [papers([])], ...r });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); st = seed(AT);
  // Ningbo as a supplier Sila hasn't checked yet
  nb().kyb = { checks: UNCHECKED(), alerts: [] };
});

describe("the rules on a document's own text", () => {
  const lines = ["Zhejiang Administration for Market Regulation", "Business licence", "Unified social credit code\t91330000733796106P", "Name\tHangzhou Hikvision Digital",
    "Technology Co., Ltd.", "Legal representative\tHu", "Yangzhong", "Authorised officer"];
  const as = (name: string, registryNo: string, signatory: string) => readText(lines, { name: { en: name }, kyb: { checks: UNCHECKED(), alerts: [], given: { at: AT, registryNo, signatory } } });
  it("the number given, the company's name (without its legal form) and the signatory, across a wrapped cell", () => {
    expect(as("Hangzhou Hikvision Digital Technology Co., Ltd.", "9133 0000 7337 9610 6P", "Hu Yangzhong")).toEqual({ read: true, number: true, name: true, signatory: true });
  });
  it("another company's number or name, or a title for a name, is not on it", () => {
    expect(as("Zhejiang Dahua Technology Co., Ltd.", "91330000727215176K", "Fu Liquan")).toEqual({ read: true, number: false, name: false, signatory: false });
    expect(as("Hangzhou Hikvision Digital Technology Co., Ltd.", "91330000733796106P", "Authorised officer").signatory).toBe(false);
  });
  it("a Russian name on an extract from the register, as printed", () => {
    const ru = readText(["ООО «Колос Фудс»", "ОГРН 1027700000000"], { name: { en: "Kolos Foods", ru: "ООО «Колос Фудс»" }, kyb: { checks: UNCHECKED(), alerts: [], given: { at: AT, registryNo: "1027700000000" } } });
    expect(ru).toMatchObject({ number: true, name: true });
  });
  it("a foreign registry's Arabic-Indic digits, as printed", () => {
    const ar = readText(["رقم السجل ١٠١٠٤٤٥٥٦٦"], { name: { en: "Najd Palm Foods" }, kyb: { checks: UNCHECKED(), alerts: [], given: { at: AT, registryNo: "1010445566" } } });
    expect(ar).toMatchObject({ number: true });
  });
});

describe("the registers' and the banks' own forms", () => {
  it("the VAT number VIES is asked for: given as such, or by the member state's rule from the registration number", () => {
    expect(vatOf("552 100 554", "FR")).toEqual({ code: "FR", number: "96552100554" });
    expect(vatOf("556012-5790", "SE")).toEqual({ code: "SE", number: "556012579001" });
    expect(vatOf("0403.170.701", "BE")).toEqual({ code: "BE", number: "0403170701" });
    expect(vatOf("DE811198934", "DE")).toEqual({ code: "DE", number: "811198934" });
    expect(vatOf("HRB 1234", "DE")).toBeUndefined();
    expect(vatOf("91330000733796106P", "CN")).toBeUndefined();
  });
  it("a SWIFT code written in capitals, its country one Sila knows; the account's country by its IBAN or its SWIFT code", () => {
    expect(bicOf("Bank of Ningbo, BKNBCN2N")).toEqual({ bic: "BKNBCN2N", country: "CN" });
    expect(bicOf("Bank of China, Zhejiang branches")).toBeUndefined();
    expect(accountOf("6222 0210 0112 3456 789", "Bank of Ningbo, BKNBCN2N")).toMatchObject({ country: "CN", bic: "BKNBCN2N" });
    expect(accountOf("6222 0210 0112 3456 789", "Bank of Ningbo").problem?.en).toBe("Give the bank's SWIFT code beside an account number that isn't an IBAN");
    expect(accountOf("TR33 0006 1005 1978 6457 8413 26", "Ziraat Bankasi, TCZBTR2A")).toMatchObject({ country: "TR" });
    expect(accountOf("TR33 0006 1005 1978 6457 8413 26", "Barclays, BARCGB22").problem?.en).toMatch(/^The SWIFT code BARCGB22 is a bank in/);
  });
  it("an account in Iran or Cuba is no bar: Russia's law and the UN's, not the US Treasury's programmes; North Korea's is (RC-09)", () => {
    const at = (country: string, bank: string) => givenProblems({ id: "x", kind: "trading", country, name: { en: "X" }, kyb: { checks: UNCHECKED(), alerts: [], given: { at: AT, iban: "0100 2003 0040 0500", bank } } } as unknown as Org).bank;
    expect(at("IR", "Bank Melli Iran, MELIIRTH")).toBeUndefined();
    expect(at("CU", "Banco Nacional de Cuba, BNCUCUHH")).toBeUndefined();
    expect(at("KP", "Foreign Trade Bank, FTBDKPPY")?.en).toMatch(/^The bank account is in .*, under a comprehensive embargo$/);
  });
});

describe("the bank account is optional (the owner, 10 November)", () => {
  const { iban: _iban, bank: _bank, ...noAccount } = given;
  const asked = () => st.mails.filter((m) => m.to === "ningbo" && /^What Sila needs to verify your company/.test(m.subject.en));

  it("its registry extract and signatory alone: nothing asks for, waits on or shows an account; Sila's reviewer verifies it, and an eBL may pass through it", () => {
    COMMANDS.giveKyb(st, chen, noAccount, pdf("extract.pdf"));
    const k = nb().kyb!;
    expect(k.given).not.toHaveProperty("iban");
    expect(k.given).not.toHaveProperty("letter");
    expect(Object.values(st.docs).some((d) => d.type === "BANKREF" && d.issuer === "ningbo")).toBe(false);
    expect(kybKeysOf(nb())).toEqual(["registry", "signatory"]);
    expect(application()).toMatchObject({ ready: expect.any(String) });
    ran({ extract: { read: true, number: true, name: true, signatory: true } });
    const lines = reviewOf(st, application()!);
    expect(lines.some((c) => c.key === "bank")).toBe(false);
    expect(reviewSummary(lines)).toMatchObject({ high: 0, medium: 0 });
    expect(asked()).toHaveLength(0);
    // (each paper checked with its issuer first, as every application's are: one standard per paper, audit R2-63)
    for (const c of handChecks(st, application()!)) COMMANDS.checkByHand(st, grigorieva, application()!.id, c.key);
    COMMANDS.decideVerification(st, grigorieva, application()!.id, true, "", "maker");
    expect(kybStatus(nb())).toBe("verified");
    expect(eblReady(st, "ningbo")).toBe(true);
    expect(verifiedAccounts(nb())).toEqual([]);
  });

  it("an account given with it is checked as before", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    expect(kybKeysOf(nb())).toEqual(["registry", "signatory", "bank"]);
    ran({ extract: { read: true, number: true, name: true, signatory: true }, letter: { read: true, account: true, name: true } });
    expect(nb().kyb!.checks.bank.state).toBe("ok");
    expect(verifiedAccounts(nb()).map((x) => x.iban)).toEqual(["6222021001123456789"]);
  });

  it("an account given before and left out when it gives again: none stays on the record, and none is asked for", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    ran({ extract: { read: true, number: true, name: true, signatory: true }, letter: { read: true, account: true, name: true } });
    COMMANDS.giveKyb(st, chen, noAccount);
    const k = nb().kyb!;
    expect(k.given).not.toHaveProperty("iban");
    expect(k.given).not.toHaveProperty("letter");
    expect(k.checks.bank.state).toBe("missing");
    expect(verifiedAccounts(nb())).toEqual([]);
    expect(kybKeysOf(nb())).toEqual(["registry", "signatory"]);
    ran({ extract: { read: true, number: true, name: true, signatory: true } });
    expect(asked()).toHaveLength(0);
  });
});

describe("a supplier's three checks, made by the rules", () => {
  it("given: the bank waits for its letter to be read", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    const k = nb().kyb!;
    expect(k.given).toMatchObject({ iban: "6222021001123456789", letter: expect.any(String), extract: expect.any(String) });
    expect(st.docs[k.given!.letter!]).toMatchObject({ type: "BANKREF", number: "6222021001123456789", issuingBody: { en: "Bank of Ningbo, BKNBCN2N" } });
    expect(k.checks.bank).toMatchObject({ state: "pending" });
  });

  it("read: the registry and the signatory from the extract, the account from the bank's letter; Sila's reviewer verifies it, and it is told", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    // its application, complete as given: Sila's checks run on it
    expect(application()).toMatchObject({ ready: expect.any(String) });
    ran({ extract: { read: true, number: true, name: true, signatory: true }, letter: { read: true, account: true, name: true } });
    const k = nb().kyb!;
    expect(k.checks.registry).toMatchObject({ state: "ok", ref: "91330212MA2H000006", source: { en: expect.stringMatching(/^Ningbo Administration for Market Regulation, no\. 91330212MA2H000006: printed on the extract issued .*, under the company's name$/) } });
    expect(k.checks.signatory).toMatchObject({ state: "ok", source: { en: "Chen Wei, Legal representative: named on the registry extract" } });
    expect(k.checks.bank).toMatchObject({ state: "ok", source: { en: "6222021001123456789 · BKNBCN2N: an account in China in the company's name, on its bank's letter" } });
    expect(st.audit.some((a) => a.who.en === "Sila's automatic checks" && /^Checked Ningbo Everbright Lighting by the fixed rules: /.test(a.what.en))).toBe(true);
    // every check passed, and nothing is decided by them: the reviewers hear the results are in
    expect(kybStatus(nb())).toBe("review");
    expect(k.since).toBeUndefined();
    expect(application()!.checked).toBeTruthy();
    expect(st.notices.some((n) => n.ws === "admin" && /^Ready to review: Ningbo Everbright/.test(n.title.en) && /^Sila's checks are in: /.test(n.body.en))).toBe(true);
    expect(reviewSummary(reviewOf(st, application()!))).toMatchObject({ high: 0, medium: 0 });
    // (each paper checked with its issuer first, as every application's are: one standard per paper, audit R2-63)
    for (const c of handChecks(st, application()!)) COMMANDS.checkByHand(st, grigorieva, application()!.id, c.key);
    COMMANDS.decideVerification(st, grigorieva, application()!.id, true, "", "maker");
    expect(kybStatus(nb())).toBe("verified");
    // what its extract shows it does, as the reviewer read it
    expect(nb().activity).toBe("maker");
    expect(nb().kyb!.since).toBeTruthy();
    // a supplier on links hears it by e-mail, with its link
    expect(st.mails.some((m) => m.to === "ningbo" && /^Your company is verified on Sila/.test(m.subject.en) && m.kind === "verification")).toBe(true);
  });

  it("what the extract doesn't carry weighs on the application, and the supplier hears what would settle it", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    ran({ extract: { read: true, number: false, name: true, signatory: false }, letter: { read: true, account: false, name: true } });
    let k = nb().kyb!;
    expect(k.checks.registry).toMatchObject({ state: "missing", severity: "high", source: { en: "The registration number given, 91330212MA2H000006, isn't on the extract" } });
    expect(k.checks.signatory).toMatchObject({ state: "missing", severity: "medium", source: { en: "Chen Wei isn't named on the extract: give an extract that names who signs for the company" } });
    expect(k.checks.bank).toMatchObject({ state: "missing", severity: "high", source: { en: "The account given, 6222021001123456789, isn't on the bank's letter" } });
    const lines = reviewOf(st, application()!);
    expect(lines.filter((c) => c.state === "issue").map((c) => [c.key, c.severity])).toEqual(expect.arrayContaining([["registry", "high"], ["signatory", "medium"], ["bank", "high"]]));
    // the supplier hears what to give, once for what is new: in Sila, each of its people by e-mail
    const told = () => st.mails.filter((m) => m.to === "ningbo" && /^What Sila needs to verify your company/.test(m.subject.en));
    const people = Object.values(st.people).filter((p) => p.org === "ningbo" && !p.left && !!p.email).length;
    expect(told()).toHaveLength(people);
    expect(told()[0]?.body?.en).toMatch(/^The registration number given, 91330212MA2H000006, isn't on the extract\. Chen Wei isn't named on the extract/);
    expect(told().every((m) => !!m.person && !m.token)).toBe(true);
    ran({ extract: { read: true, number: false, name: true, signatory: false }, letter: { read: true, account: false, name: true } });
    expect(told()).toHaveLength(people);
    ran({ extract: { read: false }, letter: { read: false } });
    k = nb().kyb!;
    // a scan: Sila can't read it, a look for the reviewer
    expect(k.checks.registry).toMatchObject({ severity: "medium", source: { en: "Sila couldn't read the extract's text (a scan or a photo): give the PDF the registry issued" } });
    expect(k.checks.bank).toMatchObject({ severity: "medium", source: { en: "Sila couldn't read the bank's letter (a scan or a photo): give the PDF the bank issued" } });
    expect(kybStatus(nb())).toBe("review");
  });

  it("an extract that is another company's file makes nothing and weighs high; the reviewer rejects it, and only the supplier hears why: its buyers' files say nothing (the owner, 6 November)", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    COMMANDS.diligenced(st, null, "ningbo", { checks: [papers([], [{ label: "Registry extract 91330212MA2H000006", paper: "EXTRACT", finding: "copied" }])], extract: { read: true, number: true, name: true, signatory: true } });
    const k = nb().kyb!;
    expect(k.checks.registry.state).not.toBe("ok");
    expect(k.checks.signatory.state).not.toBe("ok");
    // nothing refused it: it is the reviewer's, with the finding at the top
    expect(k.refused).toBeUndefined();
    const lines = reviewOf(st, application()!);
    expect(lines.find((c) => c.key === "paper-EXTRACT-copied")).toMatchObject({ state: "issue", severity: "high", note: { en: "Trade-registry extract: the same file another company gave Sila first" } });
    // verifying with what weighs high takes a reason (the papers checked with their issuers first); rejecting always does
    for (const c of handChecks(st, application()!)) COMMANDS.checkByHand(st, grigorieva, application()!.id, c.key);
    expect(() => COMMANDS.decideVerification(st, grigorieva, application()!.id, true, "")).toThrow(expect.objectContaining({ code: "no_reason" }));
    expect(() => COMMANDS.decideVerification(st, grigorieva, application()!.id, false, "")).toThrow(expect.objectContaining({ code: "no_reason" }));
    const id = application()!.id;
    COMMANDS.decideVerification(st, grigorieva, id, false, "The registry extract is another company's file");
    expect(kybStatus(nb())).toBe("refused");
    expect(nb().kyb!.refused?.reasons.map((r) => r.en)).toEqual(["The registry extract is another company's file"]);
    expect(st.shipments.find((x) => x.id === "SF-26-0412")!.events.some((e) => /couldn't verify|registry extract is another/i.test(e.action.en))).toBe(false);
  });

  it("a refusal the checks made by themselves, before the reviewer decided every application, goes back to the reviewer", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    for (const v of st.verifications.filter((x) => x.org === "ningbo")) v.state = "rejected";
    nb().kyb!.refused = { at: AT, reasons: [{ en: "The account number given isn't a valid IBAN" }] };
    expect(kybStatus(nb())).toBe("review");
    ran({ extract: { read: true, number: true, name: true, signatory: true } });
    expect(nb().kyb!.refused).toBeUndefined();
    expect(application()).toMatchObject({ state: "pending_review", ready: expect.any(String) });
  });

  it("in the EU, the VAT register under its name makes the registry check", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"));
    ran({ vat: { number: "BE0403170701", valid: true, name: "SA ELECTRABEL", fits: true } });
    expect(nb().kyb!.checks.registry).toMatchObject({ state: "ok", ref: "VAT BE0403170701", source: { en: "EU VAT register (VIES): BE0403170701, valid, SA ELECTRABEL" } });
  });

  it("an account that isn't an IBAN comes with its bank's SWIFT code; an IBAN and a SWIFT code in two countries weighs high", () => {
    expect(() => COMMANDS.giveKyb(st, chen, { ...given, bank: "Bank of Ningbo" }, pdf("extract.pdf"))).toThrow(expect.objectContaining({ code: "account_bank" }));
    COMMANDS.giveKyb(st, chen, { ...given, iban: "TR02 0006 1005 1978 6457 8413 99", bank: "Barclays, BARCGB22" }, pdf("extract.pdf"));
    expect(reviewOf(st, application()!).find((c) => c.key === "bank")).toMatchObject({ state: "issue", severity: "high", note: { en: expect.stringMatching(/^The SWIFT code BARCGB22 is a bank in/) } });
    // an IBAN failing its own digits, too
    COMMANDS.giveKyb(st, chen, { ...given, iban: "SA00 1234 5678 9012 3456 7890", bank: "Al Rajhi Bank, RJHISARI" }, pdf("extract.pdf"));
    expect(reviewOf(st, application()!).find((c) => c.key === "bank")).toMatchObject({ state: "issue", severity: "high", note: { en: "The account number given, SA0012345678901234567890, isn't a valid IBAN" } });
    expect(nb().kyb!.refused).toBeUndefined();
  });

  it("what the rules didn't make, Sila's reviewer checks with its issuer before verifying: the record never reads verified over 'to be checked'", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    // the letter read, the extract not (yet): the registry and the signatory are the reviewer's to check by hand
    ran({ letter: { read: true, account: true, name: true } });
    const v = application()!;
    expect(handChecks(st, v).map((c) => c.key)).toEqual(["registry", "signatory", "bank"]);
    expect(reviewOf(st, v).find((c) => c.key === "registry")).toMatchObject({ state: "manual", byHand: {} });
    expect(() => COMMANDS.decideVerification(st, grigorieva, v.id, true, "")).toThrow(expect.objectContaining({ code: "not_checked" }));
    COMMANDS.checkByHand(st, grigorieva, v.id, "registry");
    expect(reviewOf(st, v).find((c) => c.key === "registry")).toMatchObject({ state: "pass", note: { en: expect.stringMatching(/^Ningbo Administration for Market Regulation, no\. 91330212MA2H000006: checked with the registry by Anna .+, \d{1,2} \w{3} \d{4}$/) } });
    expect(() => COMMANDS.decideVerification(st, grigorieva, v.id, true, "")).toThrow(expect.objectContaining({ code: "not_checked" }));
    COMMANDS.checkByHand(st, grigorieva, v.id, "signatory");
    COMMANDS.checkByHand(st, grigorieva, v.id, "bank");
    COMMANDS.decideVerification(st, grigorieva, v.id, true, "");
    const k = nb().kyb!;
    expect(kybStatus(nb())).toBe("verified");
    expect(k.checks.registry).toMatchObject({ state: "ok", source: { en: "Ningbo Administration for Market Regulation, no. 91330212MA2H000006: checked with the registry by Sila's reviewer" } });
    expect(k.checks.signatory).toMatchObject({ state: "ok", source: { en: "Chen Wei, Legal representative: checked against the registry extract by Sila's reviewer" } });
    expect(k.checks.bank).toMatchObject({ state: "ok", source: { en: expect.stringMatching(/on its bank's letter$/) } });
  });

  it("a supplier verified over lines still to be checked, before that was refused, goes back to Sila's reviewer, once", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    ran({ letter: { read: true, account: true, name: true } });
    // verified as it could be then: the application approved, the registry and the signatory still to be checked
    Object.assign(application()!, { state: "approved" });
    nb().verified = "verified";
    expect(nb().kyb!.checks.registry.state).toBe("pending");
    const system = { org: "sila", person: "" };
    COMMANDS.remindDue(st, system);
    expect(nb().verified).toBe("pending");
    const v = application()!;
    expect(v).toMatchObject({ ready: expect.any(String), checked: expect.any(String) });
    expect(handChecks(st, v).map((c) => c.key)).toEqual(["registry", "signatory", "bank"]);
    expect(st.notices.some((n) => n.org === "sila" && n.title.en === "Ready to review: " + nb().short.en)).toBe(true);
    COMMANDS.remindDue(st, system);
    expect(st.verifications.filter((x) => x.org === "ningbo" && !x.person && x.state === "pending_review")).toHaveLength(1);
    for (const c of handChecks(st, v)) COMMANDS.checkByHand(st, grigorieva, v.id, c.key);
    COMMANDS.decideVerification(st, grigorieva, v.id, true, "");
    COMMANDS.remindDue(st, system);
    expect(nb().verified).toBe("verified");
  });

  it("a verified supplier adds accounts, each with its bank's letter; it names one per file, and the payments and the collection go to it (owner, 3 Nov)", () => {
    COMMANDS.giveKyb(st, chen, given, pdf("extract.pdf"), pdf("letter.pdf"));
    ran({ letter: { read: true, account: true, name: true } });
    for (const c of handChecks(st, application()!)) COMMANDS.checkByHand(st, grigorieva, application()!.id, c.key);
    COMMANDS.decideVerification(st, grigorieva, application()!.id, true, "");
    const notices = st.notices.length;
    const first = nb().kyb!.given!.iban!;
    // the account it was verified with stays: another is added, with its own letter
    // a typo is caught as it is typed
    expect(() => COMMANDS.addAccount(st, chen, "GB00 BARC 2000 0012 3456 78", "Barclays", pdf("l2.pdf"))).toThrow(expect.objectContaining({ code: "account_bank" }));
    COMMANDS.addAccount(st, chen, "6222 0210 0998 7654 321", "Bank of Hangzhou, HZCBCN2H", pdf("l2.pdf"));
    const acc = nb().kyb!.accounts![0];
    expect(acc).toMatchObject({ iban: "6222021009987654321", check: { state: "pending" } });
    // its row names the account and its bank: the check below it doesn't repeat the number (audit B2, 8 Nov)
    expect(acc.check.source.en).toBe("To be checked against the bank's letter");
    // not used until its letter stands
    expect(verifiedAccounts(nb()).map((x) => x.iban)).toEqual([first]);
    // its letter, read: the number isn't on it
    ran({ letter: { read: true, account: true, name: true }, accounts: [{ id: acc.id, read: true, account: false, name: true }] });
    expect(nb().kyb!.accounts![0].check).toMatchObject({ state: "missing", severity: "high", source: { en: "This account isn't on the bank's letter" } });
    // a letter that shows it
    ran({ letter: { read: true, account: true, name: true }, accounts: [{ id: acc.id, read: true, account: true, name: true }] });
    expect(nb().kyb!.accounts![0].check).toMatchObject({ state: "ok", ref: "6222021009987654321", source: { en: "HZCBCN2H: an account in China in the company's name, on its bank's letter" } });
    expect(verifiedAccounts(nb()).map((x) => x.iban)).toEqual([first, "6222021009987654321"]);
    expect(kybStatus(nb())).toBe("verified");
    expect(st.notices.length).toBe(notices);
  });
});

describe("found on a live run", () => {
  const sokolova = { org: "gorizont", person: "p-sokolova" };
  it("the registry check says when the extract was issued, as the supplier gave it", () => {
    COMMANDS.giveKyb(st, chen, { ...given, issued: "2026-09-13T00:00:00.000Z" }, pdf("extract.pdf"), pdf("letter.pdf"));
    ran({ extract: { read: true, number: true, name: true, signatory: true } });
    expect(nb().kyb!.checks.registry.source.en).toMatch(/: printed on the extract issued 13 Sept? 2026, under the company's name$/);
  });
  it("by sea, a forwarder in Russia issues the delivery order; one abroad leaves it to the agent the bill of lading names", () => {
    const open = (forwarder: string) => {
      const id = COMMANDS.createShipment(st, sokolova, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", forwarder, currency: "USD", incoterm: "FOB Ningbo",
        codes: ["9403301100"], share: false, payment: "open" }) as never);
      return st.shipments.find((x) => x.id === id)!;
    };
    const abroad = COMMANDS.inviteOrg(st, sokolova, "Busan Test Freight Co., Ltd.", "KR", "ops@busan-test-freight.example", "forwarder") as string;
    expect(open(abroad).agent).toBeUndefined();
    expect(open("severput").agent).toBe("severput");
  });
  it("a packing list states packages and weights: its lines' quantities aren't compared with the file", () => {
    const s = st.shipments.find((x) => docOf(st, x, "PL")?.lines?.length && docOf(st, x, "INV")?.lines?.length)!;
    for (const l of docOf(st, s, "PL")!.lines!) l.qty = 0;
    const declared = runChecks(st, s).find((c) => c.key === "declared")!;
    expect(declared.detail.en).not.toMatch(/on the packing list/);
  });
  it("the importer names the shipping agent in Russia where the file had a forwarder abroad issuing the delivery order", () => {
    const abroad = COMMANDS.inviteOrg(st, sokolova, "Busan Agent Test Co., Ltd.", "KR", "ops@busan-agent-test.example", "forwarder") as string;
    const id = COMMANDS.createShipment(st, sokolova, withProducts({ mode: "sea", country: "KR", post: "spb", exporter: "ningbo", forwarder: abroad, currency: "USD", incoterm: "FOB Busan",
      codes: ["9403301100"], share: false, payment: "open" }) as never) as string;
    const s = st.shipments.find((x) => x.id === id)!;
    // as a file opened before: the forwarder abroad holds the arrival notice and the delivery order
    s.agent = abroad;
    for (const i of s.checklist) if (i.type === "ARRIVAL" || i.type === "DO") i.owner = abroad;
    COMMANDS.correctDetails(st, sokolova, id, { agent: { name: "Saint Petersburg Test Maritime Agencies", email: "do@spb-test.example", country: "RU" } });
    const agent = s.agent!;
    expect(agent).not.toBe(abroad);
    expect(st.orgs[agent].kind).toBe("carrier");
    expect(s.checklist.filter((i) => i.type === "ARRIVAL" || i.type === "DO").every((i) => i.owner === agent)).toBe(true);
    expect(st.requests.some((r) => r.shipment === id && r.to === agent && r.state === "open")).toBe(true);
    expect(st.requests.filter((r) => r.shipment === id && r.to === abroad && r.state === "open").every((r) => !r.keys.some((k) => s.checklist.find((i) => i.key === k)?.owner === agent))).toBe(true);
    // the agent hears of the file from its request, not as a correction
    expect(st.notices.filter((n) => n.org === agent).map((n) => n.title.en)).not.toContainEqual(expect.stringMatching(/corrected the shipment.s details/));
  });
  it("a shipped bill of lading is issued once the goods are on board, not before", () => {
    // days as Russia counts them, as the rule does (a UTC date is a day behind Russia's for three hours each night)
    const day = (d: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(clock() + d * 864e5);
    expect(onBoardYet({ onBoard: day(0) })).toBe(true);
    expect(onBoardYet({ onBoard: day(-3) })).toBe(true);
    expect(onBoardYet({ onBoard: day(2) })).toBe(false);
  });
});

describe("a possible sanctions match by name", () => {
  const match = { id: "KA-1", at: AT, kind: "sanctions" as const, state: "open" as const, text: { en: "Possible match with Baltic Trade Bank Company Limited on the UK Sanctions List" } };
  it("holds nobody: it is for Sila's reviewer; only Sila suspending a company holds it, and then no eBL passes to it (owner, 3 Nov)", () => {
    const trader = Object.values(st.orgs).find((o) => o.kind === "trading" && !o.kyb && o.verified === "verified")!;
    trader.alerts = [match];
    expect(kybStatus(trader)).toBe("verified");
    expect(eblReady(st, trader.id)).toBe(true);
    nb().kyb!.alerts = [match];
    expect(kybStatus(nb())).not.toBe("hold");
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank")!;
    bank.alerts = [match];
    expect(kybStatus(bank)).not.toBe("hold");
    bank.suspended = { at: AT, reason: "Sanctions match confirmed" };
    expect(kybStatus(bank)).toBe("hold");
    expect(eblReady(st, bank.id)).toBe(false);
  });
});

