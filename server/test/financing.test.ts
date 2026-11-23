import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { dueFrom, heldBy, murabahaContractRef } from "@core/bank";
import { financingWords } from "@core/acts-words";
import { anotherBankFor, canReplace } from "@core/policy";
import { originalsOwed } from "@core/originals";
import { docOn } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { paymentStepWords } from "@core/guide-words";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { ownFilePage } from "@core/own-page";

// The bank financing the goods (docs/build/READY-PLAN.md step 4), one choice beside the payment through the banks: an
// import loan against a trust receipt, or Murabaha. The importer asks; the bank decides under its own reference (or the
// importer records the bank's decision from its letter); under Murabaha the bank sells the goods it bought to the
// importer before it releases the documents (AAOIFI Shari'ah Standard No. 8).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, seller = { org: "siam", person: "p-somchai" }, bank = { org: "qibla", person: "p-dalal" };
let st: State;
const file = (id = FILE) => st.shipments.find((s) => s.id === id)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
// the financing chosen as the file opened (it stays fixed after: the owner, 3 November)
const financed = (kind: "trust_receipt" | "murabaha") => { file().financing = { kind, at: AT, by: "p-kap" }; };
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code; } };
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string, id = FILE) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
}
// the seller presents, the bank takes the documents up and sends its advice
const takenUp = () => {
  const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
  COMMANDS.presentBankSet(st, seller, FILE, set, "");
  COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-1");
  COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-1");
  const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ADV-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
  COMMANDS.honourCollection(st, imp, FILE, set, undefined, "TR-SIGNED");
  return set;
};

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("financing by the importer's bank", () => {
  // what the importer's file asks of it about the financing is on the tab that asks it: its file said "If it has approved
  // it already, add its approval letter here" over an overview whose only card for it sat on the Documents tab (manual run
  // E7). The card is drawn under the step while it carries an act of the importer's, its record on Documents once decided.
  it("the importer's financing card is under its step while it acts on it, on Documents once decided", () => {
    financed("trust_receipt");
    const tabOf = () => { const v = viewFor(st, "kap"), s = v.shipments.find((x) => x.id === FILE)!, pg = ownFilePage(v, s, "kap", imp);
      return (Object.keys(pg) as (keyof typeof pg)[]).filter((t) => pg[t].some((b) => b.id === "the financing" && b.shown)); };
    expect(tabOf()).toEqual(["overview"]);
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    expect(tabOf()).toEqual(["documents"]);
  });

  it("honoured, the bank is asked for its trust receipt by that name (B6, 8 Nov: not \"Send your request\")", () => {
    financed("trust_receipt");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-1");
    COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-1");
    expect(planOf("qibla")?.primary).toMatchObject({ kind: "link", label: "Send the trust receipt" });
  });

  it("an import loan against a trust receipt: asked, granted under the bank's reference, the documents released against it", () => {
    financed("trust_receipt");
    expect(file().financing).toMatchObject({ kind: "trust_receipt", by: "p-kap" });
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Decide Avtodetal Import's financing" });
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    expect(file().financing?.answer).toMatchObject({ granted: true, ref: "QB-TR-2610", recordedBy: "qibla" });
    expect(st.notices.some((n) => n.org === "kap" && /grants the financing/.test(n.title.en))).toBe(true);
    // granted, it stays: the importer can't change it any more
    expect(code(() => COMMANDS.askFinancing(st, imp, FILE, "murabaha"))).toBe("not_now");
    // what the importer hears from its bank is the trust receipt to sign, never a request to settle
    const heard = () => st.notices.filter((n) => n.org === "kap").slice(0, 2).map((n) => `${n.title.en} ${n.body.en}`).join(" | ");
    const set = takenUp();
    expect(heard()).toMatch(/sign its trust receipt for .*Sign the trust receipt at .*, then mark it signed in Sila, and the bank releases the documents to you against it\. You repay the loan by 29 Jan 2027\./);
    expect(heard()).toMatch(/It sends you its trust receipt, and releases the documents to you once you have signed it\./);
    expect(heard()).not.toMatch(/request for payment|settle/);
    // signed: the bank releases the documents against it, with no funds to wait for
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Release the documents to Avtodetal Import" });
    expect(planOf("qibla")?.body).toMatch(/marked your trust receipt signed on .*against the trust receipt/);
    expect(planOf("qibla")?.body).not.toMatch(/funds|paid/);
    // the bank holds the documents until it releases them against the trust receipt, not until it is repaid (B6, 8 Nov)
    expect(heldBy(st, file(), "qibla").en).toBe("Held by Severny Kapital Bank until it releases the documents to Avtodetal Import");
    // the importer's step reads what it marked: the trust receipt signed, never a payment (B6, 8 Nov)
    expect(paymentStepWords(st, file(), "kap", AT)?.text?.en).toMatch(/^You marked its trust receipt signed on .*\. Severny Kapital Bank releases the documents against it$/);
    expect(paymentStepWords(st, file(), "kap", AT)?.text?.ar).toMatch(/^علّمتم إيصال الأمانة موقّعاً في /);
    COMMANDS.recordBankAct(st, bank, FILE, set, "released", "QB-REL-1");
    expect(file().bankSettled).toBeTruthy();
  });

  it("Murabaha: the bank sells the goods it bought to the importer before it releases the documents", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-77", "2027-03-31");
    const set = takenUp();
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Sell the goods to Avtodetal Import under Murabaha" });
    expect(code(() => COMMANDS.recordBankAct(st, bank, FILE, set, "released", "QB-REL-1"))).toBe("sale_first");
    COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-77-S");
    expect(file().financing?.sold).toMatchObject({ ref: "QB-MRB-77-S", recordedBy: "qibla" });
    COMMANDS.recordBankAct(st, bank, FILE, set, "released", "QB-REL-1");
    expect(file().bankSettled).toBeTruthy();
  });

  it("Murabaha: the contract, once the importer agreed it, is never replaced; the sale is recorded under its number (manual run 19)", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-77", "2027-03-31");
    takenUp();
    const contract = st.docs[(st.bankSets ?? []).find((x) => x.shipment === FILE)!.advice!.doc!];
    expect(contract.type).toBe("BANKADV");
    // the importer agreed it: no "New version" for the bank, and the server refuses one
    expect(canReplace(st, file(), bank, contract)).toBe(false);
    expect(code(() => COMMANDS.addDocument(st, bank, FILE, "BANKADV", undefined, { number: "ADV-2", currency: "USD", total: 1000 }, contract.id))).not.toBe("none");
    // the sale's reference is the contract's own number, offered so nobody types it again
    expect(murabahaContractRef(st, file())).toBe("ADV-1");
  });

  it("Murabaha: the bank sells only once it holds the bill, and nothing goes to the importer before (AAOIFI SS 8 3/1/1, 3/2/4)", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-80", "2027-03-31");
    // granted: its day is the Murabaha price's, payable (a deferred sale), not a loan's repaid
    expect(file().events.at(-1)?.action.en).toMatch(/granted Murabaha \(QB-MRB-80\), its price payable by 31 Mar 2027/);
    // the bill is on the file, nothing presented yet: no sale, by the bank or by the importer
    expect(code(() => COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-80-S"))).toBe("not_now");
    expect(code(() => COMMANDS.recordMurabahaSale(st, imp, FILE, "QB-MRB-80-S"))).toBe("not_now");
    // presented as scans, the originals not in: still none
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    expect(code(() => COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-80-S"))).toBe("not_now");
    // the goods consigned to the bank aren't released before the sale either
    file().bankHold = { bank: "qibla" };
    expect(code(() => COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-0"))).toBe("sale_first");
    // the originals received: the bank holds the bill, and sells
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-80");
    COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-80-S");
    expect(file().financing?.sold?.ref).toBe("QB-MRB-80-S");
    COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-80");
    expect(file().bankHold?.released).toBeTruthy();
  });

  it("the financing is the importer's and its bank's; the guarantee, theirs and the agent's and broker's", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-81", "2027-03-31");
    file().guarantee = { bank: "qibla", ref: "QB-SG-81", on: AT, at: AT, by: "p-kap" };
    const fin = (org: string) => viewFor(st, org).shipments.find((x) => x.id === FILE);
    expect(fin("kap")?.financing?.answer?.ref).toBe("QB-MRB-81");
    expect(fin("qibla")?.financing?.answer?.ref).toBe("QB-MRB-81");
    for (const org of [file().broker, file().forwarder].filter((x): x is string => !!x)) {
      expect(fin(org)?.financing, org).toBeUndefined();
    }
    // the supplier: only that its order is bought through the buyer's bank, and that the bank agreed (never its terms)
    expect(fin(file().exporter)?.financing).toMatchObject({ kind: "murabaha", answer: { granted: true, ref: "" } });
    expect(fin(file().exporter)?.financing?.answer?.due).toBeUndefined();
    expect(fin(file().exporter)?.guarantee).toBeUndefined();
    if (file().broker) expect(fin(file().broker!)?.guarantee).toMatchObject({ ref: "QB-SG-81", bank: undefined });
  });

  it("Murabaha, the goods in before the originals: the importer collects them against the bank's shipping guarantee as its agent, and the bank's sale is due at once", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-83", "2027-03-31");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    expect(code(() => COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-83-S"))).toBe("not_now");
    // the goods arrive first: the importer records the bank's guarantee, taking delivery as the bank's agent
    setEnv({ now: () => Date.parse("2026-10-08T09:00:00.000Z") });
    COMMANDS.recordGuarantee(st, imp, FILE, "QB-SG-83");
    expect(file().events.at(-1)?.action.en).toMatch(/takes delivery as Severny Kapital Bank's agent: the goods are the bank's until it sells them/);
    // the delivery order issued against it: the goods are collected, held by the bank through its agent
    FORM.submitDocument(st, { org: "bahar", person: "p-ali" }, FILE, itemOf("DO").key, { name: "DO-83.pdf", size: 1000 }, "member", undefined, { number: "DO-83" });
    expect(file().guarantee?.delivered).toBeTruthy();
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Sell the goods to Avtodetal Import under Murabaha" });
    expect(planOf("qibla")?.body).toMatch(/took delivery against your shipping guarantee \(QB-SG-83\) as your agent/);
    // and the importer, going on with what it does next, is told the goods are the bank's until it sells them
    expect(planOf("kap").body).toMatch(/The goods are Severny Kapital Bank's until it sells them to you under its Murabaha: don't use or sell them before\.$/);
    COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-83-S");
    expect(file().financing?.sold?.ref).toBe("QB-MRB-83-S");
  });

  it("financed under a credit, the bank's document is its Murabaha contract (or its trust receipt), not a request for payment", () => {
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-82", "2027-03-31");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-82");
    COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-82");
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Send Avtodetal Import your Murabaha contract" });
    expect(planOf("qibla")?.body).toMatch(/agrees it with you here, then you record the sale and release the documents/);
    // and the document is named so wherever it shows (the file's documents, the public verification)
    expect(docOn(file(), "BANKADV")).toEqual({ en: "Murabaha contract", ar: "عقد المرابحة" });
    expect(docOn({ ...file(), financing: { ...file().financing!, kind: "trust_receipt" } }, "BANKADV").en).toBe("Trust receipt");
    expect(docOn({ ...file(), financing: undefined }, "BANKADV").en).toBe("Bank's request for payment");
  });

  it("a bank not working on Sila: the importer records its decision and its sale from its letters", () => {
    // (the bank never opened its link, nor sent or did anything on the file)
    st.orgs.qibla.member = false;
    for (const r of st.requests) if (r.to === "qibla") delete r.opened;
    for (const id of file().docs) if (st.docs[id]?.submittedBy === "qibla") st.docs[id].submittedBy = "kap";
    financed("murabaha");
    expect(code(() => COMMANDS.answerFinancing(st, imp, FILE, true, ""))).toBe("no_ref");
    // granted: from the bank's letter, added first (signed on upload, as every document)
    expect(code(() => COMMANDS.answerFinancing(st, imp, FILE, true, "QB-MRB-9"))).toBe("no_letter");
    FORM.addDocument(st, imp, FILE, "FINLETTER", { name: "QB-MRB-9.pdf", size: 1000 }, { number: "QB-MRB-9" });
    COMMANDS.answerFinancing(st, imp, FILE, true, "QB-MRB-9");
    expect(file().financing?.answer?.recordedBy).toBe("kap");
    // with the bank's letter, issued by it: the importer's and its bank's only (its price and profit are theirs)
    const letter = file().docs.map((id) => st.docs[id]).find((d) => d?.type === "FINLETTER")!;
    expect(letter).toMatchObject({ number: "QB-MRB-9", issuer: "qibla", submittedBy: "kap" });
    expect(seesDoc(st, file(), "kap", letter.id)).toBe(true);
    expect(seesDoc(st, file(), "qibla", letter.id)).toBe(true);
    for (const org of [file().exporter, file().broker, file().agent].filter((x): x is string => !!x)) expect(seesDoc(st, file(), org, letter.id), org).toBe(false);
    COMMANDS.recordMurabahaSale(st, imp, FILE, "QB-MRB-9-S");
    expect(file().financing?.sold?.recordedBy).toBe("kap");
    // once, under the bank's reference: no second decision
    expect(code(() => COMMANDS.answerFinancing(st, bank, FILE, false, "", undefined, "No"))).toBe("not_now");
  });

  it("declined: the financing stays as chosen; the importer names another bank, which is asked afresh", () => {
    financed("murabaha");
    expect(code(() => COMMANDS.answerFinancing(st, bank, FILE, false, ""))).toBe("no_reason");
    COMMANDS.answerFinancing(st, bank, FILE, false, "", undefined, "The facility limit is used");
    expect(file().financing?.answer).toMatchObject({ granted: false, reason: "The facility limit is used" });
    // nothing to ask again or change on this file: it was chosen as the file opened (the owner, 3 November)
    expect(code(() => COMMANDS.askFinancing(st, imp, FILE, "trust_receipt"))).toBe("not_now");
    expect(code(() => COMMANDS.askFinancing(st, imp, FILE, null))).toBe("not_now");
    // (under Murabaha the bank decides before it issues the credit: none issued yet, so another bank may be named)
    const lc = itemOf("LC"); if (lc) { file().docs = file().docs.filter((id) => id !== lc.doc); delete lc.doc; }
    st.orgs.burgan = { ...st.orgs.qibla, id: "burgan", name: { en: "Burgan Bank K.S.C.", ar: "بنك برقان" }, short: { en: "Burgan Bank", ar: "بنك برقان" } };
    COMMANDS.nameBank(st, imp, FILE, "burgan");
    expect(file().bank).toBe("burgan");
    expect(file().financing).toMatchObject({ kind: "murabaha" });
    expect(file().financing?.answer).toBeUndefined();
  });

  it("declined under the bank's reference: every line gives it, the key fact says it, another bank only while none is bound (B1)", () => {
    financed("trust_receipt");
    COMMANDS.answerFinancing(st, bank, FILE, false, "QB-FIN-0877", undefined, "No import loan on this facility.");
    // the reference the bank gave is on the history, the importer's notice and the card, as a declined credit's is
    expect(file().events.at(-1)?.action.en).toBe("Severny Kapital Bank declined an import loan against a trust receipt (QB-FIN-0877): No import loan on this facility.");
    expect(st.notices.find((n) => n.org === "kap" && /declines the financing/.test(n.title.en))?.body.en).toBe("Reference QB-FIN-0877: No import loan on this facility. You settle with the bank yourselves.");
    expect(financingWords(st, file(), "kap").where?.en).toBe("Declined by Severny Kapital Bank (QB-FIN-0877): No import loan on this facility.");
    // said to the bank, its own decision is its own
    expect(financingWords(st, file(), "qibla").where?.en).toBe("You declined it (QB-FIN-0877): No import loan on this facility.");
    // the file's key fact says where it stands, not only what was asked
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan against a trust receipt · declined by Severny Kapital Bank");
    // the credit Qibla issued binds it (UCP 600 Art. 7(b)): no other bank is offered, and naming one says why
    expect(anotherBankFor(st, file(), imp)).toBeUndefined();
    st.orgs.burgan = { ...st.orgs.qibla, id: "burgan", email: "tf@burgan.com", name: { en: "Burgan Bank K.S.C.", ar: "بنك برقان" }, short: { en: "Burgan Bank", ar: "بنك برقان" } };
    expect(code(() => COMMANDS.nameBank(st, imp, FILE, "burgan"))).toBe("credit_issued");
    // before the credit is issued, with the request still out with Qibla: asked afresh of another bank, the first withdrawn
    const lc = itemOf("LC"); file().docs = file().docs.filter((id) => id !== lc.doc); delete lc.doc; lc.state = "to_submit";
    expect(anotherBankFor(st, file(), imp)).toBe("ask");
    // with no request out, a bank is simply named
    lc.owner = "kap";
    expect(anotherBankFor(st, file(), imp)).toBe("name");
  });

  it("granted: the key fact gives the bank's reference", () => {
    financed("trust_receipt");
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan against a trust receipt");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-TR-2610", "2027-01-29");
    expect(financingWords(st, file(), "kap").fact?.en).toBe("Import loan against a trust receipt · granted by Severny Kapital Bank (QB-TR-2610)");
    expect(financingWords(st, file(), "qibla").where?.en).toBe("You granted it, reference QB-TR-2610, repaid by 29 Jan 2027.");
  });

  it("chosen once: as the file opens, or on a file its broker opened, by the importer before the supplier answers the order", () => {
    expect(code(() => COMMANDS.askFinancing(st, imp, FILE, "murabaha"))).toBe("not_now");
    file().createdBy = "bahar";
    delete file().order;
    financed("murabaha");
    expect(file().financing?.kind).toBe("murabaha");
    expect(code(() => COMMANDS.askFinancing(st, imp, FILE, "trust_receipt"))).toBe("not_now");
  });

  it("under a collection, the bank named decides the financing before it takes the collection on", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "TH", post: "spb", exporter: "siam", currency: "USD", incoterm: "FOB Bangkok",
      codes: ["9405420039"], share: false, billKind: "paper", payment: "cad", collection: "dp", financing: "trust_receipt" } as NewShipment) as string;
    COMMANDS.nameBank(st, imp, id, "qibla");
    expect(planOf("qibla", id)).toMatchObject({ tone: "do", title: "Decide Avtodetal Import's financing" });
    const desk = { org: "qibla", person: Object.values(st.people).find((p) => p.org === "qibla")!.id };
    COMMANDS.answerFinancing(st, desk, id, true, "QB-TR-C", "2027-05-01");
    expect(planOf("qibla", id)).toMatchObject({ tone: "do", title: "Handle the collection, or decline it" });
  });

  it("financed under a collection against payment: the bank sends its Murabaha contract, never a request for payment, and title doesn't skip it", () => {
    Object.assign(file(), { payment: "cad", collection: "dp" });
    financed("murabaha");
    COMMANDS.answerFinancing(st, bank, FILE, true, "QB-MRB-90", "2027-03-31");
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL-90");
    COMMANDS.setCollectionTerms(st, seller, FILE, { account: "TH12 3456", charges: "drawee", protest: false, onUnpaid: "hold" });
    expect(docOn(file(), "BANKADV")).toEqual({ en: "Murabaha contract", ar: "عقد المرابحة" });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-90");
    expect(planOf("qibla")?.body).toMatch(/Upload the Murabaha contract your system issued\. Uploading it is your presentation/);
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "MRB-90", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    expect(st.notices.some((n) => n.org === "kap" && /buys the goods on .* documents: agree its Murabaha sale/.test(n.title.en))).toBe(true);
    // the importer pays nothing now: its step is the bank's sale to agree, said once (R5 by hand on Test, 4 November)
    const p = planOf("kap");
    expect(p).toMatchObject({ tone: "do", title: "Agree Severny Kapital Bank's Murabaha sale" });
    expect(p?.body).not.toMatch(/\bPay\b|pay Qibla/);
    // (the title names the bank: its line says "the bank's Murabaha", once; D570)
    expect(p?.body.match(/Under the bank's Murabaha/g)).toHaveLength(1);
    // (in the order the acts come: agree, mark it agreed, then the bank releases; manual run 19)
    expect(p?.body).toMatch(/payable by 31 Mar 2027\. Agree the sale with the bank, then mark it agreed on the contract, and it releases the documents\.$/);
    COMMANDS.honourCollection(st, imp, FILE, set, undefined, "MRB-AGREED");
    expect(planOf("kap")).toMatchObject({ tone: "wait", title: "Severny Kapital Bank releases the documents to you" });
    expect(planOf("kap")?.body).toMatch(/^You marked its Murabaha sale agreed on .*\. The bank records its sale to you, then releases the documents\.$/);
    // sold and released, the bank pays the seller for the goods it bought: the importer paid nothing
    COMMANDS.recordMurabahaSale(st, bank, FILE, "QB-MRB-90-S");
    COMMANDS.recordBankAct(st, bank, FILE, set, "released", "QB-REL-90");
    expect(planOf("qibla")).toMatchObject({ tone: "do", title: "Remit the proceeds to Siam Tyre Industry" });
    expect(planOf("qibla")?.body).toMatch(/^You bought the goods on the seller's documents and sold them to Avtodetal Import under Murabaha \(QB-REL-90\)\. Remit the proceeds/);
  });

  it("under a collection, the seller with its documents in waits on the bank taking the collection on", () => {
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const i of file().checklist) if (i.owner === "siam" && i.state !== "checked") Object.assign(i, { state: "checked" });
    // (what Sila read with low confidence, confirmed)
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.setCollectionTerms(st, seller, FILE, { account: "TH12 3456", charges: "drawee", protest: true, onUnpaid: "hold", tenor: { days: 30, from: "bl" } });
    expect(planOf("siam")?.body).toMatch(/^Your documents are in\. They go to Severny Kapital Bank for collection once it agrees to handle it, and it presents them to Avtodetal Import for acceptance of your draft\.$/);
  });

  it("under a collection with no bank named yet, the seller's documents wait on the bank the importer names, never 'the importer takes it from here' (B2)", () => {
    Object.assign(file(), { payment: "cad", collection: "da", bank: undefined, collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const i of file().checklist) if (i.owner === "siam" && i.state !== "checked") Object.assign(i, { state: "checked" });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    // the bill is in: its originals go through the bank, never by courier to the buyer before one is named
    expect(itemOf("BL").doc).toBeTruthy();
    expect(originalsOwed(st, file(), "siam")).toBeUndefined();
    expect(planOf("siam")?.body).toBe("Your documents are in. They go for collection, with your collection instruction, to the bank Avtodetal Import names, once it agrees to handle it. It presents them to Avtodetal Import for acceptance of your draft.");
    // and the importer's lead names the act it does at the bank: under D/A it accepts the draft, it doesn't "settle"
    expect(planOf("kap")?.title).toBe("Accept the draft at your bank to receive the documents");
  });

  it("only through the banks against payment, and only the importer asks", () => {
    const open = (more: Partial<NewShipment>) => COMMANDS.createShipment(st, imp, { mode: "sea", country: "TH", post: "spb", exporter: "siam", currency: "USD", incoterm: "FOB Bangkok",
      codes: ["9405420039"], share: false, billKind: "paper", ...more } as NewShipment) as string;
    const da = open({ payment: "cad", collection: "da" });
    expect(code(() => COMMANDS.askFinancing(st, imp, da, "trust_receipt"))).toBe("not_now");
    const oa = open({ payment: "open", financing: "murabaha" });
    expect(file(oa).financing).toBeUndefined();
    // asked at opening; the payment moved to open account takes it off
    const lc = open({ payment: "lc", financing: "trust_receipt" });
    expect(file(lc).financing?.kind).toBe("trust_receipt");
    COMMANDS.correctDetails(st, imp, lc, { payment: "open" });
    expect(file(lc).financing).toBeUndefined();
    expect(code(() => COMMANDS.askFinancing(st, seller, FILE, "trust_receipt"))).toBe("not_now");
  });
});
