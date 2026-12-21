import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { bankCalls, answersCall, docsWithBank, nextActs, presentationDue, dueFrom } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { collectingOf, isOpen, orderOf } from "@core/engine";
import { askRefusal, bankJoined, canAnswerCollection, canAnswerPresentation, canRecordBankRelease } from "@core/policy";
import { bankSpace, brokerUses, seesDoc, viewFor } from "@core/view";
import { importerBanksCard, presentCard } from "@core/bank-card";
import { approveBlockers, submitBlockers } from "@core/procedure";
import { planFor } from "@core/plan";
import { draweeSaidWords, nameBankWords, onSilaWords, presentationAnswerWords, presentToBankWords, setStandingWords } from "@core/bank-words";
import { extrasFor } from "@core/library";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// the bank's advice to the importer: its own document, uploaded with what it asks (the documents' amount)
const advise = (a: Parameters<typeof COMMANDS.sendAdvice>[1], file: string, setId: string, number: string) => {
  const x = (st.bankSets ?? []).find((y) => y.id === setId)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, a, file, setId, undefined, { number, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
};

// The supplier answers the order on its file: it takes it on (or its first document does), or declines it with its
// reason, and the importer names another supplier or cancels. The bank the importer names for a collection takes it on
// or declines it (URC 522, Art. 1(c)); the documents go to it once it has; it may ask the importer for documents, and its
// part ends once it remits the proceeds to the seller (URC 522, Art. 16).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const open = (more: Record<string, unknown> = {}) => take(COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more,
})) as string);
const eta = new Date(Date.parse(AT) + 20 * 86_400_000).toISOString(), etd = new Date(Date.parse(AT) + 2 * 86_400_000).toISOString();
/** the supplier sends what the collection lists, each with its number (the transport document with its dates) */
const sendListed = (id: string) => {
  const calls = bankCalls(st, file(id));
  // (twice: a packing list is asked once the invoice is in, where it gives no packages or weights)
  for (let pass = 0; pass < 2; pass++) for (const i of file(id).checklist.filter((x) => (bankCalls(st, file(id)).some((t) => answersCall(t, x.type)) || x.type === "BOE") && isOpen(x) && !x.doc && x.owner === "ningbo"))
    FORM.submitDocument(st, supplier, id, i.key, pdf(i.type), "link", { dates: { etd, eta } }, { number: `${i.type}-1`, currency: "USD", total: 30000, ...(i.type === "BL" ? { consignee: "gorizont" } : {}), ...(i.type === "HEALTH" ? { verifyRef: "V-1" } : {}) });
  // (stand-in documents carry no goods lines for Sila's checks to agree on: taken as checked, as real ones would be)
  for (const i of file(id).checklist.filter((x) => calls.some((t) => answersCall(t, x.type)) && x.state === "needs_correction")) { i.state = "checked"; delete i.reason; }
  file(id).checks = file(id).checks.filter((c) => c.state !== "fail");
};
const bankFor = (id: string) => {
  COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
  const bank = file(id).bank!;
  st.orgs[bank].verified = "verified";
  return { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
};
const sets = (id: string) => (st.bankSets ?? []).filter((x) => x.shipment === id);
/** the seller's proforma invoice: the deal, which its shipping documents and its collection instruction follow */
const proforma = (id: string) => FORM.submitDocument(st, supplier, id, item(id, "PROFORMA")!.key, pdf("PROFORMA"), "link", undefined, { number: "PI-1", date: AT.slice(0, 10), currency: "USD", total: 30000 });
/** the seller's collection instruction (URC 522 Art. 4), which its documents go for collection with */
const terms = (id: string) => COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold", ...(file(id).collection === "da" ? { tenor: { days: 60, from: "sight" as const } } : {}) });

// what Sila tells a party to do on the file now, as its screens show it
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (id: string, org: string) => {
  const v = viewFor(st, org), p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(v.shipments.find((x) => x.id === id)!, me, Date.parse(AT), words as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the supplier's answer to the order", () => {
  it("accepted: the importer and its broker hear it, and the file shows who answered and when", () => {
    const id = open();
    expect(orderOf(file(id))).toBeUndefined();
    expect(() => COMMANDS.answerOrder(st, imp, id, true)).toThrow(expect.objectContaining({ code: "not_supplier" }));
    COMMANDS.answerOrder(st, supplier, id, true);
    expect(orderOf(file(id))).toMatchObject({ org: "ningbo", answer: "accepted", by: "p-chen" });
    expect(st.notices.some((n) => n.org === "gorizont" && /accepted the (purchase )?order/.test(n.title.en))).toBe(true);
    expect(st.notices.some((n) => n.org === "tpartner" && /accepted the (purchase )?order/.test(n.title.en))).toBe(true);
    expect(() => COMMANDS.answerOrder(st, supplier, id, true)).toThrow(expect.objectContaining({ code: "answered" }));
  });

  it("its first document takes the order on, when it hadn't answered; then it can't decline it here", () => {
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-9", currency: "USD", total: 30000 });
    expect(orderOf(file(id))).toMatchObject({ answer: "accepted", sent: true });
    expect(() => COMMANDS.answerOrder(st, supplier, id, false, "Out of stock")).toThrow(expect.objectContaining({ code: "documents_sent" }));
  });

  it("declined with its reason: its requests close, it sends nothing more, and the importer names another supplier", () => {
    const id = open();
    expect(() => COMMANDS.answerOrder(st, supplier, id, false, " ")).toThrow(expect.objectContaining({ code: "no_reason" }));
    COMMANDS.answerOrder(st, supplier, id, false, "We can't ship this rice before December");
    expect(orderOf(file(id))).toMatchObject({ answer: "declined", reason: "We can't ship this rice before December" });
    expect(st.requests.filter((r) => r.shipment === id && r.to === "ningbo").every((r) => r.state === "done")).toBe(true);
    expect(submitBlockers(st, file(id), supplier, item(id, "INV")!).map((b) => b.code)).toContain("order_declined");
    expect(st.notices.some((n) => n.org === "gorizont" && /declined the order/.test(n.title.en) && /Name another supplier/.test(n.body.en))).toBe(true);
    // (the broker can't name a supplier or close the file: it is told to wait for its client)
    expect(st.notices.some((n) => n.org === "tpartner" && /declined the order/.test(n.title.en) && /Wait for the client/.test(n.body.en) && !/Name another/.test(n.body.en))).toBe(true);
    // (and its file says the same, not that the order is still out for an answer: matrix run, 17 December)
    expect(planOf(id, "tpartner")).toMatchObject({ title: expect.stringMatching(/declined the order/), body: expect.stringMatching(/names another supplier or cancels the file/) });
    expect(planOf(id, "tpartner").body).not.toMatch(/Sent today/);
    // another supplier on the file starts over: its own answer to come
    const other = Object.values(st.orgs).find((o) => o.kind === "trading" && o.profile === "exporter" && o.id !== "ningbo" && !o.removed)!.id;
    COMMANDS.correctDetails(st, imp, id, { exporter: other });
    expect(file(id).exporter).toBe(other);
    expect(orderOf(file(id))).toBeUndefined();
  });

  it("declined on a file the broker runs for a client off Sila: the broker is told to name another supplier, and does", () => {
    const broker = { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner" && !p.left)!.id };
    const client = COMMANDS.recordClient(st, broker, { name: "ООО «Балтика Фудс Трейдинг»", inn: "7801234564", kpp: "780101001", ogrn: "1027800000018", address: "Санкт-Петербург, Невский пр., д. 1", contract: { no: "ТП-17/26", on: "2026-08-01" } });
    const id = COMMANDS.createShipment(st, broker, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], importer: client, broker: "tpartner", payment: "open", billKind: "swb", share: true })) as string;
    COMMANDS.answerOrder(st, supplier, id, false, "We can't ship this rice before December");
    expect(st.notices.some((n) => n.org === "tpartner" && n.shipment === id && /declined the order/.test(n.title.en) && /Name another supplier/.test(n.body.en))).toBe(true);
    const other = Object.values(st.orgs).find((o) => o.kind === "trading" && o.profile === "exporter" && o.id !== "ningbo" && !o.removed)!.id;
    COMMANDS.correctDetails(st, broker, id, { exporter: other });
    expect(file(id).exporter).toBe(other);
  });
});

describe("the collecting bank named by the broker running the file for a client off Sila (audit R2-79, R2-80)", () => {
  it("is the client's bank: in the broker's dialog, and to the bank and the seller", () => {
    const broker = { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner" && !p.left)!.id };
    const client = COMMANDS.recordClient(st, broker, { name: "ООО «Текстиль Тест»", inn: "7730001232", kpp: "773001001", ogrn: "1027739003456", address: "Москва, Багратионовский пр-д, д. 7", contract: { no: "ТП-121/26", on: "2026-08-01" } });
    const id = COMMANDS.createShipment(st, broker, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["1006302100"], importer: client, broker: "tpartner", payment: "cad", collection: "dp", billKind: "swb", share: true })) as string;
    const nb = nameBankWords(file(id), true);
    expect(nb.title.ru).toBe("Укажите банк клиента");
    expect(nb.body.ru).toMatch(/выдает их клиенту против платежа/);
    expect(nameBankWords(file(id)).body.ru).toMatch(/выдает их вам против платежа/);
    COMMANDS.nameBank(st, broker, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    const told = st.notices.filter((n) => n.shipment === id && (n.org === "ningbo" || n.org === file(id).bank) && /bank/.test(n.title.en)).map((n) => n.title.ru ?? n.title.en);
    expect(told.length).toBeGreaterThan(0);
    for (const x of told) { expect(x).toMatch(/Текстиль Тест/); expect(x).not.toContain(st.orgs.tpartner.name); }
    // presented: the client pays, the broker records it; the bank waits on the client (audit R2-89)
    proforma(id);
    const desk = { org: file(id).bank!, person: Object.values(st.people).find((p) => p.org === file(id).bank)!.id };
    st.orgs[desk.org].verified = "verified";
    sendListed(id); terms(id);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-9");
    const set = sets(id)[0];
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-9");
    advise(desk, id, set.id, "STB-P-9");
    const bankPlan = planOf(id, desk.org), brokerPlan = planOf(id, "tpartner");
    expect(brokerPlan.tone).toBe("do");
    expect(brokerPlan.title).toMatch(/^Record your client's payment/);
    expect(brokerPlan.body).toMatch(/to your client/);
    expect(bankPlan.tone).toBe("wait");
    expect(bankPlan.title).toMatch(/Waiting for ООО «Текстиль Тест» to pay/);
    // and the request the broker answers on: the client pays, the broker records it or the client's refusal (R2-92)
    const pa = presentationAnswerWords(viewFor(st, "tpartner"), file(id), sets(id)[0])!;
    expect(pa.what?.ru).toMatch(/^Клиент оплачивает 30\s000\sUSD через банк/);
    expect(pa.confirm.ru).toMatch(/^Клиент оплатил/);
    expect(pa.refuse.ru).toBe("Отметить отказ клиента");
    // marked: the record names the representative who marked it for its client, not the importer (R2-93)
    const rep = { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner" && !p.left)!.id };
    COMMANDS.honourCollection(st, rep, id, set.id);
    expect(draweeSaidWords(viewFor(st, desk.org), file(id), sets(id)[0], false, desk.org)!.ru).toMatch(/^Таможенный представитель .+ за клиента ООО «Текстиль Тест» отметил требование как оплаченное/);
    expect(draweeSaidWords(viewFor(st, "tpartner"), file(id), sets(id)[0], false, "tpartner")!.ru).toMatch(/^Вы отметили за клиента требование как оплаченное/);
  });
});

describe("the collecting bank named before the supplier answered the order (manual run 26)", () => {
  it("the supplier hears its proforma comes once it accepts, never to send it before it has", () => {
    const id = open({ payment: "cad", collection: "da" });
    bankFor(id);
    const told = st.notices.filter((n) => n.org === "ningbo" && /bank/.test(n.title.en)).at(-1)!;
    expect(told.body.en).toMatch(/^Once you accept the order, your proforma invoice comes first/);
    expect(told.body.en).not.toMatch(/Send your proforma/);
  });
  it("its documents for the bank read as not asked yet until its proforma is in, then as to send", () => {
    const id = open({ payment: "cad", collection: "da" });
    bankFor(id);
    const rows = () => presentCard(st, file(id), "ningbo", supplier, AT)!.calls!.map((c) => c.status.en);
    expect(rows().length).toBeGreaterThan(0);
    expect(rows().every((x) => x === "Not asked yet")).toBe(true);
    COMMANDS.answerOrder(st, supplier, id, true);
    proforma(id);
    expect(rows().every((x) => x === "To send")).toBe(true);
  });
  it("named once it accepted, before its proforma: it is told to send the proforma first", () => {
    const id = open({ payment: "cad", collection: "da" });
    COMMANDS.answerOrder(st, supplier, id, true);
    bankFor(id);
    const told = st.notices.filter((n) => n.org === "ningbo" && /bank/.test(n.title.en)).at(-1)!;
    expect(told.body.en).toMatch(/^Send your proforma invoice first/);
  });
});

describe("the collecting bank", () => {
  it("takes the collection on before the documents go to it; then presents, is paid, releases and remits", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const desk = bankFor(id);
    // named, it is asked at once by e-mail, on its link, to take the collection on or decline it (URC 522 Art. 1(c); QA
    // CF-10), and hears nothing else from Sila until it joins the file
    expect(st.mails.filter((m) => m.to === desk.org).map((m) => [m.kind, !!m.token])).toEqual([["collection_asked", true]]);
    expect(canAnswerCollection(st, file(id), desk)).toBe(true);
    // its own asks of the importer, under a collection too
    expect(askRefusal(st, file(id), desk, "PO", file(id).importer)).toBeUndefined();
    sendListed(id);
    // all in, but the bank hasn't taken it on: nothing goes to it yet
    expect(sets(id)).toHaveLength(0);
    expect(presentationDue(st, file(id), AT)).toBeUndefined();
    terms(id);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-1");
    expect(collectingOf(file(id))).toMatchObject({ answer: "accepted", ref: "STB-COL-1" });
    // taken on with everything in: presented to it at once, in the seller's name, marked as Sila's
    const set = sets(id)[0];
    expect(set).toMatchObject({ to: desk.org, auto: true });
    expect(st.notices.some((n) => n.org === "gorizont" && /agreed to handle the collection/.test(n.title.en))).toBe(true);
    expect(canAnswerCollection(st, file(id), desk)).toBe(false);
    // in the trade's words (URC 522): the seller's documents are sent for collection to the bank, and only the bank
    // presents them, to the importer; "presented to" the bank is a credit's (the owner, 8 November)
    const mine = (org: string) => [...st.notices.filter((n) => n.org === org).map((n) => n.title.en), ...st.mails.filter((m) => m.to === org).map((m) => m.subject.en)];
    expect(file(id).events.some((e) => /^The documents the collection lists are all in: sent for collection to Sila Test Bank \(set /.test(e.action.en))).toBe(true);
    expect(mine("ningbo").some((x) => /^Your documents are sent for collection to Sila Test Bank · /.test(x))).toBe(true);
    expect(mine(desk.org).some((x) => /^Documents sent for collection · /.test(x))).toBe(true);
    expect([...mine("ningbo"), ...mine(desk.org), ...file(id).events.map((e) => e.action.en)].some((x) => /presented to Sila Test Bank|Documents presented for collection/.test(x))).toBe(false);
    expect(presentToBankWords(st, file(id), "ningbo", undefined, false).title).toEqual({ en: "Sent for collection to Sila Test Bank" });
    expect(setStandingWords(st, file(id), set, desk.org).en).toMatch(/^Sent to you for collection on /);
    // working on the file from its link, it has joined it: Sila e-mails it the documents presented
    expect(st.mails.some((m) => m.to === desk.org && m.shipment === id)).toBe(true);
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-1");
    advise(desk, id, set.id, "STB-P-1");
    COMMANDS.recordBankAct(st, desk, id, set.id, "released", "STB-R-1");
    // paid and released: the proceeds go to the seller, and only then is its part done
    expect(nextActs(file(id), sets(id)[0], st.bankSets)).toEqual(["remitted"]);
    expect(file(id).bankSettled).toBeUndefined();
    COMMANDS.recordBankAct(st, desk, id, set.id, "remitted", "STB-REM-1");
    expect(file(id).bankSettled).toBeTruthy();
    expect(nextActs(file(id), sets(id)[0], st.bankSets)).toEqual([]);
  });

  it("until it takes the collection on and the seller gives its instruction, the bank and the importer read what the documents wait for", () => {
    // (the original bills of lading come to the importer through the bank)
    const id = open({ payment: "cad", collection: "dp", billKind: "paper" });
    proforma(id);
    // (the importer has signed its broker's appointment for the shipment, and its own documents, the import permit among
    // them, are in)
    if (isOpen(item(id, "MANDATE") ?? { state: "checked" } as never)) COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    for (const i of file(id).checklist) if (i.owner === imp.org && isOpen(i)) i.state = "checked";
    const desk = bankFor(id);
    // a bank not on Sila is asked by Sila only to take the collection on (QA CF-10); the importer's step is still to send
    // it the link, where it does
    expect(st.mails.filter((m) => m.to === desk.org).map((m) => m.kind)).toEqual(["collection_asked"]);
    const link = bankSpace(st, file(id), desk.org)!;
    expect(planOf(id, "gorizont")).toMatchObject({ tone: "do", title: "Send Sila Test Bank the link to this file", primary: { kind: "share", request: link.id } });
    // and the importer's card says so, never that Sila doesn't e-mail it
    expect(importerBanksCard(st, file(id), "gorizont", imp)!.banks.find((x) => x.bank === desk.org)).toMatchObject({ notOnSila: false, collectionMailed: { en: expect.stringMatching(/^Sila e-mailed it the request to take the collection on/) } });
    sendListed(id);
    // (and sent what came in on to the parties that use it)
    COMMANDS.releaseDocuments(st, imp, id, ["tpartner", "fts"], file(id).checklist.filter((i) => i.doc).map((i) => i.doc!));
    for (const i of file(id).checklist) if (i.owner === imp.org && isOpen(i)) i.state = "checked";
    // not answered yet: it may take the collection on in Sila, or handle it in its own system, whose release the importer
    // records; the link stays beside it
    expect(canRecordBankRelease(st, file(id), imp)).toBe(true);
    expect(planOf(id, "gorizont")).toMatchObject({ primary: { kind: "bankRelease" }, secondary: { kind: "share" }, body: expect.stringMatching(/^The bank can agree to handle the collection from the link to this file you send it, or handle it in its own system\./) });
    // the bank opens the link: it has joined the file, and Sila e-mails it from now on
    COMMANDS.openedLink(st, desk, link.token);
    expect(bankJoined(st, file(id), desk.org)).toBe(true);
    expect(planOf(id, "gorizont").secondary?.kind).not.toBe("share");
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-3");
    // taken on, everything in, no instruction: nothing goes to it, and both read that the seller's instruction is what is
    // missing; the bank works on the file in Sila, and records its own release
    expect(sets(id)).toHaveLength(0);
    expect(canRecordBankRelease(st, file(id), imp)).toBe(false);
    expect(() => COMMANDS.recordBankRelease(st, imp, id, "STB-REL-1")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(planOf(id, desk.org).body).toMatch(/documents come to you for collection once it gives its collection instruction\.$/);
    expect(planOf(id, "gorizont").body).toMatch(/The documents go to Sila Test Bank with it, and the bank then presents them to you\./);
    terms(id);
    expect(sets(id)[0]?.to).toBe(desk.org);
    // presented to it in Sila, before it has recorded anything: still the bank's to release
    expect(planOf(id, "gorizont").primary?.kind).not.toBe("bankRelease");
    expect(planOf(id, "gorizont").body).not.toMatch(/isn't on Sila|hasn't taken on/);
  });

  it("the link to send its bank leads before the importer's own documents still to send (D515, M6 F60)", () => {
    const id = open({ payment: "lc" });
    proforma(id);
    // (an import approval or any document of its own still open: it hid the link, and the bank never heard of the file)
    expect(file(id).checklist.some((i) => i.owner === imp.org && isOpen(i) && i.type !== "LC")).toBe(true);
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [item(id, "PROFORMA")!.doc!], [item(id, "LC")!.key]);
    expect(planOf(id, "gorizont")).toMatchObject({ tone: "do", title: "Send Sila Test Bank the link to this file", primary: { kind: "share" } });
  });

  it("under a credit too, the importer sends its bank the link: Sila doesn't e-mail a bank that isn't on Sila", () => {
    const id = open({ payment: "lc" });
    proforma(id);
    if (isOpen(item(id, "MANDATE") ?? { state: "checked" } as never)) COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    for (const i of file(id).checklist) if (i.owner === imp.org && isOpen(i) && i.type !== "LC") i.state = "checked";
    COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [item(id, "PROFORMA")!.doc!], [item(id, "LC")!.key]);
    const bank = file(id).bank!;
    expect(st.mails.some((m) => m.to === bank)).toBe(false);
    // ahead of waiting on the supplier: until then the bank knows nothing of the file
    const space = bankSpace(st, file(id), bank)!;
    expect(planOf(id, "gorizont")).toMatchObject({ tone: "do", title: "Send Sila Test Bank the link to this file", primary: { kind: "share", request: space.id }, body: expect.stringMatching(/It sends the letter of credit there\.$/) });
    // the broker reads that the importer sends it; no reminder goes to a bank Sila doesn't e-mail
    expect(() => COMMANDS.requestItems(st, imp, id, bank, [item(id, "LC")!.key])).toThrow(expect.objectContaining({ code: "send_the_link" }));
    // its card says so too: it works from the link the importer sends it, and Sila doesn't write to it (B7, 8 Nov)
    expect(onSilaWords(st, file(id), bank, "gorizont")).toMatchObject({ on: { en: "Not yet: works from the link you send it" }, email: { en: "Its e-mail" } });
    expect(onSilaWords(st, file(id), bank, "ningbo").on.en).toBe("Not yet: works from the link Gorizont Trade sends it");
    // the bank opens it: Sila e-mails it from now on, and the importer waits on its credit
    COMMANDS.openedLink(st, { org: bank, person: "" }, space.token);
    expect(onSilaWords(st, file(id), bank, "gorizont")).toMatchObject({ on: { en: "Not yet: works from the links Sila e-mails" }, email: { en: "Sila e-mails" } });
    expect(planOf(id, "gorizont").title).not.toMatch(/the link to this file/);
    COMMANDS.requestItems(st, imp, id, bank, [item(id, "LC")!.key]);
    expect(st.mails.some((m) => m.to === bank && m.token === space.token)).toBe(true);
  });

  it("against acceptance: accepted, paid at maturity, then remitted", () => {
    const id = open({ payment: "cad", collection: "da" });
    proforma(id);
    const desk = bankFor(id);
    terms(id);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-2");
    // (the seller's draft among them, which a collection against acceptance needs: URC 522, Art. 7)
    sendListed(id);
    // all in once the stand-ins are taken as checked: the seller presents them
    // (complete as they come in, they went to the bank on their own: presented by hand only where they did not)
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    const set = sets(id)[0];
    expect(set?.to).toBe(desk.org);
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-1");
    advise(desk, id, set.id, "STB-P-2");
    COMMANDS.recordBankAct(st, desk, id, set.id, "accepted", "STB-A-2", "", [], { maturity: new Date(Date.parse(AT) + 60 * 86_400_000).toISOString() });
    setEnv({ now: () => Date.parse(AT) + 61 * 86_400_000 });
    COMMANDS.recordBankAct(st, desk, id, set.id, "paid", "STB-PD-2");
    expect(nextActs(file(id), sets(id)[0], st.bankSets)).toEqual(["remitted"]);
    COMMANDS.recordBankAct(st, desk, id, set.id, "remitted", "STB-REM-2");
    expect(file(id).bankSettled).toBeTruthy();
  });

  it("declined with its reason: it is no longer the file's bank, holds nothing presented to it, and the importer names another", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const desk = bankFor(id);
    expect(() => COMMANDS.answerCollection(st, desk, id, false, "STB-X-1", "")).toThrow(expect.objectContaining({ code: "no_reason" }));
    COMMANDS.answerCollection(st, desk, id, false, "STB-X-1", "We don't handle collections from this country");
    expect(file(id).bank).toBeUndefined();
    expect(file(id).collecting).toMatchObject({ org: desk.org, answer: "declined", reason: "We don't handle collections from this country" });
    expect(st.requests.filter((r) => r.shipment === id && r.to === desk.org).every((r) => r.state === "done")).toBe(true);
    expect(st.notices.some((n) => n.org === "gorizont" && /declined the collection/.test(n.title.en) && /Name another bank/.test(n.body.en))).toBe(true);
    // the next bank the importer names answers afresh
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester2@example.com", country: "RU" });
    expect(collectingOf(file(id))).toBeUndefined();
  });

  it("a set presented to it before banks answered collections: it may still decline, and that set stays with nobody", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const desk = bankFor(id);
    // as before this change: the set went to the bank with the last document, the bank never asked to answer
    terms(id);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-3");
    sendListed(id);
    // (complete as they come in, they went to the bank on their own: presented by hand only where they did not)
    if (!(st.bankSets ?? []).some((x) => x.shipment === id && x.presentedAt)) COMMANDS.presentAsTheyAre(st, supplier, id);
    expect(sets(id)[0]?.to).toBe(desk.org);
    delete file(id).collecting;
    expect(canAnswerCollection(st, file(id), desk)).toBe(true);
    COMMANDS.answerCollection(st, desk, id, false, "STB-X-3", "Not our customer");
    expect(sets(id)[0].declined).toBeTruthy();
    expect(nextActs(file(id), sets(id)[0], st.bankSets)).toEqual([]);
  });

  it("presenting reaches the importer: the amount, the documents, and its answer to the bank (URC 522 Art. 26)", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const desk = bankFor(id);
    sendListed(id);
    terms(id);
    COMMANDS.answerCollection(st, desk, id, true);
    const set = sets(id)[0];
    expect(canAnswerPresentation(st, file(id), imp, set)).toBe(false);
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-1");
    const mails = st.mails.length;
    advise(desk, id, set.id, "STB-P-4");
    // the importer is asked at once, with what it pays, for which documents, and where to open them
    const asked = st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === "gorizont");
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((m) => m.kind === "presented" && /asks you to pay USD 30,000/.test(m.subject.en) && /presented .* \d+ documents with its request for payment/.test(m.body?.en ?? "") && m.href === `/trade/bank-set/?id=${id}&set=${set.id}`)).toBe(true);
    // only the importer answers, and only while the documents are with it
    expect(canAnswerPresentation(st, file(id), imp, set)).toBe(true);
    expect(() => COMMANDS.honourCollection(st, supplier, id, set.id)).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(() => COMMANDS.refuseCollection(st, imp, id, set.id, " ")).toThrow(expect.objectContaining({ code: "no_reason" }));
    // it doesn't pay, and says why: the bank hears it at once, records it unpaid with those reasons, and the seller hears them
    COMMANDS.refuseCollection(st, imp, id, set.id, "The goods arrived short; we pay once the supplier settles the shortage");
    expect(sets(id)[0].drawee).toMatchObject({ pay: false, by: "p-sokolova", reason: "The goods arrived short; we pay once the supplier settles the shortage" });
    expect(st.mails.some((m) => m.to === desk.org && m.kind === "bank_act" && /refuses the documents/.test(m.subject.en) && /arrived short/.test(m.body?.en ?? ""))).toBe(true);
    COMMANDS.recordBankAct(st, desk, id, set.id, "unpaid", "STB-U-4", "The goods arrived short; we pay once the supplier settles the shortage");
    const heard = [...st.notices.map((n) => ({ to: n.org, title: n.title.en, body: n.body.en })), ...st.mails.map((m) => ({ to: m.to, title: m.subject.en, body: m.body?.en ?? "" }))];
    expect(heard.some((n) => n.to === "ningbo" && /not paid by the importer/i.test(n.title) && /arrived short/.test(n.body))).toBe(true);
    // the importer's file says where the collection stands: the bank holds the documents for the seller, which hasn't
    // instructed it yet (its collection instruction says to hold them). Its file said nothing of it: the owner, 15 November
    { const p = planOf(id, "gorizont")!;
      expect([p.title, ...(p.also ?? [])].some((l) => /^Sila Test Bank holds the documents for Ningbo/.test(l)), `${p.title} | ${(p.also ?? []).join(" | ")}`).toBe(true); }
    // it may still pay at the bank while the bank holds the documents, and records it: the bank confirms and releases them
    expect(canAnswerPresentation(st, file(id), imp, sets(id)[0])).toBe(true);
    // no day asked: the day it marks it is the day recorded (the owner, 5 November; run F asked "Paid on")
    expect(presentationAnswerWords(st, file(id), sets(id)[0])).not.toHaveProperty("on");
    // asked before the mark goes: what it says it did, never a bare "Confirm" under the instruction (run K3 on Test, 10 November)
    expect(presentationAnswerWords(st, file(id), sets(id)[0])!.confirm.en).toMatch(/^Have you paid [A-Z]{3} [\d,.]+ through .+\? The bank releases the documents to you once it has the funds\.$/);
    COMMANDS.honourCollection(st, imp, id, set.id);
    expect(sets(id)[0].drawee).toMatchObject({ pay: true, by: "p-sokolova" });
    expect(st.mails.some((m) => m.to === desk.org && m.kind === "bank_act" && /marked your request STB-P-4 as paid/.test(m.subject.en))).toBe(true);
    // once it has recorded paying, that stands: the bank records the payment and the release
    expect(canAnswerPresentation(st, file(id), imp, sets(id)[0])).toBe(false);
    expect(() => COMMANDS.refuseCollection(st, imp, id, set.id, "Changed our mind")).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.recordBankAct(st, desk, id, set.id, "released", "STB-R-4");
    expect(canAnswerPresentation(st, file(id), imp, sets(id)[0])).toBe(false);
  });
});

describe("the seller's verified accounts (owner, 3 Nov)", () => {
  it("the collection's proceeds go to an account Sila verified, the one named for the file; payments are checked against it", () => {
    // the seller verified with one account, and a second it added with its bank's letter
    const o = st.orgs.ningbo;
    o.kyb!.given = { at: AT, iban: "CN1111111111", bank: "Bank of China, BKCHCNBJ", letter: "DOC-L1" };
    o.kyb!.checks.bank = { state: "ok", at: AT, source: { en: "" }, ref: "CN1111111111" };
    o.kyb!.accounts = [{ id: "AC-2", iban: "6222021009987654321", bank: "Bank of Hangzhou", letter: "DOC-L2", at: AT, by: "p-chen", check: { state: "ok", at: AT, source: { en: "" } } }];
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    bankFor(id);
    // an account Sila hasn't verified is refused, from the link or not
    expect(() => COMMANDS.setCollectionTerms(st, supplier, id, { account: "SA03 8000 0000 6080 1016 7519", charges: "drawer", protest: false, onUnpaid: "hold" })).toThrow(expect.objectContaining({ code: "not_verified_account" }));
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "6222 0210 0998 7654 321", charges: "drawer", protest: false, onUnpaid: "hold" });
    expect(file(id).sellerAccount).toBe("6222021009987654321");
    // naming another for the file: only among the verified
    expect(() => COMMANDS.pickAccount(st, supplier, id, "SA0380000000608010167519")).toThrow(expect.objectContaining({ code: "not_verified_account" }));
    expect(() => COMMANDS.pickAccount(st, imp, id, "CN1111111111")).toThrow(expect.objectContaining({ code: "not_seller" }));
    COMMANDS.pickAccount(st, supplier, id, "CN1111111111");
    expect(file(id).sellerAccount).toBe("CN1111111111");
  });
});

describe("the declaration, paid through the banks", () => {
  const broker = { org: "tpartner", person: "p-orlov" };
  const ready = () => st.notices.filter((n) => n.org === "tpartner" && n.title.en.startsWith("Ready to declare"));

  it("the broker hears the file is ready once its documents are in, and approves it while the collecting bank still holds the originals", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const desk = bankFor(id);
    sendListed(id);
    terms(id);
    COMMANDS.answerCollection(st, desk, id, true, "STB-COL-9");
    const set = sets(id)[0];
    expect(docsWithBank(st, file(id))).toMatchObject({ bank: desk.org, ask: "pay" });
    // everything else the declaration is made from is in, and the documents are with the broker as copies (it has each
    // as it comes in: the owner, 21 December 2026, R2-43); the next document in tells it the file is ready
    for (const i of file(id).checklist.filter((x) => x.doc && brokerUses(st, file(id), x.type))) expect(seesDoc(st, file(id), "tpartner", i.doc!), i.type).toBe(true);
    for (const i of file(id).checklist) if (isOpen(i) && i.type !== "CONTRACT") i.state = "checked";
    expect(ready()).toHaveLength(0);
    // the importer's foreign trade contract, the last of them: the file is ready
    FORM.submitDocument(st, imp, id, file(id).checklist.find((i) => i.type === "CONTRACT")!.key, { name: "contract.pdf", size: 1000 }, "member", undefined, { number: "RU-77/2026" });
    // all in, the importer not yet paid at its bank: ready to declare all the same, on the copies the file holds (ТК
    // ЕАЭС ст. 80 п. 6, ст. 108 п. 3), the approval not waiting for the bank
    expect(ready()).toHaveLength(1);
    expect(approveBlockers(st, file(id), broker).map((b) => b.code)).not.toContain("bank_documents");
    COMMANDS.receiveOriginals(st, desk, id, set.id, "IN-1");
    advise(desk, id, set.id, "STB-P-9");
    // paid and released: the originals reach the importer, and the broker isn't told it is ready a second time
    COMMANDS.recordBankAct(st, desk, id, set.id, "released", "STB-R-9");
    expect(docsWithBank(st, file(id))).toBeUndefined();
    expect(ready()).toHaveLength(1);
  });

  it("which release counts: against acceptance the accepted draft; declined, the next bank the importer names; paid otherwise, no bank", () => {
    const da = open({ payment: "cad", collection: "da" });
    // no bank named yet: the documents still come through one
    expect(docsWithBank(st, file(da))).toEqual({ ask: "accept" });
    const desk = bankFor(da);
    expect(docsWithBank(st, file(da))).toMatchObject({ bank: desk.org, ask: "accept" });
    // a bank that declines the collection holds nothing, but the documents still come through the bank named next
    COMMANDS.answerCollection(st, desk, da, false, "", "Not a client of ours");
    expect(docsWithBank(st, file(da))).toEqual({ ask: "accept" });
    expect(docsWithBank(st, file(open()))).toBeUndefined();
    // returned unpaid, the documents never reach the importer: the approval says so
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    const bank = bankFor(id);
    expect(docsWithBank({ bankSets: [{ shipment: id, to: bank.org, acts: [{ kind: "unpaid", ref: "U", at: AT, by: "p" }, { kind: "returned", ref: "RT", at: AT, by: "p" }] }] }, file(id))).toMatchObject({ ended: "returned" });
  });
});


describe("the seller's other instructions to the bank", () => {
  it("anything the four answers don't cover goes in the seller's own words, trimmed, at most 500 characters, and only when written", () => {
    const id = open({ payment: "cad", collection: "dp" });
    proforma(id);
    bankFor(id);
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold", other: "  Interest at 6% a year from the due date. Case-of-need: Ivan Petrov, +7 812 555 00 00.  " });
    expect(file(id).collectionTerms?.other).toBe("Interest at 6% a year from the due date. Case-of-need: Ivan Petrov, +7 812 555 00 00.");
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold", other: "x".repeat(600) });
    expect(file(id).collectionTerms?.other).toHaveLength(500);
    // left empty, nothing is carried
    COMMANDS.setCollectionTerms(st, supplier, id, { account: "IN12 3456", charges: "drawer", protest: false, onUnpaid: "hold", other: "   " });
    expect(file(id).collectionTerms).not.toHaveProperty("other");
  });
});

describe("the draft under a collection against payment (owner, 5 Nov)", () => {
  it("the seller may add a bill of exchange under D/P; D/A asks it on every file; a draft added stands for D/A's", () => {
    const id = open({ payment: "cad", collection: "dp" });
    const now = Date.parse(AT);
    // under D/P the draft is the seller's to add, if it draws one (URC 522 Art. 2(b)); the buyer doesn't draw it
    expect(item(id, "BOE")).toBeUndefined();
    expect(extrasFor(file(id), "exporter", now).map((e) => e.type)).toContain("BOE");
    expect(extrasFor(file(id), "importer", now).map((e) => e.type)).not.toContain("BOE");
    expect(bankCalls(st, file(id))).not.toContain("BOE");
    FORM.addDocument(st, supplier, id, "BOE", pdf("BOE"), { number: "DRAFT-1", date: AT.slice(0, 10) } as never);
    // once drawn, it goes with the documents for collection, as the collection lists them
    expect(file(id).docs.map((d) => st.docs[d]?.type)).toContain("BOE");
    expect(bankCalls(st, file(id))).toContain("BOE");
    // under D/A on a file of its own the draft is asked, so it isn't offered as an extra
    const da = open({ payment: "cad", collection: "da" });
    expect(item(da, "BOE")).toBeDefined();
    expect(extrasFor(file(da), "exporter", now).map((e) => e.type)).not.toContain("BOE");
    // nor under other terms
    expect(extrasFor(file(open({ payment: "open" })), "exporter", now).map((e) => e.type)).not.toContain("BOE");
  });
});
