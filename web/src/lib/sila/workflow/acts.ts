import type { MailKind } from "../mail";
import type { Bi } from "../../i18n";
import { PAYMENT_KINDS, throughBanks, type ActsSeen, type ChecklistItem, type DocType, type Payment, type Shipment, type State } from "../types";
import { CARRIAGE_TYPES } from "../catalog";
import { carriageBooker, sellerCarries } from "../incoterms";
import { BEFORE_PAYMENT, eucp, heldForAdvance, heldForCredit, heldForProforma, shortAsked, unpaidAdvice, unpaidCalls, unpaidInstruction } from "../bank";
import { brokerAwaited, clearanceOf, clearanceParty, dealBehind } from "../stage";
import { byDue, carriageRow, isApproval, type StepKey } from "../process";
import { AGENT_ISSUES, declaredFromRow, declStage, dueOf, rowSender, fromFiling, gateOf, isActionable, isOpen, MADE_FROM, ON_ARRIVAL, withinUnion } from "../engine";
import { isRequested, requestOpen } from "../rows";
import { importerSide, releasePlan, runsForClient } from "../view";
import { atCustoms, bankJoined, bankSettlesOutside } from "../policy";
import { CUSTOMS, isGov } from "../gov";
import { choicesOf, holds, ORDERS } from "./flows";
import { eblToAmend, observe, paperToBank } from "./trace";
import { declarationGaps } from "../filing";
import { guaranteeOf, guaranteeBank, billAmendAsked, billIssuerOnFile, billShipper, draftBill, eblDocsOf, eblHolderOf, eblInSila, eblPasser, eblLive, eblOnFile, originalsBackFrom, originalsToReturn, surrenderAsk } from "../bills";
import { billRow } from "../catalog";
import { originalsOwed } from "../originals";
import { collectingOf, amendmentOf, bankHoldOf, collectionDeclinedBy, creditCancelOf, financingOf, holdingBank, holdReleased, presentedOn, replacementOf, waives } from "../money";
import { amendmentAsked, fromQuestion, sentBack } from "../rows";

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
  /** A step inside other companies' own dealings (the broker's draft of the declaration it then signs, the carrier and the
   * shipper on a draft bill, the seller's instruction to its bank, Sila's check of a company): its being done is told only
   * to whoever waits on it, and the importer hears of what comes of it, not of the step. */
  inner?: true;
  /** One Sila takes for its doer with the document that completes it (the documents presented with the seller's last
   * one): its doer is told it is done, in its own words. */
  receipt?: true;
  /** Its notices go from this row (act-words.ts actNotices): the commands' own notices of it carry the act (actions.ts
   * notify `act`) and are held back on the act table's switch. The acts move here one family at a time, each with its tests. */
  fromRow?: true;
  /** Its opening, or its naming to another company, tells no one from the table: the release mark (its doer told of the
   * approval that opens it, and it opens again with the goods' arrival); the approval (the broker hears the file is ready
   * with the documents that made it so, tellBrokerIfReady); the filing (the broker's next step once it approved); the originals' sending (the seller
   * holds the full set from the bill's issue, and its page says to send it); the eBL's hand-over and surrender (its
   * holder told the eBL was issued to it, or handed to it); the eBL's issue (its issuer told the draft was approved); the advance's payment (the importer told the
   * order was accepted); the broker's appointment (the importer told the brokerage was named, declined, or registered)
   * and the brokerage's registration (its invitation is an e-mail of its own); the steps around the carriage and the
   * clearance whose doer reads them on its page (the line named, the verifications, the carriage booked, the delivery
   * order collected, the declaration prepared). A
   * brokerage newly asked hears of the shipment from its own acts (broker.accept, broker.join). */
  quietOpen?: true;
  /** Told by its command's own words as it opens: the company it opens for has its one notice of the change from the
   * command (a document come in to send on, a request, a correction), which the act's opening holds for it, saying nothing
   * itself (workflow/act-words.ts actNotices). */
  openByCommand?: true;
  /** The e-mail its opening sends its doer (mail.ts: what it asks, and the button), where it isn't news ("update"): the order
   * to accept, the declaration to prepare or approve, the documents presented to a bank. A document asked is "documents_asked",
   * one sent back "correction". */
  mail?: MailKind;
  /** Who asks for it, where the trade has someone ask (the consignee's side asks the carrier's agent for the delivery order). */
  asks?: Role;
  /** Its doer's alone, off Sila too: never taken over by whoever asked for it (a brokerage registers itself). */
  stays?: true;
  /** While its asker waits on it, where that is narrower than the act's own life (the broker on the documents sent on to it). */
  asksWhile?: (st: Pick<State, "docs" | "orgs"> & { mandates?: State["mandates"] }, s: Shipment) => boolean;
  /** The company that asked for an exception act, there only once asked (the eBL's holder asking the line for paper
   * originals): what it asked for is what it waits on first, ahead of the file's routine course. */
  askedBy?: (st: Pick<State, "docs" | "bankSets">, s: Shipment) => string | undefined;
  doc?: DocType;
  stage: StepKey;
  /** Its step where that depends on the file: sending a bank the link is the credit's step under a credit, the deal's
   * first under a collection (manual run 11: under a credit it made a step of the proforma that wasn't there). */
  stageOn?: (s: Shipment) => StepKey;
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
  /** The acts of its party it leads once it is open, whatever order they would otherwise come in: marking the release
   * customs gave, after which the file's work ends, before settling with a bank in its own system (the owner,
   * 21 December 2026, RA-165); nothing else of that party's moves behind it. */
  before?: string[];
  /** One that corrects what went wrong (a refusal): its doer is told to fix it, not merely to do it. */
  fix?: true;
  /** One a party may take and is never waited on for (CMMN's discretionary item): the broker's working draft. */
  optional?: true;
  /** a mark for its own side alone: the others' step list never shows it */
  ownOnly?: true;
  /** One taken up before the time it waits for: the transport document is booked and drafted before the goods are on board. */
  early?: true;
  /** One done outside Sila and shown by what it brings into the file (the delivery order collected at the agent's counter). */
  outside?: true;
  /** Its words say when it is done (the release marked once customs releases the goods): no time is added to them. */
  saysWhen?: true;
  /** One done outside Sila and recorded here by a party to it: those it concerns are told of it as of any act done (the
   * original bill handed to the agent for the shipping guarantee). */
  recorded?: true;
  /** One there only while this role's company acts on Sila (with an agent not on Sila, the one collecting the delivery order
   * adds it to the file itself: that is the sending of the document, not a second act). */
  onSila?: Role;
  /** The events whose order it is entered by, where not those of its own done event (CMMN's entry criterion): booking the
   * carriage is open once the goods may be loaded, though it is done by their loading. */
  entry?: string[];
  /** A condition on the file it is on beyond its choices (CMMN's if-part): the originals on paper to the bank. */
  if?: (st: Pick<State, "docs"> & Partial<Pick<State, "orgs" | "mandates" | "bankSets" | "requests">>, s: Shipment) => boolean;
};

const b = (en: string, ru?: string): Bi => ({ en, ...(ru ? { ru } : {}) });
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
/**
 * A bank not on Sila that the importer is to send the link to this file, where it has one to send: the collecting bank
 * before it takes the collection on (URC 522 Art. 1(c)), or a bank asked for a document it sends there (the credit).
 */
export const bankToLink = (st: Partial<Pick<State, "requests" | "orgs" | "bankSets" | "docs">>, s: Shipment) => {
  if (!st.orgs || !st.requests) return undefined;
  const on = { orgs: st.orgs, requests: st.requests, bankSets: st.bankSets, docs: st.docs };
  const linked = (bank: string) => !bankJoined(on, s, bank) && st.requests!.some((r) => r.shipment === s.id && r.to === bank && requestOpen(r) && !!r.token);
  // (once the seller's documents are in, settling with the bank leads, the link beside it: bank.settle)
  if (!s.checklist.some((i) => i.owner === s.exporter && isOpen(i))) return undefined;
  if (s.payment === "cad" && s.bank && !collectingOf(s) && linked(s.bank)) return s.bank;
  return s.checklist.find((i) => st.orgs?.[i.owner]?.kind === "bank" && isOpen(i) && linked(i.owner))?.owner;
};
/** A credit's documents back with the seller: the latest set at the importer's bank, returned. */
const creditReturned = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => s.payment === "lc" && !!s.bank
  && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && (x.acts ?? []).at(-1)?.kind === "returned");
/** The seller's collection instruction already says what the bank does with them unpaid (return them, protested or not),
 * and it hasn't instructed otherwise: there is nothing for it to instruct. */
const standingReturn = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => { const x = collectionSet(st, s); const k = x && !unpaidInstruction(x) ? unpaidCalls(s, x) : undefined; return k === "return" || k === "protest"; };

/** The collecting bank advised documents missing or other than listed on the set it holds (URC 522 Art. 12(a)). */
const shortAdvised = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && shortAsked(x));

/**
 * The acts other than sending a document of the checklist (those are rows of the file's own checklist: `docActs`).
 * Names as the trade and its rules name them: UCP 600, URC 522, Incoterms 2020, the carriers' and the EAEU Customs Code's own.
 */
export const ACTS: Act[] = [
  { id: "order.accept", tells: ["broker"], name: b("Accept the purchase order", "Принять заказ на покупку"), source: "TRADE-FLOWS S2–S3", by: "supplier", asks: "importer", fromRow: true, mail: "order",
    // (a file drawn under an earlier credit is still an order its supplier accepts: policy.ts canAcceptOrder)
    stage: "order", done: "order:accepted", when: { late: false } },
  // (exceptions the importer's side asks for, each an act only once asked: the credit amended, the credit cancelled with
  // its beneficiary's agreement; UCP 600 Art. 10)
  { id: "credit.amend", fromRow: true, openByCommand: true, source: "UCP 600 Art. 10(a); SWIFT MT707",
    // (asked by the applicant itself: what it waits on first, before what Sila's checks sent back)
    by: "bank", asks: "importer", askedBy: (_st, s) => s.importer, stage: "credit", doc: "LC", done: "amend:issued", due: ["amend:asked"], when: { payment: ["lc"] }, if: (st, s) => amendmentCycle(st, s) },
  { id: "amendment.answer", fromRow: true, quietOpen: true, source: "UCP 600 Art. 10(c), (f)",
    by: "supplier", asks: "bank", stage: "credit", done: "amend:answered", due: ["amend:issued"], when: { payment: ["lc"] }, if: (st, s) => amendmentCycle(st, s) },
  { id: "cancel.send", fromRow: true, quietOpen: true, source: "UCP 600 Art. 10(a); SWIFT MT707 (cancellation)",
    by: "bank", asks: "importer", stage: "credit", done: "cancel:sent", due: ["cancel:asked"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  { id: "cancel.answer", fromRow: true, quietOpen: true, source: "UCP 600 Art. 10(a) (the beneficiary's agreement)",
    by: "supplier", asks: "bank", stage: "credit", done: "cancel:answered", due: ["cancel:sent"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  { id: "cancel.record", fromRow: true, quietOpen: true, source: "UCP 600 Art. 10(a)",
    by: "bank", asks: "importer", stage: "credit", done: "cancel:recorded", due: ["cancel:answered"], when: { payment: ["lc"] }, if: (_st, s) => !!creditCancelOf(s) },
  // (the customs representative's appointment: the importer's to sign, with the representative it chooses or the one
  // the party it left the clearance to names; the representative answers it, and takes the shipment. ТК ЕАЭС ст. 401 п. 2
  // (the customs representative acts under its contract with the declarant); TRADE-FLOWS S1-S2)
  { id: "broker.name", name: b("Name the customs broker", "Указать таможенного представителя"), source: "ТК ЕАЭС ст. 401 п. 2 (the contract with the customs representative); TRADE-FLOWS S1 (clearance left to another party)",
    by: "arranger", asks: "importer", stage: "papers", done: "broker:named", fromRow: true, if: (_st, s) => !!clearanceOf(s) },
  { id: "broker.join", name: b("Register on Sila", "Зарегистрироваться в Sila"), source: "TRADE-FLOWS S1 (a brokerage invited by e-mail)",
    // (only the brokerage itself registers: the importer waits on it, never takes it over; D626)
    // (the importer invited it: what it asked for itself, waited on first)
    by: "broker", who: (_st, s) => brokerAwaited(s), stays: true, asks: "importer", askedBy: (_st, s) => s.importer, stage: "papers", done: "broker:joined", fromRow: true, quietOpen: true, if: (_st, s) => !!brokerAwaited(s) && !s.broker },
  { id: "broker.appoint", name: b("Appoint the customs broker", "Назначить таможенного представителя"), source: "ТК ЕАЭС ст. 401 п. 2 (the declarant's contract with its customs representative); TRADE-FLOWS S1",
    by: "importer", doc: "MANDATE", stage: "papers", done: "broker:asked|broker:in", due: ["broker:named", "broker:joined"], fromRow: true, quietOpen: true, if: (_st, s) => s.checklist.some((i) => i.type === "MANDATE") },
  { id: "broker.accept", name: b("Accept or decline the shipment", "Принять поставку или отказаться от нее"), source: "ТК ЕАЭС ст. 401 п. 2, 405; TRADE-FLOWS S2",
    // (only the brokerage answers for itself: the importer waits on it, never takes it over)
    by: "awaited", stays: true, asks: "importer", stage: "papers", done: "broker:in", due: ["broker:asked"], fromRow: true },
  { id: "credit.apply", fromRow: true, openByCommand: true, name: b("Apply for the letter of credit", "Подать заявление на открытие аккредитива"), source: "UCP 600 Art. 2 (applicant); TRADE-FLOWS P4.2",
    by: "importer", stage: "credit", done: "credit:asked|credit:in", entry: ["credit:asked"], when: { payment: ["lc"], drawn: false } },
  { id: "credit.issue", fromRow: true, openByCommand: true, name: b("Issue the letter of credit", "Открыть аккредитив"), source: "UCP 600 Art. 2, 7 (issuing bank); TRADE-FLOWS P4.4",
    by: "bank", asks: "importer", doc: "LC", stage: "credit", done: "credit:in", when: { payment: ["lc"], drawn: false } },
  // (done once the seller confirms the money too: it may say so before the buyer does; matrix run, sheep, 17 December)
  // (and once the goods have shipped, their transport document in: the advance is past, never the importer's first thing
  // to do on a file whose goods are on their way; audit 3, US-03)
  { id: "advance.pay", name: b("Pay the advance against the proforma invoice", "Оплатить аванс по проформе-инвойсу"), source: "TRADE-FLOWS P1.1",
    by: "importer", asks: "supplier", stage: "advance", doc: "SETTLE", done: "advance:said|in:SETTLE|advance:received|in:transport", entry: ["advance:said", "in:SETTLE"], when: { payment: ["advance"], late: false }, fromRow: true, quietOpen: true },
  { id: "advance.confirm", name: b("Confirm the payment reached your account", "Подтвердить поступление платежа на счет"), source: "TRADE-FLOWS P1.2–P1.3", fromRow: true, mail: "paid",
    by: "supplier", asks: "importer", stage: "advance", done: "advance:received", when: { payment: ["advance"], late: false } },
  { id: "collection.bank", fromRow: true, openByCommand: true, tells: ["supplier", "bank"], name: b("Name your bank for the collection", "Указать свой банк по инкассо"), source: "URC 522 Art. 3 (collecting bank)",
    by: "importer", stage: "proforma", done: "bank:named", when: { payment: ["cad"] } },
  // (a bank not on Sila hears of the file from the importer, who sends it the link: the collecting bank takes the
  // collection on there, a bank asked for a document sends it there; until then it knows nothing of the file)
  { id: "bank.link", fromRow: true, openByCommand: true, name: b("Send the bank the link to this file", "Направить банку ссылку на это досье"), source: "URC 522 Art. 1(c) (the collecting bank's agreement); a bank not on Sila reached as the importer reaches it",
    by: "importer", stage: "proforma", stageOn: (s) => (s.payment === "lc" ? "credit" : "proforma"), done: "bank:linked", entry: [], when: { payment: BANKS }, if: (st, s) => !!bankToLink(st, s) },
  // (the bank asked for financing with it decides that first: the owner, 3 November, financing at opening)
  { id: "collection.take", fromRow: true, quietOpen: true, name: b("Take on the collection", "Принять инкассо"), source: "URC 522 Art. 1(c), 3",
    by: "bank", asks: "supplier", stage: "proforma", done: "bank:taken", due: ["financing:decided"], when: { payment: ["cad"] } },
  { id: "collection.instruct", fromRow: true, openByCommand: true, name: b("Give the collection instruction", "Дать инкассовое поручение"), source: "URC 522 Art. 4",
    by: "supplier", stage: "payment", done: "terms:given", due: ["bank:named"], when: { payment: ["cad"] }, inner: true },
  { id: "set.present", fromRow: true, quietOpen: true, name: b("Present the documents to the bank", "Представить документы в банк"), source: "UCP 600 Art. 2 (presentation); URC 522 Art. 2",
    by: "supplier", receipt: true, stage: "payment", done: "set:sent", when: { payment: BANKS } },
  { id: "set.originals", fromRow: true, quietOpen: true, name: b("Send the originals to the bank", "Направить оригиналы в банк"), source: "UCP 600 Art. 14(b); URC 522 Art. 6 (the bank examines or presents the originals it holds)",
    by: "supplier", asks: "bank", stage: "payment", done: "set:originals|bank:received", due: ["set:sent"], when: { payment: BANKS }, if: (st, s) => paperToBank(st, s) },
  { id: "set.receive", fromRow: true, quietOpen: true, tells: ["supplier"], name: b("Record the originals received", "Отметить получение оригиналов"), source: "UCP 600 Art. 14(b); URC 522 Art. 6",
    by: "bank", stage: "payment", done: "bank:received|bank:paper|originals:held", due: ["set:originals"], when: { payment: BANKS }, if: (st, s) => paperToBank(st, s) },
  { id: "credit.examine", fromRow: true, quietOpen: true, name: b("Examine the documents presented", "Проверить представленные документы"), source: "UCP 600 Art. 14",
    by: "bank", asks: "supplier", stage: "payment", done: "bank:complying", due: ["originals:held"], exit: ["refusal:returning", "refusal:instructions", "refusal:held", "credit:returned"], when: { payment: ["lc"] } },
  // (refused and held for the applicant's waiver, or the presenter's word: the applicant may waive the discrepancies, and
  // the bank decides on it, taking the documents up or returning them; UCP 600 Art. 16(b), (c)(iii)(a)-(b))
  { id: "waiver.answer", fromRow: true, quietOpen: true, name: b("Answer the bank's refusal", "Ответить на отказ банка"), source: "UCP 600 Art. 16(b), (c)(iii)(a)-(b)",
    by: "importer", asks: "bank", stage: "payment", done: "waiver:answered", entry: [], due: ["refusal:held"], fix: true, exit: ["bank:complying", "credit:returned", "set:again"], when: { payment: ["lc"] },
    if: (st, s) => creditHeld(st, s) },
  { id: "credit.decide", fromRow: true, quietOpen: true, name: b("Decide on the refused documents", "Принять решение по отклоненным документам"), source: "UCP 600 Art. 16(b), (c)(iii)",
    by: "bank", asks: "importer", stage: "payment", done: "bank:complying|credit:returned", entry: [], due: ["waiver:answered"], exit: ["set:again"], when: { payment: ["lc"] },
    if: (st, s) => creditHeld(st, s) },
  // (refused with notice that it returns them, or that it acts on the presenter's earlier instructions: it does so;
  // UCP 600 Art. 16(c)(iii)(b), (c))
  { id: "credit.return", fromRow: true, name: b("Return the refused documents", "Вернуть отклоненные документы"), source: "UCP 600 Art. 16(c)(iii)(b), (c)",
    by: "bank", asks: "supplier", stage: "payment", done: "refusal:acted", entry: [], due: ["refusal:returning|refusal:instructions"], when: { payment: ["lc"] },
    if: (st, s) => creditRefused(st, s) },
  // (returned: the seller corrects what was refused and presents them again while the credit allows; UCP 600 Art. 16, 14(c))
  { id: "set.again", fromRow: true, openByCommand: true, name: b("Correct the refused documents and present them again", "Исправить отклоненные документы и представить их повторно"), source: "UCP 600 Art. 14(c), 16(c)(iii)(b)",
    by: "supplier", asks: "bank", stage: "payment", done: "set:again", entry: [], due: ["ebl:amended"], fix: true, exit: ["bank:complying"], when: { payment: ["lc"] },
    // (held, and not waived: the seller may cure them meanwhile, presenting corrected ones; UCP 600 Art. 16(c)(iii)(a)-(b))
    if: (st, s) => creditReturned(st, s) || (creditHeld(st, s) && !waivedLive(st, s)) },
  { id: "credit.advise", fromRow: true, openByCommand: true, name: b("Advise the applicant of the documents and the amount", "Известить приказодателя о документах и сумме"), source: "UCP 600 Art. 7(c), 13; the bank's credit application (reimbursement by the applicant)",
    // (the bank that released the documents without its request, the applicant having settled with it already: past)
    by: "bank", asks: "importer", stage: "payment", done: "bank:advised|bank:released|importer:honoured", entry: ["bank:advised"], due: ["bank:complying"], exit: ["credit:returned"], when: { payment: ["lc"] } },
  { id: "collection.present", fromRow: true, quietOpen: true, tells: ["supplier"], name: b("Present the documents to the drawee", "Представить документы плательщику"), source: "URC 522 Art. 5",
    // (presenting a collection is sending the drawee the bank's request: done once the request is in, or the drawee
    // answered the documents put to it; URC 522 Art. 5)
    by: "bank", stage: "payment", done: "bank:advised|importer:honoured|importer:refused|draft:refused", entry: ["bank:advised"], due: ["originals:held"], when: { payment: ["cad"] } },
  // (the collecting bank advised documents missing or other than listed: the seller sends them, the bank records them
  // received; it presents the documents as received meanwhile; URC 522 Art. 12(a))
  { id: "short.send", fromRow: true, quietOpen: true, name: b("Send the bank what it lacks", "Направить банку недостающие документы"), source: "URC 522 Art. 12(a)",
    by: "supplier", asks: "bank", stage: "payment", done: "short:sent", entry: [], due: ["short:advised"], fix: true, exit: ["bank:released", "bank:accepted", "bank:returned", "bank:delivered"], when: { payment: ["cad"] }, if: (st, s) => shortAdvised(st, s) },
  { id: "short.receive", fromRow: true, quietOpen: true, tells: ["supplier"], name: b("Record the missing documents received", "Отметить получение недостающих документов"), source: "URC 522 Art. 12(a)",
    by: "bank", stage: "payment", done: "short:in", entry: [], due: ["short:sent"], when: { payment: ["cad"] }, if: (st, s) => shortAdvised(st, s) },
  // (the importer's bank not working on Sila holds the documents: settled with in its own system, its release recorded
  // here under the bank's reference; complement the incumbent's system: policy.ts canRecordBankRelease)
  { id: "bank.settle", fromRow: true, openByCommand: true, name: b("Collect the originals at the bank", "Получить оригиналы в банке"), source: "UCP 600 Art. 7, 14; URC 522 Art. 10–11 (in the bank's own system)",
    by: "importer", stage: "payment", done: "bank:released|bank:accepted|importer:honoured", entry: [], when: { payment: BANKS },
    // (once the seller's own documents are all in: the bank releases what was presented to it, nothing still owed)
    if: (st, s) => !!st.orgs && !s.checklist.some((i) => i.owner === s.exporter && isOpen(i)) && bankSettlesOutside({ docs: st.docs, orgs: st.orgs, bankSets: st.bankSets }, s) },
  { id: "importer.honour", fromRow: true, openByCommand: true, name: b("Pay or accept against the documents", "Оплатить или акцептовать документы"), source: "UCP 600 Art. 7, 16; URC 522 Art. 10–11",
    by: "importer", asks: "bank", stage: "payment", done: "importer:honoured", due: ["bank:advised"], exit: ["importer:refused", "bank:returned", "bank:delivered"], when: { payment: BANKS } },
  // (the importer's financing from its bank, asked with the file or later: the bank decides it under its own reference,
  // and releases the documents against the importer's trust receipt)
  { id: "financing.answer", fromRow: true, quietOpen: true, name: b("Decide the financing asked", "Принять решение по запрошенному финансированию"), source: "The bank's credit decision (its import loan, post-financing)",
    by: "bank", asks: "importer", stage: "payment", done: "financing:answered", due: ["financing:asked"], when: { payment: BANKS }, if: (_st, s) => !!financingOf(s) },
  // (the importer that holds the documents to send itself: each goes on to the parties that use it, its broker first;
  // there while any waits for it: view.ts releasePlan)
  { id: "documents.sendOn", fromRow: true, openByCommand: true, name: b("Send the documents on", "Передать документы дальше"), source: "The importer's choice to send its documents on itself (view.ts toRelease)",
    // (the broker waits on it while documents in are held from it (its view marks them), or go on to others than customs
    // or an agency: those alone are no wait of its)
    by: "importer", asks: "broker", asksWhile: (st, s) => { const to = releasePlan({ docs: st.docs, orgs: st.orgs, mandates: st.mandates ?? [] }, s)?.to;
      return s.checklist.some((i) => i.held && i.state !== "needs_correction") || !to?.length || to.some((o) => !isGov(st, o)); },
    stage: "papers", stageOn: (s) => (withinUnion(s) ? "taxes" : "papers"), done: "docs:sent-on", entry: [], if: (st, s) => !!st.orgs && !!releasePlan({ docs: st.docs, orgs: st.orgs, mandates: st.mandates ?? [] }, s)?.plan.length
      // (none on a file its broker runs for a client off Sila: what comes in is with the broker, which shares it with
      // customs itself; view.ts runsForClient)
      && !runsForClient({ orgs: st.orgs, mandates: st.mandates ?? [] }, s) },
  { id: "documents.release", fromRow: true, quietOpen: true, name: b("Release the documents", "Выдать документы"), source: "UCP 600 Art. 16; URC 522 Art. 7",
    by: "bank", asks: "importer", tells: ["supplier"], stage: "payment", done: "bank:released|bank:accepted", due: ["financing:clear"], exit: ["importer:refused", "bank:returned", "bank:delivered"], when: { payment: BANKS }, if: (st, s) => !eblOnFile(st, s) && !eblInSila(s) },
  // (refused: the documents unpaid, the draft not accepted, or the accepted draft unpaid at maturity, the bank records it
  // and the seller is told; it holds them for the seller's instruction, or acts on the one its collection instruction gave,
  // and without one in 60 days may return them; the collection over with the documents elsewhere, the sale is off and its
  // importer closes the file: URC 522 Art. 26(c))
  { id: "collection.unpaid", fromRow: true, quietOpen: true, name: b("Record the documents unpaid", "Отметить неоплату документов"), source: "URC 522 Art. 26(c)(ii) (advice of non-payment or non-acceptance)",
    by: "bank", asks: "supplier", stage: "payment", done: "unpaid:advised", entry: [], due: ["importer:refused|draft:refused"], exit: ["unpaid:paid"], when: { payment: ["cad"] }, if: (st, s) => unpaidOn(st, s) },
  { id: "unpaid.instruct", fromRow: true, quietOpen: true, name: b("Instruct the bank on the unpaid documents", "Дать банку указания по неоплаченным документам"), source: "URC 522 Art. 26(c)(iii)",
    by: "supplier", asks: "bank", stage: "payment", done: "unpaid:instructed|unpaid:held|unpaid:acted", entry: [], due: ["unpaid:advised"], exit: ["bank:returned", "bank:delivered", "unpaid:paid"], when: { payment: ["cad"] },
    if: (st, s) => unpaidOn(st, s) && !standingReturn(st, s) },
  { id: "unpaid.act", fromRow: true, quietOpen: true, name: b("Act on the seller's instructions", "Исполнить указания продавца"), source: "URC 522 Art. 26(c)(iii)",
    // (the seller's to have done: its instruction, or the one its collection instruction gave; it waits on the bank)
    by: "bank", asks: "supplier", stage: "payment", done: "unpaid:acted", entry: [], due: ["unpaid:to-act|unpaid:instructed"], exit: ["unpaid:paid"], when: { payment: ["cad"] }, if: (st, s) => unpaidOn(st, s) },
  // (the goods consigned to the bank, the documents back with the seller: the seller says where they go, the bank
  // releases them there; URC 522 Art. 10, owner, 13 November)
  // (the goods consigned to a bank that hasn't agreed to them: it declined the collection, or isn't collecting it; the
  // seller has the carrier name another consignee, URC 522 Art. 10(a). Outside Sila: the carrier amends its bill)
  { id: "consignee.change", fromRow: true, openByCommand: true, name: b("Have the carrier name another consignee", "Попросить перевозчика указать другого грузополучателя"), source: "URC 522 Art. 10(a)",
    by: "supplier", stage: "shipping", done: "goods:free", entry: [], fix: true, outside: true, when: { payment: ["cad"] }, if: (_st, s) => !!strayHold(s) },
  { id: "goods.instruct", fromRow: true, quietOpen: true, name: b("Instruct the bank on the goods consigned to it", "Дать банку указания по товарам, отгруженным в его адрес"), source: "URC 522 Art. 10",
    by: "supplier", asks: "bank", stage: "payment", done: "goods:instructed|goods:free", entry: [], due: ["goods:kept"], when: { payment: ["cad"] }, if: (st, s) => !!bankHoldOf(s) && overOn(st, s) },
  { id: "ebl.issuePaper", fromRow: true, openByCommand: true, name: b("Issue paper originals in place of the eBL", "Выдать бумажные оригиналы вместо электронного коносамента"), source: "DCSA eBL 3.0 (switch to paper); Sila's eBL rulebook",
    by: "line", who: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => x?.why === "paper")?.to, askedBy: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => x?.why === "paper")?.by,
    stage: "shipping", done: "ebl:paper|ebl:none", entry: [], due: ["ebl:paper-asked"],
    if: (st, s) => eblDocsOf(st, s).some((d) => surrenderAsk(d)?.why === "paper") },
  // (a paper bill sent back for correction once its originals were out: whoever holds the full set sends it back to the
  // issuer, which issues the corrected bill against it; the carrier's practice, Hague-Visby Art. III(3))
  { id: "originals.return", fromRow: true, openByCommand: true, name: b("Send the original bills of lading back for the corrected bill", "Вернуть оригиналы коносамента для исправленного коносамента"), source: "Hague-Visby Art. III(3); the carrier's practice: a corrected bill against the full set returned",
    by: "importer", who: (_st, s) => originalsBackFrom(s), stage: "shipping", done: "originals:back", entry: [], if: (_st, s) => !!originalsToReturn(s) },
  { id: "file.close", fromRow: true, openByCommand: true, name: b("Cancel the shipment", "Отменить поставку"), source: "URC 522 Art. 26 (the collection ended unpaid); the sale off between its parties",
    by: "importer", stage: "payment", done: "cancelled", entry: [], due: ["collection:ended", "ebl:none"], when: { payment: ["cad"] }, if: (st, s) => overOn(st, s) },
  // (the collection over with an eBL still live: its holder ends it, the seller with its documents back, or the bank that
  // released them to a party not on Sila, asking the line for paper originals in its place; policy.ts eblLive)
  { id: "ebl.toPaper", fromRow: true, openByCommand: true, name: b("Ask the line for paper originals in place of the eBL", "Попросить линию выдать бумажные оригиналы вместо электронного коносамента"), source: "DCSA eBL 3.0 (switch to paper); Sila's eBL rulebook",
    by: "supplier", who: (st, s) => eblHolderOf(eblLive(st, s)), stage: "payment", done: "ebl:none", entry: [], due: ["collection:over"], when: { payment: ["cad"] }, if: (st, s) => overOn(st, s) && !!eblLive(st, s) },
  { id: "draft.pay", fromRow: true, openByCommand: true, name: b("Pay the accepted draft at maturity", "Оплатить акцептованную тратту в срок"), source: "URC 522 Art. 6, 11",
    by: "importer", asks: "bank", stage: "payment", done: "draft:paid|bank:paid", due: ["bank:accepted", "maturing"], exit: ["draft:refused", "bank:returned"], when: { payment: ["cad"], collection: ["da"] } },
  { id: "draft.record", fromRow: true, quietOpen: true, tells: ["supplier"], name: b("Record the draft's payment", "Отметить оплату тратты"), source: "URC 522 Art. 16",
    by: "bank", stage: "payment", done: "bank:paid", due: ["matured"], exit: ["draft:refused", "draft:held", "bank:returned"], when: { payment: ["cad"], collection: ["da"] } },
  { id: "proceeds.remit", fromRow: true, quietOpen: true, name: b("Remit the proceeds", "Перевести выручку"), source: "URC 522 Art. 16",
    by: "bank", asks: "supplier", stage: "payment", done: "bank:remitted", exit: ["bank:returned", "delivered:free"], when: { payment: ["cad"] } },
  // (the originals that go to the importer direct, by courier or with the truck: the bills, and the certificates on paper)
  // the goods taken against the importer's bank's shipping guarantee: once the bank releases the original bills, one is
  // handed to the carrier's agent, which gives the guarantee back; the importer returns it to its bank, which cancels it
  // there and its liability under it ends (bills.ts guaranteeStage; policy.ts canReturnGuarantee, canCancelGuarantee)
  { id: "guarantee.handIn", tells: ["bank"], name: b("Hand an original bill of lading to the agent for the guarantee", "Передать агенту оригинал коносамента взамен гарантии"), source: "The carriers' practice: a shipping guarantee (letter of indemnity) stands until an original bill is handed in",
    by: "importer", asks: "agent", stage: "arrival", done: "guarantee:handedIn", entry: [], due: ["guarantee:free"], outside: true, recorded: true, fromRow: true, if: (_st, s) => !!guaranteeOf(s) },
  { id: "guarantee.toBank", fromRow: true, quietOpen: true, name: b("Return the shipping guarantee to the bank", "Вернуть гарантию на выдачу груза в банк"), source: "The banks' practice: the guarantee returned to its issuer, cancelled",
    by: "importer", stage: "arrival", done: "guarantee:returned", entry: [], due: ["guarantee:handedIn"], outside: true, if: (_st, s) => !!guaranteeOf(s) },
  { id: "guarantee.cancel", fromRow: true, quietOpen: true, name: b("Record the shipping guarantee cancelled", "Отметить аннулирование гарантии на выдачу груза"), source: "The banks' practice: its liability under the guarantee ends once it is back",
    by: "bank", who: (_st, s) => guaranteeBank(s), stage: "arrival", done: "guarantee:cancelled", entry: [], due: ["guarantee:returned"],
    if: (st, s) => !!guaranteeOf(s) && !!guaranteeBank(s) && !!st.orgs && bankJoined({ orgs: st.orgs, requests: st.requests ?? [], bankSets: st.bankSets, docs: st.docs }, s, guaranteeBank(s)!) },
  { id: "originals.send", source: "Hague-Visby Art. III(3); TRADE-FLOWS P1.4; originals.ts originalsOwed",
    // (no longer awaited once customs released the goods: what they were for is past)
    by: "supplier", who: (st, s) => originalsOwed(st, s)?.from, asks: "importer", tells: ["broker"], stage: "shipping", done: "originals:sent|bill:in", exit: ["goods:released"], fromRow: true, quietOpen: true,
    // (under an eUCP credit the presentation is electronic: no courier step for the seller, the paper going to the importer
    // direct; owner, 5 Nov)
    if: (st, s) => originalsOwed(st, s)?.how !== undefined && originalsOwed(st, s)?.how !== "bank" && !(s.payment === "lc" && eucp(st, s)) },
  { id: "originals.receive", source: "TRADE-FLOWS P1.4–P1.5 (handed in for the delivery order)",
    by: "importer", tells: ["broker"], stage: "shipping", done: "bill:in", due: ["originals:sent"], exit: ["goods:released"], fromRow: true, if: (st, s) => !!originalsOwed(st, s)?.bills && originalsOwed(st, s)?.how !== "bank" && !throughBanks(s) },
  { id: "carriage.book", fromRow: true, source: "Incoterms 2020 B4 (the buyer contracts the carriage under E and F terms); TRADE-FLOWS S5",
    // (booked once the goods may be loaded: the deal struck, and under a credit or an advance the credit in or the money
    // received; the owner's runs: the forwarder waits for the proforma, then the payment or the credit)
    by: "booking", stage: "shipping", done: "loaded|in:transport", entry: ["loaded"], when: { books: ["buyer"] }, outside: true },
  // (an eBL the seller's carriage brings: the seller names the line that issues it in Sila)
  { id: "line.name", fromRow: true, quietOpen: true, source: "Incoterms 2020 A4 (the seller contracts for carriage); DCSA eBL 3.0 (the carrier issues)",
    by: "supplier", asks: "importer", stage: "shipping", done: "bill:issuer", entry: ["asked:seller-docs"], if: (st, s) => issuingInSila(st, s) && (billRow(s)?.owner === s.exporter || (!!s.line && billRow(s)?.owner === s.line)) },
  // (an eBL is issued only between companies Sila has verified: the issuer before it drafts, the shipper before the issue;
  // the company gives its papers, Sila's reviewer verifies them)
  { id: "issuer.verify", fromRow: true, quietOpen: true, source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "issuer", stage: "shipping", done: "issuer:verified", due: ["bill:issuer"], inner: true, if: (st, s) => issuingInSila(st, s) },
  { id: "shipper.verify", fromRow: true, quietOpen: true, source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "shipper", stage: "shipping", done: "shipper:verified", inner: true, if: (st, s) => issuingInSila(st, s) },
  // (drafted once the sale stands: the importer's forwarder is asked for it after the deal, as for an uploaded bill)
  { id: "bl.draft", source: "DCSA eBL 3.0 (draft); the carrier's practice: the draft goes to the shipper before issue",
    by: "issuer", asks: "shipper", stage: "shipping", done: "bill:checking", due: ["bill:issuer", "issuer:verified"], entry: ["bill:checking", "asked:transport@forwarder"], inner: true, fromRow: true, if: (st, s) => !!draftBill(s) || issuingInSila(st, s) },
  { id: "bl.check", source: "DCSA eBL 3.0 (approve the draft); UCP 600 Art. 14 (what the bill must state)",
    by: "shipper", asks: "issuer", stage: "shipping", done: "bill:approved", due: ["bill:checking"], inner: true, fromRow: true, if: (_st, s) => !!draftBill(s) },
  // (the eBL issued once the goods are on board, from its approved draft: DCSA's ISSUED)
  // (its holder asked the issuer to amend the bill issued, the bank having refused it: the issuer amends and reissues it,
  // the holder keeping it; DCSA eBL 3.0 (amendment). An exception item: there while the amendment is asked)
  { id: "bl.amend", fromRow: true, openByCommand: true, source: "DCSA eBL 3.0 (amendment to an issued eBL); Hague-Visby Rules Art. III(3)",
    by: "issuer", asks: "supplier", stage: "shipping", done: "ebl:amended", entry: [], if: (_st, s) => billAmendAsked(s) },
  // (a credit's eBL refused and returned: its holder, the seller, asks its issuer to amend it before presenting again; the
  // eBL rulebook 11.3, the bank no longer holding it)
  { id: "ebl.amendAsk", fromRow: true, openByCommand: true, name: b("Ask the carrier to amend the eBL", "Попросить перевозчика изменить электронный коносамент"), source: "Sila's eBL rulebook 11.3; DCSA eBL 3.0 (amendment); UCP 600 Art. 16(c)(iii)(b)",
    by: "supplier", stage: "payment", done: "bill:amend-asked", entry: [], fix: true, when: { payment: ["lc"] }, if: (st, s) => !!eblToAmend(st, s) },
  // (issued once the goods are on board: the carrier knows when, so it may take it up ahead of the planned sailing, told
  // when; with no sailing planned, Sila doesn't hold it at all, as an uploaded transport document)
  { id: "bl.issue", tells: ["broker", "supplier", "issuer", "agent"], source: "DCSA eBL 3.0 (issue); Hague-Visby Rules Art. III(3), (7) (the shipped bill on demand)",
    by: "issuer", asks: "shipper", stage: "shipping", doc: "BL", done: "in:transport", due: ["bill:approved", "loaded", "shipper:verified"], early: true, fromRow: true, quietOpen: true, if: (st, s) => issuingInSila(st, s) },
  // (the company holding the eBL, to pass it on, is registered on Sila and verified: its verification put on hold after the
  // issue, or the eBL reaching it on its link, that comes first; R22b, R22e)
  { id: "holder.verify", fromRow: true, quietOpen: true, source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "supplier", who: (st, s) => eblPasser(st, s), stage: "shipping", done: "holder:verified", inner: true, if: (st, s) => !!eblPasser(st, s) },
  // (an eBL passes only between companies Sila has verified: a bank new to Sila has its account opened by Sila's team first)
  { id: "bank.account", fromRow: true, openByCommand: true, source: "Sila's eBL rulebook (verified parties); DCSA eBL 3.0 (platform participants)",
    by: "bank", who: (_st, s) => s.sellerBank ?? s.bank, stage: "payment", done: "bank:verified", outside: true, when: { payment: BANKS },
    if: (st, s) => !!(s.sellerBank ?? s.bank) && (eblOnFile(st, s) || eblInSila(s)) },
  // (presented through the seller's own bank: the eBL reaches it first, and it passes the eBL on to the importer's bank
  // with the documents it remits; URC 522 Art. 3, 6)
  { id: "ebl.forward", fromRow: true, openByCommand: true, tells: ["supplier"], source: "DCSA eBL 3.0 (transfer of title); URC 522 Art. 3, 6; UCP 600 Art. 7(c)",
    by: "sellerBank", asks: "bank", stage: "payment", done: "ebl:to-bank|originals:held", due: ["ebl:to-seller-bank"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned"],
    if: (st, s) => !!s.sellerBank && s.sellerBank !== s.bank && (eblOnFile(st, s) || eblInSila(s)) },
  { id: "ebl.pass", fromRow: true, openByCommand: true, source: "DCSA eBL 3.0 (transfer of title); UCP 600 Art. 14; URC 522 Art. 6",
    by: "supplier", asks: "bank", stage: "payment", done: "ebl:to-bank|ebl:to-seller-bank|originals:held", due: ["set:sent", "bank:verified", "holder:verified"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (the title to the importer: from its bank once the documents are taken up, a bank's release under an eBL; else from
  // the seller itself, as the sale has it)
  { id: "ebl.release", fromRow: true, openByCommand: true, tells: ["broker", "supplier", "issuer", "agent"], source: "DCSA eBL 3.0 (transfer of title); UCP 600 Art. 16; URC 522 Art. 7",
    by: "bank", asks: "importer", stage: "payment", done: "ebl:with-importer", entry: ["bank:released|bank:accepted"], due: ["ebl:to-bank"], when: { payment: BANKS }, exit: ["ebl:paper", "credit:returned", "collection:over"], if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  { id: "ebl.give", tells: ["broker", "issuer", "agent"], source: "DCSA eBL 3.0 (transfer of title); the sale contract",
    by: "supplier", asks: "importer", stage: "shipping", done: "ebl:with-importer", due: ["in:transport", "holder:verified"], when: { payment: ["advance", "open", "ncv"] }, exit: ["ebl:paper"], fromRow: true, quietOpen: true, if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (never once the documents went back to the seller with the eBL: the buyer holds no title to surrender)
  { id: "ebl.surrender", tells: ["broker", "supplier", "issuer"], source: "DCSA eBL 3.0 (surrender for delivery)",
    by: "importer", asks: "agent", stage: "arrival", done: "ebl:surrendering", due: ["ebl:with-importer", "arrived"], exit: ["ebl:paper", "credit:returned", "collection:over"], fromRow: true, quietOpen: true, if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  { id: "ebl.accept", tells: ["broker", "supplier", "issuer"], source: "DCSA eBL 3.0 (surrender accepted)",
    // (answered by the one it was surrendered to: the agent named then, though it has since declined the delivery order)
    by: "agent", who: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => !!x && x.why !== "paper")?.to ?? s.agent, asks: "importer",
    askedBy: (st, s) => eblDocsOf(st, s).map((d) => surrenderAsk(d)).find((x) => !!x && x.why !== "paper")?.by, stage: "arrival", done: "ebl:surrendered", due: ["ebl:surrendering"], exit: ["ebl:paper", "credit:returned", "collection:over"], fromRow: true, if: (st, s) => eblOnFile(st, s) || eblInSila(s) },
  // (goods consigned to the importer's bank, by air or road: released by it once the documents are, URC 522 Art. 10)
  { id: "goods.release", fromRow: true, openByCommand: true, source: "URC 522 Art. 10 (goods consigned to the bank); the bank's release to the importer",
    by: "bank", asks: "importer", tells: ["agent"], stage: "arrival", done: "goods:free", due: ["bank:released|bank:accepted|goods:to-release"], if: (_st, s) => !!bankHoldOf(s) },
  { id: "do.collect", fromRow: true, quietOpen: true, name: b("Collect the delivery order", "Получить деливери-ордер"), source: "the carrier's agent's counter: the consignee's side settles the charges and, against a bill of lading, hands in an original; TRADE-FLOWS S13",
    by: "clearing", stage: "arrival", done: "in:DO", when: { mode: ["sea", "air"] }, outside: true, onSila: "agent", exit: ["goods:released"] },
  { id: "declaration.prepare", fromRow: true, quietOpen: true, name: b("Prepare the customs declaration", "Подготовить декларацию на товары"), source: "ТК ЕАЭС ст. 104–106 (the goods declaration and its particulars); TRADE-FLOWS S14",
    by: "broker", asks: "importer", stage: "declaration", done: "decl:draft", due: ["docs:ready"], optional: true, inner: true },
  // (what the declaration must state and doesn't yet, once the documents it comes from are in: the broker preparing it fills
  // in what no document gives (the office of entry, the preliminary information's number) and has the rest corrected; signing
  // waits for it, as the sheet does: filing.ts declarationGaps; the owner, 21 December 2026; audit R2-104, R2-105)
  { id: "declaration.complete", inner: true, quietOpen: true, name: b("Complete the customs declaration", "Дополнить декларацию на товары"), source: "ТК ЕАЭС ст. 106 (what the declaration states); Решение КТС № 257, графы 29, 44",
    by: "broker", stage: "declaration", done: "decl:complete", due: ["in:approvals", "docs:with-broker|docs:sent-on"], if: (st, s) => ["not_ready", "draft"].includes(declStage(s)) && !!declarationGaps(st, s).length },
  // (customs reviews the file it was sent, before the goods are released, at its own choice: a mark for its own officers,
  // on its own desk alone; no one else is told or waits on it)
  { id: "customs.review", ownOnly: true, name: b("Review the file", "Проверить досье"), source: "ТК ЕАЭС ст. 114 (the declaration before arrival), 378 (risk management); WCO SAFE Framework (advance information)",
    by: "customs", stage: "arrival", done: "customs:reviewed", exit: ["goods:released"], optional: true, if: (_st, s) => atCustoms(s), fromRow: true },
  // (never waiting for a bank's release of goods consigned to it: the importer declares on the copies the file holds, the
  // bank's hold is the delivery order's, procedure.ts bankHolds; ТК ЕАЭС ст. 83 п. 1 пп. 1, ст. 80 п. 6, ст. 108 п. 3)
  // (and never while a document it is made from is in but still with the importer to send on: its lead waits on that, as
  // the declaration sheet and the signing rule do; signingAheadBlockers, RA2 file 4)
  { id: "declaration.approve", tells: ["customs"], name: b("Approve the customs declaration", "Утвердить декларацию на товары"), source: "ТК ЕАЭС ст. 104, 105 (the declaration, signed with the declarant's electronic signature), 108 (the documents confirming it); TRADE-FLOWS S14",
    by: "broker", stage: "declaration", done: "decl:approved", due: ["in:approvals", "docs:with-broker|docs:sent-on", "decl:complete", "decl:signable"], fromRow: true, quietOpen: true },
  { id: "release.record", tells: ["broker", "customs"], name: b("Record the goods released by customs", "Отметить выпуск товаров таможней"), source: "ТК ЕАЭС ст. 118–119 (the release, recorded in the customs system)",
    // (marked from the declaration's approval on: never before it is in customs' hands; filed.test, manual run 7 M116)
    // (the broker running the file for its client off Sila marks it, as it does all the importer's part: actsNow, stands)
    by: "importer", stage: "declaration", done: "goods:released", due: ["decl:approved"], fromRow: true, quietOpen: true, saysWhen: true, before: ["bank.settle"] },
  { id: "declaration.file", tells: ["customs"], name: b("File the declaration in the customs system", "Подать декларацию в информационную систему таможни"), source: "ТК ЕАЭС ст. 104, 105 (the declaration filed electronically); TRADE-FLOWS S14",
    // (customs released the goods on it: the filing is past, whether or not its number was recorded; released before it,
    // the declaration is still owed, by the 10th of the next month: ТК ЕАЭС ст. 120 п. 16, QA WL-05)
    by: "broker", stage: "declaration", done: "decl:filed", exit: ["goods:released-on-declaration"], fromRow: true, quietOpen: true },
];

/** A company that acts on the file in Sila: a member, one sent a link for it, or a bank that has worked on it here. */
const reachableOn = (st: Pick<State, "orgs" | "requests" | "bankSets" | "docs">, org: string, s: Shipment) => !!st.orgs[org]?.member || st.requests.some((r) => r.to === org && r.shipment === s.id)
  || (st.orgs[org]?.kind === "bank" && bankJoined(st, s, org));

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
    case "booking": return s.forwarder && s.forwarder !== s.line ? s.forwarder : carriageBooker(s);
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
// (unseen: what a company's act waits on that the reader's view doesn't hold, a document of the same company's it doesn't
// read, as the supplier's proforma before its invoice to the broker)
/** `fix`: open again only because its document was sent back for correction (an act whose document is its own, not a row). */
export type ActNow = { act: Act; org?: string; row?: string; state: "done" | "open" | "waiting"; on: string[]; offline?: true; unseen?: string; fix?: true };
/** The acts on a file, with the events that have happened on it. */
export type Acts = ActNow[] & { events?: Set<string> };

/**
 * The acts of the file's checklist: each row is its sender's act, asked for by whoever asked for the row
 * (the importer's side, for what the law or the deal calls for). Rows held by customs or an agency are theirs, not a
 * party's act.
 */
/** An act whose notices go from its row (`fromRow`), a document's sending, a request for documents and who sends one in
 * another's place ("asks", "named", act-words.ts actNotices): the commands' own are held back for them (actions.ts notify). */
export const fromRow = (id: string) => id.startsWith("send.") || id === "asks" || id === "named" || !!ACTS.find((a) => a.id === id)?.fromRow;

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
    // (the file's work ends at customs' release: the delivery order is collected at the line's counter after it, outside
    // the file, and asked of no one there any more; the owner, 21 December 2026)
    ...(i.type === "DO" ? { exit: ["goods:released"] } : {}),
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
/** (the broker's papers come just before the declaration they are for) */
export const STAGES: StepKey[] = ["order", "proforma", "credit", "advance", "supplier", "asked", "approvals", "shipping", "payment", "arrival", "papers", "declaration"];
// (goods of the Union: no broker and no declaration; the importer's заявление о ввозе in their place, process.ts stepsOf)
const unionStages = (s: Shipment, ks: StepKey[]): StepKey[] => withinUnion(s) ? ks.filter((k) => k !== "declaration").map((k) => (k === "papers" ? "taxes" : k)) : ks;
export const stagesOf = (s: Shipment): StepKey[] => unionStages(s, STAGES);
const at = (s: Shipment, k: StepKey) => stagesOf(s).indexOf(k);
const byStage = (s: Shipment) => (x: ActNow, y: ActNow) => at(s, x.act.stage) - at(s, y.act.stage);

/** The step a checklist row's sending belongs to. */
function stageOfRow(s: Shipment, i: ChecklistItem): StepKey {
  // (the broker's appointment, and the importer's own foreign trade contract, a document the declarant gives for the
  // declaration, never the supplier's: audit Obs-6i, listed under «Документы поставщика» with the importer acting)
  if (i.type === "MANDATE" || (i.type === "CONTRACT" && i.owner === s.importer && !withinUnion(s))) return "papers";
  if (withinUnion(s) && (i.type === "TAXAPP" || i.type === "STATFORM" || i.type === "CONTRACT")) return "taxes";
  // (the proforma is the credit's step under a credit, the advance's when paid in advance, the deal's own otherwise)
  if (i.type === "LC") return "credit";
  if (i.type === "PROFORMA") return s.payment !== "lc" && s.payment !== "advance" ? "proforma" : s.payment === "lc" ? "credit" : "advance";
  if (i.type === "SETTLE") return "advance";
  if (carriageRow(s, i)) return "shipping";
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
export function actsNow(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs"> & Partial<Pick<State, "mandates">>, s: Shipment, now: number): Acts {
  // (a company's view of the file: the acts the server worked out on the whole of it)
  const seen = actsSeenOf(s);
  if (seen) return fromSeen(s, seen);
  const ev = observe(st, s, now), c = choicesOf(s);
  const rows = new Map(s.checklist.map((i) => [`send.${i.key}`, i]));
  const acting = (r: Role) => { const o = orgIn(s, r); return !!o && (!st.orgs[o] || reachableOn(st, o, s)); };
  const plan = ACTS.filter((a) => (!a.when || holds({ id: a.id, step: "", does: a.done, after: [], when: a.when, why: "", rule: "" }, c)) && (!a.onSila || acting(a.onSila)) && (!a.if || a.if(st, s))
    // (goods of the Union: no broker to name or answer, no declaration)
    && !(withinUnion(s) && (a.stage === "declaration" || a.id.startsWith("broker."))));
  // (a checklist row for a document one of these acts produces is that act, not a second one: the credit's row is its issue)
  const made = new Set(plan.map((a) => a.doc).filter(Boolean));
  const list: ActNow[] = [...plan, ...docActs(s).filter((a) => !made.has(a.doc))].map((a) => onFile(a, s)).map((act) => {
    const row = rows.get(act.id);
    const after = [...before(s, row ? rowEvents(s, row) : act.entry ?? act.done.split("|")), ...(act.due ?? [])];
    // (a document held back for the credit, the payment in advance or the proforma waits for it, as the commands and the
    // company's own list hold it: bank.ts heldBack, one rule; C2)
    const hold = !row ? undefined : heldForCredit(st, s, row) ? "credit:in" : heldForAdvance(s, row) ? "advance:received" : heldForProforma(s, row) ? "in:PROFORMA" : undefined;
    const on = [...after, ...(hold && !after.includes(hold) ? [hold] : [])].filter((e) => !has(ev, e));
    // (a row is done once its document is in and nothing is asked of it again: one sent back for correction is open; and
    // so is an act whose document is sent back, the importer's transfer confirmation its broker returned under the advance
    // it paid: its row is that act's, never one of its own, release run of 30 November)
    const docRow = !row && act.doc ? s.checklist.find((i) => i.type === act.doc && sentBack(i)) : undefined;
    const done = row ? !isOpen(row) : has(ev, act.done) && !docRow;
    // (an act taken up before its time waits for nothing else but the time: it is open, and done once the time has come)
    const early = !!act.early && on.length > 0 && on.every((e) => !!TIMES[e] && before(s, [e]).every((x) => has(ev, x)));
    // (a company not on Sila, and not asked by a link either, does nothing in Sila: its act falls to whoever asked for it)
    // (a row is sent by the company it was asked of by link where that isn't its owner, else by its sender)
    // (asked of it by the row's owner, or the importer's broker for the importer: a request to the party that owed it before
    // it passed to another, the seller asked for its documents before it named the line for its bill, is not)
    const askedOf = row ? st.requests.find((r) => r.shipment === s.id && requestOpen(r) && r.keys.includes(row.key) && r.to !== row.owner
      && (r.from === row.owner || (row.owner === s.importer && r.from === s.broker)))?.to : undefined;
    const by = row ? askedOf ?? rowSender(s, row) : act.who?.(st, s) ?? orgIn(s, act.by), off = !!by && !!st.orgs[by] && !reachableOn(st, by, s);
    // (the importer off Sila on a file its broker runs for it: the broker does what falls to the importer, view.ts
    // importerSide; before any asker, which is never the importer's stand-in)
    const stands = (off && by === s.importer && importerSide({ orgs: st.orgs, mandates: st.mandates ?? [] }, s) !== s.importer ? s.broker : undefined)
      // (the supplier named without its e-mail: its papers are in the hands of whoever opened the file, who adds them for
      // it, the importer or the broker running the file for it; stage.ts dealBehind, the real shipments' run)
      ?? (off && by === s.exporter && s.supplierOff ? importerSide({ orgs: st.orgs, mandates: st.mandates ?? [] }, s) : undefined);
    const asker = act.asks ? orgIn(s, act.asks) : undefined;
    // (a document sent back is corrected whenever its sender can: what came before it in the order was passed when it was
    // first sent; owner-answers 9. Not a paper bill whose originals were out: its correction waits for the full set to
    // come back, its own due, rowDue)
    const back = (!!row && sentBack(row) && !on.includes("originals:back")) || !!docRow;
    return { act, org: stands ?? (off && asker && !act.stays ? asker : by), row: row?.key, state: done ? "done" as const : on.length && !early && !back ? "waiting" as const : "open" as const, on, ...((off && asker && !stands) || act.outside ? { offline: true as const } : {}), ...(docRow && !done ? { fix: true as const } : {}) };
  }).filter((a) => a.state === "done" || !a.act.exit?.some((e) => has(ev, e)));
  return Object.assign(list, { events: ev });
}

/** The acts a view carries for the file (view.ts actsSeenBy), if it carries them. */
export const actsSeenOf = (s: Pick<Shipment, "actsSeen">) => s.actsSeen;

/** The acts on a file worked out on the whole of it, as a viewer may read them: who does an act left out where `knows`
 * says the viewer may not know it (a company its view doesn't name, a bank's dealings with the parties to the sale). */
export function actsSeenBy(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number, knows: (org: string, act: Act) => boolean): ActsSeen {
  const acts = actsNow(st, s, now);
  // (what a view carries is the file's own records alone, the same read whole or a file at a time: never an event worked
  // out from the viewer's own notices, which a file read alone doesn't load; no act waits on it. CI release run 399, the
  // broker's file merged against its whole read)
  return { events: [...acts.events ?? []].filter((e) => !VIEWER_EVENTS.includes(e)), acts: acts.map((a) => ({ id: a.act.id, ...(a.row ? { row: a.row } : {}), ...(a.org && knows(a.org, a.act) ? { org: a.org } : {}), state: a.state, on: a.on, ...(a.offline ? { offline: true as const } : {}) })) };
}
/** Events worked out from what a viewer's own lists hold (its notices), not the file's records. */
const VIEWER_EVENTS = ["told:ready"];
/** The steps of a file that are the sale's and its banks' to know: its credit, its advance, its payment. */
export const MONEY_STAGES: StepKey[] = ["credit", "advance", "payment"];

/** The acts a view carries, each with its row of the table. */
/** An act as it stands on this file: its step where that depends on the file (`stageOn`). */
const onFile = (a: Act, s: Shipment): Act => (a.stageOn ? { ...a, stage: a.stageOn(s) } : a);
function fromSeen(s: Shipment, seen: ActsSeen): Acts {
  const table = new Map([...ACTS, ...docActs(s)].map((a) => [a.id, a]));
  const list: ActNow[] = seen.acts.flatMap((x) => { const act = table.get(x.id); return act ? [{ act: onFile(act, s), ...(x.org ? { org: x.org } : {}), ...(x.row ? { row: x.row } : {}), state: x.state, on: x.on, ...(x.offline ? { offline: true as const } : {}) }] : []; });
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
  // (a row the file no longer has, as acts from before a change that took it off are read against the file after it: none)
  const rows = pending.filter((a) => !!a.row).map((a) => ({ a, i: s.checklist.find((x) => x.key === a.row) })).filter((x): x is { a: ActNow; i: ChecklistItem } => !!x.i);
  const transport = (t: string) => CARRIAGE_TYPES.includes(t as never);
  const seller = (i: ChecklistItem) => i.owner === s.exporter && i.type !== "PROFORMA" && !BEFORE_PAYMENT.includes(i.type) && !transport(i.type);
  return rows.filter(({ i }) => e.split("|").some((x) => x === `in:${i.type}` || (x === "in:seller-docs" && seller(i)) || (x === "in:transport" && transport(i.type)) || (x === "in:invoices" && i.type === "INV")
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
export function waitsOn(s: Shipment, acts: Acts, a: ActNow, seen = new Set<string>(), held = false): ActNow | { time: string } | undefined {
  if (a.state === "open") return a;
  const happened = (x: string) => !!acts.events && has(acts.events, x);
  // (an act waiting only for a time, everything before that time done: the act itself, due once the time comes; who
  // waits on it waits for its doer, as for the bill of lading the carrier issues once the goods are loaded)
  if (a.on.length && a.on.every((e) => !!TIMES[e] && before(s, [e]).every(happened))) return a;
  const found: (ActNow | { time: string })[] = [];
  // (a document the act itself waits on, not the trade's order behind it (held), that this view holds no row for: the act
  // itself, waiting on it)
  let unseen: string | undefined;
  for (const e of a.on) {
    if (!held && /^in:[A-Z]+$/.test(e) && !happened(e) && !producers(s, acts, e).length && !s.checklist.some((i) => `in:${i.type}` === e)) unseen ??= e.slice(3);
    if (seen.has(e)) continue;
    seen.add(e);
    // (a time the trade's order holds back, as the goods loaded only once the deal stands: what it waits on first)
    if (TIMES[e]) {
      const held = before(s, [e]).filter((x) => !seen.has(x) && !happened(x));
      const r = held.length ? waitsOn(s, acts, { ...a, state: "waiting", on: held }, seen, true) : undefined;
      found.push(r ?? { time: e });
      continue;
    }
    for (const p of producers(s, acts, e)) { const r = waitsOn(s, acts, p, seen); if (r) found.push(r); }
    // (an event no act produces: Sila's own, as asking for the documents; what it waits for, in turn)
    const deeper = before(s, [e]).filter((x) => !seen.has(x) && !happened(x));
    if (deeper.length) { const r = waitsOn(s, acts, { ...a, state: "waiting", on: deeper }, seen, true); if (r) found.push(r); }
  }
  // (another acting now before a time to come, as in leadAct: the importer marking the release waits on the broker
  // signing the declaration, open before the goods arrive, ТК ЕАЭС ст. 114; manual run 01)
  const now = (x: ActNow | { time: string }) => !("time" in x) && x.state === "open";
  return found.sort((x, y) => Number(now(y)) - Number(now(x)) || rank(s, x) - rank(s, y))[0] ?? (unseen && a.org ? { ...a, unseen } : undefined);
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
    // (a document customs or an agency asked for leads the party's documents: it holds the file's review; manual run M5)
    return !row ? "1" : fromQuestion(row) ? "0" : row.type === "PROFORMA" && dealBehind(s) ? "4" : at && Date.parse(at) < now ? `0${at}` : at ? `2${at}` : "3"; };
  // (a fix first: something on the file is wrong, as the goods consigned to a bank that declined them)
  // (then what it can do now before what it may take up ahead of a time, as the booking before the bill issued once
  // the goods are loaded)
  const timed = (a: ActNow) => a.on.some((e) => !!TIMES[e]);
  // (documents due alike in the trade's order: the commercial invoice before the packing list; invoice-first, SF-26-01052)
  const rowOrder = (x: ActNow, y: ActNow) => { const a = x.row ? s.checklist.find((i) => i.key === x.row) : undefined, b = y.row ? s.checklist.find((i) => i.key === y.row) : undefined;
    return a && b ? byDue(a, b) : 0; };
  // (a document sent back to it is a fix too: correcting it comes before what it sends anew; owner-answers 9)
  const fixes = (a: ActNow) => !!a.act.fix || (!!a.row && sentBack(s.checklist.find((i) => i.key === a.row)));
  // (a document it still has to send that the declaration is made from comes before the declaration it signs: the
  // freight invoice the broker sends for its client off Sila before the declaration it holds, procedure.ts approveBlockers;
  // never one the release needs or the filing gives, nor the delivery order: engine.ts declaredFromRow; broker-alone walks, docs/build/CONSOLIDATION.md)
  const madeFrom = (m: ActNow) => { const it = s.checklist.find((i) => i.key === m.row); return !!it && declaredFromRow(it) && gateOf(it) !== "release" && !fromFiling(it); };
  const after = (x: ActNow) => !x.row && x.act.stage === "declaration" && mine.some((m) => m.state === "open" && madeFrom(m) && byStage(s)(m, x) < 0);
  // (the contract the broker declares from, the importer's own and in its hands already, before sending the documents
  // on: the broker's blocker leads; the owner, 22 December 2026, audit R2-67. A document it still has to obtain, as a
  // declaration of conformity, doesn't hold up what it can send on now)
  const contractFirst = (x: ActNow) => madeFrom(x) && s.checklist.find((i) => i.key === x.row)?.type === "CONTRACT" && mine.some((m) => m.state === "open" && m.act.id === "documents.sendOn");
  const ranked = mine.filter((a) => a.state === "open").sort((x, y) => Number(!fixes(x)) - Number(!fixes(y)) || Number(after(x)) - Number(after(y)) || Number(!contractFirst(x)) - Number(!contractFirst(y)) || Number(timed(x)) - Number(timed(y)) || Number(!!x.offline) - Number(!!y.offline) || due(x).localeCompare(due(y)) || rowOrder(x, y));
  // (an act that leads another of its party's once both are open: the release mark before settling with the bank, RA-165)
  const open = ranked.find((a) => !!ranked[0] && !!a.act.before?.includes(ranked[0].act.id)) ?? ranked[0];
  // (what it asked for: by its role, or an exception it asked for itself, which it waits on first)
  const own = (a: ActNow) => !!a.act.askedBy && a.act.askedBy(st, s) === org;
  const asks = (a: ActNow) => !!a.act.asks && orgIn(s, a.act.asks) === org && (!a.act.asksWhile || a.act.asksWhile(st, s));
  // (another's act that brings what its own act brings is that act seen from the other side, never a wait of its own: the
  // agent issuing the delivery order the broker collects at its counter; prepare-before-arrival)
  const same = (a: ActNow) => mine.some((m) => m.act.done === a.act.done);
  const asked = acts.filter((a) => a.state !== "done" && !a.act.optional && a.org !== org && (asks(a) || own(a)) && !same(a));
  // (a wait whose blocker isn't found ranks as the act itself)
  // (then a wait on another acting now before one on a time to come: the broker waits on the importer sending the
  // documents on, not on the goods arriving for its delivery order; card-names, manual run 1)
  const later = (w: { a: ActNow; on: ActNow | { time: string } | undefined }) => { const x = w.on ?? w.a; return "time" in x || (x.state !== "open" && x.on.length > 0 && x.on.every((e) => !!TIMES[e])); };
  // (its own act outside Sila, not yet due, after the act in Sila that waits on it: the broker approves the declaration
  // once the delivery order arrives, and collects the order at the counter only once the goods are in)
  // (another's document sent back after what it is yet to send: the correction is said by what it asked for, dated, with
  // what to correct; waiting-asks)
  const back = (w: { a: ActNow }) => w.a.org !== org && !!w.a.row && sentBack(s.checklist.find((i) => i.key === w.a.row));
  const outside = (w: { a: ActNow }) => !!w.a.offline && w.a.org === org && w.a.state === "waiting" && w.a.on.some((e) => !!TIMES[e])
    && mine.some((m) => m !== w.a && !m.offline && w.a.act.done.split("|").some((d) => m.on.includes(d)));
  // (of two waits held by the same act, one that waits for a time as well ranks after one that doesn't: the declaration
  // approved once the bank releases the documents, before the delivery order collected once the goods have also
  // arrived; the declaration doesn't wait for it, ТК ЕАЭС ст. 114)
  const timedToo = (a: ActNow) => a.on.some((e) => !!TIMES[e]) && a.on.some((e) => !TIMES[e]);
  const waits = () => [...mine.filter((a) => a !== open), ...asked].map((a) => ({ a, on: waitsOn(s, acts, a) })).sort((x, y) => Number(own(y.a)) - Number(own(x.a)) || Number(back(x)) - Number(back(y)) || Number(outside(x)) - Number(outside(y)) || Number(later(x)) - Number(later(y)) || rank(s, x.on ?? x.a) - rank(s, y.on ?? y.a)
    || Number(timedToo(x.a)) - Number(timedToo(y.a)) || byStage(s)(x.a, y.a));
  // (its own act only due once a time comes, the delivery order once the goods arrive, while another acts now on what it
  // waits for: that wait leads, the act it takes up later follows; the broker waits on the importer sending the documents
  // on before the goods arrive, card-names, manual run 1)
  const early = (a: ActNow) => { const row = a.row ? s.checklist.find((i) => i.key === a.row) : undefined; return !row || !isActionable(row, s, now); };
  const current = open && timed(open) && !open.act.fix && early(open) ? waits().find((w) => !!w.on && !("time" in w.on) && w.on.state === "open" && !!w.on.org && w.on.org !== org) : undefined;
  if (current) return { tone: "wait", act: current.a, on: current.on, need: nextNeed(s, acts, current.a) };
  if (open) return { tone: "do", act: open };
  const ws = waits();
  if (ws.length) return { tone: "wait", act: ws[0].a, on: ws[0].on, need: nextNeed(s, acts, ws[0].a) };
  // (nothing of its own left on the file, nor anything it asked for: its part is done, once it did a part; one whose
  // acts haven't begun, the bank the seller presents through before the documents reach it, has nothing to do yet, FD-03)
  const mineOrAsked = (a: ActNow) => a.org === org || asks(a);
  return { tone: "done", finished: acts.some((a) => a.state === "done" && mineOrAsked(a)) && !acts.some((a) => a.state !== "done" && mineOrAsked(a)) };
}

/** One step of the file as the step list shows it: its acts, and where it stands (done, now: an act open, upcoming). */
export type StepNow = { key: StepKey; state: "done" | "now" | "upcoming"; acts: ActNow[] };

/**
 * The file's steps, drawn from the acts: every party reads the same list, where the file stands and who acts now; its
 * own lead is the act of the list that is its own, or the one it waits on.
 */
export function stepsNow(st: Pick<State, "requests" | "notices" | "bankSets" | "docs" | "orgs">, s: Shipment, now: number): StepNow[] {
  // (an act a party may take, never waited on, puts its step under way when it is open, and never holds it)
  const all = actsNow(st, s, now).filter((a) => !a.act.ownOnly), acts = all.filter((a) => !a.act.optional);
  return stagesOf(s).map((key) => ({ key, acts: acts.filter((a) => a.act.stage === key), may: all.filter((a) => a.act.optional && a.act.stage === key) })).filter((x) => x.acts.length)
    // (a step is under way from its first act open or done until its last is done, as a stage in Pega's case life cycle)
    .map(({ key, acts: xs, may }) => ({ key, acts: xs, state: xs.every((a) => a.state === "done") ? "done" as const
      : [...xs, ...may].some((a) => a.state !== "waiting") ? "now" as const : "upcoming" as const }));
}
