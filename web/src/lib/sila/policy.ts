import { HOME } from "./home";
import { agencyScope, forAgency } from "./agency";
import { isHome } from "./home";
import { advancePending, adviceDue, bankFixed, awaitingOriginals, creditConfirmed, creditOf, docsWithBank, eucp, importerAsk, nextActs, proformaPending, shortDue, shortOwed, unpaidInstruction, unpaidInstructionKind } from "./bank";
import { hasAgent, PAPER_TYPES, papersFor, sellerCarries, TRANSPORT_ITEMS, billRow, MODE_DOCS } from "./catalog";
import { carriageBooker } from "./incoterms";
import { LIBRARY } from "./library";
import { lineOf } from "./tariff";
import { openWith, postNamed, amendmentsWaiting, preferenceRows, saleDocIn, askedOnly, earlierContract, toFill, askersOf, beingPrepared, billsOut, collectingOf, customsReview, customsSide, reviewStands, declarationOf, declStage, docOf, exemptible, filedInCustoms, fileParties, handable, handedBy, hasArrived, isAsk, isClosed, isDeclared, isDone, isOpen, isReleased, namedParties, orderBill, orderOf, owedBy, paperBills, partiesOf, priceDecision, reachedCustomsAt, releaseOf, sharedWithCustoms, strangersOn, tripDocs } from "./engine";
import { afterFilingOn, agenciesAct, clock, inSandbox } from "./env";
import { homeDay } from "../format";
import type { Bi } from "../i18n";
import { eblReady } from "./kyb";
import { certsToBank, originalsExpected, originalsOwed } from "./originals";
import { billAmendAsked, billIssuer, billShipper, originalsBackFrom, originalsReceived, originalsSentOut, eblActedBy, eblActive, straightEblHeldBy, eblFile, eblHolderOf, eblOnFile, eblParties, guaranteeBank, guaranteeOut, guaranteeStage, holdsActiveEbl, isEbl, issuedBillDoc } from "./bills";
import { isAdmin, isLicensed } from "./roles";
import { feeOn } from "./finance";
import type { BankSet, ChecklistItem, Doc, DocType, DutyBasis, JoinAsk, JoinLink, Mandate, Org, Payment, Person, RegChange, Shipment, State, Verification, Ws } from "./types";
import { DUTY_BASES, financeable, throughBanks } from "./types";
import { bankAtWork, bankSpace, clientOffSila, CUSTOMS, importerSide, othersSent, runsForClient, seesDoc, sendsAsOwner, sentFromFile, getsLater, usersOf } from "./view";
import { listIn, ruOf } from "../i18n";
import { msg, renderBi } from "./msg";
import { addedPoint, askerOpened, brokerAskOpen, docIn, fromQuestion, refusingBank, replacedIn, requestOpen, requestOpened, rowAskedBy, rowDoc, rowDocId, rowSharedWith, sentBack, toAskOf, toSend } from "./rows";
import { brokerAskedOn, brokerAwaited, clearanceNaming, clearanceOf, clearanceParty, dealBehind, isCancelled, orderAnswer, orderAnswered, orderChange, sentOutOfView } from "./stage";
import { actsOf, advanceSentOf, adviceOf, bankDeclined, bankHoldOf, bankReleaseOf, bankSettledAt, cancelAccepted, cancelAnswer, cancelOutcome, cancelSent, collectingAnswer, collectionAnsweredBy, collectionRecordedForBank, creditCancelled, creditCancelOf, financingAnswer, financingOf, holdingBank, holdReleased, inBankSet, instructionOf, paperInOf, receivedOf, replacementOf, setOriginalsSent } from "./money";

/** A party in the trade chain outside the importer's side and the government: a supplier, forwarder, line, agent or bank. */
export const inChain = (st: Pick<State, "orgs">, org: string) => {
  const o = st.orgs[org];
  return !!o && !(o.kind === "broker" || o.kind === "customs" || o.kind === "agency" || o.kind === "operator" || (o.kind === "trading" && o.profile === "importer"));
};
/**
 * Works from request links: a party in the chain with no account on Sila. Once it claims one, what it is asked goes to
 * its desk, with an e-mail saying what is asked, and no more links. A bank acts on a file through its exchange space,
 * account or not.
 */
export const byLink = (st: Pick<State, "orgs">, org: string) => inChain(st, org) && (!st.orgs[org].member || st.orgs[org].kind === "bank");

/**
 * Who may do what (research/22 §4). Every action in the store checks these before it changes anything, the screens
 * use the same rules to offer an action, and the backend enforces the same table on every request. An actor is a
 * person acting for their company (or, at customs, for their post).
 */
/** who acts: a person at a company; `link` when they act from a request link, not a seat (SR-19) */
export type Actor = { org: string; person: string; link?: true };
/** The commands a contact on a request link may send, on the link's own file: the server's registry and the core
 * read this one list (SR-19). Everything else needs a seat: a company's team, its partners, its settings. */
export const LINK_COMMANDS: ReadonlySet<string> = new Set([
  "openedLink", "sendCreditCancel", "answerCreditCancel", "recordCreditCancel", "updateDates", "addInvoice",
  "dropInvoice", "submitDocument", "addDocument", "resolveReview", "makeBankSet", "presentBankSet",
  "presentAsTheyAre", "answerOrder", "answerOrderChange", "declineRequest", "answerCollection", "recordBankAct",
  "sendAdvice", "answerAmendment", "confirmPayment", "markPaid", "openAsked", "answerFinancing", "returnGuarantee",
  "cancelGuarantee", "sendOriginals", "sendSetOriginals", "receiveOriginals", "setCollectionTerms",
  "instructCollection", "declineCredit", "declineAmendment", "releaseGoods", "instructBankOnGoods", "askLine",
  "nameForwarder", "askDocument", "withdrawAsk", "shareAsk", "sendDoc", "setCarriage", "releaseByTelex", "handOver",
  "takeBack", "nameBroker", "startBl", "saveBl", "sendBlForCheck", "answerBl", "issueBl", "endorseEbl",
  "transferEbl", "nameSellerBank", "answerSurrender", "endBlAmendment", "pickAccount", "sendMessage", "readMessages",
  "giveKyb",
]);
/**
 * The commands on a request link that speak for the company the link went to, and aren't signed: a message, its dates, a
 * payment it confirms, its originals, a telex release, a handover, the carriage, its answer to an order. Whoever holds
 * the link (the importer who forwarded it, too) doesn't say them for it: the browser proves the company's mailbox once,
 * with the code Sila e-mails there, as a signed act does (server routes/api.ts; audit 29.12, BS-08; 63-ФЗ ст. 9).
 */
export const LINK_SPEAKS: ReadonlySet<string> = new Set([
  "sendMessage", "updateDates", "confirmPayment", "markPaid", "sendOriginals", "sendSetOriginals", "receiveOriginals",
  "releaseByTelex", "handOver", "takeBack", "setCarriage", "answerOrder", "answerOrderChange", "declineRequest",
]);
type St = Pick<State, "orgs" | "people" | "mandates" | "docs">;
/** The desk a company works at, by its kind: the trade's companies (an importer, a supplier, a forwarder, a carrier, a
 * bank) all at the trade desk. One function: the server's sign-in and the rules read it. */
export const deskOfKind = (k: Org["kind"] | undefined): Ws => (k === "broker" ? "broker" : k === "customs" ? "customs" : k === "agency" ? "agency" : k === "operator" ? "admin" : "trade");
const AT_TRADE: readonly Ws[] = ["trade"], AT_FILE: readonly Ws[] = ["trade", "broker"], AT_IMPORTER_SIDE: readonly Ws[] = ["trade", "broker"];
const AT_BROKER: readonly Ws[] = ["broker"], AT_CUSTOMS: readonly Ws[] = ["customs"], AT_AGENCY: readonly Ws[] = ["agency"], AT_GOV: readonly Ws[] = ["customs", "agency"], AT_SILA: readonly Ws[] = ["admin"];
const sentFrom = (desks: readonly Ws[], ...names: string[]) => names.map((n) => [n, desks] as const);
/**
 * Who sends each command, by the desk its company works at (deskOfKind). The server's registry lets a person's command in
 * only from these desks, and the rules check every command they let through against the same table (actions.ts COMMANDS):
 * a step the rules allow from a desk this table leaves out fails the walks, not a person at the server (RC-A,
 * docs/build/CONSOLIDATION.md; manual broker run F16). A command not here is a company's own team and settings (its
 * members, its e-mails, its messages), sent from any desk; one only the server sends is the server's (registry `system`).
 */
export const COMMAND_DESKS: ReadonlyMap<string, readonly Ws[]> = new Map<string, readonly Ws[]>([
  // The trade's companies in their own part on the file: the importer, the supplier, the forwarder, the carrier or its agent, a bank
  ...sentFrom(AT_TRADE,
    "sendCreditCancel", "answerCreditCancel", "recordCreditCancel", "makeBankSet", "presentBankSet", "presentAsTheyAre",
    "answerOrder", "answerOrderChange", "answerCollection", "recordBankAct", "sendAdvice", "answerAmendment",
    "confirmPayment", "cancelGuarantee", "sendSetOriginals", "receiveOriginals", "setCollectionTerms",
    "instructCollection", "declineCredit",
    "declineAmendment", "releaseGoods", "instructBankOnGoods", "nameForwarder", "arrangeClearance", "handOver",
    "takeBack", "nameBroker", "startBl", "saveBl", "sendBlForCheck", "answerBl", "issueBl", "nameSellerBank",
    "answerBrokerAsk", "appointBroker", "appointBrokerByEmail", "chooseBroker", "setMandateSharing", "inviteBroker",
    "setCustomsCode", "addAccount", "pickAccount", "giveKyb", "requestInvoice"),
  // A party to the file: one of the trade's companies, or the file's broker (a document it sends, a request it made, a date it moves)
  ...sentFrom(AT_FILE,
    "openedLink", "createShipment", "assignFile", "correctDetails", "cancelShipment", "recordExemption", "notListed", "isListed",
    "listedAgain", "setDevice", "nameFile", "chooseProducts", "setProformaServes", "setPurpose", "declareWithoutPreference", "deleteShipment", "setShared",
    "releaseDocuments", "requestItems", "updateDates", "addInvoice", "chooseSender", "dropInvoice", "answerQuestion",
    "passOn", "askOptional", "takeTripDoc", "submitDocument", "addDocument", "resolveReview", "nameSupplier",
    "withdrawOrderChange", "declineRequest", "recordEarlyRelease", "openAsked", "sendOriginals", "returnOriginals",
    "askLine", "askForOrder", "askDocument", "withdrawAsk", "shareAsk", "sendDoc", "setCarriage", "releaseByTelex",
    "endorseEbl", "transferEbl", "surrenderEbl", "eblToPaper", "answerSurrender", "askAmendment", "endBlAmendment",
    "returnItem", "recordStep", "endMandate", "renewPaper", "addPaper", "inviteOrg", "setContact", "reissueLink",
    "changeEmail", "closeCompany", "sendEblAway", "attachEbl", "surrenderElsewhere", "askSurrender"),
  // The importer, or its broker running the file for a client off Sila (view.ts importerSide, ТК ЕАЭС ст. 405)
  ...sentFrom(AT_IMPORTER_SIDE,
    "setDistribution", "reuseContract", "recordDutyExempt", "receiveBills", "recordRelease",
    // (the importer's word to its bank and the bank's acts it records: on a client's file the broker runs, the broker's;
    // the owner, 18 December)
    "shareWithBank", "closeBankSpace", "nameBank", "askAnotherBank", "answerWaiver", "markPaid", "confirmPriceChange",
    "honourCollection", "refuseCollection", "recordBankRelease", "recordCollectionAnswer", "askFinancing", "answerFinancing", "recordGuarantee",
    "returnGuarantee", "returnGuaranteeToBank"),
  // The customs representative
  ...sentFrom(AT_BROKER,
    "confirmCodes", "askImporter", "prepareDeclaration", "approveDeclaration", "chooseValuationMethod", "stateDeclarationBoxes", "recordFiled",
    "recordFilingUndone", "recordBrokerContract", "inviteClient", "recordClient", "acceptAppointment",
    "declineAppointment", "acceptShipment", "declineShipment"),
  // Customs
  ...sentFrom(AT_CUSTOMS,
    "viewPack", "markReviewed", "undoReview", "openJoinLink", "closeJoinLink", "decideJoin"),
  // Customs or an agency, asking on the declaration
  ...sentFrom(AT_GOV,
    "askQuestion", "askDocuments"),
  // What the customs system shows after the filing: customs, or the file's broker
  ...sentFrom(["customs", "broker"],
    "recordAfterFiling"),
  // A reply in a question's conversation: the importer's side and the officer who asked
  ...sentFrom(["trade", "broker", "customs", "agency"],
    "replyQuestion"),
  // An agency (switched off in the MVP)
  ...sentFrom(AT_AGENCY,
    "setBackstop", "viewAgencyFile", "markAgencyChecked", "planAgency", "recordOutcome"),
  // Sila's own team
  ...sentFrom(AT_SILA,
    "clearFiles", "addOrg", "addPersonAt", "deleteAccountOf", "removePersonAt", "renamePersonAt", "decideVerification",
    "checkByHand", "decideAlert", "suspendOrg", "removeOrg", "reviewFinding", "editOrg", "addRule", "toggleRule",
    "recordTopUp", "recordRefund", "saveSeller", "setBilling", "decideRegChange", "reviewRegAnalysis", "publishBan", "liftBan"),
]);
/** and the banks' sets, where the party sees them (a view says which documents are in one where it doesn't) */
type StB = St & Partial<Pick<State, "bankSets">>;
const TRANSPORT_TYPES: DocType[] = MODE_DOCS;

const kind = (st: St, a: Actor) => st.orgs[a.org]?.kind;
const person = (st: St, a: Actor) => {
  const p = st.people[a.person];
  return p && p.org === a.org && !p.left ? p : undefined;
};

/** The file's importer or its broker records what follows the declaration, once it is filed (ending.ts). */
/**
 * A transport document covering several invoices: the importer, its broker or the supplier adds the next invoice (with
 * its packing list) while the declaration isn't approved yet.
 */
/** Still with the bank: the documents not released yet. */
const notReleased = (s: Shipment) => !bankSettledAt(s) && !bankReleaseOf(s) && !holdReleased(s);
/** The importer asks its bank to finance the goods, or changes or withdraws it, while the bank hasn't granted it. */
/**
 * The financing is chosen once, with the file's set-up, and stays fixed (the owner, 3 November): the importer picks it on
 * the payment screen as it opens the file. On a file its broker opened for it (a broker doesn't choose the client's
 * financing) the importer chooses it once, before the supplier has answered the order.
 */
export const canAskFinancing = (st: St, s: Shipment, a: Actor) => !isCancelled(s) && !isClosed(s) && a.org === importerSide(st, s) && !!person(st, a)
  && financeable(s) && notReleased(s) && !financingOf(s) && s.createdBy !== s.importer && !orderAnswer(s);
/** The bank's decision on it: by the bank itself, or by the importer from the bank's letter, under the bank's reference. */
export const canAnswerFinancing = (st: St, s: Shipment, a: Actor) => !isCancelled(s) && !!financingOf(s) && !financingAnswer(s) && !!s.bank && notReleased(s)
  && !!person(st, a) && (a.org === s.bank || a.org === importerSide(st, s));

/**
 * The importer or its broker adds another supplier's invoice to the file: goods bought from several suppliers, loaded
 * together. Not under a credit or a collection (one beneficiary, one drawer), and before the declaration is approved.
 */
export const canAddSupplier = (st: St, a: Actor, s: Shipment) => !isCancelled(s) && !isClosed(s) && beingPrepared(s)
  && onImporterSide(s, a.org) && !!person(st, a) && !!s.exporter && ["open", "advance", "ncv"].includes(s.payment ?? "");
/**
 * What the importer may have another supplier send: a certificate its goods need (a conformity, health or analysis
 * certificate, an inspection), or the weight certificate. Not an invoice's own papers, which each supplier sends with its
 * invoice, nor what covers the whole shipment (the transport document, the insurance), the file's supplier's.
 */
export const senderChoosable = (s: Shipment, it: ChecklistItem) => !it.part && !fromQuestion(it) && isOpen(it) && !docIn(it)
  && [s.exporter, ...(s.suppliers ?? [])].includes(it.owner) && (CERTIFICATES.has(it.type) || it.type === "WEIGHT");
const CERTIFICATES = new Set(LIBRARY.filter((e) => e.family === "certificates").map((e) => e.type));
/** With several suppliers on the file, the importer or its broker says which of them sends a document still to send. */
export const canChooseSender = (st: St, a: Actor, s: Shipment) => !isCancelled(s) && !isClosed(s) && onImporterSide(s, a.org) && !!person(st, a) && (s.suppliers?.length ?? 0) > 0;
export const canAddInvoice = (st: St, a: Actor, s: Shipment) => !isCancelled(s) && !isClosed(s) && beingPrepared(s)
  && [s.importer, s.broker, s.exporter].includes(a.org) && (!!person(st, a) || a.org === s.exporter);
/** An added invoice taken off: by the importer's side, or by the supplier its own (never another supplier's: engine.ts
 * strangersOn), while nothing is sent for it (actions.ts dropInvoice). */
export const canDropInvoice = (st: St, a: Actor, s: Shipment, part: number) => canAddInvoice(st, a, s)
  && (a.org !== s.exporter || s.checklist.filter((i) => i.part === part).every((i) => i.owner === a.org));
export const canRecordStep = (st: St, a: Actor, s: Shipment) => afterFilingOn() && declStage(s) !== "approved" && isDeclaredState(s) && !isCancelled(s) && !!person(st, a) && (a.org === s.importer || a.org === s.broker);
const isDeclaredState = (s: Shipment) => filedInCustoms(s);

/** The head of an agency's desk: an admin of the agency. */
export const canSetBackstop = (st: St, a: Actor) => agenciesAct() && kind(st, a) === "agency" && isAdmin(person(st, a));

/** Sila's own staff. */
export const isSila = (st: St, a: Actor) => kind(st, a) === "operator" && !!person(st, a);
/**
 * On the file: its supplier, forwarder, shipping agent, importer or broker, the line asked to issue its bill of lading,
 * or the party the importer left the customs clearance to.
 */
export const isParty = (s: Shipment, org: string) => partiesOf(s).includes(org) || s.line === org || clearanceParty(s) === org;
/**
 * The party the importer left the customs clearance to hasn't named the brokerage yet, and the file has none: the
 * importer may still choose one itself, which settles it.
 */
export const clearanceOpen = (s: Shipment) => !!clearanceOf(s) && !clearanceNaming(s) && !s.broker && !brokerAwaited(s) && !isCancelled(s) && !isDeclared(s);
/** That party names the brokerage that clears the shipment (actions.ts nameBroker). */
// ---- who may act: one rule each, read by the action and by the button that offers it (server/scripts/check-facts.mjs
// who-inline: a refusal of who may act is never written in the action itself)
/** The importer itself, by one of its own people: who opens, shares, cancels and closes on its file, and deals with its own
 * bank and chooses its broker. Its part on the file (its documents, what customs asks it) is whoever stands for it,
 * view.ts importerSide: its broker on a client's file it runs off Sila, which acts for it before customs (ТК ЕАЭС ст.
 * 405), never with its bank. */
export const actsAsImporter = (st: St, s: Pick<Shipment, "importer">, a: Actor) => a.org === s.importer && !!person(st, a);
/** Acts as the importer on its file: the importer, or its broker running the file for a client off Sila (view.ts
 * importerSide), which records the client's word to its bank and the bank's acts under the bank's reference. */
export const standsForImporter = (st: St, s: Pick<Shipment, "importer" | "broker">, a: Actor) => a.org === importerSide(st, s) && !!person(st, a);
export const actsAsSeller = (st: St, s: Pick<Shipment, "exporter">, a: Actor) => a.org === s.exporter && !!person(st, a);
/** The bill of lading is the party's to arrange and issue: its row on the file is asked of it. */
export const ownsBill = (s: Shipment, a: Actor) => billRow(s)?.owner === a.org;
/** Who names the shipping line on the file: the forwarder organising the carriage, else whoever contracts it under the
 * terms (Incoterms 2020 A4/B4; under an F rule the buyer nominates the vessel, B10). */
export const lineNamer = (s: Pick<Shipment, "forwarder" | "line" | "incoterm" | "importer" | "exporter">) =>
  s.forwarder && s.forwarder !== s.line ? s.forwarder : carriageBooker(s);
/** Names the line that issues the bill of lading: the party the bill is asked of, or the one that books the carriage,
 * and the importer's broker for it, which runs the file for its client (the owner, 21 December 2026; audit R2-36). */
export const namesLine = (s: Shipment, a: Actor) => ownsBill(s, a) || a.org === lineNamer(s) || (lineNamer(s) === s.importer && onImporterSide(s, a.org));
/** Its control on the file's page: while no line is named and the bill is still to come. */
export const canNameLine = (st: St, s: Shipment, a: Actor) => isLive(s) && !s.line && !!billRow(s) && isOpen(billRow(s)!) && !!person(st, a) && namesLine(s, a);
/** Issues an eBL in Sila: a shipping line, or a forwarder for its own house bill. */
export const issuesEbl = (st: St, a: Actor) => kind(st, a) === "carrier" || st.orgs[a.org]?.profile === "forwarder";
/** Records sending the originals: whoever holds them, by one of its own people, until customs releases the goods. */
export const canSendOriginals = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) => originalsExpected(st, s, a.org)?.from === a.org && !!person(st, a);
/** Appoints a customs broker, for one file or for all: a trading company. */
export const appointsBroker = (st: St, a: Actor) => kind(st, a) === "trading";
/** Invites its customs broker by e-mail: an importer. */
export const invitesBroker = (st: St, a: Actor) => kind(st, a) === "trading" && st.orgs[a.org]?.profile === "importer";
/** Invites its clients: a customs brokerage. */
export const invitesClients = (st: St, a: Actor) => kind(st, a) === "broker";
/** A brokerage records a client it holds a contract with as its customs representative, signed outside Sila. */
export const recordsClients = (st: St, a: Actor) => kind(st, a) === "broker" && !!person(st, a);
/**
 * Who opens a shipment for an importer: the importer itself, or its customs representative under its appointment in
 * force, which acts in the declarant's name under their contract (ТК ЕАЭС ст. 401, 405) and may run the file for it.
 */
export const opensFor = (st: St, a: Actor, importer: string) => !!person(st, a)
  && (importer === a.org ? kind(st, a) !== "broker" : kind(st, a) === "broker" && st.mandates.some((m) => m.importer === importer && m.broker === a.org && m.state === "active"));
/**
 * What a file for `importer` may be opened on: anything; for a client its broker runs off Sila, any payment, under a bill
 * on paper or a waybill. The broker acts for its client before customs (ТК ЕАЭС ст. 405) and runs the file in its place
 * (the owner, 18 December: the broker runs its client's shipments in full): it sends what the client gives it, and on a
 * credit or a collection it records the client's word to its bank and the bank's acts under the bank's reference, as the
 * applicant's (UCP 600 Art. 2) and the drawee's (URC 522 Art. 3) acts stay the client's own with its bank. Title by an eBL
 * passes only between companies Sila has verified (docs/build/CONSOLIDATION.md, step 8). The opening and its form read
 * this.
 */
export const opensOn = (st: Pick<State, "orgs" | "mandates">, importer: string, d: { payment?: Payment; billKind?: string }) =>
  !clientOffSila(st, importer) || d.billKind !== "ebl";
/** Changes what a standing appointment consents to: its importer. */
export const canSetMandateSharing = (m: { importer: string }, a: Actor) => m.importer === a.org;
/** Ends a standing appointment, or withdraws or declines one asked: either side of it. */
export const canEndMandate = (m: { importer: string; broker: string }, a: Actor) => m.importer === a.org || m.broker === a.org;
/** Records its contract with the importer as customs representative on an appointment in force: the broker's people (RL-07). */
export const canRecordBrokerContract = (m: Pick<Mandate, "broker" | "state">, a: Actor) => m.broker === a.org && m.state === "active";
/** Shares a document asked of a company: whoever sends it, or whoever asked for it once it is in. */
export const canShareAsk = (it: Pick<ChecklistItem, "owner" | "asker" | "doc">, a: Actor) => a.org === it.owner || (a.org === it.asker && docIn(it));
/** Withdraws a document it asked of a company: whoever asked, while it isn't sent. */
export const canWithdrawAsk = (it: Pick<ChecklistItem, "addedBy" | "asker" | "doc" | "state">, a: Actor) => rowAskedBy(it, a.org) && !docIn(it) && isOpen(it as ChecklistItem);
/** A document a bank put on the file: a credit its bank issued, an advice, a guarantee. */
export const fromBank = (st: Pick<State, "orgs" | "docs">, docId?: string) => !!docId && st.orgs[st.docs[docId]?.submittedBy ?? ""]?.kind === "bank";
/** A credit its bank issued: what the applicant asks of it is an amendment, never a correction (UCP 600, Art. 10). */
export const bankCredit = (st: Pick<State, "orgs" | "docs">, it: Pick<ChecklistItem, "type" | "doc">) => it.type === "LC" && fromBank(st, rowDocId(it));
/** Surrenders, passes on, attaches or asks paper for an eBL: its holder. */
export const holdsEbl = (d: Pick<Doc, "ebl">, a: Actor) => eblHolderOf(d) === a.org;
/** Works on the bill of lading drafted in Sila, and issues it: its issuer. */
export const issuesTheBill = (s: Pick<Shipment, "bl">, a: Actor) => billIssuer(s) === a.org;
/** Checks the draft bill of lading: its shipper. */
export const checksDraftBill = (s: Pick<Shipment, "bl">, a: Actor) => billShipper(s) === a.org;
/** Asks the issuer to amend an issued bill: the active eBL's holder, or on paper the importer or its broker. */
export const asksBillAmendment = (st: St, s: Shipment, a: Actor) => {
  const d = issuedBillDoc(st, s);
  return !!d && (isEbl(d) ? holdsActiveEbl(d, a.org) : a.org === s.importer || a.org === s.broker);
};
/** Confirms the goods' codes for the declaration: the file's broker. */
export const isFileBroker = (s: Pick<Shipment, "broker">, a: Actor) => !!s.broker && a.org === s.broker;
/** Takes back sending its own documents from a company it handed them to: the company that handed them, by its people. */
export const takesBack = (st: St, s: Pick<Shipment, "handedTo">, a: Actor) => !!person(st, a) && handedBy(s, a.org);
/** Changes its company's team (adds, changes access, removes) or closes its account: an admin of the company. */
export const isTeamAdmin = (st: St, a: Actor) => isAdmin(person(st, a));
/** Someone on the actor's own team, still on it. */
export const onTeam = (st: St, a: Actor, personId: string) => { const p = st.people[personId]; return !!p && !p.left && p.org === a.org; };
/** Changes a colleague's access or removes them: an admin, for someone else on the team (never its own access). */
export const changesAccess = (st: St, a: Actor, personId: string) => isTeamAdmin(st, a) && onTeam(st, a, personId) && personId !== a.person;
/** Sets a customs post's notice: the head of that post. */
/** Confirms or corrects what Sila read on a document: its sender. */
export const confirmsReading = (d: Pick<Doc, "submittedBy">, a: Actor) => d.submittedBy === a.org;
/** Keeps its accounts and gives what verifies it on Sila: a foreign supplier, which Sila verifies this way. */
export const verifiedAsSupplier = (st: St, a: Actor) => !!st.orgs[a.org]?.kyb;

/** Names another company by its e-mail (a new supplier, forwarder, or a company asked for a document): someone working at a
 * company in the trade, never customs, an agency or Sila's own team. */
export const namesCompany = (st: St, a: Actor) => !!person(st, a) && !["customs", "agency", "operator"].includes(kind(st, a) ?? "");

/** Sends a document on the file to another company on it: one that sees the document. */
export const canSendDoc = (st: St, s: Shipment, a: Actor, doc: string) => seesDoc(st, s, a.org, doc);

/** Naming the file for one's own screens (actions.ts nameFile): whoever runs it, the importer or the broker running it
 * for its client off Sila (the owner, 31 December). */
export const canNameFile = (st: St, s: Shipment, a: Actor) => !!person(st, a) && !a.link && importerSide(st, s) === a.org;
export const canNameBroker = (s: Shipment, a: Actor) => clearanceOpen(s) && clearanceParty(s) === a.org;
/** The buyer's side of the file: the importer and its broker. */
export const onImporterSide = (s: Shipment, org: string) => org === s.importer || org === s.broker;
/**
 * Customs marks the file reviewed (an internal mark for its own officers, changing no step, term or status of anyone
 * else's): while the file is at its desk and the goods aren't released, before or after they arrive; once, until what
 * it covered changes. The button reads it as the command does.
 */
export const canMarkReviewed = (st: St, a: Actor, s: Shipment) => customsSees(st, a, s) && !isCancelled(s) && !reviewStands(s) && !isReleased(s);
/** The officer who marked a file reviewed before arrival takes the mark back, the same day in Russia (a slip; the owner, 1 November). */
export const canUndoReview = (s: Shipment, a: Actor) =>
  !!customsReview(s) && customsReview(s)!.by === a.person && !isCancelled(s) && homeDay(customsReview(s)!.at) === homeDay(new Date(clock()).toISOString())
  // (a review before arrival, taken back only while the declaration isn't filed: manual runs M5 and M10, the mark still
  // offered back beside "Released")
  && !declarationOf(s).tempNo && !releaseOf(s);
/**
 * A company off the importer's side (the supplier, the forwarder, the line, the agent) is done with a file once nothing
 * is asked of it: every document it owes is in, the order and any change to it are answered, and the seller has no
 * payment left to confirm or to be paid through the banks. Its own lists keep the file until then, and no longer: what
 * becomes of the goods after its part is the importer's (the owner, 1 November: under the Incoterms rule, the seller's
 * part ends with its obligations). On the importer's side, a file is done when it is (isDone).
 */
/**
 * A document the forwarder the seller named sends for it, the seller contracting the carriage: still the seller's to
 * see through, on its list, in its wait and in whether its part is done (one test for each: manual run 8, M120).
 */
export const sentForSeller = (s: Pick<Shipment, "exporter" | "forwarder" | "incoterm">, org: string, i: Pick<ChecklistItem, "owner" | "question">) =>
  org === s.exporter && !!s.forwarder && sellerCarries(s.incoterm) && i.owner === s.forwarder && !fromQuestion(i);
export const partDone = (s: Shipment, org: string) => {
  if (onImporterSide(s, org) || isDone(s)) return isDone(s);
  if (s.checklist.some((i) => owedBy(s, org, i) && isOpen(i))) return false;
  // (the agent that delivered against the bank's shipping guarantee holds it until an original bill is handed in)
  if (org === s.agent && guaranteeOut(s)) return false;
  if (org !== s.exporter) return true;
  // (the seller contracting the carriage, while the forwarder it named still owes what it sends for it: manual run 8,
  // M120, the supplier read "Everything asked of you is in" with its multimodal bill out)
  if (s.checklist.some((i) => sentForSeller(s, org, i) && isOpen(i))) return false;
  // (an order it hasn't answered while it has sent nothing, or a change to it the importer put to it)
  const order = orderOf(s);
  if ((!order && !dealBehind(s) && !s.checklist.some((i) => i.owner === org && docIn(i))) || !!orderChange(s)) return false;
  if (s.payment === "advance" && advancePending(s)) return false;
  return !(throughBanks(s) && !bankSettledAt(s));
};
/** The file's broker, acting through an authorised signatory (approving a declaration). */
export const isLicensedOn = (st: St, a: Actor, s: Shipment) => a.org === s.broker && isLicensed(person(st, a));

/**
 * The file reached the post: the importer consents to customs seeing it before arrival, and customs was sent the
 * documents it uses. Consent alone puts nothing on a government desk.
 */
export const atCustoms = (s: Shipment) => sharedWithCustoms(s) && !!reachedCustomsAt(s);
/** The file reached this agency: consented, and the documents it uses were sent to it. */
export const atAgency = (s: Shipment, org: string) => sharedWithCustoms(s) && !!customsSide(s).agencies?.includes(org);
/** Customs sees a file that reached it: every officer, at whichever post it arrives (their own post is where they start). */
export function customsSees(st: St, a: Actor, s: Shipment) {
  return kind(st, a) === "customs" && !!person(st, a) && atCustoms(s);
}
/**
 * Recording, by choice, what customs decided after the filing as the customs system shows it (the examination, the release): an
 * officer at customs, or the file's broker, which filed the declaration there and follows it (docs/adr/0028).
 */
/**
 * The goods released by customs, marked by the importer, or by its broker, which sees the release in its declarant
 * software first (the owner, 6 November; 21 December 2026, audit Obs-17j): the importer's goods, its file to close. Once its
 * broker approved the declaration, which is filed in the customs system from there; the number that system gives is the
 * broker's to record if it wants, and nothing waits on it.
 */
export const releaseDue = (st: St, a: Actor, s: Shipment) => (declStage(s) === "approved" || declStage(s) === "filed") && !releaseOf(s) && !isCancelled(s)
  && onImporterSide(s, a.org) && !!person(st, a);
/** Marked once the goods have arrived: customs releases goods that are here (the owner, 6 November). */
export const canRecordRelease = (st: St, a: Actor, s: Shipment) => releaseDue(st, a, s) && hasArrived(s);
/** Goods released before their declaration was filed, on the declarant's application (ТК ЕАЭС ст. 120): recorded by the
 * importer or its broker while no declaration is filed and none released, once the goods are here (п. 8; QA WL-05). */
export const canRecordEarlyRelease = (st: St, a: Actor, s: Shipment) => !isCancelled(s) && !releaseOf(s) && !filedInCustoms(s) && hasArrived(s)
  && (a.org === s.importer || (!!s.broker && a.org === s.broker)) && !!person(st, a);
export const canRecordAfterFiling = (st: St, a: Actor, s: Shipment) => afterFilingOn() && declStage(s) === "filed" && !isCancelled(s)
  && (customsSees(st, a, s) || (a.org === s.broker && !!person(st, a)));
/** The truck's document for an open row of one buyer's file, from another file of the same truck the importer or its
 * broker sees it on (QA RD-07): the one it may use, if any. */
export const tripDocFor = (st: St & Pick<State, "shipments">, s: Shipment, a: Actor, it?: ChecklistItem) =>
  // (the importer's side adds a document for a party in the chain as procedure.ts addsFor lets it)
  !it || rowDocId(it) || !isOpen(it) || isCancelled(s) || !onImporterSide(s, a.org) || !person(st, a)
  // (a broker running its client's file off Sila takes the truck's papers for the client's rows, as it sends them: view.ts sendsAsOwner)
  || (!sendsAsOwner(st, s, a.org, it.owner) && (it.owner === s.importer || it.owner === s.broker || !inChain(st, it.owner))) ? undefined
    : tripDocs(st, s, it.type).find((x) => seesDoc(st, x.file, a.org, x.doc.id));
/** The importer fills an open contract row from its contract on an earlier file with the same supplier (QA RL-09). */
export const canReuseContract = (st: Pick<State, "docs" | "shipments" | "orgs" | "mandates">, s: Shipment, a: Actor, it?: ChecklistItem) =>
  !!it && it.type === "CONTRACT" && toFill(it) && a.org === importerSide(st, s) && !isCancelled(s) && !!earlierContract(st, s);
/** The importer or its broker says the goods are paid on the supplier's proforma, which is their invoice (or takes it back),
 * while neither the proforma nor the invoice is in, under any payment term (QA RL-09). */
export const canSetProformaServes = (st: St, s: Shipment, a: Actor, it?: ChecklistItem) =>
  (!it || it.type === "INV") && canAnswerListed(st, s, a) && !saleDocIn(s);
/** The file's broker records that its filing came to nothing (registration refused, withdrawn, release refused) while
 * it stands filed and the goods unreleased: not tied to the after-filing records, which are off (QA WL-03). */
export const canUndoFiling = (st: St, a: Actor, s: Shipment) => declStage(s) === "filed" && !releaseOf(s) && !isCancelled(s) && a.org === s.broker && !!person(st, a);
/** An agency sees a file that reached it, while its goods are the agency's. */
export const agencySees = (st: St, a: Actor, s: Shipment) =>
  kind(st, a) === "agency" && !!person(st, a) && atAgency(s, a.org) && !isCancelled(s) && forAgency(st as State, s, st.orgs[a.org]);
/** An agency acting on a file it sees (checking, planning, asking, recording): only where agencies act on Sila (env.ts). */
export const agencyActs = (st: St, a: Actor, s: Shipment) => agenciesAct() && agencySees(st, a, s);
/** The agency's plan for the goods on arrival: where its scheme has a plan step (a body deciding only in its own system has none). */
export const canPlanAgency = (st: St, a: Actor, s: Shipment) => agencyActs(st, a, s) && (agencyScope(st.orgs[a.org])?.paths.length ?? 0) > 0;

/**
 * Correcting the e-mail of a company not on Sila yet (a typo, the wrong person): the company that brought it in. The
 * importer's side for a supplier or forwarder on its files, the importer for the broker it invited, the broker for the
 * client it invited; and only while every file and appointment the company is on is the corrector's, so one company
 * never redirects another's requests. Once the company has registered, its address is its own to change.
 */
export function canChangeEmail(st: Pick<State, "orgs" | "mandates" | "shipments">, a: Actor, org: string) {
  const o = st.orgs[org];
  // (a company on Sila gives its own address; one that hasn't joined has only the one it was brought in with, a typo
  // in it corrected by whoever typed it: the owner, 6 November)
  if (!o || o.member || (o.kind !== "trading" && o.kind !== "broker")) return false;
  const files = st.shipments.filter((s) => !isCancelled(s) && isParty(s, org));
  const mandates = st.mandates.filter((m) => m.state !== "ended" && (m.broker === org || m.importer === org));
  return (files.length > 0 || mandates.length > 0) && files.every((s) => onImporterSide(s, a.org) || s.createdBy === a.org)
    && mandates.every((m) => m.importer === a.org || m.broker === a.org);
}

/** The links open to a company not on Sila yet, on files still going: what "Send a new link" sends again (QA SEC-19). */
export const openLinksTo = (st: Pick<State, "requests" | "shipments">, org: string) =>
  st.requests.filter((r) => r.to === org && requestOpen(r) && st.shipments.some((x) => x.id === r.shipment && !isCancelled(x)));

/** An importer asks for an invoice to top up its balance with Sila (decision В-41): its company's administrator. */
export function canTopUp(st: Pick<State, "orgs" | "people">, a: Actor) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return !!o?.member && o.kind === "trading" && o.profile === "importer" && !!p && p.org === a.org && isAdmin(p);
}
/** Sila's fee and its books (the «Финансы» window): switching the fee, Sila's details, recording payments and refunds.
 * Sila's main administrator and its finance staff only; the rest of Sila's people neither see nor change them (the
 * owner, c8). */
export const canManageFinances = (st: Pick<State, "orgs" | "people">, a: Actor) => {
  const p = st.people[a.person];
  return st.orgs[a.org]?.kind === "operator" && p?.org === a.org && !p.left && (isAdmin(p) || !!p.finance);
};
/**
 * Who answers for a file at a company (the owner, c106): the one its administrator named, or else whoever opened it or
 * first worked it there in Sila (noteWork), while they are on the team. None: the file is everyone's there.
 */
export function handlerOf(st: Pick<State, "people">, s: Pick<Shipment, "workers" | "handler">, org: string): string | undefined {
  const on = (id?: string) => !!id && st.people[id]?.org === org && !st.people[id].left;
  const named = s.handler?.[org];
  return on(named) ? named : (s.workers?.[org] ?? []).find(on);
}
/** A person sees a file of their company's, and hears of it, when it is theirs or no one's there yet; its
 * administrators see every one (the owner, c106). The server reads the same in SQL (projection.ts scopeOf). */
export const seesOwnFile = (st: Pick<State, "people">, s: Pick<Shipment, "workers" | "handler">, p: Pick<Person, "id" | "org" | "admin" | "left">) => {
  const h = handlerOf(st, s, p.org);
  return !h || h === p.id || isAdmin(p as Person);
};
/** Naming who answers for a file at a company: its administrator, on a file still open (the owner, c106). */
/** A bank's, line's or ship agent's first person added by Sila's team opens its account, verified (the owner, 3 November):
 * the act does it and its form says so, from this one rule. */
export const invitationOpensAccount = (o: Pick<Org, "kind"> & Partial<Pick<Org, "member" | "verified">> | undefined) => !!o && (o.kind === "bank" || o.kind === "carrier") && (!o.member || o.verified !== "verified");
/** Who can answer for a company's file (FILE_UI.handler): a named colleague still on the team; the administrator's list
 * of them and its act read this one rule. */
export const answersForFile = (st: St, org: string, personId: string) => { const p = st.people[personId]; return !!p && !p.left && !p.unnamed && p.org === org; };
export const fileTeam = (st: St, org: string) => Object.values(st.people).filter((p) => answersForFile(st, org, p.id));
export const canAssignFile = (st: St, a: Actor, s: Shipment) => !isCancelled(s) && !isClosed(s) && partiesOf(s).includes(a.org) && isTeamAdmin(st, a);
/** What Sila changes across every company for good: removing companies, deleting someone's account, restoring the
 * companies files since cleared worked with. Sila's own administrator, never any of its people (audit 14.12, SR-06). */
export const canChangeEveryCompany = (st: Pick<State, "orgs" | "people">, a: Actor) => st.orgs[a.org]?.kind === "operator" && st.people[a.person]?.org === a.org && isAdmin(st.people[a.person]);
/** An importer's balance and invoices with Sila («Баланс и счета»): every one of its people, once the fee is on or its
 * company has a journal with Sila. */
export function canSeeBalance(st: Pick<State, "orgs" | "people" | "billing" | "finance">, a: Actor) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return !!o?.member && o.kind === "trading" && o.profile === "importer" && !!p && p.org === a.org && (feeOn(st) || (st.billing ?? []).some((e) => e.org === a.org));
}

/** A company on Sila sets the address it is contacted at: any of its own people. */
/** Someone at a trading company takes a partner off its list: only one with no file still moving between them (the owner c39). */
export const canDropPartner = (st: Pick<State, "orgs" | "people" | "shipments">, a: Actor, partner: string) =>
  canSetContact(st, a) && st.orgs[a.org]?.kind === "trading" && partner !== a.org && openWith(st, a.org, partner).length === 0;

export function canSetContact(st: Pick<State, "orgs" | "people">, a: Actor) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return !!o?.member && !!p && p.org === a.org && !p.left && (o.kind === "trading" || o.kind === "broker" || o.kind === "carrier" || o.kind === "bank");
}

/** An importer gives its own taxpayer number (ИНН), which its declarations name it by: any of its people. */
/** The file's tariff lines an exemption on a basis may cover: under Minpromtorg's, its equipment; else any it charges duty on. */
// (only a line customs charges duty on can be exempted from it: one the tariff makes free has nothing to exempt; one the
// tariff doesn't know may carry duty. Basmati rice, free of duty, was offered "Exempt from duty? Record the exemption":
// manual run 7, M102)
const dutiable = (hs: string) => lineOf(hs)?.rate !== 0;
// (the process equipment's exemption is from VAT, not duty, НК РФ ст. 150 п. 7: a line the tariff frees of duty still pays
// VAT, so it may be covered)
// (Minpromtorg's conclusion is on technological equipment, its components and spare parts, ПП РФ № 372: the lines of
// chapters 84 to 90, whatever their duty; the conclusion names the equipment, and the importer picks the lines it covers)
const equipment = (hs: string) => /^(8[4-9]|90)/.test(hs);
export const exemptLines = (_st: Pick<State, "orgs">, s: Pick<Shipment, "importer" | "lines">, basis?: DutyBasis) =>
  [...new Set(s.lines.map((l) => l.hs).filter((hs) => !!hs))].filter(basis === "industry" ? equipment : dutiable);
/** Recording a body's duty exemption for a shipment: the importer, once, while it isn't declared, for lines it may cover
 * (a file whose goods aren't classified yet may yet carry duty). */
/** Choosing the valuation method (графа 43): the file's broker, before it approves the declaration (WL-10). */
/** The file's broker writing the declaration it prepares, before it is signed: the valuation method (графа 43) and what no
 * document gives (графы 29 and 44). */
export const canEditDeclaration = (s: Shipment, a: Actor) => a.org === s.broker && !isCancelled(s) && (declStage(s) === "not_ready" || declStage(s) === "draft");
export const canChooseValuationMethod = canEditDeclaration;
// (the importer, or the broker running the file for its client: the owner, 21 December)
export const canRecordDutyExempt = (st: Pick<State, "orgs" | "people" | "mandates">, s: Shipment, a: Actor, basis?: DutyBasis) =>
  a.org === importerSide(st, s) && !!st.orgs[a.org]?.member && !!st.people[a.person] && st.people[a.person].org === a.org && !st.people[a.person].left && !isCancelled(s) && !isClosed(s) && !isDeclared(s) && !s.dutyExempt
    && (basis ? exemptLines(st, s, basis).length > 0 : !s.lines.some((l) => !!l.hs) || DUTY_BASES.some((x) => exemptLines(st, s, x).length > 0));
export function canSetCustomsCode(st: Pick<State, "orgs" | "people">, a: Actor) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return !!o?.member && o.kind === "trading" && !!p && p.org === a.org && !p.left;
}

/** An appointment the importer signed is answered by the brokerage it names: any of its people. */
export function canAnswerAppointment(st: Pick<State, "orgs" | "people" | "mandates">, a: Actor, importer: string) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return o?.kind === "broker" && !!p && p.org === a.org && !p.left && st.mandates.some((m) => m.importer === importer && m.broker === a.org && m.state === "requested");
}

/**
 * A shipment a client asked its broker to take on is answered by that brokerage: any of its people. Each shipment is the
 * broker's to accept or decline, under an appointment in force as under a new one.
 */
export function canAnswerShipment(st: Pick<State, "orgs" | "people" | "mandates">, a: Actor, s: Shipment) {
  const o = st.orgs[a.org], p = st.people[a.person];
  return o?.kind === "broker" && !!p && p.org === a.org && !p.left && brokerAwaited(s) === a.org && !!brokerAskedOn(s) && s.broker !== a.org && !isCancelled(s)
    && st.mandates.some((m) => m.importer === s.importer && m.broker === a.org && m.state === "active");
}

/** The file waits for its broker's answer: asked to take this shipment on, or named in an appointment it hasn't answered. */
export const brokerAsked = (st: Pick<State, "mandates">, s: Shipment) => !!brokerAwaited(s) && !s.broker && !isCancelled(s)
  && (!!brokerAskedOn(s) || st.mandates.some((m) => m.importer === s.importer && m.broker === brokerAwaited(s) && m.state === "requested"));

/** A person's own e-mail: theirs alone, set from their account once the new address is confirmed. */
export function canSetOwnEmail(st: Pick<State, "people">, a: Actor) {
  const p = st.people[a.person];
  return !!p && p.org === a.org && !p.left;
}

/** Still being worked: not cancelled, and not closed (finished files are archived and take no more changes). */
export const isLive = (s: Shipment) => !isCancelled(s) && !isClosed(s);
/**
 * The banks' side of the file: open while its credit or collection runs, past the goods' declaration (the credit is
 * separate from the clearance, UCP 600 Art. 4), until the importer's bank releases the documents.
 */
export const bankingLive = (s: Shipment) => !isCancelled(s) && !bankSettledAt(s);
/** The sale's parties and their banks on a file paid through the banks, while its credit or collection runs: they go on
 *  exchanging its documents past the declaration. */
export const onBanksSide = (s: Shipment, org: string) =>
  bankingLive(s) && throughBanks(s) && [s.importer, s.exporter, s.bank, s.sellerBank].includes(org);

/** The supplier takes on the order on its file (on its link or in its account), while it hasn't answered it. Not on a
 *  file opened once the goods had shipped: the sale stands, and nothing is left to accept. */
export const canAcceptOrder = (s: Shipment, a: Actor) => isLive(s) && a.org === s.exporter && !orderOf(s) && !dealBehind(s);
/** The supplier declines the order, with its reason, while it has sent nothing on the file (it may have taken it on). */
export const canDeclineOrder = (s: Shipment, a: Actor) =>
  isLive(s) && a.org === s.exporter && orderAnswer(s) !== "declined" && !s.checklist.some((i) => i.owner === s.exporter && docIn(i));

/** The supplier answers a change to the order it accepted, while the change waits (actions.ts correctDetails). */
export const canAnswerOrderChange = (s: Shipment, a: Actor) => isLive(s) && a.org === s.exporter && !!orderChange(s);
/** The importer, or the broker who opened the file, withdraws a change to the order the supplier hasn't answered. */
export const canWithdrawOrderChange = (st: Pick<State, "mandates">, s: Shipment, a: Actor) => canAmend(st, s, a) && !!orderChange(s);

/**
 * What the forwarder, the shipping line or the agent at arrival was asked for on a file, as it may turn it down: while
 * it has sent nothing on it (an eBL it started is under way too).
 */
export const declinableAs = (s: Shipment, org: string): "forwarder" | "line" | "agent" | undefined => {
  if (!isLive(s) || org === s.importer || org === s.exporter || org === s.broker) return undefined;
  if (s.checklist.some((i) => i.owner === org && docIn(i)) || billIssuer(s) === org) return undefined;
  if (!s.checklist.some((i) => i.owner === org && isOpen(i))) return undefined;
  return org === s.forwarder ? "forwarder" : org === s.line ? "line" : org === s.agent ? "agent" : undefined;
};
export const canDeclineRequest = (s: Shipment, a: Actor) => !!declinableAs(s, a.org);

/** A supplier that declined the order: the file is no longer its to send to, date or route. */
export const declinedOrder = (s: Shipment, a: Actor) => a.org === s.exporter && orderAnswer(s) === "declined";
/** The supplier outside the order: it hasn't answered it yet (its documents are asked once it accepts), or it declined it. */
export const offOrder = (s: Shipment, a: Actor) => declinedOrder(s, a) || canAcceptOrder(s, a);
/** Adding a document from the library: anyone on the file. */
export const canAddDocument = (s: Shipment, a: Actor) => (isLive(s) || onBanksSide(s, a.org)) && isParty(s, a.org) && !declinedOrder(s, a);
/** Moving the dates: anyone on the file, until the goods are released (filed before arrival, they may come early or late). */
export const canDate = (s: Shipment, a: Actor) => !isCancelled(s) && !isReleased(s) && isParty(s, a.org) && !declinedOrder(s, a);
/** Who moves the arrival once the declaration is filed: the importer, its broker, the line and the agent at arrival. */
export const datesAfterFiling = (s: Pick<Shipment, "importer" | "broker" | "line" | "agent">, org: string) => [s.importer, s.broker, s.line, s.agent].includes(org);
/** Whether `org` may move the arrival now: anyone on the file until the declaration is filed, then only those above
 *  (ТК ЕАЭС ст. 88 п. 1). The dates card offers the arrival only where this holds (file-page.ts datesCard). */
export const movesArrival = (s: Pick<Shipment, "importer" | "broker" | "line" | "agent" | "declaration">, org: string) => !filedInCustoms(s) || datesAfterFiling(s, org);
/**
 * The importer or its broker asks the agent at arrival for the delivery order (by sea or air): the line on the file, or
 * another agent by its company and e-mail, while the delivery order is still to come.
 */
// (the order is asked while it is still to come: after the declaration too, and the release, where the customs system
// takes the declaration without it, home.ts)
/**
 * The delivery order, and what it is collected against (an original bill, the bank's shipping guarantee, the bank's
 * release of the documents), is still to come: until the declaration closes the file where it is filed against the
 * order, and until the goods are released where the customs system takes the declaration without it (home.ts).
 */
const orderStillDue = (s: Shipment) => !isCancelled(s) && (HOME.declaration.againstOrder ? !isClosed(s) : !isDone(s));
export const canAskForOrder = (s: Shipment, a: Actor) => !isCancelled(s) && (!isClosed(s) || !HOME.declaration.againstOrder) && onImporterSide(s, a.org) && hasAgent(s.mode)
  && s.checklist.some((i) => i.type === "DO" && isOpen(i) && !docIn(i));
/** Under C and D terms the supplier books the transport: while the transport document is still its to send, it may
 *  name its own forwarder, who then sends it. (Under E and F terms the importer books it and names its forwarder.) */
/**
 * A party asked for documents hands them to another company on this file, once, while some are still to send (engine.ts
 * handable): the supplier, a forwarder, the line or an agent. Not the importer's side: the importer's own documents are
 * its signature, its credit and its payment, and its broker already acts for it (the clearance it leaves to another
 * party is arranged instead, arrangeClearance). Never a bank (its documents are its own acts), customs or an agency, nor
 * a supplier that declined the order.
 */
export const canHandOver = (st: St, s: Shipment, a: Actor) => isLive(s) && isParty(s, a.org) && !onImporterSide(s, a.org) && ["trading", "carrier"].includes(st.orgs[a.org]?.kind ?? "")
  && !handedBy(s, a.org) && !offOrder(s, a)
  && s.checklist.some((i) => i.owner === a.org && handable(s, i) && isOpen(i) && !docIn(i));
/** The companies on the file a party may hand its documents to: the supplier's and carrier's side (the importer and its
 * broker add what they receive outside Sila themselves), never a bank, customs or an agency. */
export const handTargets = (st: St, s: Shipment, a: Actor) =>
  namedParties(s).filter((o) => o !== a.org && !onImporterSide(s, o) && o !== brokerAwaited(s) && ["trading", "carrier"].includes(st.orgs[o]?.kind ?? "") && !st.orgs[o]?.removed).filter(known(s, a.org));
export const canNameForwarder = (s: Shipment, a: Actor) => isLive(s) && a.org === s.exporter && !declinedOrder(s, a) && !s.forwarder && sellerCarries(s.incoterm)
  && s.checklist.some((i) => TRANSPORT_TYPES.includes(i.type) && i.owner === s.exporter && !docIn(i) && (toSend(i) || sentBack(i)));
/**
 * Who states how the goods travel (the mode, the post, containers or bulk, one multimodal bill), while the transport
 * document is still to come: whoever opened the file and corrects it, the importer or the broker that opened it for its
 * client (amends). It is part of the file's setup, never asked of the supplier, the forwarder or the line (the owner,
 * c72 and 31 December).
 */
export const canSetCarriage = (st: St, s: Shipment, a: Actor) => !!person(st, a) && isLive(s) && !isDeclared(s) && !offOrder(s, a) && amends(st, s, a);
/** Marks a change of truck on the way (перецепка), or takes the mark back: the importer and its customs broker, by road
 *  under one consignment note, until the declaration (the owner, 22 December: the client and the broker both). */
export const canMarkHandover = (st: St, s: Shipment, a: Actor) => !!person(st, a) && isLive(s) && !isDeclared(s) && !offOrder(s, a)
  && s.mode === "land" && !s.multimodal && (actsAsImporter(st, s, a) || (!!s.broker && a.org === s.broker));
/** Re-forwards goods whose transport document is in to another post: the importer's side, until the goods arrive (СМГС ст. 25;
 * a sea consignment diverted to another port through the carrier). */
export const canRedirect = (st: Pick<State, "mandates">, s: Shipment, a: Actor) => amends(st, s, a) && !hasArrived(s);
/** The posts a file whose transport document is in may be brought to, the way the goods travel unchanged: any post while
 * they may be redirected (canRedirect); after that, only the one the document names, where the file names another, the
 * file being the importer's side to correct (engine.ts postNamed; the real shipments' run: a consignment note delivering
 * at another post than the file's could only be sent back to its carrier). "any", or the posts allowed. */
export const redirectTo = (st: Pick<State, "mandates" | "docs"> & Partial<Pick<State, "papers">>, s: Shipment, a: Actor): "any" | string[] => {
  if (canRedirect(st, s, a)) return "any";
  const named = postNamed(st, s);
  return named && named !== s.post && amends(st, s, a) ? [named] : [];
};
/**
 * Whoever holds a paper bill's originals, no bank holding title through them, has it released by telex at origin in
 * place of sending them: by sea, while they are still with it.
 */
export const canReleaseByTelex = (st: St, s: Shipment, a: Actor) => {
  if (s.mode !== "sea" || throughBanks(s) || isCancelled(s) || isDeclared(s) || !person(st, a) || originalsSentOut(s) || originalsReceived(s)) return false;
  const owed = originalsOwed(st, s);
  return !!owed?.bills && owed.how === "courier" && owed.from === a.org;
};
const gov = (st: St, o: string) => o === CUSTOMS || st.orgs[o]?.kind === "customs" || st.orgs[o]?.kind === "agency";
/**
 * Asking for a document beyond what the rules ask (the owner's decision, 29 October): any company on the file asks any
 * other, at any stage while the file is live. Customs and the agencies ask through their own questions.
 */
// (a supplier that declined the order is out of the deal: it asks no one for anything on the file, manual run E2)
export const canAskDocument = (st: St, s: Shipment, a: Actor) => !!person(st, a) && isLive(s) && fileParties(s).includes(a.org) && !gov(st, a.org) && !declinedOrder(s, a);
/** The companies on the file `a` may ask for a document: every other one, customs and the agencies aside. */
/**
 * Why the file's payment can't change now, in its words; undefined where it can. The correction form shows the payment
 * fixed with this reason, and correctDetails holds the same: a bank that issued the credit is bound by it (UCP 600 Art.
 * 7(b), 10(a)) and one presenting a collection acts on its instructions; goods of no commercial value whose documents the
 * supplier has sent are a sale of a file of their own.
 */
/** The bank at work holds the payment as it is: its own credit or collection, as the file is paid (`pay`, the key the
 * file's words choose by: a credit, else the collection). */
export const payKey = (s: Pick<Shipment, "payment">) => (s.payment === "lc" ? "lc" : "cad");
export const paymentHeld = (s: Pick<Shipment, "payment">): Bi => renderBi(msg("policy.paymentFixed.bank", { pay: { key: payKey(s) } }));
export function paymentFixed(st: Pick<State, "docs" | "bankSets">, s: Shipment): Bi | undefined {
  if (s.bank && bankAtWork(st, s, s.bank)) return paymentHeld(s);
  if (s.payment === "ncv" && s.checklist.some((i) => i.owner === s.exporter && docIn(i))) return { en: "The supplier has sent its documents for goods of no commercial value: a sale of them is a file of its own", ru: "Поставщик направил документы на товары без коммерческой стоимости: их продажа — отдельное досье" };
  return undefined;
}
/** Whom a company on the file asks for a document: any other company on it; one on it only by what it was asked, those who asked it. */
/** The companies on a file `org` deals with there: all but the suppliers it is a stranger to, and their forwarders
 *  (engine.ts strangersOn; the owner, 9 November), whatever a request names. */
const known = (s: Shipment, org: string) => { const apart = strangersOn(s, org); return (o: string) => !apart.includes(o); };
export const askableOf = (st: St, s: Shipment, a: Actor) => (askedOnly(s, a.org) ? askersOf(s, a.org) : fileParties(s)).filter((o) => o !== a.org && !!st.orgs[o] && !st.orgs[o].removed && !gov(st, o)).filter(known(s, a.org));
/**
 * Whom a document a party asked for may be shared with (the owner, 31 October: "when received maybe share with option,
 * and when sending too"): by its sender, as it sends it or after, or by its asker once it is in, with any other company
 * on the file not yet shown it; never customs or an agency, which read what the declaration carries, and never by a
 * company on the file only by what it was asked. The share options list only these, and shareAsk takes only these.
 */
export function shareTargets(st: St, s: Shipment, a: Actor, it: Pick<ChecklistItem, "addedBy" | "question" | "asker" | "owner" | "sharedWith" | "doc">): string[] {
  if (!isAsk(it) || isCancelled(s) || askedOnly(s, a.org) || !(a.org === it.owner || (a.org === it.asker && docIn(it)))) return [];
  // (never a supplier its sender is a stranger to: one supplier's documents aren't another's (strangersOn); the importer's
  // own goes to customs and the broker as it sends its documents on, not by sharing: view.ts usersOf; the owner, 13 November)
  return fileParties(s).filter((o) => o !== it.asker && o !== it.owner && !rowSharedWith(it)?.includes(o) && !!st.orgs[o] && !st.orgs[o].removed && !gov(st, o)).filter(known(s, a.org)).filter(known(s, it.owner));
}
/**
 * Sending a document on (the owner, 8 November: "anyone should be able to send any document or request any document from
 * anyone"): any company on the file sends any document it sees to any other company on it that doesn't see it yet. A
 * company on the file only by what it was asked sends only to those who asked it, the only ones it knows there; customs
 * and the agencies read what the file shares with them and answer through their questions, so they neither send nor are
 * sent here. sendDoc takes only these.
 */
export function sendRecipients(st: St, s: Shipment, a: Actor, id: string): string[] {
  if (isCancelled(s) || !st.docs[id] || !person(st, a) || gov(st, a.org) || !fileParties(s).includes(a.org) || !seesDoc(st, s, a.org, id)) return [];
  return (askedOnly(s, a.org) ? askersOf(s, a.org) : fileParties(s)).filter((o) => o !== a.org && !!st.orgs[o] && !st.orgs[o].removed && !gov(st, o)).filter(known(s, a.org));
}
/** Those the choice offers: the companies it may send to that don't see it yet, as far as the sender's own view tells. */
export const sendTargets = (st: St, s: Shipment, a: Actor, id: string) => sendRecipients(st, s, a, id).filter((o) => !seesDoc(st, s, o, id));
/**
 * Why a company on the file may not ask `from` for a document of `type` now, in its words; undefined where it may.
 * "Request a document" offers only what this allows, and askDocument checks the same: a person never reads a refusal
 * after pressing (the owner, 31 October, from hosted: "It is already asked of them on this file").
 */
export function askRefusal(st: St, s: Shipment, a: Actor, type: DocType, from: string | undefined, name = "", byEmail = false): (Bi & { code: string }) | undefined {
  if (!canAskDocument(st, s, a)) return { code: "not_on_file", en: "Only a company on the file asks for a document", ru: "Запросить документ может только компания, участвующая в досье" };
  if (type === "OTHER" && !name.trim()) return { code: "no_name", en: "Name the document", ru: "Укажите документ" };
  if (PAPER_TYPES.includes(type)) return { code: "company_paper", en: "A company's papers are on its account, not asked on a file", ru: "Документы компании хранятся в ее учетной записи и не запрашиваются в досье" };
  // (one on the file only by what it was asked asks those who asked it, and brings in nobody)
  if (byEmail && askedOnly(s, a.org)) return { code: "not_on_file", en: "Ask the company that asked you", ru: "Запросите у компании, которая запросила у вас" };
  // (`from` undefined: a company named by its e-mail that is new to Sila, nothing asked of it yet)
  if (from === undefined) return undefined;
  // (`byEmail`: a company named by its e-mail, which joins the file by what it is asked; never the asker, nor a public body)
  if (byEmail ? from === a.org || !st.orgs[from] || gov(st, from) : !askableOf(st, s, a).includes(from)) return { code: "not_on_file", en: "Ask a company on the file", ru: "Запросите у компании, участвующей в досье" };
  // (asked already where the asker gets it: its own ask, or a document the file's rules ask that reaches it; another
  // company's ask is that company's, and the asker asks for its own copy)
  const open = s.checklist.find((i) => i.type === type && i.owner === from && isOpen(i) && (type !== "OTHER" || i.label.en === name.trim().slice(0, 80))
    && (isAsk(i) ? i.asker === a.org : a.org === importerSide(st, s) || usersOf(st, s, type).includes(a.org)));
  if (open) {
    const them = st.orgs[from]?.short ?? { en: "them", ru: "у них" };
    return { code: "already_asked", en: `Already asked of ${them.en} on this file, as the ${open.label.en.charAt(0).toLowerCase()}${open.label.en.slice(1)}`, ru: `Уже запрошено в этом досье (${ruOf(them)}) как документ «${ruOf(open.label)}»` };
  }
  return undefined;
}
/**
 * Whether `from` may write to `to` (about file `s`, or about none): both on the file; the importer and a bank whose space
 * on it is open; the importer and the broker the file waits for; a company on it only by a document asked of it and
 * whoever asked it. About no file: companies that share one, or a broker and its client. sendMessage holds the same, and
 * the message screen offers a conversation, or a reply in one, only where this allows (Sila's help desk aside).
 */
export function messageable(st: Pick<State, "shipments" | "mandates" | "orgs" | "requests" | "bankSets" | "docs">, from: string, to: string, s?: Shipment): boolean {
  if (from === to) return false;
  if (!s) return st.shipments.some((x) => isParty(x, from) && isParty(x, to) && !strangersOn(x, from).includes(to)) || st.mandates.some((m) => m.state !== "ended" && ((m.importer === from && m.broker === to) || (m.broker === from && m.importer === to)));
  // (the importer and its banks; the seller and the bank it presents through, which remits its documents, URC 522 Art. 3,
  // UCP 600 Art. 2: FD-04)
  const pair = [from, to].includes(s.importer) || ([from, to].includes(s.exporter) && !!s.sellerBank && [from, to].includes(s.sellerBank));
  const banking = pair && [from, to].some((o) => st.orgs[o]?.kind === "bank" && !!bankSpace(st as State, s, o));
  const awaiting = !!brokerAwaited(s) && [from, to].includes(s.importer) && [from, to].includes(brokerAwaited(s)!);
  const askedHere = (askedOnly(s, from) && askersOf(s, from).includes(to)) || (askedOnly(s, to) && askersOf(s, to).includes(from));
  return (isParty(s, from) && isParty(s, to) && !strangersOn(s, from).includes(to)) || banking || awaiting || askedHere;
}
/** Cancelling or correcting the file: the importer, or the broker who opened it, until it is declared. */
/** The importer changes its file; the broker that opened it does too, only while it is still the file's appointed broker. */
export const amends = (st: Pick<State, "mandates">, s: Shipment, a: Actor) =>
  a.org === s.importer || (a.org === s.createdBy && a.org === s.broker && st.mandates.some((m) => m.importer === s.importer && m.broker === a.org && m.state === "active"));
export const canAmend = (st: Pick<State, "mandates">, s: Shipment, a: Actor) =>
  amends(st, s, a) && !isCancelled(s) && (beingPrepared(s));
/**
 * Gives a goods line of the file its line of the ТН ВЭД: whoever corrects the file, and the file's broker, who
 * classifies the goods it declares (the owner, 10 November: "they can change when they file"), once the supplier's
 * invoice lists them, so that it is a classification and never a change to the order; until the declaration is approved.
 */
export const canReclassify = (st: Pick<State, "mandates" | "docs">, s: Shipment, a: Actor) => canAmend(st, s, a)
  || (isFileBroker(s, a) && !isCancelled(s) && (beingPrepared(s)) && !!docOf(st, s, "INV")?.lines?.length);
/**
 * Something on the file reached another party: a document sent on (by hand or automatically), a set presented to a bank,
 * or the file shared with customs or an agency. Their records of it stay: the file can be cancelled, never deleted.
 */
export const leftFile = (st: Pick<State, "bankSets" | "docs">, s: Shipment) =>
  sentFromFile(st, s) || sentOutOfView(s) || atCustoms(s) || !!customsSide(s).agencies?.length;
/**
 * Whether a holder of the file's eBL may surrender it for delivery, the holder being entitled to the goods
 * (parties.ts entitledHolder): never a bank holding it for a collection. That bank only hands the documents to the buyer
 * against payment or acceptance, or returns them unpaid; it takes no action on the goods themselves (URC 522 Art. 10(a),
 * (b)). A credit's bank, which has paid against them, may (the owner, 6 November).
 */
/**
 * Who takes delivery of the goods against the eBL it holds: never a bank holding it for a collection (URC 522 Art. 10(a)),
 * and under a credit a bank only for documents it honoured: undecided or refused, it holds them at the presenter's
 * disposal or returns them (UCP 600 Art. 16(c)(iii); the rules table, 11 November: D481).
 */
export const takesDelivery = (st: Pick<State, "orgs"> & Partial<Pick<State, "bankSets">>, s: Pick<Shipment, "id" | "payment">, org: string) => {
  if (st.orgs[org]?.kind !== "bank") return true;
  if (s.payment === "cad") return false;
  if (s.payment !== "lc") return true;
  return (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === org && !replacementOf(x) && !bankDeclined(x)
    && (actsOf(x) ?? []).map((y) => y.kind).lastIndexOf("complying") > (actsOf(x) ?? []).map((y) => y.kind).lastIndexOf("discrepant"));
};
/** Deleting the file (opened by mistake or twice, a test): who changes it, while nothing on it has gone to anyone else,
 * and never with an eBL's title on it (the title lives on the registry, with whoever holds it). A cancelled file may go too. */
export const canDelete = (st: Pick<State, "mandates" | "docs" | "bankSets">, s: Shipment, a: Actor) =>
  amends(st, s, a) && (beingPrepared(s)) && !eblOnFile(st, s) && !leftFile(st, s);
/**
 * Closing the file, one action (the owner, 1 November): while nobody else has touched it, it is deleted with everything
 * on it; once someone has, it is cancelled with a reason and stays in everyone's records. Touched: something on it went
 * to another party (leftFile), another company sent a document into it (not a company paper or the appointment, which
 * outlive the file), or the supplier answered the order.
 */
/**
 * Closing is offered until the goods are here for the importer to clear (goodsHere): from then they are cleared, sent
 * back or given up to customs under its rules, which calling the deal off doesn't change, and the file stays open for
 * that (the owner, 6 November). A file nobody else touched is deleted still: nothing on it reached anyone.
 */
export const canClose = (st: Pick<State, "mandates" | "docs" | "bankSets">, s: Shipment, a: Actor) =>
  canAmend(st, s, a) && (closeDeletes(st, s, a) || !goodsHere(st, s));
/**
 * The goods are here and the importer's to clear: shipped (their transport document is on the file), arrived, and their
 * documents not gone back to the seller or to another party it named (a collection ended unpaid, a credit's refused
 * documents returned): goods whose documents went elsewhere are the seller's to deal with, and the importer's file closes.
 */
export const goodsHere = (st: Pick<State, "bankSets">, s: Shipment) => hasArrived(s) && s.checklist.some((i) => TRANSPORT_ITEMS.includes(i.type) && docIn(i))
  && !(st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)
    && ((actsOf(x)?.at(-1)?.kind === "returned" && !actsOf(x)!.some((y) => y.kind === "accepted")) || (s.payment === "cad" && !!actsOf(x)?.some((y) => y.kind === "delivered") && !instructionOf(x)?.drawee)));
export const closeDeletes = (st: Pick<State, "mandates" | "docs" | "bankSets">, s: Shipment, a: Actor) =>
  canDelete(st, s, a) && !isCancelled(s) && !orderAnswered(s) && !othersSent(st, s, a.org);
/** Sharing with customs: the importer, or its broker where the importer consented in the appointment, or where it runs the
 * file for its client off Sila, who has no switch of its own (view.ts runsForClient; the owner, 21 December: the broker
 * fully runs its client's shipments; audit RA2 file 10, the post told "the importer decides" with no importer on Sila). */
export const canShare = (st: St, a: Actor, s: Shipment) =>
  isLive(s) && (a.org === s.importer || (a.org === s.broker && (runsForClient(st, s) || st.mandates.some((m) => m.importer === s.importer && m.broker === a.org && m.state === "active" && m.shareWithCustoms))));

/**
 * Releasing documents on the file (docs/adr/0014): the importer, to any party the file names; its broker, to customs
 * and the agencies, where the importer consented in the appointment to the broker sharing with customs.
 */
export function releaseTargets(st: St, a: Actor, s: Shipment): string[] {
  if (!isLive(s) || !person(st, a)) return [];
  const agencies = Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st as State, s, o)).map((o) => o.id);
  // the importer sends on to the parties on its file (never the credit, which its bank issues to the beneficiary's), its
  // bank among them for a new version of what it sent it (view.ts needsDoc: a bank uses nothing else from the release)
  // customs and the agencies the file hasn't reached yet: customs from the commercial set, an agency from its milestone (view.ts getsLater)
  // (whoever stands for the importer: its broker too, on its client's file it runs off Sila, view.ts importerSide)
  if (a.org === importerSide(st, s)) return [...new Set([s.broker, s.exporter, s.forwarder, s.agent, s.line, s.bank, CUSTOMS, ...agencies])].filter((o): o is string => !!o && o !== s.importer && o !== a.org && !!st.orgs[o] && !getsLater(st, s, o));
  if (a.org === s.broker && canShare(st, a, s)) return [CUSTOMS, ...agencies].filter((o) => !!st.orgs[o] && !getsLater(st, s, o));
  return [];
}
/**
 * A new version of a document a company added to a file beyond its checklist: the company that added it, on a live
 * file, replacing the latest version (a checklist item's document is corrected through its item instead).
 */
export const canReplace = (st: St, s: Shipment, a: Actor, d: Pick<Doc, "id" | "submittedBy">) =>
  isLive(s) && d.submittedBy === a.org && s.docs.includes(d.id) && !s.checklist.some((i) => rowDocId(i) === d.id)
  && !replacedIn(s.docs.map((x) => st.docs[x]), d.id)
  // only a party on the file adds to it (actions.ts addDocument): a bank replaces its request (its request for payment,
  // its trust receipt) in its own step, until the importer has answered it (canSendAdvice; manual run 19)
  && isParty(s, a.org);
/** Whether the file's documents go out automatically or wait to be released: the importer's to decide, on a live file. */
export const canSetDistribution = (st: St, a: Actor, s: Shipment) => isLive(s) && a.org === importerSide(st, s) && !!person(st, a);
/** Sending a document back for correction: the importer, or the broker once the document is released to it. */
/** Sending a paper bill's earlier originals back for its correction: whoever holds them, once, on a live file. */
export const canReturnOriginals = (st: St, a: Actor, s: Shipment) =>
  isLive(s) && !!originalsBackFrom(s) && a.org === originalsBackFrom(s) && !!person(st, a);
export const canReturn = (st: StB, a: Actor, s: Shipment, it: ChecklistItem) =>
  // (not one already back with its sender for correction: manual run E1 again, the checks card asked again)
  isLive(s) && docIn(it) && !sentBack(it) && it.owner !== a.org && (a.org === s.importer || a.org === s.broker) && !!person(st, a) && seesDoc(st, s, a.org, rowDocId(it)!)
  // an eBL is corrected as the carrier's amendment, which only the one holding it asks
  && (!isEbl(rowDoc(st, it)) || holdsActiveEbl(rowDoc(st, it), a.org))
  // a credit's document presented to the bank is the importer's to have corrected: its broker asks the importer
  // (canAskImporter), and never learns what the bank found in it (manual run E5, D854)
  && !(a.org !== s.importer && presentedUnderCredit(st, s, it));
/**
 * Under a credit, a document in a set presented to the bank: the bank examines it against the credit (UCP 600 Art. 14),
 * and what the sale's parties do about it is between the importer, the seller and their banks. Read alike on the full
 * file and on the broker's view of it (where the sets are not seen, the view says which documents are in one).
 */
export const presentedUnderCredit = (st: StB, s: Shipment, it: ChecklistItem) =>
  s.payment === "lc" && docIn(it) && inBankSet(st, s, rowDocId(it)!);
/**
 * The broker asking the importer for a corrected copy of a credit's document presented to the bank: in its place, the
 * broker's send back (canReturn). One request at a time, until the importer answers it.
 */
export const canAskImporter = (st: StB, a: Actor, s: Shipment, it: ChecklistItem) =>
  isLive(s) && docIn(it) && a.org === s.broker && a.org !== s.importer && it.owner !== a.org && !!person(st, a)
  && seesDoc(st, s, a.org, rowDocId(it)!) && presentedUnderCredit(st, s, it) && !brokerAskOpen(it);
/** The importer answering its broker's request: by asking the seller for the correction, or in its own words. */
export const canAnswerBrokerAsk = (st: St, a: Actor, s: Shipment, it: ChecklistItem) =>
  isLive(s) && a.org === s.importer && !!person(st, a) && brokerAskOpen(it);
/**
 * The importer adding a point to the seller's correction of a document the bank refused: once, while the seller
 * corrects it (the refusal's own discrepancies are the bank's to state; the point is the importer's).
 */
export const canAddToCorrection = (st: St, a: Actor, s: Shipment, it: ChecklistItem) =>
  isLive(s) && a.org === importerSide(st, s) && !!person(st, a) && sentBack(it) && !!refusingBank(it) && !addedPoint(it);
/** The importer asks the seller for the correction its broker asked: sent back, or added to the seller's correction. */
export const canAskSellerFor = (st: StB, a: Actor, s: Shipment, it: ChecklistItem) =>
  canAnswerBrokerAsk(st, a, s, it) && (canReturn(st, a, s, it) || canAddToCorrection(st, a, s, it));

/** A document set for a bank: the seller's, who presents it, on a file paid through the banks (UCP 600; URC 522). */
export const canMakeBankSet = (st: St, s: Shipment, a: Actor) =>
  bankingLive(s) && (s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad") && !!person(st, a) && a.org === s.exporter;
/**
 * A question from customs or an agency is a conversation on the file: the importer and its broker answer it, and the
 * officer who asked (customs at the file's post, or that agency) replies.
 */
/**
 * What customs or an agency asks for goes to the importer, who decides how to answer it (the supplier's document, or
 * another way, an inspection in Russia): the importer's side passes it on to whoever issues the document.
 */
export const canPassOn = (s: Shipment, a: Actor, it: ChecklistItem) =>
  onImporterSide(s, a.org) && fromQuestion(it) && !!toAskOf(it) && onImporterSide(s, it.owner) && isOpen(it) && !isCancelled(s);
export const canReplyQuestion = (st: St, a: Actor, s: Shipment, q: { org?: string }) =>
  !!person(st, a) && !isCancelled(s) && (onImporterSide(s, a.org) || (q.org ? a.org === q.org && agencyActs(st, a, s) : customsSees(st, a, s)));
/** Naming the bank a credit or a collection goes through: the importer or its broker, on a file paid through the banks. */
export const canNameBank = (st: St, s: Shipment, a: Actor) =>
  // (the importer, or its broker, which runs the file for it: the owner, 22 December 2026, audit Obs-7d)
  !isCancelled(s) && throughBanks(s) && onImporterSide(s, a.org) && !!person(st, a) && !bankFixed(st, s);
/**
 * Asking another bank for the credit: the importer, until a credit is issued (a credit binds its issuing bank only from
 * issue, UCP 600 Art. 7(b); nothing binds the applicant to the bank it asked first), while its request is out with the
 * file's bank and nothing was presented to it. The first bank's request is withdrawn.
 */
export const canAskAnotherBank = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "lc" && a.org === importerSide(st, s) && !!person(st, a) && !!s.bank
  && !bankFixed(st, s)
  && s.checklist.some((i) => i.type === "LC" && i.owner === s.bank && isOpen(i))
  && !(st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank);
/**
 * Where the importer's bank declined the financing, how the file goes to another bank: asked afresh while the first
 * bank's credit request is out (askAnotherBank, which withdraws it), named where no bank is bound yet (nameBank), or not at
 * all once a credit is issued: it binds its bank until cancelled (UCP 600, Art. 7(b)).
 */
export const anotherBankFor = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor): "ask" | "name" | undefined =>
  canAskAnotherBank(st, s, a) ? "ask" : canNameBank(st, s, a) ? "name" : undefined;
/** Naming the seller's own bank on a file paid through the banks: the seller, from the banks verified on Sila. */
export const canNameSellerBank = (st: St, s: Shipment, a: Actor) =>
  bankingLive(s) && throughBanks(s) && a.org === s.exporter && !!person(st, a);
/** Passing an eBL's title on: its holder, by its own people, while it is active on Sila. */
export const canTransferEbl = (st: St, a: Actor, e?: { state: string; holder: string }) =>
  !!e && e.state === "active" && e.holder === a.org && !!person(st, a);
/** Answering an eBL's surrender, or a request for paper in its place: the line or its agent it was asked of, by its own
 * people (an agent on its link registers first, as an eBL passes only between companies on Sila). */
export const canAnswerSurrender = (st: St, a: Actor, doc: { ebl?: { state: string; ask?: { to: string } } }) =>
  doc.ebl?.state === "surrendering" && doc.ebl.ask?.to === a.org && !!person(st, a);
/** The buyer's bank takes the seller's documents: a credit's issuing bank, or a collecting bank that accepted the
 * collection (URC 522 Art. 1(c)). */
const bankTakesDocs = (s: Shipment) => throughBanks(s) && (s.payment === "lc" || collectingAnswer(s) === "accepted");
/** Presenting a set to the buyer's bank: the seller that made it (the beneficiary, or the drawer), once the buyer named its bank. */
export const canPresentSet = (st: St, s: Shipment, a: Actor, set: { org: string; to?: string }) =>
  bankingLive(s) && bankTakesDocs(s) && a.org === s.exporter && set.org === a.org && !!s.bank && !set.to && !!person(st, a);
/** Presenting the documents as they are, when Sila's pre-check found something in them: the seller, once its bank is named. */
export const canPresentNow = (st: St, s: Shipment, a: Actor) =>
  bankingLive(s) && bankTakesDocs(s) && a.org === s.exporter && !!s.bank && !!person(st, a);
/** Recording what was done with a presented set: the bank it was presented to, its own people or its desk on the link. */
export const canActOnSet = (st: St, a: Actor, set: { to?: string }) => !!set.to && set.to === a.org && kind(st, a) === "bank" && !!person(st, a);
type OriginalsSet = Pick<BankSet, "to" | "received" | "acts" | "replacedBy" | "declined" | "originalsSent" | "paperIn" | "short"> & { docs?: string[] };
/** The seller records sending a set's originals to the importer's bank (by courier, itself or through its own bank), once,
 * while that bank hasn't recorded them received; and the ones a collecting bank advised missing or other than listed,
 * once, while it holds the documents (URC 522 Art. 12(a)). */
export const canSendSetOriginals = (st: St, s: Shipment, a: Actor, set: OriginalsSet) =>
  bankingLive(s) && a.org === s.exporter && !!person(st, a)
  && (originalsOwedToBank(st, s, set) || shortOwed(set) || (paperOptional(st, s, set) && !setOriginalsSent(set)));
/**
 * A set at the importer's bank whose originals are still the seller's to send: the bank hasn't recorded them received,
 * the seller hasn't recorded sending them, and they go on paper (not under an eUCP credit, whose presentation is the
 * documents in Sila; on the eBL register, only the certificates an agency takes on paper).
 */
export const originalsOwedToBank = (st: Pick<State, "docs">, s: Shipment, set: OriginalsSet) =>
  awaitingOriginals(set) && !setOriginalsSent(set) && (!onRegister(st, s) || certsToBank(st, s, set.docs ?? []).length > 0) && !(s.payment === "lc" && eucp(st, s));
/**
 * Under an eUCP credit the documents in Sila are the presentation, and the bank examines them without waiting for paper.
 * A presentation may still be partly on paper (eUCP 2.1 Art. e5): the seller may send paper originals to the bank and
 * record it, and the bank record them received, while the bank hasn't released or returned the documents (the owner,
 * 5 November: hybrid allowed, nothing waits on it).
 */
const paperOptional = (st: St, s: Shipment, set: OriginalsSet) => s.payment === "lc" && eucp(st, s) && !!set.to && !replacementOf(set) && !bankDeclined(set)
  && !(actsOf(set) ?? []).some((k) => k.kind === "released" || k.kind === "returned");
/** The file's bill is an eBL issued in Sila: it reaches the bank on the register, and that is the set received, but
 * for the certificates an agency takes only on paper, which still go by courier. */
const onRegister = (st: Pick<State, "docs">, s: Shipment) => eblOnFile(st, s);
/** The bank the set went to records its originals received, under its own reference, before it examines or presents them;
 * and the ones it advised missing or other than listed, once the seller sent them. */
export const canReceiveOriginals = (st: St, s: Shipment, a: Actor, set: OriginalsSet) => bankingLive(s) && canActOnSet(st, a, set)
  && ((awaitingOriginals(set) && !paperInOf(set) && (!onRegister(st, s) || certsToBank(st, s, set.docs ?? []).length > 0) && !(s.payment === "lc" && eucp(st, s))) || shortDue(set)
    || (paperOptional(st, s, set) && !!setOriginalsSent(set) && !paperInOf(set)));
/** The importer's bank sends its advice, by its own people, on documents it holds for the importer (adviceDue). */
export const canSendAdvice = (st: St & { bankSets?: BankSet[] }, s: Shipment, a: Actor, set: BankSet) => bankingLive(s) && canActOnSet(st, a, set) && adviceDue(s, set, st.bankSets ?? []);
/** An amendment to the credit binds its beneficiary once it accepts it: the seller answers it (UCP 600, Art. 10), as it
 * stands: an upload its bank corrected is answered as corrected, never as first sent (D439). */
export const canAnswerAmendment = (st: St, s: Shipment, a: Actor, docId: string) =>
  bankingLive(s) && a.org === s.exporter && !!person(st, a) && amendmentsWaiting(st, s).some((d) => d.id === docId);
/** The bank refused the presentation: the applicant tells it whether it waives the discrepancies (UCP 600, Art. 16 (b));
 * whether to take the documents remains the bank's decision. */
export const canAnswerWaiver = (st: St, s: Shipment, a: Actor, set: { to?: string; acts?: { kind: string; disposal?: string }[]; waiver?: unknown }) =>
  bankingLive(s) && s.payment === "lc" && a.org === importerSide(st, s) && !!person(st, a) && !!set.to && set.to === s.bank && set.acts?.[set.acts.length - 1]?.kind === "discrepant"
  // once per refusal, and only while the bank holds the documents for the applicant's word (UCP 600 Art. 16(c)(iii)(a)-(b))
  && !set.waiver && ["holding", "waiver"].includes(set.acts[set.acts.length - 1].disposal ?? "");
/** The importer answers its bank on the documents held for it (bank.ts importerAsk): once it has said it pays, that
 * stands, and the bank records the rest. */
export const canAnswerPresentation = (st: St, s: Shipment, a: Actor, set: Parameters<typeof importerAsk>[1]) =>
  bankingLive(s) && a.org === importerSide(st, s) && !!person(st, a) && !!importerAsk(s, set);
/**
 * The bank holds the file's documents (presented under its credit, or sent to it for collection) and hasn't settled
 * them: it acts on them as UCP 600 or its instructions under URC 522 require, so the file isn't cancelled from under it.
 */
export const bankHolds = (st: { bankSets?: { shipment: string; to?: string; replacedBy?: string }[] }, s: Pick<Shipment, "id" | "bank" | "bankSettled">) =>
  !!s.bank && !bankSettledAt(s) && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !x.replacedBy);
/**
 * The file's credit stands: issued by its bank, not expired (a Moscow day past its expiry, nothing more can be presented
 * under it), and not cancelled by agreement. While it does, the file is cancelled only through the credit's own
 * cancellation, with its beneficiary's agreement (UCP 600 Art. 10(a)).
 */
export const creditStands = (st: St, s: Shipment, at = clock()) => {
  const k = creditOf(st, s), d = k ? st.docs[k.doc] : undefined;
  // (drawn and settled, it is used: nothing is left under it to cancel)
  return !!k && !!d && fromBank(st, k.doc) && !creditCancelled(s) && !bankSettledAt(s)
    && (!k.expiry || homeDay(k.expiry) >= homeDay(new Date(at).toISOString()));
};
/** The bank that issued the file's credit (its last version in force). */
const issuer = (st: St, s: Shipment) => { const k = creditOf(st, s); return k ? st.docs[k.doc]?.submittedBy : undefined; };
/** A cancellation of the credit asked of its bank, and no outcome recorded yet. */
const cancelling = (s: Shipment) => !!creditCancelOf(s) && !cancelOutcome(s);
/** The credit's bank sends the cancellation the applicant asked for to the beneficiary, under its reference (MT707, a cancellation request). */
export const canSendCreditCancel = (st: St, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "lc" && cancelling(s) && !cancelSent(s) && a.org === issuer(st, s) && !!person(st, a);
/** The beneficiary agrees to the credit's cancellation, or keeps the credit: once, after its bank sent it. */
export const canAnswerCreditCancel = (st: St, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "lc" && cancelling(s) && !!cancelSent(s) && !cancelAnswer(s) && a.org === s.exporter && !!person(st, a);
/**
 * The credit's bank records the outcome under its reference: cancelled with the beneficiary's agreement (given here, or
 * through its bank), or standing. A beneficiary that kept the credit here isn't recorded as agreeing.
 */
export const canRecordCreditCancel = (st: St, s: Shipment, a: Actor, cancelled = true) =>
  bankingLive(s) && s.payment === "lc" && cancelling(s) && !!cancelSent(s) && a.org === issuer(st, s) && !!person(st, a)
  // (the beneficiary's answer given in Sila decides it: kept, it isn't recorded cancelled; agreed, it isn't recorded
  // standing, the bank having sent the cancellation itself: UCP 600 Art. 10(a); manual run E5)
  && cancelAccepted(s) !== (cancelled ? false : true);
/** The bank asked for the credit decides whether to issue it: it may decline, with its reference and its reason (not a credit it issued). */
export const canDeclineCredit = (st: St, s: Shipment, a: Actor) =>
  isLive(s) && s.payment === "lc" && kind(st, a) === "bank" && !!person(st, a) && s.checklist.some((i) => i.type === "LC" && i.owner === a.org && isOpen(i) && !docIn(i));
/**
 * The bank the importer named for its collection answers it: takes it on, under its reference, or declines it with its
 * reason (URC 522, Art. 1(c)), until it has recorded anything on documents presented to it.
 */
export const canAnswerCollection = (st: Pick<State, "orgs" | "people" | "mandates" | "docs" | "bankSets">, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "cad" && s.bank === a.org && kind(st, a) === "bank" && !!person(st, a) && !collectingOf(s)
  && !(st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === a.org && !!actsOf(x)?.length);
/**
 * A bank not working on Sila may never come to it: the importer (or its broker running the file) records the bank's
 * taking the collection on, as the bank answered it in its own system, under the bank's reference, so nothing waits on
 * the bank joining (owner c77). The decision stays the bank's; Sila keeps it as the importer states it.
 */
export const canRecordCollectionAnswer = (st: Pick<State, "orgs" | "people" | "mandates" | "docs" | "bankSets" | "requests">, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "cad" && !!s.bank && !!st.orgs[s.bank] && !bankJoined(st, s, s.bank) && a.org === importerSide(st, s) && !!person(st, a)
  && !collectingOf(s) && !(st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !!actsOf(x)?.length);
/** Releasing goods consigned to a bank: that bank, once, by its own people or its desk on the link. */
/** The bank the goods are consigned to releases them apart only without an eBL: with one, endorsing it to the importer releases them. */
/** The credit's bank declines an amendment the applicant asked of it (amending is its decision, UCP 600 Art. 10(a)). */
export const canDeclineAmendment = (st: St, s: Shipment, a: Actor, it: { type: string; owner: string; amendAsked?: unknown }) =>
  bankingLive(s) && s.payment === "lc" && it.type === "LC" && !!it.amendAsked && it.owner === a.org && kind(st, a) === "bank" && !!person(st, a);
/**
 * The seller's collection instruction (URC 522 Art. 4): given with its shipping documents, once the deal stands (its
 * proforma in) and the importer has named the bank that collects, which the instruction names; changed until its
 * documents go for collection.
 */
/** The holder that asked an amendment of the bill withdraws it, while the issuer hasn't reissued (an eBL's holder; on paper
 * the importer or its broker, who asked it). */
export const canWithdrawBlAmendment = (st: Pick<State, "docs" | "people">, s: Shipment, a: Actor) => {
  if (!billAmendAsked(s)) return false;
  const doc = issuedBillDoc(st, s);
  return isEbl(doc) ? holdsActiveEbl(doc, a.org) : a.org === s.importer || a.org === s.broker;
};
export const canSetCollectionTerms = (st: St & { bankSets?: { shipment: string; org: string; to?: string; declined?: unknown }[] }, s: Shipment, a: Actor) =>
  bankingLive(s) && s.payment === "cad" && a.org === s.exporter && !!person(st, a) && !!s.bank && !proformaPending(s)
  && !(st.bankSets ?? []).some((x) => x.shipment === s.id && x.org === s.exporter && !!x.to && !x.declined);
/** The seller instructs the collecting bank once the importer didn't pay (or accept), or the accepted draft went unpaid at
 * maturity: once for each (URC 522 Art. 26(c)). */
export const canInstructCollection = (st: St, s: Shipment, a: Actor, set: Pick<BankSet, "to" | "acts" | "instruction">) => {
  const last = actsOf(set)?.at(-1), given = unpaidInstruction(set);
  // one instruction on each advice of non-payment; holding is "pending further instructions", so another may follow it
  return s.payment === "cad" && !isCancelled(s) && a.org === s.exporter && !!person(st, a) && !!set.to && set.to === s.bank && !!last
    && (last.kind === "unpaid" || last.kind === "dishonoured") && !(given && unpaidInstructionKind(set) !== "hold");
};
/**
 * The importer's bank not on Sila (on its link, or not on the file at all) works in its own system: once it has released
 * the documents to the importer (against payment or acceptance of a collection, URC 522 Art. 7; settled under a credit),
 * the importer records that release under the bank's reference, once, while they are still with that bank. A bank on
 * Sila records its release itself, and an eBL is released by the bank endorsing it.
 */
/**
 * A bank that has joined the file: one with an account on Sila, or one that has opened the link to the file its customer
 * sent it, or acted there. Sila e-mails only a bank that has joined; one that hasn't hears from its customer, who sends it
 * the link the way they already talk.
 */
export const bankJoined = (st: Pick<State, "orgs" | "requests"> & Partial<Pick<State, "bankSets" | "docs">>, s: Pick<Shipment, "id" | "collecting" | "docs">, bank: string) =>
  !!st.orgs[bank]?.member || st.requests.some((r) => r.shipment === s.id && r.to === bank && !!requestOpened(r))
  || (collectionAnsweredBy(s, bank) && !collectionRecordedForBank({ ...s, bank }))
  || (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === bank && (!!receivedOf(x) || !!actsOf(x)?.length || !!adviceOf(x)))
  // (a document it sent, the credit it issued; an eBL it took and passed on)
  || s.docs.some((id) => { const d = st.docs?.[id]; return d?.submittedBy === bank || eblActedBy(d, bank); });
/** Whom Sila may remind by e-mail on a file: anyone but a bank that hasn't joined it. */
export const remindable = (st: Pick<State, "orgs" | "requests"> & Partial<Pick<State, "bankSets" | "docs">>, s: Pick<Shipment, "id" | "collecting" | "docs">, org: string) =>
  st.orgs[org]?.kind !== "bank" || bankJoined(st, s, org);
/**
 * The importer records its bank's release of the paper documents from the bank's notice, under the bank's reference,
 * once, while they are with that bank outside Sila: the file never waits on a bank that doesn't act here
 * (docs/build/MVP-PLAN.md §1). While the set lies with a bank working on Sila, the bank's own act is the record: it
 * presents and releases the documents (URC 522 Art. 7), and an importer's record beside it could contradict a refusal
 * the bank still gives (В-25). An eBL is released by the bank endorsing it. The button and the command read this one rule.
 */
export const canRecordBankRelease = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  bankReleaseOpen(st, s, a) && !bankWorksHere(st, s);
export const canRecordBankReleaseFromNotice = canRecordBankRelease;
const bankReleaseOpen = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  a.org === importerSide(st, s) && !!person(st, a) && bankReleaseDue(st, s);
/**
 * The importer's bank not working on Sila holds the documents: the importer settles with it there and records its
 * release here, under the bank's reference (the act table's `bank.settle`; the importer's "Settle with …").
 */
export const bankSettlesOutside = (st: Pick<State, "docs" | "orgs"> & Partial<Pick<State, "bankSets">>, s: Shipment) =>
  bankReleaseDue(st, s) && !bankWorksHere(st as St & Partial<Pick<State, "bankSets">>, s);
const bankReleaseDue = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment) => {
  if (!orderStillDue(s) || !s.bank || bankReleaseOf(s) || eblActive(st, s)) return false;
  // an eBL's title passes in Sila, the bank endorsing it to the importer: nothing to record. A bank releases the
  // documents presented to it, the transport document among them: none in yet, nothing is released
  if (s.billKind === "ebl" || !s.checklist.some((i) => TRANSPORT_TYPES.includes(i.type) && docIn(i))) return false;
  const w = docsWithBank({ bankSets: st.bankSets ?? [] }, s);
  if (!w || w.bank !== s.bank || w.ended) return false;
  // the bank releases the originals it holds: a set presented here whose originals are still with the seller holds
  // nothing to release yet, on Sila or off it (matrix run, 7 December: the importer was led to record the issuing bank's
  // release while the bank's page awaited the originals)
  if ((st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && originalsOwedToBank(st, s, x))) return false;
  // a set the bank has acted on is released only where its next act may be the release: refused under the credit and
  // not honoured, it is returned, never released (UCP 600 Art. 16; bank.ts nextActs; manual run E5 offered "Record its
  // release" once the importer had declined to waive)
  const acted = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x) && !!actsOf(x)?.length);
  return !acted.length || acted.some((x) => nextActs(s, x, st.bankSets ?? []).some((k) => k === "released" || k === "accepted" || k === "delivered"));
};
/** The importer's bank works on the file in Sila: it has an account, took the collection on there, or acted on its link. */
const bankWorksHere = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment) => !!st.orgs[s.bank ?? ""]?.member || (collectingAnswer(s) === "accepted" && !collectionRecordedForBank(s))
  || (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && (!!receivedOf(x) || !!actsOf(x)?.length || !!adviceOf(x)));
/** Releasing the goods consigned to it: the bank, once, while it holds them (after a collection ended unpaid too: they
 * stay at its disposal until it releases them). */
/**
 * A paper bill of lading to the bank's order that the bank doesn't hold yet: documents were presented to it under the
 * credit or the collection, and none of their originals is in. A bank endorses only a bill it holds, and the line
 * delivers only against the endorsed original (the owner, 3 November); goods that arrive first go against its shipping
 * guarantee. A waybill or a road or air consignment note takes the bank's release without any original.
 */
export const billNotHeld = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets" | "papers">>, s: Shipment, bank: string) => {
  if (s.mode !== "sea" || eblActive(st, s)) return false;
  const tr = docOf(st, s, "BL");
  if (tr && !orderBill(tr, s)) return false;
  const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === bank && !replacementOf(x) && !bankDeclined(x));
  return sets.length > 0 && !sets.some((x) => !!receivedOf(x));
};
export const canReleaseGoods = (st: St, s: Shipment, a: Actor) =>
  !isCancelled(s) && !!bankHoldOf(s) && !holdReleased(s) && holdingBank(s) === a.org && kind(st, a) === "bank" && !!person(st, a)
  && !billNotHeld(st, s, a.org)
  // (a straight eBL that names the bank as consignee stops with it: the bank releases the goods it holds it for)
  && (!eblActive(st, s) || straightEblHeldBy(st, s, a.org));
/**
 * The goods have arrived and the original bills of lading are still with the importer's bank (under a credit or a
 * collection): the importer records the shipping guarantee its bank issued to the carrier, once, under the bank's
 * reference, while the delivery order is still to come. The guarantee is the bank's to issue; Sila keeps it as the
 * importer states it.
 */
export const canRecordGuarantee = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) => {
  if (a.org !== importerSide(st, s) || !person(st, a) || !orderStillDue(s) || guaranteeStage(s)) return false;
  if (s.mode !== "sea" || !paperBills(s) || !hasArrived(s)) return false;
  if (!s.checklist.some((i) => i.type === "DO" && isOpen(i)) || !s.checklist.some((i) => i.type === "BL" && docIn(i))) return false;
  const w = docsWithBank({ bankSets: st.bankSets ?? [] }, s);
  // the originals still with the bank; or outside the banks, by courier and not in yet
  return (!!w && !w.ended) || billsOnTheWay(s);
};
/** The earliest day a bank's act on the shipping documents can bear (its shipping guarantee to the carrier, which names
 *  the bill; its release of the documents): the bill of lading's, though the file was opened after (manual run 13,
 *  M150: a bank's guarantee of the day before the importer opened the file in Sila could only be recorded as of that
 *  day); the file's opening while no bill is in. */
export const bankActFrom = (st: Pick<State, "docs">, s: Shipment) => homeDay(docOf(st, s, "BL")?.date ?? s.createdAt);
/** The earliest day a body's duty exemption for the shipment can bear: the invoice's (or the proforma's) it rests on,
 *  where that is before the file was opened, else the file's opening (the class of M150). */
export const exemptionFrom = (st: Pick<State, "docs">, s: Shipment) => {
  const d = docOf(st, s, "INV")?.date ?? docOf(st, s, "PROFORMA")?.date;
  const opened = homeDay(s.createdAt);
  return d && homeDay(d) < opened ? homeDay(d) : opened;
};
/**
 * Outside the banks, by sea, the original bills of lading on their way to the importer by courier from
 * whoever holds them, and not yet recorded in its hands: the delivery order is collected with one.
 */
export const billsOnTheWay = (s: Shipment) => billsOut(s);
/**
 * The letters of credit a new file to this supplier may be drawn under, as a further shipment: on the importer's other
 * live files, in from the bank that issued them (QA CF-03), allowing partial shipments (field 43P; unstated, they are allowed: UCP 600 Art. 31 a) and not expired
 * (Art. 6 d). One per credit, from its first file.
 */
export function creditsToDraw(st: Pick<State, "docs" | "orgs" | "shipments">, importer: string, exporter: string): { file: string; ref: string }[] {
  const out: { file: string; ref: string }[] = [], today = homeDay(new Date(clock()).toISOString());
  for (const o of [...st.shipments].sort((x, y) => x.createdAt.localeCompare(y.createdAt))) {
    if (o.importer !== importer || o.exporter !== exporter || o.payment !== "lc" || isCancelled(o)) continue;
    const k = creditOf(st, o), d = k ? st.docs[k.doc] : undefined;
    if (!k?.ref || !d || !creditConfirmed(st, o) || !k.partials || (k.expiry && homeDay(k.expiry) < today) || out.some((x) => x.ref === k.ref)) continue;
    out.push({ file: o.id, ref: k.ref });
  }
  return out;
}
/** The importer records the original bills received, once: by courier from whoever sent them. */
// (past the declaration too, until the goods are released: by sea and land under one multimodal bill, the declaration is
// approved before the originals come, and the goods are delivered at the border against one; manual run 8, M128)
export const canReceiveBills = (st: St, s: Shipment, a: Actor) => a.org === importerSide(st, s) && !!person(st, a) && !isCancelled(s) && !isDone(s) && billsOnTheWay(s);
/**
 * Delivered against the bank's shipping guarantee, and the bank has since released the original bills: the importer
 * records that it handed one to the shipping agent and got the guarantee back (or the agent, that it took it and gave
 * the guarantee back), once. The importer then returns it to its bank, which cancels it.
 */
export const canReturnGuarantee = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  guaranteeOut(s) && !isCancelled(s) && !!person(st, a) && (a.org === importerSide(st, s) || (!!s.agent && a.org === s.agent))
  && s.checklist.some((i) => i.type === "DO" && docIn(i)) && !docsWithBank({ bankSets: st.bankSets ?? [] }, s) && !billsOnTheWay(s);
/**
 * The bank's shipping guarantee still out keeps a file on a desk, released or not (the owner, 6 November): the importer's
 * until the bank records it cancelled (a bank that works outside Sila: until the importer returned it), the shipping
 * agent's until an original bill of lading is handed in for it. The bank's own: view.ts bankKeeps.
 */
export const guaranteeKeeps = (st: Pick<State, "orgs" | "requests"> & Partial<Pick<State, "bankSets" | "docs">>, s: Shipment, org: string) => {
  const g = guaranteeStage(s), bank = guaranteeBank(s);
  if (!g || g === "cancelled" || isCancelled(s)) return false;
  if (!!s.agent && org === s.agent) return guaranteeOut(s);
  if (org === s.importer) return g !== "returned" || (!!bank && bankJoined(st, s, bank));
  return false;
};
/**
 * The file is open for this company: not done (engine.ts isDone: cancelled, or its goods released), or the bank's
 * shipping guarantee still out keeps it open for whoever has a step on it. The one test every reader takes: the home
 * screens' lists, the file list's Open and Archive, the broker's client cards and its past files (manual run E1 again:
 * the importer's file list archived a file whose declaration was approved and filed, while its home asked it to mark
 * the goods released, and the broker's client card counted the same file past).
 */
export const openFor = (st: Parameters<typeof guaranteeKeeps>[0], s: Shipment, org: string | undefined) => !isDone(s) || (!!org && guaranteeKeeps(st, s, org));
/** The guarantee given back to the importer: it records it returned to its bank, once, while the bank hasn't recorded it
 * cancelled. */
export const canReturnGuaranteeToBank = (st: St, s: Shipment, a: Actor) =>
  guaranteeStage(s) === "handedIn" && !isCancelled(s) && a.org === importerSide(st, s) && !!person(st, a);
/** The bank that issued it records it cancelled, once an original bill was handed in in its place: its liability under
 * it ends there (once the importer returned it, or the guarantee came back to it another way). A bank that works on the
 * file outside Sila cancels it in its own system: the file ends with the importer's return of it. */
export const canCancelGuarantee = (st: St & Pick<State, "requests"> & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  ["handedIn", "returned"].includes(guaranteeStage(s) ?? "") && !isCancelled(s) && !!guaranteeBank(s) && a.org === guaranteeBank(s) && !!person(st, a)
  && bankJoined(st, s, guaranteeBank(s)!);
/** The applicant checks the credit its bank issued against its application, once for each version, while no amendment
 * it asked is open (UCP 600 Art. 10). */
/** Paid in advance: the seller confirms the importer's payment reached its account, once, while the file waits for it
 * (whether the transfer confirmation is in or not: the money in its account is what it ships on). */
export const canConfirmPayment = (st: St, s: Shipment, a: Actor) =>
  a.org === s.exporter && !!person(st, a) && !isClosed(s) && s.payment === "advance" && advancePending(s);
/**
 * Paid in advance: the importer says it has paid, once, while the seller still waits for it — its own word, with the
 * day, and no document. It pays at its bank, outside Sila; the bank's transfer confirmation is worth having and Sila
 * asks for it, but a sale never waits on a document for a payment made elsewhere (the owner, 1 November). Once the
 * transfer confirmation is in there is nothing left to say: the document says it.
 */
/** Whoever asked for a document opens what was sent for it: once, to say it has seen it. */
export const canOpenAsked = (st: St, s: Shipment, a: Actor, key: string) =>
  !!person(st, a) && s.checklist.some((i) => i.key === key && rowAskedBy(i, a.org) && docIn(i) && !askerOpened(i));
/** The importer says the invoice's prices differ from its seller's proforma by agreement: while the check against the
 * proforma flags them (engine.ts proformaCheck), on a file still being worked. */
export const canConfirmPriceChange = (st: St, s: Shipment, a: Actor) =>
  a.org === importerSide(st, s) && !!person(st, a) && !isClosed(s) && !isCancelled(s) && !!priceDecision(s);
export const canMarkPaid = (st: St, s: Shipment, a: Actor) =>
  a.org === importerSide(st, s) && !!person(st, a) && !isClosed(s) && s.payment === "advance" && advancePending(s) && !advanceSentOf(s)
  // (it pays against the proforma: until that is in there is nothing to have paid against)
  && !s.checklist.some((i) => i.rule === "P-PROFORMA" && !docIn(i))
  && s.checklist.some((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && isOpen(i) && !docIn(i));
/** A collection that ended unpaid with the documents back (or the accepted draft dishonoured and returned): goods consigned
 * to its bank stay at the bank's disposal, released where the seller instructs (URC 522 Art. 10). */
export const unpaidEnded = (st: Pick<State, "bankSets">, s: Shipment, bank: string) => {
  const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === bank);
  return s.payment === "cad" && sets.some((x) => actsOf(x)?.some((y) => y.kind === "returned")) && !sets.some((x) => actsOf(x)?.some((y) => y.kind === "released" || y.kind === "accepted" || y.kind === "paid"));
};
/** Goods consigned to the collecting bank, its collection ended unpaid and the documents back with the seller, not yet
 * released: the bank holds them at the seller's disposal, and the file stays open until it records them released (URC 522
 * Art. 10; owner, 13 November). (While the collection runs, the bank holds the documents: bankHolds.) */
export const bankKeepsGoods = (st: Partial<Pick<State, "bankSets">>, s: Shipment) =>
  !!bankHoldOf(s) && !holdReleased(s) && unpaidEnded({ bankSets: st.bankSets ?? [] }, s, holdingBank(s)!);
/** The seller instructs that bank on the goods: release them to a party it names, or keep them (owner, 13 November).
 * Any person of the seller's, on its link or its account. */
export const instructsBankOnGoods = (st: St & Partial<Pick<State, "bankSets">>, s: Shipment, a: Actor) =>
  !isCancelled(s) && bankKeepsGoods(st, s) && a.org === s.exporter && !!person(st, a);
/** The companies Sila staffs on the platform: customs, the agencies, lines and agents, banks. A trading company or a
 * brokerage runs its own team. */
const staffedBySila = (st: St, org: string) => !!st.orgs[org] && st.orgs[org].kind !== "trading" && st.orgs[org].kind !== "broker";
/**
 * Sila adds a person at any company with an account: the first person at one it staffs (a customs post's head, an
 * agency's; a bank's, line's or ship agent's, which opens its account), or another seat at a trading company or
 * brokerage, which hears of it (the owner, 30 October and 3 November).
 */
export const canAddPersonAt = (st: St, a: Actor, org: string) =>
  isSila(st, a) && !!st.orgs[org] && !st.orgs[org].removed && (staffedBySila(st, org) || !!st.orgs[org].member)
  // (a bank: only its first administrator; its admin runs its team after that, and Sila keeps suspending it: the owner, c18)
  && (st.orgs[org].kind !== "bank" || !st.orgs[org].member);
/** ...and removes someone it added at a company it staffs (Sila's own staff are managed apart). */
export const canRemovePersonAt = (st: St, a: Actor, org: string, person: string) =>
  isSila(st, a) && staffedBySila(st, org) && st.orgs[org].kind !== "operator" && st.orgs[org].kind !== "bank" && st.people[person]?.org === org && !st.people[person].left;
/** ...and corrects the name of anyone there, one who has left included (the history names them). */
export const canRenamePersonAt = (st: St, a: Actor, org: string, person: string) =>
  isSila(st, a) && staffedBySila(st, org) && st.orgs[org].kind !== "operator" && st.people[person]?.org === org;
/** Sila keeps the directory of shipping lines and agents that files name. */
export const canAddOrg = (st: St, a: Actor) => isSila(st, a);

// ---------------------------------------------------------------- people asking to join customs from a colleague's link
/** A head at customs (at any post, or none): who decides who works there. */
export const customsHead = (st: St, a: Actor) => {
  const p = person(st, a);
  return kind(st, a) === "customs" && !!p && isAdmin(p);
};
/** The link still opens: not switched off, not past its day. */
export const joinLinkOpen = (l: JoinLink | undefined, at = clock()) => !!l && !l.off && Date.parse(l.until) > at;
/** Anyone at customs makes a link for colleagues to ask to join (the owner, 1 November: every officer invites, a head approves). */
export const canOpenJoinLink = (st: St, a: Actor) => kind(st, a) === "customs" && !!person(st, a);
/** ...and switches their own off; a head switches off anyone's. */
export const canCloseJoinLink = (st: St, a: Actor, link: string) => {
  const l = st.orgs[a.org]?.joins?.links.find((x) => x.id === link);
  return !!l && !l.off && kind(st, a) === "customs" && (l.by === a.person || customsHead(st, a));
};
/** A head at customs approves or refuses an ask, once. */
export const canDecideJoin = (st: St, a: Actor, ask: string) => {
  const x = st.orgs[a.org]?.joins?.asks.find((y) => y.id === ask);
  return !!x && !x.decided && customsHead(st, a);
};
/** The asks waiting for a head. */
export const joinAsksFor = (st: St, a: Actor): JoinAsk[] =>
  customsHead(st, a) ? (st.orgs[a.org]?.joins?.asks ?? []).filter((x) => !x.decided) : [];
/**
 * A company working from links asks for its own account from one: a supplier, a forwarder, a shipping line or agent. A
 * bank gets in touch with Sila instead: Sila's team onboards it and opens its account (addPersonAt).
 */
export const claimsAccount = (o?: Pick<State["orgs"][string], "kind">) => o?.kind === "trading" || o?.kind === "carrier";
/** Sila removes a company from the platform: a trader, brokerage, line or bank, never a public body or Sila itself. */
/** recording a body's exemption from a document its law lets it lift: the importer's side, while the document is still to come */
/** saying a line's goods aren't the products a conformity list's row names, or taking it back: the declarant's word
 * on its goods (ТК ЕАЭС ст. 84), the importer's or its customs representative's, while the declaration isn't approved */
export const canAnswerListed = (st: St, s: Shipment, a: Actor) => !!person(st, a) && isLive(s) && !isDeclared(s) && (a.org === s.importer || a.org === s.broker);
/** saying what the goods are imported for where it lifts the proof of conformity (Решение Совета ЕЭК № 130, п. 6): the
 * declarant's word, the importer's or its customs representative's, while the declaration isn't approved */
export const canSetPurpose = (st: St, s: Shipment, a: Actor) => canAnswerListed(st, s, a);
/** saying the goods are one item in parts under the complete item's code (ТК ЕАЭС ст. 117): the same declarant's word */
/** saying whether the goods under a code are medical devices (the registration certificate follows): the same declarant's word */
export const canSetDevice = (st: St, s: Shipment, a: Actor) => canAnswerListed(st, s, a);
/** declaring the goods without the tariff preference or an agreement's rate, at the full rate (actions.ts
 * declareWithoutPreference): the declarant's word, while the file asks a document for it and none of them is in; and
 * claiming it again, while the declaration isn't approved (the owner, 21 December 2026, RA-163) */
export const canForgoPreference = (st: St & Pick<State, "rules">, s: Shipment, a: Actor) => {
  const rows = preferenceRows(st, s);
  return canAnswerListed(st, s, a) && !s.withoutPreference && rows.length > 0 && rows.every((i) => !docIn(i));
};
export const canClaimPreference = (st: St, s: Shipment, a: Actor) => canAnswerListed(st, s, a) && !!s.withoutPreference;
/** What the goods under a code are, where the code doesn't settle their documents (actions.ts chooseProducts): the declarant's. */
export const canChooseProducts = (st: St, s: Shipment, a: Actor) => canAnswerListed(st, s, a);
export const canRecordExemption = (st: St & Pick<State, "rules">, s: Shipment, a: Actor, it: ChecklistItem) =>
  amends(st, s, a) && isOpen(it) && !docIn(it) && !isClosed(s) && !!exemptible(st, s, it);
/** clearing every shipment file at once: Sila's staff, in a sandbox only (files elsewhere are records others keep) */
export const canClearFiles = (st: St, a: Actor) => isSila(st, a) && inSandbox();
/** The companies that close their own account, as Sila removes them (canRemoveOrg): not customs, an agency or Sila. */
export const closesOwnAccount = (o: Pick<Org, "kind"> | undefined) => !!o && ["trading", "broker", "carrier", "bank"].includes(o.kind);
/** A company's admin closes its account (actions.ts closeCompany says what files still stop it). */
export const canCloseCompany = (st: St, a: Actor) => {
  const p = st.people[a.person], o = st.orgs[a.org];
  return !!p && p.org === a.org && isAdmin(p) && closesOwnAccount(o) && !o.removed;
};
/**
 * What ending a person's seat would leave its company without: an admin while others still work there, or anyone at
 * all (its only person closes the company's account instead), as the refusal says it to `who`: the person themselves
 * (their own account) or Sila's staff (deleting it at their request). Null when nothing stops it.
 */
/**
 * A brokerage's last authorised signatory, while files it took on wait for a declaration it approves (the authorised signatory
 * files the declaration: ТК ЕАЭС ст. 401): another authorised signatory first, the files named. `null` when
 * nothing waits on them. (Files read where the state has them: the server's account deletion loads the brokerage's.)
 */
export function licenceEndBlock(st: Pick<State, "orgs" | "people"> & { shipments?: Shipment[] }, p: Person, who: "own" | "theirs"): { code: string; reason: Bi } | null {
  const o = st.orgs[p.org];
  if (o?.kind !== "broker" || !isLicensed(p) || Object.values(st.people).some((x) => x.org === p.org && !x.left && x.id !== p.id && isLicensed(x))) return null;
  const waiting = (st.shipments ?? []).filter((s) => s.broker === p.org && !isCancelled(s) && !isDeclared(s)).map((s) => s.id);
  if (!waiting.length) return null;
  const files = waiting.length > 3 ? `${listIn(waiting.slice(0, 3), "en", { and: false })} and ${waiting.length - 3} more` : listIn(waiting, "en", { and: false });
  return { code: "licensed_first", reason: who === "own"
    ? { en: `You are the only authorised signatory at ${o.short.en}, and ${files} wait for a declaration you approve: add another authorised signatory first`, ru: `Вы — единственный уполномоченный сотрудник в ${ruOf(o.short)}, и декларации, которые вы утверждаете, ждут досье (${files}): сначала добавьте другого уполномоченного сотрудника` }
    : { en: `${p.name.en} is the only authorised signatory at ${o.short.en}, and ${files} wait for a declaration they approve: add another authorised signatory first`, ru: `${ruOf(p.name)} — единственный уполномоченный сотрудник в ${ruOf(o.short)}, и декларации, которые он утверждает, ждут досье (${files}): сначала добавьте другого уполномоченного сотрудника` } };
}

export function seatEndBlock(st: Pick<State, "orgs" | "people"> & { shipments?: Shipment[] }, p: Person, who: "own" | "theirs"): { code: string; reason: Bi } | null {
  const o = st.orgs[p.org], others = Object.values(st.people).filter((x) => x.org === p.org && !x.left && x.id !== p.id);
  if (!others.length && closesOwnAccount(o)) return { code: "close_company_first", reason: who === "own"
    ? { en: `You are the only person at ${o.short.en}: close the company's account instead`, ru: `Вы — единственный сотрудник компании ${ruOf(o.short)}: вместо этого закройте учетную запись компании` }
    : { en: `${p.name.en} is the only person at ${o.short.en}: remove the company instead`, ru: `${ruOf(p.name)} — единственный сотрудник компании ${ruOf(o.short)}: вместо этого удалите компанию` } };
  if (isAdmin(p) && others.length && !others.some((x) => isAdmin(x))) return { code: "admin_first", reason: who === "own"
    ? { en: `Make a colleague an admin of ${o.short.en} first`, ru: `Сначала назначьте коллегу администратором компании ${ruOf(o.short)}` }
    : { en: `${p.name.en} is the only admin at ${o.short.en}: a colleague is made admin first`, ru: `${ruOf(p.name)} — единственный администратор компании ${ruOf(o.short)}: сначала администратором назначается коллега` } };
  return licenceEndBlock(st, p, who);
}
export const canRemoveOrg = (st: St, a: Actor, org: string) =>
  isSila(st, a) && !!st.orgs[org] && !st.orgs[org].removed && ["trading", "broker", "carrier", "bank"].includes(st.orgs[org].kind);
/** Sila's reviewer says what a change at a government source means for Sila's own rules (ADR 0016). */
export const canReviewRegulation = (st: St, a: Actor) => isSila(st, a);
/** "No change to the rules" closes a change whose lines were read only once its reviewer confirmed or rejected the
 * model's reading of it (the owner, c105), where the server has a model read them; a document whose text isn't read
 * has no reading to wait for. */
export const awaitsReading = (st: Pick<State, "regulation">, c: Pick<RegChange, "file" | "analysis">) => !!st.regulation?.reads && !c.file && !c.analysis?.review;
export const canSayNoChange = (st: St & Pick<State, "regulation">, a: Actor, c: Pick<RegChange, "file" | "analysis">) => canReviewRegulation(st, a) && !awaitsReading(st, c);
export { eblReady };
/** The title holder may send an active eBL to a party on another platform (its own people, verified company). */
export const canSendEblAway = (st: St, a: Actor, doc: { ebl?: { state: string; holder: string } }) =>
  !!doc.ebl && doc.ebl.state === "active" && doc.ebl.holder === a.org && !!person(st, a) && eblReady(st, a.org);
/** A company's own people keep its papers: a trading company, a brokerage, a carrier or ship agent, a bank. */
export const canKeepPapers = (st: St, a: Actor) => !!person(st, a) && ["trading", "broker", "carrier", "bank"].includes(st.orgs[a.org]?.kind ?? "");

/**
 * The companies that give their papers when they register: a Russian importer and a customs brokerage. Their
 * registration is finished once each is on their account; until then they don't open files or take appointments.
 */
export const registersPapers = (o?: Pick<State["orgs"][string], "kind" | "profile" | "country" | "member">) =>
  !!o?.member && (o.kind === "broker" || (o.kind === "trading" && o.profile === "importer" && isHome(o.country)));

/**
 * A Russian importer or a brokerage registered on Sila acts on shipments only once Sila has verified it: until then it
 * finishes registering (its papers, its team, its own details) and nothing else.
 */
export const awaitsVerification = (st: Pick<State, "orgs">, org: string) => registersPapers(st.orgs[org]) && st.orgs[org].verified !== "verified";
/**
 * The companies whose papers make their verification: those that register with them, and a carrier, ship agent,
 * forwarder or Russian seller on Sila still being verified (an eBL passes only between verified companies). A foreign
 * supplier gives its own checklist instead (giveKyb); a bank is verified by Sila's team, which opens its account.
 */
export const givesPapers = (o?: Pick<State["orgs"][string], "kind" | "profile" | "country" | "member" | "verified">) =>
  registersPapers(o) || (!!o?.member && (o.kind === "carrier" || (o.kind === "trading" && (o.profile === "forwarder" || (o.profile === "exporter" && isHome(o.country))))) && o.verified !== "verified");




/**
 * A party the file's eBL passes through registers on Sila before it does anything on the file (from its link; a bank
 * through Sila's team, which opens its account): an eBL holds only between companies with their own accounts and
 * people (ГК РФ ст. 53; 63-ФЗ ст. 6, 9). Every other party works from its link, or from an account if it chooses.
 */
export const mustRegister = (st: Pick<State, "orgs" | "docs">, s: Shipment, org: string) =>
  !!st.orgs[org] && !st.orgs[org].member && eblFile(st, s) && eblParties(s).includes(org);

/**
 * A party a link is for works without an account: unless its company has one, or the file's eBL passes through it and it
 * registers first (mustRegister). Its e-mails say so only then (run F, 10 November: a supplier that had just registered
 * for the eBL read "you need no account").
 */
export const worksWithoutAccount = (o: Pick<Org, "id" | "member"> | undefined, s?: Shipment) =>
  !o?.member && !(s && eblFile({ docs: {} }, s) && eblParties(s).includes(o?.id ?? ""));

/**
 * Why a carrier or a forwarder with an account gives its papers, when it must: an eBL on one of its files passes through
 * it (only between verified companies). Otherwise it works from its account without them.
 */
export function papersWhy(st: Pick<State, "orgs" | "docs" | "shipments">, org: string): "ebl" | undefined {
  const o = st.orgs[org];
  if (!o?.member || (o.kind !== "carrier" && o.profile !== "forwarder") || o.verified === "verified") return undefined;
  const live = st.shipments.filter((s) => !isCancelled(s));
  if (live.some((s) => eblFile(st, s) && eblParties(s).includes(org))) return "ebl";
  return undefined;
}

/** The papers a company that registers with them hasn't given yet: missing, or only a number without the paper itself. */
/**
 * An application is complete once the company gave what its role asks for, each paper uploaded (a foreign supplier, its
 * checklist); a person's power-of-attorney check at once. Only a complete application is verified, whatever led to it.
 */
export function applicationComplete(st: Pick<State, "orgs" | "papers" | "docs">, v: Verification) {
  const o = st.orgs[v.org];
  if (v.person) return true;
  if (!o) return false;
  if (v.ready) return true;
  if (o.kyb) return !!o.kyb.given;
  return papersFor(o).every((t) => { const p = st.papers.find((x) => x.org === o.id && x.type === t); return !!p && !!st.docs[p.doc]?.file; });
}
/** The applications Sila's reviewer decides now: each complete, Sila's checks on it (a person's licence and a sign-up that
 * gives no papers at once). One still being completed, whatever the company, is the company's to finish, not the
 * reviewer's: it can't be verified until it is (decideVerification). */
export const reviewQueue = (st: Pick<State, "orgs" | "papers" | "docs" | "verifications">) =>
  st.verifications.filter((v) => v.state === "pending_review" && applicationComplete(st, v));
/** Checking a company's paper with its issuer, on an application still to decide: Sila's reviewers. */
export const canCheckByHand = (st: St, a: Actor, v?: Verification) => isSila(st, a) && v?.state === "pending_review";

export function papersMissing(st: Pick<State, "orgs" | "papers" | "docs">, org: string): DocType[] {
  const o = st.orgs[org];
  if (!givesPapers(o)) return [];
  return papersFor(o).filter((t) => {
    const p = st.papers.find((x) => x.org === org && x.type === t);
    return !p || !st.docs[p.doc]?.file;
  });
}

/**
 * Names another supplier on the file in place of the one named: whoever changes the file (amends), the importer, or the
 * broker who opened the file for its client, as with the file's other details (the owner, 18 December: the broker puts in
 * the next supplier when the first declines).
 */
export const canChangeSupplier = (st: St, s: Shipment, a: Actor) => amends(st, s, a) && !!person(st, a);
/** The importer, or its broker running the file for it, names the supplier on a file opened without one. */
export const canNameSupplier = (st: St, a: Actor, s: Shipment) => onImporterSide(s, a.org) && !!person(st, a) && !s.exporter && !isCancelled(s);
