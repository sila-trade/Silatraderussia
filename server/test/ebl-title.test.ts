import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { byHand, PAPER_BASIS, partyPapers, roleOf, signatoriesOf, titleNext, validBic, validCarrierCode, validLei, acceptRulebook } from "@core/parties";
import { blDraft, runChecks } from "@core/engine";
import { seed } from "@core/seed";
import { releaseTargets } from "@core/policy";
import { nextActs, titleNextNow } from "@core/bank";
import { REGISTRY } from "../src/core/registry";
import { seesDoc, usersOf } from "@core/view";
import type { BankAct, BankSet, Doc, State } from "@core/types";

// Title to an eBL follows the bill's form and how the goods are paid for (research/26): to order, it passes by
// endorsement (Maritime Commercial Law, Art. 178); under a credit through the nominated and the issuing bank (UCP 600,
// Art. 7, 12, 15), under a collection through the remitting and the collecting bank (URC 522, Art. 3, 7), otherwise from
// the shipper to the buyer. A bank acts under its own reference and returns documents it refuses (UCP 600, Art. 16).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, seller = { org: "siam", person: "p-somchai" }, bank = { org: "qibla", person: "p-dalal" };
const sb = { org: "krung", person: "p-krung" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
let doc: Doc;

beforeEach(() => {
  resetEnv(); st = seed(AT);
  // the buyer's bank and the seller's bank, both verified on Sila, with the eBL terms accepted
  st.orgs.qibla = { ...st.orgs.qibla, verified: "verified", member: true }; acceptRulebook(st.orgs.qibla, "test", AT);
  st.orgs.krung = { ...st.orgs.qibla, id: "krung", name: { en: "Krung Siam Bank PCL", ar: "بنك كرونغ سيام" }, short: { en: "Krung Siam Bank", ar: "بنك كرونغ سيام" }, country: "TH" };
  st.people["p-krung"] = { id: "p-krung", org: "krung", name: { en: "Nok", ar: "نوك" }, role: { en: "Trade finance", ar: "تمويل التجارة" }, admin: true, email: "tf@krungsiam.example" };
  for (const o of ["kap", "siam", "pearl"]) acceptRulebook(st.orgs[o], "test", AT);
  const f = file();
  f.payment = "lc"; f.bank = "qibla";
  doc = { ...st.docs[f.checklist.find((i) => i.type === "BL")!.doc!], id: "d-ebl-0415", type: "EBL", number: "PGL-EBL-0415" };
  doc.ebl = { carrier: "pearl", form: "to_order", state: "active", holder: "siam", platform: { en: "Sila", ar: "صلة" }, steps: [{ at: AT, kind: "issued", by: "pearl", to: "siam" }] };
  st.docs[doc.id] = doc;
  f.docs.push(doc.id);
});

const next = () => titleNext(st, file(), st.docs[doc.id].ebl!);
const pass = (a: { org: string; person: string }, to: string, ref = "", note = "") => COMMANDS.transferEbl(st, a, FILE, doc.id, to, ref, note);
// the documents presented to the issuing bank, and what it did with them: endorsing the eBL to the applicant releases them
const presented = (...acts: BankAct["kind"][]) => {
  st.bankSets = [...(st.bankSets ?? []), { id: "BS-0415", shipment: FILE, org: "siam", by: "p-somchai", at: AT, docs: [doc.id], terms: [], to: "qibla", presentedAt: AT,
    received: { at: AT, by: "p-dalal" }, acts: acts.map((kind, i) => ({ kind, ref: `QB-${i}`, at: AT, by: "p-dalal" })) } as BankSet];
};

describe("financed by the bank", () => {
  it("the shipper isn't offered the buyer ahead of the bank while the bank finances the goods: it buys them, or holds them as security", () => {
    // (unfinanced, the buyer is there, at the shipper's own risk)
    expect(next().some((x) => x.to === "kap")).toBe(true);
    file().financing = { kind: "murabaha", at: AT, by: "p-kap" };
    expect(next().some((x) => x.to === "kap")).toBe(false);
    // declined, it is the shipper's call again
    file().financing!.answer = { granted: false, at: AT, by: "p-dalal", reason: "Limit" } as never;
    expect(next().some((x) => x.to === "kap")).toBe(true);
  });
});

describe("under a letter of credit", () => {
  it("passes from the shipper to the nominated bank, the issuing bank, then the applicant, each bank under its own reference when it gives one", () => {
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    expect(file().sellerBank).toBe("krung");
    expect(next()[0]).toMatchObject({ to: "krung", kind: "endorse", expected: true, ref: false });
    pass(seller, "krung");
    expect(st.docs[doc.id].ebl!.holder).toBe("krung");
    expect(next()[0]).toMatchObject({ to: "qibla", expected: true, ref: true });
    // a bank's step offers its reference (optional)
    pass(sb, "qibla", "KSB-NEG-118");
    presented("complying");
    pass(bank, "kap", "QB-REL-9");
    const e = st.docs[doc.id].ebl!;
    expect(e.holder).toBe("kap");
    expect(e.steps.map((x) => [x.kind, x.by, x.to, x.ref])).toEqual([
      ["issued", "pearl", "siam", undefined], ["endorsed", "siam", "krung", undefined], ["endorsed", "krung", "qibla", "KSB-NEG-118"], ["endorsed", "qibla", "kap", "QB-REL-9"]]);
    // the applicant holds title last: nothing further to endorse, it surrenders the bill
    expect(next()).toEqual([]);
  });

  it("reaches the applicant from the issuing bank only as it releases the documents, never refused ones it holds", () => {
    pass(seller, "qibla");
    // presented and refused: endorsing it to the applicant would release them; the bank returns it, or honours first
    presented("discrepant");
    expect(titleNextNow(st, file(), st.docs[doc.id].ebl!).map((x) => `${x.kind}:${x.to}`)).toEqual(["return:siam"]);
    expect(() => pass(bank, "kap", "QB-REL-9")).toThrow(expect.objectContaining({ code: "not_released" }));
    st.bankSets![0].acts!.push({ kind: "complying", ref: "QB-HON", at: AT, by: "p-dalal" });
    pass(bank, "kap", "QB-REL-9");
    expect(st.docs[doc.id].ebl!.holder).toBe("kap");
  });

  it("goes to no one off its path, and only its holder passes it", () => {
    expect(() => pass(seller, "pearl")).toThrow(/can't take this eBL/);
    expect(() => pass(imp, "kap")).toThrow(/holder/);
    expect(() => pass(bank, "kap", "X")).toThrow(/holder/);
  });

  it("a bank that refuses the documents returns the bill to whoever presented them, saying why", () => {
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    pass(seller, "krung");
    pass(sb, "qibla", "KSB-NEG-118");
    const back = next().find((x) => x.kind === "return");
    expect(back).toMatchObject({ to: "krung", ref: true });
    expect(back!.cite.map((c) => `${c.law} ${c.art}`)).toContain("icc-ucp600 16");
    expect(() => pass(bank, "krung", "QB-REF-1")).toThrow(/why/);
    pass(bank, "krung", "QB-REF-1", "Late presentation; invoice amount exceeds the credit");
    const e = st.docs[doc.id].ebl!;
    expect(e.holder).toBe("krung");
    expect(e.steps.at(-1)).toMatchObject({ kind: "returned", by: "qibla", to: "krung", ref: "QB-REF-1" });
    // the nominated bank can present again, or return the bill to the shipper that endorsed it to it
    expect(next().map((x) => `${x.kind}:${x.to}`)).toEqual(["endorse:qibla", "endorse:kap", "return:siam"]);
    pass(sb, "siam", "KSB-RET-2", "Returned to the beneficiary as refused");
    expect(st.docs[doc.id].ebl!.holder).toBe("siam");
  });
});

describe("the documents under the credit", () => {
  it("presented through the seller's bank on Sila, show it the set; the decision stays the presented bank's", () => {
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    const docs = file().checklist.filter((i) => i.doc && i.owner === "siam").map((i) => i.doc!);
    const id = COMMANDS.makeBankSet(st, seller, FILE, docs)!;
    COMMANDS.presentBankSet(st, seller, FILE, id, "");
    const set = st.bankSets!.find((x) => x.id === id)!;
    expect(set).toMatchObject({ to: "qibla", via: "krung" });
    expect(set.docs.length).toBeGreaterThan(0);
    expect(set.docs.every((d) => seesDoc(st, file(), "krung", d))).toBe(true);
    expect(() => COMMANDS.recordBankAct(st, sb, FILE, id, "complying", "KSB-1")).toThrow(expect.objectContaining({ code: "not_the_bank" }));
    // the credit isn't the importer's to pass on: its bank issues it and the advising bank advises it (UCP 600, Art. 9);
    // the beneficiary and the seller's bank, which advises it and presents under it, see it as it is, and nobody is
    // offered it to send
    const lc = file().checklist.find((i) => i.type === "LC")?.doc;
    if (lc) {
      expect(seesDoc(st, file(), "krung", lc)).toBe(true);
      expect(seesDoc(st, file(), "siam", lc)).toBe(true);
      expect(usersOf(st, file(), "LC", lc)).toEqual([]);
      expect(releaseTargets(st, imp, file())).not.toContain("krung");
    }
  });
});

describe("under a collection", () => {
  it("passes through the remitting and the collecting bank to the drawee", () => {
    file().payment = "cad";
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    expect(next().map((x) => x.to)).toEqual(["krung", "qibla", "kap"]);
    expect(next()[0].cite.map((c) => c.law)).toContain("icc-urc522");
  });
  it("a bank on a collection returns the bill when the collection is unpaid, under URC 522, not a credit's refusal", () => {
    file().payment = "cad";
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    pass(seller, "krung");
    pass(sb, "qibla", "KSB-COL-7");
    const back = next().find((x) => x.kind === "return");
    expect(back).toMatchObject({ to: "krung", ref: true });
    expect(back!.why.en).toMatch(/unpaid/);
    expect(back!.cite.map((c) => `${c.law} ${c.art}`)).toEqual(["icc-urc522 26"]);
  });
  it("returning the bill unpaid returns the documents presented with it: one act, under the bank's one reference", () => {
    file().payment = "cad"; file().collection = "dp";
    pass(seller, "qibla");
    presented("presented", "unpaid");
    st.bankSets![0].instruction = { kind: "return", at: AT, by: "p-somchai" } as never;
    expect(nextActs(file(), st.bankSets![0], st.bankSets)).toContain("returned");
    pass(bank, "siam", "QB-RET-9", "Unpaid: the buyer refused the documents");
    expect(st.docs[doc.id].ebl!.holder).toBe("siam");
    expect(st.bankSets![0].acts!.at(-1)).toMatchObject({ kind: "returned", ref: "QB-RET-9" });
    expect(nextActs(file(), st.bankSets![0], st.bankSets)).toEqual([]);
  });
});

describe("the bill's consignee under a collection", () => {
  it("is drafted to the shipper's own order and reaches the drawee by endorsement through the banks; a bank only by the parties' choice", () => {
    file().payment = "cad";
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    // the draft: to the shipper's order, transferable (a bank is consignee only with its agreement, URC 522, Art. 10(a))
    expect(blDraft(st, file(), "pearl")).toMatchObject({ consignee: "siam", toOrder: true });
    // customs' consignee check: the licence holder is reached by endorsement
    const tr = st.docs[file().checklist.find((i) => i.type === "BL")!.doc!];
    tr.consignee = "siam";
    const check = () => runChecks(st, file()).find((c) => c.key === "consignee")!;
    expect(check().state).toBe("pass");
    expect(check().detail.en).toMatch(/^To the shipper's order, passing to .+ by endorsement through the banks once paid; licence .+ valid$/);
    // on open account a bill to the shipper's order passes too: endorsed to the importer, the original couriered
    // (an order bill endorsed to the buyer is a bill of title: Maritime Law, Art. 178)
    file().payment = "open";
    expect(check().state).toBe("pass");
    const path = check().detail.en;
    expect(path).toMatch(/^To the shipper's order, passing to .+ by endorsement, the original by courier; licence .+ valid$/);
    // the check says how title passes, never where the bill is now: the same once the originals reached the importer
    // (run 1 of the manual runs, 15 November, read "endorsed" before anyone had; where they are is bills.ts originalsAt's)
    file().originals = { ...(file().originals ?? {}), receivedAt: "2026-11-15T12:00:00Z" } as never;
    expect(check().detail.en).toBe(path);
  });
});

describe("paid on open account", () => {
  it("passes from the shipper to the buyer; the seller names no bank", () => {
    file().payment = "open";
    expect(next().map((x) => x.to)).toEqual(["kap"]);
    expect(() => COMMANDS.nameSellerBank(st, seller, FILE, "krung")).toThrow(/Only the seller/);
    COMMANDS.endorseEbl(st, seller, FILE, doc.id);
    expect(st.docs[doc.id].ebl!.holder).toBe("kap");
  });
});

describe("a bill to the order of a bank", () => {
  it("never reaches the buyer ahead of that bank, which releases the goods by endorsing it", () => {
    file().payment = "open";
    file().bankHold = { bank: "qibla" };
    expect(next().map((x) => x.to)).toEqual(["qibla"]);
    pass(seller, "qibla");
    pass(bank, "kap", "QB-REL-4");
    expect(file().bankHold?.released?.ref).toBe("QB-REL-4");
  });

  it("under a credit, one endorsement releases the documents presented and the goods, under the bank's one reference", () => {
    file().bankHold = { bank: "qibla" };
    st.bankSets = [{ id: "BDS-26-0415-T1", shipment: FILE, org: "siam", by: "p-somchai", at: AT, docs: [], to: "qibla", presentedAt: AT,
      acts: [{ kind: "complying", ref: "QB-HON-1", at: AT, by: "p-dalal" }] } as never];
    pass(seller, "qibla");
    // with the eBL on the file, neither the documents nor the goods are released apart from it
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, "BDS-26-0415-T1", "released", "QB-REL-0")).toThrow(expect.objectContaining({ code: "endorse_ebl" }));
    expect(() => COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-0")).toThrow(/Only the bank/);
    pass(bank, "kap", "QB-REL-5");
    expect(file().bankHold?.released?.ref).toBe("QB-REL-5");
    expect(st.bankSets![0].acts!.at(-1)).toMatchObject({ kind: "released", ref: "QB-REL-5" });
  });

  it("refused and returned with the eBL, then presented again and honoured, the goods are released to the importer, never left given up with the return", () => {
    file().bankHold = { bank: "qibla" };
    st.bankSets = [{ id: "BDS-26-0415-T1", shipment: FILE, org: "siam", by: "p-somchai", at: AT, docs: [doc.id], terms: [], to: "qibla", presentedAt: AT,
      received: { at: AT, by: "p-dalal" }, acts: [{ kind: "discrepant", ref: "QB-REF-1", at: AT, by: "p-dalal", disposal: "return" }] } as never];
    pass(seller, "qibla");
    // the refused documents go back with the eBL (UCP 600 Art. 16(c)(iii)(b)): its holder, the seller, controls the goods
    COMMANDS.recordBankAct(st, bank, FILE, "BDS-26-0415-T1", "returned", "QB-RET-1");
    expect(st.docs[doc.id].ebl!.holder).toBe("siam");
    expect(file().bankHold?.released).toMatchObject({ ref: "QB-RET-1", to: expect.any(String) });
    // corrected and presented again: the eBL back with the bank, it holds the goods again
    st.bankSets![0].replacedBy = "BDS-26-0415-T2";
    st.bankSets!.push({ id: "BDS-26-0415-T2", shipment: FILE, org: "siam", by: "p-somchai", at: AT, docs: [doc.id], terms: [], to: "qibla", presentedAt: AT } as never);
    pass(seller, "qibla");
    expect(file().bankHold?.released).toBeUndefined();
    st.bankSets![1].acts = [{ kind: "complying", ref: "QB-HON-2", at: AT, by: "p-dalal" }];
    // honoured, the bill goes on to the importer: returning it to the presenter is for refused documents only (Art. 15, 16)
    expect(titleNextNow(st, file(), st.docs[doc.id].ebl!).map((x) => `${x.kind}:${x.to}`)).toEqual(["endorse:kap"]);
    pass(bank, "kap", "QB-REL-7");
    expect(file().bankHold?.released).toMatchObject({ ref: "QB-REL-7" });
    expect(file().bankHold?.released?.to).toBeUndefined();
  });

  it("goes to that bank by hand, unendorsed: the bank, named on it, endorses it on (byHand)", () => {
    doc.consignee = "qibla";
    // the shipper isn't named on a bill to the bank's order: it hands the bill over, it doesn't endorse it
    expect(byHand(doc.ebl!, doc.consignee)).toBe(true);
    pass(seller, "qibla");
    expect(file().events.some((e) => /^eBL handed over by .* to Severny Kapital Bank, which now holds it/.test(e.action.en))).toBe(true);
    expect(file().events.some((e) => /^eBL endorsed by/.test(e.action.en))).toBe(false);
    // from the bank named on it, each holder endorses it
    expect(byHand(doc.ebl!, doc.consignee)).toBe(false);
    pass(bank, "kap", "QB-REL-6");
    expect(file().events.some((e) => /^eBL endorsed by Severny Kapital Bank to .*, which now holds title \(QB-REL-6\)/.test(e.action.en))).toBe(true);
    // a bill to the shipper's own order is endorsed by the shipper from the start
    expect(byHand({ form: "to_order", steps: [{ to: "siam" }] }, "siam")).toBe(false);
    expect(byHand({ form: "straight", steps: [{ to: "siam" }] }, "kap")).toBe(false);
  });
});

describe("a straight bill", () => {
  it("passes by hand along the payment's path and stops at the consignee it names, who surrenders it", () => {
    st.docs[doc.id].ebl!.form = "straight";
    st.docs[doc.id].consignee = "kap";
    const straight = () => titleNext(st, file(), st.docs[doc.id].ebl!, "kap");
    // under the credit, through the issuing bank first, never straight to the buyer ahead of it
    expect(straight().find((x) => x.expected)?.to).toBe("qibla");
    pass(seller, "qibla");
    expect(file().events.at(-1)?.action.en).toMatch(/^Straight eBL passed by/);
    presented("complying");
    pass(bank, "kap", "QB-REL-9");
    expect(st.docs[doc.id].ebl!.holder).toBe("kap");
    // with its consignee it goes no further: it surrenders it for delivery
    expect(straight().filter((x) => x.kind === "endorse")).toEqual([]);
  });
});

describe("the seller's bank", () => {
  it("is a bank, not the buyer's bank, and changes only before it takes the bill", () => {
    expect(() => COMMANDS.nameSellerBank(st, seller, FILE, "qibla")).toThrow(/buyer's bank/);
    expect(() => COMMANDS.nameSellerBank(st, seller, FILE, "pearl")).toThrow(/Pick a bank/);
    expect(() => COMMANDS.nameSellerBank(st, imp, FILE, "krung")).toThrow(/Only the seller/);
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    pass(seller, "krung");
    st.orgs.other = { ...st.orgs.krung, id: "other" };
    expect(() => COMMANDS.nameSellerBank(st, seller, FILE, "other")).toThrow(/already took/);
  });

  it("a bank not on Sila is named by its e-mail: it gets its link to the file, and takes the eBL once verified", () => {
    COMMANDS.nameSellerBank(st, seller, FILE, { name: "Kasikorn Trade Finance", country: "TH", email: "tf@kasikorn.example" });
    const id = file().sellerBank!;
    expect(st.orgs[id]).toMatchObject({ kind: "bank", country: "TH", verified: "unverified", member: false });
    expect(st.requests.some((r) => r.shipment === FILE && r.to === id && r.from === "siam" && r.state === "open")).toBe(true);
    expect(() => pass(seller, id)).toThrow(/verified/);
    // the same e-mail is the same bank
    file().sellerBank = undefined;
    COMMANDS.nameSellerBank(st, seller, FILE, { name: "KTF", country: "TH", email: "TF@kasikorn.example" });
    expect(file().sellerBank).toBe(id);
  });

  it("an unverified party takes no title", () => {
    COMMANDS.nameSellerBank(st, seller, FILE, "krung");
    st.orgs.krung.verified = "pending";
    expect(() => pass(seller, "krung")).toThrow(/verified/);
  });
});

describe("the parties", () => {
  it("each has its role and the papers the law asks of it", () => {
    expect(roleOf(st.orgs.qibla)).toBe("bank");
    expect(roleOf(st.orgs.siam)).toBe("exporter");
    expect(roleOf(st.orgs.wafra)).toBe("forwarder");
    expect(roleOf(st.orgs.kap)).toBe("importer");
    expect(partyPapers("bank")).toEqual(["BANKLIC", "AUTH"]);
    expect(roleOf(st.orgs.pearl)).toBe("line");
    expect(roleOf(st.orgs.gma)).toBe("agent");
    expect(partyPapers("exporter", "TH")).toEqual(["EXTRACT"]);
    expect(partyPapers("agent")).toEqual(["CR", "SIG", "KCCI", "KPALIC", "AGENTAPPT"]);
    expect(partyPapers("line", "AE")).toEqual(["EXTRACT", "AUTH", "CARRIAGE"]);
    // each paper says what it is asked under, and the article is in the text Sila holds
    for (const t of ["CR", "EXTRACT", "SIG", "AUTH", "BANKLIC", "KPALIC", "AGENTAPPT", "CARRIAGE"] as const) expect(PAPER_BASIS[t]?.length, t).toBeGreaterThan(0);
    expect(PAPER_BASIS.KPALIC!.map((c) => `${c.law} ${c.art ?? ""}`)).toContain("kw-dl-28-1980 139");
  });

  it("a bank keeps its licence with its BIC (and LEI), a carrier its terms with its code, in the form their standards set", () => {
    setEnv({ fabricate: false });
    const f = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a"), mime: "application/pdf" });
    // a bank doesn't ask for its account from a link: Sila's team opens it (the bank here is on Sila, verified), and its
    // people keep its papers
    expect(() => COMMANDS.claimAccount(st, sb, "krung", "Nok Sirikul")).toThrow(expect.objectContaining({ code: "bank_by_contact" }));
    expect(() => COMMANDS.addPaper(st, sb, "BANKLIC", f("bl1"), { number: "BOT-0042" })).toThrow(/BIC/);
    expect(() => COMMANDS.addPaper(st, sb, "BANKLIC", f("bl1"), { number: "BOT-0042" }, { bic: "KRUNG" })).toThrow(/8 or 11/);
    expect(() => COMMANDS.addPaper(st, sb, "BANKLIC", f("bl1"), { number: "BOT-0042" }, { bic: "KRTHTHBK", lei: "5493001KJTIIGC8Y1R13" })).toThrow(/LEI/);
    COMMANDS.addPaper(st, sb, "BANKLIC", f("bl1"), { number: "BOT-0042" }, { bic: "krththbk", lei: "5493001KJTIIGC8Y1R12" });
    expect(st.orgs.krung.ids).toMatchObject({ bic: "KRTHTHBK", lei: "5493001KJTIIGC8Y1R12" });
    // its authority to sign names who signs for it: on its links, its signer is one of them
    expect(() => COMMANDS.addPaper(st, sb, "AUTH", f("au1"), { number: "BR-2026-11" }, { signatories: ["NS"] })).toThrow(/full name/);
    COMMANDS.addPaper(st, sb, "AUTH", f("au1"), { number: "BR-2026-11" }, { signatories: [" Nok  Sirikul", "Somchai Prasert", "Nok Sirikul"] });
    expect(st.orgs.krung.signatories).toEqual(["Nok Sirikul", "Somchai Prasert"]);
    expect(signatoriesOf(st.orgs.krung)).toEqual(["Nok Sirikul", "Somchai Prasert"]);
    // the server takes the names with the paper (its command's arguments are checked before the command runs)
    expect(REGISTRY.addPaper!.args.safeParse(["AUTH", f("au2"), { number: "BR-2026-12" }, { signatories: ["Nok Sirikul"] }]).success).toBe(true);
    expect(REGISTRY.addPaper!.args.safeParse(["AUTH", f("au2"), { number: "BR-2026-12" }, { signatories: Array(31).fill("Nok Sirikul") }]).success).toBe(false);
    // Sila's team verified the bank when it opened its account: what it keeps afterwards doesn't undo that
    expect(st.orgs.krung.verified).toBe("verified");
    // a line's terms carry its carrier code
    const line = { org: "pearl", person: "p-pearl" };
    expect(() => COMMANDS.addPaper(st, line, "CARRIAGE", f("cg1"), { number: "PGL-TERMS-2026" }, { code: "P3" })).toThrow(/2 to 4 letters/);
    COMMANDS.addPaper(st, line, "CARRIAGE", f("cg1"), { number: "PGL-TERMS-2026" }, { code: "pgln" });
    expect(st.orgs.pearl.carrier).toMatchObject({ code: "PGLN", provider: "SMDG" });
    // a paper its role doesn't give isn't its
    expect(() => COMMANDS.addPaper(st, sb, "IL", f("il1"), { number: "IL-1" })).toThrow(/isn't one of the company's papers/);
  });

  it("registers with identifiers whose form Sila checks", () => {
    expect(validLei("5493001KJTIIGC8Y1R12")).toBe(true);
    expect(validLei("5493001KJTIIGC8Y1R13")).toBe(false);
    expect(validBic("NBOKKWKW")).toBe(true);
    expect(validBic("NBOKKWKWXXX")).toBe(true);
    expect(validBic("NBOK KW")).toBe(false);
    expect(validCarrierCode("MAEU")).toBe(true);
    expect(validCarrierCode("M4EU")).toBe(false);
  });
});
