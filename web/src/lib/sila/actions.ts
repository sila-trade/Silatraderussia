import { fmtDate, fmtMoney, homeDay, homeDays, sentences } from "../format";
import { guaranteeOf, billAmending, billDraftOpen, collectAtBank, eblActive, eblLive } from "./bills";
import { versionChanges } from "./doc-words";
import { CONTACT, HOME, isHome } from "./home";
import { type Bi, listBi, lowerFirst, noStop, owns, upperFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { issuesOriginals, multimodalTo, postBy, postName, CONSIGNMENT_NOTES, customsAt, itemsNamed, ruleName, openingPlace, termsWords, originGroup, isBill, billRow, transportRow, transportRowType, transportDocType, LADING_DOCS, CARRIAGE_TYPES, againName, AGENT_NAME, agentToName, BILL_KINDS, WAYBILLS, COUNTRY, DOC, DOC_GROUPS, billOn, docAs, docNamed, docOn, FROM_ABROAD, hasAgent, incotermOf, PAPER_TYPES, papersFor, PAYMENTS, POSTS, postTakes, readField, RULES, sellerCarries, TRANSPORT_ITEMS, paymentOf, givesSailing } from "./catalog";
import { INCOTERM_RULES, carriageBooker } from "./incoterms";
import { partsAsked, partsSeveral } from "./road";
import { openWith, deliveredAgainst, endorsedKey, paperBills, addDays, amendmentChanges, amendmentsWaiting, choicesAnswered, choicesSaid, codeChoices, creditVersions, deviceQuestions, validPicks, earlierContract, goodsLines, addEvent, agentAtOpening, agentOf, agentRoleOf, arrivalCome, barredOrigin, blComplete, blDraft, buildChecklist, canonRule, certRegs, codesAt, containerList, creditBank, creditDoc, datesInOrder, DAY, docOf, dueAt, exemptible, fileCodeAt, fileParties, forwarderAsks, goodsBySupplier, goodsCallFor, goodsOf, kindsOf, goodToAdd, handable, hasArrived, inParts, invoiceCurrency, isActionable, isAsk, isClosed, isDeclared, isDone, isOpen, isReleased, itemFor, joinBi, kybNeed, land, namedParties, nameItems, openedSinceAsked, orderOf, originalsHow, owedBy, owedFrom, ownerOf, packingListOwed, partDocs, partiesOf, partLabel, priceDecision, readDocument, recarry, recheck, RELEASED_BY, recert, reorigin, repack, repay, rerule, retariff, reterms, rowSender, ruleApplies, ruleDueAt, ruleNote, rulesAt, shipped, shippedInvoice, stage, standInLines, strangersOn, suppliersOf, uid, wanted, withinUnion, releasedAbroad, viaThird } from "./engine";
import { listedRowRef, picksName, PURPOSE_NAME, regName } from "./conformity-words";
import { balanceOf, MIN_TOP_UP, openingFee } from "./payments";
import { financeOf, FINANCE_ID, sellerGaps, VAT_REGIMES, type Seller } from "./finance";
import { SELLER_LABEL } from "./finance-ui";
import { barredBy, DEVICE_ROW, NOT_DEVICE_ROW, dotted, goodsName, hasRate, lineOf, ratesAsOf, type TnvedLine, linesUnder, nameFileGoods, tariffLines, tariffReady } from "./tariff";
import { filesUnder } from "./regulation/impact";
import { FTA_PROOF } from "./regulation/fta";
import { type CircularReading, proposes, readCircular } from "./regulation/circular";
import { inHomeLaw, placeCheck, placeOf, placeOn } from "./places";
import { entryProblem, fromPrevious } from "./entry-rules";
import { agenciesAct, agenciesOn, clock, digest, eblOn, fabricating, fileRef, helpOn, newToken, nowIso, partialState } from "./env";
import { agencyOf } from "./process";
import { agencyDecides, agencyDue, agencyScope, agencyWhen, bodyOf, BOOKING, bookingKind, finalFor, forAgency, isRefusal, lawRequires, measuresFor, measureText, outcomeName, outcomesOf, pathName } from "./agency";
import { citeText, AGENCY_BODIES, authority, bodyShort, DESKS } from "./law";
import { closerMatch, kybByHand, KYB_KEYS, kybKeysOf, KYB_NAME, listsOf, notScreened, plainAccount, SANCTION_LIST, UNCHECKED, verifiedAccounts } from "./kyb";
import { accountOf, accountProblem, checked as ddChecked, DD_NAME, findingKey } from "./diligence";
import { isGov, OPERATOR } from "./gov";
import { handChecks, highOn, reviewOf, reviewSummary, twinOn } from "./review";
import { PERIODS } from "./periods";
import { changesGauge, consignments, declDay, declItems, dutyOnFiling, litresToState, reviewRecord } from "./filing";
import { VALUATION_METHODS, type ValuationMethod } from "./classifiers";
import { actName, actTo, honourOf, advancePending, creditWaitsForSale, chargesOnImporter, examineBy, shortAdviceOk, maturityFrom, againstTerms, askedNow, awaitingOriginals, BANK_DOCS, bankCalls, bankSetDocs, BEFORE_PAYMENT, collectionDueOf, creditAsks, creditConfirmed, creditOf, DISPOSAL, dueFrom, eblWithPresentation, eucp, goodsInstructionWhat, heldBack, heldForAdvance, heldForCredit, heldForProforma, heldOn, importerAsk, instructionWhat, maturityDiffers, maturityOf, nextActs, notForBank, presentationDue, presentBy, proformaPending, protestOnReturn, refIn, requestName, returnFreeFrom, shortDue, shortList, shortOwed, titleNextNow, UNPAID_WAIT_DAYS, unpaidAdvice, unpaidCalls, unpaidInstruction } from "./bank";
import { bankEmailDomain, homeBank } from "./banks";
import { type BriefFigures, monthName } from "./brief";
import { hasJoined, isAdmin, isLicensed, roleOfTitle } from "./roles";
import { partyNames, shortNameOf } from "./legal-forms";
import { lapseWords, placementDue, preliminaryLapse, sendsFor, addsFor, approveBlockers, fileBlockers, outcomeBlockers, prepareBlockers, registeredOn, submitBlockers } from "./procedure";
import { postToday } from "./arrival";
import { declAdvance, declarationDueBy, declarationOf, declStage, fileDeclaration, filedInCustoms, ownDeclaration, reviewStale, reviewStands, undoneFilings } from "./declared";
import { reviewChangedWords } from "./customs-words";
import { flag, need, needNone, type Blocker } from "./refuse";
import { answersForFile, invitationOpensAccount, canSayNoChange, canNameFile, canAssignFile, handlerOf, canRecordCollectionAnswer, canDropPartner, canMarkHandover, redirectTo, payKey, paymentHeld, canChangeSupplier, canManageFinances, canNameSupplier, opensFor, opensOn, recordsClients, canTopUp, canChooseValuationMethod, canEditDeclaration, canReuseContract, canUndoFiling, movesArrival, bankActFrom, exemptionFrom, bankKeepsGoods, instructsBankOnGoods, bankCredit, fromBank, namesCompany, issuesTheBill, checksDraftBill, asksBillAmendment, isFileBroker, takesBack, isTeamAdmin, onTeam, changesAccess, confirmsReading, verifiedAsSupplier, actsAsImporter, standsForImporter, actsAsSeller, ownsBill, namesLine, issuesEbl, canSendOriginals, appointsBroker, invitesBroker, invitesClients, canSetMandateSharing, canEndMandate, canRecordBrokerContract, canShareAsk, canWithdrawAsk, canSendDoc, messageable, canWithdrawBlAmendment, askRefusal, canUndoReview, shareTargets, canAskDocument, canAddSupplier, canChooseSender, senderChoosable, canAskFinancing, canAnswerFinancing, canHandOver, handTargets, canReleaseByTelex, canSetCarriage, canMarkReviewed, bankJoined, creditsToDraw, remindable, canRecordGuarantee, canAskAnotherBank, canReturnGuarantee, canReturnGuaranteeToBank, canCancelGuarantee, canReceiveBills, canRecordDutyExempt, exemptLines, canReturnOriginals, canRecordAfterFiling, canConfirmPayment, canMarkPaid, canConfirmPriceChange, canRecordEarlyRelease, tripDocFor, releaseDue, goodsHere, takesDelivery, canOpenAsked, canSendAdvice, canSendSetOriginals, canReceiveOriginals, unpaidEnded, byLink, agencySees, onBanksSide, canPlanAgency, amends, atCustoms, eblReady, isLive, canNameForwarder, canAskForOrder, canAddOrg, claimsAccount, canClearFiles, canRecordExemption, canAnswerListed, canClaimPreference, canForgoPreference, canSetPurpose, canSetDevice, canChooseProducts, canSetProformaServes, canRemoveOrg, canRemovePersonAt, canRenamePersonAt, canCloseCompany, seatEndBlock, canReplace, canSetDistribution, canDelete, leftFile, applicationComplete, canCheckByHand, canAddPersonAt, canChangeEmail, canAnswerAppointment, canAnswerShipment, canKeepPapers, canSetContact, canSetCustomsCode, canSetOwnEmail, canMakeBankSet, papersMissing, canAddToCorrection, canAnswerBrokerAsk, canAskImporter, canAskSellerFor, canReturn, canReviewRegulation, canSendEblAway, canAnswerSurrender, canShare, customsSees, isParty, isSila, onImporterSide, releaseTargets, canNameBank, canNameSellerBank, canTransferEbl, canPresentSet, canPresentNow, canActOnSet, canAnswerAmendment, canAnswerWaiver, canAnswerPresentation, canDeclineCredit, canAcceptOrder, canDeclineOrder, canAnswerOrderChange, canWithdrawOrderChange, canAnswerCollection, canReleaseGoods, billNotHeld, canReplyQuestion, canPassOn, awaitsVerification, givesPapers, canSetCollectionTerms, canInstructCollection, canDeclineAmendment, declinableAs, bankHolds, creditStands, canSendCreditCancel, canAnswerCreditCancel, canRecordCreditCancel, canRecordBankReleaseFromNotice, canSetBackstop, canRecordStep, canAddInvoice, canDropInvoice, canNameBroker, canOpenJoinLink, canCloseJoinLink, canDecideJoin, joinLinkOpen, sendRecipients, canReclassify, holdsEbl, openLinksTo, COMMAND_DESKS, deskOfKind, LINK_COMMANDS } from "./policy";
import { readOtherwise, type FileReads } from "./form-reading";
import { acceptRulebook, byHand, entitledHolder, innGiven, kppGiven, NAMES_SIGNERS, rulebookAccepted, namedAs, surrenderee, validBic, validCarrierCode, validLei, validOgrn, shortFromName } from "./parties";
import { BANK_PAPERS, bankAtWork, bankSpace, clientOffSila, commercialSet, CUSTOMS, docsOn, importerSide, inForce, othersSent, needsDoc, releasePlan, seesChecklist, seesDoc, sendsAsOwner, toRelease, usersOf, getsLater } from "./view";
import { MAILED, type MailKind } from "./mail";
import { financeable, throughBanks, DUTY_BASES, MAX_OTHER_SUPPLIERS, MODES, SHORTS } from "./types";
import { DUTY_BASIS, RETURNED } from "./exemptions";
import { checkLabel } from "./monitoring";
import { endingOf, type Recorded, recordable } from "./ending";
import { originalsFor, originalsOwed, originalsSentBy, originalsWhat, certsToBank, sentSet } from "./originals";
import { paidAbroad } from "./money";
import type { RegAnalysis, Purpose, Declaration, EarlyReleaseBasis, FilingUndone, PaidOutcome, Request, DutyBasis, AgencyPath, BankActKind, Financing, BankSet, BlForm, ClearanceBy, Disposal, DdCheck, DdKey, KybGiven, BlKind, ChecklistItem, Doc, DocFile, DocType, Ebl, EblElsewhere, EblStep, Goods, Org, KybCheck, KybKey, Line, Measure, Message, Mode, Notice, OtherPlatformParty, Outcome, Question, PaperFinding, Payment, Person, RegChange, Rule, SanctionMatch, Shipment, State, Verification, Ws, Collection, CollectionInstruction, Short, UnpaidInstruction, OrderTerms } from "./types";
import { fileLine, fileTitle, readyTitle } from "./titles";
import { countOf, counted, fragment, isMessage, type Msg, msg, type Ref, type RefOf, renderBi, type Words, wordsOf, edged } from "./msg";
import { flagsFor } from "./open";
import { flagTitle } from "./flag-words";
import { amendmentAsked, brokerAskOpen, brokerRequest, keptByImporter, rowChecked, sentBack } from "./rows";
import { rowQuestion } from "./regulation/rows";
import { wentAheadAudience, wentAheadSaid } from "./went-ahead";
import { type Acts, actsNow, fromRow } from "./workflow/acts";
import { readyByArrival } from "./readiness";
import { dealBehind, orderAwaited } from "./stage";
import { adviceNoticeWords, answerNoticeWords, collectingBankLine, releaseHow } from "./bank-words";
import { actNotices, askBrokerLine, billsInLine, eblMoved, originalsVia } from "./workflow/act-words";
import { CONSENT_VERSION, consentGiven } from "./consent";

// Every change Sila makes, as a pure function of the state: `(st, actor, ...args)`. Each checks who may act (policy.ts)
// and what has to happen first (procedure.ts) before it changes anything, and refuses with the reason when it can't
// (refuse.ts); a change already made changes nothing. The browser runs them on its copy (store.ts); the server runs the same functions
// on the slice of the database a command needs, with its own clock and identifiers (docs/adr/0003). A document the
// exporter submits reaches the importer, who releases it to the broker, customs and whoever else it tags (docs/adr/0014);
// a customs question lands in the checklist of whoever owes the document.

const b = (en: string, ru?: string): Bi => ({ en, ru });
const now = nowIso;

/** A file that isn't there: the change is dropped (the server answers 404). */
export class Missing extends Error {}
/** A command the rules refuse, with why (refuse.ts): the server answers 409, the screen shows the reason. */
export { Refused } from "./refuse";

/**
 * the ТН ВЭД decides which agencies release the goods. On each file whose codes are all lines of it, add the
 * approvals they call for and drop the open ones they don't; record it in the file's history and tell whoever owes
 * the new document (adding it to their open request).
 */
export function applyTariff(st: State, s: Shipment, quiet?: string) {
  applyGoods(st, s, quiet);
  applyInvoice(st, s);
}

/**
 * What the invoice stands for follows it (ТК ЕАЭС ст. 108): the packing list, once it gives each line's
 * packages and weights (repack), and the certificate of origin, once it gives each line's origin, which its sender's
 * signature certifies (reorigin); and what the certificate of conformity stands for follows it: the declaration of each
 * regulation it is issued to (recert, regulation/rows.ts regsAsking). Each comes off while unsent, or back where it is owed again; the file's history says why,
 * and its owner is asked for it on its request, as for a document the rules add (applyRules). One the rules have just
 * put back (`fresh`) comes off unseen.
 */
/** Goods of the Union from another member state are declared to no customs (Договор о ЕАЭС ст. 25 п. 1 пп. 5): no broker takes the file (QA CW-06, RC-05). */
const UNION_NO_BROKER = ["union_no_broker", "Goods of the Union from another member state aren't declared to customs: no broker takes the file", "Товары Союза из другого государства-члена не декларируются в таможне: таможенный представитель им не нужен"] as const;

export function applyInvoice(st: State, s: Shipment, fresh: ChecklistItem[] = []) {
  // the declaration of the country the goods were released in, as read: one that shows another procedure than release for
  // domestic consumption takes the file back to customs (the owner, 8 December: nobody is asked whether they were released)
  const unreleased = releasedAbroad(st, s) === false;
  if (unreleased !== !!s.origin.unreleased) { if (unreleased) s.origin.unreleased = true; else delete s.origin.unreleased; }
  const packed = repack(st, s), origin = reorigin(st, s), cert = recert(st, s);
  const sila = b("Sila", "Sila");
  const off = (it: ChecklistItem, why: Bi, said?: Bi) => {
    if (fresh.includes(it)) return;
    addEvent(s, now(), said ?? renderBi(msg("history.applyInvoice.1", { label: { text: it.label }, why: { text: why } })), sila);
    for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => k !== it.key);
  };
  const on = (it: ChecklistItem, why: Bi) => {
    addEvent(s, now(), renderBi(msg("history.applyInvoice.2", { label: { text: it.label }, why: { text: why, noun: true } })), sila);
    // (on its owner's one request, reopened where it was done, as a document the rules add: once it was asked anything
    // on the file, and unless the document waits for a later step)
    if (onImporterSide(s, it.owner) || heldBack(st, s, it) || !st.requests.some((r) => r.shipment === s.id && r.to === it.owner && !r.until)) return;
    askOwner(st, s, it.owner, [it.key], s.importer);
    notify(st, wsOf(st, it.owner), it.owner, msg("notice.applyInvoice.1", { label: { text: it.label }, file: { code: s.id } }), why, fileHref(wsOf(st, it.owner), s.id), { mail: "documents_asked", asks: [it.key] });
  };
  for (const it of packed.dropped) off(it, b("the invoice gives each line's packages and gross and net weight, and the shipping marks", "в инвойсе для каждой позиции указаны места, вес брутто и нетто, а также маркировка"));
  // (each its own invoice's reason: a further invoice's packing list, numbered as it is)
  for (const it of packed.added) on(it, packingListOwed(st, s, it.part) ?? b(""));
  for (const it of origin.dropped) off(it, b("the invoice gives each line's origin", "в инвойсе для каждой позиции указано происхождение"));
  for (const it of origin.added) on(it, b("The invoice doesn't give each line's origin (EAEU Customs Code, Arts. 108, 314)", "В инвойсе не указано происхождение каждой позиции (ТК ЕАЭС, ст. 108, 314)"));
  // (under the agreement's own article, never the Code's: QA DOP-06)
  for (const it of origin.under) off(it, b(""), renderBi(msg("origin.ftaUnder", { label: { text: it.label }, law: { text: citeText(FTA_PROOF[s.origin.country ?? ""]?.cite.none ?? []) } })));
  for (const it of origin.over) on(it, renderBi(msg("origin.ftaOver")));
  // (the certificate of conformity in stands for the declaration of each regulation it is issued to: QA RG-07)
  for (const it of cert.dropped) off(it, b(""), renderBi(msg("conformity.certCovers", { label: { text: it.label }, regs: { list: certRegs(st, s).map((g) => ({ text: regName(g) })), join: "and" } })));
  for (const it of cert.added) on(it, renderBi(msg("conformity.certShort")));
  // goods of the Union no longer, or now (the invoice states a line of another origin, or none): the customs rows back, or
  // the заявление о ввозе in their place (QA CW-06, RC-05)
  const union = withinUnion(s) !== s.checklist.some((i) => i.rule === "U-TAXAPP") ? [recarry(st, s), reterms(st, s)] : [];
  const why = withinUnion(s) ? msg("origin.unionOnly") : msg("origin.unionNot");
  for (const x of union) for (const it of x.dropped) off(it, b(""), renderBi(msg("origin.unionOff", { label: { text: it.label }, why: { msg: why } })));
  for (const x of union) for (const it of x.added) on(it, renderBi(why));
  // (the importer is told once: the broker it takes for the file is its to choose)
  if (union.length && s.origin.unreleased) tellImporter(st, s, msg("notice.unreleased.1", { file: { code: s.id } }), why);
  return { added: [...packed.added, ...origin.added, ...origin.over, ...cert.added, ...union.flatMap((x) => x.added)], dropped: [...packed.dropped, ...origin.dropped, ...origin.under, ...cert.dropped, ...union.flatMap((x) => x.dropped)] };
}

/** The approvals the goods' tariff lines call for (retariff), as applyTariff takes them. */
function applyGoods(st: State, s: Shipment, quiet?: string) {
  const { added, dropped } = retariff(st, s);
  // (with several suppliers, each supplier whose goods call for it sends its own: goodsSender)
  const own = goodsSender(st, s, added).filter((i) => !added.includes(i));
  const sila = b("Sila", "Sila");
  for (const it of [...added, ...own]) {
    // (the agency that releases the goods named only where agencies are on Sila: not in the MVP)
    const by = agenciesOn() ? agencyOf(it) : undefined;
    addEvent(s, now(), renderBi(it.agencies?.length && by ? msg("history.applyGoods.addedBy", { label: { text: it.label }, by: { text: by } }) : msg("history.applyGoods.added", { label: { text: it.label } })), sila);
    const req = st.requests.find((r) => r.shipment === s.id && r.to === it.owner && r.state === "open");
    if (req) askMore(req, [it.key]);
    // (a supplier asked for it in the same act hears of it there: addInvoice)
    if (it.owner !== quiet) notify(st, wsOf(st, it.owner), it.owner, msg("notice.applyInvoice.1", { label: { text: it.label }, file: { code: s.id } }), msg("notice.applyGoods.1"), fileHref(wsOf(st, it.owner), s.id), { mail: "documents_asked", asks: [it.key] });
  }
  for (const it of dropped) {
    addEvent(s, now(), renderBi(msg("history.applyGoods.1", { label: { text: it.label } })), sila);
    for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => k !== it.key);
  }
}

/**
 * The document rules changed: each running file takes the change where nothing happened yet on the step it changes
 * (rerule). Its history says what changed; whoever owes a document added is asked for it on its request (once it was
 * asked anything on the file, and unless the document waits for a later step), and the importer and its broker hear
 * of a document now needed, no longer needed or now from another company, and of nothing else.
 */
export function applyRules(st: State, s: Shipment, before: Rule[]) {
  const { added, dropped, changed } = rerule(st, s, before);
  // (and what the invoice stands for follows it under the rules as they now stand; a document the rules put back that the
  // invoice stands for, a packing list say, comes and goes unseen)
  const followed = applyInvoice(st, s, added);
  const gone = new Set(followed.dropped);
  const asked = added.filter((i) => !gone.has(i)), packed = { added: followed.added, dropped: followed.dropped.filter((i) => !added.includes(i)) };
  if (!asked.length && !dropped.length && !changed.length && !packed.added.length && !packed.dropped.length) return;
  const sila = b("Sila", "Sila"), t = now();
  // a party outside the importer's side asked for a document it no longer owes hears it is withdrawn: it may be getting
  // one made (the Test walk of 9 November: the supplier e-mailed "Also needed" heard nothing when the rule went off)
  const withdrawn: { org: string; it: ChecklistItem }[] = [];
  const unask = (it: ChecklistItem, org?: string) => {
    for (const r of st.requests) if (r.shipment === s.id && (!org || r.to === org) && r.keys.includes(it.key)) {
      r.keys = r.keys.filter((k) => k !== it.key);
      if (!onImporterSide(s, r.to) && !withdrawn.some((x) => x.org === r.to && x.it.key === it.key)) withdrawn.push({ org: r.to, it });
    }
  };
  const ask = (it: ChecklistItem) => {
    if (onImporterSide(s, it.owner) || heldBack(st, s, it) || !st.requests.some((r) => r.shipment === s.id && r.to === it.owner && !r.until)) return;
    askOwner(st, s, it.owner, [it.key], s.importer);
    notify(st, wsOf(st, it.owner), it.owner, msg("notice.applyInvoice.1", { label: { text: it.label }, file: { code: s.id } }), fileLine(s), fileHref(wsOf(st, it.owner), s.id), { mail: "documents_asked", asks: [it.key] });
  };
  // (said as what the file now needs, never as "the rules": the owner, 9 November, of a morning e-mail listing "The
  // document rules changed" on four files where nothing had changed for its reader)
  const nowNeeded = (it: ChecklistItem, from: Bi) => renderBi(msg("act.applyRules.1", { label: { text: it.label }, from: { text: from } }));
  const noLonger = (it: ChecklistItem) => renderBi(msg("title.applyRules.notNeeded", { label: { text: it.label } }));
  const nowFrom = (it: ChecklistItem, from: Bi) => fragment(msg("act.applyRules.2", { label: { text: it.label }, from: { text: from } }));
  for (const it of asked) { addEvent(s, t, nowNeeded(it, orgName(st, it.owner)), sila); ask(it); }
  for (const it of dropped) { addEvent(s, t, noLonger(it), sila); unask(it); }
  const moved: ChecklistItem[] = [];
  for (const { it, was } of changed) {
    // (a change that leaves who sends it as it was asks nothing of anyone: the file's history keeps it)
    addEvent(s, t, was.owner !== it.owner ? nowFrom(it, orgName(st, it.owner))
      : renderBi(msg("history.applyRules.1", { label: { text: it.label, noun: true } })), sila);
    if (was.owner !== it.owner) { unask(it, was.owner); ask(it); moved.push(it); }
  }
  for (const { org, it } of withdrawn) notify(st, wsOf(st, org), org, fileTitle(s, renderBi(msg("title.applyRules.notNeeded", { label: { text: it.label } }))),
    b("This shipment no longer needs it from you: there is nothing to send for it.", "Для этой поставки он от вас больше не нужен: отправлять нечего."), fileHref(wsOf(st, org), s.id), { mail: "update" });
  // the importer and its broker hear only what changes what someone sends: a document now needed, one no longer needed,
  // or one now from another company; nothing where the change asks nothing of anyone
  const more = [...asked, ...packed.added], fewer = [...dropped, ...packed.dropped];
  if (more.length || fewer.length || moved.length) {
    for (const p of new Set([s.importer, s.broker].filter((x): x is string => !!x && !!st.orgs[x]))) {
      const from = (it: ChecklistItem) => ({ you: { key: it.owner === p ? "yes" : "no" }, from: { org: it.owner } });
      // (whole sentences: the morning e-mail reads "<title>: <these>")
      const lines = [
        ...more.map((it) => renderBi(msg("act.applyRules.needed", { label: { text: it.label, noun: true }, ...from(it) }), { st })),
        ...fewer.map((it) => renderBi(msg("act.applyRules.notNeeded", { label: { text: it.label, noun: true } }))),
        ...moved.map((it) => renderBi(msg("act.applyRules.comesFrom", { label: { text: it.label, noun: true }, ...from(it) }), { st })),
      ];
      notify(st, wsOf(st, p), p, msg("notice.applyRules.1", { file: { code: s.id } }),
        msg("notice.applyRules.lines", { lines: { list: lines.map((l) => ({ text: l })), join: "stop" } }), fileHref(wsOf(st, p), s.id));
    }
  }
  // (what the payment sets the day for keeps its day: under a credit, by the last day to present)
  paymentDates(st, s);
  recheck(st, s);
}

/** A change to the document rules, then every running file takes it (applyRules), against the rules before it. */
function changingRules<T>(st: State, change: () => T): T {
  const was = JSON.parse(JSON.stringify({ rules: st.rules })) as Pick<State, "rules">;
  const out = change();
  for (const s of st.shipments) applyRules(st, s, rulesAt(was));
  return out;
}

/**
 * The letter of credit names the documents the seller presents to be paid. Each the file's checklist doesn't hold goes
 * on the seller's list, due by the last day to present under the credit; one a new version of the credit no longer
 * calls for, and not sent yet, comes off it. The seller hears what was added, on its request.
 */
/**
 * Under a credit the sale sets the day, not Sila: the importer opens its credit by
 * the date the proforma states for it, and where it states none, by the day the goods are due to ship (a seller ships
 * against a credit it holds); the proforma itself has no due date. Once the credit is in, what it calls for from the
 * seller is due by its last day to present, or before arrival where customs needs it sooner (UCP 600 Art. 14(c), 6(d)).
 * Paid in advance, the sale sets the day, not Sila (docs/build/TRADE-FLOWS.md S3, P1): the seller issues its proforma on
 * accepting the order, which no rule times, and the importer pays within the validity the proforma states, if it states
 * one; the seller makes and ships once the money is in.
 */
function paymentDates(st: State, s: Shipment) {
  if (s.payment === "advance") {
    const pf = s.checklist.find((i) => i.rule === "P-PROFORMA" && !!i.doc);
    const valid = pf?.doc ? st.docs[pf.doc]?.validUntil : undefined;
    for (const it of s.checklist.filter((i) => (i.rule === "P-PROFORMA" || i.rule === "P-SETTLE") && isOpen(i))) it.dueAt = it.rule === "P-SETTLE" ? valid : undefined;
    return;
  }
  if (s.payment !== "lc") return;
  const sooner = (x: string, y: string) => (homeDay(x) <= homeDay(y) ? x : y);
  const lc = s.checklist.find((i) => i.type === "LC" && i.owner === s.importer && isOpen(i));
  const pf = s.checklist.find((i) => i.type === "PROFORMA" && i.rule === "P-PROFORMA" && !!i.doc);
  if (lc) lc.dueAt = (pf?.doc ? st.docs[pf.doc]?.creditBy : undefined) ?? s.etd;
  for (const it of s.checklist.filter((i) => i.type === "PROFORMA" && i.rule === "P-PROFORMA" && isOpen(i))) it.dueAt = undefined;
  if (s.payment !== "lc" || !creditConfirmed(st, s)) return;
  // (the transport document is issued on shipment: by the credit's latest shipment date, never its last day to present,
  // which is the seller's to present by; manual runs M1 and M6, 12 November: the line was given the presentation day.
  // Before the goods ship, the last day to present is the credit's expiry, and a credit stating none leaves it unknown:
  // the transport document still takes the latest shipment date)
  const by = presentBy(st, s), calls = bankCalls(st, s), shipBy = creditOf(st, s)?.latestShipment;
  if (!by && !shipBy) return;
  for (const it of s.checklist.filter((i) => i.owner === s.exporter && isOpen(i) && i.type !== "PROFORMA" && calls.includes(i.type))) {
    const base = it.addedBy === "rules" ? dueAt(it.due, s) : it.dueAt;
    const customs = dueAt("before_arrival", s);
    const cap = CARRIAGE_TYPES.includes(it.type) && shipBy ? (by ? sooner(shipBy, by) : shipBy) : by;
    if (!cap) continue;
    it.dueAt = it.due === "before_shipping" ? (customs ? sooner(customs, cap) : cap) : base ? sooner(base, cap) : cap;
  }
  // (each packing list on its invoice's day: the seller issues them together, and a packing list due before its invoice
  // was sent first, its lines guessed from the file's, under a credit that moved the invoice to its presentation day;
  // 29 November)
  for (const pl of s.checklist.filter((i) => i.type === "PL" && i.addedBy === "rules" && isOpen(i))) {
    const inv = s.checklist.find((i) => i.type === "INV" && (i.part ?? 1) === (pl.part ?? 1) && !i.question);
    if (inv?.dueAt) pl.dueAt = inv.dueAt;
  }
}

export function applyCredit(st: State, s: Shipment) {
  creditDocs(st, s);
  // (a credit that calls for the packing list keeps it on the file)
  applyInvoice(st, s);
}

function creditDocs(st: State, s: Shipment) {
  paymentDates(st, s);
  // nothing follows from a credit until it is in from a bank Sila confirmed
  if (s.payment !== "lc" || !creditConfirmed(st, s)) return;
  const asks = creditAsks(st, s), by = presentBy(st, s), ref = creditOf(st, s)?.ref ?? "";
  const added: ChecklistItem[] = [];
  for (const t of asks) {
    const it = s.checklist.find((i) => i.addedBy === "credit" && i.type === t);
    if (it) { it.dueAt = by; continue; }
    const x: ChecklistItem = { key: `credit-${t}`, type: t, label: { ...docOn(s, t) }, owner: s.exporter, due: "before_shipping", dueAt: by, state: "to_submit", addedBy: "credit" };
    s.checklist.push(x); added.push(x);
  }
  const dropped = s.checklist.filter((i) => i.addedBy === "credit" && isOpen(i) && !i.doc && !asks.includes(i.type));
  s.checklist = s.checklist.filter((i) => !dropped.includes(i));
  for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => !dropped.some((i) => i.key === k));
  const sila = b("Sila", "Sila");
  for (const it of dropped) addEvent(s, now(), renderBi(msg("history.creditDocs.1", { credit: { docType: "LC", short: true }, ref: { code: `${ref}` }, label: { text: it.label } }), { st, s }), sila, "banks");
  const names = { en: listIn(added.map((i) => i.label.en), "en", { and: false, things: true }), ru: listIn(added.map((i) => ruOf(i.label)), "ru", { and: false, things: true }) };
  if (added.length) addEvent(s, now(), renderBi(by ? msg("history.creditDocs.calledBy", { credit: { docType: "LC", short: true }, ref: { code: ref }, names: { text: names }, exporter: { org: s.exporter }, day: { date: by } }) : msg("history.creditDocs.called", { credit: { docType: "LC", short: true }, ref: { code: ref }, names: { text: names }, exporter: { org: s.exporter } }), { st, s }), sila, "banks");
  const first = !creditAskedOf(st, s);
  // the proforma was what the credit was applied for with: once the credit counts it is no longer asked for
  const pf = s.checklist.filter((i) => i.type === "PROFORMA" && i.rule === "P-PROFORMA" && isOpen(i) && !i.doc);
  if (pf.length) {
    s.checklist = s.checklist.filter((i) => !pf.includes(i));
    for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => !pf.some((i) => i.key === k));
    addEvent(s, now(), renderBi(msg("history.creditDocs.2", { credit: { docType: "LC", short: true }, proforma: { docType: "PROFORMA" }, ref: { code: `${ref}` } }), { st, s }), sila, "banks");
  }
  // the supplier, held until the credit counted, is asked now for all it owes under it (once)
  // (a file opened before the proforma came first was asked for everything when its credit came in)
  if (first) { s.creditAskedAt = now(); askUnderCredit(st, s); return; }
  if (!added.length) return;
  askOwner(st, s, s.exporter, added.map((i) => i.key), s.importer);
  notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.creditDocs.1", { credit: { docType: "LC", short: true }, names: { text: names }, file: { code: s.id } }),
    (asks) => msg("notice.creditDocs.2", { ref: { code: `${ref}` }, n: { n: asks.length }, by: { date: by } }), fileHref(wsOf(st, s.exporter), s.id), { mail: "documents_asked", asks: added.map((i) => i.key) });
}

/** The supplier was asked for its documents under the credit (marked, or on a file from before the mark). */
const creditAskedOf = (st: State, s: Shipment) => !!s.creditAskedAt
  || (!s.checklist.some((i) => i.type === "PROFORMA") && st.requests.some((r) => r.shipment === s.id && r.to === s.exporter && r.keys.length > 0));

/**
 * The credit is in: the supplier gets one request for everything it owes (the credit's own documents with the rest),
 * and the credit itself, as the beneficiary needs it to ship and present.
 */
function askUnderCredit(st: State, s: Shipment) {
  const k = creditOf(st, s);
  const owed = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i)).map((i) => i.key);
  if (!k || !st.orgs[s.exporter]) return;
  askOwner(st, s, s.exporter, owed, s.importer);
  // the importer's forwarder issues the transport document the credit calls for (its freight invoice follows the loading)
  askForwarder(st, s);
  // what the credit itself calls for, among all the seller owes (Russia's own documents are customs' and the agencies')
  const called = owed.map((key) => s.checklist.find((i) => i.key === key)?.type).filter((t) => !!t && (k.calls ?? []).includes(t)).length;
  const of = called ? (called === owed.length ? b(`, called for by letter of credit ${k.ref}`, ` по аккредитиву ${k.ref}`) : b(`, ${called} of them called for by letter of credit ${k.ref}`, `, из них ${called} требуются по аккредитиву ${k.ref}`)) : b(`, under letter of credit ${k.ref}`, `, по аккредитиву ${k.ref}`);
  addEvent(s, now(), renderBi(msg("history.askUnderCredit.1", { credit: { docType: "LC", short: true }, ref: { code: `${k.ref}` }, exporter: { org: s.exporter }, count: counted("document", owed.length) }), { st, s }), b("Sila", "Sila"), "banks");
  if (orderAwaited(s)) { orderSent(st, s); return; }
  notify(st, wsOf(st, s.exporter), s.exporter, (asks) => msg("notice.askUnderCredit.1", { importer: { org: s.importer }, count: counted("document", asks.length, "obj"), of: { text: of } }),
    fileLine(s), fileHref(wsOf(st, s.exporter), s.id), { mail: "documents_asked", asks: owed });
}
/** The supplier hasn't answered the order yet: what it is sent first is the order, its documents asked once it accepts. */
/** The supplier is told it has an order to read, and to accept or decline (its link opens on it). */
function orderSent(st: State, s: Shipment) {
  // (a seller delivering under D terms that the importer left the clearance to hears of it with the order, in one e-mail)
  const clears = s.clearance?.by === s.exporter;
  notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.orderSent.1", { importer: { org: s.importer, role: true } }),
    fileLine(s), fileHref(wsOf(st, s.exporter), s.id),
    { act: "order.accept", mail: "order", ...(clears ? { lines: [b("You arrange the customs clearance too: once you accept the order, you name the customs broker", "Таможенное оформление тоже организуете вы: после принятия заказа вы назначаете таможенного представителя")] } : {}) });
}

/**
 * A party's one request on a file: its link, or its desk on Sila once it has an account. Every later ask on the file
 * lands on it (reopened when its earlier asks were done), so a party keeps one link per file. A bank's exchange space
 * is its own (`until`).
 */
function requestOf(st: State, s: Shipment, to: string, from: string, keys: string[] = []) {
  // (a party that handed its documents to another company: what that company sends for it is on its request too)
  for (const h of keys.length ? (s.handedTo ?? []).filter((x) => x.from === to) : []) {
    const its = keys.filter((k) => { const i = s.checklist.find((x) => x.key === k); return !!i && sendsFor(s, { org: h.to, person: "" }, i); });
    if (its.length) requestOf(st, s, h.to, from, its);
  }
  const mine = st.requests.filter((r) => r.shipment === s.id && r.to === to && !r.until);
  let r = mine.find((x) => x.state === "open") ?? mine[mine.length - 1];
  if (!r) { r = { id: uid("REQ"), shipment: s.id, from, to, keys: [], at: now(), token: newToken(), via: "link", state: "open" }; st.requests.push(r); }
  r.via = st.orgs[to]?.member ? "sila" : "link";
  // (asked again: what closed it before no longer does)
  if (keys.length) { askMore(r, keys); r.state = "open"; delete r.declined; delete r.withdrawn; }
  return r;
}
/**
 * After the file's rules moved (how the goods travel, where they come from, how they are paid), each party's open request
 * follows what it owes now: what no longer is asked, or now waits for the proforma, the credit or the payment, leaves it;
 * what the supplier and the importer's forwarder may send now joins theirs (the forwarder's freight invoice still waits
 * for the loading). A supplier that declined the order is asked nothing.
 */
function requestsFollow(st: State, s: Shipment, from: string, moved: { added: ChecklistItem[]; dropped: ChecklistItem[] }) {
  const gone = new Set(moved.dropped.map((i) => i.key).filter((k) => !s.checklist.some((i) => i.key === k)));
  for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => {
    if (gone.has(k)) return false;
    const i = s.checklist.find((x) => x.key === k);
    return !i || !!i.doc || !heldBack(st, s, i);
  });
  const declined = orderOf(s)?.answer === "declined";
  for (const o of new Set([s.exporter, s.forwarder])) {
    if (!o || !st.orgs[o] || (o === s.exporter && declined)) continue;
    const keys = askedNow(st, s, o).map((i) => i.key);
    if (keys.length) requestOf(st, s, o, from, keys);
  }
}

/**
 * Another supplier's invoice, where the goods were bought from several suppliers and loaded together (types.ts
 * Shipment.suppliers): one invoice per supplier (the owner, 24 December 2026, c64: no second invoice of the same
 * supplier), with its packing list and, where the file asks one, its certificate of origin, asked of it at once. The
 * checks read them together (engine.ts docOf). An added invoice nobody has sent anything for yet can be taken off again.
 */
export function addInvoice(st: State, a: Actor, shipId: string, from: string | NewParty, codes?: string[], origin?: string) {
  const s = ship(st, shipId);
  need(canAddSupplier(st, a, s), "not_now", "The importer or its broker adds another supplier's invoice, on a file paid on open account, in advance or of no commercial value, before the declaration is approved", "Инвойс другого поставщика добавляет импортер или его таможенный представитель — в досье с оплатой по открытому счету, предоплатой или без коммерческой ценности, до утверждения декларации");
  // (one invoice per supplier: the file's own supplier, or one already on it, has its invoice)
  need(from !== s.exporter && !(typeof from === "string" && s.suppliers?.includes(from)), "one_per_supplier", "Each supplier has one invoice on the file", "У каждого поставщика в досье один инвойс");
  const sup = typeof from === "string" ? (nameable(st, from, "exporter") ? from : undefined)
    : from.name.trim() && from.email.trim() ? inviteOrg(st, a, from.name.trim(), from.country || s.origin.country, from.email.trim(), "exporter") : undefined;
  const kw = codes?.length ? tariffLines(codes.map((hs) => ({ hs }))) : undefined;
  need(!codes?.length || !!kw || !tariffReady(), "goods_from_tariff", "Pick the goods from the ТН ВЭД ЕАЭС, line by line", "Выберите товары по ТН ВЭД ЕАЭС, позиция за позицией");
  notProhibited(kw);
  // (where its goods are made: its own country, unless that is an EAEU one, whose goods move duty-free within the Union the
  // importer states; checked before anything changes on the file)
  const home = (typeof from === "string" ? st.orgs[from]?.country : from?.country) || s.origin.country;
  need(!codes?.length || !!origin || originGroup(home) === "other", "origin_needed", "Say where its goods are made: an origin in a country using the EAEU's tariff preferences is a claim to them", "Укажите, где произведены его товары: происхождение из страны — пользователя тарифных преференций ЕАЭС означает заявление о преференции");
  const barredOther = origin ? barredOrigin(origin) : undefined;
  need(!barredOther, "prohibited", `${barredOther?.what.en} (${barredOther ? citeText(barredOther.cite).en : ""})`);
  need(!!sup && sup !== s.exporter && !partiesOf({ ...s, suppliers: [] }).includes(sup), "not_a_supplier", "Pick the supplier from your list, or invite it by its e-mail", "Выберите поставщика из своего списка или пригласите его по электронной почте");
  const who = sup!;
  const first = (type: DocType) => s.checklist.find((i) => i.type === type && !i.part && !i.question);
  // (the first invoice's packing list, or, where that invoice stood for it, ТК ЕАЭС ст. 108, the rule's: the
  // next invoice's is owed until that invoice is in, repack)
  const r = rulesAt(st).find((x) => x.type === "PL" && x.layer === "baseline");
  // (a certificate of origin asked because the first invoice doesn't certify the origin is that invoice's, not the next's:
  // reorigin asks the next one's once it is in, if it doesn't either)
  const inv = first("INV"), pl = first("PL") ?? (r && ruleApplies(r, s) && wanted(r, s) ? itemFor(r, s) : undefined), coo = first("COO")?.rule === "O-COO-INV" ? undefined : first("COO");
  need(!!inv && !!pl, "no_invoice", "This file has no invoice and packing list to add to", "В этом досье нет инвойса и упаковочного листа, к которым можно добавить");
  const n = Math.max(1, ...s.checklist.map((i) => i.part ?? 1)) + 1;
  const next = (base: ChecklistItem): ChecklistItem => ({ key: `${base.key}-${n}`, type: base.type, label: ruleName(base),
    owner: who, due: base.due, ...(base.dueAt ? { dueAt: base.dueAt } : {}), state: "to_submit", ...(base.rule ? { rule: base.rule } : {}), ...(base.layer ? { layer: base.layer } : {}),
    addedBy: base.addedBy, part: n });
  // (with its own certificate of origin, where the file asks one: a chamber certifies each invoice)
  // (its packing list with it, as the first invoice's: it comes off once that invoice gives each line's packages and
  // weights, repack; ТК ЕАЭС ст. 108 п. 2)
  const added = [next(inv!), next(pl!), ...(coo ? [next(coo)] : [])];
  const before = new Map(s.checklist.map((i) => [i.key, i.owner]));
  s.checklist.push(...added);
  s.suppliers = [...(s.suppliers ?? []), who];
  // its goods, as the importer picked them, stand in for its invoice until it sends it: what they call for is asked
  // now (lines the file opened with for it are there already: createShipment)
  if (codes?.length) {
    const est = standInLines(s.id, s.goods, origin || home, codes).map((l) => ({ ...l, part: n }));
    s.lines = [...s.lines, ...est];
    if (s.opened) s.opened = [...s.opened, ...est];
    applyTariff(st, s, who);
  }
  // the certificates its goods call for are its own to send (goodsSender), with its invoice
  const certs = goodsSender(st, s, s.checklist);
  const mine = [...added, ...s.checklist.filter((i) => i.owner === who && !added.includes(i) && isOpen(i) && !i.doc)];
  // (asked of it now: nothing of it was due before, though the first supplier's may be late)
  for (const i of mine) if (before.get(i.key) !== who) owedFrom(i, now());
  // the other supplier is asked at once: its own deal with the importer is outside the file's terms
  requestOf(st, s, who, s.importer, mine.map((i) => i.key));
  // (another further supplier whose goods call for one too, where the file has three or more: told it is also needed)
  for (const o of new Set(certs.map((i) => i.owner).filter((x) => x !== who && x !== s.exporter))) {
    const its = certs.filter((i) => i.owner === o);
    requestOf(st, s, o, s.importer, its.map((i) => i.key));
    for (const it of its) notify(st, wsOf(st, o), o, msg("notice.applyInvoice.1", { label: { text: it.label }, file: { code: s.id } }), msg("notice.applyGoods.1"), fileHref(wsOf(st, o), s.id), { mail: "documents_asked", asks: [it.key] });
  }
  notify(st, wsOf(st, who), who, mine.length === 1 ? msg("notice.askSupplier.1", { importer: { org: s.importer }, proforma: { docType: "INV" } })
    : msg("notice.nameForwarder.1", { org: { org: s.importer, role: true }, count: counted("document", mine.length, "obj") }),
    fileLine(s), fileHref(wsOf(st, who), s.id), { mail: "documents_asked", asks: mine.map((i) => i.key) });
  const what = renderBi(msg("act.addInvoice.1", { n: { code: `${n}` }, sup: { org: who } }), { st });
  addEvent(s, now(), what, nameOf(st, a));
  audit(st, a, a.org === s.broker ? "broker" : "trade", fileTitle(s, what));
  recheck(st, s);
}

/**
 * With several suppliers on the file, the importer or its broker says which of them sends a certificate still to send:
 * the one a product needs, from the supplier of that product (policy.ts senderChoosable).
 */
export function chooseSender(st: State, a: Actor, shipId: string, key: string, to: string) {
  const s = ship(st, shipId);
  need(canChooseSender(st, a, s), "not_yours", "With several suppliers on the file, the importer or its broker says which sends a document", "Если в досье несколько поставщиков, импортер или его таможенный представитель указывает, кто направляет документ");
  const it = s.checklist.find((i) => i.key === key);
  const sups = suppliersOf(s);
  need(it && senderChoosable(s, it), "not_choosable", "Choose among the certificates a supplier still has to send", "Выберите среди сертификатов, которые поставщику еще предстоит направить");
  need(sups.includes(to) && to !== it!.owner, "not_a_supplier", "Choose another supplier on this file", "Выберите другого поставщика в этом досье");
  const was = it!.owner;
  it!.owner = to;
  owedFrom(it!, now());
  for (const r of st.requests) if (r.shipment === s.id && r.to === was) r.keys = r.keys.filter((k) => k !== key);
  if (!heldBack(st, s, it!)) requestOf(st, s, to, s.importer, [key]);
  notify(st, wsOf(st, to), to, msg("notice.chooseSender.1", { importer: { org: s.importer } }), fileLine(s), fileHref(wsOf(st, to), s.id), { mail: "documents_asked", asks: [key] });
  addEvent(s, now(), renderBi(msg("history.chooseSender.1", { label: { text: it!.label }, to: { org: to }, was: { org: was } }), { st }), nameOf(st, a));
}

/** An invoice added to the file, with its packing list (and certificate of origin), taken off again while nothing has been
 * sent for any of them. */
export function dropInvoice(st: State, a: Actor, shipId: string, part: number) {
  const s = ship(st, shipId);
  need(canAddInvoice(st, a, s), "not_now", "The importer, its broker or the supplier takes an invoice off, before the declaration is approved", "Инвойс снимает импортер, его таможенный представитель или поставщик — до утверждения декларации");
  need(canDropInvoice(st, a, s, part), "not_yours", "Another supplier's invoice is taken off by the importer or its broker", "Инвойс другого поставщика снимает импортер или его таможенный представитель");
  const pair = s.checklist.filter((i) => i.part === part);
  need(pair.length > 0, "no_such_invoice", "There is no such invoice on this file", "В этом досье нет такого инвойса");
  need(pair.every((i) => !i.doc && i.state === "to_submit"), "already_sent", "Something was sent for this invoice: correct it instead", "По этому инвойсу уже что-то направлено: вместо этого исправьте его");
  const keys = pair.map((i) => i.key);
  s.checklist = s.checklist.filter((i) => i.part !== part);
  for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => !keys.includes(k));
  // another supplier with nothing left on the file leaves it: its link stops working
  for (const o of [...new Set(pair.map((i) => i.owner))]) if (s.suppliers?.includes(o) && !s.checklist.some((i) => i.owner === o) && !s.docs.some((d) => st.docs[d]?.submittedBy === o)) {
    s.suppliers = s.suppliers.filter((x) => x !== o);
    if (!s.suppliers.length) delete s.suppliers;
    for (const r of st.requests) if (r.shipment === s.id && r.to === o) { r.state = "done"; r.token = newToken(); }
  }
  const what = renderBi(msg("act.dropInvoice.1", { part: { code: `${part}` } }));
  addEvent(s, now(), what, nameOf(st, a));
  audit(st, a, a.org === s.broker ? "broker" : "trade", fileTitle(s, what));
  recheck(st, s);
}

/**
 * The goods are loaded: the freight invoice the importer's forwarder bills on the transport document is asked now, on
 * its one request (customs adds the freight to the value where the price leaves it out).
 */
function askFreight(st: State, s: Shipment) {
  const fr = s.checklist.find((i) => i.type === "FREIGHT" && isOpen(i) && !onImporterSide(s, i.owner) && !st.requests.some((r) => r.shipment === s.id && r.to === i.owner && r.keys.includes(i.key)));
  if (!fr || !st.orgs[fr.owner]) return;
  // (the act table asks it, as the loading is told: actions.ts tellActs)
  askOwner(st, s, fr.owner, [fr.key], s.importer);
}
/** The documents a "needs N documents" notice asks for, each by name: its e-mail says "Upload what is asked above", so
 * they are what is above (manual run M4 F41, 12 November: "needs 1 document" over nothing). */
const askedLines = (s: Shipment, keys: string[]): Bi[] => s.checklist.filter((i) => keys.includes(i.key)).map((i) => upperBi(i.label));
const upperBi = (x: Bi): Bi => b(upperFirst(x.en), upperFirst(ruOf(x)));
/** What a party owes on the file goes on its one request. */
function askOwner(st: State, s: Shipment, to: string, keys: string[], from: string) {
  // (a supplier named without its e-mail is asked nothing: its documents are added for it, stage.ts dealBehind)
  if (!st.orgs[to] || !keys.length || (s.supplierOff && to === s.exporter)) return;
  requestOf(st, s, to, from, keys);
}
/**
 * The importer's forwarder asked for what it issues when it books (engine.ts forwarderAsks: its freight invoice follows
 * the loading): at opening, once the credit is in, once the payment in advance reaches the seller, or once the proforma
 * is in. One ask, from whoever the file asks for (the importer, or whoever opened the file for it).
 */
function askForwarder(st: State, s: Shipment, from = s.importer) {
  const fw = forwarderAsks(s).map((i) => i.key), to = s.forwarder;
  if (!to || !fw.length || !st.orgs[to]) return;
  // (the act table asks it, as the change is told: actions.ts tellActs)
  askOwner(st, s, to, fw, from);
}

/**
 * Goods consigned to a bank (the transport document names it as consignee) are the carrier's to give the importer
 * only on that bank's release; a corrected document naming someone else lifts the hold.
 */
function holdFor(st: State, s: Shipment, consignee?: string) {
  if (consignee && st.orgs[consignee]?.kind === "bank") { if (s.bankHold?.bank !== consignee) { s.bankHold = { bank: consignee }; consignedToBank(st, s, consignee); } }
  else if (s.bankHold && !s.bankHold.released) delete s.bankHold;
}

/**
 * Goods consigned to a bank under a collection: a bank need not take delivery of goods consigned to it without its prior
 * agreement (URC 522 Art. 10(a)). The collecting bank agrees by taking on the collection; until it has, and for any other
 * bank, the seller and the importer hear it plainly, and the seller has the carrier name another consignee where needed.
 */
function consignedToBank(st: State, s: Shipment, bank: string) {
  if (s.payment !== "cad") return;
  const took = s.collecting?.org === bank && s.collecting.answer === "accepted";
  if (took) return;
  const tr = TRANSPORT_ITEMS.map((t) => docOf(st, s, t)).find((d) => d?.consignee === bank), what = tr ? docOn(s, tr.type, "short") : b("transport document", "транспортный документ");
  const nm = orgName(st, bank), declined = s.collecting?.org === bank && s.collecting.answer === "declined";
  // (the fact whole in the title, the line what follows from it: the line said the title again, run of 10 November)
  const ok = bank === s.bank && !declined;
  const title = fileTitle(s, renderBi(msg("title.consignedToBank.1", { what: { text: what, noun: true }, nm: { text: nm } })));
  const line = ok
    ? b("It need not take delivery of them without its agreement. It agrees by taking on the collection, then releases them once paid.", "Он не обязан принимать их без своего согласия. Он соглашается, принимая инкассо к исполнению, и выдает их после оплаты.")
    : b(`It ${declined ? "declined the collection" : "isn't the bank collecting it"}, and need not take delivery of them without its agreement. Have the carrier name ${s.bank ? orgName(st, s.bank).en : orgName(st, s.importer).en} as consignee instead, or agree it with ${nm.en}.`, `Он ${declined ? "отказался от инкассо" : "не является инкассирующим банком"} и не обязан принимать их без своего согласия. Попросите перевозчика указать грузополучателем ${ruOf(s.bank ? orgName(st, s.bank) : orgName(st, s.importer))} или согласуйте это с ${ruOf(nm)}.`);
  for (const p of [s.exporter, s.importer].filter((x) => !!st.orgs[x]))
    notify(st, wsOf(st, p), p, title, line, fileHref(wsOf(st, p), s.id), { mail: ok ? "update" : "correction" });
}

/** The bank the goods are consigned to released them to the importer (or, on the seller's instruction after its
 * collection went unpaid, to the party it named: `other`), under its reference: recorded once. `told`: the parties the
 * act it is part of has told already (the documents' release, which carries the endorsed bill): one act, one notice
 * each (manual run 13, M152). */
function bankReleased(st: State, s: Shipment, a: Actor, ref: string, other?: string, told: string[] = []) {
  if (!s.bankHold || s.bankHold.bank !== a.org || s.bankHold.released) return;
  s.bankHold.released = { at: now(), ref, by: a.person, ...(other ? { to: other } : {}) };
  // with an eBL, endorsing (or returning) it is the release: that act's own history line and its notice to the new
  // holder say so (transferEbl), and the others see where title is in Sila; nothing is said apart (D304)
  if (eblActive(st, s)) return;
  // by sea it endorses the bill of lading to the importer; by air and road it gives its release to the carrier's agent
  const bank = orgName(st, a.org);
  // (the goods themselves are the carrier's to deliver and customs' to release: the bank gives only its own release)
  // (said to each as it reads it: the importer it is released to as "you", the agent it goes through as "you")
  const howFor = (p?: string) => releaseHow(st, s, p, other);
  const how = howFor();
  addEvent(s, now(), renderBi(msg("history.bankReleased.1", { bank: { text: bank }, how: { text: how }, ref: { code: `${refIn(ref)}` } })), bank, "release");
  for (const p of [s.importer, s.agent].filter((x): x is string => !!x && !told.includes(x)))
    // (the act whole in the title, and the line what it adds: its reference, else the file; the line said the title again)
    notify(st, wsOf(st, p), p, msg("notice.bankReleased.1", { bank: { text: bank }, part2: { text: howFor(p) }, file: { code: s.id } }),
      // (the carrier's agent: told by the act table, act-words.ts "goods.release")
      ref.trim() ? msg("notice.bankReleased.2", { trim: { code: `${ref.trim()}` } }) : fileLine(s), fileHref(wsOf(st, p), s.id), { mail: "update", ...(p === s.agent ? { act: "goods.release" } : {}) });
}

/**
 * The bank the goods are consigned to releases them to the importer under its own reference, once the importer has
 * paid or accepted: it endorsed the bill of lading to the importer, or gave the carrier its release for an air waybill
 * or a truck's consignment note. The carrier's agent issues the delivery order on it. The decision is the bank's.
 */
export function releaseGoods(st: State, a: Actor, shipId: string, ref: string, to = "") {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  need(!billNotHeld(st, s, a.org), "bill_not_held", "The original bills of lading aren't with you yet: you endorse the bill once you have recorded them received", "Оригиналов коносамента у вас еще нет: индоссируйте коносамент после того, как отметите их получение");
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  need(canReleaseGoods(st, s, a), "not_the_bank", "Only the bank the goods are consigned to releases them, once", "Выдать товары может только банк-грузополучатель, и только один раз");
  // to another party only once the collection ended unpaid, where the seller instructs (URC 522 Art. 10)
  const other = to.trim().slice(0, 200);
  need(!other || unpaidEnded(st, s, a.org), "not_ended", "The goods go to another party only once the collection ended unpaid", "Товары передаются другой стороне только после того, как инкассо завершилось без оплаты");
  // one hand-over: the bill endorsed to the importer goes with the documents the bank holds for it, so their release is
  // recorded with it (and releasing the documents releases the goods, recordBankAct)
  const held = other ? undefined : (st.bankSets ?? []).find((x) => x.shipment === s.id && x.to === a.org && !x.replacedBy && nextActs(s, x, st.bankSets).includes("released"));
  if (held) return recordBankAct(st, a, s.id, held.id, "released", ref);
  bankReleased(st, s, a, ref.trim(), other || undefined);
  const whom = other ? b(other) : orgName(st, s.importer);
  audit(st, a, "trade", renderBi(msg("audit.releaseGoods.1", { id: { code: `${s.id}` }, whom: { text: whom }, trim: { code: `${refIn(ref.trim())}` } })));
}

/**
 * The seller's instruction on goods consigned to the bank, once its collection with it ended unpaid and the documents
 * went back: release them to the party it names (the importer, if it pays after all, or another buyer), or keep them at
 * its disposal. The bank acts on it and records the release (releaseGoods); the decision to release stays the bank's
 * (URC 522 Art. 10; owner, 13 November). A later instruction replaces an earlier one.
 */
export function instructBankOnGoods(st: State, a: Actor, shipId: string, kind: "release" | "keep", to = "") {
  const s = ship(st, shipId);
  need(instructsBankOnGoods(st, s, a), "not_now", "Only the seller instructs the bank on goods consigned to it, once its collection ended unpaid", "Указания банку о товарах, отправленных в его адрес, дает только продавец — после того как инкассо завершилось без оплаты");
  need(kind === "release" || kind === "keep", "bad_kind", "Choose what the bank does with the goods", "Выберите, что банк делает с товарами");
  const party = kind === "release" ? to.trim().slice(0, 200) : "";
  need(kind !== "release" || party, "no_party", "Name the party the bank releases them to", "Укажите сторону, которой банк выдает товары");
  const hold = s.bankHold!, t = now();
  hold.instruction = { kind, ...(party ? { to: party } : {}), at: t, by: a.person };
  const seller = orgName(st, a.org), bank = orgName(st, hold.bank), what = goodsInstructionWhat(hold.instruction);
  addEvent(s, t, renderBi(msg("history.instructBankOnGoods.1", { seller: { text: seller }, bank: { text: bank }, what: { text: what } })), nameOf(st, a), "banks");
  notify(st, wsOf(st, hold.bank), hold.bank, msg("notice.instructBankOnGoods.1", { seller: { text: seller }, what: { text: what }, file: { code: s.id } }),
    msg("notice.instructBankOnGoods.2", { kind: { key: kind } }), fileHref(wsOf(st, hold.bank), s.id), { mail: "bank_act", act: "goods.instruct" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.instructBankOnGoods.1", { bank: { text: bank }, id: { code: `${s.id}` }, what: { text: what } })));
}

export type { Actor } from "./policy";
type Actor = import("./policy").Actor;

const ship = (st: State, id: string) => { const s = st.shipments.find((x) => x.id === id); if (!s) throw new Missing(id); return s; };
/** A file still being worked: not cancelled, and not closed (a finished file is archived, kept as it is). */
const stillOpen = (s: Shipment) => {
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  need(!isClosed(s), "closed", "The file is closed and archived", "Досье закрыто и передано в архив");
};
// someone on a link Sila knows only by e-mail is named by its company, until it signs with its own name
// who took a step, as it reads, with the company it took it for (the history tells the companies apart by it)
const nameOf = (st: State, a: Actor): Bi & { org: string } => ({ ...((st.people[a.person] && !st.people[a.person].unnamed ? st.people[a.person].name : undefined) ?? st.orgs[a.org]?.short ?? b("Someone", "Сторона")), org: a.org });

/**
 * A step taken past what the procedure still had open (its flags), at the discretion of whoever took it: kept on the
 * file and in its history, so everyone who sees the file sees what was open when it went ahead (docs/adr/0018).
 */
function goneAhead(st: State, s: Shipment, a: Actor, step: string, open: readonly Blocker[], type?: DocType) {
  if (!open.length) return;
  // (who reads it, and its history line, is its kind's: went-ahead.ts WENT_AHEAD)
  const audience = wentAheadAudience(step);
  // (what was open as the file keeps it, for anyone who reads it: its record, never the words said to the one going ahead)
  const kept = open.map(({ code, reason, record, on }) => ({ code, reason: record ?? reason, ...(on ? { on } : {}) }));
  (s.wentAhead ??= []).push({ step, at: now(), org: a.org, by: a.person, open: kept, ...(type ? { type } : {}) });
  addEvent(s, now(), renderBi(wentAheadSaid(kept)), nameOf(st, a), audience);
}
const orgName = (st: State, id?: string): Bi & { org?: string } => (id && st.orgs[id] ? { ...st.orgs[id].short, org: id } : b("—"));

/**
 * Tell a company something. Importers, brokers, customs and Sila read it in their workspace; when it is something to
 * act on or to know at once (`mail`, its e-mail in mail.ts), the people it is for get it by e-mail too, and the day's
 * e-mail leaves it out. A supplier, forwarder, shipping agent or bank has no workspace: Sila e-mails them, with the
 * link to their request for that file, and keeps a record of the e-mail on the file. Customs and the agencies are
 * e-mailed only what is for one of their people (the answer to an officer's question, the head's brief and rules to
 * sign): their files, thousands at a post, stay on their desk and out of every e-mail.
 */
/**
 * Where a notice goes and what e-mail it makes. A notice asking for documents carries the documents it asks for (`asks`,
 * their keys on the file), never a list of its own making: its e-mail says "Upload what is asked above", and a notice
 * that left them out sent nothing above (manual run 2, 15 November; F41, 12 November, the same). The type holds every
 * caller to it.
 */
type NoticeTo = { post?: string; person?: string; shipment?: string; act?: string }
  & ({ mail: "documents_asked"; asks: string[]; lines?: never } | { mail?: Exclude<MailKind, "documents_asked">; lines?: Bi[]; asks?: never });
/** The documents a notice asks for, each by name, but those its heading or its line already names (said once). */
function askedMailLines(st: State, shipment: string | undefined, keys: string[], title: Bi, body: Bi): Bi[] {
  const s = shipment ? st.shipments.find((x) => x.id === shipment) : undefined;
  if (!s) return [];
  const said = `${title.en} ${body.en}`.toLowerCase();
  return askedLines(s, keys).filter((x) => !said.includes(x.en.toLowerCase()));
}
// A file's notices of the acts told from their rows (acts.ts fromRow) come from the act table: an act that opens tells its
// doer, one done tells who asked for it and who waited on it (workflow/act-words.ts actNotices), on every file
// (docs/build/PROCESS-MODEL.md, step 5). The commands' own notices of those acts are held back while the table tells it.
/** The file the act table tells while a command runs on it, and the files there were before it (one the command opens is
 * told from its rows too): the command's notices of the same acts are held back. */
let tableFile: string | undefined, tableKnown: Set<string> | undefined;
/** The files ready to declare before the running command, with the broker told so: not told again (brokerToBeTold, Obs-8g) */
let readyBefore: Set<string> | undefined;
/** A command's notices of acts told from their rows, kept aside until the table has told the file. */
let held: { file: string; org: string; act: string; send: () => void }[] | undefined;
/** A command's request for documents on a file the table tells, kept aside: the table alone says whether, and for what, a
 * company is asked now (tellActs); the command's words go out where it asks for just what the table asks. */
let asksHeld: { file: string; org: string; keys: string[]; send: (keys: string[]) => void }[] | undefined;
/** The act table's notices for a change on a file, each with the e-mail its act makes: those of the acts told from their
 * rows (acts.ts fromRow), the file's line under what has no line of its own. */
const sameKeys = (x: string[], y: string[]) => x.length === y.length && x.every((k) => y.includes(k));
function tellActs(st: State, s: Shipment, before: Acts, by?: string): { to: string; acts: string[] }[] {
  const after = actsNow(st, s, clock()), told = actNotices(st, s, before, after, by, clock(), fromRow);
  for (const n of told) {
    // (the command that asked for just these documents says it in its own words: the credit's documents, an invoice to fix)
    const mine = n.mail === "documents_asked" ? asksHeld?.findIndex((h) => h.file === s.id && h.org === n.to && sameKeys(h.keys, n.asks ?? [])) ?? -1 : -1;
    if (mine >= 0) { asksHeld!.splice(mine, 1)[0].send(n.asks ?? []); continue; }
    const ws = wsOf(st, n.to), where = { shipment: s.id, ...(n.to === CUSTOMS ? { post: s.post } : {}) };
    notify(st, ws, n.to, n.title, n.body ?? fileLine(s), n.href ?? fileHref(ws, s.id), n.mail === "documents_asked" ? { ...where, mail: "documents_asked", asks: n.asks ?? [] } : { ...where, ...(n.mail ? { mail: n.mail } : {}), ...(n.lines ? { lines: n.lines } : {}) });
  }
  // (a company newly named to documents that wait, the agent named before the goods arrive or the bank releases them,
  // hears it from the command that named it, in its words: what it will send, and on what; bank-flow, manual run 26)
  for (const h of [...(asksHeld ?? [])].filter((x) => x.file === s.id && !told.some((n) => n.to === x.org))) {
    const row = (k: string) => [after.find((a) => a.row === k), before.find((a) => a.row === k)] as const;
    if (h.keys.every((k) => { const [x, w] = row(k); return x?.state === "waiting" && x.org === h.org && w?.org !== h.org; })) { asksHeld!.splice(asksHeld!.indexOf(h), 1); h.send(h.keys); }
  }
  return told.map((n) => ({ to: n.to, acts: n.act.split(",").map((k) => k.split("|")[0]) }));
}
/** The file a link names (`?id=`), without the anchor after it (`#questions`). */
const hrefId = (href: string) => /[?&]id=([^&#]+)/.exec(href)?.[1];
/** Whether the act table tells this file once the running command is done: the file it acts on, or one it opened. */
const tableTells = (st: State, id: string) => id === tableFile || (!!tableKnown && !tableKnown.has(id) && st.shipments.some((x) => x.id === id));
/** What a notice says, or, for one asking for documents, what it says of those asked of its reader (their count). */
type Said =Words | ((asks: string[]) => Words);
function notify(st: State, ws: Ws, org: string, saying: Said, sayingMore: Said, href: string, to?: NoticeTo) {
  // a company Sila removed hears nothing more; nor does an agency's desk while agencies are set aside (none opens: it
  // would only gather notices, and its people e-mails, from the files it was on before)
  if (st.orgs[org]?.removed || (st.orgs[org]?.kind === "agency" && !agenciesOn())) return;
  // nor does a broker's client off Sila: it hears of its files from its broker, never from Sila, whichever command tells
  // the importer (view.ts clientOffSila; the walk of a broker's client off Sila, 15 December)
  if (clientOffSila(st, org)) return;
  // (a command's notice of an act told from its row: the row tells it (tellActs))
  // (kept aside while the command runs, and sent after it unless the table told that company of that act: tellActs)
  if (to?.act && held && fromRow(to.act)) { const id = to.shipment ?? hrefId(href);
    if (id && tableTells(st, id)) {
      held.push({ file: id, org, act: to.act, send: () => notify(st, ws, org, saying, sayingMore, href, { ...to, act: undefined }) }); return; } }
  // the shipment it is about, when the link is to one (a link to a client or a company is not)
  // (or the one named, for a link to a list: a broker's requests)
  const id = to?.shipment ?? hrefId(href);
  const shipment = id && st.shipments.some((x) => x.id === id) ? id : undefined;
  // documents asked are asked of whoever sends each (engine.ts rowSender): those another company sends for the reader,
  // of that company, on its own e-mail; a reader all of whose are sent for it is told who sends them (manual run E2: the
  // forwarder the supplier handed its documents to heard nothing once the proforma came in, and the supplier was asked
  // for all three)
  if (to?.mail === "documents_asked" && shipment) {
    const s = st.shipments.find((x) => x.id === shipment)!;
    const by = (k: string) => { const it = s.checklist.find((i) => i.key === k); return it ? rowSender(s, it) : org; };
    const theirs = to.asks.filter((k) => by(k) !== org);
    for (const h of new Set(theirs.map(by))) askHanded(st, s, org, h, theirs.filter((k) => by(k) === h));
    if (theirs.length && theirs.length === to.asks.length) {
      notify(st, ws, org, typeof saying === "function" ? saying(to.asks) : saying, msg("notice.sentForYou", { them: { org: by(theirs[0]) }, count: counted("document", theirs.length) }), href,
        { shipment, mail: "update", lines: askedLines(s, theirs) });
      return;
    }
    if (theirs.length) to = { ...to, asks: to.asks.filter((k) => by(k) === org) };
  }
  // (a request for documents on a file the table tells: kept aside for it, tellActs)
  if (to?.mail === "documents_asked" && asksHeld && shipment && tableTells(st, shipment)) { const was = to;
    asksHeld.push({ file: shipment, org, keys: was.asks, send: (keys) => notify(st, ws, org, saying, sayingMore, href, { ...was, asks: keys }) }); return; }
  const asked = to?.mail === "documents_asked" ? to.asks : [];
  const said = typeof saying === "function" ? saying(asked) : saying, saidMore = typeof sayingMore === "function" ? sayingMore(asked) : sayingMore;
  // (said as catalogue messages, or as words not moved into the catalogue yet: the words as the company reads them)
  const ctx = { st, s: shipment ? st.shipments.find((x) => x.id === shipment) : undefined, viewer: org };
  const title = wordsOf(said, ctx), body = wordsOf(saidMore, ctx);
  // (a body the documents asked for are added to is kept as said: its message is only the first part of it)
  const lines = to?.mail === "documents_asked" ? askedMailLines(st, shipment, to.asks, title, body) : to?.lines;
  const sayBody = isMessage(saidMore) && !lines?.length;
  const say = isMessage(said) || sayBody ? { say: { ...(isMessage(said) ? { title: said } : {}), ...(sayBody ? { body: saidMore as Msg } : {}) } } : {};
  const subject = shipment && !title.en.includes(shipment) ? fragment(msg("notice.toldTaken.1", { what: { text: title }, file: { code: `${shipment}` } })) : title;
  if (byLink(st, org)) {
    // a bank that hasn't joined the file hears from its customer, who sends it the link: never from Sila; but a bank named
    // to collect is asked at once to take the collection on or decline it, on its link (URC 522 Art. 1(c); QA CF-10)
    const on = shipment ? st.shipments.find((x) => x.id === shipment) : undefined;
    if (st.orgs[org]?.kind === "bank" && !(on && bankJoined(st, on, org)) && to?.mail !== "collection_asked") return;
    const reqs = st.requests.filter((r) => r.to === org && r.shipment === shipment);
    // (one still owing a document and with no request yet is given its link: the e-mail is its way in, A5-02; but not
    // for a document that waits for the credit, the payment or the proforma: the forwarder on a credit file was handed
    // its link when the dates were set, before the bank had issued, release run of 8 December)
    const req = reqs.find((r) => r.state === "open") ?? reqs[reqs.length - 1] ?? (on && on.checklist.some((i) => rowSender(on, i) === org && isOpen(i) && !heldBack(st, on, i)) ? requestOf(st, on, org, on.importer) : undefined);
    // nothing is asked of it: no link to give it, so no news by e-mail; nor to a company named without an address
    if (!req || !contactOf(st, org)) return;
    st.mails.unshift({ id: uid("ML"), at: now(), to: org, email: contactOf(st, org), shipment, subject, body, token: req.token, ...(lines?.length ? { lines } : {}),
      // a bank: its act to take (documents presented, a collection to take on, a draft falling due), news of the file, or
      // else its exchange space; anyone else: what it is asked, or news (the link opens from either), or else its request
      kind: st.orgs[org]?.kind === "bank" ? (to?.mail && (["bank_act", "update", "collection_asked", "decision", "reminder", "correction"] as MailKind[]).includes(to.mail) ? to.mail : "bank") : to?.mail ?? "request" });
    if (req && (!req.sent || (req.lastAsked && req.sent < req.lastAsked))) req.sent = now();
    return;
  }
  const told = lines?.length ? b(`${body.en} ${sentences(lines.map((x) => x.en))}`.trim(), `${ruOf(body)} ${sentences(lines.map((x) => ruOf(x)))}`.trim()) : body;
  const desk = (ws === "customs" || ws === "agency") && !to?.person;
  const n: Notice = { id: uid("N"), ws, org, at: now(), title, body: told, href, read: false, ...say, ...(shipment ? { shipment } : {}), ...(to?.post ? { post: to.post } : {}), ...(to?.person ? { person: to.person } : {}), ...(desk ? { desk: true as const } : {}) };
  st.notices.unshift(n);
  // (e-mailed at once only what is key (mail.ts MAILED); the rest goes in the day's e-mail, sendDigests)
  if (to?.mail && !desk && MAILED.has(to.mail) && mailPeople(st, org, subject, body, href, to.mail, shipment, { ...to, lines }, n.id)) n.mailed = true;
  // a company with an account is asked on its desk: the notice there is its request sent
  if (to?.mail && !desk) {
    const req = shipment && st.requests.find((r) => r.to === org && r.shipment === shipment && r.state === "open");
    if (req && (!req.sent || (req.lastAsked && req.sent < req.lastAsked))) req.sent = now();
  }
}
/**
 * E-mail the people at a company in Sila: everyone working there, or the one person (an officer assigned a file), or
 * those at the post (customs). Returns whether anyone was e-mailed.
 */
function mailPeople(st: State, org: string, subject: Bi, body: Bi, href: string, kind: MailKind, shipment?: string, to?: { post?: string; person?: string; lines?: Bi[] }, notice?: string) {
  // (a file's news goes to the one who answers for it at the company, where someone does: the owner, c106)
  const s = shipment ? st.shipments.find((x) => x.id === shipment) : undefined;
  const one = to?.person ?? (s ? handlerOf(st, s, org) : undefined);
  const people = Object.values(st.people).filter((p) => p.org === org && !p.left && !!p.email && (!one || p.id === one) && (!to?.post || !p.post || p.post === to.post));
  for (const p of people) st.mails.unshift({ id: uid("ML"), at: now(), to: org, person: p.id, email: p.email, shipment, subject, body, href, kind, ...(to?.lines?.length ? { lines: to.lines } : {}), ...(notice ? { notice } : {}) });
  return people.length > 0;
}
export { byLink };
/** A company off Sila named without an e-mail: nothing can be sent to it (inviteOrg). */
const unreachable = (st: State, org: string) => !!st.orgs[org] && !st.orgs[org].member && !st.orgs[org].email.trim() && !contactOf(st, org);
const contactOf = (st: State, org: string) => Object.values(st.people).find((p) => p.org === org && !p.left && p.admin)?.email ?? st.orgs[org]?.email ?? "";

/** Documents added to a request: when it was last asked, so that an e-mail or an opening from before reads as before. */
function askMore(r: Request, keys: string[]) {
  const fresh = keys.filter((k) => !r.keys.includes(k));
  if (!fresh.length) return;
  r.keys = [...r.keys, ...fresh];
  r.lastAsked = now();
}

/** A request link opened for the first time (or for the first time since another document was asked on it). */
export function openedLink(st: State, a: Actor, token: string) {
  const r = st.requests.find((x) => x.token === token);
  need(r, "no_link", "This link doesn't exist", "Такой ссылки нет");
  need(r.to === a.org, "not_your_link", "This link is another party's", "Эта ссылка принадлежит другой стороне");
  if (openedSinceAsked(r)) return;
  r.opened = now();
  // a foreign supplier sees, on its link, what Sila asks to verify it
  const o = st.orgs[a.org];
  if (o) askKyb(st, o, false);
}
function audit(st: State, a: Actor, ws: Ws, what: Bi, post?: string) {
  const who = nameOf(st, a), org = orgName(st, a.org);
  // the server acting for Sila (publishing its rules, the daily screening) is Sila, not someone at it
  // (a company's contact no one has named yet, on its request link, is the company itself: named once, manual run 4, M41)
  st.audit.unshift({ id: uid("AU"), at: now(), who: st.people[a.person] && !st.people[a.person].unnamed ? fragment(msg("engine.originCheck.1", { what: { text: who }, cite: { text: org } })) : b(org.en, ruOf(org)), what, ws, org: a.org, post: ws === "customs" ? post ?? st.people[a.person]?.post : undefined });
}
const wsOf = (st: State, org: string): Ws => deskOfKind(st.orgs[org]?.kind);
/** Where a file opens for a workspace: the one link every notice, e-mail and screen points to. */
export const fileHref = (ws: Ws, id: string) => (ws === "broker" ? `/broker/file/?id=${id}` : ws === "customs" ? `/customs/pack/?id=${id}` : ws === "agency" ? `/agency/file/?id=${id}` : `/trade/shipment/?id=${id}`);
/** The file a notice is about: the one it names, else the one its link opens (fileHref: `?id=`); it goes with the file (A6-08). */
export const fileOfNotice = (n: Pick<Notice, "shipment" | "href">) => { const id = n.shipment ?? hrefId(n.href); return id ? decodeURIComponent(id) : undefined; };

/**
 * The file reaches the post with the first documents customs is sent (the supplier's invoice among them: view.ts
 * toRelease): the desk lists it from now, with one notice there. No e-mail: the desk is where a post's files are.
 */
function reachCustoms(st: State, s: Shipment, docs: Bi) {
  if (s.customs.reachedAt) return;
  s.customs.reachedAt = now();
  notify(st, "customs", CUSTOMS, msg("notice.reachCustoms.1"), msg("notice.reachCustoms.2", { part2: { text: fileLine(s) }, part3: { text: customsAt(s.post) }, docs: { text: docs } }),
    `/customs/pack/?id=${s.id}`, { post: s.post });
}

/**
 * The file reaches an agency with the first documents it uses (Rospotrebnadzor for food, Minpromtorg for goods under a technical regulation), once the invoice
 * confirmed the goods are its own: one notice on its desk, then nothing more per document.
 */
function reachAgency(st: State, s: Shipment, o: string, docs: Bi) {
  if (s.customs.agencies?.includes(o)) return;
  s.customs.agencies = [...(s.customs.agencies ?? []), o];
  notify(st, "agency", o, msg("notice.reachAgency.1", { goods: { text: s.goods } }), msg("notice.reachAgency.2", { file: { code: `${s.id}` }, part2: { text: postName(s.post) }, docs: { text: docs } }), `/agency/file/?id=${s.id}`);
}

/** An agency the file reached whose goods the invoice no longer gives it: it hears so, once, and the file leaves its desk. */
function agenciesLeft(st: State, s: Shipment) {
  const gone = (s.customs.agencies ?? []).filter((o) => !forAgency(st, s, st.orgs[o]));
  if (!gone.length) return;
  s.customs.agencies = s.customs.agencies!.filter((o) => !gone.includes(o));
  for (const o of gone) notify(st, "agency", o, msg("notice.agenciesLeft.1", { file: { code: s.id } }), msg("notice.agenciesLeft.2", { goods: { text: s.goods } }), "/agency/");
}

/**
 * Tell the importer's side of a file, the one way a command does (check-facts.mjs importer-hand): whoever stands for the
 * importer (view.ts importerSide: the importer, or its broker running the file for it off Sila, ТК ЕАЭС ст. 405) on its own
 * desk, never the company acting (`by`). `own`: a matter that stays the client's own, its bank, its money, its credit
 * (docs/build/CONSOLIDATION.md, RC-C): the importer alone, who hears nothing from Sila while it is off it (notify). `href`,
 * a place on the importer's own page; another company reads the file on its own desk.
 */
function tellImporter(st: State, s: Shipment, title: Said, body: Said, o: { by?: string; own?: boolean; href?: string; mail?: Exclude<MailKind, "documents_asked">; act?: string; lines?: Bi[] } = {}) {
  const to = o.own ? s.importer : importerSide(st, s);
  if (!st.orgs[to] || o.by === to) return;
  const ws = wsOf(st, to), { by: _by, own: _own, href, ...rest } = o;
  notify(st, ws, to, title, body, href && to === s.importer ? href : fileHref(ws, s.id), Object.keys(rest).length ? rest : undefined);
}
/** A document came in: it goes to the importer first, who releases it to the parties (docs/adr/0014). */
const tellImporterOf = (st: State, s: Shipment, a: Actor, title: Words, body: Words, mail?: Exclude<MailKind, "documents_asked">, act?: string) =>
  tellImporter(st, s, title, body, { by: a.org, ...(mail ? { mail } : {}), ...(act ? { act } : {}) });

/**
 * The broker hears a file is ready once every document on it is in, checked and released to it: paid for through the
 * banks too, the declaration is made on the file's copies while the bank still holds the originals (ТК ЕАЭС ст. 80 п. 6,
 * ст. 108 п. 3; procedure.ts docsAtBank). `bank`, when the bank's release is the act that finds it ready.
 */
function tellBrokerIfReady(st: State, s: Shipment, bank?: string, sent?: { by: Bi; n: number; names: Bi }) {
  if (!brokerToBeTold(st, s)) return false;
  notify(st, "broker", s.broker!, readyTitle(s), bank
    ? msg("notice.tellBrokerIfReady.1", { bank: { org: bank }, importer: { org: s.importer } })
    // (the documents that made it ready, in the same notice: one act, one e-mail; manual run 6, M99: "Ready to declare"
    // and "Gorizont Trade sent you 6 documents" went to the broker together)
    : sent ? msg("notice.readyWith", { org: { text: sent.by }, n: { n: sent.n }, names: { text: sent.names } })
    : b("Every document is in and checked", "Все документы получены и проверены"), `/broker/declaration/?id=${s.id}`, { mail: "ready" });
  // (on the file too: a screen brought up to date from the file alone knows the broker was told, trace.ts told:ready)
  s.toldReady = now();
  return true;
}
/** The broker is to hear the file is ready: every document in and checked, it sees the checklist, nothing waits on the
 * importer's bank, it hasn't an unread notice saying so already, and the file wasn't ready before the running command. */
function brokerToBeTold(st: State, s: Shipment) {
  const ready = readyTitle(s);
  const told = st.notices.some((n) => n.org === s.broker && !n.read && n.title.en === ready.en);
  // (nor while the file never left ready: a corrected contract sent on a ready file is news, not a second "ready", Obs-8g)
  return !!s.broker && !told && !readyBefore?.has(`${s.id}:${s.broker}`) && s.declaration.state === "not_ready" && stage(s) === "ready" && seesChecklist(st, s, s.broker);
}

/** Tell every party on the file (except the one acting); `here`: only those working the goods in Russia, not the seller. */
function tellParties(st: State, s: Shipment, except: string | string[], title: Words, body: Words, mail?: Exclude<MailKind, "documents_asked">, here = false, act?: string) {
  const not = [except].flat();
  // a notice with no e-mail is for the workspace: a party on a link sees it on its link, and isn't e-mailed for it
  // nor for a plain update once it has nothing left to send: the file as it stands is on its link
  const parties = partiesOf(s).filter((x) => !not.includes(x) && !(here && x === s.exporter && x !== s.agent && x !== s.forwarder) && (!!mail || !byLink(st, x)) && !(mail === "update" && doneOnLink(st, s, x)));
  for (const p of new Set(parties)) notify(st, wsOf(st, p), p, title, body, fileHref(wsOf(st, p), s.id), mail || act ? { ...(mail ? { mail } : {}), ...(act ? { act } : {}) } : undefined);
}

/** A party on a link with nothing left to send on the file (for a link party every notice is an e-mail). */
const doneOnLink = (st: State, s: Shipment, org: string) => byLink(st, org) && !s.checklist.some((i) => owedBy(s, org, i) && isOpen(i));

/** The declaration, its duty and customs' check before release concern only the importer and its broker. */
function tellDeclarant(st: State, s: Shipment, except: string, title: Words, body: Words, mail?: Exclude<MailKind, "documents_asked">, act?: string) {
  // (the importer's part goes to whoever stands for it: on a client's file its broker runs off Sila, the client hears nothing
  // from Sila; view.ts importerSide)
  for (const p of new Set([importerSide(st, s), s.broker].filter((x): x is string => !!x && x !== except))) notify(st, wsOf(st, p), p, title, body, fileHref(wsOf(st, p), s.id), mail || act ? { ...(mail ? { mail } : {}), ...(act ? { act } : {}) } : undefined);
}

/** An amount in roubles as a sentence carries it, in each language's money format. */
const rubles = (n: number) => ({ money: n, currency: "RUB" });

// ------------------------------------------------------------------ trading company

export type NewShipment = {
  /** one item in parts under the complete item's code, said at the opening for goods that can come so (road.ts partsAsked):
   * in this consignment, in several, or this the last of several (types.ts Shipment.parts, partsLast) */
  parts?: "one" | "several" | "last";
  /** where the goods leave from, as its UN/LOCODE (the place's name comes from it), if the importer knows it yet: the
   * transport document's port of loading fills it in */
  locode?: string;
  /** the goods are their lines in the ТН ВЭД (`codes`, or `lines`): their name and kind come from it; these two
   * only stand in where the tariff isn't loaded (the browser's demo, for a moment) */
  goods?: Bi; category?: Goods; mode: Mode; country: string; from?: string; place?: Bi; /** the customs post it arrives at; "" for goods of the Union from another member state */ post: string;
  /** the goods leave from a free zone in the `from` country (a seller registered in one always ships from it) */
  freeZone?: boolean;
  /** when the goods ship and arrive, if the importer knows them yet: a booking or the transport document gives them later */
  etd?: string; eta?: string;
  /** the supplier: the importer names it (files a broker opened before 3 November name it later, nameSupplier) */
  exporter?: string; forwarder?: string; broker?: string; currency: string; incoterm: string; invoice?: string; lines?: Line[];
  /** the Incoterm's named place as a UN/LOCODE, when the importer picked it */
  termsCode?: string;
  /** the goods' 10-digit lines in the ТН ВЭД, and the approximate value: the goods lines until the supplier's invoice */
  codes?: string[]; value?: number;
  /** what the goods under each code are, where the code alone doesn't settle the documents they need: the picks among its
   * choices (engine.ts codeChoices), as the goods step asks them with the code; every such code has one */
  products?: { hs: string; picks: string[] }[];
  share: boolean; transportRef?: string; payment?: Payment; collection?: "dp" | "da";
  /** by sea on a paper bill: bulk on a chartered vessel, under a charter party bill of lading, with no containers */
  bulk?: boolean;
  /** by road: carried from origin under one multimodal bill of lading (by sea to a port abroad, then by truck) */
  multimodal?: boolean;
  /** under a letter of credit: a further shipment under the credit already on this other file of the importer's
   * (partial shipments, UCP 600 Art. 31 a), instead of a new one applied for with the supplier's proforma */
  credit?: string;
  /** by sea, the transport document the buyer and seller agreed on: an eBL, a paper bill of lading, or a sea waybill */
  billKind?: BlKind;
  /** a paper bill no bank holds title through (open account, paid in advance): its originals surrendered at origin (a
   * telex release), as the buyer and seller agreed, instead of sent by courier */
  telex?: boolean;
  /** the importer: only the importer opens its files, so it is the one opening it when given */
  importer?: string;
  /** further suppliers whose goods share the shipment, each with its goods' lines in the ТН ВЭД (the owner, 6
   * November): each sends its own invoice, asked at once. Not under a credit or a collection (one beneficiary, one drawer) */
  others?: { exporter: string; codes: string[]; origin?: string; incoterm?: string; currency?: string }[];
  /** a brokerage the importer invited, not on Sila yet: the file goes to it once the importer signs its appointment */
  awaitingBroker?: string;
  /** the importer asks its bank to finance the goods (types.ts FINANCING), on a file paid through a credit or a
   * collection against payment */
  financing?: Financing;
  /** the importer sends the file's documents on automatically as they come in (a broker opening a file can't say so) */
  autoRelease?: boolean;
  /** the optional documents (their rules' ids) the importer asks for as it opens the file */
  asked?: string[];
  /** Sila's fee the wizard showed for opening the file, in roubles (decision В-41): the file opens only at the fee shown,
   * so one changed since (the day's rate moved) is shown again first */
  fee?: number;
  /**
   * the customs clearance left to another party, which names the brokerage: the importer's forwarder or the shipping
   * line (on Sila, or named by its e-mail), or the supplier under D terms (Shipment.clearance)
   */
  clearance?: { as: ClearanceBy; org?: string | NewParty };
};

/** Goods the tariff marks as banned from import can't be imported: no file opens for them, and the goods can't be corrected to them. */
function notProhibited(kw?: TnvedLine[]) {
  const banned = kw?.filter((l) => l.prohibited.length) ?? [];
  const by = [...new Map(banned.flatMap(barredBy).map((x) => [x.en, x])).values()];
  need(!banned.length, "prohibited", `Importing ${listIn(banned.map((l) => l.code), "en", { and: false })} is banned (${listIn(by.map((x) => x.en), "en", { and: false })})`,
    `Ввоз ${listIn(banned.map((l) => l.code), "ru", { and: false })} запрещен (${listIn(by.map((x) => ruOf(x)), "ru", { and: false })})`);
}

/**
 * Files opened while a company's papers were a shipment's documents: they come off the files still being prepared,
 * since they are the company's account's (customs registers a company with them once). A declared file keeps what it
 * was declared with.
 */
export function papersToAccounts(st: State, _a: Actor): number {
  let n = 0;
  for (const s of st.shipments) {
    if (s.cancelled || isDeclared(s)) continue;
    const off = s.checklist.filter((i) => PAPER_TYPES.includes(i.type));
    if (!off.length) continue;
    const ids = new Set(off.map((i) => i.doc).filter((x): x is string => !!x));
    s.checklist = s.checklist.filter((i) => !PAPER_TYPES.includes(i.type));
    s.docs = s.docs.filter((d) => !ids.has(d) || st.docs[d]?.source !== "papers");
    recheck(st, s);
    n++;
  }
  return n;
}

/**
 * A new version of the ТН ВЭД is active: each file not yet declared takes it, as on a change of the document rules:
 * what its lines now call for is asked of whoever owes it, what they no longer do leaves the file, and the checks read
 * the new version. Returns how many files it changed.
 */
export function retariffFiles(st: State, _a: Actor, page?: string[]): number {
  let n = 0;
  for (const s of st.shipments) {
    // (a page of files: only those; the files beside them were loaded to read: AR-05)
    if (isClosed(s) || isDeclared(s) || (page && !page.includes(s.id))) continue;
    const was = JSON.stringify(s.checklist.map((i) => [i.key, i.state]));
    applyTariff(st, s);
    agenciesLeft(st, s);
    recheck(st, s);
    if (JSON.stringify(s.checklist.map((i) => [i.key, i.state])) !== was) n++;
  }
  return n;
}

/** The same content, whatever order its keys come in (a file read back from the database orders them its own way). */
const canon = (x: unknown) => JSON.stringify(x, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [c]) => (a < c ? -1 : 1))) : v));
/**
 * Sila's checks on every live file run again, as the rules read now: after a release changes a rule or how it is worded,
 * a file nobody has touched since shows what the rules say today. Returns how many files changed.
 */
export function recheckFiles(st: State, _a: Actor, page?: string[]): number {
  let n = 0;
  for (const s of st.shipments) {
    if (isDone(s) || (page && !page.includes(s.id))) continue;
    const was = JSON.parse(JSON.stringify({ checks: s.checks, checklist: s.checklist })) as Pick<Shipment, "checks" | "checklist">;
    // only the checks: a restart never asks anyone for anything or e-mails anyone (whoever's turn it is acts)
    recheck(st, s);
    // nothing the rules say differently: the file stays exactly as it was, so nothing is written
    if (canon({ checks: s.checks, checklist: s.checklist }) === canon(was)) { s.checks = was.checks; s.checklist = was.checklist; continue; }
    n++;
  }
  return n;
}

/** A company that registers with its papers works once they are on its account (policy: papersMissing). */
function needPapers(st: State, org: string) {
  const missing = papersMissing(st, org);
  const said = renderBi(msg("register.papersMissing", { org: { text: orgName(st, org) }, docs: { list: missing.map((t) => ({ docType: t })), join: "bare" } }), { st });
  need(!missing.length, "papers_missing", said.en);
}

/** Where eBLs are off (env.ts): a bill is on paper or a sea waybill. */
const EBL_OFF = b("eBLs aren't issued in Sila yet: the bill is on paper or a sea waybill", "eBL в Sila пока не выдаются: коносамент бумажный или это морская накладная");

/** The order's delivery terms as the file opens: the rule and the place the importer named, or else the place Sila
 * fills by the rule (catalog.ts openingPlace), marked so the invoice's own place or a change of carriage replaces it. */
function termsAtOpening(st: State, d: Pick<NewShipment, "incoterm" | "termsCode" | "mode" | "post">, importer: string): Pick<Shipment, "incoterm" | "termsCode" | "termsFrom" | "termsPlace"> {
  const terms = incotermOf(d.incoterm), at = terms.place ? undefined : openingPlace(d.incoterm, d.mode, d.post, st.orgs[importer]);
  if (!at) return { incoterm: d.incoterm.trim(), ...(d.termsCode ? { termsCode: d.termsCode } : {}) };
  return { incoterm: `${terms.rule} ${at.place.en}`, ...(at.locode ? { termsCode: at.locode } : {}), termsFrom: "opening", termsPlace: at.place };
}

export function createShipment(st: State, a: Actor, d: NewShipment): string {
  let id = "";
  need(eblOn() || d.billKind !== "ebl", "ebl_off", EBL_OFF.en);
  const importer = d.importer ?? a.org;
  // the importer opens its own shipments, or its customs representative opens one for it under its appointment in force:
  // it acts in the declarant's name under their contract (ТК ЕАЭС ст. 401, 405) and may run the file with no one else
  // (the owner, 15 December; before, 3 November, a broker opened none)
  need(opensFor(st, a, importer), "client_opens",
    "Open shipments for a client you represent: record its contract with you, or have it appoint you on Sila", "Открывайте поставки клиента, которого вы представляете: внесите договор с ним или попросите его назначить вас в Sila");
  need(opensOn(st, importer, d), "client_off_sila_terms",
    "A client off Sila is opened under a paper bill or a waybill: an eBL needs the client on Sila", "Поставка клиента, не работающего в Sila, открывается с бумажным коносаментом или накладной: электронный коносамент требует участия клиента в Sila");
  // registering is finished once the company's papers are on its account: the importer's, and a broker's opening it
  needPapers(st, importer);
  if (importer !== a.org) needPapers(st, a.org);
  // a file goes to a broker the importer appointed (or to the broker opening it); one the importer gives it waits for
  // the broker's answer, as each shipment is the broker's to accept or decline
  // (the broker opening it is the file's broker, under the appointment that lets it open the file)
  if (importer !== a.org) d = { ...d, broker: a.org };
  const asking = !!d.broker && d.broker !== a.org && importer === a.org && engaged(st, importer, d.broker);
  need(!d.broker || inForce(st, importer, d.broker), "broker_not_appointed",
    "Appoint the broker before giving it a file", "Назначьте таможенного представителя, прежде чем передавать ему досье");
  need(!d.awaitingBroker || (!d.broker && st.mandates.some((m) => m.importer === importer && m.broker === d.awaitingBroker && (m.state === "pending" || m.state === "requested"))), "not_invited",
    "Invite or appoint the brokerage before a file waits for it", "Пригласите или назначьте таможенного представителя, прежде чем досье будет ждать его");
  // the supplier and the forwarder are companies of their kind in the importer's world, as the screens offer them (a
  // broker opening the file for its client may leave the supplier to name later: nameSupplier)
  need(importer !== a.org ? !d.exporter || nameable(st, d.exporter, "exporter") : !!d.exporter && nameable(st, d.exporter, "exporter"), "not_a_supplier", "Pick the supplier from your list, or invite it by its e-mail", "Выберите поставщика из своего списка или пригласите его по электронной почте");
  need(!d.forwarder || nameable(st, d.forwarder, "forwarder"), "not_a_forwarder", "Pick the forwarder from the list, or name it by its e-mail", "Выберите экспедитора из списка или укажите его электронную почту");
  need(datesInOrder(d.etd, d.eta), "dates_order", "The goods arrive after they leave: the arrival date is after the departure", "Товары прибывают после отправки: дата прибытия должна быть позже даты отправки");
  // what the goods are is what the ТН ВЭД says about their lines: their name, their kind, the approvals they need
  const others = d.others ?? [];
  need(others.length <= MAX_OTHER_SUPPLIERS, "not_a_supplier", `A file takes ${MAX_OTHER_SUPPLIERS} further suppliers at most`, `В досье не больше ${MAX_OTHER_SUPPLIERS} дополнительных поставщиков`);
  need(!others.length || ["open", "advance", "ncv"].includes(d.payment ?? ""), "not_now", "Goods from several suppliers go on a file paid on open account, in advance or of no commercial value: under a credit or a collection, one supplier", "Товары нескольких поставщиков допускаются в досье с оплатой по открытому счету, предоплатой или без коммерческой ценности; по аккредитиву или инкассо — один поставщик");
  need(others.every((o) => o.codes.length && !!o.exporter && o.exporter !== d.exporter && nameable(st, o.exporter, "exporter")) && new Set(others.map((o) => o.exporter)).size === others.length,
    "not_a_supplier", "Name each other supplier once, from your list or invited by its e-mail, with its goods", "Укажите каждого другого поставщика один раз — из своего списка или по электронной почте — с его товарами");
  // (where each one's goods are made: its own country, unless it is an EAEU one, whose goods move duty-free within the Union
  // the importer states, as for the first supplier)
  const madeIn = (o: { exporter: string; origin?: string }) => o.origin || st.orgs[o.exporter]?.country || d.country;
  need(others.every((o) => !!o.origin || originGroup(st.orgs[o.exporter]?.country ?? "") === "other"), "origin_needed",
    "Say where each other supplier's goods are made: an origin in a country using the EAEU's tariff preferences is a claim to them", "Укажите, где произведены товары каждого другого поставщика: происхождение из страны — пользователя тарифных преференций ЕАЭС означает заявление о преференции");
  const barredOther = others.map((o) => barredOrigin(madeIn(o))).find(Boolean);
  need(!barredOther, "prohibited", `${barredOther?.what.en} (${barredOther ? citeText(barredOther.cite).en : ""})`);
  const kw = tariffLines(d.lines ?? [...(d.codes ?? []), ...others.flatMap((o) => o.codes)].map((hs) => ({ hs })));
  need(!!kw || !tariffReady(), "goods_from_tariff", "Pick the goods from the ТН ВЭД ЕАЭС, line by line", "Выберите товары по ТН ВЭД ЕАЭС, позиция за позицией");
  notProhibited(kw);
  // nor goods of an origin the law bars outright (a prohibition on every good of named countries): the importer states the
  // origin as it opens the file
  const barred = barredOrigin(d.country);
  need(!barred, "prohibited", `${barred?.what.en} (${barred ? citeText(barred.cite).en : ""})`);
  // (what the goods are, where their code doesn't settle the documents they need: said with the code, so the file opens
  // asking its documents and asks nothing after)
  const picked = [...new Set((kw ?? []).map((l) => l.code))];
  need(choicesAnswered(picked, d.products), "products_needed", "Say what the goods are under each code whose documents the code alone doesn't settle", "Укажите, что представляют собой товары, по каждому коду, документы для которого не определяются одним кодом");
  const goods = kw ? goodsName(kw) : d.goods ?? { en: "", ru: "" };
  // where the goods leave from is a place of UN/LOCODE's, in the country they leave
  const at = d.locode ? placeOf(d.locode) : undefined;
  need(!d.locode || !!at, "place_from_list", "Pick where the goods leave from in UN/LOCODE's list of places", "Выберите место отправления товаров из перечня UN/LOCODE");
  need(!d.locode || d.locode.slice(0, 2) === (d.from ?? d.country), "place_country", "That place isn't in the country the goods leave from", "Это место находится не в стране отправления товаров");
  need(!inHomeLaw(at), "not_import", "Goods from there move within Russia: they aren't imported", "Товары оттуда перемещаются внутри России: это не ввоз");
  // the contract's currency is one the Bank of Russia's table rates, once Sila has the table: else no duty or tax is
  // estimated (CW-09)
  need(!ratesAsOf() || hasRate(d.currency), "no_rate", "The Bank of Russia sets no official rate for this currency: pick one it does", "Банк России не устанавливает официальный курс этой валюты: выберите валюту, курс которой он устанавливает");
  // the delivery terms are one of Incoterms 2020's rules; their named place, when given from the list, is one of its places
  need(!!incotermOf(d.incoterm).rule, "incoterm_rule", "Name one of the Incoterms rules (2020, or DAT of 2010), then its place", "Укажите одно из правил Инкотермс 2020 (или DAT редакции 2010), затем его место");
  termsByMode(incotermOf(d.incoterm).rule!, d.mode);
  // under C and D terms the seller contracts the carriage: its forwarder is the seller's to name, on its link
  need(!d.forwarder || !sellerCarries(d.incoterm), "seller_books", "Under these terms the seller books the carriage and names its forwarder", "На этих условиях перевозку бронирует продавец и указывает своего экспедитора");
  need(!d.termsCode || placeCheck(d.termsCode) !== null, "place_from_list", "Pick the delivery terms' place in UN/LOCODE's list of places", "Выберите место условий поставки из перечня UN/LOCODE");
  need(!d.billKind || d.mode === "sea", "not_by_sea", "Only a shipment by sea has a bill of lading", "Коносамент бывает только при морской перевозке");
  // bulk on a chartered vessel travels under a charter party bill of lading, on paper (UCP 600 Art. 22)
  // one multimodal bill from origin: by sea to a port abroad, then by road (UCP 600 Art. 19); by sea to an EAEU port and on
  // by rail, the file is a sea file on its bill (catalog.ts postBy)
  need(!d.multimodal || multimodalTo(d.mode), "multimodal_road", "A multimodal bill of lading carries the goods by sea to a port abroad and on by road: the file arrives by road", "Мультимодальный коносамент охватывает перевозку морем до порта за рубежом и далее автотранспортом: досье прибывает автотранспортом");
  // (one item in parts only for goods that can come so, and in several consignments only where customs gives the decision)
  { const named = [...(d.codes ?? []), ...(d.lines ?? []).map((l) => l.hs ?? "")];
    need(!d.parts || partsAsked(named), "parts_goods", "Only machinery, equipment, vehicles, instruments and furniture come as one item in parts", "Одним изделием в разобранном виде ввозятся только машины, оборудование, транспортные средства, приборы и мебель");
    need(!d.parts || d.parts === "one" || partsSeveral(named), "parts_decision", "Customs gives no classification decision for these goods in several consignments: declare the parts in this one", "Решение о классификации товаров в разобранном виде, ввозимых разными партиями, для этих товаров не принимается: декларируйте изделие в этой партии"); }
  need(!d.bulk || (d.mode === "sea" && (d.billKind ?? "paper") === "paper"), "bulk_paper", "Bulk on a chartered vessel goes by sea, under a charter party bill of lading on paper", "Навалочный груз на зафрахтованном судне идет морем, по бумажному коносаменту на условиях чартер-партии");
  // a telex release surrenders the originals at origin: for a paper bill no bank holds title through
  need(!d.telex || (d.mode === "sea" && (d.billKind ?? "paper") === "paper" && !throughBanks(d)), "telex_banks",
    "A telex release is for a paper bill of lading no bank holds title through: not under a letter of credit or a collection", "Телекс-релиз возможен для бумажного коносамента, право на который не держит банк: не по аккредитиву и не по инкассо");
  // the post is one the goods can arrive at: a port by sea, the airport by air, and by land the border facing the
  // neighbour the truck comes from, or a state whose road runs through it (catalog.ts postTakes)
  // (goods of the Union cross no customs border: no post to pick, and none kept: QA CW-06, RC-05)
  // (a free zone: said by the importer, or the seller's own, which it always ships from)
  const inZone = !!d.from && d.from !== d.country && (!!d.freeZone || (!!d.exporter && !!st.orgs[d.exporter]?.freeZone && st.orgs[d.exporter].country === d.from));
  const origin0 = { country: d.country, from: d.from, ...(inZone ? { freeZone: true as const } : {}) };
  // (goods of the Union through a third country, Armenia's by road, keep their crossing: under customs transit, ТК ЕАЭС ст. 302 п. 3)
  const union = withinUnion({ origin: origin0 }), keepsPost = viaThird({ mode: d.mode, origin: origin0 }), at0 = union && !keepsPost ? "" : d.post;
  const post = POSTS[at0], from = d.from ?? d.country;
  // (one on Sila's list: the declaration's sheet takes its name and customs office from there, RL-02)
  need(!!post || (union && !keepsPost), "no_post", "Pick one of the customs posts", "Выберите один из таможенных постов");
  need((union && !keepsPost) || postBy(at0, d.mode), "post_mode", "That post doesn't take goods arriving that way: pick one for how they travel", "Этот таможенный пост не принимает товары с таким видом транспорта: выберите пост по виду перевозки");
  // (by rail the crossing facing the neighbour the train comes from: China at Zabaikalsk and Pogranichny, Mongolia at
  // Naushki; goods that entered the Union elsewhere come to a station inland)
  // (under a multimodal bill the road leg starts at the port abroad the ship called at, whatever the goods' country)
  need(!!d.multimodal || postTakes(at0, from), "post_border", post?.mode === "rail" ? "Goods by rail from there come in at another rail crossing" : "Goods by road from there come in at another border", post?.mode === "rail" ? "Железнодорожные грузы оттуда ввозятся через другой пункт пропуска" : "Автомобильные грузы оттуда ввозятся через другой пункт пропуска");
  // the customs clearance left to another party, which names the brokerage (its appointment stays the importer's to
  // sign): the importer's forwarder, whatever the delivery terms; the shipping line or its agent selling door delivery,
  // by sea; or the supplier delivering under D terms through its forwarder's agent here
  const arranging = d.clearance;
  need(!arranging || actsAsImporter(st, { importer }, a), "importer_arranges", "Only the importer leaves the clearance to another party", "Передать таможенное оформление другой стороне может только импортер");
  need(!arranging || (!d.broker && !d.awaitingBroker), "has_broker", "The shipment has its broker: the clearance isn't left to another party", "У поставки есть таможенный представитель: оформление другой стороне не передается");
  // goods of the Union from another member state are declared to no customs (Договор о ЕАЭС ст. 25 п. 1 пп. 5): the
  // importer gives no broker the file (QA CW-06, RC-05); a broker opening it for its client runs it in the client's
  // place, with no declaration to make (the owner, 17 December)
  need(!union || ((!d.broker || d.broker === a.org) && !d.awaitingBroker && !arranging), ...UNION_NO_BROKER);
  const arranger = arranging ? arrangerOf(st, a, arranging, { exporter: d.exporter, incoterm: d.incoterm, mode: d.mode }) : undefined;
  // a further shipment under a letter of credit already on another of the importer's files, to this supplier, that
  // allows partial shipments and hasn't expired (UCP 600 Art. 31 a, 6 d)
  const drawn = d.credit ? creditsToDraw(st, importer, d.exporter ?? "").find((x) => x.file === d.credit) : undefined;
  need(!d.credit || (d.payment === "lc" && importer === a.org && !!drawn), "no_credit_to_draw",
    "Pick a letter of credit on one of your files to this supplier that allows partial shipments and hasn't expired", "Выберите аккредитив из ваших досье с этим поставщиком, который допускает частичные отгрузки и не истек");
  // a supplier named without its e-mail can't sign the proforma a letter of credit is opened against (decision c49)
  need(!(d.payment === "lc" && d.exporter && unreachable(st, d.exporter)), "supplier_email_lc",
    "Under a letter of credit the supplier signs its proforma on Sila: give its e-mail", "При аккредитиве поставщик подписывает проформу в Sila: укажите его электронную почту");
  // Sila's fee, once, from the importer's balance, by the value stated at the rate of the day: a file the balance doesn't
  // cover isn't opened (the draft stays with the importer), and nothing after this changes or returns the fee (decision В-41)
  let fee: Shipment["fee"];
  // (whoever opens the file pays it: the importer, or the broker opening it for its client, who bills its client)
  const payer = a.org, due = openingFee(st, payer, d.value, d.currency);
  if (due) {
    need(!("missing" in due && due.missing === "value"), "value_needed", "State the goods' approximate value: Sila's fee for opening the file depends on it", "Укажите ориентировочную стоимость товаров: от нее зависит плата Sila за открытие досье");
    need(!("missing" in due), "no_rate", "The Bank of Russia's rate for this currency isn't available: the fee can't be worked out", "Курс Банка России для этой валюты недоступен: плату рассчитать нельзя");
    const changed = renderBi(msg("finance.feeChanged", { fee: rubles(due.rub) })), short = renderBi(msg("finance.noBalance", { fee: rubles(due.rub), balance: rubles(due.balance) }));
    need(d.fee === undefined || d.fee === due.rub, "fee_changed", changed.en, changed.ru);
    need(due.covered, "no_balance", short.en, short.ru);
    fee = { rub: due.rub, valueRub: due.valueRub, rate: due.rate, at: now() };
  }
  // the server numbers files from a sequence; the demo counts its own
  id = fileRef() ?? "";
  if (!id) {
    // (the next after the highest on the state: a number made up beside the seed's collided with it)
    id = `SF-26-${String(1 + Math.max(0, ...st.shipments.map((s) => Number(/^SF-26-(\d+)$/.exec(s.id)?.[1] ?? 0)))).padStart(4, "0")}`;
  }
  const s: Shipment = {
    id, goods, category: kw ? goodsOf(kw) : d.category ?? "general", ...(kw ? { kinds: kindsOf(kw) } : {}), mode: d.mode, origin: { country: d.country, ...(at ? { place: { en: at.name }, locode: at.code } : {}), ...(d.from && d.from !== d.country ? { from: d.from } : {}),
      ...(inZone ? { freeZone: true as const } : {}) }, post: at0,
    ...(d.etd ? { etd: d.etd } : {}), ...(d.eta ? { eta: d.eta } : {}),
    importer, exporter: d.exporter ?? "", forwarder: d.forwarder, broker: asking ? undefined : d.broker, ...(d.awaitingBroker ? { awaitingBroker: d.awaitingBroker } : {}), currency: d.currency, ...termsAtOpening(st, { ...d, post: at0 }, importer), payment: d.payment, ...(d.payment === "cad" ? { collection: d.collection ?? "dp" } : {}), ...(d.billKind ? { billKind: d.billKind } : {}),
    // (each further supplier's goods stand in for its invoice too, under that invoice's number: addInvoice numbers them so)
    lines: [...(d.lines ?? (d.codes?.length ? standInLines(id, goods, d.country, d.codes, d.value) : [])),
      ...others.flatMap((o, k) => standInLines(id, goods, madeIn(o), o.codes).map((l) => ({ ...l, part: k + 2 })))],
    refs: { ...(d.invoice ? { invoice: d.invoice } : {}), ...(d.mode === "sea" ? { bl: d.transportRef } : d.mode === "air" ? { awb: d.transportRef } : d.mode === "rail" ? { smgs: d.transportRef } : { cmr: d.transportRef }) },
    checklist: [], docs: [], checks: [], declaration: { state: "not_ready" }, customs: { shared: false, questions: [], notes: [], views: [] },
    events: [], createdAt: now(), createdBy: a.org, ...(fee ? { fee } : {}),
    // (set by whoever stands for the importer: itself, or its broker opening its client's file off Sila, view.ts importerSide)
    ...(d.autoRelease && (importer === a.org || clientOffSila(st, importer)) ? { autoRelease: { by: a.person, at: now() } } : {}),
    ...(d.telex ? { originals: { how: "telex" as const } } : {}),
    // (opened once the goods had left: the deal and its payment are behind it)
    ...((d.etd && homeDay(d.etd) < homeDay(now())) || arrivalCome(d.eta, now()) ? { shippedAtOpening: true as const } : {}),
    ...(d.exporter && unreachable(st, d.exporter) ? { supplierOff: true as const } : {}),
    ...(d.financing && HOME.financing.includes(d.financing) && importer === a.org && financeable(d) ? { financing: { kind: d.financing, at: now(), by: a.person } } : {}),
    ...(d.bulk && d.mode === "sea" ? { bulk: true as const } : {}),
    ...(d.multimodal && multimodalTo(d.mode) ? { multimodal: true as const } : {}),
    // (one item in parts, said at the opening: the owner, 17 December)
    ...(d.parts ? { parts: d.parts === "one" ? "one" as const : "several" as const, ...(d.parts === "last" ? { partsLast: true as const } : {}) } : {}),
    // (by rail to a station inland: the goods came on in customs transit from where they entered the Union, the
    // consignment note serving as the transit declaration, ТК ЕАЭС ст. 105, 143)
    ...(POSTS[at0]?.inland ? { transit: true as const } : {}),
    // only documents that are optional and apply to these goods stay asked for
    ...(d.asked?.length ? { asked: [...new Set(d.asked)].filter((r) => st.rules.some((x) => x.id === r && x.optional)) } : {}),
    ...(arranger ? { clearance: { by: arranger, as: arranging!.as, at: now() } } : {}),
    ...(drawn ? { drawnUnder: { file: drawn.file, ref: drawn.ref } } : {}) };
  if (fee) (st.billing ??= []).push({ id: uid("BL"), org: payer, kind: "charge", rub: fee.rub, at: fee.at, by: a.person, shipment: id });
  if (kw) nameFileGoods(s, kw);
  const said = picked.flatMap((hs) => { const p = d.products?.find((x) => x.hs === hs); return p && codeChoices(hs).length ? choicesSaid(hs, p.picks, a.org, s.createdAt) : []; });
  if (said.length) s.unlisted = said;
  const agent = agentAtOpening(d.mode, d.forwarder, d.forwarder ? st.orgs[d.forwarder]?.country : undefined);
  if (agent) s.agent = agent;
  s.checklist = buildChecklist(s, rulesAt(st));
  // (the packing list waits for the commercial invoice, which decides it, unless owed whatever it gives: repack)
  applyInvoice(st, s, [...s.checklist]);
  paymentDates(st, s);
  if (s.asked) { s.asked = s.asked.filter((r) => s.checklist.some((i) => i.rule === r)); if (!s.asked.length) delete s.asked; }
  addEvent(s, now(), b("Shipment file opened, with its list of documents", "Досье поставки открыто вместе с перечнем документов"), nameOf(st, a));
  // the file's appointment item holds the importer's appointment of its broker in force once the broker takes the file
  // (attachAppointment): one signature covers every shipment given to that broker
  if (d.share && s.broker) shareOpened(st, s, a);
  // the broker hasn't accepted yet: the file goes to customs with it, as the importer consented now; with the clearance
  // left to another party, once the broker it names takes the file (no signature then for one the importer appointed
  // already, which would have carried the answer: the owner, 7 November)
  else if (d.share && (d.awaitingBroker || asking || arranger)) s.customs.shareOnAccept = true;
  // (asked with its broker named, or the party to name one, and said no)
  else if (!d.share && (s.broker || d.awaitingBroker || asking || arranger)) s.customs.declined = true;
  st.shipments.unshift(s);
  // (the broker opening it for its client: the file holds a copy of the appointment that lets it, at once)
  if (s.broker === a.org) attachAppointment(st, s, a.org);
  if (asking) askBroker(st, a, s, d.broker!);
  recheck(st, s);
  // drawn under a credit already on another file: the file takes the importer's copy of it, with the bank that issued
  // it, and the supplier is asked at once for what it ships and presents under it (applyCredit)
  if (drawn) {
    const o = ship(st, drawn.file), k = creditDoc(st, o)!, lc = s.checklist.find((i) => i.type === "LC" && i.owner === importer);
    // (the bank that issued it works this file from its own space, as on the first: and is asked for the financing
    // chosen with this file, which it decides for this shipment)
    if (o.bank) { s.bank = o.bank; spaceFor(st, s, importer, o.bank); }
    addEvent(s, now(), renderBi(msg("history.createShipment.1", { credit: { docType: "LC", short: true }, ref: { code: `${drawn.ref}` }, id: { code: `${o.id}` } }), { st, s }), nameOf(st, a), "banks");
    if (lc && k.file) submitDocument(st, a, id, lc.key, k.file, "member", undefined, creditEntered(k));
    if (s.bank && s.financing) financingAsked(st, s, a);
  }
  // each further supplier: its invoice (and what goes with it) on the file, asked of it at once, with the certificates
  // only its goods call for; the first supplier is asked for its own after
  for (const o of others) {
    addInvoice(st, a, id, o.exporter);
    // (its own sale: its terms and currency, where they aren't the file's)
    if (o.incoterm?.trim() || o.currency) s.supplierTerms = { ...s.supplierTerms, [o.exporter]: { ...(o.incoterm?.trim() ? { incoterm: o.incoterm.trim() } : {}), ...(o.currency ? { currency: o.currency } : {}) } };
  }
  if (s.exporter) askSupplier(st, s, a);
  if (!s.exporter) addEvent(s, now(), renderBi(msg("history.createShipment.2", { importer: { org: importer } }), { st }), nameOf(st, a));
  if (s.clearance) clearanceAsked(st, s, a);
  const underCredit = s.payment === "lc" && !fabricating();
  // (paid in advance, on a file opened once the goods had shipped: paid already, nothing waits for it)
  const inAdvance = s.payment === "advance" && !fabricating() && !dealBehind(s);
  // the forwarder gets its own request for the transport document (and, by sea, the arrival notice and delivery order);
  // under a credit, once the credit is in, as the credit sets what it issues (askUnderCredit); paid in advance, once the
  // seller has the money (confirmPayment); otherwise once the seller's proforma is in (askAfterProforma)
  if (d.forwarder && !underCredit && !inAdvance && !(proformaPending(s) && !fabricating())) {
    askForwarder(st, s, a.org);
  }
  // (the file given to a broker at once: one only asked hears of it in the ask, and gets it once it accepts)
  if (s.broker && s.broker !== a.org) notify(st, "broker", s.broker, msg("notice.createShipment.1", { org: { org: a.org } }), msg("notice.createShipment.2", { file: { code: `${id}` }, goods: { text: goods } }), `/broker/file/?id=${id}`, { mail: "new_file" });
  // (a client the broker recorded from its contract, not on Sila, hears nothing from Sila: its broker runs the file)
  if (importer !== a.org && st.orgs[importer]?.member) notify(st, "trade", importer, msg("notice.createShipment.3", { org: { org: a.org } }), msg("notice.createShipment.2", { file: { code: `${id}` }, goods: { text: goods } }), `/trade/shipment/?id=${id}`, { mail: "new_file" });
  audit(st, a, wsOf(st, a.org), renderBi(importer !== a.org ? msg("audit.createShipment.openedFor", { id: { code: id }, importer: { org: importer } }) : msg("audit.createShipment.opened", { id: { code: id } }), { st }));
  return id;
}

/** What a credit on another file states, as the importer enters its copy of it on a further shipment under it. */
const creditEntered = (k: Doc): Entered => ({
  number: k.number, date: k.date, ...(k.currency ? { currency: k.currency } : {}), ...(k.total !== undefined ? { total: k.total } : {}),
  ...(k.issuingBody ? { issuingBody: k.issuingBody.en } : {}), ...(k.latestShipment ? { latestShipment: k.latestShipment } : {}), ...(k.validUntil ? { validUntil: k.validUntil } : {}),
  ...(k.calls?.length ? { calls: k.calls } : {}), ...(k.availableWith ? { availableWith: k.availableWith } : {}), ...(k.rules ? { rules: k.rules } : {}), ...(k.availableBy ? { availableBy: k.availableBy } : {}), ...(k.tenorDays !== undefined ? { tenorDays: k.tenorDays } : {}), ...(k.tenorFrom ? { tenorFrom: k.tenorFrom } : {}), ...(k.transferable ? { transferable: true } : {}),
  ...(k.presentationDays !== undefined ? { presentationDays: k.presentationDays } : {}), ...(k.tolerance !== undefined ? { tolerance: k.tolerance } : {}),
  ...(k.cover !== undefined ? { cover: k.cover } : {}), ...(k.partials ? { partials: k.partials } : {}), ...(k.transship ? { transship: k.transship } : {}), ...(k.consigneeAsked ? { consigneeAsked: k.consigneeAsked } : {}) });

/**
 * The supplier's request: under a letter of credit its proforma comes first (the importer applies for the credit with
 * it); the rest is asked once the credit is in, from a bank Sila confirmed, as what it ships and presents follows the
 * credit's terms (applyCredit asks it then). Paid in advance, the proforma comes first too, with the product's own papers
 * the buyer checks before paying; the rest once the seller confirms the money reached it (confirmPayment asks it then).
 */
function askSupplier(st: State, s: Shipment, a: Actor) {
  // (named without its e-mail: its documents are added for it by whoever holds them, and nothing is sent to it)
  if (s.supplierOff) { addEvent(s, now(), renderBi(msg("history.supplierOff", { org: { org: s.exporter } }), { st }), nameOf(st, a)); return; }
  // (a further shipment under a credit already in: asked for everything as it came in, askUnderCredit)
  if (s.payment === "lc" && creditConfirmed(st, s)) return;
  const underCredit = s.payment === "lc" && !fabricating();
  const inAdvance = s.payment === "advance" && !fabricating() && !dealBehind(s);
  // by collection or on open account the proforma comes first too: the rest follows it (askAfterProforma)
  const dealFirst = proformaPending(s) && !fabricating();
  // (the order comes first: the supplier reads it, and is asked for its proforma once it accepts it)
  const sup = orgName(st, s.exporter), ordered = orderAwaited(s);
  const head = ordered ? b(`${sup.en} is sent the order; once it accepts it, it is asked for its proforma invoice`, `${ruOf(sup)} получает заказ; после его принятия у него запрашивается проформа-инвойс`)
    : b(`${sup.en} is asked for its proforma invoice now`, `У ${ruOf(sup)} сейчас запрашивается проформа-инвойс`);
  if (underCredit) addEvent(s, now(), renderBi(msg("history.askSupplier.1", { credit: { docType: "LC" }, head: { text: head } }), { st, s }), nameOf(st, a));
  if (inAdvance) addEvent(s, now(), renderBi(msg("history.askSupplier.2", { head: { text: head } })), nameOf(st, a));
  if (dealFirst) addEvent(s, now(), s.payment === "cad"
    ? renderBi(msg("history.askSupplier.3", { head: { text: head } }))
    : renderBi(msg("history.askSupplier.4", { head: { text: head } })), nameOf(st, a));
  const owed = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i) && (!underCredit || i.type === "PROFORMA") && (!inAdvance || BEFORE_PAYMENT.includes(i.type)) && (!dealFirst || i.type === "PROFORMA")).map((i) => i.key);
  if (!owed.length) return;
  requestOf(st, s, s.exporter, s.importer, owed);
  if (ordered) { orderSent(st, s); return; }
  notify(st, "trade", s.exporter, owed.length === 1 && (underCredit || inAdvance || dealFirst) ? msg("notice.askSupplier.1", { importer: { org: s.importer }, proforma: { docType: "PROFORMA" } }) : msg("notice.nameForwarder.1", { org: { org: s.importer, role: true }, count: counted("document", owed.length, "obj") }), fileLine(s), `/trade/shipment/?id=${s.id}`, { mail: "documents_asked", asks: owed });
}

/**
 * By collection or on open account, the seller's proforma is in: the deal stands, so it is asked now for its shipping
 * documents, and under a collection for its collection instruction to the importer's bank, which they go with (URC 522
 * Art. 4); the importer's forwarder, under E and F terms, books the carriage now and issues its transport document.
 */
/** What the seller has to send once its proforma is in, by when: before the goods ship, and its transport document,
 * issued at loading, before they arrive. It read "3 documents to send, before the goods ship" with the CMR among them
 * (run L9 on Test, 11 November; D464). */
export function owedWhen(s: Pick<Shipment, "checklist">, keys: string[]): Bi {
  const items = s.checklist.filter((i) => keys.includes(i.key)), first = items.filter((i) => i.due === "before_shipping").length, later = items.length - first;
  return renderBi(msg("request.docsToSend", { n: { n: items.length }, when: { key: !later ? "ship" : !first ? "arrive" : "both" }, first: { n: first }, later: { n: later } }));
}
function askAfterProforma(st: State, s: Shipment) {
  const imp = orgName(st, s.importer);
  const owed = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i) && i.type !== "PROFORMA").map((i) => i.key);
  if (owed.length && st.orgs[s.exporter]) {
    askOwner(st, s, s.exporter, owed, s.importer);
    const bank = s.bank ? orgName(st, s.bank) : undefined;
    notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.askAfterProforma.1", { imp: { org: s.importer }, file: { code: s.id } }),
      (asks) => s.payment === "cad" ? bank
        ? msg("notice.askAfterProforma.2", { count: counted("document", asks.length), bank: { text: bank } })
        : msg("notice.askAfterProforma.3", { count: counted("document", asks.length), imp: { text: imp } })
        : owedWhen(s, asks),
      // (its e-mail says "Upload what is asked above": the documents are what is above, manual run 2, 15 November)
      fileHref(wsOf(st, s.exporter), s.id), { mail: "documents_asked", asks: owed });
  }
  askForwarder(st, s);
  addEvent(s, now(), renderBi(msg(s.payment === "cad" ? "history.askAfterProforma.inCollection" : "history.askAfterProforma.in", { seller: { org: s.exporter }, proforma: { docType: "PROFORMA" } }), { st, s }), b("Sila", "Sila"));
}

/**
 * The importer names its supplier on a file its broker opened for it: the supplier is the importer's counterparty, so
 * the importer names it (from the suppliers it has shipped with, or a new one by its e-mail) and the request goes from it.
 */
export function nameSupplier(st: State, a: Actor, shipId: string, pick: string | NewParty) {
  const s = ship(st, shipId);
  need(canNameSupplier(st, a, s), "client_names_supplier", "The importer or its broker names the supplier", "Поставщика указывает импортер или его таможенный представитель");
  need(!s.exporter && !s.cancelled, "has_supplier", "This file has its supplier: correct the details to change it", "У этого досье уже есть поставщик: чтобы сменить его, исправьте данные");
  const id = typeof pick === "string" ? (nameable(st, pick, "exporter") ? pick : undefined)
    : pick.name.trim() && pick.email.includes("@") && pick.country ? inviteOrg(st, a, pick.name.trim(), pick.country, pick.email.trim()) : undefined;
  need(id && id !== a.org, "not_a_supplier", "Pick the supplier from your list, or invite it by its e-mail", "Выберите поставщика из своего списка или пригласите его по электронной почте");
  // what the supplier sends (and, with no forwarder, the transport document) is now its own
  need(!(s.payment === "lc" && unreachable(st, id)), "supplier_email_lc",
    "Under a letter of credit the supplier signs its proforma on Sila: give its e-mail", "При аккредитиве поставщик подписывает проформу в Sila: укажите его электронную почту");
  swapParty(st, s, "", id);
  s.exporter = id;
  if (unreachable(st, id)) s.supplierOff = true;
  addEvent(s, now(), renderBi(msg("history.nameSupplier.1", { id: { org: id } }), { st }), nameOf(st, a));
  askSupplier(st, s, a);
  recheck(st, s);
  reviewMoved(st, s);
  tellParties(st, s, [a.org, id], msg("notice.nameSupplier.1", { file: { org: id }, fileId: { code: s.id } }), msg("notice.nameSupplier.2", { org: { org: a.org, role: true } }));
}

/**
 * Submit a document into a checklist slot: Sila reads it, fingerprints it, the sender signs it, and the checks run.
 * In the prototype the "file" is generated from the shipment's goods; the demo flaws stay until corrected.
 */
/**
 * What the sender confirms as the document is read: on a transport document the sailing dates and the agent at the
 * arrival port.
 */
export type Confirmed = {
  dates?: { etd: string; eta?: string }; agent?: string | NewParty;
  /** by sea: the container numbers on the bill of lading (none for a shared container) */
  containers?: string;
  /** a paper bill: how many originals the carrier issued (how they travel is the file's: engine.ts originalsHow) */
  originals?: { issued?: number };
};

/**
 * What the sender states about the document, typed from the document itself (live mode, until a reader clears the
 * bar for the type: docs/adr/0007). It replaces what Sila would otherwise take from the file.
 */
export type Entered = Partial<Pick<Doc,
  | "number" | "date" | "currency" | "incoterm" | "total" | "packages" | "pallets" | "grossKg" | "netKg" | "vessel" | "voyage" | "flight" | "plate" | "trailer" | "attached" | "onBoard" | "container" | "seal" | "shipper" | "notify" | "freight" | "against" | "storedOn" | "warehouse" | "svhNo" | "controlPost" | "entryPost"
  | "validUntil" | "issuedIn" | "form" | "lines" | "consignee" | "covers" | "legalised" | "retro" | "partial" | "holder" | "producer" | "producerName" | "verifyRef" | "produced" | "body"
  | "inspectedAt" | "ter" | "basis" | "latestShipment" | "creditBy" | "freeUntil" | "calls" | "creditRef" | "buyerName" | "premium" | "effective" | "cover" | "availableWith" | "availableBy" | "tenorDays" | "tenorFrom" | "transferable" | "rules" | "presentationDays" | "tolerance" | "marks"
  | "payBank" | "payBic" | "payAccount" | "partials" | "transship" | "transshipAt" | "shutOut" | "shutOutBill" | "consigneeAsked" | "charterParty" | "afterImport" | "truckKg" | "transitNo" | "procedure" | "unk" | "applicant" | "regs" | "establishment" | "establishments" | "species" | "appendix"
  | "driver" | "held" | "orderedBy" | "carriedBy" | "grantee" | "itemCode" | "decisionNo" | "itemName" | "holderInn" | "declPost">> & {
  /** the authority, chamber, carrier or body named on the document as its issuer */
  issuingBody?: string;
  /** the ports or places of loading and discharge: picked from UN/LOCODE's list (the codes), or as the document words them */
  pol?: string; pod?: string; polCode?: string; podCode?: string;
  /** a new version of a letter of credit: the bank's amendment number (none: it corrects the upload) */
  amendment?: string;
};
/** Whether two versions of a document say the same: everything entered from it, leaving out what each sending stamps
 * (its id, time, version, sender, file and fingerprint). */
const STAMPED = new Set(["id", "at", "version", "supersedes", "person", "fingerprint", "file", "source", "submittedBy", "replacedBy"]);
const stable = (v: unknown): unknown => (Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable((v as Record<string, unknown>)[k])])) : v);
function sameEntries(x: Doc, y: Doc) {
  const said = (d: Doc) => JSON.stringify(stable(Object.fromEntries(Object.entries(d).filter(([k, v]) => !STAMPED.has(k) && v !== undefined))));
  return said(x) === said(y);
}

/** What any document's entry must be, before the form's own fields: not dated after today, an Incoterm that is one of
 * the rules. Each refused under its own code, from applyEntered and before the form's rule (formStated). */
function enteredSound(e: Entered) {
  // a document isn't dated after today (a day's grace for an issuer whose day is ahead of Moscow's)
  // (the demo's made-up papers date themselves from the file's dates, which may be ahead)
  // (Russia's calendar days, as the sender's form counts them: not hours, which refused a document dated tomorrow at night)
  need(fabricating() || !e.date || homeDay(e.date) <= homeDay(new Date(clock() + DAY).toISOString()), "dated_ahead", "The document is dated after today: correct the date to sign it", "Документ датирован позже сегодняшнего дня: исправьте дату, чтобы подписать его");
  // an incoterm is one of Incoterms 2020's rules with its place
  need(!e.incoterm?.trim() || !!incotermOf(e.incoterm).rule, "incoterm_rule", "Name one of the Incoterms rules (2020, or DAT of 2010), then its place", "Укажите одно из правил Инкотермс 2020 (или DAT редакции 2010), затем его место");
}

function applyEntered(doc: Doc, e?: Entered) {
  if (!e) return;
  enteredSound(e);
  const { issuingBody, pol, pod, polCode, podCode, amendment: _amendment, ...rest } = e;
  for (const [k, v] of Object.entries(rest)) if (v !== undefined && v !== "") (doc as Record<string, unknown>)[k] = typeof v === "string" ? v.trim() : v;
  const bi = (x?: string) => (x?.trim() ? { en: x.trim() } : undefined);
  if (bi(issuingBody)) doc.issuingBody = bi(issuingBody);
  if (bi(pol)) doc.pol = bi(pol);
  if (bi(pod)) doc.pod = bi(pod);
  // a port picked from UN/LOCODE's list is named as the list names it, whatever name came with it
  for (const [code, k] of [[polCode, "pol"], [podCode, "pod"]] as const) {
    if (!code) continue;
    const at = placeOn(code, (DOC_GROUPS.air as DocType[]).includes(doc.type));
    need(at !== null, "place_from_list", "Pick the ports from UN/LOCODE's list of places", "Выберите порты из перечня UN/LOCODE");
    if (at) doc[k] = { en: at.name };
    doc[k === "pol" ? "polCode" : "podCode"] = code;
  }
  if (doc.lines?.length) {
    // what a document's lines add up to, where the sender didn't give the totals
    const sum = (k: "value" | "packages" | "grossKg" | "netKg") => Math.round(doc.lines!.reduce((n, l) => n + (Number(l[k]) || 0), 0) * 1000) / 1000;
    if (doc.total === undefined && (doc.type === "INV" || doc.type === "PROFORMA")) doc.total = sum("value");
    doc.packages ??= sum("packages"); doc.grossKg ??= sum("grossKg"); doc.netKg ??= sum("netKg");
  }
}

/** The shipping agent's one request: whatever it still owes on the file (the delivery order). */
function askAgent(st: State, s: Shipment, from: string, by = from) {
  if (!s.agent || !st.orgs[s.agent]) return;
  const keys = s.checklist.filter((i) => i.owner === s.agent && isOpen(i)).map((i) => i.key);
  if (!keys.length) return;
  const open = st.requests.find((r) => r.shipment === s.id && r.to === s.agent && r.state === "open" && !r.until);
  if (open) { askMore(open, keys); return; }
  requestOf(st, s, s.agent, from, keys);
  // told once, when it is asked: the delivery order is issued into the file when the goods arrive (once they are in,
  // once its charges are paid)
  const when = s.eta ? edged(fragment(msg("act.askAgent.1", { eta: { date: s.eta } })), " ", "") : b("");
  const as = agentOf(st, s);
  notify(st, wsOf(st, s.agent), s.agent, msg("notice.askAgent.1", { by: { org: by, role: true }, as: { text: as } }),
    // (the transport document consigns the goods to a bank: its release comes first; manual run 26)
    hasArrived(s) && s.bankHold && !s.bankHold.released ? msg("notice.askAgent.3", { order: { docType: "DO" }, bank: { org: s.bankHold.bank } })
      : hasArrived(s) ? b("The goods are in: issue the delivery order into this file once its charges are paid", "Товар прибыл: после оплаты сборов выдайте деливери-ордер и загрузите его в досье")
      : msg("notice.askAgent.2", { order: { docType: "DO" }, when: { text: when } }), fileHref(wsOf(st, s.agent), s.id), { mail: "documents_asked", asks: keys });
}

/**
 * The importer or its broker asks the agent at arrival for the delivery order: the line on the file, or another agent by
 * its company and e-mail. The agent gets its own request for it (and the one asked before stops being asked).
 */
export function askForOrder(st: State, a: Actor, shipId: string, agent: string | NewParty) {
  const s = ship(st, shipId);
  need(canAskForOrder(s, a), "not_yours", "The importer or its broker asks for the delivery order while it is still to come", "Деливери-ордер запрашивает импортер или его таможенный представитель, пока он еще не выдан");
  const next = partyFor(st, agent, "carrier", s.mode);
  need(next && next !== a.org && (st.orgs[next].kind === "carrier" || next === s.forwarder), "no_agent", "Name the agent at arrival: one on Sila, or its company and e-mail", "Укажите агента в месте прибытия: из Sila или по названию компании и электронной почте");
  moveAgent(st, s, next, a.org);
  addEvent(s, now(), renderBi(msg("history.askForOrder.1", { order: { docType: "DO" }, next: { org: next } }), { st, s }), nameOf(st, a));
}

/** The agent at arrival, named as the file's mode has it, without the article: "shipping agent", "airline's cargo agent". */
const lowerAgent = (m: Mode) => { const n = AGENT_NAME[hasAgent(m) ? m : "sea"]; return b(n.en.replace(/^the /, ""), ruOf(n).replace(/^the /, "")); };

/** A checklist item the shipping agent issues (the delivery order). */
const agentItem = (st: Pick<State, "rules">, i: ChecklistItem) => st.rules.find((r) => r.id === i.rule)?.owner === "agent";

/**
 * Another agent at arrival: what the agent issues and isn't in yet goes to `next`, the old agent's link stops asking for
 * it, and `next` gets its own request (the delivery order, once the goods arrive).
 */
function moveAgent(st: State, s: Shipment, next: string, from: string, by = from) {
  if (next === s.agent) return;
  const old = s.agent;
  for (const i of s.checklist) if (isOpen(i) && !i.doc && agentItem(st, i)) i.owner = next;
  if (old) for (const r of st.requests) if (r.shipment === s.id && r.to === old && r.state === "open") {
    r.keys = r.keys.filter((k) => s.checklist.find((i) => i.key === k)?.owner === old);
    if (!r.keys.length) r.state = "done";
  }
  s.agent = next;
  askAgent(st, s, from, by);
}

/** The documents that carry the goods' sailing: their sender gives the departure and the expected arrival. */

/** The transport document's port of loading is where the goods leave from, where the file didn't know it yet: the
 * country they leave from is the port's (a seller in one country shipping from another's port). A new country changes
 * what the file needs: foreign goods leaving from another EAEU member state entered the customs union there (M-ENTRY-EAEU). */
function loadedAt(st: State, s: Shipment, pol?: Bi, code?: string) {
  if (s.origin.place || !pol?.en.trim()) return;
  s.origin.place = pol;
  const was = s.origin.from;
  if (code) {
    s.origin.locode = code;
    const cc = code.slice(0, 2).toUpperCase();
    if (cc === s.origin.country) delete s.origin.from; else s.origin.from = cc;
  }
  // (a free zone was said of the country the file named: loaded in another, it doesn't hold)
  if (s.origin.from !== was) delete s.origin.freeZone;
  addEvent(s, now(), renderBi(msg("history.loadedAt.1", { pol: { text: pol } })), b("Sila", "Sila"));
  if (s.origin.from === was) return;
  const moved = recarry(st, s);
  for (const it of moved.added) addEvent(s, now(), renderBi(msg("history.loadedAt.2", { label: { text: it.label } })), b("Sila", "Sila"));
  for (const it of moved.dropped) addEvent(s, now(), renderBi(msg("history.loadedAt.3", { label: { text: it.label } })), b("Sila", "Sila"));
  if (moved.added.length || moved.dropped.length) requestsFollow(st, s, s.importer, moved);
}

/** The day a warehouse's DO-1 report places the goods in temporary storage is the file's, and the declaration's documents fall due by it (engine.ts storageEnds). */
function storedFrom(s: Shipment, doc: Doc) {
  if (doc.type !== "DO1" || !doc.storedOn || doc.storedOn === s.storedOn) return;
  s.storedOn = doc.storedOn;
  for (const x of s.checklist) if (x.addedBy === "rules") x.dueAt = ruleDueAt(x, s);
}
export function submitDocument(st: State, a: Actor, shipId: string, key: string, file?: DocFile, via: "member" | "link" = "member", confirmed?: Confirmed, entered?: Entered) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it, "no_item", "There is no such document on the file's checklist", "В перечне документов досье нет такого документа");
  // a declared file still takes what customs or an agency asks for on the declaration (an answer to its question), what
  // its owner still owes (the delivery order a declaration approved before it was filed against), and the banks' side:
  // a document a bank refused, one only the credit calls for, the credit's amendments (UCP 600, Art. 4, 10, 16)
  if (it.question || (isClosed(s) && (isOpen(it) || (it.type === "LC" && onBanksSide(s, a.org))))) need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  else stillOpen(s);
  const open = needNone(submitBlockers(st, s, a, it));
  // (whether the supplier had answered the order, before this document's own event reads as its acting on the file)
  const answered = !!orderOf(s);
  // by collection or on open account, the seller's proforma is what the rest waits for
  const dealPending = proformaPending(s);
  // a bank sends into its exchange space while it is open
  need(st.orgs[a.org]?.kind !== "bank" || !!bankSpace(st, s, a.org), "space_closed", "The space opened for you on this file is closed", "Раздел, открытый для вас в этом досье, закрыт");
  // the real product takes a document only with what it says: at least its own number
  need(fabricating() || entered?.number?.trim(), "no_number", "Give the document's own number, as it is printed on it", "Укажите собственный номер документа, как он напечатан на нем");
  formStated(it.type, entered, codesAt(st, s, it.type, it.part), a.org === s.exporter, s.payment);
  lawStated(st, s, it.type, entered);
  // a company paper (its state registration, its signatory's authority) the importer sends on a shipment is kept on its
  // papers: this shipment and its other open ones take it, and so does every shipment it opens while the paper is valid
  const prev = it.doc ? st.docs[it.doc] : undefined;
  const flawFor: Record<string, string> = { INV: "hs", PL: "weight" };
  const flaws = (s.demoFlaws ?? []).filter((f) => flawFor[it.type] === f);
  if (flaws.length) s.demoFlaws = (s.demoFlaws ?? []).filter((f) => !flaws.includes(f)); // the corrected version comes next time
  // the transport document comes with the expected arrival: whoever books the carriage under the terms (the supplier
  // under C and D terms, the importer's side under E and F) gives it, from the carrier's schedule; customs and the
  // declaration work from it
  need(fabricating() || !givesSailing(it.type) || !!(confirmed?.dates?.eta ?? s.eta), "no_arrival",
    "Give the date the goods are expected to arrive, from the carrier's schedule", "Укажите ожидаемую дату прибытия товаров по расписанию перевозчика");
  // a paper bill states how many originals were issued (UCP 600 Art. 20(a)(iv)): one to nine
  const issued = confirmed?.originals?.issued;
  need(issued === undefined || (Number.isInteger(issued) && issued >= 1 && issued <= 9), "bad_originals", "The originals issued are a whole number, one to nine", "Число выданных оригиналов — целое число от одного до девяти");
  // the transport document's sailing moves every deadline on the file
  // the arrival is moved by the same two rules as in updateDates; a document that states one the actor may not give keeps the file's
  // arrival, its other dates apply (QA WL-04, LB-15)
  // (kept on the document, not dropped unsaid: the declaration names the date it gives and who sets the arrival; live run
  // of 14 December, a supplier's CMR giving today left the file with none and the declaration said the CMR stated none)
  let arrivalStated: string | undefined;
  if (confirmed?.dates?.eta && confirmed.dates.eta !== s.eta && !mayMoveArrival(st, s, a.org, confirmed.dates.eta)) { arrivalStated = confirmed.dates.eta; confirmed = { ...confirmed, dates: { ...confirmed.dates, eta: undefined } }; }
  if (confirmed?.dates && (confirmed.dates.etd !== s.etd || (confirmed.dates.eta && confirmed.dates.eta !== s.eta))) {
    const was = s.eta;
    s.etd = confirmed.dates.etd; if (confirmed.dates.eta) s.eta = confirmed.dates.eta;
    for (const x of s.checklist) if (x.addedBy === "rules") x.dueAt = ruleDueAt(x, s);
    paymentDates(st, s);
    agenciesOnArrival(st, s, was);
  }
  // the bill of lading lists the containers, each to be returned empty after collection
  if (confirmed?.containers !== undefined) s.refs.container = listIn(containerList(confirmed.containers), "en", { and: false }) || undefined;
  // the bill of lading names the carrier's agent at the arrival port, who sends the arrival notice and the delivery order
  // (it replaces the line, asked for the delivery order until its agent was known)
  // (by sea only: by air the terminal hands the goods out on customs' notice of their release, and names no agent)
  if (confirmed?.agent && agentToName(s)) { const ag = partyFor(st, confirmed.agent, "carrier", s.mode); if (ag && ag !== s.agent) moveAgent(st, s, ag, s.importer, a.org); else if (ag && ag === s.line) s.agentOnBill = true; }
  // a sea waybill sent for the bill of lading is one, named as one wherever the document shows
  const type: DocType = it.type === "BL" ? transportDocType(s) : it.type;
  // an invoice from a supplier Sila made up the number for reads as the supplier's own: its initials, the year, the file
  const initials = (orgName(st, s.exporter).en.match(/\b[A-Za-z]/g) ?? ["S"]).slice(0, 3).join("").toUpperCase();
  const number = (type === "INV" || type === "PL") && !s.refs.invoice && s.exporter.startsWith("org-") ? `${initials}-${type}-26-${s.id.slice(-4)}` : undefined;
  // added by the importer or its broker for a party that won't use its link, or sent by the supplier's forwarder for
  // it: issued by that party, received outside Sila
  const forOwner = it.owner !== a.org && (addsFor(st, s, a, it) || sendsFor(s, a, it));
  const doc = readDocument(s, type, a.org, a.person, now(), { flaws, source: via, number, ...(forOwner ? { issuer: it.owner } : {}) });
  if (forOwner) doc.addedFor = it.owner;
  if (arrivalStated) doc.arrivalStated = arrivalStated;
  // a document a party asked for is its asker's and its sender's alone, and says so on itself (view.ts seesDoc)
  if (it.addedBy === "asked" && it.asker && !it.question) doc.asker = it.asker;
  applyEntered(doc, entered);
  keepFileCodes(st, s, doc, entered, it.part);
  if (TRANSPORT_ITEMS.includes(type)) loadedAt(st, s, doc.pol, doc.polCode);
  // goods that entered the Union elsewhere come on under a transit declaration (ТК ЕАЭС ст. 143): the file says so
  // (catalog.ts docOn)
  if (type === "ENTRYDECL" && !it.question) {
    s.transit = true;
    it.label = { ...docOn(s, "ENTRYDECL") };
  }
  if (prev && prev.source !== "papers") { doc.version = prev.version + 1; doc.supersedes = prev.id; }
  // a credit's bank sending a new version states whether it amends the credit (its number) or corrects the upload
  const amends = type === "LC" && !!prev && st.orgs[a.org]?.kind === "bank" && !!entered?.amendment?.trim();
  // a credit its bank took up the documents under and released them is used: nothing of it is amended or corrected after
  need(!(type === "LC" && prev && s.bankSettled), "credit_used", "The credit is used: its bank took up the documents and released them", "Аккредитив использован: банк принял документы и выдал их");
  // a new version that changes what the credit says is an amendment, whoever calls it a correction: the credit's terms
  // stand until the beneficiary accepts it (UCP 600, Art. 10(a)-(c))
  if (type === "LC" && prev && !amends && fromBank(st, prev.id)) {
    const was = creditDoc(st, s) ?? prev;
    // (partial shipments and transshipment too: fields 43P and 43T are terms of the credit, B1, QA CF-08)
    const terms = (d: Doc) => JSON.stringify([d.total, d.currency?.trim().toUpperCase(), d.validUntil?.slice(0, 10), d.latestShipment?.slice(0, 10), d.tolerance ?? 0, d.presentationDays, [...(d.calls ?? [])].sort(), d.partials ?? "", d.transship ?? "", d.availableBy ?? "", d.tenorDays ?? "", d.tenorFrom ?? "", !!d.transferable]);
    need(terms(doc) === terms(was), "terms_changed", "This changes the credit's terms: send it as an amendment, with its number, for the beneficiary to accept", "Это меняет условия аккредитива: направьте его как изменение, с номером, для акцепта бенефициаром");
  }
  // several amendments may wait for the beneficiary at once, each answered on its own, accepted or rejected whole, and the
  // credit is the one issued with those accepted (UCP 600, Art. 10 (c), (e); QA CF-04). The same amendment sent again
  // while it waits is the bank correcting its own upload to match its paper, as any sender corrects its own: the one sent
  // stays on the record, and the beneficiary answers the corrected one (the owner, 31 October); an amendment answered
  // already, or one before the last sent, is never sent again under its number: a new amendment takes a new one
  const no = entered?.amendment?.trim() ?? "", same = (x?: string) => !!x && x.trim().toUpperCase() === no.toUpperCase();
  const reamends = amends && prev?.amendment?.state === "pending" && same(prev.amendment.no);
  need(!amends || reamends || !creditVersions(st, s).some((d) => same(d.amendment?.no)), "amendment_open",
    `Amendment ${no} is on the credit already: give the new amendment its own number`, `Изменение ${no} уже есть по аккредитиву: присвойте новому изменению свой номер`);
  // an amendment its bank issued binds the bank until the beneficiary answers it (UCP 600, Art. 10(b)): no upload
  // without its number replaces it while it waits (D438, run L1: a correction sent then superseded amendment 1, and the
  // beneficiary was never asked)
  const waits = type === "LC" ? amendmentsWaiting(st, s).at(-1) : undefined;
  need(type !== "LC" || amends || !waits, "amendment_open", `Amendment ${waits?.amendment?.no ?? ""} waits for the beneficiary's answer: send amendment ${waits?.amendment?.no ?? ""} again, with its number, to correct your upload of it`, `Изменение ${waits?.amendment?.no ?? ""} ждет ответа бенефициара: направьте изменение ${waits?.amendment?.no ?? ""} повторно, с его номером, чтобы исправить загрузку`);
  if (amends) { doc.amendment = { no, state: "pending", changed: amendmentChanges(st, s, doc, no) }; it.amendAsked = undefined; it.amendDeclined = undefined; }
  if (file) { doc.fingerprint = file.sha256 ?? digest(`${file.name}|${file.size}|${doc.id}`); doc.file = file; }
  // the very file already in, sent again with nothing in it changed, isn't a corrected version: a correction changes the
  // file or what is entered from it (W5: the same invoice sent twice made a third version, every party told of it)
  need(!(prev && file?.sha256 && prev.fingerprint === file.sha256 && sameEntries(prev, doc)), "same_version",
    "This is the version already in: the same file, with the same details. Send the corrected file, or correct the details", "Эта версия уже загружена: тот же файл с теми же данными. Направьте исправленный файл или исправьте данные");
  st.docs[doc.id] = doc;
  it.doc = doc.id;
  it.state = "checked";
  endCorrection(it);
  // the corrected paper bill, issued against the earlier set sent back: its own originals travel as the first set did
  if (type === "BL" && s.originalsBack?.sent) {
    const back = orgName(st, s.originalsBack.to);
    delete s.originalsBack; delete s.originalsSent;
    // (the corrected bill's originals come to the importer afresh)
    if (s.originals?.receivedAt && s.originals.how !== "bank") { const { receivedAt: _, ...rest } = s.originals; s.originals = rest; }
    addEvent(s, now(), renderBi(msg("history.submitDocument.1", { bill: { docType: "BL" }, back: { text: back } }), { st, s }), nameOf(st, a));
  }
  // the bill is uploaded as the line issued it: a draft started in Sila before, never issued, goes
  if (isBill(it.type) && s.bl && !s.bl.doc) delete s.bl;
  // the supplier's invoice fills in what the importer didn't have when it opened the file
  // (a partial shipment's goods are the part of the invoice its packing list lists: they come in with whichever is last)
  if (type === "INV" || (type === "PL" && inParts(st, s))) {
    // a corrected invoice's number is the file's from now on
    if (type === "INV" && !it.part && (prev || !s.refs.invoice)) s.refs.invoice = doc.number;
    // the supplier's invoice states the goods: its lines replace the importer's estimates (the demo keeps its own)
    // (and a corrected invoice's lines replace the earlier one's); the importer's own stay kept, for whoever doesn't see the invoice.
    // The classification stays the file's: a line the invoice codes differently (by its six digits) keeps the file's code
    // from the ТН ВЭД, and the declared check shows the difference for the parties to settle (keepFileCodes)
    // (a transport document covering several invoices: their lines together; a further supplier's invoice in before the
    // first supplier's: the goods the importer gave for the first's stay with it until its own invoice states them)
    const stated = inParts(st, s) ? shippedInvoice(st, s)?.lines : docOf(st, s, "INV")?.lines ?? doc.lines;
    // (several suppliers' invoices, some not in: the importer's lines for each one's goods stand in for it, in its place)
    const est = (s.opened ?? s.lines).filter((l) => l.estimate), standing = new Set(est);
    const lines = (!inParts(st, s) ? goodsByInvoice(st, s, est) : undefined) ?? stated;
    if (lines?.length && (!s.lines.length || (!fabricating() && (!!s.opened || s.lines.every((l) => l.estimate))))) {
      const was = s.lines;
      s.opened ??= s.lines;
      // (an invoice's lines are firm; the importer's lines still standing in for an invoice not in stay estimates)
      s.lines = underFileCodes(was, lines.map((l) => (standing.has(l) ? l : (({ estimate: _e, ...x }) => x)(l))));
    }
    applyTariff(st, s);
    // an agency the file reached whose goods this invoice no longer lists hears so
    agenciesLeft(st, s);
  }
  // issued against the bank's shipping guarantee: the goods delivered so, a fact the bank sees
  if (type === "DO" && s.guarantee && !s.guarantee.delivered) s.guarantee.delivered = doc.at ?? now();
  // what a paper bill's delivery order was issued against, on the file: the original handed in, or the guarantee (the
  // owner, 21 December, R2-70)
  if (type === "DO" && !prev && s.mode === "sea" && paperBills(s)) addEvent(s, now(), renderBi(msg("history.doIssuedAgainst", { order: { docType: "DO" }, against: { text: guaranteeOf(s)
    ? b(`the bank's shipping guarantee${guaranteeOf(s)!.ref ? ` ${guaranteeOf(s)!.ref}` : ""}`, `банковская гарантия${guaranteeOf(s)!.ref ? ` ${guaranteeOf(s)!.ref}` : ""}`) : deliveredAgainst(s, st) } }), { st, s }), nameOf(st, a));
  // the carrier's free time the delivery order states: the declaration's documents are due by its last day
  if (type === "DO" && doc.freeUntil && doc.freeUntil !== s.freeUntil) {
    s.freeUntil = doc.freeUntil;
    for (const x of s.checklist) if (x.addedBy === "rules") x.dueAt = ruleDueAt(x, s);
  }
  // the day the goods were placed in temporary storage, which the four months of the declaration's term run from (ТК ЕАЭС ст. 101)
  storedFrom(s, doc);
  // the transport document's numbers find the file (customs looks it up by them); a corrected one's replace its own
  // (the delivery order's too: a corrected one replaces the number it was sent back for, run I, 10 November: the importer's
  // key facts kept the first, a delivery order issued for another file)
  const ref = (k: "bl" | "awb" | "cmr" | "smgs" | "do" | "plate" | "flight" | "vessel" | "voyage" | "container", v?: string) => {
    if (v?.trim() && (!s.refs[k] || s.refs[k] === (prev ? (k === "bl" || k === "awb" || k === "cmr" || k === "smgs" || k === "do" ? prev.number : prev[k]) : undefined))) s.refs[k] = v.trim();
  };
  if (type === "DO") ref("do", doc.number);
  if (LADING_DOCS.includes(type)) ref("bl", doc.number);
  if (type === "AWB") ref("awb", doc.number);
  if (CONSIGNMENT_NOTES.includes(type)) ref(type === "CIM" ? "smgs" : "cmr", doc.number);
  if (CARRIAGE_TYPES.includes(type)) { ref("plate", doc.plate); ref("flight", doc.flight); ref("vessel", doc.vessel); ref("voyage", doc.voyage); ref("container", doc.container); }
  // goods consigned to a bank wait for its release; the forwarder bills its freight once they are loaded
  if (CARRIAGE_TYPES.includes(type)) { holdFor(st, s, doc.consignee); askFreight(st, s); }
  // a credit the bank uploaded itself: that bank is the file's
  if (type === "LC" && st.orgs[a.org]?.kind === "bank" && s.payment === "lc") s.bank ??= a.org;
  // a paper bill of lading: its originals travel through the banks when they are paid through them, else by courier or,
  // as the importer agreed with the supplier at opening, surrendered at origin; its sender states how many were issued.
  // A sea waybill, as the parties agreed, has none
  // (a paper bill of lading, or by road the multimodal bill from origin: a document of title, issued in originals)
  // (a bill the importer's own carrier issued to it, under EXW, is in its hands as it sends it: Incoterms 2020 EXW B6)
  if (issuesOriginals(type, s)) {
    const how = originalsHow(s), held = a.org === s.importer && !doc.addedFor && how === "courier";
    s.originals = { how, ...(issued ? { issued } : {}), ...(held ? { receivedAt: now() } : {}) };
  }
  // a waybill carries no title: one naming the importer as consignee lets the goods go to it whatever the banks hold
  // (URC 522, Art. 10(a)): kept on the file for the sale's parties and banks, like a telex release
  if (WAYBILLS.includes(type) && throughBanks(s) && !!doc.consignee && doc.consignee === s.importer)
    goneAhead(st, s, a, "consigned", [flag("consigned_to_buyer", `The ${lowerFirst(docOn(s, type).en)} names ${orgName(st, s.importer).en} as consignee: the goods are delivered to it without the banks`, `В документе «${lowerFirstRu(ruOf(docOn(s, type)))}» грузополучателем указана компания ${ruOf(orgName(st, s.importer))}: товары выдаются ей без участия банков`)], type);
  if (!s.docs.includes(doc.id)) s.docs.push(doc.id);
  // a bank's paper, or one only the credit calls for, is the sale's and its banks': marked so, and with its kind
  const banks = BANK_DOCS.includes(type) || type === "BOE" || it.addedBy === "credit" ? "banks" as const : undefined;
  if (forOwner) addEvent(s, doc.at, renderBi(msg("history.submitDocument.2", { type: { docType: type }, owner: { org: it.owner }, org: { org: a.org } }), { st, s }), nameOf(st, a), banks, type);
  // (an amendment to the credit says so in its own event below, not as a resubmission)
  else if (!doc.amendment) addEvent(s, doc.at, renderBi(doc.version > 1 ? msg("history.submitDocument.resubmitted", { type: { docType: type }, version: { code: String(doc.version) } }) : msg("history.submitDocument.submitted", { type: { docType: type } }), { st, s }), nameOf(st, a), banks, type);
  // (sending before the credit is in is the seller's and its buyer's matter: kept with the banks' steps)
  goneAhead(st, s, a, `submit:${type}`, open.filter((x) => x.code !== "before_credit" && x.code !== "before_payment" && x.code !== "asks_open"), type);
  goneAhead(st, s, a, "credit:early", open.filter((x) => x.code === "before_credit"), type);
  goneAhead(st, s, a, "payment:early", open.filter((x) => x.code === "before_payment"), type);
  // the bank issued its credit before what it asked the importer for was in: between them
  goneAhead(st, s, a, "credit:asks", open.filter((x) => x.code === "asks_open"), type);
  recheck(st, s);
  // the credit's documents go on the seller's list, due by the last day to present
  applyCredit(st, s);
  // an amendment is the beneficiary's to accept or reject (the credit stands as before until it does)
  if (doc.amendment?.state === "pending") {
    const k = creditOf(st, s);
    addEvent(s, now(), reamends
      ? renderBi(msg("history.submitDocument.amendFixed", { org: { org: a.org }, no: { code: String(doc.amendment.no) }, credit: { docType: "LC", short: true }, ref: { code: k?.ref ?? doc.number ?? "" }, exporter: { org: s.exporter } }), { st, s })
      : renderBi(msg("history.submitDocument.amendIn", { no: { code: String(doc.amendment.no) }, credit: { docType: "LC", short: true }, ref: { code: k?.ref ?? doc.number ?? "" }, org: { org: a.org }, exporter: { org: s.exporter } }), { st, s }), b("Sila", "Sila"), "banks");
    if (creditAskedOf(st, s)) notify(st, wsOf(st, s.exporter), s.exporter, reamends ? b(`Amendment ${doc.amendment.no} to letter of credit ${k?.ref ?? doc.number}, corrected`, `Изменение ${doc.amendment.no} к аккредитиву ${k?.ref ?? doc.number}, исправленное`) : b(`Amendment ${doc.amendment.no} to letter of credit ${k?.ref ?? doc.number}`, `Изменение ${doc.amendment.no} к аккредитиву ${k?.ref ?? doc.number}`),
      reamends ? msg("notice.submitDocument.9", { actor: { org: a.org } })
        : b("Accept or reject it on the shipment: the credit stands as it was until you do", "Примите или отклоните его в поставке: до этого аккредитив остается прежним"), fileHref(wsOf(st, s.exporter), s.id), { mail: "amendment" });
  }
  // a customs or agency question: the importer's answer goes to the one who asked as it is sent, and so does the
  // broker's where the appointment consents to its sharing with customs, and the answer of whoever the importer passed
  // the request on to (passing it on is its consent: on a declared file there is no sending afterwards)
  if (it.question) {
    const q = s.customs.questions.find((x) => x.id === it.question);
    const asker = q?.org ?? CUSTOMS;
    // (passed on to whoever issues it: its answer goes on at once where the importer chose automatic distribution;
    // otherwise it waits for the importer, who sends it on, docs/adr/0014)
    const passedTo = it.owner !== s.importer && a.org === it.owner && !!s.autoRelease;
    if (q && q.state === "open" && (a.org === s.importer || (a.org === s.broker && canShare(st, a, s)) || passedTo) && st.orgs[asker]) {
      s.releases = [...(s.releases ?? []), { id: uid("RL"), at: now(), org: a.org, by: a.person, to: [asker], docs: [doc.id] }];
    }
    answerWith(st, s, doc.id);
  }
  // a document the declaration signed and not filed stands on, sent again: the sheet goes back to a draft, changed after signing
  const wasSigned = s.declaration.state === "approved";
  if (wasSigned && s.broker && doc.version > 1 && !doc.asker && usersOf(st, s, type).includes(s.broker))
    takeSignatureBack(st, s, b("Sila", "Sila"), msg("history.takeSignatureBack.2", { doc: { docType: type } }));
  // a document the prepared declaration is made from, sent again: the broker checks the sheet against it before approving
  if (s.declaration.state === "draft" && s.broker && a.org !== s.broker && doc.version > 1 && !doc.asker && usersOf(st, s, type).includes(s.broker) && st.orgs[s.broker])
    notify(st, "broker", s.broker, msg("notice.submitDocument.1", { doc: { docType: type }, file: { code: s.id } }),
      msg(wasSigned ? "notice.submitDocument.14" : "notice.submitDocument.2"), `/broker/declaration/?id=${s.id}`, { mail: "update" });
  // asked by the importer's bank: the importer's upload is its answer, and goes to that bank as it is sent
  if (it.askedBy && a.org === s.importer && st.orgs[it.askedBy]) {
    const space = bankSpace(st, s, it.askedBy);
    s.releases = [...(s.releases ?? []), { id: uid("RL"), at: now(), org: a.org, by: a.person, to: [it.askedBy], docs: [doc.id], ...(space?.until ? { until: space.until } : {}) }];
    notify(st, "trade", it.askedBy, msg("notice.submitDocument.3", { org: { org: a.org, role: true }, doc: { docType: type }, file: { code: s.id } }),
      fileLine(s), `/trade/shipment/?id=${s.id}`, { mail: "bank" });
  }
  // the supplier's invoice in, on open account or by collection: its proforma is no longer asked (engine.ts wanted), the
  // requests follow, and the seller waits for it no more (below)
  if (type === "INV" && (s.payment === "open" || s.payment === "cad")) {
    const moved = repay(st, s);
    for (const x of moved.dropped) addEvent(s, now(), renderBi(msg("history.correctDetails.3", { label: { text: x.label } })), b("Sila", "Sila"));
    if (moved.dropped.length || moved.added.length) requestsFollow(st, s, s.importer, moved);
  }
  // the proforma in, by collection or on open account: the seller is asked for the rest now
  if (type === "PROFORMA" && dealPending && !proformaPending(s)) askAfterProforma(st, s);
  // the goods shipped before it came (a transport document is in, bank.ts proformaPending): the deal stands, and what the
  // seller and the importer's forwarder owe is asked now, no proforma told as received
  else if (dealPending && !proformaPending(s)) {
    askOwner(st, s, s.exporter, s.checklist.filter((i) => i.owner === s.exporter && isOpen(i) && i.type !== "PROFORMA").map((i) => i.key), s.importer);
    askForwarder(st, s);
  }
  // paid in advance: the importer's transfer confirmation goes to the seller it paid, which traces the payment with it
  // and confirms here once the money is in its account
  if (type === "SETTLE" && s.payment === "advance" && a.org === importerSide(st, s) && advancePending(s) && st.orgs[s.exporter])
    notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.submitDocument.4", { proforma: { docType: "PROFORMA" }, org: { org: a.org, role: true } }),
      msg("notice.submitDocument.5", { settle: { docType: "SETTLE" }, part2: { code: `${doc.number ? ` ${doc.number}` : ""}` } }),
      fileHref(wsOf(st, s.exporter), s.id), { act: "advance.confirm", mail: "paid" });
  // the owner's request closes once everything on it is in, whoever added the last of it
  const req = st.requests.find((r) => r.shipment === s.id && r.to === it.owner && r.state === "open");
  if (req && !req.until && req.keys.every((k) => { const x = s.checklist.find((i) => i.key === k); return x && !isOpen(x); })) req.state = "done";
  const failed = s.checklist.find((i) => i.key === key)?.state === "needs_correction";
  if (!failed) shareOwn(st, a, s, doc.id);
  // a credit its bank issued is the importer's to check against its application, not to review and send on
  if (type === "LC" && st.orgs[a.org]?.kind === "bank") {
    const bank = orgName(st, a.org);
    tellImporterOf(st, s, a, doc.amendment ? fileTitle(s, renderBi(msg("title.submitDocument.1", { credit: { docType: "LC", short: true }, no: { code: `${doc.amendment.no}` }, number: { code: `${doc.number}` }, bank: { text: bank } }), { st, s })) : fileTitle(s, renderBi(msg("title.submitDocument.2", { credit: { docType: "LC", short: true }, number: { code: `${doc.number}` }, bank: { text: bank } }), { st, s })),
      doc.amendment ? msg("notice.submitDocument.10", { exporter: { org: s.exporter } }) : msg("notice.submitDocument.11", { bank: { text: bank } }), "bank_decision", doc.amendment ? "credit.amend" : "credit.issue");
  } else {
    // back for correction, it is with its sender; sent on automatically, the day's e-mail tells it; kept for the
    // importer to send, it is the importer's to review and send on
    const by = orgName(st, a.org), back = orgName(st, s.checklist.find((i) => i.key === key)?.owner ?? a.org);
    const why = it.reason ? fragment(msg("act.submitDocument.1", { reason: { text: it.reason, noun: true } })) : b("");
    // (what Sila found may run to several sentences: the notice ends as each of them does)
    // (a document Sila doesn't know by its kind, by the name it was asked by)
    const what = type === "OTHER" ? it.label : docOn(s, type);
    // (a new version of one the importer had: what it changed, in one line)
    const corrected = !!prev && prev.source !== "papers" && doc.version > 1 && !failed;
    const changed = corrected ? versionChanges(prev!, doc, s.mode) : undefined;
    // a document another company asked for is that company's: it hears it is in, and the importer only where it asked or
    // sent it itself (engine.ts isAsk)
    if (!failed && isAsk(it) && it.asker && it.asker !== s.importer && it.asker !== a.org && st.orgs[it.asker])
      notify(st, wsOf(st, it.asker), it.asker, msg("notice.submitDocument.6", { by: { org: a.org, role: true }, what: { text: what, noun: true }, file: { code: s.id } }),
        // (a bank hears it by its own e-mail, as it hears of its credit or collection: it works from its link)
        fileLine(s), fileHref(wsOf(st, it.asker), s.id), { mail: st.orgs[it.asker].kind === "bank" ? "bank" : "update", act: `send.${key}` });
    // (and whoever its sender shared it with as it sent it, the first version only: shareAsk)
    if (!failed && isAsk(it) && it.sharedWith?.length && doc.version === 1) tellShared(st, s, a.org, it, it.sharedWith);
    // (the importer as its asker or its sender: shared with it, it hears that instead, tellShared)
    const importers = !isAsk(it) || it.asker === s.importer || it.owner === s.importer;
    if (importers && failed) tellImporterOf(st, s, a, msg("notice.submitDocument.7", { what: { text: what }, file: { code: s.id } }),
      b(`Back with ${back.en} for correction${noStop(why.en)}.`, `Возвращено ${ruOf(back)} на исправление${noStop(ruOf(why))}.`), "update");
    // (an ask's document goes on to nobody)
    // a corrected version replacing one the importer had: said as a correction, with what it changed (the owner, 7 Nov)
    else if (importers && corrected) tellImporterOf(st, s, a, fileTitle(s, renderBi(msg("title.submitDocument.corrected", { what: { text: what, noun: true } }))),
      changed ? msg("notice.submitDocument.12", { by: { text: by }, changed: { text: changed } }) : msg("notice.submitDocument.13", { by: { text: by } }), "update", `send.${key}`);
    else if (importers && s.autoRelease && !isAsk(it)) tellImporterOf(st, s, a, fileTitle(s, renderBi(msg("title.submitDocument.submitted", { what: { text: what, noun: true } }))),
      renderBi(msg("act.submitDocument.2", { by: { text: by } })), undefined, `send.${key}`);
    else if (importers) tellImporterOf(st, s, a, fileTitle(s, renderBi(msg("title.submitDocument.submitted", { what: { text: what, noun: true } }))), msg("notice.submitDocument.8", { by: { text: by } }), "received", `send.${key}`);
    // the broker had the version it replaces as it came in: it hears of the new one, with what changed, as a party the
    // importer sent it on to would (unless it stands for the importer and heard it so, above)
    const bk = s.broker;
    if (corrected && bk && bk !== a.org && !(importers && importerSide(st, s) === bk) && seesDoc(st, s, bk, prev!.id) && seesDoc(st, s, bk, doc.id))
      tellReplaced(st, s, bk, a.org, prev!, doc, docNamed(s, doc));
  }
  tellBrokerIfReady(st, s);
  // the supplier's first document takes the order on, when it hadn't answered it
  if (a.org === s.exporter && it.owner === s.exporter && !answered) {
    s.order = { org: a.org, answer: "accepted", at: now(), by: a.person, sent: true };
    addEvent(s, now(), renderBi(msg("history.submitDocument.3", { actor: { org: a.org, role: true } }), { st, s }), nameOf(st, a));
  }
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.submitDocument.1", { type: { docType: type }, id: { code: `${s.id}` } }), { st, s }));
}

// ------------------------------------------------------------------ electronic bills of lading (research/08 §2.2)

/** The carrier that issues eBLs on the demo routes, and its agent in Russia who issues delivery orders. */
export const AGENT = "gma";

function closeRequest(st: State, s: Shipment, org: string) {
  const req = st.requests.find((r) => r.shipment === s.id && r.to === org && r.state === "open");
  if (req && !req.until && req.keys.every((k) => { const x = s.checklist.find((i) => i.key === k); return x && !isOpen(x); })) req.state = "done";
}


/**
 * The title holder surrenders the eBL for delivery: a request the line's agent (or the line) accepts or refuses, as on
 * CargoX and in DCSA's surrender. Until then the eBL is frozen; once accepted, the agent issues the delivery order.
 * One its carrier issued into Sila over DCSA's issuance API goes back to that carrier's own system instead.
 */
export function surrenderEbl(st: State, a: Actor, shipId: string, docId: string) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(holdsEbl(doc, a), "not_holder", "Only the eBL's holder surrenders it", "Сдать электронный коносамент может только его держатель");
  need(doc.ebl.state === "active", "ebl_not_active", "The eBL isn't active: it was surrendered, switched to paper, or is on another platform", "Электронный коносамент не активен: он сдан, переведен на бумагу или находится на другой платформе");
  // asked to be amended, it is with its issuer until reissued (as for passing it on)
  need(!(s.bl?.amend && s.bl.doc === doc.id), "amendment_open", "An amendment is asked: the eBL is surrendered once its issuer has reissued it", "Запрошено изменение: электронный коносамент сдается после его перевыпуска эмитентом");
  need(entitledHolder(doc.ebl, doc.consignee), "not_entitled", "Only the holder entitled to the goods surrenders the eBL for delivery: a straight eBL its consignee, one to a named party's order once it reaches that party", "Сдать электронный коносамент для выдачи груза может только держатель, имеющий право на товары: именной — его грузополучатель, ордерный — после того, как он дошел до указанной стороны");
  need(takesDelivery(st, s, a.org) || s.payment !== "lc", "not_honoured", "A bank takes delivery only against documents it honoured: until then it holds them for the presenter, or returns them", "Банк получает груз только по документам, которые он оплатил: до тех пор он держит их для представившей стороны или возвращает");
  need(takesDelivery(st, s, a.org), "collecting_bank", "A bank holding the eBL for a collection hands it to the buyer against payment or acceptance, or returns it: it doesn't take delivery of the goods", "Банк, держащий электронный коносамент по инкассо, передает его покупателю против платежа или акцепта либо возвращает его: груз он не получает");
  if (doc.ebl.dcsa?.api) return askSurrender(st, a, shipId, docId, "delivery");
  // to the carrier's agent at the port of discharge once it is on Sila; else to the line that issued it, which has its
  // agent release the goods (the demo has its own agent)
  const to = !s.agent && fabricating() ? AGENT : surrenderee(st, s, doc.ebl);
  need(to, "no_agent", "The carrier's agent at the port isn't known yet: the bill of lading names it", "Агент перевозчика в порту еще неизвестен: его указывает коносамент");
  askBack(st, s, a, doc as Doc & { ebl: Ebl }, "delivery", to);
}

/** The title holder asks the line for paper originals instead (MLETR change of medium): the line answers. */
export function eblToPaper(st: State, a: Actor, shipId: string, docId: string) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(holdsEbl(doc, a), "not_holder", "Only the eBL's holder asks for paper originals", "Бумажные оригиналы может запросить только держатель электронного коносамента");
  need(doc.ebl.state === "active", "ebl_not_active", "The eBL isn't active: it was surrendered, switched to paper, or is on another platform", "Электронный коносамент не активен: он сдан, переведен на бумагу или находится на другой платформе");
  if (doc.ebl.dcsa?.api) return askSurrender(st, a, shipId, docId, "paper");
  const to = surrenderee(st, s, doc.ebl, "paper");
  need(to, "no_carrier", "The line that issued the eBL isn't on Sila", "Линии, выдавшей электронный коносамент, нет в Sila");
  askBack(st, s, a, doc as Doc & { ebl: Ebl }, "paper", to);
}

/** The holder's request, to the line or its agent: the eBL waits for the answer, its holder unchanged meanwhile. */
function askBack(st: State, s: Shipment, a: Actor, doc: Doc & { ebl: Ebl }, why: "delivery" | "paper", to: string) {
  const t = now(), them = orgName(st, to), holder = orgName(st, a.org), paper = why === "paper";
  doc.ebl.state = "surrendering";
  doc.ebl.ask = { why, to, by: a.org, at: t };
  doc.ebl.steps.push({ at: t, kind: paper ? "paper" : "surrendered", by: a.org, to, code: paper ? "AREQ" : "SREQ", person: a.person });
  const what = paper ? renderBi(msg("act.askBack.1", { them: { text: them } }))
    : fragment(msg("act.askBack.2", { them: { text: them } }));
  addEvent(s, t, what, nameOf(st, a));
  notify(st, wsOf(st, to), to, paper ? fileTitle(s, b(`Paper originals asked of you`, "У вас запрошены бумажные оригиналы")) : msg("notice.askBack.toYou", { file: { code: s.id } }),
    paper ? msg("notice.askBack.2", { holder: { text: holder } })
      : msg("notice.askBack.3", { holder: { text: holder }, order: { docType: "DO" } }), fileHref(wsOf(st, to), s.id), { mail: "ebl", ...(paper ? {} : { act: "ebl.accept" }) });
  tellParties(st, s, [a.org, to], paper ? fileTitle(s, b(`Paper originals asked`, "Запрошены бумажные оригиналы")) : msg("notice.askBack.surrendered", { file: { code: s.id } }), msg("notice.askBack.1", { them: { text: them } }), undefined, false, paper ? undefined : "ebl.surrender");
  audit(st, a, wsOf(st, a.org), paper ? renderBi(msg("audit.askBack.1", { them: { text: them }, id: { code: `${s.id}` } })) : renderBi(msg("audit.askBack.2", { id: { code: `${s.id}` }, them: { text: them } })));
}

/** The file runs on a paper bill from here: its originals, issued to the eBL's last holder, travel as a paper bill's do,
 * and the delivery order is issued against one handed in. */
function onPaper(s: Shipment, holder: string) {
  s.billKind = "paper";
  s.originals = { how: throughBanks(s) && holder !== s.importer ? "bank" : "courier" };
}

/**
 * The line or its agent answers the holder: a surrender accepted (the eBL is handed in, the delivery order follows) or
 * refused (back with the holder); paper originals issued (the eBL ends, the file runs on the paper bill) or refused (it
 * stays electronic). The decision is theirs; a refusal says why.
 */
export function answerSurrender(st: State, a: Actor, shipId: string, docId: string, accepted: boolean, reason = "") {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl && doc.shipment === s.id, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  const ask = doc.ebl.ask;
  need(doc.ebl.state === "surrendering" && ask, "not_asked", "Nothing is asked of you on this eBL", "По этому электронному коносаменту от вас ничего не требуется");
  need(canAnswerSurrender(st, a, doc), "not_yours", `It was asked of ${orgName(st, ask.to).en}`, `Запрос был направлен: ${ruOf(orgName(st, ask.to))}`);
  const why = reason.trim().slice(0, 500);
  need(accepted || why, "no_reason", "Say why you refuse it", "Укажите причину отказа");
  const t = now(), holder = ask.by, by = orgName(st, a.org), them = orgName(st, holder), paper = ask.why === "paper";
  delete doc.ebl.ask;
  doc.ebl.steps.push({ at: t, kind: paper ? "paper" : "surrendered", by: a.org, to: holder, code: accepted ? "SURR" : "SREJ", person: a.person, ...(why ? { note: why } : {}) });
  if (!accepted) {
    doc.ebl.state = "active";
    const what = paper ? fragment(msg("act.answerSurrender.1", { by: { text: by }, why: { code: `${why}` } })) : fragment(msg("act.answerSurrender.2", { by: { text: by }, why: { code: `${why}` } }));
    addEvent(s, t, what, nameOf(st, a));
    notify(st, wsOf(st, holder), holder, paper ? fileTitle(s, b(`Paper originals refused`, "В бумажных оригиналах отказано")) : fileTitle(s, b(`eBL surrender refused`, "В сдаче eBL отказано")),
      msg("notice.answerSurrender.1", { why: { code: `${why}` } }), fileHref(wsOf(st, holder), s.id), { mail: "decision" });
    audit(st, a, wsOf(st, a.org), what);
    return;
  }
  if (paper) {
    doc.ebl.state = "paper";
    onPaper(s, holder);
    const what = renderBi(msg("history.answerSurrender.paper", { by: { text: by }, them: { text: them } }));
    addEvent(s, t, what, nameOf(st, a));
    const switched = fileTitle(s, b(`eBL switched to paper`, "eBL переведен на бумажный носитель"));
    // (the holder hears it as its own: the originals come to it)
    tellParties(st, s, [a.org, holder], switched, what);
    if (st.orgs[holder]) notify(st, wsOf(st, holder), holder, switched, msg("notice.answerSurrender.2", { by: { text: by } }), fileHref(wsOf(st, holder), s.id));
    audit(st, a, wsOf(st, a.org), what);
    return;
  }
  doc.ebl.state = "surrendered";
  doc.ebl.holder = a.org;
  addEvent(s, t, renderBi(msg("history.answerSurrender.1", { by: { text: by } })), nameOf(st, a));
  // the agent, on its link or its account, issues the delivery order on it
  askAgent(st, s, holder);
  tellParties(st, s, a.org, msg("notice.answerSurrender.3", { file: { code: s.id } }), msg("notice.answerSurrender.4", { order: { docType: "DO" }, by: { text: by } }), undefined, false, "ebl.accept");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.answerSurrender.1", { id: { code: `${s.id}` } })));
}

// ------------------------------------------------------------------ eBLs between platforms (DCSA PINT)

/**
 * The holder sends the eBL to a party on another eBL platform. It is on its way until that platform's signed answer:
 * received, and the eBL is held there; refused, and it is back with the holder. Sila signs the transfer.
 */
export function sendEblAway(st: State, a: Actor, shipId: string, docId: string, to: OtherPlatformParty) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(canSendEblAway(st, a, doc), "not_holder", "Only the holder of an active eBL, verified on Sila, sends it on", "Передать активный электронный коносамент может только его держатель, проверенный в Sila");
  need(doc.shipment === s.id, "not_on_file", "This eBL isn't on this file", "Этого электронного коносамента нет в досье");
  need(to.name.trim() && to.platform.trim() && to.code.trim(), "no_party", "Name the party, its platform, and its code there", "Укажите сторону, ее платформу и ее код на платформе");
  const t = now();
  const party: OtherPlatformParty = { name: to.name.trim(), platform: to.platform.trim().toUpperCase(), code: to.code.trim(), codeList: to.codeList.trim() || to.platform.trim().toUpperCase(), ...(to.codeListName?.trim() ? { codeListName: to.codeListName.trim() } : {}) };
  doc.ebl.state = "transferring";
  doc.ebl.dcsa = { ...doc.ebl.dcsa, td: doc.ebl.dcsa?.td ?? "", to: party, purpose: "transfer" };
  doc.ebl.steps.push({ at: t, kind: "transferred", by: a.org, to: a.org, platform: party.platform, party: party.name, person: a.person });
  addEvent(s, t, renderBi(msg("history.sendEblAway.1", { name: { code: `${party.name}` }, platform: { code: `${party.platform}` } })), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendEblAway.1", { id: { code: `${s.id}` }, name: { code: `${party.name}` }, platform: { code: `${party.platform}` } })));
}

/**
 * The holder of an eBL from another platform surrenders it for delivery to its carrier, on the carrier's own platform
 * (DCSA PINT, SURRENDER_FOR_DELIVERY): the carrier there decides, and its agent releases the goods.
 */
export function surrenderElsewhere(st: State, a: Actor, shipId: string, docId: string) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  const carrier = doc?.ebl?.dcsa?.carrier;
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(carrier, "no_carrier", "This eBL's carrier isn't on another platform", "Перевозчик этого электронного коносамента не работает на другой платформе");
  need(canSendEblAway(st, a, doc), "not_holder", "Only the holder of an active eBL, verified on Sila, sends it on", "Передать активный электронный коносамент может только его держатель, проверенный в Sila");
  need(doc.shipment === s.id, "not_on_file", "This eBL isn't on this file", "Этого электронного коносамента нет в досье");
  const t = now();
  doc.ebl.state = "transferring";
  doc.ebl.dcsa = { ...doc.ebl.dcsa!, to: carrier, purpose: "surrender" };
  doc.ebl.steps.push({ at: t, kind: "surrendered", by: a.org, to: a.org, platform: carrier.platform, party: carrier.name, person: a.person });
  addEvent(s, t, renderBi(msg("history.surrenderElsewhere.1", { name: { code: `${carrier.name}` }, platform: { code: `${carrier.platform}` } })), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.surrenderElsewhere.1", { id: { code: `${s.id}` }, name: { code: `${carrier.name}` }, platform: { code: `${carrier.platform}` } })));
}

/** Why another platform didn't take an eBL, in words, from its answer (DCSA's response codes, or Sila's own). */
export function refusal(code: string): Bi {
  switch (code) {
    case "BSIG": return b("a signature didn't check out there", "там не подтвердилась подпись");
    case "BENV": return b("it couldn't take the eBL for that party", "она не смогла принять eBL для этой стороны");
    case "DISE": return b("it disputes the eBL's chain of transfers", "она оспаривает цепочку передач eBL");
    case "NOPARTNER": return b("Sila isn't connected to that platform", "Sila не подключена к этой платформе");
    case "INCOMPLETE": return b("the transport document is missing details", "в транспортном документе не хватает сведений");
    case "MDOC": return b("a document it needs didn't arrive", "не поступил нужный ей документ");
    default: return b("it refused the request", "она отклонила запрос");
  }
}

/**
 * The other platform answered: received (the eBL is held there now, or surrendered to its carrier there) or refused
 * (back with the holder on Sila).
 */
export function eblAnswered(st: State, _a: Actor | null, docId: string, received: boolean, code: string, td?: string) {
  const doc = st.docs[docId];
  // the other platform's answer, which can come twice: only the first counts
  if (!doc?.ebl || doc.ebl.state !== "transferring") return;
  const s = doc.shipment ? st.shipments.find((x) => x.id === doc.shipment) : undefined;
  const to = doc.ebl.dcsa?.to;
  const surrender = doc.ebl.dcsa?.purpose === "surrender";
  const t = now();
  if (td) doc.ebl.dcsa = { ...doc.ebl.dcsa, td };
  const by = doc.ebl.holder;
  doc.ebl.state = !received ? "active" : surrender ? "surrendered" : "elsewhere";
  if (received && surrender) doc.ebl.holder = doc.ebl.carrier;
  doc.ebl.steps.push({ at: t, kind: surrender ? "surrendered" : "transferred", by, to: by, platform: to?.platform, party: to?.name, code });
  if (s) {
    const why = refusal(code);
    addEvent(s, t, received
      ? surrender ? renderBi(msg("history.eblAnswered.surrendered", { name: { code: to?.name ?? "" }, platform: { code: to?.platform ?? "" } })) : renderBi(msg("history.eblAnswered.received", { name: { code: to?.name ?? "" }, platform: { code: to?.platform ?? "" } }))
      : renderBi(msg("history.eblAnswered.refused", { platform: { code: to?.platform ?? "" }, why: { text: why } })), b("Sila", "Sila"));
    tellParties(st, s, OPERATOR, received
      ? surrender ? fileTitle(s, renderBi(msg("title.eblAnswered.surrendered", { name: { code: to?.name ?? "" } }))) : fileTitle(s, renderBi(msg("title.eblAnswered.held", { platform: { code: to?.platform ?? "" } })))
      : fileTitle(s, renderBi(msg("title.eblAnswered.refused", { platform: { code: to?.platform ?? "" } }))), received ? b(`On ${to?.platform ?? ""}`, `На ${to?.platform ?? ""}`) : msg("notice.eblAnswered.1", { why: { text: why } }));
  }
}

// ---- an eBL issued into Sila by a carrier connected over DCSA's issuance API, and surrendered back to it over DCSA's
// surrender API

/**
 * The holder asks the carrier that issued the eBL into Sila to take it back: for delivery, or to switch it to paper.
 * The carrier decides in its own system; until it answers, the eBL waits (surrendering).
 */
export function askSurrender(st: State, a: Actor, shipId: string, docId: string, why: "delivery" | "paper") {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl?.dcsa?.api && doc.shipment === s.id, "not_from_carrier", "Only an eBL its carrier issued into Sila goes back to the carrier this way", "Так вернуть перевозчику можно только электронный коносамент, который он выдал в Sila");
  need(canSendEblAway(st, a, doc), "not_holder", "Only the holder of an active eBL, verified on Sila, sends it on", "Передать активный электронный коносамент может только его держатель, проверенный в Sila");
  const t = now();
  doc.ebl.state = "surrendering";
  doc.ebl.dcsa = { ...doc.ebl.dcsa, asked: why };
  doc.ebl.steps.push({ at: t, kind: why === "paper" ? "paper" : "surrendered", by: a.org, to: doc.ebl.carrier, code: why === "paper" ? "AREQ" : "SREQ", person: a.person });
  addEvent(s, t, why === "paper" ? renderBi(msg("history.askSurrender.1", { carrier: { org: doc.ebl.carrier } }), { st }) : renderBi(msg("history.askSurrender.2", { carrier: { org: doc.ebl.carrier } }), { st }), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg(why === "paper" ? "audit.askSurrender.paper" : "audit.askSurrender.delivery", { carrier: { org: doc.ebl.carrier }, id: { code: s.id } }), { st }));
}

/** The carrier answered a surrender: accepted (the eBL is done, or replaced by paper) or refused (back with the holder). */
export function surrenderAnswered(st: State, _a: Actor | null, docId: string, accepted: boolean, comment?: string) {
  const doc = st.docs[docId];
  // the carrier's answer, which can come twice: only the first counts
  if (!doc?.ebl || doc.ebl.state !== "surrendering") return;
  const s = doc.shipment ? st.shipments.find((x) => x.id === doc.shipment) : undefined;
  const t = now(), paper = doc.ebl.dcsa?.asked === "paper", holder = doc.ebl.holder, carrier = doc.ebl.carrier;
  doc.ebl.state = !accepted ? "active" : paper ? "paper" : "surrendered";
  if (accepted && !paper) doc.ebl.holder = carrier;
  doc.ebl.steps.push({ at: t, kind: paper ? "paper" : "surrendered", by: carrier, to: holder, code: accepted ? "SURR" : "SREJ", ...(comment?.trim() ? { note: comment.trim().slice(0, 255) } : {}) });
  if (s && accepted && paper) onPaper(s, holder);
  if (s) {
    const c = orgName(st, carrier);
    addEvent(s, t, accepted ? (paper ? renderBi(msg("history.surrenderAnswered.paper", { carrier: { org: carrier } }), { st }) : renderBi(msg("history.surrenderAnswered.accepted", { carrier: { org: carrier } }), { st }))
      : renderBi(msg("history.surrenderAnswered.1", { c: { text: c }, holder: { org: holder } }), { st }), c);
    tellParties(st, s, carrier, msg(accepted ? "notice.answerSurrender.3" : "notice.answerSurrender.refused", { file: { code: s.id } }), comment?.trim() ? b(comment.trim()) : c, "ebl");
  }
}

export type ReceivedEbl = {
  number: string; holder: string; platform: string; td: string; toOrder: boolean; issuedAt: string;
  carrier: { name: string; code?: string; provider?: "SMDG" | "NMFTA" };
  /** the carrier as its own platform names it (whom a surrender goes to), when the chain gives its code */
  carrierParty?: OtherPlatformParty;
  shipper: string;
  /** the company on Sila the transport document consigns the goods to, when it names one by Sila's code */
  consignee?: string;
  vessel?: string; voyage?: string; containers: string[]; packages: number; grossKg: number;
  history: EblElsewhere[];
  /** the port of loading as the document names it, and its UN/LOCODE when it gives one */
  pol?: string; polCode?: string;
  /** the carrier's visualisation of the eBL, when the envelope carried one */
  file?: DocFile;
  /** the day the goods were shipped on board, and their planned arrival, where the document states them */
  onBoard?: string; eta?: string;
};

/** The carrier of an eBL that arrived over DCSA: a company on Sila by its carrier code, or one recorded by name. */
function carrierOf(st: State, c: ReceivedEbl["carrier"]) {
  const known = c.code ? Object.values(st.orgs).find((o) => o.carrier?.code === c.code) : undefined;
  if (known) return known;
  const id = newOrgId(), n = { en: c.name.trim() };
  return (st.orgs[id] = { id, kind: "carrier", ...partyNames(n), country: "", city: b(""), verified: "unverified", member: false, email: "", ids: {}, ...(c.code ? { carrier: { code: c.code, provider: c.provider ?? "SMDG" } } : {}) });
}

/** A new eBL from DCSA data, on the holder's file for that shipment when one clearly matches (by the bill's number, or
 * a single open bill of lading from that shipper), otherwise among its eBLs to attach. */
function placeEbl(st: State, r: ReceivedEbl, carrier: Org, step: EblStep, platform: Bi, dcsa: NonNullable<Doc["ebl"]>["dcsa"]): string {
  const t = step.at;
  const files = st.shipments.filter((s) => !s.cancelled && (s.importer === r.holder || s.exporter === r.holder || s.broker === r.holder));
  const byNumber = files.filter((s) => s.refs.bl === r.number);
  // (a transport document names the shipper by its legal name; the file may know it by its short one)
  const open = files.filter((s) => s.mode === "sea" && blItemOf(s) && isOpen(blItemOf(s)!) && namedAs(st.orgs[s.exporter], r.shipper));
  const s = byNumber.length === 1 ? byNumber[0] : open.length === 1 ? open[0] : undefined;
  const id = uid("DOC");
  st.docs[id] = {
    id, type: "EBL", number: r.number, issuer: carrier.id, submittedBy: r.holder, person: "", at: t, version: 1, fingerprint: r.td, source: "link", date: r.issuedAt,
    vessel: r.vessel, voyage: r.voyage, container: listIn(r.containers, "en", { and: false }) || undefined, packages: r.packages || undefined, grossKg: r.grossKg || undefined,
    ...(r.consignee && st.orgs[r.consignee] ? { consignee: r.consignee } : {}), ...(r.polCode && placeOn(r.polCode, false) ? { pol: b(placeOn(r.polCode, false)!.name), polCode: r.polCode } : r.pol ? { pol: b(r.pol) } : {}),
    issuingBody: carrier.name, ...(r.file ? { file: r.file } : {}),
    ebl: { carrier: carrier.id, form: r.toOrder ? "to_order" : "straight", state: "active", holder: r.holder, platform, steps: [step], dcsa } };
  if (s) attachTo(st, s, st.docs[id]);
  notify(st, wsOf(st, r.holder), r.holder, msg("notice.placeEbl.1", { number: { code: `${r.number}` }, short: { text: carrier.short } }), s ? msg("notice.placeEbl.2", { id: { code: `${s.id}` } }) : b("Attach it to its shipment file", "Прикрепите его к досье поставки"), s ? fileHref(wsOf(st, r.holder), s.id) : "/trade/documents/", { mail: "ebl" });
  return id;
}

/** The dates a transport document states, where they are dates. */
const dated = (r: { onBoard?: string; eta?: string }) => ({ ...(r.onBoard && !Number.isNaN(Date.parse(r.onBoard)) ? { onBoard: new Date(r.onBoard).toISOString() } : {}),
  ...(r.eta && !Number.isNaN(Date.parse(r.eta)) ? { eta: new Date(r.eta).toISOString() } : {}) });

/** An eBL that left Sila over DCSA and is now coming back (from another platform, or refused by a carrier there). */
const away = (e: NonNullable<Doc["ebl"]>) => e.state === "elsewhere" || (e.state === "surrendered" && e.dcsa?.purpose === "surrender");

/**
 * An eBL another platform transferred to a company on Sila. It lands on the company's file for that shipment when one
 * clearly matches, otherwise among its received eBLs until it attaches it. An eBL that had left Sila and comes back is
 * the same document again.
 */
export function receiveEbl(st: State, _a: Actor | null, r: ReceivedEbl): string | undefined {
  if (!eblOn()) return undefined;
  // title comes only to a verified trading company that isn't suspended or held (it may have changed since the start)
  if (st.orgs[r.holder]?.kind !== "trading" || !eblReady(st, r.holder)) return undefined;
  const t = now();
  const back = Object.values(st.docs).find((d) => d.ebl?.dcsa?.td && d.ebl.dcsa.td === r.td);
  const step: EblStep = { at: t, kind: "received", by: r.holder, to: r.holder, platform: r.platform, history: r.history };
  if (back?.ebl) {
    // only an eBL that left Sila can come back; one held here can't arrive a second time
    if (!away(back.ebl)) return undefined;
    back.ebl.state = "active"; back.ebl.holder = r.holder; back.ebl.steps.push(step);
    const s = back.shipment ? st.shipments.find((x) => x.id === back.shipment) : undefined;
    if (s) addEvent(s, t, renderBi(msg("history.receiveEbl.1", { platform: { code: `${r.platform}` }, holder: { org: r.holder } }), { st }), b("Sila", "Sila"));
    return back.id;
  }
  return placeEbl(st, r, carrierOf(st, r.carrier), step, b(r.platform), { td: r.td, shipper: r.shipper, ...(r.carrierParty ? { carrier: r.carrierParty } : {}), ...dated(r) });
}

/**
 * A carrier connected to Sila over DCSA's issuance API issued an eBL to a company on Sila: it is issued here, held by
 * that company, and goes back to the carrier over DCSA's surrender API.
 */
export function eblIssuedByCarrier(st: State, _a: Actor | null, carrierId: string, r: Omit<ReceivedEbl, "carrier" | "platform" | "history" | "carrierParty">): string | undefined {
  const carrier = st.orgs[carrierId];
  const holder = st.orgs[r.holder];
  if (!eblOn() || !carrier || carrier.kind !== "carrier" || !holder || holder.kind !== "trading" || !eblReady(st, r.holder)) return undefined;
  if (Object.values(st.docs).some((d) => d.ebl?.dcsa?.td === r.td)) return undefined;
  const step: EblStep = { at: now(), kind: "issued", by: carrier.id, to: r.holder };
  return placeEbl(st, { ...r, carrier: { name: carrier.name.en }, platform: "", history: [] }, carrier, step, b("Sila", "Sila"), { td: r.td, shipper: r.shipper, api: true, ...dated(r) });
}

function attachTo(st: State, s: Shipment, doc: Doc) {
  doc.shipment = s.id;
  // a bill "to order" that names no consignee is to the shipper's order: the file's supplier, when it is the shipper
  if (doc.ebl?.form === "to_order" && !doc.consignee && namedAs(st.orgs[s.exporter], doc.ebl.dcsa?.shipper)) doc.consignee = s.exporter;
  const it = blItemOf(s);
  if (it && isOpen(it)) { it.doc = doc.id; it.state = "checked"; endCorrection(it); }
  if (!s.docs.includes(doc.id)) s.docs.push(doc.id);
  s.refs.bl ??= doc.number;
  if (doc.vessel) s.refs.vessel ??= doc.vessel;
  if (doc.voyage) s.refs.voyage ??= doc.voyage;
  if (doc.container) s.refs.container ??= doc.container;
  // (the day it has the goods on board, or else the day it was issued, is the day they left, and its planned arrival
  // when they arrive, where the file doesn't know them yet)
  const left = doc.ebl?.dcsa?.onBoard ?? doc.date;
  if (!s.etd && left && homeDay(left) <= homeDay(now())) s.etd = left;
  if (!s.eta && doc.ebl?.dcsa?.eta) s.eta = doc.ebl.dcsa.eta;
  addEvent(s, now(), renderBi(doc.ebl?.platform ? msg("history.attachTo.from", { number: { code: doc.number ?? "" }, platform: { text: doc.ebl.platform } }) : msg("history.attachTo.elsewhere", { number: { code: doc.number ?? "" } })), b("Sila", "Sila"));
  recheck(st, s);
}

/** The holder attaches a received eBL to its shipment file. */
export function attachEbl(st: State, a: Actor, docId: string, shipId: string) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(!doc.shipment, "already_attached", "The eBL is already on a file", "Электронный коносамент уже привязан к досье");
  need(holdsEbl(doc, a), "not_holder", "Only the eBL's holder attaches it to a file", "Привязать электронный коносамент к досье может только его держатель");
  need([s.importer, s.exporter, s.broker].includes(a.org), "not_on_file", "Attach it to a file you are on as its importer, supplier or broker", "Привяжите его к досье, в котором вы импортер, поставщик или таможенный представитель");
  attachTo(st, s, doc);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.attachEbl.1", { number: { code: `${doc.number}` }, id: { code: `${s.id}` } })));
}

// ------------------------------------------------------------------ bills of lading issued in Sila (research/13)

const blItemOf = (s: Shipment) => billRow(s);

/**
 * The party that books the carriage (or the supplier the bill is asked of) names the shipping line that sends the bill of
 * lading, the importer's broker for it (policy.ts namesLine): the line's documentation
 * desk gets its own link, and uploads the bill as it issued it.
 */
export function askLine(st: State, a: Actor, shipId: string, line: string | NewParty) {
  const s = ship(st, shipId);
  const it = blItemOf(s);
  need(it, "no_bill", "This file has no bill of lading to issue", "В этом досье нет коносамента для выдачи");
  need(namesLine(s, a), "not_yours", `The ${billOn(s).en} is another party's to arrange`, `Документ «${ruOf(billOn(s))}» оформляет другая сторона`);
  need(isOpen(it), "already_in", `The ${billOn(s).en} is already in`, `Документ «${ruOf(billOn(s))}» уже получен`);
  const id = partyFor(st, line, "carrier", s.mode);
  need(id, "no_line", "Name the shipping line", "Укажите судоходную линию");
  s.line = id;
  it.owner = id;
  // the line delivers the goods through its agent at the port: it is asked for the delivery order too, on the same
  // request, until the bill names that agent (and the importer or its broker can ask another: askForOrder)
  const order = s.mode === "sea" && !s.agent;
  if (order) { s.agent = id; for (const i of s.checklist) if (isOpen(i) && !i.doc && agentItem(st, i)) i.owner = id; }
  closeRequest(st, s, a.org);
  requestOf(st, s, id, a.org, s.checklist.filter((i) => i.owner === id && isOpen(i)).map((i) => i.key));
  // an eBL the line issues in Sila; a paper bill or a sea waybill it sends as it issued it (its e-mail asks it to send
  // the documents: "Open the transport document" asked it to open one it hadn't sent, 9 November)
  const ebl = s.billKind === "ebl";
  const act = ebl ? b("issue", "выдать") : b("send", "отправить");
  notify(st, "trade", id, msg("notice.askLine.1", { org: { org: a.org }, act: { text: act }, bill: { text: billOn(s), noun: true }, in: { key: ebl ? "yes" : "no" }, order: { key: order ? (hasArrived(s) ? "now" : "later") : "none" }, do: { docType: "DO" } }), fileLine(s), `/trade/shipment/?id=${s.id}`, ebl ? { mail: "bill_of_lading" } : { mail: "documents_asked", asks: s.checklist.filter((i) => i.owner === id && isOpen(i)).map((i) => i.key) });
  addEvent(s, now(), renderBi(msg("history.askLine.1", { id: { org: id }, act: { text: act }, billOn: { text: billOn(s) } }), { st }), nameOf(st, a));
  tellParties(st, s, [a.org, id], ebl ? fileTitle(s, renderBi(msg("title.askLine.1", { billOn: { text: billOn(s) }, id: { org: id } }), { st }))
    : fileTitle(s, renderBi(msg("title.askLine.2", { billOn: { text: billOn(s) }, id: { org: id } }), { st })), msg("notice.askLine.2", { org: { org: a.org } }), undefined, false, "named");
}

/**
 * A party asked for documents hands them, on this file, to another company that sends them for it, as received from
 * it: the supplier to its forwarder at origin, a forwarder or the line to its agent (policy.ts canHandOver). All it
 * owes, those asked of it later too, or the ones it chooses (`keys`); never its own word, signature or payment
 * (engine.ts handable). The company is one on the file, or a forwarder or agent named by its company and e-mail, with
 * its own link. What it sends stays the party's document, issued by it and marked as sent for it.
 */
export function handOver(st: State, a: Actor, shipId: string, to: string | NewParty, keys?: string[]) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(!s.handedTo?.some((h) => h.from === a.org), "already_handed", "Another company already sends your documents: take them back first", "Ваши документы уже направляет другая компания: сначала заберите их");
  need(st.people[a.person]?.org === a.org && canHandOver(st, s, a), "not_yours", "Only a party asked for documents on this file hands them to another company", "Передать документы другой компании может только сторона, у которой их запросили в этом досье");
  const id = typeof to === "string" ? (handTargets(st, s, a).includes(to) ? to : undefined)
    : to.name.trim() && to.email.trim() ? inviteOrg(st, a, to.name.trim(), to.country, to.email.trim(), "forwarder") : undefined;
  need(id && id !== a.org && !onImporterSide(s, id), "no_company", "Name the company: one on the file, or a forwarder or agent by its company and e-mail", "Укажите компанию: из досье или экспедитора либо агента по названию и электронной почте");
  const own = s.checklist.filter((i) => i.owner === a.org && handable(s, i) && isOpen(i) && !i.doc);
  const chosen = keys ? [...new Set(keys)] : undefined;
  need(!chosen || (chosen.length > 0 && chosen.every((k) => own.some((i) => i.key === k))), "not_handable", "Choose documents of yours still to send", "Выберите свои документы, которые еще предстоит направить");
  (s.handedTo ??= []).push({ from: a.org, to: id!, ...(chosen ? { keys: chosen } : {}), at: now(), by: a.person });
  // what the party was asked for so far goes on the company's request (one asked by none yet, all it owes now)
  const mine = st.requests.filter((r) => r.shipment === s.id && r.to === a.org);
  const asked = new Set(mine.flatMap((r) => r.keys));
  const sent = s.checklist.filter((i) => isOpen(i) && !i.doc && sendsFor(s, { org: id!, person: "" }, i) && !heldBack(st, s, i) && (!mine.length || asked.has(i.key))).map((i) => i.key);
  requestOf(st, s, id!, a.org, sent);
  const from = orgName(st, a.org), them = orgName(st, id!);
  // (none asked yet: told what they wait for, never "0 documents to send", manual run E2)
  const wait = heldOn(st, s, id!);
  if (sent.length) askHanded(st, s, a.org, id!, sent);
  else notify(st, wsOf(st, id!), id!, msg("notice.handOver.1", { from: { org: a.org, role: true }, file: { code: s.id } }),
    msg("notice.handOver.held", { wait: { key: wait ?? "due" }, credit: { docType: "LC" }, proforma: { docType: "PROFORMA" } }), fileHref(wsOf(st, id!), s.id), { mail: "update" });
  addEvent(s, now(), chosen ? renderBi(msg("history.handOver.some", { from: { org: a.org, role: true }, count: { n: chosen.length }, them: { org: id!, role: true } }), { st, s })
    : renderBi(msg("history.handOver.all", { from: { org: a.org, role: true }, them: { org: id!, role: true } }), { st, s }), nameOf(st, a));
  tellParties(st, s, [a.org, id!], msg("notice.handOver.3", { them: { org: id!, role: true }, from: { text: from }, file: { code: s.id } }), b(chosen ? `${chosen.length} of them, as ${from.en} gives them over` : `All of them, as ${from.en} gives them over`, chosen ? `${chosen.length} из них, по мере передачи от ${ruOf(from)}` : `Все, по мере передачи от ${ruOf(from)}`), undefined, false, "named");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.handOver.1", { id: { code: `${s.id}` }, them: { text: them } })));
}

/** A company another handed its documents to is asked for those it sends for it, as it gives them over (handOver). */
function askHanded(st: State, s: Shipment, from: string, to: string, keys: string[]) {
  notify(st, wsOf(st, to), to, msg("notice.handOver.1", { from: { org: from, role: true }, file: { code: s.id } }),
    msg("notice.handOver.2", { part2: { text: countOf("document", keys.length) } }), fileHref(wsOf(st, to), s.id), { mail: "documents_asked", asks: keys });
}

/** The party takes its documents back from the company it handed them to: it sends the rest itself. */
export function takeBack(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  const h = s.handedTo?.find((x) => x.from === a.org);
  need(takesBack(st, s, a) && h, "not_handed", "No other company sends your documents", "Ваши документы не направляет другая компания");
  s.handedTo = s.handedTo!.filter((x) => x !== h);
  if (!s.handedTo.length) delete s.handedTo;
  // the company's request keeps what is its own to send, or another party's it still sends for
  for (const r of st.requests) if (r.shipment === s.id && r.to === h!.to && r.state === "open") {
    r.keys = r.keys.filter((k) => { const i = s.checklist.find((x) => x.key === k); return !!i && owedBy(s, h!.to, i); });
    if (!r.keys.length) { r.state = "done"; r.takenBack = now(); }
  }
  notify(st, wsOf(st, h!.to), h!.to, msg("notice.takeBack.1", { from: { org: a.org, role: true }, file: { code: s.id } }), msg("notice.takeBack.2"), fileHref(wsOf(st, h!.to), s.id), { mail: "update" });
  addEvent(s, now(), renderBi(msg("history.takeBack.1", { from: { org: a.org, role: true }, to: { org: h!.to } }), { st, s }), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.takeBack.1", { id: { code: `${s.id}` } })));
}

/**
 * Under C and D terms the supplier books the transport: from its link it names its forwarder, which sends the transport
 * document from its own request. A forwarder already known by its e-mail is the same company.
 */
export function nameForwarder(st: State, a: Actor, shipId: string, fwd: string | NewParty) {
  const s = ship(st, shipId);
  need(canNameForwarder(s, a), "not_yours", "The supplier names its forwarder while the transport document is still to send", "Поставщик указывает своего экспедитора, пока транспортный документ еще не направлен");
  const id = typeof fwd === "string" ? (nameable(st, fwd, "forwarder") ? fwd : undefined)
    : fwd.name.trim() && fwd.email.trim() ? inviteOrg(st, a, fwd.name.trim(), fwd.country, fwd.email.trim(), "forwarder") : undefined;
  need(id && id !== a.org, "no_forwarder", "Name the forwarder: its company and e-mail", "Укажите экспедитора: название компании и электронную почту");
  s.forwarder = id;
  // what a forwarder sends follows it: the transport document
  for (const i of s.checklist) {
    const kind = st.rules.find((r) => r.id === i.rule)?.owner;
    if (isOpen(i) && !i.doc && i.owner === a.org && kind === "forwarder") i.owner = ownerOf(kind, s);
  }
  // the supplier's link stops asking for it; the forwarder gets its own
  for (const r of st.requests) if (r.shipment === s.id && r.to === a.org && r.state === "open") r.keys = r.keys.filter((k) => s.checklist.find((i) => i.key === k)?.owner === a.org);
  // (its freight invoice follows the loading, as for the first forwarder: askFreight; manual run M4 F42, the second
  // forwarder asked for 3 documents where the first was asked for 1)
  const keys = askedNow(st, s, id).map((i) => i.key);
  // (its link to the file is made as it is named, with or without an ask: the file's news reaches it on that link)
  // (what it is asked for now, the act table tells it: actions.ts tellActs)
  requestOf(st, s, id, a.org, keys);
  addEvent(s, now(), renderBi(msg("history.nameForwarder.1", { id: { org: id } }), { st }), nameOf(st, a));
  tellParties(st, s, [a.org, id], msg("notice.nameForwarder.2", { file: { org: id }, fileId: { code: s.id } }), msg("notice.askLine.2", { org: { org: a.org } }), undefined, false, "named");
}

/**
 * A paper bill or a sea waybill is uploaded as the line or forwarder issued it in its own system: one made in Sila
 * can't carry the carrier's authority. An eBL is the one bill issued in Sila, by the line or the forwarder (its house
 * bill), between companies Sila has verified, and its title passes on Sila's register.
 */
export const UPLOAD_ONLY = b("A paper bill or a sea waybill is uploaded as the line or forwarder issued it; only an eBL is issued in Sila", "Бумажный коносамент или морская накладная загружаются в том виде, в каком их выдали линия или экспедитор; в Sila выдается только eBL");

/** The line or forwarder starts the eBL in Sila: from Sila's form, pre-filled from the file. */
export function startBl(st: State, a: Actor, shipId: string, source: BlForm["source"]) {
  const s = ship(st, shipId);
  const it = blItemOf(s);
  need(it, "no_bill", "This file has no bill of lading to issue", "В этом досье нет коносамента для выдачи");
  need(ownsBill(s, a), "not_yours", `The ${billOn(s).en} is another party's to issue`, `Документ «${ruOf(billOn(s))}» выдает другая сторона`);
  need(s.billKind === "ebl", "upload_only", UPLOAD_ONLY.en);
  need(issuesEbl(st, a), "not_carrier", "An eBL is issued by the shipping line, or by the forwarder for its house bill: name the line that carries the goods", "Электронный коносамент выдает судоходная линия или экспедитор — для своего домашнего коносамента: укажите линию, которая перевозит товары");
  if (s.bl) return;
  s.bl = blDraft(st, s, a.org, source);
  addEvent(s, now(), renderBi(msg("history.startBl.1", { billOn: { text: billOn(s) } })), nameOf(st, a));
}

/** What the issuer edits on a draft bill: the rest (who issues it, its state, its history) is the rules'. */
export const BL_EDITABLE = ["number", "vessel", "voyage", "pol", "polCode", "pod", "onBoard", "eta", "containers", "shared", "goods", "marks", "freight", "originals", "consignee", "toOrder", "notify", "booking", "terms", "receipt", "delivery"] as const;
export const blEdits = (f: BlForm): Partial<BlForm> => Object.fromEntries(BL_EDITABLE.filter((k) => f[k] !== undefined).map((k) => [k, f[k]]));

/** The issuer saves the draft (or the amendment). */
export function saveBl(st: State, a: Actor, shipId: string, patch: Partial<BlForm>) {
  const s = ship(st, shipId);
  need(s.bl, "no_bill", `The ${billOn(s).en} isn't started yet`, `Документ «${ruOf(billOn(s))}» еще не начат`);
  need(issuesTheBill(s, a), "not_issuer", "Only the bill's issuer works on it", "Работать с коносаментом может только его эмитент");
  need(billDraftOpen(s), "bill_locked", "The bill changes only as a draft, or when a change was asked", "Коносамент меняется только как проект или по запросу на изменение");
  const { number, vessel, voyage, onBoard, eta, containers, shared, goods, marks, freight, originals, consignee, toOrder, notify: to, booking, terms, receipt, delivery } = patch;
  need(originals === undefined || (Number.isInteger(originals) && originals >= 1 && originals <= 9), "bad_originals", "The originals issued are a whole number, one to nine", "Число выданных оригиналов — целое число от одного до девяти");
  need(datesInOrder(onBoard ?? s.bl.onBoard, eta), "arrives_before_loading", "The goods arrive after they are loaded", "Товары прибывают после погрузки");
  // consigned to the importer, to the shipper's own order (under any terms: the seller keeps control until it endorses
  // it on), or to the order of the bank a credit or collection goes through, as the parties instructed (a bank only with
  // its agreement, URC 522, Art. 10(a)); notify the importer or its broker
  need(consignee === undefined || consignee === s.importer || consignee === creditBank(st, s) || consignee === s.exporter, "bad_consignee",
    "The consignee is the importer, the shipper's own order, or the bank its credit or collection goes through", "Грузополучатель — импортер, приказ самого грузоотправителя или банк, через который проходит аккредитив или инкассо");
  // a bill to the shipper's order is to order: it reaches the importer only by endorsement
  need((consignee ?? s.bl.consignee) !== s.exporter || (toOrder ?? s.bl.toOrder), "shipper_to_order", "A bill to the shipper is made out to its order, to be endorsed on", "Коносамент на грузоотправителя выписывается приказу, для последующего индоссамента");
  // amending a bill already issued: its consignee, and whether it is to order, stay as issued (title passes as it was
  // issued, and the eBL's record keeps both)
  need(!s.bl.doc || ((consignee === undefined || consignee === s.bl.consignee) && (toOrder === undefined || toOrder === s.bl.toOrder)), "title_fixed",
    "An issued bill keeps its consignee and whether it is to order: title passes on as it was issued", "Выданный коносамент сохраняет грузополучателя и ордерность: права по нему переходят так, как указано при выдаче");
  need(to === undefined || to === s.importer || to === s.broker, "bad_notify", "Notify the importer or its broker", "Уведомляемая сторона — импортер или его таможенный представитель");
  let { pol, polCode } = patch;
  // the port of loading picked from UN/LOCODE's list is named as the list names it; the port of discharge is a post
  if (polCode) {
    const at = placeOn(polCode, false);
    need(at !== null, "place_from_list", "Pick the port of loading from UN/LOCODE's list of places", "Выберите порт погрузки из перечня UN/LOCODE");
    if (at) pol = at.name;
  } else if (pol !== undefined) polCode = undefined;
  const pod = patch.pod !== undefined && POSTS[patch.pod] ? patch.pod : undefined;
  // the bill's number is the issuer's own, until it is issued
  const num = !s.bl.doc && number !== undefined ? number.trim() : undefined;
  if (pol !== undefined && !polCode) delete s.bl.polCode;
  s.bl = { ...s.bl, ...Object.fromEntries(Object.entries({ number: num, vessel, voyage, pol, polCode, pod, onBoard, eta, containers, shared, goods, marks, freight, originals, consignee, toOrder, notify: to, booking: booking?.trim(), terms, receipt, delivery }).filter(([, v]) => v !== undefined)) };
}

/** The draft goes to the shipper to check. */
export function sendBlForCheck(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(s.bl, "no_bill", `The ${billOn(s).en} isn't started yet`, `Документ «${ruOf(billOn(s))}» еще не начат`);
  need(issuesTheBill(s, a), "not_issuer", "Only the bill's issuer works on it", "Работать с коносаментом может только его эмитент");
  need(billDraftOpen(s), "bill_locked", "The bill changes only as a draft, or when a change was asked", "Коносамент меняется только как проект или по запросу на изменение");
  need(blComplete(s.bl), "bill_incomplete", "The bill isn't complete: its number, booking, vessel, voyage, port of loading, date on board, expected arrival, the goods, and the containers with their seals or that the goods share one", "Коносамент не заполнен: номер, бронирование, судно, рейс, порт погрузки, дата погрузки на борт, ожидаемое прибытие, товары и контейнеры с пломбами либо отметка о сборном контейнере");
  s.bl.state = "checking";
  notify(st, "trade", s.bl.shipper, msg("notice.sendBlForCheck.1", { file: { code: s.id } }), msg("notice.sendBlForCheck.2", { org: { org: a.org } }), `/trade/shipment/?id=${s.id}`, { mail: "bill_of_lading", act: "bl.check" });
  addEvent(s, now(), renderBi(msg("history.sendBlForCheck.1", { bill: { text: billOn(s), noun: true }, shipper: { org: s.bl.shipper } }), { st }), nameOf(st, a));
}

/** The company an approved draft eBL still waits on, its issuer or its shipper, until Sila has verified it: an eBL is
 * issued only between verified companies (issueBl). */
const eblWaitsOn = (st: State, s: Shipment) => (s.bl ? [s.bl.issuer, s.bl.shipper].find((o) => !eblReady(st, o)) : undefined);
/** A company just verified: the issuer of each approved draft eBL that waited on it is told it can issue now. */
function eblIssuable(st: State, org: string) {
  for (const s of st.shipments)
    if (s.bl?.state === "approved" && !s.cancelled && (s.bl.issuer === org || s.bl.shipper === org) && !eblWaitsOn(st, s))
      notify(st, "trade", s.bl.issuer, msg("notice.eblIssuable.1", { file: { code: s.id } }),
        s.bl.issuer === org ? b("Sila has verified your company: issue the eBL now.", "Sila проверила вашу компанию: теперь eBL можно выдать.")
          : msg("notice.eblIssuable.2", { v: { org: org } }), `/trade/shipment/?id=${s.id}`, { mail: "bill_of_lading" });
}

/** The shipper approves the draft or asks for a change. */
export function answerBl(st: State, a: Actor, shipId: string, approve: boolean, note = "") {
  const s = ship(st, shipId);
  need(s.bl, "no_bill", `The ${billOn(s).en} isn't started yet`, `Документ «${ruOf(billOn(s))}» еще не начат`);
  need(checksDraftBill(s, a), "not_shipper", "Only the shipper checks the draft bill", "Проект коносамента проверяет только грузоотправитель");
  need(s.bl.state === "checking", "not_with_you", "The draft isn't with you to check", "Проект не передан вам на проверку");
  s.bl.state = approve ? "approved" : "changes"; delete s.bl.revise;
  if (note.trim()) s.bl.notes.push({ at: now(), by: a.person, text: note.trim() });
  // (ready to issue only once both companies are verified: else who it waits on, and the issuer told when it is, by
  // eblIssuable; manual run 4, M44)
  const waits = approve ? eblWaitsOn(st, s) : undefined;
  const ready = !waits ? b("Ready to issue.", "Можно выдавать.") : waits === s.bl.issuer ? b("Issued once Sila has verified your company.", "Выдается после того, как Sila проверит вашу компанию.")
    : renderBi(msg("act.answerBl.1", { waits: { org: waits } }), { st });
  notify(st, "trade", s.bl.issuer, approve ? msg("notice.answerBl.approved", { file: { code: s.id } }) : msg("notice.answerBl.changes", { file: { code: s.id } }), note.trim() ? { en: note.trim(), ru: note.trim() } : ready, `/trade/shipment/?id=${s.id}`, { mail: "bill_of_lading", act: approve ? "bl.check" : "bl.draft" });
  addEvent(s, now(), approve ? renderBi(msg("history.answerBl.1", { org: { org: a.org } }), { st }) : renderBi(msg("history.answerBl.2", { org: { org: a.org }, trim: { code: `${note.trim()}` } }), { st }), nameOf(st, a));
}

/** Can this company hold or issue an eBL: verified, having accepted Sila's eBL Rulebook (or accepting it now, by its signature). */
export { eblReady };
// a shipped bill is issued once the goods are on board (a day's grace for a port ahead of Moscow)
export const onBoardYet = (bl: { onBoard?: string }) => !bl.onBoard || homeDay(bl.onBoard) <= homeDay(new Date(clock() + 864e5).toISOString());

/**
 * The issuer signs the bill of lading: an eBL to order issued to the shipper, a sea waybill to the consignee, or a
 * paper bill Sila prints for the issuer to sign and courier. An amendment the holder asked for is issued as a new
 * version of the same bill, with the holder unchanged.
 */
/** A party Sila is told about by name and e-mail (not on Sila yet): it works from request links. */
export type NewParty = { name: string; email: string; country: string };
/** A new company's id: short in the demo, the full random id in the real product (a short one could collide). */
const newOrgId = (demoLen = 7) => `org-${uid("").toLowerCase().slice(1, fabricating() ? demoLen : undefined)}`;
/**
 * A company named on a file by its id: one of the kind its role takes, as the screens offer it.
 * Never a public body, Sila, a brokerage or an importer; a company not on Sila yet is named by its e-mail instead.
 */
function nameable(st: State, id: string, role: "exporter" | "forwarder" | "carrier" | "bank") {
  const o = st.orgs[id];
  // a browser holds only the companies its viewer sees (one just invited isn't among them yet): the server judges
  if (!o) return partialState();
  if (o.removed) return false;
  if (role === "bank") return o.kind === "bank";
  // a shipping line or agent, or a forwarder that issues its own bill and acts as the agent here
  if (role === "carrier") return o.kind === "carrier" || (o.kind === "trading" && o.profile === "forwarder");
  return o.kind === "trading" && o.profile === role;
}
/** The party named, or a refusal: the screens offer no other. */
function named(st: State, x: string | NewParty, kind: "carrier" | "bank", mode?: Mode): string {
  const id = partyFor(st, x, kind, mode);
  need(id, kind === "bank" ? "not_a_bank" : "not_a_carrier", kind === "bank" ? "Name the bank from the list, or by its trade finance e-mail" : "Name the shipping line or agent from the list, or by its company and e-mail");
  return id!;
}
/** The party named; one named by its company and e-mail is added, a carrier with the mode of the file it was named on
 * (an airline's cargo agent named on an air file isn't offered as a shipping agent at a seaport). */
function partyFor(st: State, x: string | NewParty, kind: "carrier" | "bank", mode?: Mode): string | undefined {
  if (typeof x === "string") return nameable(st, x, kind) ? x : undefined;
  const email = x.email.trim().toLowerCase();
  const known = Object.values(st.orgs).find((o) => o.kind === kind && !o.removed && o.email.trim().toLowerCase() === email);
  if (known) return known.id;
  const id = newOrgId();
  const n = (kind === "bank" ? homeBank(x.name)?.name : undefined) ?? { en: x.name.trim() };
  st.orgs[id] = { id, kind, ...partyNames(n), country: x.country, city: b(""), verified: "unverified", member: false, email: x.email.trim(), ids: {}, ...(kind === "carrier" && mode ? { modes: [mode] } : {}) };
  st.people[`p-${id}`] = contactFor(id, x.email, kind);
  return id;
}
/** Shipped on board: the file leaves on the bill's date and arrives when the carrier's schedule has it, and the deadlines that count from them follow. */
function billDates(s: Shipment, bl: { onBoard?: string; eta?: string }) {
  if ((!bl.onBoard || bl.onBoard === s.etd) && (!bl.eta || bl.eta === s.eta)) return;
  if (bl.onBoard) s.etd = bl.onBoard;
  if (bl.eta) s.eta = bl.eta;
  for (const x of s.checklist) if (x.addedBy === "rules") x.dueAt = ruleDueAt(x, s);
}

/** The desk at a carrier or a bank that isn't on Sila: named by its mailbox until someone claims the account. */
const contactFor = (org: string, mail: string, kind: "carrier" | "bank" = "carrier"): Person => {
  const at = mail.trim().toLowerCase().split("@")[0];
  return { id: `p-${org}`, org, name: { en: at }, role: kind === "bank" ? b("Trade finance", "Торговое финансирование") : b("Documentation", "Документы"), admin: true, email: mail.trim(), unnamed: true };
};

export function issueBl(st: State, a: Actor, shipId: string, kind: BlKind, acceptTerms = false, agent?: string | NewParty, onBoard?: string) {
  const s = ship(st, shipId);
  const bl = s.bl;
  const it = blItemOf(s);
  need(bl && it, "no_bill", `The ${billOn(s).en} isn't started yet`, `Документ «${ruOf(billOn(s))}» еще не начат`);
  need(issuesTheBill(s, a), "not_issuer", "Only the bill's issuer issues it", "Выдать коносамент может только его эмитент");
  // the day the goods actually went on board, which the carrier states as it issues: the draft's day was planned, and
  // the on-board notation is the carrier's own (UCP 600 Art. 20(a)(ii)). Not a day still to come
  if (onBoard && !billAmending(s)) {
    need(!Number.isNaN(Date.parse(onBoard)) && onBoardYet({ onBoard }), "not_on_board", "The date on board can't be a day still to come", "Дата погрузки на борт не может быть в будущем");
    bl.onBoard = onBoard;
  }
  need(fabricating() || blComplete(bl), "bill_incomplete", "The bill isn't complete: its number, booking, vessel, voyage, port of loading, date on board, expected arrival, the goods, and the containers with their seals or that the goods share one", "Коносамент не заполнен: номер, бронирование, судно, рейс, порт погрузки, дата погрузки на борт, ожидаемое прибытие, товары и контейнеры с пломбами либо отметка о сборном контейнере");
  const amending = billAmending(s);
  need(amending || bl.state !== "issued", "already_issued", `The ${billOn(s).en} is already issued`, `Документ «${ruOf(billOn(s))}» уже выдан`);
  // the form the buyer and seller agreed, as the importer recorded it: the issuer issues that one, or the importer changes it
  const agreed = s.billKind && { ebl: b("an eBL", "eBL"), paper: b("a paper bill of lading", "бумажный коносамент"), swb: b("a sea waybill", "морская накладная") }[s.billKind];
  need(amending || !agreed || kind === s.billKind, "bill_kind_agreed", `The file asks for ${agreed?.en}: issue that, or the importer changes it on the file`, `Досье требует: ${agreed?.ru ?? agreed?.en} — выдайте его так или попросите импортера изменить это в досье`);
  need(onBoardYet(bl), "not_on_board", `The goods go on board on ${fmtDate(bl.onBoard, "en")}: the bill is issued once they are`, `Товары грузятся на борт ${fmtDate(bl.onBoard, "ru")}: коносамент выдается после погрузки`);
  // the shipper's approval of the draft: the issuer may issue without it, at its discretion (recorded)
  const open = amending || bl.state === "approved" ? [] : [flag("not_approved", "The shipper hasn't approved the draft yet", "Грузоотправитель еще не одобрил проект")];
// only an eBL is issued in Sila: a paper bill or a sea waybill is uploaded as its issuer issued it (startBl)
  need(kind === "ebl", "upload_only", UPLOAD_ONLY.en);
  need(eblOn(), "ebl_off", EBL_OFF.en);
  // (the eBL is issued to its shipper, a straight one too, which hands it to the consignee it names: both the issuer and
  // that first holder verified, as the line's step says, plan.ts)
  need(eblReady(st, a.org) && eblReady(st, bl.shipper), "not_verified", "An eBL is issued only between companies Sila has verified", "Электронный коносамент выдается только между компаниями, проверенными Sila");
  // the issuer's signature accepts Sila's eBL Rulebook for its company, once a version (eBL Rulebook, 2.2)
  if (acceptTerms) acceptRulebook(st.orgs[a.org], a.person, now());
  need(rulebookAccepted(st.orgs[a.org]), "no_terms", "Accept Sila's eBL Rulebook first: your signature accepts it", "Сначала примите Правила электронного коносамента Sila: ваша подпись означает их принятие");
  const t = now();
  const containers = listIn(bl.containers.map((c) => c.no), "en", { and: false }) || undefined;
  if (amending) {
    const doc = st.docs[bl.doc!];
    doc.version += 1; doc.vessel = bl.vessel; doc.voyage = bl.voyage; doc.container = containers; if (bl.onBoard) doc.onBoard = bl.onBoard;
    doc.packages = bl.goods.reduce((n, g) => n + g.packages, 0); doc.grossKg = bl.goods.reduce((n, g) => n + g.grossKg, 0);
    doc.fingerprint = digest(`${doc.id}|v${doc.version}|${t}`);
    if (doc.ebl) doc.ebl.steps.push({ at: t, kind: "amended", by: a.org, to: doc.ebl.holder, note: bl.amend?.text, person: a.person });
    bl.version += 1; bl.state = "issued"; bl.amend = undefined;
    // a bill a bank refused is corrected by its amendment: the documents are presented again (presentationDue)
    if (it.state === "needs_correction") { it.state = "checked"; it.reason = undefined; endCorrection(it); }
    s.refs.vessel = bl.vessel || undefined; s.refs.voyage = bl.voyage || undefined; s.refs.container = containers;
    // the ports it states as amended (КТМ РФ ст. 144), as on issue
    if (bl.pol.trim()) { doc.pol = { en: bl.pol.trim() }; if (bl.polCode) doc.polCode = bl.polCode; }
    if (POSTS[bl.pod]) doc.pod = { ...POSTS[bl.pod].name };
    // the amended dates are the file's from now on
    { const was = s.eta; billDates(s, bl); paymentDates(st, s); agenciesOnArrival(st, s, was); }
    // and the file's checks read the bill as amended
    recheck(st, s);
    addEvent(s, t, renderBi(msg("history.issueBl.amended", { bill: { text: billOn(s), noun: true }, number: { code: bl.number }, version: { code: String(bl.version) } })), nameOf(st, a));
    tellParties(st, s, a.org, msg("notice.issueBl.1", { bill: { text: billOn(s), noun: true }, file: { code: s.id } }), msg("notice.issueBl.2", { version: { code: `${bl.version}` } }), "bill_of_lading");
    return;
  }
  const type: DocType = "EBL";
  const doc = readDocument(s, type, a.org, a.person, t, { source: "link", issuer: a.org, number: bl.number });
  doc.vessel = bl.vessel; doc.voyage = bl.voyage; doc.container = containers; doc.consignee = bl.consignee;
  // its on-board notation: the date of shipment the credit's checks and its presentation period count from (UCP 600 Art. 20(a)(ii))
  if (bl.onBoard) doc.onBoard = bl.onBoard;
  // the ports the bill states (КТМ РФ ст. 144): its copies and checks read them from the record
  if (bl.pol.trim()) { doc.pol = { en: bl.pol.trim() }; if (bl.polCode) doc.polCode = bl.polCode; }
  if (POSTS[bl.pod]) doc.pod = { ...POSTS[bl.pod].name };
  doc.packages = bl.goods.reduce((n, g) => n + g.packages, 0); doc.grossKg = bl.goods.reduce((n, g) => n + g.grossKg, 0);
  doc.issuingBody = st.orgs[a.org].name;
  holdFor(st, s, bl.consignee);
  askFreight(st, s);
  // every bill is issued to its shipper, a straight one too: it passes it on by hand to the consignee it names
  // (КТМ РФ ст. 142, 148), so the banks hold it on the way when the goods are paid through them
  const holder = bl.shipper;
  doc.ebl = { carrier: a.org, form: bl.toOrder ? "to_order" : "straight", state: "active", holder, platform: b("Sila", "Sila"), steps: [{ at: t, kind: "issued", by: a.org, to: holder, person: a.person }] };
  st.docs[doc.id] = doc;
  it.doc = doc.id; it.state = "checked"; endCorrection(it);
  if (!s.docs.includes(doc.id)) s.docs.push(doc.id);
  bl.kind = kind; bl.state = "issued"; bl.doc = doc.id;
  s.refs.bl = bl.number; s.refs.vessel = bl.vessel || undefined; s.refs.voyage = bl.voyage || undefined; s.refs.container = containers;
  loadedAt(st, s, bl.pol.trim() ? { en: bl.pol.trim() } : undefined, bl.polCode);
  { const was = s.eta; billDates(s, bl); paymentDates(st, s); agenciesOnArrival(st, s, was); }
  // an eBL travels on the register: no originals on paper
  s.originals = undefined;
  // the delivery order is issued at the port of discharge: a forwarder in Russia issues it for its house bill; a
  // forwarder abroad, like the line, through the agent it names there (the demo has its own)
  const ownOrder = bl.house && isHome(st.orgs[a.org]?.country);
  const lineAgent = agent ? named(st, agent, "carrier", s.mode) : fabricating() && !ownOrder ? AGENT : undefined;
  // the agent the bill names takes the delivery order over from the line asked for it until then (as on an upload)
  const toAgent = ownOrder ? a.org : lineAgent;
  if (toAgent && agentToName(s) && toAgent !== s.agent) moveAgent(st, s, toAgent, s.importer, a.org);
  addEvent(s, t, renderBi(msg("history.issueBl.1", { number: { code: `${bl.number}` }, holder: { org: holder } }), { st }), nameOf(st, a));
  goneAhead(st, s, a, "bl:issue", open, type);
  recheck(st, s);
  applyCredit(st, s);
  closeRequest(st, s, a.org);
  // the bill goes to the importer first, and to its shipper, who checked the draft
  // (the holder reads it as its own)
  // (the eBL by its name, never a bill of lading as well: D474)
  // (its line gives its number and who holds it, never "eBL" again under the title that names it: manual run 10, M142)
  const issued = fileTitle(s, renderBi(msg("wentAhead.issued", { type: { docType: "EBL", short: true } }), { st, s })), how = (p: string) => (p === holder ? msg("notice.eblIssued.heldYou", { number: { code: `${bl.number}` } }) : msg("notice.eblIssued.held", { number: { code: `${bl.number}` }, holder: { org: holder } }));
  tellImporterOf(st, s, a, issued, how(s.importer), "bill_of_lading", "bl.issue");
  if (bl.shipper !== a.org && bl.shipper !== s.importer) notify(st, wsOf(st, bl.shipper), bl.shipper, issued, how(bl.shipper), fileHref(wsOf(st, bl.shipper), s.id), { mail: "bill_of_lading", act: "bl.issue" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.issueBl.1", { type: { docType: type }, number: { code: `${bl.number}` }, id: { code: `${s.id}` } })));
}

/**
 * The holder passes the eBL's title on, to whoever may take it next (parties.ts titleNext: the bill's form and how the
 * goods are paid for), or a bank returns it to whoever presented it. A bank does so under its own reference: honouring,
 * releasing or refusing is its decision, in its own system; Sila records it. Both companies must be verified on Sila
 * and have accepted its eBL terms (dealing electronically by the parties' agreement: ГК РФ ст. 160 п. 2, ст. 434 п. 2).
 */
export function transferEbl(st: State, a: Actor, shipId: string, docId: string, to: string, ref = "", note = "", acceptTerms = false, maturity?: string) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  need(doc.shipment === s.id, "not_on_file", "This eBL isn't on this file", "Этого электронного коносамента нет в досье");
  need(holdsEbl(doc, a), "not_holder", "Only the eBL's holder passes it on", "Передать электронный коносамент может только его держатель");
  need(doc.ebl.state === "active", "ebl_not_active", "The eBL isn't active: it was surrendered, switched to paper, or is on another platform", "Электронный коносамент не активен: он сдан, переведен на бумагу или находится на другой платформе");
  need(canTransferEbl(st, a, doc.ebl), "not_holder", "Only the eBL's holder passes it on", "Передать электронный коносамент может только его держатель");
  // asked to be amended, it is with its issuer until reissued: it doesn't move meanwhile (DCSA, surrender for amendment)
  need(!(s.bl?.amend && s.bl.doc === doc.id), "amendment_open", "An amendment is asked: the eBL passes on once its issuer has reissued it", "Запрошено изменение: электронный коносамент передается после его перевыпуска эмитентом");
  const step = titleNextNow(st, s, doc.ebl, doc.consignee).find((x) => x.to === to);
  // (the importer, from the bank the documents went to, only as it releases them: refused, they are returned)
  need(step || !(to === s.importer && a.org === s.bank), "not_released", `Endorsing it to ${orgName(st, s.importer).en} releases the documents: not while you hold them refused; return them, or honour them first`, `Индоссамент на ${ruOf(orgName(st, s.importer))} означает выдачу документов — это невозможно, пока вы держите их как отказанные; верните их или сначала оплатите`);
  need(step, "not_next", "That company can't take this eBL now: title follows the bill's form and how the goods are paid for", "Эта компания сейчас не может принять электронный коносамент: право следует форме коносамента и порядку оплаты товаров");
  need(eblReady(st, a.org) && eblReady(st, to), "not_verified", "An eBL passes only between companies Sila has verified", "Электронный коносамент передается только между компаниями, проверенными Sila");
  // the holder's signature accepts Sila's eBL Rulebook for its company, once a version (eBL Rulebook, 2.2)
  if (acceptTerms) acceptRulebook(st.orgs[a.org], a.person, now());
  need(rulebookAccepted(st.orgs[a.org]), "no_terms", "Accept Sila's eBL Rulebook first: your signature accepts it", "Сначала примите Правила электронного коносамента Sila: ваша подпись означает их принятие");
  need(step.kind !== "return" || note.trim(), "no_reason", "Say why the documents are refused", "Укажите причину отказа в документах");
  const t = now();
  // against acceptance, the bank endorsing it to the importer records the draft accepted, with its maturity
  const accepting = to === s.importer && st.orgs[a.org]?.kind === "bank" && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === a.org && nextActs(s, x, st.bankSets).includes("accepted"));
  const off = accepting ? acceptedMaturity(st, s, a, t, maturity) : {};
  // (a bill to the order of a named party goes to that party by hand, unendorsed; it is endorsed from there on)
  const hand = step.kind !== "return" && byHand(doc.ebl, doc.consignee);
  doc.ebl.steps.push({ at: t, kind: step.kind === "return" ? "returned" : "endorsed", by: a.org, to, person: a.person, ...(ref.trim() ? { ref: ref.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) });
  doc.ebl.holder = to;
  // the eBL back with the bank the goods are consigned to (presented again after it returned it with the documents
  // refused): the bank holds the goods again, its giving them up with the return undone
  if (s.bankHold?.bank === to && s.bankHold.released?.to) s.bankHold.released = undefined;
  // an eBL travels on the register, not by courier: the bank a set went to holds its bill once the eBL reaches it, and
  // examines or presents the set from then (UCP 600 Art. 14(b), URC 522 Art. 6)
  // (the certificates an agency takes only on paper still go by courier: the set counts as received once they are in too)
  if (step.kind !== "return" && st.orgs[to]?.kind === "bank")
    for (const set of (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === to && awaitingOriginals(x)))
      if (!certsToBank(st, s, set.docs).length || set.paperIn) set.received = { at: t, by: a.person, ...(set.paperIn?.ref ? { ref: set.paperIn.ref } : {}) };
  // the bank the goods are consigned to, endorsing the eBL to the importer, releases them
  // against acceptance, a bank hands the documents over on the importer's acceptance of the draft presented to it with
  // them (URC 522, Art. 7(c))
  need(!(to === s.importer && st.orgs[a.org]?.kind === "bank" && s.payment === "cad" && s.collection === "da") || (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === a.org && !!x.presentedAt),
    "no_set", "Against acceptance, the documents go to the importer from a set presented to you, on its acceptance", "Против акцепта документы передаются импортеру из представленного вам комплекта — после его акцепта");
  if (to === s.importer) {
    bankReleased(st, s, a, ref.trim() || doc.number);
    // a bank endorsing the eBL to the importer releases the documents presented to it: one act, its one reference;
    // against acceptance, the importer accepted the draft (its maturity given), and the bank's part runs to maturity;
    // under a collection it ends once the proceeds are remitted (URC 522, Art. 16), as on a paper bill
    if (a.org === s.bank && s.payment === "lc") s.bankSettled = t;
    if (st.orgs[a.org]?.kind === "bank") for (const set of (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === a.org && nextActs(s, x, st.bankSets).some((k) => k === "released" || k === "accepted"))) {
      const kind = nextActs(s, set, st.bankSets).includes("accepted") ? "accepted" as const : "released" as const;
      set.acts = [...(set.acts ?? []), { kind, ref: ref.trim() || doc.number, at: t, by: a.person, ...(kind === "accepted" ? { maturity, ...off } : {}) }];
      addEvent(s, t, kind === "accepted"
        ? renderBi(msg("history.transferEbl.3", { actor: { org: a.org }, maturity: { date: maturity! }, id: { code: `${set.id}` }, importer: { org: s.importer }, number: { code: `${ref.trim() || doc.number}` } }), { st })
        : renderBi(msg("history.transferEbl.1", { org: { org: a.org }, id: { code: `${set.id}` }, importer: { org: s.importer }, number: { code: `${ref.trim() || doc.number}` } }), { st }), orgName(st, a.org), "banks");
    }
    if (a.org === s.bank) tellBrokerIfReady(st, s, a.org);
  }
  // a bank returning the eBL to whoever passed it returns the documents presented with it: one act, its one reference,
  // as recording the return returns the eBL with them (URC 522 Art. 26; UCP 600 Art. 16(c)(iii)(b))
  if (step.kind === "return" && st.orgs[a.org]?.kind === "bank") for (const set of (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === a.org && nextActs(s, x, st.bankSets).includes("returned"))) {
    set.acts = [...(set.acts ?? []), { kind: "returned", ref: ref.trim() || doc.number, at: t, by: a.person, ...(note.trim() ? { note: note.trim() } : {}), ...(protestOnReturn(s, set) ? { protested: true as const } : {}) }];
    addEvent(s, t, renderBi(msg("history.transferEbl.2", { org: { org: a.org }, id: { code: `${set.id}` }, to: { org: to }, number: { code: `${ref.trim() || doc.number}` } }), { st }), orgName(st, a.org), "banks");
    bankReleased(st, s, a, ref.trim() || doc.number, to);
  }
  const from = orgName(st, a.org), toName = orgName(st, to);
  const said = step.kind === "return"
    ? fragment(msg("act.transferEbl.1", { from: { text: from }, toName: { text: toName }, trim: { code: ref.trim() ? `${ref.trim()}` : "" }, trim2: { code: `${note.trim()}` } }))
    // a straight bill passes by hand, unendorsed
    : doc.ebl.form === "straight" ? renderBi(msg("act.transferEbl.2", { from: { text: from }, toName: { text: toName }, trim: { code: ref.trim() ? `${ref.trim()}` : "" } }))
    : hand ? fragment(msg("act.transferEbl.3", { from: { text: from }, toName: { text: toName }, trim: { code: ref.trim() ? `${ref.trim()}` : "" } }))
    : fragment(msg("act.transferEbl.4", { from: { text: from }, toName: { text: toName }, trim: { code: ref.trim() ? `${ref.trim()}` : "" } }));
  addEvent(s, t, said, nameOf(st, a), st.orgs[a.org]?.kind === "bank" || st.orgs[to]?.kind === "bank" ? "banks" : undefined);
  const give = step.kind !== "return" && to === s.importer && a.org === s.exporter;
  // (through the banks: the seller to a bank, the seller's bank to the importer's, the importer's bank to the importer;
  // told by the act table, act-words.ts ebl.pass, ebl.forward, ebl.release)
  const banked = step.kind === "return" || give ? undefined : a.org === s.exporter && (to === s.bank || to === s.sellerBank) ? "ebl.pass"
    : a.org === s.sellerBank && to === s.bank ? "ebl.forward" : a.org === s.bank && to === s.importer ? "ebl.release" : undefined;
  const act = give ? "ebl.give" : banked;
  notify(st, wsOf(st, to), to, step.kind === "return" ? fileTitle(s, b(`eBL returned to you`, "Электронный коносамент возвращен вам")) : msg("notice.eblHeld.1", { file: { code: s.id } }), msg("notice.transferEbl.1", { number: { code: `${doc.number}` }, from: { text: from } }), fileHref(wsOf(st, to), s.id), { mail: "ebl", ...(act ? { act } : {}) });
  // the others on the file see where title is in Sila; only the new holder is e-mailed (above): it has to act. Title
  // passing through the banks is the sale's: outside it, only title reaching the importer is news (the broker collects
  // the delivery order on it)
  // (a straight bill names its consignee and isn't to order: it passes unendorsed, transferred)
  const straight = doc.ebl.form === "straight";
  const moved = step.kind === "return" ? b("returned", "возвращен") : eblMoved({ form: doc.ebl.form, steps: doc.ebl.steps.slice(0, -1) }, doc.consignee);
  const viaBanks = st.orgs[a.org]?.kind === "bank" || st.orgs[to]?.kind === "bank";
  // (the new holder has its own notice, above)
  if (viaBanks && to !== s.importer) tellParties(st, s, [a.org, to, ...partiesOf(s).filter((p) => p !== s.importer && p !== s.exporter)],
    msg("notice.transferEbl.2", { moved: { text: moved }, file: { code: s.id } }), msg("notice.transferEbl.3", { toName: { text: toName } }), undefined, false, act);
  else tellParties(st, s, [a.org, to], msg("notice.transferEbl.2", { moved: { text: moved }, file: { code: s.id } }), msg("notice.transferEbl.3", { toName: { text: toName } }), undefined, false, act);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.transferEbl.moved", { how: { key: step.kind === "return" ? "return" : straight ? "transfer" : hand ? "hand" : "endorse" }, id: { code: s.id }, to: { text: toName } })));
}

/** The supplier, holding the eBL, passes title to the next party on the file's path (the buyer, or its bank on a file paid through the banks). */
export function endorseEbl(st: State, a: Actor, shipId: string, docId: string, acceptTerms = false) {
  const s = ship(st, shipId);
  const doc = st.docs[docId];
  need(doc?.ebl, "no_ebl", "There is no such eBL", "Такого электронного коносамента нет");
  const next = titleNextNow(st, s, doc.ebl, doc.consignee).find((x) => x.kind === "endorse");
  transferEbl(st, a, shipId, docId, next?.to ?? s.importer, "", "", acceptTerms);
}

/**
 * The seller names its own bank on a file paid through the banks: the bank its credit nominates to present the
 * documents (UCP 600, Art. 6, 12), or its remitting bank for a collection (URC 522, Art. 3). Only a bank verified on
 * Sila takes part in an eBL's title.
 */
export function nameSellerBank(st: State, a: Actor, shipId: string, pick: string | NewParty) {
  const s = ship(st, shipId);
  need(canNameSellerBank(st, s, a), "not_seller", "Only the seller names its bank, on a file paid through the banks", "Свой банк указывает только продавец — в досье с расчетами через банки");
  need(typeof pick !== "string" || (st.orgs[pick]?.kind === "bank" && !st.orgs[pick].removed), "not_a_bank", "Pick a bank on Sila, or name yours by its trade finance e-mail", "Выберите банк в Sila или укажите свой — по адресу электронной почты его подразделения торгового финансирования");
  need(typeof pick === "string" || (!!pick.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pick.email.trim()) && !!pick.country), "no_bank", "Give the bank's name, country and trade finance e-mail", "Укажите название банка, страну и адрес электронной почты его подразделения торгового финансирования");
  // a bank not on Sila yet works from the link the seller sends it, and takes an eBL once Sila's team has opened its account
  const bank = named(st, pick, "bank");
  need(bank !== s.bank, "same_bank", "That is the buyer's bank on this file", "Это банк покупателя в этом досье");
  if (s.sellerBank === bank) return;
  // once its bank took the eBL, the seller changes bank only after the bill came back to it
  const ebl = s.docs.map((id) => st.docs[id]?.ebl).find((e) => e?.state === "active");
  need(!ebl || ebl.holder === s.exporter || !ebl.steps.some((x) => x.kind === "endorsed" && x.to === s.sellerBank), "already_holding", "Your bank already took the eBL", "Ваш банк уже принял электронный коносамент");
  s.sellerBank = bank;
  // its link to the file, from the seller: where it sees the eBL come to it and passes it on
  spaceFor(st, s, a.org, bank);
  const role = s.payment === "lc" ? b("the bank the credit nominates", "банк, указанный в аккредитиве") : b("the remitting bank", "банк-ремитент");
  addEvent(s, now(), renderBi(msg("history.nameSellerBank.1", { actor: { org: a.org, role: true }, bank: { org: bank }, role: { text: role } }), { st, s }), nameOf(st, a), "banks");
  notify(st, "trade", bank, msg("notice.nameSellerBank.1", { org: { org: a.org }, role: { text: role }, file: { code: s.id } }), fileLine(s), `/trade/shipment/?id=${s.id}`, { mail: "bank" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.nameSellerBank.1", { bank: { org: bank }, id: { code: `${s.id}` } }), { st }));
}

/** The holder asks the issuer to amend the bill of lading (a wrong consignee, a changed port). */
export function askAmendment(st: State, a: Actor, shipId: string, text: string) {
  const s = ship(st, shipId);
  const doc = s.bl?.doc ? st.docs[s.bl.doc] : undefined;
  need(s.bl && doc, "not_issued", `The ${billOn(s).en} isn't issued yet`, `Документ «${ruOf(billOn(s))}» еще не выдан`);
  need(!s.bl.amend, "amendment_open", "An amendment is already asked and waits for the issuer", "Изменение уже запрошено и ждет эмитента");
  need(text.trim(), "no_text", "Say what to amend", "Укажите, что изменить");
  need(asksBillAmendment(st, s, a), "not_holder", "Only the bill's holder asks for an amendment", "Изменение коносамента запрашивает только его держатель");
  const { amend: _a, notes: _n, ...was } = s.bl;
  s.bl.amend = { at: now(), by: a.person, text: text.trim(), was: structuredClone(was) };
  s.bl.notes.push({ at: now(), by: a.person, text: text.trim() });
  s.bl.state = "draft";
  notify(st, "trade", s.bl.issuer, b(`Amendment asked on ${billOn(s).en} ${s.bl.number}`, `Запрошено изменение: ${ruOf(billOn(s))} ${s.bl.number}`), { en: text.trim() }, `/trade/shipment/?id=${s.id}`, { mail: "bill_of_lading" });
  // the issuer works from its link again
  const it = blItemOf(s);
  if (it) requestOf(st, s, s.bl.issuer, a.org, [it.key]);
  addEvent(s, now(), renderBi(msg("history.askAmendment.1", { trim: { code: `${text.trim()}` } })), nameOf(st, a));
}

/**
 * The amendment asked of the bill's issuer ends without a new version: the issuer declines it, with its reason, or the
 * holder that asked withdraws it, before the issuer reissues. The bill stands as issued (any draft change is dropped),
 * and an eBL passes on or is surrendered again (eBL Rulebook, 11.3).
 */
export function endBlAmendment(st: State, a: Actor, shipId: string, reason = "") {
  const s = ship(st, shipId);
  need(s.bl?.amend, "no_amendment", "No amendment is asked", "Изменение не запрошено");
  const issuer = a.org === s.bl.issuer;
  need(issuer || canWithdrawBlAmendment(st, s, a), "not_yours", "Only the bill's issuer declines an amendment, or its holder withdraws it", "Отклонить изменение может только эмитент коносамента, а отозвать — его держатель");
  const why = reason.trim().slice(0, 500);
  need(!issuer || why, "no_reason", "Say why you decline it", "Укажите причину отказа");
  const { text, was, by } = s.bl.amend;
  if (was) Object.assign(s.bl, was);
  s.bl.state = "issued";
  delete s.bl.amend;
  const t = now(), who = orgName(st, a.org);
  const asker = st.people[by]?.org;
  if (issuer) {
    addEvent(s, t, renderBi(msg("history.endBlAmendment.1", { who: { text: who }, text: { code: `${text}` }, why: { code: `${why}` } })), nameOf(st, a));
    if (asker) notify(st, wsOf(st, asker), asker, msg("notice.endBlAmendment.1", { number: { code: `${s.bl.number}` } }), msg("notice.endBlAmendment.2", { why: { code: `${why}` } }), fileHref(wsOf(st, asker), s.id), { mail: "decision" });
  } else {
    addEvent(s, t, renderBi(msg("history.endBlAmendment.2", { who: { text: who }, text: { code: `${text}` } })), nameOf(st, a));
    notify(st, wsOf(st, s.bl.issuer), s.bl.issuer, msg("notice.endBlAmendment.3", { number: { code: `${s.bl.number}` } }), msg("notice.endBlAmendment.4", { who: { text: who } }), fileHref(wsOf(st, s.bl.issuer), s.id), { mail: "update" });
  }
  audit(st, a, wsOf(st, a.org), issuer ? renderBi(msg("audit.endBlAmendment.1", { id: { code: `${s.id}` } })) : renderBi(msg("audit.endBlAmendment.2", { id: { code: `${s.id}` } })));
}

/**
 * The file's classification over the lines its supplier's invoice lists. An invoice line under the same heading (six
 * digits) as a line of the file is that line, however many lines stand under it. The rest are the file's remaining lines in their order when as many are
 * left: the same goods coded differently, which keep the file's code (the declared check shows the difference). An
 * invoice listing goods beyond the file's keeps its own codes for them.
 */
function underFileCodes(file: Line[], lines: Line[]): Line[] {
  const six = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);
  // (any number of invoice lines can stand under one line of the file: four models of socket, one code. A file code
  // was taken by the first line under it, and the next three were given the file's other codes as if misprinted; the
  // real shipments' run)
  const same = lines.map((l) => !!l.hs && file.some((f) => !!f.hs && six(f.hs) === six(l.hs)));
  const left = file.map((l) => l.hs).filter((f) => !!f && !lines.some((l) => !!l.hs && six(l.hs) === six(f)));
  const odd = lines.map((_, i) => i).filter((i) => !same[i]);
  return lines.map((l, i) => (same[i] || !l.hs || left.length !== odd.length ? l : { ...l, hs: left[odd.indexOf(i)] }));
}

/** Any document from the library, added to a file outside the checklist (research/08 §2.1). */
/**
 * Each line is the file's goods line at its place: one the document gives no code for, or the same six-digit code, keeps
 * the file's code from the ТН ВЭД (a supplier's paper seldom prints the ТН ВЭД's 10 digits, and the form doesn't ask it
 * again); a different code stays, and the checks show it. A further invoice's documents (another supplier's packing list
 * or certificate: addInvoice) list that invoice's goods, which follow the earlier invoices' lines on the file: placed
 * there once that invoice is in.
 */
function keepFileCodes(st: State, s: Shipment, doc: ReturnType<typeof readDocument>, entered?: Entered, part = 1) {
  if (!entered?.lines?.length || !doc.lines) return;
  const codes = codesAt(st, s, doc.type, part);
  if (part > 1 && !codes.length && doc.type !== "INV") return;
  // (a line with no goods line of the file at its place, coded under the heading of one the file has: that line's code,
  // where the file codes the heading one way only: a further invoice of the same goods. A supplier's code that isn't one
  // of Russia's lines, shorter or its own country's twelve digits, classifies nothing: the file's code under its heading,
  // never the supplier's on the file's goods; run E, 9403.20.90.00.00 printed by a Chinese supplier for a second kind of
  // shelving, D349. One rule with the form's, engine.ts fileCodeAt)
  const fileCodes = s.lines.map((x) => x.hs);
  doc.lines = doc.lines.map((l, i) => {
    const f = fileCodeAt(fileCodes, codes, i, l.hs);
    return f && (!l.hs || l.hs.slice(0, 6) === f.slice(0, 6)) ? { ...l, hs: f } : l;
  });
}
/**
 * With several suppliers, a certificate the goods call for is sent by the supplier whose goods call for it (the owner, 6
 * November: each exporter obtains its own, for its own goods): the first supplier's own stays its own, one only another
 * supplier's goods call for goes to that supplier, and each further supplier whose goods call for it too sends its own,
 * under its invoice's number, read with the first's as the certificates of origin are (engine.ts PARTED). The importer can
 * still name another sender (chooseSender). Returns what changed: taken off the first's request, the caller asks for it.
 */
function goodsSender(st: State, s: Shipment, items: ChecklistItem[]): ChecklistItem[] {
  const by = goodsBySupplier(st, s);
  if (!by || by.size < 2) return [];
  const partOf = (org: string) => s.checklist.filter((i) => i.type === "INV" && i.owner === org && !i.question && !!i.part).sort((x, y) => x.part! - y.part!)[0]?.part;
  const changed: ChecklistItem[] = [];
  for (const it of items) {
    if (it.owner !== s.exporter || !senderChoosable(s, it)) continue;
    const r = rulesAt(st).find((x) => x.id === it.rule);
    const hit = r ? [...by].filter(([, ls]) => goodsCallFor(r, s, ls)).map(([o]) => o) : [];
    if (!hit.length) continue;
    if (!hit.includes(it.owner)) {
      for (const q of st.requests) if (q.shipment === s.id && q.to === it.owner) q.keys = q.keys.filter((k) => k !== it.key);
      it.owner = hit[0];
      changed.push(it);
    }
    for (const o of hit.filter((x) => x !== it.owner)) {
      const n = partOf(o);
      if (!n || s.checklist.some((i) => i.type === it.type && i.owner === o && i.part === n)) continue;
      const own: ChecklistItem = { key: `${it.key}-${n}`, type: it.type, label: partLabel(s, it.label, n, o), owner: o, due: it.due,
        ...(it.dueAt ? { dueAt: it.dueAt } : {}), state: "to_submit", ...(it.rule ? { rule: it.rule } : {}), ...(it.layer ? { layer: it.layer } : {}),
        addedBy: it.addedBy, part: n, ...(it.agencies ? { agencies: it.agencies } : {}) };
      s.checklist.push(own);
      changed.push(own);
    }
  }
  return changed;
}
/**
 * The goods a file of several invoices declares while some aren't in: each invoice's lines in its order, and for one not
 * in yet, the importer's lines standing in for its supplier's goods (Line.part; the first supplier's carry none).
 */
function goodsByInvoice(st: State, s: Shipment, est: Line[]): Line[] | undefined {
  const invs = s.checklist.filter((i) => i.type === "INV" && !i.question).sort((x, y) => (x.part ?? 1) - (y.part ?? 1));
  if (invs.length < 2 || invs.every((i) => !!i.doc)) return undefined;
  const ds = partDocs(st, s, "INV"), first = invs.find((i) => !i.part);
  const docFor = (i: ChecklistItem) => (!i.part ? (first?.doc ? ds[0] : undefined) : i.doc ? st.docs[i.doc] : undefined);
  // (invoices in more than one currency: each line keeps its own invoice's, as docOf joins them)
  const many = new Set(ds.map((d) => d.currency?.trim().toUpperCase()).filter(Boolean)).size > 1;
  return invs.flatMap((i) => {
    const d = docFor(i);
    return d ? (d.lines ?? []).map((l) => (many && d.currency ? { ...l, currency: d.currency.trim().toUpperCase() } : l)) : est.filter((l) => (l.part ?? 1) === (i.part ?? 1));
  });
}
/**
 * What the document's own form asks it to state (entry-rules.ts entryProblem: its number, its goods lines with their
 * description and code, quantity, value and currency, packages and weights, the consignee a transport document names, the
 * seller's bank where money moves on it). The form won't sign without it, and the server holds every document to the same
 * rule however it is sent, so nothing incomplete is signed through another way in (D591).
 */
function formStated(type: DocType, e: Entered | undefined, codes: string[] = [], seller = false, payment?: Payment) {
  if (fabricating()) return;
  if (e) enteredSound(e);
  // (in both languages: a refusal reaches a Russian screen in Russian, never as «Не выполнено:» and nothing; manual run 04)
  const en = entryProblem(type, e ?? {}, (en) => en, codes, seller, payment);
  need(!en, "incomplete", en ?? "", entryProblem(type, e ?? {}, (en, ru) => ru ?? en, codes, seller, payment) ?? undefined);
}
/**
 * What the law requires a document to state on these goods (agency.ts lawRequires): the sender's form marks the same
 * fields and won't sign without them, and a document sent any other way (the API) is held to them too.
 */
function lawStated(st: State, s: Shipment, type: DocType, e?: Entered) {
  if (fabricating()) return;
  const has = (key: string) => {
    const v = key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), e);
    return v !== undefined && v !== null && String(v).trim() !== "";
  };
  const missing = lawRequires(st, s, type, { lines: e?.lines }).filter((r) => !has(r.key));
  if (!missing.length) return;
  const field = (k: string): Bi => k.endsWith(".year") ? b("year of manufacture", "год выпуска") : k.endsWith(".batch") ? b("batch", "партия") : k.endsWith(".produced") ? b("production date", "дата производства") : k.endsWith(".expires") ? b("expiry date", "срок годности") : k === "verifyRef" ? b("reference to verify it with its issuer", "номер для проверки у выдавшего органа") : b(k);
  const lines = [...new Set(missing.map((r) => r.key.match(/^lines\.(\d+)\./)?.[1]).filter((x): x is string => !!x))].map((i) => Number(i) + 1);
  const what = [...new Map(missing.map((r) => [field(r.key).en, field(r.key)])).values()];
  const why = [...new Map(missing.map((r) => [r.why.en, r.why])).values()];
  const list = (xs: string[]) => listIn(xs, "en");
  need(false, "law_requires",
    `Missing: the ${list(what.map((x) => x.en))}${lines.length ? ` of line ${listIn(lines, "en", { and: false })}` : ""}. ${why.map((x) => x.en).join(". ")}`, `Не хватает: ${listIn(what.map((x) => x.ru ?? x.en), "ru")}${lines.length ? ` в строке ${listIn(lines, "ru", { and: false })}` : ""}. ${why.map((x) => x.ru ?? x.en).join(". ")}`);
}

export function addDocument(st: State, a: Actor, shipId: string, type: DocType, file?: DocFile, entered?: Entered, replaces?: string, via: "member" | "link" = "member") {
  const s = ship(st, shipId);
  // past the declaration only the banks' side adds to the file, for the credit or collection it still runs
  if (!onBanksSide(s, a.org)) stillOpen(s);
  need(isParty(s, a.org), "not_on_file", "Only the parties on the file add documents to it", "Добавлять документы в досье могут только его участники");
  need(fabricating() || entered?.number?.trim(), "no_number", "Give the document's own number, as it is printed on it", "Укажите собственный номер документа, как он напечатан на нем");
  formStated(type, entered, s.lines.map((l) => l.hs), a.org === s.exporter, s.payment);
  lawStated(st, s, type, entered);
  // a new version of a document the company added itself (a corrected insurance certificate, say): it replaces the
  // latest one, and goes to whoever had it
  const old = replaces ? st.docs[replaces] : undefined;
  need(!replaces || (!!old && canReplace(st, s, a, old) && old.type === type), "not_replaceable",
    "Only a document your company added to this file, at its latest version, takes a new version", "Новую версию можно загрузить только для документа, который ваша компания добавила в досье, и только для последней версии");
  const t = now();
  // (how it came in, as the server says: from a link or from an account; manual run E1 again, a packing list added from
  // the supplier's link read "from a verified account")
  const doc = readDocument(s, type, a.org, a.person, t, { source: via, ...(type === "FINLETTER" && s.bank ? { issuer: s.bank } : {}) });
  applyEntered(doc, entered);
  keepFileCodes(st, s, doc, entered);
  if (file) { doc.fingerprint = file.sha256 ?? digest(`${file.name}|${file.size}|${doc.id}`); doc.file = file; }
  if (old) { doc.supersedes = old.id; doc.version = old.version + 1; }
  st.docs[doc.id] = doc;
  s.docs.push(doc.id);
  storedFrom(s, doc);
  addEvent(s, t, old ? renderBi(msg("history.addDocument.replaced", { type: { docType: type }, version: { code: String(doc.version) } }), { st, s })
    : renderBi(msg("history.addDocument.added", { type: { docType: type } }), { st, s }), nameOf(st, a));
  recheck(st, s); // an export declaration is checked against the invoice
  shareOwn(st, a, s, doc.id);
  tellImporterOf(st, s, a, old ? fileTitle(s, renderBi(msg("title.addDocument.1", { type: { docType: type } }), { st, s })) : fileTitle(s, renderBi(msg("title.addDocument.2", { type: { docType: type } }), { st, s })),
    msg("notice.addDocument.1", { org: { org: a.org } }), "received");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.addDocument.1", { type: { docType: type }, id: { code: `${s.id}` } }), { st, s }));
}

/**
 * The importer's contract on an earlier file with the same supplier stands for this file's contract row: sent as the
 * importer's own document again, as it was, with the file it was (QA RL-09).
 */
export function reuseContract(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.type === "CONTRACT" && !i.doc && !i.question && isOpen(i));
  need(canReuseContract(st, s, a, it), "not_now", "Only the importer fills an open contract row from its contract on an earlier file with the same supplier", "Строку договора заполняет только импортер — из своего договора по более раннему досье с тем же поставщиком");
  const from = earlierContract(st, s)!;
  const { number, date, currency, incoterm, total, validUntil, unk } = from;
  submitDocument(st, a, shipId, it!.key, from.file, "member", undefined, { number, date, currency, incoterm, total, validUntil, unk });
}

/**
 * A truck's document for one buyer's file, from another file of the same truck (QA RD-07): the transit declaration, the
 * TIR carnet, its certificate of approval and the truck's papers cover every consignment on it, so the importer's side
 * sends the one it holds as this file's, the same upload with the fields its sender confirmed (policy.ts tripDocFor).
 */
export function takeTripDoc(st: State, a: Actor, shipId: string, key: string) {
  const s = ship(st, shipId);
  const from = tripDocFor(st, s, a, s.checklist.find((i) => i.key === key));
  const not = renderBi(msg("trip.notNow"));
  need(from, "not_now", not.en, ruOf(not));
  submitDocument(st, a, shipId, key, from!.doc.file!, "member", undefined, fromPrevious({}, from!.doc));
}

/** The broker confirms the HS codes on the invoice against the tariff; the importer sees who confirmed them and when. */
export function confirmCodes(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(isFileBroker(s, a), "not_the_broker", "Only the file's broker confirms the codes", "Коды подтверждает только таможенный представитель досье");
  if (s.codes) return;
  s.codes = { by: a.person, at: now() };
  addEvent(s, now(), b("HS codes confirmed against the EAEU tariff", "Коды сверены с ТН ВЭД ЕАЭС"), nameOf(st, a));
  tellParties(st, s, a.org, msg("notice.confirmCodes.1", { file: { code: s.id } }), msg("notice.addDocument.1", { org: { org: a.org } }));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.confirmCodes.1", { id: { code: `${s.id}` } })));
}

/** Ask the party who owes items to submit them (inside Sila, or by request link if they are not a member). */
export function requestItems(st: State, a: Actor, shipId: string, to: string, keys: string[]) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(onImporterSide(s, a.org), "not_importer_side", "Only the importer or its broker asks for documents", "Документы запрашивает только импортер или его таможенный представитель");
  need(keys.length, "nothing_asked", "Pick the documents to ask for", "Выберите документы для запроса");
  need(remindable(st, s, to), "send_the_link", "Sila doesn't e-mail a bank that isn't on Sila: send it the link to the file yourself", "Sila не пишет банку, которого нет в Sila: отправьте ему ссылку на досье сами");
  // a party is asked only for what it owes on this file: no request, and no link, for anyone else
  need(to !== s.importer && keys.every((k) => s.checklist.some((i) => i.key === k && i.owner === to && isOpen(i))), "not_theirs",
    "Ask each party only for the documents it still owes on this file", "Запрашивайте у каждой стороны только документы, которые она еще должна по этому досье");
  // under a credit still to count, the supplier is asked for its proforma only (the rest once the credit is in); paid in
  // advance, for what comes before the order (the rest once it confirms the payment reached it)
  need(!keys.some((k) => heldForCredit(st, s, s.checklist.find((i) => i.key === k)!)), "wait_for_credit",
    "The supplier is asked for these once the letter of credit is in", "Их запрашивают у поставщика после поступления аккредитива");
  need(!keys.some((k) => heldForAdvance(s, s.checklist.find((i) => i.key === k)!)), "wait_for_payment",
    "These are asked for once the supplier confirms your payment reached it", "Их запрашивают после того, как поставщик подтвердит получение вашего платежа");
  need(!keys.some((k) => heldForProforma(s, s.checklist.find((i) => i.key === k)!)), "wait_for_proforma",
    "These are asked for once the supplier's proforma invoice is in", "Их запрашивают после поступления проформы-инвойса поставщика");
  // one request per party on the file: a reminder adds to it (and the e-mail carries the same link)
  requestOf(st, s, to, a.org, keys).reminded = now();
  const listed = keys.map((k) => s.checklist.find((i) => i.key === k)).filter((i): i is ChecklistItem => !!i);
  const names = itemsNamed(s, listed, "short");
  notify(st, wsOf(st, to), to, msg("notice.requestItems.1", { org: { org: a.org }, count: counted("document", keys.length, "of") }), msg("notice.requestItems.2", { file: { code: `${s.id}` }, names: { list: names.map((n, i) => (i ? { text: n, noun: true as const } : { text: n })), join: "bare" } }), fileHref(wsOf(st, to), s.id), { mail: "reminder" });
  addEvent(s, now(), renderBi(msg("history.requestItems.1", { to: { org: to } }), { st }), nameOf(st, a));
}

/**
 * An agency that planned its check for a day hears a new arrival date on its desk (no e-mail to agencies): the goods now
 * come after that day, or wait for it. The plan stays the agency's to change.
 */
function agenciesOnArrival(st: State, s: Shipment, was?: string) {
  const eta = s.eta;
  if (!eta || !was || homeDay(was) === homeDay(eta)) return;
  for (const [o, side] of Object.entries(s.agencies ?? {})) if (side.booked && !side.outcome) {
    const k = BOOKING[side.booked.kind], late = !datesInOrder(eta, side.booked.on), on = b(fmtDate(eta, "en"), fmtDate(eta, "ru")), then = b(fmtDate(side.booked.on, "en"), fmtDate(side.booked.on, "ru"));
    notify(st, wsOf(st, o), o, late ? msg("notice.agenciesOnArrival.1", { k: { text: k, noun: true } }) : msg("notice.agenciesOnArrival.2", { on: { text: on } }),
      late ? msg("notice.agenciesOnArrival.3", { on: { text: on }, k: { text: k, noun: true }, then: { text: then } })
        : msg("notice.agenciesOnArrival.4", { k: { text: k, noun: true }, then: { text: then } }), fileHref(wsOf(st, o), s.id));
  }
}

/**
 * New dates for the goods (the supplier confirmed the sailing, the carrier moved the arrival): every deadline that
 * hangs off them moves too, and everyone on the file hears about it.
 */
/** Whether `org` may move the file's arrival to `eta`: after filing only the importer's and the carrier's side, and never a supplier or a bank to a day
 *  that has come (ТК ЕАЭС ст. 88 п. 1). */
const mayMoveArrival = (st: State, s: Shipment, org: string, eta: string) =>
  movesArrival(s, org) && !(arrivalCome(eta, now(), s.post) && (org === s.exporter || st.orgs[org]?.kind === "bank"));
/** The dates the goods ship and arrive: set once known, or moved, until the goods are released (a declaration filed
 *  before arrival leaves the truck, flight or ship to come early or late). A date left out stays as it is. */
export function updateDates(st: State, a: Actor, shipId: string, setEtd?: string, setEta?: string) {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  need(isParty(s, a.org), "not_on_file", "Only the parties on the file move its dates", "Даты досье меняют только его участники");
  need(!isReleased(s), "released", "The goods are released: the dates stand as they were", "Товары выпущены: даты остаются прежними");
  const etd = setEtd ?? s.etd, eta = setEta ?? s.eta;
  // the arrival is the carrier's notice to customs: once the declaration is filed, the importer, its broker and the
  // carrier's side move it; and a supplier or a bank never says the goods have come (ТК ЕАЭС ст. 88 п. 1; QA WL-04, LB-15)
  const after = renderBi(msg("dates.afterFiling")), notYours = renderBi(msg("dates.arrivalNotYours"));
  need(eta === s.eta || movesArrival(s, a.org), "arrival_after_filing", after.en, ruOf(after));
  need(eta === s.eta || !eta || !arrivalCome(eta, now(), s.post) || !(a.org === s.exporter || st.orgs[a.org]?.kind === "bank"), "arrival_not_yours", notYours.en, ruOf(notYours));
  need(!!etd || !!eta, "no_dates", "Give the date the goods ship or arrive", "Укажите дату отправки или прибытия товаров");
  need(datesInOrder(etd, eta), "dates_order", "The goods arrive after they leave: the arrival date is after the departure", "Товары прибывают после отправки: дата прибытия должна быть позже даты отправки");
  if (s.etd === etd && s.eta === eta) return;
  const was = { etd: s.etd, eta: s.eta };
  s.etd = etd; s.eta = eta;
  for (const it of s.checklist) if (it.addedBy === "rules") it.dueAt = ruleDueAt(it, s);
  // the credit's documents are due by its last day to present, which counts from the ship date
  applyCredit(st, s);
  // each date moved: a day that has come reads in the past ("arrived 10 Nov", never "arrives 10 Nov" on the day the goods
  // came in; run K, 10 November), and a moved date says what it was ("arrived 15 Nov, not 5 Dec"; manual run 4, M56)
  const moved = (which: "ship" | "arrive", to: string | undefined, from: string | undefined): Ref[] => (to && from !== to
    ? [{ msg: msg("dates.moved", { which: { key: which }, tense: { key: arrivalCome(to, now()) ? "past" : "future" }, to: { date: to, year: false }, from: { date: from, year: false } }) }] : []);
  const changes = { list: [...moved("ship", etd, was.etd), ...moved("arrive", eta, was.eta)], join: "bare" as const };
  addEvent(s, now(), renderBi(msg("dates.history", { first: { key: was.etd || was.eta ? "no" : "yes" }, changes }), { st, s }), nameOf(st, a));
  // (the parties hear who moved them, as the file's history says: "By Formosa Pacific Container Line: arrived 15 Nov, not 5 Dec")
  tellParties(st, s, a.org, msg("dates.new.title", { file: { code: s.id } }), msg("dates.new.body", { by: { org: a.org }, changes }), "update");
  agenciesOnArrival(st, s, was.eta);
  // a declaration filed before the goods arrive: an arrival moved past its 30 days is told to the broker and the importer
  // once, as the release refusal it brings (ст. 114 п. 6); a warning, never a step
  const lapse = preliminaryLapse(s), no = s.declaration.tempNo;
  if (lapse?.late && lapse.registered && no && !preliminaryLapse({ ...s, eta: was.eta })?.late)
    for (const p of [s.broker, s.importer].filter((x, i, xs): x is string => !!x && !!st.orgs[x] && xs.indexOf(x) === i && x !== a.org))
      notify(st, wsOf(st, p), p, msg("procedure.lapse.title", { file: { code: s.id } }), msg("procedure.lapse", { no: { code: no }, on: { date: lapse.from }, last: { date: lapse.last }, eta: { date: eta! } }), fileHref(wsOf(st, p), s.id), { mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("dates.audit", { file: { code: s.id } })));
}

/** A party who hasn't sent anything yet can still be swapped. */
export const untouched = (s: Shipment, org?: string) => !!org && !s.checklist.some((i) => i.owner === org && !!i.doc);

/** The importer, or the broker who opened the file, changes it until the declaration is approved. */
function needAmend(st: State, s: Shipment, a: Actor) {
  stillOpen(s);
  need(amends(st, s, a), "not_importer", "Only the importer, or the broker who opened the file, changes it", "Изменить досье может только импортер или таможенный представитель, открывший его");
  need(s.declaration.state === "not_ready" || s.declaration.state === "draft", "declared", "The declaration is approved: the file stays as declared", "Декларация утверждена: досье зафиксировано в задекларированном виде");
}

/**
 * The supplier answers the order on its file: it takes it on, or declines it with its reason. The importer and its
 * broker hear it either way. Declined, the supplier's requests on the file close, and the importer names another
 * supplier or cancels the file (correctDetails, cancelShipment).
 */
export function answerOrder(st: State, a: Actor, shipId: string, accept: boolean, reason = "") {
  const s = ship(st, shipId);
  stillOpen(s);
  need(a.org === s.exporter, "not_supplier", "Only the file's supplier answers its order", "Ответить на заказ может только поставщик по досье");
  if (accept) {
    need(!dealBehind(s), "shipped", "The goods have shipped: the order stands", "Товары отгружены: заказ остается в силе");
    need(canAcceptOrder(s, a), "answered", "You have answered this order already", "Вы уже ответили на этот заказ");
  }
  else {
    need(canDeclineOrder(s, a), "documents_sent", "You have sent documents on this order: write to the importer instead", "Вы уже направили документы по этому заказу: вместо этого напишите импортеру");
    need(reason.trim(), "no_reason", "Say why you decline the order", "Укажите причину отказа от заказа");
  }
  const t = now(), sup = orgName(st, a.org), why = reason.trim().slice(0, 500).replace(/[.\s]+$/, "");
  s.order = { org: a.org, answer: accept ? "accepted" : "declined", at: t, by: a.person, ...(accept ? {} : { reason: why }) };
  if (!accept) for (const r of st.requests) if (r.shipment === s.id && r.to === a.org && r.state === "open") r.state = "done";
  const title = accept ? fileTitle(s, renderBi(msg("title.answerOrder.1", { sup: { text: sup } }))) : fileTitle(s, renderBi(msg("title.answerOrder.2", { sup: { text: sup } })));
  const body = accept ? msg("plan.order.accepted")
    : fragment(msg("act.answerOrder.1", { why: { code: `${why}` } }));
  addEvent(s, t, accept ? renderBi(msg("title.answerOrder.1", { sup: { text: sup } })) : renderBi(msg("history.answerOrder.2", { sup: { text: sup }, why: { code: `${why}` } })), nameOf(st, a));
  for (const o of [s.importer, s.broker].filter((x): x is string => !!x && !!st.orgs[x]))
    // (declined: only the importer's side names another supplier or closes the file: the importer, or its broker running
    // the file for it; a broker beside an importer that runs its own waits for that)
    notify(st, wsOf(st, o), o, title, !accept && o !== importerSide(st, s) ? fragment(msg("act.answerOrder.2", { why: { code: `${why}` } })) : body, fileHref(wsOf(st, o), s.id), { ...(accept ? { act: "order.accept" } : {}), mail: accept ? "update" : "declined" });
  // declined: the forwarder and the agent already asked hold off until the importer names another supplier or cancels
  if (!accept) for (const o of [...new Set([s.forwarder, s.agent])].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))
    notify(st, wsOf(st, o), o, title, msg("notice.answerOrder.1", { importer: { org: s.importer } }), fileHref(wsOf(st, o), s.id), { mail: "decision" });
  audit(st, a, wsOf(st, a.org), accept ? renderBi(msg("audit.answerOrder.1", { id: { code: `${s.id}` } })) : renderBi(msg("audit.answerOrder.2", { id: { code: `${s.id}` } })));
}

/** A change to the order put to the supplier (correctDetails): it hears each term from what to what, to accept or decline. */
function putOrderChange(st: State, a: Actor, s: Shipment, put: { c: OrderTerms; lines: Bi[] }) {
  const t = now(), by = orgName(st, a.org), sup = orgName(st, s.exporter);
  s.order = { ...orderOf(s)!, change: { at: t, by: a.person, org: a.org, ...put } };
  // (the terms it changes, by name: each from what to what is in what the supplier reads)
  const what = { en: listIn(put.lines.map((x) => lowerFirst(x.en.split(": ")[0])), "en", { and: false }), ru: listIn(put.lines.map((x) => lowerFirstRu(ruOf(x).split(": ")[0])), "ru", { and: false }) };
  addEvent(s, t, renderBi(msg("history.putOrderChange.1", { sup: { text: sup }, what: { text: what } })), nameOf(st, a));
  notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.putOrderChange.1", { by: { text: by }, file: { code: s.id } }),
    // (what stands; what to do is the e-mail's request, and the screen's step: said once)
    b("The order stands as you accepted it until you answer.", "Пока вы не ответите, заказ остается в принятом вами виде."),
    fileHref(wsOf(st, s.exporter), s.id), { mail: "order_change", lines: put.lines });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.putOrderChange.1", { id: { code: `${s.id}` }, sup: { text: sup } })));
}

/**
 * The supplier answers a change to the order it accepted. Accepted, the change is made as the importer's side made it
 * (correctDetails), and everyone on the file hears of it as of any correction; declined, with its reason, the order
 * stands as accepted. The importer, and the broker who opened the file where it made the change, hear the answer.
 */
export function answerOrderChange(st: State, a: Actor, shipId: string, accept: boolean, reason = "") {
  const s = ship(st, shipId);
  stillOpen(s);
  need(a.org === s.exporter, "not_supplier", "Only the file's supplier answers its order", "Ответить на заказ может только поставщик по досье");
  need(canAnswerOrderChange(s, a), "no_change", "No change to the order is waiting for your answer", "Нет изменений заказа, ожидающих вашего ответа");
  const ch = orderOf(s)?.change;
  need(accept || reason.trim(), "no_reason", "Say why you decline the change", "Укажите причину отказа от изменения");
  const t = now(), sup = orgName(st, a.org), why = reason.trim().slice(0, 500).replace(/[.\s]+$/, "");
  // (the answer first in the file's history, then what the accepted change made: the details corrected, a document
  // the new terms ask)
  addEvent(s, t, accept ? renderBi(msg("history.answerOrderChange.1", { sup: { text: sup } })) : renderBi(msg("history.answerOrderChange.2", { sup: { text: sup }, why: { code: `${why}` } })), nameOf(st, a));
  // (made as the party that made it: its right to change the file is checked again)
  if (accept) correctDetails(st, { org: ch!.org, person: ch!.by }, s.id, { ...ch!.c }, "agreed");
  delete s.order!.change;
  const title = accept ? fileTitle(s, renderBi(msg("history.answerOrderChange.1", { sup: { text: sup } }))) : fileTitle(s, renderBi(msg("title.answerOrderChange.2", { sup: { text: sup } })));
  const body = accept ? b("The file follows the new terms.", "Досье переходит на новые условия.") : fragment(msg("act.answerOrderChange.1", { why: { code: `${why}` } }));
  // (the broker hears of an accepted change as of any correction)
  for (const o of new Set([s.importer, ch!.org].filter((x) => !!st.orgs[x])))
    notify(st, wsOf(st, o), o, title, body, fileHref(wsOf(st, o), s.id), { mail: "decision", lines: ch!.lines });
  audit(st, a, wsOf(st, a.org), accept ? renderBi(msg("audit.answerOrderChange.1", { id: { code: `${s.id}` } })) : renderBi(msg("audit.answerOrderChange.2", { id: { code: `${s.id}` } })));
}

/** The importer's side withdraws a change to the order the supplier hasn't answered: the order stands as accepted. */
export function withdrawOrderChange(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  needAmend(st, s, a);
  need(canWithdrawOrderChange(st, s, a), "no_change", "No change to the order is waiting for the supplier", "Нет изменений заказа, ожидающих поставщика");
  const ch = orderOf(s)?.change;
  delete s.order!.change;
  const by = orgName(st, a.org);
  addEvent(s, now(), b("The change to the order was withdrawn", "Изменение заказа отозвано"), nameOf(st, a));
  notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.withdrawOrderChange.1", { by: { text: by }, file: { code: s.id } }),
    msg("notice.withdrawOrderChange.2"), fileHref(wsOf(st, s.exporter), s.id), { mail: "update", lines: ch!.lines });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.withdrawOrderChange.1", { id: { code: `${s.id}` } })));
}

/**
 * The forwarder, the shipping line or the agent at arrival turns down what it was asked for on a file, with its reason,
 * while it has sent nothing on it (a forwarder declines a booking, a line a bill for goods it doesn't carry, an agent a
 * delivery order for a line it doesn't act for). Its link stops asking, what it was to send goes back to whoever has it
 * without one, and whoever names the next one is told: the supplier for its line or its forwarder, the importer for the
 * forwarder it named, the importer and its broker for the agent.
 */
export function declineRequest(st: State, a: Actor, shipId: string, reason: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  const as = declinableAs(s, a.org);
  need(as, "not_asked", "Nothing asked of you on this file is left to decline, or you have sent documents on it: write to the importer instead", "В этом досье не осталось запросов к вам, от которых можно отказаться, или вы уже направили по нему документы: напишите импортеру");
  need(reason.trim(), "no_reason", "Say why you decline it", "Укажите причину отказа");
  const t = now(), who = orgName(st, a.org), why = reason.trim().slice(0, 500).replace(/[.\s]+$/, "");
  // whoever names the next one: the supplier books the carriage under its terms and names its line; the importer names
  // its own forwarder, and it or its broker asks the agent at arrival
  const namer = as === "line" ? s.exporter : as === "forwarder" ? carriageBooker(s) : s.importer;
  // its part on the file ends: what it was to send goes to whoever has it without one
  if (s.forwarder === a.org) s.forwarder = undefined;
  if (s.line === a.org) s.line = undefined;
  if (s.agent === a.org) s.agent = undefined;
  const moved: ChecklistItem[] = [];
  for (const i of s.checklist) if (i.owner === a.org && isOpen(i) && !i.doc) {
    const kind = st.rules.find((r) => r.id === i.rule)?.owner;
    // (the buyer's own forwarder: the transport document waits with the importer, who names the next one)
    i.owner = kind === "forwarder" && namer === s.importer ? s.importer : kind ? ownerOf(kind, s) : TRANSPORT_ITEMS.includes(i.type) ? s.exporter : s.importer;
    moved.push(i);
  }
  // (its link closes and, opened again, says it declined, opening nothing of the file: D247)
  for (const r of st.requests) if (r.shipment === s.id && r.to === a.org && r.state === "open") { r.state = "done"; r.declined = now(); delete r.opened; delete r.sent; }
  // the supplier asked again for what came back to it (not what waits for the credit or the payment)
  const back = moved.filter((i) => i.owner === s.exporter && !heldBack(st, s, i)).map((i) => i.key);
  if (back.length) askOwner(st, s, s.exporter, back, s.importer);
  (s.turnedDown ??= []).push({ org: a.org, as, at: t, by: a.person, reason: why });
  const what = as === "forwarder" ? b("the booking", "бронирование") : as === "line" ? b(`the ${billOn(s).en}`, `${ruOf(billOn(s))}`) : b("the delivery order", "деливери-ордер");
  const next = as === "forwarder" ? b("Name another forwarder.", "Назначьте другого экспедитора.") : as === "line" ? b("Name the line that carries the goods.", "Укажите линию, которая перевозит груз.")
    : renderBi(msg("lead.planOf.626", { agentOf: { text: lowerAgent(s.mode) } }));
  const title = fileTitle(s, renderBi(msg("title.declineRequest.1", { who: { text: b(who.en, ruOf(who)) }, what: { text: what } })));
  addEvent(s, t, renderBi(msg("history.declineRequest.1", { who: { text: b(who.en, ruOf(who)) }, what: { text: what }, why: { code: why } })), nameOf(st, a));
  for (const o of [...new Set([namer, s.importer, s.broker])].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))
    notify(st, wsOf(st, o), o, title, o === namer || (as === "agent" && o === s.broker) ? msg("notice.declineRequest.1", { why: { code: `${why}` }, next: { text: next } })
      : msg("notice.declineRequest.2", { why: { code: `${why}` }, namer: { org: namer, role: true } }), fileHref(wsOf(st, o), s.id), { mail: "declined" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.declineRequest.1", { what: { text: what }, id: { code: `${s.id}` } })));
}

/** Cancelling a file (opened by mistake, the order fell through): its links stop working and everyone is told. */
export function cancelShipment(st: State, a: Actor, shipId: string, reason: string, paid?: PaidOutcome) {
  const s = ship(st, shipId);
  needAmend(st, s, a);
  // goods that have arrived are cleared, sent back or given up to customs under its rules: calling the deal off doesn't
  // change that, and the file stays open for it (the owner, 6 November)
  need(!goodsHere(st, s), "arrived", "The goods have arrived: they are cleared, sent back or given up to customs under its rules, and the file stays open for that", "Товары прибыли: их выпускают, вывозят обратно или отказываются от них в пользу государства по правилам таможни, и досье остается открытым для этого");
  // a bank holding the file's documents acts on them as its credit or its collection instructions require (UCP 600
  // Art. 14-16; URC 522 Art. 4): the file stays open, and the bank's link with it, until it settles them
  // (under the file's own payment: its credit, or the collection)
  const held = renderBi(msg("fileWords.closeWords.3", { bank: { text: orgName(st, s.bank ?? "") }, pay: { key: payKey(s) } }));
  need(!bankHolds(st, s), "bank_at_work", held.en, ruOf(held));
  // an eBL issued on the file is title to goods on board: the file stays open until it ends (policy.ts eblLive)
  // goods consigned to a bank that hasn't released them: it holds them at the seller's disposal, and the file stays open
  // until it records them released, where the seller instructs (URC 522 Art. 10; owner, 13 November)
  if (bankKeepsGoods(st, s)) { const g = orgName(st, s.bankHold!.bank);
    need(false, "bank_holds_goods", `${g.en} holds the goods consigned to it: the file stays open until it records them released`, `${ruOf(g)} держит отправленные ему товары: досье остается открытым, пока он не отметит их выдачу`); }
  const live = eblLive(st, s);
  if (live) { const h = orgName(st, live.ebl!.holder);
    need(false, "ebl_live", `${h.en} holds this file's eBL: it is title to the goods on board, and cancelling the sale doesn't end it. The file can be closed once the eBL ends: surrendered to the line for the goods, or replaced by paper originals from the line`, `${ruOf(h)} держит электронный коносамент этого досье: это право на товары на борту, и отмена сделки его не прекращает. Досье можно закрыть, когда коносамент прекратится — будет сдан линии для выдачи груза или заменен бумажными оригиналами линии`); }
  const k = creditOf(st, s), issuer = k ? st.docs[k.doc]?.submittedBy ?? "" : "";
  need(!s.creditCancel || !!s.creditCancel.outcome, "cancelling", `The cancellation of letter of credit ${k?.ref ?? ""} is with ${orgName(st, issuer).en}: the file closes once it records it`, `Аннулирование аккредитива ${k?.ref ?? ""} рассматривает ${ruOf(orgName(st, issuer))}: досье закроется, когда банк отметит аннулирование`);
  need(reason.trim(), "no_reason", "Say why the file is cancelled", "Укажите причину отмены досье");
  // money gone abroad for goods not imported comes back, or the goods follow by the contract's date (173-ФЗ ст. 19 ч. 1
  // п. 2): the importer's and its bank's matter under currency control. Cancelling takes the file off Sila and changes no
  // obligation between the parties (the owner, 6 December, CF-09): what became of the advance is kept where the importer
  // says it, never asked as a condition
  if (paidAbroad(s) && paid && (paid.kind === "importBy" || paid.amount > 0)) {
    s.paidOutcome = { ...paid, at: now(), by: a.person };
    addEvent(s, now(), renderBi(msg("history.paidOutcome", { kind: { key: paid!.kind }, on: { date: paid!.on }, amount: { money: paid!.kind === "refunded" ? paid!.amount : undefined, currency: s.currency } })), nameOf(st, a), "banks");
  }
  const why = { en: reason.trim() };
  // a credit its bank issued stands until it is cancelled with its beneficiary's agreement (UCP 600 Art. 10(a)): the
  // file's cancellation asks the bank to cancel it, and the file closes once the bank records it cancelled
  if (k && creditStands(st, s)) {
    need(standsForImporter(st, s, a), "not_importer", "Only the applicant asks its bank to cancel the credit", "Аннулировать аккредитив просит только приказодатель");
    s.creditCancel = { reason: why, at: now(), by: a.person };
    const seller = orgName(st, s.exporter);
    addEvent(s, now(), renderBi(msg("history.cancelShipment.1", { credit: { docType: "LC", short: true }, ref: { code: `${k.ref}` }, issuer: { org: issuer }, why: { text: why } }), { st, s }), nameOf(st, a), "applicant");
    notify(st, wsOf(st, issuer), issuer, msg("notice.cancelShipment.1", { credit: { docType: "LC", short: true }, org: { org: a.org }, ref: { code: `${k.ref}` }, file: { code: s.id } }),
      msg("notice.cancelShipment.2", { why: { text: why }, seller: { text: seller } }), fileHref(wsOf(st, issuer), s.id), { mail: "update" });
    audit(st, a, wsOf(st, a.org), renderBi(msg("audit.cancelShipment.1", { credit: { docType: "LC", short: true }, ref: { code: `${k.ref}` }, id: { code: `${s.id}` } }), { st, s }));
    return;
  }
  closeFile(st, s, a, why);
}

/**
 * The file closes, cancelled, with its reason: its links stop, every party is told, and so are the banks, customs and
 * the agencies it reached. `by`: who asked for it (the importer, when its bank closes it on the credit's cancellation).
 */
/**
 * The appointments named on a file and never signed go with it when it is cancelled or deleted: the importer named the
 * broker for that shipment. One another of its open files waits for stays.
 */
function dropUnsigned(st: State, s: Shipment) {
  const waits = (broker: string) => st.shipments.some((o) => o.id !== s.id && o.importer === s.importer && o.awaitingBroker === broker && !o.broker && !o.cancelled);
  st.mandates = st.mandates.filter((m) => !(m.file === s.id && m.state === "pending" && !m.invitedBy && !waits(m.broker)));
}

function closeFile(st: State, s: Shipment, a: Actor, why: Bi, by = a.person, told: Bi = why, gone?: string) {
  s.cancelled = { at: now(), by, reason: why };
  dropUnsigned(st, s);
  for (const r of st.requests) if (r.shipment === s.id) r.state = "done";
  // a file whose checks named this one (the same invoice on both) is checked again, without it
  for (const o of st.shipments) if (o.id !== s.id && o.checks?.some((c) => c.detail.en.includes(s.id))) recheck(st, o);
  addEvent(s, now(), renderBi(msg("history.closeFile.1", { why: { text: why } })), nameOf(st, a));
  // (a company Sila removed, `gone`, was told already, and has nobody left to tell)
  tellParties(st, s, [a.org, ...(gone ? [gone] : [])], msg("notice.closeFile.1", { file: { code: s.id } }), told, "update");
  // (a party on its link with nothing left to send hears it too: its link stops working)
  for (const o of new Set(partiesOf(s))) if (o !== a.org && o !== gone && doneOnLink(st, s, o)) notify(st, wsOf(st, o), o, msg("notice.closeFile.1", { file: { code: s.id } }), told, fileHref(wsOf(st, o), s.id), { mail: "update" });
  // and the line asked to issue its bill (or that issued it), and the party the clearance was left to, which aren't of
  // its parties
  for (const o of [...new Set([s.line, s.bl?.issuer, s.clearance?.by])].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org && !partiesOf(s).includes(x)))
    notify(st, wsOf(st, o), o, msg("notice.closeFile.1", { file: { code: s.id } }), told, fileHref(wsOf(st, o), s.id), { mail: "update" });
  // and the banks named on it
  for (const o of [...new Set([s.bank, s.sellerBank])].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))
    notify(st, wsOf(st, o), o, msg("notice.closeFile.1", { file: { code: s.id } }), told, fileHref(wsOf(st, o), s.id), { mail: "update" });
  // and the brokerage asked to take it on, before it answered: the request leaves its list
  const asked = !s.broker ? s.awaitingBroker : undefined;
  if (asked && st.orgs[asked] && asked !== a.org) notify(st, "broker", asked, msg("notice.closeFile.1", { file: { code: s.id } }), told, "/broker/requests/", { mail: "update" });
  // (it leaves customs' desk: the notice opens the desk)
  if (atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.closeFile.1", { file: { code: s.id } }), why, "/customs/", { post: s.post });
  // and each agency the file reached
  if (s.customs.shared) for (const o of s.customs.agencies ?? []) notify(st, "agency", o, msg("notice.closeFile.1", { file: { code: s.id } }), why, "/agency/");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.closeFile.1", { id: { code: `${s.id}` } })));
}

/** The credit's bank sends the cancellation the applicant asked for to the beneficiary, under its reference (MT707, a cancellation request). */
export function sendCreditCancel(st: State, a: Actor, shipId: string, ref = "") {
  const s = ship(st, shipId);
  need(canSendCreditCancel(st, s, a), "not_now", "Only the credit's bank sends the cancellation it was asked for, once", "Запрошенное аннулирование направляет только банк аккредитива, один раз");
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  const k = creditOf(st, s)!, c = s.creditCancel!, bank = orgName(st, a.org), buyer = orgName(st, s.importer), seller = orgName(st, s.exporter);
  c.sent = { at: now(), by: a.person, ...(ref.trim() ? { ref: ref.trim() } : {}) };
  addEvent(s, now(), renderBi(msg("history.sendCreditCancel.1", { credit: { docType: "LC", short: true }, bank: { text: bank }, ref: { code: `${k.ref}` }, seller: { text: seller }, ref2: { code: `${refIn(ref)}` } }), { st, s }), nameOf(st, a), "banks");
  const until = k.expiry ? edged(fragment(msg("lead.planOf.853", { approvedAt: { date: k.expiry } })), " ", "") : b("");
  for (const o of [...new Set([s.exporter, s.sellerBank])].filter((x): x is string => !!x && !!st.orgs[x]))
    notify(st, wsOf(st, o), o, msg("notice.sendCreditCancel.1", { credit: { docType: "LC", short: true }, bank: { text: bank }, ref: { code: `${k.ref}` }, file: { code: s.id } }),
      msg("notice.sendCreditCancel.2", { buyer: { text: buyer }, reason: { text: c.reason }, you: { key: o === s.exporter ? "yes" : "no" }, seller: { org: s.exporter }, until: { text: until } }),
      fileHref(wsOf(st, o), s.id), { mail: "update", act: "cancel.send" });
  tellImporter(st, s, msg("notice.sendCreditCancel.3", { bank: { text: bank }, file: { code: s.id } }), msg("notice.sendCreditCancel.4", { seller: { text: seller }, bank: { text: bank } }), { own: true, act: "cancel.send" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendCreditCancel.1", { credit: { docType: "LC", short: true }, ref: { code: `${k.ref}` }, id: { code: `${s.id}` } }), { st, s }));
}

/** The beneficiary agrees to its credit's cancellation, or keeps the credit (UCP 600 Art. 10(a)), signed: its bank records the outcome. */
export function answerCreditCancel(st: State, a: Actor, shipId: string, accept: boolean, why = "") {
  const s = ship(st, shipId);
  need(canAnswerCreditCancel(st, s, a), "not_now", "Only the credit's beneficiary answers its cancellation, once its bank has sent it", "На аннулирование отвечает только бенефициар аккредитива — после того как его направил банк");
  const k = creditOf(st, s)!, c = s.creditCancel!, issuer = st.docs[k.doc].submittedBy, bank = orgName(st, issuer), seller = orgName(st, a.org);
  c.answer = { accept, at: now(), by: a.person, ...(why.trim() ? { why: { en: why.trim() } } : {}) };
  addEvent(s, now(), b(accept ? `${seller.en} agreed to cancel letter of credit ${k.ref}` : `${seller.en} keeps letter of credit ${k.ref}${why.trim() ? `: ${why.trim()}` : ""}`, accept ? `${ruOf(seller)} согласился аннулировать аккредитив ${k.ref}` : `${ruOf(seller)} сохраняет аккредитив ${k.ref}${why.trim() ? `: ${why.trim()}` : ""}`), nameOf(st, a), "banks");
  const until = k.expiry ? edged(fragment(msg("lead.planOf.853", { approvedAt: { date: k.expiry } })), " ", "") : b("");
  const title = accept ? fileTitle(s, renderBi(msg("title.answerCreditCancel.1", { credit: { docType: "LC", short: true }, seller: { text: seller }, ref: { code: `${k.ref}` } }), { st, s })) : fileTitle(s, renderBi(msg("title.answerCreditCancel.2", { credit: { docType: "LC", short: true }, seller: { text: seller }, ref: { code: `${k.ref}` } }), { st, s }));
  notify(st, wsOf(st, issuer), issuer, title, accept ? msg("notice.answerCreditCancel.4")
    : msg("notice.answerCreditCancel.1", { until: { text: until } }), fileHref(wsOf(st, issuer), s.id), { mail: "decision", act: "cancel.answer" });
  tellImporter(st, s, title, accept ? msg("notice.answerCreditCancel.2", { bank: { text: bank } })
    : msg("notice.answerCreditCancel.3", { until: { text: until }, seller: { text: seller } }), { own: true, mail: "decision", act: "cancel.answer" });
  audit(st, a, wsOf(st, a.org), b(accept ? `Agreed to cancel letter of credit ${k.ref} on ${s.id}` : `Kept letter of credit ${k.ref} on ${s.id}`, accept ? `Согласие на отмену аккредитива ${k.ref} по ${s.id}` : `Аккредитив ${k.ref} по ${s.id} сохранен`));
}

/**
 * The credit's bank records the outcome of the cancellation it sent, under its reference: cancelled with the
 * beneficiary's agreement (given in Sila, or through its bank), and the file closes; or standing, and the file stays
 * open with the credit to its expiry.
 */
export function recordCreditCancel(st: State, a: Actor, shipId: string, cancelled: boolean, ref = "") {
  const s = ship(st, shipId);
  const said = s.creditCancel?.answer?.accept;
  need(canRecordCreditCancel(st, s, a, cancelled), "not_now", said === !cancelled ? (cancelled ? "The beneficiary kept the credit: it isn't recorded cancelled" : "The beneficiary agreed to cancel the credit: it isn't recorded standing") : "Only the credit's bank records the outcome of the cancellation it sent");
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  need(!(cancelled && bankHolds(st, s)), "bank_at_work", "Documents were presented to you under the credit: you settle them under it", "Вам представлены документы по аккредитиву: вы производите расчет по ним");
  const k = creditOf(st, s)!, c = s.creditCancel!, bank = orgName(st, a.org), seller = orgName(st, s.exporter);
  c.outcome = { cancelled, at: now(), by: a.person, ...(ref.trim() ? { ref: ref.trim() } : {}) };
  addEvent(s, now(), b(cancelled ? `${bank.en} cancelled letter of credit ${k.ref} with ${seller.en}'s agreement${refIn(ref)}` : `${bank.en} recorded letter of credit ${k.ref} standing${refIn(ref)}`, cancelled ? `${ruOf(bank)} аннулировал аккредитив ${k.ref} с согласия ${ruOf(seller)}${refIn(ref)}` : `${ruOf(bank)} отметил, что аккредитив ${k.ref} остается в силе${refIn(ref)}`), nameOf(st, a), "banks");
  audit(st, a, wsOf(st, a.org), b(cancelled ? `Recorded letter of credit ${k.ref} cancelled on ${s.id}` : `Recorded letter of credit ${k.ref} standing on ${s.id}`, cancelled ? `Записана отмена аккредитива ${k.ref} по ${s.id}` : `Записано, что аккредитив ${k.ref} по ${s.id} действует`));
  if (cancelled) { closeFile(st, s, a, c.reason, c.by, b(`${c.reason.en}. ${bank.en} cancelled letter of credit ${k.ref}${refIn(ref)}.`, `${ruOf(c.reason)}. ${ruOf(bank)}: аккредитив ${k.ref} отменен${ref ? `, номер ${ref}` : ""}.`)); return; }
  const until = k.expiry ? edged(fragment(msg("lead.planOf.853", { approvedAt: { date: k.expiry } })), " ", "") : b("");
  for (const o of [s.importer, s.exporter].filter((x) => !!st.orgs[x]))
    notify(st, wsOf(st, o), o, msg("notice.recordCreditCancel.1", { credit: { docType: "LC", short: true }, ref: { code: `${k.ref}` }, file: { code: s.id } }), msg("notice.recordCreditCancel.2", { bank: { text: bank }, part2: { code: `${refIn(ref)}` }, until: { text: until } }), fileHref(wsOf(st, o), s.id), { act: "cancel.record", mail: "decision" });
}

/**
 * Deleting a file (opened by mistake or twice, a test): it goes with everything on it, its documents (not the company's
 * papers, which outlive it), its links, reviews and bank sets, the messages, e-mails and notices about it. The ledger
 * keeps the file's history, as it keeps every change; the companies still working in Sila that were on it are told it is
 * gone, without a link to it. A later file whose checks named it is checked again.
 */
export function deleteShipment(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(amends(st, s, a), "not_importer", "Only the importer, or the broker who opened the file, deletes it", "Удалить досье может только импортер или открывший его таможенный представитель");
  need(s.declaration.state === "not_ready" || s.declaration.state === "draft", "declared", "The declaration is approved: the file stays as declared", "Декларация утверждена: досье зафиксировано в задекларированном виде");
  need(!leftFile(st, s), "documents_out", "Documents on this file went to other parties, who keep their record of it: close the file instead, and it is cancelled", "Документы этого досье уже у других сторон, и они сохраняют свою запись: вместо удаления закройте досье, и оно будет отменено");
  // (another company sent a document into it: the file is on its record too, and closing it cancels it; RA-147)
  need(!othersSent(st, s, a.org), "documents_in", "Another company has sent documents into this file and keeps its record of it: close the file instead, and it is cancelled", "Другая компания уже направила в это досье документы и сохраняет его в своей записи: вместо удаления закройте досье, и оно будет отменено");
  need(canDelete(st, s, a), "title_on_file", "An eBL's title is on the file: it stays with its holder", "В досье есть право по электронному коносаменту: оно остается у держателя");
  const id = s.id;
  // the companies told (those working in Sila, besides whoever deletes it, the broker asked to clear it among them, as
  // when it is cancelled; a party on a link has nothing left to open);
  // customs never: a file that reached it is cancelled, never deleted
  const told = [...new Set([...partiesOf(s), s.bank, s.sellerBank, s.awaitingBroker].filter((x): x is string => !!x && x !== a.org && !!st.orgs[x] && !byLink(st, x)))];
  const gone = removeFile(st, s);
  const by = orgName(st, a.org);
  for (const o of told) notify(st, wsOf(st, o), o, msg("notice.deleteShipment.1", { file: { code: `${id}` } }), msg("notice.deleteShipment.2", { by: { text: b(`${by.en}`, `${by.ru ?? by.en}`) } }), `/${wsOf(st, o)}/`);
  // a later file whose checks named this one is checked again, against the files there still are
  for (const o of st.shipments) if (o.checks?.some((c) => c.detail.en.includes(id))) recheck(st, o);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.deleteShipment.1", { id: { code: `${id}` } })));
  return gone;
}

/**
 * A file taken out with everything on it: its documents and every earlier version (never a paper or appointment
 * another file or the company uses), its links, reviews and bank sets, the messages, e-mails and notices about it.
 * What it returns is for the server to clear what nothing else uses: the stored files, their readings, e-mails not
 * yet sent.
 */
function removeFile(st: State, s: Shipment) {
  const id = s.id;
  // its companies keep each other, the file gone
  meet(st, s);
  const kept = new Set([...st.papers.map((p) => p.doc), ...st.mandates.map((m) => m.doc)].filter((d): d is string => !!d));
  for (const o of st.shipments) if (o.id !== id) for (const d of docsOn(o)) kept.add(d);
  const gone = new Set([...docsOn(s), ...Object.values(st.docs).filter((d) => d.shipment === id).map((d) => d.id)]
    .filter((d) => !kept.has(d) && st.docs[d] && st.docs[d].source !== "papers" && (!st.docs[d].shipment || st.docs[d].shipment === id)));
  const files = new Set([...[...gone].map((d) => st.docs[d]?.file?.sha256), ...(st.bankSets ?? []).filter((x) => x.shipment === id).map((x) => x.pdf?.sha256)].filter((x): x is string => !!x));
  const mails = st.mails.filter((m) => m.shipment === id).map((m) => m.id);
  dropUnsigned(st, s);
  for (const d of gone) delete st.docs[d];
  st.shipments = st.shipments.filter((x) => x.id !== id);
  st.requests = st.requests.filter((r) => r.shipment !== id);
  st.reviews = st.reviews.filter((r) => r.shipment !== id);
  if (st.bankSets) st.bankSets = st.bankSets.filter((x) => x.shipment !== id);
  st.messages = st.messages.filter((m) => m.shipment !== id);
  st.mails = st.mails.filter((m) => m.shipment !== id);
  const about = (n: Notice) => n.href.includes(`id=${id}`) || n.title.en.includes(id) || n.body.en.includes(id);
  st.notices = st.notices.filter((n) => !about(n));
  return { docs: [...gone].sort(), files: [...files].sort(), mails: mails.sort() };
}

/**
 * A body lifted a document for these goods by its own decision (Rosselkhoznadzor may waive the import permit and the phytosanitary
 * certificate for goods it judges low-risk, Решение КТС № 318): the importer's side records the
 * decision with the body's reference and the day it gave it, and the document is no longer asked of this file. The
 * decision stays the body's; customs and the body see it on the file.
 */
export function recordExemption(st: State, a: Actor, shipId: string, key: string, ref: string, on = "") {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it && canRecordExemption(st, s, a, it), "not_exemptible", "The importer records a body's exemption, for a document its law lets the body lift, while the document is still to come", "Освобождение от документа, которое орган вправе дать по закону, записывает импортер, пока документ еще не поступил");
  const no = ref.trim().slice(0, 80);
  need(no, "no_ref", "Give the reference of the body's decision", "Укажите номер решения органа");
  const t = now();
  need(!on || (!Number.isNaN(Date.parse(on)) && homeDay(on) <= homeDay(t)), "bad_day", "Give the day the body decided, today or before", "Укажите дату решения органа — сегодня или ранее");
  const q = exemptible(st, s, it)!;
  const body = bodyShort(q.body), day = on ? new Date(on).toISOString() : t;
  s.exemptions = [...(s.exemptions ?? []), { rule: it.rule!, type: it.type, label: it.label, body: q.body, ref: no, on: day, by: a.person, at: t }];
  s.checklist = s.checklist.filter((i) => i !== it);
  for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => k !== key);
  addEvent(s, t, renderBi(msg("history.recordExemption.1", { body: { text: body }, label: { text: it.label, noun: true }, no: { code: `${no}` }, day: { date: day } })), nameOf(st, a));
  recheck(st, s);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.recordExemption.1", { body: { text: body, owns: true }, label: { text: it.label, noun: true }, id: { code: `${s.id}` }, no: { code: `${no}` } })));
}

/**
 * The declarant says the goods under a code aren't the products a technical regulation's list row names: a list names
 * its products by name and code together, so a code under a row is not yet its products (ТР ЕАЭС 043/2017 names heading
 * 6403 for firefighters' boots, not every shoe). What the goods are is the declarant's to state (ТК ЕАЭС ст. 84), the
 * importer's or its customs representative's: the row asks nothing of them, the document it asked comes off where no
 * other row asks it, and the statement stays on the file with who made it. Customs checks it as it checks the goods'
 * description.
 */
export function notListed(st: State, a: Actor, shipId: string, hs: string, row: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canAnswerListed(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, states what the goods are", "Что представляют собой товары, указывает только импортер или его таможенный представитель как декларант");
  const r = goodsLines(st, s).some((l) => l.hs === hs) ? lineOf(hs)?.listed?.find((x) => x.key === row) : undefined;
  need(r, "no_row", "No list names these goods by that row", "Ни один перечень не называет эти товары в такой позиции");
  // (a row it said the goods are the products of, it may still say they aren't: its statement is replaced)
  const was = s.unlisted?.find((u) => u.hs === hs && u.row === row);
  need(!was || was.yes, "already_said", "That is already stated for these goods", "Это уже указано для этих товаров");
  const t = now();
  s.unlisted = [...(s.unlisted ?? []).filter((u) => u !== was), { hs, row, by: a.org, at: t }];
  addEvent(s, t, renderBi(msg("history.notListed.1", { code: { code: dotted(hs) }, row: { text: listedRowRef(r!) } })), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * The declarant says the goods under a code are the products a technical regulation's list row names, of a row the code
 * doesn't settle (named «из», or of a regulation whose products are what they are for, regulation/rows.ts rowQuestion):
 * the row asks its document, the certificate or declaration its regulation's list asks (QA RG-07). What the goods are is
 * the declarant's to state (ТК ЕАЭС ст. 84); the statement stays on the file with who made it.
 */
export function isListed(st: State, a: Actor, shipId: string, hs: string, row: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canAnswerListed(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, states what the goods are", "Что представляют собой товары, указывает только импортер или его таможенный представитель как декларант");
  const r = goodsLines(st, s).some((l) => l.hs === hs) ? lineOf(hs)?.listed?.find((x) => x.key === row) : undefined;
  need(r && rowQuestion(r), "no_row", "No list asks the declarant of these goods by that row", "Ни один перечень не требует указать это для этих товаров по такой позиции");
  const was = s.unlisted?.find((u) => u.hs === hs && u.row === row);
  need(!was?.yes, "already_said", "That is already stated for these goods", "Это уже указано для этих товаров");
  const t = now();
  s.unlisted = [...(s.unlisted ?? []).filter((u) => u !== was), { hs, row, by: a.org, at: t, yes: true }];
  addEvent(s, t, renderBi(msg("history.isListed.1", { code: { code: dotted(hs) }, row: { text: listedRowRef(r!) } })), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * The declarant says what the goods are imported for, where Решение Совета ЕЭК № 130 п. 6 lifts the proof of conformity
 * (samples, spare parts, components…), or takes it back ("": an ordinary import). The certificate or declaration of
 * conformity is then not asked, the declarant's notification (п. 7) and the paper the purpose names are.
 */
/** A name for the file on the company's own screens (policy.ts canNameFile; titles.ts fileName): kept for it alone, never in
 * a declaration, a document, an e-mail or another party's view; an empty name gives the goods' short name back. */
export function nameFile(st: State, a: Actor, shipId: string, name: string) {
  const s = ship(st, shipId);
  need(canNameFile(st, s, a), "not_runner", "Only whoever runs the file names it", "Название поставке дает тот, кто ведет досье");
  const own = name.trim().replace(/\s+/g, " ").slice(0, 120);
  if ((s.names?.[a.org] ?? "") === own) return;
  const rest = { ...s.names };
  delete rest[a.org];
  s.names = own ? { ...rest, [a.org]: own } : Object.keys(rest).length ? rest : undefined;
  if (!s.names) delete s.names;
}

export function setPurpose(st: State, a: Actor, shipId: string, purpose: Purpose | "") {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canSetPurpose(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, says what the goods are imported for", "Цель ввоза указывает только импортер или его таможенный представитель");
  need((s.purpose ?? "") !== purpose, "already_said", "That is already the purpose", "Эта цель ввоза уже указана");
  if (purpose) s.purpose = purpose; else delete s.purpose;
  addEvent(s, now(), renderBi(purpose ? msg("history.setPurpose.1", { purpose: { text: PURPOSE_NAME[purpose] } }) : msg("history.setPurpose.2")), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * The declarant declares the goods without the tariff preference or a free trade agreement's rate, at the full rate (the
 * ЕТТ's, or Russia's own where ПП РФ № 2240's list holds them), where the certificate of origin for it doesn't come: the
 * certificate and the documents of direct delivery are no longer asked, so signing doesn't wait for them, and the duty
 * is estimated at that rate; or it claims the preference again, and they are asked again (`without` false). What it
 * said stays on the file with who said it (the owner, 21 December 2026, RA-163).
 */
export function declareWithoutPreference(st: State, a: Actor, shipId: string, without: boolean) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canAnswerListed(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, says how the goods are declared", "Как декларируются товары, указывает только импортер или его таможенный представитель как декларант");
  if (without) need(canForgoPreference(st, s, a), "no_row", "Nothing on the file is asked for a tariff preference still to come", "В досье не запрашивается документ для тарифной преференции, который еще не поступил");
  else need(canClaimPreference(st, s, a), "already_said", "The goods are already declared with the preference", "Товары уже декларируются с преференцией");
  const t = now();
  if (without) s.withoutPreference = { by: a.org, at: t }; else delete s.withoutPreference;
  addEvent(s, t, renderBi(msg(without ? "history.withoutPreference.1" : "history.withoutPreference.2")), nameOf(st, a));
  // (the certificate is an origin row: what the origin asks is taken again, as when the country of origin changes)
  const moved = recarry(st, s), goods = retariff(st, s);
  moved.added.push(...goods.added); moved.dropped.push(...goods.dropped);
  for (const it of moved.added) addEvent(s, t, renderBi(msg("history.withoutPreference.3", { label: { text: it.label } })), b("Sila", "Sila"));
  for (const it of moved.dropped) addEvent(s, t, renderBi(msg("history.withoutPreference.4", { label: { text: it.label } })), b("Sila", "Sila"));
  requestsFollow(st, s, s.importer, moved);
  recheck(st, s);
}

/**
 * The declarant says what the goods under a code are, where the code alone doesn't settle the documents they need: it picks
 * among the code's choices (engine.ts codeChoices), or says they are none of them, and its pick replaces what it said of
 * that code before. The opening form asks it as the code is picked (createShipment `products`); this takes it for a code
 * added later, or changes it. What the goods are is the declarant's to state (ТК ЕАЭС ст. 84); the statement stays on the
 * file with who made it.
 */
export function chooseProducts(st: State, a: Actor, shipId: string, hs: string, picks: string[]) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canChooseProducts(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, states what the goods are", "Что представляют собой товары, указывает только импортер или его таможенный представитель как декларант");
  const choices = goodsLines(st, s).some((l) => l.hs === hs) ? codeChoices(hs) : [];
  need(choices.length > 0, "no_row", "The code of these goods settles their documents", "Код этих товаров сам определяет нужные документы");
  need(validPicks(hs, picks), "bad_request", "Pick what the goods are, or that they are none of these", "Выберите, что представляют собой товары, или укажите, что ничего из перечисленного");
  const t = now();
  const mine = new Set([DEVICE_ROW, NOT_DEVICE_ROW, ...choices.flatMap((c) => c.rows.map((r) => r.key))]);
  s.unlisted = [...(s.unlisted ?? []).filter((u) => !(u.hs === hs && mine.has(u.row))), ...choicesSaid(hs, picks, a.org, t)];
  addEvent(s, t, renderBi(msg("history.chooseProducts.1", { code: { code: dotted(hs) }, what: { list: picksName(hs, picks, choices).map((x) => ({ text: x })), join: "and" } })), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * The declarant says whether the goods under a code are medical devices (or takes it back). The code is only a proxy: a
 * medical device is what the goods are for (Федеральный закон № 323-ФЗ, ст. 38), so Roszdravnadzor's registration
 * certificate is asked only for goods the declarant says are devices, and a gas mask or a wheelchair isn't settled by its
 * heading (QA RG-08). It is the declarant's word, on the record with who said it.
 */
export function setDevice(st: State, a: Actor, shipId: string, hs: string, device: boolean) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canSetDevice(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, states what the goods are", "Что представляют собой товары, указывает только импортер или его таможенный представитель как декларант");
  need(deviceQuestions(st, s).some((x) => x.hs === hs), "no_row", "No registration is asked of these goods by their code", "Для этих товаров по их коду регистрация не запрашивается");
  // (a yes is the DEVICE_ROW, a no the NOT_DEVICE_ROW: either answers the question, and one replaces the other)
  const row = device ? DEVICE_ROW : NOT_DEVICE_ROW;
  need(!s.unlisted?.some((u) => u.hs === hs && u.row === row), "already_said", "That is already stated for these goods", "Это уже указано для этих товаров");
  const t = now();
  s.unlisted = [...(s.unlisted ?? []).filter((u) => !(u.hs === hs && (u.row === DEVICE_ROW || u.row === NOT_DEVICE_ROW))), { hs, row, by: a.org, at: t }];
  addEvent(s, t, renderBi(msg(device ? "history.setDevice.1" : "history.setDevice.2", { code: { code: dotted(hs) } })), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * Goods paid on the supplier's proforma have no invoice of their own (the broker's real files, QA RL-09): the importer or its
 * broker says the proforma serves as the invoice, and the one document answers both rows: the proforma row goes, the
 * invoice row takes the proforma's name, and a proforma is no wrong title there. Taken back, the rows are as they were.
 */
export function setProformaServes(st: State, a: Actor, shipId: string, on: boolean) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canSetProformaServes(st, s, a), "not_now", "The importer or its broker says it before the proforma or the invoice is in", "Это указывает импортер или его таможенный представитель, пока нет ни проформы, ни инвойса");
  need(!!s.proformaServes !== on, "already_said", "That is already stated", "Это уже указано");
  if (on) s.proformaServes = true; else delete s.proformaServes;
  const moved = repay(st, s);
  nameItems(st, s);
  requestsFollow(st, s, s.importer, moved);
  addEvent(s, now(), renderBi(msg(on ? "history.setProformaServes.1" : "history.setProformaServes.2", { proforma: { docType: "PROFORMA" } })), nameOf(st, a));
  recheck(st, s);
}

/** The declarant takes back its statement on a row: that the goods aren't its products (the row asks its document again), or,
 * of a row the code doesn't settle, that they are (it is the declarant's question again). */
export function listedAgain(st: State, a: Actor, shipId: string, hs: string, row: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canAnswerListed(st, s, a), "not_yours", "Only the importer or its customs representative, as declarant, states what the goods are", "Что представляют собой товары, указывает только импортер или его таможенный представитель как декларант");
  const was = s.unlisted?.find((u) => u.hs === hs && u.row === row);
  need(was, "not_said", "Nothing was stated of these goods for that row", "Для этих товаров по этой позиции ничего не указывалось");
  s.unlisted = s.unlisted!.filter((u) => u !== was);
  if (!s.unlisted.length) delete s.unlisted;
  const r = lineOf(hs)?.listed?.find((x) => x.key === row);
  addEvent(s, now(), renderBi(msg(was!.yes ? "history.listedAgain.2" : "history.listedAgain.1", { code: { code: dotted(hs) }, row: { text: r ? listedRowRef(r) : b(row) } })), nameOf(st, a));
  applyGoods(st, s);
  recheck(st, s);
}

/**
 * In a sandbox, Sila's staff clear every shipment file at once, so trying Sila starts again from no files: each goes
 * as its importer's delete takes it, whatever it reached (the companies, their people and papers stay). Each company
 * that was on one is told once; the ledger keeps every file's history, as it keeps every change. Never outside a
 * sandbox, where files are records others keep.
 */
export function clearFiles(st: State, a: Actor, reason: string) {
  need(canClearFiles(st, a), "not_sandbox", "Only Sila's staff clear every file, and only where that is switched on", "Очистить все досье могут только сотрудники Sila и только там, где это включено");
  const why = reason.trim();
  need(why, "no_reason", "Say why the files are cleared", "Укажите причину очистки досье");
  const told = new Set<string>(), out = { docs: new Set<string>(), files: new Set<string>(), mails: new Set<string>() };
  let shared = false;
  const n = st.shipments.length;
  for (const s of [...st.shipments]) {
    for (const o of [...partiesOf(s), s.bank, s.sellerBank]) if (o && st.orgs[o] && !byLink(st, o)) told.add(o);
    shared ||= atCustoms(s);
    const r = removeFile(st, s);
    r.docs.forEach((x) => out.docs.add(x)); r.files.forEach((x) => out.files.add(x)); r.mails.forEach((x) => out.mails.add(x));
  }
  const note = renderBi(msg("act.clearFiles.1", { why: { code: `${why}` } }));
  for (const o of told) notify(st, wsOf(st, o), o, msg("notice.clearFiles.1"), note, `/${wsOf(st, o)}/`);
  if (shared) notify(st, "customs", CUSTOMS, msg("notice.clearFiles.1"), note, "/customs/");
  audit(st, a, "admin", renderBi(msg("audit.clearFiles.1", { n: { code: `${n}` }, why: { code: `${why}` } })));
  return { docs: [...out.docs].sort(), files: [...out.files].sort(), mails: [...out.mails].sort() };
}

const TELEX = b("released by telex at origin", "выдан по телексу в стране отправления");

/** `awaiting`: a brokerage the importer invited, not on Sila yet, that the file is to wait for */
export type Correction = { codes?: string[]; payment?: Payment; collection?: Collection;
  /** by sea, the transport document the buyer and seller agreed on, until it is issued */
  billKind?: BlKind; exporter?: string; forwarder?: string | null; broker?: string; awaiting?: string;
  /** the agent at arrival who issues the delivery order (the line's at the port, the airline's cargo agent at the airport): one on Sila, or a company named by e-mail */
  agent?: string | NewParty;
  /** the delivery terms, when the deal changed: the Incoterms rule, and its named place from UN/LOCODE's list if the contract names one */
  terms?: { rule: string; place?: string; code?: string };
  /** by sea on a paper bill no bank holds title through: its originals surrendered at origin (a telex release), as the
   * buyer and seller agree, until the bill is in */
  telex?: boolean;
  /** under a letter of credit: a further shipment under the credit already on this other file of the importer's, to
   * the same supplier, while this file's own credit isn't in (UCP 600 Art. 31 a) */
  credit?: string;
  /** the country the goods originate in, as the supplier's invoice states it and the certificate of origin certifies it */
  origin?: string };

/** The goods a correction names, as lines of the ТН ВЭД: once the supplier's invoice lists them, one per line. */
function codesNamed(st: State, s: Shipment, codes: string[]) {
  const listed = !!docOf(st, s, "INV")?.lines?.length;
  need(!listed || codes.length === s.lines.length, "invoice_lists_goods", "The supplier's invoice lists the goods now: give each of its lines its code", "Теперь товары перечислены в инвойсе поставщика: укажите код для каждой его строки");
  const kw = tariffLines(codes.map((hs) => ({ hs })));
  need(!!kw || !tariffReady(), "goods_from_tariff", "Pick the goods from the ТН ВЭД ЕАЭС, line by line", "Выберите товары по ТН ВЭД ЕАЭС, позиция за позицией");
  notProhibited(kw);
  return { listed, kw };
}

/**
 * FAS, FOB, CFR and CIF are for carriage by sea and inland waterway; by air, road or rail their counterparts are FCA, CPT
 * and CIP (Incoterms 2020): as the file opens (QA WL-07), so as it is corrected (setCarriage holds the same from the
 * other side).
 */
function termsByMode(rule: string, mode: Mode) {
  const said = renderBi(msg("terms.bySea", { rule: { code: rule }, mode: { key: mode } }));
  need(mode === "sea" || !INCOTERM_RULES[rule as keyof typeof INCOTERM_RULES]?.seaOnly, "terms_by_sea", said.en, ruOf(said));
}

/** The delivery terms a correction names, as the file writes them: the rule and its place (under C terms without one,
 *  the port or place the goods arrive at). */
function termsNamed(s: Shipment, t: NonNullable<Correction["terms"]>) {
  const rule = incotermOf(t.rule).rule;
  need(!!rule, "incoterm_rule", "Name one of the Incoterms rules (2020, or DAT of 2010), then its place", "Укажите одно из правил Инкотермс 2020 (или DAT редакции 2010), затем его место");
  termsByMode(rule, s.mode);
  need(!t.code || placeCheck(t.code) !== null, "place_from_list", "Pick the delivery terms' place in UN/LOCODE's list of places", "Выберите место условий поставки из перечня UN/LOCODE");
  const arrival = !t.code && /^C/.test(rule) ? POSTS[s.post] : undefined;
  const code = t.code ?? arrival?.locode;
  const place = (t.code ? placeOf(t.code)?.name : undefined) ?? t.place?.trim() ?? arrival?.name.en ?? "";
  return { rule, code, next: `${rule} ${place}`.trim() };
}

/**
 * A change from one value to another, said once for every notice, e-mail and history line: none where the value didn't
 * change ("Goods: Flags and paving, hearth or wall tiles → Flags and paving, hearth or wall tiles", manual run E1, D803).
 * The correction's notices and the change put to the supplier each had their own builder; the walks hold every text to
 * it (workflow/text-props.ts changedToItself).
 */
function changeLine(what: Bi, from: Bi, to: Bi): Bi | undefined {
  // (in either language: a code taken onto another line of the same heading, its name the heading's both times, read
  // "Luminaires and lighting fittings → Luminaires and lighting fittings";
  // the code's own line says the change. The facts plan's exceptions in the walks, D811)
  return from.en === to.en ? undefined : b(`${what.en}: ${from.en} → ${to.en}`, `${what.ru ?? what.en}: ${from.ru ?? from.en} → ${to.ru ?? to.en}`);
}

/**
 * What a correction changes of the order the buyer and the seller agreed (`OrderTerms`), each term from what to what;
 * nothing when it changes none of them. Checked as it would be applied, so a change put to the supplier is one it can
 * accept.
 */
function orderChanges(st: State, s: Shipment, c: Correction): { c: OrderTerms; lines: Bi[] } | undefined {
  const out: OrderTerms = {}, lines: Bi[] = [];
  const line = (what: Bi, from: Bi, to: Bi) => { const said = changeLine(what, from, to); if (said) lines.push(said); return !!said; };
  const unset = b("not set", "не задано");
  // (the goods ordered, while they are the file's own lines; once the supplier's invoice lists them, new codes classify
  // the same goods again: the importer's and its broker's to decide for customs, not a change to the order)
  const codes = c.codes?.map((x) => x.replace(/\D/g, ""));
  if (codes?.length && codes.join() !== s.lines.map((l) => l.hs).join() && !docOf(st, s, "INV")?.lines?.length) {
    const { kw } = codesNamed(st, s, codes);
    out.codes = codes;
    // (a line added under the same heading keeps the goods' name: the codes say the change)
    const was = s.lines.map((l) => l.hs), many = codes.length > 1 || was.length > 1;
    if (!line(b("Goods", "Товары"), s.goods, kw ? goodsName(kw) : b(listIn(codes, "en", { and: false }), listIn(codes, "ru", { and: false }))))
      line(b(many ? "Tariff codes" : "Tariff code", many ? "Коды ТН ВЭД" : "Код ТН ВЭД"), b(listIn(was, "en", { and: false }), listIn(was, "ru", { and: false })), b(listIn(codes, "en", { and: false }), listIn(codes, "ru", { and: false })));
  }
  if ((c.payment && c.payment !== s.payment) || (c.collection && c.collection !== s.collection)) {
    need(!s.bank || !bankAtWork(st, s, s.bank), "bank_at_work", paymentHeld(s).en, ruOf(paymentHeld(s)));
    const payment = c.payment ?? s.payment, collection = payment === "cad" ? c.collection ?? s.collection ?? "dp" : undefined;
    out.payment = payment; if (collection) out.collection = collection;
    line(b("Payment", "Оплата"), paymentOf(s)?.name ?? unset, paymentOf({ payment, collection })?.name ?? unset);
  }
  if (c.terms) {
    const { next } = termsNamed(s, c.terms);
    if (next !== s.incoterm) { out.terms = c.terms; line(b("Delivery terms", "Условия поставки"), b(s.incoterm), b(next)); }
  }
  if (c.billKind && c.billKind !== s.billKind) {
    const name = (k?: BlKind) => BILL_KINDS.find((x) => x.k === k)?.name ?? unset;
    out.billKind = c.billKind; line(b("Transport document", "Транспортный документ"), name(s.billKind), name(c.billKind));
  }
  if (c.telex !== undefined && c.telex !== (s.originals?.how === "telex")) {
    const how = (t: boolean) => (t ? TELEX : b("by courier", "курьером"));
    out.telex = c.telex; line(b("Original bills of lading", "Оригиналы коносаментов"), how(!c.telex), how(c.telex));
  }
  return lines.length ? { c: out, lines } : undefined;
}

/**
 * Correcting a file's details after it was opened. The goods are corrected as their lines in the ТН ВЭД (once the
 * supplier's invoice lists them, its lines are the goods, each corrected to its line of the tariff);
 * the approvals follow the new lines, keeping everything already sent. The payment changes freely; a supplier or
 * forwarder can be swapped while they haven't sent anything (the old link stops, the new party gets its own); the
 * broker can change to another appointed broker.
 */
export function correctDetails(st: State, a: Actor, shipId: string, c: Correction, via?: "agreed") {
  need(eblOn() || c.billKind !== "ebl", "ebl_off", EBL_OFF.en);
  const s = ship(st, shipId);
  // (a correction of the goods' codes alone: the file's broker gives them too, classifying the goods it declares)
  const codesOnly = !!c.codes?.length && (Object.keys(c) as (keyof Correction)[]).every((k) => k === "codes" || c[k] === undefined);
  if (codesOnly && !amends(st, s, a)) {
    stillOpen(s);
    need(canReclassify(st, s, a), "not_importer", "Only the importer or its broker changes the goods' codes, once the supplier's invoice lists the goods", "Коды товаров меняет только импортер или его таможенный представитель — после того как товары перечислены в инвойсе поставщика");
  } else needAmend(st, s, a);
  need(!c.exporter || c.exporter === s.exporter || canChangeSupplier(st, s, a), "client_names_supplier", "The client names its own supplier", "Клиент сам указывает своего поставщика");
  // (one Sila removed from the platform is replaced whatever it sent)
  const gone = (org?: string) => !!org && !!st.orgs[org]?.removed;
  need(!c.exporter || c.exporter === s.exporter || untouched(s, s.exporter) || gone(s.exporter), "supplier_sent", "The supplier has sent documents on this file already: it stays", "Поставщик уже направил документы по этому досье: он остается");
  need(c.forwarder === undefined || (c.forwarder ?? undefined) === s.forwarder || !s.forwarder || untouched(s, s.forwarder) || gone(s.forwarder), "forwarder_sent", "The forwarder has sent documents on this file already: it stays", "Экспедитор уже направил документы по этому досье: он остается");
  need(!c.exporter || c.exporter === s.exporter || nameable(st, c.exporter, "exporter"), "not_a_supplier", "Pick the supplier from your list, or invite it by its e-mail", "Выберите поставщика из своего списка или пригласите его по электронной почте");
  need(!c.forwarder || c.forwarder === s.forwarder || nameable(st, c.forwarder, "forwarder"), "not_a_forwarder", "Pick the forwarder from the list, or name it by its e-mail", "Выберите экспедитора из списка или укажите его электронную почту");
  need(!c.broker || c.broker === s.broker || inForce(st, s.importer, c.broker), "not_appointed", "That broker isn't appointed by the importer", "Этот таможенный представитель не назначен импортером");
  // what the shipping agent issues: the arrival notice and the delivery order
  // (only by sea: by air the terminal hands the goods out on customs' notice of their release, by road the truck delivers)
  need(!c.agent || hasAgent(s.mode), s.mode === "air" ? "no_agent_by_air" : "no_agent_by_land", s.mode === "air"
    ? "By air the airport terminal hands the goods out once customs releases them: there is no agent at arrival"
    : "By land the truck delivers to the consignee: there is no agent at arrival", s.mode === "air"
    ? "При авиаперевозке груз выдает терминал аэропорта после выпуска таможней: агента в месте прибытия нет"
    : "При автоперевозке грузовик доставляет груз грузополучателю: агента в месте прибытия нет");
  need(!c.billKind || s.mode === "sea", "not_by_sea", "Only a shipment by sea has a bill of lading", "Коносамент бывает только при морской перевозке");
  // once the bill is in (issued in Sila, or sent), it is what it is: its holder can still ask for paper originals
  const bill = blItemOf(s);
  need(!c.billKind || c.billKind === s.billKind || (!bill?.doc && s.bl?.state !== "issued"), "bill_in", `The ${billOn(s).en} is in already: it stays as it was issued`, `Документ «${ruOf(billOn(s))}» уже получен: он остается в том виде, в каком выдан`);
  need(!c.agent || !s.agent || !s.checklist.some((i) => i.owner === s.agent && agentItem(st, i) && !!i.doc), "agent_sent", "The agent has sent documents on this file already: it stays", "Агент уже направил документы по этому досье: он остается");
  // the telex release is the buyer's and the seller's to agree, for a paper bill no bank holds title through
  let telexNow = c.telex !== undefined && c.telex !== (s.originals?.how === "telex");
  need(!telexNow || (!bill?.doc && s.bl?.state !== "issued"), "bill_in", `The ${billOn(s).en} is in already: its holder has it released by telex, in place of sending its originals`, `Документ «${ruOf(billOn(s))}» уже получен: его держатель оформляет телекс-релиз вместо отправки оригиналов`);
  need(!c.telex || !telexNow || (s.mode === "sea" && (c.billKind ?? s.billKind ?? "paper") === "paper" && !throughBanks({ payment: c.payment ?? s.payment })), "telex_banks",
    "A telex release is for a paper bill of lading no bank holds title through: not under a letter of credit or a collection", "Телекс-релиз возможен для бумажного коносамента, право на который не держит банк: не по аккредитиву и не по инкассо");
  // goods of no commercial value turned into a sale: the deal's proforma comes first, so only while the supplier has sent
  // nothing (once it has, the sale is a file of its own)
  need(!c.payment || c.payment === "ncv" || s.payment !== "ncv" || untouched(s, s.exporter), "ncv_sent", "The supplier has sent its documents for goods of no commercial value: a sale of them is a file of its own", "Поставщик уже направил документы на товары без коммерческой ценности: продажа таких товаров — отдельное досье");
  // a further shipment under a credit already issued: the importer's own, with its bank
  need(!c.credit || a.org === importerSide(st, s), "importer_draws", "The importer draws its shipment under its own letter of credit", "Импортер использует для поставки свой собственный аккредитив");
  const drawn = c.credit ? creditsToDraw(st, s.importer, s.exporter).find((x) => x.file === c.credit && x.file !== s.id) : undefined;
  need(!c.credit || ((c.payment ?? s.payment) === "lc" && !!drawn && !s.drawnUnder && !s.checklist.some((i) => i.type === "LC" && !!i.doc)), "no_credit_to_draw",
    "Pick a letter of credit on one of your files to this supplier that allows partial shipments and hasn't expired, while this file's own isn't in", "Выберите аккредитив из ваших досье с этим поставщиком, который допускает частичные отгрузки и не истек, пока собственного аккредитива по этому досье нет");
  // the country of origin: one of the world's, and not one the law bars
  const barred = c.origin ? barredOrigin(c.origin) : undefined;
  need(!c.origin || !!COUNTRY[c.origin], "not_a_country", "Pick the country of origin from the list", "Выберите страну происхождения из списка");
  need(!barred, "prohibited", `${barred?.what.en} (${barred ? citeText(barred.cite).en : ""})`);
  need(!c.awaiting || (!s.broker && !c.broker && st.mandates.some((m) => m.importer === s.importer && m.broker === c.awaiting && (m.state === "requested" || (m.state === "pending" && !st.orgs[c.awaiting!]?.member)))), "not_invited",
    "A file waits only for a brokerage you invited or asked, while it has no broker", "Досье может ждать только приглашенного или запрошенного вами таможенного представителя, пока у него нет представителя");
  // the order the supplier accepted changes only as it agrees (the goods ordered, the delivery terms, the payment, the
  // transport document and its originals): the change is put to it, and the order stands as accepted until it answers
  // (answerOrderChange); another supplier named takes the order with any change waiting, as it reads it before accepting
  const order = orderOf(s), waiting = order?.change, swapping = !!c.exporter && c.exporter !== s.exporter;
  if (waiting && swapping) { c = { ...waiting.c, ...c }; delete s.order!.change; }
  const put = via !== "agreed" && !swapping && order?.answer === "accepted" && !dealBehind(s) ? orderChanges(st, s, c) : undefined;
  if (put) {
    const sup = orgName(st, s.exporter);
    need(!waiting, "change_pending", `${sup.en} hasn't answered the last change to the order: withdraw it, or wait for its answer`, `${ruOf(sup)} еще не ответил на последнее изменение заказа: отзовите его или дождитесь ответа`);
    // (what is put to the supplier leaves this correction; the rest of it, a reclassification among it, applies now)
    c = { ...c };
    for (const k of Object.keys(put.c) as (keyof OrderTerms)[]) delete c[k];
    if (put.c.payment) delete c.collection;
    if (put.c.telex !== undefined) telexNow = false;
  }
  const changed: Bi[] = [];
  // what it was, to say each change from what to what
  const before = { goods: s.goods, codes: s.lines.map((l) => l.hs), payment: s.payment, billKind: s.billKind, exporter: s.exporter, forwarder: s.forwarder, agent: s.agent, broker: s.broker ?? s.awaitingBroker, origin: s.origin.country, telex: s.originals?.how === "telex" };
  const swap = (from: string, to: string) => swapParty(st, s, from, to);
  // a party the correction brings in hears of the file from its own request, not as a correction
  const fresh = new Set<string>();
  const ask = (to: string) => {
    fresh.add(to);
    // (not what waits for the credit, the payment or the proforma, nor a freight invoice before the loading: bank.ts askedNow)
    const keys = askedNow(st, s, to).map((i) => i.key);
    if (!keys.length) return;
    requestOf(st, s, to, a.org, keys);
    // a supplier named in place of another reads the order first, as the first one did: its documents follow its acceptance
    // (and is asked by the act table, as the change is told: actions.ts tellActs)
    if (to === s.exporter && orderAwaited(s)) orderSent(st, s);
  };
  const codes = c.codes?.map((x) => x.replace(/\D/g, ""));
  // (the goods as the supplier's invoice lists them, given other lines of the ТН ВЭД: a classification, the importer's
  // side's alone; run G, 10 November: the supplier was told its goods were "corrected")
  let classified = false;
  if (codes?.length && codes.join() !== s.lines.map((l) => l.hs).join()) {
    // once the supplier's invoice lists the goods, its lines stay as listed: each is given its line of the ТН ВЭД
    // (the declared check shows where that differs from the invoice), and the codes are confirmed again
    const { listed, kw } = codesNamed(st, s, codes);
    const value = s.lines.reduce((n, l) => n + (l.value || 0), 0);
    if (kw) nameFileGoods(s, kw);
    // (the file's broker giving the codes classifies the goods itself: they stand confirmed by it)
    if (listed) { classified = true; s.lines = s.lines.map((l, i) => ({ ...l, hs: codes[i] })); if (isFileBroker(s, a)) s.codes = { by: a.person, at: now() }; else delete s.codes; }
    else s.lines = standInLines(s.id, s.goods, s.origin.country, codes, value || undefined);
    const moved = retariff(st, s);
    for (const it of moved.added) if (!it.doc) { const paper = st.papers.find((p) => p.org === s.importer && p.type === it.type); if (paper?.doc) { it.doc = paper.doc; it.state = "checked"; } }
    // the parties' open requests follow the goods: what they now call for joins them, what they no longer do leaves them
    for (const it of moved.added) {
      const req = st.requests.find((r) => r.shipment === s.id && r.to === it.owner && r.state === "open");
      if (req && !it.doc && !heldBack(st, s, it)) askMore(req, [it.key]);
    }
    for (const it of moved.dropped) for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => k !== it.key);
    agenciesLeft(st, s);
    // a bill drafted from the goods as they were goes back to its issuer to revise before it issues (as a change the
    // shipper asks): the shipper checks it again
    if (s.bl && !s.bl.doc && (s.bl.state === "checking" || s.bl.state === "approved")) {
      s.bl.state = "changes"; s.bl.revise = "goods";
      notify(st, "trade", s.bl.issuer, msg("notice.correctDetails.1", { file: { code: s.id } }),
        msg("notice.correctDetails.2"), `/trade/shipment/?id=${s.id}`, { mail: "bill_of_lading", act: "bl.draft" });
      addEvent(s, now(), renderBi(msg("history.correctDetails.1", { issuer: { org: s.bl.issuer } }), { st }), b("Sila", "Sila"));
    }
    changed.push(b("goods", "товары"));
  }
  if ((c.payment && c.payment !== s.payment) || (c.collection && c.collection !== s.collection)) {
    // a bank that issued the credit is bound by it (UCP 600, Art. 7(b), 10(a)), and one presenting a collection acts on
    // its instructions: the payment stays while either is at work
    need(!s.bank || !bankAtWork(st, s, s.bank), "bank_at_work", paymentHeld(s).en, ruOf(paymentHeld(s)));
    s.payment = c.payment ?? s.payment;
    if (s.payment === "cad") s.collection = c.collection ?? s.collection ?? "dp"; else delete s.collection;
    // financing goes with a payment through the banks against payment: another payment ends it
    if (s.financing && !financeable(s)) { delete s.financing; changed.push(b("financing", "финансирование")); }
    // the payment's own papers follow: the proforma and the credit under a credit, the draft under a collection against acceptance
    const moved = repay(st, s);
    // (the invoice is the supplier's proforma for customs with goods of no commercial value, its commercial invoice otherwise)
    nameItems(st, s);
    for (const it of moved.added) addEvent(s, now(), renderBi(msg("history.correctDetails.2", { label: { text: it.label } })), b("Sila", "Sila"));
    for (const it of moved.dropped) addEvent(s, now(), renderBi(msg("history.correctDetails.3", { label: { text: it.label } })), b("Sila", "Sila"));
    // what the supplier and the forwarder are asked for follows: a deal that now comes first, a credit or a payment to wait for
    requestsFollow(st, s, s.importer, moved);
    changed.push(b("payment", "оплата"));
  }
  if (drawn) {
    // drawn under a credit already on another file: the file takes the importer's copy of it, with the bank that issued
    // it; the sale's proforma is on that file, and the supplier is asked for what it ships and presents under it
    const o = ship(st, drawn.file), k = creditDoc(st, o)!, lc = s.checklist.find((i) => i.type === "LC" && i.owner === s.importer);
    if (lc && s.bank && s.bank !== o.bank) for (const r of st.requests) if (r.shipment === s.id && r.to === s.bank && r.keys.includes(lc.key)) { r.keys = r.keys.filter((x) => x !== lc.key); if (!r.keys.length) r.state = "done"; }
    s.drawnUnder = { file: drawn.file, ref: drawn.ref };
    const fresh = !!o.bank && s.bank !== o.bank;
    if (o.bank) { s.bank = o.bank; spaceFor(st, s, s.importer, o.bank); }
    // (a bank new to this file is asked for the financing chosen with it)
    if (fresh && s.financing) { delete s.financing.answer; financingAsked(st, s, a); }
    const pf = s.checklist.find((i) => i.rule === "P-PROFORMA" && !i.doc);
    if (pf) { s.checklist = s.checklist.filter((i) => i !== pf); for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((x) => x !== pf.key); }
    addEvent(s, now(), renderBi(msg("history.createShipment.1", { credit: { docType: "LC", short: true }, ref: { code: `${drawn.ref}` }, id: { code: `${o.id}` } }), { st, s }), nameOf(st, a), "banks");
    if (lc && k.file) submitDocument(st, a, s.id, lc.key, k.file, "member", undefined, creditEntered(k));
    changed.push(b("letter of credit", "аккредитив"));
  }
  if (c.billKind && c.billKind !== s.billKind) {
    // (bulk on a chartered vessel stays on its charter party bill of lading)
    need(!s.bulk || c.billKind === "paper", "bulk_paper", "Bulk on a chartered vessel goes under a charter party bill of lading on paper", "Навалочный груз на зафрахтованном судне идет по бумажному коносаменту на условиях чартер-партии");
    s.billKind = c.billKind;
    if (bill) bill.label = { ...DOC[transportDocType(s)].name };
    // a draft in the making follows: a sea waybill is straight to its consignee, never the shipper's order; a bill of
    // lading to order, as drafted
    // a draft eBL in the making goes: a paper bill or a sea waybill is uploaded as the line or forwarder issued it
    if (s.bl && !s.bl.doc && c.billKind !== "ebl") { delete s.bl; addEvent(s, now(), b("The draft eBL is dropped: the bill is now uploaded as issued", "Проект eBL отменен: коносамент загружается в том виде, в каком его выдал перевозчик"), nameOf(st, a)); }
    changed.push(b("transport document", "транспортный документ"));
  }
  if (telexNow) {
    if (c.telex) s.originals = { how: "telex" }; else delete s.originals;
    changed.push(b("originals", "оригиналы"));
  }
  // a telex release agreed at opening lapses with a bank holding title through the bill, or with another kind of bill
  if (s.originals?.how === "telex" && !bill?.doc && (throughBanks(s) || (s.billKind ?? "paper") !== "paper")) delete s.originals;
  if (c.origin && c.origin !== s.origin.country) {
    // the importer's own lines take it (the supplier's invoice states each line's own); the goods still leave from where
    // they did
    const from = s.origin.from ?? s.origin.country;
    // (goods of the Union now: a file waiting for its broker, or left to another party, stays as it is; one its broker
    // opened for its client it runs on, with no declaration)
    need(!withinUnion({ origin: { country: c.origin, from, ...(s.origin.freeZone ? { freeZone: true as const } : {}) } }) || ((!s.broker || s.createdBy === s.broker) && !s.awaitingBroker && !s.clearance), ...UNION_NO_BROKER);
    s.origin = { country: c.origin, ...(from !== c.origin ? { from } : {}), ...(from !== c.origin && s.origin.freeZone ? { freeZone: true as const } : {}), ...(s.origin.place ? { place: s.origin.place } : {}), ...(s.origin.locode ? { locode: s.origin.locode } : {}) };
    s.lines = s.lines.map((l) => (l.estimate ? { ...l, origin: c.origin! } : l));
    // the certificate of origin's form follows (the tariff preference's or none), and the goods' approvals by origin
    // (and the freight and insurance customs adds to the value, which goods of the Union don't need: reterms)
    const moved = recarry(st, s), goods = retariff(st, s), terms = reterms(st, s);
    moved.added.push(...goods.added, ...terms.added); moved.dropped.push(...goods.dropped, ...terms.dropped);
    for (const it of moved.added) addEvent(s, now(), renderBi(msg("history.correctDetails.5", { label: { text: it.label } })), b("Sila", "Sila"));
    for (const it of moved.dropped) addEvent(s, now(), renderBi(msg("history.correctDetails.6", { label: { text: it.label } })), b("Sila", "Sila"));
    requestsFollow(st, s, s.importer, moved);
    // and the certificate each invoice calls for under the new origin, asked of its sender with the reason
    applyInvoice(st, s);
    agenciesLeft(st, s);
    changed.push(b("country of origin", "страна происхождения"));
  }
  if (c.terms) {
    const { rule, code, next } = termsNamed(s, c.terms);
    if (next !== s.incoterm) {
      s.incoterm = next; delete s.termsFrom; delete s.termsPlace;
      if (code) s.termsCode = code; else delete s.termsCode;
      const moved = reterms(st, s);
      // (who sends the transport document follows: under EXW the buyer's own carrier issues it to the buyer; and the
      // carrier's own papers, which go through whoever contracts the carriage)
      for (const i of s.checklist) {
        const kind = st.rules.find((r) => r.id === i.rule)?.owner;
        if (isOpen(i) && !i.doc && i.owner !== s.line && (kind === "forwarder" || kind === "carriage")) i.owner = ownerOf(kind, s);
      }
      requestsFollow(st, s, s.importer, moved);
      for (const it of moved.added) addEvent(s, now(), renderBi(msg("history.correctDetails.7", { rule: { code: `${rule}` }, label: { text: it.label } })), b("Sila", "Sila"));
      for (const it of moved.dropped) addEvent(s, now(), renderBi(msg("history.correctDetails.8", { rule: { code: `${rule}` }, label: { text: it.label } })), b("Sila", "Sila"));
      changed.push(b("delivery terms", "условия поставки"));
    }
  }
  if (c.exporter && c.exporter !== s.exporter && (untouched(s, s.exporter) || gone(s.exporter))) {
    // (in place of one Sila removed, every document the supplier sends is asked of the new one: a seller's documents are
    // its own; what the removed one sent stays in the file's record)
    if (gone(s.exporter)) for (const i of s.checklist) if (i.owner === s.exporter && i.doc) { delete i.doc; i.state = "to_submit"; delete i.returnedBy; delete i.returnedAt; }
    swap(s.exporter, c.exporter);
    // the goods ship from where the supplier is unless the file says otherwise: one in another country, named before a
    // loading place or a transport document is in, takes where they ship from with it
    const oldAt = st.orgs[s.exporter]?.country, newAt = st.orgs[c.exporter]?.country;
    if (oldAt && newAt && oldAt !== newAt && (s.origin.from ?? s.origin.country) === oldAt && !s.origin.place && !s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && !!i.doc)) {
      const { from: _was, freeZone: _fz, ...rest } = s.origin;
      s.origin = { ...rest, ...(newAt !== s.origin.country ? { from: newAt } : {}) };
    }
    s.exporter = c.exporter; ask(c.exporter); changed.push(b("supplier", "поставщик"));
  }
  if (c.forwarder !== undefined && (c.forwarder ?? undefined) !== s.forwarder && (!s.forwarder || untouched(s, s.forwarder))) {
    const next = c.forwarder ?? undefined, was = s.forwarder;
    // a forwarder in Russia acts as the agent at arrival too, as at opening: the new one takes the place of the one it
    // replaces there, or the place one that declined left empty (without a forwarder, the line's agent handles arrival)
    const asAgent = hasAgent(s.mode) && (!s.agent || s.agent === was);
    if (was) swap(was, next ?? s.exporter);
    s.forwarder = next;
    if (asAgent) s.agent = next && isHome(st.orgs[next]?.country) ? next : undefined;
    // what a forwarder issues follows it: the transport document, the freight invoice under E and F terms, and as the
    // agent at arrival the delivery order (with no agent, the broker collects it)
    for (const i of s.checklist) {
      const kind = st.rules.find((r) => r.id === i.rule)?.owner;
      if (isOpen(i) && !i.doc && (kind === "forwarder" || kind === "freight" || kind === "carriage" || (kind === "agent" && asAgent))) i.owner = ownerOf(kind, s);
    }
    if (next) ask(next);
    changed.push(b("forwarder", "экспедитор"));
  }
  if (c.agent) {
    const next = partyFor(st, c.agent, "carrier", s.mode);
    need(next && (st.orgs[next].kind === "carrier" || next === s.forwarder), "no_agent", "Name the agent at arrival: one on Sila, or its company and e-mail", "Укажите агента в месте прибытия: из Sila или по названию компании и электронной почте");
    if (next !== s.agent) {
      // the old agent's link stops asking for them (a forwarder keeps what else it owes); the new one gets its own,
      // told what it issues and when: the delivery order, once the goods arrive
      moveAgent(st, s, next, a.org);
      fresh.add(next);
      changed.push(lowerAgent(s.mode));
    }
  }
  const was = s.broker;
  // the importer's choice of its broker is put to the broker, as each shipment is the broker's to accept or decline: the
  // file stays with the one it has until then (askBroker tells the broker and records it)
  const putTo = !!c.broker && c.broker !== s.broker && a.org !== c.broker && engaged(st, s.importer, c.broker);
  if (putTo && !(s.awaitingBroker === c.broker && s.brokerAskedAt)) askBroker(st, a, s, c.broker!);
  if (!putTo && c.broker && c.broker !== s.broker && inForce(st, s.importer, c.broker)) {
    giveToBroker(st, s, c.broker);
    notify(st, "broker", c.broker, msg("notice.createShipment.1", { org: { org: s.importer } }), fileLine(s), `/broker/file/?id=${s.id}`, { mail: "new_file" });
    changed.push(b("broker", "таможенный представитель"));
  }
  if (c.awaiting && c.awaiting !== s.awaitingBroker) {
    s.awaitingBroker = c.awaiting;
    delete s.brokerAskedAt;
    changed.push(b("broker", "таможенный представитель"));
  }
  if (put) putOrderChange(st, a, s, put);
  if (!changed.length) return;
  recheck(st, s);
  reviewMoved(st, s);
  // a declaration prepared from the file as it was is prepared again from the corrected one: back to be prepared, with
  // what changed said to its broker (the authorised signatory approves it on the file as it now stands)
  const onSheet = ["goods", "payment", "delivery terms", "country of origin", "supplier", "transport document", "originals", "letter of credit"];
  const reprepare = s.declaration.state === "draft" && changed.some((x) => onSheet.includes(x.en));
  if (reprepare) {
    eachDeclaration(s, (d) => (d.state === "draft" ? { ...d, state: "not_ready", preparedBy: undefined, preparedAt: undefined } : d));
    addEvent(s, now(), b("The declaration is to be prepared again: the file's details changed after it was prepared", "Декларацию нужно подготовить заново: данные досье изменились после ее подготовки"), b("Sila", "Sila"), "gov");
  }
  // (the goods' codes, each one changed from what to what: a classification is on record by its codes, never only by the
  // goods' new name; run G, 10 November: the broker's change read "Details corrected: goods")
  const recoded = before.codes.length === s.lines.length ? s.lines.map((l, i) => [before.codes[i], l.hs] as const).filter(([x, y]) => x !== y) : [];
  const codesWas = listIn(recoded.map(([x]) => dotted(x)), "en", { and: false }), codesNow = listIn(recoded.map(([, y]) => dotted(y)), "en", { and: false });
  const list = { en: listIn(changed.map((x) => x.en), "en", { and: false }), ru: listIn(changed.map((x) => ruOf(x)), "ru", { and: false }) };
  const recodedIn = recoded.length ? b(`; ${recoded.length > 1 ? "codes" : "code"} ${codesWas} → ${codesNow}`, `; ${recoded.length > 1 ? "коды" : "код"} ${codesWas} → ${codesNow}`) : b("");
  addEvent(s, now(), renderBi(msg("history.correctDetails.9", { list: { text: list }, recodedIn: { text: recodedIn } })), nameOf(st, a));
  // each party hears what concerns it, each change from what to what: the goods, the terms and the parties go to
  // everyone on the file, the importer's choice of broker to the brokers alone (the one it goes to hears of the file)
  const none = b("none", "никто"), name = (id?: string) => (id ? orgName(st, id) : none);
  const pay = (k?: Payment) => PAYMENTS.find((x) => x.k === k)?.name ?? b("not set", "не задано");
  const billName = (k?: BlKind) => BILL_KINDS.find((x) => x.k === k)?.name ?? b("not set", "не задано");
  // (a line from a value to the same value isn't a change: a code changed under the same heading keeps the goods' name,
  // and read "Goods: Flags and paving, hearth or wall tiles → Flags and paving, hearth or wall tiles"; manual run E1)
  const line = changeLine;
  const lines = (which: "shared" | "all") => [
    changed.some((x) => x.en === "goods") && line(b("Goods", "Товары"), before.goods, s.goods),
    recoded.length > 0 && line(b(recoded.length > 1 ? "Tariff codes" : "Tariff code", recoded.length > 1 ? "Коды ТН ВЭД" : "Код ТН ВЭД"), b(codesWas), b(codesNow)),
    changed.some((x) => x.en === "payment") && line(b("Payment", "Оплата"), pay(before.payment), pay(s.payment)),
    changed.some((x) => x.en === "transport document") && line(b("Transport document", "Транспортный документ"), billName(before.billKind), billName(s.billKind)),
    changed.some((x) => x.en === "originals") && line(b("Original bills of lading", "Оригиналы коносаментов"), before.telex ? TELEX : b("by courier", "курьером"), s.originals?.how === "telex" ? TELEX : b("by courier", "курьером")),
    changed.some((x) => x.en === "letter of credit") && b(`Drawn under letter of credit ${s.drawnUnder?.ref}`, `По аккредитиву ${s.drawnUnder?.ref}`),
    changed.some((x) => x.en === "country of origin") && line(b("Country of origin", "Страна происхождения"), land(before.origin), land(s.origin.country)),
    changed.some((x) => x.en === "supplier") && line(b("Supplier", "Поставщик"), name(before.exporter), name(s.exporter)),
    changed.some((x) => x.en === "forwarder") && line(b("Forwarder", "Экспедитор"), name(before.forwarder), name(s.forwarder)),
    changed.some((x) => x.en === lowerAgent(s.mode).en) && line(agentRoleOf(st, s), name(before.agent), name(s.agent)),
    which === "all" && changed.some((x) => x.en === "broker") && line(b("Customs broker", "Таможенный представитель"), name(before.broker), name(s.broker ?? s.awaitingBroker)),
    which === "all" && reprepare && b("Declaration: prepared → to prepare again, from the corrected file", "Декларация: подготовлена → подготовить заново по исправленному досье"),
  ].filter((x): x is Bi => !!x);
  const shared = changed.filter((x) => x.en !== "broker"), brokers = [...new Set([was, s.broker].filter((x): x is string => !!x))];
  // (the act whole in the title; the line the file, and the list what changed: the line said the title again)
  const title = fileTitle(s, renderBi(msg("title.correctDetails.1", { actor: { org: a.org, role: true } }), { st, s }));
  const by = fileLine(s);
  const tell = (org: string, which: "shared" | "all") => {
    if (doneOnLink(st, s, org)) return;
    // the broker it was taken from reads that, not the correction: the file is no longer its to read
    if (org === was && was !== s.broker) toldTaken(st, s, org, fragment(msg("act.correctDetails.1", { actor: { org: a.org, role: true } }), { st, s }));
    else notify(st, wsOf(st, org), org, title, by, fileHref(wsOf(st, org), s.id), { mail: "update", lines: lines(which) });
  };
  // (a classification alone is told on the importer's side: the supplier, its forwarder and the carrier send nothing new)
  const onlyClassified = classified && changed.every((x) => x.en === "goods");
  if (shared.length) for (const p of new Set(partiesOf(s))) if (p !== a.org && !brokers.includes(p) && !fresh.has(p) && !(via === "agreed" && p === s.exporter) && !(onlyClassified && p !== s.importer)) tell(p, "shared");
  for (const p of brokers) if (p !== a.org && (p === was || shared.length)) tell(p, "all");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.correctDetails.1", { list: { text: list }, id: { code: `${s.id}` } })));
}

/** How the goods travel, as changed after opening. */
export type Carriage = { mode?: Mode; post?: string; bulk?: boolean; multimodal?: boolean; handover?: boolean; inUnion?: boolean };

/**
 * How the goods travel, stated after opening by the party that knows it, while the transport document is still to come.
 * The importer (or the broker that opened the file) changes the mode and the post; bulk on a chartered vessel, and one
 * multimodal bill by road, are stated by the importer, by the seller from its link where it contracts the carriage (C and
 * D terms), or by the forwarder that issues the transport document. Under a credit already in, the transport document
 * is the credit's: it changes by an amendment to the credit. The transport document and what goes with it follow, each
 * party's request with them, and everyone on the file hears it.
 */
export function setCarriage(st: State, a: Actor, shipId: string, c: Carriage) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(s.declaration.state === "not_ready" || s.declaration.state === "draft", "declared", "The declaration is approved: the file stays as declared", "Декларация утверждена: досье зафиксировано в задекларированном виде");
  const moving = (c.mode !== undefined && c.mode !== s.mode) || (c.post !== undefined && c.post !== s.post);
  // (a change of truck is the importer's and its broker's to mark, policy.ts canMarkHandover)
  const onlyHandover = c.handover !== undefined && [c.mode, c.post, c.bulk, c.multimodal].every((x) => x === undefined);
  if (onlyHandover) need(canMarkHandover(st, s, a), "not_yours", "The importer or its customs broker marks a change of truck on the way", "Перецепку в пути отмечает импортер или его таможенный представитель");
  else need(canSetCarriage(st, s, a) && (!moving || amends(st, s, a)), "not_yours", "Whoever opened the file states how the goods travel: the importer, or the broker that opened it for its client", "Вид перевозки указывает тот, кто открыл досье: импортер или таможенный представитель, открывший его для клиента");
  // (the transport document in, the goods travel as it says: only the post changes, by the importer, until they arrive, where the
  // consignee re-forwards them within the country, SMGS Art. 25, or a carrier diverts a sea consignment to another port)
  const inDoc = shipped(s) || s.bl?.state === "issued";
  // (a change of truck on the way is known as the truck travels: said any time before the declaration, the transport
  // document and the credit's terms unchanged by it; КДПГ ст. 34)
  need(onlyHandover || s.payment !== "lc" || !creditOf(st, s), "credit_in", "The letter of credit states the transport document: it changes by an amendment to the credit", "Транспортный документ указан в аккредитиве: он меняется изменением аккредитива");
  const mode = c.mode ?? s.mode, noPost = withinUnion(s) && !viaThird({ mode, origin: s.origin }), post = noPost ? "" : c.post ?? (mode === s.mode ? s.post : ""), at = POSTS[post], from = s.origin.from ?? s.origin.country;
  need(noPost || postBy(post, mode), "post_mode", "That post doesn't take goods arriving that way: pick one for how they travel", "Этот таможенный пост не принимает товары с таким видом транспорта: выберите пост по виду перевозки");
  need(!!(c.multimodal ?? s.multimodal) || postTakes(post, from), "post_border", at?.mode === "rail" ? "Goods by rail from there come in at another rail crossing" : "Goods by road from there come in at another border", at?.mode === "rail" ? "Железнодорожные грузы оттуда ввозятся через другой пункт пропуска" : "Автомобильные грузы оттуда ввозятся через другой пункт пропуска");
  const rule = incotermOf(s.incoterm).rule as keyof typeof INCOTERM_RULES;
  need(mode === "sea" || !INCOTERM_RULES[rule]?.seaOnly, "terms_by_sea", `Under ${rule} the goods go by sea: correct the delivery terms first`, `По ${rule} товары идут морем: сначала исправьте условия поставки`);
  need(mode === "sea" || s.clearance?.as !== "line", "line_by_sea", "A shipping line arranges the clearance of goods by sea", "Поручить таможенное оформление судоходной линии можно только при морской перевозке");
  const bulk = c.bulk ?? (mode === "sea" && !!s.bulk), multimodal = c.multimodal ?? (multimodalTo(mode) && !!s.multimodal);
  // (or brought to the post the document names, policy.ts redirectTo)
  const to = redirectTo(st, s, a), sameWay = mode === s.mode && bulk === !!s.bulk && multimodal === !!s.multimodal;
  need(!inDoc || onlyHandover || (sameWay && (to === "any" || to.includes(post))), "transport_in", `The ${lowerFirst(transportName(s).en)} is in: the goods travel as it says`, `Документ «${ruOf(transportName(s))}» получен: товары перевозятся так, как в нем указано`);
  need(!c.multimodal || multimodalTo(mode), "multimodal_road", "A multimodal bill of lading carries the goods by sea to a port abroad and on by road: the file arrives by road", "Мультимодальный коносамент охватывает перевозку морем до порта за рубежом и далее автотранспортом: досье прибывает автотранспортом");
  need(!bulk || (mode === "sea" && (s.billKind ?? "paper") === "paper"), "bulk_paper", "Bulk on a chartered vessel goes by sea, under a charter party bill of lading on paper", "Навалочный груз на зафрахтованном судне идет морем, по бумажному коносаменту на условиях чартер-партии");
  const handover = (c.handover ?? !!s.handover) && mode === "land" && !multimodal;
  need(!c.handover || handover, "handover_road", "A change of truck on the way is said of goods by road under the consignment note", "Перецепка указывается для автоперевозки по CMR-накладной");
  const inUnion = handover && (c.inUnion ?? !!s.handoverInUnion);
  const was = { mode: s.mode, post: s.post, bulk: !!s.bulk, multimodal: !!s.multimodal, handover: !!s.handover, inUnion: !!s.handoverInUnion, way: carriageName(s) };
  if (mode === was.mode && post === was.post && bulk === was.bulk && multimodal === was.multimodal && handover === was.handover && inUnion === was.inUnion) return;
  if (mode !== s.mode) {
    s.mode = mode;
    // a bill of lading is the sea's: its kind, a draft eBL, the line asked to issue it and a telex release agreed go
    if (mode !== "sea") { delete s.billKind; if (s.bl) delete s.bl; delete s.line; delete s.originals; }
    // the agent at arrival is the carrier's: the new carriage has its own (a forwarder in Russia stays, where one acts)
    if (s.agent && (s.agent !== s.forwarder || !hasAgent(mode))) {
      const old = s.agent;
      delete s.agent;
      for (const i of s.checklist) if (isOpen(i) && !i.doc && agentItem(st, i)) i.owner = ownerOf("agent", s);
      for (const r of st.requests) if (r.shipment === s.id && r.to === old && r.state === "open") { r.keys = r.keys.filter((k) => s.checklist.find((i) => i.key === k)?.owner === old); if (!r.keys.length) r.state = "done"; }
    }
  }
  s.post = post;
  // a place Sila filled when the file opened (files before 9 November: the post's name) follows the carriage, by the
  // rule's place (catalog.ts openingPlace); a place the parties named stays theirs
  const terms = incotermOf(s.incoterm), oldAt = POSTS[was.post];
  const filled = s.termsFrom === "opening" || (!s.termsFrom && !!oldAt && /^[CD]/.test(terms.rule) && terms.place === oldAt.name.en);
  const place = filled && (post !== was.post || mode !== was.mode) ? openingPlace(s.incoterm, mode, post, st.orgs[s.importer]) : undefined;
  const termsMoved = !!place && place.place.en !== terms.place, termsWere = termsWords(s);
  if (termsMoved) {
    s.incoterm = `${terms.rule} ${place.place.en}`; s.termsFrom = "opening"; s.termsPlace = place.place;
    if (place.locode) s.termsCode = place.locode; else delete s.termsCode;
  }
  if (bulk) s.bulk = true; else delete s.bulk;
  if (multimodal) s.multimodal = true; else delete s.multimodal;
  if (handover) s.handover = true; else delete s.handover;
  if (inUnion) s.handoverInUnion = true; else delete s.handoverInUnion;
  // (by rail to a station inland the goods come on in customs transit, as on opening)
  // (and no longer where the new post is not inland, unless a transit declaration came in)
  if (at?.inland) s.transit = true; else if (!s.checklist.some((i) => i.type === "ENTRYDECL" && !!i.doc)) delete s.transit;
  const moved = recarry(st, s), goods = retariff(st, s);
  moved.added.push(...goods.added); moved.dropped.push(...goods.dropped);
  // a document the new carriage asks of the agent at arrival goes to it, or to the broker until one is named
  for (const i of moved.added) if (agentItem(st, i)) i.owner = ownerOf("agent", s);
  for (const it of moved.added) addEvent(s, now(), renderBi(msg("history.setCarriage.1", { label: { text: it.label } })), b("Sila", "Sila"));
  for (const it of moved.dropped) addEvent(s, now(), renderBi(msg("history.setCarriage.2", { label: { text: it.label } })), b("Sila", "Sila"));
  requestsFollow(st, s, s.importer, moved);
  recheck(st, s);
  reviewMoved(st, s);
  const way = carriageName(s);
  const lines = [
    (was.mode !== s.mode || was.post !== s.post) && b(`Arrives: ${POSTS[was.post]?.name.en ?? was.post} → ${postName(s.post).en}`, `Прибытие: ${POSTS[was.post] ? ruOf(POSTS[was.post].name) : was.post} → ${ruOf(postName(s.post))}`),
    way.en !== was.way.en && b(`${was.way.en} → ${way.en}`, `${was.way.ru ?? was.way.en} → ${way.ru ?? way.en}`),
    termsMoved && b(`Terms: ${termsWere.en} → ${s.incoterm}`, `Условия: ${ruOf(termsWere)} → ${s.incoterm}`),
    // (the documents it adds and drops are what the others act on: as the history says them, without the heading again)
    moved.added.length > 0 && renderBi(msg("notice.setCarriage.3", { labels: { list: moved.added.map((it) => ({ text: it.label, noun: true as const })), join: "bare" } })),
    moved.dropped.length > 0 && renderBi(msg("title.applyRules.notNeeded", { label: { text: { en: listIn(moved.dropped.map((it) => lowerFirst(it.label.en)), "en", { and: false }), ru: listIn(moved.dropped.map((it) => lowerFirstRu(ruOf(it.label))), "ru", { and: false }) } } })),
  ].filter((x): x is Bi => !!x);
  addEvent(s, now(), renderBi(msg("history.setCarriage.how", { lines: { list: lines.map((x) => ({ text: x })), join: "semi" } })), nameOf(st, a));
  for (const p of new Set(partiesOf(s))) if (p !== a.org && !doneOnLink(st, s, p))
    // (each change once: the lines say them, in the notice and the e-mail alike; the line said them again before it)
    notify(st, wsOf(st, p), p, msg("notice.setCarriage.1", { file: { code: s.id } }), msg("notice.setCarriage.2", { who: { org: a.org, role: true } }), fileHref(wsOf(st, p), s.id), { mail: "update", lines });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.setCarriage.1", { id: { code: `${s.id}` } })));
}

/** How the goods travel, in words: by sea in containers, in bulk on a chartered vessel, by air, by road under one multimodal bill. */
function carriageName(s: Pick<Shipment, "mode" | "bulk" | "multimodal" | "handover" | "handoverInUnion">): Bi {
  if (s.mode === "sea") return s.bulk ? b("In bulk on a chartered vessel", "Навалом на зафрахтованном судне") : b("By sea in containers", "Морем в контейнерах");
  if (s.mode === "air") return b("By air", "Воздухом");
  if (s.mode === "rail" && !s.multimodal) return b("By rail, under the SMGS consignment note", "Железной дорогой по накладной СМГС");
  if (s.multimodal) return b("Under one multimodal bill of lading from origin", "По одному мультимодальному коносаменту от места отправления");
  return s.handover ? (s.handoverInUnion ? b("By road, under the consignment note, with a change of truck after entering the Union", "Автотранспортом по CMR-накладной, с перецепкой после въезда в ЕАЭС") : b("By road, under the consignment note, with a change of truck before the Union's border", "Автотранспортом по CMR-накладной, с перецепкой до границы ЕАЭС")) : b("By road, under the truck's consignment note", "Автотранспортом по CMR-накладной");
}

/**
 * A paper bill of lading no bank holds title through: whoever holds its full set of originals has the carrier release it
 * by telex instead of sending them, surrendering them at the carrier's office at origin, as it agrees with the buyer
 * (usually once paid). No original goes to the importer then; the agent at arrival issues the delivery order on its
 * carrier's release.
 */
export function releaseByTelex(st: State, a: Actor, shipId: string, ref = "") {
  const s = ship(st, shipId);
  need(canReleaseByTelex(st, s, a), "not_yours", "Only whoever holds the original bills of lading has them released by telex, while they are still with it and no bank holds title through them", "Телекс-релиз оформляет только держатель оригиналов коносамента, пока они у него и право на них не держит банк");
  const no = ref.trim().slice(0, 80);
  s.originals = { ...s.originals!, how: "telex", ...(no ? { ref: no } : {}) };
  const imp = orgName(st, s.importer), agent = s.agent ? orgName(st, s.agent) : agentOf(st, s);
  addEvent(s, now(), renderBi(msg("history.releaseByTelex.surrendered", { from: { org: a.org, role: true }, ref: { code: refIn(no) } }), { st, s }), nameOf(st, a));
  const title = fileTitle(s, renderBi(msg("title.releaseByTelex.1", { from: { org: a.org, role: true }, bill: { docType: "BL" } }), { st, s }));
  for (const p of [...new Set([s.importer, s.broker].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))])
    notify(st, wsOf(st, p), p, title, p === s.importer ? msg("notice.releaseByTelex.2", { agent: { text: agent }, order: { docType: "DO" } })
      : msg("notice.releaseByTelex.3", { imp: { text: imp }, agent: { text: agent }, order: { docType: "DO" } }), fileHref(wsOf(st, p), s.id), { mail: "update" });
  if (s.agent && st.orgs[s.agent] && s.agent !== a.org)
    notify(st, wsOf(st, s.agent), s.agent, title, msg("notice.releaseByTelex.1", { order: { docType: "DO" }, imp: { text: imp } }), fileHref(wsOf(st, s.agent), s.id), { mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.releaseByTelex.1", { bill: { docType: "BL" }, id: { code: `${s.id}` } }), { st, s }));
}

export function setShared(st: State, a: Actor, shipId: string, shared: boolean) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canShare(st, a, s), "not_consented", "Only the importer, or its broker where the appointment consents, sends a file to customs", "Досье в таможню направляет только импортер или его таможенный представитель, если это допускает договор");
  if (shared) delete s.customs.declined; else s.customs.declined = true;
  // the consent given as the file opened, to send it as the broker accepts, withdrawn before they do
  if (!shared && s.customs.shareOnAccept && !s.customs.shared) {
    delete s.customs.shareOnAccept;
    addEvent(s, now(), b("Not to go to customs when the broker accepts", "Не направлять в таможню после принятия таможенным представителем"), nameOf(st, a), "gov");
    return;
  }
  if (s.customs.shared === shared) return;
  s.customs.shared = shared;
  if (shared) { s.customs.sharedAt = now(); s.customs.sharedBy = a.person; }
  addEvent(s, now(), shared ? b("To customs before arrival", "В таможню до прибытия") : b("Withdrawn from customs", "Отозвано из таможни"), nameOf(st, a), "gov");
  // only a desk the file had reached hears of it again, or that it is withdrawn; consent alone sends nothing
  const reached = [...(s.customs.reachedAt ? [CUSTOMS] : []), ...(s.customs.agencies ?? [])];
  for (const o of reached) {
    const ws = o === CUSTOMS ? "customs" : "agency", href = o === CUSTOMS ? "/customs/" : "/agency/";
    if (shared) notify(st, ws, o, msg("notice.setShared.1", { org: { org: a.org, role: true }, file: { code: s.id } }), fileLine(s), o === CUSTOMS ? `/customs/pack/?id=${s.id}` : `/agency/file/?id=${s.id}`, { ...(o === CUSTOMS ? { post: s.post } : {}) });
    else notify(st, ws, o, msg("notice.setShared.2", { org: { text: b(`${orgName(st, a.org).en}`, `${orgName(st, a.org).ru ?? orgName(st, a.org).en}`) }, file: { code: s.id } }), msg("notice.setShared.3"), href, { ...(o === CUSTOMS ? { post: s.post } : {}) });
  }
  audit(st, a, wsOf(st, a.org), shared ? renderBi(msg("audit.setShared.1", { id: { code: `${s.id}` } })) : renderBi(msg("audit.setShared.2", { id: { code: `${s.id}` } })));
}

/** The name a party has on a file, for a release: its role there, or (customs) the post. */
export function partyName(st: State, s: Shipment, org: string): Bi {
  if (org === CUSTOMS) return customsAt(s.post);
  return st.orgs[org]?.short ?? b("—");
}

/**
 * Release documents on a file to the parties tagged (docs/adr/0014): by the importer, or by its broker to customs and
 * the agencies where the appointment consents. Each document at its version; each party hears what is new to it.
 * Releasing to customs shares the file with its post. `plan`: in one act, each document to its own parties (the
 * documents waiting, each to the parties that use it), instead of every document to every party tagged.
 */
export function releaseDocuments(st: State, a: Actor, shipId: string, to: string[], docs: string[], plan?: { doc: string; to: string[] }[]) {
  sendDocs(st, a, ship(st, shipId), to, docs, plan, false);
}

/**
 * A party that had a document hears a new version of it replaces the one it has, with what changed (the owner, 7
 * November; manual run M8 F110): sent on by the importer, or straight from its sender to the broker that has each
 * document as it comes in (the owner, 21 December 2026, R2-43). `from`, the company that sent it on.
 */
function tellReplaced(st: State, s: Shipment, o: string, from: string, was: Doc, one: Doc, what: Bi) {
  const changed = versionChanges(was, one, s.mode);
  if (byLink(st, o)) requestOf(st, s, o, s.importer);
  notify(st, wsOf(st, o), o, fileTitle(s, renderBi(msg("title.sendCorrected.one", { from: { org: from, role: true }, what: { text: what, noun: true } }), { st, s })),
    changed ? renderBi(msg("act.sendDocs.3", { changed: { text: changed } })) : b("It replaces the one you have, with the same details.", "Он заменяет имеющийся у вас, с теми же данными."), fileHref(wsOf(st, o), s.id), { mail: "released" });
}

/** A release, by hand or (`auto`) as the documents came in on a file set to send automatically. */
function sendDocs(st: State, a: Actor, s: Shipment, to: string[], docs: string[], plan: { doc: string; to: string[] }[] | undefined, auto: boolean) {
  const targets = releaseTargets(st, a, s);
  const tags = [...new Set(to)], ids = [...new Set(docs)];
  const on = docsOn(s);
  // a declared file sends only answers to what customs or an agency asked on the declaration, to the body that asked
  const answers = (d: string) => s.checklist.some((i) => i.doc === d && !!i.question);
  if (!isClosed(s) || !ids.every(answers) || !tags.every((o) => isGov(st, o))) stillOpen(s);
  need(targets.length, "not_releaser", "Only the importer sends documents on (its broker, to customs and the agencies, where the appointment consents)", "Документы дальше направляет только импортер (его таможенный представитель — в таможню и контролирующие органы, если это допускает договор)");
  need(tags.length && ids.length, "nothing_to_release", "Pick the documents and whom to send them to", "Выберите документы и получателей");
  const early = tags.find((o) => getsLater(st, s, o));
  const set = commercialSet(s);
  const when = early === CUSTOMS ? renderBi(msg("act.sendDocs.1", { many: { key: set.many ? "yes" : "no" }, set: { text: set } }))
    : early ? agencyWhen(st.orgs[early]) : undefined;
  need(!when, "not_yet", when?.en ?? "");
  need(tags.every((o) => targets.includes(o)), "not_a_party", "Documents go only to the parties the file names", "Документы направляются только сторонам, указанным в досье");
  need(ids.every((d) => on.includes(d) && seesDoc(st, s, a.org, d)), "not_your_document", "Send only documents on the file that you see", "Направляйте только документы досье, которые вы видите");
  // each party gets only the documents it uses (view.ts needsDoc): a party that uses none of them isn't sent any
  const idle = tags.find((o) => !ids.some((d) => needsDoc(st, s, o, d)));
  need(!idle, "not_used_by_gov", `${idle ? partyName(st, s, idle).en : ""} doesn't use these documents`, `${idle ? ruOf(partyName(st, s, idle)) : ""} не использует эти документы`);
  const route = plan?.length ? new Map(plan.map((x) => [x.doc, new Set(x.to)])) : undefined;
  need(!plan?.length || plan.every((x) => ids.includes(x.doc) && x.to.every((o) => tags.includes(o))) && ids.every((d) => route!.has(d)), "plan_mismatch",
    "Each document goes to parties the release names", "Каждый документ направляется сторонам, указанным при отправке");
  const sends = new Map(tags.map((o) => [o, ids.filter((d) => needsDoc(st, s, o, d) && (!route || route.get(d)!.has(o)))]));
  const fresh = new Map(tags.map((o) => [o, sends.get(o)!.filter((d) => !seesDoc(st, s, o, d))]));
  if (![...fresh.values()].some((x) => x.length)) return;
  // one release for each set of documents and the parties it goes to (the importer's bank apart: what goes to it lasts
  // as long as its space on the file, as what the importer shared with it does)
  const groups = new Map<string, { to: string[]; docs: string[]; until?: string }>();
  for (const o of tags) {
    const xs = sends.get(o)!, until = st.orgs[o]?.kind === "bank" ? bankSpace(st, s, o)?.until : undefined, k = `${xs.join("|")}${st.orgs[o]?.kind === "bank" ? `#${o}` : ""}`;
    const g = groups.get(k) ?? { to: [], docs: xs, ...(until ? { until } : {}) }; g.to.push(o); groups.set(k, g);
  }
  for (const g of groups.values()) s.releases = [...(s.releases ?? []), { id: uid("RL"), at: now(), org: a.org, by: a.person, to: g.to, docs: g.docs, ...(g.until ? { until: g.until } : {}), ...(auto ? { auto: true as const } : {}) }];
  // (the body a document is named after reads it without its own name: Rosselkhoznadzor "Import permit", not "Import permit (Rosselkhoznadzor)")
  // (and one Sila doesn't know by its kind, by the name it was asked by)
  const named = (d: string, to?: string) => {
    const n = docNamed(s, st.docs[d]), o = to ? st.orgs[to] : undefined;
    return o && [o.short.en, o.name.en].some((x) => n.en.endsWith(` (${x})`)) ? b(n.en.replace(/ \([^)]*\)$/, ""), ruOf(n).replace(/ \([^)]*\)$/, "")) : n;
  };
  // (a list in one line: "Commercial invoice, bill of lading", never "…, Bill of lading", run K3's e-mails)
  // (two of a kind, each by its number: customs' notice of a file with two suppliers' invoices read "Broker appointment,
  // commercial invoice, commercial invoice", the walks of 14 November)
  const names = (xs: string[], to?: string) => {
    const ns = xs.map((d) => named(d, to)), twice = (n: Bi) => ns.filter((m) => m.en === n.en).length > 1;
    return listBi(ns.map((n, i) => { const no = st.docs[xs[i]].number; return twice(n) && no ? fragment(msg("act.sendDocs.2", { n: { text: n }, no: { code: `${no}` } })) : n; }), { things: true, and: false });
  };
  // the same documents as typed values, for a sentence that names them inside it (two of a kind, each by its number)
  const docRefs = (xs: string[]): RefOf["list"] => {
    const ns = xs.map((d) => docNamed(s, st.docs[d]).en);
    return { list: xs.map((d, i) => ({ doc: d, ...(ns.filter((m) => m === ns[i]).length > 1 && st.docs[d].number ? { numbered: true as const } : {}) })), join: "bare" };
  };
  const parties = listBi(tags.map((o) => partyName(st, s, o)));
  // what went out: only the documents someone received
  const out = [...new Set([...groups.values()].flatMap((g) => g.docs))];
  const n = out.length, count = countOf("document", n, "obj");
  const verb = auto ? b("Sent automatically", "Отправлено автоматически") : b("Sent", "Отправлено");
  // one step for what went to the trade's parties, and one for what went to customs and the agencies, which is the
  // importer's side's and theirs to read (view.ts seesGovSide)
  const step = (who: string[], audience?: "gov") => {
    const gs = [...groups.values()].map((g) => ({ to: g.to.filter((o) => who.includes(o)), docs: g.docs })).filter((g) => g.to.length && g.docs.length);
    if (!gs.length) return;
    const docs = [...new Set(gs.flatMap((g) => g.docs))], k = docs.length;
    const cnt = counted("document", k, "obj"), how = { key: auto ? "yes" : "no" };
    const to = (xs: string[]) => ({ text: listBi(xs.map((o) => partyName(st, s, o))) });
    // (the documents as typed values: inside the sentence each reads in lower case, as the catalogue places it; manual
    // run 5, M73: "…: Certificate of analysis, commercial invoice")
    const said = gs.length === 1 ? msg("history.sent", { auto: how, count: cnt, to: to(gs[0].to), docs: docRefs(docs) })
      : msg("history.sentEach", { auto: how, count: cnt, groups: { list: gs.map((g) => ({ msg: msg("history.sentTo", { to: to(g.to), docs: docRefs(g.docs) }) })), join: "semi" } });
    addEvent(s, now(), renderBi(said, { st, s }), auto ? orgName(st, a.org) : nameOf(st, a), audience);
  };
  step(tags.filter((o) => !isGov(st, o)));
  step(tags.filter((o) => isGov(st, o)), "gov");
  // sending to customs or an agency is the importer's consent to their seeing the file before arrival
  if (tags.some((o) => o === CUSTOMS || st.orgs[o]?.kind === "agency") && !s.customs.shared) s.customs = { ...s.customs, shared: true, sharedAt: now(), sharedBy: a.person };
  let readyWith: { by: Bi; n: number; names: Bi } | undefined;
  for (const [o, xs] of fresh) {
    if (!xs.length) continue;
    // customs and the agencies: the file reaches them with these documents, one notice; later ones show on their desk
    if (o === CUSTOMS) { reachCustoms(st, s, names(xs)); continue; }
    if (st.orgs[o]?.kind === "agency") { reachAgency(st, s, o, names(xs, o)); continue; }
    // (one replacing a version this party had: said as a correction, with what changed, as the importer hears it; the
    // owner, 7 November; manual run M8 F110, the broker and forwarder read only "sent you the commercial invoice")
    const one = xs.length === 1 ? st.docs[xs[0]] : undefined, was = one?.supersedes ? st.docs[one.supersedes] : undefined;
    if (one && was && seesDoc(st, s, o, was.id)) { tellReplaced(st, s, o, a.org, was, one, named(xs[0])); continue; }
    // (to the broker, documents that make the file ready to declare go in that notice, after this loop: one e-mail)
    if (o === s.broker && brokerToBeTold(st, s)) { readyWith = { by: b(orgName(st, a.org).en, ruOf(orgName(st, a.org))), n: xs.length, names: { en: lowerFirst(names(xs).en), ru: lowerFirstRu(ruOf(names(xs))) } }; continue; }
    const title = fileTitle(s, renderBi(xs.length === 1 ? msg("title.sendCorrected.doc", { from: { org: a.org, role: true }, what: { text: named(xs[0]), noun: true } }) : msg("title.sendCorrected.docs", { from: { org: a.org, role: true }, count: counted("document", xs.length, "obj") }), { st, s }));
    // a party that works from links gets one for the file if it has none (a line asked only to look)
    if (byLink(st, o)) requestOf(st, s, o, s.importer);
    // (one document is named by the title already: its line says the file, never the name again; several, their names)
    notify(st, wsOf(st, o), o, title, xs.length === 1 ? fileLine(s) : names(xs), fileHref(wsOf(st, o), s.id), { mail: "released" });
  }
  for (const d of ids) answerWith(st, s, d);
  // what reached the broker may make the file ready for it; what went only to others leaves it as it was (it heard)
  if (s.broker && fresh.get(s.broker)?.length) tellBrokerIfReady(st, s, undefined, readyWith);
  reviewMoved(st, s, fresh.get(CUSTOMS) ?? []);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendDocs.1", { verb: { text: verb }, count: { text: count }, id: { code: `${s.id}` }, parties: { text: parties } })));
}

/**
 * A file the importer set to send automatically: what is waiting goes to the parties that use it, each document to its
 * own (releasePlan), as the importer's release, recorded as sent automatically. One returned for correction waits for
 * it; customs and the agencies get theirs once the file is shared with customs. Sent in the name of whoever set it, or,
 * once they have left, of a colleague still at the company. `waiting`: what was already waiting before the command
 * (autoSends), which stays for the importer to send: a command sends only what it brought.
 */
function distribute(st: State, s: Shipment, waiting?: Set<string>) {
  const auto = autoPlan(st, s);
  if (!auto) return;
  const plan = auto.plan.map((x) => ({ doc: x.doc, to: x.to.filter((o) => !waiting?.has(`${x.doc}>${o}`)) })).filter((x) => x.to.length);
  if (plan.length) sendDocs(st, auto.a, s, [...new Set(plan.flatMap((x) => x.to))], plan.map((x) => x.doc), plan, true);
}

/** What a file set to send automatically would send now, and in whose name. */
function autoPlan(st: State, s: Shipment) {
  if (!s.autoRelease || !isLive(s)) return undefined;
  // (in the name of whoever stands for the importer: its broker on its client's file it runs off Sila, view.ts importerSide)
  const side = importerSide(st, s), set = st.people[s.autoRelease.by];
  const who = set && set.org === side && !set.left ? s.autoRelease.by : Object.keys(st.people).find((k) => st.people[k].org === side && !st.people[k].left);
  if (!who) return undefined;
  const a = { org: side, person: who };
  const targets = releaseTargets(st, a, s);
  const plan = (releasePlan(st, s)?.plan ?? [])
    .map((x) => ({ doc: x.doc, to: x.to.filter((o) => targets.includes(o) && needsDoc(st, s, o, x.doc)) }))
    .filter((x) => x.to.length && seesDoc(st, s, s.importer, x.doc));
  return { a, plan };
}
/** Each document a file sending automatically would send now, with each party it goes to. */
const autoSends = (st: State, s: Shipment) => new Set((autoPlan(st, s)?.plan ?? []).flatMap((x) => x.to.map((o) => `${x.doc}>${o}`)));

/**
 * The importer sets a file to send its documents automatically, or to keep them until it releases them. Set to send,
 * what is waiting goes now.
 */
export function setDistribution(st: State, a: Actor, shipId: string, auto: boolean) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canSetDistribution(st, a, s), "not_importer", "Only the importer decides how its documents go out", "Как направлять документы, решает только импортер");
  if (!!s.autoRelease === auto) return;
  if (auto) s.autoRelease = { by: a.person, at: now() }; else delete s.autoRelease;
  addEvent(s, now(), auto ? b("Documents go to the parties automatically as they come in", "Документы направляются сторонам автоматически по мере поступления")
    : b("Documents wait for the importer to send them", "Документы направляются сторонам после того, как их передаст импортер"), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), auto ? renderBi(msg("audit.setDistribution.1", { id: { code: `${s.id}` } })) : renderBi(msg("audit.setDistribution.2", { id: { code: `${s.id}` } })));
  distribute(st, s);
}

/**
 * The importer's own document, signed into its file, goes in the same act to the parties that use it (its broker, and
 * customs and the agencies once the file is shared with customs): sending it is its consent, so there's no second
 * release. Anyone else's waits for the importer's release, or goes as it comes in on a file set to send
 * automatically (docs/adr/0014).
 */
function shareOwn(st: State, a: Actor, s: Shipment, id: string) {
  // (whoever stands for the importer: its broker too, on its client's file it runs off Sila, view.ts importerSide)
  if (a.org !== importerSide(st, s) || s.cancelled) return;
  const targets = releaseTargets(st, a, s);
  const to = (toRelease(st, s).find((x) => x.doc === id)?.to ?? []).filter((o) => targets.includes(o));
  if (to.length) releaseDocuments(st, a, s.id, to, [id]);
}

/** How long a bank's exchange space stays open, unless the importer closes it first. */
export const SPACE_DAYS = PERIODS.bankSpaceDays;

/**
 * The importer's exchange space with its bank, by link: the documents it shares from the file (released to the bank
 * while the space is open) and those it asks the bank to upload, a letter of credit say, which the bank then owes on
 * the checklist. The bank has no workspace: it sees and sends only through its link, until the space closes. Named
 * by its trade finance e-mail the first time; the same e-mail is the same bank.
 */
export function shareWithBank(st: State, a: Actor, shipId: string, bank: string | NewParty, docs: string[], ask: string[]): string {
  const s = ship(st, shipId);
  // the importer's exchange with its bank runs past the declaration, as its credit or collection does
  if (!onBanksSide(s, a.org)) stillOpen(s);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  need(standsForImporter(st, s, a), "not_importer", "Only the importer sends its file to its bank", "Досье в свой банк направляет только импортер");
  const ids = [...new Set(docs)], keys = [...new Set(ask)];
  need(ids.length || keys.length, "nothing_shared", "Pick the documents to send, or to ask the bank for", "Выберите документы для отправки или для запроса у банка");
  need(typeof bank !== "string" || st.orgs[bank]?.kind === "bank", "not_a_bank", "Name the bank by its trade finance e-mail", "Укажите банк по адресу электронной почты его подразделения торгового финансирования");
  const on = docsOn(s);
  need(ids.every((d) => on.includes(d) && seesDoc(st, s, a.org, d)), "not_your_document", "Send only documents on the file that you see", "Направляйте только документы досье, которые вы видите");
  // a bank works with the trade documents: never the broker's appointment or the company's own papers
  need(!ids.some((d) => notForBank(st.docs[d])), "not_for_bank", "A bank isn't sent the broker's appointment or the company's own papers", "Банку не направляются договор с таможенным представителем и учредительные документы компании");
  const items = keys.map((k) => s.checklist.find((i) => i.key === k));
  // (a credit the importer put in itself is asked of the bank still: only the bank's counts, QA CF-03)
  need(items.every((i) => i && i.owner === s.importer && (isOpen(i) || (i.type === "LC" && !creditConfirmed(st, s))) && BANK_DOCS.includes(i.type)), "not_askable",
    "Ask the bank only for what a bank issues and you still owe on the file", "Запрашивайте у банка только то, что выдает банк и что вы еще должны по досье");
  licensedBank(st, a, bank);
  // a credit is applied for once the supplier's proforma invoice or the contract is in (bank.ts creditWaitsForSale)
  need(!items.some((i) => i!.type === "LC") || !creditWaitsForSale(s), "wait_for_proforma",
    "Ask for the credit once the supplier's proforma invoice is in", "Аккредитив запрашивается после поступления проформы-инвойса поставщика");
  // a credit is applied for with the supplier's proforma invoice: asked without it, the file says so (the bank decides)
  const proforma = ids.map((d) => st.docs[d]).find((d) => d?.type === "PROFORMA");
  const lcAsk = items.some((i) => i!.type === "LC");
  const id = named(st, bank, "bank");
  if (throughBanks(s) && !s.bank) s.bank = id;
  // one space per bank on the file, open for SPACE_DAYS from when it opened
  let space = bankSpace(st, s, id);
  if (!space) {
    space = { id: uid("REQ"), shipment: s.id, from: a.org, to: id, keys: [], at: now(), token: newToken(), via: "link", state: "open", until: addDays(now(), SPACE_DAYS) };
    st.requests.push(space);
  }
  for (const it of items) it!.owner = id;
  space.keys = [...new Set([...space.keys, ...keys])];
  if (ids.length) s.releases = [...(s.releases ?? []), { id: uid("RL"), at: now(), org: a.org, by: a.person, to: [id], docs: ids, until: space.until }];
  const bankName = orgName(st, id);
  const list = (xs: Bi[]) => ({ en: listIn(xs.map((x) => x.en), "en", { and: false }), ru: listIn(xs.map((x) => ruOf(x)), "ru", { and: false }) });
  const shared = list(ids.map((d) => docOn(s, st.docs[d].type))), asked = list(items.map((i) => i!.label));
  // one sentence: "Shared the invoice with X; asked it for the letter of credit", or "Asked X for the letter of credit"
  // ("the proforma invoice and the import permit": the last of a list joined by "and")
  const lower = (x: Bi) => { const ns = x.en.split(", ").map((n) => `the ${lowerFirst(n)}`); return { en: listIn(ns, "en"), ru: listIn(ns, "ru") }; };
  addEvent(s, now(), b([ids.length && `Sent ${lower(shared).en} to ${bankName.en}`, keys.length && (ids.length ? `asked it for ${lower(asked).en}` : `Asked ${bankName.en} for ${lower(asked).en}`)].filter(Boolean).join("; "), [ids.length && `Направлено банку ${ruOf(bankName)}: ${ruOf(lower(shared))}`, keys.length && (ids.length ? `запрошено у него: ${ruOf(lower(asked))}` : `Запрошено у банка ${ruOf(bankName)}: ${ruOf(lower(asked))}`)].filter(Boolean).join("; ")), nameOf(st, a), "applicant");
  if (lcAsk && !proforma) goneAhead(st, s, a, "bank:lc", [flag("no_proforma", "The credit was asked for without the supplier's proforma invoice", "Аккредитив запрошен без проформы-инвойса поставщика")]);
  const against = lcAsk && proforma ? b(`, against proforma invoice ${proforma.number}`, `, по проформе-инвойсу ${proforma.number}`) : b("");
  notify(st, "trade", id, keys.length ? b(`${orgName(st, a.org).en} asks you for ${listIn(items.map((i) => `the ${lowerFirst(i!.label.en)}`), "en")}${against.en}`, `${ruOf(orgName(st, a.org))} запрашивает у вас: ${listIn(items.map((i) => lowerFirstRu(ruOf(i!.label))), "ru")}${ruOf(against)}`) : msg("notice.shareWithBank.1", { actor: { org: a.org } }),
    ids.length ? shared : asked, `/trade/shipment/?id=${s.id}`, { mail: "bank" });
  audit(st, a, "trade", renderBi(msg("audit.shareWithBank.1", { id: { code: `${s.id}` }, bankName: { text: bankName }, length: { code: `${ids.length}` }, length2: { code: `${keys.length}` } })));
  return space.token;
}

/**
 * A bank named for the first time is one the Bank of Russia licenses (banks.ts), by an e-mail address at that bank;
 * the same e-mail is the same bank. In the demo any name will do: its banks are made up.
 */
function licensedBank(st: State, _a: Actor, bank: string | NewParty) {
  if (typeof bank === "string" || fabricating()) return;
  const email = bank.email.trim().toLowerCase();
  const known = Object.values(st.orgs).some((o) => o.kind === "bank" && !o.removed && o.email.trim().toLowerCase() === email);
  if (known) return;
  const licensed = homeBank(bank.name);
  need(!!licensed, "bank_not_licensed", "Pick your bank from the banks licensed by the Bank of Russia", "Выберите банк, имеющий лицензию Банка России");
  // the bank's own mailbox: its link, and the code it signs with, go there and nowhere the importer chose (an address no
  // mailbox can have, as tests use, receives neither)
  const at = bankEmailDomain(st.orgs, bank.name, email);
  need(!at, "not_the_banks_email", `Use an e-mail address at the bank (${at})`, `Используйте адрес электронной почты банка (${at})`);
}

/** The bank's exchange space on the file: the open one, the one it had (reopened: one link per bank per file), or a new one. */
function spaceFor(st: State, s: Shipment, from: string, bank: string) {
  const open = bankSpace(st, s, bank);
  if (open) return open;
  const had = st.requests.filter((r) => r.shipment === s.id && r.to === bank && !!r.until).pop();
  if (had) { had.state = "open"; had.until = addDays(now(), SPACE_DAYS); return had; }
  const space = { id: uid("REQ"), shipment: s.id, from, to: bank, keys: [] as string[], at: now(), token: newToken(), via: "link" as const, state: "open" as const, until: addDays(now(), SPACE_DAYS) };
  st.requests.push(space);
  return space;
}

/**
 * The importer names the bank its credit or its collection goes through, from the banks licensed in Russia: the
 * seller presents the documents to it in Sila, and the bank records what it does with them. Its space on the file
 * opens; nothing is shared with it until the importer shares it.
 */
/**
 * The originals sent on paper by whoever holds them: a paper bill's full set and the certificates an agency takes as
 * originals, by courier with its tracking number, through the banks, or with the truck. The importer and its broker
 * hear it (the broker hands an original in for the delivery order; the certificates go to the agency at the port), and
 * the importer's bank where they go through it.
 */
export function sendOriginals(st: State, a: Actor, shipId: string, courier = "", ref = "") {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  // (another supplier, or the supplier sending its certificates apart from the bills, records its own sending)
  const owed = originalsFor(st, s, a.org), other = !!s.suppliers?.includes(a.org) || originalsOwed(st, s)?.from !== a.org;
  need(owed && canSendOriginals(st, s, a), "not_yours", "Only whoever holds the originals records sending them", "Отправку оригиналов отмечает только тот, у кого они находятся");
  need(!originalsSentBy(st, s, a.org), "already_sent", "Sending the originals is already recorded", "Отправка оригиналов уже отмечена");
  need(owed.how !== "courier" || courier.trim(), "no_courier", "Name the courier", "Укажите курьерскую службу");
  const rec = { by: a.person, at: now(), ...(courier.trim() ? { courier: courier.trim() } : {}), ...(ref.trim() ? { ref: ref.trim() } : {}), what: { bills: owed.bills, certs: [...owed.certs] } };
  if (other) s.originalsSentBy = { ...(s.originalsSentBy ?? {}), [a.org]: rec };
  else s.originalsSent = rec;
  if (owed!.bills && s.originals && ref.trim()) s.originals.ref = ref.trim();
  const what = originalsWhat(s, owed);
  const via = originalsVia(st, owed, { courier: courier.trim(), ref: ref.trim() });
  addEvent(s, now(), renderBi(msg("history.sendOriginals.1", { from: { org: a.org, role: true }, what: { text: what }, via: { text: via } }), { st, s }), nameOf(st, a));
  for (const p of [...new Set([owed.to, s.importer, s.broker].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))])
    // (the main sender's, to the importer and its broker, told from the act's row: originals.send)
    notify(st, wsOf(st, p), p, msg("notice.sendOriginals.1", { from: { org: a.org, role: true }, file: { code: s.id } }), msg("notice.sendOriginals.2", { what: { text: what }, via: { text: via } }), fileHref(wsOf(st, p), s.id), { mail: "update", ...(!other && (p === s.importer || p === s.broker) ? { act: "originals.send" } : {}) });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendOriginals.1", { id: { code: `${s.id}` }, via: { text: via } })));
}
/**
 * Outside the banks, the original bills of lading reached the importer, by courier from whoever sent them (or with the
 * truck): it records them received, once. The delivery order is collected with one, endorsed by it; delivered meanwhile
 * against its bank's shipping guarantee, one now goes to the agent in exchange for the guarantee. Its broker hears it.
 */
export function receiveBills(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canReceiveBills(st, s, a), "not_now", "Only the importer records the original bills of lading received, once, while they are on their way to it", "Получение оригиналов коносамента отмечает только импортер — один раз, пока они в пути к нему");
  const t = now(), owed = originalsOwed(st, s)!, sent = s.originalsSent;
  s.originals = { ...(s.originals ?? { how: originalsHow(s) }), receivedAt: t };
  const what = originalsWhat(s, sentSet(sent, owed));
  addEvent(s, t, renderBi(sent?.courier ? msg("history.receiveBills.by", { imp: { org: a.org }, what: { text: what }, courier: { code: sent.courier }, ref: { code: refIn(sent.ref ?? "") } }) : msg("history.receiveBills.1", { imp: { org: a.org }, what: { text: what } }), { st }), nameOf(st, a));
  audit(st, a, "trade", renderBi(msg("audit.receiveBills.1", { id: { code: `${s.id}` } })));
  // whoever collects the delivery order with one hears it, and the agent that issues it
  if (s.broker && st.orgs[s.broker] && s.broker !== a.org) notify(st, "broker", s.broker, msg("notice.receiveBills.1", { file: { code: s.id } }), billsInLine(st, s), fileHref("broker", s.id), { mail: "update", act: "originals.receive" });
  if (s.agent && st.orgs[s.agent] && s.agent !== a.org && !s.guarantee) notify(st, wsOf(st, s.agent), s.agent, msg("notice.receiveBills.1", { file: { code: s.id } }),
    msg("notice.receiveBills.2", { endorsed: endorsedKey(st, s), order: { docType: "DO" }, who: { org: s.broker ?? a.org, role: true }, imp: { org: a.org } }), fileHref(wsOf(st, s.agent), s.id), { mail: "update", act: "originals.receive" });
}
/**
 * A paper bill sent back for correction once its originals were out: whoever holds the full set sends it back to the
 * bill's sender by courier, with the tracking number, and the carrier issues the corrected bill against it.
 */
export function returnOriginals(st: State, a: Actor, shipId: string, courier: string, ref = "") {
  const s = ship(st, shipId);
  need(canReturnOriginals(st, a, s), "not_yours", "Only whoever holds the original bills of lading records sending them back", "Обратную отправку оригиналов коносамента отмечает только тот, у кого они находятся");
  need(courier.trim(), "no_courier", "Name the courier", "Укажите курьерскую службу");
  const back = s.originalsBack!;
  back.sent = { at: now(), by: a.person, courier: courier.trim(), ...(ref.trim() ? { ref: ref.trim() } : {}) };
  const via = fragment(msg("act.returnOriginals.1", { trim: { code: `${courier.trim()}` }, trim2: { code: ref.trim() ? `${ref.trim()}` : "" } }));
  const to = orgName(st, back.to);
  addEvent(s, now(), renderBi(msg("history.returnOriginals.1", { from: { org: a.org, role: true }, to: { org: back.to }, via: { text: via } }), { st, s }), nameOf(st, a));
  for (const p of [...new Set([back.to, s.broker].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))])
    notify(st, wsOf(st, p), p, msg("notice.returnOriginals.1", { from: { org: a.org, role: true }, file: { code: s.id } }),
      p === back.to ? msg("notice.returnOriginals.2", { via: { text: via } }) : msg("notice.returnOriginals.3", { to: { text: to }, via: { text: via } }),
      fileHref(wsOf(st, p), s.id), { mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.returnOriginals.1", { id: { code: `${s.id}` }, via: { text: via } })));
}
export function nameBank(st: State, a: Actor, shipId: string, bank: string | NewParty) {
  const s = ship(st, shipId);
  // a credit issued binds its bank until it is cancelled with the beneficiary's agreement (UCP 600, Art. 7(b), 10(a))
  const issued = s.payment === "lc" && s.bank ? creditOf(st, s) : undefined;
  need(!(issued && a.org === importerSide(st, s) && st.docs[issued.doc]?.submittedBy === s.bank), "credit_issued",
    `Letter of credit ${issued?.ref ?? ""} is issued by ${orgName(st, s.bank).en}: it binds it until it is cancelled with ${orgName(st, s.exporter).en}'s agreement, and only then can another bank be named`, `Аккредитив ${issued?.ref ?? ""} открыт банком ${ruOf(orgName(st, s.bank))}: обязательство банка действует, пока аккредитив не аннулирован с согласия ${ruOf(orgName(st, s.exporter))}, и только после этого можно указать другой банк`);
  need(canNameBank(st, s, a), "not_importer", "Only the importer or its broker names its bank, on a file paid through the banks", "Банк импортера указывает импортер или его таможенный представитель — в досье с расчетами через банки");
  need(typeof bank !== "string" || st.orgs[bank]?.kind === "bank", "not_a_bank", "Name the bank by its trade finance e-mail", "Укажите банк по адресу электронной почты его подразделения торгового финансирования");
  licensedBank(st, a, bank);
  const id = named(st, bank, "bank");
  if (s.bank === id) return;
  need(!(st.bankSets ?? []).some((x) => x.shipment === s.id && x.to && x.to === s.bank), "already_presented", "The documents were already presented to the bank named", "Документы уже представлены указанному банку");
  s.bank = id;
  // a fresh nomination is asked afresh, a bank that declined an earlier one included
  delete s.collecting;
  spaceFor(st, s, a.org, id);
  const what = s.payment === "lc" ? b("the letter of credit", "аккредитив") : b("the collection", "инкассо");
  // (the bank applied to for a credit is the applicant's business until it issues; a collecting bank is the seller's to
  // send the documents to)
  addEvent(s, now(), renderBi(s.payment === "lc" ? msg("history.nameBank.credit", { bank: { org: id }, credit: { docType: "LC" } }) : msg("history.nameBank.collection", { bank: { org: id } }), { st, s }), nameOf(st, a), s.payment === "lc" ? "applicant" : "banks");
  // under a credit, no e-mail for being named: the bank is e-mailed once it is asked for the credit (shareWithBank); a
  // collecting bank is asked now to take the collection on, or decline it (URC 522, Art. 1(c)): its documents wait for it
  // (a collection's: told by the act table to the bank and the seller, act-words.ts "collection.bank")
  if (s.payment === "cad") notify(st, "trade", id, msg("notice.nameBank.1", { org: { org: s.importer, role: true }, file: { code: s.id } }),
    // (what comes, never what to do: the e-mail's request says that, mail.ts; run K, 10 November, said it twice)
    msg("notice.nameBank.4", { exporter: { org: s.exporter, owns: true } }), `/trade/shipment/?id=${s.id}`, { mail: "collection_asked", act: "collection.bank" });
  else if (!byLink(st, id)) notify(st, "trade", id, msg("notice.nameBank.2", { org: { org: s.importer, role: true }, what: { text: b(`${what.en}`, `${what.ru ?? what.en}`) } }), fileLine(s), `/trade/shipment/?id=${s.id}`);
  // the seller presents to it: it hears which bank that is (under a credit, with the credit itself: askUnderCredit)
  // the seller hears which bank collects: its collection instruction names it, and its documents go to it (URC 522 Art. 4).
  // The bank is the importer's, whoever names it (its broker running the file for it included; audit R2-80)
  if (s.payment !== "lc") notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.nameBank.3", { who: { org: s.importer, owns: true }, file: { org: id }, fileId: { code: s.id } }),
    collectingBankLine(s), fileHref(wsOf(st, s.exporter), s.id), { mail: "update", ...(s.payment === "cad" ? { act: "collection.bank" } : {}) });
  audit(st, a, "trade", renderBi(msg("audit.nameBank.1", { id: { org: id }, id2: { code: `${s.id}` } }), { st }));
  // financing asked at opening goes to the bank now named, the same way (another bank's answer doesn't carry over)
  if (s.financing) { delete s.financing.answer; financingAsked(st, s, a); }
}

/**
 * The importer asks another bank for its credit, until one is issued: nothing binds it to the bank it asked first (a
 * credit binds its issuing bank only from issue, UCP 600 Art. 7(b)). The first bank's request is withdrawn: its space
 * closes, and it is told where it works on the file. The other bank is named and asked for the credit with the documents
 * the first was sent (and financing asked of the first goes to it afresh: nameBank).
 */
export function askAnotherBank(st: State, a: Actor, shipId: string, bank: string | NewParty) {
  const s = ship(st, shipId);
  need(canAskAnotherBank(st, s, a), "not_now", "Only the importer asks another bank for the credit, while its request is out with the first and before a credit is issued", "Запросить аккредитив в другом банке может только импортер — пока запрос в первом банке открыт и аккредитив еще не открыт");
  need(typeof bank !== "string" || st.orgs[bank]?.kind === "bank", "not_a_bank", "Name the bank by its trade finance e-mail", "Укажите банк по адресу электронной почты его подразделения торгового финансирования");
  licensedBank(st, a, bank);
  const was = s.bank!, id = named(st, bank, "bank");
  need(id !== was, "same_bank", "That is the bank already asked for the credit", "Этот банк уже получил запрос на аккредитив");
  const keys = s.checklist.filter((i) => i.type === "LC" && i.owner === was && isOpen(i)).map((i) => i.key);
  // what the first bank was sent, still on the file: the second is asked with the same (the permits a credit request
  // carries are added as before: shareWithBank)
  const on = docsOn(s);
  // (only what the importer may send again: checked before the first bank's request is withdrawn, so nothing after fails)
  const sent = [...new Set((s.releases ?? []).filter((r) => r.to.includes(was)).flatMap((r) => r.docs))].filter((d) => on.includes(d) && !!st.docs[d] && !notForBank(st.docs[d]) && seesDoc(st, s, a.org, d));
  const imp = orgName(st, a.org), first = orgName(st, was);
  // the first bank's request is withdrawn by the applicant: its space closes, what it was asked comes back to the importer
  if (remindable(st, s, was)) notify(st, wsOf(st, was), was, msg("notice.askAnotherBank.1", { file: { code: s.id } }),
    msg("notice.askAnotherBank.2", { credit: { docType: "LC" }, imp: { text: imp } }), fileHref(wsOf(st, was), s.id), { mail: "bank" });
  const t = now();
  for (const r of st.requests.filter((x) => x.shipment === s.id && x.to === was && x.from === s.importer && x.state === "open")) { r.state = "done"; r.withdrawn = t; if (!r.until || r.until > t) r.until = t; }
  for (const r of s.releases ?? []) if (r.to.includes(was)) { if (!r.until || r.until > t) r.until = t; r.closed = true; }
  for (const i of s.checklist.filter((x) => x.owner === was && isOpen(x))) i.owner = s.importer;
  addEvent(s, t, renderBi(msg("history.askAnotherBank.1", { credit: { docType: "LC" }, imp: { text: imp }, first: { text: first } }), { st, s }), nameOf(st, a), "applicant");
  audit(st, a, "trade", renderBi(msg("audit.askAnotherBank.1", { first: { text: first }, id: { code: `${s.id}` } })));
  nameBank(st, a, s.id, id);
  shareWithBank(st, a, s.id, id, sent, keys);
}

const FINANCING_NAME: Record<Financing, Bi> = {
  trust_receipt: b("an import loan to post-finance the documents", "импортный кредит на постфинансирование документов") };
/** The bank hears the importer asks it to finance the goods (Sila e-mails no bank that hasn't joined the file). */
function financingAsked(st: State, s: Shipment, a: Actor) {
  const f = s.financing!, what = FINANCING_NAME[f.kind];
  addEvent(s, now(), renderBi(s.bank ? msg("history.financingAsked.bank", { imp: { org: s.importer }, bank: { org: s.bank }, what: { text: what } }) : msg("history.financingAsked.own", { imp: { org: s.importer }, what: { text: what } }), { st }), nameOf(st, a), "applicant");
  if (s.bank && remindable(st, s, s.bank)) notify(st, wsOf(st, s.bank), s.bank, msg("notice.financingAsked.1", { importer: { org: s.importer }, file: { code: s.id } }),
    msg("notice.financingAsked.2", { what: { text: what } }), fileHref(wsOf(st, s.bank), s.id), { mail: "update" });
}

/**
 * The importer asks its bank to finance the goods (types.ts FINANCING), changes what it asks, or withdraws it, while the
 * bank hasn't granted it. The bank decides, under its own reference.
 */
export function askFinancing(st: State, a: Actor, shipId: string, kind: Financing | null) {
  const s = ship(st, shipId);
  need(canAskFinancing(st, s, a), "not_now", "The importer asks its bank for financing, on a file paid through a credit or a collection against payment, before the bank grants it", "Финансирование у своего банка запрашивает импортер — в досье с оплатой по аккредитиву или инкассо против платежа, до решения банка");
  if (!kind) {
    need(s.financing, "not_asked", "No financing is asked on this file", "По этому досье финансирование не запрашивалось");
    delete s.financing;
    addEvent(s, now(), renderBi(msg("history.askFinancing.1", { importer: { org: s.importer } }), { st }), nameOf(st, a), "applicant");
    if (s.bank && remindable(st, s, s.bank)) notify(st, wsOf(st, s.bank), s.bank, msg("notice.askFinancing.1", { file: { code: s.id } }), msg("notice.askFinancing.2", { importer: { org: s.importer } }), fileHref(wsOf(st, s.bank), s.id), { mail: "update" });
    return;
  }
  need(HOME.financing.includes(kind), "not_offered", "The banks here don't offer that financing", "Банки здесь не предоставляют такое финансирование");
  need(s.financing?.kind !== kind || !!s.financing.answer, "already_asked", "That financing is already asked", "Это финансирование уже запрошено");
  s.financing = { kind, at: now(), by: a.person };
  financingAsked(st, s, a);
}

/**
 * The bank's decision on the financing: granted, under its reference and with the day it is repaid, or declined with
 * its reason. The bank records it, or the importer records it from the bank's letter under the bank's reference.
 */
export function answerFinancing(st: State, a: Actor, shipId: string, granted: boolean, ref: string, due = "", reason = "") {
  const s = ship(st, shipId);
  need(canAnswerFinancing(st, s, a), "not_now", "The bank, or the importer from the bank's letter, records its decision on the financing asked, once", "Решение о запрошенном финансировании записывает банк или импортер по письму банка — один раз");
  const theirs = ref.trim().slice(0, 80), t = now();
  need(!granted || theirs, "no_ref", "Give the bank's reference for the financing", "Укажите номер финансирования в банке");
  need(granted || reason.trim(), "no_reason", "Give the bank's reason", "Укажите причину, названную банком");
  need(!due || (!Number.isNaN(Date.parse(due)) && homeDay(due) > homeDay(t)), "bad_day", "The financing is repaid on a day after today", "Срок погашения финансирования должен быть позже сегодняшнего дня");
  // granted, recorded by the importer: once it has added the bank's letter, seen by the importer and its bank only (the
  // owner, 3 November)
  need(!granted || a.org !== importerSide(st, s) || s.docs.some((id) => st.docs[id]?.type === "FINLETTER" && st.docs[id].submittedBy === a.org), "no_letter", "Add the bank's letter granting it first", "Сначала добавьте письмо банка о предоставлении");
  const f = s.financing!, bank = orgName(st, s.bank), imp = orgName(st, s.importer), what = FINANCING_NAME[f.kind];
  // (the loan is repaid by its day)
  const until = b("repaid by", "погашение до");
  f.answer = { granted, ref: theirs, at: t, by: a.person, recordedBy: a.org, ...(granted && due ? { due: new Date(due).toISOString() } : {}), ...(!granted ? { reason: reason.trim().slice(0, 300) } : {}) };
  const by = a.org === importerSide(st, s) ? fragment(msg("act.answerFinancing.1", { imp: { text: imp } })) : b("");
  addEvent(s, t, granted ? renderBi(due ? msg("history.answerFinancing.grantedDue", { bank: { text: bank }, what: { text: what }, ref: { code: refIn(theirs) }, due: { date: due }, by: { text: by } }) : msg("history.answerFinancing.granted", { bank: { text: bank }, what: { text: what }, ref: { code: refIn(theirs) }, by: { text: by } }))
    : renderBi(msg("history.answerFinancing.1", { bank: { text: bank }, what: { text: what }, theirs: { code: `${refIn(theirs)}` }, trim: { code: `${reason.trim()}` }, by: { text: by } })), nameOf(st, a), "applicant");
  if (a.org === s.bank) tellImporter(st, s, granted ? fileTitle(s, renderBi(msg("title.answerFinancing.1", { bank: { text: bank } }))) : fileTitle(s, renderBi(msg("title.answerFinancing.2", { bank: { text: bank } }))), granted ? renderBi(msg("act.answerFinancing.2", { what: { text: what }, theirs: { code: `${refIn(theirs)}` }, until: { text: until }, due: { date: due } }))
      : fragment(msg("act.answerFinancing.3", { theirs: { code: theirs ? `${theirs}` : "" }, replace: { code: `${reason.trim().replace(/[.\s]+$/, "")}` } })), { own: true, mail: "bank_decision", act: "financing.answer" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.answerFinancing.1", { id: { code: `${s.id}` }, theirs: { code: `${refIn(theirs)}` } })));
}

/**
 * The seller presents a document set it made to the buyer's bank on the file, through its own bank: the set's
 * documents reach the bank's link, and the bank examines them (a credit) or presents them to the buyer (a
 * collection), and records what it did. The buyer hears it was presented, and sees the set.
 */
export function presentBankSet(st: State, a: Actor, shipId: string, setId: string, through: string) {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(!set.to, "already_presented", "The set was already presented", "Комплект уже представлен");
  need(!!s.bank, "no_bank", `${orgName(st, s.importer).en} hasn't named its bank yet`, `${ruOf(orgName(st, s.importer))} еще не указал свой банк`);
  need(canPresentSet(st, s, a, set), "not_seller", "Only the seller that made the set presents it", "Представить комплект может только продавец, который его составил");
  // a set without every document called for, or one Sila's pre-check found something in: the seller's call, on the
  // file, and the bank examines it as it would any presentation (UCP 600 Art. 14, 16; URC 522 Art. 12)
  // following an amendment the seller hasn't answered where it departs from the credit, the presentation accepts it
  // (UCP 600 Art. 10(c); QA CF-05): recorded so, and checked against the credit as amended. (Read as: terms the set
  // misses under the credit and meets under the amendment, and none it meets under the credit and misses under it.)
  // (each amendment waiting, in the order issued, against the credit as the ones before it left it: QA CF-04)
  for (const waiting of s.payment === "lc" ? amendmentsWaiting(st, s) : []) {
    const off = () => new Set(againstTerms(st, s, { docs: set.docs, at: now(), through }).filter((r) => r.ok === false).map((r) => r.label.en)), before = off();
    waiting.amendment!.state = "accepted";
    const after = off();
    waiting.amendment!.state = "pending";
    if ([...before].some((x) => !after.has(x)) && [...after].every((x) => before.has(x))) amendmentAnswered(st, a, s, waiting, "presented");
  }
  const held = againstTerms(st, s, { docs: set.docs, at: now(), through }).filter((r) => r.ok === false);
  if (held.length) goneAhead(st, s, a, "bank:present", held.map((r, i) => flag(`precheck_${i}`, `${r.label.en}: ${r.detail.en}`, `${ruOf(r.label)}: ${ruOf(r.detail)}`)));
  presentSet(st, a, s, set, through);
}

/**
 * A set reaches the buyer's bank: presented by the seller (under the credit) or sent for collection, through its own bank
 * where it named one. Its documents reach the bank's link, the bank examines them or presents them to the buyer and
 * records what it did; the buyer hears it was presented. `auto`: Sila presented it as the last document came in.
 */
function presentSet(st: State, a: Actor, s: Shipment, set: BankSet, through: string, auto = false) {
  const bank = s.bank!, t = now();
  // a presentation the bank took up (honoured, released, or presented to the buyer) is not presented again; one it
  // refused, or hasn't looked at yet, is closed by the corrected set presented in its place
  const earlier = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.id !== set.id && x.to === bank && !x.replacedBy);
  const taken = earlier.find((x) => (x.acts ?? []).some((k) => k.kind === "complying" || k.kind === "released" || k.kind === "accepted" || k.kind === "presented"));
  need(!taken, "already_taken_up", `${orgName(st, bank).en} already took up set ${taken?.id}`, `${ruOf(orgName(st, bank))} уже принял комплект ${taken?.id}`);
  // refused and held by the bank (not returned): it still holds the originals it received, so only the documents
  // corrected since go to it again (UCP 600 Art. 16(c)(iii)(a), (b))
  const keptBy = earlier.find((x) => !!x.received && (x.acts ?? []).some((k) => k.kind === "discrepant" && k.disposal !== "returning") && !(x.acts ?? []).some((k) => k.kind === "returned"));
  const kept = keptBy ? set.docs.filter((d) => keptBy.docs.includes(d)) : [];
  if (kept.length) set.kept = kept;
  for (const x of earlier) x.replacedBy = set.id;
  // presented after the last day to present, or the credit's expiry: the seller's call, on the file (UCP 600 Art. 14 c, 6 d)
  const last = presentBy(st, s, through);
  if (s.payment === "lc" && last && homeDay(t) > homeDay(last))
    goneAhead(st, s, a, "bank:present", [flag("presented_late", `Presented after ${fmtDate(last, "en")}, the last day to present under the credit`, `Представлено после ${fmtDate(last, "ru")} — последнего дня представления по аккредитиву`)]);
  const space = spaceFor(st, s, s.importer, bank);
  // a presentation is examined over days: the bank keeps its link for at least SPACE_DAYS from now
  if (space.until && Date.parse(space.until) < Date.parse(addDays(t, SPACE_DAYS))) space.until = addDays(t, SPACE_DAYS);
  set.to = bank; set.presentedAt = t;
  // presented again with nothing new on paper: the bank holds every original already
  if (kept.length && kept.length === set.docs.length) set.received = { at: t, by: a.person };
  // presented again while the bank still holds the eBL (it held the documents after refusing them): received at once
  if (s.docs.some((d) => st.docs[d]?.ebl?.state === "active" && st.docs[d]?.ebl?.holder === bank) && !certsToBank(st, s, set.docs).length) set.received = { at: t, by: a.person };
  // under eUCP the documents presented here are the presentation: received at once, or once the eBL reaches the bank
  const electronic = eucp(st, s), eblAway = s.docs.some((d) => st.docs[d]?.ebl?.state === "active" && st.docs[d]?.ebl?.holder !== bank);
  if (electronic && !eblAway) set.received = { at: t, by: a.person };
  // the pre-check as of the day it is presented, not the day the set was made
  set.terms = againstTerms(st, s, { docs: set.docs, at: t, through });
  // through the seller's own bank: the one it named on the file, else the one it says
  const own = s.sellerBank ? orgName(st, s.sellerBank).en : "";
  if (own || through.trim()) set.through = own || through.trim();
  // the seller's bank on Sila sees what went through it (UCP 600, Art. 12; URC 522, Art. 3); the decision stays the
  // presented bank's
  if (s.sellerBank && st.orgs[s.sellerBank]) set.via = s.sellerBank;
  s.releases = [...(s.releases ?? []), { id: uid("RL"), at: t, org: a.org, by: a.person, to: [bank, ...(set.via ? [set.via] : [])], docs: set.docs, until: space.until, set: set.id }];
  const via = set.through ? edged(fragment(msg("act.presentSet.3", { through: { code: `${set.through}` } })), " ", "") : b("", "");
  const kindOf = fragment(msg("word.kindOf", { lc: { key: s.payment === "lc" ? "yes" : "no" }, credit: { docType: "LC" } }));
  const instead = earlier.length ? b(`, in place of ${listIn(earlier.map((x) => x.id), "en", { and: false })}`, `, вместо ${listIn(earlier.map((x) => x.id), "ru", { and: false })}`) : b("", "");
  addEvent(s, t, auto
    ? s.payment === "lc" ? renderBi(msg("history.presentSet.1", { bank: { org: bank }, via: { text: via }, kindOf: { text: kindOf }, instead: { text: instead }, id: { code: `${set.id}` } }), { st })
      : renderBi(msg("history.presentSet.2", { bank: { org: bank }, via: { text: via }, instead: { text: instead }, id: { code: `${set.id}` } }), { st })
    : s.payment === "lc" ? renderBi(msg("history.presentSet.3", { id: { code: `${set.id}` }, bank: { org: bank }, via: { text: via }, kindOf: { text: kindOf }, instead: { text: instead } }), { st })
    : renderBi(msg("history.presentSet.4", { id: { code: `${set.id}` }, bank: { org: bank }, via: { text: via }, instead: { text: instead } }), { st }), auto ? b("Sila", "Sila") : nameOf(st, a), "banks");
  if (set.via) notify(st, wsOf(st, set.via), set.via, (s.payment === "lc" ? fileTitle(s, renderBi(msg("title.presentSet.1", { kindOf: { text: kindOf } }))) : fileTitle(s, renderBi(msg("title.presentSet.sent", { via: { key: "yes" } })))), msg("notice.presentSet.1", { org: { org: a.org }, bank: { org: bank }, part2: { text: countOf("document", set.docs.length) } }), fileHref(wsOf(st, set.via), s.id), { mail: "update", act: "set.present" });
  // the scans now, to check ahead; the originals follow by courier, and the bank examines or presents them once it has them
  notify(st, "trade", bank, (s.payment === "lc" ? fileTitle(s, renderBi(msg("title.presentSet.2", { kindOf: { text: kindOf } }))) : fileTitle(s, renderBi(msg("title.presentSet.sent", { via: { key: "no" } })))), (electronic
    ? renderBi(msg("act.presentSet.1", { eblAway: { key: eblAway ? "yes" : "no" }, actor: { org: a.org }, via: { text: via }, count: counted("document", set.docs.length) }), { st })
    : renderBi(msg("act.presentSet.2", { actor: { org: a.org }, via: { text: via }, count: counted("document", set.docs.length) }), { st })), `/trade/shipment/?id=${s.id}`, { mail: "bank_act", act: "set.present" });
  // the importer: the presentation is between it, its bank and the seller (its broker declares from other papers); the
  // seller too, when Sila presented on its last document
  if (auto) notify(st, wsOf(st, s.exporter), s.exporter, s.payment === "lc" ? fileTitle(s, renderBi(msg("title.presentSet.3", { bank: { org: bank } }), { st })) : fileTitle(s, renderBi(msg("title.presentSet.4", { bank: { org: bank } }), { st })),
    msg("notice.presentSet.yours", { n: { n: set.docs.length }, kindOf: { text: kindOf }, how: { key: s.docs.some((d) => !!st.docs[d]?.ebl) ? "ebl" : electronic ? "eucp" : "other" }, bank: { org: bank } }),
    fileHref(wsOf(st, s.exporter), s.id), { mail: "update", act: "set.present" });
  for (const p of [s.importer])
    // (under a collection the seller sends the documents for collection; the collecting bank presents them: URC 522, audit
    // 15 November, N12)
    notify(st, wsOf(st, p), p, fileTitle(s, s.payment === "lc" ? renderBi(msg("title.presentSet.5", { actor: { org: a.org, role: true }, bank: { org: bank } }), { st, s })
      : renderBi(msg("title.presentSet.6", { actor: { org: a.org, role: true }, bank: { org: bank } }), { st, s })), msg("notice.presentSet.2", { file: { code: `${set.id}` }, part2: { text: countOf("document", set.docs.length) } }), fileHref(wsOf(st, p), s.id), { mail: "update" });
  audit(st, a, wsOf(st, a.org), s.payment === "lc" ? renderBi(msg("audit.presentSet.1", { id: { code: `${set.id}` }, bank: { org: bank } }), { st }) : renderBi(msg("audit.presentSet.2", { id: { code: `${set.id}` }, bank: { org: bank } }), { st }));
}

/**
 * The documents the credit (or the collection) calls for go to the buyer's bank as they come into the file, and with the
 * last of them they are presented to it: the seller's signed uploads are its presentation, with no set to make and no
 * second step (UCP 600 Art. 14, 15; URC 522 Art. 2, 3). When Sila's pre-check against the credit finds something wrong
 * (an amount over the credit, a late shipment), nothing is presented: the seller corrects the document, and the
 * corrected set goes the same way, or presents the documents as they are (presentAsTheyAre). The bank decides.
 */
function presentWhenReady(st: State, s: Shipment, was?: string) {
  const due = presentationDue(st, s, now());
  if (!due || due.held.length) return;
  // all in and clear before the command already (documents in before Sila presented with the last of them): presenting
  // is then the seller's step (PresentToBank), never a side effect of something else changing on the file
  if (was !== undefined && was === dueKey(st, due.docs)) return;
  // in the name of whoever at the seller signed the last of its documents in it
  const theirs = due.docs.map((id) => st.docs[id]).filter((d) => d?.submittedBy === s.exporter).sort((x, y) => x.at.localeCompare(y.at));
  const person = [...theirs].reverse().map((d) => d.person).find((p) => st.people[p]?.org === s.exporter && !st.people[p]?.left)
    ?? Object.keys(st.people).find((k) => st.people[k].org === s.exporter && !st.people[k].left);
  if (!person) return;
  presentDocs(st, { org: s.exporter, person }, s, due.docs, true);
}

/** The presentation due and clear of Sila's pre-check, as its documents stand (each by its version). */
const dueKey = (st: State, docs: string[]) => JSON.stringify(docs.map((id) => [id, st.docs[id]?.at]));
const clearDue = (st: State, s: Shipment) => {
  const due = presentationDue(st, s, now());
  return due && !due.held.length ? dueKey(st, due.docs) : "";
};

/** A set of the documents presented now, in the seller's name. */
function presentDocs(st: State, a: Actor, s: Shipment, given: string[], auto: boolean) {
  const at = now();
  // (a collection's documents go with the copy of the seller's instruction to its bank: URC 522 Art. 4(a), the owner c61)
  const copy = s.payment === "cad" ? s.collectionTerms?.copy : undefined;
  const docs = copy && !given.includes(copy) ? [...given, copy] : given;
  let id = `BDS-${s.id.slice(3)}-${uid("X").slice(2).toUpperCase()}`;
  while ((st.bankSets ?? []).some((x) => x.id === id)) id = `BDS-${s.id.slice(3)}-${uid("X").slice(2).toUpperCase()}`;
  const set: BankSet = { id, shipment: s.id, org: s.exporter, by: a.person, at, docs, terms: againstTerms(st, s, { docs, at }), ...(auto ? { auto: true as const } : {}) };
  (st.bankSets ??= []).push(set);
  presentSet(st, a, s, set, "", auto);
}

/**
 * The seller presents the documents as they are, signed, where Sila's pre-check found something in them: its call,
 * on the file, and the bank examines them as it would any presentation (UCP 600 Art. 14, 16).
 */
export function presentAsTheyAre(st: State, a: Actor, shipId: string, withEbl = false, acceptTerms = false) {
  const s = ship(st, shipId);
  need(canPresentNow(st, s, a), "not_seller", "Only the seller presents its documents to the bank", "Документы в банк представляет только продавец");
  const due = presentationDue(st, s, now());
  need(due, "not_due", "The documents aren't all in, or they are already with the bank", "Получены не все документы, или они уже в банке");
  // the eBL the seller holds goes with them, under the same signature, when that bank is its next holder
  const ebl = withEbl ? eblWithPresentation(st, s, a.org) : undefined;
  need(!withEbl || ebl, "ebl_not_with_it", "The eBL doesn't go to this bank from you now", "Сейчас вы не можете передать этому банку электронный коносамент");
  // (all or nothing: what the eBL's passing needs is settled before anything is presented)
  if (ebl) {
    need(eblReady(st, a.org) && eblReady(st, ebl.to), "not_verified", "An eBL passes only between companies Sila has verified", "Электронный коносамент передается только между компаниями, проверенными Sila");
    need(acceptTerms || rulebookAccepted(st.orgs[a.org]), "no_terms", "Accept Sila's eBL Rulebook first: your signature accepts it", "Сначала примите Правила электронного коносамента Sila: ваша подпись означает их принятие");
  }
  if (due.held.length) goneAhead(st, s, a, "bank:present", due.held.map((r, i) => flag(`precheck_${i}`, `${r.label.en}: ${r.detail.en}`, `${ruOf(r.label)}: ${ruOf(r.detail)}`)));
  presentDocs(st, a, s, due.docs, false);
  if (ebl) transferEbl(st, a, shipId, ebl.doc, ebl.to, "", "", acceptTerms);
}

/**
 * The bank records what it did with a set presented to it, under its own reference: its decision, carried and kept
 * on the file for the buyer and the seller alike (and in the file's record). Sila decides none of it. A collection is
 * presented to the importer by sending it the bank's advice (sendAdvice), not by recording it here.
 */
export function recordBankAct(st: State, a: Actor, shipId: string, setId: string, kind: BankActKind, ref: string, note = "", docs: string[] = [], extra: { disposal?: Disposal; maturity?: string } = {}) {
  const s = ship(st, shipId);
  need(kind !== "presented" || s.payment !== "cad", "advice_first", `Send the importer your ${requestName(s).en}: it presents the documents to it`, `Направьте импортеру документ «${ruOf(requestName(s))}»: с ним ему представляются документы`);
  bankAct(st, a, s, setId, kind, ref, note, docs, extra);
}
/** The accepted draft's maturity, the bank's to record on paper or as it endorses the eBL: given, and on or after the day
 * it is accepted, the draft being dishonoured only if unpaid at maturity (URC 522, Art. 26(c)(iii)); one other than the
 * tenor in the seller's instruction gives is flagged. */
function acceptedMaturity(st: State, s: Shipment, a: Actor, t: string, maturity?: string): { tenorDue?: string } {
  need(maturity, "no_maturity", "Give the accepted draft's maturity date", "Укажите дату платежа по акцептованной тратте");
  need(homeDay(maturity) >= homeDay(t), "maturity_past", "The draft matures on or after the day it is accepted", "Срок платежа по тратте — не ранее дня ее акцепта");
  const differs = maturityDiffers(st, s, maturity, t);
  if (differs) goneAhead(st, s, a, "bank:maturity", [flag("maturity_differs", differs.en, ruOf(differs))]);
  // (kept on the act it is recorded with: every line that gives the maturity says the tenor's beside it)
  return differs ? { tenorDue: maturityFrom(st, s, t) } : {};
}
/** The act of the table each of a bank's acts on the documents does (workflow/acts.ts): its notice told from the row. */
const BANK_ACT_OF: Partial<Record<BankActKind, string>> = { complying: "credit.examine", discrepant: "credit.examine", returned: "credit.return", presented: "collection.present",
  released: "documents.release", accepted: "documents.release", unpaid: "collection.unpaid", dishonoured: "collection.unpaid", delivered: "unpaid.act", paid: "draft.record", remitted: "proceeds.remit" };
function bankAct(st: State, a: Actor, s: Shipment, setId: string, kind: BankActKind, ref: string, note = "", docs: string[] = [], extra: { disposal?: Disposal; maturity?: string } = {}) {
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canActOnSet(st, a, set), "not_the_bank", "Only the bank the set was presented to records what it did with it", "Что сделано с комплектом, записывает только банк, которому он представлен");
  need(nextActs(s, set, st.bankSets).includes(kind), "not_now", "That isn't the next step on these documents", "Это не следующий шаг по этим документам");
  // (a bank's act is recorded with its own reference: the decision stays the bank's, Sila records it by that reference; FD-05)
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  need(kind !== "discrepant" || note.trim(), "no_discrepancies", "List the discrepancies", "Перечислите расхождения");
  // a refusal states what the bank does with the documents (UCP 600, Art. 16 (c)(iii))
  need(kind !== "discrepant" || !!extra.disposal, "no_disposal", "Say what you do with the documents", "Укажите, что вы делаете с документами");
  const matures = (set.acts ?? []).find((x) => x.kind === "accepted")?.maturity;
  need(kind !== "dishonoured" || !matures || homeDay(now()) >= homeDay(matures), "before_maturity", `The draft matures on ${fmtDate(matures, "en")}: it is dishonoured only if unpaid then`, `Срок платежа по тратте — ${fmtDate(matures, "ru")}: неоплаченной она считается только после этого`);
  // with an eBL on the file, the bank releases the documents by endorsing it to the importer, never apart from it
  need((kind !== "released" && kind !== "accepted") || !eblActive(st, s), "endorse_ebl", `With an eBL, endorsing it to ${orgName(st, s.importer).en} releases the documents and the goods`, `При электронном коносаменте индоссамент на ${ruOf(orgName(st, s.importer))} означает выдачу документов и товаров`);
  // the documents the discrepancies are on: of this set, and still the file's latest version
  const returned = kind === "discrepant" ? [...new Set(docs)].map((id) => s.checklist.find((i) => i.doc === id && set.docs.includes(id))).filter((i): i is ChecklistItem => !!i && !isOpen(i)) : [];
  need(kind === "discrepant" || !docs.length, "not_refused", "Documents go back for correction only with a refusal", "Документы возвращаются на исправление только вместе с отказом");
  const t = now();
  // how long the bank takes to examine is the bank's to answer for under its credit (the owner, 6 November): a refusal
  // after the fifth banking day is recorded, and flagged to the sale's parties (UCP 600 Art. 14(b), 16(f); QA CF-02)
  const until = kind === "discrepant" && s.payment === "lc" ? examineBy(set) : undefined;
  if (until && homeDay(t) > homeDay(until)) { const late = renderBi(msg("bank.lateRefusal", { by: { date: until } })); goneAhead(st, s, a, "bank:late", [flag("late_refusal", late.en, ruOf(late))]); }
  const off = kind === "accepted" ? acceptedMaturity(st, s, a, t, extra.maturity) : {};
  // presented again on the seller's new terms: the importer answers afresh
  const again = kind === "presented" && (set.acts ?? []).some((x) => x.kind === "unpaid");
  if (again) delete set.drawee;
  set.acts = [...(set.acts ?? []), { kind, ref: ref.trim(), at: t, by: a.person, ...(note.trim() ? { note: note.trim() } : {}), ...(returned.length ? { docs: returned.map((i) => i.doc!) } : {}),
    ...(kind === "discrepant" && extra.disposal ? { disposal: extra.disposal } : {}), ...(kind === "accepted" && extra.maturity ? { maturity: extra.maturity, ...off } : {}),
    // (returned where the seller called for the draft to be protested: the bank records it protested, URC 522 Art. 24)
    ...(kind === "returned" && protestOnReturn(s, set) ? { protested: true as const } : {}) }];
  const what = actName(s, kind, set.acts, undefined, honourOf(st, s, set)), bank = orgName(st, a.org);
  // the documents returned (refused under a credit, or unpaid under a collection): the eBL among them goes back with
  // them, to whoever passed it to the bank, under the same reference (UCP 600 Art. 16(c)(iii)(b); URC 522 Art. 26)
  const title = kind === "returned" ? s.docs.map((id) => st.docs[id]).find((d) => d?.ebl?.state === "active" && d.ebl.holder === a.org) : undefined;
  if (title?.ebl) {
    const from = [...title.ebl.steps].reverse().find((x) => x.to === a.org && x.by !== a.org)?.by ?? s.exporter;
    title.ebl.steps.push({ at: t, kind: "returned", by: a.org, to: from, person: a.person, ...(ref.trim() ? { ref: ref.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) });
    title.ebl.holder = from;
    addEvent(s, t, renderBi(msg("history.bankAct.1", { bank: { text: bank }, from: { org: from }, trim: { code: `${refIn(ref.trim())}` } }), { st }), bank, "banks");
    notify(st, wsOf(st, from), from, msg("notice.bankAct.1", { file: { code: s.id } }), msg("notice.transferEbl.1", { number: { code: `${title.number}` }, from: { text: bank } }), fileHref(wsOf(st, from), s.id), { mail: "ebl" });
    // (passing title back, the bank the goods are consigned to gives them up with it: the eBL's holder controls them)
    bankReleased(st, s, a, ref.trim(), from);
  }
  const also = kind === "discrepant" && extra.disposal ? fragment(msg("act.bankAct.disposal", { what: { text: DISPOSAL[extra.disposal] } })) : kind === "accepted" && extra.maturity ? fragment(msg("act.bankAct.1", { maturity: { date: extra.maturity } })) : b("", "");
  addEvent(s, t, renderBi(note.trim() ? msg("history.bankAct.actNote", { bank: { text: bank }, what: { text: what, noun: true }, ref: { code: refIn(ref.trim()) }, also: { text: also }, note: { code: note.trim() } }) : msg("history.bankAct.act", { bank: { text: bank }, what: { text: what, noun: true }, ref: { code: refIn(ref.trim()) }, also: { text: also } })), bank, "banks");
  // the refused documents go back for correction (UCP 600, Art. 16(c)): the refusal is the presenter's to hear, with the
  // bank's words; a document the seller didn't issue (the carrier's) it asks its issuer to amend, who sees only that an
  // amended copy is asked for (view.ts)
  for (const it of returned) { it.state = "needs_correction"; it.reason = fragment(msg("history.answerPresentation.reason", { said: { text: bank }, reason: { code: `${note.trim()}` } })); it.returnedBy = a.person; it.returnedAt = now(); it.bankReturn = a.org; }
  // (its issuer is asked for an amended copy on its own request, in the seller's name: it doesn't see the bank's words.
  // An eBL is amended only at its holder's request: the seller asks once the bank has returned it, askAmendment)
  const eblIn = (i: ChecklistItem) => !!i.doc && st.docs[i.doc]?.ebl?.state === "active";
  const others = returned.filter((i) => i.owner !== s.exporter && !!st.orgs[i.owner] && !eblIn(i));
  const titled = returned.find((i) => i.owner !== s.exporter && eblIn(i));
  for (const owner of [...new Set(others.map((i) => i.owner))]) {
    const mine = others.filter((i) => i.owner === owner), seller = orgName(st, s.exporter);
    askOwner(st, s, owner, mine.map((i) => i.key), s.exporter);
    notify(st, wsOf(st, owner), owner, msg("notice.bankAct.3", { items: { list: itemsNamed(s, mine, "short").map((x, i) => (i ? { text: x, noun: true as const } : { text: x })), join: "bare" }, file: { code: s.id } }),
      msg("notice.bankAct.4", { seller: { text: seller } }), fileHref(wsOf(st, owner), s.id), { mail: "correction" });
  }
  if (kind === "discrepant" && st.orgs[s.exporter]) {
    const ask = others.length ? b(` ${listIn([...new Set(others.map((i) => orgName(st, i.owner).en))], "en")} ${new Set(others.map((i) => i.owner)).size > 1 ? "are" : "is"} asked in your name for an amended ${listIn(others.map((i) => lowerFirst(i.label.en)), "en")}.`, ` От вашего имени у ${listIn([...new Set(others.map((i) => ruOf(orgName(st, i.owner))))], "ru")} запрошены исправленные документы: ${listIn(others.map((i) => lowerFirstRu(ruOf(i.label))), "ru")}.`) : b("");
    const holderAsks = titled ? edged(fragment(msg("act.bankAct.6", { owner: { org: titled.owner, role: true }, bank: { text: bank } }), { st, s }), " ", "") : b("");
    notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.bankAct.5", { bank: { text: bank }, file: { code: s.id } }),
      b(`${note.trim()}.${also.en}.${ask.en}${holderAsks.en}`.replace(/\.\./g, "."), `${note.trim()}.${ruOf(also)}.${ruOf(ask)}${ruOf(holderAsks)}`.replace(/\.\./g, ".")), fileHref(wsOf(st, s.exporter), s.id), { mail: "correction" });
  }
  if (returned.length) addEvent(s, t, renderBi(msg("history.bankAct.2", { bank: { text: bank }, returned: { list: returned.map((i) => ({ text: i.label, noun: true as const })), join: "bare" as const } })), bank, "banks");
  // complying after its refusal (the applicant waived the discrepancies, UCP 600 Art. 16(b)): the documents it returned
  // stand as they were sent, and the seller is no longer asked to correct them; Sila's own checks on them stay as they
  // read, for whoever decides next (customs among them; the owner, audit 3 TF-08, R5)
  if (kind === "complying") for (const it of s.checklist) if (it.bankReturn === a.org && it.state === "needs_correction" && it.doc) { it.state = "checked"; it.reason = undefined; endCorrection(it); }
  // released: the documents it refused and took as they are stand again as they were sent; goods consigned to the bank
  // are released with them
  if (kind === "released" || kind === "accepted") {
    // against acceptance, the collecting bank's part runs on until the draft is paid or dishonoured at maturity
    if (set.to === s.bank && kind === "released" && s.payment === "lc") s.bankSettled = t;
    for (const it of s.checklist) if (it.bankReturn && it.state === "needs_correction" && it.doc) { it.state = "checked"; it.reason = undefined; endCorrection(it); }
    // (the importer hears the documents' release, the endorsed bill with them; the agent hears the bill's endorsement)
    bankReleased(st, s, a, ref.trim(), undefined, [s.importer]);
    // the importer has the documents now: its broker declares from them
    if (set.to === s.bank) tellBrokerIfReady(st, s, a.org);
  }
  // the importer's bank's part ends at the draft's maturity, or with a collection's documents returned unpaid (a credit's
  // returned documents may still be presented again before it expires)
  // a collection's part ends once the proceeds are remitted to the seller (URC 522, Art. 16), or with the documents
  // returned unpaid or the draft dishonoured
  if (set.to === s.bank && s.payment === "cad" && (kind === "remitted" || kind === "returned" || (kind === "delivered" && !set.instruction?.against))) s.bankSettled = t;
  // released on the seller's instruction: the goods consigned to the bank go with the documents. To the importer itself,
  // it has the documents now, as on payment, and its broker declares from them
  const handed = kind === "delivered" && set.instruction?.kind === "deliver" ? set.instruction : undefined;
  if (handed?.drawee) { bankReleased(st, s, a, ref.trim(), undefined, [s.importer]); if (set.to === s.bank) tellBrokerIfReady(st, s, a.org); }
  else if (handed?.to) bankReleased(st, s, a, ref.trim(), handed.to);
  // a collection presented to the importer: it hears the bank's advice at once, with the documents (URC 522 Art. 5, 6:
  // the presenting bank presents the documents to the drawee in the form received)
  const presenting = kind === "presented" && s.payment === "cad" && !!st.orgs[s.importer];
  if (presenting) adviceNotice(st, s, set, bank, again);
  // not paid, or the accepted draft not paid at maturity: the seller hears it at once, with the importer's reasons, and
  // instructs the bank (URC 522 Art. 26(c)(iii))
  const unpaid = s.payment === "cad" && (kind === "unpaid" || kind === "dishonoured") && !!st.orgs[s.exporter];
  if (unpaid) {
    const why = (kind === "dishonoured" ? set.atMaturity?.reason : set.drawee?.reason) ?? note.trim();
    // (at maturity, the instruction that stands is the one for the accepted draft, its protest: the documents went to the
    // importer on its acceptance, and the one for non-acceptance no longer applies, B3 by hand on Test, 8 Nov)
    const terms = unpaidCalls(s, set), until = fmtDate(addDays(t, UNPAID_WAIT_DAYS), "en");
    // (as the seller's step reads it, plan.ts: one wording for what the standing instruction says, bank.ts instructionWhat;
    // the notice wrote its own, "protest the draft and return it", for documents still at the bank: audit of 15 November)
    const said = terms ? instructionWhat(st, s, set, { kind: terms, at: "", by: "" }) : undefined;
    const held = kind === "dishonoured" ? b("the accepted draft", "акцептованная тратта") : b("the documents", "документы");
    const options = kind === "dishonoured" ? fragment(msg("act.bankAct.3", { importer: { org: s.importer } }), { st })
      : fragment(msg("act.bankAct.4", { importer: { org: s.importer } }), { st });
    notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.instructBankOnGoods.1", { seller: { text: bank }, what: { text: actTo(what, "seller"), noun: true }, file: { code: s.id } }),
      b(`${ref.trim() ? `Reference ${ref.trim()}.` : ""}${why ? ` ${owns(orgName(st, s.importer).en)} reason: ${why.replace(/[.\s]+$/, "")}.` : ""} ${said ? `Your collection instruction tells the bank to ${said.en}. ` : ""}Tell ${bank.en} what to do now: ${options.en}. If you give no instruction by ${until}, ${bank.en} may return ${held.en}.`.trim(), `${ref.trim() ? `Номер ${ref.trim()}.` : ""}${why ? ` Причина (${ruOf(orgName(st, s.importer))}): ${why.replace(/[.\s]+$/, "")}.` : ""} ${said ? `Ваше инкассовое поручение предписывает банку: ${said.ru ?? said.en}. ` : ""}Сообщите банку ${ruOf(bank)}, что делать: ${options.ru ?? options.en}. Если указаний не будет до ${until}, ${ruOf(bank)} может вернуть ${held.ru ?? held.en}.`.trim()),
      `${fileHref(wsOf(st, s.exporter), s.id).replace("/shipment/?id=", "/bank-set/?id=")}&set=${set.id}`, { mail: "bank_decision" });
  }
  // released to the importer itself: it hears it has the documents (and the goods), on the seller's word
  if (handed?.drawee && st.orgs[s.importer])
    tellImporter(st, s, msg("notice.bankAct.7", { bank: { text: bank }, file: { code: s.id } }), msg("notice.bankAct.8", { seller: { org: s.exporter, owns: true }, pay: { key: handed.against ? "yes" : "no" }, due: { money: handed.against, currency: dueFrom(st, set)?.currency }, ref: { code: refIn(ref.trim()) }, goods: { key: s.bankHold?.bank === a.org ? "yes" : "no" } }), { own: true, mail: "bank_decision" });
  // released to the party the seller named: the importer hears the documents (and the goods) went elsewhere
  else if (handed && st.orgs[s.importer])
    tellImporter(st, s, msg("notice.bankAct.9", { bank: { text: bank }, file: { code: s.id } }), msg("notice.bankAct.10", { seller: { org: s.exporter, owns: true }, to: { code: `${handed.to}` }, ref: { code: refIn(ref.trim()) }, goods: { key: s.bankHold?.bank === a.org ? "yes" : "no" } }), { own: true, mail: "bank_decision" });
  // under a credit, the applicant hears what it is asked at once, with the facts: settle what complies, or answer the
  // refusal while the bank holds the documents for it (UCP 600 Art. 7, 16(b))
  const applicant = s.payment === "lc" && set.to === s.bank && (kind === "complying" || kind === "discrepant") && !!st.orgs[s.importer];
  if (applicant) {
    const href = `${fileHref(wsOf(st, s.importer), s.id).replace("/shipment/?id=", "/bank-set/?id=")}&set=${set.id}`;
    // (taken up after a refusal, on the applicant's waiver, the documents stay discrepant: UCP 600 Art. 16(b))
    const waived = kind === "complying" && !!set.acts?.some((x) => x.kind === "discrepant");
    if (kind === "complying") tellImporter(st, s, waived ? fileTitle(s, renderBi(msg("title.bankAct.1", { bank: { text: bank } }))) : fileTitle(s, renderBi(msg("title.bankAct.2", { bank: { text: bank } }))), (() => { const said = ref.trim() ? edged(renderBi(msg("act.bankAct.7", { trim: { code: `${ref.trim()}` } })), "", " ") : b(""), fin = s.financing?.answer?.granted ? s.financing.kind : undefined;
        // (financed by the bank: the importer signs its trust receipt, and pays nothing now)
        const next = fin === "trust_receipt" ? b("It sends you its drawdown request, and pays for the documents from the loan and releases them to you once you have signed it.", "Он присылает вам заявление на выдачу транша, оплачивает документы за счет кредита и выдает их после того, как вы его подпишете.")
          : b("It sends you its request for payment, and releases the documents to you once you have settled.", "Он присылает вам требование об оплате и выдает документы после расчета.");
        return fragment(msg("act.bankAct.5", { said: { text: said }, next: { text: next } })); })(), { own: true, href: href, mail: "decision" });
    else tellImporter(st, s, msg("notice.bankAct.5", { bank: { text: bank }, file: { code: s.id } }), b([note.trim().replace(/[.\s]+$/, ""), extra.disposal ? DISPOSAL[extra.disposal].en : "", ref.trim() ? `Reference ${ref.trim()}` : "", ["holding", "waiver"].includes(extra.disposal ?? "") ? "Tell your bank whether you waive the discrepancies" : ""].filter(Boolean).map((x) => `${x}.`).join(" "), [note.trim().replace(/[.\s]+$/, ""), extra.disposal ? ruOf(DISPOSAL[extra.disposal]) : "", ref.trim() ? `Номер ${ref.trim()}` : "", ["holding", "waiver"].includes(extra.disposal ?? "") ? "Сообщите банку, согласны ли вы с расхождениями" : ""].filter(Boolean).map((x) => `${x}.`).join(" ")), { own: true, href: href, mail: "presented" });
  }
  // the seller and the buyer each hear it, with the bank's reference (the goods' release reaches the agent on its own),
  // and the seller's bank the documents came through, when it is on Sila
  for (const p of [...new Set([s.exporter, s.importer, set.via].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org && !(kind === "discrepant" && x === s.exporter) && !(presenting && x === s.importer) && !(unpaid && x === s.exporter) && !(applicant && x === s.importer) && !(handed && x === s.importer)))])
    notify(st, wsOf(st, p), p, msg("notice.instructBankOnGoods.1", { seller: { text: bank }, what: { text: actTo(what, p === s.importer ? "importer" : p === s.exporter ? "seller" : undefined, collectAtBank(st, s)), noun: true }, file: { code: s.id } }), msg("notice.bankAct.11", { file: { code: `${set.id}` }, r: { key: ref.trim() ? "yes" : "no" }, ref: { code: ref.trim() }, also: { text: also }, note: { code: `${note.trim() ? ` · ${note.trim()}` : ""}` } }), fileHref(wsOf(st, p), s.id), { mail: "update", act: BANK_ACT_OF[kind] });
  audit(st, a, "trade", renderBi(msg("audit.bankAct.1", { id: { code: `${set.id}` }, what: { text: what }, trim: { code: `${refIn(ref.trim())}` } })));
}

/** What the importer hears with the bank's advice: the documents, what it asks and by when; it pays through the bank. */
function adviceNotice(st: State, s: Shipment, set: BankSet, bank: Bi, again = false, corrected = false) {
  const w = adviceNoticeWords(st, s, set, bank, again, corrected);
  if (!w) return;
  // (under a credit, the act table tells the importer of the bank's advice as it is sent: act-words.ts "credit.advise")
  tellImporter(st, s, w.title, w.body, { own: true, href: w.href, mail: "presented", ...(s.payment === "lc" ? { act: "credit.advise" } : {}) });
}

/**
 * The importer's bank sends its advice: the document its own system issues (a collecting bank's advice of documents
 * arrived, URC 522 Art. 5, 6; an issuing bank's notice of the bill under the credit), uploaded as it is, with what it
 * states confirmed by the bank: its number, the amount it asks and the currency, and the day to pay or accept by. Under
 * a collection it is the presentation to the importer. A new one takes the last one's place while the importer hasn't
 * answered. The importer pays (or accepts) through the bank, never in Sila, and marks it done.
 */
export function sendAdvice(st: State, a: Actor, shipId: string, setId: string, file?: DocFile, entered?: Entered) {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canSendAdvice(st, s, a, set), "not_now", "Only the importer's bank sends its request to the importer, on documents it holds for it, until it has paid", "Запрос импортеру направляет только его банк — по документам, которые он держит для импортера, до оплаты");
  // (the request as its form holds it: its number, the amount it asks and the currency; actions.ts formStated, D591)
  formStated("BANKADV", entered);
  // (the day to pay or accept by as the request prints it, past or not: a past one is flagged to the importer, never
  // refused, bank.ts payByOf; the owner, 31 October)
  need(!entered?.validUntil || !Number.isNaN(Date.parse(entered.validUntil)), "bad_day", "Give the day to pay by as a date", "Укажите срок оплаты в виде даты");
  const t = now(), due = dueFrom(st, set);
  const doc = readDocument(s, "BANKADV", a.org, a.person, t, { source: "member", ...(entered ? {} : { extra: { total: set.amended?.amount ?? due?.total, currency: (due?.currency ?? s.currency ?? HOME.currency.code).toUpperCase() } }) });
  applyEntered(doc, entered);
  if (file) { doc.fingerprint = file.sha256 ?? digest(`${file.name}|${file.size}|${doc.id}`); doc.file = file; }
  const old = set.advice?.doc ? st.docs[set.advice.doc] : undefined;
  if (old) { doc.supersedes = old.id; doc.version = old.version + 1; }
  st.docs[doc.id] = doc;
  s.docs.push(doc.id);
  const amount = Math.round((doc.total ?? 0) * 1000) / 1000, payBy = entered?.validUntil ?? doc.validUntil;
  set.advice = { doc: doc.id, ...(doc.number ? { ref: doc.number } : {}), amount, currency: (doc.currency ?? "").toUpperCase(), ...(payBy ? { payBy: new Date(payBy).toISOString() } : {}), at: t, by: a.person };
  // under a collection the advice presents the documents to the importer (and again, on the seller's new terms)
  if (s.payment === "cad" && nextActs(s, set, st.bankSets).includes("presented")) return bankAct(st, a, s, set.id, "presented", doc.number ?? "");
  const bank = orgName(st, a.org);
  addEvent(s, t, renderBi(msg(old ? "history.sendAdvice.new" : "history.sendAdvice.sent", { bank: { org: a.org }, request: { text: requestName(s), noun: true }, imp: { org: s.importer }, ref: { code: refIn(doc.number) }, total: { money: set.advice.amount, currency: set.advice.currency } }), { st }), bank, "banks");
  audit(st, a, "trade", renderBi(msg("audit.sendAdvice.1", { requestName: { text: requestName(s) }, id: { code: `${set.id}` }, number: { code: `${refIn(doc.number)}` } })));
  adviceNotice(st, s, set, bank, false, !!old);
}

/**
 * The seller records sending a set's originals to the importer's bank: by courier, itself or through its own bank (the
 * nominated or remitting bank, which forwards them). The bank has the scans to check ahead; it examines or presents the
 * originals once it records them received.
 */
export function sendSetOriginals(st: State, a: Actor, shipId: string, setId: string, courier: string, ref = "") {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canSendSetOriginals(st, s, a, set), "not_now", "Only the seller records sending the originals, until the bank has them", "Отправку оригиналов отмечает только продавец — пока они не поступили в банк");
  need(courier.trim(), "no_courier", "Name the courier", "Укажите курьерскую службу");
  const t = now(), bank = orgName(st, set.to!), seller = orgName(st, a.org), tracking = ref.trim().slice(0, 80);
  const via = fragment(msg("act.returnOriginals.1", { trim: { code: `${courier.trim()}` }, trim2: { code: tracking ? `${tracking}` : "" } }));
  // the ones the collecting bank advised missing or other than listed (URC 522 Art. 12(a)): sent to it now
  if (shortOwed(set)) {
    const list = shortList(st, s, set, false);
    set.short!.sent = { at: t, by: a.person, courier: courier.trim().slice(0, 80), ...(tracking ? { ref: tracking } : {}) };
    addEvent(s, t, renderBi(msg("history.sendSetOriginals.1", { seller: { text: seller }, bank: { text: bank }, id: { code: `${set.id}` }, list: { text: list }, via: { text: via } })), nameOf(st, a), "banks");
    notify(st, wsOf(st, set.to!), set.to!, msg("notice.sendSetOriginals.1", { seller: { text: seller }, file: { code: s.id } }),
      msg("notice.sendSetOriginals.2", { file: { code: `${set.id}` }, list: { text: list }, via: { text: via } }), fileHref(wsOf(st, set.to!), s.id), { mail: "bank_act", act: "short.send" });
    audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendSetOriginals.1", { bank: { text: bank }, id: { code: `${set.id}` } })));
    return;
  }
  // (under eUCP the paper goes beside the presentation in Sila, which the bank may examine without waiting for it; its
  // five days run from the paper's receipt: bank.ts examineBy)
  const electronic = s.payment === "lc" && eucp(st, s);
  set.originalsSent = { at: t, by: a.person, courier: courier.trim().slice(0, 80), ...(tracking ? { ref: tracking } : {}), ...(electronic ? { beside: true as const } : {}) };
  addEvent(s, t, renderBi(msg("history.sendSetOriginals.2", { seller: { text: seller }, id: { code: `${set.id}` }, bank: { text: bank }, via: { text: via } })), nameOf(st, a), "banks");
  notify(st, wsOf(st, set.to!), set.to!, msg("notice.sendSetOriginals.3", { seller: { text: seller }, file: { code: s.id } }),
    electronic ? msg("notice.sendSetOriginals.6", { id: { code: `${set.id}` }, via: { text: via } }) : msg("notice.sendSetOriginals.7", { id: { code: `${set.id}` }, via: { text: via }, lc: { key: s.payment === "lc" ? "yes" : "no" } }),
    fileHref(wsOf(st, set.to!), s.id), { mail: "bank_act", act: "set.originals" });
  tellImporter(st, s, msg("notice.sendSetOriginals.4", { seller: { text: seller }, bank: { text: bank }, file: { code: s.id } }), msg("notice.sendSetOriginals.5", { file: { code: `${set.id}` }, via: { text: via } }), { own: true, mail: "update", act: "set.originals" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendSetOriginals.2", { id: { code: `${set.id}` }, bank: { text: bank } })));
}

/**
 * The importer's bank records the originals received, under its own reference (the number it registers the credit's
 * bill or the collection under). Under a credit its five banking days to examine them run from now (UCP 600 Art.
 * 14(b)); under a collection it presents them to the importer (URC 522 Art. 6). Originals of a credit received after
 * the last day for presenting are kept on the file for the bank to decide (Art. 14(c), 29); through a nominated bank,
 * the presentation to that bank is what counts. A collecting bank names the documents it found missing or other than
 * the instruction lists them, which the seller hears at once (URC 522 Art. 12(a)); then it records those received, once
 * the seller sent them.
 */
export function receiveOriginals(st: State, a: Actor, shipId: string, setId: string, ref = "", short: { doc: string; how: Short; note?: string }[] = []) {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canReceiveOriginals(st, s, a, set), "not_now", "Only the bank the set went to records its originals received, once", "Получение оригиналов отмечает только банк, которому направлен комплект, — один раз");
  const t = now(), bank = orgName(st, a.org), yours = ref.trim().slice(0, 80);
  need(yours, "no_ref", "Give your reference", "Укажите ваш номер");
  // the originals it advised missing or other than listed, sent since: received now
  if (shortDue(set)) {
    const list = shortList(st, s, set, false);
    set.short!.in = { at: t, by: a.person, ...(yours ? { ref: yours } : {}) };
    addEvent(s, t, renderBi(msg("history.receiveOriginals.1", { bank: { text: bank }, id: { code: `${set.id}` }, list: { text: list }, yours: { code: `${refIn(yours)}` } })), bank, "banks");
    for (const p of [...new Set([s.exporter, set.via].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))])
      notify(st, wsOf(st, p), p, msg("notice.receiveOriginals.1", { bank: { text: bank }, file: { code: s.id } }), msg("notice.receiveOriginals.2", { file: { code: `${set.id}` }, list: { text: list }, r: { key: yours ? "yes" : "no" }, ref: { code: yours ?? "" } }), fileHref(wsOf(st, p), s.id), { mail: "update", act: "short.receive" });
    audit(st, a, "trade", renderBi(msg("audit.receiveOriginals.1", { id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })));
    return;
  }
  // a collecting bank checks that the documents appear as the collection instruction lists them, and advises at once
  // any missing or other than listed (URC 522 Art. 12(a)); under a credit, a document not presented is the bank's to
  // raise when it examines the presentation (UCP 600 Art. 14, 16)
  const listed = [...new Map(short.map((x) => [x.doc, { doc: x.doc, how: x.how, ...(x.how === "other" && x.note?.trim() ? { note: x.note.trim().slice(0, 200) } : {}) }])).values()];
  need(!listed.length || s.payment === "cad", "not_collection", "Under a credit, raise a document not presented when you examine the documents", "По аккредитиву непредставленный документ отмечается при проверке документов");
  need(listed.every((x) => set.docs.includes(x.doc) && SHORTS.includes(x.how)), "bad_short", "Name documents of this set, each missing or other than listed", "Укажите документы этого комплекта — отсутствующие или не соответствующие перечню");
  need(shortAdviceOk(set.docs, listed), "short_how", "Say how each document other than listed differs, as you advise it", "Укажите, чем каждый несоответствующий документ отличается, как вы сообщаете об этом");
  need(listed.filter((x) => x.how === "missing").length < set.docs.length, "nothing_received", "None of the documents reached you: record them received once they do", "Ни один документ до вас не дошел: отметьте получение, когда они поступят");
  const advise = () => {
    if (!listed.length) return;
    set.short = { docs: listed, at: t, by: a.person };
    const list = shortList(st, s, set);
    addEvent(s, t, renderBi(msg("history.receiveOriginals.2", { bank: { text: bank }, exporter: { org: s.exporter }, list: { text: list } }), { st }), bank, "banks");
    // the advice goes to whoever the collection came from: the seller, and its remitting bank where it is on Sila
    for (const p of [...new Set([s.exporter, set.via].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org))])
      notify(st, wsOf(st, p), p, msg("notice.receiveOriginals.3", { bank: { text: bank }, file: { code: s.id } }),
        msg("notice.receiveOriginals.4", { file: { code: `${set.id}` }, list: { text: list }, importer: { org: s.importer }, seller: { key: p === s.exporter ? "yes" : "no" } }),
        `${fileHref(wsOf(st, p), s.id).replace("/shipment/?id=", "/bank-set/?id=")}&set=${set.id}`, { mail: "correction", act: "set.receive" });
  };
  // under eUCP, paper originals sent beside the presentation in Sila: recorded as they arrive, nothing waits on them
  if (s.payment === "lc" && eucp(st, s)) {
    set.paperIn = { at: t, by: a.person, ...(yours ? { ref: yours } : {}) };
    addEvent(s, t, renderBi(msg("history.receiveOriginals.3", { bank: { text: bank }, id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })), bank, "banks");
    audit(st, a, "trade", renderBi(msg("audit.receiveOriginals.2", { id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })));
    return;
  }
  // with an eBL, the paper certificates reach the bank apart from it: the set counts as received once the eBL has too
  const title = s.docs.map((d) => st.docs[d]?.ebl).find((e) => !!e);
  if (title && !title.steps.some((x) => x.to === a.org)) {
    set.paperIn = { at: t, by: a.person, ...(yours ? { ref: yours } : {}) };
    // (named, a bill of exchange among them: the owner, 6 November)
    const paper = certsToBank(st, s, set.docs), named = paper.some((d) => st.docs[d]?.type === "BOE") ? originalsWhat(s, { bills: false, certs: paper.map((d) => st.docs[d].type) }) : undefined;
    addEvent(s, t, named ? renderBi(msg("history.receiveOriginals.4", { bank: { text: bank }, named: { text: named }, id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } }))
      : renderBi(msg("history.receiveOriginals.5", { bank: { text: bank }, id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })), bank, "banks");
    advise();
    audit(st, a, "trade", named ? renderBi(msg("audit.receiveOriginals.3", { named: { text: named }, id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })) : renderBi(msg("audit.receiveOriginals.4", { id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })));
    return;
  }
  set.received = { at: t, by: a.person, ...(yours ? { ref: yours } : {}) };
  const by = s.payment === "lc" ? presentBy(st, s, set.through) : undefined;
  if (by && !set.through && homeDay(t) > homeDay(by))
    goneAhead(st, s, a, "bank:received", [flag("received_late", `Received after ${fmtDate(by, "en")}, the last day for presenting under the credit`, `Получено после ${fmtDate(by, "ru")} — последнего дня представления по аккредитиву`)]);
  addEvent(s, t, renderBi(msg("history.receiveOriginals.6", { bank: { text: bank }, id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })), bank, "banks");
  advise();
  // (the importer reads that they are presented to it)
  const until = examineBy(set), then = (p: string) => s.payment === "lc" || p === s.importer ? renderBi(msg("act.receiveOriginals.then", { lc: { key: s.payment === "lc" ? "yes" : "no" }, hasBy: { key: until ? "yes" : "no" }, by: { date: until } })) : renderBi(msg("act.receiveOriginals.1", { importer: { org: s.importer } }), { st });
  // (the seller, and its bank, hear of documents not as listed in the advice above, which says it all)
  for (const p of [...new Set([s.exporter, s.importer, set.via].filter((x): x is string => !!x && !!st.orgs[x] && x !== a.org && !(listed.length && (x === s.exporter || x === set.via))))])
    notify(st, wsOf(st, p), p, msg("notice.receiveOriginals.5", { bank: { text: bank }, file: { code: s.id } }), msg("notice.receiveOriginals.6", { file: { code: `${set.id}` }, r: { key: yours ? "yes" : "no" }, ref: { code: yours ?? "" }, then: { text: then(p) } }), fileHref(wsOf(st, p), s.id), { mail: "update", act: "set.receive" });
  audit(st, a, "trade", renderBi(msg("audit.receiveOriginals.5", { id: { code: `${set.id}` }, yours: { code: `${refIn(yours)}` } })));
}

/**
 * The seller answers an amendment to the credit: accepted, it binds it and the credit's documents follow it; rejected,
 * the credit stands as before (UCP 600, Art. 10). The bank and the buyer hear it.
 */
export function answerAmendment(st: State, a: Actor, shipId: string, docId: string, accept: boolean) {
  const s = ship(st, shipId);
  need(canAnswerAmendment(st, s, a, docId), "not_now", "Only the credit's beneficiary answers an amendment still open", "На открытое изменение отвечает только бенефициар аккредитива");
  amendmentAnswered(st, a, s, st.docs[docId], accept ? "yes" : "no");
}
/** The beneficiary's answer to an amendment: given, or (`presented`) by presenting documents that comply with it. */
function amendmentAnswered(st: State, a: Actor, s: Shipment, d: Doc, how: "yes" | "no" | "presented") {
  const am = d.amendment!, accept = how !== "no";
  d.amendment = { ...am, state: accept ? "accepted" : "rejected", at: now(), by: a.person, ...(how === "presented" ? { presented: true as const } : {}) };
  const said = fragment(msg("word.amendmentAnswered", { a: { key: how } }));
  addEvent(s, now(), renderBi(msg("history.answerAmendment.1", { credit: { docType: "LC", short: true }, org: { org: a.org }, said: { text: said }, no: { code: `${am.no}` }, number: { code: `${d.number}` } }), { st, s }), nameOf(st, a), "banks");
  if (accept) { recheck(st, s); applyCredit(st, s); }
  // the issuing bank and the applicant, and the bank that advised it to the beneficiary (UCP 600, Art. 9(d), 10(c))
  for (const p of [...new Set([d.submittedBy, s.importer, ...(s.sellerBank ? [s.sellerBank] : [])])].filter((x) => !!st.orgs[x]))
    notify(st, wsOf(st, p), p, msg("notice.answerAmendment.1", { org: { org: a.org }, said: { text: said }, no: { code: `${am.no}` }, file: { code: s.id } }), msg("notice.answerAmendment.2", { credit: { docType: "LC", short: true }, number: { code: `${d.number}` } }), fileHref(wsOf(st, p), s.id), { mail: "update", act: "amendment.answer" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.answerAmendment.1", { answer: { key: accept ? "accept" : "reject" }, no: { code: String(am.no) }, id: { code: s.id } })));
}

/**
 * The applicant answers its bank's refusal, signed: it waives the discrepancies, or it doesn't. The bank sees the answer
 * on the set; whether it takes up the documents stays its own decision (UCP 600, Art. 16 (b)).
 */
export function answerWaiver(st: State, a: Actor, shipId: string, setId: string, waive: boolean) {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  const disposal = set.acts?.at(-1)?.disposal;
  need(a.org !== importerSide(st, s) || set.acts?.at(-1)?.kind !== "discrepant" || set.waiver || ["holding", "waiver"].includes(disposal ?? ""), "not_held", `${orgName(st, set.to ?? "").en} isn't holding the documents for your waiver: ${lowerFirst(DISPOSAL[disposal ?? "returning"].en)}`, `${ruOf(orgName(st, set.to ?? ""))} не держит документы в ожидании вашего согласия на расхождения: ${lowerFirstRu(ruOf(DISPOSAL[disposal ?? "returning"]))}`);
  need(canAnswerWaiver(st, s, a, set), "not_now", "Only the applicant answers its bank's refusal, once", "На отказ банка отвечает только приказодатель — один раз");
  set.waiver = { waive, at: now(), by: a.person };
  const bank = orgName(st, set.to!);
  addEvent(s, now(), b(waive ? `${orgName(st, a.org).en} waives the discrepancies on set ${set.id}; ${bank.en} decides whether to take up the documents` : `${orgName(st, a.org).en} doesn't waive the discrepancies on set ${set.id}`,
    waive ? `${ruOf(orgName(st, a.org))} соглашается с расхождениями по комплекту ${set.id}; ${ruOf(bank)} решает, принимать ли документы` : `${ruOf(orgName(st, a.org))} не соглашается с расхождениями по комплекту ${set.id}`), nameOf(st, a), "applicant");
  const title = msg("title.answerWaiver.1", { org: { text: orgName(st, a.org) }, waive: { key: waive ? "yes" : "no" }, file: { code: s.id } });
  notify(st, wsOf(st, set.to!), set.to!, title, msg("notice.answerWaiver.1", { file: { code: `${set.id}` } }), fileHref(wsOf(st, set.to!), s.id), { mail: "bank_act", act: "waiver.answer" });
  // the presenter hears it: its documents are taken up or come back, or it presents corrected ones
  if (st.orgs[s.exporter]) notify(st, wsOf(st, s.exporter), s.exporter, title,
    waive ? msg("notice.answerWaiver.2", { bank: { text: bank } }) : msg("notice.answerWaiver.3", { bank: { text: bank } }), fileHref(wsOf(st, s.exporter), s.id), { mail: "bank_decision", act: "waiver.answer" });
  audit(st, a, "trade", renderBi(msg("audit.answerWaiver.1", { set: { code: set.id }, waive: { key: waive ? "yes" : "no" } })));
}

/**
 * Paid in advance, the importer says it has paid, recorded on the day it says so (no day of its own: when the money left
 * is its bank's MT103's to state, not Sila's to ask; the owner, 6 November). It pays at its bank, outside Sila: its bank's
 * transfer confirmation (MT103) is worth having and Sila goes on asking for it, but the sale never waits on a document for
 * money already sent (the owner, 1 November). Its word is recorded as its own, with no figure, and the seller confirms
 * what reached its account as it always did.
 */
/** The importer's word that the invoice's prices differ from its seller's proforma by agreement: the check against the
 * proforma passes on it, for the invoices it weighed (a corrected invoice is weighed again). Never customs' to read. */
export function confirmPriceChange(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canConfirmPriceChange(st, s, a), "not_now", "Only the importer confirms a price change it agreed with its seller, while the invoice's prices differ from the proforma's", "Изменение цены, согласованное с продавцом, подтверждает только импортер — пока цены в инвойсе отличаются от проформы");
  const c = priceDecision(s)!;
  s.priceAgreed = { at: now(), by: a.person, invoices: [...c.docs], prices: [...(c.about ?? [])] };
  addEvent(s, now(), renderBi(msg("history.confirmPriceChange.1", { exporter: { org: s.exporter } }), { st }), nameOf(st, a), "applicant");
  recheck(st, s);
}

export function markPaid(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canMarkPaid(st, s, a), "not_now",
    "Only the buyer says it has paid, once, while the seller still waits for it and its transfer confirmation is not in", "Об оплате сообщает только покупатель — один раз, пока продавец ее ждет и подтверждение перевода не поступило");
  const t = now();
  const day = t;
  s.advanceSent = { on: day, at: t, by: a.person };
  const seller = orgName(st, s.exporter), imp = orgName(st, s.importer);
  const what = b("what its proforma invoice asks", "то, что требует его проформа-инвойс");
  addEvent(s, t, renderBi(msg("history.markPaid.1", { imp: { text: imp }, seller: { text: seller }, what: { text: what }, day: { date: day } })), nameOf(st, a), "banks");
  notify(st, "trade", s.exporter, msg("notice.markPaid.1", { imp: { text: imp }, file: { code: s.id } }),
    msg("notice.markPaid.2"), `/trade/shipment/?id=${s.id}`, { act: "advance.confirm", mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.markPaid.1", { id: { code: `${s.id}` } })));
}

/**
 * Paid in advance, the seller confirms the importer's payment reached its account, recorded on the day it says so (the
 * owner, 6 November: when it arrived is between the seller and its bank). An MT103 shows the transfer was sent, the money in its account is what it
 * ships on: from now it is asked for all it owes, and the importer's forwarder for its transport document. The proforma
 * and the transfer confirmation, where they never came in through Sila, are no longer asked for: the money arrived.
 *
 * That is all Sila asks of the money: no figure (the owner, 1 November), and no word on whether more is still owed
 * (5 November). A sale paid in part is the parties' own business: the seller passes its title when it is satisfied.
 */
export function confirmPayment(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canConfirmPayment(st, s, a), "not_now", "Only the seller confirms the payment reached it, once, while the file waits for it", "Получение платежа подтверждает только продавец — один раз, пока досье его ждет");
  const t = now();
  const day = t;
  s.advanceReceived = { on: day, at: t, by: a.person };
  const seller = orgName(st, s.exporter), sila = b("Sila", "Sila");
  const settle = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE");
  const ref = settle?.doc ? st.docs[settle.doc]?.number : undefined;
  addEvent(s, t, renderBi(ref ? msg("history.confirmPayment.reachedRef", { seller: { org: s.exporter }, imp: { org: s.importer, owns: true }, ref: { code: ref }, day: { date: day } }) : msg("history.confirmPayment.reached", { seller: { org: s.exporter }, imp: { org: s.importer, owns: true }, day: { date: day } }), { st }), nameOf(st, a), "banks");
  const gone = s.checklist.filter((i) => (i.rule === "P-PROFORMA" || i.rule === "P-SETTLE") && isOpen(i) && !i.doc);
  if (gone.length) {
    s.checklist = s.checklist.filter((i) => !gone.includes(i));
    for (const r of st.requests) if (r.shipment === s.id) r.keys = r.keys.filter((k) => !gone.some((i) => i.key === k));
    addEvent(s, t, renderBi(msg("history.confirmPayment.1", { gone: { list: gone.map((i) => ({ text: i.label, noun: true as const })), join: "bare" as const } })), sila, "banks");
  }
  // the seller makes and ships now: asked for all it owes (it acted itself, so its request is enough)
  const owed = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i)).map((i) => i.key);
  askOwner(st, s, s.exporter, owed, s.importer);
  // the importer's forwarder books the carriage now, and issues its transport document (its freight invoice follows the loading)
  askForwarder(st, s);
  tellImporter(st, s, msg("notice.confirmPayment.1", { seller: { text: seller }, file: { code: s.id } }), msg("notice.confirmPayment.2"), { own: true, act: "advance.confirm", mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.confirmPayment.1", { id: { code: `${s.id}` } })));
}

/** The file's transport document by name: the bill of lading (or sea waybill), the air waybill, the consignment note. */
const transportName = (s: Shipment): Bi => docOn(s, transportRow(s)?.type ?? transportRowType(s));

/**
 * The credit's bank declines the applicant's request to amend it, with its reference and reason: the credit stands as
 * issued (amending it is the bank's decision, UCP 600 Art. 10(a)). The applicant hears it.
 */
export function declineAmendment(st: State, a: Actor, shipId: string, key: string, ref: string, reason: string) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  need(it && canDeclineAmendment(st, s, a, it), "not_now", "Only the credit's bank declines an amendment asked of it", "Отклонить запрошенное изменение может только банк аккредитива");
  need(reason.trim(), "no_reason", "Give your reason", "Укажите причину");
  const asked = it.amendAsked!;
  it.amendAsked = undefined;
  const bank = orgName(st, a.org), why = reason.trim().slice(0, 1000).replace(/[.\s]+$/, "");
  // (kept on the credit's row, its last decision there: manual run E5 found nothing of it on the file)
  it.amendDeclined = { asked: asked.reason, at: now(), by: a.person, ...(ref.trim() ? { ref: ref.trim() } : {}), reason: why };
  addEvent(s, now(), renderBi(msg("history.declineAmendment.1", { credit: { docType: "LC" }, bank: { text: bank }, ref: { code: `${refIn(ref.trim())}` }, why: { code: `${why}` } }), { st, s }), nameOf(st, a), "applicant");
  tellImporter(st, s, msg("notice.declineAmendment.1", { credit: { docType: "LC" }, bank: { text: bank }, file: { code: s.id } }), msg("notice.declineAmendment.2", { asked: { text: asked.reason }, r: { key: ref.trim() ? "yes" : "no" }, ref: { code: ref.trim() }, why: { code: `${why}` } }), { own: true, mail: "bank_decision" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.declineAmendment.1", { id: { code: `${s.id}` }, trim: { code: `${refIn(ref.trim())}` } })));
}

/**
 * The seller's collection instruction (URC 522 Art. 4): it gives it to its bank on the bank's own form, and uploads a copy
 * as it is (the owner c61: Sila fills none of it, the account and the bank's details are on the copy). With it the seller
 * says the terms the banks' steps follow: who bears the charges, whether the draft is protested, what the bank does with
 * documents that go unpaid, and under D/A the draft's tenor. The copy goes for collection with the documents; the
 * collecting bank and the importer see it.
 */
export function setCollectionTerms(st: State, a: Actor, shipId: string, terms: { file: DocFile; charges: "drawee" | "drawer"; protest: boolean; onUnpaid: CollectionInstruction; tenor?: { days: number; from: "sight" | "bl" } }) {
  const s = ship(st, shipId);
  need(s.payment === "cad" && actsAsSeller(st, s, a), "not_seller", "Only the seller gives its collection instruction", "Инкассовое поручение дает только продавец");
  need(!proformaPending(s), "wait_for_proforma", "Send your proforma invoice first: the collection instruction goes with your shipping documents, once the deal stands", "Сначала направьте проформу-инвойс: инкассовое поручение идет с отгрузочными документами после заключения сделки");
  need(!!s.bank, "no_bank", `The collection instruction names the collecting bank: ${st.orgs[s.importer]?.name.en ?? "the importer"} names it first`, `Инкассовое поручение указывает инкассирующий банк: сначала его называет ${st.orgs[s.importer] ? `компания ${ruOf(st.orgs[s.importer].name)}` : "импортер"}`);
  need(canSetCollectionTerms(st, s, a), "not_now", "Only the seller gives its collection instruction, before its documents go for collection", "Инкассовое поручение дает только продавец — до отправки документов на инкассо");
  need(!!terms.file?.name, "no_copy", "Upload the copy of the instruction you gave your bank", "Загрузите копию поручения, которое вы дали своему банку");
  const da = s.collection === "da", days = terms.tenor?.days;
  need(!da || (Number.isInteger(days) && days! >= 1 && days! <= 360 && ["sight", "bl"].includes(terms.tenor!.from)), "no_tenor", "Give the draft's tenor: 1 to 360 days, after sight or after the transport document's date", "Укажите срок тратты: от 1 до 360 дней после предъявления или после даты транспортного документа");
  const had = !!s.collectionTerms, t = now();
  // (the copy, a document on the file of the seller's: a new one takes the earlier one's place)
  const doc = readDocument(s, "COLLINS", a.org, a.person, t, { source: "member" });
  doc.fingerprint = terms.file.sha256 ?? digest(`${terms.file.name}|${terms.file.size}|${doc.id}`); doc.file = terms.file;
  const old = s.collectionTerms?.copy ? st.docs[s.collectionTerms.copy] : undefined;
  if (old) { doc.supersedes = old.id; doc.version = old.version + 1; }
  st.docs[doc.id] = doc; s.docs.push(doc.id);
  s.collectionTerms = { copy: doc.id, charges: terms.charges, protest: !!terms.protest, onUnpaid: terms.onUnpaid,
    ...(da ? { tenor: { days: days!, from: terms.tenor!.from } } : {}), at: t, by: a.person };
  addEvent(s, now(), renderBi(msg("history.setCollectionTerms.1", { org: { org: a.org }, had: { key: had ? "changed" : "gave" } }), { st }), nameOf(st, a), "banks");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.setCollectionTerms.1", { id: { code: `${s.id}` } })));
  presentWhenReady(st, s);
}

/**
 * The seller instructs the collecting bank once the importer didn't pay (or accept), or didn't pay the accepted draft at
 * maturity, as its own bank would on its behalf (URC 522 Art. 26(c)(iii)): hold the documents while the importer may
 * still pay; present them again on new terms (a reduced amount, the charges waived); release them, with goods consigned
 * to the bank, to another party it names, against payment or free of it; return them; or have the draft protested and
 * return it (Art. 24). After a dishonoured draft, only the draft is left to hold or return. The bank acts on it, and
 * records what it did under its reference.
 */
export function instructCollection(st: State, a: Actor, shipId: string, setId: string, kind: UnpaidInstruction, note = "", terms: { amount?: number; waiveCharges?: boolean; to?: string; against?: number; drawee?: boolean } = {}) {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canInstructCollection(st, s, a, set), "not_now", "Only the seller instructs its collecting bank, once the collection went unpaid", "Указания инкассирующему банку дает только продавец — после неоплаты инкассо");
  need(["hold", "return", "protest", "amend", "deliver"].includes(kind), "bad_kind", "Choose what the bank does", "Выберите, что делает банк");
  const advice = unpaidAdvice(set)!, dishonoured = advice.kind === "dishonoured";
  need(!dishonoured || ["hold", "return", "protest"].includes(kind), "documents_released", "The documents went to the importer against its acceptance: hold the draft, or have it returned", "Документы выданы импортеру против акцепта: держите тратту или запросите ее возврат");
  // a draft to protest: one in the documents, or the accepted one
  need(kind !== "protest" || dishonoured || set.docs.some((id) => st.docs[id]?.type === "BOE"), "no_draft", "There is no draft in these documents to protest", "В этих документах нет тратты для протеста");
  const full = dueFrom(st, set);
  const amount = kind === "amend" && terms.amount !== undefined ? Math.round(terms.amount * 100) / 100 : undefined;
  if (kind === "amend") {
    need(amount !== undefined || !!terms.waiveCharges, "no_terms", "Give the new amount, or waive the charges", "Укажите новую сумму или откажитесь от комиссий");
    need(amount === undefined || (amount > 0 && (full?.total === undefined || amount <= full.total)), "bad_amount", "The new amount is more than nothing, and not more than the documents ask", "Новая сумма больше нуля и не больше суммы по документам");
    need(!terms.waiveCharges || chargesOnImporter(s, set), "not_charges", "The collection charges are yours already", "Инкассовые комиссии уже относятся на вас");
  }
  // released to the importer itself, the drawee: it is named as the file names it
  const drawee = kind === "deliver" && !!terms.drawee;
  const to = drawee ? orgName(st, s.importer).en : kind === "deliver" ? (terms.to ?? "").trim().slice(0, 200) : "", against = kind === "deliver" && terms.against ? Math.round(terms.against * 100) / 100 : undefined;
  need(kind !== "deliver" || to, "no_party", "Name the party the bank releases them to", "Укажите сторону, которой банк выдает товары");
  need(against === undefined || against > 0, "bad_amount", "Give the amount it pays, or leave it free of payment", "Укажите сумму к оплате или выдачу без оплаты");
  const t = now();
  set.instruction = { kind, at: t, by: a.person, after: set.acts?.length ?? 0, ...(note.trim() ? { note: note.trim().slice(0, 1000) } : {}), ...(amount !== undefined ? { amount } : {}), ...(kind === "amend" && terms.waiveCharges ? { waiveCharges: true } : {}),
    ...(kind === "deliver" ? { to, ...(against !== undefined ? { against } : {}), ...(drawee ? { drawee: true as const } : {}) } : {}) };
  if (kind === "amend") set.amended = { ...(amount !== undefined ? { amount } : {}), ...(terms.waiveCharges ? { waiveCharges: true } : {}), at: t, by: a.person };
  const what = instructionWhat(st, s, set, set.instruction);
  const seller = orgName(st, a.org), bank = orgName(st, set.to!);
  addEvent(s, t, renderBi(note.trim() ? msg("history.instructCollection.note", { seller: { org: a.org }, bank: { org: set.to! }, what: { text: what }, note: { code: note.trim() } }) : msg("history.instructCollection.1", { seller: { org: a.org }, bank: { org: set.to! }, what: { text: what } }), { st }), nameOf(st, a), "banks");
  notify(st, wsOf(st, set.to!), set.to!, msg("notice.instructBankOnGoods.1", { seller: { text: seller }, what: { text: what }, file: { code: s.id } }), msg("notice.instructCollection.1", { file: { code: `${set.id}` }, part2: { code: `${note.trim() ? ` ${note.trim()}` : ""}` } }), fileHref(wsOf(st, set.to!), s.id), { mail: "bank_act", act: "unpaid.instruct" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.instructCollection.1", { bank: { text: bank }, id: { code: `${set.id}` }, what: { text: what } })));
}

/**
 * The importer records what it did at its bank on what the bank asks of it: under a collection, it paid there (against
 * acceptance, signed its acceptance on the draft there; URC 522 Art. 6, 7), and the accepted draft when it falls due;
 * under a credit whose documents comply, it settled with the bank that honoured them (UCP 600 Art. 7, 13). Payment is
 * made at the bank, never in Sila: the importer gives the day it paid and its own reference, and the bank confirms it,
 * releasing the documents, as its own act under its reference.
 */
export function honourCollection(st: State, a: Actor, shipId: string, setId: string, on = "", ref = "") {
  answerPresentation(st, a, shipId, setId, true, "", on, ref);
}

/**
 * The importer's bank isn't on Sila: it releases the documents in its own system, against payment or acceptance of a
 * collection (URC 522 Art. 7) or once the importer settled under the credit, and hands them over (the bill of lading
 * endorsed, its release letter). The importer records that release here under the bank's reference, and the day it
 * came: its broker declares from the documents. The release is the bank's decision; Sila keeps it as the importer
 * states it, with the bank's own reference.
 */
export function recordBankRelease(st: State, a: Actor, shipId: string, ref: string, on = "") {
  const s = ship(st, shipId);
  // (open until the delivery order is collected: policy.ts orderStillDue)
  need(canRecordBankReleaseFromNotice(st, s, a), "not_now", "Only the importer records its bank's release of the documents, once, while they are with it", "Выдачу документов банком отмечает только импортер — один раз, пока они в банке");
  const theirs = ref.trim().slice(0, 80), t = now();
  need(theirs, "no_ref", "Give the bank's reference for the release", "Укажите номер выдачи в банке");
  need(!on || (!Number.isNaN(Date.parse(on)) && homeDay(on) <= homeDay(t) && homeDay(on) >= bankActFrom(st, s)), "bad_day", `Give the day the bank released them: from ${fmtDate(bankActFrom(st, s), "en")} to today`, `Укажите дату выдачи банком: с ${fmtDate(bankActFrom(st, s), "ru")} по сегодня`);
  const day = on ? new Date(on).toISOString() : t;
  s.bankRelease = { bank: s.bank!, ref: theirs, on: day, at: t, by: a.person };
  const imp = orgName(st, a.org), bank = orgName(st, s.bank);
  addEvent(s, t, renderBi(msg("history.recordBankRelease.1", { imp: { text: imp }, bank: { text: bank }, day: { date: day }, theirs: { code: `${refIn(theirs)}` } })), nameOf(st, a), "banks");
  audit(st, a, "trade", renderBi(msg("audit.recordBankRelease.1", { bank: { text: bank }, id: { code: `${s.id}` }, theirs: { code: `${refIn(theirs)}` } })));
  // the importer has the documents now: its broker declares from them
  tellBrokerIfReady(st, s, s.bank);
}

/**
 * The goods arrived before the original bills of lading, still with the importer's bank: the bank issued its shipping
 * guarantee to the carrier, indemnifying it for delivering without an original, and the shipping agent issues the
 * delivery order against it. The importer records it under the bank's reference, and the day the bank issued it. Under
 * a credit, banks issue one against the applicant's undertaking to take up the documents whatever their discrepancies:
 * that stays between the importer and its bank.
 */
export function recordGuarantee(st: State, a: Actor, shipId: string, ref: string, on = "") {
  const s = ship(st, shipId);
  // (open until the delivery order is collected: policy.ts orderStillDue)
  need(canRecordGuarantee(st, s, a), "not_now", "Only the importer records its bank's shipping guarantee, once, while the original bills are with the bank and the delivery order is still to come", "Банковскую гарантию для выдачи груза записывает только импортер — один раз, пока оригиналы коносамента в банке, а деливери-ордера еще нет");
  const theirs = ref.trim().slice(0, 80), t = now();
  need(theirs, "no_ref", "Give the bank's reference for the guarantee", "Укажите номер гарантии в банке");
  need(!on || (!Number.isNaN(Date.parse(on)) && homeDay(on) <= homeDay(t) && homeDay(on) >= bankActFrom(st, s)), "bad_day", `Give the day the bank issued it: from ${fmtDate(bankActFrom(st, s), "en")} to today`, `Укажите дату выдачи банком: с ${fmtDate(bankActFrom(st, s), "ru")} по сегодня`);
  const day = on ? new Date(on).toISOString() : t;
  s.guarantee = { ...(s.bank ? { bank: s.bank } : {}), ref: theirs, on: day, at: t, by: a.person };
  const imp = orgName(st, a.org), bank = s.bank ? orgName(st, s.bank) : fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } }));
  const agent = s.agent ? orgName(st, s.agent) : agentOf(st, s);
  addEvent(s, t, renderBi(s.agent ? msg("history.recordGuarantee.named", { imp: { org: a.org }, bank: { text: bank, owns: true }, day: { date: day }, ref: { code: refIn(theirs) }, agent: { org: s.agent, role: true }, order: { docType: "DO" } }) : msg("history.recordGuarantee.unnamed", { imp: { org: a.org }, bank: { text: bank, owns: true }, day: { date: day }, ref: { code: refIn(theirs) }, agent: { text: agent }, order: { docType: "DO" } }), { st, s }), nameOf(st, a), "banks");
  audit(st, a, "trade", renderBi(msg("audit.recordGuarantee.1", { bank: { text: bank, owns: true }, id: { code: `${s.id}` }, theirs: { code: `${refIn(theirs)}` } })));
  // the agent issues the delivery order against it, and the broker collects it there (the broker isn't told which bank)
  if (s.agent && st.orgs[s.agent]) notify(st, wsOf(st, s.agent), s.agent, s.bank ? fileTitle(s, renderBi(msg("title.recordGuarantee.1", { bank: { text: bank }, imp: { text: imp } }))) : fileTitle(s, renderBi(msg("title.recordGuarantee.2", { bank: { text: bank } }))),
    msg("notice.recordGuarantee.1", { bill: { docType: "BL" }, order: { docType: "DO" }, theirs: { code: `${theirs}` } }), fileHref(wsOf(st, s.agent), s.id), { mail: "update" });
  if (s.broker && st.orgs[s.broker]) notify(st, "broker", s.broker, msg("notice.recordGuarantee.2", { imp: { org: a.org, owns: true }, file: { code: s.id } }),
    msg("notice.recordGuarantee.3", { order: { docType: "DO" }, bill: { docType: "BL" }, part2: { code: `${refIn(theirs)}` } }), fileHref("broker", s.id), { mail: "update" });
}

/**
 * Delivered against the bank's shipping guarantee: once the bank has released the original bills, one is handed to the
 * shipping agent, which gives the guarantee back to the importer in exchange. The importer records it (or the agent,
 * that it took the bill and gave the guarantee back), once. The importer then returns the guarantee to its bank.
 */
export function returnGuarantee(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canReturnGuarantee(st, s, a), "not_now", "Recorded once, by the importer or the shipping agent, after the delivery order against the guarantee and once the bank has released the original bills", "Записывается один раз импортером или морским агентом — после деливери-ордера против гарантии и выдачи банком оригиналов коносамента");
  const g = s.guarantee!, t = now();
  g.back = { at: t, by: a.person };
  const imp = orgName(st, s.importer), bank = g.bank ? orgName(st, g.bank) : fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } }));
  const agent = s.agent ? orgName(st, s.agent) : agentOf(st, s);
  addEvent(s, t, renderBi(msg("history.returnGuarantee.1", { bill: { docType: "BL" }, agent: { text: agent }, bank: { text: bank, owns: true }, ref: { code: `${refIn(g.ref)}` }, imp: { text: imp } }), { st, s }), nameOf(st, a), "banks");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.returnGuarantee.1", { bill: { docType: "BL" }, id: { code: `${s.id}` }, ref: { code: `${refIn(g.ref)}` } }), { st, s }));
  // (the act whole in each title; the line what it was for and what follows)
  if (a.org === importerSide(st, s) && s.agent && st.orgs[s.agent]) notify(st, wsOf(st, s.agent), s.agent, msg("notice.returnGuarantee.1", { bill: { docType: "BL" }, imp: { text: imp }, file: { code: s.id } }),
    msg("notice.returnGuarantee.2", { bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), fileHref(wsOf(st, s.agent), s.id), { mail: "update", act: "guarantee.handIn" });
  tellImporter(st, s, msg("notice.returnGuarantee.3", { agent: { text: b(`${agent.en}`, `${agent.ru ?? agent.en}`) }, file: { code: s.id } }), msg("notice.returnGuarantee.4", { bill: { docType: "BL" }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), { by: a.org, own: true, mail: "update" });
  // the bank's liability under it ends once it is back with it and cancelled (Sila e-mails no bank that hasn't joined the file)
  if (g.bank && st.orgs[g.bank] && remindable(st, s, g.bank)) notify(st, wsOf(st, g.bank), g.bank, msg("notice.returnGuarantee.5", { bill: { docType: "BL" }, file: { code: s.id } }),
    msg("notice.returnGuarantee.6", { bill: { docType: "BL" }, agent: { text: agent }, ref: { code: `${g.ref}` }, imp: { text: imp } }), fileHref(wsOf(st, g.bank), s.id), { mail: "update" });
}

/**
 * The shipping guarantee given back by the shipping agent: the importer returns it to its bank, outside Sila, and
 * records it here, once. The bank records it cancelled, its liability under it ended.
 */
export function returnGuaranteeToBank(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canReturnGuaranteeToBank(st, s, a), "not_now", "Only the importer records the shipping guarantee returned to its bank, once, after the shipping agent gave it back", "Возврат гарантии в банк отмечает только импортер — один раз, после того как ее вернул морской агент");
  const g = s.guarantee!, t = now();
  g.returned = { at: t, by: a.person };
  const imp = orgName(st, s.importer), bank = g.bank ? orgName(st, g.bank) : fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } }));
  addEvent(s, t, renderBi(msg("history.returnGuaranteeToBank.1", { imp: { text: imp }, bank: { text: bank, owns: true }, ref: { code: `${refIn(g.ref)}` } })), nameOf(st, a), "banks");
  audit(st, a, "trade", renderBi(msg("audit.returnGuaranteeToBank.1", { bank: { text: bank }, id: { code: `${s.id}` }, ref: { code: `${refIn(g.ref)}` } })));
  if (g.bank && st.orgs[g.bank] && remindable(st, s, g.bank)) notify(st, wsOf(st, g.bank), g.bank, msg("notice.returnGuaranteeToBank.1", { imp: { text: imp }, file: { code: s.id } }),
    msg("notice.returnGuaranteeToBank.2", { bill: { docType: "BL" }, ref: { code: `${g.ref}` }, part2: { text: (s.agent ? orgName(st, s.agent) : agentOf(st, s)) } }), fileHref(wsOf(st, g.bank), s.id), { mail: "update", act: "guarantee.toBank" });
}

/**
 * The bank records its shipping guarantee cancelled, once an original bill of lading was handed in in its place and the
 * guarantee came back to it: its liability under it ends. Its own act, once; the importer hears it.
 */
export function cancelGuarantee(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canCancelGuarantee(st, s, a), "not_now", "Only the bank that issued the shipping guarantee records it cancelled, once, after an original bill of lading was handed in in its place", "Прекращение гарантии отмечает только выдавший ее банк — один раз, после сдачи взамен оригинала коносамента");
  const g = s.guarantee!, t = now();
  g.cancelled = { at: t, by: a.person };
  const bank = orgName(st, g.bank!);
  addEvent(s, t, renderBi(msg("history.cancelGuarantee.1", { bank: { text: bank }, ref: { code: `${refIn(g.ref)}` } })), nameOf(st, a), "banks");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.cancelGuarantee.1", { id: { code: `${s.id}` }, ref: { code: `${refIn(g.ref)}` } })));
  tellImporter(st, s, msg("notice.cancelGuarantee.1", { bank: { text: bank }, file: { code: s.id } }), g.ref ? msg("notice.bankReleased.2", { trim: { code: `${g.ref}` } }) : fileLine(s), { own: true, mail: "update", act: "guarantee.cancel" });
}

/**
 * The importer refuses the documents of a collection (or to accept the draft, or says it won't pay the accepted draft
 * when it falls due), and says why: the bank records it and passes the reasons on to the seller (URC 522 Art. 26(c)(iii)).
 * A credit's complying documents are honoured by the bank whatever the importer says: nothing to refuse there.
 */
export function refuseCollection(st: State, a: Actor, shipId: string, setId: string, reason: string) {
  answerPresentation(st, a, shipId, setId, false, reason);
}

function answerPresentation(st: State, a: Actor, shipId: string, setId: string, pay: boolean, reason: string, on = "", ref = "") {
  const s = ship(st, shipId);
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id);
  need(set, "no_set", "There is no such document set on the file", "В досье нет такого комплекта документов");
  need(canAnswerPresentation(st, s, a, set), "not_now", "Only the importer answers its bank on the documents held for it, while they are", "Отвечать банку по документам, которые он держит для импортера, может только импортер — пока документы у банка");
  const ask = importerAsk(s, set)!;
  need(pay || ask !== "settle", "complying", "The bank honours documents that comply with the credit: settle with it", "Банк оплачивает документы, соответствующие аккредитиву: рассчитайтесь с ним");
  need(pay || reason.trim(), "no_reason", "Say why you don't pay", "Укажите причину неоплаты");
  // the importer pays (or accepts) on the bank's advice, through the bank: marking it done needs the advice
  need(!pay || ask === "maturity" || !!set.advice, "no_advice", `${orgName(st, set.to!).en} hasn't sent its ${requestName(s).en} yet`, `${ruOf(orgName(st, set.to!))} еще не направил документ «${ruOf(requestName(s))}»`);
  const t = now(), asked = set.acts?.at(-1)?.at ?? set.presentedAt ?? t;
  // the day it paid (accepted, settled) at the bank: today unless it says otherwise; not before the bank asked, nor ahead
  need(!on || (!Number.isNaN(Date.parse(on)) && homeDay(on) <= homeDay(t) && homeDay(on) >= homeDay(asked)), "bad_day", `Give the day you did it at the bank: from ${fmtDate(asked, "en")} to today`, `Укажите дату, когда вы сделали это в банке: с ${fmtDate(asked, "ru")} по сегодня`);
  const day = on ? new Date(on).toISOString() : t, yours = ref.trim().slice(0, 80);
  const answer = { pay, at: t, by: a.person, ...(pay ? { on: day, ...(yours ? { ref: yours } : {}) } : { reason: reason.trim() }) };
  if (ask === "maturity") set.atMaturity = answer; else set.drawee = answer;
  const { said, head, then, unpaid } = answerNoticeWords(st, s, set, ask, answer);
  const imp = orgName(st, a.org), seller = orgName(st, s.exporter);
  addEvent(s, t, pay ? said : renderBi(msg("history.answerPresentation.reason", { said: { text: said }, reason: { code: reason.trim() } })), nameOf(st, a), "banks");
  notify(st, wsOf(st, set.to!), set.to!, pay ? fileTitle(s, head) : fileTitle(s, said),
    pay ? then
      : msg("notice.answerPresentation.1", { imp: { text: imp, owns: true }, replace: { code: `${reason.trim().replace(/[.\s]+$/, "")}` }, unpaid: { text: unpaid }, seller: { text: seller } }),
    // (paid, accepted or settled: the act table tells the bank, act-words.ts "importer.honour", "draft.pay")
    fileHref(wsOf(st, set.to!), s.id), { mail: "bank_act", ...(pay ? { act: ask === "maturity" ? "draft.pay" : "importer.honour" } : {}) });
  audit(st, a, "trade", renderBi(msg("audit.answerPresentation.1", { id: { code: `${set.id}` }, said: { text: said } })));
}

/**
 * The bank asked for the credit declines to issue it, with its reference and its reason: the credit is the importer's
 * to arrange again (with this bank or another), and it hears why.
 */
export function declineCredit(st: State, a: Actor, shipId: string, ref: string, reason: string) {
  const s = ship(st, shipId);
  need(ref.trim(), "no_ref", "Give your reference", "Укажите ваш номер");
  need(canDeclineCredit(st, s, a), "not_now", "Only the bank asked for the credit declines it, while it is open", "Отказать в аккредитиве может только банк, получивший запрос, пока запрос открыт");
  need(reason.trim(), "no_reason", "Say why", "Укажите причину");
  for (const i of s.checklist) if (i.type === "LC" && i.owner === a.org && isOpen(i)) i.owner = s.importer;
  // it is no longer the file's bank: its space closes, what was sent to it is no longer its to see, and the importer
  // names the bank it applies to next (P4.3)
  const t = now();
  for (const r of st.requests) if (r.shipment === s.id && r.to === a.org && r.from === s.importer && r.state === "open") { r.state = "done"; if (!r.until || r.until > t) r.until = t; }
  for (const r of s.releases ?? []) if (r.to.includes(a.org)) { if (!r.until || r.until > t) r.until = t; r.closed = true; }
  if (s.bank === a.org) s.bank = undefined;
  s.creditDeclined = { org: a.org, at: t, ref: ref.trim().slice(0, 80), reason: reason.trim().slice(0, 1000).replace(/[.\s]+$/, "") };
  const bank = orgName(st, a.org);
  addEvent(s, t, renderBi(msg("history.declineCredit.1", { credit: { docType: "LC" }, bank: { text: bank }, ref: { code: `${refIn(ref.trim())}` }, reason: { code: `${reason.trim()}` } }), { st, s }), bank, "applicant");
  tellImporter(st, s, msg("notice.declineCredit.1", { credit: { docType: "LC" }, bank: { text: bank }, file: { code: s.id } }), msg("notice.declineCredit.2", { r: { key: ref.trim() ? "yes" : "no" }, ref: { code: ref.trim() }, reason: { code: reason.trim() } }), { own: true, mail: "bank_decision" });
  audit(st, a, "trade", renderBi(msg("audit.declineCredit.1", { credit: { docType: "LC", short: true }, id: { code: `${s.id}` }, ref: { code: `${refIn(ref.trim())}` } }), { st, s }));
}

/**
 * The bank the importer named for its collection answers it, with its own reference if it gives one (URC 522, Art. 1(c)): taken on,
 * the seller's documents go to it (with the last of them, at once if they are all in); declined, with its reason, it is
 * no longer the file's bank, what was sent to it is no longer its to see, and the importer names another bank.
 */
export function answerCollection(st: State, a: Actor, shipId: string, accept: boolean, ref = "", reason = "") {
  const s = ship(st, shipId);
  need(canAnswerCollection(st, s, a), "not_now", "Only the bank named for the collection answers it, before it acts on its documents", "На инкассо отвечает только указанный для него банк — до действий с документами");
  need(accept || reason.trim(), "no_reason", "Say why", "Укажите причину");
  const t = now(), bank = orgName(st, a.org), r = ref.trim().slice(0, 80), why = reason.trim().slice(0, 1000).replace(/[.\s]+$/, "");
  const at = refIn(r);
  s.collecting = { org: a.org, answer: accept ? "accepted" : "declined", at: t, by: a.person, ref: r, ...(accept ? {} : { reason: why }) };
  const goods = s.bankHold?.bank === a.org && !s.bankHold.released;
  if (accept) {
    addEvent(s, t, goods ? renderBi(msg("history.answerCollection.1", { bank: { text: bank }, at: { code: `${at}` } })) : renderBi(msg("history.answerCollection.2", { bank: { text: bank }, at: { code: `${at}` } })), bank, "banks");
    // the seller's documents go to it with the seller's collection instruction (URC 522 Art. 4): the seller gives it next
    const owed = !s.collectionTerms;
    for (const p of [s.importer, s.exporter].filter((x) => !!st.orgs[x]))
      notify(st, wsOf(st, p), p, msg("notice.answerCollection.1", { bank: { text: bank }, file: { code: s.id } }),
        msg("notice.answerCollection.2", { r: { key: r ? "yes" : "no" }, ref: { code: r }, you: { key: p === s.exporter ? "yes" : "no" }, owed: { key: owed ? "yes" : "no" }, seller: { org: s.exporter }, sellers: { org: s.exporter, owns: true }, goods: { key: goods ? "yes" : "no" } }), fileHref(wsOf(st, p), s.id), { mail: "bank_decision", act: "collection.take" });
    audit(st, a, "trade", renderBi(msg("audit.answerCollection.1", { id: { code: `${s.id}` }, at: { code: `${at}` } })));
    presentWhenReady(st, s);
    return;
  }
  // declined: its space closes and nothing presented to it stays with it
  for (const x of st.requests) if (x.shipment === s.id && x.to === a.org && x.from === s.importer && x.state === "open") { x.state = "done"; if (!x.until || x.until > t) x.until = t; }
  for (const x of s.releases ?? []) if (x.to.includes(a.org)) { if (!x.until || x.until > t) x.until = t; x.closed = true; }
  for (const x of st.bankSets ?? []) if (x.shipment === s.id && x.to === a.org && !x.declined) x.declined = t;
  // what it asked the importer for and hasn't come is no longer asked
  s.checklist = s.checklist.filter((i) => !(i.askedBy === a.org && isOpen(i) && !i.doc));
  s.bank = undefined;
  addEvent(s, t, renderBi(msg("history.answerCollection.3", { bank: { text: bank }, at: { code: `${at}` }, why: { code: `${why}` } })), bank, "banks");
  tellImporter(st, s, msg("notice.answerCollection.3", { bank: { text: bank }, file: { code: s.id } }), msg("notice.answerCollection.4", { r: { key: r ? "yes" : "no" }, ref: { code: r }, why: { code: `${why}` }, goods: { key: goods ? "yes" : "no" }, bank: { org: a.org }, seller: { org: s.exporter } }), { own: true, mail: "bank_decision" });
  const stray = goods ? edged(fragment(msg("act.answerCollection.1", { bank: { text: bank } })), " ", "") : b("");
  if (st.orgs[s.exporter]) notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.answerCollection.3", { bank: { text: bank }, file: { code: s.id } }), msg("notice.answerCollection.5", { why: { code: `${why}` }, importer: { org: s.importer }, stray: { text: stray } }), fileHref(wsOf(st, s.exporter), s.id), { mail: goods ? "correction" : "bank_decision" });
  // (its own record of its answer, which the file no longer shows it: its reference and its reason; manual run M9 F97)
  audit(st, a, "trade", renderBi(msg("audit.answerCollection.2", { id: { code: `${s.id}` }, at: { code: `${at}` }, why: { code: `${why}` } })));
}

/**
 * The importer's bank isn't on Sila: it took the collection on in its own system. The importer (or its broker running the
 * file) records that here under the bank's reference (canRecordCollectionAnswer), and the seller's documents go to it as
 * they would had the bank answered on Sila (URC 522 Art. 1(c)). The bank's decision, kept as the importer states it.
 */
export function recordCollectionAnswer(st: State, a: Actor, shipId: string, ref: string) {
  const s = ship(st, shipId);
  need(canRecordCollectionAnswer(st, s, a), "not_now", "Only the importer records its bank's taking the collection on, while the bank isn't working on Sila", "Принятие инкассо банком отмечает только импортер, пока банк не работает в Sila");
  const r = ref.trim().slice(0, 80);
  need(r, "no_ref", "Give the bank's reference for the collection", "Укажите номер инкассо в банке");
  const t = now(), bankId = s.bank!, bank = orgName(st, bankId);
  s.collecting = { org: bankId, answer: "accepted", at: t, by: a.person, ref: r, recordedBy: a.org };
  addEvent(s, t, renderBi(msg("history.answerCollection.2", { bank: { text: bank }, at: { code: `${refIn(r)}` } })), nameOf(st, a), "banks");
  const owed = !s.collectionTerms;
  if (st.orgs[s.exporter]) notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.answerCollection.1", { bank: { text: bank }, file: { code: s.id } }),
    msg("notice.answerCollection.2", { r: { key: "yes" }, ref: { code: r }, you: { key: "yes" }, owed: { key: owed ? "yes" : "no" }, seller: { org: s.exporter }, sellers: { org: s.exporter, owns: true }, goods: { key: "no" } }), fileHref(wsOf(st, s.exporter), s.id), { mail: "update" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.answerCollection.1", { id: { code: `${s.id}` }, at: { code: `${refIn(r)}` } })));
  presentWhenReady(st, s);
}

/**
 * The importer closes its bank's exchange space: what it shared is no longer the bank's to see, and what it asked the
 * bank for and hasn't come is the importer's again. A space that ran out is closed the same way.
 */
export function closeBankSpace(st: State, a: Actor, shipId: string, bank: string) {
  const s = ship(st, shipId);
  need(standsForImporter(st, s, a), "not_importer", "Only the importer closes its bank's space", "Раздел банка закрывает только импортер");
  need(st.orgs[bank]?.kind === "bank", "not_a_bank", "That isn't a bank on the file", "Это не банк данного досье");
  // only a space the importer opened: the seller's bank keeps the link the seller gave it
  // a bank whose credit or collection runs keeps its space: what is presented to it is its own to examine and decide
  // (UCP 600, Art. 14–16); the importer instructs it, it doesn't withdraw the documents
  const working = renderBi(msg("policy.bankSpaceOpen", { pay: { key: payKey(s) } }));
  need(!bankAtWork(st, s, bank), "bank_at_work", working.en, ruOf(working));
  const spaces = st.requests.filter((r) => r.shipment === s.id && r.to === bank && r.from === s.importer && r.state === "open");
  const owed = s.checklist.filter((i) => i.owner === bank && isOpen(i));
  if (!spaces.length && !owed.length) return;
  const t = now();
  for (const r of spaces) { r.state = "done"; if (!r.until || r.until > t) r.until = t; }
  for (const r of s.releases ?? []) if (r.to.includes(bank)) { if (!r.until || r.until > t) r.until = t; r.closed = true; }
  for (const i of owed) i.owner = s.importer;
  addEvent(s, t, renderBi(msg("history.closeBankSpace.1", { bank: { org: bank } }), { st }), nameOf(st, a), "applicant");
  audit(st, a, "trade", renderBi(msg("audit.closeBankSpace.1", { bank: { org: bank, owns: true }, id: { code: `${s.id}` } }), { st }));
}

/**
 * An importer signs a customs broker's appointment. The broker answers it (acceptAppointment, declineAppointment): until
 * then the shipments it was signed for wait for them, and the broker sees it in its requests. A brokerage that invited
 * the importer asked for it already, and an appointment in force is signed again: both take effect as signed. It runs
 * until the importer or the broker ends it: no law sets a period. One signature covers every shipment the importer gives
 * the broker (the owner, 7 November: no appointment per shipment, so an importer works with several brokers as it
 * likes); each file the broker takes holds a copy of it, the owner's authorisation for the shipment's customs procedures
 * (ТК ЕАЭС ст. 401, 404). Signed from a file (`file`), the file goes to the broker with it; one already
 * in force is chosen for a file without a signature (chooseBroker).
 */
export function appointBroker(st: State, a: Actor, broker: string, shareWithCustoms: boolean, file?: string): "active" | "requested" {
  need(appointsBroker(st, a), "not_importer", "Only a trading company appoints a customs broker", "Таможенного представителя назначает только торговая компания");
  need(st.orgs[broker]?.kind === "broker", "not_a_broker", "That company isn't a customs brokerage", "Эта компания не является таможенным представителем");
  // one not on Sila yet: only one this importer invited, its appointment signed now and asked of it once it is verified
  const ahead = !st.orgs[broker].member;
  need(!ahead || (!st.orgs[broker].removed && st.mandates.some((x) => x.importer === a.org && x.broker === broker && x.state !== "ended")), "not_registered", "Invite the brokerage by its e-mail first", "Сначала пригласите таможенного представителя по электронной почте");
  needPapers(st, a.org);
  const m = st.mandates.find((x) => x.importer === a.org && x.broker === broker);
  const s0 = file ? ship(st, file) : undefined;
  need(!s0 || (actsAsImporter(st, s0, a) && !s0.cancelled && !isDeclared(s0)), "not_your_file", "Sign the appointment on your own open shipment", "Подпишите договор по своей открытой поставке");
  // one appointment per importer and broker; its reference made from the two companies in the demo, a new identifier in the real product
  const id = m?.id ?? (fabricating() ? `MDT-${a.org.toUpperCase()}-${broker.toUpperCase()}` : uid("MDT"));
  const inForce = m?.state === "active" || (m?.state === "pending" && m.invitedBy === broker);
  const state = inForce ? "active" as const : "requested" as const;
  // signed for one shipment under an appointment in force, the consent is that shipment's: the appointment keeps its own
  // (signed again for a file under an appointment in force: the file is given to the broker, as chooseBroker gives it,
  // and the appointment keeps its own signature)
  const again = !!s0 && m?.state === "active";
  if (m) { Object.assign(m, { state, from: m.state === "active" ? m.from : now(), ...(again ? {} : { shareWithCustoms, signed: { by: a.person, at: now() } }) }); delete m.declined; delete m.until; }
  else st.mandates.push({ id, importer: a.org, broker, state, from: now(), shareWithCustoms, signed: { by: a.person, at: now() } });
  // the answer this signature gives for the file, where it isn't on its way to customs already
  if (s0 && !s0.customs.shared) { if (shareWithCustoms) delete s0.customs.declined; else s0.customs.declined = true; }
  audit(st, a, "trade", s0 ? renderBi(msg("audit.appointBroker.1", { broker: { org: broker }, id: { code: `${s0.id}` } }), { st }) : renderBi(msg("audit.appointBroker.2", { broker: { org: broker } }), { st }));
  // signed for a file that is the broker's already: it goes to customs where this signature consents
  if (inForce && s0?.broker === broker) { if (shareWithCustoms && !s0.customs.shared) shareOpened(st, s0, a); return "active"; }
  // appointed from a file, and the open files that were waiting for this brokerage: each shipment is the broker's to
  // accept or decline, under an appointment in force as under a new one, so each waits for its answer
  const files = [...new Set([file, ...st.shipments.filter((x) => x.importer === a.org && x.awaitingBroker === broker && !x.broker && !x.cancelled).map((x) => x.id)].filter((x): x is string => !!x))];
  if (inForce) {
    for (const f of files) {
      const s = ship(st, f);
      needAmend(st, s, a);
      // to customs as the file was opened to go once it had its broker, or as signed from it, where this signature consents
      if ((s.customs.shareOnAccept || (f === file && shareWithCustoms)) && shareWithCustoms && !s.customs.shared) s.customs.shareOnAccept = true;
      else delete s.customs.shareOnAccept;
      if (!(s.awaitingBroker === broker && s.brokerAskedAt)) askBroker(st, a, s, broker);
    }
    if (!files.length) notify(st, "broker", broker, msg("notice.appointBroker.1", { org: { org: a.org } }), msg("notice.appointBroker.2"), `/broker/clients/?id=${a.org}`, { mail: "appointed" });
    return "active";
  }
  const asked = files.map((f) => ship(st, f));
  for (const s of asked) {
    needAmend(st, s, a);
    need(!s.broker, "has_broker", "This shipment has its broker", "У этой поставки уже есть таможенный представитель");
    // signed from this file, consenting: it goes to customs once the broker accepts
    if (s.id === file && shareWithCustoms && !s.customs.shared) s.customs.shareOnAccept = true;
    if (s.awaitingBroker === broker && !s.brokerAskedAt) continue;
    s.awaitingBroker = broker;
    delete s.brokerAskedAt;
    addEvent(s, now(), ahead ? renderBi(msg("history.appointBroker.1", { broker: { org: broker } }), { st })
      : renderBi(msg("history.appointBroker.2", { broker: { org: broker } }), { st }), nameOf(st, a));
  }
  // not on Sila yet: Sila's invitation is its news; the appointment is asked of it once it has registered and Sila
  // has verified it (settled)
  if (ahead) return "requested";
  appointmentAsked(st, a.org, broker, asked);
  return "requested";
}

/**
 * The importer gives a shipment to one of the brokers it appointed: no signature, the appointment in force covers it (the
 * owner, 7 November: an importer works with several brokers, each file with whichever it chooses). The broker accepts or
 * declines the shipment, and the file is theirs once they accept. `share`: the importer's answer on sending this file to
 * customs before arrival, where it isn't on its way already. A file with its broker goes to the other one once it accepts.
 */
export function chooseBroker(st: State, a: Actor, shipId: string, broker: string, share: boolean) {
  const s = ship(st, shipId);
  need(actsAsImporter(st, s, a), "importer_chooses", "Only the importer chooses its shipment's broker", "Таможенного представителя для поставки выбирает только импортер");
  need(!s.cancelled && !isDeclared(s), "not_your_file", "Choose the broker for your open shipment", "Выберите таможенного представителя для открытой поставки");
  need(engaged(st, a.org, broker), "not_appointed", "Appoint the brokerage first: your appointment then covers each shipment you give them", "Сначала назначьте таможенного представителя: договор будет действовать для каждой поставки, которую вы ему передадите");
  need(!st.orgs[broker]?.suspended, "broker_suspended", "This brokerage's account is suspended", "Учетная запись этого таможенного представителя приостановлена");
  // the importer's answer on this file, where it isn't on its way to customs already
  if (!s.customs.shared) { if (share) delete s.customs.declined; else s.customs.declined = true; }
  if (s.broker === broker) { if (share && !s.customs.shared) shareOpened(st, s, a); return; }
  needAmend(st, s, a);
  // to customs once the broker accepts, where the importer consents
  if (share && !s.customs.shared) s.customs.shareOnAccept = true; else delete s.customs.shareOnAccept;
  delete s.clearance?.named;
  if (!(s.awaitingBroker === broker && s.brokerAskedAt)) askBroker(st, a, s, broker);
  audit(st, a, "trade", renderBi(msg("audit.chooseBroker.1", { broker: { org: broker }, id: { code: `${s.id}` } }), { st }));
}

/** The appointment a client signed, asked of its broker: accept or decline, with the shipments that wait on it. A
 * brokerage still being verified can't answer it (its commands wait for the verification): it is asked once Sila has
 * verified it (settled), not before. */
function appointmentAsked(st: State, importer: string, broker: string, asked: Shipment[]) {
  if (awaitsVerification(st, broker)) return;
  notify(st, "broker", broker, msg("notice.appointmentAsked.1", { importer: { org: importer } }),
    asked.length ? b("Accept or decline in Sila. The shipment goes to you once you accept.", "Примите или отклоните в Sila. Поставка поступит к вам после принятия.") : b("Accept or decline in Sila. Its shipments reach you once you accept.", "Примите или отклоните в Sila. Поставки клиента будут поступать к вам после принятия."),
    "/broker/requests/", { mail: "appointment_asked", lines: asked.map((s) => renderBi(msg("act.appointmentAsked.1", { id: { code: `${s.id}` }, goods: { text: s.goods }, exporter: { org: s.exporter } }), { st })) });
}

/**
 * Who the importer leaves the customs clearance to: its forwarder, whatever the delivery terms; the shipping line or its
 * agent selling door delivery, by sea; or the supplier delivering under D terms. One on Sila, or named by its e-mail.
 */
function arrangerOf(st: State, a: Actor, arranging: { as: ClearanceBy; org?: string | NewParty }, f: { exporter?: string; incoterm: string; mode: Mode }) {
  need(arranging.as !== "supplier" || /^D/.test(incotermOf(f.incoterm).rule ?? ""), "supplier_delivers", "The supplier arranges the clearance under D terms, delivering to Russia", "Поручить таможенное оформление поставщику можно только на условиях группы D, когда он доставляет товар в Россию");
  need(arranging.as !== "line" || f.mode === "sea", "line_by_sea", "A shipping line arranges the clearance of goods by sea", "Поручить таможенное оформление судоходной линии можно только при морской перевозке");
  const arranger = arranging.as === "supplier" ? f.exporter
    : typeof arranging.org === "string" ? (nameable(st, arranging.org, arranging.as === "line" ? "carrier" : "forwarder") ? arranging.org : undefined)
    : !arranging.org?.name.trim() || !arranging.org.email.trim() ? undefined
    : arranging.as === "line" ? partyFor(st, arranging.org, "carrier") : inviteOrg(st, a, arranging.org.name.trim(), arranging.org.country, arranging.org.email.trim(), "forwarder");
  need(!!arranger && arranger !== a.org, "no_arranger", "Name who arranges the clearance: its company and e-mail", "Укажите, кто организует оформление: компанию и электронную почту");
  return arranger!;
}

/**
 * After opening, the importer leaves the customs clearance to another party, as it can when it opens the file: while
 * the shipment has no broker and waits for none. That party names the brokerage (nameBroker); the importer signs its
 * appointment.
 */
export function arrangeClearance(st: State, a: Actor, shipId: string, arranging: { as: ClearanceBy; org?: string | NewParty }) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(actsAsImporter(st, s, a), "importer_arranges", "Only the importer leaves the clearance to another party", "Передать таможенное оформление другой стороне может только импортер");
  need(!s.clearance, "arranged", "The clearance is already left to another party", "Оформление уже передано другой стороне");
  need(!s.broker && !s.awaitingBroker, "has_broker", "The shipment has its broker: the clearance isn't left to another party", "У поставки есть таможенный представитель: оформление другой стороне не передается");
  const by = arrangerOf(st, a, arranging, { exporter: s.exporter, incoterm: s.incoterm, mode: s.mode });
  s.clearance = { by, as: arranging.as, at: now() };
  delete s.brokerAskedAt;
  clearanceAsked(st, s, a);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.arrangeClearance.1", { id: { code: `${s.id}` }, by: { org: by } }), { st }));
}

/**
 * The party the importer left the customs clearance to is asked to name the brokerage, from its link to the file (a
 * supplier's is the request it has) or its account.
 */
function clearanceAsked(st: State, s: Shipment, a: Actor) {
  const by = s.clearance!.by;
  requestOf(st, s, by, a.org);
  addEvent(s, now(), renderBi(msg("history.clearanceAsked.1", { by: { org: by } }), { st }), nameOf(st, a));
  // (the seller whose order is still to be read hears of it with the order: orderSent)
  if (by === s.exporter && orderAwaited(s)) return;
  notify(st, wsOf(st, by), by, msg("notice.clearanceAsked.1", { org: { org: a.org } }),
    fileLine(s), fileHref(wsOf(st, by), s.id), { mail: "clearance_asked", act: "broker.name" });
}

/**
 * The party the importer left the customs clearance to names the brokerage that clears the shipment: one on Sila, or
 * one by its e-mail, which Sila invites. Naming isn't appointing: the importer signs the brokerage's appointment for
 * the shipment (appointBroker), the authorisation being the goods owner's (ТК ЕАЭС ст. 401, 404), and
 * the broker then accepts it, as when the importer chose it. Until it is named, the importer may choose one itself.
 */
export function nameBroker(st: State, a: Actor, shipId: string, pick: string | { email: string; name?: string }) {
  const s = ship(st, shipId);
  need(canNameBroker(s, a), "not_yours", "The party the importer asked to arrange the clearance names the broker, while the shipment has none", "Таможенного представителя указывает сторона, которой импортер поручил оформление, — пока у поставки его нет");
  const email = typeof pick === "string" ? "" : pick.email.trim();
  need(typeof pick === "string" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "no_broker", "Give the brokerage's e-mail", "Укажите электронную почту таможенного представителя");
  const known = typeof pick === "string" ? st.orgs[pick] : brokerageAt(st, email);
  need(typeof pick !== "string" || (known?.kind === "broker" && known.member && !known.removed), "not_a_broker", "That company isn't a customs brokerage on Sila", "Эта компания не является таможенным представителем в Sila");
  need(!known?.suspended, "broker_suspended", "This brokerage's account is suspended", "Учетная запись этого таможенного представителя приостановлена");
  // one not on Sila yet is invited: it registers, and its appointment then waits for the importer's signature
  const id = known?.id ?? newOrgId();
  if (!known) {
    const n = { en: (typeof pick === "string" ? "" : pick.name?.trim()) || email };
    st.orgs[id] = { id, kind: "broker", ...partyNames(n), country: HOME.country, city: HOME.city, verified: "unverified", member: false, email, ids: {} };
  }
  if (!known?.member) st.mails.unshift({ id: uid("ML"), at: now(), to: id, email: known?.email ?? email, shipment: s.id,
    subject: fragment(msg("act.nameBroker.1", { actor: { org: a.org }, importer: { org: s.importer, owns: true } }), { st }), href: `/register/?invite=${id}`, kind: "invite_broker" });
  // the importer's broker already: its appointment covers the shipment, which is asked of it at once (the owner, 7
  // November); any other waits for the importer to sign its appointment
  const appointed = engaged(st, s.importer, id);
  if (!appointed && !st.mandates.some((m) => m.importer === s.importer && m.broker === id && m.state !== "ended"))
    st.mandates.push({ id: uid("MDT"), importer: s.importer, broker: id, state: "pending", file: s.id, from: now(), shareWithCustoms: false });
  s.awaitingBroker = id;
  delete s.brokerAskedAt;
  s.clearance!.named = { broker: id, by: a.person, at: now() };
  closeRequest(st, s, a.org);
  if (appointed) {
    addEvent(s, now(), renderBi(msg("history.nameBroker.1", { id: { org: id } }), { st }), nameOf(st, a));
    // (whether the file goes to customs stays the importer's answer on the file: sendDocs, setShared)
    askBroker(st, a, s, id);
  } else addEvent(s, now(), renderBi(msg("history.nameBroker.2", { id: { org: id }, importer: { org: s.importer, owns: true } }), { st }), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.nameBroker.1", { id: { org: id }, id2: { code: `${s.id}` } }), { st }));
  tellImporter(st, s, msg("notice.nameBroker.1", { org: { org: a.org, role: true }, file: { org: id } }), appointed ? b("It is your broker already: the shipment goes to it once it accepts.", "Он уже ваш таможенный представитель: поставка поступит к нему после его принятия.")
      : st.orgs[id].member ? b("Sign its appointment: the shipment goes to it once it accepts.", "Подпишите его назначение: поставка поступит к нему после его принятия.")
      : b("It isn't on Sila yet: Sila invited it. Once it registers, you sign its appointment.", "Его еще нет в Sila: Sila отправила приглашение. После его регистрации вы подпишете назначение."),
    // (news for a broker of the importer's own: there is nothing to sign)
    { mail: appointed ? "update" : "broker_named", act: "broker.name" });
}

/**
 * The importer appoints its customs broker by the brokerage's e-mail, signed: one on Sila already (its own address, or
 * someone's working there) is appointed at once; one that isn't is invited, and its appointment, signed now, waits for
 * its answer once it has registered. `file`: for that shipment, which goes to the broker once it accepts.
 */
export function appointBrokerByEmail(st: State, a: Actor, email: string, shareWithCustoms: boolean, file?: string): { broker: string; state: "active" | "requested" } {
  // the importer's broker already, by this e-mail: its appointment for the shipment, signed as for one picked from the list
  const known = brokerageAt(st, email);
  const id = known && st.mandates.some((m) => m.importer === a.org && m.broker === known.id && m.state === "active") ? known.id : inviteBroker(st, a, "", email);
  need(id, "no_broker", "Give the brokerage's e-mail", "Укажите электронную почту таможенного представителя");
  const state = appointBroker(st, a, id!, shareWithCustoms, file);
  handToAddressee(st, file ? ship(st, file) : undefined, id!, email);
  // not on Sila yet: the invitation says the appointment is signed and waits for its answer
  const inv = st.mails[0];
  if (!st.orgs[id!].member && inv?.to === id && inv.kind === "invite_broker")
    inv.subject = fragment(msg("act.appointBrokerByEmail.1", { actor: { org: a.org } }), { st });
  return { broker: id!, state };
}

/**
 * The importer consented, as it opened the file (or as its broker accepted), to customs and the agencies seeing it
 * before arrival. Consent is recorded now; the file reaches them with the first documents they use (sendDocs).
 */
function shareOpened(st: State, s: Shipment, a: Actor) {
  s.customs = { ...s.customs, shared: true, sharedAt: now(), sharedBy: a.person };
  delete s.customs.shareOnAccept;
  // (customs sees it from the supplier's invoice on: "starting with", never as if it were in)
  addEvent(s, now(), renderBi(msg("history.shareOpened.1", { name: { text: customsAt(s.post) } })), nameOf(st, a), "gov");
}

/** The shipments an appointment waits on: the importer's open files sent to this broker for its answer. */
export const askedFiles = (st: State, importer: string, broker: string) =>
  st.shipments.filter((s) => s.importer === importer && s.awaitingBroker === broker && !s.broker && !s.cancelled);

/** Answered, a shipment leaves the brokerage's requests at once (the real product hands them over as `asked`). */
const offRequests = (st: State, ids: string[]) => { if (st.asked) st.asked = st.asked.filter((x) => !ids.includes(x.id)); };
/**
 * A brokerage declined the shipment: said on the file with its reason. Named by the party the importer left the
 * clearance to, that party is told and names another (the importer may still choose one itself). Returns that party.
 */
function brokerTurnedDown(st: State, a: Actor, s: Shipment, why?: string) {
  s.brokerDeclined = { org: a.org, at: now(), ...(why ? { reason: why } : {}) };
  if (s.clearance?.named?.broker !== a.org) return undefined;
  const by = s.clearance.by;
  delete s.clearance.named;
  requestOf(st, s, by, s.importer).state = "open";
  notify(st, wsOf(st, by), by, msg("notice.brokerTurnedDown.1", { org: { org: a.org }, file: { code: `${s.id}` } }),
    msg("notice.brokerTurnedDown.2", { imp: { org: s.importer, owns: true } }), fileHref(wsOf(st, by), s.id),
    { mail: "update", lines: why ? [renderBi(msg("act.brokerTurnedDown.1", { why: { code: `${why}` } }))] : undefined });
  return by;
}

/** The broker accepts an appointment the importer signed: it is the importer's broker, and the shipments it was signed for are its. */
export function acceptAppointment(st: State, a: Actor, importer: string) {
  need(canAnswerAppointment(st, a, importer), "not_asked", "No appointment from this company waits for your answer", "Нет договоров от этой компании, ожидающих вашего ответа");
  needPapers(st, a.org);
  const m = st.mandates.find((x) => x.importer === importer && x.broker === a.org && x.state === "requested")!;
  m.state = "active";
  m.from = now();
  const files = askedFiles(st, importer, a.org);
  offRequests(st, files.map((x) => x.id));
  for (const s of files) {
    giveToBroker(st, s, a.org);
    addEvent(s, now(), renderBi(msg("history.acceptAppointment.1", { actor: { org: a.org, role: true } }), { st, s }), nameOf(st, a));
    // shared with customs as the importer consented when it opened the file, where the appointment consents too
    if (s.customs.shareOnAccept) { if (m.shareWithCustoms && !s.customs.shared) shareOpened(st, s, a); else delete s.customs.shareOnAccept; }
    recheck(st, s);
  }
  audit(st, a, "broker", renderBi(msg("audit.acceptAppointment.1", { importer: { org: importer, owns: true } }), { st }));
  const ids = listIn(files.map((s) => s.id), "en", { and: false });
  notify(st, "trade", importer, msg("notice.acceptAppointment.1", { org: { org: a.org } }),
    files.length ? fragment(msg("act.acceptAppointment.1", { length: { key: (files.length === 1) ? "yes" : "no" }, ids: { code: `${ids}` } })) : b("Your shipments reach it from now.", "Теперь ваши поставки поступают к нему."),
    files.length === 1 ? `/trade/shipment/?id=${files[0].id}` : "/trade/partners/", { mail: "appointment_answered" });
}

/** The broker declines an appointment: it ends, and the importer chooses another broker for the shipments it was signed for. */
export function declineAppointment(st: State, a: Actor, importer: string, reason?: string) {
  need(canAnswerAppointment(st, a, importer), "not_asked", "No appointment from this company waits for your answer", "Нет договоров от этой компании, ожидающих вашего ответа");
  const m = st.mandates.find((x) => x.importer === importer && x.broker === a.org && x.state === "requested")!;
  m.state = "ended";
  m.declined = now();
  const files = askedFiles(st, importer, a.org);
  offRequests(st, files.map((x) => x.id));
  const why = reason?.trim();
  for (const s of files) {
    delete s.awaitingBroker;
    delete s.brokerAskedAt;
    brokerTurnedDown(st, a, s, why);
    addEvent(s, now(), renderBi(why ? msg("history.declineShipment.why", { org: { org: a.org, role: true }, why: { code: why } }) : msg("history.declineShipment.1", { org: { org: a.org, role: true } }), { st, s }), nameOf(st, a));
  }
  audit(st, a, "broker", renderBi(msg("audit.declineAppointment.1", { importer: { org: importer, owns: true } }), { st }));
  const ids = listIn(files.map((s) => s.id), "en", { and: false });
  notify(st, "trade", importer, msg("notice.declineAppointment.1", { org: { org: a.org } }),
    files.length ? renderBi(msg("act.declineAppointment.1", { length: { key: (files.length === 1) ? "yes" : "no" }, ids: { code: `${ids}` } })) : b("Choose a new broker when you need one.", "Выберите нового таможенного представителя, когда понадобится."),
    files.length === 1 ? `/trade/shipment/?id=${files[0].id}` : "/trade/partners/", { mail: "appointment_answered", lines: why ? [renderBi(msg("act.brokerTurnedDown.1", { why: { code: `${why}` } }))] : undefined });
}

/** The brokerage is the importer's broker: it accepted its appointment (one it invited the importer under is signed only). */
const engaged = (st: State, importer: string, broker: string) => st.mandates.some((m) => m.importer === importer && m.broker === broker && m.state === "active");

/** The importer asks its broker to take this shipment on: the file waits for the broker's answer (acceptShipment, declineShipment). */
function askBroker(st: State, a: Actor, s: Shipment, broker: string) {
  s.awaitingBroker = broker;
  s.brokerAskedAt = now();
  addEvent(s, now(), renderBi(msg("history.appointBroker.2", { broker: { org: broker } }), { st }), nameOf(st, a));
  notify(st, "broker", broker, msg("notice.askBroker.1", { importer: { org: s.importer }, file: { code: `${s.id}` } }),
    msg("notice.askBroker.2"),
    "/broker/requests/", { mail: "appointment_asked", shipment: s.id, lines: [askBrokerLine(st, s)], act: "broker.accept" });
}

/** The broker accepts a shipment its client asked it to clear: the file is the broker's, with its appointment for it. */
export function acceptShipment(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canAnswerShipment(st, a, s), "not_asked", "This shipment doesn't wait for your answer", "Эта поставка не ждет вашего ответа");
  needPapers(st, a.org);
  const was = s.broker;
  offRequests(st, [s.id]);
  giveToBroker(st, s, a.org);
  addEvent(s, now(), renderBi(msg("history.acceptAppointment.1", { actor: { org: a.org, role: true } }), { st, s }), nameOf(st, a));
  if (s.customs.shareOnAccept) { if (!s.customs.shared) shareOpened(st, s, a); else delete s.customs.shareOnAccept; }
  recheck(st, s);
  reviewMoved(st, s);
  audit(st, a, "broker", renderBi(msg("audit.acceptShipment.1", { id: { code: `${s.id}` }, importer: { org: s.importer } }), { st }));
  tellImporter(st, s, msg("notice.acceptShipment.1", { org: { org: a.org, role: true }, file: { code: `${s.id}` } }), msg("notice.acceptShipment.2"), { mail: "appointment_answered", act: "broker.accept" });
  // the broker it was taken from reads that it went to another
  if (was) toldTaken(st, s, was, fragment(msg("act.correctDetails.1", { actor: { org: s.importer } }), { st }));
}

/**
 * The broker a file was taken from reads that it went to another, in the shipment's own e-mails: sent to its desk, as
 * the file is no longer its to open (its e-mail said "Open the file", 9 November).
 */
function toldTaken(st: State, s: Shipment, was: string, by: Bi) {
  const act = (x: string) => x.replace(/\.$/, "");
  notify(st, "broker", was, msg("notice.toldTaken.1", { what: { text: b(act(by.en), act(ruOf(by))) }, file: { code: s.id } }), fileLine(s), "/broker/", { mail: "appointment_answered", shipment: s.id });
}

/** The broker declines a shipment its client asked it to clear: the client chooses another broker for it. */
export function declineShipment(st: State, a: Actor, shipId: string, reason?: string) {
  const s = ship(st, shipId);
  need(canAnswerShipment(st, a, s), "not_asked", "This shipment doesn't wait for your answer", "Эта поставка не ждет вашего ответа");
  const why = reason?.trim().slice(0, 500);
  offRequests(st, [s.id]);
  delete s.awaitingBroker;
  delete s.brokerAskedAt;
  delete s.customs.shareOnAccept;
  const arranger = brokerTurnedDown(st, a, s, why);
  addEvent(s, now(), renderBi(why ? msg("history.declineShipment.why", { org: { org: a.org, role: true }, why: { code: why } }) : msg("history.declineShipment.1", { org: { org: a.org, role: true } }), { st, s }), nameOf(st, a));
  recheck(st, s);
  audit(st, a, "broker", renderBi(msg("audit.declineShipment.1", { id: { code: `${s.id}` }, importer: { org: s.importer } }), { st }));
  tellImporter(st, s, msg("notice.declineShipment.1", { org: { org: a.org, role: true }, file: { code: `${s.id}` } }), arranger ? msg("notice.declineShipment.2", { arranger: { org: arranger } }) : b("Choose a new broker for it.", "Выберите для нее нового таможенного представителя."), { mail: "appointment_answered", lines: why ? [renderBi(msg("act.brokerTurnedDown.1", { why: { code: `${why}` } }))] : undefined });
}

/**
 * The file's appointment item holds the importer's appointment of its broker, in force: signed once, it covers every
 * shipment given to the broker (the owner, 7 November), and the file takes a copy of it as the broker takes the file,
 * the shipment's paper for its customs procedures (ТК ЕАЭС ст. 401, 404). With none in force it waits.
 */
function attachAppointment(st: State, s: Shipment, broker: string) {
  const it = s.checklist.find((i) => i.type === "MANDATE");
  if (!it) return;
  const m = st.mandates.find((x) => x.importer === s.importer && x.broker === broker && x.state === "active");
  if (!m) { if (it.doc) { delete it.doc; it.state = "to_submit"; } return; }
  // the appointment of the broker the file had before is replaced by this one: the file sends on the latest only, to
  // whoever had the earlier one (a broker changed after the first had accepted: both went to customs, 9 November)
  const replaced = (id: string) => s.docs.some((x) => st.docs[x]?.supersedes === id);
  const before = s.docs.map((x) => st.docs[x]).find((d) => d?.type === "MANDATE" && d.source !== "papers" && !replaced(d.id));
  // (a copy signed on the file before one appointment covered every shipment keeps its id; back to a broker it had
  // before, a new copy, the earlier one staying replaced)
  let docId = `DOC-${m.id}-${s.id}`;
  for (let n = 2; st.docs[docId] && replaced(docId); n++) docId = `DOC-${m.id}-${s.id}-${n}`;
  // (one the broker recorded from its contract signed outside Sila: the contract, by its number and date, as the broker
  // received it from its client; one signed in Sila carries the contract's number once the broker records it, never Sila's
  // own id for the appointment: audit R2-45, «Договор с таможенным представителем MDT-…»)
  const outside = m.outside && m.contract;
  if (!st.docs[docId]) st.docs[docId] = { id: docId, type: "MANDATE", number: m.contract?.no ?? "", shipment: s.id, issuer: s.importer, submittedBy: outside ? broker : s.importer, person: m.signed?.by ?? "", at: now(),
    version: before ? before.version + 1 : 1, ...(before ? { supersedes: before.id } : {}),
    fingerprint: digest(`${docId}|${now()}`), source: "member", date: outside ? m.contract!.on : m.signed?.at ?? m.from, holder: broker, ...(outside ? { addedFor: s.importer } : {}) };
  it.doc = docId; it.state = "checked"; delete it.reason;
  if (!s.docs.includes(docId)) s.docs.push(docId);
}

/** A file goes to its broker: what the one before owed on it moves to them, and a copy of its appointment in force is the file's paper. */
function giveToBroker(st: State, s: Shipment, broker: string) {
  delete s.brokerDeclined;
  if (s.broker && s.broker !== broker) { dropBrokersDraft(st, s, s.broker); swapParty(st, s, s.broker, broker); }
  // the file had no broker: what the rules give the broker (the agencies' approvals, collecting the delivery order
  // with no agent known) the importer held meanwhile, unless it has applied already; it is the broker's now
  if (!s.broker) for (const it of s.checklist) {
    const by = st.rules.find((r) => r.id === it.rule)?.owner;
    if (isOpen(it) && it.owner === s.importer && (by === "broker" || (by === "agent" && !s.agent))) it.owner = broker;
  }
  s.broker = broker;
  delete s.awaitingBroker;
  delete s.brokerAskedAt;
  attachAppointment(st, s, broker);
}

/** A party swapped on a file: what it owed is the new one's, and the links sent to it stop working. */
function swapParty(st: State, s: Shipment, from: string, to: string) {
  for (const it of s.checklist) if (it.owner === from) it.owner = to;
  // a hand-over it made, or took, ends with it
  if (s.handedTo) { s.handedTo = s.handedTo.filter((h) => h.from !== from && h.to !== from); if (!s.handedTo.length) delete s.handedTo; }
  // the links sent to the party that left stop working: opened, each says it is no longer on the shipment (view.ts
  // linkLive "closed"; manual run E2: a new token made the replaced supplier's link read "not valid, may have expired")
  for (const r of st.requests) if (r.shipment === s.id && r.to === from) { r.state = "done"; delete r.opened; delete r.sent; }
  // and what was sent to it ends there: it sees no more of it, and later versions don't follow it
  const t = now();
  for (const r of [...(s.releases ?? [])]) {
    if (!r.to.includes(from) || (r.until && r.until <= t)) continue;
    r.to = r.to.filter((o) => o !== from);
    s.releases!.push({ ...r, id: uid("RL"), to: [from], until: t, closed: true });
  }
  s.releases = s.releases?.filter((r) => r.to.length);
}

export function setMandateSharing(st: State, a: Actor, id: string, on: boolean) {
  const m = st.mandates.find((x) => x.id === id);
  need(m, "no_appointment", "There is no such appointment", "Такого договора нет");
  need(canSetMandateSharing(m, a), "not_importer", "Only the importer changes what its appointment consents to", "Условия договора меняет только импортер");
  m.shareWithCustoms = on;
  audit(st, a, "trade", on ? renderBi(msg("audit.setMandateSharing.on", { broker: { org: m?.broker ?? "" } }), { st }) : b("Withdrew consent to send files to customs", "Отозвано согласие на отправку досье в таможню"));
}

/** A renewed company paper: the new version is used on every file from now on. */
/** What a commercial registration states about the company itself, as the company gives it with the paper. */
/**
 * What a paper states beside its number: on a commercial registration, the legal name and address; on a bank's licence,
 * its BIC and LEI; on a carrier's terms, its carrier code (a line's SMDG code, an NVOCC's SCAC).
 */
export type PaperDetails = { name?: string; address?: string; bic?: string; lei?: string; code?: string; provider?: "SMDG" | "NMFTA";
  /** on an authority to sign: the people it names as signing for the company */
  signatories?: string[] };

/**
 * A verified company's new paper: the company's own details follow it (its numbers; on its commercial registration,
 * its legal name and address), and Sila's reviewer checks the paper and each change against the issuer while the
 * company keeps working. A company still registering is compared with what it registered instead (review.ts).
 */
function fromPaper(st: State, a: Actor, type: DocType, docId: string, details?: PaperDetails) {
  const o = st.orgs[a.org], d = st.docs[docId];
  if (!o || !d) return;
  const changes: { label: Bi; was: string; now: string }[] = [];
  const change = (label: Bi, was: string | undefined, next: string | undefined, apply: (v: string) => void) => {
    const v = next?.trim();
    if (!v || v === (was ?? "").trim()) return;
    changes.push({ label, was: was ?? "", now: v });
    apply(v);
  };
  const verified = o.verified === "verified";
  const key = ({ CR: "cr", CBL: "brokerLicence" } as const)[type as "CR" | "CBL"];
  // (its own line, beside the paper's: "State registration number 1027800000001 → 1027800000002")
  if (key && verified) change(b(`${DOC[type].name.en} number`, `Номер документа «${ruOf(DOC[type].name)}»`), o.ids[key], d.number, (v) => { o.ids = { ...o.ids, [key]: v }; });
  if (type === "CR" && details) {
    change(b("Legal name", "Полное наименование"), o.name.en, details.name, (v) => {
      if (shortFromName(o)) o.short = { en: shortNameOf(v) };
      o.name = { en: v };
    });
    change(b("Registered address", "Юридический адрес"), o.city.en, details.address, (v) => { o.city = { en: v }; });
  }
  // the identifiers a bank's licence and a carrier's terms carry: their form is checked as given (parties.ts); the
  // registers that issue them (SWIFT, GLEIF, SMDG, NMFTA) are for Sila's checks and its reviewer
  if (type === "BANKLIC" && details) {
    change(b("BIC (SWIFT code)", "BIC (код SWIFT)"), o.ids.bic, details.bic?.toUpperCase(), (v) => { o.ids = { ...o.ids, bic: v }; });
    change(b("Legal entity identifier (LEI)", "Идентификатор юридического лица (LEI)"), o.ids.lei, details.lei?.toUpperCase(), (v) => { o.ids = { ...o.ids, lei: v }; });
  }
  if (type === "CARRIAGE" && details?.code)
    change(b("Carrier code", "Код перевозчика"), o.carrier?.code, details.code.toUpperCase(), (v) => { o.carrier = { ...o.carrier, code: v, provider: details.provider ?? o.carrier?.provider ?? "SMDG" }; });
  // who the authority names as signing for the company: its signer on a request link is one of them
  const names = NAMES_SIGNERS.includes(type) ? signerNames(details?.signatories) : [];
  if (names.length) change(b("Authorised to sign", "Уполномоченные подписывать"), o.signatories && listIn(o.signatories, "en", { and: false }), listIn(names, "en", { and: false }), () => { o.signatories = names; });
  if (!verified) {
    // still being verified: what it gave goes beside its papers on the application
    const open = st.verifications.find((x) => x.org === a.org && !x.person && x.state === "pending_review");
    for (const c of changes.filter((x) => !/name|address/i.test(x.label.en)))
      if (open && !open.evidence.some((e) => e.label.en === c.label.en && e.note?.en.startsWith(c.now))) open.evidence.push({ label: c.label, ok: null, doc: docId, note: b(`${c.now}: given with the ${DOC[type].name.en.toLowerCase()}, to be checked`, `${c.now}: указано в документе «${ruOf(DOC[type].name)}», подлежит проверке`) });
    return;
  }
  // a verified company: its paper and what changed with it go to Sila's reviewer; the company keeps working meanwhile
  let v = st.verifications.find((x) => x.org === a.org && !x.person && x.state === "pending_review");
  if (!v) {
    v = { id: uid("KYB"), org: a.org, at: now(), state: "pending_review", evidence: [] };
    st.verifications.unshift(v);
    notify(st, "admin", OPERATOR, msg("notice.fromPaper.1", { short: { text: o.short } }),
      msg("notice.fromPaper.2", { doc: { text: DOC[type].name, noun: true }, has: { key: changes.length ? "yes" : "no" }, changes: { list: changes.map((c) => ({ text: c.label, noun: true as const })), join: "bare" } }), "/admin/verifications/");
  }
  for (const c of changes) v.evidence.push({ label: c.label, ok: null, doc: docId,
    note: b(`${c.was || "—"} → ${c.now}, as on the new ${lowerFirst(DOC[type].name.en)}: to be checked`, `${c.was || "—"} → ${c.now}, как в новом документе «${ruOf(DOC[type].name)}»: подлежит проверке`) });
  attachToVerification(st, a.org, type, docId);
  if (changes.length) audit(st, a, wsOf(st, a.org), renderBi(msg("audit.fromPaper.updated", { changes: { list: changes.map((c) => ({ msg: msg("audit.fromPaper.change", { label: { text: c.label, noun: true }, now: { code: `${c.now}` } }) })) } })));
}

/** The names an authority to sign gives, each once, as typed. */
const signerNames = (ns?: string[]) => [...new Set((ns ?? []).map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean))];

/**
 * A company that acts from request links gives, with the paper naming who signs for it, those people's names: its
 * signer on a link picks one (who acts for a company: ГК РФ ст. 53, 185).
 */
function paperSigners(st: State, a: Actor, type: DocType, d?: PaperDetails) {
  if (!NAMES_SIGNERS.includes(type)) return;
  const ns = signerNames(d?.signatories);
  need(!byLink(st, a.org) || fabricating() || ns.length, "no_signatories", "Name who it authorises to sign for the company", "Укажите, кого он уполномочивает подписывать от имени компании");
  need(ns.length <= 30 && ns.every((n) => n.length >= 3 && n.length <= 120), "bad_signatories", "Give each signatory's full name, one per line", "Укажите полное имя каждого подписанта, по одному в строке");
}

/** The identifiers a paper carries, in the form their standards set: a bank's BIC and LEI, a carrier's code. */
function paperIds(type: DocType, d?: PaperDetails) {
  need(type !== "BANKLIC" || fabricating() || !!d?.bic?.trim(), "no_bic", "Give the bank's BIC (SWIFT code)", "Укажите SWIFT-код (BIC) банка");
  need(!d?.bic?.trim() || validBic(d.bic), "bad_bic", "A BIC is 8 or 11 letters and digits: bank, country, location, and an optional branch", "SWIFT-код — 8 или 11 букв и цифр: банк, страна, местонахождение и, при необходимости, филиал");
  need(!d?.lei?.trim() || validLei(d.lei), "bad_lei", "That isn't a valid LEI: 20 characters whose last two are check digits", "Это недействительный LEI: 20 символов, последние два — контрольные цифры");
  need(type !== "CARRIAGE" || fabricating() || !!d?.code?.trim(), "no_code", "Give your carrier code: a line's SMDG code, or an NVOCC's SCAC", "Укажите код перевозчика: код SMDG линии или SCAC NVOCC");
  need(!d?.code?.trim() || validCarrierCode(d.code), "bad_code", "A carrier code is 2 to 4 letters", "Код перевозчика — от 2 до 4 букв");
}

export function renewPaper(st: State, a: Actor, type: DocType, file?: DocFile, entered?: Entered, details?: PaperDetails) {
  const p = st.papers.find((x) => x.org === a.org && x.type === type);
  need(p, "no_paper", "There is no such paper on record to renew", "Такого документа для продления нет");
  // the real product: the renewed paper's own number and expiry, from the paper itself
  need(fabricating() || (file?.sha256 && entered?.number?.trim()), "no_file", "Upload the paper and give its number", "Загрузите документ и укажите его номер");
  formStated(type, entered);
  if (details) paperIds(type, { ...details, bic: details.bic ?? st.orgs[a.org].ids.bic, code: details.code ?? st.orgs[a.org].carrier?.code });
  paperSigners(st, a, type, details?.signatories ? details : { signatories: st.orgs[a.org].signatories });
  const old = st.docs[p.doc];
  const id = uid("DOC");
  const valid = !fabricating() ? undefined : old?.validUntil ? addDays(now(), PERIODS.renewedPaperDays) : undefined;
  st.docs[id] = { ...old, id, at: now(), date: now(), version: (old?.version ?? 1) + 1, supersedes: old?.id, fingerprint: file?.sha256 ?? digest(id + now()), validUntil: valid, person: a.person, ...(file ? { file } : {}) };
  applyEntered(st.docs[id], entered);
  p.doc = id; p.validUntil = st.docs[id].validUntil; if (entered?.number) p.number = st.docs[id].number;
  if (st.docs[id].issuingBody) p.issuedBy = st.docs[id].issuingBody!;
  if (file) attachToVerification(st, a.org, type, id);
  fromPaper(st, a, type, id, details);
  intoOpenFiles(st, a.org);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.renewPaper.1", { name: { text: DOC[type].name } })));
}

/**
 * A trading company's paper uploaded for the first time (after registering, a registration that gave only its number)
 * or replaced: the file and what it states. Sila's reviewer opens it beside the company's verification.
 */
export function addPaper(st: State, a: Actor, type: DocType, file?: DocFile, entered?: Entered, details?: PaperDetails) {
  need(canKeepPapers(st, a), "not_your_papers", "Only a trading company's or a brokerage's own people keep its papers", "Документы компании ведут только сотрудники самой торговой компании или таможенного представителя");
  need(papersFor(st.orgs[a.org]).includes(type), "not_a_paper", "That isn't one of the company's papers", "Это не документ компании");
  need(fabricating() || (file?.sha256 && entered?.number?.trim()), "no_file", "Upload the paper and give its number", "Загрузите документ и укажите его номер");
  formStated(type, entered);
  paperIds(type, details);
  const cur = st.papers.find((x) => x.org === a.org && x.type === type);
  if (cur) return renewPaper(st, a, type, file, entered, details);
  paperSigners(st, a, type, details);
  const id = uid("DOC"), t = now();
  const doc: Doc = { id, type, number: "", issuer: a.org, submittedBy: a.org, person: a.person, at: t, version: 1, fingerprint: file?.sha256 ?? digest(`${id}|${t}`), source: "papers", date: t, holder: a.org, ...(file ? { file } : {}) };
  applyEntered(doc, entered);
  st.docs[id] = doc;
  st.papers.push({ org: a.org, type, number: doc.number, issuedBy: doc.issuingBody ?? b(""), validUntil: doc.validUntil, doc: id });
  if (file) attachToVerification(st, a.org, type, id);
  fromPaper(st, a, type, id, details);
  intoOpenFiles(st, a.org);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.addPaper.1", { name: { text: DOC[type].name }, number: { code: `${doc.number}` } })));
}

/**
 * A company paper uploaded or renewed: the files not yet declared that carry the old version, or still wait for the
 * paper, take the new one.
 */
function intoOpenFiles(st: State, org: string) {
  // the company's open files read its papers from its account: their checks are read again with the new one
  for (const s of st.shipments) {
    if (s.importer !== org || s.cancelled || s.declaration.state !== "not_ready") continue;
    recheck(st, s);
  }
}

/** The paper behind a line of the company's open verification, or a new line for it. */
function attachToVerification(st: State, org: string, type: DocType, doc: string) {
  let v = st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review");
  // refused, the company gives its papers again: a new verification, on what it now has on record
  const o = st.orgs[org];
  if (!v && o && o.verified !== "verified" && givesPapers(o) && st.verifications.some((x) => x.org === org && !x.person && x.state === "rejected")) {
    v = { id: uid("KYB"), org, at: now(), state: "pending_review", evidence: [NOT_SCREENED()] };
    st.verifications.unshift(v);
    o.verified = "pending";
    for (const p of st.papers.filter((x) => x.org === org && x.type !== type)) attachToVerification(st, org, p.type, p.doc);
  }
  if (!v) return;
  const label = { CR: "Commercial registration", SIG: "Authorised signatory", CBL: "Register of customs representatives", EXTRACT: "Registry extract" }[type as string] ?? DOC[type].name.en;
  const d = st.docs[doc];
  const note = fragment(msg("act.attachToVerification.1", { number: { code: `${d.number}` } }));
  const e = v.evidence.find((x) => x.label.en === label || x.label.en === DOC[type].name.en);
  if (e) { e.doc = doc; e.ok = null; e.note = note; }
  else v.evidence.push({ label: type === "SIG" || type === "CR" || type === "CBL" ? { en: label } : DOC[type].name, ok: null, note, doc });
  // every paper given: the registration is complete, and Sila's checks run on it (a paper replaced later runs them again)
  if (givesPapers(o) && !papersMissing(st, org).length) applicationReady(st, v);
}

/**
 * An application is complete (a Russian company's papers all given, a supplier's checklist): Sila's checks run on it now
 * (the server screens it and runs its due diligence on the change), and Sila's reviewers hear it is ready to decide
 * once the results are in (checksIn). The demo has no server to run them: its results stand as they are.
 */
function applicationReady(st: State, v: Verification) {
  v.ready = now();
  delete v.checked;
  if (fabricating()) checksIn(st, v.org);
}

/**
 * Sila's checks came in on a complete application: Sila's reviewers hear once that it is ready to decide, with how
 * much of what the checks found weighs high or medium. Nothing is decided here: the reviewer decides every application.
 */
function checksIn(st: State, org: string) {
  const v = st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review" && x.ready && !x.checked), o = st.orgs[org];
  if (!v || !o) return;
  v.checked = now();
  const n = reviewSummary(reviewOf(st, v, now()));
  const found = n.high || n.medium || n.manual
    ? b(listIn([n.high && `${n.high} high`, n.medium && `${n.medium} medium`, n.manual && `${n.manual} to check by hand`].filter(Boolean), "en", { and: false }), listIn([n.high && `высоких: ${n.high}`, n.medium && `средних: ${n.medium}`, n.manual && `для ручной проверки: ${n.manual}`].filter(Boolean), "ru", { and: false }))
    : b("nothing found", "ничего не найдено");
  notify(st, "admin", OPERATOR, msg("notice.checksIn.1", { short: { text: o.short } }), msg("notice.checksIn.2", { found: { text: found } }), "/admin/verifications/");
}

/**
 * The broker records its own contract with the importer as customs representative, its number and date, on the
 * appointment: graph 54 of the declarations it files for the importer names it (Решение КТС № 257, графа 54; RL-07).
 */
export function recordBrokerContract(st: State, a: Actor, id: string, no: string, on: string) {
  const m = st.mandates.find((x) => x.id === id);
  need(m && canRecordBrokerContract(m, a), "no_appointment", "There is no such appointment of yours in force", "Такого действующего назначения у вас нет");
  const n = no.trim(), day = on.trim().slice(0, 10);
  need(n && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)), "bad_contract", "Give the contract's number and date", "Укажите номер и дату договора");
  m.contract = { no: n, on: day };
  audit(st, a, "broker", renderBi(msg("audit.recordBrokerContract.1", { no: { code: n }, on: { code: declDay(day) }, importer: { org: m.importer } }), { st }));
}

export function endMandate(st: State, a: Actor, id: string) {
  const m = st.mandates.find((x) => x.id === id);
  need(m, "no_appointment", "There is no such appointment", "Такого договора нет");
  need(canEndMandate(m, a), "not_party", "Only the importer or the broker ends an appointment", "Прекратить договор может только импортер или таможенный представитель");
  if (m.state === "ended") return;
  // one nobody signed yet is withdrawn: it never appointed anyone (the files waiting for the brokerage to register and
  // accept them wait for another broker, brokerOff)
  if (m.state === "pending") {
    brokerOff(st, m.importer, m.broker);
    st.mandates = st.mandates.filter((x) => x.id !== id);
    audit(st, a, wsOf(st, a.org), renderBi(msg("audit.endMandate.1", { broker: { org: m.broker } }), { st }));
    return;
  }
  m.state = "ended";
  brokerOff(st, m.importer, m.broker);
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.endMandate.2", { id: { code: `${id}` } })));
  // the other side is told, by e-mail too: an importer, to name another broker for its files not yet declared (manual
  // run E2: the brokerage ended it, the importer's files lost their broker, and the importer heard of it only in Sila)
  const by = orgName(st, a.org);
  if (a.org === m.broker) notify(st, "trade", m.importer, msg("notice.endMandate.1", { by: { text: by } }),
    msg("notice.endMandate.2"), "/trade/partners/", { mail: "appointment_answered" });
  else notify(st, "broker", m.broker, msg("notice.endMandate.3", { by: { text: by } }),
    msg("notice.endMandate.4"), "/broker/", { mail: "appointment_answered" });
}

/**
 * The declaration a broker's people prepared (or its signatory approved and nobody filed) was an act under its
 * appointment: it doesn't pass to the next broker, which is appointed as the first was and prepares its own (History
 * keeps who prepared this one). Read by the end of an appointment and by a file given to another broker.
 */
function dropBrokersDraft(st: State, s: Shipment, broker: string) {
  if (s.declaration.state !== "draft" && s.declaration.state !== "approved") return;
  const signed = s.declaration.state === "approved";
  eachDeclaration(s, ({ preparedBy: _p, preparedAt: _pa, approvedBy: _a, approvedAt: _aa, ...d }) => (d.state === "draft" || d.state === "approved" ? { ...d, state: "not_ready", droppedFrom: broker } : { preparedBy: _p, preparedAt: _pa, approvedBy: _a, approvedAt: _aa, ...d }));
  addEvent(s, now(), renderBi(msg(signed ? "history.brokerOff.signed" : "history.brokerOff.2", { broker: { org: broker } }), { st }), b("Sila", "Sila"), "gov");
}

/**
 * An appointment that ended authorises nothing (ТК ЕАЭС ст. 401, 405): the broker comes off the importer's
 * files not yet declared, what it held goes back to the importer, and each file waits for a broker again.
 */
function brokerOff(st: State, importer: string, broker: string) {
  // (and the files that asked it and wait for its answer, or for it to register: each waits for another broker, told so
  // as the files it took are; manual run E2, the brokerage ended it while a file waited for it, which lost its broker
  // with nothing on the file or to the importer)
  for (const s of st.shipments.filter((x) => x.importer === importer && x.awaitingBroker === broker && x.broker !== broker && !x.cancelled && !isDeclared(x))) {
    delete s.awaitingBroker; delete s.brokerAskedAt; s.brokerLeft = { org: broker, at: now() };
    addEvent(s, now(), renderBi(msg("history.brokerOff.asked", { broker: { org: broker } }), { st }), b("Sila", "Sila"));
    notify(st, "trade", importer, msg("notice.brokerOff.1", { file: { code: `${s.id}` } }),
      msg("notice.brokerOff.2", { broker: { org: broker, owns: true } }), fileHref("trade", s.id), { mail: "update" });
  }
  // (a declaration approved and not yet recorded filed included: the broker no longer files it, and the importer gives the
  // file to another, which signs its own; QA WL-13, ТК ЕАЭС ст. 401, 405)
  for (const s of st.shipments.filter((x) => x.importer === importer && x.broker === broker && !x.cancelled && (!isDeclared(x) || declStage(x) === "approved"))) {
    for (const it of s.checklist) {
      if (it.type === "MANDATE") { it.state = "to_submit"; delete it.doc; }
      else if (it.owner === broker && isOpen(it)) it.owner = importer;
    }
    delete s.broker; s.brokerLeft = { org: broker, at: now() };
    addEvent(s, now(), renderBi(msg("history.brokerOff.1", { broker: { org: broker } }), { st }), b("Sila", "Sila"));
    dropBrokersDraft(st, s, broker);
    notify(st, "trade", importer, msg("notice.brokerOff.1", { file: { code: `${s.id}` } }),
      msg("notice.brokerOff.2", { broker: { org: broker, owns: true } }), fileHref("trade", s.id), { mail: "update" });
  }
}

/** Add a supplier who is not on Sila yet: they get a request link by e-mail and submit inside Sila. */
export function inviteOrg(st: State, a: Actor, name: string, country: string, email: string, profile: "exporter" | "forwarder" | null = "exporter"): string {
  need(namesCompany(st, a), "not_member", "Only someone working at a company on Sila names another by its e-mail", "Указать другую компанию по электронной почте может только сотрудник компании, работающей в Sila");
  // the same company, by its e-mail, is invited once: its later files go to the same record
  const e = email.trim().toLowerCase(), same = (o?: Org) => !!o && o.kind === "trading" && (o.profile ?? null) === profile && !o.removed;
  // (a supplier may be named without its e-mail: whoever names it holds its papers, and Sila writes to it never; a
  // forwarder books the carriage on its link, so it always has one)
  need(!!e || profile === "exporter", "bad_email", "Give a valid e-mail address", "Укажите действующий адрес электронной почты");
  const known = e ? Object.values(st.orgs).find((o) => o.email.trim().toLowerCase() === e && same(o)) : undefined;
  if (known) return known.id;
  // an address someone works at a company on Sila under (a colleague named for a file) names that company: its people
  // work the file from their account, and no second record is made for it
  const at = e ? Object.values(st.people).find((p) => !p.left && p.email?.trim().toLowerCase() === e && same(st.orgs[p.org]) && st.orgs[p.org].member) : undefined;
  if (at) return at.org;
  const id = newOrgId();
  {
    st.orgs[id] = { id, kind: "trading", ...(profile ? { profile } : {}), ...partyNames({ en: name }), country, city: { en: "", ru: "" }, verified: "unverified", member: false, email, ids: {},
      // a foreign supplier is verified and monitored from the start: its three checks wait for Sila to make them
      ...(profile === "exporter" && !isHome(country) ? { kyb: { checks: UNCHECKED(), alerts: [] } } : {}) };
    if (e) st.people[`p-${id}`] = { id: `p-${id}`, org: id, name: { en: email.split("@")[0] }, admin: true, email, unnamed: true,
      // (a company asked for a document on a file, of no profile yet: an inspection company, an insurer)
      role: profile === "forwarder" ? b("Forwarder contact", "Контактное лицо экспедитора") : profile ? b("Supplier contact", "Контактное лицо поставщика") : b("Contact", "Контактное лицо") };
    audit(st, a, "trade", renderBi(msg("audit.inviteOrg.1", { name: { code: `${name}` }, email: { code: `${email}` } })));
  }
  return id;
}

/**
 * The broker's own client off Sila that a name or an e-mail names: one it invited or recorded before, by the same
 * e-mail, or by the same name with its quotes, case and spacing aside ("ООО «Пример»" is "ООО Пример"). A client is
 * one company on the broker's desk however often it is added (the real shipments' run: a client invited, then recorded
 * under its contract, stood twice).
 */
export function brokersClientNamed(st: State, broker: string, name: string, email?: string): string | undefined {
  const bare = (s: string) => s.toLowerCase().replace(/[«»"“”„'’.,\s]+/g, "");
  const mail = email?.trim().toLowerCase() ?? "";
  return st.mandates.filter((m) => m.broker === broker && m.state !== "ended").map((m) => st.orgs[m.importer])
    .find((o) => !!o && !o.removed && !o.member && ((!!mail && o.email?.trim().toLowerCase() === mail) || (!!bare(name) && [o.name, o.short].some((x) => !!x && Object.values(x).some((v) => typeof v === "string" && bare(v) === bare(name))))))?.id;
}

/**
 * A broker inviting a client company: Sila e-mails it a link to register and appoint the broker. Until it does, the
 * appointment waits on the desk. A client it already has off Sila is invited as itself, not added again.
 */
export function inviteClient(st: State, a: Actor, name: string, email: string): string | undefined {
  const had = brokersClientNamed(st, a.org, name, email);
  const id = had ?? newOrgId();
  {
    need(invitesClients(st, a), "not_broker", "Only a customs brokerage invites clients", "Приглашать клиентов может только таможенный представитель");
    const n = { en: name.trim() };
    if (had) st.orgs[id].email = email.trim();
    else {
      st.orgs[id] = { id, kind: "trading", profile: "importer", ...partyNames(n), country: HOME.country, city: HOME.city, verified: "unverified", member: false, email: email.trim(), ids: {} };
      st.mandates.push({ id: uid("MDT"), importer: id, broker: a.org, state: "pending", invitedBy: a.org, from: now(), shareWithCustoms: false });
    }
    st.mails.unshift({ id: uid("ML"), at: now(), to: id, email: email.trim(), subject: fragment(msg("act.inviteClient.1", { actor: { org: a.org } }), { st }), href: `/register/?invite=${id}`, kind: "invite_client" });
    audit(st, a, "broker", renderBi(msg("audit.inviteClient.1", { n: { text: n }, trim: { code: `${email.trim()}` } })));
  }
  return id;
}

/**
 * A brokerage records a client it holds a contract with as its customs representative, signed outside Sila: the
 * client by its name and ИНН (and КПП), the contract by its number and date, the document of its authority (ТК ЕАЭС
 * ст. 401, 405; graph 54 of the declarations names it). The appointment is in force at once, and the broker opens and
 * runs the client's shipments itself; the client need not be on Sila. A client already on Sila appoints its broker there.
 */
export function recordClient(st: State, a: Actor, c: { name: string; inn?: string; kpp?: string; ogrn?: string; address?: string; email?: string; contract?: { no: string; on: string } }): string {
  need(recordsClients(st, a), "not_broker", "Only a customs brokerage records its clients", "Вносить клиентов может только таможенный представитель");
  // (a client is added by its name and e-mail alone, the owner c30: its ИНН, ОГРН and address are the broker's to key in
  // its filing software from the contract; given here, each is checked as the declaration needs it, гр. 8, 14)
  const name = c.name.trim(), inn = c.inn?.replace(/\s/g, "") ?? "", kpp = c.kpp?.replace(/\s/g, "") || undefined, email = c.email?.trim() ?? "";
  need(name, "no_name", "Give the client's name", "Укажите наименование клиента");
  const address = c.address?.trim() ?? "";
  // (a Russian organisation's ИНН is 10 digits, an individual entrepreneur's 12; its КПП 9 characters)
  need(!inn || innGiven(inn), "bad_inn", "Give the client's ИНН: 10 digits, or 12 for an individual entrepreneur, with its check digits right", "Укажите ИНН клиента: 10 цифр или 12 для индивидуального предпринимателя, с верными контрольными цифрами");
  // (its state registration number, the ОГРН of its ЕГРЮЛ record, 13 digits, or an entrepreneur's ОГРНИП, 15)
  const ogrn = c.ogrn?.replace(/\s/g, "") ?? "";
  need(!ogrn || ((inn ? inn.length === 10 ? /^\d{13}$/.test(ogrn) : /^\d{15}$/.test(ogrn) : /^\d{13}(\d{2})?$/.test(ogrn)) && validOgrn(ogrn)), "bad_ogrn", "Give the client's ОГРН: 13 digits, or the ОГРНИП's 15 for an individual entrepreneur, with its check digit right", "Укажите ОГРН клиента: 13 цифр или 15 цифр ОГРНИП для индивидуального предпринимателя, с верной контрольной цифрой");
  need(!kpp || (!!inn && kppGiven(inn, kpp)), "bad_kpp", "Give the client's КПП: 9 characters, as the tax office gave it; an individual entrepreneur has none", "Укажите КПП клиента: 9 знаков, как его присвоила налоговая; у индивидуального предпринимателя КПП нет");
  need(!email || /^\S+@\S+\.\S+$/.test(email), "bad_email", "Give the client's e-mail as an address, or leave it out", "Укажите электронную почту клиента или оставьте поле пустым");
  const no = c.contract?.no.trim() ?? "", on = c.contract?.on.trim().slice(0, 10) ?? "";
  need((!no && !on) || (no && /^\d{4}-\d{2}-\d{2}$/.test(on) && !Number.isNaN(Date.parse(on))), "bad_contract", "Give the contract's number and date", "Укажите номер и дату договора");
  const contract = no ? { no, on } : undefined;
  // the same client by its ИНН is recorded once: an importer on Sila already appoints its broker there
  const known = inn ? Object.values(st.orgs).find((o) => !o.removed && o.kind === "trading" && o.ids.customsCode === inn) : undefined;
  need(!known?.member, "client_on_sila", "This company is on Sila: it appoints you there", "Эта компания работает в Sila: она назначает вас там");
  // (and the broker's own client off Sila by its e-mail or name, invited before: recorded now under the contract)
  const had = known ? undefined : brokersClientNamed(st, a.org, name, email);
  const id = known?.id ?? had ?? newOrgId();
  if (had) { const o = st.orgs[had]; if (email) o.email = email; if (address) o.city = { en: address }; o.ids = { ...o.ids, ...(inn ? { customsCode: inn } : {}), ...(ogrn ? { cr: ogrn } : {}), ...(kpp ? { kpp } : {}) }; }
  if (!known && !had) st.orgs[id] = { id, kind: "trading", profile: "importer", ...partyNames({ en: name }), country: HOME.country, city: { en: address }, verified: "unverified", member: false, email,
    ids: { ...(inn ? { customsCode: inn } : {}), ...(ogrn ? { cr: ogrn } : {}), ...(kpp ? { kpp } : {}) } };
  const m = st.mandates.find((x) => x.importer === id && x.broker === a.org && x.state !== "ended");
  if (m) Object.assign(m, { state: "active", outside: true, ...(contract ? { contract } : {}) });
  else st.mandates.push({ id: uid("MDT"), importer: id, broker: a.org, state: "active", invitedBy: a.org, from: now(), shareWithCustoms: false, outside: true, ...(contract ? { contract } : {}) });
  audit(st, a, "broker", renderBi(msg("audit.recordClient", { name: { text: { en: name } }, c: { key: contract ? "yes" : "no" }, no: { code: no }, on: { code: on ? declDay(on) : "" } }), { st }));
  return id;
}

/** The brokerage at an e-mail: its own address, or (on Sila) the address of someone working there. */
/** A file sent to a company by the address of someone working there goes to that person at once, whether or not the
 * company has an administrator (the owner, c46: «Сотрудник сразу должен назначаться по мэйлу совпадению»). */
function handToAddressee(st: State, s: Shipment | undefined, org: string, email: string) {
  const mail = email.trim().toLowerCase();
  const p = s && Object.values(st.people).find((x) => x.org === org && !x.left && x.email?.trim().toLowerCase() === mail);
  if (s && p && st.orgs[org]?.email.trim().toLowerCase() !== mail) s.handler = { ...s.handler, [org]: p.id };
}

export function brokerageAt(st: Pick<State, "orgs" | "people">, email: string): Org | undefined {
  const mail = email.trim().toLowerCase();
  const staff = new Set(Object.values(st.people).filter((p) => !p.left && p.email?.trim().toLowerCase() === mail).map((p) => p.org));
  return Object.values(st.orgs).find((o) => o.kind === "broker" && !o.removed && (o.email.trim().toLowerCase() === mail || (o.member && staff.has(o.id))));
}

/**
 * An importer inviting its customs broker, not on Sila yet: Sila e-mails the brokerage a link to register. Its name is
 * the one it registers with: until then it goes by its e-mail (`name` only where one is given). Its appointment is
 * signed as it is invited (appointBrokerByEmail) and waits for its answer once it has registered; one invited without
 * (before) is signed once it has. `file`: invited for that file, which waits for them.
 */
export function inviteBroker(st: State, a: Actor, name: string, email: string, file?: string): string | undefined {
  need(invitesBroker(st, a), "not_importer", "Only an importer invites its customs broker", "Пригласить таможенного представителя может только импортер");
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), "no_broker", "Give the brokerage's e-mail", "Укажите электронную почту таможенного представителя");
  const s = file ? ship(st, file) : undefined;
  need(!s || (s.importer === a.org && !s.broker && !s.cancelled), "has_broker", "Only your own file with no broker yet waits for a broker you invite", "Приглашенного представителя может ждать только ваше собственное досье без таможенного представителя");
  // the same brokerage, by its e-mail (its own, or on Sila, someone's working there), is one record
  const known = brokerageAt(st, email);
  // one on Sila already becomes this importer's broker to appoint: its appointment waits for the importer's signature
  if (known?.member) {
    need(!known.suspended, "broker_suspended", "This brokerage's account is suspended", "Учетная запись этого таможенного представителя приостановлена");
    need(!st.mandates.some((m) => m.importer === a.org && m.broker === known.id && m.state === "active"), "already_your_broker", "This brokerage is already your broker", "Этот таможенный представитель уже работает с вами");
    if (!st.mandates.some((m) => m.importer === a.org && m.broker === known.id && m.state !== "ended"))
      st.mandates.push({ id: uid("MDT"), importer: a.org, broker: known.id, state: "pending", ...(s ? { file: s.id } : {}), from: now(), shareWithCustoms: false });
    audit(st, a, "trade", renderBi(msg("audit.inviteBroker.1", { name: { text: known.name } })));
    if (s) {
      s.awaitingBroker = known.id;
      handToAddressee(st, s, known.id, email);
      delete s.brokerAskedAt;
      addEvent(s, now(), renderBi(msg("history.inviteBroker.1", { short: { text: known.short } })), nameOf(st, a));
    }
    return known.id;
  }
  const id = known?.id ?? newOrgId();
  const n = { en: name.trim() || email.trim() };
  if (!known) st.orgs[id] = { id, kind: "broker", ...partyNames(n), country: HOME.country, city: HOME.city, verified: "unverified", member: false, email: email.trim(), ids: {} };
  if (!st.mandates.some((m) => m.importer === a.org && m.broker === id && m.state !== "ended"))
    st.mandates.push({ id: uid("MDT"), importer: a.org, broker: id, state: "pending", ...(s ? { file: s.id } : {}), from: now(), shareWithCustoms: false });
  st.mails.unshift({ id: uid("ML"), at: now(), to: id, email: email.trim(), subject: fragment(msg("act.inviteBroker.1", { actor: { org: a.org } }), { st }), href: `/register/?invite=${id}`, kind: "invite_broker" });
  audit(st, a, "trade", renderBi(msg("audit.inviteBroker.2", { n: { text: n }, trim: { code: `${email.trim()}` } })));
  if (s) {
    s.awaitingBroker = id;
    delete s.brokerAskedAt;
    addEvent(s, now(), renderBi(msg("history.inviteBroker.2", { n: { text: n } })), nameOf(st, a));
  }
  return id;
}

/**
 * The e-mail of a company not on Sila yet, corrected by whoever brought it in (canChangeEmail): its contact takes the
 * new address and the links that went to the old one stop working. An order it hasn't answered goes to the new address
 * at once, with its new link (nothing else asks for it again); a request on a shipment, or the invitation, goes again
 * when asked for. Returns the company when it has an invitation pending (its old invitation link is retired with it).
 */
export function changeEmail(st: State, a: Actor, org: string, email: string): string | undefined {
  const o = st.orgs[org];
  need(o, "no_company", "There is no such company", "Такой компании нет");
  need(canChangeEmail(st, a, org), "not_yours", "Only the company that added it corrects its e-mail, until it registers", "Электронную почту исправляет только добавившая ее компания — до регистрации");
  const e = email.trim();
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), "bad_email", "Give a valid e-mail address", "Укажите действующий адрес электронной почты");
  if (e.toLowerCase() === o.email.trim().toLowerCase()) return undefined;
  const was = o.email;
  o.email = e;
  // its people are placeholders until it registers: the contact Sila writes to takes the new address
  for (const p of Object.values(st.people)) if (p.org === org && !p.left) { p.email = e; if (p.unnamed) p.name = { en: e.split("@")[0] }; }
  // (one named without an e-mail has no contact yet: it gets one at the address given)
  if (!was.trim() && !Object.values(st.people).some((p) => p.org === org && !p.left))
    st.people[`p-${org}`] = { id: `p-${org}`, org, name: { en: e.split("@")[0] }, admin: true, email: e, unnamed: true, role: b("Supplier contact", "Контактное лицо поставщика") };
  // the links that went to the old address stop working; nothing goes out again until it is asked for, on the shipment
  // it is for (requestItems) or as the invitation again (inviteBroker)
  for (const r of st.requests.filter((x) => x.to === org && x.state === "open")) {
    const s = st.shipments.find((x) => x.id === r.shipment);
    if (!s || s.cancelled) continue;
    r.token = newToken(); delete r.opened; delete r.sent;
    addEvent(s, now(), renderBi(msg("history.changeEmail.1", { o: { text: o.short, owns: true }, e: { code: `${e}` } })), nameOf(st, a));
    // (the order it never received: sent again now, to the address corrected)
    if (s.exporter === org && orderAwaited(s)) orderSent(st, s);
  }
  const invited = st.mandates.some((x) => x.state === "pending" && (x.broker === org || x.importer === org)) ? org : undefined;
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.changeEmail.1", { short: { text: o.short }, was: { code: `${was}` }, e: { code: `${e}` } })));
  return invited;
}

/**
 * A party not on Sila yet sent its link again, as a new one, by whoever may correct its address (canChangeEmail): the
 * links it had stop working at once, and each file it is asked on goes to the same address with the new one (QA SEC-19:
 * a link forwarded, or in a mailbox someone else now reads, worked to the end of the shipment).
 */
export function reissueLink(st: State, a: Actor, org: string) {
  const o = st.orgs[org];
  need(o, "no_company", "There is no such company", "Такой компании нет");
  need(canChangeEmail(st, a, org), "not_yours", "Only the company that added it sends its link again, until it registers", "Ссылку заново отправляет только добавившая ее компания — до ее регистрации");
  const open = openLinksTo(st, org);
  need(open.length > 0, "no_link", "It has no link open to send again", "У нее нет открытой ссылки, которую можно отправить заново");
  for (const r of open) {
    const s = st.shipments.find((x) => x.id === r.shipment)!;
    r.token = newToken(); delete r.opened; r.sent = now();
    addEvent(s, now(), renderBi(msg("history.reissueLink.1", { o: { text: o.short, owns: true } })), nameOf(st, a));
    st.mails.unshift({ id: uid("ML"), at: now(), to: org, email: contactOf(st, org), shipment: s.id, subject: renderBi(msg("mail.linkReissued", { file: { code: s.id } })), body: renderBi(msg("mail.linkReissued.body")), token: r.token, kind: "request" });
  }
}

/** A company on Sila gives the address it is contacted at: its own, set by its people. */
/** A trading company takes a partner off its list of partners; it comes back once a file with it is open again. */
export function dropPartner(st: State, a: Actor, partner: string) {
  need(st.orgs[partner], "no_company", "There is no such company", "Такой компании нет");
  need(openWith(st, a.org, partner).length === 0, "open_files", "A file with this company is still open", "С этой компанией есть незакрытое досье");
  need(canDropPartner(st, a, partner), "not_yours", "Only the company's own people change its list of partners", "Список партнеров компании меняют только ее сотрудники");
  const o = st.orgs[a.org];
  if (o.dropped?.includes(partner)) return;
  o.dropped = [...(o.dropped ?? []), partner];
}

export function setContact(st: State, a: Actor, email: string) {
  need(canSetContact(st, a), "not_yours", "Only the company's own people set its contact e-mail", "Контактный адрес компании задают только ее сотрудники");
  const e = email.trim();
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), "bad_email", "Give a valid e-mail address", "Укажите действующий адрес электронной почты");
  const o = st.orgs[a.org];
  if (o.email === e) return;
  o.email = e;
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.setContact.1", { e: { code: `${e}` } })));
}

/**
 * An importer gives its taxpayer number (ИНН) and, a company, its registration reason code (КПП): what its declarations
 * name it by (ДТ графы 8 и 14, «ИНН/КПП», Решение КТС № 257). A number with its check digits wrong is refused; a
 * verified company that changes it goes back to Sila's reviewer (DR-03). `kpp` left out keeps the one given; "" clears it.
 */
export function setCustomsCode(st: State, a: Actor, code: string, kpp?: string) {
  need(canSetCustomsCode(st, a), "not_yours", "Only the importer's own people give its taxpayer number", "ИНН импортера указывают только его сотрудники");
  const c = code.trim(), k = kpp?.trim().toUpperCase();
  need(innGiven(c), "bad_customs_code", "Give the company's taxpayer number (INN): 10 digits, or 12 for a sole trader, with its check digits right", "Укажите ИНН компании: 10 цифр, у индивидуального предпринимателя 12, с верными контрольными цифрами");
  need(!k || kppGiven(c, k), "bad_kpp", "Give the company's registration reason code (KPP): 9 characters, as the tax office gave it; a sole trader has none", "Укажите КПП: 9 знаков, как его присвоила налоговая; у индивидуального предпринимателя КПП нет");
  const o = st.orgs[a.org];
  const keep = k === undefined ? (c.length === 10 ? o.ids.kpp : undefined) : k || undefined;
  if (o.ids.customsCode === c && o.ids.kpp === keep) return;
  const was = o.ids.customsCode;
  const { kpp: _was, ...ids } = o.ids;
  o.ids = { ...ids, customsCode: c, ...(keep ? { kpp: keep } : {}) };
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.setCustomsCode.1", { c: { code: keep ? `${c}/${keep}` : c } })));
  // (a verified company's number changed: Sila's reviewer checks it again, as at registration; and a company refused,
  // which corrected it, goes back to the reviewer with the papers it gave: the owner, 22 December 2026, audit R2-30)
  const mine = st.verifications.filter((v) => v.org === o.id && !v.person);
  const refused = mine[0]?.state === "rejected" && !mine.some((v) => v.state === "pending_review");
  if (was && was !== c && (o.verified === "verified" || refused)) {
    st.verifications.unshift({ id: uid("KYB"), org: o.id, at: now(), state: "pending_review", evidence: [{ label: b("Taxpayer number (INN)", "ИНН"), ok: null, note: fragment(msg("act.registerCompany.2", { trim: { code: c } })) }] });
    o.verified = "pending";
    if (refused) for (const p of st.papers.filter((x) => x.org === o.id)) attachToVerification(st, o.id, p.type, p.doc);
  }
}

/**
 * A body's duty or VAT exemption for this shipment (exemptions.ts): the importer applied to the body (Minpromtorg for
 * process equipment, customs, the ministry, the authority empowered), which tells customs, where customs applies it on
 * the declaration; for goods returned, customs reads the export declaration. The importer, or the broker running the file
 * for it, records it here with the body's reference (Minpromtorg's conclusion, which names the equipment: it goes with
 * this shipment, not the company, the owner's answer 9, 21 December; the export declaration's number for goods
 * returned), and the lines it covers: the duty estimate then leaves them out (for goods returned after repair, it charges
 * only the value the repair added), and the broker claims it on the declaration.
 */
export function recordDutyExempt(st: State, a: Actor, shipId: string, basis: DutyBasis, ref: string, on = "", lines?: string[], added?: number) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(DUTY_BASES.includes(basis), "bad_basis", "Choose what the shipment is exempt on", "Выберите основание освобождения поставки");
  const x = DUTY_BASIS[basis];
  need(canRecordDutyExempt(st, s, a, basis), "not_now", "Only the importer, or the broker running the file for it, records an exemption for a shipment, once, before it is declared", "Освобождение по поставке фиксирует импортер или брокер, ведущий досье за клиента, один раз и до подачи декларации");
  const theirs = ref.trim().slice(0, 80), t = now();
  need(theirs, "no_ref", `Give ${lowerFirst(x.ref.en)}`, `Укажите: ${lowerFirstRu(ruOf(x.ref))}`);
  // the body's decision for this shipment comes after the invoice it rests on; an export declaration before it, and
  // Minpromtorg's conclusion on the equipment's contract may too
  const returned = RETURNED.includes(basis), before = returned || basis === "industry";
  need(!on || (!Number.isNaN(Date.parse(on)) && homeDay(on) <= homeDay(t) && (before || homeDay(on) >= exemptionFrom(st, s))), "bad_day",
    before ? "Give the day it was issued, up to today" : `Give the day it was issued: from ${fmtDate(exemptionFrom(st, s), "en")} to today`);
  need(!returned || on, "no_day", "Give the export declaration's day", "Укажите дату экспортной декларации");
  const day = on ? new Date(on).toISOString() : t;
  const may = exemptLines(st, s, basis), codes = !lines?.length ? may : [...new Set(lines)];
  need(codes.length > 0 && codes.every((c) => may.includes(c)), "bad_lines", "Choose the file's goods lines it covers", "Выберите товарные строки досье, на которые оно распространяется");
  // goods exported are exempt only if they come back before 3 years from the day after their export run out, whatever
  // their origin (EAEU Customs Code, Art. 236(2)(1); the Commission may set a longer term for some goods, Art. 236(3))
  const out = homeDay(day);
  need(basis !== "returned" || homeDay(t) <= `${+out.slice(0, 4) + 3}${out.slice(4)}`, "over_three_years",
    "Exported goods are exempt only if they come back within 3 years from the day after their export (EAEU Customs Code, Art. 236(2)(1)).",
    "Освобождение действует, только если товары ввозятся обратно до истечения 3 лет со дня, следующего за днем их вывоза (ТК ЕАЭС, ст. 236 п. 2 подп. 1).");
  need(basis !== "repaired" || (typeof added === "number" && Number.isFinite(added) && added > 0), "no_added", "Give the value the repair added, as its invoice states it", "Укажите стоимость, добавленную ремонтом, по его счету");
  s.dutyExempt = { basis, ref: theirs, on: day, codes, ...(basis === "repaired" ? { added } : {}), by: a.person, at: t };
  const imp = orgName(st, s.importer), n = s.lines.filter((l) => codes.includes(l.hs)).length;
  const what = basis === "repaired" ? renderBi(msg("dutyExempt.repairedValue", { amount: { text: b(fmtMoney(added!, invoiceCurrency(st, s), "en"), fmtMoney(added!, invoiceCurrency(st, s), "ru")) } })) : b(`${n} of its ${countOf("tariffLine", s.lines.length).en}`, `${n} из ${s.lines.length} позиций тарифа`);
  addEvent(s, t, renderBi(msg("history.recordDutyExempt.1", { imp: { text: imp }, exemption: { text: x.name, noun: true }, theirs: { code: `${theirs}` }, what: { text: what } })), nameOf(st, a));
  audit(st, a, "trade", renderBi(msg("audit.recordDutyExempt.1", { exemption: { text: x.name, noun: true }, id: { code: `${s.id}` }, theirs: { code: `${refIn(theirs)}` } })));
  // the broker claims it on the declaration
  if (s.broker && st.orgs[s.broker]) notify(st, "broker", s.broker, msg("notice.recordDutyExempt.1", { imp: { text: imp }, exemption: { text: x.name, noun: true }, file: { code: s.id } }),
    basis === "repaired"
      ? msg("notice.recordDutyExempt.2", { theirs: { code: `${theirs}` } })
      : b(`Reference ${theirs}. It covers ${n} of the shipment's ${countOf("tariffLine", s.lines.length).en}, which the duty estimate leaves out: claim it on the declaration.`, `Номер ${theirs}. Распространяется на ${n} из ${s.lines.length} позиций тарифа поставки, которые расчет пошлин не учитывает: заявите его в декларации.`),
    fileHref("broker", s.id), { mail: "update" });
}

/**
 * A person's own address, once they opened the link Sila sent to it (routes/auth.ts): what Sila writes to them at, at
 * each company they work for. Nobody sets it for them.
 */
export function setOwnEmail(st: State, a: Actor, email: string) {
  need(canSetOwnEmail(st, a), "not_yours", "Only the person sets their own e-mail", "Свою электронную почту задает только сам пользователь");
  const e = email.trim().toLowerCase();
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), "bad_email", "Give a valid e-mail address", "Укажите действующий адрес электронной почты");
  const p = st.people[a.person];
  if (p.email.toLowerCase() === e) return;
  const was = p.email;
  p.email = e;
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.setOwnEmail.1", { was: { code: `${was}` }, e: { code: `${e}` } })));
}

/**
 * The importer asks for an invoice to top up its balance with Sila (a bank transfer; decision В-41): a whole number of
 * roubles. The invoice is the journal's `invoice` line, with Sila's details as it carries them (an invoice issued doesn't
 * change when they do); none is issued until Sila's administrator has filled them in. Sila records the payment against
 * it (recordTopUp).
 */
export function requestInvoice(st: State, a: Actor, rub: number) {
  need(canTopUp(st, a), "not_now", "Your company's administrator tops up the balance", "Баланс пополняет администратор компании");
  const seller = financeOf(st)?.seller;
  need(seller && !sellerGaps(seller).length, "no_details", "Sila isn't issuing invoices yet: its details are being filled in", "Sila пока не выставляет счета: реквизиты заполняются");
  if (!(Number.isInteger(rub) && rub >= MIN_TOP_UP && rub <= 10_000_000)) { const m = renderBi(msg("refusal.topUpAmount", { min: { money: MIN_TOP_UP, currency: "RUB" } })); need(false, "bad_amount", m.en, ruOf(m)); }
  const id = uid("INV");
  (st.billing ??= []).push({ id, org: a.org, kind: "invoice", rub, at: now(), by: a.person, seller: { ...seller } });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.requestInvoice.1", { invoice: { code: id }, rub: { code: `${rub}` } })));
  return id;
}

/** A payment as the bank's statement shows it: its payment order's number, the day it was paid, the amount (to the kopeck)
 * and, for a top-up, the payer's ИНН. */
export type TopUpPayment = { order: string; paidOn: string; rub: number; payerInn?: string };
/** An amount in roubles to the kopeck, more than nothing and at most ten million. */
const kopecks = (rub: number) => Number.isFinite(rub) && rub > 0 && rub <= 10_000_000 && Math.abs(Math.round(rub * 100) - rub * 100) < 1e-6;
/** A payment's day: a date, not after today in Moscow. */
const paidDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d <= homeDay(now());

/**
 * Sila's administrator records an invoice paid, from the bank's statement: the balance is topped up by the amount the
 * statement shows (an importer paying more or less than invoiced gets what it paid), once per invoice, and the company
 * hears it by e-mail. A payer other than the company may pay for it (ГК РФ ст. 313): the window says so; it isn't refused.
 */
export function recordTopUp(st: State, a: Actor, invoice: string, pay: TopUpPayment) {
  need(canManageFinances(st, a), "not_now", "Sila's main administrator or its finance staff record a payment", "Оплату отмечают главный администратор Sila или «Финансы»");
  const inv = (st.billing ?? []).find((e) => e.id === invoice && e.kind === "invoice");
  if (!inv) throw new Missing(invoice);
  need(!(st.billing ?? []).some((e) => e.kind === "topup" && e.invoice === invoice), "already_paid", "That invoice is already recorded as paid", "Этот счет уже отмечен как оплаченный");
  const o = pay.order.trim(), inn = pay.payerInn?.trim();
  need(!!o, "order_needed", "Give the number of the payment order from the bank's statement", "Укажите номер платежного поручения из выписки банка");
  need(kopecks(pay.rub), "bad_amount", "Give the amount from the statement, in roubles and kopecks", "Укажите сумму из выписки в рублях и копейках");
  need(paidDay(pay.paidOn), "bad_day", "Give the day of the payment from the statement, not after today", "Укажите дату платежа из выписки — не позднее сегодняшней");
  need(!inn || /^(\d{10}|\d{12})$/.test(inn), "bad_inn", "The payer's ИНН has 10 or 12 digits", "ИНН плательщика — 10 или 12 цифр");
  const rub = Math.round(pay.rub * 100) / 100;
  st.billing!.push({ id: uid("BL"), org: inv.org, kind: "topup", rub, at: now(), by: a.person, invoice, order: o, paidOn: pay.paidOn, ...(inn ? { payerInn: inn } : {}) });
  audit(st, a, "admin", renderBi(msg("audit.recordTopUp.1", { invoice: { code: invoice }, rub: { code: `${rub}` }, order: { code: o } })));
  notify(st, "trade", inv.org, msg("finance.toppedUp", { sum: rubles(rub) }), msg("finance.toppedUpMore", { invoice: { code: invoice }, order: { code: o }, balance: rubles(balanceOf(st, inv.org)) }), "/trade/balance", { mail: "balance" });
}

/**
 * Sila's administrator records a refund of what is left on an importer's balance, paid back by transfer on the company's
 * letter (a company that leaves Sila gets its unused advance back): at most the balance; the journal keeps it.
 */
export function recordRefund(st: State, a: Actor, org: string, pay: Omit<TopUpPayment, "payerInn">) {
  need(canManageFinances(st, a), "not_now", "Sila's main administrator or its finance staff record a refund", "Возврат записывают главный администратор Sila или «Финансы»");
  need(!!st.orgs[org], "not_found", "No such company", "Такой компании нет");
  const o = pay.order.trim();
  need(!!o, "order_needed", "Give the number of Sila's payment order for the refund", "Укажите номер платежного поручения Sila на возврат");
  need(kopecks(pay.rub), "bad_amount", "Give the amount refunded, in roubles and kopecks", "Укажите сумму возврата в рублях и копейках");
  need(paidDay(pay.paidOn), "bad_day", "Give the day of the transfer, not after today", "Укажите дату перевода — не позднее сегодняшней");
  const rub = Math.round(pay.rub * 100) / 100;
  need(rub <= balanceOf(st, org), "over_balance", "A refund can't be more than what is left on the balance", "Возврат не может быть больше остатка на балансе");
  (st.billing ??= []).push({ id: uid("BL"), org, kind: "refund", rub, at: now(), by: a.person, order: o, paidOn: pay.paidOn });
  audit(st, a, "admin", renderBi(msg("audit.recordRefund.1", { org: { org }, rub: { code: `${rub}` }, order: { code: o } })));
}

/** Sila's administrator keeps Sila's details for its invoices: only whole and holding their check digits and keys. */
export function saveSeller(st: State, a: Actor, seller: Seller) {
  need(canManageFinances(st, a), "not_now", "Sila's main administrator or its finance staff keep Sila's details", "Реквизиты Sila ведут главный администратор Sila или «Финансы»");
  const clean = Object.fromEntries(Object.entries(seller).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]).filter(([, v]) => v !== "" && v !== undefined)) as Seller;
  const gaps = sellerGaps(clean);
  const why = renderBi(msg("finance.missing", { fields: { list: gaps.map((g) => ({ text: SELLER_LABEL[g] })), join: "bare" } }));
  need(!gaps.length, "details_incomplete", why.en, why.ru);
  need(VAT_REGIMES.includes(clean.vat), "bad_vat", "Choose Sila's tax system", "Выберите систему налогообложения Sila");
  const fin = financeOf(st) ?? { on: false };
  (st.finance ??= {})[FINANCE_ID] = { ...fin, seller: clean };
  audit(st, a, "admin", renderBi(msg("audit.saveSeller.1", { name: { code: clean.name }, inn: { code: clean.inn } })));
}

/**
 * Sila's administrator switches the fee for opening a file on or off (decision В-41: from launch, the owner, 8
 * December). On only with Sila's details whole, so every importer can top up; files opened before don't pay, and
 * switching it off keeps the balances, the invoices and the journal.
 */
export function setBilling(st: State, a: Actor, on: boolean) {
  need(canManageFinances(st, a), "not_now", "Sila's main administrator or its finance staff switch the fee", "Плату включают главный администратор Sila или «Финансы»");
  const fin = financeOf(st) ?? { on: false };
  if (fin.on === on) return;
  need(!on || (fin.seller && !sellerGaps(fin.seller).length), "no_details", "Fill in Sila's details first: invoices are issued with them", "Сначала заполните реквизиты Sila: по ним выставляются счета");
  (st.finance ??= {})[FINANCE_ID] = { ...fin, on, at: now(), by: a.person };
  audit(st, a, "admin", renderBi(msg(on ? "audit.setBilling.on" : "audit.setBilling.off")));
}

/** A supplier who answered a request link finishes the pre-filled sign-up; Sila admin then verifies the company. */
export function claimAccount(st: State, a: Actor, orgId: string, contactName: string) {
  const o = st.orgs[orgId];
  need(o && orgId === a.org, "not_your_company", "An account is claimed only by its own company", "Учетную запись может принять только сама компания");
  need(claimsAccount(o), "bank_by_contact", `Sila's team opens a bank's account: write to ${CONTACT}`, `Учетную запись банка открывает команда Sila: напишите на ${CONTACT}`);
  o.member = true;
  if (o.verified === "unverified") o.verified = "pending";
  const p = Object.values(st.people).find((x) => x.org === orgId);
  if (p && contactName.trim()) { p.name = { en: contactName.trim() }; delete p.unnamed; }
  // (taking the account is the contact's consent to the processing of their personal data: audit 3 BS-09)
  if (p && p.consent?.v !== CONSENT_VERSION) p.consent = consentGiven(now());
  audit(st, a, wsOf(st, orgId), b("Registered the company from a request link", "Компания зарегистрирована по ссылке на запрос"));
  // a foreign supplier's application is the checklist it gives (giveKyb); one it already gave is under review
  if (o.kyb) { if (o.kyb.given && !o.kyb.since) applicationOf(st, o); return; }
  if (!st.verifications.some((v) => v.org === orgId && v.state === "pending_review")) {
    // what its role asks it to give (parties.ts partyPapers), each to be uploaded on its papers and checked
    const papers = papersFor(o);
    // vouched for only by a verified Russian company that sent it its link (a supplier abroad naming its bank vouches nothing)
    const by = st.requests.filter((r) => r.to === orgId).map((r) => st.orgs[r.from]).find((x) => isHome(x?.country) && x.verified === "verified");
    st.verifications.unshift({ id: uid("KYB"), org: orgId, at: now(), state: "pending_review", evidence: [
      ...(papers.length ? papers : ["EXTRACT" as DocType]).map((t) => ({ label: DOC[t].name, ok: null, note: fabricating() ? b("Uploaded at sign-up; to be checked", "Загружено при регистрации; подлежит проверке") : b("Not uploaded yet", "Еще не загружено") })),
      ...(papers.length ? [] : [{ label: b("Authorised signatory", "Уполномоченный подписант"), ok: null, note: b("To be checked", "Подлежит проверке") }]),
      ...(by ? [{ label: b("Vouched for by a Russian party", "Подтверждено российской стороной"), ok: true, note: renderBi(msg("act.claimAccount.1", { by: { text: by.name } })) }] : []),
      NOT_SCREENED(),
    ] });
  }
  notify(st, "admin", OPERATOR, msg("notice.claimAccount.1"), msg("notice.claimAccount.2", { short: { text: o.short } }), "/admin/verifications/");
}

/** A company registering itself: a trading company (importer) or a customs brokerage, with its signatory and papers. */
export type Registration = {
  kind: "trading" | "broker"; name: string; cr: string; city: string; email: string;
  /** a brokerage's entry in the register of customs representatives: Russia licenses no importer as such */
  licence?: string;
  /** the company's taxpayer number (ИНН): an importer's declarations name it by it, a customs representative's
   * entry in the register is kept under it (audit R2-06) */
  customsCode?: string;
  person: { name: string; role: string; email: string };
  /** the signatory's consent to Sila processing their personal data (152-ФЗ ст. 9), given on the form */
  consent?: boolean;
};

/**
 * Registration: the company, its signatory and its papers go in at once; Sila checks them (the admin's verification
 * queue) while the company starts work, its documents showing it as pending until it is verified.
 */
/**
 * A company registers. `invite`: a trading company a broker invited (07 M1) completes the company the invitation
 * created, so the broker's pending appointment is waiting for its signature.
 */
/** The numbers a company registers with, as its record keeps them. */
const registeredIds = (r: Pick<Registration, "cr" | "customsCode" | "licence">) => ({ cr: r.cr.trim(), customsCode: r.customsCode?.trim(), brokerLicence: r.licence?.trim() });
/**
 * A registration under the numbers of a company already on Sila (registerCompany refused it): its administrators hear
 * who registered, to add them to the team if they work there (audit 29.12, BS-07).
 */
export function registeredAgain(st: State, _a: Actor | null, r: Registration) {
  const twin = twinOn(st, r.kind, registeredIds(r));
  if (!twin) return;
  const ws = deskOfKind(twin.org.kind);
  for (const p of Object.values(st.people).filter((x) => x.org === twin.org.id && !x.left && x.admin))
    notify(st, ws, twin.org.id, msg("notice.registeredAgain.1"), msg("notice.registeredAgain.2", { name: { code: r.person.name.trim() }, email: { code: r.person.email.trim() } }),
      ws === "broker" ? "/broker/team/" : "/trade/settings/", { person: p.id, mail: "account" });
}

export function registerCompany(st: State, _a: Actor | null, r: Registration, invite?: string): { org: string; person: string } {
  // a brokerage registers with its entry in the register of customs representatives (ТК ЕАЭС ст. 402)
  need(r.kind !== "broker" || !!r.licence?.trim(), "licence_needed", "Give the number of the entry in the register of customs representatives", "Укажите номер в реестре таможенных представителей");
  // its state registration number and an importer's taxpayer number, their check digits right (RA-07)
  need(validOgrn(r.cr), "bad_ogrn", "The OGRN's check digit is wrong: give it as the state register has it", "Неверная контрольная цифра ОГРН: укажите его, как в ЕГРЮЛ");
  need(!r.customsCode?.trim() || innGiven(r.customsCode), "bad_inn", "The INN's check digits are wrong: give it as the tax certificate has it", "Неверные контрольные цифры ИНН: укажите его, как в свидетельстве о постановке на учет");
  // invited: a broker's client company, or an importer's broker, waiting to be completed
  const invited = invite && st.orgs[invite] && !st.orgs[invite].member && !st.orgs[invite].removed && st.orgs[invite].kind === r.kind && (r.kind === "broker" || st.orgs[invite].profile === "importer") ? invite : undefined;
  // a company already on Sila under its ОГРН, ИНН or register entry: no second one; whoever registered asks its
  // administrators for a seat, and they hear who did (registeredAgain; audit 29.12, BS-07, US-02)
  need(invited || !twinOn(st, r.kind, registeredIds(r)), "company_exists", "This company already works on Sila: ask its administrator for access", "Компания уже работает в Sila: попросите доступ у ее администратора");
  const org = invited ?? newOrgId(8), person = `p-${org.slice(4)}`;
  {
    const t = now();
    const name = { en: r.name.trim() };
    st.orgs[org] = {
      id: org, kind: r.kind, profile: r.kind === "trading" ? "importer" : undefined, ...partyNames(name), country: HOME.country, city: { en: r.city.trim() || HOME.city.en, ru: r.city.trim() || ruOf(HOME.city) },
      verified: "pending", member: true, email: r.email.trim(),
      ids: { cr: r.cr.trim(), customsCode: r.customsCode?.trim() || undefined, ...(r.kind === "broker" ? { brokerLicence: r.licence?.trim() } : {}) } };
    st.people[person] = { id: person, org, name: { en: r.person.name.trim() }, role: { en: r.person.role.trim() || "Signatory", ru: r.person.role.trim() || "Подписант" }, admin: true, licence: r.kind === "broker" ? r.licence?.trim() : undefined, email: r.person.email.trim(), ...(r.consent ? { consent: consentGiven(t) } : {}) };
    // the numbers it registers with; the papers themselves are the registration's next step (addPaper), before it
    // opens a file or takes an appointment (papersMissing)
    st.verifications.unshift({ id: uid("KYB"), org, at: t, state: "pending_review", evidence: [
      { label: b("State registration (OGRN)", "ОГРН (ЕГРЮЛ)"), ok: null, note: fragment(msg("act.registerCompany.1", { trim: { code: `${r.cr.trim()}` } })) },
      // (a customs representative's entry in the register; an importer needs no licence to import, ТК ЕАЭС ст. 402)
      ...(r.kind === "broker" ? [{ label: b("Register of customs representatives", "Реестр таможенных представителей"), ok: null, note: fragment(msg("act.registerCompany.2", { trim: { code: `${r.licence?.trim() ?? ""}` } })) }] : []),
      ...(r.kind === "trading" || r.customsCode?.trim() ? [{ label: b("Taxpayer number (INN)", "ИНН"), ok: r.customsCode?.trim() ? null : false, note: r.customsCode?.trim() ? fragment(msg("act.registerCompany.2", { trim: { code: `${r.customsCode.trim()}` } })) : b("Not given yet", "Еще не указан") }] : []),
      { label: b("Authorised signatory", "Уполномоченный подписант"), ok: null, note: fragment(msg("act.registerCompany.5", { trim: { code: `${r.person.name.trim()}` }, trim2: { code: `${r.person.email.trim()}` } })) },
      // (and their consent to the processing of their personal data, with the day it was given: 152-ФЗ ст. 9)
      ...(r.consent ? [{ label: b("Consent to personal data processing", "Согласие на обработку персональных данных"), ok: true, note: fragment(msg("act.registerCompany.consent", { v: { date: CONSENT_VERSION }, day: { date: new Date(t).toISOString() } })) }] : []),
      NOT_SCREENED(),
    ] });
    // Sila's reviewers hear of it once its papers are all given and Sila's checks are in (applicationReady, checksIn)
    // the broker who invited them hears they're on Sila; the appointment waits for their signature
    for (const m of st.mandates.filter((x) => x.importer === org && x.state === "pending")) notify(st, "broker", m.broker, msg("notice.registerCompany.1", { part2: { code: `${r.name.trim()}` } }), msg("notice.registerCompany.2"), "/broker/clients/", { mail: "registered" });
    // the importer who invited its broker hears it is on Sila: the appointment waits for the importer's signature
    for (const m of st.mandates.filter((x) => x.broker === org && x.state === "pending")) notify(st, "trade", m.importer, msg("notice.registerCompany.1", { part2: { code: `${r.name.trim()}` } }), msg("notice.registerCompany.4"), "/trade/partners/", { mail: "registered" });
    // one the importer signed as it invited them: asked of the brokerage once Sila has verified it (appointmentAsked),
    // and the importer hears it is on Sila
    for (const m of st.mandates.filter((x) => x.broker === org && x.state === "requested"))
      notify(st, "trade", m.importer, msg("notice.registerCompany.1", { part2: { code: `${r.name.trim()}` } }), msg("notice.registerCompany.5"), "/trade/partners/", { mail: "registered" });
    st.audit.unshift({ at: t, who: fragment(msg("act.registerCompany.6", { trim: { code: `${r.person.name.trim()}` }, trim2: { code: `${r.name.trim()}` } })), what: b("Registered the company", "Компания зарегистрирована"), ws: deskOfKind(r.kind), org, id: uid("AU") });
  }
  return { org, person };
}

// ------------------------------------------------------------------ teams

export type NewMember = { name: string; email: string; title?: string; admin?: boolean; licence?: string };

/** Sila checks a broker's own licence with customs before they can approve declarations. */
function checkLicence(st: State, p: Person) {
  const o = st.orgs[p.org];
  const id = uid("KYB");
  st.verifications.unshift({ id, org: p.org, person: p.id, at: now(), state: "pending_review", evidence: [
    { label: b("Power of attorney to sign declarations", "Доверенность на подписание деклараций"), ok: null, note: fragment(msg("act.checkLicence.3", { trim: { code: `${p.licence ?? ""}` } })) },
    { label: b("Added by", "Кем добавлено"), ok: true, note: renderBi(msg("act.checkLicence.2", { o: { text: o.short } })) },
  ] });
  p.checking = id;
  notify(st, "admin", OPERATOR, msg("notice.claimAccount.1"), msg("notice.checkLicence.1", { short: { text: o.short }, person: { text: p.name, owns: true } }), "/admin/verifications/");
}
/** Drop a power-of-attorney check that no longer applies. */
function dropCheck(st: State, p: Person) {
  if (p.checking) st.verifications = st.verifications.filter((x) => x.id !== p.checking || x.state !== "pending_review");
  p.checking = undefined;
}

/**
 * A seat that ends. The person stays named on the history, which each file's record keeps for the years the law asks;
 * the address they were reached at goes with the seat (the privacy policy: personal data is deleted once the account
 * closes). Their sign-in goes on the server once no seat is left (core/hooks.ts).
 */
function seatEnds(st: State, p: Person, at = now()) {
  p.left = at;
  dropCheck(st, p);
  p.email = "";
}

/**
 * Adding a colleague: they get an e-mail invitation to set their sign-in and show as invited until they first sign in.
 * The head of a customs post gives officer access at that post. A broker's power of attorney is checked by Sila before they
 * approve declarations.
 */
export function addMember(st: State, a: Actor, m: NewMember): string | undefined {
  const id = `p-${uid("").toLowerCase().slice(1, fabricating() ? 9 : undefined)}`;
  {
    const by = st.people[a.person];
    const ws = wsOf(st, a.org);
    need(isTeamAdmin(st, a), "not_admin", "Only an admin of the company changes its team", "Состав команды меняет только администратор компании");
    const email = m.email.trim().toLowerCase();
    need(!Object.values(st.people).some((x) => x.org === a.org && !x.left && x.email?.trim().toLowerCase() === email), "already_on_team", "Someone on the team already has this e-mail", "У кого-то в команде уже есть этот адрес");
    const name = { en: m.name.trim() };
    const licence = ws === "broker" ? m.licence?.trim() || undefined : undefined;
    const title = m.title?.trim();
    const p: Person = { id, org: a.org, name, email: m.email.trim(), invited: now(),
      role: title ? roleOfTitle(title, ws === "customs") : ws === "customs" && by.post ? b(`Officer · ${POSTS[by.post].customs.en}`, `Должностное лицо · ${ruOf(POSTS[by.post].customs)}`) : b(""),
      admin: ws === "customs" ? undefined : m.admin || undefined, licence, post: ws === "customs" ? by.post : undefined };
    st.people[id] = p;
    if (licence) checkLicence(st, p);
    audit(st, a, ws, renderBi(msg("audit.addMember.1", { name: { text: name }, email: { code: `${p.email}` } })), p.post);
  }
  return id;
}

// ---------------------------------------------------------------- people asking to join customs from a colleague's link
/** How long a link to join can be made for, in days: a week unless its maker picks otherwise. */
export const JOIN_DAYS = { min: 1, max: 30, usual: 7 };
/** Asks waiting at one link at once: a link passed too far stops taking more until a head decides them. */
export const JOIN_WAITING = 50;
const joinsOf = (o: Org) => (o.joins ??= { links: [], asks: [] });
const domainOk = (d: string) => /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d);
/** The heads at customs: who hears of an ask, and decides it. */
const customsHeads = (st: State, org: string) => Object.values(st.people).filter((p) => p.org === org && isAdmin(p));

/**
 * Anyone at customs makes a link for colleagues to ask to join (the owner, 1 November: every officer invites, a head
 * approves), for some days, from addresses at one domain if they give one. Their link before it stops: one open link a
 * person. No post: who joins may not work at one, and Sila doesn't assume it. Whoever opens it confirms their address
 * and waits; a head decides (decideJoin).
 */
export function openJoinLink(st: State, a: Actor, o: { days?: number; domain?: string }) {
  need(canOpenJoinLink(st, a), "not_customs", "Only someone at customs makes a link to join it", "Ссылку для присоединения к таможне создает только сотрудник таможни");
  const days = Math.round(o.days ?? JOIN_DAYS.usual);
  need(days >= JOIN_DAYS.min && days <= JOIN_DAYS.max, "join_days", `A link lasts ${JOIN_DAYS.min} to ${countOf("day", JOIN_DAYS.max).en}`, `Ссылка действует от ${JOIN_DAYS.min} до ${JOIN_DAYS.max} дней`);
  const domain = o.domain?.trim().toLowerCase().replace(/^@/, "") || undefined;
  need(!domain || domainOk(domain), "join_domain", "Give the domain of the addresses, like customs.gov.ru", "Укажите домен адресов, например customs.gov.ru");
  const j = joinsOf(st.orgs[a.org]), at = now();
  for (const l of j.links) if (l.by === a.person && !l.off) l.off = { at, by: a.person };
  const id = uid("JL");
  j.links.unshift({ id, by: a.person, at, until: new Date(clock() + days * DAY).toISOString(), ...(domain ? { domain } : {}) });
  audit(st, a, "customs", renderBi(domain ? msg("audit.openJoinLink.domain", { days: { n: days }, domain: { code: domain } }) : msg("audit.openJoinLink.1", { days: { n: days } })));
  return id;
}

/** Its maker, or a head, switches a link off: it opens no more; the asks already made still wait for a decision. */
export function closeJoinLink(st: State, a: Actor, link: string) {
  need(canCloseJoinLink(st, a, link), "not_yours", "Only who made the link, or a head, switches it off", "Отключить ссылку может только ее автор или начальник");
  const l = st.orgs[a.org].joins!.links.find((x) => x.id === link)!;
  l.off = { at: now(), by: a.person };
  audit(st, a, "customs", b("Switched off a link to join", "Отключена ссылка для присоединения"));
}

/**
 * Someone asking to join from a link, once their address is confirmed (the server's /api/join, or the e-mail a
 * colleague had Sila send them): it waits for a head, and every head hears of it. Only the server sends it.
 */
export function askToJoin(st: State, a: Actor, link: string, m: { name: string; email: string; title?: string; lang?: "en" | "ru" }) {
  const org = Object.values(st.orgs).find((o) => o.kind === "customs" && o.joins?.links.some((l) => l.id === link));
  const l = org?.joins?.links.find((x) => x.id === link);
  need(!!org && joinLinkOpen(l), "join_closed", "This link no longer opens: ask for a new one", "Ссылка больше не действует: запросите новую");
  const email = m.email.trim(), name = m.name.trim(), title = m.title?.trim() || undefined, low = email.toLowerCase();
  need(name.length >= 2, "no_name", "Give your name", "Укажите свое имя");
  need(!l!.domain || low.endsWith(`@${l!.domain}`), "join_domain_only", `This link takes addresses at ${l!.domain} only`, `Эта ссылка принимает только адреса в домене ${l!.domain}`);
  need(!Object.values(st.people).some((p) => p.org === org!.id && !p.left && p.email.trim().toLowerCase() === low), "already_on_team", "Someone at customs already has this e-mail", "Этот адрес уже есть у сотрудника таможни");
  const j = joinsOf(org!);
  need(!j.asks.some((x) => !x.decided && x.email.toLowerCase() === low), "join_waiting", "You have already asked: a head decides", "Вы уже подали запрос: решение примет начальник");
  need(j.asks.filter((x) => x.link === link && !x.decided).length < JOIN_WAITING, "join_full", "Too many are waiting on this link: speak to whoever sent it", "По этой ссылке подано слишком много заявок: обратитесь к тому, кто ее отправил");
  const id = uid("JA"), via = st.people[l!.by]?.name;
  j.asks.unshift({ id, link, name, email, ...(title ? { title } : {}), ...(m.lang ? { lang: m.lang } : {}), at: now() });
  // (in the log of the post whose head made the link: the asker has none yet)
  audit(st, a, "customs", renderBi(via ? msg("audit.askToJoin.via", { name: { code: name }, email: { code: email }, via: { text: via, owns: true } }) : msg("audit.askToJoin.link", { name: { code: name }, email: { code: email } })), st.people[l!.by]?.post);
  for (const h of customsHeads(st, org!.id))
    notify(st, "customs", org!.id, msg("notice.askToJoin.1", { name: { code: `${name}` } }),
      msg("notice.askToJoin.2", { name: { code: `${name}` }, email: { code: `${email}` }, t: { key: title ? "yes" : "no" }, title: { code: title ?? "" }, v: { key: via ? "yes" : "no" }, via: { text: via ?? b(""), owns: true } }),
      "/customs/officers/", { person: h.id, mail: "account" });
  return id;
}

/**
 * A head approves an ask (the person is added as an officer at customs, under the title they gave, at no post, and
 * invited by e-mail to set their sign-in) or refuses it (the server tells them by e-mail). Returns the new person, when
 * approved.
 */
export function decideJoin(st: State, a: Actor, ask: string, ok: boolean): string | undefined {
  need(canDecideJoin(st, a, ask), "not_head", "Only a head at customs decides who joins it", "Кто присоединяется к таможне, решает только начальник");
  const x = st.orgs[a.org].joins!.asks.find((y) => y.id === ask)!, at = now(), low = x.email.toLowerCase();
  if (!ok) {
    x.decided = { ok: false, by: a.person, at };
    audit(st, a, "customs", renderBi(msg("audit.decideJoin.refused", { name: { text: { en: x.name }, owns: true }, email: { code: x.email } })));
    return undefined;
  }
  need(!Object.values(st.people).some((p) => p.org === a.org && !p.left && p.email.trim().toLowerCase() === low), "already_on_team", "Someone at customs already has this e-mail", "Этот адрес уже есть у сотрудника таможни");
  const id = `p-${uid("").toLowerCase().slice(1, fabricating() ? 9 : undefined)}`;
  st.people[id] = { id, org: a.org, name: { en: x.name }, email: x.email, invited: at,
    role: x.title ? { en: x.title } : b("Officer", "Должностное лицо") };
  x.decided = { ok: true, by: a.person, at, person: id };
  audit(st, a, "customs", renderBi(msg("audit.decideJoin.1", { name: { code: `${x.name}` }, email: { code: `${x.email}` } })));
  return id;
}

/**
 * Sila adds a person at a company: the head of a customs post (with the post), an agency's head, a line's or a bank's
 * first person, or another seat at a trading company or brokerage. They get an invitation by e-mail and add their own
 * colleagues from then on; a trading company or brokerage hears that Sila added someone to its team.
 */
export function addPersonAt(st: State, a: Actor, org: string, m: NewMember & { post?: string }): string | undefined {
  need(!!st.orgs[org] && !st.orgs[org].removed, "no_company", "That company isn't in the directory: reload the page and try again", "Этой компании нет в справочнике: обновите страницу и попробуйте снова");
  need(canAddPersonAt(st, a, org), "not_sila", "Only Sila's staff add a person at a company with an account", "Добавить сотрудника компании с учетной записью могут только сотрудники Sila");
  const o = st.orgs[org];
  need(o.kind !== "customs" || !m.post || POSTS[m.post], "no_post", "Pick one of the customs posts", "Выберите один из таможенных постов");
  const email = m.email.trim().toLowerCase();
  // a line's, agent's or bank's desk named by its mailbox (it opened the links Sila sent): opening its account gives
  // that mailbox a name and a seat, rather than a second person with the same address
  // (named or not: whoever signed on the bank's link named themselves, and is still that mailbox with no account;
  // manual run M6, 12 November: "Someone there already has this e-mail" for the bank's own contact)
  const desk = o.kind === "carrier" || o.kind === "bank" ? Object.values(st.people).find((x) => x.org === org && !x.left && !x.invited && x.email?.trim().toLowerCase() === email) : undefined;
  need(!!desk || !Object.values(st.people).some((x) => x.org === org && !x.left && x.email?.trim().toLowerCase() === email), "already_on_team", "Someone there already has this e-mail", "Этот адрес там уже используется");
  const id = desk?.id ?? `p-${uid("").toLowerCase().slice(1, fabricating() ? 9 : undefined)}`;
  const name = { en: m.name.trim() };
  const title = m.title?.trim();
  // (another seat on a company's own team is no one's head: the title it is given, if any)
  const team = o.kind === "trading" || o.kind === "broker";
  // (at customs, whether the person manages the post's access is Sila's mark beside the position: the owner, c42)
  st.people[id] = { ...(desk ?? {}), id, org, name, email: m.email.trim(), invited: now(), admin: o.kind === "customs" ? m.admin !== false : true,
    role: title ? roleOfTitle(title, o.kind === "customs") : team ? b("") : o.kind === "customs" ? (m.post ? b(`Head of post · ${POSTS[m.post].customs.en}`, `Начальник поста · ${ruOf(POSTS[m.post].customs)}`) : b("Head · Pre-arrival desk, all posts", "Начальник · Отдел предварительного контроля, все посты")) : b("Head", "Начальник"),
    post: o.kind === "customs" ? m.post : undefined };
  delete st.people[id].unnamed;
  // the company hears that someone was added to its team other than by its own admins
  if (team) {
    const ws = wsOf(st, org);
    notify(st, ws, org, msg("notice.addPersonAt.1", { name: { text: name } }),
      msg("notice.addPersonAt.2", { name: { text: name }, part2: { code: `${m.email.trim()}` }, short: { text: o.short } }),
      ws === "broker" ? "/broker/team/" : "/trade/settings/");
  }
  // a bank's, line's or ship agent's first person opens its account: Sila's team onboarded it when it got in touch, so
  // it is verified (the owner, 3 November: lines and agents as banks). One that came in from a file's link registers
  // there and gives its papers to Sila's reviewer instead
  if (invitationOpensAccount(o)) {
    o.member = true; o.verified = "verified";
    audit(st, a, "admin", renderBi(msg("audit.addPersonAt.2", { o: { text: o.short, owns: true } })));
  }
  audit(st, a, "admin", renderBi(msg("audit.addPersonAt.1", { name: { text: name }, trim: { code: `${m.email.trim()}` }, short: { text: o.short } })));
  return id;
}

/** Sila removing someone it added at customs, an agency, a line or a bank: one who left, or added by mistake. */
export function removePersonAt(st: State, a: Actor, org: string, personId: string) {
  need(canRemovePersonAt(st, a, org, personId), "not_removable", "Sila removes people it added at customs, the agencies, lines and banks", "Sila удаляет людей, которых она добавила в таможне, органах, линиях и банках");
  const p = st.people[personId], o = st.orgs[org];
  seatEnds(st, p);
  audit(st, a, "admin", renderBi(msg("audit.removePersonAt.1", { p: { text: p.name, owns: true }, o: { text: o.short } })), p.post);
}

/** Sila corrects the name of someone at customs, an agency, a line or a bank. */
export function renamePersonAt(st: State, a: Actor, org: string, personId: string, name: Bi) {
  need(canRenamePersonAt(st, a, org, personId), "not_yours", "Sila names only people at customs, the agencies, lines and banks", "Sila указывает людей только в таможне, органах, линиях и банках");
  const en = name.en.trim();
  need(en, "no_name", "Give the name", "Укажите имя");
  const p = st.people[personId], was = p.name;
  p.name = { en };
  audit(st, a, "admin", renderBi(msg("audit.renamePersonAt.1", { was: { text: was }, to: { text: { en } }, org: { org } }), { st }), p.post);
}

export type NewOrg = { kind: "bank"; name: { en: string; ru?: string }; email: string; country: string; city?: string }
  | { kind: "agency"; body: string; email: string };

/**
 * Sila adds a bank that got in touch, once its team has onboarded it (a bank the Bank of Russia licenses): verified,
 * since Sila adds it itself; the same e-mail is the same bank. A shipping line or agent is never added here: it comes in
 * by the link of the file that names it, and asks for its account by it (the owner, c16). Its account opens with its first person
 * (addPersonAt). Or it puts a body the tariff names for releases on Sila as an agency, answering for the tariff's
 * numbers for it and its departments (law.ts): one agency per body. Its head is added next (addPersonAt), and adds the
 * colleagues.
 */
export function addOrg(st: State, a: Actor, d: NewOrg): string | undefined {
  need(canAddOrg(st, a), "not_sila", "Only Sila's staff add to the directory", "Пополнять справочник могут только сотрудники Sila");
  if (d.kind === "agency") {
    // (agencies are set aside in the MVP: no desk opens for one: docs/build/MVP-PLAN.md §1)
    need(agenciesOn(), "agencies_set_aside", "Agencies don't have desks on Sila yet", "У контролирующих органов пока нет рабочих мест в Sila");
    const body = AGENCY_BODIES.find((x) => x.id === d.body);
    need(body, "not_a_body", "Pick a body that acts on a file before the goods arrive: only those have a desk on Sila", "Выберите орган, который работает с досье до прибытия товаров: рабочие места в Sila есть только у них");
    const known = Object.values(st.orgs).find((o) => o.kind === "agency" && !o.removed && authority(o) === body.id);
    if (known) return known.id;
    const id = newOrgId();
    st.orgs[id] = { id, kind: "agency", name: body.name, short: bodyShort(body.id), country: HOME.country, city: HOME.city,
      verified: "verified", member: true, email: d.email.trim(), ids: {}, agencies: DESKS[body.id] };
    audit(st, a, "admin", renderBi(msg("audit.addOrg.1", { name: { text: body.name }, trim: { code: `${d.email.trim()}` } })));
    return id;
  }
  need(d.kind === "bank", "comes_by_link", "A shipping line or agent comes in by the link of the file that names it", "Линия или агент приходят в Sila по ссылке из досье, в котором их указали");
  const email = d.email.trim().toLowerCase();
  const known = Object.values(st.orgs).find((o) => o.kind === d.kind && !o.removed && o.email.trim().toLowerCase() === email);
  if (known) return known.id;
  const id = newOrgId();
  const name = (d.kind === "bank" ? homeBank(d.name.en)?.name : undefined) ?? { en: d.name.en.trim(), ru: ruOf(d.name).trim() };
  const city = d.city?.trim() ?? "";
  st.orgs[id] = { id, kind: d.kind, ...partyNames(name), country: d.country, city: { en: city }, verified: "verified", member: false, email: d.email.trim(), ids: {},
 };
  // its desk, who opens the links Sila sends and signs on them by name
  st.people[`p-${id}`] = contactFor(id, d.email, d.kind);
  audit(st, a, "admin", renderBi(msg("audit.addOrg.2", { name: { text: name }, trim: { code: `${d.email.trim()}` } })));
  return id;
}

/** Turning someone's admin or licence on or off. Admins change others, not themselves; customs heads are appointed. */
export function setAccess(st: State, a: Actor, personId: string, change: { admin?: boolean; licence?: string | null }) {
  const p = st.people[personId];
  const ws = wsOf(st, a.org);
  need(isTeamAdmin(st, a), "not_admin", "Only an admin of the company changes its team", "Состав команды меняет только администратор компании");
  need(onTeam(st, a, personId), "not_colleague", "That person isn't on your team", "Этого человека нет в вашей команде");
  need(changesAccess(st, a, personId), "own_access", "Admins change others' access, not their own", "Администраторы меняют доступ других, но не свой");
  need(ws !== "customs", "appointed", "At customs, the heads of post are appointed, not switched on here", "Начальники таможенных постов назначаются, а не включаются здесь");
  if (change.admin !== undefined) {
    p.admin = change.admin || undefined;
    audit(st, a, ws, change.admin ? renderBi(msg("audit.setAccess.1", { name: { text: p.name } })) : renderBi(msg("audit.setAccess.2", { name: { text: p.name } })));
  }
  if (change.licence !== undefined && ws === "broker") {
    dropCheck(st, p);
    p.licence = change.licence?.trim() || undefined;
    if (p.licence) checkLicence(st, p);
    audit(st, a, ws, p.licence ? renderBi(msg("audit.setAccess.4", { p: { text: p.name, owns: true }, licence: { code: `${p.licence}` } })) : renderBi(msg("audit.setAccess.3", { name: { text: p.name } })));
  }
}

/**
 * Naming who answers for a file at the company (the owner, c106): the company's administrator names a colleague, who
 * then sees it and hears of it, the rest of the team no longer; the administrators see every file.
 */
export function assignFile(st: State, a: Actor, shipId: string, personId: string) {
  const s = st.shipments.find((x) => x.id === shipId);
  need(s, "no_file", "There is no such file", "Такого досье нет");
  need(canAssignFile(st, a, s), "not_admin", "The company's administrator names who answers for a file", "Ответственного по досье назначает администратор компании");
  need(answersForFile(st, a.org, personId), "not_colleague", "That person isn't on your team", "Этого человека нет в вашей команде");
  if (handlerOf(st, s, a.org) === personId) return;
  s.handler = { ...s.handler, [a.org]: personId };
  const ws = wsOf(st, a.org), p = st.people[personId];
  audit(st, a, ws, renderBi(msg("audit.assignFile.1", { name: { text: p.name }, file: { code: s.id } })));
  if (personId !== a.person) notify(st, ws, a.org, msg("notice.fileAssigned.1", { file: { code: s.id } }), msg("notice.fileAssigned.2", { by: { text: nameOf(st, a) } }), fileHref(ws, s.id), { shipment: s.id, person: personId });
}

/** Removing someone's access. Their name stays on what they did. A head of post removes officers of that post only. */
export function removeMember(st: State, a: Actor, personId: string) {
  const by = st.people[a.person], p = st.people[personId];
  const ws = wsOf(st, a.org);
  need(isTeamAdmin(st, a), "not_admin", "Only an admin of the company changes its team", "Состав команды меняет только администратор компании");
  need(onTeam(st, a, personId), "not_colleague", "That person isn't on your team", "Этого человека нет в вашей команде");
  need(changesAccess(st, a, personId), "own_access", "Admins change others' access, not their own", "Администраторы меняют доступ других, но не свой");
  // (a head removes the officers of its post, and those at no post: who joined from a link, not placed at one)
  need(ws !== "customs" || ((p.post === by.post || !p.post) && !p.admin), "other_post", "A head of post removes officers of that post, or at no post, only", "Начальник поста удаляет только сотрудников своего поста или без поста");
  leavesBehind(st, p, "theirs");
  seatEnds(st, p);
  audit(st, a, ws, renderBi(msg("audit.removeMember.1", { p: { text: p.name, owns: true } })), p.post);
}

/** What ending a seat would leave its company without (policy.ts seatEndBlock), refused. */
function leavesBehind(st: State, p: Person, who: "own" | "theirs") {
  const block = seatEndBlock(st, p, who);
  need(!block, block?.code ?? "", block?.reason.en ?? "");
}

/**
 * A person deleting their own account, a seat at a time: the server ends every seat the account holds after they sign in
 * again, then its sign-in (routes/auth.ts). They come off the team as when an admin removes them.
 */
export function closeAccount(st: State, a: Actor) {
  const p = st.people[a.person];
  need(onTeam(st, a, a.person), "not_colleague", "That person isn't on your team", "Этого человека нет в вашей команде");
  leavesBehind(st, p, "own");
  seatEnds(st, p);
  audit(st, a, wsOf(st, a.org), b("Deleted their account", "Учетная запись удалена ее владельцем"), p.post);
}

/**
 * Sila deleting someone's account at their request, a seat at a time (the server ends every seat the account holds:
 * routes/admin.ts), on the same terms as their own deletion.
 */
export function deleteAccountOf(st: State, a: Actor, personId: string, reason: string) {
  need(isSila(st, a), "not_sila", "Only Sila's staff delete someone else's account", "Удалить чужую учетную запись могут только сотрудники Sila");
  const p = st.people[personId], why = reason.trim();
  need(p && !p.left, "no_person", "There is no such person on Sila", "Такого пользователя в Sila нет");
  need(why, "no_reason", "Say why the account is deleted", "Укажите причину удаления учетной записи");
  const o = st.orgs[p.org];
  leavesBehind(st, p, "theirs");
  seatEnds(st, p);
  audit(st, a, "admin", renderBi(msg("audit.deleteAccountOf.1", { p: { text: p.name, owns: true }, o: { text: o.short }, why: { code: `${why}` } })));
}

/**
 * A company's admin closing its account. Its people's seats end and its appointments with brokers or clients end, as when
 * Sila removes a company (removeOrg), once no file it is on is still in progress, so no other party's file is left
 * waiting on it. Its declared and cancelled files stay, as the record the law keeps.
 */
export function closeCompany(st: State, a: Actor) {
  const o = st.orgs[a.org];
  need(isTeamAdmin(st, a), "not_admin", "Only an admin of the company closes its account", "Закрыть учетную запись компании может только ее администратор");
  need(canCloseCompany(st, a), "not_closable", "This account is closed by Sila's team", "Эту учетную запись закрывает команда Sila");
  const open = st.shipments.filter((s) => !s.cancelled && !isDeclared(s) && (partiesOf(s).includes(a.org) || s.line === a.org || s.awaitingBroker === a.org));
  need(!open.length, "files_in_progress", `Finish or cancel these files first: ${listIn(open.map((s) => s.id), "en", { and: false })}`, `Сначала завершите или отмените эти досье: ${listIn(open.map((s) => s.id), "ru", { and: false })}`);
  const at = now(), why = "Closed by the company";
  o.removed = { at, reason: why };
  o.suspended = { at, reason: why };
  for (const p of Object.values(st.people)) if (p.org === a.org && !p.left) seatEnds(st, p, at);
  for (const m of st.mandates) if ((m.importer === a.org || m.broker === a.org) && m.state !== "ended") m.state = "ended";
  audit(st, a, wsOf(st, a.org), b("Closed the company's account", "Закрыта учетная запись компании"));
}

/** An invited colleague signing in for the first time: accepting the invitation is their consent to the processing of
 * their personal data, the consent's text linked beside the button (152-ФЗ ст. 9; audit 3 BS-09). */
export function joined(st: State, a: Actor) {
  const p = st.people[a.person];
  if (p?.invited && p.org === a.org) p.invited = undefined;
  // (once per version of its text: signing in again gives nothing new)
  if (p && p.org === a.org && p.consent?.v !== CONSENT_VERSION) p.consent = consentGiven(now());
}

// ------------------------------------------------------------------ broker

/**
 * A row's correction ends (its corrected document is in, or the bank's refusal is over): who sent it back and when, the
 * bank that refused it, the point the importer added to the seller's correction, and the broker's request the importer
 * answered all go with it.
 */
function endCorrection(it: ChecklistItem) {
  it.returnedBy = undefined; delete it.returnedAt; delete it.bankReturn; delete it.alsoAsked;
  if (brokerRequest(it)?.answer) delete it.brokerAsk;
}

/**
 * Under a credit, the broker asks the importer for a corrected copy of a document presented to the bank: the importer
 * decides what to do about it (asks the seller, or its bank to amend the credit), and the broker never reads what the
 * bank found (policy.ts canAskImporter; manual run E5, D854).
 */
export function askImporter(st: State, a: Actor, shipId: string, key: string, reason: Bi) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it, "no_item", "There is no such document on the file's checklist", "В перечне документов досье нет такого документа");
  stillOpen(s);
  need(!brokerAskOpen(it), "already_asked", "Your request on this document is with the importer", "Ваш запрос по этому документу у импортера");
  need(canAskImporter(st, a, s, it), "not_askable", "Only the importer's broker asks it for a corrected copy of a document presented to the bank", "Исправленную копию документа, представленного в банк, у импортера запрашивает только его таможенный представитель");
  need(reason.en.trim(), "no_reason", "Say what to correct", "Укажите, что исправить");
  it.brokerAsk = { reason, at: now(), by: a.person };
  tellImporter(st, s, msg("notice.askImporter.1", { org: { org: a.org }, doc: { docType: it.type }, file: { code: s.id } }), reason, { mail: "correction" });
  audit(st, a, "broker", renderBi(msg("audit.askImporter.1", { doc: { docType: it.type }, file: { code: s.id } }), { st, s }));
}

/**
 * The importer answers its broker's request: it asks the seller for the correction (sent back, or added to the seller's
 * correction of a document the bank refused), or answers in its own words (it asked its bank to amend the credit, or
 * asks the seller for a corrected copy once the bank released the documents).
 */
export function answerBrokerAsk(st: State, a: Actor, shipId: string, key: string, answer: { seller: true } | { text: string }) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it, "no_item", "There is no such document on the file's checklist", "В перечне документов досье нет такого документа");
  stillOpen(s);
  need(canAnswerBrokerAsk(st, a, s, it), "not_asked", "There is no request from your broker open on this document", "По этому документу нет открытого запроса вашего таможенного представителя");
  const ask = brokerRequest(it)!, doc = { docType: it.type };
  if ("seller" in answer) {
    need(canAskSellerFor(st, a, s, it), "not_returnable", "The seller can't be asked for this correction now", "Сейчас нельзя запросить у продавца это исправление");
    if (canReturn(st, a, s, it)) returnItem(st, a, shipId, key, ask.reason);
    else addToCorrection(st, a, shipId, key, ask.reason);
    it.brokerAsk = { ...ask, answer: { at: now(), by: a.person, seller: true } };
    if (s.broker) notify(st, "broker", s.broker, msg("notice.answerBrokerAsk.seller", { org: { org: a.org }, seller: { org: it.owner }, doc, file: { code: s.id } }), ask.reason, `/broker/shipment/?id=${s.id}`);
    audit(st, a, "trade", renderBi(msg("audit.answerBrokerAsk.seller", { doc, file: { code: s.id } }), { st, s }));
    return;
  }
  const text = answer.text.trim();
  need(text, "no_answer", "Write your answer", "Напишите ответ");
  it.brokerAsk = { ...ask, answer: { at: now(), by: a.person, text } };
  if (s.broker) notify(st, "broker", s.broker, msg("notice.answerBrokerAsk.words", { org: { org: a.org }, doc, file: { code: s.id } }), b(text), `/broker/shipment/?id=${s.id}`);
  audit(st, a, "trade", renderBi(msg("audit.answerBrokerAsk.words", { doc, file: { code: s.id } }), { st, s }));
}

/** The importer adds a point to the seller's correction of a document the bank refused (policy.ts canAddToCorrection). */
function addToCorrection(st: State, a: Actor, shipId: string, key: string, reason: Bi) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it, "no_item", "There is no such document on the file's checklist", "В перечне документов досье нет такого документа");
  stillOpen(s);
  need(canAddToCorrection(st, a, s, it), "not_correcting", "The seller isn't correcting this document for the bank", "Продавец не исправляет этот документ для банка");
  need(reason.en.trim(), "no_reason", "Say what to correct", "Укажите, что исправить");
  it.alsoAsked = { reason, at: now(), by: a.person };
  notify(st, wsOf(st, it.owner), it.owner, msg("notice.addToCorrection.1", { org: { org: a.org }, doc: { docType: it.type }, file: { code: s.id } }), reason, fileHref(wsOf(st, it.owner), s.id), { mail: "correction" });
}

export function returnItem(st: State, a: Actor, shipId: string, key: string, reason: Bi) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  // the importer, or the broker it released the document to, sends it back
  need(it, "no_item", "There is no such document on the file's checklist", "В перечне документов досье нет такого документа");
  stillOpen(s);
  need(it.doc, "nothing_sent", "Nothing was sent yet to send back", "Еще ничего не направлено, возвращать нечего");
  need(a.org === s.importer || a.org === s.broker, "not_importer_side", "Only the importer, or the broker it released the document to, sends a document back", "Вернуть документ может только импортер или таможенный представитель, которому он передан");
  need(it.owner !== a.org, "own_document", "A document isn't sent back by its own sender: send the corrected one", "Отправитель не возвращает собственный документ: направьте исправленный");
  need(!sentBack(it), "already_returned", "It is already back with its sender for correction", "Документ уже возвращен отправителю на исправление");
  need(canReturn(st, a, s, it), "not_released", "The document hasn't been sent to you", "Документ вам не направлялся");
  need(reason.en.trim(), "no_reason", "Say what to correct", "Укажите, что исправить");
  // a credit its bank issued is amended, never corrected: the applicant asks its bank for an amendment, and the credit
  // stands and binds as issued until the beneficiary accepts one (UCP 600, Art. 7(b), 10)
  if (bankCredit(st, it)) {
    need(standsForImporter(st, s, a), "not_importer", "Only the applicant asks its bank for an amendment", "Изменение в банке запрашивает только приказодатель");
    // (asked again while its bank has the first: what it asks now is added to it, for the bank to issue as one amendment
    // or several; QA CF-04)
    const was = amendmentAsked(it);
    it.amendAsked = { reason: was ? listBi([was.reason, reason].map((r) => ({ en: noStop(r.en), ru: noStop(r.ru ?? r.en) })), { things: true }) : reason, at: now(), by: a.person }; it.amendDeclined = undefined;
    addEvent(s, now(), renderBi(msg("history.returnItem.1", { credit: { docType: "LC" }, owner: { org: it.owner } }), { st, s }), nameOf(st, a), "applicant");
    notify(st, wsOf(st, it.owner), it.owner, msg("notice.returnItem.1", { credit: { docType: "LC" }, org: { org: a.org }, file: { code: s.id } }), reason, fileHref(wsOf(st, it.owner), s.id), { mail: "correction" });
    return;
  }
  // a bill issued in Sila is corrected by its issuer as an amendment: a new version of the same bill
  if (s.bl?.doc && it.doc === s.bl.doc) { askAmendment(st, a, shipId, reason.en); return; }
  // a paper bill whose originals are out is corrected against the full set: it goes back to the bill's sender, which has
  // the carrier issue the corrected bill, so no earlier original stays in circulation (whoever holds one may claim the
  // goods). Gone through the banks, the set is with the bank: the correction goes through it
  const owed = it.type === "BL" && !st.docs[it.doc]?.ebl && s.originalsSent ? originalsOwed(st, s) : undefined;
  need(!owed?.bills || owed.how !== "bank", "originals_at_bank", `The original bills of lading are with ${orgName(st, owed?.to ?? "").en}: a corrected bill is issued against the full set, which the bank holds`, `Оригиналы коносамента у ${ruOf(orgName(st, owed?.to ?? ""))}: исправленный коносамент выдается только против возврата полного комплекта оригиналов, а он у банка`);
  it.state = "needs_correction"; it.reason = reason; it.returnedBy = a.person; it.returnedAt = now();
  // (the importer's own send back answers its broker's request on it)
  if (a.org === s.importer && brokerAskOpen(it)) it.brokerAsk = { ...it.brokerAsk!, answer: { at: now(), by: a.person, seller: true } };
  addEvent(s, now(), renderBi(msg("history.returnItem.2", { label: { text: it.label } })), nameOf(st, a));
  if (owed?.bills) {
    s.originalsBack = { from: owed.to, to: owed.from, at: now(), by: a.person };
    addEvent(s, now(), renderBi(msg("history.returnItem.3", { from: { org: owed.from } }), { st }), nameOf(st, a));
  }
  notify(st, wsOf(st, it.owner), it.owner, msg("notice.submitDocument.7", { what: { text: docOn(s, it.type, "short") }, file: { code: s.id } }), reason, fileHref(wsOf(st, it.owner), s.id), { mail: "correction", act: `send.${key}` });
  // the importer, who deals with its supplier, hears of it on its desk (the day's e-mail), unless it sent it back
  if (it.owner !== s.importer) tellImporter(st, s, msg("notice.returnItem.3", { part2: { text: docOn(s, it.type, "short") }, owner: { org: it.owner }, file: { code: s.id } }), reason, { by: a.org, act: `send.${key}` });
}

/**
 * A declaration command on one consignment's ДТ (QA CF-07): of a file with several consignors, the one named, else the
 * least advanced, the first of them; it runs on the file with that ДТ's record in place of the file's, which then reads
 * the least advanced of them again (declared.ts fileDeclaration). `v`: the consignment as its sheet shows it.
 */
function onConsignment<T>(st: State, shipId: string, consignor: string | undefined, run: (s: Shipment, v: Shipment) => T): T {
  const s = ship(st, shipId), cs = consignments(st, s);
  if (cs.length < 2) return run(s, s);
  const v = consignor ? cs.find((c) => c.exporter === consignor) : [...cs].sort((x, y) => declAdvance(x.declaration) - declAdvance(y.declaration))[0];
  need(!!v, "not_a_consignment", "Choose the declaration of one of the file's suppliers", "Выберите декларацию одного из поставщиков досье");
  const was = s.declaration;
  s.declaration = v!.declaration;
  try {
    const out = run(s, v!);
    s.declarations = Object.fromEntries(cs.map((c) => [c.exporter, ownDeclaration(c === v ? s.declaration : c.declaration)]));
    s.declaration = fileDeclaration(s.declaration, Object.values(s.declarations));
    return out;
  } catch (e) { s.declaration = was; throw e; }
}
/** A change to each of the file's declarations: the file's and every consignment's (QA CF-07). */
function eachDeclaration(s: Shipment, change: (d: Declaration) => Declaration) {
  s.declaration = change(s.declaration);
  if (s.declarations) s.declarations = Object.fromEntries(Object.entries(s.declarations).map(([o, d]) => [o, change(d)]));
}

/**
 * A declaration approved and not filed goes back to a draft, its signature taken back (ТК ЕАЭС ст. 112, 113): by the broker
 * preparing it again, or by a document it stands on coming in again. The sheet is the broker's to approve once more.
 */
function takeSignatureBack(st: State, s: Shipment, by: Bi, why: Msg) {
  if (s.declaration.state !== "approved") return;
  s.declaration = { ...s.declaration, state: "draft", approvedBy: undefined, approvedAt: undefined };
  if (s.declarations) s.declarations = Object.fromEntries(Object.entries(s.declarations).map(([o, d]) => [o, d.state === "approved" ? { ...d, state: "draft" as const, approvedBy: undefined, approvedAt: undefined } : d]));
  addEvent(s, now(), renderBi(why, { st, s }), by, "gov");
}

export function prepareDeclaration(st: State, a: Actor, shipId: string, consignor?: string) { onConsignment(st, shipId, consignor, (s, v) => {
  const open = needNone(prepareBlockers(st, v, a));
  takeSignatureBack(st, s, nameOf(st, a), msg("history.takeSignatureBack.1"));
  s.declaration = { ...s.declaration, state: "draft", preparedBy: a.person, preparedAt: now() };
  addEvent(s, now(), b("Declaration sheet prepared", "Проект декларации подготовлен"), nameOf(st, a), "gov");
  goneAhead(st, s, a, "prepare", open);
  // prepared by someone without the licence: the brokerage's authorised signatories approve it, and hear of it
  if (!isLicensed(st.people[a.person])) for (const p of Object.values(st.people).filter((x) => x.org === a.org && isLicensed(x)))
    notify(st, "broker", a.org, msg("notice.prepareDeclaration.1", { file: { code: s.id } }), msg("notice.prepareDeclaration.2", { part2: { text: nameOf(st, a) } }), `/broker/declaration/?id=${s.id}`, { person: p.id, mail: "approve" });
  audit(st, a, "broker", renderBi(msg("audit.prepareDeclaration.1", { id: { code: `${s.id}` } })));
}); }

export function approveDeclaration(st: State, a: Actor, shipId: string, consignor?: string) { onConsignment(st, shipId, consignor, (s, v) => {
  const open = needNone(approveBlockers(st, v, a));
  s.declaration = { ...s.declaration, state: "approved", approvedBy: a.person, approvedAt: now() };
  addEvent(s, now(), b("Declaration approved by the authorised signatory", "Декларация утверждена уполномоченным лицом"), nameOf(st, a), "gov");
  // approved past what only flags (a difference a check found, a reading its sender hasn't confirmed, a document the
  // importer chose to add): the file records it, for customs to read beside the declaration
  goneAhead(st, s, a, "approve", open.filter((x) => !["not_arrived", "no_delivery_order"].includes(x.code)));
  // Sila's last step on the file: the broker files it in the customs system from the sheet, and the rest is that system's
  const broker = orgName(st, a.org);
  // what follows is recorded on the file as it happens, to the goods free to sell (ending.ts)
  tellDeclarant(st, s, a.org, msg("notice.approveDeclaration.1", { file: { code: s.id } }),
    b(`${broker.en} files it in the customs system. ${agencyDecides(st, s).en}`.replace(/\s+/g, " ").trim(), `${ruOf(broker)} подает ее в таможенную систему. ${ruOf(agencyDecides(st, s))}`.replace(/\s+/g, " ").trim()), "update", "declaration.approve");
  if (atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.approveDeclaration.1", { file: { code: s.id } }), msg("notice.approveDeclaration.2", { broker: { text: broker } }), `/customs/pack/?id=${s.id}`, { post: s.post, act: "declaration.approve" });
  audit(st, a, "broker", renderBi(msg("audit.approveDeclaration.1", { id: { code: `${s.id}` } })));
}); }

/**
 * The broker chooses the method of customs valuation the declaration states (графа 43), before it approves it: goods sent
 * free of charge have no sale, so not the transaction value, the first (ТК ЕАЭС ст. 39 п. 1; WL-10).
 */
export function chooseValuationMethod(st: State, a: Actor, shipId: string, method: ValuationMethod, consignor?: string) { onConsignment(st, shipId, consignor, (s) => {
  stillOpen(s);
  need(canChooseValuationMethod(s, a), "not_now", "Only the file's broker chooses the valuation method, before it approves the declaration", "Метод определения таможенной стоимости выбирает таможенный представитель по досье до утверждения декларации");
  need(method in VALUATION_METHODS, "bad_method", "Choose a valuation method from 1 to 6", "Выберите метод определения таможенной стоимости от 1 до 6");
  need(method !== 1 || s.payment !== "ncv", "no_sale", "The goods weren't sold: the transaction value doesn't apply to them", "Товары не проданы: метод по стоимости сделки к ним не применяется");
  s.declaration = { ...s.declaration, method };
  const said = msg("declaration.methodChosen", { method: { text: VALUATION_METHODS[method] }, code: { code: String(method) } });
  addEvent(s, now(), renderBi(said), nameOf(st, a), "gov");
  audit(st, a, "broker", renderBi(msg("audit.chooseValuationMethod", { id: { code: s.id }, code: { code: String(method) } })));
}); }

/**
 * The broker states what the declaration must say and no document on the file gives (the owner, 21 December 2026: whoever
 * prepares the declaration fills them, and signing waits for them, procedure.ts approveBlockers): the customs office of
 * entry (графа 29: an 8-digit code, of the member state the goods entered the Union through; Решение КТС № 257) and, by
 * road, the preliminary information's registration number (XX/ДДММГГ/000000000, Решение Коллегии ЕЭК № 52). An empty
 * value takes the box back off. And a goods line's quantity in litres where excise is due on it by the litre and no
 * confirmed line gives it (box 41's additional unit «л»; filing.ts litresToState; Obs-18j); none takes it back off.
 */
export function stateDeclarationBoxes(st: State, a: Actor, shipId: string, boxes: { entryPost?: string; preNo?: string; wagons?: string; litres?: Record<string, number | null>; desc31?: Record<string, string | null> }, consignor?: string) { onConsignment(st, shipId, consignor, (s) => {
  stillOpen(s);
  need(canEditDeclaration(s, a), "not_now", "Only the file's broker fills in the declaration, before it is signed", "Декларацию заполняет таможенный представитель по досье до ее утверждения");
  const entry = boxes.entryPost?.trim(), pre = boxes.preNo?.trim().toUpperCase();
  need(!entry || /^\d{8}$/.test(entry), "bad_office", "Box 29 takes the customs office's 8-digit code", "В графе 29 указывается 8-значный код таможенного органа");
  need(!pre || /^[A-Z]{2}\/\d{6}\/\d{9}$/.test(pre), "bad_pre", "The preliminary information's number reads like RU/211226/000000123", "Номер предварительной информации имеет вид RU/211226/000000123");
  need(pre === undefined || s.mode === "land", "not_road", "The declaration states the preliminary information's number for goods carried by road", "Номер предварительной информации в декларации указывается при перевозке автомобильным транспортом");
  const wagons = boxes.wagons?.trim().replace(/\s+/g, " ");
  need(wagons === undefined || changesGauge(s), "not_now", "Box 18 names other wagons only where the goods changed gauge on their way in", "Другие вагоны в графе 18 указываются, только если груз перегружен на станции смены колеи");
  const d = { ...s.declaration };
  if (wagons !== undefined) { if (wagons) d.wagons = wagons; else delete d.wagons; }
  if (boxes.entryPost !== undefined) { if (entry) d.entryPost = entry; else delete d.entryPost; }
  if (boxes.preNo !== undefined) { if (pre) d.preNo = pre; else delete d.preNo; }
  if (boxes.litres) {
    const open = litresToState(st, s).map((x) => x.line), litres = { ...(d.litres ?? {}) };
    for (const [line, v] of Object.entries(boxes.litres)) {
      need(open.includes(Number(line)), "bad_request", "That line's litres aren't the declaration's to state", "Количество в литрах по этой строке в декларации не указывается");
      need(v === null || (Number.isFinite(v) && v > 0 && v <= 1e9), "bad_request", "Enter the quantity in litres", "Укажите количество в литрах");
      if (v === null) delete litres[line]; else litres[line] = Math.round(v * 1000) / 1000;
    }
    if (Object.keys(litres).length) d.litres = litres; else delete d.litres;
  }
  if (boxes.desc31) {
    const items = declItems(st, s).length, desc31 = { ...(d.desc31 ?? {}) };
    for (const [item, v] of Object.entries(boxes.desc31)) {
      need(Number(item) >= 1 && Number(item) <= items, "bad_request", "There is no such item in the declaration", "В декларации нет такой позиции");
      const text = v?.trim();
      need(!text || (/[А-Яа-яЁё]/.test(text) && text.length <= 1000), "bad_request", "Write the description in Russian", "Напишите описание по-русски");
      if (!text) delete desc31[item]; else desc31[item] = text;
    }
    if (Object.keys(desc31).length) d.desc31 = desc31; else delete d.desc31;
  }
  s.declaration = d;
  audit(st, a, "broker", renderBi(msg("audit.stateDeclarationBoxes", { id: { code: s.id }, boxes: { text: { en: [entry && `29: ${entry}`, pre && `44: ${pre}`, wagons && `18: ${wagons}`, ...Object.entries(boxes.litres ?? {}).map(([n, v]) => `41 (${n}): ${v ?? "—"} l`)].filter(Boolean).join("; ") || "—" } } })));
}); }

/**
 * The broker filed the approved declaration in the customs system and records the number the customs system gave it: the file is done
 * on Sila, with that reference. What customs decides on it (the duty, an inspection, the release) stays in the customs system.
 */
export function recordFiled(st: State, a: Actor, shipId: string, number: string, printout?: DocFile, consignor?: string) { onConsignment(st, shipId, consignor, (s, v) => {
  needNone(fileBlockers(st, v, a, number));
  const no = number.trim().toUpperCase();
  s.declaration = { ...s.declaration, state: "filed", tempNo: no, filedAt: now() };
  // the rates' day is now the registration day (ratesDay): the checks that turn on it (sugar's season, a certificate in
  // force) read it, not the arrival they read before (readiness audit RA-98)
  recheck(st, s);
  // the customs system's printout, when the broker took the number from it: kept on the file as the declaration
  if (printout) {
    const doc = readDocument(s, "DECL", a.org, a.person, now(), { source: "member" });
    applyEntered(doc, { number: no } as Entered);
    doc.fingerprint = printout.sha256 ?? digest(`${printout.name}|${printout.size}|${doc.id}`); doc.file = printout;
    st.docs[doc.id] = doc;
    s.docs.push(doc.id);
    shareOwn(st, a, s, doc.id);
  }
  addEvent(s, now(), renderBi(msg("history.recordFiled.1", { no: { code: `${no}` } })), nameOf(st, a), "gov");
  // registered more than 30 days before the goods arrive: on the file and in the filing's notice, once (ТК ЕАЭС ст. 114
  // п. 6; the owner, 21 December, Obs-10j)
  const late = lapseWords(s);
  if (late) addEvent(s, now(), late, nameOf(st, a), "gov");
  const broker = orgName(st, a.org);
  // (the act whole in the title, the line what follows from it: the line said the title again)
  const next = b(`Declaration ${no}. ${late ? `${late.en}. ` : ""}${dutyOnFiling(st, s).en} ${agencyDecides(st, s).en}`.trim(), `ДТ ${no}. ${late ? `${ruOf(late)}. ` : ""}${ruOf(dutyOnFiling(st, s))} ${ruOf(agencyDecides(st, s))}`.trim());
  tellDeclarant(st, s, a.org, msg("notice.recordFiled.1", { broker: { text: broker }, file: { code: s.id } }), next, "filed", "declaration.file");
  if (atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.recordFiled.2", { file: { code: s.id } }), msg("notice.recordFiled.3", { no: { code: `${no}` } }), `/customs/pack/?id=${s.id}`, { post: s.post, act: "declaration.file" });
  // the customs system routes the declaration to each agency its lines name, which decides on it (S14–S15): the agencies the
  // file reached hear its number, to find it there
  for (const o of s.customs.agencies ?? []) if (st.orgs[o]) notify(st, "agency", o, msg("notice.recordFiled.2", { file: { code: s.id } }), msg("notice.recordFiled.3", { no: { code: `${no}` } }), `/agency/file/?id=${s.id}`);
  audit(st, a, "broker", renderBi(msg("audit.recordFiled.1", { no: { code: `${no}` }, id: { code: `${s.id}` } })));
}); }

/**
 * The filing came to nothing, as the customs system shows it: customs refused to register the declaration (it counts as
 * never filed, ТК ЕАЭС ст. 111 п. 5–7), the declarant withdrew it with customs' permission (ст. 113 п. 1, 7), or customs
 * refused to release the goods on it (ст. 125 п. 1). The file's broker records it with the number of customs' decision;
 * the declaration goes back to a draft, kept with the number it had, and a new one is approved and filed under a new
 * number, or the file cancelled where the goods haven't come (ст. 113 п. 2; QA WL-03).
 */
export function recordFilingUndone(st: State, a: Actor, shipId: string, how: FilingUndone, d: { ref: string; on?: string }, consignor?: string) { onConsignment(st, shipId, consignor, (s) => {
  const not = renderBi(msg("declaration.undoneNotNow"));
  need(canUndoFiling(st, a, s), "not_now", not.en, ruOf(not));
  const ref = d.ref?.trim().toUpperCase();
  need(/^[A-Z0-9][A-Z0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the number of customs' decision as the customs system shows it", "Укажите номер решения таможни из таможенной системы");
  need(!d.on || homeDay(d.on) <= postToday(s.post), "future", "Give the day it happened, not a day to come", "Укажите фактическую дату, не будущую");
  const t = now(), was = declarationOf(s), no = was.tempNo;
  const { tempNo: _no, filedAt: _at, approvedBy: _by, approvedAt: _on, examination: _ex, ...kept } = was;
  s.declaration = { ...kept, state: "draft", undone: [...undoneFilings(s), { how, ...(no ? { no } : {}), ref: ref!, on: d.on ?? t, by: a.person, org: a.org, at: t }] };
  const what = renderBi(msg(`declaration.undone.${how}`, { no: { code: no ?? "" }, ref: { code: ref! } }));
  addEvent(s, t, what, nameOf(st, a), "gov");
  tellDeclarant(st, s, a.org, msg("notice.toldTaken.1", { what: { text: what }, file: { code: s.id } }), msg("declaration.undoneNext"), "update");
  if (atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.toldTaken.1", { what: { text: what }, file: { code: s.id } }), what, `/customs/pack/?id=${s.id}`, { post: s.post });
  audit(st, a, "broker", renderBi(msg("audit.recordAfterFiling.1", { id: { code: s.id }, what: { text: what } })));
}); }

/**
 * Customs released the goods: the importer marks it, once its broker has approved the declaration (the owner, 1
 * November) and the goods have arrived (the owner, 6 November: customs releases goods that are here), confirming the
 * day only: no number is asked (the owner, 24 December, c57: «Выпущено» and the day). The file stays on both desks
 * until then, and its story ends on it. The release is customs' decision, in the customs system; Sila records who
 * marked it and when.
 */
export function recordRelease(st: State, a: Actor, shipId: string, d: { on?: string } = {}) {
  const s = ship(st, shipId);
  need(releaseDue(st, a, s), "not_now", "Only the importer or its broker marks the goods released, once the declaration is approved, once", "Выпуск товаров отмечает импортер или его таможенный представитель — после утверждения декларации, один раз");
  need(hasArrived(s), "not_arrived", "The goods haven't arrived yet: customs releases them once they have. If they came early, change the arrival date first", "Товары еще не прибыли: таможня выпускает их после прибытия. Если они пришли раньше, сначала измените дату прибытия");
  const t = now();
  need(!d.on || homeDay(d.on) <= postToday(s.post, t), "future", "Give the day it happened, not a day to come", "Укажите фактическую дату, не будущую");
  need(!d.on || !s.declaration.approvedAt || homeDay(d.on) >= homeDay(s.declaration.approvedAt), "before_approval", "Customs releases the goods after the declaration is approved: give a day from then", "Таможня выпускает товары после подачи декларации: укажите дату не ранее этого");
  // customs releases goods on a declaration it registered (ТК ЕАЭС ст. 118 п. 1): a release marked where the broker
  // hasn't recorded the filing records the declaration as filed, without its number; goods released before a declaration
  // was filed are recorded as that (recordEarlyRelease, ст. 120; QA WL-05)
  const filed = filedInCustoms(s), each = renderBi(msg("release.eachFiled"));
  need(filed || consignments(st, s).length < 2, "not_filed", each.en, ruOf(each));
  releasedOnceRegistered(filed ? s.declaration.tempNo : undefined, d.on);
  if (!filed) s.declaration = { ...s.declaration, state: "filed", filedAt: t };
  s.declaration.release = { on: d.on ?? t, by: a.person, org: a.org, at: t };
  addEvent(s, t, b("Released by customs", "Выпущено таможней"), nameOf(st, a), "gov");
  tellDeclarant(st, s, a.org, msg("notice.recordRelease.1", { org: { org: a.org, role: true }, file: { code: s.id } }), fileLine(s), "goods_released", "release.record");
  if (a.org !== CUSTOMS && atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.recordRelease.2", { file: { code: s.id } }), msg("notice.recordRelease.3", { org: { org: a.org, role: true } }), `/customs/pack/?id=${s.id}`, { post: s.post, act: "release.record" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.recordRelease.1", { id: { code: `${s.id}` } })));
}

/** Customs releases goods on a registered declaration: a release day, where the filing is recorded, is no earlier than the
 * registration day its number states (QA WL-01; ТК ЕАЭС ст. 118 п. 1). No number recorded, nothing to hold it to. */
function releasedOnceRegistered(no: string | undefined, on?: string) {
  const reg = registeredOn(no), said = renderBi(msg("procedure.releaseBeforeRegistration", { on: { date: reg } }));
  need(!reg || homeDay(on ?? now()) >= reg, "before_registration", said.en, ruOf(said));
}

/**
 * Goods released before their declaration was filed, on the declarant's application (ТК ЕАЭС ст. 120; ст. 441 for an
 * authorised economic operator): the importer or its broker records it from the customs system, with the application's
 * number, what it was filed on and the day of the release. Customs decided it there, Sila records it; the declaration is
 * owed by the 10th of the next month (п. 16), and the file stays open until it is filed (QA WL-05).
 */
export function recordEarlyRelease(st: State, a: Actor, shipId: string, d: { ref: string; basis: EarlyReleaseBasis; on?: string }) {
  const s = ship(st, shipId);
  const not = renderBi(msg("release.earlyNotNow"));
  need(canRecordEarlyRelease(st, a, s), "not_now", not.en, ruOf(not));
  need(EARLY_RELEASE_BASES.includes(d.basis), "bad_basis", "Say what the application was filed on", "Укажите, на каком основании подано заявление");
  const ref = d.ref?.trim().toUpperCase();
  // (as the customs system shows it: its letters may be Cyrillic)
  need(/^[A-ZА-ЯЁ0-9][A-ZА-ЯЁ0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the application's number as the customs system shows it", "Укажите номер заявления из таможенной системы");
  const t = now();
  need(!d.on || homeDay(d.on) <= postToday(s.post, t), "future", "Give the day it happened, not a day to come", "Укажите фактическую дату, не будущую");
  s.declaration.release = { ref: ref!, on: d.on ?? t, by: a.person, org: a.org, at: t, early: { basis: d.basis } };
  const due = declarationDueBy(s)!;
  addEvent(s, t, renderBi(msg("act.recordEarlyRelease", { ref: { code: ref! }, basis: { key: d.basis }, date: { date: due } })), nameOf(st, a), "gov");
  tellDeclarant(st, s, a.org, msg("notice.recordEarlyRelease.1", { org: { org: a.org, role: true }, file: { code: s.id } }), msg("notice.recordEarlyRelease.2", { date: { date: due } }), "goods_released", "release.record");
  if (a.org !== CUSTOMS && atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.recordRelease.2", { file: { code: s.id } }), msg("notice.recordRelease.3", { org: { org: a.org, role: true } }), `/customs/pack/?id=${s.id}`, { post: s.post, act: "release.record" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.recordEarlyRelease", { id: { code: s.id } })));
}
/** What an application for release before the declaration may be filed on (ТК ЕАЭС ст. 120 п. 1, ст. 441 п. 1). */
export const EARLY_RELEASE_BASES: readonly EarlyReleaseBasis[] = ["aeo", "priority", "investment", "listed"];

/**
 * After the filing, what customs decided as the customs system shows it, recorded on Sila by choice: that customs called
 * the goods' physical examination (only that: what it found is customs' act in its own system, after the filing and before
 * the release; the owner, audit 3 BC-09), or their release with the customs system's reference. An officer or the file's broker records
 * it, and the importer's side and customs read it on the file; the decision stays customs', in the customs system (docs/adr/0028).
 */
export function recordAfterFiling(st: State, a: Actor, shipId: string, kind: "examination" | "release" | "reexport" | "destroy" | "amendment", d: { note?: string; ref?: string; on?: string }) {
  const s = ship(st, shipId);
  need(canRecordAfterFiling(st, a, s), "not_yours", "Customs or the file's broker records what the customs system shows, once the declaration is filed", "Данные таможенной системы записывает таможня или таможенный представитель досье — после подачи декларации");
  need(!d.on || homeDay(d.on) <= postToday(s.post), "future", "Give the day it happened, not a day to come", "Укажите фактическую дату, не будущую");
  if (kind === "release") releasedOnceRegistered(s.declaration.tempNo, d.on);
  const t = now(), on = d.on ?? t, who = { by: a.person, org: a.org, at: t };
  const note = d.note?.trim(), ref = d.ref?.trim().toUpperCase();
  const wasFree = endingOf(st, s).find((x) => x.id === "free")?.state === "done";
  let what: Bi;
  if (kind === "examination") {
    need(!s.declaration.examination && !s.declaration.release, "not_now", "The examination is marked already", "Досмотр уже отмечен");
    s.declaration.examination = { on, ...who };
    what = renderBi(msg("act.recordAfterFiling.1"));
  } else if (kind === "release") {
    need(!s.declaration.release, "not_now", "The goods are marked released already", "Товары уже отмечены как выпущенные");
    need(/^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the release reference the customs system shows", "Укажите номер выпуска из таможенной системы");
    s.declaration.release = { ref: ref!, on, ...who };
    what = renderBi(msg("act.recordAfterFiling.2", { ref: { code: `${ref}` } }));
  } else if (kind === "amendment") {
    // an amendment to the declaration's particulars (КДТ, ТК ЕАЭС ст. 112), by choice, before or after the release: the
    // declarant's own, with the number the customs system gives it
    need(isFileBroker(s, a), "not_yours", "The declarant's broker records an amendment to its declaration", "Изменение сведений декларации записывает таможенный представитель — декларант");
    need(/^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the number of the amendment as the customs system shows it", "Укажите номер изменения из таможенной системы");
    s.declaration.amendments = [...(s.declaration.amendments ?? []), { ref: ref!, on, ...(note ? { note } : {}), ...who }];
    what = renderBi(msg("act.recordAfterFiling.5", { ref: { code: `${ref}` } }));
  } else {
    // goods an agency refused: what the broker filed in the customs system for them, the re-export or the destruction
    need(Object.values(s.agencies ?? {}).some((x) => !!x.outcome && isRefusal(x.outcome.kind)) || Object.entries(s.after ?? {}).some(([k, x]) => (k.startsWith("decision:") || k.startsWith("hold:")) && x.kind === "refused"), "not_refused", "No agency refused these goods", "Ни один орган не отказал в отношении этих товаров");
    need(/^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the reference the customs system shows", "Укажите номер из таможенной системы");
    s.declaration.disposal = { how: kind, ref: ref!, on, ...who };
    what = kind === "reexport" ? renderBi(msg("act.recordAfterFiling.3", { ref: { code: `${ref}` } }))
      : renderBi(msg("act.recordAfterFiling.4", { ref: { code: `${ref}` } }));
  }
  addEvent(s, t, what, nameOf(st, a), "gov");
  tellDeclarant(st, s, a.org, msg("notice.toldTaken.1", { what: { text: b(what.en.split(/[:·]/)[0].trim(), ruOf(what).split(/[:·]/)[0].trim()) }, file: { code: s.id } }), what, kind === "examination" ? "decision" : "update");
  // recorded by the broker: the post reads it on its desk, without an e-mail (the release in its own words: its own act)
  const toPost = kind === "release" ? renderBi(msg("notice.recordRelease.2", { file: { code: `${ref}` } })) : what;
  if (a.org === s.broker && atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.toldTaken.1", { what: { text: b(toPost.en.split(/[:·]/)[0].trim(), ruOf(toPost).split(/[:·]/)[0].trim()) }, file: { code: s.id } }), toPost, `/customs/pack/?id=${s.id}`, { post: s.post });
  audit(st, a, a.org === s.broker ? "broker" : "customs", renderBi(msg("audit.recordAfterFiling.1", { id: { code: `${s.id}` }, what: { text: what } })), a.org === s.broker ? undefined : s.post);
  tellIfFree(st, s, wasFree);
}

/**
 * The importer or its broker records a step of what follows the declaration (ending.ts), with the reference the body or
 * system gave it: the duty paid, a body's decision from its notice (one that decides on its own desk on Sila records it
 * there; until it does, the trader may), the gate pass, the goods received, the printed-matter deposit, the antiquity
 * report. The steps are the bodies' acts, recorded on the file so every party reads where the goods stand.
 */
export function recordStep(st: State, a: Actor, shipId: string, step: string, d: { ref?: string; on?: string; kind?: Recorded; note?: string }) {
  const s = ship(st, shipId);
  need(canRecordStep(st, a, s), "not_yours", "The file's importer or its broker records what follows the declaration, once it is filed", "Что следует за декларацией, записывает импортер досье или его таможенный представитель — после подачи");
  const it = endingOf(st, s).find((x) => x.id === step);
  need(it && recordable(step), "no_such_step", "There is no such step on this file", "В этом досье нет такого шага");
  need(it!.state !== "done", "already_recorded", "That step is recorded already", "Этот шаг уже записан");
  // a body's decision or hold, from its notice: what it decided, in its own terms
  const decision = !!it!.says;
  need(!decision || it!.says!.some((x) => x.kind === d.kind), "no_kind", "Say what the body decided, as its notice reads", "Укажите решение органа, как в его уведомлении");
  const ref = d.ref?.trim().toUpperCase(), note = d.note?.trim();
  need(step === "delivered" || /^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref ?? ""), "bad_number", "Give the reference the body or the system gave it", "Укажите номер, присвоенный органом или системой");
  need(!d.on || homeDay(d.on) <= postToday(s.post), "future", "Give the day it happened, not a day to come", "Укажите фактическую дату, не будущую");
  const wasFree = endingOf(st, s).find((x) => x.id === "free")?.state === "done";
  const t = now(), on = d.on ?? t;
  s.after = { ...s.after, [step]: { ...(ref ? { ref } : {}), on, by: a.person, org: a.org, at: t, ...(decision ? { kind: d.kind } : {}), ...(note ? { note } : {}) } };
  // the step as it now reads (a body's decision in its own terms: the Ministry of Health's release is to the warehouse)
  const done = endingOf(st, s).find((x) => x.id === step)?.done ?? it!.done;
  const what = fragment(msg("act.recordStep.1", { done: { text: done }, ref: { code: ref ? `${ref}` : "" } }));
  addEvent(s, t, what, nameOf(st, a), "gov");
  tellDeclarant(st, s, a.org, msg("notice.toldTaken.1", { what: { text: done }, file: { code: s.id } }), what, decision && d.kind !== "released" ? "decision" : "update");
  // customs releases on the bodies' decisions: the post reads a recorded one on its desk (a hold after the release is
  // the importer's business, not the post's)
  if (step.startsWith("decision:") && atCustoms(s)) notify(st, "customs", CUSTOMS, msg("notice.toldTaken.1", { what: { text: done }, file: { code: s.id } }), what, `/customs/pack/?id=${s.id}`, { post: s.post });
  audit(st, a, a.org === s.broker ? "broker" : "trade", renderBi(msg("audit.recordAfterFiling.1", { id: { code: `${s.id}` }, what: { text: what } })));
  tellIfFree(st, s, wasFree);
}

/** The goods became free to sell with the last step: the importer and its broker hear it once. */
function tellIfFree(st: State, s: Shipment, wasFree: boolean) {
  if (wasFree || endingOf(st, s).find((x) => x.id === "free")?.state !== "done") return;
  addEvent(s, now(), b("Free to sell: released, received, every hold and obligation met", "Можно продавать: товары выпущены, получены, все ограничения и обязательства выполнены"), b("Sila", "Sila"), "gov");
  for (const p of new Set([s.importer, s.broker].filter((x): x is string => !!x))) notify(st, wsOf(st, p), p, msg("notice.tellIfFree.1", { file: { code: s.id } }), msg("notice.tellIfFree.2", { goods: { text: s.goods } }), fileHref(wsOf(st, p), s.id), { mail: "update" });
}

/**
 * Sila made the set's PDF on the server, from the documents' own files: its fingerprint is kept with the set, once, so
 * the same PDF is served after and anyone can check a copy against it. Sila's own act, never a person's.
 */
export function recordSetPdf(st: State, _a: Actor | null, shipId: string, setId: string, pdf: { sha256: string; size: number; pages: number }): string {
  const set = (st.bankSets ?? []).find((x) => x.id === setId && x.shipment === shipId);
  need(set, "not_found", "No such document set", "Такого комплекта документов нет");
  set.pdf ??= { ...pdf, at: now() };
  return set.pdf.sha256;
}

/** A post's brief for a month, by its post and month: BRF-SPB-2026-09. */
export const briefId = (post: string, month: string) => `BRF-${post.toUpperCase()}-${month}`;

/**
 * Sila kept a post's integrity brief for a month, made on the server at the start of the next from the files shared
 * with the post during it. The post's head (and the head of the pre-arrival desk, who covers every post) is told.
 * Sila's own act, never a person's.
 */
/**
 * A check on Sila's monitoring page went red, or came back: Sila's admin is told, and reads it on opening Sila (the
 * owner, 29 October). The server's alert job sends it when a check's state changes (server/src/ops/alerts.ts).
 */
export function opsAlert(st: State, _a: Actor | null, name: string, ok: boolean, detail: Bi) {
  const what = checkLabel(name);
  notify(st, "admin", OPERATOR, ok ? msg("notice.opsAlert.1", { what: { text: what } }) : msg("notice.opsAlert.2", { what: { text: what } }), detail, "/admin/monitoring/");
}

export function recordBrief(st: State, _a: Actor | null, post: string, month: string, figures: BriefFigures, pdf: { sha256: string; size: number; pages: number }): string {
  need(POSTS[post], "not_found", "No such post", "Такого поста нет");
  const id = briefId(post, month);
  st.briefs ??= [];
  if (st.briefs.some((x) => x.id === id)) return id;
  st.briefs.unshift({ id, post, month, at: now(), figures, pdf });
  const customs = Object.values(st.orgs).find((o) => o.kind === "customs");
  const where = POSTS[post].customs;
  for (const p of Object.values(st.people)) {
    if (!customs || p.org !== customs.id || !isAdmin(p) || (p.post && p.post !== post)) continue;
    notify(st, "customs", customs.id, msg("notice.recordBrief.1", { month: { text: { en: monthName(month), ru: monthName(month, "ru") } } }),
      renderBi(msg("brief.month", { where: { text: where }, files: { n: figures.files }, caught: { n: figures.caught } })), "/customs/brief/#months", { post: p.post, person: p.id });
  }
  return id;
}

/**
 * A document set for a bank, made on request: the documents picked (each at its current version), Sila's pre-check
 * against the credit's terms, and a reference the bank verifies the set by. The maker presents it through its bank,
 * outside Sila, and names that bank and the credit's or the collection's number there.
 */
export function makeBankSet(st: State, a: Actor, shipId: string, docs: string[], other?: { bank: string; ref: string }): string | undefined {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено");
  need(throughBanks(s), "not_through_banks", "A document set is for a file paid through the banks", "Комплект документов составляется для досье с расчетами через банки");
  need(s.payment !== "lc" || creditConfirmed(st, s), "no_credit", "The letter of credit isn't in yet: the set follows its terms", "Аккредитива еще нет: комплект составляется по его условиям");
  need(canMakeBankSet(st, s, a), "not_party", "Only the seller makes the document set it presents to the banks", "Комплект документов для банков составляет только продавец");
  const allowed = new Set(bankSetDocs(st, s).map((d) => d.id).filter((d) => seesDoc(st, s, a.org, d)));
  const pick = [...new Set(docs)].filter((d) => allowed.has(d));
  need(pick.length, "no_documents", "Pick the documents for the set, from those on the file you see", "Выберите документы для комплекта из видимых вам документов досье");
  const at = now();
  // a reference the bank verifies the set by, random enough that no one finds a set by guessing; never one another set has
  let id = `BDS-${s.id.slice(3)}-${uid("X").slice(2).toUpperCase()}`;
  while ((st.bankSets ?? []).some((x) => x.id === id)) id = `BDS-${s.id.slice(3)}-${uid("X").slice(2).toUpperCase()}`;
  const bank = other?.bank.trim(), ref = other?.ref.trim();
  (st.bankSets ??= []).push({ id, shipment: s.id, org: a.org, by: a.person, at, docs: pick, terms: againstTerms(st, s, { docs: pick, at }), ...(bank ? { bank } : {}), ...(ref ? { ref } : {}) });
  const n = pick.length;
  addEvent(s, at, renderBi(msg("history.makeBankSet.1", { id: { code: `${id}` }, count: counted("document", n) })), nameOf(st, a), "banks");
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.makeBankSet.1", { id: { code: `${id}` }, id2: { code: `${s.id}` } })));
  return id;
}


export function answerQuestion(st: State, a: Actor, shipId: string, qid: string, text: Bi) {
  const s = ship(st, shipId);
  const q = s.customs.questions.find((x) => x.id === qid);
  need(q, "no_question", "There is no such question on the file", "В досье нет такого вопроса");
  need(onImporterSide(s, a.org), "not_importer_side", "Only the importer or its broker answers a question", "На вопрос отвечает только импортер или его таможенный представитель");
  need(q.state === "open", "already_answered", "The question is already answered", "На вопрос уже дан ответ");
  need(text.en.trim(), "no_text", "Write the answer", "Напишите ответ");
  q.state = "answered";
  // (answered again after the officer followed up: the answer joins the conversation, the first stays as given; manual
  // run E3, the importer's second answer replaced its first)
  if (q.answer || q.thread?.length) q.thread = [...(q.thread ?? []), { by: a.person, org: a.org, at: now(), text }];
  else q.answer = { text, by: a.person, at: now() };
  const it = s.checklist.find((i) => i.question === qid);
  if (it && isOpen(it)) s.checklist = s.checklist.filter((i) => i !== it); // answered in words: the extra item is no longer needed
  const by = q.org ? st.orgs[q.org]?.short : undefined;
  addEvent(s, now(), by ? renderBi(msg("history.answerQuestion.1", { by: { text: by } })) : b("Customs question answered", "Ответ на вопрос таможни дан"), nameOf(st, a), "gov");
  tellAsker(st, s, q, renderBi(msg("notice.answerQuestion.1", { id: { code: `${s.id}` }, text: { text: text } })));
}

/**
 * A reply in a question's conversation: the importer or its broker answering (the question is answered, unless it asked
 * for a document still owed), or the officer who asked replying (it is open again for the importer's side). Each side
 * hears it.
 */
export function replyQuestion(st: State, a: Actor, shipId: string, qid: string, text: Bi, doc?: string) {
  viewOnly(st, a);
  const s = ship(st, shipId);
  const q = s.customs.questions.find((x) => x.id === qid);
  need(q, "no_question", "There is no such question on the file", "В досье нет такого вопроса");
  need(canReplyQuestion(st, a, s, q), "not_in_conversation", "Only the importer, its broker and the officer who asked reply here", "Здесь отвечают только импортер, его таможенный представитель и задавшее вопрос должностное лицо таможни");
  need(text.en.trim(), "no_text", "Write the reply", "Напишите ответ");
  const t = now(), trader = onImporterSide(s, a.org);
  // a document sent with the answer: one on the file the answering side sees, sent on to whoever asked (a release, as
  // the importer's side sends any document; the owner, 1 November)
  if (doc) need(trader && docsOn(s).includes(doc) && seesDoc(st, s, a.org, doc), "not_your_document", "Send only documents on the file that you see", "Направляйте только документы досье, которые вы видите");
  q.thread = [...(q.thread ?? []), { by: a.person, org: a.org, at: t, text: { en: text.en.trim(), ru: ruOf(text).trim() }, ...(doc ? { doc } : {}) }];
  // (after the reply holds it: the body that asked uses what answers it, view.ts needsDoc)
  if (doc && !seesDoc(st, s, q.org ?? CUSTOMS, doc)) sendDocs(st, a, s, [q.org ?? CUSTOMS], [doc], undefined, false);
  // a document asked for is answered by the document, not by words about it
  const owed = s.checklist.some((i) => i.question === q.id && isOpen(i));
  if (trader) {
    if (!owed) {
      q.state = "answered";
      q.answer ??= { text, by: a.person, at: t, ...(doc ? { doc } : {}) };
    }
    tellAsker(st, s, q, renderBi(msg("notice.answerQuestion.1", { id: { code: `${s.id}` }, text: { text: text } })));
  } else {
    q.state = "open";
    // a document asked for and answered in words: the officer still wants the document, so it is asked for again,
    // the same way (the importer's to send, or to pass on to whoever issues it)
    if (q.type && !s.checklist.some((i) => i.question === q.id && isOpen(i))) {
      const base = s.checklist.find((i) => i.type === q.type && !i.question);
      const issuer = base?.owner ?? (FROM_ABROAD.includes(q.type) ? s.exporter : undefined);
      const owner = issuer && onImporterSide(s, issuer) ? issuer : s.importer;
      s.checklist.push({ key: `Q-${q.id}-${uid("R").slice(-4)}`, type: q.type, label: base?.doc ? againName(q.type) : b(docOn(s, q.type).en, ruOf(docOn(s, q.type))),
        owner, due: "before_arrival", ...(q.answerBy ? { dueAt: q.answerBy } : {}), state: "to_submit", addedBy: "customs", reason: text, question: q.id,
        ...(issuer && !onImporterSide(s, issuer) ? { from: issuer } : {}) });
    }
    const who = q.org ? st.orgs[q.org]?.short ?? b("") : b("Customs", "Таможня");
    for (const p of [s.importer, s.broker].filter((x): x is string => !!x))
      notify(st, wsOf(st, p), p, msg("notice.replyQuestion.1", { who: { text: b(`${who.en}`, `${ruOf(who)}`) }, file: { code: s.id } }), text, `${fileHref(wsOf(st, p), s.id)}#questions`, { mail: "question" });
  }
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.replyQuestion.1", { id: { code: `${s.id}` } })), trader ? undefined : s.post);
}

/** A question asked for a document is answered once the one who asked sees the document that answers it. */
function answerWith(st: State, s: Shipment, docId: string) {
  const d = st.docs[docId];
  if (!d) return;
  for (const it of s.checklist) {
    if (!it.question || it.doc !== docId) continue;
    const q = s.customs.questions.find((x) => x.id === it.question);
    if (!q || q.state !== "open" || !seesDoc(st, s, q.org ?? CUSTOMS, docId)) continue;
    q.state = "answered";
    q.answer = { text: renderBi(msg("act.answerWith.1", { type: { docType: d.type } }), { st, s }), by: d.person, at: now(), doc: docId };
    if (it.state === "checked") it.reason = undefined;
    // (a document asked for and sent is no answered question: the document is in)
    tellAsker(st, s, q, renderBi(msg("notice.answerWith.1", { id: { code: `${s.id}` }, type: { docType: d.type } }), { st, s }), b("The document you asked for is in", "Запрошенный вами документ получен"));
  }
}

/** The officer who asked hears it was answered, by e-mail too: the one e-mail customs or an agency gets about a file. */
function tellAsker(st: State, s: Shipment, q: Question, body: Bi, title = b("Your question was answered", "На ваш вопрос ответили")) {
  if (q.org) notify(st, "agency", q.org, title, body, `/agency/file/?id=${s.id}#questions`, { person: q.by, mail: "answered" });
  else notify(st, "customs", CUSTOMS, title, body, `/customs/pack/?id=${s.id}#questions`, { post: s.post, person: q.by, mail: "answered" });
}

// ------------------------------------------------------------------ customs

export function viewPack(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(customsSees(st, a, s), "not_sent", "The file isn't sent to customs", "Досье не направлено в таможню");
  const last = s.customs.views[s.customs.views.length - 1];
  if (last && last.by === a.person && clock() - new Date(last.at).getTime() < 10 * 60_000) return;
  s.customs.views.push({ by: a.person, at: now() });
  audit(st, a, "customs", renderBi(msg("audit.viewPack.1", { id: { code: `${s.id}` } })), s.post);
}

/**
 * The day's reminders, from Sila's daily round (run by the server once a day, Moscow morning): whoever owes a document
 * on an open file that is overdue or due within two days hears of it, once a day per document: a supplier, forwarder
 * or agent by e-mail with its request link (the link lists them), anyone else in their workspace. The file records it.
 */
export function remindDue(st: State, _a: Actor, page?: string[], first = true) {
  // (a round in pages, server ops/round.ts: the companies are asked for their papers once, on the first; each page
  // reminds its own files only, never another loaded beside them, such as one carrying the same document number)
  if (first) kybRound(st);
  const ours = page && new Set(page);
  const files = ours ? st.shipments.filter((s) => ours.has(s.id)) : st.shipments;
  const at = clock(), soon = PERIODS.reminderWindowDays * DAY, again = PERIODS.reminderGapHours * 3_600_000;
  // an accepted draft falling due (it runs past the declaration): the importer a week and a day ahead, until it has told
  // its bank to pay it; the collecting bank on the day, to record whether it was paid (URC 522 Art. 26(c)(iii))
  for (const set of st.bankSets ?? []) {
    const s = files.find((x) => x.id === set.shipment);
    const matures = maturityOf(set);
    if (!s || s.cancelled || s.bankSettled || s.payment !== "cad" || s.collection !== "da" || set.acts?.at(-1)?.kind !== "accepted" || !matures || !set.to) continue;
    if (set.remindedAt && at - Date.parse(set.remindedAt) < again) continue;
    const left = Math.round((Date.parse(homeDay(matures)) - Date.parse(homeDay(new Date(at).toISOString()))) / DAY);
    const due = collectionDueOf(st, set), href = (o: string) => `${fileHref(wsOf(st, o), s.id).replace("/shipment/?id=", "/bank-set/?id=")}&set=${set.id}`;
    if ((left === 7 || left === 1) && !set.atMaturity?.pay && st.orgs[s.importer]) {
      tellImporter(st, s, msg("notice.remindDue.1", { d: { key: due ? "yes" : "no" }, due: { money: due?.amount, currency: due?.currency }, on: { date: matures }, file: { code: s.id } }), msg("notice.remindDue.2", { to: { org: set.to } }), { own: true, href: href(s.importer), mail: "reminder" });
      set.remindedAt = now();
    } else if (left <= 0) {
      notify(st, wsOf(st, set.to), set.to, msg("notice.remindDue.3", { on: { date: matures }, file: { code: s.id } }),
        msg("notice.remindDue.4"), href(set.to), { mail: "bank_act" });
      set.remindedAt = now();
    }
  }
  // goods arrived under a declaration filed before them: the broker is reminded once to notify customs of their placement
  // (ТК ЕАЭС ст. 114 п. 3), by the day its 30 days end; a reminder, never a step: nothing waits on it
  for (const s of files) {
    const due = placementDue(s);
    if (!due || s.placementTold || !st.orgs[due.broker]) continue;
    s.placementTold = now();
    notify(st, wsOf(st, due.broker), due.broker, msg("procedure.placement.title", { file: { code: s.id } }), msg("procedure.placement", { no: { code: due.no }, last: { date: due.last } }), fileHref(wsOf(st, due.broker), s.id), { mail: "reminder" });
  }
  // ready by arrival: the importer is told once as the documents fall due before arrival, and once as the goods come in,
  // while some the declaration is made from are still missing; again for a new arrival date (readiness.ts). Each sender
  // hears of its own documents below, by their due days.
  for (const s of files) {
    const r = readyByArrival(s, at), mark = r ? `${s.eta ?? ""}|${r.state}` : "";
    if (!r || (r.state !== "due" && r.state !== "late") || s.readyTold === mark || !st.orgs[s.importer]) continue;
    s.readyTold = mark;
    const title = r.state === "late" ? msg("notice.readyDue.2", { file: { code: s.id } })
      : msg("notice.readyDue.1", { today: { key: (r.days ?? 0) <= 0 ? "yes" : "no" }, days: { text: countOf("day", Math.max(r.days ?? 0, 0), "of") }, file: { code: s.id } });
    const names = itemsNamed(s, r.missing, "short");
    tellImporter(st, s, title, msg("notice.readyDue.3", { items: { list: names.map((n, i) => (i ? { text: n, noun: true as const } : { text: n })), join: "bare" } }), { mail: "reminder" });
  }
  // a collection gone unpaid with no instruction from the seller: the seller a month and a week before the 60 days are
  // up, the bank on the day it may return the documents (URC 522 Art. 26(c)(iii))
  for (const set of st.bankSets ?? []) {
    const s = files.find((x) => x.id === set.shipment);
    const last = set.acts?.at(-1), free = returnFreeFrom(set);
    if (!s || s.cancelled || s.payment !== "cad" || !set.to || set.to !== s.bank || last?.kind !== "unpaid" || !free || unpaidInstruction(set) || ["return", "protest"].includes(s.collectionTerms?.onUnpaid ?? "")) continue;
    if (set.remindedAt && at - Date.parse(set.remindedAt) < again) continue;
    const left = homeDays(free, at), href = (o: string) => `${fileHref(wsOf(st, o), s.id).replace("/shipment/?id=", "/bank-set/?id=")}&set=${set.id}`;
    if ((left === 30 || left === 7) && st.orgs[s.exporter]) {
      notify(st, wsOf(st, s.exporter), s.exporter, msg("notice.remindDue.5", { to: { org: set.to }, file: { code: s.id } }),
        msg("notice.remindDue.6", { to: { org: set.to }, by: { date: free } }), href(s.exporter), { mail: "reminder" });
      set.remindedAt = now();
    } else if (left === 0) {
      notify(st, wsOf(st, set.to), set.to, msg("notice.remindDue.7", { file: { code: s.id } }),
        msg("notice.remindDue.8", { exporter: { org: s.exporter } }), href(set.to), { mail: "bank_act" });
      set.remindedAt = now();
    }
  }
  for (const s of files) {
    if (isClosed(s)) continue;
    const owed = new Map<string, ChecklistItem[]>();
    for (const it of s.checklist) {
      if (!isOpen(it) || !it.owner || !st.orgs[it.owner] || !it.dueAt || Date.parse(it.dueAt) - at > soon) continue;
      if (it.remindedAt && at - Date.parse(it.remindedAt) < again) continue;
      // the delivery order is issued once the goods have arrived: no reminder before
      if (it.type === "DO" && !arrivalCome(s.eta, now())) continue;
      // under a credit still to count, the supplier owes only its proforma; paid in advance, what comes before the order
      if (heldBack(st, s, it)) continue;
      owed.set(it.owner, [...(owed.get(it.owner) ?? []), it]);
    }
    for (const [org, items] of owed) {
      // the deal's and the banks' papers are the sale's: the reminder for them is kept with the banks' steps
      const sale = items.filter((i) => BANK_DOCS.includes(i.type) || i.type === "PROFORMA" || i.addedBy === "credit");
      const rest = items.filter((i) => !sale.includes(i));
      const late = items.filter((i) => !!i.dueAt && homeDay(i.dueAt) < homeDay(at)).length;
      if (byLink(st, org)) {
        // the open request carries them, so the link shows what is due
        requestOf(st, s, org, s.importer, items.map((i) => i.key)).reminded = now();
      }
      const title = late ? renderBi(msg("act.remindLate", { id: { code: `${s.id}` }, n: { n: late } })) : renderBi(msg("act.remindDue.1", { id: { code: `${s.id}` } }));
      // (by the documents' full names, the goods said once: the e-mail's own lines name the file and its goods; manual run 1,
      // round 2: R1-F2)
      const full = itemsNamed(s, items);
      notify(st, wsOf(st, org), org, title, msg("check.validity.pass", { certs: { list: full.map((n, i) => (i ? { text: n, noun: true as const } : { text: n })), join: "bare" } }), fileHref(wsOf(st, org), s.id), { mail: "reminder" });
      for (const it of items) it.remindedAt = now();
      for (const [its, audience] of [[rest, undefined], [sale, "banks"]] as const) {
        const ns = itemsNamed(s, its, "short");
        if (ns.length) addEvent(s, now(), renderBi(msg("history.remindDue.1", { org: { org }, items: { list: ns.map((n) => ({ text: n, noun: true as const })), join: "bare" } }), { st }), b("Sila", "Sila"), audience);
      }
    }
  }
  // a desk whose head's days before arrival came, on a file not shipped and its documents not all in: what it uses goes
  // to it now on a file sending automatically (on any other, the importer's release offers it)
  for (const s of files) {
    if (!isLive(s) || !s.customs.shared || isDeclared(s) || !s.autoRelease) continue;
    if (Object.values(st.orgs).some((o) => o.kind === "agency" && !o.removed && forAgency(st, s, o) && !s.customs.agencies?.includes(o.id) && agencyDue(s, o))) distribute(st, s);
  }
}

/**
 * The day's e-mail to the people who work in Sila (importers, brokers, customs, agencies, Sila): what is new and unread
 * in their workspace since the last one, in one e-mail with a link, never a document; for customs officers who asked
 * for it, the count of files arriving at their post. A file's news at customs or an agency stays on the desk (notify).
 * Nothing new, no e-mail; anyone can turn it off (Person.daily false).
 */
/** how far back the day's e-mail looks for news (core/slice.ts digests reads the same) */
export const DIGEST_DAYS = 3;
/**
 * A person's own files, for their morning e-mail (the owner, 7 November): those they worked on in Sila (noteWork), and
 * those nobody at their company has worked on yet, which are everyone's there. A company of one has all of its own.
 */
export function ownFile(st: Pick<State, "people">, s: Pick<Shipment, "workers" | "handler">, p: Pick<Person, "id" | "org">) {
  // (the one who answers for it there, policy.ts handlerOf: the owner, c106)
  const h = handlerOf(st, s, p.org);
  return !h || h === p.id;
}

/**
 * The people of a company who work a file, by their acts on it in Sila: each person's morning e-mail is about their own
 * files (ownFile). Run after a command someone takes in their seat (server/src/core/execute.ts) with the file it names
 * (or the one it opened): the person is on it under their company, when their company is one of the file's parties. What
 * an act does to other files besides (a renewed paper rechecks every file) is no one's work there. Each company sees
 * only its own people on a file (view.ts).
 */
export function noteWork(st: State, a: Actor | null, files: unknown[]) {
  const p = a ? st.people[a.person] : undefined;
  if (!a || !p || p.org !== a.org || p.left) return;
  for (const id of files) {
    const s = typeof id === "string" ? st.shipments.find((x) => x.id === id) : undefined;
    if (!s || s.workers?.[a.org]?.includes(a.person) || !partiesOf(s).includes(a.org)) continue;
    s.workers = { ...s.workers, [a.org]: [...(s.workers?.[a.org] ?? []), a.person] };
  }
}

/** The file a notice is about (fileOfNotice), where the file is at hand. */
const noticeFile = (st: Pick<State, "shipments">, n: Pick<Notice, "shipment" | "href">) => {
  const id = fileOfNotice(n);
  return id ? st.shipments.find((s) => s.id === id) : undefined;
};

/**
 * Each person's morning e-mail: first what is theirs to do today (the documents their company owes on their own files
 * that are due today or overdue, and their goods arriving today), then what is new for them since the last one (the
 * owner, 7 November: per person, about their own work). A company's news about a file goes to the people who work it.
 */
export function sendDigests(st: State, _a: Actor) {
  const at = now(), day = clock(), today = homeDay(at);
  // (each person in a fixed order, not as the people were loaded: the day's e-mails the same however the state was read)
  for (const p of Object.values(st.people).sort((x, y) => x.id.localeCompare(y.id))) {
    if (p.left || !p.email || p.daily === false || !st.orgs[p.org] || byLink(st, p.org) || (st.orgs[p.org].kind === "agency" && !agenciesOn())) continue;
    const ws = wsOf(st, p.org);
    // (a company's files are its people's own in a trading company and a brokerage; customs and the agencies work as one desk)
    const own = (s: Shipment | undefined) => !s || !(ws === "trade" || ws === "broker") || ownFile(st, s, p);
    // (the last three days' news, as the server reads it for the day's e-mail: core/slice.ts digests; older news went in
    // an earlier day's)
    const fresh = st.notices.filter((n) => n.org === p.org && n.ws === ws && !n.read && !n.mailed && !n.desk && (!p.digestAt || n.at > p.digestAt) && Date.parse(n.at) > day - DIGEST_DAYS * 86_400_000
      && (n.person ? n.person === p.id : own(noticeFile(st, n))) && (!n.post || !p.post || n.post === p.post));
    // (the same news twice, a check run again with the same finding, says it once)
    const said = new Set<string>();
    const news = fresh.map((n) => fragment(msg("check.place.same", { doc: { text: n.title }, here: { text: n.body } }))).filter((x) => !said.has(x.en) && !!said.add(x.en));
    // what is the person's to do today, first: their company's documents due today or overdue on their own files, then
    // their goods arriving today
    // (once a day: a second round the same day tells only what is new since)
    const due: Bi[] = [];
    if ((ws === "trade" || ws === "broker") && (!p.digestAt || homeDay(p.digestAt) < today)) {
      const files = st.shipments.filter((s) => !s.cancelled && !isDeclared(s) && partiesOf(s).includes(p.org) && own(s));
      const owed = files.flatMap((s) => s.checklist.filter((i) => rowSender(s, i) === p.org && isOpen(i) && !!i.dueAt && homeDay(i.dueAt) <= today && isActionable(i, s, day) && !heldBack(st, s, i)).map((i) => ({ s, i })))
        .sort((x, y) => x.i.dueAt!.localeCompare(y.i.dueAt!));
      for (const { s, i } of owed) due.push(homeDay(i.dueAt!) < today
        ? fileTitle(s, renderBi(msg("title.sendDigests.1", { dueAt: { date: i.dueAt }, label: { text: i.label } })))
        : fileTitle(s, renderBi(msg("title.sendDigests.2", { label: { text: i.label } }))));
      // what the file's checks leave the company to settle (open.ts flagsOnFile): a decision the importer's step asks too
      for (const s of files) for (const f of flagsFor(st, s, p.org)) if (!f.holds) due.push(fileTitle(s, flagTitle(f)));
      for (const s of files.filter((x) => !!x.eta && homeDay(x.eta) === today && (x.importer === p.org || x.broker === p.org)))
        due.push(renderBi(msg("act.sendDigests.2", { id: { code: `${s.id}` }, goods: { text: s.goods } })));
    }
    const lines = [...due.slice(0, 10), ...(due.length > 10 ? [fragment(msg("act.sendDigests.3", { length: { code: `${due.length - 10}` } }))] : []), ...news.slice(0, 12)];
    if (news.length > 12) lines.push(fragment(msg("act.sendDigests.4", { length: { code: `${news.length - 12}` } })));
    // the count says how many things are new, the ones counted in "and N more" too
    const count = news.length;
    if (!lines.length) continue;
    // what is due leads the subject too, where there is any
    const subject = !due.length ? renderBi(msg("act.sendDigests.5", { count: { code: `${count}` } }))
      : count ? renderBi(msg("act.sendDigests.6", { length: { code: `${due.length}` }, count: { code: `${count}` } }))
      : renderBi(msg("act.sendDigests.7", { length: { code: `${due.length}` } }));
    st.mails.unshift({ id: uid("ML"), at, to: p.org, person: p.id, email: p.email, subject, href: HOME_OF[ws], lines, kind: "digest" });
    p.digestAt = at;
  }
}
const HOME_OF: Record<Ws, string> = { trade: "/trade/", broker: "/broker/", customs: "/customs/", agency: "/agency/", admin: "/admin/" };

/** Someone's own e-mail: the day's e-mail on or off. */
export function setDigest(st: State, a: Actor, on: boolean, _what: "daily" = "daily") {
  const p = st.people[a.person];
  if (!p || p.org !== a.org) return;
  p.daily = on ? undefined : false;
}

/** Agencies only view on Sila unless they act there (env.ts): an act of theirs is refused, with where it is made. */
function viewOnly(st: State, a: Actor) {
  need(agenciesAct() || st.orgs[a.org]?.kind !== "agency", "view_only", "Your desk shows the file; the decision is made and recorded in your own system", "Ваше рабочее место показывает досье; решение принимается и фиксируется в вашей собственной системе");
}

/**
 * The head of an agency's desk sets how many days before arrival it gets a file at the latest, where the goods haven't
 * shipped and their documents aren't all in (agency.ts agencyDue); 0 goes back to the default.
 */
export function setBackstop(st: State, a: Actor, days: number) {
  viewOnly(st, a);
  need(canSetBackstop(st, a), "not_head", "Only the head of the agency's desk sets when it gets a file", "Когда органу поступает досье, устанавливает только руководитель рабочего места органа");
  const o = st.orgs[a.org];
  if (days) o.backstop = { days, at: now(), by: a.person }; else delete o.backstop;
  audit(st, a, "agency", days ? renderBi(msg("audit.setBackstop.1", { count: counted("day", days) }))
    : b("Set files to reach the desk at the default time before arrival", "Досье поступают в отдел за стандартный срок до прибытия"));
}

export function markReviewed(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(customsSees(st, a, s), "not_sent", "The file isn't sent to customs", "Досье не направлено в таможню");
  need(!s.cancelled, "cancelled", "The importer cancelled the file: there is nothing to review", "Импортер отменил досье: проверять нечего");
  if (reviewStands(s)) return;
  need(canMarkReviewed(st, a, s), "not_due", "The goods are released: there is nothing left to review", "Товары выпущены: проверять нечего");
  const at = now(), late = hasArrived(s);
  s.customs.reviewed = { by: a.person, at, ...reviewRecord(st, s, at), ...(late ? { late: true as const } : {}) };
  // (a mark for customs' own officers: no one else is told, and no step, term or status of anyone else's moves)
  addEvent(s, at, renderBi(msg(late ? "history.markReviewed.2" : "history.markReviewed.1")), { ...b("Customs", "Таможня"), org: a.org }, "customs");
  audit(st, a, "customs", renderBi(msg("audit.markReviewed.1", { id: { code: `${s.id}` } })), s.post);
}

/**
 * What customs' review covered changing after it marked the file (a new version of a document reaching it, or the
 * file's origin, terms, codes, value or parties): the mark stays, as made before the changes with what changed, and the
 * post alone hears it, the file being to review again on the desk (declared.ts reviewStale; QA WL-12, A4-03). `docs`: the
 * documents that reached customs now; the rest is read from the file itself, so every command that changes it calls this.
 */
function reviewMoved(st: State, s: Shipment, docs: string[] = []) {
  const r = s.customs.reviewed;
  if (!r) return;
  const keys = reviewStale(s, docs.some((d) => (st.docs[d]?.version ?? 1) > 1) ? ["documents"] : []);
  if (!keys.length) return;
  r.changed = { at: now(), keys: [...(r.changed?.keys ?? []), ...keys] };
  const what = reviewChangedWords(keys);
  addEvent(s, now(), renderBi(msg("history.reviewChanged", { what: { text: what, noun: true } })), b("Sila", "Sila"), "customs");
  notify(st, "customs", CUSTOMS, msg("notice.reviewChanged.1", { file: { code: s.id } }), msg("notice.reviewChanged.2", { what: { text: what, noun: true } }), `/customs/pack/?id=${s.id}`, { post: s.post });
}

/** The officer who marked the file reviewed takes the mark back the same day: the file is to review again on the desk; its history keeps both. */
export function undoReview(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(canUndoReview(s, a), "not_yours", "Only the officer who marked it reviewed takes the mark back, the same day", "Снять отметку о проверке может только поставившее ее должностное лицо таможни, в тот же день");
  delete s.customs.reviewed;
  addEvent(s, now(), b("Customs took back its review mark", "Таможня сняла свою отметку о проверке"), { ...b("Customs", "Таможня"), org: a.org }, "gov");
  audit(st, a, "customs", renderBi(msg("audit.undoReview.1", { id: { code: `${s.id}` } })), s.post);
}

/**
 * An officer's question: in words, answered in the file's conversation; about a document, an item on the checklist of
 * whoever owes it (07 §5.2). Agencies ask the same way: the question carries the agency's name.
 */
export function askQuestion(st: State, a: Actor, shipId: string, text: Bi, type?: DocType) {
  viewOnly(st, a);
  // a document asked for goes onto the checklist of whoever owes it
  if (type) return askDocuments(st, a, shipId, [{ type, text }]);
  const s = ship(st, shipId);
  need(customsSees(st, a, s) || agencySees(st, a, s), "not_visible", "The file isn't sent to you", "Досье вам не направлено");
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено"); // (customs and the agencies ask on the declaration too)
  need(text.en.trim(), "no_text", "Write the question", "Напишите вопрос");
  const agency = st.orgs[a.org]?.kind === "agency" ? st.orgs[a.org] : undefined;
  const who = agency?.short ?? b("Customs", "Таможня");
  s.customs.questions.push({ id: uid("Q"), by: a.person, ...(agency ? { org: agency.id } : {}), at: now(), text, state: "open" });
  // a question in words is answered in words, in the file's conversation with the officer
  addEvent(s, now(), renderBi(msg("history.askQuestion.1", { who: { text: who }, text: { text } })), who, "gov");
  for (const p of [s.importer, s.broker].filter((x): x is string => !!x))
    notify(st, wsOf(st, p), p, msg("notice.askQuestion.1", { who: { text: b(`${who.en}`, `${ruOf(who)}`) }, file: { code: s.id } }), text, `${fileHref(wsOf(st, p), s.id)}#questions`, { mail: "question" });
  audit(st, a, agency ? "agency" : "customs", renderBi(msg("audit.askQuestion.1", { id: { code: `${s.id}` } })), s.post);
}

/**
 * Documents asked for by customs or an agency, all at once: each becomes a question, and an item on the checklist of
 * whoever owes it (one in already is asked for again, amended or replaced; one not on the file yet by name). The
 * importer and its broker hear once with every document; each party that owes one hears once with its own. The day to
 * answer by is the asker's to give (ТК ЕАЭС ст. 325 sets customs' own);
 * without one, the request has no due date.
 */
export function askDocuments(st: State, a: Actor, shipId: string, asks: { type: DocType; text: Bi }[], answerBy?: string) {
  viewOnly(st, a);
  const s = ship(st, shipId);
  need(customsSees(st, a, s) || agencySees(st, a, s), "not_visible", "The file isn't sent to you", "Досье вам не направлено");
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено"); // (customs and the agencies ask on the declaration too)
  need(asks.length && asks.every((x) => x.text.en.trim()), "no_text", "Say what is wrong with each document", "Укажите, что не так с каждым документом");
  need(!answerBy || homeDay(answerBy) >= homeDay(now()), "bad_day", "The day to answer by is today or later", "Срок ответа — сегодня или позже");
  const agency = st.orgs[a.org]?.kind === "agency" ? st.orgs[a.org] : undefined;
  const who = agency?.short ?? b("Customs", "Таможня");
  // named in full to the parties: a supplier abroad doesn't know the initials
  const full = agency?.name ?? st.orgs[CUSTOMS]?.name ?? b("Customs", "Таможня");
  const by = agency ? agency.short : b("customs", "таможня");
  const items = asks.map(({ type, text }) => {
    const qid = uid("Q");
    s.customs.questions.push({ id: qid, by: a.person, ...(agency ? { org: agency.id } : {}), at: now(), text, type, ...(answerBy ? { answerBy } : {}), state: "open" });
    // the request is the importer's to answer, as it decides (the supplier's document, or another way: an inspection in
    // Russia): its broker's own document stays the broker's; another party's (the supplier's, or one issued in the
    // exporting country) waits with the importer to pass on
    const base = s.checklist.find((i) => i.type === type && !i.question);
    const issuer = base?.owner ?? (FROM_ABROAD.includes(type) ? s.exporter : undefined);
    const owner = issuer && onImporterSide(s, issuer) ? issuer : s.importer;
    const label = base?.doc ? againName(type)
      : renderBi(msg("act.askDocuments.1", { type: { docType: type }, by: { text: by } }), { st, s });
    const item: ChecklistItem = {
      key: `Q-${qid}`, type, label,
      owner, due: "before_release", ...(answerBy ? { dueAt: answerBy } : {}), state: "to_submit", addedBy: "customs", reason: text, question: qid,
      ...(issuer && !onImporterSide(s, issuer) ? { from: issuer } : {}) };
    s.checklist.push(item);
    addEvent(s, now(), renderBi(msg("history.askDocuments.1", { who: { text: who }, owner: { org: owner }, label: { text: label, noun: true }, text: { text } }), { st }), who, "gov");
    return item;
  });
  // one line per document (the notice and the e-mail end each with a full stop)
  const bare = (x: string) => x.trim().replace(/[.。]+$/, "");
  // (each document by its name: its row's label adds who asked, which the notice says already; manual run E3, "the
  // Federal Customs Service asks for the sales contract, asked by customs")
  const named = (it: ChecklistItem): Bi => (s.checklist.some((i) => i.type === it.type && !i.question && !!i.doc) ? againName(it.type) : docOn(s, it.type));
  const line = (it: ChecklistItem): Bi => b(`${named(it).en}: ${bare(it.reason!.en)}`, `${named(it).ru ?? named(it).en}: ${bare(it.reason!.ru ?? it.reason!.en)}`);
  const what = (its: ChecklistItem[]): Bi => its.length === 1 ? b(`the ${lowerFirst(named(its[0]).en)}`, `«${ruOf(named(its[0]))}»`) : b(`${countOf("document", its.length).en}`, `${ruOf(countOf("document", its.length))}`);
  // (each language its own date; a Russian one ends "г.", and its sentence ends there, never "г..")
  const dueEn = answerBy ? fmtDate(answerBy, "en") : "", dueRu = answerBy ? fmtDate(answerBy, "ru") : "";
  // the importer and its broker, only: what was asked and by when; the supplier hears once the importer passes it on
  const issuers = [...new Set(items.map((i) => i.from).filter((x): x is string => !!x))].map((o) => orgName(st, o));
  for (const p of [s.importer, s.broker].filter((x, i, xs): x is string => !!x && xs.indexOf(x) === i)) {
    notify(st, wsOf(st, p), p, msg("notice.askDocuments.1", { full: { text: full }, part2: { text: what(items) } }),
      b(`${dueEn ? `Before ${dueEn}. ` : ""}${issuers.length ? `From the file, ask ${listIn(issuers.map((o) => o.en), "en", { or: true })} for ${items.length === 1 ? "it" : "them"}, or reply instead.` : `Send ${items.length === 1 ? "it" : "them"} from the file, or reply instead.`}`.trim(), `${dueRu ? `До ${dueRu}${dueRu.endsWith(".") ? "" : "."} ` : ""}${issuers.length ? `Запросите из досье у ${listIn(issuers.map((o) => o.ru ?? o.en), "ru", { or: true })} или ответьте сообщением.` : `Направьте из досье или ответьте сообщением.`}`.trim()),
      fileHref(wsOf(st, p), s.id), { mail: "question", lines: items.map(line) });
  }
  audit(st, a, agency ? "agency" : "customs", renderBi(msg("audit.askDocuments.1", { items: { list: items.map((i) => ({ text: i.label, noun: true as const })) }, id: { code: `${s.id}` } })), s.post);
}

/**
 * The importer's side passes on what customs or an agency asked for to whoever issues it (the supplier abroad): one
 * message to each, with what was asked, by whom and why, and its request link where it works from one.
 */
export function passOn(st: State, a: Actor, shipId: string, keys: string[]) {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file was cancelled", "Досье отменено"); // (customs and the agencies ask on the declaration too)
  const items = keys.map((k) => s.checklist.find((i) => i.key === k));
  need(items.length && items.every((i) => i && canPassOn(s, a, i)), "not_passable", "Only a request still with you is passed on, by the importer or its broker", "Передать дальше можно только запрос, который еще у вас, — импортеру или его таможенному представителю");
  const bare = (x: string) => x.trim().replace(/[.。]+$/, "");
  for (const to of [...new Set(items.map((i) => i!.from!))]) {
    const theirs = items.filter((i): i is ChecklistItem => i?.from === to);
    for (const it of theirs) { it.owner = to; delete it.from; }
    askOwner(st, s, to, theirs.map((i) => i.key), a.org);
    // who asked, in full: a supplier abroad doesn't know the initials
    const askers = [...new Set(theirs.map((i) => s.customs.questions.find((q) => q.id === i.question)?.org ?? CUSTOMS))]
      .map((x) => (x === CUSTOMS ? st.orgs[CUSTOMS]?.name ?? b("Customs", "Таможня") : st.orgs[x]?.name ?? b("")));
    const what = theirs.length === 1 ? b(`the ${lowerFirst(theirs[0].label.en)}`, `«${ruOf(theirs[0].label)}»`) : b(`${countOf("document", theirs.length).en}`, `${ruOf(countOf("document", theirs.length))}`);
    const due = theirs.map((i) => i.dueAt).filter((x): x is string => !!x).sort()[0];
    notify(st, wsOf(st, to), to, msg("notice.passOn.1", { importer: { org: s.importer }, what: { text: what } }),
      msg("notice.passOn.2", { part2: { text: b(`${askers.map((x) => x.en).join(" and the ")}`, `${askers.map((x) => x.ru ?? x.en).join(" и ")}`) }, part3: { text: fragment(msg("act.passOn.1", { due: { date: due } })) } }),
      fileHref(wsOf(st, to), s.id), { mail: "question", lines: theirs.map((i) => b(`${i.label.en}: ${bare(i.reason?.en ?? "")}`, `${i.label.ru ?? i.label.en}: ${bare(i.reason?.ru ?? i.reason?.en ?? "")}`)) });
    addEvent(s, now(), renderBi(msg("history.passOn.1", { actor: { org: a.org, role: true }, to: { org: to }, theirs: { list: theirs.map((i) => ({ text: i.label, noun: true as const })) } }), { st, s }), nameOf(st, a));
  }
}

/**
 * The importer's side asks for a document no rule requires that helps the goods through (goodToAdd): it goes on the
 * file, and to whoever issues it, with what it gets the importer.
 */
export function askOptional(st: State, a: Actor, shipId: string, ruleId: string) {
  const s = ship(st, shipId);
  stillOpen(s);
  need(onImporterSide(s, a.org), "not_importer_side", "Only the importer or its broker asks for it", "Запрашивает только импортер или его таможенный представитель");
  const r = goodToAdd(st, s).find((x) => x.id === ruleId);
  need(r, "not_optional", "That document isn't one to add to this file", "Этот документ нельзя добавить в это досье");
  s.asked = [...(s.asked ?? []), r.id];
  const it = itemFor(r, s, tariffLines(s.lines, s.unlisted));
  // (asked now: not due before, though the file's other documents may be late)
  owedFrom(it, now());
  s.checklist.push(it);
  // (with several suppliers, each whose goods call for it sends its own, for its own goods: a the technical regulations technical inspection
  // report is issued for one shipment invoice, after an inspection at the exporter's; goodsSender)
  const each = [it, ...goodsSender(st, s, [it]).filter((x) => x !== it)];
  for (const x of each) owedFrom(x, now());
  // (its own document, the importer's insurance certificate: it adds it)
  for (const x of each) addEvent(s, now(), sendsAsOwner(st, s, a.org, x.owner) ? renderBi(msg("history.askOptional.1", { actor: { org: a.org, role: true }, label: { text: x.label, noun: true } }), { st, s })
    : renderBi(msg("history.askDocument.asked", { by: { org: a.org, role: true }, them: { org: x.owner }, label: { text: x.label, noun: true } }), { st, s }), nameOf(st, a));
  // (what the seller makes for the shipment waits, like its other documents, for the deal, the credit or the payment
  // in advance: it is asked with them then)
  for (const x of each) {
    if (onImporterSide(s, x.owner) || heldBack(st, s, x)) continue;
    askOwner(st, s, x.owner, [x.key], a.org);
    notify(st, wsOf(st, x.owner), x.owner, msg("notice.askOptional.1", { importer: { org: s.importer }, label: { text: x.label, noun: true } }),
      msg("notice.applyRules.2", { note: { text: ruleNote(r, s, st) } }), fileHref(wsOf(st, x.owner), s.id), { mail: "documents_asked", asks: [x.key] });
  }
}

/**
 * A company on the file asks another on it for a document beyond what the rules ask (the owner's decision, 29 October:
 * any company, at any stage while the file is live): one of the documents Sila knows, or one it names. It joins the
 * checklist as asked by them, and the party's request with it; it never holds up the declaration, Sila's checks read it
 * where they know its kind, and whoever asked sees what is sent for it (view.ts seesDoc).
 */
export function askDocument(st: State, a: Actor, shipId: string, type: DocType, to: string | NewParty, name = "") {
  const s = ship(st, shipId);
  stillOpen(s);
  need(canAskDocument(st, s, a), "not_on_file", "Only a company on the file asks for a document", "Документ запрашивает только компания — участник досье");
  // a company that holds a document for the shipment and isn't on the file yet (an inspection company, an insurer, the
  // airline's cargo agent before it is named): asked by its name and e-mail, it is on the file through what it is asked
  // and sees only what it sends and what is sent to it (the owner, 31 October: any party related to the shipment)
  const email = typeof to === "string" ? "" : to.email.trim().toLowerCase();
  need(typeof to === "string" || (!!to.name.trim() && /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(email)), "no_company", "Name the company and give its e-mail");
  const named = name.trim().slice(0, 80);
  // (as "Request a document" offers it, policy.ts askRefusal; a company named by its e-mail joins the file by it, one on
  // the file already by that e-mail asked as itself, and nothing is recorded of a company new to Sila before the checks)
  const onFile = typeof to === "string" ? to : fileParties(s).find((o) => st.orgs[o]?.email.trim().toLowerCase() === email);
  const no = askRefusal(st, s, a, type, onFile, named, typeof to !== "string");
  need(!no, no?.code ?? "", no?.en ?? "");
  const from = onFile ?? inviteOrg(st, a, (to as NewParty).name.trim().slice(0, 200), (to as NewParty).country, email, null);
  // (the name as typed, its first letter a capital: "Inspection report", whoever typed "inspection report")
  const label = named ? b(upperFirst(named)) : { ...docOn(s, type) };
  const it: ChecklistItem = { key: `A-${uid("K")}`, type, label, owner: from, due: "before_arrival", state: "to_submit", addedBy: "asked", asker: a.org, askedAt: now() };
  s.checklist.push(it);
  const them = orgName(st, from);
  addEvent(s, now(), renderBi(msg("history.askDocument.asked", { by: { org: a.org, role: true }, them: { org: from }, label: { text: label, noun: true } }), { st, s }), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.askDocument.1", { them: { text: them }, label: { text: label, noun: true }, id: { code: `${s.id}` } })));
  // (what the seller makes for the shipment waits, like its other documents, for the deal, the credit or the payment in
  // advance: it is asked with them then)
  if (heldBack(st, s, it)) return;
  askOwner(st, s, from, [it.key], a.org);
  // (the document by the name its asker gave it, and nothing else: the file and its goods are the e-mail's own box,
  // each party's own goods as it sees them; manual run 1 of round 2, D895)
  notify(st, wsOf(st, from), from, msg("notice.askDocument.1", { by: { org: a.org, role: true }, file: { code: s.id } }),
    label, fileHref(wsOf(st, from), s.id), { mail: "documents_asked", asks: [it.key] });
}

/**
 * Whoever asked for a document opens what was sent for it. Until it does, its step leads with what came in for it; once
 * it has, the step moves on (the owner, 1 November: nothing on the screen said it had come). A read, recorded quietly.
 */
export function openAsked(st: State, a: Actor, shipId: string, key: string) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  if (it?.opened && it.asker === a.org) return;
  need(canOpenAsked(st, s, a, key), "not_yours", "Only who asked for it opens what was sent for it", "Направленное по запросу открывает только запросивший");
  it!.opened = { by: a.person, at: now() };
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.openAsked.1", { label: { text: it!.label, noun: true }, id: { code: `${s.id}` } })));
}

/**
 * A document a party asked for, shared with other companies on the file (the owner, 31 October): by its sender, as it
 * sends it or after, or by its asker once it is in (policy.ts shareTargets). They see it as the two of them do, and each
 * hears of it once it is in; nobody is sent it otherwise.
 */
export function shareAsk(st: State, a: Actor, shipId: string, key: string, to: string[]) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it && isAsk(it), "not_found", "No such document asked on this file", "Такой документ в этом досье не запрашивался");
  need(!s.cancelled, "cancelled", "The file is cancelled", "Досье отменено");
  need(canShareAsk(it, a), "not_yours", "Only who sends it, or who asked for it once it is in, shares it", "Поделиться документом может только отправитель или, после поступления, запросивший");
  const targets = shareTargets(st, s, a, it), chosen = [...new Set(to)];
  need(chosen.length > 0 && chosen.every((o) => targets.includes(o)), "not_on_file", "Share it with a company on the file", "Поделитесь им с компанией — участником досье");
  it.sharedWith = [...(it.sharedWith ?? []), ...chosen];
  const names = joinBi(chosen.map((o) => orgName(st, o)));
  addEvent(s, now(), renderBi(msg("history.shareAsk.1", { actor: { org: a.org, role: true }, label: { text: it.label, noun: true }, names: { text: names } }), { st, s }), nameOf(st, a));
  if (it.doc) tellShared(st, s, a.org, it, chosen);
}
/**
 * A document sent on to other companies on the file (the owner, 8 November: "anyone should be able to send any document
 * or request any document from anyone"): whoever sees it sends it to any company on the file that doesn't see it yet
 * (policy.ts sendTargets). They see it from then, and its later versions, and each is told; the history records who sent
 * what to whom (the banks' papers in the banks' part of it).
 */
export function sendDoc(st: State, a: Actor, shipId: string, docId: string, to: string[]) {
  const s = ship(st, shipId);
  need(!s.cancelled, "cancelled", "The file is cancelled", "Досье отменено");
  const d = st.docs[docId];
  need(d && docsOn(s).includes(docId), "not_found", "No such document on this file", "В этом досье нет такого документа");
  need(canSendDoc(st, s, a, docId), "not_yours", "Send a document you see on this file", "Направьте документ, который вы видите в этом досье");
  // (the choice offers those that don't see it yet, as the sender's view tells; one that saw it already is sent it all the same)
  const targets = sendRecipients(st, s, a, docId), chosen = [...new Set(to)];
  need(chosen.length > 0 && chosen.every((o) => targets.includes(o)), "not_on_file", "Send it to another company on the file", "Направьте его другой компании — участнику досье");
  const key = s.checklist.find((i) => i.doc === docId)?.key, t = now();
  for (const o of chosen) (s.sent ??= []).push({ doc: docId, ...(key ? { key } : {}), to: o, org: a.org, by: a.person, at: t });
  const what = docAs(s, d), no = d.number?.trim() ? ` ${d.number.trim()}` : "", names = joinBi(chosen.map((o) => orgName(st, o)));
  addEvent(s, t, renderBi(msg("history.sendDoc.1", { from: { org: a.org, role: true }, what: { text: what, noun: true }, no: { code: no }, names: { text: names } }), { st, s }), nameOf(st, a), BANK_PAPERS.includes(d.type) ? "banks" : undefined);
  for (const o of chosen.filter((x) => !!st.orgs[x]))
    notify(st, wsOf(st, o), o, msg("notice.sendDoc.1", { from: { org: a.org, role: true }, what: { text: what, noun: true }, no: { code: `${no}` }, file: { code: s.id } }),
      fileLine(s), fileHref(wsOf(st, o), s.id), { mail: "received" });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.sendDoc.1", { what: { text: what, noun: true }, no: { code: `${no}` }, id: { code: `${s.id}` }, names: { text: names } })));
}
/** Each company a document asked for was shared with hears it is in, from whoever shared it or sent it. */
function tellShared(st: State, s: Shipment, byOrg: string, it: ChecklistItem, to: string[]) {
  for (const o of to.filter((x) => !!st.orgs[x]))
    notify(st, wsOf(st, o), o, msg("notice.tellShared.1", { by: { org: byOrg, role: true }, label: { text: it.label, noun: true }, file: { code: s.id } }),
      fileLine(s), fileHref(wsOf(st, o), s.id), { mail: "received" });
}

/** Whoever asked for a document beyond the law's withdraws the ask while nothing was sent for it. */
export function withdrawAsk(st: State, a: Actor, shipId: string, key: string) {
  const s = ship(st, shipId);
  const it = s.checklist.find((i) => i.key === key);
  need(it && canWithdrawAsk(it, a), "not_yours", "Only who asked for it withdraws it, while it isn't sent", "Отозвать запрос может только запросивший, пока документ не направлен");
  s.checklist = s.checklist.filter((i) => i !== it);
  for (const r of st.requests) if (r.shipment === s.id && r.keys.includes(key)) { r.keys = r.keys.filter((k) => k !== key); if (!r.keys.length && r.state === "open" && r.to !== s.importer) r.state = "done"; }
  addEvent(s, now(), renderBi(msg("history.withdrawAsk.1", { actor: { org: a.org, role: true }, label: { text: it.label, noun: true } }), { st, s }), nameOf(st, a));
  // the invoice's own reason may still call for it (ТК ЕАЭС ст. 108: a certificate of origin where the
  // invoice doesn't give each line's origin, a packing list where it doesn't give each line's packages and weights):
  // asked again for that reason, its sender told why, in place of hearing it is no longer asked
  const again = it.type === "COO" || it.type === "PL" ? applyInvoice(st, s).added.some((x) => x.type === it.type && x.owner === it.owner) : false;
  if (!again) notify(st, wsOf(st, it.owner), it.owner, msg("notice.withdrawAsk.1", { file: { code: s.id } }), msg("notice.withdrawAsk.2", { org: { org: a.org, role: true }, label: { text: it.label, noun: true } }), fileHref(wsOf(st, it.owner), s.id), { mail: "update" });
}

// ------------------------------------------------------------------ agencies

/** What an agency does on a file concerns the importer's side and its broker (not the supplier abroad): tellDeclarant. */
const tellAgencyNews = (st: State, s: Shipment, title: Bi, body: Bi, mail?: Exclude<MailKind, "documents_asked">) => tellDeclarant(st, s, "", title, body, mail);

const sideOf = (s: Shipment, org: string) => {
  s.agencies = s.agencies ?? {};
  return (s.agencies[org] = s.agencies[org] ?? { views: [] });
};

/** An agency officer opens a file: kept on the file, as customs' views are. */
export function viewAgencyFile(st: State, a: Actor, shipId: string) {
  const s = ship(st, shipId);
  need(agencySees(st, a, s), "not_visible", "The file isn't sent to your agency, or its goods aren't yours to release", "Досье не направлено вашему органу, или его товары не входят в вашу компетенцию");
  const side = sideOf(s, a.org);
  const last = side.views[side.views.length - 1];
  if (last && last.by === a.person && clock() - new Date(last.at).getTime() < 10 * 60_000) return;
  side.views.push({ by: a.person, at: now() });
  audit(st, a, "agency", renderBi(msg("audit.viewAgencyFile.1", { id: { code: `${s.id}` } })));
}

/** The agency checked the documents before arrival. Not a release: that is given in the agency's own system. */
export function markAgencyChecked(st: State, a: Actor, shipId: string) {
  viewOnly(st, a);
  const s = ship(st, shipId), o = st.orgs[a.org];
  need(o?.kind === "agency" && agencySees(st, a, s), "not_visible", "The file isn't sent to your agency, or its goods aren't yours to release", "Досье не направлено вашему органу, или его товары не входят в вашу компетенцию");
  const decided = s.agencies?.[a.org]?.outcome;
  need(!decided || !finalFor(o, decided.kind), "already_decided", "The outcome on the goods is recorded: there is nothing left to check or plan", "Решение по товарам записано: проверять и планировать больше нечего");
  sideOf(s, a.org).checked = { by: a.person, at: now() };
  addEvent(s, now(), renderBi(msg("history.markAgencyChecked.1", { short: { text: o.short } })), o.short, "gov");
  tellAgencyNews(st, s, fileTitle(s, renderBi(msg("title.markAgencyChecked.1", { o: { text: o.short } }))), b("Checked before arrival.", "Проверено до прибытия."));
  audit(st, a, "agency", renderBi(msg("audit.markAgencyChecked.1", { id: { code: `${s.id}` } })));
}

/**
 * The agency's plan for the goods on arrival (a visual inspection, an inspection, or samples held for the lab), with the
 * day and place it expects: a heads-up for the importer and the broker, who see what it means for them. The appointment
 * itself is made in the agency's own system.
 */
export function planAgency(st: State, a: Actor, shipId: string, path: AgencyPath, booking?: { on: string; place: Bi }) {
  viewOnly(st, a);
  const s = ship(st, shipId), o = st.orgs[a.org];
  need(agencySees(st, a, s), "not_visible", "The file isn't sent to your agency, or its goods aren't yours to release", "Досье не направлено вашему органу, или его товары не входят в вашу компетенцию");
  need(canPlanAgency(st, a, s) && !!agencyScope(o)?.paths.includes(path), "no_plan", "Your agency's scheme has no such plan on Sila: it decides in its own system", "У вашего органа нет такого плана в Sila: решение принимается в собственной системе");
  const decided = s.agencies?.[a.org]?.outcome;
  need(!decided || !finalFor(o, decided.kind), "already_decided", "The outcome on the goods is recorded: there is nothing left to check or plan", "Решение по товарам записано: проверять и планировать больше нечего");
  const side = sideOf(s, a.org);
  const again = !!side.plan;
  side.plan = { path, by: a.person, at: now() };
  side.booked = booking ? { on: booking.on, kind: bookingKind(path), place: booking.place, by: a.person, at: now() } : undefined;
  const what = fragment(msg("act.planAgency.1", { o: { text: o.short }, path: { text: pathName(o, path) }, on: { date: booking?.on }, place: { text: booking ? booking.place : { en: "", ru: "" } }, booking: { key: booking ? "yes" : "no" } }));
  addEvent(s, now(), again ? renderBi(msg("history.planAgency.1", { what: { text: what } })) : what, o.short, "gov");
  tellAgencyNews(st, s, fileTitle(s, renderBi(msg("title.planCheck.1", { org: { org: a.org }, again: { key: again ? "yes" : "no" } }), { st })), what, "update");
  audit(st, a, "agency", what);
}

/**
 * The outcome on the goods, decided in the agency's own system (release, a temporary release under undertaking pending
 * the results, re-test, re-export or destruction) and recorded
 * here with its reference. A refusal goes on the supplier's record: its next food consignments are high risk for a year.
 */
export function recordOutcome(st: State, a: Actor, shipId: string, kind: Outcome, ref: string, note = "") {
  viewOnly(st, a);
  const s = ship(st, shipId), o = st.orgs[a.org];
  need(agencySees(st, a, s), "not_visible", "The file isn't sent to your agency, or its goods aren't yours to release", "Досье не направлено вашему органу, или его товары не входят в вашу компетенцию");
  need(outcomesOf(o).includes(kind), "not_an_outcome", "That isn't an outcome your agency decides", "Такое решение принимает не ваш орган");
  const open = needNone(outcomeBlockers(st, s, a.org, ref));
  const wasFree = endingOf(st, s).find((x) => x.id === "free")?.state === "done";
  const side = sideOf(s, a.org);
  side.outcome = { kind, ref: ref.trim(), by: a.person, at: now(), note: note || undefined };
  // a release is the agency's approval on the file (its food release, its conformity clearance), with its reference
  if (kind === "released") for (const it of s.checklist) {
    if (RELEASED_BY[it.type] !== bodyOf(st.orgs[a.org]) || !isOpen(it)) continue;
    const id = uid("DOC"), t = now();
    st.docs[id] = { id, type: it.type, number: ref.trim(), shipment: s.id, issuer: a.org, submittedBy: a.org, person: a.person, at: t, version: 1, fingerprint: digest(`${id}|${it.type}|${ref.trim()}`), source: "member", date: t, issuingBody: o.name };
    it.doc = id; it.state = "checked"; endCorrection(it);
    if (!s.docs.includes(id)) s.docs.push(id);
  }
  const what = fragment(msg("act.recordOutcome.1", { o: { text: o.short }, kind: { text: outcomeName(o, kind) }, trim: { code: `${ref.trim()}` }, note: { code: note ? `${note}` : "" } }));
  addEvent(s, now(), what, o.short, "gov");
  goneAhead(st, s, a, `outcome:${a.org}`, open);
  const exp = st.orgs[s.exporter];
  if (isRefusal(kind) && exp) {
    exp.refused = [...(exp.refused ?? []).filter((r) => r.file !== s.id || r.org !== o.id), { org: o.id, at: now(), ref: ref.trim(), outcome: kind, goods: s.goods, file: s.id }];
  }
  // a refusal, a re-test or a release under undertaking changes what the importer and its broker do: told at once
  tellAgencyNews(st, s, fileTitle(s, renderBi(msg("check.place.same", { doc: { text: o.short }, here: { text: outcomeName(o, kind) } }))), what, isRefusal(kind) || !finalFor(o, kind) ? "decision" : "update");
  // customs releases the goods after the agencies: it hears of the decision at the post, without an e-mail, until its own
  // release (the permission to circulate that follows it is the importer's business, not the post's)
  if (atCustoms(s) && !s.declaration.release) notify(st, "customs", CUSTOMS, msg("notice.instructBankOnGoods.1", { seller: { text: o.short }, what: { text: outcomeName(o, kind) }, file: { code: s.id } }), what, `/customs/pack/?id=${s.id}`, { post: s.post });
  audit(st, a, "agency", what);
  tellIfFree(st, s, wasFree);
}

/**
 * A measure a body put in its own circular (the FCS's ban on poultry from countries with avian influenza, Rosselkhoznadzor's on live
 * birds from an infected region, Rospotrebnadzor's precautionary measure sampling every consignment of a product, Resolution
 * 6/2023 Art. 57–58), which Sila's reviewer records with the circular's reference and date: a measure on each code from
 * each country it names, so every open file with those goods from there shows it, with the reference, to its parties,
 * to customs and to the body. A measure comes onto Sila only from the body's circular, never from one person's say:
 * Sila records it, and lifts it when the body's circular does. Found in a change at a source, the change is reviewed
 * by it.
 */
export function publishBan(st: State, a: Actor, c: { body: string; ref: string; issued: string; url?: string; change?: string; product: Bi; hazard: Bi; hs: string[]; countries: string[]; action?: Measure["action"] }) {
  need(canReviewRegulation(st, a), "not_sila", "Only Sila's reviewers record a body's circulars", "Акты органов записывают только проверяющие Sila");
  need(isGov(st, c.body) && !!st.orgs[c.body], "no_body", "Name the body that issued the circular", "Укажите орган, издавший акт");
  need(c.ref.trim(), "no_reference", "Give the circular's number", "Укажите номер акта");
  need(c.product.en.trim() && c.hazard.en.trim(), "no_text", "Say what the ban covers and why, as the circular does", "Укажите, на что распространяется запрет и почему, как в акте");
  const hs = [...new Set(c.hs.map((x) => x.replace(/\D/g, "")))];
  need(hs.length && hs.every((x) => [2, 4, 6, 8, 10, 12].includes(x.length) && (!tariffReady() || linesUnder(x, 1).length > 0)), "hs_not_in_tariff", "Give the codes the circular covers, each one that the ТН ВЭД has lines under", "Укажите коды, на которые распространяется акт, — каждый с позициями в ТН ВЭД ЕАЭС");
  const countries = [...new Set(c.countries)];
  need(countries.every((x) => !!COUNTRY[x]), "no_country", "A country the circular names isn't one Sila knows", "Страна, указанная в акте, неизвестна Sila");
  const change = c.change ? st.regChanges?.find((x) => x.id === c.change) : undefined;
  need(!c.change || change?.state === "open", "already_decided", "The change is already reviewed", "Изменение уже рассмотрено");
  const since = c.issued ? new Date(c.issued).toISOString() : now();
  const made: Measure[] = hs.flatMap((code) => (countries.length ? countries : [undefined]).map((country) => ({
    id: uid("PM"), org: c.body, ref: c.ref.trim(), hs: code, product: c.product, ...(country ? { country } : {}), action: c.action ?? "ban", hazard: c.hazard, since, by: a.person,
    circular: { ...(c.url ? { url: c.url } : {}), ...(change ? { change: change.id } : {}) } })));
  st.measures = [...(st.measures ?? []), ...made];
  if (change) { change.state = "measure"; change.decided = { by: a.person, at: now(), note: `${st.orgs[c.body].short.en} ${c.ref.trim()}`, rules: [], measures: made.map((m) => m.id) }; }
  const o = st.orgs[c.body];
  // every open file whose goods it covers: on its history, to its importer and broker, and its checks run again
  for (const s of filesUnder(st, hs, countries)) {
    const hit = measuresFor(st, s).filter((m) => made.some((x) => x.id === m.id));
    if (!hit.length) continue;
    const what = { en: hit.map((m) => measureText(st, m).en).join(" "), ru: hit.map((m) => ruOf(measureText(st, m))).join(" ") };
    addEvent(s, now(), renderBi(msg("history.publishBan.1", { short: { text: o.short }, trim: { code: `${c.ref.trim()}` }, what: { text: what } })), o.short, "gov");
    const k = measureKind(hit);
    tellAgencyNews(st, s, fileTitle(s, renderBi(msg("title.publishBan.1", { k: { text: k }, o: { text: o.short }, trim: { code: `${c.ref.trim()}` } }))), what, "update");
    recheck(st, s);
  }
  const kind = c.action === "test" ? b("every consignment sampled", "отбор проб от каждой партии") : b("a ban", "запрет");
  const how = readingTaken(change?.proposal, { action: c.action ?? "ban", body: c.body, ref: c.ref.trim(), issued: homeDay(since), product: c.product, hazard: c.hazard, hs, countries });
  audit(st, a, "admin", renderBi(countries.length ? msg("audit.publishBan.from", { body: { text: o.short }, ref: { code: c.ref.trim() }, kind: { text: kind }, hs: { list: hs.map((h) => ({ code: h })), join: "bare" }, countries: { list: countries.map((x) => ({ code: x })) }, how: { text: how } }) : msg("audit.publishBan.1", { body: { text: o.short }, ref: { code: c.ref.trim() }, kind: { text: kind }, hs: { list: hs.map((h) => ({ code: h })), join: "bare" }, how: { text: how } })));
  return made.map((m) => m.id);
}

/** What a circular's measures are, by the trade's name: a ban on the goods' import, or (sampling every consignment) a
 * precautionary measure (ТР ТС 021/2011). */
const measureKind = (ms: Pick<Measure, "action">[]): Bi => ms.some((m) => m.action === "ban") ? b("Import ban", "Запрет ввоза") : b("Precautionary measure", "Мера предосторожности");

/**
 * The body lifted its measure by another circular: Sila's reviewer records that circular's number and date (as Sila read
 * it in a change at a source, or corrected), the measures it lifts stop applying, and every open file they were on is
 * checked again, its importer and broker told.
 */
export function liftBan(st: State, a: Actor, c: { body: string; lifts: string[]; ref: string; issued: string; url?: string; change?: string }) {
  need(canReviewRegulation(st, a), "not_sila", "Only Sila's reviewers record a body's circulars", "Акты органов записывают только проверяющие Sila");
  const ref = c.ref.trim();
  need(ref, "no_reference", "Give the number of the circular that lifts it", "Укажите номер акта, которым мера отменена");
  const ms = (st.measures ?? []).filter((m) => m.circular && m.org === c.body && c.lifts.includes(m.ref) && !m.lifted);
  need(ms.length, "no_measure", "No measure of that circular is in force", "Мер по этому акту не действует");
  const change = c.change ? st.regChanges?.find((x) => x.id === c.change) : undefined;
  need(!c.change || change?.state === "open", "already_decided", "The change is already reviewed", "Изменение уже рассмотрено");
  const issued = c.issued ? new Date(c.issued).toISOString() : now();
  // (the open files: as for the ban, a declared or cancelled file is past it, and the server loads only the open ones)
  const files = st.shipments.filter((s) => !s.cancelled && !isDeclared(s) && measuresFor(st, s).some((m) => ms.includes(m)));
  for (const m of ms) m.lifted = { by: a.person, at: now(), circular: { ref, issued, ...(c.url ? { url: c.url } : {}), ...(change ? { change: change.id } : {}) } };
  const o = st.orgs[c.body], short = o?.short ?? b(c.body), lifted = [...new Set(ms.map((m) => m.ref))];
  if (change) { change.state = "measure"; change.decided = { by: a.person, at: now(), note: `${short.en} ${ref}: lifts ${listIn(lifted, "en", { and: false })}`, rules: [], measures: ms.map((m) => m.id) }; }
  // every open file it was on: on its history, to its importer and broker, and its checks run again
  const what = b(`${short.en} ${ref} lifts ${listIn(lifted, "en", { and: false })}: the measure no longer applies to these goods.`, `${ruOf(short)} ${ref} отменяет ${listIn(lifted, "ru", { and: false })}: мера больше не применяется к этим товарам.`);
  for (const s of files) {
    if (!isClosed(s)) { addEvent(s, now(), what, short, "gov"); tellAgencyNews(st, s, fileTitle(s, renderBi(msg("title.liftBan.1", { ms: { text: measureKind(ms) }, v: { text: short }, ref: { code: `${ref}` } }))), what, "update"); }
    recheck(st, s);
  }
  const how = readingTaken(change?.proposal, { action: "lift", body: c.body, ref, issued: homeDay(issued), lifts: lifted });
  audit(st, a, "admin", renderBi(msg("audit.liftBan.1", { body: { text: short }, ref: { code: ref }, lifted: { list: lifted.map((h) => ({ code: h })), join: "bare" }, how: { text: how } })));
}

/** Whether the reviewer recorded what Sila read in a circular as it read it, or corrected it: said in the audit. */
function readingTaken(read: CircularReading | undefined, got: Omit<CircularReading, "hs" | "countries" | "missing"> & Partial<Pick<CircularReading, "hs" | "countries">>): Bi {
  if (!read) return b("");
  const same = (x?: string[], y?: string[]) => [...(x ?? [])].sort().join() === [...(y ?? [])].sort().join();
  const as = read.action === got.action && read.body === got.body && read.ref === got.ref && read.issued === got.issued
    && (got.action === "lift" ? same(read.lifts, got.lifts) : read.product?.en === got.product?.en && read.hazard?.en === got.hazard?.en && same(read.hs, got.hs) && same(read.countries, got.countries));
  return as ? b(", as Sila read it", ", как считала Sila") : b(", correcting what Sila read", ", с исправлением считанного Sila");
}

// ------------------------------------------------------------------ verification of foreign companies

/**
 * A reviewer at Sila decides what monitoring found. Cleared: the check it held is made again and stands. Confirmed: a
 * flag on the company, with the list, the entry and the day, and every file it is on shows it. Never a block: the
 * banks and others the law names freeze property (115-ФЗ ст. 5, 7), not Sila; its buyers and brokers decide what to do on
 * a file, and only Sila's admin suspends a company, by a separate act (suspendOrg).
 */
export function decideAlert(st: State, a: Actor, org: string, alert: string, clear: boolean, note: string) {
  need(isSila(st, a), "not_sila", "Only Sila's staff decide what monitoring found", "Решения по результатам мониторинга принимают только сотрудники Sila");
  const o = st.orgs[org];
  const al = [...(o?.kyb?.alerts ?? []), ...(o?.alerts ?? [])].find((x) => x.id === alert);
  need(o && al, "no_alert", "There is no such alert", "Такого оповещения нет");
  need(al.state === "open", "already_decided", "The alert is already decided", "По оповещению уже принято решение");
  need(clear || note.trim(), "no_reason", "Say why the match is confirmed", "Укажите, почему совпадение подтверждено");
  al.state = clear ? "cleared" : "confirmed";
  al.decided = { by: a.person, at: now(), note };
  // the same company, on a list: on its record and in its risk, suspending nothing; its buyers and brokers hear it on
  // each file, with the entry and the day, as the flag it is
  if (!clear) {
    const on = listsOf(al), refs = (al.matches ?? []).map((m) => ({ code: m.ref }));
    for (const s of st.shipments) if (partiesOf(s).includes(org)) {
      recheck(st, s);
      tellParties(st, s, org, msg("notice.decideAlert.1", { short: { text: o.short }, on: { text: on }, file: { code: s.id } }),
        msg("notice.decideAlert.3", { refs: { list: refs, join: "bare" }, day: { date: now() } }), "update");
    }
    audit(st, a, "admin", renderBi(msg("audit.decideAlert.1", { short: { text: o.short }, on: { text: on }, note: { code: `${note}` } })));
    return;
  }
  for (const s of st.shipments) if (partiesOf(s).includes(org)) recheck(st, s);
  audit(st, a, "admin", renderBi(msg("audit.decideAlert.2", { short: { text: o.short }, text: { text: al.text } })));
}

/**
 * An account a verified supplier added, by the same fixed rules as the one it was verified with: its own digits, a
 * bank Sila knows by its code, and its bank's letter read for the number and the company's name. Not someone else's
 * file. What the rules can't settle says what to give instead.
 */
function accountsByRules(st: State, o: Org, read: (LetterRead & { id: string })[]) {
  const papers = o.dd?.checks.find((x) => x.key === "papers");
  for (const acc of o.kyb?.accounts ?? []) {
    if (acc.check.state === "ok") continue;
    const ask = (source: Bi, severity: "high" | "medium") => { acc.check = { state: "missing", at: now(), source, severity }; };
    const at = accountOf(acc.iban, acc.bank);
    if (accountProblem(acc.iban, o.country) || at.problem || !at.country) { ask(at.problem ?? b("Not a valid account number", "Недействительный номер счета"), "high"); continue; }
    const letter = read.find((x) => x.id === acc.id);
    if (!letter) continue;
    if (papers?.items?.some((i) => i.paper === "BANKREF" && i.doc === acc.letter && (i.finding === "made" || i.finding === "copied"))) { ask(b("The bank's letter is a file Sila made, or another company's", "Письмо банка — файл, созданный Sila, или файл другой компании"), "high"); continue; }
    if (!letter.read) { ask(b("Sila couldn't read the bank's letter (a scan or a photo): give the PDF the bank issued", "Sila не смогла прочитать письмо банка (скан или фото): представьте PDF, выданный банком"), "medium"); continue; }
    if (!letter.account) { ask(b("This account isn't on the bank's letter", "Этого счета нет в письме банка"), "high"); continue; }
    if (!letter.name) { ask(renderBi(msg("act.accountsByRules.1", { o: { text: o.name } })), "high"); continue; }
    const c = COUNTRY[at.country] ?? b(at.country);
    // (its row names the account: the check says only what Sila found)
    acc.check = { state: "ok", at: now(), ref: acc.iban, source: fragment(msg("act.accountsByRules.3", { bic: { key: at.bic ? "yes" : "no" }, bic2: { code: at.bic ? `${at.bic}` : "" }, c: { text: c } })) };
    st.audit.unshift({ at: now(), who: AUTO, what: renderBi(msg("act.accountsByRules.2", { o: { text: o.short, owns: true }, iban: { code: `${acc.iban}` } })), ws: "admin", org: OPERATOR, id: uid("AU") });
  }
}

/**
 * A verified supplier adds an account its invoices may be paid to, in its workspace (never from a request link: whoever
 * holds a link must not redirect a buyer's payments): the number as it enters it, its bank, and its bank's letter. A typo
 * is caught as it is typed; Sila then checks the letter as it checked the first account's, and the account is used once
 * it stands. The account it was verified with stays (the owner, 3 November: several accounts, one named per file).
 */
export function addAccount(st: State, a: Actor, account: string, bank: string, letterFile: DocFile) {
  const o = st.orgs[a.org];
  need(verifiedAsSupplier(st, a) && o?.kyb, "not_monitored", "Only a foreign supplier keeps the accounts its invoices are paid to on Sila", "Счета для оплаты инвойсов хранит в Sila только иностранный поставщик");
  need(!!o.kyb.since, "not_verified", "Give your account with your company's verification first", "Сначала укажите счет при проверке компании");
  const acct = plainAccount(account);
  need(acct, "no_detail", "Give the account number", "Укажите номер счета");
  const bad = accountProblem(acct, o.country) ?? accountOf(acct, bank).problem;
  need(!bad, "account_bank", bad?.en ?? "");
  need(!!letterFile, "no_letter", "Give the letter from your bank that confirms the account is in the company's name", "Приложите письмо банка, подтверждающее, что счет открыт на имя компании");
  need(plainAccount(o.kyb.given?.iban) !== acct && !(o.kyb.accounts ?? []).some((x) => plainAccount(x.iban) === acct), "already_given", "That account is already on your record", "Этот счет уже есть в ваших данных");
  const letter = bankLetter(st, a, o, acct, bank, letterFile);
  (o.kyb.accounts ??= []).push({ id: uid("AC"), iban: acct, bank: bank.trim() || undefined, letter, at: now(), by: a.person,
    check: { state: "pending", at: now(), source: b("To be checked against the bank's letter", "Подлежит сверке с письмом банка") } });
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.addAccount.1", { acct: { code: `${acct}` } })));
}

/**
 * The seller names, of the accounts Sila verified for it, the one this file's payments go to: the invoices are checked
 * against it, and a collection instruction pays the proceeds to it. From its link too: it chooses among verified
 * accounts only.
 */
export function pickAccount(st: State, a: Actor, shipId: string, account: string) {
  const s = ship(st, shipId);
  need(actsAsSeller(st, s, a), "not_seller", "Only the seller names the account its payments go to", "Счет для платежей указывает только продавец");
  const acct = plainAccount(account);
  need(verifiedAccounts(st.orgs[a.org]).some((x) => plainAccount(x.iban) === acct), "not_verified_account", "Name one of the accounts Sila verified for you", "Укажите один из счетов, проверенных Sila");
  if (s.sellerAccount === acct) return;
  s.sellerAccount = acct;
  addEvent(s, now(), renderBi(msg("history.pickAccount.1", { org: { org: a.org }, acct: { code: `${acct}` } }), { st }), nameOf(st, a));
  audit(st, a, wsOf(st, a.org), renderBi(msg("audit.pickAccount.1", { acct: { code: `${acct}` }, id: { code: `${s.id}` } })));
}

/**
 * A verified supplier's details changed from a request link (its registration, who signs for it, the account its
 * invoices are paid to). Sila judges nothing: the changed details are checked again like any others, and its buyers
 * with open files hear what changed, as does the company at its own address, so a change it didn't make doesn't go
 * unseen.
 */
function toldOfKybChange(st: State, o: Org) {
  const c = o.kyb?.changed;
  if (!c || c.told) return;
  c.told = true;
  const what = c.what;
  const list = (l: "en" | "ru") => listIn(what.map((k) => (l === "en" ? KYB_NAME[k].en.toLowerCase() : lowerFirstRu(ruOf(KYB_NAME[k])))), l, { and: false });
  const from = c.from === "link" ? b("from its request link", "по ее ссылке на запрос") : b("in its workspace", "в ее рабочем пространстве");
  const on = b(fmtDate(c.at, "en"), fmtDate(c.at, "ru"));
  const files = st.shipments.filter((s) => s.exporter === o.id && !s.cancelled && !isDeclared(s));
  for (const imp of new Set(files.map((s) => s.importer))) {
    const mine = files.filter((s) => s.importer === imp);
    notify(st, "trade", imp, msg("notice.toldOfKybChange.1", { short: { text: o.short }, what: { list: what.map((k) => ({ text: KYB_NAME[k], noun: true as const })), join: "bare" } }),
      msg("notice.toldOfKybChange.2", { from: { text: from }, on: { text: on } }),
      mine.length === 1 ? `/trade/shipment/?id=${mine[0].id}` : "/trade/partners/", { mail: "verification" });
  }
  // the company's own address hears of it too
  if (o.email) st.mails.unshift({ id: uid("ML"), at: now(), to: o.id, email: o.email, subject: b(`Your company's ${list("en")} changed on Sila`, `В Sila изменились данные вашей компании: ${list("ru")}`),
    body: renderBi(msg("act.toldOfKybChange.1", { from: { text: from }, on: { text: on }, cONTACT: { code: `${CONTACT}` } })), kind: "verification" });
  st.audit.unshift({ at: now(), who: AUTO, what: b(`Told ${owns(o.short.en)} buyers that its ${list("en")} changed`, `Покупателям ${ruOf(o.short)} сообщено об изменении: ${list("ru")}`), ws: "admin", org: OPERATOR, id: uid("AU") });
}

/** The letter from a supplier's bank, kept as a document of the company's, for the bank account check to read. */
function bankLetter(st: State, a: Actor, o: Org, account: string, bank: string | undefined, file: DocFile) {
  const id = uid("DOC");
  st.docs[id] = { id, type: "BANKREF", number: account.replace(/\s+/g, "").toUpperCase(), issuer: o.id, submittedBy: o.id, person: a.person, at: now(), version: 1, fingerprint: file.sha256 ?? digest(id),
    source: byLink(st, o.id) ? "link" : "member", date: now(), ...(bank?.trim() ? { issuingBody: { en: bank.trim() } } : {}), holder: o.id, file };
  return id;
}

/** What one screening of a company or its signatory against the sanctions lists found (sent by the server). */
/** `person`: one who acts for the company on Sila; `signatory`: the person a supplier named as signing for it. */
export type Screened = { person?: string; signatory?: boolean; name: string; matches: SanctionMatch[] };
const SCREENING = b("Sanctions lists", "Санкционные списки");
/** a new verification's sanctions line until the screening has run, so the reviewer sees it hasn't (or that no list is connected to run it on) */
function NOT_SCREENED() { return { label: SCREENING, ok: null, note: notScreened(b("Not screened yet", "Еще не проверено")) }; }

/**
 * Sanctions screening found possible matches for a company or the person who signs for it, or nothing. A match is only
 * possible: Sila's reviewer compares and decides. A company waiting for its verification gets it on the evidence the
 * reviewer decides on (nothing found shows there too); any other company gets an alert, on its foreign company checks
 * when it has them, which holds its verification until a reviewer clears or confirms it.
 */
export function screened(st: State, _a: Actor | null, org: string, r: Screened) {
  const o = st.orgs[org];
  if (!o) return;
  const ms = [...r.matches].sort(closerMatch).slice(0, 20);
  const pending = st.verifications.find((v) => v.org === org && !v.person && v.state === "pending_review");
  const top = ms[0];
  const more = ms.length > 1 ? b(`, and ${ms.length - 1} more`, ` и еще ${ms.length - 1}`) : b("");
  const who = r.person ? st.people[r.person]?.name ?? b(r.name) : r.signatory ? b(r.name) : undefined;
  const text = !top ? b("No match on the lists", "Совпадений в списках нет")
    : who ? b(`${who.en}, who signs for the company, may be ${top.listed} on the ${SANCTION_LIST[top.list].en} (${top.ref})${more.en}`, `${ruOf(who)}, подписывающий от имени компании, возможно, совпадает с ${top.listed} в списке «${ruOf(SANCTION_LIST[top.list])}» (${top.ref})${ruOf(more)}`)
      : b(`Possible match with ${top.listed} on the ${SANCTION_LIST[top.list].en} (${top.ref})${more.en}`, `Возможное совпадение с ${top.listed} в списке «${ruOf(SANCTION_LIST[top.list])}» (${top.ref})${ruOf(more)}`);
  if (pending) {
    const line = pending.evidence.find((e) => e.label.en === SCREENING.en);
    if (!line) pending.evidence.push({ label: SCREENING, ok: !top, note: text, ...(top ? { matches: ms } : {}) });
    else if (top) {
      line.note = line.ok === false ? fragment(msg("bank.collectionStepsWords.2", { dishonoured: { text: line.note }, acts: { text: text } })) : text; line.ok = false;
      line.matches = [...(line.matches ?? []), ...ms].sort(closerMatch).filter((m, i, all) => all.findIndex((n) => n.list === m.list && n.ref === m.ref) === i).slice(0, 20);
    }
    else if (line.ok === null) { line.ok = true; line.note = text; }
    if (top) notify(st, "admin", OPERATOR, msg("notice.screened.1", { short: { text: o.short } }), text, "/admin/verifications/");
    return;
  }
  if (!top) return;
  const alert = { id: uid("KA"), at: now(), kind: "sanctions" as const, state: "open" as const, text, matches: ms };
  if (o.kyb) o.kyb.alerts.unshift(alert); else (o.alerts ??= []).unshift(alert);
  notify(st, "admin", OPERATOR, msg("notice.screened.1", { short: { text: o.short } }), text, "/admin/monitoring/");
  for (const s of st.shipments) if (partiesOf(s).includes(o.id)) recheck(st, s);
}

/**
 * What Sila read on the registry extract a supplier gave, by fixed rules on the PDF's own text (the server's
 * diligence/extract.ts): whether it carries text to read, and whether the registration number it gave, its name and the
 * person it named as signing for it are printed on it.
 */
export type ExtractRead = { read: boolean; number?: boolean; name?: boolean; signatory?: boolean };
/** What Sila read on the letter from a supplier's bank, the same way: whether the account it gave and its name are printed on it. */
export type LetterRead = { read: boolean; account?: boolean; name?: boolean };
/** What one run of Sila's due diligence checks found on a party (sent by the server, docs/adr/0021). */
export type Diligenced = { checks: Omit<DdCheck, "review">[]; extract?: ExtractRead; letter?: LetterRead;
  /** each added account's bank letter, as Sila read it (by the account's id) */
  accounts?: (LetterRead & { id: string })[] };

/**
 * Sila's due diligence ran on a party: what each check found replaces what it found before. A finding exactly like one
 * Sila's reviewer already looked at keeps the reviewer's call; anything new goes to the reviewers, once.
 */
export function diligenced(st: State, _a: Actor | null, org: string, r: Diligenced) {
  const o = st.orgs[org];
  if (!o || !ddChecked(o)) return;
  const was = new Map((o.dd?.checks ?? []).map((c) => [c.key, c]));
  const checks: DdCheck[] = r.checks.map((c) => {
    const before = was.get(c.key);
    return before?.review && findingKey(before) === findingKey(c) ? { ...c, review: before.review } : { ...c };
  });
  const fresh = checks.filter((c) => c.state === "found" && !c.review && findingKey(c) !== (was.get(c.key) ? findingKey(was.get(c.key)!) : ""));
  o.dd = { at: now(), checks };
  reopenAutoRefusals(st, o);
  kybByRules(st, o, r);
  accountsByRules(st, o, r.accounts ?? []);
  // an application waiting for its results hears they are in, with what weighs; anything new on any other party goes to
  // the reviewers' monitoring
  const applying = st.verifications.some((v) => v.org === o.id && !v.person && v.state === "pending_review" && v.ready && !v.checked);
  checksIn(st, o.id);
  if (fresh.length && !applying) {
    notify(st, "admin", OPERATOR, msg("notice.diligenced.1", { short: { text: o.short } }), msg("notice.diligenced.2", { checks: { list: fresh.map((c) => ({ text: DD_NAME[c.key], noun: true as const })), join: "bare" } }), "/admin/monitoring/");
  }
}

/**
 * Before Sila's reviewer decided every application, the checks refused some companies by themselves: each goes back to
 * the reviewer, once, as an application with the checks' results on it (a supplier's refusal lifts from its files; a
 * Russian company's registration opens again with the papers it gave).
 */
function reopenAutoRefusals(st: State, o: Org) {
  // a changed bank account, a new signer or a registry record changed, held and alerted before: Sila watches none now
  if (o.kyb) {
    for (const x of o.kyb.alerts) if (x.kind !== "sanctions" && x.state === "open") Object.assign(x, { state: "cleared", decided: { by: "", at: now(), note: "Sila no longer watches a supplier's bank account, signers or registry record" } });
    for (const key of ["registry", "signatory", "bank"] as const) if (o.kyb.checks[key]?.state === "suspended") o.kyb.checks[key] = { ...o.kyb.checks[key], state: "ok" };
  }
  if (o.kyb?.refused && !o.kyb.refused.by) {
    delete o.kyb.refused;
    carryKyb(st, o);
    if (o.kyb.given && !o.kyb.since) applicationOf(st, o);
  }
  const mine = st.verifications.filter((v) => v.org === o.id && !v.person);
  if (mine[0]?.state !== "rejected" || !mine[0].auto || mine.some((v) => v.state === "pending_review")) return;
  const v: Verification = { id: uid("KYB"), org: o.id, at: now(), state: "pending_review", evidence: [NOT_SCREENED()] };
  st.verifications.unshift(v);
  o.verified = "pending";
  for (const p of st.papers.filter((x) => x.org === o.id)) attachToVerification(st, o.id, p.type, p.doc);
}

/**
 * The checks on a foreign supplier that fixed rules make by themselves, from what Sila read when it gave what verifies
 * it: the registry, from the registry extract it gave when the extract's own text carries the number it gave and its name; the signatory, when the extract names the
 * person it gave; the bank account (bankByRules). What the rules can't make
 * says why, with how much it weighs for Sila's reviewer (high: it can't be right as given; medium: a look, such as a
 * scan Sila can't read), and the supplier hears what would settle it. None of it decides: Sila's reviewer decides the
 * supplier's application.
 */
function kybByRules(st: State, o: Org, r: Diligenced) {
  const k = o.kyb, g = k?.given;
  if (!k || !g) return;
  const before = Object.fromEntries(KYB_KEYS.map((key) => [key, k.checks[key].source.en]));
  const open = (key: KybKey) => k.checks[key].state === "pending" || k.checks[key].state === "missing";
  const papers = o.dd?.checks.find((c) => c.key === "papers");
  const found = (f: PaperFinding) => !!papers?.items?.some((i) => i.paper === "EXTRACT" && i.finding === f);
  const doc = g.extract ? st.docs[g.extract] : undefined, x = r.extract;
  const made: KybKey[] = [];
  const make = (key: KybKey, source: Bi, ref?: string) => { k.checks[key] = { state: "ok", at: now(), source, ...(ref ? { ref } : {}) }; made.push(key); };
  const ask = (key: KybKey, source: Bi, severity: "high" | "medium") => { if (k.checks[key].state !== "missing" || k.checks[key].source.en !== source.en) k.checks[key] = { state: "missing", at: now(), source, severity }; };
  // a file Sila made, or another company's, refuses the supplier (verdict); nothing is made from it
  const usable = !found("made") && !found("copied");
  const unread = b("Sila couldn't read the extract's text (a scan or a photo): give the PDF the registry issued", "Sila не смогла прочитать текст выписки (скан или фото): представьте PDF, выданный реестром");
  if (open("registry")) {
    if (x?.read && x.number && x.name && usable && !found("old"))
      make("registry", b(`${g.authority}, no. ${g.registryNo}: printed on the extract issued ${fmtDate(g.issued ?? doc?.date ?? g.at, "en")}, under the company's name`, `${g.authority}, № ${g.registryNo}: указан в выписке от ${fmtDate(g.issued ?? doc?.date ?? g.at, "ru")} под наименованием компании`), g.registryNo);
    else if (x && !x.read) ask("registry", unread, "medium");
    else if (x && !x.number) ask("registry", renderBi(msg("act.kybByRules.2", { registryNo: { code: `${g.registryNo}` } })), "high");
    else if (x && !x.name) ask("registry", renderBi(msg("act.kybByRules.3", { o: { text: o.name } })), "high");
    else if (x && found("old")) ask("registry", b("The extract was issued more than six months ago: give a recent one", "Выписка выдана более шести месяцев назад: представьте свежую"), "medium");
  }
  if (open("signatory") && x && usable) {
    if (x.read && x.signatory) make("signatory", fragment(msg("act.kybByRules.4", { signatory: { code: `${g.signatory}` }, title: { code: g.title ? `${g.title}` : "" } })));
    else ask("signatory", x.read ? fragment(msg("act.kybByRules.5", { signatory: { code: `${g.signatory}` } })) : unread, "medium");
  }
  made.push(...bankByRules(st, o, r.letter));
  if (made.length) kybChecked(st, o, made);
  // what the rules newly ask of the supplier, told to it once, with its link
  const asks = kybKeysOf(o).filter((key) => (k.checks[key].state === "missing" || k.checks[key].state === "suspended") && !!k.checks[key].source.en);
  if (asks.some((key) => k.checks[key].source.en !== before[key])) {
    const file = lastFileOf(st, o.id);
    notify(st, wsOf(st, o.id), o.id, msg("notice.kybByRules.1"), sentence(asks.map((key) => k.checks[key].source)),
      file && byLink(st, o.id) ? fileHref("trade", file) : "/trade/settings/", { mail: "verification" });
  }
}

/**
 * The account a supplier's invoices are paid to, by fixed rules: it passes its own check digits (or, where banks don't
 * use IBANs, comes with its bank's SWIFT code, the two naming one country), and the letter its bank gave carries the
 * account and the company's name, read from the letter's own text (and the letter is the company's own file: the
 * papers check). What doesn't says why, with its weight for Sila's reviewer. Returns the check if it made it.
 */
function bankByRules(st: State, o: Org, letter?: LetterRead): KybKey[] {
  const k = o.kyb, g = k?.given, c0 = k?.checks.bank;
  if (!k || !g?.iban || !c0 || (c0.state !== "pending" && c0.state !== "missing")) return [];
  // an account failing its own digits weighs high on the application as it is (diligence.ts givenProblems)
  if (accountProblem(g.iban, o.country)) return [];
  // what isn't so, saying why
  const ask = (source: Bi, severity: "high" | "medium") => { if (c0.source.en !== source.en || c0.severity !== severity) k.checks.bank = { ...c0, state: "missing", at: now(), source, severity }; return []; };
  const at = accountOf(g.iban, g.bank);
  if (at.problem || !at.country) return ask(at.problem ?? b(""), at.country ? "high" : "medium");
  if (!g.letter) return ask(b("Give the letter from your bank that confirms the account is in the company's name", "Представьте письмо вашего банка, подтверждающее, что счет открыт на имя компании"), "medium");
  if (!letter) return [];
  const papers = o.dd?.checks.find((x) => x.key === "papers");
  if (papers?.items?.some((i) => i.paper === "BANKREF" && (i.finding === "made" || i.finding === "copied"))) return [];
  if (!letter.read) return ask(b("Sila couldn't read the bank's letter (a scan or a photo): give the PDF the bank issued", "Sila не смогла прочитать письмо банка (скан или фото): представьте PDF, выданный банком"), "medium");
  if (!letter.account) return ask(renderBi(msg("act.bankByRules.1", { iban: { code: `${g.iban}` } })), "high");
  if (!letter.name) return ask(renderBi(msg("act.accountsByRules.1", { o: { text: o.name } })), "high");
  const c = COUNTRY[at.country] ?? b(at.country);
  const source = fragment(msg("act.bankByRules.3", { iban: { code: `${g.iban}` }, bic: { code: at.bic ? `${at.bic}` : "" }, c: { text: c } }));
  k.checks.bank = { state: "ok", at: now(), ref: g.iban, source };
  return ["bank"];
}

/** What the rules made, on the record, and the supplier's files checked again. */
function kybChecked(st: State, o: Org, made: KybKey[]) {
  const list = (l: "en" | "ru") => listIn(made.map((key) => (l === "en" ? KYB_NAME[key].en.toLowerCase() : lowerFirstRu(ruOf(KYB_NAME[key])))), l, { and: false });
  st.audit.unshift({ at: now(), who: AUTO, what: b(`Checked ${o.short.en} by the fixed rules: ${list("en")}`, `${ruOf(o.short)} проверена по фиксированным правилам: ${list("ru")}`), ws: "admin", org: OPERATOR, id: uid("AU") });
  for (const s of st.shipments) if (partiesOf(s).includes(o.id)) recheck(st, s);
}

/**
 * Sila's reviewer looks at what a due diligence check found on a party: relevant (the same person, a real concern) or
 * not, with why. The party's risk follows from what is left (diligence.ts).
 */
export function reviewFinding(st: State, a: Actor, org: string, key: DdKey, relevant: boolean, note: string) {
  need(isSila(st, a), "not_sila", "Only Sila's staff review what due diligence found", "Результаты проверки контрагентов рассматривают только сотрудники Sila");
  const c = st.orgs[org]?.dd?.checks.find((x) => x.key === key);
  need(c && c.state === "found", "no_finding", "There is nothing found to review", "Рассматривать нечего");
  need(!c.review, "already_reviewed", "This finding is already reviewed", "Этот результат уже рассмотрен");
  need(note.trim(), "no_reason", "Say why", "Укажите причину");
  c.review = { relevant, by: a.person, at: now(), note: note.trim() };
  const o = st.orgs[org];
  audit(st, a, "admin", renderBi(msg("audit.reviewFinding.1", { check: { text: DD_NAME[key] }, org: { text: o.short }, relevant: { key: relevant ? "yes" : "no" }, note: { code: note.trim() } })));
}

// ------------------------------------------------------------------ Sila's automatic checks: the verdict acted on

const AUTO = b("Sila's automatic checks", "Автоматические проверки Sila");
const sentence = (xs: Bi[]) => b(xs.map((x) => x.en).join(". "), xs.map((x) => ruOf(x)).join(". "));
/** A link party's latest file, so what Sila e-mails it carries its link. */
const lastFileOf = (st: State, org: string) => [...st.requests].reverse().find((r) => r.to === org)?.shipment;

/**
 * Sila's reviewer sent a supplier's application back: the supplier hears why on its link; to everyone else it is still
 * being verified (view.ts withoutRefusals), and its files are checked again (carryKyb).
 */
function supplierRejected(st: State, o: Org) {
  const why = o.kyb?.refused ? sentence(o.kyb.refused.reasons) : b("");
  const file = lastFileOf(st, o.id);
  notify(st, wsOf(st, o.id), o.id, msg("notice.supplierRejected.1"), msg("notice.supplierRejected.2", { why: { text: why } }),
    file && byLink(st, o.id) ? fileHref("trade", file) : "/trade/settings/", { mail: "verification" });
  carryKyb(st, o);
}

/**
 * Where a supplier stands, carried to each file it is on that Sila has loaded: each checked again. Nothing is said on the
 * files: an application sent back is between Sila and the supplier (view.ts withoutRefusals).
 */
function carryKyb(st: State, o: Org) {
  for (const s of st.shipments) if (partiesOf(s).includes(o.id)) recheck(st, s);
}

/** Sila carries a supplier's standing to every file it is on (after the supplier acted from a link on one of them). */
export function kybCarried(st: State, _a: Actor | null, org: string) {
  const o = st.orgs[org];
  if (o?.kyb) { carryKyb(st, o); toldOfKybChange(st, o); }
}

/**
 * Sila's reader read a stated document's file in the background (server reader/reader.ts measure): what it read sure off
 * it that the sender stated otherwise stays on the document (form-reading.ts readOtherwise), for customs to see as a
 * signal (signals.ts). The checks stay on what the sender stated (QA RD-02).
 */
export function fileRead(st: State, _a: Actor | null, docId: string, reads: FileReads) {
  const d = st.docs[docId];
  if (!d) return;
  const o = readOtherwise(st, d, reads);
  if (o.length) d.fileReads = o;
  else delete d.fileReads;
}

/**
 * A foreign supplier gives Sila what verifies it, on its link or in its workspace: its registry extract (a document, with
 * the number, the authority that keeps the registry and the day it was issued) and who signs for it; and, if it chooses
 * (the owner, 10 November), the bank account its invoices are paid to, with its bank's letter. That is its application:
 * Sila's checks run on it (the rules, the screening, the due diligence) and Sila's reviewer decides it with what they found.
 */
export function giveKyb(st: State, a: Actor, g: Omit<KybGiven, "at" | "extract" | "letter">, file?: DocFile, letterFile?: DocFile) {
  const o = st.orgs[a.org];
  need(verifiedAsSupplier(st, a) && o?.kyb, "not_monitored", "Sila verifies foreign suppliers this way; your company has nothing to give", "Так Sila проверяет иностранных поставщиков; вашей компании ничего предоставлять не нужно");
  need(!!file || !!o.kyb.given?.extract, "no_extract", "Upload your company's registry extract", "Загрузите выписку из реестра вашей компании");
  need(g.registryNo?.trim() && g.authority?.trim(), "no_registry", "Give the registration number and the registry that keeps it", "Укажите регистрационный номер и реестр, в котором он ведется");
  need(g.signatory?.trim(), "no_signatory", "Name the person who signs for the company", "Укажите лицо, подписывающее документы от имени компании");
  // the account is optional; one given that isn't an IBAN comes with its bank's SWIFT code (one in another country than
  // the IBAN's is a finding)
  const iban = g.iban?.trim() ? g.iban.replace(/\s+/g, "").toUpperCase() : undefined;
  const held = iban ? accountOf(g.iban!, g.bank) : undefined;
  need(!held?.problem || !!held.country, "account_bank", held?.problem?.en ?? "");
  let extract = o.kyb.given?.extract;
  if (file) {
    extract = uid("DOC");
    st.docs[extract] = { id: extract, type: "EXTRACT", number: g.registryNo!.trim(), issuer: o.id, submittedBy: o.id, person: a.person, at: now(), version: 1, fingerprint: file.sha256 ?? digest(extract), source: byLink(st, o.id) ? "link" : "member", date: g.issued || now(), issuingBody: { en: g.authority!.trim() }, holder: o.id, file };
    // (the extract given to be verified is the company's paper: one entry, never asked again on «Документы компании»;
    // R2-62, the owner, 22 December)
    const paper: State["papers"][number] = { org: o.id, type: "EXTRACT", number: g.registryNo!.trim(), issuedBy: b(g.authority!.trim(), g.authority!.trim()), doc: extract };
    const had = st.papers.findIndex((p) => p.org === o.id && p.type === "EXTRACT");
    if (had >= 0) st.papers[had] = paper; else st.papers.push(paper);
  }
  const prev = o.kyb.given;
  // what changed from what the company gave before: a check made on the earlier value says nothing of the new one
  const moved = {
    registry: !!prev && (prev.registryNo !== g.registryNo!.trim() || prev.authority !== g.authority!.trim() || !!file),
    signatory: !!prev && (prev.signatory !== g.signatory!.trim() || (prev.title ?? "") !== (g.title?.trim() ?? "")),
    bank: !!prev && (prev.iban !== iban || (prev.bank ?? "") !== ((iban && g.bank?.trim()) || "")) };
  const letter = !iban ? undefined : letterFile ? bankLetter(st, a, o, g.iban!, g.bank, letterFile) : moved.bank ? undefined : prev?.letter;
  const given: KybGiven = { at: now(), extract, ...(letter ? { letter } : {}), registryNo: g.registryNo!.trim(), authority: g.authority!.trim(), issued: g.issued || undefined, signatory: g.signatory!.trim(), title: g.title?.trim() || undefined, ...(iban ? { iban, bank: g.bank?.trim() || undefined } : {}) };
  o.kyb.given = given;
  // given again after Sila's reviewer refused it: a new application, the refusal kept on the one it decided
  const again = !!o.kyb.refused;
  delete o.kyb.refused;
  const waiting = (en: string, ru?: string): KybCheck => ({ state: "pending", at: now(), source: b(en, ru) });
  if (o.kyb.checks.registry.state !== "ok" || moved.registry) o.kyb.checks.registry = waiting(`${given.authority}, no. ${given.registryNo}: given by the company, to be checked`, `${given.authority}, № ${given.registryNo}: указано компанией, подлежит проверке`);
  if (o.kyb.checks.signatory.state !== "ok" || moved.signatory) o.kyb.checks.signatory = waiting(`${given.signatory}${given.title ? `, ${given.title}` : ""}: to be checked against the extract`, `${given.signatory}${given.title ? `, ${given.title}` : ""}: подлежит сверке с выпиской`);
  // no account given: none is checked, asked for or waited on (kybKeysOf)
  if (!iban) o.kyb.checks.bank = UNCHECKED().bank;
  else if (o.kyb.checks.bank.state !== "ok" || moved.bank) o.kyb.checks.bank = waiting(`${given.iban}${given.bank ? ` (${given.bank})` : ""}: to be checked against the bank's letter`, `${given.iban}${given.bank ? ` (${given.bank})` : ""}: подлежит сверке с письмом банка`);
  // a verified company's details changed: Sila checks them again, and the record says what changed and when. From a
  // link (whoever holds it may not be the company) its buyers and the company itself hear of it too: kybCarried tells
  // them, with every file of the company before it
  const what = (Object.keys(moved) as KybKey[]).filter((k) => moved[k]);
  if (o.kyb.since && what.length) o.kyb.changed = byLink(st, o.id) ? { at: now(), what, from: "link" } : { at: now(), what, from: "workspace", told: true };
  // what the rules make at once (the account); the registry and the signatory follow when the server has read the
  // extract (diligenced)
  const made = bankByRules(st, o);
  if (made.length) kybChecked(st, o, made);
  applicationOf(st, o);
  // (the files it is on no longer show the refusal: those loaded now, its others once Sila carries it, kybCarried)
  if (again) for (const s of st.shipments) if (partiesOf(s).includes(o.id)) recheck(st, s);
  audit(st, a, wsOf(st, a.org), b("Gave what verifies the company", "Представлены документы, подтверждающие данные компании"));
}

/** A supplier's application, from the checklist it gave: open for Sila's reviewer, Sila's checks running on it. */
function applicationOf(st: State, o: Org) {
  let v = st.verifications.find((x) => x.org === o.id && !x.person && x.state === "pending_review");
  if (!v) { v = { id: uid("KYB"), org: o.id, at: now(), state: "pending_review", evidence: [] }; st.verifications.unshift(v); }
  applicationReady(st, v);
}

/**
 * Sila asks a foreign supplier for what verifies it, once, when a file requires it (kybNeed: an eBL passing through it) and its registry isn't confirmed by a register Sila reads,
 * with no period: it shows as not verified until it gives it. Any other supplier is asked nothing.
 */
function askKyb(st: State, o: Org, mail = true) {
  if (!o.kyb || o.kyb.asked || o.kyb.given || o.kyb.checks.registry.state === "ok") return;
  const why = kybNeed(st, o.id);
  if (!why) return;
  o.kyb.asked = { at: now() };
  const file = lastFileOf(st, o.id);
  const reason = b("An electronic bill of lading passes only between verified companies", "Электронный коносамент переходит только между проверенными компаниями");
  if (mail && file) notify(st, wsOf(st, o.id), o.id, msg("notice.askKyb.1"),
    msg("notice.askKyb.2", { reason: { text: reason } }),
    fileHref("trade", file), { mail: "verification" });
}

/**
 * A foreign supplier verified while lines of it still read "to be checked" (before verifying took the reviewer's checks
 * by hand): it goes back to Sila's reviewer, once, as an application with the checks the rules made, the rest theirs to
 * check with the issuer.
 */
function verifiedUnchecked(st: State, o: Org) {
  const k = o.kyb;
  if (o.verified !== "verified" || !k || !KYB_KEYS.some((key) => k.checks[key].state === "pending")) return;
  if (st.verifications.some((v) => v.org === o.id && !v.person && v.state === "pending_review")) return;
  o.verified = "pending";
  applicationOf(st, o);
  checksIn(st, o.id);
}

/**
 * The daily round for foreign suppliers: each asked once for what verifies it, where a file requires it; one verified
 * over lines still to be checked goes back to Sila's reviewer.
 */
function kybRound(st: State) {
  for (const o of Object.values(st.orgs)) if (o.kyb) { verifiedUnchecked(st, o); askKyb(st, o); }
}

// ------------------------------------------------------------------ Sila admin

/**
 * Sila's reviewer decides an application. `activity`, verifying a foreign supplier: what its registry says it does, make
 * goods or trade them (a duty-free EAEU origin needs a producer that makes them).
 */
export function decideVerification(st: State, a: Actor, id: string, approve: boolean, note = "", activity?: "maker" | "trader") {
  need(isSila(st, a), "not_sila", "Only Sila's staff decide a verification", "Решение по проверке принимают только сотрудники Sila");
  const v = st.verifications.find((x) => x.id === id);
  need(v, "no_verification", "There is no such verification", "Такой проверки нет");
  need(v.state === "pending_review", "already_decided", "The verification is already decided", "По проверке уже принято решение");
  need(approve || note.trim(), "no_reason", "Say why: the company reads it", "Укажите причину: компания ее увидит");
  // only a complete application, each paper checked with its issuer by the reviewer (Sila can't ask the Ministry of Industry and Trade, the FCS, the
  // Chamber or a bank's regulator itself)
  need(!approve || applicationComplete(st, v), "incomplete", "The application isn't complete: not every paper is uploaded", "Заявка неполная: загружены не все документы");
  const unchecked = approve ? handChecks(st, v).filter((c) => !c.done) : [];
  need(!unchecked.length, "not_checked", `Check each paper with its issuer first: ${listIn(unchecked.map((c) => c.label.en), "en", { and: false, things: true })}`, `Сначала проверьте каждый документ у выдавшего органа: ${listIn(unchecked.map((c) => c.label.ru ?? c.label.en), "ru", { and: false, things: true })}`);
  // verified despite what weighs high: the reviewer's reason goes on the record
  const high = highOn(st, v, now());
  need(!approve || !high || note.trim(), "no_reason", "Say why you verify it with what weighs high", "Укажите, почему вы подтверждаете проверку при весомых замечаниях");
  v.state = approve ? "verified" : "rejected"; v.note = note; v.decidedAt = now(); v.decidedBy = a.person;
  if (approve) { delete v.auto; delete v.reasons; }
  // a sanctions match shown on the application is decided with it: verified with the reason given, it no longer holds
  // the company (decideAlert decides one that comes up later)
  const org = st.orgs[v.org];
  if (approve && !v.person && org) for (const al of [...(org.kyb?.alerts ?? []), ...(org.alerts ?? [])])
    if (al.state === "open" && al.kind === "sanctions") Object.assign(al, { state: "cleared", decided: { by: a.person, at: now(), note: note.trim() } });
  if (v.person) {
    const p = st.people[v.person];
    need(p, "no_person", "The person this power of attorney check is for is no longer on Sila", "Лица, для которого проводится эта проверка, больше нет в Sila");
    p.checking = undefined;
    // not confirmed: they keep working on files, without approving declarations
    if (!approve) p.licence = undefined;
    const ws = wsOf(st, v.org);
    notify(st, ws, v.org, approve ? msg("notice.decideVerification.3", { p: { text: p.name, owns: true } }) : msg("notice.decideVerification.4", { p: { text: p.name, owns: true } }), approve ? b("They can now approve declarations.", "Теперь они могут утверждать декларации.") : b(note || "See the reviewer's note", note || "См. примечание проверяющего"), "/broker/team/", { mail: "verification" });
    audit(st, a, "admin", renderBi(msg("audit.decideVerification.licence", { answer: { key: approve ? "yes" : "no" }, person: { text: p.name, owns: true }, org: { org: v.org } }), { st }));
    return;
  }
  // a foreign supplier: verified (and monitored) from now, or rejected with the reviewer's reason, on every file it is on
  const k = st.orgs[v.org]?.kyb;
  if (k) {
    const o = st.orgs[v.org];
    if (approve) {
      // what the reviewer checked with its issuer, the rules not having made it: made, on the company's record
      for (const key of KYB_KEYS) if (k.checks[key].state === "pending" && v.handChecked?.[key])
        k.checks[key] = { state: "ok", at: v.handChecked[key].at, source: kybByHand(o, key, b("Sila's reviewer", "Проверяющий Sila")) };
      k.since ??= now();
      delete k.refused;
      o.verified = "verified";
      if (activity) o.activity = activity;
      const file = lastFileOf(st, o.id);
      notify(st, wsOf(st, o.id), o.id, msg("notice.decideVerification.1"), msg("notice.decideVerification.2"),
        file && byLink(st, o.id) ? fileHref("trade", file) : "/trade/settings/", { mail: "verification" });
      carryKyb(st, o);
      eblIssuable(st, o.id);
    } else {
      k.refused = { at: now(), reasons: [{ en: note.trim() }], by: a.person };
      o.verified = "unverified";
      supplierRejected(st, o);
    }
    audit(st, a, "admin", renderBi(note.trim() ? msg("audit.decideVerification.orgNote", { answer: { key: approve ? "yes" : "no" }, org: { text: o.short }, note: { code: note.trim() } }) : msg("audit.decideVerification.org", { answer: { key: approve ? "yes" : "no" }, org: { text: o.short } })));
    return;
  }
  settled(st, v, approve, note);
  const o = st.orgs[v.org];
  audit(st, a, "admin", renderBi(msg("audit.decideVerification.org", { answer: { key: approve ? "yes" : "no" }, org: { text: o?.short ?? b("—") } })));
}

/**
 * Sila's reviewer checked one of an application's papers with its issuer (the registry, the licensing body, the Chamber,
 * the bank's regulator), which Sila can't ask itself: on the application with who and when, and in the log. By hand
 * for now (the owner, c14); the registers to read instead once Sila has the access: docs/NEXT-STEPS.md §7.
 */
export function checkByHand(st: State, a: Actor, id: string, key: string) {
  const v = st.verifications.find((x) => x.id === id);
  need(canCheckByHand(st, a, v), "not_sila", "Only Sila's staff check an application's papers, while it waits for a decision", "Документы заявки проверяют только сотрудники Sila, пока заявка ждет решения");
  const c = handChecks(st, v!).find((x) => x.key === key);
  need(c, "no_check", "There is no such paper to check on this application", "В этой заявке нет такого документа для проверки");
  if (c.done) return;
  v!.handChecked = { ...v!.handChecked, [key]: { by: a.person, at: now() } };
  audit(st, a, "admin", renderBi(msg("audit.checkByHand.1", { org: { org: v!.org, owns: true }, label: { text: c.label, noun: true } }), { st }));
}

/** A company's verification decided: where it stands, its files checked again, and the company told. */
function settled(st: State, v: Verification, approve: boolean, note: string) {
  const o = st.orgs[v.org];
  if (o) { o.verified = approve ? "verified" : "unverified"; if (approve) o.member = true; }
  // a brokerage verified: the appointments its clients signed meanwhile are asked of it now, with the files waiting
  if (approve && o?.kind === "broker") for (const m of st.mandates.filter((x) => x.broker === o.id && x.state === "requested"))
    appointmentAsked(st, m.importer, o.id, st.shipments.filter((s) => s.importer === m.importer && s.awaitingBroker === o.id && !s.broker && !s.cancelled));
  for (const s of st.shipments) if (partiesOf(s).includes(v.org)) { recheck(st, s); if (approve && o?.kind === "bank") applyCredit(st, s); }
  if (approve) eblIssuable(st, v.org);
  if (o) notify(st, wsOf(st, v.org), v.org, approve ? b("Your company is verified", "Ваша компания проверена") : b("Verification not approved", "Проверка не пройдена"), approve ? (o.profile === "exporter" ? b("Every Russian buyer now sees your documents as verified", "Теперь все российские покупатели видят ваши документы как проверенные") : o.profile === "importer" ? b("Your documents and files now show your company as verified. You can open shipments and appoint your customs broker.", "Теперь ваши документы и досье показывают вашу компанию как проверенную. Вы можете открывать поставки и назначать таможенного представителя.") : b("Your documents and files now show your company as verified.", "Теперь ваши документы и досье показывают вашу компанию как проверенную.")) : b(note || "See the reviewer's note", note || "См. примечание проверяющего"), wsOf(st, v.org) === "broker" ? "/broker/team/" : o?.profile === "importer" ? "/trade/" : "/trade/settings/", { mail: "verification" });
}

/**
 * A field Sila read with low confidence, confirmed or corrected by the company that uploaded the document. Only the
 * uploader can: what its document says is for it to state, not for Sila.
 */
export function resolveReview(st: State, a: Actor, id: string, value?: string) {
  const r = st.reviews.find((x) => x.id === id);
  const d = r ? st.docs[r.doc] : undefined;
  need(r && d, "no_review", "There is no such field to confirm", "Такого поля для подтверждения нет");
  need(confirmsReading(d, a), "not_sender", "Only the document's sender confirms what Sila read", "Прочитанное Sila подтверждает только отправитель документа");
  need(r.state === "open", "already_confirmed", "The field is already confirmed", "Поле уже подтверждено");
  const v = value?.trim() || r.read;
  r.state = v !== r.read ? "corrected" : "confirmed"; r.value = v; r.by = a.person; r.resolvedAt = now();
  if (r.field === "country of origin") for (const l of d.lines ?? []) l.origin = v;
  d.lowConfidence = undefined;
  const s = ship(st, r.shipment);
  const it = s.checklist.find((i) => i.doc === r.doc);
  if (it && it.state === "in_review") it.state = "checked";
  recheck(st, s);
  const f = readField(r.field), name = DOC[d.type].name, o = orgName(st, a.org);
  const what = r.state === "corrected"
    ? b(`${o.en} corrected the ${f.en} on the ${lowerFirst(name.en)}: ${v} (read as ${r.read})`, `${ruOf(o)}: поле «${ruOf(f)}» в документе «${ruOf(name)}» исправлено: ${v} (считано как ${r.read})`)
    : b(`${o.en} confirmed the ${f.en} on the ${lowerFirst(name.en)}: ${v}`, `${ruOf(o)}: поле «${ruOf(f)}» в документе «${ruOf(name)}» подтверждено: ${v}`);
  addEvent(s, now(), what, nameOf(st, a));
  tellParties(st, s, a.org, fileTitle(s, renderBi(msg("title.confirmField.1", { field: { text: f } }))), what);
  audit(st, a, wsOf(st, a.org), what);
}

/** Sila suspends a company (its licence lapsed, a registry problem) or reinstates it. Everyone on its files is told. */
export function suspendOrg(st: State, a: Actor, id: string, reason: string | null) {
  need(isSila(st, a), "not_sila", "Only Sila's staff suspend or reinstate a company", "Приостановить или восстановить компанию могут только сотрудники Sila");
  const o = st.orgs[id];
  need(o && o.kind !== "operator" && o.kind !== "customs", "not_suspendable", "Sila suspends companies on the platform, not customs or Sila itself", "Sila приостанавливает компании на платформе, но не таможню и не саму Sila");
  need(reason === null || reason.trim(), "no_reason", "Say why the company is suspended", "Укажите причину приостановления компании");
  o.suspended = reason ? { at: now(), reason: reason.trim() } : undefined;
  notify(st, wsOf(st, id), id, reason ? b("Your company's account is suspended", "Учетная запись вашей компании приостановлена") : b("Your company's account is active again", "Учетная запись вашей компании снова активна"), reason ? { en: reason.trim() } : b("You can work in Sila again.", "Вы снова можете работать в Sila."), wsOf(st, id) === "broker" ? "/broker/" : "/trade/", { mail: "account" });
  // the importer and its broker on each of its files not yet declared hear it: they decide what the file does meanwhile
  for (const f of st.shipments.filter((x) => !isClosed(x) && partiesOf(x).includes(id)))
    for (const to of [...new Set([f.importer, f.broker])].filter((x): x is string => !!x && x !== id && !!st.orgs[x]))
      notify(st, wsOf(st, to), to, reason ? msg("notice.suspendOrg.1", { o: { text: o.short }, id: { code: `${f.id}` } }) : msg("notice.suspendOrg.2", { o: { text: o.short }, id: { code: `${f.id}` } }),
        reason ? msg("notice.suspendOrg.3", { replace: { code: `${reason.trim().replace(/[.\s]+$/, "")}` } }) : b("It can act on this file again.", "Она снова может действовать в этом досье."),
        fileHref(wsOf(st, to), f.id), { mail: "update" });
  audit(st, a, "admin", renderBi(reason ? msg("audit.suspendOrg.suspended", { org: { org: id }, reason: { code: reason.trim() } }) : msg("audit.suspendOrg.reinstated", { org: { org: id } }), { st }));
}

/**
 * Sila removes a company from the platform: one registered by mistake, a duplicate, a test. It goes from every list and
 * picker; its people's access ends, its links stop, its appointments end and its own files are cancelled, everyone on
 * them told. Its record stays for the audit, and its address can register or be invited again as a new company.
 */
export function removeOrg(st: State, a: Actor, id: string, reason: string) {
  need(canRemoveOrg(st, a, id), "not_removable", "Sila removes companies on the platform, not customs, the agencies or Sila itself", "Sila удаляет компании на платформе, но не таможню, органы и не саму Sila");
  const why = reason.trim();
  need(why, "no_reason", "Say why the company is removed", "Укажите причину удаления компании");
  const o = st.orgs[id], at = now(), note = { en: why };
  // its people are told, while they still work there (a company on links only has nothing to open)
  if (!byLink(st, id)) notify(st, wsOf(st, id), id, msg("notice.removeOrg.1"), note, "/", { mail: "account" });
  o.removed = { at, reason: why };
  o.suspended = { at, reason: why };
  for (const p of Object.values(st.people)) if (p.org === id && !p.left) seatEnds(st, p, at);
  for (const m of st.mandates) if ((m.importer === id || m.broker === id) && m.state !== "ended") {
    for (const s of st.shipments) if (s.importer === m.importer && s.awaitingBroker === m.broker && s.broker !== m.broker && (m.state === "requested" || s.brokerAskedAt)) { delete s.awaitingBroker; delete s.brokerAskedAt; }
    m.state = "ended";
  }
  for (const r of st.requests) if ((r.to === id || r.from === id) && r.state !== "done") r.state = "done";
  for (const s of st.shipments) {
    if (s.cancelled || !(partiesOf(s).includes(id) || s.line === id || s.awaitingBroker === id)) continue;
    if (s.awaitingBroker === id) { delete s.awaitingBroker; delete s.brokerAskedAt; }
    // the importer's files close as any cancelled file does: every party, bank, customs and agency on them is told
    if (s.importer === id) closeFile(st, s, a, fragment(msg("act.removeOrg.1", { o: { text: o.short } })), a.person, undefined, id);
    else {
      // what it was still to send goes back to whoever named it, who names another in its place: a forwarder's or a
      // line's to the party that books the carriage, an agent's to the importer; a broker comes off the file as when its
      // appointment ends (the supplier's stay its own until the importer names another)
      const books = carriageBooker(s);
      const back = id === s.forwarder || id === s.line ? books : id === s.agent ? s.importer : undefined;
      if (back) for (const i of s.checklist) if (i.owner === id && isOpen(i) && !i.doc) i.owner = back;
      if (s.forwarder === id) delete s.forwarder;
      if (s.line === id) delete s.line;
      if (s.agent === id) delete s.agent;
      if (s.broker === id) brokerOff(st, s.importer, id);
      recheck(st, s);
      tellParties(st, s, id, msg("notice.removeOrg.2", { short: { text: o.short }, file: { code: s.id } }), msg("notice.removeOrg.3"), "update");
    }
  }
  audit(st, a, "admin", renderBi(msg("audit.removeOrg.1", { short: { text: o.short }, why: { code: `${why}` } })));
}

export type OrgDetails = {
  name: string; email: string; cr?: string; brokerLicence?: string; customsCode?: string;
  street?: string; postCode?: string; carrierCode?: string; carrierProvider?: "SMDG" | "NMFTA"; terms?: string; modes?: Mode[];
};

/** Sila fixing a company's details (a typo in the name, a renewed licence number), recorded in the audit log. */
export function editOrg(st: State, a: Actor, id: string, d: OrgDetails) {
  need(isSila(st, a), "not_sila", "Only Sila's staff correct a company's details", "Данные компании исправляют только сотрудники Sila");
  const o = st.orgs[id];
  need(o, "no_company", "There is no such company", "Такой компании нет");
  const name = d.name.trim();
  if (name && name !== o.name.en) { o.name = { en: name }; if ((o.short.ru ?? o.short.en) === o.short.en) o.short = { en: shortNameOf(name) }; }
  need(!d.email.trim() || /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(d.email.trim()), "bad_email", "Give one e-mail address");
  o.email = d.email.trim() || o.email;
  // a company not on Sila yet: the contact Sila writes to is a placeholder, and takes the corrected address
  if (!o.member) for (const p of Object.values(st.people)) if (p.org === id && !p.left) p.email = o.email;
  o.ids = { ...o.ids, cr: d.cr?.trim() || undefined, brokerLicence: d.brokerLicence?.trim() || undefined,
    ...(d.customsCode !== undefined ? { customsCode: d.customsCode.trim() || undefined } : {}) };
  if (d.street !== undefined) o.address = d.street.trim() ? { street: d.street.trim(), postCode: d.postCode?.trim() || undefined } : undefined;
  if (o.kind === "carrier" && d.modes !== undefined) o.modes = d.modes.length ? MODES.filter((m) => d.modes!.includes(m)) : undefined;
  if (o.kind === "carrier" && d.carrierCode !== undefined) o.carrier = d.carrierCode.trim() ? { code: d.carrierCode.trim().toUpperCase(), provider: d.carrierProvider ?? "SMDG", terms: d.terms?.trim() || undefined } : undefined;
  audit(st, a, "admin", renderBi(msg("audit.editOrg.1", { short: { text: o.short } })));
}

/** A new document rule from Sila's rules editor. Like any change to the rules, running files take it (applyRules). */
export function addRule(st: State, a: Actor, r: Omit<Rule, "id" | "active">) {
  need(isSila(st, a), "not_sila", "Only Sila's staff change the document rules", "Правила документов меняют только сотрудники Sila");
  need(st.rules.filter((x) => x.id.startsWith("R-")).length < 500, "too_many_rules", "There are 500 rules added by Sila's staff already: turn off or merge some first", "Сотрудники Sila уже добавили 500 правил: сначала отключите или объедините часть из них");
  const id = `R-${uid("").slice(1, 6)}`;
  changingRules(st, () => st.rules.push({ ...r, id, active: true }));
  audit(st, a, "admin", renderBi(msg("audit.addRule.1", { id: { code: `${id}` }, name: { text: DOC[r.type].name } })));
}

export { canonRule };
const sameRule = (x: Omit<Rule, "active">, y: Omit<Rule, "active">) => canonRule(x) === canonRule(y);

/**
 * Sila's document rules as this release carries them (catalog `RULES`), into the rules every new file is built from: a
 * rule new to the release is added, a rule whose conditions or wording changed takes the release's, and a rule the
 * release no longer carries is turned off. Whether a rule is on stays Sila admin's to say, and the rules Sila admin
 * added stay as they are; a rule a release turned off, not Sila admin, comes back on with the release that carries it
 * again (G-AGENCY, retired on 13 October and carried again from 27 October, stayed off: no drone, weapon or security
 * system was asked its approval). Like any change to the rules, running files take it (applyRules), at every post
 * alike. The server runs it on start (server/src/reference/rules.ts).
 */
export function publishRules(st: State, a: Actor) {
  const added: string[] = [], changed: string[] = [], retired: string[] = [], back: string[] = [];
  const released = new Set(RULES.map((r) => r.id));
  // the running files take the release as they take any change to the rules (applyRules)
  changingRules(st, () => {
    for (const r of RULES) {
      const { active, ...next } = JSON.parse(JSON.stringify(r)) as Rule;
      const i = st.rules.findIndex((x) => x.id === r.id);
      if (i < 0) { st.rules.push({ ...next, active }); added.push(r.id); continue; }
      const { active: on, offByAdmin, ...was } = st.rules[i];
      const again = !on && !offByAdmin && active;
      if (!sameRule(was, next) || again) { st.rules[i] = { ...next, active: on || again, ...(offByAdmin ? { offByAdmin } : {}) }; (again ? back : changed).push(r.id); }
    }
    for (const r of st.rules) if (!released.has(r.id) && !r.id.startsWith("R-") && r.active) { r.active = false; retired.push(r.id); }
  });
  const parts = [[added, "added"], [changed, "updated"], [back, "turned back on"], [retired, "retired"]] as const;
  const said = parts.filter(([ids]) => ids.length);
  if (said.length) audit(st, a, "admin", renderBi(msg("audit.publishRules.1", { parts: { list: said.map(([ids, en]) => ({ msg: msg("audit.publishRules.part", { how: { key: en === "turned back on" ? "back" : en }, ids: { list: ids.map((x) => ({ code: x })), join: "bare" } }) })), join: "semi" } })));
  return { added, changed, retired, back };
}

export function toggleRule(st: State, a: Actor, id: string) {
  need(isSila(st, a), "not_sila", "Only Sila's staff change the document rules", "Правила документов меняют только сотрудники Sila");
  const r = st.rules.find((x) => x.id === id);
  need(r, "no_rule", "There is no such rule", "Такого правила нет");
  changingRules(st, () => { r.active = !r.active; if (r.active) delete r.offByAdmin; else r.offByAdmin = true; });
  audit(st, a, "admin", renderBi(msg("audit.toggleRule.1", { on: { key: r.active ? "on" : "off" }, id: { code: id } })));
}

// ------------------------------------------------------------------ the regulation watcher (ADR 0016)

/** What the watcher found at a source (sent by the server): the lines it says now and no longer says. */
export type RegFound = Pick<RegChange, "source" | "publisher" | "title" | "url" | "rules" | "added" | "removed" | "more" | "file">;

/**
 * The regulation watcher found that a government source Sila's rules rest on changed. It waits for Sila's reviewer, who
 * hears of it; nothing in the rules changes by itself.
 */
export function regulationChanged(st: State, a: Actor, c: RegFound) {
  const n = c.added.length + c.removed.length + (c.more ?? 0);
  // what the lines it added order, read by fixed rules: Sila's proposal, for the reviewer to approve or correct
  const read = c.file || !c.added.length ? undefined : readCircular(st, c.added.join("\n"), c.source);
  const proposal = read && proposes(read) ? read : undefined;
  const found = proposal ? proposal.action === "lift" ? b(" Sila read a lift of a measure in it.", " Sila считала в нем отмену меры.") : b(" Sila read a measure in it.", " Sila считала в нем меру.") : b("");
  const lines = renderBi(msg("reg.linesChanged", { n: { n } }));
  const said = c.file ? b("Its document changed.", "Его документ изменился.") : fragment(msg("act.bankAct.5", { said: { text: lines }, next: { text: found } }));
  (st.regChanges ??= []).unshift({ ...c, id: uid("RC"), at: now(), state: "open", ...(proposal ? { proposal } : {}) });
  notify(st, "admin", OPERATOR, msg("notice.regulationChanged.1", { title: { text: c.title }, publisher: { text: c.publisher } }), said, "/admin/rules/");
  audit(st, a, "admin", renderBi(msg("audit.regulationChanged.1", { title: { text: c.title }, publisher: { text: c.publisher } })));
}

/** The model's reading of a change, recorded by the server as it comes (server regulation/analyse.ts; the owner, c105). */
export function recordRegAnalysis(st: State, a: Actor, id: string, analysis: Omit<RegAnalysis, "review">) {
  need(a.org === OPERATOR && !st.people[a.person], "not_system", "Only Sila's server records a reading of a change", "Разбор изменения записывает только сервер Sila");
  const c = st.regChanges?.find((x) => x.id === id);
  need(c && c.state === "open" && !c.analysis, "no_change", "There is no such change waiting for a reading", "Нет изменения, ожидающего разбора");
  c.analysis = { at: analysis.at, model: analysis.model, summary: analysis.summary, draft: analysis.draft, rules: analysis.rules.filter((r) => c.rules.includes(r.id)) };
}

/** Sila's reviewer confirms the model's reading of a change, or rejects it (the owner, c105). Signed. */
export function reviewRegAnalysis(st: State, a: Actor, id: string, ok: boolean) {
  need(canReviewRegulation(st, a), "not_sila", "Only Sila's reviewers say what a change at a source means for Sila's rules", "Что изменение в источнике означает для правил Sila, решают только проверяющие Sila");
  const c = st.regChanges?.find((x) => x.id === id);
  need(c && c.analysis, "no_reading", "There is no reading of that change", "Разбора этого изменения нет");
  need(c.state === "open" && !c.analysis.review, "already_decided", "The reading is already reviewed", "Разбор уже рассмотрен");
  c.analysis.review = { by: a.person, at: now(), ok };
  audit(st, a, "admin", renderBi(msg(ok ? "audit.regAnalysis.ok" : "audit.regAnalysis.no", { title: { text: c.title }, publisher: { text: c.publisher } })));
}

/**
 * Sila's reviewer reads a change and says what it means for Sila's own rules: nothing, or the rules changed for it
 * (in the rules editor, or in a release). Signed. What the publisher decided stays the publisher's; this records what
 * Sila did about its rules, and why.
 */
export function decideRegChange(st: State, a: Actor, id: string, outcome: "no_change" | "rules_changed", note: string, rules: string[] = []) {
  need(canReviewRegulation(st, a), "not_sila", "Only Sila's reviewers say what a change at a source means for Sila's rules", "Что изменение в источнике означает для правил Sila, определяют только проверяющие Sila");
  const c = st.regChanges?.find((x) => x.id === id);
  const why = note.trim();
  need(c, "no_change", "There is no such change", "Такого изменения нет");
  need(c.state === "open", "already_decided", "The change is already reviewed", "Изменение уже рассмотрено");
  need(why, "no_reason", "Say why", "Укажите причину");
  need(outcome !== "no_change" || canSayNoChange(st, a, c), "no_reading", "Confirm or reject the reading of the change first", "Сначала подтвердите или отклоните разбор изменения");
  const changed = outcome === "rules_changed" ? [...new Set(rules)].filter((r) => st.rules.some((x) => x.id === r)) : [];
  need(outcome !== "rules_changed" || changed.length, "no_rules_named", "Name the rules the change led to", "Укажите правила, к которым привело изменение");
  c.state = outcome;
  c.decided = { by: a.person, at: now(), note: why, rules: changed };
  audit(st, a, "admin", outcome === "no_change"
    ? renderBi(msg("audit.decideRegChange.1", { title: { text: c.title }, publisher: { text: c.publisher }, why: { code: `${why}` } }))
    : renderBi(msg("audit.decideRegChange.rules", { title: { text: c.title }, publisher: { text: c.publisher }, rules: { list: changed.map((x) => ({ code: x })), join: "bare" }, why: { code: why } })));
}

// ------------------------------------------------------------------ messages

/** A message to another organisation, about a file (and one of its documents) or in general. Kept, never edited. */
export function sendMessage(st: State, a: Actor, to: string, text: Bi, shipment?: string, type?: DocType, toPerson?: string) {
  const s = shipment ? st.shipments.find((x) => x.id === shipment) : undefined;
  // a company or a brokerage asks Sila's team for help, about no file, and Sila's team answers it (help.tsx): the two
  // that have Messages to read the answer in
  const asker = st.orgs[to === OPERATOR ? a.org : to];
  const help = helpOn() && !s && (to === OPERATOR || a.org === OPERATOR) && (asker?.kind === "trading" || asker?.kind === "broker");
  // otherwise as the message screen offers it (policy.ts messageable)
  const related = help || messageable(st, a.org, to, s);
  need(text.en.trim(), "no_text", "Write the message", "Напишите сообщение");
  need(a.org !== to, "to_self", "A message goes to another company", "Сообщение направляется другой компании");
  need(related, "not_related", "Messages go between companies that work together on a file, or a broker and its client", "Сообщения идут между компаниями, работающими вместе над досье, или между таможенным представителем и его клиентом");
  // a cancelled file's conversations are kept as they are, with it (a declared file's go on: the broker files it after)
  need(!s?.cancelled, "closed", "The file is cancelled", "Досье отменено");
  // to a person, read only by them and whoever wrote it (Sila's team is a desk: a company writes to it, and it answers
  // the company). A company working from a link reads what reaches its link, through its contact; its answer goes to
  // whoever on the other side wrote to it last about the file
  // (only one written to a person is theirs alone: one routed to a link's contact, or to whoever wrote last, stays the
  // companies', its e-mail going to that person; manual run M8 F112, 13 November: a colleague's message to the
  // forwarder was hidden from the rest of the importer's company, and the forwarder's answer would reach no one once he left)
  const desk = to === OPERATOR || a.org === OPERATOR;
  const person = desk ? undefined : toPerson;
  let mailTo = person;
  if (person) need(st.people[person]?.org === to && !st.people[person].left, "no_person", "They don't work at that company", "Этот человек не работает в этой компании");
  if (person) need(hasJoined(st.people[person]), "not_joined", "They haven't joined Sila yet: write to the company", "Этот сотрудник еще не вошел в Sila: напишите компании");
  else if (!desk && byLink(st, to)) mailTo = Object.values(st.people).find((p) => p.org === to && !p.left)?.id;
  else if (!desk && shipment && byLink(st, a.org)) mailTo = st.messages.filter((m) => m.from === to && m.to === a.org && m.shipment === shipment).sort((x, y) => y.at.localeCompare(x.at))
    .map((m) => m.by).find((p) => st.people[p]?.org === to && !st.people[p].left);
  const waiting = st.messages.some((m) => m.from === a.org && m.to === to && m.shipment === shipment && m.toPerson === person && !m.read);
  st.messages.push({ id: uid("M"), from: a.org, by: a.person, to, at: now(), text, shipment, type, ...(person ? { toPerson: person } : {}), read: false });
  const subject = renderBi(msg("act.sendMessage.1", { actor: { org: a.org } }), { st });
  // someone without an inbox hears about it by e-mail, with their link; either once until they read the conversation
  if (waiting) return;
  if (shipment && byLink(st, to)) notify(st, "trade", to, subject, text, `/trade/shipment/?id=${shipment}`, { mail: "message" });
  // someone in Sila hears it in Sila, a notice (the owner, 21 December: e-mail only for what is key, mail.ts MAILED)
  else if (!byLink(st, to)) {
    const ws = wsOf(st, to);
    // the conversation itself: the shipment's folder in Messages, with the one who wrote
    notify(st, ws, to, subject, text,
      ws === "broker" || ws === "trade" ? `/${ws}/messages/?file=${shipment ?? GENERAL}&with=${a.org}${person && st.people[a.person] ? `&person=${a.person}` : ""}` : ws === "admin" ? `/admin/help/?file=${GENERAL}&with=${a.org}` : HOME_OF[ws],
      { ...(shipment ? { shipment } : {}), ...(mailTo ? { person: mailTo } : {}) });
  }
}

/** The messages about no shipment (a broker and its client in general), where a shipment is asked for. */
export const GENERAL = "general";
const about = (m: Message, shipment?: string) => !shipment || (shipment === GENERAL ? !m.shipment : m.shipment === shipment);

/** Mark what `other` sent to `org` as read (only on one file when `shipment` is given; `GENERAL`, those on none). */
export function readMessages(st: State, a: Actor, other: string, shipment?: string, person?: string) {
  // what was written to this person (or to the company), from `person` there when named (and what was written to the
  // companies before); a link reads all that reaches it
  const mine = (m: Message) => !m.toPerson || m.toPerson === a.person || byLink(st, a.org);
  for (const m of st.messages) if (m.to === a.org && m.from === other && !m.read && about(m, shipment) && mine(m) && (!person || !m.toPerson || m.by === person)) m.read = true;
}

/** Every message between two organisations, oldest first; only one file's when `shipment` is given (`GENERAL`, none's). */
export const messagesBetween = (st: State, org: string, other: string, shipment?: string): Message[] =>
  st.messages.filter((m) => ((m.from === org && m.to === other) || (m.from === other && m.to === org)) && about(m, shipment))
    .sort((x, y) => x.at.localeCompare(y.at));

export const unreadFor = (st: State, org: string, shipment?: string) =>
  st.messages.filter((m) => m.to === org && !m.read && about(m, shipment)).length;

// ------------------------------------------------------------------ notifications

/** A notice is for this person: their company's, and at customs their post's (the pre-arrival desk sees every post) or their own. */
const forPerson = (n: Notice, ws: Ws, org: string, person?: Person) =>
  n.ws === ws && n.org === org && (!n.person || n.person === person?.id) && (!n.post || !person?.post || n.post === person.post);
export function markRead(st: State, a: Actor, ws: Ws) {
  for (const n of st.notices) if (forPerson(n, ws, a.org, st.people[a.person])) n.read = true;
}
export const noticesFor = (st: State, ws: Ws, org: string, person?: Person): Notice[] => st.notices.filter((n) => forPerson(n, ws, org, person)).map((n) => noticeWords(st, n));
/**
 * A notice in its reader's words: drawn from its messages where it carries them (docs/build/WORDING-ARCHITECTURE.md),
 * so a word the catalogue corrects reads corrected on notices already sent; in the words it was first said in where
 * its values no longer read (a document gone from the reader's file).
 */
export function noticeWords(st: State, n: Notice): Notice {
  if (!n.say) return n;
  const id = fileOfNotice(n);
  const ctx = { st, s: id ? st.shipments.find((x) => x.id === id) : undefined, viewer: n.org };
  try {
    return { ...n, ...(n.say.title ? { title: renderBi(n.say.title, ctx) } : {}), ...(n.say.body ? { body: renderBi(n.say.body, ctx) } : {}) };
  } catch {
    return n;
  }
}

// ------------------------------------------------------------------ the command list

/** Every change, by the name the browser and the server both use for it. */
/**
 * Consequential acts, signed by the person (or the link's party) who takes them. The live product sends these only with
 * a signature made for them (server: auth/signing.ts), used once inside the command's transaction.
 */
/**
 * The acts signed, because they bind someone in law: a document sent into a file (its sender attests it), the broker's
 * appointment, the authorised signatory's approval of the declaration, issuing, transferring and surrendering title (eBL),
 * presenting documents to a bank and the bank's decision on them (and its release of goods consigned to it, and the
 * importer's record of the release by a bank not on Sila). Everything else is a plain act, kept in the file's history
 * with who did it and when.
 */
export const SIGNED = [
  "submitDocument", "addDocument", "addPaper", "renewPaper", "appointBroker", "appointBrokerByEmail", "approveDeclaration", "issueBl", "endorseEbl", "transferEbl", "surrenderEbl", "eblToPaper", "answerSurrender",
  "sendEblAway", "surrenderElsewhere", "askSurrender", "presentBankSet", "presentAsTheyAre", "recordBankAct", "releaseGoods", "instructBankOnGoods", "giveKyb",
  "answerAmendment", "answerWaiver", "declineCredit", "setCollectionTerms", "instructCollection", "declineAmendment", "sendAdvice",
  "sendCreditCancel", "answerCreditCancel", "recordCreditCancel", "recordBankRelease", "recordGuarantee", "closeCompany",
] as const satisfies readonly (keyof typeof COMMANDS)[];
export const isSigned = (name: string) => (SIGNED as readonly string[]).includes(name);

const RAW = {
  recordRegAnalysis, reviewRegAnalysis,
  assignFile,
  chooseValuationMethod, stateDeclarationBoxes, openedLink, createShipment, submitDocument, surrenderEbl, eblToPaper, answerSurrender, sendEblAway, surrenderElsewhere, eblAnswered, askSurrender, surrenderAnswered, receiveEbl, eblIssuedByCarrier, attachEbl, askLine, askForOrder, nameForwarder, nameSupplier, startBl, saveBl, sendBlForCheck,
  answerBl, issueBl, endorseEbl, transferEbl, nameSellerBank, askAmendment, endBlAmendment, addDocument, reuseContract, confirmCodes, requestItems, updateDates, addInvoice, dropInvoice,
  cancelShipment, sendCreditCancel, answerCreditCancel, recordCreditCancel, deleteShipment, clearFiles, recordExemption, notListed, isListed, listedAgain, setDevice, nameFile, chooseProducts, setProformaServes, setPurpose, declareWithoutPreference, correctDetails, answerOrder, answerOrderChange, withdrawOrderChange, declineRequest, answerCollection, recordCollectionAnswer, confirmPayment, markPaid, confirmPriceChange, recordRelease, recordEarlyRelease, takeTripDoc, openAsked, sendAdvice, sendSetOriginals, receiveOriginals, setShared, releaseDocuments, shareWithBank, closeBankSpace, releaseGoods, instructBankOnGoods, appointBroker, appointBrokerByEmail, chooseBroker, setMandateSharing, renewPaper, addPaper, endMandate, recordBrokerContract, inviteOrg,
  requestInvoice, recordTopUp, recordRefund, saveSeller, setBilling, papersToAccounts, recheckFiles, retariffFiles, inviteClient, recordClient, dropPartner, inviteBroker, askImporter, answerBrokerAsk, changeEmail, setContact, setCustomsCode, setOwnEmail, acceptAppointment, declineAppointment, acceptShipment, declineShipment, nameBroker, claimAccount, registerCompany, registeredAgain, addMember, addPersonAt, renamePersonAt, addOrg, setAccess, removeMember, closeAccount, deleteAccountOf, closeCompany, joined, openJoinLink, closeJoinLink, askToJoin, decideJoin, returnItem, reissueLink,
  prepareDeclaration, approveDeclaration, recordFiled, recordFilingUndone, recordAfterFiling,
  makeBankSet, nameBank, askFinancing, answerFinancing, sendOriginals, receiveBills, handOver, takeBack, chooseSender, returnOriginals, setCarriage, releaseByTelex, arrangeClearance, askDocument, withdrawAsk, shareAsk, sendDoc, setCollectionTerms, instructCollection, declineAmendment, presentBankSet, presentAsTheyAre, recordBankAct, answerAmendment, answerWaiver, honourCollection, refuseCollection, recordBankRelease, recordGuarantee, returnGuarantee, returnGuaranteeToBank, cancelGuarantee, askAnotherBank, recordDutyExempt, declineCredit, recordSetPdf, recordBrief, opsAlert, answerQuestion, replyQuestion, viewPack, setDigest, setBackstop, recordStep,
  markReviewed, undoReview, askQuestion, askDocuments, passOn, askOptional, viewAgencyFile, markAgencyChecked, planAgency,
  recordOutcome, decideAlert, checkByHand, screened, diligenced, reviewFinding, addAccount, pickAccount,
  decideVerification, resolveReview, suspendOrg, removeOrg, removePersonAt, editOrg, addRule, toggleRule, publishRules, remindDue, sendDigests, sendMessage, readMessages, markRead,
  regulationChanged, decideRegChange, publishBan, liftBan, setDistribution, giveKyb, kybCarried, fileRead } as const;

/** What a company Sila hasn't verified yet may do: finish registering (its papers, its team, its own details), and read. */
const BEFORE_VERIFIED = new Set<string>(["openedLink", "claimAccount", "registerCompany", "joined", "addPaper", "renewPaper", "papersToAccounts", "recheckFiles", "retariffFiles",
  "setOwnEmail", "setContact", "setCustomsCode", "addMember", "removeMember", "setAccess", "readMessages", "markRead", "setDigest",
  // (a company still being verified closes its own account: one registered again from the same unconfirmed address, US-01)
  "closeCompany", "registeredAgain"]);

/**
 * Every command (refused to a company Sila hasn't verified yet, but for finishing its registration), and after it the
 * files set to send automatically that it changed (a document in, a correction, the
 * broker named, the file shared with customs) send what the command made due (distribute), and a file paid through a
 * bank whose documents the command completed presents them to it (presentWhenReady). What was due before the command
 * (left by an earlier version of these rules) is not sent by it: an automatic step follows its own cause, never another
 * change to the file, and what it leaves waits on screen for the party whose step it is. A file the command didn't touch
 * is left as it is: on the server it may be one the command only reads.
 */
/** A file whose changes a command is followed by: one sending its documents automatically, or paid through a bank. */
const banked = (s: Shipment) => !!s.bank && throughBanks(s);
/** The companies that keep each other on their accounts once they share a file (customs, the agencies and Sila aside). */
const TRADE_KINDS = ["trading", "broker", "bank", "carrier"];
/**
 * The companies on a file know each other from then on, whatever becomes of the file: each keeps the others on its
 * account, so a file deleted or cleared doesn't take its suppliers, forwarders, brokers, banks or lines from its lists.
 */
function meet(st: State, s: Shipment) {
  // (a company on the file only by a document asked of it meets nobody by it)
  const on = namedParties(s).filter((o) => TRADE_KINDS.includes(st.orgs[o]?.kind ?? ""));
  for (const o of on) {
    // (suppliers on one file don't meet each other, nor whoever sends another's documents for it: strangersOn)
    const apart = strangersOn(s, o);
    const org = st.orgs[o], add = on.filter((x) => x !== o && !apart.includes(x) && !org.partners?.includes(x));
    if (add.length) org.partners = [...(org.partners ?? []), ...add];
  }
}
const watched = (s: Shipment) => !!s.autoRelease || banked(s);
/**
 * A step taken past something open, once what was open came in: marked settled, so a party's page lists only what is
 * still open (went-ahead.ts), its history keeping the step as it was taken. Read again by the step's own rules: a
 * document's, the declaration's preparation and approval; one past a fact of its moment (presented late, consigned to
 * the buyer, a bank's precheck) stays (by-hand review of the meat shipment: the import permit in and checked, four steps
 * still read "isn't in yet").
 */
function settleWentAhead(st: State, s: Shipment) {
  for (const w of s.wentAhead ?? []) {
    if (w.settled) continue;
    const a = { org: w.org, person: w.by }, kind = w.step.split(":")[0];
    const it = w.type ? s.checklist.find((i) => i.type === w.type && !i.question) : undefined;
    // (the declaration's preparation and approval aren't read again once taken: what was open there is a row each, in
    // once it is in, checked and with the broker)
    if (w.step === "prepare" || w.step === "approve") {
      const inNow = (o: { on?: string }) => { const r = o.on ? s.checklist.find((i) => i.key === o.on) : undefined; return !!r && rowChecked(r) && !sentBack(r) && !keptByImporter(r); };
      if (w.open.every(inNow)) w.settled = now();
      continue;
    }
    const now_ = ["submit", "credit", "payment"].includes(kind) && it ? submitBlockers(st, s, a, it) : undefined;
    if (!now_) continue;
    const still = new Set(now_.filter((x) => x.flag).map((x) => x.code));
    if (!w.open.some((o) => still.has(o.code))) w.settled = now();
  }
}
export const COMMANDS = Object.fromEntries(Object.entries(RAW).map(([name, fn]) => [name, (st: State, ...rest: unknown[]) => {
  // an importer or a brokerage acts only once Sila has verified it
  // (its papers first: until they are in, that is what it is asked for)
  const a = rest[0] as Actor | null | undefined;
  // a contact on a request link sends only what the one list allows (policy.ts LINK_COMMANDS, SR-19)
  if (a?.link) need(LINK_COMMANDS.has(name), "not_from_a_link", "This can be done only from a Sila account, not from a request link", "Это можно сделать только из учётной записи Sila, а не по ссылке на запрос");
  // a person sends it only from the desks the one table names, as the server lets it in (policy.ts COMMAND_DESKS, RC-A): a step
  // the rules would allow from another desk fails here, in the walks, and never first at the server
  const desks = a?.org && !a.link && st.orgs[a.org] ? COMMAND_DESKS.get(name) : undefined;
  if (desks) need(desks.includes(deskOfKind(st.orgs[a!.org].kind)), "not_for_this_workspace", "Your company can't take this step", "Ваша компания не может выполнить этот шаг");
  if (a?.org && !BEFORE_VERIFIED.has(name) && awaitsVerification(st, a.org)) {
    needPapers(st, a.org);
    need(false, "not_verified", "Sila is verifying your company: you can act on shipments once it is verified", "Sila проверяет вашу компанию: работать с поставками можно будет после проверки");
  }
  const before = new Map(st.shipments.filter(watched).map((s) => [s.id, { json: JSON.stringify(s), waiting: s.autoRelease ? autoSends(st, s) : undefined, due: banked(s) ? clearDue(st, s) : undefined, ready: stage(s) === "ready" }]));
  // (as plain text: a file the command didn't touch keeps its keys' order; one whose text moved is compared again by
  // content, as one read back from the database and only checked again reads the same)
  const mine = new Map(a?.org ? st.shipments.filter((s) => fileParties(s).includes(a.org)).map((s) => [s.id, JSON.stringify(s)]) : []);
  const shipIds = new Set(st.shipments.map((s) => s.id));
  // (the file the command acts on, its acts before it: told from its rows once it is done)
  const told = typeof rest[1] === "string" ? st.shipments.find((s) => s.id === rest[1]) : undefined;
  const pre = told ? actsNow(st, told, clock()) : undefined, outer = tableFile, outerKnown = tableKnown, outerHeld = held;
  tableFile = told?.id ?? outer;
  tableKnown = outerKnown ?? new Set(st.shipments.map((s) => s.id));
  held = outerHeld ?? [];
  const outerAsks = asksHeld;
  asksHeld = outerAsks ?? [];
  const mineHeld = held && !outerHeld ? held : undefined;
  const outerReady = readyBefore;
  // (a file its broker was told is ready, and still is: a broker named since is told)
  readyBefore = outerReady ?? new Set(st.shipments.filter((s) => !!s.broker && !!s.toldReady && before.get(s.id)?.ready).map((s) => `${s.id}:${s.broker}`));
  let out: unknown, ok = false;
  try {
    out = (fn as (st: State, ...rest: unknown[]) => unknown)(st, ...rest);
    ok = true;
    for (const s of st.shipments) if (s.wentAhead?.some((w) => !w.settled)) settleWentAhead(st, s);
    for (const s of st.shipments) {
      const was = before.get(s.id);
      if (!watched(s) || was?.json === JSON.stringify(s)) continue;
      if (s.autoRelease) distribute(st, s, was?.waiting);
      // the last document the bank's presentation waited for is in: it goes to the bank
      if (banked(s)) presentWhenReady(st, s, was?.due);
      // the file is ready to declare, whichever act made it so (the last document in, a check resolved, a bank's
      // release): its broker hears it as it becomes so (brokerToBeTold), having had each document as it came in (the owner,
      // 21 December 2026, R2-43); an act that said so in its own words already, with what made it ready, told it first.
      // A file ready before the command isn't said again: what the broker was told doesn't hang on which notices a
      // reader holds (the server reads a party's own)
      if (!was?.ready) tellBrokerIfReady(st, s);
    }
  } finally { tableFile = outer; tableKnown = outerKnown; held = outerHeld; readyBefore = outerReady; if (!ok) asksHeld = outerAsks; }
  // (the requests the command made are matched with the table's as it tells the files, then forgotten: what the table
  // doesn't ask for now isn't asked, the delivery order before the goods arrive, a certificate made to a permit not in)
  const mineAsks = outerAsks ? undefined : asksHeld;
  const said: { file: string; to: string; acts: string[] }[] = [];
  { const s = told && st.shipments.find((x) => x.id === told.id); if (s && pre) said.push(...tellActs(st, s, pre, a?.org).map((x) => ({ ...x, file: s.id }))); }
  // (a file the command opened: its acts told from nothing before, as they open)
  if (!outerKnown) for (const s of st.shipments.filter((x) => !shipIds.has(x.id))) said.push(...tellActs(st, s, [] as Acts, a?.org).map((x) => ({ ...x, file: s.id })));
  // (what the command said of those acts to a company the table told nothing of that file: a corrected transfer
  // confirmation, its act open already; one the table told hears its one notice, as the table words it)
  for (const h of mineHeld ?? []) if (!said.some((x) => x.file === h.file && x.to === h.org)) h.send();
  if (mineAsks) asksHeld = undefined;
  // the companies on the files it changed keep each other
  if (a?.org) for (const s of st.shipments) {
    const was = mine.get(s.id);
    if (fileParties(s).includes(a.org) && was !== JSON.stringify(s) && (was === undefined || canon(JSON.parse(was)) !== canon(s))) meet(st, s);
  }
  return out;
}])) as unknown as typeof RAW;
export type CommandName = keyof typeof COMMANDS;
