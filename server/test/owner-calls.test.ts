import { beforeAll, beforeEach, describe, expect, it, onTestFinished } from "vitest";
import { byLink, COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { nextActs, dueFrom, examineBy } from "@core/bank";
import { fmtDate } from "../../web/src/lib/format";
import { isOpen, itemFor, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { bankSpace, seesDoc, toRelease, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// the bank's advice to the importer: its own document, uploaded with what it asks (the documents' amount)
const advise = (a: Parameters<typeof COMMANDS.sendAdvice>[1], file: string, setId: string, number: string) => {
  const x = (st.bankSets ?? []).find((y) => y.id === setId)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, a, file, setId, undefined, { number, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
};

// The owner's calls of 7 October: the importer names its bank from the banks licensed in Russia; the seller presents
// its set to that bank, which records its own decision with its reference (a credit's documents examined, a
// collection's only presented); each document is checked against the credit's terms as it arrives; the transport
// document reaches the supplier only when the importer shares it; a question from customs is a conversation; the file
// takes the goods' name from the invoice; the simulation shows whose turn it is and moves a file to its arrival.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0418";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, seller = { org: "jebel", person: "p-rashid" };
const officer = { org: "fts", person: "p-petrov" };
const NBK = { name: "VTB Bank", email: "tf@nbk.example", country: "RU" };
let st: State;
const file = (id = FILE) => st.shipments.find((s) => s.id === id)!;
const bankOf = () => Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === NBK.email)!;
const docOfType = (t: string) => file().checklist.find((i) => i.type === t)!.doc!;
const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === FILE);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

const paidBy = (payment: "lc" | "cad", credit = true) => {
  const s = file();
  s.payment = payment;
  if (payment === "lc") {
    s.checklist.push(itemFor(st.rules.find((r) => r.id === "P-LC")!, s));
    // the credit in, the importer's own signed copy: the set follows its terms
    if (credit) FORM.submitDocument(st, imp, FILE, "LC", pdfOf("lc"), "member", undefined, { number: "ILC-26-0418", currency: "USD", total: 30000 });
  }
};
const pdfOf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });
const makeSet = () => COMMANDS.makeBankSet(st, seller, FILE, [docOfType("INV"), docOfType("PL"), docOfType("BL")], { bank: "Emirates NBD, Dubai", ref: "" })!;

describe("the importer's bank, named from the banks licensed in Russia", () => {
  it("is named by the importer, from the licensed banks; the seller hears which bank it is", () => {
    paidBy("cad");
    setEnv({ fabricate: false });
    expect(() => COMMANDS.nameBank(st, imp, FILE, { name: "Made-up Bank", email: "x@made.example", country: "RU" })).toThrow(expect.objectContaining({ code: "bank_not_licensed" }));
    expect(() => COMMANDS.nameBank(st, broker, FILE, NBK)).toThrow(expect.objectContaining({ code: "not_importer" }));
    COMMANDS.nameBank(st, imp, FILE, NBK);
    const bank = bankOf();
    expect(bank.name).toEqual({ en: "VTB Bank", ru: "Банк ВТБ (ПАО)" });
    expect(file().bank).toBe(bank.id);
    expect(bankSpace(st, file(), bank.id)).toBeTruthy();
    // a supplier on a link hears it by e-mail
    expect(st.mails.some((m) => m.to === "jebel" && m.subject.en.includes("VTB Bank"))).toBe(true);
    // with every document the collection lists already in, they go for collection once the bank takes it on: it sees
    // those, and nothing else of the file's
    expect(sets().find((x) => x.to === bank.id)).toBeUndefined();
    COMMANDS.setCollectionTerms(st, seller, FILE, { account: "AE07 0331 2345", charges: "drawer", protest: false, onUnpaid: "hold" });
    COMMANDS.answerCollection(st, { org: bank.id, person: `p-${bank.id}` }, FILE, true, "NBK-COL-1");
    const sent = sets().find((x) => x.to === bank.id)!;
    expect(sent.docs.map((d) => st.docs[d].type).sort()).toEqual(["BL", "INV", "PL"]);
    expect(Object.keys(viewFor(st, bank.id).docs).sort()).toEqual([...sent.docs].sort());
  });

  it("isn't asked of a file paid in advance or on open account", () => {
    expect(() => COMMANDS.nameBank(st, imp, FILE, NBK)).toThrow(expect.objectContaining({ code: "not_importer" }));
  });
});

describe("a set presented to the importer's bank, and the bank's own record of it", () => {
  it("under a credit: presented by the seller, examined by the bank, released to the applicant, each with the bank's reference", () => {
    paidBy("lc", false);
    // the importer's own copy of the credit isn't the bank's: no set is made under it (QA CF-03)
    FORM.submitDocument(st, imp, FILE, "LC", pdfOf("lc0"), "member", undefined, { number: "ILC-26-0418", currency: "USD", total: 30000 });
    expect(() => makeSet()).toThrow(expect.objectContaining({ code: "no_credit" }));
    COMMANDS.nameBank(st, imp, FILE, NBK);
    const bank = bankOf(), desk = { org: bank.id, person: `p-${bank.id}` };
    // the bank named, asked for it, sends the credit it issued in: the set follows its terms
    COMMANDS.shareWithBank(st, imp, FILE, bank.id, [], ["LC"]);
    FORM.submitDocument(st, desk, FILE, "LC", pdfOf("lc"), "link", undefined, { number: "ILC-26-0418", currency: "USD", total: 30000 });
    const id = makeSet();
    expect(() => COMMANDS.presentBankSet(st, imp, FILE, id, "")).toThrow(expect.objectContaining({ code: "not_seller" }));
    COMMANDS.presentBankSet(st, seller, FILE, id, "Emirates NBD, Dubai");
    const set = sets().find((x) => x.id === id)!;
    expect(set).toMatchObject({ to: bank.id, through: "Emirates NBD, Dubai" });
    // the bank sees the presented documents, and the importer hears they were presented
    for (const d of set.docs) expect(seesDoc(st, file(), bank.id, d)).toBe(true);
    expect(st.notices.some((n) => n.org === "gorizont" && /presented the documents/.test(n.title.en))).toBe(true);
    expect(() => COMMANDS.presentBankSet(st, seller, FILE, id, "")).toThrow(expect.objectContaining({ code: "already_presented" }));
    // the bank's decision, in order, with its own reference where it gives one; only the bank records it, once the
    // originals are with it
    expect(nextActs(file(), set)).toEqual([]);
    COMMANDS.receiveOriginals(st, desk, FILE, id, "NBK-IN-1");
    expect(nextActs(file(), sets().find((x) => x.id === id)!)).toEqual(["complying", "discrepant"]);
    // the parties read by when it examines them: the fifth banking day after receipt (UCP 600 Art. 14(b); QA CF-02)
    const by = examineBy(sets().find((x) => x.id === id)!)!;
    expect(st.notices.find((n) => n.org === "jebel" && n.body.ru.includes("Банк проверяет их"))?.body.ru).toContain(`до ${fmtDate(by, "ru")} — в течение пяти банковских дней`);
    // received ten days ago, its refusal now is past them: recorded, and flagged (Art. 16(f): the bank decides)
    sets().find((x) => x.id === id)!.received!.at = new Date(Date.now() - 10 * 86_400_000).toISOString();
    expect(() => COMMANDS.recordBankAct(st, imp, FILE, id, "complying", "NBK-1")).toThrow(expect.objectContaining({ code: "not_the_bank" }));
    expect(() => COMMANDS.recordBankAct(st, desk, FILE, id, "released", "NBK-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(() => COMMANDS.recordBankAct(st, desk, FILE, id, "discrepant", "NBK-1")).toThrow(expect.objectContaining({ code: "no_discrepancies" }));
    // the refusal states what the bank does with the documents (UCP 600 Art. 16 c iii)
    expect(() => COMMANDS.recordBankAct(st, desk, FILE, id, "discrepant", "NBK-IMP-77", "Invoice doesn't state the credit number")).toThrow(expect.objectContaining({ code: "no_disposal" }));
    COMMANDS.recordBankAct(st, desk, FILE, id, "discrepant", "NBK-IMP-77", "Invoice doesn't state the credit number", [], { disposal: "waiver" });
    expect(JSON.stringify(file().wentAhead?.find((w) => w.step === "bank:late"))).toContain("не вправе ссылаться на несоответствие документов (UCP 600, ст. 14(b), 16(f))");
    // after a refusal: honoured once the applicant waives (the bank's call: the waiver given in Sila or to the bank
    // itself), then released as the applicant settles; or returned to the presenter (UCP 600 Art. 16)
    expect(nextActs(file(), sets()[0])).toEqual(["complying", "returned"]);
    COMMANDS.recordBankAct(st, desk, FILE, id, "complying", "NBK-IMP-78", "Applicant waived the discrepancy");
    expect(nextActs(file(), sets()[0])).toEqual(["released"]);
    expect(sets()[0].acts!.map((x) => [x.kind, x.ref])).toEqual([["discrepant", "NBK-IMP-77"], ["complying", "NBK-IMP-78"]]);
    // the seller and the buyer have it (the broker declares from other papers), and it is in the file's record
    const heard = [...st.notices.filter((n) => `${n.title.en} ${n.body.en}`.includes("NBK-IMP-78")).map((n) => n.org),
      ...st.mails.filter((m) => `${m.subject.en} ${m.body?.en ?? ""}`.includes("NBK-IMP-78")).map((m) => m.to)];
    expect([...new Set(heard)].sort()).toEqual(["gorizont", "jebel"]);
    expect(file().events.some((e) => e.action.en.includes("NBK-IMP-78"))).toBe(true);
  });

  it("under a collection: the bank only presents the documents and releases them against payment", () => {
    paidBy("cad");
    // every document the collection lists is in: once the bank named takes it on, they go to it for collection
    COMMANDS.nameBank(st, imp, FILE, NBK);
    const desk = { org: bankOf().id, person: `p-${bankOf().id}` };
    COMMANDS.setCollectionTerms(st, seller, FILE, { account: "AE07 0331 2345", charges: "drawer", protest: false, onUnpaid: "hold" });
    COMMANDS.answerCollection(st, desk, FILE, true, "COLL-5530");
    const id = sets()[0].id;
    COMMANDS.receiveOriginals(st, desk, FILE, id);
    expect(nextActs(file(), sets()[0])).toEqual(["presented"]);
    expect(() => COMMANDS.recordBankAct(st, desk, FILE, id, "complying", "C-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    advise(desk, FILE, id, "COLL-5531");
    expect(nextActs(file(), sets()[0])).toEqual(["released", "unpaid"]);
    COMMANDS.recordBankAct(st, desk, FILE, id, "released", "COLL-5532");
    // paid and released: the proceeds go to the seller, and then its part is done
    expect(nextActs(file(), sets()[0])).toEqual(["remitted"]);
    COMMANDS.recordBankAct(st, desk, FILE, id, "remitted", "COLL-5533");
    expect(nextActs(file(), sets()[0])).toEqual([]);
    expect(file().bankSettled).toBeTruthy();
  });
});

describe("the documents against the credit's terms, as they arrive", () => {
  it("compares the invoice's amount, currency and credit number, and the shipment date, with the credit", () => {
    paidBy("lc", false);
    const s = file();
    const lcKey = s.checklist.find((i) => i.type === "LC")!.key;
    const inv = st.docs[docOfType("INV")], bl = st.docs[docOfType("BL")];
    FORM.submitDocument(st, imp, FILE, lcKey, { name: "lc.pdf", size: 1000 }, "member", undefined,
      { number: "LC-26-NBK-0042", currency: "USD", total: (inv.total ?? 0) + 1000, latestShipment: bl.date.slice(0, 10), validUntil: "2026-12-31" });
    const credit = () => runChecks(st, file()).find((c) => c.key === "credit")!;
    // no credit number on the invoice is no discrepancy (UCP 600 asks for none unless the credit does); another's is
    expect(credit().state).toBe("pass");
    inv.creditRef = "LC-26-NBK-0099";
    // (the credit among the check's documents: whoever doesn't see the credit doesn't see the check)
    expect(credit()).toMatchObject({ state: "fail", docs: [inv.id, docOfType("LC")] });
    expect(credit().detail?.en).toMatch(/states credit LC-26-NBK-0099, not LC-26-NBK-0042/);
    inv.creditRef = "LC 26 NBK 0042";
    expect(credit().state).toBe("pass");
    inv.total = (inv.total ?? 0) + 5000;
    expect(credit()).toMatchObject({ state: "fail" });
    expect(credit().detail?.en).toMatch(/the credit is for USD/);
    inv.total = (inv.total ?? 0) - 5000;
    st.docs[s.checklist.find((i) => i.type === "LC")!.doc!].latestShipment = "2026-01-01";
    expect(credit().detail?.en).toMatch(/after the latest shipment date/);
  });

  it("checks the insurance is in the credit's currency, for at least 110 % of the invoice (UCP 600, art. 28 (f))", () => {
    paidBy("lc", false);
    const s = file();
    const lcKey = s.checklist.find((i) => i.type === "LC")!.key;
    const inv = st.docs[docOfType("INV")], bl = st.docs[docOfType("BL")];
    FORM.submitDocument(st, imp, FILE, lcKey, { name: "lc.pdf", size: 1000 }, "member", undefined,
      { number: "LC-26-NBK-0042", currency: "USD", total: (inv.total ?? 0) + 1000, latestShipment: bl.date.slice(0, 10), validUntil: "2026-12-31" });
    inv.creditRef = "LC-26-NBK-0042";
    const credit = () => runChecks(st, file()).find((c) => c.key === "credit")!;
    expect(credit().state).toBe("pass");
    // (issued on the day of shipment: UCP 600, art. 28 (e))
    FORM.addDocument(st, seller, FILE, "INSCERT", { name: "ins.pdf", size: 900 }, { number: "MC-26-0091", date: bl.date.slice(0, 10), currency: "USD", total: Math.round((inv.total ?? 0) * 1.05) });
    const ins = Object.values(st.docs).find((d) => d.type === "INSCERT" && d.shipment === FILE)!;
    expect(credit()).toMatchObject({ state: "fail", docs: [ins.id, docOfType("LC")] });
    expect(credit().detail?.en).toMatch(/covers USD [0-9,.]+, under the 110 % of the invoice the credit calls for/);
    ins.total = Math.ceil((inv.total ?? 0) * 1.1);
    expect(credit().state).toBe("pass");
    expect(credit().detail?.en).toMatch(/insured for USD/);
    // a credit that calls for more cover than UCP 600's 110 %
    st.docs[s.checklist.find((i) => i.type === "LC")!.doc!].cover = 120;
    expect(credit().detail?.en).toMatch(/under the 120 % of the invoice the credit calls for/);
    ins.currency = "EUR";
    expect(credit().detail?.en).toMatch(/insurance is in EUR, but the credit is in USD/);
  });
});

describe("the transport document reaches its shipper as the carrier issued it", () => {
  it("the supplier sees the bill the forwarder put in the file, under any terms: it isn't the importer's to send on", () => {
    // a bill the forwarder put in the file, not the supplier's own
    const bl = docOfType("BL");
    st.docs[bl].submittedBy = "gma"; st.docs[bl].issuer = "gma";
    paidBy("cad");
    expect(seesDoc(st, file(), "jebel", bl)).toBe(true);
    expect(toRelease(st, file()).find((r) => r.doc === bl)?.to ?? []).not.toContain("jebel");
    file().payment = "open";
    expect(seesDoc(st, file(), "jebel", bl)).toBe(true);
  });
});

describe("a question from customs is a conversation on the file", () => {
  it("a question in words adds nothing to the checklist; the importer's side answers, the officer replies", () => {
    const before = file().checklist.length;
    COMMANDS.askQuestion(st, officer, FILE, { en: "Who loaded the container?" });
    expect(file().checklist.length).toBe(before);
    const q = file().customs.questions.at(-1)!;
    expect(q.state).toBe("open");
    expect(() => COMMANDS.replyQuestion(st, seller, FILE, q.id, { en: "Us" })).toThrow(expect.objectContaining({ code: "not_in_conversation" }));
    // (an agency only views on Sila: it has no say in customs' conversation, nor any other)
    expect(() => COMMANDS.replyQuestion(st, { org: "rsn", person: "p-belova" }, FILE, q.id, { en: "?" })).toThrow(expect.objectContaining({ code: "view_only" }));
    COMMANDS.replyQuestion(st, broker, FILE, q.id, { en: "The supplier's warehouse in Jebel Ali" });
    expect(file().customs.questions.at(-1)).toMatchObject({ state: "answered" });
    COMMANDS.replyQuestion(st, officer, FILE, q.id, { en: "Send the stuffing report" });
    expect(file().customs.questions.at(-1)!.state).toBe("open");
    expect(file().customs.questions.at(-1)!.thread!.map((x) => x.org)).toEqual(["tpartner", "fts"]);
    // one asking for a document still puts it on the checklist of whoever owes it
    COMMANDS.askQuestion(st, officer, FILE, { en: "The export declaration" }, "EXPORTDECL");
    expect(file().checklist.length).toBe(before + 1);
  });
});

describe("the file's goods are named by the tariff", () => {
  it("the invoice's own words stay on the invoice: the file keeps the tariff's name, for every party", () => {
    setEnv({ fabricate: false });
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Mundra", codes: ["1006302100"], share: false, broker: "tpartner", forwarder: "severput", payment: "open" }) as string;
    const tariffName = file(id).goods;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const line = { desc: { en: "1121 Basmati rice, golden sella" }, hs: "1006302100", qty: 1000, unit: "bag", unitPrice: 30, value: 30000, netKg: 25000, grossKg: 25200, packages: 1000, origin: "IN" };
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, inv.key, { name: "inv.pdf", size: 1000, sha256: "b".repeat(64) }, "link", undefined, { number: "INV-77", currency: "USD", total: 30000, lines: [line] });
    expect(file(id).goods).toEqual(tariffName);
    expect(file(id).openedGoods).toBeUndefined();
    // the forwarder hasn't been given the invoice: the same name
    expect(viewFor(st, "severput").shipments.find((s) => s.id === id)!.goods).toEqual(tariffName);
  });
});

describe("a party on a link with nothing left to send", () => {
  it("sees new dates on its link and isn't e-mailed for them; one still owing a document is", () => {
    const s = file();
    // a supplier with no account on Sila works from its link
    const member = st.orgs.jebel.member;
    st.orgs.jebel.member = false;
    onTestFinished(() => { st.orgs.jebel.member = member; });
    expect(byLink(st, "jebel")).toBe(true);
    // a party on a link hears by e-mail only
    const mailsTo = () => st.mails.filter((m) => m.to === "jebel" && /^New dates/.test(m.subject.en)).length;
    // everything it owes is in: the change shows on its link, with no e-mail
    expect(s.checklist.filter((i) => i.owner === "jebel").every((i) => !isOpen(i))).toBe(true);
    COMMANDS.updateDates(st, imp, FILE, "2026-10-06T06:00:00.000Z", "2026-10-26T06:00:00.000Z");
    expect(mailsTo()).toBe(0);
    // a document sent back for correction: it owes one again, and the next change reaches its mailbox
    s.checklist.find((i) => i.owner === "jebel")!.state = "needs_correction";
    COMMANDS.updateDates(st, imp, FILE, "2026-10-07T06:00:00.000Z", "2026-10-27T06:00:00.000Z");
    expect(mailsTo()).toBe(1);
  });
});
