import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { againstTerms, creditOf, examineBy, lastToPresent, nextActs, presentBy, presentation, dueFrom, shortAdviceOk } from "@core/bank";
import { collectionStepList } from "@core/bank-card";
import { bankSetPage } from "@core/set-page";
import { blDraft, runChecks } from "@core/engine";
import { sameCompany } from "@core/parties";
import { planFor } from "@core/plan";
import { canReceiveOriginals, canSendSetOriginals } from "@core/policy";
import { certsToBank, originalsOwed } from "@core/originals";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";

// the bank's advice to the importer: its own document, uploaded with what it asks (the documents' amount)
const advise = (a: Parameters<typeof COMMANDS.sendAdvice>[1], file: string, setId: string, number: string) => {
  const x = (st.bankSets ?? []).find((y) => y.id === setId)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, a, file, setId, undefined, { number, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
};

// A credit's own terms and a bank's acts as the rules give them: the presentation period and the tolerance on the
// amount the credit states (UCP 600 Art. 14 c, 30 a); five banking days to examine (Art. 14 b), both facts on the file
// when past, never Sila's judgement; a refusal states what the bank does with the documents (Art. 16 c iii), which may
// be returned; under a collection against acceptance, the accepted draft's maturity, then its payment or not (URC 522).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const credit = () => st.docs[itemOf("LC").doc!];

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });
// what Sila tells a party to do on the file now, as its screens show it
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
}

describe("a credit's own terms", () => {
  it("set the days to present within and the tolerance on its amount", () => {
    const bl = st.docs[itemOf("BL").doc!];
    credit().validUntil = "2027-06-30";
    const at21 = presentBy(st, file())!;
    credit().presentationDays = 30;
    expect(creditOf(st, file())!.presentationDays).toBe(30);
    expect(Date.parse(presentBy(st, file())!) - Date.parse(at21)).toBe(9 * 86_400_000);
    expect(Date.parse(presentBy(st, file())!) - Date.parse(bl.date!)).toBe(30 * 86_400_000);
    // an invoice 5% over an "about" amount stands within its 10%
    const inv = st.docs[itemOf("INV").doc!];
    credit().total = 100_000; inv.total = 105_000; inv.currency = credit().currency;
    expect(againstTerms(st, file()).find((r) => r.label.en === "Amount")!.ok).toBe(false);
    credit().tolerance = 10;
    expect(againstTerms(st, file()).find((r) => r.label.en === "Amount")!.ok).toBe(true);
  });

  it("a late presentation is said at the bank the credit is available with, the place for presentation (UCP 600 Art. 6(d)(ii); manual run 14, M154)", () => {
    // the seller still owes a document the credit calls for, its last day to present gone
    const s = file();
    s.shippedAtOpening = true;
    st.reviews = st.reviews.filter((r) => r.shipment !== FILE);
    s.checklist.push({ key: "credit-BENCERT", type: "BENCERT", label: { en: "Beneficiary's certificate" }, owner: s.exporter, due: "before_shipping", state: "to_submit", addedBy: "credit" } as never);
    const late = (_lang: "en") => {
      const v = viewFor(st, "siam"), p = Object.values(v.people).find((x) => x.org === "siam")!;
      const me = { ws: "trade", org: v.orgs.siam, person: p, actor: seller, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
      const w = words;
      return planFor(v.shipments.find((x) => x.id === FILE)!, me, Date.parse(presentBy(st, s)!) + 8 * 86_400_000, w as never).body ?? "";
    };
    // a credit available with any bank: presented to the issuing bank
    expect(late("en")).toMatch(/the documents were due at Severny Kapital Bank by /);
    // available with the seller's bank: presented there, never "due at" the issuing bank
    credit().availableWith = "Bangkok Commerce Bank, Silom Branch";
    expect(late("en")).toMatch(/the documents were due at Bangkok Commerce Bank, Silom Branch by /);
    expect(late("en")).not.toMatch(/due at Severny/);
  });
});

describe("the insurance against the credit (UCP 600 Art. 28)", () => {
  const row = (label: string) => againstTerms(st, file()).find((r) => r.label.en === label);
  // the seller's certificate for 110 % of the invoice, in the credit's currency, dated the day after the bill
  function insure(extra: Record<string, unknown> = {}) {
    const inv = st.docs[itemOf("INV").doc!], bl = st.docs[itemOf("BL").doc!];
    inv.currency = credit().currency;
    const day = new Date(Date.parse(bl.date) + 86_400_000).toISOString().slice(0, 10);
    FORM.addDocument(st, seller, FILE, "INSCERT", { name: "ins.pdf", size: 900 }, { number: "MC-26-0415", date: day, currency: credit().currency, total: Math.ceil((inv.total ?? 0) * 1.1), ...extra });
    return Object.values(st.docs).find((d) => d.type === "INSCERT" && d.shipment === FILE)!;
  }

  it("is dated by the shipment, or shows its cover effective by then (e)", () => {
    setEnv({ now: () => Date.parse(AT) + 30 * 86_400_000 });
    const ins = insure(), bl = st.docs[itemOf("BL").doc!];
    expect(row("Insurance")).toMatchObject({ ok: false, docs: [ins.id] });
    expect(row("Insurance")!.detail.en).toMatch(/^The insurance is dated .+, after the goods were shipped on .+, and shows no cover effective by then$/);
    // Sila's own check says it too, and holds the presentation on it for the seller to decide
    expect(runChecks(st, file()).find((c) => c.key === "credit")).toMatchObject({ state: "fail" });
    // the cover effective from the day of shipment: it stands
    ins.effective = bl.date.slice(0, 10);
    expect(row("Insurance")).toMatchObject({ ok: true });
    expect(row("Insurance")!.detail.en).toMatch(/^Insured for USD [0-9,]+; insurance dated after shipment, its cover effective from /);
    // (effective only from the day after: no better)
    ins.effective = new Date(Date.parse(bl.date) + 86_400_000).toISOString().slice(0, 10);
    expect(row("Insurance")!.ok).toBe(false);
    // dated on the day of shipment: no effective date needed
    ins.date = bl.date; delete ins.effective;
    expect(row("Insurance")!.ok).toBe(true);
  });

  it("covers the voyage from the country of loading to the country of discharge ((f)(iii))", () => {
    setEnv({ now: () => Date.parse(AT) + 30 * 86_400_000 });
    const bl = st.docs[itemOf("BL").doc!];
    bl.polCode = "THLCH"; bl.podCode = "RULED";
    const ins = insure({ effective: bl.date.slice(0, 10), polCode: "THLCH", podCode: "AEJEA" });
    expect(row("Insurance")).toMatchObject({ ok: false });
    expect(row("Insurance")!.detail.en).toBe("The insurance covers the voyage to the United Arab Emirates, but the goods are discharged in Russia");
    ins.podCode = "RULED"; ins.polCode = "CNNBO";
    expect(row("Insurance")!.detail.en).toBe("The insurance covers the voyage from China, but the goods are loaded in Thailand");
    ins.polCode = "THBKK";
    expect(row("Insurance")!.ok).toBe(true);
    // without the places as codes on both, Sila says nothing of them: the bank reads them
    delete bl.podCode; ins.podCode = "AEJEA";
    expect(row("Insurance")!.ok).toBe(true);
  });

  it("holds the presentation on what it finds, as on any other term", () => {
    setEnv({ now: () => Date.parse(AT) + 30 * 86_400_000 });
    insure();
    const held = presentation(st, file(), new Date(Date.parse(AT) + 30 * 86_400_000).toISOString())?.held ?? againstTerms(st, file()).filter((r) => r.ok === false);
    expect(held.map((r) => r.label.en)).toContain("Insurance");
  });

  it("an invoice that names its buyer is made out to the applicant (Art. 18(a)(ii)), its legal form aside", () => {
    const inv = st.docs[itemOf("INV").doc!], imp = st.orgs[file().importer];
    delete inv.buyerName;
    expect(row("Invoice made out to the applicant")).toBeUndefined();
    inv.buyerName = `${imp.name.en.toUpperCase()} LLC`;
    expect(row("Invoice made out to the applicant")).toMatchObject({ ok: true, docs: [inv.id] });
    inv.buyerName = "Kolos Foods Co.";
    expect(row("Invoice made out to the applicant")).toMatchObject({ ok: false });
    expect(row("Invoice made out to the applicant")!.detail.en).toBe(`The invoice is made out to Kolos Foods Co., not the applicant ${imp.name.en}`);
    expect(runChecks(st, file()).find((c) => c.key === "credit")?.detail.en).toMatch(/the invoice is made out to Kolos Foods Co\., not the applicant/i);
  });

  it("reads a company's name as a bank does: case, punctuation and legal form aside, nothing else", () => {
    const o = { name: { en: "Gorizont Trading Company" }, short: { en: "Gorizont" } };
    expect(["gorizont trading co. llc", "GORIZONT TRADING CO", "Gorizont Trading Company LLC", "Gorizont"].map((x) => sameCompany(o, x))).toEqual([true, true, true, true]);
    expect(["Gorizont Logistics", "Horizon Trading", "", undefined].map((x) => sameCompany(o, x))).toEqual([false, false, false, false]);
  });

  it("an invoice that states a credit's number states this credit's (Art. 14(d))", () => {
    const inv = st.docs[itemOf("INV").doc!];
    delete inv.creditRef;
    expect(row("Credit number on the invoice")).toBeUndefined();
    inv.creditRef = "LC-2026-0999";
    expect(row("Credit number on the invoice")).toMatchObject({ ok: false, docs: [inv.id, credit().id] });
    expect(row("Credit number on the invoice")!.detail.en).toBe(`The invoice states credit LC-2026-0999; this credit is ${credit().number}`);
    inv.creditRef = ` ${credit().number.toLowerCase()} `;
    expect(row("Credit number on the invoice")!.ok).toBe(true);
  });
});

describe("a presentation", () => {
  it("is checked as of the day it is presented, and presenting after the last day is on the file", () => {
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    const late = Date.parse(presentBy(st, file())!) + 3 * 86_400_000;
    setEnv({ now: () => late });
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    const s = st.bankSets!.find((x) => x.id === set)!;
    expect(s.terms.find((r) => /days of shipment/.test(r.label.en))?.ok).toBe(false);
    expect(file().wentAhead?.some((w) => w.step === "bank:present" && w.open.some((x) => x.code === "presented_late"))).toBe(true);
    // without every document the credit calls for: the seller's call too, Sila's pre-check on the file for the bank
    expect(file().wentAhead?.some((w) => w.step === "bank:present" && w.open.some((x) => /^Documents called for: Not in this set/.test(x.reason.en)))).toBe(true);
  });

  it("complying with an amendment the seller hasn't answered, accepts it (UCP 600 Art. 10(c); QA CF-05)", () => {
    const inv = st.docs[itemOf("INV").doc!], was = credit();
    inv.currency = was.currency; inv.total = (was.total ?? 0) + 2000;
    FORM.submitDocument(st, bank, FILE, itemOf("LC").key, { name: "lc-a1.pdf", size: 900, sha256: "cd".repeat(32) }, "link", undefined,
      { number: was.number, currency: was.currency, total: (was.total ?? 0) + 3000, amendment: "1" });
    const am = credit();
    expect(am.amendment?.state).toBe("pending");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [inv.id, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    expect(am.amendment).toMatchObject({ state: "accepted", presented: true });
    expect(file().events.some((e) => /изменение № 1 .+ принято представлением документов, соответствующих ему \(UCP 600, ст\. 10\(c\)\)/.test(e.action.ru ?? ""))).toBe(true);
    expect(st.bankSets!.find((x) => x.id === set)!.terms.find((r) => r.label.en === "Amount")?.ok).toBe(true);
  });

  it("of an eBL is held under a credit not subject to eUCP, and passes once it is (eUCP 2.1, field 40E)", () => {
    file().billKind = "ebl";
    const row = () => againstTerms(st, file()).find((r) => /eUCP/.test(r.label.en));
    credit().rules = "UCP LATEST VERSION";
    expect(row()?.ok).toBe(false);
    credit().rules = "EUCP LATEST VERSION";
    expect(row()?.ok).toBe(true);
    // a paper bill under the same credit: nothing to say
    file().billKind = "paper";
    expect(row()).toBeUndefined();
  });

  it("under eUCP is the presentation itself: nothing goes to the bank by courier, and the paper originals go to the importer direct (owner, 5 Nov)", () => {
    const docs = [itemOf("INV").doc!, itemOf("BL").doc!];
    // under plain UCP 600 the bank examines the originals: the set waits for them
    credit().rules = "UCP LATEST VERSION";
    const paper = COMMANDS.makeBankSet(st, seller, FILE, docs, { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, paper, "");
    const p = st.bankSets!.find((x) => x.id === paper)!;
    expect(p.received).toBeUndefined();
    expect(canSendSetOriginals(st, file(), seller, p)).toBe(true);
    expect(originalsOwed(st, file())?.to).toBe(file().bank);
    // under eUCP, presented in Sila is received: the bank examines from now, and no courier is asked of anyone for it
    credit().rules = "EUCP LATEST VERSION";
    const e = COMMANDS.makeBankSet(st, seller, FILE, docs, { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, e, "");
    const x = st.bankSets!.find((y) => y.id === e)!;
    expect(x.received?.at).toBe(x.presentedAt);
    expect(examineBy(x)).toBeDefined();
    expect(planOf("siam")?.title ?? "").not.toMatch(/originals/i);
    expect(nextActs(file(), x, st.bankSets).length).toBeGreaterThan(0);
    // the paper bills the port needs go from the seller to the importer direct, not through the bank
    const owed = originalsOwed(st, file());
    expect(owed?.to).toBe(file().importer);
    expect(owed?.how).toBe("courier");
    // hybrid (owner, 5 Nov): the seller may still send paper originals to the bank beside the presentation; nothing
    // waits on them, and the bank records them received apart from the documents it already has
    expect(canReceiveOriginals(st, file(), bank, x)).toBe(false);
    expect(canSendSetOriginals(st, file(), seller, x)).toBe(true);
    const received = x.received!.at;
    COMMANDS.sendSetOriginals(st, seller, FILE, e, "DHL", "DHL-123");
    expect(canSendSetOriginals(st, file(), seller, x)).toBe(false);
    expect(originalsOwed(st, file())?.to).toBe(file().bank);
    expect(canReceiveOriginals(st, file(), bank, x)).toBe(true);
    // with paper on its way the bank may examine at once, but its five banking days don't run yet (eUCP 2.1 Art. e7(a))
    expect(examineBy(x)).toBeUndefined();
    const later = Date.parse(AT) + 6 * 86_400_000;
    setEnv({ now: () => later });
    COMMANDS.receiveOriginals(st, bank, FILE, e, "QB-PAPER-1");
    expect(x.paperIn?.ref).toBe("QB-PAPER-1");
    expect(x.received?.at).toBe(received);
    // from the paper's receipt
    expect(Date.parse(examineBy(x)!)).toBeGreaterThan(later);
    expect(canReceiveOriginals(st, file(), bank, x)).toBe(false);
  });

  it("under eUCP the bank waits for no certificate on paper: an agency's originals go to the importer direct, by road with the truck", () => {
    // the file's bill an eBL, and the seller's veterinary certificate that goes with the goods only as an original
    const bl = st.docs[itemOf("BL").doc!];
    bl.ebl = { state: "active", holder: "siam", carrier: "msc", form: "to_order", steps: [] } as never;
    const cert = { ...bl, id: "D-VET-1", type: "VET" as const, ebl: undefined, number: "VC-1" };
    st.docs[cert.id] = cert as never;
    file().docs.push(cert.id);
    file().checklist.push({ ...itemOf("INV"), key: "vet", type: "VET", rule: "G-VET", doc: cert.id, owner: "siam" } as never);
    // under plain UCP 600 the bank waits for it with the eBL; under eUCP it doesn't
    credit().rules = "UCP LATEST VERSION";
    expect(certsToBank(st, file(), [cert.id])).toEqual([cert.id]);
    credit().rules = "EUCP LATEST VERSION";
    expect(certsToBank(st, file(), [cert.id])).toEqual([]);
    // the certificate alone goes, from the seller, to the importer: by courier, or with the truck by road
    expect(originalsOwed(st, file())).toMatchObject({ bills: false, certs: ["VET"], to: file().importer, from: "siam", how: "courier" });
    file().mode = "land";
    expect(originalsOwed(st, file())?.how).toBe("truck");
    // a collection's bank still waits for it, eUCP aside
    file().payment = "cad";
    expect(certsToBank(st, file(), [cert.id])).toEqual([cert.id]);
  });

  it("warns the seller when the transport document isn't made out as the credit asks (field 46A), and holds nothing back (owner, 5 Nov)", () => {
    const row = () => againstTerms(st, file()).find((r) => r.label.en === "Consignee the credit asks for");
    const bl = st.docs[itemOf("BL").doc!], bank = file().bank!;
    // the credit doesn't say: nothing to check
    expect(row()).toBeUndefined();
    credit().consigneeAsked = "order_issuing_bank";
    bl.consignee = bank;
    expect(row()?.ok).toBe(true);
    expect(row()?.detail.en).toMatch(/^Made out to the order of .+, as .+ asks$/);
    // made out to the importer instead: a warning naming both, the seller's call, the bank's decision
    bl.consignee = file().importer;
    expect(row()?.ok).toBe(false);
    expect(row()?.detail.en).toMatch(/asks for the bill of lading made out to the order of .+; it is made out to the order of .+\. The bank may refuse it/);
    expect(presentation(st, file(), AT)?.held.some((r) => r.label.en === "Consignee the credit asks for") ?? true).toBe(true);
    // the applicant asked: the importer named is right
    credit().consigneeAsked = "applicant";
    expect(row()?.ok).toBe(true);
    // consigned to the issuing bank
    credit().consigneeAsked = "issuing_bank";
    bl.consignee = bank;
    expect(row()?.ok).toBe(true);
    // to the shipper's order, endorsed on (ISBP 821 E5; B6, 8 Nov): the bill to the bank's order isn't what it asks
    credit().consigneeAsked = "order_shipper";
    expect(row()?.ok).toBe(false);
    expect(row()?.detail.en).toMatch(/asks for the bill of lading made out to the shipper's order and endorsed; it is made out to the order of .+\. The bank may refuse it/);
    bl.consignee = file().exporter;
    expect(row()?.ok).toBe(true);
    expect(row()?.detail.en).toMatch(/^Made out to the shipper's order and endorsed, as .+ asks$/);
    // the carrier's draft follows what the credit asks: to the shipper's order, to be endorsed on
    expect(blDraft(st, file(), "line")).toMatchObject({ consignee: file().exporter, toOrder: true });
    credit().consigneeAsked = "order_issuing_bank";
    expect(blDraft(st, file(), "line").consignee).toBe(bank);
  });

  it("holds a bill transshipped against a credit that prohibits it (field 43T), unless the goods went in a container (UCP 600 Art. 20(b)-(c); QA CF-08)", () => {
    const row = () => againstTerms(st, file()).find((r) => r.label.en === "Transshipment");
    const bl = st.docs[itemOf("BL").doc!];
    bl.transshipAt = "Busan"; bl.container = "";
    // the credit doesn't prohibit it: transshipment allowed, nothing to check
    expect(creditOf(st, file())!.transship).toBe(true);
    expect(row()).toBeUndefined();
    credit().transship = "not allowed";
    expect(creditOf(st, file())!.transship).toBe(false);
    expect(row()).toMatchObject({ ok: false, docs: [bl.id, credit().id], credit: true });
    expect(row()!.detail.en).toBe(`${credit().number} prohibits transshipment (field 43T); the bill of lading states transshipment at Busan, and no container. The bank may refuse it`);
    // shipped in a container, as the bill shows: acceptable even so (Art. 20(c)(ii))
    bl.container = "MSKU1234565";
    expect(row()?.ok).toBe(true);
    // a bill without transshipment complies
    delete bl.transshipAt; bl.container = "";
    expect(row()?.ok).toBe(true);
  });

  it("holds a bill with cargo shut out against a credit that prohibits partial shipments (field 43P): the rest goes on another bill (QA CF-08; the article's text: needs source)", () => {
    const row = () => againstTerms(st, file()).find((r) => r.label.en === "Cargo shut out");
    const bl = st.docs[itemOf("BL").doc!];
    bl.shutOut = 20;
    // (partial shipments allowed, unstated: nothing to hold)
    expect(row()).toBeUndefined();
    credit().partials = "not allowed";
    expect(row()).toMatchObject({ ok: false, docs: [bl.id, credit().id], credit: true });
    expect(row()!.detail.en).toBe(`${credit().number} prohibits partial shipments (field 43P); the bill of lading states 20 packages shut out, the rest to go on another bill. The bank may refuse it`);
    delete bl.shutOut;
    expect(row()).toBeUndefined();
  });

  it("counts the bank's five banking days, the weekend aside; a refusal after them is recorded as it is, and flagged: the bank decides (UCP 600 Art. 16(f); QA CF-02)", () => {
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    // the originals received on a Thursday: Friday and Saturday aren't banking days, so the fifth falls on the next
    // Thursday (UCP 600 Art. 14(b): the days run from the presentation of the originals)
    const thursday = Date.parse("2026-10-15T08:00:00.000Z");
    setEnv({ now: () => thursday });
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-9");
    const s = st.bankSets!.find((x) => x.id === set)!;
    expect(examineBy(s)!.slice(0, 10)).toBe("2026-10-22");
    setEnv({ now: () => thursday + 9 * 86_400_000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "discrepant", "QB-D-9", "Late shipment", [], { disposal: "returning" });
    expect(file().wentAhead?.some((w) => w.step === "bank:examined") ?? false).toBe(false);
    expect(JSON.stringify(file().wentAhead?.find((w) => w.step === "bank:late"))).toContain("Отказ записан после 22 окт. 2026 г. — пятого банковского дня после получения документов: банк, не уведомивший об отказе в течение пяти банковских дней, не вправе ссылаться на несоответствие документов (UCP 600, ст. 14(b), 16(f))");
    expect(st.bankSets!.find((x) => x.id === set)!.acts![0].disposal).toBe("returning");
    // the seller reads it on its own file, as the importer does
    expect(viewFor(st, seller.org).shipments.find((x) => x.id === FILE)!.wentAhead?.some((w) => w.step === "bank:late")).toBe(true);
    // the documents go back: nothing more on this set
    COMMANDS.recordBankAct(st, bank, FILE, set, "returned", "QB-R-9");
    expect(nextActs(file(), st.bankSets!.find((x) => x.id === set)!)).toEqual([]);
    // a credit's documents returned may be presented again: the bank's role runs on
    expect(file().bankSettled).toBeUndefined();
  });
});

describe("a collection against acceptance", () => {
  it("records the draft's maturity on acceptance, then its payment, and the proceeds remitted end the bank's part", () => {
    const f = file();
    f.payment = "cad"; f.collection = "da";
    // the bank takes the collection on before the documents go to it
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL-1");
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "IN-1");
    advise(bank, FILE, set, "QB-P-1");
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-A-1")).toThrow(expect.objectContaining({ code: "no_maturity" }));
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-A-1", "", [], { maturity: "2027-01-15T12:00:00.000Z" });
    const s = st.bankSets!.find((x) => x.id === set)!;
    expect(s.acts!.at(-1)!.maturity).toBe("2027-01-15T12:00:00.000Z");
    // the documents are the importer's now; the bank's part runs to the maturity
    expect(f.bankSettled).toBeUndefined();
    // paid early, or at maturity; dishonoured only if unpaid then
    expect(nextActs(f, s, [], "2027-01-14T12:00:00.000Z")).toEqual(["paid"]);
    expect(nextActs(f, s, [], "2027-01-15T12:00:00.000Z")).toEqual(["paid", "dishonoured"]);
    COMMANDS.recordBankAct(st, bank, FILE, set, "paid", "QB-PAY-1");
    // paid: the proceeds go to the seller (URC 522, Art. 16), and that ends its part
    expect(f.bankSettled).toBeUndefined();
    expect(nextActs(f, s)).toEqual(["remitted"]);
    COMMANDS.recordBankAct(st, bank, FILE, set, "remitted", "QB-REM-1");
    expect(f.bankSettled).toBeDefined();
    expect(nextActs(f, s)).toEqual([]);
  });
});

describe("a collection's documents not as its instruction lists them", () => {
  it("one other than listed is advised with how it differs, in the bank's words, to the seller, the importer and its own step (manual run E6, file D)", () => {
    const f = file();
    f.payment = "cad"; f.collection = "dp";
    COMMANDS.resolveReview(st, seller, "RV-0415-COO");
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL-3");
    const inv = itemOf("INV").doc!, bl = itemOf("BL").doc!;
    const id = COMMANDS.makeBankSet(st, seller, FILE, [inv, bl], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, id, "");
    const set = () => st.bankSets!.find((x) => x.id === id)!;
    // a bill of lading in 2 of the 3 originals it states: "other than listed", and how; without the how, nothing to act on
    expect(shortAdviceOk(set().docs, [{ doc: bl, how: "other" }])).toBe(false);
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-5", [{ doc: bl, how: "other" }])).toThrow(expect.objectContaining({ code: "short_how" }));
    expect(set().received).toBeUndefined();
    COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-5", [{ doc: bl, how: "other", note: "2 of the 3 original bills" }]);
    expect(set().short?.docs).toEqual([{ doc: bl, how: "other", note: "2 of the 3 original bills" }]);
    // the seller hears what to send, the bank's own step keeps what it advised, and the importer's request says it
    expect(st.notices.some((n) => n.org === "siam" && /\(other than listed: 2 of the 3 original bills\)/.test(n.body.en))).toBe(true);
    expect(planOf("siam").body).toMatch(/other than listed: 2 of the 3 original bills/);
    const docs = collectionStepList(st, f, "severny", bank)!.find((x) => x.key === "docs")!;
    expect((docs.text ?? []).map((x) => x.en).join(" | ")).toMatch(/other than listed: 2 of the 3 original bills/);
    advise(bank, FILE, id, "QB-P-5");
    expect(st.notices.some((n) => n.org === f.importer && /other than listed: 2 of the 3 original bills/.test(n.body.en))).toBe(true);
    // the seller sends it, the bank records it in: the set's page gives each on its line as the rest, its day, never a time
    COMMANDS.sendSetOriginals(st, seller, FILE, id, "DHL", "DHL-88");
    COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-6");
    const row = JSON.stringify(bankSetPage(st, f, set(), f.importer, { org: f.importer, person: Object.keys(st.people).find((id) => (st.people[id] as { org?: string }).org === f.importer) ?? "p-x" }));
    expect(row).toMatch(/other than listed: 2 of the 3 original bills/);
    expect(row).toMatch(/Received · QB-IN-6 · \d{1,2} \w{3} 20\d\d/);
    expect(row).not.toMatch(/\(UTC\)/);
  });

  it("are advised to the seller at once, presented as received, and those owed recorded as they come (URC 522 Art. 12(a))", () => {
    const f = file();
    f.payment = "cad"; f.collection = "dp";
    // (the seed's certificate of origin waits on the seller's confirmation of a stamp read with low confidence)
    COMMANDS.resolveReview(st, seller, "RV-0415-COO");
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL-2");
    const inv = itemOf("INV").doc!, bl = itemOf("BL").doc!;
    const id = COMMANDS.makeBankSet(st, seller, FILE, [inv, bl], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, id, "");
    const set = () => st.bankSets!.find((x) => x.id === id)!;
    // only documents of the set, and not all of them missing: then nothing reached the bank
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-2", [{ doc: "DOC-NONE", how: "missing" }])).toThrow(expect.objectContaining({ code: "bad_short" }));
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-2", [{ doc: inv, how: "missing" }, { doc: bl, how: "missing" }])).toThrow(expect.objectContaining({ code: "nothing_received" }));
    COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-2", [{ doc: inv, how: "missing" }]);
    expect(set().received?.ref).toBe("QB-IN-2");
    expect(set().short?.docs).toEqual([{ doc: inv, how: "missing" }]);
    // the seller hears it at once, and is asked to send what the bank lacks
    expect(st.notices.some((n) => n.org === "siam" && /documents not as listed/.test(n.title.en) && /\(missing\)/.test(n.body.en))).toBe(true);
    expect(planOf("siam").title).toBe("Send Severny Kapital Bank what it lacks");
    // the bank presents the documents as received, meanwhile
    expect(nextActs(f, set())).toEqual(["presented"]);
    // nothing to record before the seller sent it; then once
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "IN-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.sendSetOriginals(st, seller, FILE, id, "DHL", "DHL-77");
    expect(set().short?.sent).toMatchObject({ courier: "DHL", ref: "DHL-77" });
    expect(() => COMMANDS.sendSetOriginals(st, seller, FILE, id, "DHL")).toThrow(expect.objectContaining({ code: "not_now" }));
    // presenting comes first (URC 522 Art. 6: without delay); then the documents the seller sent
    expect(planOf("severny").title).toBe("Present the documents to Avtodetal Import");
    advise(bank, FILE, id, "QB-P-2");
    expect(set().acts?.map((x) => x.kind)).toEqual(["presented"]);
    // the importer's request says what didn't reach the bank as listed
    expect(st.notices.some((n) => n.org === f.importer && /doesn't match its instruction: commercial invoice .*\(missing\)/i.test(n.body.en))).toBe(true);
    expect(planOf("severny").title).toBe("Record the missing documents received");
    COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-3");
    expect(set().short?.in?.ref).toBe("QB-IN-3");
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "IN-1")).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("under a credit, are the bank's to raise when it examines the documents (UCP 600 Art. 14, 16)", () => {
    const inv = itemOf("INV").doc!, bl = itemOf("BL").doc!;
    const id = COMMANDS.makeBankSet(st, seller, FILE, [inv, bl], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, id, "");
    expect(() => COMMANDS.receiveOriginals(st, bank, FILE, id, "QB-IN-4", [{ doc: inv, how: "missing" }])).toThrow(expect.objectContaining({ code: "not_collection" }));
  });
});

describe("the seller's collection instruction step, against acceptance (Y7, 8 Nov)", () => {
  it("names the draft's tenor among what it gives, in one list with one 'and'", () => {
    const f = file();
    f.payment = "cad"; f.collection = "da"; delete f.collectionTerms;
    // (the seller's first document took the order on, where the demo's file has one)
    if (!f.order) COMMANDS.answerOrder(st, seller, FILE, true);
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL-Y7");
    // (the seller's other documents in and checked: the instruction is what is left)
    for (const i of f.checklist) if (i.owner === f.exporter) i.state = "checked";
    st.reviews = st.reviews.filter((r) => r.shipment !== FILE);
    const p = planOf("siam");
    expect(String(p.title)).toMatch(/your collection instruction$/);
    expect(String(p.body)).toMatch(/who bears the charges, the draft's tenor, whether it is protested, and what the bank does if .* doesn't accept\.$/);
    expect(String(p.body)).not.toMatch(/, and the draft's tenor/);
  });
});

describe("the last day to present under the credit (UCP 600 Art. 29 a, c)", () => {
  const docOf = (t: string) => st.docs[itemOf(t).doc!];
  const setUp = (availableWith?: string) => { const k = credit(); k.validUntil = "2027-01-03"; k.availableWith = availableWith; k.presentationDays = 120; };
  it("a last day the bank is closed moves to its next banking day, whatever field 41a names", () => {
    for (const w of [undefined, "Any bank", "PJSC Severny Bank, Moscow"]) { setUp(w); expect(lastToPresent(st, file()).expiry?.slice(0, 10)).toBe("2027-01-11"); }
  });
  it("sent through the seller's bank abroad it stays, as that bank's week isn't Sila's to know", () => {
    setUp(undefined);
    expect(lastToPresent(st, file(), "Bank of Siam").last?.slice(0, 10)).toBe("2027-01-03");
  });
  it("counts the period from shipment to the same day: 21 days from 13 December 2026 end 11 January 2027", () => {
    setUp(undefined); credit().validUntil = "2027-03-31"; credit().presentationDays = 21;
    const bl = docOf("BL"); bl.onBoard = "2026-12-13"; bl.date = "2026-12-13";
    expect(lastToPresent(st, file()).period?.slice(0, 10)).toBe("2027-01-11");
    expect(lastToPresent(st, file()).last?.slice(0, 10)).toBe("2027-01-11");
  });
  it("the period runs from the transport document the set holds, not the file's current one", () => {
    setUp(undefined); credit().validUntil = "2027-03-31"; credit().presentationDays = 21;
    const bl = docOf("BL"); bl.onBoard = "2026-11-01"; bl.date = "2026-11-01";
    st.docs["D-OLD-BL"] = { ...bl, id: "D-OLD-BL", onBoard: "2026-12-13", date: "2026-12-13" };
    const set = { docs: ["INV", "PL", "COO"].map((t) => docOf(t).id).concat("D-OLD-BL"), at: "2027-01-11T09:00:00.000Z" };
    const period = againstTerms(st, file(), set).find((r) => /21/.test(r.label.en))!;
    expect(period.ok).toBe(true);
  });
  it("never moves the latest date of shipment (Art. 29 c)", () => {
    setUp(undefined); credit().latestShipment = "2027-01-03";
    const bl = docOf("BL"); bl.onBoard = "2027-01-05"; bl.date = "2027-01-05";
    const set = { docs: ["INV", "PL", "COO", "BL"].map((t) => docOf(t).id), at: "2027-01-11T09:00:00.000Z" };
    expect(againstTerms(st, file(), set).find((r) => r.label.en === "Shipped in time")!.ok).toBe(false);
  });
});
