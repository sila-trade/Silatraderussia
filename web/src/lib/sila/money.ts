import type { BankAct, BankSet, Doc, Shipment } from "./types";

// ---- money and the banks (docs/build/FACTS-PLAN.md): the goods consigned to a bank and their release, the banks'
// part settled, a release recorded from outside Sila, the financing, the credit's cancellation, the collecting bank's
// answer, the advance, and a set presented to a bank (its acts, the advice, the answers at maturity, the waiver, the
// instruction on unpaid documents, what is short). A reader takes each record from here for what it states (who,
// when, the reference, the amounts).

// -- the goods consigned to a bank
/** Goods consigned to a bank: the record (the bank, its release, the seller's instruction once unpaid). */
export const bankHoldOf = (s: Pick<Shipment, "bankHold"> | undefined) => s?.bankHold;
/** The bank the goods are consigned to. */
export const holdingBank = (s: Pick<Shipment, "bankHold"> | undefined) => s?.bankHold?.bank;
/** The bank's release of the goods (to the importer, or to the party the seller named), with its reference. */
export const holdReleased = (s: Pick<Shipment, "bankHold"> | undefined) => s?.bankHold?.released;
/** The seller's instruction on the goods once its collection ended unpaid: release them, or keep them (URC 522 Art. 10). */
export const holdInstruction = (s: Pick<Shipment, "bankHold"> | undefined) => s?.bankHold?.instruction;
/** The importer's bank released the documents (or the draft was accepted): the banks' part on the file is done. */
export const bankSettledAt = (s: Pick<Shipment, "bankSettled"> | undefined) => s?.bankSettled;
/** The importer's bank, not on Sila, released the documents in its own system: the importer's record of it. */
export const bankReleaseOf = (s: Pick<Shipment, "bankRelease"> | undefined) => s?.bankRelease;

// -- the financing
/** The financing the importer asked of its bank: the record. */
export const financingOf = (s: Pick<Shipment, "financing"> | undefined) => s?.financing;
/** What it asked: a loan against the documents. */
export const financingKind = (s: Pick<Shipment, "financing"> | undefined) => s?.financing?.kind;
/** The bank's answer to it, with its reference. */
export const financingAnswer = (s: Pick<Shipment, "financing"> | undefined) => s?.financing?.answer;
/** Granted (true), declined (false), not answered yet (undefined). */
export const financingGranted = (s: Pick<Shipment, "financing"> | undefined) => s?.financing?.answer?.granted;

// -- the credit's cancellation
/** The importer's request to cancel the file's credit by agreement: the record. */
export const creditCancelOf = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel;
/** Sent to the issuing bank, with its reference. */
export const cancelSent = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel?.sent;
/** The beneficiary's answer to it. */
export const cancelAnswer = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel?.answer;
/** Agreed (true), refused (false), not answered yet (undefined). */
export const cancelAccepted = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel?.answer?.accept;
/** The issuing bank's outcome, with its reference. */
export const cancelOutcome = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel?.outcome;
/** The credit cancelled (true), the bank refused to (false), no outcome yet (undefined). */
export const creditCancelled = (s: Pick<Shipment, "creditCancel"> | undefined) => s?.creditCancel?.outcome?.cancelled;
/** The bank last asked for the credit declined to issue it, with its reference and reason. */
export const creditDeclinedOf = (s: Pick<Shipment, "creditDeclined"> | undefined) => s?.creditDeclined;

// -- the collecting bank's answer
/** The collecting bank's answer to the collection the importer named it for (one a bank no longer on the file gave doesn't count). */
export const collectingOf = (s: Pick<Shipment, "collecting" | "bank">) => (s.collecting && s.collecting.org === s.bank ? s.collecting : undefined);
/** Accepted, declined, or not answered yet (undefined), by the file's collecting bank. */
export const collectingAnswer = (s: Pick<Shipment, "collecting" | "bank">) => collectingOf(s)?.answer;
/** Whether this bank answered the collection it was named for, either way. */
export const collectionAnsweredBy = (s: Pick<Shipment, "collecting">, bank: string | undefined) => !!bank && s.collecting?.org === bank && !!s.collecting.answer;
/** Whether this bank declined the collection. */
export const collectionDeclinedBy = (s: Pick<Shipment, "collecting">, bank: string | undefined) => !!bank && s.collecting?.org === bank && s.collecting.answer === "declined";

// -- the advance
/** Under advance payment: the importer's word that it paid, on the day it says. */
export const advanceSentOf = (s: Pick<Shipment, "advanceSent"> | undefined) => s?.advanceSent;
/** Under advance payment: the seller's confirmation the payment reached its account. */
export const advanceReceivedOf = (s: Pick<Shipment, "advanceReceived"> | undefined) => s?.advanceReceived;

/**
 * Money has gone to the seller abroad for the goods: the importer said it paid in advance, the seller confirmed it, or
 * the bank settled the credit or collection. Not imported, it comes back or the goods follow by the contract's date
 * (173-ФЗ ст. 19 ч. 1 п. 2), so the file isn't cancelled without saying which (QA CF-09).
 */
export const paidAbroad = (s: Pick<Shipment, "advanceSent" | "advanceReceived" | "bankSettled">) => !!s.advanceSent || !!s.advanceReceived || !!s.bankSettled;
/** What became of the money paid abroad on a file cancelled: refunded (day, amount), or the goods to be imported by a day. */
export const paidOutcomeOf = (s: Pick<Shipment, "paidOutcome"> | undefined) => s?.paidOutcome;

// -- a set presented to a bank
/** When the set was presented to the bank (none: still a draft). */
export const presentedOn = (set: Pick<BankSet, "presentedAt"> | undefined) => set?.presentedAt;
/** The set that replaced this one, once its documents were corrected and presented again. */
export const replacementOf = (set: Pick<BankSet, "replacedBy"> | undefined) => set?.replacedBy;
/** The bank's acts on the set, in order, each with its reference (the decision is the bank's). */
export const actsOf = (set: Pick<BankSet, "acts"> | undefined) => set?.acts;
/** The bank's latest act of a kind on a set: a collection is presented, and goes unpaid, again on the seller's new terms,
 * and its page says where it stands now (manual run E6, F20: the first "unpaid" and the first request showed after the
 * second). */
/**
 * Whether the bank released a set's documents to the importer: against its payment, its acceptance of the draft (or the
 * accepted draft paid), or on the seller's instruction to release them to it, free of payment or against another sum
 * (URC 522 Arts. 7, 26). The one rule every reader of "the importer has the documents" uses (manual run E6, F21: released
 * free of payment, the importer was still told to pay the bank for them).
 */
export const releasedToImporter = (set: Pick<BankSet, "acts" | "instruction"> | undefined) =>
  !!set?.acts?.some((x) => x.kind === "released" || x.kind === "accepted" || x.kind === "paid" || (x.kind === "delivered" && !!set.instruction?.drawee));
export const lastAct = <K extends BankAct["kind"]>(set: Pick<BankSet, "acts"> | undefined, kind: K) => set?.acts?.findLast((x) => x.kind === kind);
/** The bank's advice to the importer (the amount it asks, the day to pay by). */
export const adviceOf = (set: Pick<BankSet, "advice"> | undefined) => set?.advice;
/** The drawee's answer at the draft's maturity under D/A: the record. */
export const maturityAnswer = (set: Pick<BankSet, "atMaturity"> | undefined) => set?.atMaturity;
/** It pays at maturity (true), it doesn't (false), no answer yet (undefined). */
export const paysAtMaturity = (set: Pick<BankSet, "atMaturity"> | undefined) => set?.atMaturity?.pay;
/** The bank's receipt of the set, with its reference. */
export const receivedOf = (set: Pick<BankSet, "received"> | undefined) => set?.received;
/** The paper originals' receipt by the bank, under eUCP with paper beside the electronic records. */
export const paperInOf = (set: Pick<BankSet, "paperIn"> | undefined) => set?.paperIn;
/** The paper originals sent to the bank by courier. */
export const setOriginalsSent = (set: Pick<BankSet, "originalsSent"> | undefined) => set?.originalsSent;
/** The applicant's answer on the discrepancies: the record. */
export const waiverOf = (set: Pick<BankSet, "waiver"> | undefined) => set?.waiver;
/** It waives them (true), it doesn't (false), no answer yet (undefined). */
export const waives = (set: Pick<BankSet, "waiver"> | undefined) => set?.waiver?.waive;
/** The seller's instruction on documents left unpaid or unaccepted (URC 522): the record. */
export const instructionOf = (set: Pick<BankSet, "instruction"> | undefined) => set?.instruction;
/** What it instructs: return the documents, release them free of payment, hold them, protest. */
export const instructionKind = (set: Pick<BankSet, "instruction"> | undefined) => set?.instruction?.kind;
/** The bank declined to handle the set, with its reason. */
export const bankDeclined = (set: Pick<BankSet, "declined"> | undefined) => set?.declined;
/** What the presentation is short of, and its sending later: the record. */
export const shortOf = (set: Pick<BankSet, "short"> | undefined) => set?.short;
/** The documents it was short of, sent on by courier. */
export const shortSent = (set: Pick<BankSet, "short"> | undefined) => set?.short?.sent;
/** Those documents received by the bank. */
export const shortIn = (set: Pick<BankSet, "short"> | undefined) => set?.short?.in;
/** The documents the bank kept when it returned the rest. */
export const keptOf = (set: Pick<BankSet, "kept"> | undefined) => set?.kept;
/** Presented by Sila as the documents came in, the seller having set the file to. */
export const autoPresented = (set: Pick<BankSet, "auto"> | undefined) => !!set?.auto;
/** The seller's amendment to its instruction (the amount, the charges). */
export const amendedOf = (set: Pick<BankSet, "amended"> | undefined) => set?.amended;
/** When the seller last reminded the bank. */
export const remindedOn = (set: Pick<BankSet, "remindedAt"> | undefined) => set?.remindedAt;

/** In the view of a party that doesn't see the banks' sets (the line, the forwarder): the file's documents in one. */
export const docsInBankSets = (s: Pick<Shipment, "inBankSets"> | undefined) => s?.inBankSets ?? [];
/** A document of the file that went to a bank in a set (as the sets show it, or the view says where they aren't seen). */
export const inBankSet = (st: { bankSets?: Pick<BankSet, "shipment" | "docs">[] }, s: Pick<Shipment, "id" | "inBankSets">, id: string) =>
  (st.bankSets ?? []).some((x) => x.shipment === s.id && x.docs.includes(id)) || docsInBankSets(s).includes(id);

// -- a document's amendment (a credit's)
/** The amendment a document carries (a credit's), with its number and the beneficiary's answer. */
export const amendmentOf = (d: Pick<Doc, "amendment"> | undefined) => d?.amendment;
/** Its answer: pending, accepted, rejected; and `presented` where the seller accepted it by presenting (UCP 600 Art. 10(c)). */
export const amendmentAnswer = (d: Pick<Doc, "amendment"> | undefined) => d?.amendment?.presented ? "presented" as const : d?.amendment?.state;
/** Its answer: pending, accepted, rejected. */
export const amendmentState = (d: Pick<Doc, "amendment"> | undefined) => d?.amendment?.state;
