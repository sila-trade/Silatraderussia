import type { Bi } from "../../i18n";
import { PAYMENT_KINDS, throughBanks, type ActsSeen, type ChecklistItem, type DocType, type Payment, type Shipment, type State } from "../types";
import { CARRIAGE_TYPES } from "../catalog";
import { sellerCarries } from "../incoterms";
import { BEFORE_PAYMENT, unpaidAdvice, unpaidCalls, unpaidInstruction } from "../bank";
import { brokerAwaited, clearanceOf, clearanceParty, openedShipped } from "../stage";
import { isApproval, permitsFirst, type StepKey } from "../process";
import { AGENT_ISSUES, dueOf, rowSender, fromFiling, gateOf, isOpen, MADE_FROM, ON_ARRIVAL } from "../engine";
import { isRequested, requestOpen } from "../rows";
import { releasePlan } from "../view";
import { atCustoms, bankJoined, bankSettlesOutside } from "../policy";
import { CUSTOMS } from "../gov";
import { choicesOf, holds, ORDERS } from "./flows";
import { observe, paperToBank } from "./trace";
import { guaranteeOf, guaranteeBank, billAmendAsked, billIssuerOnFile, billShipper, draftBill, eblDocsOf, eblHolderOf, eblInSila, eblLive, eblOnFile, originalsBackFrom, originalsToReturn, surrenderAsk } from "../bills";
import { billRow } from "../catalog";
import { originalsOwed } from "../originals";
import { amendmentOf, bankHoldOf, collectionDeclinedBy, creditCancelOf, financingOf, holdingBank, holdReleased, presentedOn, replacementOf, waives } from "../money";
import { amendmentAsked } from "../rows";

/**
 * The acts on a file, one row each (docs/build/PROCESS-MODEL.md): the case plan, as CMMN keeps one. Who does each act,
 * who asks for it, the document it produces, the stage it belongs to, and the event that says it is done. When an act
 * may happen is not written here: it is the trade's order (flows.ts ORDERS), read for the event the act produces, so the
 * order the walks are held to and the order every screen is drawn from are one table.
 *
 * Every lead, step, notice and e-mail is drawn from what this table and its engine (`actsNow`, `leadAct`) say: a party's
 * next act, or the act it waits on and who does it. Nothing else decides what is next.
 */

/** The part a company plays on a file: who does an act, and who asks for it. */
export type Role = "importer" | "supplier" | "broker" | "awaited" | "arranger" | "other" | "forwarder" | "line" | "agent" | "bank" | "sellerBank" | "clearing" | "booking" | "issuer" | "shipper" | "customs";

/** One act of the case plan. `done`: the event (trace.ts observe) that says it happened ("a|b": either). */
export type Act = {
  id: string;
  /** The act by its name in practice, as its doer is asked to do it, and the source of the name (a document's sending is
   * named by its row: the document as the file names it). */
  name?: Bi;
  source: string;
  by: Role;
  /** The company that does it where the file names it beyond the role (the originals go from whoever holds the bill's set:
   * the supplier, the company it handed its documents to, the carrier issuing an eBL's paper set). */
  who?: (st: Pick<State, "docs" | "bankSets">, s: Shipment) => string | undefined;
  /** Who else is told once it is done, beside its requester, whoever waited on it and the importer: the parties that
   * follow it (customs the declaration and the release, once the file is shared with it; the broker the order; every
   * party on the title an eBL's passing). */
  tells?: (Role | "customs")[];
  /** An act at its doer's choice whose opening is still told to it: the file sent in to customs, which reviews it if it
   * chooses (the notice of a file reaching customs' desk). */
  announce?: true;
  /** A step inside other companies' own dealings (the broker's draft of the declaration it then signs, the carrier and the
   * shipper on a draft bill, the seller's instruction to its bank, Sila's check of a company): its being done is told only
   * to whoever waits on it, and the importer hears of what comes of it, not of the step. */
  inner?: true;
  /** One Sila takes for its doer with the document that completes it (the documents presented with the seller's last
   * one): its doer is told it is done, in its own words. */
  receipt?: true;
  /** Who asks for it, where the trade has someone ask (the consignee's side asks the carrier's agent for the delivery order). */
  asks?: Role;
  /** The company that asked for an exception act, there only once asked (the eBL's holder asking the line for paper
   * originals): what it asked for is what it waits on first, ahead of the file's routine course. */
  askedBy?: (st: Pick<State, "docs" | "bankSets">, s: Shipment) => string | undefined;
  doc?: DocType;
  stage: StepKey;
  done: string;
  /** The file's choices it is on (flows.ts When); absent: every file. */
  when?: Parameters<typeof holds>[0]["when"];
  /**
   * What makes the act due, beyond what the trade's order allows it after (CMMN separates an item that may be started from
   * one that is expected): the broker may draft the declaration as the documents come in, and is expected to once every
   * one but the delivery order is in and checked.
   */
  due?: string[];
  /** The events that end it undone (CMMN's exit criterion): an eBL's acts once its carrier issued paper in its place. */
  exit?: string[];
  /** One that corrects what went wrong (a refusal): its doer is told to fix it, not merely to do it. */
  fix?: true;
  /** One a party may take and is never waited on for (CMMN's discretionary item): the broker's working draft. */
  optional?: true;
  /** One taken up before the time it waits for: the transport document is booked and drafted before the goods are on board. */
  early?: true;
  /** One done outside Sila and shown by what it brings into the file (the delivery order collected at the agent's counter). */
  outside?: true;
  /** One there only while this role's company acts on Sila (with an agent not on Sila, the one collecting the delivery order
   * adds it to the file itself: that is the sending of the document, not a second act). */
  onSila?: Role;
  /** The events whose order it is entered by, where not those of its own done event (CMMN's entry criterion): booking the
   * carriage is open once the goods may be loaded, though it is done by their loading. */
  entry?: string[];
  /** A condition on the file it is on beyond its choices (CMMN's if-part): the originals on paper to the bank. */
  if?: (st: Pick<State, "docs"> & Partial<Pick<State, "orgs" | "mandates" | "bankSets" | "requests">>, s: Shipment) => boolean;
};

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ...(ru ? { ru } : {}) });
/** The payments that go through the banks (types.ts throughBanks). */
const BANKS: Payment[] = PAYMENT_KINDS.filter((p) => throughBanks({ payment: p }));
/** A collection's documents at the importer's bank: the latest set presented to it. */
const collectionSet = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => s.payment !== "cad" || !s.bank ? undefined
  : (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, z) => (presentedOn(z) ?? "").localeCompare(presentedOn(a) ?? ""))[0];
/** A collection refused on the file: by the importer, or recorded unpaid by its bank (URC 522 Art. 26). */
const unpaidOn = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => { const x = collectionSet(st, s); return !!x && (x.drawee?.pay === false || x.atMaturity?.pay === false || !!unpaidAdvice(x)); };
/** The collection over with the documents away from the importer: returned to the seller, or released to another party. */
/** A bank the goods are consigned to that hasn't agreed to them: it declined the collection, or isn't collecting it. */
export const strayHold = (s: Shipment) => s.payment === "cad" && bankHoldOf(s) && !holdReleased(s)
  && (holdingBank(s) !== s.bank || collectionDeclinedBy(s, holdingBank(s))) ? holdingBank(s) : undefined;
const overOn = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => { const x = collectionSet(st, s); return !!x && (x.acts ?? []).some((k) => k.kind === "returned" || (k.kind === "delivered" && !x.instruction?.drawee)) && !(x.acts ?? []).some((k) => k.kind === "released" || k.kind === "accepted" || k.kind === "paid"); };
/** A credit's documents at the importer's bank refused with notice that it returns them or acts on the presenter's instructions. */
const creditRefused = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => s.payment === "lc" && !!s.bank
  && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && (x.acts ?? []).some((k) => k.kind === "discrepant" && (k.disposal === "returning" || k.disposal === "instructions")));
/** A credit's documents refused and held at the importer's bank, for the applicant's waiver or the presenter's word: the
 * live set (not one presented again in its place), whatever was done on it since (UCP 600 Art. 16(b), (c)(iii)(a)-(b)). */
export const creditHeld = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => s.payment === "lc" && !!s.bank
  && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && (x.acts ?? []).some((k) => k.kind === "discrepant" && (k.disposal === "holding" || k.disposal === "waiver")));
/** The applicant waived the discrepancies on the live set at its bank. */
const waivedLive = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && !!waives(x));
/** A credit's documents back with the seller: the latest set at the importer's bank, returned. */
const creditReturned = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => s.payment === "lc" && !!s.bank
  && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && (x.acts ?? []).at(-1)?.kind === "returned");
/** The seller's collection instruction already says what the bank does with them unpaid (return them, protested or not),
 * and it hasn't instructed otherwise: there is nothing for it to instruct. */
const standingReturn = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => { const x = collectionSet(st, s); const k = x && !unpaidInstruction(x) ? unpaidCalls(s, x) : undefined; return k === "return" || k === "protest"; };

/**
 * The acts other than sending a document of the checklist (those are rows of the file's own checklist: `docActs`).
 * Names as the trade and its rules name them: UCP 600, URC 522, Incoterms 2020, the carriers' and the EAEU Customs Code's own.
 */
export const ACTS: Act[] = [
  { id: "order.accept", tells: ["broker"], name: b("Accept the purchase order", "قبول أمر الشراء", "Принять заказ на покупку"), source: "TRADE-FLOWS S2–S3", by: "supplier", asks: "importer",
    // (a file drawn under an earlier credit is still an order its supplier accepts: policy.ts canAcceptOrder)
    stage: "order", done: "order:accepted", when: { late: false } },
  // (exceptions the importer's side asks for, each an act only once asked: the credit amended, the credit cancelled with
  // its beneficiary's agreement; UCP 600 Art. 10)
  { id: "credit.amend", source: "UCP 600 Art. 10(a); SWIFT MT707",
    by: "bank", asks: "importer", stage: "credit", doc: "LC", done: "amend:issued", due: ["amend:asked"], when: { payment: ["lc"] }, if: (st, s) => amendmentCycle(st, s) },
  { id: "amendment.answer", source: "UCP 600 Art. 10(c), (f)",
    by: "supplier", asks: "bank", stage: "credit", done: "amend:answered", due: ["amend:issued"], when: { payment: ["lc"] }, if: (st, s) => amendmentCycle(st, s) },
  { id: "cancel.send", source: "UCP 600 Art. 10(a); SWIFT MT707 (cancellation)",
    by: "bank", asks: "importer", stage: "credit", done: "cancel:sent", due: ["cancel:asked"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  { id: "cancel.answer", source: "UCP 600 Art. 10(a) (the beneficiary's agreement)",
    by: "supplier", asks: "bank", stage: "credit", done: "cancel:answered", due: ["cancel:sent"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  { id: "cancel.record", source: "UCP 600 Art. 10(a)",
    by: "bank", asks: "importer", stage: "credit", done: "cancel:recorded", due: ["cancel:answered"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  // (the customs representative's appointment: the importer's to sign, with the representative it chooses or the one
  // the party it left the clearance to names; the representative answers it, and takes the shipment. ТК ЕАЭС ст. 405
  // (the customs representative acts under its contract with the declarant); TRADE-FLOWS S1-S2)
  { id: "broker.name", name: b("Name the customs broker", "تسمية المخلّص الجمركي", "Указать таможенного представителя"), source: "ТК ЕАЭС ст. 405 (the contract with the customs representative); TRADE-FLOWS S1 (clearance left to another party)",
    by: "arranger", asks: "importer", stage: "papers", done: "broker:named", if: (_st, s) => !!clearanceOf(s) },
  { id: "broker.join", name: b("Register on Sila", "التسجيل في صلة", "Зарегистрироваться в Sila"), source: "TRADE-FLOWS S1 (a brokerage invited by e-mail)",
    by: "broker", asks: "importer", stage: "papers", done: "broker:joined", if: (_st, s) => !!brokerAwaited(s) && !s.broker },
  { id: "broker.appoint", name: b("Appoint the customs broker", "تفويض المخلّص الجمركي", "Назначить таможенного представителя"), source: "ТК ЕАЭС ст. 405 (the declarant's contract with its customs representative); TRADE-FLOWS S1",
    by: "importer", doc: "MANDATE", stage: "papers", done: "broker:asked|broker:in", due: ["broker:named", "broker:joined"], if: (_st, s) => s.checklist.some((i) => i.type === "MANDATE") },
  { id: "broker.accept", name: b("Accept or decline the shipment", "قبول الشحنة أو الاعتذار عنها", "Принять поставку или отказаться от нее"), source: "ТК ЕАЭС ст. 405; TRADE-FLOWS S2",
    by: "awaited", asks: "importer", stage: "papers", done: "broker:in", due: ["broker:asked"] },
  { id: "credit.apply", name: b("Apply for the letter of credit", "طلب فتح الاعتماد المستندي", "Подать заявление на открытие аккредитива"), source: "UCP 600 Art. 2 (applicant); TRADE-FLOWS P4.2",
    by: "importer", stage: "credit", done: "credit:asked", when: { payment: ["lc"], drawn: false } },
  { id: "credit.issue", name: b("Issue the letter of credit", "إصدار الاعتماد المستندي", "Открыть аккредитив"), source: "UCP 600 Art. 2, 7 (issuing bank); TRADE-FLOWS P4.4",
    by: "bank", asks: "importer", doc: "LC", stage: "credit", done: "credit:in", when: { payment: ["lc"], drawn: false } },
  { id: "advance.pay", name: b("Pay the advance against the proforma invoice", "سداد الدفعة المقدمة مقابل الفاتورة المبدئية", "Оплатить аванс по проформе-инвойсу"), source: "TRADE-FLOWS P1.1",
    by: "importer", asks: "supplier", stage: "advance", doc: "SETTLE", done: "advance:said|in:SETTLE", when: { payment: ["advance"], late: false } },
  { id: "advance.confirm", name: b("Confirm the payment reached your account", "تأكيد وصول الدفعة إلى حسابكم", "Подтвердить поступление платежа на счет"), source: "TRADE-FLOWS P1.2–P1.3",
    by: "supplier", asks: "importer", stage: "advance", done: "advance:received", when: { payment: ["advance"], late: false } },
  { id: "collection.bank", name: b("Name your bank for the collection", "تسمية بنككم للتحصيل", "Указать свой банк по инкассо"), source: "URC 522 Art. 3 (collecting bank)",
    by: "importer", stage: "proforma", done: "bank:named", when: { payment: ["cad"] } },
  { id: "collection.take", name: b("Take on the collection", "قبول التحصيل", "Принять инкассо"), source: "URC 522 Art. 1(c), 3",
    by: "bank", asks: "supplier", stage: "proforma", done: "bank:taken", when: { payment: ["cad"] } },
  { id: "collection.instruct", name: b("Give the collection instruction", "إعطاء تعليمات التحصيل", "Дать инкассовое поручение"), source: "URC 522 Art. 4",
    by: "supplier", stage: "payment", done: "terms:given", due: ["bank:named"], when: { payment: ["cad"] }, inner: true },
  { id: "set.present", name: b("Present the documents to the bank", "تقديم المستندات إلى البنك", "Представить документы в банк"), source: "UCP 600 Art. 2 (presentation); URC 522 Art. 2",
    by: "supplier", receipt: true, stage: "payment", done: "set:sent", when: { payment: BANKS } },
  { id: "set.originals", name: b("Send the originals to the bank", "إرسال الأصول إلى البنك", "Направить оригиналы в банк"), source: "UCP 600 Art. 14(b); URC 522 Art. 6 (the bank examines or presents the originals it holds)",
    by: "supplier", asks: "bank", stage: "payment", done: "set:originals|bank:received", due: ["set:sent"], when: { payment: BANKS }, if: (st, s) => paperToBank(st, s) },
  { id: "set.receive", tells: ["supplier"], name: b("Record the originals received", "تسجيل استلام الأصول", "Отметить получение оригиналов"), source: "UCP 600 Art. 14(b); URC 522 Art. 6",
    by: "bank", stage: "payment", done: "bank:received|bank:paper|originals:held", due: ["set:originals"], when: { payment: BANKS }, if: (st, s) => paperToBank(st, s) },
  { id: "credit.examine", name: b("Examine the documents presented", "فحص المستندات المقدمة", "Проверить представленные документы"), source: "UCP 600 Art. 14",
    by: "bank", asks: "supplier", stage: "payment", done: "bank:complying", due: ["originals:held"], exit: ["refusal:returning", "refusal:instructions", "refusal:held", "credit:returned"], when: { payment: ["lc"] } },
  // (refused and held for the applicant's waiver, or the presenter's word: the applicant may waive the discrepancies, and
  // the bank decides on it, taking the documents up or returning them; UCP 600 Art. 16(b), (c)(iii)(a)-(b))
  { id: "waiver.answer", name: b("Answer the bank's refusal", "الرد على رفض البنك", "Ответить на отказ банка"), source: "UCP 600 Art. 16(b), (c)(iii)(a)-(b)",
    by: "importer", asks: "bank", stage: "payment", done: "waiver:answered", entry: [], due: ["refusal:held"], fix: true, exit: ["bank:complying", "credit:returned", "set:again"], when: { payment: ["lc"] },
    if: (st, s) => creditHeld(st, s) },
  { id: "credit.decide", name: b("Decide on the refused documents", "البتّ في المستندات المرفوضة", "Принять решение по отклоненным документам"), source: "UCP 600 Art. 16(b), (c)(iii)",
    by: "bank", asks: "importer", stage: "payment", done: "bank:complying|credit:returned", entry: [], due: ["waiver:answered"], exit: ["set:again"], when: { payment: ["lc"] },
    if: (st, s) => creditHeld(st, s) },
  // (refused with notice that it returns them, or that it acts on the presenter's earlier instructions: it does so;
  // UCP 600 Art. 16(c)(iii)(b), (c))
  { id: "credit.return", name: b("Return the refused documents", "إعادة المستندات المرفوضة", "Вернуть отклоненные документы"), source: "UCP 600 Art. 16(c)(iii)(b), (c)",
    by: "bank", asks: "supplier", stage: "payment", done: "refusal:acted", entry: [], due: ["refusal:returning|refusal:instructions"], when: { payment: ["lc"] },
    if: (st, s) => creditRefused(st, s) },
  // (returned: the seller corrects what was refused and presents them again while the credit allows; UCP 600 Art. 16, 14(c))
  { id: "set.again", name: b("Correct the refused documents and present them again", "تصحيح المستندات المرفوضة وتقديمها مجدداً", "Исправить отклоненные документы и представить их повторно"), source: "UCP 600 Art. 14(c), 16(c)(iii)(b)",
    by: "supplier", asks: "bank", stage: "payment", done: "set:again", entry: [], fix: true, exit: ["bank:complying"], when: { payment: ["lc"] },
    // (held, and not waived: the seller may cure them meanwhile, presenting corrected ones; UCP 600 Art. 16(c)(iii)(a)-(b))
    if: (st, s) => creditReturned(st, s) || (creditHeld(st, s) && !waivedLive(st, s)) },
  { id: "credit.advise", name: b("Advise the applicant of the documents and the amount", "إشعار طالب الاعتماد بالمستندات والمبلغ", "Известить приказодателя о документах и сумме"), source: "UCP 600 Art. 7(c), 13; the bank's credit application (reimbursement by the applicant)",
    by: "bank", asks: "importer", stage: "payment", done: "bank:advised", due: ["bank:complying"], exit: ["credit:returned"], when: { payment: ["lc"] } },
  { id: "collection.present", tells: ["supplier"], name: b("Present the documents to the drawee", "تقديم المستندات إلى المسحوب عليه", "Представить документы плательщику"), source: "URC 522 Art. 5",
    // (presenting a collection is sending the drawee the bank's request: done once the request is in, URC 522 Art. 5)
    by: "bank", stage: "payment", done: "bank:advised", due: ["originals:held"], when: { payment: ["cad"] } },
  // (the importer's bank not working on Sila holds the documents: settled with in its own system, its release recorded
  // here under the bank's reference; complement the incumbent's system: policy.ts canRecordBankRelease)
  { id: "bank.settle", name: b("Settle with the bank to receive the documents", "التسوية مع البنك لاستلام المستندات", "Произвести расчет с банком для получения документов"), source: "UCP 600 Art. 7, 14; URC 522 Art. 10–11 (in the bank's own system)",
    by: "importer", stage: "payment", done: "bank:released|bank:accepted|importer:honoured", entry: [], when: { payment: BANKS },
    // (once the seller's own documents are all in: the bank releases what was presented to it, nothing still owed)
    if: (st, s) => !!st.orgs && !s.checklist.some((i) => i.owner === s.exporter && isOpen(i)) && bankSettlesOutside({ docs: st.docs, orgs: st.orgs, bankSets: st.bankSets }, s) },
  { id: "importer.honour", name: b("Pay or accept against the documents", "السداد أو القبول مقابل المستندات", "Оплатить или акцептовать документы"), source: "UCP 600 Art. 7, 16; URC 522 Art. 10–11",
    by: "importer", asks: "bank", stage: "payment", done: "importer:honoured", due: ["bank:advised"], exit: ["importer:refused", "bank:returned", "bank:delivered"], when: { payment: BANKS } },
  // (the importer's financing from its bank, asked with the file or later: the bank decides it under its own reference,
  // and releases the documents against the importer's trust receipt)
  { id: "financing.answer", name: b("Decide the financing asked", "البتّ في التمويل المطلوب", "Принять решение по запрошенному финансированию"), source: "The bank's credit decision (its import loan against a trust receipt)",
    by: "bank", asks: "importer", stage: "payment", done: "financing:answered", due: ["financing:asked"], when: { payment: BANKS }, if: (_st, s) => !!financingOf(s) },
  // (the importer that holds the documents to send itself: each goes on to the parties that use it, its broker first;
  // there while any waits for it: view.ts releasePlan)
  { id: "documents.sendOn", name: b("Send the documents on", "إرسال المستندات", "Передать документы дальше"), source: "The importer's choice to send its documents on itself (view.ts toRelease)",
    by: "importer", stage: "papers", done: "docs:sent-on", entry: [], if: (st, s) => !!st.orgs && !!releasePlan({ docs: st.docs, orgs: st.orgs, mandates: st.mandates ?? [] }, s)?.plan.length },
  { id: "documents.release", name: b("Release the documents", "الإفراج عن المستندات", "Выдать документы"), source: "UCP 600 Art. 16; URC 522 Art. 7",
    by: "bank", asks: "importer", tells: ["supplier"], stage: "payment", done: "bank:released|bank:accepted", due: ["financing:clear"], exit: ["importer:refused", "bank:returned", "bank:delivered"], when: { payment: BANKS }, if: (st, s) => !eblOnFile(st, s) && !eblInSila(s) },
  // (refused: the documents unpaid, the draft not accepted, or the accepted draft unpaid at maturity, the bank records it
  // and the seller is told; it holds them for the seller's instruction, or acts on the one its collection instruction gave,
  // and without one in 60 days may return them; the collection over with the documents elsewhere, the sale is off and its
  // importer closes the file: URC 522 Art. 26(c))
  { id: "collection.unpaid", name: b("Record the documents unpaid", "تسجيل المستندات غير مسددة", "Отметить неоплату документов"), source: "URC 522 Art. 26(c)(ii) (advice of non-payment or non-acceptance)",
    by: "bank", asks: "supplier", stage: "payment", done: "unpaid:advised", entry: [], due: ["importer:refused|draft:refused"], exit: ["unpaid:paid"], when: { payment: ["cad"] }, if: (st, s) => unpaidOn(st, s) },
  { id: "unpaid.instruct", name: b("Instruct the bank on the unpaid documents", "إعطاء البنك التعليمات بشأن المستندات غير المسددة", "Дать банку указания по неоплаченным документам"), source: "URC 522 Art. 26(c)(iii)",
    by: "supplier", asks: "bank", stage: "payment", done: "unpaid:instructed|unpaid:held|unpaid:acted", entry: [], due: ["unpaid:advised"], exit: ["bank:returned", "bank:delivered", "unpaid:paid"], when: { payment: ["cad"] },
    if: (st, s) => unpaidOn(st, s) && !standingReturn(st, s) },
  { id: "unpaid.act", name: b("Act on the seller's instructions", "التصرف وفق تعليمات البائع", "Исполнить указания продавца"), source: "URC 522 Art. 26(c)(iii)",
    by: "bank", stage: "payment", done: "unpaid:acted", entry: [], due: ["unpaid:to-act|unpaid:instructed"], exit: ["unpaid:paid"], when: { payment: ["cad"] }, if: (st, s) => unpaidOn(st, s) },
  // (the goods consigned to the bank, the documents back with the seller: the seller says where they go, the bank
  // releases them there; URC 522 Art. 10, owner, 13 November)
  // (the goods consigned to a bank that hasn't agreed to them: it declined the collection, or isn't collecting it; the
  // seller has the carrier name another consignee, URC 522 Art. 10(a). Outside Sila: the carrier amends its bill)
  { id: "consignee.change", name: b("Have the carrier name another consignee", "الطلب من الناقل تسمية مرسل إليه آخر", "Попросить перевозчика указать другого грузополучателя"), source: "URC 522 Art. 10(a)",
    by: "supplier", stage: "shipping", done: "goods:free", entry: [], fix: true, outside: true, when: { payment: ["cad"] }, if: (_st, s) => !!strayHold(s) },
  { id: "goods.instruct", name: b("Instruct the bank on the goods consigned to it", "إعطاء البنك التعليمات بشأن البضاعة المرسلة إليه", "Дать банку указания по товарам, отгруженным в его адрес"), source: "URC 522 Art. 10",
    by: "supplier", asks: "bank", stage: "payment", done: "goods:instructed|goods:free", entry: [], due: ["goods:kept"], when: { payment: ["cad"] }, if: (st, s) => !!bankHoldOf(s) && overOn(st, s) },
  { id: "ebl.issuePaper", name: b("Issue paper originals in place of the eBL", "إصدار أصول ورقية بدلاً من سند الشحن الإلكتروني", "Выпустить бумажные оригиналы вместо электронного коносамента"), source: "DCSA eBL 3.0 (switch to paper); Sila's eBL rulebook",
    by: "line", who: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => x?.why === "paper")?.to, askedBy: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => x?.why === "paper")?.by,
    stage: "shipping", done: "ebl:paper|ebl:none", entry: [], due: ["ebl:paper-asked"],
    if: (st, s) => eblDocsOf(st, s).some((d) => surrenderAsk(d)?.why === "paper") },
  // (a paper bill sent back for correction once its originals were out: whoever holds the full set sends it back to the
  // issuer, which issues the corrected bill against it; the carrier's practice, Hague-Visby Art. III(3))
  { id: "originals.return", name: b("Send the original bills of lading back for the corrected bill", "إعادة أصول سند الشحن لإصدار السند المصحح", "Вернуть оригиналы коносаментов для исправленного коносамента"), source: "Hague-Visby Art. III(3); the carrier's practice: a corrected bill against the full set returned",
    by: "importer", who: (_st, s) => originalsBackFrom(s), stage: "shipping", done: "originals:back", entry: [], if: (_st, s) => !!originalsToReturn(s) },
  { id: "file.close", name: b("Close the file", "إغلاق الملف", "Закрыть досье"), source: "URC 522 Art. 26 (the collection ended unpaid); the sale off between its parties",
    by: "importer", stage: "payment", done: "cancelled", entry: [], due: ["collection:ended", "ebl:none"], when: { payment: ["cad"] }, if: (st, s) => overOn(st, s) },
  // (the collection over with an eBL still live: its holder ends it, the seller with its documents back, or the bank that
  // released them to a party not on Sila, asking the line for paper originals in its place; policy.ts eblLive)
  { id: "ebl.toPaper", name: b("Ask the line for paper originals in place of the eBL", "طلب أصول ورقية من الخط بدلاً من سند الشحن الإلكتروني", "Попросить линию выпустить бумажные оригиналы вместо электронного коносамента"), source: "DCSA eBL 3.0 (switch to paper); Sila's eBL rulebook",
    by: "supplier", who: (st, s) => eblHolderOf(eblLive(st, s)), stage: "payment", done: "ebl:none", entry: [], due: ["collection:over"], when: { payment: ["cad"] }, if: (st, s) => overOn(st, s) && !!eblLive(st, s) },
  { id: "draft.pay", name: b("Pay the accepted draft at maturity", "سداد الكمبيالة المقبولة عند الاستحقاق", "Оплатить акцептованную тратту в срок"), source: "URC 522 Art. 6, 11",
    by: "importer", asks: "bank", stage: "payment", done: "draft:paid|bank:paid", due: ["bank:accepted", "maturing"], exit: ["draft:refused", "bank:returned"], when: { payment: ["cad"], collection: ["da"] } },
  { id: "draft.record", tells: ["supplier"], name: b("Record the draft's payment", "تسجيل سداد الكمبيالة", "Отметить оплату тратты"), source: "URC 522 Art. 16",
    by: "bank", stage: "payment", done: "bank:paid", due: ["matured"], exit: ["draft:refused", "draft:held", "bank:returned"], when: { payment: ["cad"], collection: ["da"] } },
  { id: "proceeds.remit", name: b("Remit the proceeds", "تحويل حصيلة التحصيل", "Перевести выручку"), source: "URC 522 Art. 16",
    by: "bank", asks: "supplier", stage: "payment", done: "bank:remitted", exit: ["bank:returned", "delivered:free"], when: { payment: ["cad"] } },
  // (the originals that go to the importer direct, by courier or with the truck: the bills, and the certificates on paper)
  // the goods taken against the importer's bank's shipping guarantee: once the bank releases the original bills, one is
  // handed to the carrier's agent, which gives the guarantee back; the importer returns it to its bank, which cancels it
  // there and its liability under it ends (bills.ts guaranteeStage; policy.ts canReturnGuarantee, canCancelGuarantee)
  { id: "guarantee.handIn", tells: ["bank"], name: b("Hand an original bill of lading to the agent for the guarantee", "تسليم أصل سند الشحن إلى الوكيل مقابل الضمان", "Передать агенту оригинал коносамента взамен гарантии"), source: "The carriers' practice: a shipping guarantee (letter of indemnity) stands until an original bill is handed in",
    by: "importer", asks: "agent", stage: "arrival", done: "guarantee:handedIn", entry: [], due: ["guarantee:free"], outside: true, if: (_st, s) => !!guaranteeOf(s) },
  { id: "guarantee.toBank", name: b("Return the shipping guarantee to the bank", "إعادة الضمان الملاحي إلى البنك", "Вернуть гарантию на выдачу груза в банк"), source: "The banks' practice: the guarantee returned to its issuer, cancelled",
    by: "importer", stage: "arrival", done: "guarantee:returned", entry: [], due: ["guarantee:handedIn"], outside: true, if: (_st, s) => !!guaranteeOf(s) },
  { id: "guarantee.cancel", name: b("Record the shipping guarantee cancelled", "تسجيل إلغاء الضمان الملاحي", "Отметить аннулирование гарантии на выдачу груза"), source: "The banks' practice: its liability under the guarantee ends once it is back",
    by: "bank", who: (_st, s) => guaranteeBank(s), stage: "arrival", done: "guarantee:cancelled", entry: [], due: ["guarantee:returned"],
    if: (st, s) => !!guaranteeOf(s) && !!guaranteeBank(s) && !!st.orgs && bankJoined({ orgs: st.orgs, requests: st.requests ?? [], bankSets: st.bankSets, docs: st.docs }, s, guaranteeBank(s)!) },
  { id: "originals.send", source: "Hague-Visby Art. III(3); TRADE-FLOWS P1.4; originals.ts originalsOwed",
    // (no longer awaited once customs released the goods: what they were for is past)
    by: "supplier", who: (st, s) => originalsOwed(st, s)?.from, asks: "importer", tells: ["broker"], stage: "shipping", done: "originals:sent|bill:in", exit: ["goods:released"], if: (st, s) => originalsOwed(st, s)?.how !== undefined && originalsOwed(st, s)?.how !== "bank" },
  { id: "originals.receive", source: "TRADE-FLOWS P1.4–P1.5 (handed in for the delivery order)",
    by: "importer", tells: ["broker"], stage: "shipping", done: "bill:in", due: ["originals:sent"], exit: ["goods:released"], if: (st, s) => !!originalsOwed(st, s)?.bills && originalsOwed(st, s)?.how !== "bank" && !throughBanks(s) },
  { id: "carriage.book", source: "Incoterms 2020 B4 (the buyer contracts the carriage under E and F terms); TRADE-FLOWS S5",
    // (booked once the goods may be loaded: the deal struck, and under a credit or an advance the credit in or the money
    // received; the owner's runs: the forwarder waits for the proforma, then the payment or the credit)
    by: "booking", stage: "shipping", done: "loaded|in:transport", entry: ["loaded"], when: { books: ["buyer"] }, outside: true },
  // (an eBL the seller's carriage brings: the seller names the line that issues it in Sila)
  { id: "line.name", source: "Incoterms 2020 A4 (the seller contracts for carriage); DCSA eBL 3.0 (the carrier issues)",
    by: "supplier", asks: "importer", stage: "shipping", done: "bill:issuer", entry: ["asked:seller-docs"], if: (st, s) => issuingInSila(st, s) && (billRow(s)?.owner === s.exporter || (!!s.line && billRow(s)?.owner === s.line)) },
  // (an eBL is issued only between companies Sila has verified: the issuer before it drafts, the shipper before the issue;
  // the company gives its papers, Sila's reviewer verifies them)
  { id: "issuer.verify", source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "issuer", stage: "shipping", done: "issuer:verified", due: ["bill:issuer"], inner: true, if: (st, s) => issuingInSila(st, s) },
  { id: "shipper.verify", source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "shipper", stage: "shipping", done: "shipper:verified", inner: true, if: (st, s) => issuingInSila(st, s) },
  // (drafted once the sale stands: the importer's forwarder is asked for it after the deal, as for an uploaded bill)
  { id: "bl.draft", source: "DCSA eBL 3.0 (draft); the carrier's practice: the draft goes to the shipper before issue",
    by: "issuer", asks: "shipper", stage: "shipping", done: "bill:checking", due: ["bill:issuer", "issuer:verified"], entry: ["bill:checking", "asked:transport@forwarder"], inner: true, if: (st, s) => !!draftBill(s) || issuingInSila(st, s) },
  { id: "bl.check", source: "DCSA eBL 3.0 (approve the draft); UCP 600 Art. 14 (what the bill must state)",
    by: "shipper", asks: "issuer", stage: "shipping", done: "bill:approved", due: ["bill:checking"], inner: true, if: (_st, s) => !!draftBill(s) },
  // (the eBL issued once the goods are on board, from its approved draft: DCSA's ISSUED)
  // (its holder asked the issuer to amend the bill issued, the bank having refused it: the issuer amends and reissues it,
  // the holder keeping it; DCSA eBL 3.0 (amendment). An exception item: there while the amendment is asked)
  { id: "bl.amend", source: "DCSA eBL 3.0 (amendment to an issued eBL); Hague-Visby Rules Art. III(3)",
    by: "issuer", asks: "supplier", stage: "shipping", done: "bill:amended", entry: [], if: (_st, s) => billAmendAsked(s) },
  // (issued once the goods are on board: the carrier knows when, so it may take it up ahead of the planned sailing, told
  // when; with no sailing planned, Sila doesn't hold it at all, as an uploaded transport document)
  { id: "bl.issue", tells: ["broker", "supplier", "issuer", "agent"], source: "DCSA eBL 3.0 (issue); Hague-Visby Rules Art. III(3), (7) (the shipped bill on demand)",
    by: "issuer", asks: "shipper", stage: "shipping", doc: "BL", done: "in:transport", due: ["bill:approved", "loaded", "shipper:verified"], early: true, if: (st, s) => issuingInSila(st, s) },
  // (an eBL passes only between companies Sila has verified: a bank new to Sila has its account opened by Sila's team first)
  { id: "bank.account", source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "bank", who: (_st, s) => s.sellerBank ?? s.bank, stage: "payment", done: "bank:verified", outside: true, when: { payment: BANKS },
    if: (st, s) => !!(s.sellerBank ?? s.bank) && (eblOnFile(st, s) || eblInSila(s)) },
  // (presented through the seller's own bank: the eBL reaches it first, and it passes the eBL on to the importer's bank
  // with the documents it remits; URC 522 Art. 3, 6)
  { id: "ebl.forward", source: "DCSA eBL 3.0 (transfer of title); URC 522 Art. 3, 6; UCP 600 Art. 7(c)",
    by: "sellerBank", asks: "bank", stage: "payment", done: "ebl:to-bank|originals:held", due: ["ebl:to-seller-bank"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned"],
    if: (st, s) => !!s.sellerBank && s.sellerBank !== s.bank && (eblOnFile(st, s) || eblInSila(s)) },
  { id: "ebl.pass", source: "DCSA eBL 3.0 (transfer of title); UCP 600 Art. 14; URC 522 Art. 6",
    by: "supplier", asks: "bank", stage: "payment", done: "ebl:to-bank|ebl:to-seller-bank|originals:held", due: ["set:sent", "bank:verified"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (the title to the importer: from its bank once the documents are taken up, a bank's release under an eBL; else from
  // the seller itself, as the sale has it)
  { id: "ebl.release", tells: ["broker", "supplier", "issuer", "agent"], source: "DCSA eBL 3.0 (transfer of title); UCP 600 Art. 16; URC 522 Art. 7",
    by: "bank", asks: "importer", stage: "payment", done: "ebl:with-importer", entry: ["bank:released|bank:accepted"], due: ["ebl:to-bank"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned", "collection:over"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  { id: "ebl.give", tells: ["broker", "issuer", "agent"], source: "DCSA eBL 3.0 (transfer of title); the sale contract",
    by: "supplier", asks: "importer", stage: "shipping", done: "ebl:with-importer", due: ["in:transport"], when: { payment: ["advance", "open", "ncv"] }, exit: ["ebl:paper"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (never once the documents went back to the seller with the eBL: the buyer holds no title to surrender)
  { id: "ebl.surrender", tells: ["broker", "supplier", "issuer"], source: "DCSA eBL 3.0 (surrender for delivery)",
    by: "importer", asks: "agent", stage: "arrival", done: "ebl:surrendering", due: ["ebl:with-importer", "arrived"], exit: ["ebl:paper", "credit:returned", "collection:over"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  { id: "ebl.accept", tells: ["broker", "supplier", "issuer"], source: "DCSA eBL 3.0 (surrender accepted)",
    // (answered by the one it was surrendered to: the agent named then, though it has since declined the delivery order)
    by: "agent", who: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => !!x && x.why !== "paper")?.to ?? s.agent, asks: "importer",
    askedBy: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => !!x && x.why !== "paper")?.by, stage: "arrival", done: "ebl:surrendered", due: ["ebl:surrendering"], exit: ["ebl:paper", "credit:returned", "collection:over"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (goods consigned to the importer's bank, by air or road: released by it once the documents are, URC 522 Art. 10)
  { id: "goods.release", source: "URC 522 Art. 10 (goods consigned to the bank); the bank's release to the importer",
    by: "bank", asks: "importer", tells: ["agent"], stage: "arrival", done: "goods:free", due: ["bank:released|bank:accepted|goods:instructed"], if: (_st, s) => !!bankHoldOf(s) },
  { id: "do.collect", name: b("Collect the delivery order", "استلام إذن التسليم", "Получить деливери-ордер"), source: "the carrier's agent's counter: the consignee's side settles the charges and, against a bill of lading, hands in an original; TRADE-FLOWS S13",
    by: "clearing", stage: "arrival", done: "in:DO", when: { mode: ["sea", "air"] }, outside: true, onSila: "agent" },
  { id: "declaration.prepare", name: b("Prepare the customs declaration", "إعداد البيان الجمركي", "Подготовить декларацию на товары"), source: "ТК ЕАЭС ст. 104–106 (the goods declaration and its particulars); TRADE-FLOWS S14",
    by: "broker", asks: "importer", stage: "declaration", done: "decl:draft", due: ["docs:ready"], optional: true, inner: true },
  // (customs reviews the file it was sent before the goods arrive, at its own choice: the importer and its broker are told)
  { id: "customs.review", tells: ["importer", "broker"], name: b("Review the file before arrival", "مراجعة الملف قبل الوصول", "Проверить досье до прибытия"), source: "ТК ЕАЭС ст. 114 (the declaration before arrival), 378 (risk management); WCO SAFE Framework (advance information)",
    by: "customs", stage: "arrival", done: "customs:reviewed", optional: true, announce: true, if: (_st, s) => atCustoms(s) },
  { id: "declaration.approve", tells: ["customs"], name: b("Approve and sign the customs declaration", "اعتماد البيان الجمركي وتوقيعه", "Подписать декларацию на товары"), source: "ТК ЕАЭС ст. 104, 105 (the declaration, signed with the declarant's electronic signature), 108 (the documents confirming it); TRADE-FLOWS S14",
    by: "broker", stage: "declaration", done: "decl:approved", due: ["in:approvals", "goods:free"] },
  { id: "release.record", tells: ["broker", "customs"], name: b("Record the goods released by customs", "تسجيل إفراج الجمارك عن البضاعة", "Отметить выпуск товаров таможней"), source: "ТК ЕАЭС ст. 118–119 (the release, recorded in the customs system)",
    // (marked from the declaration's approval on: never before it is in customs' hands; filed.test, manual run 7 M116)
    by: "importer", stage: "declaration", done: "goods:released", due: ["decl:approved"] },
  { id: "declaration.file", tells: ["customs"], name: b("File the declaration in the customs system", "تقديم البيان في النظام الجمركي", "Подать декларацию в информационную систему таможни"), source: "ТК ЕАЭС ст. 104, 105 (the declaration filed electronically); TRADE-FLOWS S14",
    by: "broker", stage: "declaration", done: "decl:filed" },
];

/** A company that acts on the file in Sila: a member, or one sent a link for it. */
const reachableOn = (st: Pick<State, "orgs" | "requests">, org: string, s: Shipment) => !!st.orgs[org]?.member || st.requests.some((r) => r.to === org && r.shipment === s.id);

/** The company in a role on the file (the broker the file waits for counts as its broker). */
export function orgIn(s: Shipment, role: Role): string | undefined {
  switch (role) {
    case "importer": return s.importer;
    // (customs, once the file is shared with it)
    case "customs": return atCustoms(s) ? CUSTOMS : undefined;
    case "supplier": return s.exporter;
    case "broker": return s.broker ?? brokerAwaited(s);
    // (the brokerage the file waits for, asked to take it on: a new one where the importer changes its broker)
    case "awaited": return brokerAwaited(s) ?? s.broker;
    // (the party the importer left the clearance to, which names the brokerage)
    case "arranger": return clearanceParty(s);
    // (a company with no other part on the file: its rows name it)
    case "other": return undefined;
    case "forwarder": return s.forwarder;
    case "line": return s.line;
    case "agent": return s.agent;
    case "bank": return s.bank;
    case "sellerBank": return s.sellerBank;
    // (whoever clears the goods: the broker, else the importer)
    case "clearing": return s.broker ?? s.importer;
    // (whoever books the carriage under E and F terms: the importer's forwarder, else the importer; Incoterms 2020 B4)
    case "booking": return s.forwarder && s.forwarder !== s.line ? s.forwarder : s.importer;
    // (the bill drafted in Sila: its issuer, the line or a forwarder for its house bill, and the shipper who checks it)
    case "issuer": return billIssuerOnFile(s);
    case "shipper": return billShipper(s) ?? s.exporter;
  }
}

/** The file's eBL issued in Sila: an eBL file whose eBL didn't come from elsewhere (another platform, the carrier's own
 * system, attached), where Sila's own issuing has no part. */
const issuingInSila = (st: Pick<State, "docs">, s: Shipment) => eblInSila(s) && (!!draftBill(s) || !eblDocsOf(st, s).length);
/** The credit's amendment asked of its bank, or issued (the trace's amend:asked). */
const amendmentCycle = (st: Pick<State, "docs">, s: Shipment) => s.checklist.some((i) => i.type === "LC" && !!amendmentAsked(i)) || s.docs.some((d) => st.docs[d]?.type === "LC" && !!amendmentOf(st.docs[d]));

/** The events a checklist row's sending is held to in the trade's order: its own, and those of the set it belongs to. */
function rowEvents(s: Shipment, i: ChecklistItem): string[] {
  const transport = CARRIAGE_TYPES.includes(i.type as never);
  const seller = i.owner === s.exporter && i.type !== "PROFORMA" && !BEFORE_PAYMENT.includes(i.type) && !transport;
  return [`in:${i.type}`, ...(seller ? ["in:seller-docs", "asked:seller-docs"] : []), ...(transport ? ["in:transport", "asked:transport@forwarder"] : [])];
}

/** One act as it stands on a file: done, open (all it waits for has happened), or waiting (on these events). */
/** `offline`: the one who should do it isn't on Sila, so the one who asked for it does it outside and records it (the broker
 * collects the delivery order from an agent not on Sila, and uploads it). */
export type ActNow = { act: Act; org?: string; row?: string; state: "done" | "open" | "waiting"; on: string[]; offline?: true };
/** The acts on a file, with the events that have happened on it. */
export type Acts = ActNow[] & { events?: Set<string> };

/**
 * The acts of the file's checklist: each row is its sender's act, asked for by whoever asked for the row
 * (the importer's side, for what the law or the deal calls for). Rows held by customs or an agency are theirs, not a
 * party's act.
 */
export function docActs(s: Shipment): Act[] {
  const roleOf = (org: string): Role | undefined => org === s.exporter || s.suppliers?.includes(org) ? "supplier" : org === s.importer ? "importer"
    : org === s.forwarder ? "forwarder" : org === s.agent ? "agent" : org === s.line ? "line" : org === s.bank ? "bank" : org === s.broker ? "broker" : undefined;
  // (what follows the declaration, an agency's release or a land pre-clearance, is done in other systems: never an act here)
  // (a company asked for a document that has no other part on the file, an inspection company: its row is its act too)
  return s.checklist.filter((i) => gateOf(i) !== "release" && !fromFiling(i)).map((i) => ({
    id: `send.${i.key}`, source: "the file's checklist", by: roleOf(i.owner) ?? "other", doc: i.type as DocType,
    // (who asks for it: whoever asked for the row; the delivery order, the consignee's side, its broker where it has one)
    // (the transport document, whoever books the carriage: the seller under C and D terms, else the buyer; Incoterms 2020 A4/B4)
    asks: (i.asker && roleOf(i.asker)) || (AGENT_ISSUES.includes(i.type) && (s.broker || brokerAwaited(s)) ? "broker"
      : CARRIAGE_TYPES.includes(i.type as never) && sellerCarries(s.incoterm) ? "supplier" : "importer"),
    stage: stageOfRow(s, i), done: `in:${i.type}`, ...(CARRIAGE_TYPES.includes(i.type as never) && !draftBill(s) ? { early: true as const } : {}),
    ...(rowDue(s, i).length ? { due: rowDue(s, i) } : {}) }));
}

/**
 * What a checklist row's sending is expected after, beyond the trade's order: the forwarder's freight invoice with the
 * transport document it bills; the bill drafted in Sila
 * once its shipper approved the draft.
 */
function rowDue(s: Shipment, i: ChecklistItem): string[] {
  if (i.type === "FREIGHT") return ["in:transport"];
  // (a paper bill sent back once its originals were out: corrected against the full set, which comes back first)
  if (i.type === "BL" && originalsToReturn(s)) return ["originals:back"];
  // (issued at the port on the goods' arrival: the master's report on live animals, the temperature record; engine.ts ON_ARRIVAL)
  if (ON_ARRIVAL.includes(i.type) && i.type !== "DO") return ["arrived"];
  // (the delivery order: issued once the goods arrive, against the transport document; procedure.ts submitBlockers)
  // (and, the goods consigned to a bank, once it releases them; URC 522 Art. 10)
  if (i.type === "DO") return ["in:transport", "arrived", "goods:free"];
  // (made from another document: the phytosanitary or veterinary certificate to the import permit's conditions; engine.ts
  // MADE_FROM)
  const from = MADE_FROM[i.type];
  if (from && s.checklist.some((x) => x.type === from)) return [`in:${from}`];
  // (under one multimodal bill, the transit declaration where the goods first enter the EAEU follows them there; ТК ЕАЭС
  // ст. 142–144)
  if (i.type === "ENTRYDECL" && s.multimodal) return ["in:transport", "loaded"];
  // (the importer's contract with its specification for the goods shipped: once the suppliers' invoices state them;
  // engine.ts isActionable)
  if (i.type === "CONTRACT" && i.owner === s.importer && s.checklist.some((x) => x.type === "INV")) return ["in:invoices"];
  if (CARRIAGE_TYPES.includes(i.type as never) && draftBill(s)) return ["bill:approved"];
  return [];
}

/** The file's steps, in the order the step list shows them (process.ts StepKey). */
/** (the broker's papers come just before the declaration they are for; the permits a credit waits for, right after the proforma) */
export const STAGES: StepKey[] = ["order", "proforma", "credit", "advance", "supplier", "asked", "approvals", "shipping", "payment", "arrival", "papers", "declaration"];
export const stagesOf = (s: Shipment): StepKey[] => permitsFirst(s).length ? ["order", "proforma", "approvals", ...STAGES.filter((k) => !["order", "proforma", "approvals"].includes(k))] : STAGES;
const at = (s: Shipment, k: StepKey) => stagesOf(s).indexOf(k);
const byStage = (s: Shipment) => (x: ActNow, y: ActNow) => at(s, x.act.stage) - at(s, y.act.stage);

/** The step a checklist row's sending belongs to. */
function stageOfRow(s: Shipment, i: ChecklistItem): StepKey {
  if (i.type === "MANDATE") return "papers";
  // (the proforma is the credit's step under a credit, the advance's when paid in advance, the deal's own otherwise)
  if (i.type === "LC") return "credit";
  if (i.type === "PROFORMA") return permitsFirst(s).length || (s.payment !== "lc" && s.payment !== "advance") ? "proforma" : s.payment === "lc" ? "credit" : "advance";
  if (i.type === "SETTLE") return "advance";
  if (CARRIAGE_TYPES.includes(i.type as never) || i.type === "FREIGHT") return "shipping";
  if (AGENT_ISSUES.includes(i.type)) return "arrival";
  if (isApproval(i.type) || (i.layer === "goods" && i.owner === s.importer)) return "approvals";
  if (isRequested(i) && i.owner !== s.exporter && !(s.suppliers ?? []).includes(i.owner)) return "asked";
  return "supplier";
}

/** The events that come with time, and the step each comes in: the goods loaded, arrived, an accepted draft falling due
 * (within a week, when paying it becomes the drawee's step; and at maturity). */
export const TIMES: Record<string, StepKey> = { loaded: "shipping", arrived: "arrival", maturing: "payment", matured: "payment" };

/** Whether an event (or one of "a|b") has happened. */
const has = (ev: Set<string>, e: string) => e.split("|").some((x) => ev.has(x));

/** What must happen before an event, by the trade's order for this file (ORDERS that hold for its choices). */
export function before(s: Shipment, events: string[]): string[] {
  const c = choicesOf(s);
  return [...new Set(ORDERS.filter((o) => holds(o, c) && events.some((e) => e.split("|").includes(o.does) || o.does.split("|").some((d) => e === d))).flatMap((o) => o.after))];
}

/** Every act on the file as it stands now. */
export function actsNow(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number): Acts {
  // (a company's view of the file: the acts the server worked out on the whole of it)
  const seen = actsSeenOf(s);
  if (seen) return fromSeen(s, seen);
  const ev = observe(st, s, now), c = choicesOf(s);
  const rows = new Map(s.checklist.map((i) => [`send.${i.key}`, i]));
  const acting = (r: Role) => { const o = orgIn(s, r); return !!o && (!st.orgs[o] || reachableOn(st, o, s)); };
  const plan = ACTS.filter((a) => (!a.when || holds({ id: a.id, step: "", does: a.done, after: [], when: a.when, why: "", rule: "" }, c)) && (!a.onSila || acting(a.onSila)) && (!a.if || a.if(st, s)));
  // (a checklist row for a document one of these acts produces is that act, not a second one: the credit's row is its issue)
  const made = new Set(plan.map((a) => a.doc).filter(Boolean));
  const list: ActNow[] = [...plan, ...docActs(s).filter((a) => !made.has(a.doc))].map((act) => {
    const row = rows.get(act.id);
    const after = [...before(s, row ? rowEvents(s, row) : act.entry ?? act.done.split("|")), ...(act.due ?? [])];
    const on = after.filter((e) => !has(ev, e));
    // (a row is done once its document is in and nothing is asked of it again: one sent back for correction is open)
    const done = row ? !isOpen(row) : has(ev, act.done);
    // (an act taken up before its time waits for nothing else but the time: it is open, and done once the time has come)
    const early = !!act.early && on.length > 0 && on.every((e) => !!TIMES[e] && before(s, [e]).every((x) => has(ev, x)));
    // (a company not on Sila, and not asked by a link either, does nothing in Sila: its act falls to whoever asked for it)
    // (a row is sent by the company it was asked of by link where that isn't its owner, else by its sender)
    // (asked of it by the row's owner, or the importer's broker for the importer: a request to the party that owed it before
    // it passed to another, the seller asked for its documents before it named the line for its bill, is not)
    const askedOf = row ? st.requests.find((r) => r.shipment === s.id && requestOpen(r) && r.keys.includes(row.key) && r.to !== row.owner
      && (r.from === row.owner || (row.owner === s.importer && r.from === s.broker)))?.to : undefined;
    const by = row ? askedOf ?? rowSender(s, row) : act.who?.(st, s) ?? orgIn(s, act.by), off = !!by && !!st.orgs[by] && !reachableOn(st, by, s);
    const asker = act.asks ? orgIn(s, act.asks) : undefined;
    return { act, org: off && asker ? asker : by, row: row?.key, state: done ? "done" as const : on.length && !early ? "waiting" as const : "open" as const, on, ...((off && asker) || act.outside ? { offline: true as const } : {}) };
  }).filter((a) => a.state === "done" || !a.act.exit?.some((e) => has(ev, e)));
  return Object.assign(list, { events: ev });
}

/** The acts a view carries for the file (view.ts actsSeenBy), if it carries them. */
export const actsSeenOf = (s: Pick<Shipment, "actsSeen">) => s.actsSeen;

/** The acts on a file worked out on the whole of it, as a viewer may read them: who does an act left out where `knows`
 * says the viewer may not know it (a company its view doesn't name, a bank's dealings with the parties to the sale). */
export function actsSeenBy(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number, knows: (org: string, act: Act) => boolean): ActsSeen {
  const acts = actsNow(st, s, now);
  return { events: [...acts.events ?? []], acts: acts.map((a) => ({ id: a.act.id, ...(a.row ? { row: a.row } : {}), ...(a.org && knows(a.org, a.act) ? { org: a.org } : {}), state: a.state, on: a.on, ...(a.offline ? { offline: true as const } : {}) })) };
}
/** The steps of a file that are the sale's and its banks' to know: its credit, its advance, its payment. */
export const MONEY_STAGES: StepKey[] = ["credit", "advance", "payment"];

/** The acts a view carries, each with its row of the table. */
function fromSeen(s: Shipment, seen: ActsSeen): Acts {
  const table = new Map([...ACTS, ...docActs(s)].map((a) => [a.id, a]));
  const list: ActNow[] = seen.acts.flatMap((x) => { const act = table.get(x.id); return act ? [{ act, ...(x.org ? { org: x.org } : {}), ...(x.row ? { row: x.row } : {}), state: x.state, on: x.on, ...(x.offline ? { offline: true as const } : {}) }] : []; });
  return Object.assign(list, { events: new Set(seen.events) });
}

/**
 * The acts that produce an event, still to be done: the act whose `done` it is, or, for an event that stands for a set of
 * documents (all the seller's shipping documents, the transport document, a document type), the sending of each of them.
 */
export function producers(s: Shipment, acts: ActNow[], e: string): ActNow[] {
  const pending = acts.filter((a) => a.state !== "done");
  const own = pending.filter((a) => !a.row && a.act.done.split("|").some((d) => e.split("|").includes(d)));
  if (own.length) return own;
  const rows = pending.filter((a) => !!a.row).map((a) => ({ a, i: s.checklist.find((x) => x.key === a.row)! }));
  const transport = (t: string) => CARRIAGE_TYPES.includes(t as never);
  const seller = (i: ChecklistItem) => i.owner === s.exporter && i.type !== "PROFORMA" && !BEFORE_PAYMENT.includes(i.type) && !transport(i.type);
  return rows.filter(({ i }) => e.split("|").some((x) => x === `in:${i.type}` || (x === "in:seller-docs" && seller(i)) || (x === "in:transport" && transport(i.type))
    || (x === "docs:ready" && i.type !== "DO") || (x === "in:approvals" && approvalBefore(i)))).map(({ a }) => a).sort(byStage(s));
}

/** An approval the declaration needs: one due before the goods are released is the release's, after it. */
export const approvalBefore = (i: ChecklistItem) => isApproval(i.type) && i.due !== "before_release";

/** Where a blocker stands in the file's order: an act by its stage, a time by the stage it comes in. */
// (a time ranks after the acts of its step: someone acting comes before the date it waits for)
const rank = (s: Shipment, x: ActNow | { time: string } | undefined) => !x ? 99 : "time" in x ? at(s, TIMES[x.time]) + 0.5 : at(s, x.act.stage);

/**
 * What a waiting act waits on first: of everything it waits for, the open act (or the time) the file reaches first, by
 * whoever does it, followed back through the chain of what has to happen before. Sila's own steps (asking a party for
 * its documents) are followed to what they wait on in turn.
 */
export function waitsOn(s: Shipment, acts: Acts, a: ActNow, seen = new Set<string>()): ActNow | { time: string } | undefined {
  if (a.state === "open") return a;
  const happened = (x: string) => !!acts.events && has(acts.events, x);
  // (an act waiting only for a time, everything before that time done: the act itself, due once the time comes; who
  // waits on it waits for its doer, as for the bill of lading the carrier issues once the goods are loaded)
  if (a.on.length && a.on.every((e) => !!TIMES[e] && before(s, [e]).every(happened))) return a;
  const found: (ActNow | { time: string })[] = [];
  for (const e of a.on) {
    if (seen.has(e)) continue;
    seen.add(e);
    // (a time the trade's order holds back, as the goods loaded only once the deal stands: what it waits on first)
    if (TIMES[e]) {
      const held = before(s, [e]).filter((x) => !seen.has(x) && !happened(x));
      const r = held.length ? waitsOn(s, acts, { ...a, state: "waiting", on: held }, seen) : undefined;
      found.push(r ?? { time: e });
      continue;
    }
    for (const p of producers(s, acts, e)) { const r = waitsOn(s, acts, p, seen); if (r) found.push(r); }
    // (an event no act produces: Sila's own, as asking for the documents; what it waits for, in turn)
    const deeper = before(s, [e]).filter((x) => !seen.has(x) && !happened(x));
    if (deeper.length) { const r = waitsOn(s, acts, { ...a, state: "waiting", on: deeper }, seen); if (r) found.push(r); }
  }
  return found.sort((x, y) => rank(s, x) - rank(s, y))[0];
}

/** The act a waiting act waits on directly: what produces the first thing it lacks (the delivery order, for approving). */
export function nextNeed(s: Shipment, acts: Acts, a: ActNow): ActNow | { time: string } | undefined {
  for (const e of a.on) { if (TIMES[e]) return { time: e }; const p = producers(s, acts, e)[0]; if (p) return p; }
  return undefined;
}

/**
 * A company's lead on the file, from the acts alone: its own open act, the earliest in the file's order; else, of what
 * it has yet to do and what it asked others for, the act or time that comes first in the file's order, and who does it;
 * else nothing left for it. One chain for every party: two parties waiting on the same thing are told the same thing.
 */
export function leadAct(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number, org: string):
  { tone: "do"; act: ActNow } | { tone: "wait"; act: ActNow; on: ActNow | { time: string } | undefined; need: ActNow | { time: string } | undefined } | { tone: "done"; finished: boolean } {
  const acts = actsNow(st, s, now);
  // (a file cancelled: nothing more is asked of anyone on it)
  if (acts.events?.has("cancelled")) return { tone: "done", finished: true };
  const mine = acts.filter((a) => a.org === org && a.state !== "done" && !a.act.optional).sort(byStage(s));
  // (of its open acts, one taken in Sila before one taken outside it: the draft eBL before the booking it runs beside;
  // then by urgency, as a worklist orders its items (Pega's urgency, by SLA): what is asked of it now before a document
  // due later, documents by their due day; the draft eBL to check before the insurance certificate due after loading)
  // (a file opened once the goods had shipped: its proforma is for the record, after what the shipment needs)
  // (a document overdue first, whatever else is open: the importer's permit past its day before recording the bills in;
  // manual run 7, M105)
  const due = (a: ActNow) => { const row = a.row ? s.checklist.find((i) => i.key === a.row) : undefined, at = row ? dueOf(row) : undefined;
    return !row ? "1" : row.type === "PROFORMA" && openedShipped(s) ? "4" : at && Date.parse(at) < now ? `0${at}` : at ? `2${at}` : "3"; };
  // (a fix first: something on the file is wrong, as the goods consigned to a bank that declined them)
  // (then what it can do now before what it may take up ahead of a time, as the booking before the bill issued once
  // the goods are loaded)
  const timed = (a: ActNow) => a.on.some((e) => !!TIMES[e]);
  const open = mine.filter((a) => a.state === "open").sort((x, y) => Number(!x.act.fix) - Number(!y.act.fix) || Number(timed(x)) - Number(timed(y)) || Number(!!x.offline) - Number(!!y.offline) || due(x).localeCompare(due(y)))[0];
  if (open) return { tone: "do", act: open };
  // (what it asked for: by its role, or an exception it asked for itself, which it waits on first)
  const own = (a: ActNow) => !!a.act.askedBy && a.act.askedBy(st, s) === org;
  const timedToo = (a: ActNow) => a.on.some((e) => !!TIMES[e]) && a.on.some((e) => !TIMES[e]);
  const asked = acts.filter((a) => a.state !== "done" && !a.act.optional && a.org !== org && ((!!a.act.asks && orgIn(s, a.act.asks) === org) || own(a)));
  // (a wait whose blocker isn't found ranks as the act itself; of two held by the same act, the one that waits for
  // nothing else comes before one that waits for a time too (an act waiting for a time alone is as it ranks): the declaration approved once the bank releases the
  // documents, before the delivery order collected once the goods have also arrived, where the declaration doesn't wait
  // for it: ТК ЕАЭС ст. 114)
  const waits = [...mine, ...asked].map((a) => ({ a, on: waitsOn(s, acts, a) })).sort((x, y) => Number(own(y.a)) - Number(own(x.a)) || rank(s, x.on ?? x.a) - rank(s, y.on ?? y.a)
    || Number(timedToo(x.a)) - Number(timedToo(y.a)) || byStage(s)(x.a, y.a));
  if (waits.length) return { tone: "wait", act: waits[0].a, on: waits[0].on, need: nextNeed(s, acts, waits[0].a) };
  // (nothing of its own left on the file, nor anything it asked for: its part is done)
  return { tone: "done", finished: !acts.some((a) => a.state !== "done" && (a.org === org || (!!a.act.asks && orgIn(s, a.act.asks) === org))) };
}

/** One step of the file as the step list shows it: its acts, and where it stands (done, now: an act open, upcoming). */
export type StepNow = { key: StepKey; state: "done" | "now" | "upcoming"; acts: ActNow[] };

/**
 * The file's steps, drawn from the acts: every party reads the same list, where the file stands and who acts now; its
 * own lead is the act of the list that is its own, or the one it waits on.
 */
export function stepsNow(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number): StepNow[] {
  // (an act a party may take, never waited on, puts its step under way when it is open, and never holds it)
  const all = actsNow(st, s, now), acts = all.filter((a) => !a.act.optional);
  return stagesOf(s).map((key) => ({ key, acts: acts.filter((a) => a.act.stage === key), may: all.filter((a) => a.act.optional && a.act.stage === key) })).filter((x) => x.acts.length)
    // (a step is under way from its first act open or done until its last is done, as a stage in Pega's case life cycle)
    .map(({ key, acts: xs, may }) => ({ key, acts: xs, state: xs.every((a) => a.state === "done") ? "done" as const
      : [...xs, ...may].some((a) => a.state !== "waiting") ? "now" as const : "upcoming" as const }));
}
