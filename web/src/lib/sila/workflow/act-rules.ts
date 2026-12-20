import type { BankSet, ChecklistItem, Shipment, State } from "../types";
import { adviceOf, presentedOn, replacementOf } from "../money";
import { originalsOwed } from "../originals";
import { amendmentAsked } from "../rows";
import { amendmentWaiting, isDeclared } from "../engine";
import { brokerAwaited, isCancelled } from "../stage";
import { eblReady } from "../kyb";
import { declStage } from "../engine";
import { billAmendAsked, billDraftOpen, billStage, draftBill, eblDocsOf, eblHeldDoc, eblOf, surrenderAsk } from "../bills";
import { nextActs, presentationDue, shortDue, shortOwed } from "../bank";
import type { BankActKind } from "../types";
import { approveBlockers, canPrepare, fileBlockers, signingAheadBlockers, submitBlockers } from "../procedure";
import { refusals } from "../refuse";
import {
  canAcceptOrder, canActOnSet, canAnswerCollection, canAnswerPresentation, canAnswerShipment, canConfirmPayment, canMarkPaid,
  canNameBank, canPresentNow, canReceiveBills, canReceiveOriginals, canRecordRelease, canSendAdvice, canSendOriginals,
  canSendSetOriginals, canSetCollectionTerms, releaseTargets, canMarkReviewed, canAnswerFinancing, canAnswerAppointment, actsAsImporter, canInstructCollection, canClose, instructsBankOnGoods, canReturnOriginals, canNameBroker, canAnswerAmendment, canSendCreditCancel, canAnswerCreditCancel, canRecordCreditCancel, canShare, canTransferEbl, canAnswerSurrender, canAnswerWaiver, issuesTheBill, ownsBill, checksDraftBill, canReleaseGoods, type Actor,
} from "../policy";

/**
 * Each act of the case plan (acts.ts) and the rule of `policy.ts` that lets its doer take it: the engine says which acts are
 * due, the rules who may take them, and the two are held to each other (docs/build/PROCESS-MODEL.md, "The rules stay the
 * guard"). An act open in the engine is one its doer's rule lets it take; an act with no rule here is listed by the walks.
 */
type Rule = (st: State, s: Shipment, a: Actor, now: number) => boolean;

/** The documents at the importer's bank: the latest set presented to it, not one replaced by another. */
export const setAtBank = (st: Pick<State, "bankSets">, s: Shipment): BankSet | undefined =>
  s.bank ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;

const onSet = (f: (st: State, s: Shipment, a: Actor, set: BankSet) => boolean): Rule => (st, s, a) => { const set = setAtBank(st, s); return !!set && f(st, s, a, set); };
/** The bank recording one of its acts on the documents it holds, as its next acts allow (bank.ts nextActs). */
const bankAct = (...kinds: BankActKind[]): Rule => onSet((st, s, a, set) => canActOnSet(st, a, set) && nextActs(s, set, st.bankSets ?? []).some((k) => kinds.includes(k)));

export const ACT_RULES: Record<string, Rule> = {
  "order.accept": (_st, s, a) => canAcceptOrder(s, a),
  // (the importer applies for the credit by sharing the proforma with its bank, asking it for the credit)
  "credit.apply": (st, s, a) => canShare(st, a, s),
  "credit.issue": (st, s, a) => { const lc = s.checklist.find((i) => i.type === "LC"); return !!lc && sendRule(st, s, a, lc); },
  // (the shipment put to the broker, or its first appointment asked of it with the shipment: actions.ts acceptAppointment)
  "broker.accept": (st, s, a) => canAnswerShipment(st, a, s) || (brokerAwaited(s) === a.org && !s.broker && canAnswerAppointment(st, a, s.importer)),
  "broker.appoint": (st, s, a) => actsAsImporter(st, s, a) && !isCancelled(s) && !isDeclared(s),
  "broker.name": (_st, s, a) => canNameBroker(s, a),
  "advance.pay": (st, s, a) => canMarkPaid(st, s, a),
  "advance.confirm": (st, s, a) => canConfirmPayment(st, s, a),
  "collection.bank": (st, s, a) => canNameBank(st, s, a),
  "collection.take": (st, s, a) => canAnswerCollection(st, s, a),
  "collection.instruct": (st, s, a) => canSetCollectionTerms(st, s, a),
  // (the seller presents once every document the presentation takes is in: actions.ts presentAsTheyAre)
  "set.present": (st, s, a, now) => canPresentNow(st, s, a) && !!presentationDue(st, s, new Date(now).toISOString()),
  "set.originals": onSet((st, s, a) => { const owed = originalsOwed(st, s, a.org); return !!owed && canSendSetOriginals(st, s, a, owed); }),
  "set.receive": onSet((st, s, a) => { const owed = originalsOwed(st, s); return !!owed && canReceiveOriginals(st, s, a, owed); }),
  // (what the collecting bank lacks goes, and is recorded in, as the set's originals do: actions.ts sendSetOriginals, receiveOriginals)
  "short.send": onSet((st, s, a, set) => shortOwed(set) && canSendSetOriginals(st, s, a, set)),
  "short.receive": onSet((st, s, a, set) => shortDue(set) && canReceiveOriginals(st, s, a, set)),
  "credit.examine": bankAct("complying", "discrepant"),
  "collection.present": bankAct("presented"),
  "credit.return": bankAct("returned", "complying"),
  // (the seller corrects a refused document as a new version of its row, then presents: its own documents, a live file)
  "set.again": (_st, s, a) => a.org === s.exporter && !isCancelled(s),
  // (the applicant answers its bank's refusal once, while the bank holds the documents for it; the bank decides on it)
  "waiver.answer": onSet((st, s, a, set) => canAnswerWaiver(st, s, a, set)),
  "credit.decide": bankAct("complying", "returned"),
  "credit.advise": onSet((st, s, a, set) => canSendAdvice(st, s, a, set)),
  // (paying is against the bank's advice of what it asks: actions.ts answerPresentation, "no_advice")
  "importer.honour": onSet((st, s, a, set) => canAnswerPresentation(st, s, a, set) && !!adviceOf(set)),
  "documents.release": bankAct("released", "accepted"),
  "collection.unpaid": bankAct("unpaid", "dishonoured"),
  "unpaid.instruct": onSet((st, s, a, set) => canInstructCollection(st, s, a, set)),
  "unpaid.act": bankAct("presented", "returned", "delivered"),
  "file.close": (st, s, a) => a.org === s.importer && canClose(st, s, a),
  "goods.instruct": (st, s, a) => instructsBankOnGoods(st, s, a),
  "draft.pay": onSet((st, s, a, set) => canAnswerPresentation(st, s, a, set)),
  "draft.record": bankAct("paid"),
  "proceeds.remit": bankAct("remitted"),
  "originals.send": (st, s, a) => canSendOriginals(st, s, a),
  "originals.return": (st, s, a) => canReturnOriginals(st, a, s),
  // (the bill drafted in Sila: its issuer works on the draft, its shipper checks it: actions.ts sendBlForCheck, answerBl)
  // (the seller that books the carriage names the line; the line or forwarder its row was put to starts the draft)
  "line.name": (_st, s, a) => ownsBill(s, a) && a.org === s.exporter,
  "bl.draft": (_st, s, a) => (issuesTheBill(s, a) && billDraftOpen(s)) || (!draftBill(s) && ownsBill(s, a) && a.org !== s.exporter),
  // (a company gives its own papers: never another's)
  // (a bank's account is opened by Sila's team: no one on the file takes it)
  "bank.account": () => false,
  // (customs reviews a file sent to it, at its own choice, before the goods arrive)
  "customs.review": (st, s, a) => canMarkReviewed(st, a, s),
  "issuer.verify": (st, s, a) => !eblReady(st, a.org),
  "shipper.verify": (st, s, a) => !eblReady(st, a.org),
  "bl.issue": (_st, s, a) => issuesTheBill(s, a) && billStage(s) === "approved",
  "bl.amend": (_st, s, a) => issuesTheBill(s, a) && billAmendAsked(s),
  "financing.answer": (st, s, a) => canAnswerFinancing(st, s, a),
  "documents.sendOn": (st, s, a) => a.org === s.importer && releaseTargets(st, a, s).length > 0,
  "credit.amend": (st, s, a) => { const lc = s.checklist.find((i) => i.type === "LC"); return !!lc && lc.owner === a.org && !!amendmentAsked(lc); },
  "amendment.answer": (st, s, a) => { const d = amendmentWaiting(st, s); return !!d && canAnswerAmendment(st, s, a, d.id); },
  "cancel.send": (st, s, a) => canSendCreditCancel(st, s, a),
  "cancel.answer": (st, s, a) => canAnswerCreditCancel(st, s, a),
  "cancel.record": (st, s, a) => canRecordCreditCancel(st, s, a) || canRecordCreditCancel(st, s, a, false),
  "ebl.release": (st, s, a) => canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "ebl.give": (st, s, a) => canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "bl.check": (_st, s, a) => checksDraftBill(s, a) && billStage(s) === "checking",
  // (an eBL's title passes by its holder; its surrender is answered by the one it was asked of)
  "ebl.toPaper": (st, s, a) => canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "ebl.forward": (st, s, a) => a.org === s.sellerBank && canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "ebl.pass": (st, s, a) => canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "ebl.surrender": (st, s, a) => canTransferEbl(st, a, eblOf(eblHeldDoc(st, s, a.org))),
  "ebl.accept": (st, s, a) => eblDocsOf(st, s).some((d) => canAnswerSurrender(st, a, d)),
  "ebl.issuePaper": (st, s, a) => eblDocsOf(st, s).some((d) => surrenderAsk(d)?.why === "paper" && canAnswerSurrender(st, a, d)),
  "originals.receive": (st, s, a) => canReceiveBills(st, s, a),
  "declaration.prepare": (st, s, a) => canPrepare(st, s, a),
  // (signing prepares the declaration first where the broker hadn't: one step for an authorised signatory, the sheet's)
  "declaration.approve": (st, s, a) => {
    // (one not yet prepared: what would hold it once prepared, as the declaration sheet says; RA-142)
    if (declStage(s) === "not_ready") return canPrepare(st, s, a) && !refusals(signingAheadBlockers(st, s, a)).length;
    return !refusals(approveBlockers(st, s, a)).length;
  },
  // (filing is recorded with the customs system's number: any well-formed one, for whether it may be recorded now)
  "declaration.file": (st, s, a) => !refusals(fileBlockers(st, s, a, "TMP-0001")).length,
  "release.record": (st, s, a) => canRecordRelease(st, a, s),
  "goods.release": (st, s, a) => canReleaseGoods(st, s, a),
};

/** The rule for a checklist row's sending: what the file holds a document's submission to (procedure.ts submitBlockers). */
export function sendRule(st: State, s: Shipment, a: Actor, row: ChecklistItem): boolean {
  return !refusals(submitBlockers(st, s, a, row)).length;
}
