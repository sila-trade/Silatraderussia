import { HOME } from "./home";
import { fragment, msg, countOf, inLang } from "./msg";
import { agencyDecides, deciders, isRefusal, outcomeName } from "./agency";
import { endingOf, stepNow } from "./ending";
import { afterFilingOn } from "./env";
import { actName, advancePending, adviceDue, adviceLine, adviceTotal, askVsInvoice, bankCalls, bankOpen, collectionDue, creditConfirmed, creditNames, creditOf, DISPOSAL, financedBy, heldBack, heldForAdvance, heldForCredit, heldForProforma, heldOn, instructionWhat, maturityOf, money, nextActs, payByOf, presentationDue, presentBy, proformaPending, refIn, chargesOnImporter, requestName, returnFreeFrom, shortDue, shortList, shortOwed, tenorText, titleNextNow, unpaidCalls, unpaidInstruction, unpaidInstructionKind } from "./bank";
import { fmtDate, fmtWhen, kwDay, relDays, sentences } from "../format";
import { billForm, customsAt, CARRIAGE_TYPES, DOC, docOn, docsNamed, dueWords, hasAgent, incotermOf, readField, sellerCarries, TRANSPORT_ITEMS, isBill, billRow, transportRowType } from "./catalog";
import { sheetAs, whoTo } from "./guide";
import { askVsInvoiceWords, comingAsReadyWords, creditRequestGoes, heldNext, tenorOff } from "./bank-words";
import { agentOf, agentRoleOf, amendmentWaiting, arrivalCome, askedOnly, askedRecently, askersOf, beingPrepared, billsAwaited, CHECK, cmpDate, collectingOf, customsQuestions, DAY, declarationOf, declStage, deliveredAgainst, disposalOf, dueOf, fileParties, hasArrived, heldByBank, isActionable, isClosed, isDeclared, isDueSoon, isLater, isOpen, isOverdue, issuerOf, momentPassed, openedSinceAsked, orderOf, preparable, releaseOf, remindedToday as askedToday, reusedHere, rowSender, ruleNote, sharedWithCustoms, shipped as transportIn, shippedOn, suppliersOf, transportDoc, underHouseBill, UNNAMED_AGENT, waitsFor } from "./engine";
import { byDue, permitsFirst, stepRank } from "./process";
import { addsFor, approveBlockers, billAtBank, correctionsOpen, eblHeld, flags, prepareBlockers, refusals, sendsFor, submitBlockers } from "./procedure";
import type { Blocker } from "./refuse";
import { bankKeepsGoods, canAnswerBrokerAsk, canAskSellerFor, instructsBankOnGoods, mustRegister, sentForSeller, type Actor } from "./policy";
import { bankSpace, CUSTOMS, hadEarlier, releasePlan, seesDoc, usersOf } from "./view";
import { byHand, namedAs, partAr, partyNamed } from "./parties";
import { ORIGINAL_CERTS, originalsFor, originalsOwed, originalsSentBy, originalsWhat, certsToBank } from "./originals";
import { eblReady } from "./kyb";
import { CONTACT } from "./home";
import { isLicensed, teamOf } from "./roles";
import { canConfirmPriceChange, messageable, amends, releaseDue, onImporterSide, partDone, bankJoined, collectedForBank, canRecordSale, canAcceptOrder, canAnswerOrderChange, remindable, canAnswerFinancing, saleBeforeRelease, awaitsVerification, canNameBroker, canRecordGuarantee, canReturnGuarantee, canReturnGuaranteeToBank, canCancelGuarantee, clearanceOpen, brokerAsked, byLink, papersMissing, canRecordBankRelease, canRecordBankReleaseFromNotice, canAnswerAmendment, canReceiveBills, canConfirmPayment, canMarkPaid, canRecordRelease, canAnswerCollection, canAnswerWaiver, canNameBank, canNameSupplier, canPresentSet, canSetCollectionTerms, canShare, canReclassify } from "./policy";
import { dutyOnFiling } from "./filing";
import { type Bi, type Lang, listBi, lowerFirst, noStop, owns, tidy, upperFirst, arFor, listIn, ruOf } from "../i18n";
import { type BankSet, type ChecklistItem, type Org, type Shipment, type State, type Me } from "./types";
import { billAmendAsked, billAmending, billAmendingDoc, billAmendText, billIssuer, billStage, billVersion, doAgainstWords, draftBill, eblActiveHolder, eblBackOnPaper, eblHeldBy, eblHeldByView, eblHeldDoc, eblHolderOf, eblLive, eblOf, eblOnFile, eblPassed, eblReached, guaranteeBank, guaranteeGivenBack, guaranteeLine, guaranteeOf, guaranteeReturned, guaranteeOut, guaranteeStage, guaranteeStanding, handOverBy, holdsActiveEbl, isActiveEbl, isEbl, issuedBillDoc, isSurrenderingEbl, lastEblStep, originalsAt, originalsLine, originalsReceived, originalsRecord, originalsSending, originalsSentOut, originalsToReturn, surrenderAsk, telexRelease } from "./bills";
import type { Term } from "./terms";
import { issueDeliveryWords } from "./sheet-words";
import { underLead } from "./file-page";
import { pageNames, pageSeen, pageThings } from "./page";
import { leftToSay } from "./workflow/text-props";
import { amendmentAsked, askedByBank, brokerAskOpen, brokerRequest, askingBank, customsAsked, docIn, fromQuestion, keptByImporter, questionOpen, questionThread, refusingBank, requestOpen, requestSent, rowAskedAt, rowAskedBy, rowDoc, rowDocId, rowQuestion, rowReason, sentBack, sentBackAt, sentBackBy, toAskOf, toSend } from "./rows";
import { brokerAskedOn, brokerAwaited, brokerDeclinedOf, cancellationOf, clearanceParty, isCancelled, lastTurnedDown, namedBroker, openedShipped, orderAnswer, orderChange } from "./stage";
import { datesInOrder, departureAhead, departureCome, departurePassed } from "./arrival";
import { actsOf, lastAct as lastActOf, releasedToImporter, advanceReceivedOf, advanceSentOf, adviceOf, amendmentOf, bankDeclined, bankHoldOf, bankReleaseOf, bankSettledAt, cancelAccepted, cancelAnswer, cancelOutcome, cancelSent, collectingAnswer, collectionDeclined, collectionDeclinedBy, creditCancelled, creditCancelOf, creditDeclinedOf, financingAnswer, financingGranted, financingKind, financingOf, financingSold, holdingBank, holdInstruction, holdReleased, instructionKind, instructionOf, keptOf, maturityAnswer, paperInOf, paysAtMaturity, presentedOn, receivedOf, replacementOf, setOriginalsSent, shortSent, waiverOf, waives } from "./money";
import { flagsFor } from "./open";
import { flagLine } from "./flag-words";

// Every party's next step on a file, worked out from the file alone: the screens show it, the e-mails and lists can use
// it, and the server tests it for every party at every stage.

/** A company the viewer can write to about a file: on Sila, or on a link it was sent for the file. */
/** A collection's documents returned with the draft protested, as the bank recorded it (URC 522 Art. 24). */
const protestedEn = (s: Shipment, x: { protested?: true }) => x.protested ? ` The draft was protested for non-${s.collection === "da" ? "acceptance" : "payment"}.` : "";
const protestedAr = (s: Shipment, x: { protested?: true }) => x.protested ? ` واحتُجّ على الكمبيالة لعدم ${s.collection === "da" ? "القبول" : "السداد"}.` : "";
const protestedRu = (s: Shipment, x: { protested?: true }) => x.protested ? ` Тратта опротестована в ${s.collection === "da" ? "неакцепте" : "неплатеже"}.` : "";
export const reachable = (st: State, o: Org, s?: Shipment) => o.member || st.requests.some((r) => r.to === o.id && (!s || r.shipment === s.id));

/** The other parties on a file this organisation can message about it. */
export function fileContacts(st: State, s: Shipment, mine: string): Org[] {
  // a bank talks with the importer that shared the file with it, and the importer with the banks it shares it with
  const banks = st.requests.filter((r) => r.shipment === s.id && st.orgs[r.to]?.kind === "bank" && bankSpace(st, s, r.to)).map((r) => r.to);
  // the broker the file waits for (asked to take it, not yet answered) talks with its importer about it, no one else
  const asked = brokerAwaited(s) && brokerAwaited(s) !== s.broker ? brokerAwaited(s) : undefined;
  // a company on the file only by a document asked of it writes to whoever asked it, and whoever asked it to it
  const askedOf = s.checklist.filter((i) => rowAskedBy(i, mine) && askedOnly(s, i.owner)).map((i) => i.owner);
  const who = askedOnly(s, mine) ? askersOf(s, mine)
    : st.orgs[mine]?.kind === "bank" || (asked && mine === asked) ? [s.importer]
    : [s.importer, s.broker, ...(asked && mine === s.importer ? [asked] : []), s.exporter, s.forwarder, s.agent, ...(mine === s.importer ? banks : []), ...askedOf];
  // (only those Sila takes a message to: policy.ts messageable, as sendMessage holds it)
  return who.filter((x): x is string => !!x && x !== mine).map((x) => st.orgs[x])
    .filter((o): o is Org => !!o && reachable(st, o, s) && messageable(st, mine, o.id, s)).filter((o, i, a) => a.indexOf(o) === i);
}

/** A party by name: customs by its post. */
export const partyLabel = (st: Pick<State, "orgs">, s: Shipment, org: string): Bi =>
  org === CUSTOMS ? customsAt(s.post) : st.orgs[org]?.short ?? { en: org, ar: org };

/** The parties a document goes to, each by its role on the file where it has one: "Customs (Shuwaikh Port) and your broker
 * Tamozhenny Partner", never "your broker, Tamozhenny Partner", which in a list reads as one more party (run G, 10
 * November). */
export function partiesUsingWords(st: Pick<State, "orgs">, s: Shipment, to: string[]): Bi {
  const one = (o: string, l: "en" | "ar") => (o === s.broker ? (l === "en" ? `your broker ${partyLabel(st, s, o).en}` : `مخلّصكم ${partyLabel(st, s, o).ar}`) : partyLabel(st, s, o)[l]);
  const en = to.map((o) => one(o, "en")), ar = to.map((o) => one(o, "ar"));
  return { en: listIn(en, "en"), ar: listIn(ar, "ar"), ru: listIn(en, "ru") };
}


/** Where a set lives for this viewer: in their workspace, or on their request link. */
export function bankSetHref(me: Pick<Me, "ws" | "via">, s: Shipment, set?: string, token?: string) {
  const q = set ? `&set=${set}` : "", t = token ?? me.via;
  return t ? `/request/bank-set/?t=${t}${q}` : `/${me.ws === "broker" ? "broker" : "trade"}/bank-set/?id=${s.id}${q}`;
}

/** Why `actor` can't send this checklist item, its own or one it adds for a party that won't use its link (procedure.ts
 * refusals: the file was cancelled, an eBL issued in Sila only). Nothing when it can. */
export const submitWhy = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Bi | undefined => submitRefusal(st, s, actor, it)?.reason;
/** The refusal itself, with its code; and whether it only says when the goods arrive (a row under "Later" says that already). */
export const submitRefusal = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Blocker | undefined =>
  it.owner === actor.org || addsFor(st, s, actor, it) || sendsFor(s, actor, it) ? refusals(submitBlockers(st, s, actor, it)).find((x) => x.code !== "already_in") : undefined;
export const onlyArrivalDate = (x: Blocker | undefined) => x?.code === "do_before_arrival" || x?.code === "before_arrival";

/** A document in that `actor` may still send a corrected version of, of its own accord (procedure.ts: correctsOwn). */
export const correctable = (st: State, s: Shipment, actor: Actor, it: ChecklistItem) =>
  !isOpen(it) && docIn(it) && !refusals(submitBlockers(st, s, actor, it)).length;

/**
 * What is still open before this item (procedure.ts flags): what it is made from isn't in, the declaration isn't filed
 * for an agency's release, the delivery order waits for the charges or the bill. Said beside it; sending it anyway is
 * the sender's call, and the file records what was open.
 */
export const submitOpen = (st: State, s: Shipment, actor: Actor, it: ChecklistItem): Blocker[] =>
  it.owner === actor.org ? flags(submitBlockers(st, s, actor, it)) : [];

export type Action =
  | { kind: "submit"; key: string; label: string }
  | { kind: "remind"; owner: string; keys: string[]; label: string }
  /** what customs or an agency asked for, passed on to whoever issues it */
  | { kind: "passOn"; keys: string[]; label: string }
  /** under a credit, the broker's request on a document presented to the bank: the importer asks the seller for it */
  | { kind: "askSeller"; key: string; label: string }
  | { kind: "message"; org: string; label: string }
  | { kind: "link"; href: string; label: string; external?: boolean }
  | { kind: "sheet"; key: string; label: string }
  | { kind: "surrender"; doc: string; label: string }
  | { kind: "details"; label: string; only?: "forwarder" }
  /** the file's departure and arrival dates, once the carriage is booked */
  | { kind: "dates"; label: string }
  /** choose the documents to send, and see who gets each */
  | { kind: "release"; label: string }
  /** the importer or its broker marks the goods released by customs, once the declaration is filed */
  | { kind: "released"; label: string }
  /** send what is waiting, each document to the parties that use it */
  | { kind: "send"; label: string }
  | { kind: "confirm"; review: string; label: string }
  | { kind: "broker"; label: string }
  /** the party the importer left the customs clearance to names the brokerage */
  | { kind: "nameBroker"; label: string }
  | { kind: "bank"; label: string }
  /** the importer records its bank's release of the documents, where the bank isn't on Sila */
  | { kind: "bankRelease"; label: string }
  /** the importer records its bank's shipping guarantee, the goods in before the original bills */
  | { kind: "guarantee"; label: string }
  /** and an original bill handed to the shipping agent afterwards, which gives the guarantee back to the importer */
  | { kind: "guaranteeBack"; label: string }
  /** the importer returns the guarantee to its bank */
  | { kind: "guaranteeToBank"; label: string }
  /** and the bank records it cancelled */
  | { kind: "guaranteeCancel"; label: string }
  /** the importer records the original bills of lading received, outside the banks */
  | { kind: "billsIn"; label: string }
  | { kind: "takeBack"; label: string }
  /** the importer names its supplier, on a file its broker opened */
  | { kind: "supplier"; label: string }
  /** the request link of a party that works from one: copied, or shared from the device */
  | { kind: "share"; request: string; label: string }
  /** paid in advance, said in the step itself, with a confirm: the importer that it has paid, the seller that the money
   * arrived (one place to say it, never a second card that repeats the step) */
  | { kind: "payment"; act: "paid" | "arrived"; label: string }
  /** the seller instructs the bank its goods are consigned to, once its collection ended unpaid (instructBankOnGoods) */
  | { kind: "goodsInstruction"; label: string }


/**
 * `help`: a term the step turns on, explained on demand beside its title. `auto`: the importer's choice, under the step,
 * to send the file's documents on automatically, with whom they would go to.
 */
/** `offline`: the step is taken outside Sila (at a counter, in another system), and Sila records what comes of it. */
/** `also`: what else the party waits on that the step doesn't say: what it asked others for on the file, one line each. */
export type Plan = { tone: "do" | "wait" | "fix" | "done"; title: string; body: string; primary?: Action; secondary?: Action; help?: Term; auto?: true; offline?: true; also?: string[];
  /** a hold another body put on the file (its ban): it leads whatever the party waits on, which goes in lines under it */
  hold?: true;
  /** the collecting bank's step it is, on its collection's step list (bank-card.ts collectionStepList): while that step
   * is in hand, the list leads the page with it, and the step isn't said a second time above it (file-page.ts) */
  step?: "agree" | "docs" | "present" | "settle" | "draft" | "remit";
  /** its lines are the block under it on the page, which says them all (file-page.ts underLead): the lead is its title
   * and its button (run L1 on Test, 11 November) */
  below?: true };


export type Words = { L: (b: Bi) => string; lang: Lang; tx: (en: string, ar: string, ru?: string) => string };

/** The plan for one file, for one person: worked out from the file alone, so lists can show it for every file. */

/**
 * What a party asked another for on the file and still waits on, oldest first: a document asked or sent back for
 * correction, its credit's amendment, its bank's financing decision, the broker it named, a change to the order, its
 * payment confirmed. Each as the step would lead with it, and as one line under another step.
 */
type Ask = { at?: string; title: string; body: string; line: string; with?: string; seen: (text: string) => boolean };
/** a company as the text a decision reads names it: by whose it is, never by its name (a name like "Payment Exchange
 * Trading" or "Murabaha Bank" holds the words the decisions look for) */
const tokenOf = (id: string) => `⟦${id}⟧`;
/** the text a decision reads: the names of the file's companies (and of every company it holds a document from) put as
 * whose they are, longest first */
function unnamed(st: Pick<State, "orgs">, s: Shipment, text: string): string {
  const ids = new Set([...fileParties(s), ...s.checklist.map((i) => i.owner)]);
  const names = [...ids].flatMap((id) => { const o = st.orgs[id]; return o ? [o.short.en, o.name.en].filter((n) => n && n.length > 1).map((n) => [n, tokenOf(id)] as const) : []; });
  for (const [n, k] of names.sort((a, c) => c[0].length - a[0].length)) text = text.split(n).join(k);
  return text;
}
/** the words a decision reads the plan in: English, whatever the screen's language */
const ENGLISH: Words = { L: (b) => b.en, lang: "en", tx: (en) => en };
/** Whether the reader's step on a file is its own to take (do), a correction (fix), a wait or nothing (done): what its
 * lists say of the file beside it (list-page.ts fileBadge). */
export const stepTone = (s: Shipment, me: Me, now: number): Plan["tone"] => planFor(s, me, now, ENGLISH).tone;
/** What a collection waits on before its bank takes it on, said once for the step and the line under another step alike
 * (URC 522 Art. 1(c): a bank is never bound to handle a collection). */
const collectAgreeWait = (tx: Words["tx"], bank: string) => inLang(tx, msg("lead.collectAgreeWait.1", { bank: { code: `${bank}` } }));
/** The brokerage the importer named, waited on: to register on Sila first, then to accept; the step and the file's lead
 * alike (manual run 3, 15 November: the lead said the appointment was "in its requests" of a brokerage not on Sila yet). */
const brokerWait = (tx: Words["tx"], broker: string, joined: boolean) => joined
  ? inLang(tx, msg("lead.brokerWait.1", { broker: { code: `${broker}` } })) : inLang(tx, msg("lead.brokerWait.2", { broker: { code: `${broker}` } }));
const brokerInvited = (tx: Words["tx"]) => inLang(tx, msg("lead.brokerInvited.1"));

/** The accepted draft as the importer reads it, wherever it does (its lead, the line under another): its amount and the
 * day it falls due, with the day the tenor gives where the bank recorded another (manual run E6, file D: the same line was
 * built twice by hand, and neither said the maturity was off the tenor). */
function draftAccepted(tx: Words["tx"], amount: string | undefined, set: BankSet): string {
  const matures = maturityOf(set), off = tenorOff(lastActOf(set, "accepted"));
  return inLang(tx, msg("lead.asksOf.24", { part2: { code: `${amount ? `: ${amount}` : ""}` }, part3: { text: { en: `${matures ? `, due ${fmtDate(matures, "en")}${off.en}` : ""}`, ar: `${matures ? `، تستحق في ${fmtDate(matures, "ar")}${off.ar}` : ""}`, ru: `${matures ? `, срок оплаты ${fmtDate(matures, "ru")}${ruOf(off)}` : ""}` } } }));
}
/** The verbs a request's line ends with, in Russian ("запрошено · 3 нояб."). */
const ON_RU: Record<string, string> = { asked: "запрошено", returned: "возвращено", sent: "отправлено", "marked paid": "отмечено как оплаченное" };
function asksOf(s: Shipment, me: Me, now: number, { L, lang, tx }: Words): Ask[] {
  const st = me.st, mine = me.org.id;
  if (isCancelled(s)) return [];
  const name = (id?: string) => (id ? L(st.orgs[id]?.short ?? { en: id, ar: id }) : "");
  const on = (at: string | undefined, en: string, ar: string) => { const ru = ON_RU[en] ?? en; return !at ? "" : kwDay(at) === kwDay(now) ? inLang(tx, msg("lead.asksOf.1", { part2: { text: { en, ar, ru } } })) : inLang(tx, msg("lead.asksOf.2", { part2: { text: { en, ar, ru } }, fmtWhen: { text: { en: fmtWhen(at, "en", now, false), ar: fmtWhen(at, "ar", now, false), ru: fmtWhen(at, "ru", now, false) } } })); };
  /** the day, inside a sentence: "today", or "on 3 Nov" */
  const onDay = (at: string) => (kwDay(at) === kwDay(now) ? inLang(tx, msg("lead.asksOf.3")) : inLang(tx, msg("lead.asksOf.4", { fmtWhen: { text: { en: fmtWhen(at, "en", now, false), ar: fmtWhen(at, "ar", now, false), ru: fmtWhen(at, "ru", now, false) } } })));
  const has = (...words: string[]) => (text: string) => words.every((w) => !w || text.toLowerCase().includes(w.toLowerCase()));
  const out: Ask[] = [];
  const add = (at: string | undefined, title: string, body: string, when: string, withOrg: string | undefined, seen: Ask["seen"]) =>
    out.push({ at, title, body, line: when ? `${title} · ${when}` : title, with: withOrg, seen });
  const importerSide = mine === s.importer || mine === s.broker;
  for (const i of s.checklist) {
    // under a credit, the broker's request to the importer on a document presented to the bank, until it answers
    if (mine === s.broker && mine !== s.importer && brokerAskOpen(i)) {
      const label = L(i.label), the = lang === "en" ? `the ${lowerFirst(label)}` : label, ask = brokerRequest(i)!;
      add(ask.at, inLang(tx, msg("lead.asksOf.broker", { who: { code: `${name(s.importer)}` }, the: { text: { en: the, ar: label } } })),
        inLang(tx, msg("lead.asksOf.6", { reason: { code: `${L(ask.reason).replace(/[.\s]+$/, "")}` } })),
        on(ask.at, "asked", "طُلب"), s.importer, has(label, tokenOf(s.importer)));
      continue;
    }
    if (i.owner === mine || !isOpen(i)) continue;
    const label = L(i.label), the = lang === "en" ? `the ${lowerFirst(label)}` : label, who = name(i.owner);
    // sent back for correction: on the importer's side, by it, its broker or Sila's checks; a bank's refusal in a
    // presentation, by the bank (the importer's step says the bank refused them). A credit is amended, never corrected,
    // below; an eBL is amended by its issuer in place
    if (sentBack(i) && i.type !== "LC" && !(rowDocId(i) && isEbl(rowDoc(st, i))) && (refusingBank(i) ? refusingBank(i) === mine : importerSide)) {
      const reason = rowReason(i) ? L(rowReason(i)!).replace(/[.\s]+$/, "") : "";
      add(sentBackAt(i), inLang(tx, msg("lead.asksOf.5", { who: { code: `${who}` }, the: { text: { en: the, ar: label } } })),
        `${reason ? inLang(tx, msg("lead.asksOf.6", { reason: { code: `${reason}` } })) : ""} ${inLang(tx, msg("lead.asksOf.7"))}`,
        on(sentBackAt(i), "returned", "أُعيد"), i.owner, has(label, tokenOf(i.owner)));
      continue;
    }
    // asked by this party, beyond what the rules ask
    if (toSend(i) && (i.asker === mine || (askedByBank(i) && askingBank(i) === mine)))
      add(rowAskedAt(i), inLang(tx, msg("lead.asksOf.8", { who: { code: `${who}` }, the: { text: { en: the, ar: label } } })),
        inLang(tx, msg("lead.asksOf.9", { part2: { code: `${rowAskedAt(i) ? ` ${onDay(rowAskedAt(i)!)}` : ""}` } })),
        on(rowAskedAt(i), "asked", "طُلب"), i.owner, has(label, tokenOf(i.owner)));
  }
  // the order, until the supplier answers it: the file moves on once it accepts
  // (the importer's own: its broker's step doesn't wait on it)
  if (mine === s.importer && !orderOf(s) && !openedShipped(s) && st.orgs[s.exporter] && !s.checklist.some((i) => i.owner === s.exporter && docIn(i))) {
    const order = inLang(tx, msg("lead.asksOf.10"));
    add(s.createdAt, inLang(tx, msg("lead.asksOf.11", { name: { code: `${name(s.exporter)}` }, order: { code: `${order}` } })),
      inLang(tx, msg("lead.asksOf.12", { onDay: { code: `${onDay(s.createdAt)}` } })),
      on(s.createdAt, "sent", "أُرسل"), s.exporter, (t) => t.includes(tokenOf(s.exporter)) && /order/i.test(t));
  }
  if (mine === s.importer) {
    // the amendment to its credit it asked its bank for
    const lc = s.checklist.find((i) => i.type === "LC" && !!amendmentAsked(i));
    const amend = amendmentAsked(lc);
    if (lc && amend) {
      const bank = name(lc.owner), reason = L(amend.reason).replace(/[.\s]+$/, "");
      add(amend.at, inLang(tx, msg("lead.asksOf.13", { credit: { docType: "LC" }, bank: { code: `${bank}` } }), { s }),
        `${inLang(tx, msg("lead.asksOf.14", { reason: { code: `${reason}` } }))} ${inLang(tx, msg("lead.asksOf.15", { name: { code: `${name(s.exporter)}` } }))}`,
        on(amend.at, "asked", "طُلب"), lc.owner, (t) => /amend|تعديل/i.test(t));
    }
    // the letter of credit it asked its bank for, not issued yet
    const credit = s.payment === "lc" ? s.checklist.find((i) => i.type === "LC" && i.owner !== mine && toSend(i)) : undefined;
    if (credit && s.bank && credit.owner === s.bank) {
      const bank = name(s.bank), asked = (st.requests ?? []).filter((r) => r.shipment === s.id && r.to === s.bank && r.keys.includes(credit.key)).map((r) => r.at).sort()[0];
      add(asked, inLang(tx, msg("lead.asksOf.16", { credit: { docType: "LC" }, bank: { code: `${bank}` } }), { s }),
        inLang(tx, msg("lead.asksOf.17", { part2: { code: `${asked ? ` ${onDay(asked)}` : ""}` }, name: { code: `${name(s.exporter)}` } })),
        on(asked, "asked", "طُلب"), s.bank, (t) => /letter of credit|الاعتماد المستندي/i.test(t));
    }
    // its bank's decision on the financing asked with the file
    const f = financingOf(s);
    if (f && !financingAnswer(s) && s.bank) {
      const bank = name(s.bank), kind = financingKind(s) === "murabaha" ? inLang(tx, msg("lead.asksOf.18")) : inLang(tx, msg("lead.asksOf.19"));
      add(undefined, inLang(tx, msg("lead.asksOf.20", { bank: { code: `${bank}` }, kind: { code: `${kind}` } })),
        inLang(tx, msg("lead.asksOf.21")),
        "", s.bank, (t) => /financ|murabaha|trust receipt|تمويل|مرابحة|إيصال الأمانة/i.test(t));
    }
    // its bank's answer to the collection: it handles it, or declines it (a bank is never bound to, URC 522 Art. 1(c))
    if (s.payment === "cad" && s.bank && !collectingOf(s)) {
      const bank = name(s.bank);
      add(undefined, collectAgreeWait(tx, bank),
        inLang(tx, msg("lead.asksOf.22")),
        "", s.bank, (t) => /handle the collection|للتحصيل|التحصيل/i.test(t));
    }
    // the brokerage it named for the file, not on Sila yet or yet to answer
    const b = brokerAwaited(s) && !s.broker ? brokerAwaited(s) : "";
    if (b) {
      const joined = !!st.orgs[b]?.member;
      add(brokerAskedOn(s), brokerWait(tx, name(b), joined),
        joined ? inLang(tx, msg("lead.asksOf.23")) : brokerInvited(tx),
        on(brokerAskedOn(s), "asked", "طُلب"), b, has(name(b)));
    }
    // the draft it accepted under a collection against acceptance, until it falls due and is paid: what it still owes,
    // under whatever leads (run C by hand on Test, 10 November: once customs released the goods, "Released by customs"
    // led alone, and the draft due on 9 January was nowhere on the importer's file)
    const daSet = s.payment === "cad" && s.collection === "da" && s.bank ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, c) => (presentedOn(c) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;
    const accepted = actsOf(daSet)?.[actsOf(daSet)!.length - 1]?.kind === "accepted" && !maturityAnswer(daSet) ? daSet : undefined;
    if (accepted) {
      const bank = name(s.bank);
      add(undefined, draftAccepted(tx, collectionDue(st, accepted), accepted),
        inLang(tx, msg("lead.asksOf.25", { bank: { code: `${bank}` } })),
        "", s.bank, (t) => /draft|الكمبيالة/i.test(t));
    }
    // the collection not paid (or the draft not accepted, or unpaid at maturity): the bank holds the documents, or the
    // accepted draft, for the seller and acts on its instruction or on the collection instruction (URC 522 Art. 26(c)),
    // said until it does. The importer's file said nothing of it, its lead the next document to send on: the owner, 15
    // November
    const cadSet = s.payment === "cad" && s.bank && mine === s.importer ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, c) => (presentedOn(c) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;
    const stopped = actsOf(cadSet)?.[actsOf(cadSet)!.length - 1];
    if (cadSet && stopped && (stopped.kind === "unpaid" || stopped.kind === "dishonoured")) {
      const ins = unpaidInstruction(cadSet), k = unpaidInstructionKind(cadSet) ?? s.collectionTerms?.onUnpaid, bank = name(s.bank), seller = name(s.exporter), draft = stopped.kind === "dishonoured";
      const what = ins ? instructionWhat(st, s, cadSet, ins) : k === "protest" || k === "return" || k === "hold" ? instructionWhat(st, s, cadSet, { kind: k, at: "", by: "" }) : undefined;
      add(stopped.at, inLang(tx, msg("lead.asksOf.26", { bank: { code: `${bank}` }, part2: { text: { en: draft ? "accepted draft" : "documents", ar: draft ? "بالكمبيالة المقبولة" : "بالمستندات", ru: draft ? "акцептованную тратту" : "документы" } }, seller: { code: `${seller}` } })),
        // (the seller is named in the line above: the line under it names nobody again)
        what ? (ins ? inLang(tx, msg("lead.asksOf.27", { what: { text: what } })) : inLang(tx, msg("lead.asksOf.28", { what: { text: what } })))
          : inLang(tx, msg("lead.asksOf.29")),
        "", s.bank, (t) => /holds the (documents|accepted draft)|يحتفظ/i.test(t));
    }
    // its payment, marked sent or its bank's transfer confirmation sent, until the seller confirms it arrived (a file
    // still waiting on its broker says this too: before shipment, the money is what the supplier waits on)
    const sent = advanceSentOf(s), transfer = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && docIn(i)), mt = transfer ? rowDoc(st, transfer) : undefined;
    // (the title names the supplier: the body doesn't again, D499)
    const paidWait = inLang(tx, msg("lead.asksOf.30", { name: { code: `${name(s.exporter)}` } })), seenPaid = (t: string) => /payment|paid|money|دفع|مدفوع|المبلغ/i.test(t);
    // (a transfer that differs from the proforma, in another account or currency, said here as the seller reads it: the
    // importer's money may have gone where a forged e-mail sent it, B4 by hand on Test, 8 Nov)
    const off = s.checks.find((c) => c.key === "transfer" && c.state !== "pass"), differs = off ? `${L(off.detail).replace(/[.\s]+$/, "")}. ` : "";
    if (sent && !advanceReceivedOf(s)) add(sent.at, paidWait,
        inLang(tx, msg("lead.asksOf.31", { on: { date: sent.on } })),
        on(sent.at, "marked paid", "عُلّم مدفوعاً"), s.exporter, seenPaid);
    else if (mt && s.payment === "advance" && !advanceReceivedOf(s)) add(mt.at, paidWait,
        `${differs}${inLang(tx, msg("lead.asksOf.32", { part2: { code: `${mt.number ? ` ${mt.number}` : ""}` } }))}`,
        on(mt.at, "sent", "أُرسل"), s.exporter, seenPaid);
  }
  // a change to the order, made after the supplier accepted it, until the supplier answers it
  const ch = orderChange(s);
  if (ch && importerSide)
    add(ch.at, inLang(tx, msg("lead.asksOf.33", { name: { code: `${name(s.exporter)}` } })),
      inLang(tx, msg("lead.asksOf.34")),
      on(ch.at, "asked", "طُلب"), s.exporter, (t) => /change|تعديل/i.test(t));
  return out.sort((x, y) => cmpDate(x.at, y.at));
}

/** The step leading a page in both languages, as the page model reads it (file-page.ts): its title, its lines, the
 * collection step it is, and where its buttons lead. */
export function planBi(s: Shipment, me: Me, now: number) {
  const en = planFor(s, me, now, { L: (x) => x.en, lang: "en", tx: (e) => e }), ar = planFor(s, me, now, { L: (x) => x.ar, lang: "ar", tx: (_e, a) => a });
  const ru = planFor(s, me, now, { L: (x) => ruOf(x), lang: "ru", tx: (e, _a, r) => r ?? e });
  return { title: { en: en.title, ar: ar.title, ru: ru.title }, body: { en: en.body, ar: ar.body, ru: ru.body }, step: en.step, links: [en.primary, en.secondary].flatMap((x) => x?.kind === "link" ? [x.href] : []),
    // (the payment is the step's own act: the advance payment card would only repeat it)
    pays: [en.primary, en.secondary].some((x) => x?.kind === "payment") };
}

/** An original of the file's bill of lading, by the bill's own name there: a bulk cargo's is the charter party bill of
 * lading (the walks of 14 November: the delivery order's steps said "hand in an original bill of lading" on one) */
const anOriginal = (s: Shipment): Bi => ({ en: `an original ${lowerFirst(docOn(s, "BL").en)}`, ar: `أصل ${docOn(s, "BL").ar}`, ru: `оригинал документа «${ruOf(docOn(s, "BL"))}»` });
export function planFor(s: Shipment, me: Me, now: number, words: Words): Plan {
  // (as it reads: one space between words and sentences, one full stop at the end of each)
  const read = (x: string) => tidy(x.replace(/ {2,}/g, " ").trim());
  let p = planWith(s, me, now, words);
  // what the party asked others for and still waits on, where the step doesn't say it already: with nothing of its own
  // to do, the oldest leads; with a step of its own, a line each under it (the owner, 3 November: each screen shows
  // exactly where the file stands, so the next step is clear)
  // (decided once, on what the step says in English with the companies' names put aside: neither a company's name nor
  // the language the screen is read in changes which show)
  const en = words.lang === "en" ? p : planWith(s, me, now, ENGLISH), said = unnamed(me.st, s, `${en.title} ${en.body}`);
  const enAsks = asksOf(s, me, now, ENGLISH), asks = asksOf(s, me, now, words).filter((_, i) => !enAsks[i].seen(said));
  if (asks.length && (p.tone === "do" || p.tone === "fix" || p.hold)) p = { ...p, also: asks.map((x) => read(x.line)) };
  else if (asks.length) {
    const [first, ...rest] = asks;
    const write = first.with && first.with !== me.org.id && me.st.orgs[first.with] && reachable(me.st, me.st.orgs[first.with], s)
      ? { kind: "message" as const, org: first.with, label: inLang(words.tx, msg("lead.planOf.3", { name: { code: `${words.L(me.st.orgs[first.with].short)}` } })) } : undefined;
    p = { tone: "wait", title: first.title, body: first.body, ...(write ? { primary: write } : p.primary ? { primary: p.primary } : {}), ...(p.auto ? { auto: true as const } : {}),
      also: [...rest.map((x) => read(x.line)), ...(p.tone === "wait" ? [read(p.title)] : [])] };
  }
  // the invoice's prices against the proforma, the importer's to settle (engine.ts proformaCheck, never a hold): where it
  // would only wait, its decision leads, what it waits on under it; with a step of its own, a line under that (C1 by hand
  // on Test, 8 November: the decision sat in the checks alone, and Documents said "nothing for you to do")
  // (what the file's checks leave this party to settle, one list for every reader: open.ts flagsOnFile)
  const flags = flagsFor(me.st, s, me.org.id);
  const priced = canConfirmPriceChange(me.st, s, me.actor) ? flags.find((f) => f.kind === "price")?.check : undefined;
  if (priced) {
    const sup = words.L(me.st.orgs[s.exporter]?.short ?? { en: "the supplier", ar: "المورد", ru: "поставщик" });
    const title = words.tx("The invoice's prices differ from the proforma", "أسعار الفاتورة تختلف عن الفاتورة المبدئية", "Цены в инвойсе отличаются от проформы-инвойса");
    const ask = words.tx(`If the change was agreed with ${sup}, confirm it; if not, ask for a corrected commercial invoice.`, `إن اتُّفق على التغيير مع ${sup} فأكّدوه، وإلا فاطلبوا فاتورة تجارية مصحّحة.`, `Если изменение согласовано с компанией ${sup}, подтвердите его; если нет, запросите исправленный коммерческий инвойс.`);
    p = p.tone === "wait" && !p.hold
      ? { tone: "do", title, body: `${noStop(words.L(priced.detail))}. ${ask}`, primary: { kind: "link", href: "#documents", label: words.tx("Review the prices", "راجعوا الأسعار", "Проверить цены") }, also: [read(p.title), ...(p.also ?? [])] }
      : { ...p, also: [...(p.also ?? []), read(`${title}: ${noStop(words.L(priced.detail))}. ${ask}`)] };
  }
  // the rest of what the checks leave this party to settle, never a hold: said under its step as the prices are (manual
  // run E1: the invoice's origin sat in the checks alone, and the codes that differ from the file's still did)
  for (const f of flags) {
    const line = f.kind === "price" ? undefined : flagLine(f);
    if (line) p = { ...p, also: [...(p.also ?? []), read(inLang(words.tx, line, { st: me.st, s }))] };
  }
  // under Murabaha the importer took delivery against the bank's shipping guarantee as its agent: whatever it does next
  // (the delivery order to customs, the declaration), the goods are the bank's until it sells them (the owner, 3 November)
  if (me.org.id === s.importer && collectedForBank(s) && p.tone === "do" && !/Murabaha/.test(unnamed(me.st, s, en.title))) {
    const bank = words.L(me.st.orgs[s.bank ?? ""]?.short ?? { en: "the bank", ar: "البنك", ru: "банк" });
    p = { ...p, body: `${p.body} ${inLang(words.tx, msg("lead.planFor.3", { bank: { code: `${bank}` } }))}` };
  }
  const body = leadSaysOnce(s, me, p, words.lang, now);
  return { ...p, title: read(p.title), body: read(body), ...(p.body.trim() && !body.trim() ? { below: true as const } : {}) };
}
/**
 * The lead, less what the page under it says already (file-page.ts underLead), sentence by sentence by the walks' own
 * measure: a collecting bank's "You returned the documents to …" above its list's "Documents returned to the seller"
 * with its reference (D435, the walks' file-page check); the seller's lead over the amendment it answers, saying the
 * card's two sentences (D440, run L1). The list leading the page with its step in hand says the lead there
 * (file-page.ts stepsLead).
 */
function leadSaysOnce(s: Shipment, me: Me, p: Plan, lang: Lang, now: number): string {
  const st = me.st;
  if (!p.body) return p.body;
  const below = underLead(st, s, me.org.id, me.actor, p.step, now);
  if (!below.length) return p.body;
  const said = pageSeen(below, lang).flatMap((x) => [x.named ? "" : x.heading ?? "", ...x.lines]).filter(Boolean).join("\n");
  return leftToSay(p.body, said, pageNames(st, s), pageThings(s));
}
function planWith(s: Shipment, me: Me, now: number, words: Words): Plan {
  const p = planOf(s, me, now, words);
  // the supplier and the carrier's side, their part done: that is what they read, not where the importer's clearance
  // stands (the declaration and what follows it are none of theirs: policy.ts partDone); the file stays open for them
  // until the goods are released, in case more is asked
  const away = !onImporterSide(s, me.org.id) && me.org.id !== s.bank && me.org.id !== s.sellerBank && me.ws === "trade";
  // (the seller paid through the banks reads where its documents stand with the bank, and its payment: never a bare
  // "nothing needed" once the bank has acted on them)
  const atBank = me.org.id === s.exporter && (me.st.bankSets ?? []).some((x) => x.shipment === s.id && x.org === me.org.id && !!x.to && !replacementOf(x) && !!actsOf(x)?.length);
  // (the shipping agent an original was handed to against a bank's shipping guarantee reads that it gave it back: planOf)
  const guaranteeBack = me.org.id === s.agent && guaranteeGivenBack(s);
  if (away && !atBank && !guaranteeBack && !isCancelled(s) && p.tone === "done" && partDone(s, me.org.id))
    return { tone: "done", title: words.tx("Nothing needed from you right now", "لا شيء مطلوب منكم الآن", "Сейчас от вас ничего не требуется"),
      // (true whatever stage the clearance is at: these parties' views don't carry customs' side, so the release isn't
      // theirs to be told here, and "until the goods are released" read on after it; D189)
      body: words.tx("Everything asked of you is in. The file stays open in case more is asked.", "وصل كل ما طُلب منكم. ويبقى الملف مفتوحاً تحسّباً لطلب المزيد.", "Все, что у вас запрашивалось, получено. Досье остается открытым на случай новых запросов.") };
  // a bank's part on the file isn't done while its shipping guarantee is out with the carrier's agent: its liability under
  // it runs until an original bill is handed in in its place and the guarantee comes back to it, cancelled (manual run
  // E7: Gulf Bank read "Your part on this file is done" over its guarantee GB-SG-26-00418, still out). It waits for it.
  const sg = guaranteeOf(s);
  if (p.tone === "done" && sg && guaranteeBank(s) === me.org.id && guaranteeOut(s) && !isCancelled(s))
    return { ...p, tone: "wait", title: inLang(words.tx, msg("lead.planOf.315", { ref: { code: sg.ref } })),
      body: `${words.L(guaranteeLine(me.st, s, me.org.id)!)} ${inLang(words.tx, msg("lead.planOf.317"))}` };
  // the importer's import licence runs out before the goods arrive: renewed with the Ministry of Commerce and Industry
  // and added to its account's papers, the file takes it; told once nothing else on the file is its to do now
  const lic = s.checks.find((c) => c.key === CHECK.licence && c.state === "fail");
  if (!lic || me.org.id !== s.importer || isCancelled(s) || isDeclared(s) || p.tone === "do" || p.tone === "fix") return p;
  return { tone: "fix", title: words.tx("Renew your import licence", "جدّدوا رخصة الاستيراد"),
    body: `${words.L(lic.detail).replace(/: [^:]*$/, ".")} ${words.tx("Renew it with the Ministry of Commerce and Industry and add the renewed licence to your company's papers: the file takes it, and the declaration can be approved.", "جدّدوها لدى وزارة التجارة والصناعة وأضيفوا الرخصة المجدّدة إلى أوراق شركتكم: يأخذها الملف، ويمكن اعتماد البيان.")}`,
    primary: { kind: "link", href: "/trade/papers/", label: words.tx("Renew the licence", "جدّدوا الرخصة") } };
}

function planOf(s: Shipment, me: Me, now: number, { L, lang, tx }: Words): Plan {
  const st = me.st, d = declarationOf(s);
  const name = (id?: string) => (id ? L(st.orgs[id]?.short ?? { en: id, ar: id }) : "");
  /** the file's suppliers, each delivering its goods to the one sailing (manual run M8 F87: the booking named the first) */
  const sellers = () => L(listBi(suppliersOf(s).map((o) => st.orgs[o]?.short ?? { en: o, ar: o })));
  /** a company as the subject of an Arabic sentence: the part it plays on the file, then its name (parties.ts partAr) */
  const whoAr = (id?: string) => (id ? `${partAr(s, id, st.orgs[id]?.kind)} ${name(id)}` : "");
  /** a document name inside a sentence: "the certificate of origin" */
  // (a document asked for a party, read by that party: "the sales contract", not "the sales contract, for Severny Kapital Bank")
  const mine = [me.org.name, me.org.short].filter(Boolean).map((x) => L(x!));
  const doc = (i: ChecklistItem) => { const n = mine.reduce((x, m) => x.replace(lang === "en" ? `, for ${m}` : `، لـ${m}`, ""), L(i.label)); return lang === "en" ? `the ${lowerFirst(n)}` : n; };
  /** an asked document where the sentence already names who asks: its own name, without "asked by" */
  // (a document customs or an agency asks for, by its own name, a replacement or an amended one among them; without the
  // asker its label names, which the step says already)
  const askedDoc = (i: ChecklistItem) => (fromQuestion(i) ? (lang === "en" ? `the ${lowerFirst(i.label.en.replace(/, asked by .*$/, ""))}` : i.label.ar.replace(/، بطلب من .*$/, "")) : doc(i));
  /** documents in a sentence; three or more by their short names, so the sentence stays readable */
  const list = (items: ChecklistItem[]) => {
    // (in a list, an asked document's asker in brackets: "the export declaration (asked by customs) and sea waybill",
    // never "…, asked by customs and sea waybill"; D256)
    const names = items.map((i, n) => { const x = L(items.length > 2 && !fromQuestion(i) ? docOn(s, i.type, "short") : i.label).replace(items.length > 1 ? /[,،] ((?:asked by|بطلب من) .+)$/ : /$^/, " ($1)"); return lang === "en" && n > 0 ? lowerFirst(x) : x; });
    return listIn(names, lang === "ar" ? "ar" : lang === "ru" ? "ru" : "en");
  };
  // with the sailing dates known, what has no day yet counts from arrival: the shipment's free time
  // (a document due before the goods ship, while the day they ship isn't known, is due before they ship: the free time
  // counts only for what the declaration is made from)
  const due = (iso: string | undefined, start = false, m?: ChecklistItem["due"]) => !iso
    // (the moment it was due by already past: needed now, never "before" it; engine.ts momentPassed)
    ? momentPassed(s, m, now) ? inLang(tx, msg("lead.planOf.892", { start: { key: start ? "yes" : "no" }, m: { key: m === "before_shipping" ? "ship" : m === "before_arrival" ? "arrive" : "other" } }))
    : m === "before_shipping" ? inLang(tx, msg("lead.planOf.889", { start: { key: start ? "yes" : "no" } }))
    // (with the arrival known, a document due before it with no day of its own is one a party asked for beyond the law's:
    // before the goods arrive, as it was asked, not within the free time after)
    : m === "before_arrival" && s.eta ? inLang(tx, msg("lead.planOf.890", { start: { key: start ? "yes" : "no" } }))
    : s.eta ? inLang(tx, msg("lead.planOf.891", { start: { key: start ? "yes" : "no" } }))
    : tx(start ? "No due date yet: it is set once the shipping dates are on the file" : "due once the shipping dates are on the file", start ? "لا موعد بعد: يُحدَّد بعد إدخال تواريخ الشحن في الملف" : "يُحدَّد الموعد بعد إدخال تواريخ الشحن في الملف", start ? "Срока пока нет: он будет установлен, когда в досье появятся даты отгрузки" : "срок будет установлен, когда в досье появятся даты отгрузки")
    : kwDay(iso) < kwDay(now)
    ? inLang(tx, msg("lead.planOf.824", { start: { key: start ? "yes" : "no" }, iso: { date: iso } }))
    : tx(`${start ? "Due" : "due"} ${fmtDate(iso, "en")}, ${relDays(iso, "en", now)}`, `الموعد ${fmtDate(iso, "ar")}، ${relDays(iso, "ar", now)}`, `${start ? "Срок" : "срок"} ${fmtDate(iso, "ru")}, ${relDays(iso, "ru", now)}`);
  /** the documents after this one, by name ("Then the G-mark certificate."); more than three, by their number */
  const moreDocs = (rest: ChecklistItem[]) => {
    if (!rest.length) return "";
    if (rest.length > 3) return tx(` Then ${countOf("moreDocument", rest.length).en}.`, ` ثم ${countOf("document", rest.length).ar} ${rest.length > 10 ? "آخر" : "أخرى"}.`, ` Затем ${ruOf(countOf("moreDocument", rest.length))}.`);
    const names = rest.map(doc);
    return tx(` Then ${listIn(names, "en")}.`, ` ثم ${listIn(names, "ar")}.`, ` Затем ${listIn(names, "ru")}.`);
  };
  /** a reason or note as the start of a sentence, with exactly one full stop */
  // (someone's own words, quoted: on an Arabic screen kept in their own direction with their full stop, so a reason
  // typed in English doesn't run into the Arabic after it)
  const sentence = (x: string) => (!x ? "" : lang === "ar" && !/[\u0600-\u06FF]/.test(x) ? `\u2068${x.replace(/[.。\s]+$/, "")}.\u2069 ` : `${x.replace(/[.。\s]+$/, "")}. `);
  /** words quoted as a sentence: they end with their own full stop, question or exclamation mark */
  const ended = (x: string) => (/[.?!؟]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
  // a question from customs or an agency, quoted: the answer is what it asks for
  const asked = (i: ChecklistItem) => {
    const q = customsQuestions(s)?.find((x) => x.id === rowQuestion(i));
    if (!q || !rowReason(i)) return "";
    const by = q.org ? L(st.orgs[q.org]?.short ?? { en: "", ar: "", ru: "" }) : L(partyLabel(st, s, CUSTOMS));
    // (customs' note is on the document's row right under this step on a party's own page, file-page.ts askedRowCard:
    // said there once, never quoted here again; manual run M5, F57. The importer's and its broker's file shows its rows
    // on another tab: quoted here)
    if (customsAsked(i) && me.org.id !== s.importer && me.org.id !== s.broker) return (inLang(tx, msg("lead.planOf.825", { by: { code: `${by}` } })) + " ");
    return (inLang(tx, msg("lead.planOf.826", { by: { code: `${by}` }, reason: { code: `${ended(L(rowReason(i)!))}` } })) + " ");
  };
  const note = (i: ChecklistItem) => { const r = st.rules.find((x) => x.id === i.rule); return r ? sentence(L(ruleNote(r, s, st))) : ""; };
  // (the broker is the importer's: "your broker" to the importer alone, before one is on the file)
  const broker = s.broker ? name(s.broker) : me.org.id === s.importer ? inLang(tx, msg("lead.planOf.1")) : inLang(tx, msg("lead.planOf.2", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }));
  // a reminder: any request after the first one sent when the file opened
  const remindedToday = (org: string) => askedToday(st.requests, s, org, now);
  const isBroker = me.ws === "broker";
  const isImporter = me.org.id === s.importer;
  const message = (org?: string): Action | undefined => (org && st.orgs[org] && reachable(st, st.orgs[org], s) && org !== me.org.id ? { kind: "message", org, label: inLang(tx, msg("lead.planOf.3", { name: { code: `${name(org)}` } })) } : undefined);
  // (whom this party deals with on the file: the company whose request it answers, the shipper for the line or forwarder
  // it named; the importer otherwise. Manual run M6 F64, 12 November: the line was offered "Message" the importer)
  const asker = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id && r.from !== me.org.id && !!st.orgs[r.from]).pop()?.from;
  const counterpart = asker ?? s.importer;
  // (registered from its link, the password e-mail not used yet: that e-mail is its step, never "Register" again)
  const setPassword = (then: { en: string; ar: string; ru?: string }): Plan => ({ tone: "do", title: inLang(tx, msg("lead.planOf.4")),
    body: inLang(tx, msg("lead.planOf.5", { then: { text: then } })), ...(message(counterpart) ? { secondary: message(counterpart)! } : {}) });

  // (an eBL out for correction isn't sent again: its holder asks its issuer to amend it in place, and the steps of the
  // amendment and of the banks' side say who acts)
  const open = s.checklist.filter((i) => isOpen(i) && !(sentBack(i) && docIn(i) && isActiveEbl(rowDoc(st, i))));
  // a correction of this viewer's own comes before the ones others are making; another party's correction (and its
  // reason) is the importer's and its broker's to follow, never a forwarder's, an agent's or a bank's
  const ownFix = open.find((i) => sentBack(i) && i.owner === me.org.id);
  const fix = ownFix ?? (isImporter || isBroker ? open.find((i) => sentBack(i)) : undefined);
  // a broker invited for this file is chosen: nothing of the importer's until they register (then their appointment, below)
  // under a credit the supplier's documents follow the credit: until it counts, only its proforma (the importer applies
  // for the credit with it)
  // (paid in advance, likewise: until the seller confirms the money reached it, it owes only what comes before the order)
  const underCredit = (i: { owner: string; type: string }) => heldBack(st, s, i);
  const creditWait = me.org.id === s.exporter && s.checklist.some((i) => heldForCredit(st, s, i));
  const forwarderWait = !!s.forwarder && me.org.id === s.forwarder && me.org.id !== s.exporter && s.checklist.some((i) => i.owner === me.org.id && heldForCredit(st, s, i));
  const paymentWait = advancePending(s) && s.checklist.some((i) => heldForAdvance(s, i));
  // (the deal's proforma still to come from the seller: what a party who doesn't act waits for first, before the payment
  // or the credit made against it)
  const proformaFirst = s.checklist.some((i) => i.type === "PROFORMA" && i.owner === s.exporter && isOpen(i));
  // under a credit, the permits the goods need before they ship: the importer asks its bank for the credit once they are in
  const permits = permitsFirst(s), permitsOut = permits.filter(isOpen);
  // (a company a party handed its documents to sends them for it; the party waits on it meanwhile)
  const handed = (i: ChecklistItem) => rowSender(s, i) !== i.owner;
  const mineNow = open.filter((i) => rowSender(s, i) === me.org.id && isActionable(i, s, now)
    && !(i.type === "MANDATE" && ((brokerAwaited(s) && !s.broker) || clearanceOpen(s))) && !underCredit(i) && !((i.type === "LC" || i.type === "SETTLE") && isImporter && permitsOut.length > 0)).sort(byDue);
  // what the supplier ships under a credit isn't asked of it until the credit is in: no one waits on it for that yet
  const othersNow = open.filter((i) => i.owner !== me.org.id && isActionable(i, s, now) && !underCredit(i)).sort(byDue);
  const later = open.filter((i) => isLater(i, s, now)).sort(byDue);

  // not shared with customs yet, by someone who may share it, while there is still time to review it before arrival
  const shareNow = !sharedWithCustoms(s) && !isCancelled(s) && declStage(s) === "not_ready" && !hasArrived(s, now) && canShare(st, me.actor, s);
  const day = (iso: string | undefined, l: "en" | "ar" | "ru") => fmtDate(iso, l);
  // ---- a shipment the client asked this brokerage to take on, or that comes with the first appointment it asks of it:
  // its answer comes first (the file is the client's until then)
  const appointing = isBroker && brokerAwaited(s) === me.org.id && !brokerAskedOn(s) && !!st.mandates?.some((m) => m.importer === s.importer && m.broker === me.org.id && m.state === "requested");
  // an importer or a brokerage acts only once Sila has verified it (every command refuses it until then): its company's
  // papers first, then Sila's reviewer checks each with its issuer
  if (!isCancelled(s) && awaitsVerification(st, me.org.id)) {
    const left = papersMissing(st, me.org.id).map((t) => L(DOC[t].name)).map((x, n) => (lang === "en" && n > 0 ? lowerFirst(x) : x));
    const asked = isBroker && brokerAwaited(s) === me.org.id && s.broker !== me.org.id ? (inLang(tx, msg("lead.planOf.827", { appointing: { key: (brokerAskedOn(s) || appointing) ? "yes" : "no" }, importer: { code: `${name(s.importer)}` }, id: { code: `${s.id}` } })) + " ") : "";
    if (left.length) return { tone: "do", title: inLang(tx, msg("lead.planOf.6")),
      body: `${asked}${inLang(tx, msg("lead.planOf.7", { listIn: { text: { en: listIn(left, "en"), ar: listIn(left, "ar", { and: false }), ru: listIn(left, "ru") } } }))}`,
      primary: { kind: "link", href: isBroker ? "/broker/papers/" : "/trade/papers/", label: inLang(tx, msg("lead.planOf.8")) }, ...(isBroker ? { secondary: message(counterpart) } : {}) };
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.9")),
      body: `${asked}${inLang(tx, msg("lead.planOf.10"))}`,
      ...(isBroker ? { primary: message(counterpart) } : {}) };
  }
  if (isBroker && brokerAwaited(s) === me.org.id && (brokerAskedOn(s) || appointing) && s.broker !== me.org.id && !isCancelled(s)) return { tone: "do",
    title: appointing ? inLang(tx, msg("lead.planOf.11", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })) : inLang(tx, msg("lead.planOf.12", { file: { code: `${s.id}` } })),
    body: appointing ? inLang(tx, msg("lead.planOf.13", { file: { code: `${s.id}` } }))
      : inLang(tx, msg("lead.planOf.14", { name: { code: `${name(s.importer)}` } })),
    primary: { kind: "link", href: "/broker/requests/", label: inLang(tx, msg("lead.planOf.15")) }, secondary: message(counterpart) };
  // (with its credit, cancelled by its bank under its reference)
  const gone = isCancelled(s) && creditCancelled(s) ? { k: creditOf(st, s), o: cancelOutcome(s)! } : undefined;
  // (the bank that cancelled it reads its own act as "you")
  const goneBy = gone?.k ? st.docs[gone.k.doc]?.submittedBy : undefined;
  const creditGone = !gone?.k ? "" : goneBy === me.org.id ? tx(`You cancelled letter of credit ${gone.k.ref}${refIn(gone.o.ref)}. `, `ألغيتم الاعتماد ${gone.k.ref}${refIn(gone.o.ref)}. `, `Вы отменили аккредитив ${gone.k.ref}${refIn(gone.o.ref)}. `)
    : tx(`${name(goneBy)} cancelled letter of credit ${gone.k.ref}${refIn(gone.o.ref)}. `, `ألغى ${name(goneBy)} الاعتماد ${gone.k.ref}${refIn(gone.o.ref)}. `, `${name(goneBy)} отменил аккредитив ${gone.k.ref}${refIn(gone.o.ref)}. `);
  if (isCancelled(s)) return { tone: "done", title: inLang(tx, msg("lead.planOf.16", { day: { text: { en: day(cancellationOf(s)!.at, "en"), ar: day(cancellationOf(s)!.at, "ar"), ru: day(cancellationOf(s)!.at, "ru") } } })), body: `${sentence(L(cancellationOf(s)!.reason))}${creditGone}${inLang(tx, msg("lead.planOf.17"))}` };
  // ---- the credit's cancellation, as the file's cancellation asks while the credit stands (UCP 600 Art. 10(a)): it
  // leads for the applicant, the credit's bank and the beneficiary until the bank records the outcome
  const cc = creditCancelOf(s), ck = cc && !cancelOutcome(s) && s.payment === "lc" ? creditOf(st, s) : undefined;
  if (cc && ck) {
    const issuer = st.docs[ck.doc]?.submittedBy ?? "", seller = name(s.exporter), bank = name(issuer), buyer = name(s.importer);
    const until = (l: "en" | "ar" | "ru") => (ck.expiry ? (l === "en" ? ` on ${day(ck.expiry, "en")}` : l === "ru" ? ` ${day(ck.expiry, "ru")}` : ` في ${day(ck.expiry, "ar")}`) : "");
    // its answer is a card on the party's own page
    const req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id && requestOpen(r)).pop();
    const card = (label: Bi): Action => ({ kind: "link", href: req ? `/request/?t=${req.token}#credit-cancel` : "#credit-cancel", label: L(label) });
    const reason = L(cc.reason).replace(/[.\s]+$/, "");
    if (isImporter) return { tone: "wait",
      title: !cancelSent(s) ? inLang(tx, msg("lead.planOf.18", { bank: { code: `${bank}` }, seller: { code: `${seller}` } })) : !cancelAnswer(s) ? inLang(tx, msg("lead.planOf.19", { seller: { code: `${seller}` } }))
        : cancelAccepted(s) ? inLang(tx, msg("lead.planOf.20", { bank: { code: `${bank}` } })) : inLang(tx, msg("lead.planOf.21", { seller: { code: `${seller}` } })),
      body: !cancelSent(s) ? inLang(tx, msg("lead.planOf.22", { credit: { docType: "LC", short: true }, ref: { code: `${ck.ref}` } }), { s })
        : !cancelAnswer(s) ? inLang(tx, msg("lead.planOf.23", { bank: { code: `${bank}` }, refIn: { code: `${refIn(cancelSent(s)!.ref)}` }, until: { text: { en: until("en"), ar: until("ar"), ru: until("ru") } } }))
        : cancelAccepted(s) ? inLang(tx, msg("lead.planOf.24", { seller: { code: `${seller}` }, day: { text: { en: day(cancelAnswer(s)!.at, "en"), ar: day(cancelAnswer(s)!.at, "ar"), ru: day(cancelAnswer(s)!.at, "ru") } } }))
        : inLang(tx, msg("lead.planOf.25", { until: { text: { en: until("en"), ar: until("ar"), ru: until("ru") } } })),
      primary: message(issuer) };
    if (me.org.id === issuer) return !cancelSent(s) ? { tone: "do", title: inLang(tx, msg("lead.planOf.26", { ref: { code: `${ck.ref}` }, seller: { code: `${seller}` } })),
        body: inLang(tx, msg("lead.planOf.27", { buyer: { code: `${buyer}` }, reason: { code: `${reason}` } })),
        primary: card({ en: "Send the cancellation", ar: "أرسلوا الإلغاء", ru: "Отправить отмену" }), secondary: message(counterpart) }
      : !cancelAnswer(s) ? { tone: "wait", title: inLang(tx, msg("lead.planOf.28", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } })),
        body: inLang(tx, msg("lead.planOf.29", { refIn: { code: `${refIn(cancelSent(s)!.ref)}` } })),
        primary: message(counterpart), secondary: card({ en: "Record the outcome", ar: "سجّلوا النتيجة", ru: "Записать результат" }) }
      : { tone: "do", title: cancelAccepted(s) ? inLang(tx, msg("lead.planOf.30", { ref: { code: `${ck.ref}` } })) : inLang(tx, msg("lead.planOf.31", { ref: { code: `${ck.ref}` } })),
        body: cancelAccepted(s) ? inLang(tx, msg("lead.planOf.32", { seller: { code: `${seller}` }, day: { text: { en: day(cancelAnswer(s)!.at, "en"), ar: day(cancelAnswer(s)!.at, "ar"), ru: day(cancelAnswer(s)!.at, "ru") } } }))
          : inLang(tx, msg("lead.planOf.33", { seller: { code: `${seller}` }, replace: { code: cancelAnswer(s)!.why ? L(cancelAnswer(s)!.why!).replace(/[.\s]+$/, "") : "" }, why: { key: cancelAnswer(s)!.why ? "yes" : "no" }, until: { text: { en: until("en"), ar: until("ar"), ru: until("ru") } } })),
        primary: card({ en: "Record it", ar: "سجّلوه", ru: "Записать" }) };
    // (a seller that kept the credit ships and presents under it: its own documents lead, not the bank's record of it)
    if (me.org.id === s.exporter && cancelSent(s) && cancelAccepted(s) !== false) return !cancelAnswer(s) ? { tone: "do", title: inLang(tx, msg("lead.planOf.34", { ref: { code: `${ck.ref}` } })),
        body: inLang(tx, msg("lead.planOf.35", { bank: { code: `${bank}` }, buyer: { code: `${buyer}` }, reason: { code: `${reason}` }, until: { text: { en: until("en"), ar: until("ar"), ru: until("ru") } } })),
        primary: card({ en: "Answer", ar: "أجيبوا", ru: "Ответить" }), secondary: message(counterpart) }
      : { tone: "wait", title: inLang(tx, msg("lead.planOf.36", { bank: { code: `${bank}` } })),
        body: inLang(tx, msg("lead.planOf.37", { day: { text: { en: day(cancelAnswer(s)!.at, "en"), ar: day(cancelAnswer(s)!.at, "ar"), ru: day(cancelAnswer(s)!.at, "ru") } } })),
        primary: message(counterpart) };
  }
  // ---- a ban a body put on these goods from their origin (its circular, recorded with its reference): where the file
  // stands for the importer and its broker, whatever else is open; it is the body's to lift
  const ban = (isImporter || isBroker) && !isDeclared(s) ? s.checks.find((c) => c.key === CHECK.measures && c.state === "fail") : undefined;
  // (nothing in the file lifts it: the importer waits for the body, or cancels the file)
  if (ban) return { tone: "wait", hold: true, title: inLang(tx, msg("lead.planOf.38")),
    body: `${L(ban.detail)} ${inLang(tx, msg("lead.planOf.39"))}${isImporter ? tx(" You can also close the file.", " ويمكنكم أيضاً إغلاق الملف.", " Вы также можете закрыть досье.") : ""}`,
    primary: isBroker ? message(counterpart) : message(s.broker) };
  // ---- goods of an origin the law bars outright (a line on the invoice or the certificate of origin says so): the
  // declaration can't be approved; the supplier corrects a document that misstates it, or the importer cancels the file
  const barred = (isImporter || isBroker) && !isDeclared(s) ? s.checks.find((c) => c.key === CHECK.origin && c.state === "fail" && !c.docs.length) : undefined;
  // (the document that states it: the invoice, else the certificate of origin)
  const stating = barred && s.checklist.find((i) => (i.type === "INV" || i.type === "COO") && docIn(i));
  if (barred && isImporter) return { tone: "fix", title: inLang(tx, msg("lead.planOf.40")),
    body: `${sentence(L(barred.detail))}${inLang(tx, msg("lead.planOf.41", { part2: { text: { en: stating ? doc(stating) : "a document", ar: stating ? doc(stating) : "المستندات", ru: stating ? doc(stating) : "документ" } }, name: { code: `${name(s.exporter)}` } }))}`,
    primary: stating ? { kind: "sheet", key: stating.key, label: inLang(tx, msg("lead.planOf.42", { doc: { code: `${doc(stating)}` } })) } : message(s.exporter), ...(stating ? { secondary: message(s.exporter) } : {}) };
  if (barred) return { tone: "wait", title: inLang(tx, msg("lead.planOf.40")),
    body: `${sentence(L(barred.detail))}${inLang(tx, msg("lead.planOf.43", { name: { code: `${name(s.importer)}` } }))}`,
    primary: message(counterpart) };
  // ---- any other bar a check states (the vehicle age limit, and any bar to come): flagged where the file stands, with
  // what lifts it, taken from the check itself (types.ts Check.bars), never from a list of check names. Shipping stays
  // the importer's call (the owner, 9 November: "flag such a case"): nothing is held
  const bar = (isImporter || isBroker) && !isDeclared(s) ? s.checks.find((c) => c.state === "fail" && !!c.bars) : undefined;
  if (bar?.bars && isImporter) return { tone: "fix", title: inLang(tx, msg("lead.planOf.44")),
    body: `${sentence(L(bar.detail))}${L(bar.bars)}`,
    primary: { kind: "link", href: "#documents", label: inLang(tx, msg("lead.planOf.45")) }, secondary: message(s.exporter) };
  if (bar?.bars) return { tone: "wait", title: inLang(tx, msg("lead.planOf.44")),
    body: `${sentence(L(bar.detail))}${L(bar.bars)}`, primary: message(counterpart) };
  // ---- a goods line of the file that isn't one of Kuwait's tariff lines (the tariff check failing and naming no
  // document): nothing went back to anyone who sent one; the importer gives the line its code in the file's details, and
  // its broker waits on it (run E on Test, D351: the importer read "Every document is in" and the broker "Not ready to
  // approve yet"). A lapsed licence has its own step, once nothing else is the importer's to do (planFor's caller)
  const own = (isImporter || isBroker) && !isDeclared(s) ? s.checks.find((c) => c.key === CHECK.hs && c.state === "fail" && !c.docs.length) : undefined;
  if (own && amends(st, s, me.actor)) return { tone: "fix", title: inLang(tx, msg("lead.planOf.46")), body: sentence(L(own.detail)).trim(),
    primary: { kind: "details", label: inLang(tx, msg("lead.planOf.47")) }, ...(s.broker && s.broker !== me.org.id ? { secondary: message(s.broker) } : {}) };
  // (the file's broker classifies the goods it declares: it gives the line its code itself, or asks the importer to; the
  // owner, 10 November)
  if (own && canReclassify(st, s, me.actor)) return { tone: "fix", title: inLang(tx, msg("lead.planOf.48")), body: sentence(L(own.detail)).trim(),
    primary: { kind: "details", label: inLang(tx, msg("lead.planOf.49")) }, ...(message(counterpart) ? { secondary: message(counterpart) } : {}) };
  if (own) return { tone: "wait", title: inLang(tx, msg("lead.planOf.50", { name: { code: `${name(s.importer)}` } })), body: sentence(L(own.detail)).trim(),
    primary: message(counterpart) };
  // ---- the supplier declined the order: the importer names another supplier, or cancels the file
  const answer = orderOf(s);
  if (answer && orderAnswer(s) === "declined") {
    // the seller is done with it; whoever may change the supplier names another, or cancels the file; the rest wait
    if (me.org.id === s.exporter) return { tone: "done", title: inLang(tx, msg("lead.planOf.51", { day: { text: { en: day(answer.at, "en"), ar: day(answer.at, "ar"), ru: day(answer.at, "ru") } } })), body: `${sentence(answer.reason ?? "")}${inLang(tx, msg("lead.planOf.52"))}`, primary: message(counterpart) };
    if (amends(st, s, me.actor)) return { tone: "fix", title: inLang(tx, msg("lead.planOf.53", { name: { code: `${name(s.exporter)}` } })),
      body: `${sentence(answer.reason ?? "")}${inLang(tx, msg("lead.planOf.54"))}`,
      primary: { kind: "details", label: inLang(tx, msg("lead.planOf.55")) }, secondary: message(s.exporter) };
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.53", { name: { code: `${name(s.exporter)}` } })),
      body: inLang(tx, msg("lead.planOf.56", { name: { code: `${name(s.importer)}` } })), primary: message(counterpart) };
  }
  // ---- the supplier was removed from Sila (registered by mistake, or twice): the importer names another, whose own
  // documents are asked of it, or cancels the file
  if (s.exporter && st.orgs[s.exporter]?.removed && me.org.id !== s.exporter) {
    if (amends(st, s, me.actor)) return { tone: "fix", title: inLang(tx, msg("lead.planOf.57", { name: { code: `${name(s.exporter)}` } })),
      body: inLang(tx, msg("lead.planOf.58")),
      primary: { kind: "details", label: inLang(tx, msg("lead.planOf.55")) } };
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.57", { name: { code: `${name(s.exporter)}` } })),
      body: inLang(tx, msg("lead.planOf.59", { name: { code: `${name(s.importer)}` } })), primary: message(counterpart) };
  }
  // ---- the supplier or the broker suspended on Sila (a sanctions listing confirmed, a lapsed licence): the importer
  // decides whether to go on with it, name another or cancel; Sila leads no one to deal with it meanwhile
  const barredParty = [s.exporter, s.broker].find((o) => !!o && !!st.orgs[o]?.suspended && o !== me.org.id);
  if (barredParty && !isDeclared(s) && me.org.id !== s.exporter) {
    const why = sentence(st.orgs[barredParty]!.suspended!.reason);
    const supplier = barredParty === s.exporter;
    if (supplier ? amends(st, s, me.actor) : me.org.id === s.importer) return { tone: "fix", title: inLang(tx, msg("lead.planOf.60", { name: { code: `${name(barredParty)}` } })),
      body: `${why}${supplier ? inLang(tx, msg("lead.planOf.61")) : inLang(tx, msg("lead.planOf.62"))}`,
      primary: { kind: "details", label: supplier ? inLang(tx, msg("lead.planOf.55")) : inLang(tx, msg("lead.planOf.63")) } };
    // (its broker waits for the importer's decision; the others' own steps go on)
    if (supplier && me.org.id === s.broker) return { tone: "wait", title: inLang(tx, msg("lead.planOf.60", { name: { code: `${name(barredParty)}` } })),
      body: `${why}${inLang(tx, msg("lead.planOf.64", { name: { code: `${name(s.importer)}` } }))}`, primary: message(counterpart) };
  }
  // ---- a file the broker opened: the supplier is the importer's to name, and its request goes from it
  if (!s.exporter) {
    if (canNameSupplier(st, me.actor, s)) return { tone: "do", title: inLang(tx, msg("lead.planOf.65")),
      body: inLang(tx, msg("lead.planOf.66", { name: { text: { en: name(s.createdBy), ar: whoAr(s.createdBy) } } })),
      primary: { kind: "supplier", label: inLang(tx, msg("lead.planOf.67")) }, secondary: message(s.broker) };
    if (me.org.id === s.broker) return { tone: "wait", title: inLang(tx, msg("lead.planOf.68", { name: { code: `${name(s.importer)}` } })),
      body: inLang(tx, msg("lead.planOf.69")), primary: message(counterpart) };
  }
  // ---- the importer left the customs clearance to this company: it names the brokerage, and the importer signs its
  // appointment for the shipment (the authorisation stays the goods owner's)
  // (the brokerage it named declined: said first, with its reason)
  if (canNameBroker(s, me.actor)) { const no = brokerDeclinedOf(s);
    return { tone: "do", title: no ? inLang(tx, msg("lead.planOf.70", { name: { text: { en: name(no.org), ar: whoAr(no.org) } }, file: { code: `${s.id}` } })) : inLang(tx, msg("lead.planOf.71", { file: { code: `${s.id}` } })),
      body: `${no?.reason ? (inLang(tx, msg("lead.planOf.830", { reason: { code: `${sentences([no.reason])}` } })) + " ") : ""}${no ? inLang(tx, msg("lead.planOf.72", { name: { code: `${name(s.importer)}` } }))
        : inLang(tx, msg("lead.planOf.73", { name: { code: `${name(s.importer)}` } }))}`,
      primary: { kind: "nameBroker", label: no ? inLang(tx, msg("lead.planOf.74")) : inLang(tx, msg("lead.planOf.75")) }, secondary: message(counterpart) }; }
  // ---- what customs or an agency asks of the importer or its broker leads, whatever else the file waits on: its
  // deadline runs, and the declaration or the agency's decision waits on it (before and after the declaration alike)
  if (isImporter || (isBroker && s.broker === me.org.id)) {
    const askedOf = s.checklist.filter((i) => fromQuestion(i) && isOpen(i) && i.owner === me.org.id).sort(byDue);
    const i = askedOf[0];
    if (i) {
      const q = customsQuestions(s)?.find((x) => x.id === rowQuestion(i));
      const by = q?.org ? L(st.orgs[q.org]?.short ?? { en: "", ar: "", ru: "" }) : L(partyLabel(st, s, CUSTOMS));
      const keys = toAskOf(i) ? askedOf.filter((x) => toAskOf(x) === toAskOf(i)).map((x) => x.key) : [i.key];
      const said = rowReason(i) ? `${inLang(tx, msg("lead.planOf.76", { part2: { code: `${L(rowReason(i)!).replace(/[.。\s]+$/, "")}` } }))} ` : "";
      return { tone: "do", title: keys.length > 1 ? inLang(tx, msg("lead.planOf.77", { by: { code: `${by}` }, countOf: { text: { en: countOf("document", keys.length).en, ar: countOf("document", keys.length, "obj").ar, ru: ruOf(countOf("document", keys.length)) } } })) : inLang(tx, msg("lead.planOf.78", { by: { code: `${by}` }, askedDoc: { code: `${askedDoc(i)}` } })),
        body: `${said}${due(dueOf(i), true, i.due)}.`,
        ...(toAskOf(i) ? { primary: { kind: "passOn" as const, keys, label: keys.length > 1 ? inLang(tx, msg("lead.planOf.79", { name: { code: `${name(toAskOf(i))}` } })) : inLang(tx, msg("lead.planOf.80", { name: { code: `${name(toAskOf(i))}` } })) }, secondary: { kind: "submit" as const, key: i.key, label: inLang(tx, msg("lead.planOf.81")) } }
          : { primary: { kind: "submit" as const, key: i.key, label: inLang(tx, msg("lead.planOf.572")) } }) };
    }
    // a question in words, or a request for a document reopened after an answer in words: answered in the file's
    // conversation with the officer
    // (a document asked for that is in but not yet with whoever asked: sending it answers, below, not a question in words;
    // D258)
    const asking0 = customsQuestions(s).find((q) => questionOpen(q) && (!q.type || !s.checklist.some((x) => rowQuestion(x) === q.id
      && (isOpen(x) || (docIn(x) && !seesDoc(st, s, q.org ?? CUSTOMS, rowDocId(x)!))))));
    if (asking0) {
      const by = asking0.org ? name(asking0.org) : L(partyLabel(st, s, CUSTOMS)), last = questionThread(asking0)?.[questionThread(asking0).length - 1];
      // a document it asked the importer for, on the importer's list: said as the request it is, by its day; the broker
      // may answer in words in the file
      if (asking0.type && !last && me.org.id !== s.importer) {
        const what = lang === "en" ? `the ${lowerFirst(DOC[asking0.type].name.en)}` : DOC[asking0.type].name.ar;
        return { tone: "wait", title: inLang(tx, msg("lead.planOf.83", { by: { code: `${by}` }, name: { code: `${name(s.importer)}` }, what: { code: `${what}` } })),
          body: `${asking0.answerBy ? (inLang(tx, msg("lead.planOf.831", { answerBy: { date: asking0.answerBy } })) + " ") : ""}${inLang(tx, msg("lead.planOf.84"))}`,
          primary: { kind: "link", href: "#questions", label: inLang(tx, msg("lead.planOf.85")) } };
      }
      return { tone: "do", title: inLang(tx, msg("lead.planOf.86", { by: { code: `${by}` } })), body: inLang(tx, msg("lead.planOf.87", { ended: { code: `${ended(L(last?.text ?? asking0.text))}` } })),
        primary: { kind: "link", href: "#questions", label: inLang(tx, msg("lead.planOf.15")) } };
    }
  }
  // ---- under a credit, the broker's request on a document presented to the bank: the importer decides what is done
  // about it (asks the seller, or answers its broker on the row; manual run E5, D854)
  const brokerAsks = isImporter ? s.checklist.find((i) => canAnswerBrokerAsk(st, me.actor, s, i)) : undefined;
  if (brokerAsks && s.broker) {
    const ask = brokerRequest(brokerAsks)!, said = L(ask.reason).replace(/[.。\s]+$/, "");
    return { tone: "do", title: inLang(tx, msg("lead.planOf.brokerAsks", { by: { code: `${name(s.broker)}` }, doc: { code: `${doc(brokerAsks)}` } })),
      body: inLang(tx, msg("lead.planOf.76", { part2: { code: `${said}` } })),
      primary: canAskSellerFor(st, me.actor, s, brokerAsks) ? { kind: "askSeller", key: brokerAsks.key, label: inLang(tx, msg("lead.planOf.brokerAsks.seller", { name: { code: `${name(brokerAsks.owner)}` } })) } : { kind: "link", href: "#documents", label: inLang(tx, msg("lead.planOf.brokerAsks.answer", { name: { code: `${name(s.broker)}` } })) } };
  }
  // (by land there is none: the truck delivers)
  const agentName = s.agent ? name(s.agent) : hasAgent(s.mode) ? L(agentOf(me.st, s)) : "";
  // (as the subject of an Arabic sentence: its part on the file, then its name)
  const agentWho = s.agent ? whoAr(s.agent) : agentName;
  // the bank's shipping guarantee the delivery order is issued against, while it stands (the broker isn't told the bank)
  const sg = guaranteeStanding(s);
  const sgBank = sg?.bank ? name(sg.bank) : isImporter ? inLang(tx, msg("lead.planOf.88")) : inLang(tx, msg("lead.planOf.89", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }));
  // (offered to the importer while it waits on its bank for the original bills, the goods in)
  // (in place of a message: the goods waiting at the port come first; a bank's link to the file stays)
  const offerGuarantee = (p: Plan): Plan => ((!p.secondary || p.secondary.kind === "message") && canRecordGuarantee(st, s, me.actor)
    ? { ...p, secondary: { kind: "guarantee", label: inLang(tx, msg("lead.planOf.90")) } } : p);
  // (the bank's shipping guarantee where it stands, said once for every screen: bills.ts)
  const againstSg = sg ? ` ${L(guaranteeLine(st, s, me.org.id)!)}` : "";

  // ---- a field Sila read with low confidence on a document this company uploaded: it confirms what its document says
  const read = st.reviews.find((r) => r.shipment === s.id && r.state === "open" && st.docs[r.doc]?.submittedBy === me.org.id);
  if (read) {
    const f = L(readField(read.field)), on = L(docOn(s, st.docs[read.doc].type));
    return { tone: "do", title: inLang(tx, msg("lead.planOf.91", { f: { code: `${f}` }, part2: { text: { en: lowerFirst(on), ar: on } } })),
      body: inLang(tx, msg("lead.planOf.92", { read: { code: `${read.read}` }, confidence: { code: `${read.confidence}` } })),
      primary: { kind: "confirm", review: read.id, label: inLang(tx, msg("lead.planOf.93", { read: { code: `${read.read}` } })) }, secondary: { kind: "link", href: "#documents", label: inLang(tx, msg("lead.planOf.94")) } };
  }

  // ---- the delivery order, when the shipping agent issues it into the file
  const dlv = s.checklist.find((i) => i.type === "DO");
  const blItem = billRow(s);
  const bl = rowDoc(st, blItem);
  /**
   * The importer holding an active eBL surrenders it for the delivery order: to the shipping agent at the port once it
   * is on Sila, else to the line that issued it (parties.ts surrenderee). Once the goods have arrived the goods wait on
   * it, so it leads the importer's list, ahead of documents still to send and whatever stage the declaration is at (the
   * owner, 2 November: the importer was told there was nothing to do). An eBL asked to be amended waits for its issuer.
   */
  const surrenderCard = (): Plan | undefined => {
    const e = eblOf(bl);
    if (!isImporter || s.mode !== "sea" || !e || !holdsActiveEbl(bl, me.org.id) || billAmendingDoc(s, bl?.id)) return undefined;
    if (!dlv || !isOpen(dlv) || !isActionable(dlv, s, now) || ownFix) return undefined;
    const title = inLang(tx, msg("lead.planOf.95", { order: { docType: "DO" } }), { s });
    const line = name(e.carrier);
    // the last surrender refused (its charges unpaid, a hold): who refused it and why lead, then the surrender again,
    // to the same party once it is put right (R22e: the holder was asked to surrender as if nothing had happened)
    const last = lastEblStep(bl, "surrendered");
    if (last?.code === "SREJ" && last.by) {
      const by = name(last.by), why = (last.note ?? "").replace(/[.\s]+$/, "");
      return { tone: "fix", title: inLang(tx, msg("lead.planOf.96", { by: { code: `${by}` } })),
        body: inLang(tx, msg("lead.planOf.97", { order: { docType: "DO" }, why: { code: why ? `${why}` : "" } }), { s }),
        primary: { kind: "surrender", doc: bl!.id, label: inLang(tx, msg("lead.planOf.98", { by: { code: `${by}` } })) }, secondary: message(last.by) };
    }
    if (!s.agent) return { tone: "do", title,
      body: inLang(tx, msg("lead.planOf.99", { line: { code: `${line}` } })),
      primary: { kind: "surrender", doc: bl!.id, label: inLang(tx, msg("lead.planOf.100", { line: { code: `${line}` } })) }, secondary: { kind: "details", label: inLang(tx, msg("lead.planOf.101")) } };
    // an eBL passes only between companies on Sila: with the agent not on it, the surrender goes to the line that issued
    // it, which has its agent release the goods (as on CargoX, where the carrier takes the surrender)
    if (!st.orgs[s.agent]?.member) return { tone: "do", title,
      body: tx(`You hold title to the goods. ${agentName} isn't on Sila, so surrender the eBL to ${line}, which issued it, and ${line} has ${agentName} issue the delivery order.`, `الملكية لديكم. ولأن ${agentWho} غير مسجّل في صلة، سلّموا سند الشحن إلى ${line} الذي أصدره، فيطلب من ${agentName} إصدار إذن التسليم.`, `Право собственности на товары у вас. ${agentName} нет в Sila, поэтому сдайте электронный коносамент линии ${line}, которая его выдала, и ${line} поручит компании ${agentName} выдать деливери-ордер.`),
      primary: { kind: "surrender", doc: bl!.id, label: inLang(tx, msg("lead.planOf.100", { line: { code: `${line}` } })) }, secondary: message(s.agent) };
    return { tone: "do", title,
      body: inLang(tx, msg("lead.planOf.102", { order: { docType: "DO" }, agentName: { code: `${agentName}` } }), { s }),
      primary: { kind: "surrender", doc: bl!.id, label: inLang(tx, msg("lead.planOf.100", { line: { code: `${agentName}` } })) }, secondary: message(s.agent) };
  };
  // ---- the importer or broker, when the delivery order is the shipping agent's
  // (after anything that is the viewer's own to send or fix)
  // the importer: the original bills of lading, wherever they travel, before the ship arrives
  // ---- paid through the banks: the documents presented to the importer's bank, and what the bank recorded
  // (a set presented again in place of a refused one is the one that stands, whatever the clock says)
  const atBank = s.bank ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0] : undefined;
  const bankName = s.bank ? name(s.bank) : "";
  const lastAct = actsOf(atBank)?.[actsOf(atBank)!.length - 1];
  // under a credit, the last day to present (corrected documents too), while it hasn't passed
  const presentLast = s.payment === "lc" ? presentBy(st, s) : undefined;
  const again = presentLast && kwDay(new Date(now).toISOString()) <= kwDay(presentLast) ? presentLast : undefined;
  // the importer's bank isn't on Sila: what releases the documents, at the bank, and the record of it here
  const outsideBank = (): Plan => {
    const da = s.collection === "da";
    // what the bank does, and what releases the documents to the importer
    const what = s.payment === "lc" ? inLang(tx, msg("lead.planOf.104", { credit: { docType: "LC" } }), { s })
      : da ? inLang(tx, msg("lead.planOf.105", { draft: { docType: "BOE" } }), { s })
      : inLang(tx, msg("lead.planOf.106"));
    // (named for a collection it hasn't answered on Sila yet: it may still take it on there; a bank that issued the
    // credit, or took the file, from its link works on it there too: it isn't told it isn't on Sila)
    const lead = s.payment === "cad" && !collectingOf(s) ? inLang(tx, msg("lead.planOf.107", { part2: { text: { en: da ? "accept the bill of exchange" : "pay", ar: da ? "اقبلوا الكمبيالة" : "ادفعوا", ru: da ? "акцептовать переводной вексель" : "оплатить" } } }))
      : bankJoined(st, s, s.bank!) ? what
      : `${inLang(tx, msg("lead.planOf.108"))} ${what}`;
    return offerGuarantee({ tone: "do", title: s.payment === "lc" ? inLang(tx, msg("lead.planOf.109", { bankName: { code: `${bankName}` } })) : da ? inLang(tx, msg("lead.planOf.110", { bankName: { code: `${bankName}` } })) : inLang(tx, msg("lead.planOf.111", { bankName: { code: `${bankName}` } })),
      // (the declaration waits for the bank's release only until the bank's shipping guarantee frees the goods: then
      // it goes ahead on the copies, and the release is the original's way to the agent, manual run 13, M151)
      body: sg ? `${lead} ${inLang(tx, msg("lead.planOf.112.sg"))}${againstSg}` : `${lead} ${inLang(tx, msg("lead.planOf.112", { broker: { code: `${broker}` } }))}`,
      primary: { kind: "bankRelease", label: inLang(tx, msg("lead.planOf.113")) }, secondary: bankLink() ?? message(s.bank) });
  };
  // the bank's link to the file while the bank hasn't joined it: Sila doesn't e-mail it, the importer sends it
  const bankLink = (bank = s.bank): Action | undefined => {
    const r = isImporter && bank && !bankJoined(st, s, bank) ? st.requests.filter((x) => x.shipment === s.id && x.to === bank && requestOpen(x) && !!x.token).pop() : undefined;
    return r ? { kind: "share", request: r.id, label: inLang(tx, msg("lead.planOf.114")) } : undefined;
  };
  // a bank working on Sila that goes quiet holds nothing: the importer records its release from its notice, as an aside
  const bankPlan = (): Plan | undefined => {
    const p = bankPlanOf();
    if (!p) return p;
    // (financed by the bank, the importer's step says what settling with it means: sign the trust receipt, or agree the sale)
    return p.tone === "wait" && canRecordBankReleaseFromNotice(st, s, me.actor) ? { ...p, secondary: { kind: "bankRelease", label: inLang(tx, msg("lead.planOf.115")) } } : offerGuarantee(p);
  };
  // the financing the bank granted, in one sentence for the importer settling with it
  const financedLine = () => {
    const a = financingAnswer(s)!, due = a.due ? (" " + inLang(tx, msg("lead.planOf.785", { dueAt: { date: a.due } }))) : "";
    return financingKind(s) === "trust_receipt"
      ? inLang(tx, msg("lead.planOf.116", { refIn: { code: `${refIn(a.ref)}` }, due: { code: `${due}` } }))
      : inLang(tx, msg("lead.planOf.117", { refIn: { code: `${refIn(a.ref)}` }, part2: { text: { en: due || " later", ar: due, ru: due || " позже" } } }));
  };
  const bankPlanOf = (): Plan | undefined => {
    // done once the bank released the documents, or (with an eBL) once title came on from the bank to the importer
    const fromBank = eblPassed(bl, s.bank, s.importer, "endorsed");
    // (and once the bank's last act is in: the documents released or accepted against, paid at maturity, dishonoured, or
    // sent back; URC 522 Art. 26, UCP 600 Art. 16(c)(iii)(c))
    // (against acceptance, the accepted draft is still the importer's to pay when it falls due: URC 522 Art. 26(c)(iii))
    const owesDraft = s.payment === "cad" && s.collection === "da" && lastAct?.kind === "accepted";
    if (!isImporter || !atBank) return undefined;
    // under Murabaha it took delivery against the bank's shipping guarantee as the bank's agent: the goods are the bank's
    // until it sells them to it (a bank not on Sila sells outside it, and the importer records the sale from the contract)
    if (collectedForBank(s)) return canRecordSale(st, s, me.actor) && !bankJoined(st, s, s.bank!)
      ? { tone: "do", title: inLang(tx, msg("lead.planOf.118", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } } })),
        body: inLang(tx, msg("lead.planOf.119")),
        primary: { kind: "link" as const, href: `/trade/shipment/?id=${s.id}#financing`, label: inLang(tx, msg("lead.planOf.120")) } }
      : { tone: "wait", title: inLang(tx, msg("lead.planOf.121", { bankName: { code: `${bankName}` } })),
        body: inLang(tx, msg("lead.planOf.122")),
        secondary: message(s.bank) };
    // released in the bank's own system, as the importer recorded: nothing more at the bank
    if (bankReleaseOf(s)) return undefined;
    // a bank not on Sila that has recorded nothing on its link works in its own system: the importer settles with it there,
    // and records its release here under the bank's reference
    if (canRecordBankRelease(st, s, me.actor)) return outsideBank();
    // a credit's refused documents went back to the seller: nothing is due under that presentation; it may present
    // corrected documents while the credit allows (UCP 600 Art. 16(c)(iii)(c), 14(c))
    if (s.payment === "lc" && lastAct?.kind === "returned") return { tone: "wait", title: inLang(tx, msg("lead.planOf.123", { bankName: { code: `${bankName}` }, name: { code: `${name(s.exporter)}` } })),
      body: `${(inLang(tx, msg("lead.planOf.884", { ref: { code: lastAct.ref ? `${lastAct.ref}` : "" } })) + " ")}${again ? inLang(tx, msg("lead.planOf.124", { day: { text: { en: day(again, "en"), ar: day(again, "ar"), ru: day(again, "ru") } } })) : inLang(tx, msg("lead.planOf.125"))}`,
      primary: message(s.exporter), secondary: message(s.bank) };
    // a collection ended unpaid: the documents went back to the seller, or the accepted draft went unpaid at maturity
    // (the sale off: the file closes now, or, while its eBL is live, once its holder ends it: policy.ts eblLive)
    // (its holder by its part where the step's title names it: the seller, the bank; D570)
    const live = eblLive(st, s), holder = eblHolderOf(live), keeps = !holder ? "" : holder === s.exporter ? inLang(tx, msg("lead.planOf.126")) : holder === s.bank ? inLang(tx, msg("lead.planOf.127")) : name(holder);
    const offWhenEbl = { en: `If the sale is off, the file can be closed once ${keeps}, which holds the eBL, ends it: surrendered to the line, or replaced by paper originals from the line.`,
      ar: `وإن أُلغي البيع فيمكن إغلاق الملف بعد أن ينهي ${keeps}، حامل سند الشحن الإلكتروني، السند: بتسليمه إلى الخط، أو باستبداله بأصول ورقية يصدرها الخط.`, ru: `Если сделка не состоится, досье можно закрыть, когда ${keeps}, держатель электронного коносамента, прекратит его: сдаст линии или заменит бумажными оригиналами от линии.` };
    // (the goods consigned to the bank, which keeps them for the seller: the file stays open until it releases them;
    // policy.ts bankKeepsGoods, owner, 13 November)
    if (s.payment === "cad" && lastAct?.kind === "returned" && !actsOf(atBank)?.some((x) => x.kind === "accepted") && bankKeepsGoods(st, s)) return { tone: "wait",
      title: inLang(tx, msg("lead.planOf.128", { bankName: { code: `${bankName}` }, name: { code: `${name(s.exporter)}` } })),
      body: inLang(tx, msg("lead.planOf.129", { ref: { code: lastAct.ref ? `${lastAct.ref}` : "" }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, protestedEn: { text: { en: protestedEn(s, lastAct), ar: protestedAr(s, lastAct), ru: protestedRu(s, lastAct) } } })),
      primary: message(s.exporter) };
    if (s.payment === "cad" && lastAct?.kind === "returned" && !actsOf(atBank)?.some((x) => x.kind === "accepted")) return { tone: live ? "wait" : "fix", ...(live ? {} : { offline: true }), title: inLang(tx, msg("lead.planOf.128", { bankName: { code: `${bankName}` }, name: { code: `${name(s.exporter)}` } })),
      body: live ? inLang(tx, msg("lead.planOf.130", { ref: { code: lastAct.ref ? `${lastAct.ref}` : "" }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, protestedEn: { text: { en: protestedEn(s, lastAct), ar: protestedAr(s, lastAct), ru: protestedRu(s, lastAct) } }, offWhenEbl: { text: offWhenEbl } }))
        : inLang(tx, msg("lead.planOf.131", { ref: { code: lastAct.ref ? `${lastAct.ref}` : "" }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, protestedEn: { text: { en: protestedEn(s, lastAct), ar: protestedAr(s, lastAct), ru: protestedRu(s, lastAct) } } })), primary: message(s.exporter), secondary: message(s.bank) };
    // released to the importer itself on the seller's instruction: it has the documents, as on payment, and clears the goods
    if (s.payment === "cad" && instructionOf(atBank)?.drawee && actsOf(atBank)?.some((x) => x.kind === "delivered")) return undefined;
    // released to another party the seller named: the collection with this importer has ended
    // (released against the other party's payment, the bank still remits the proceeds to the seller: the file stays open
    // until it has, then the importer cancels it if the sale is off)
    if (s.payment === "cad" && actsOf(atBank)?.some((x) => x.kind === "delivered")) { const d = actsOf(atBank)!.find((x) => x.kind === "delivered")!; const done = !!bankSettledAt(s) && !live; return { tone: done ? "fix" : "wait", ...(done ? { offline: true } : {}), title: inLang(tx, msg("lead.planOf.132", { bankName: { code: `${bankName}` } })),
      body: inLang(tx, msg("lead.planOf.133", { owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } }, part2: { code: `${instructionOf(atBank)?.to ?? ""}` }, refIn: { code: `${refIn(d.ref)}` }, day: { text: { en: day(d.at, "en"), ar: day(d.at, "ar"), ru: day(d.at, "ru") } }, part3: { text: { en: holdReleased(s)?.to ? ", and the goods consigned to the bank went with them" : "", ar: holdReleased(s)?.to ? "، وذهبت معها البضاعة المرسلة إلى البنك" : "", ru: holdReleased(s)?.to ? ", и вместе с ними — товары, отправленные в адрес банка" : "" } }, part4: { text: { en: live ? offWhenEbl.en : done ? "If the sale is off, close the file." : "If the sale is off, close the file once the bank has remitted the proceeds to the seller.", ar: live ? offWhenEbl.ar : done ? "وإن أُلغي البيع فأغلقوا الملف." : "وإن أُلغي البيع فأغلقوا الملف بعد أن يحوّل البنك الحصيلة إلى المورد.", ru: live ? ruOf(offWhenEbl) : done ? "Если сделка отменена, закройте досье." : "Если сделка отменена, закройте досье после того, как банк перечислит выручку продавцу." } } })), primary: message(s.exporter), secondary: message(s.bank) }; }
    // (held on the seller's instruction while the importer may still pay it: its step, until it marks it paid)
    const held = s.payment === "cad" && lastAct?.kind === "dishonoured" && unpaidInstructionKind(atBank) === "hold" ? maturityAnswer(atBank) : undefined;
    if (held?.pay && held.at >= lastAct!.at) return { tone: "wait", title: inLang(tx, msg("lead.planOf.134", { bankName: { code: `${bankName}` } })), body: inLang(tx, msg("lead.planOf.135", { day: { text: { en: day(held.on ?? held.at, "en"), ar: day(held.on ?? held.at, "ar"), ru: day(held.on ?? held.at, "ru") } } })), primary: message(s.bank) };
    if (s.payment === "cad" && lastAct?.kind === "dishonoured" && unpaidInstructionKind(atBank) === "hold") return { tone: "do", title: inLang(tx, msg("lead.planOf.136", { bankName: { code: `${bankName}` } })),
      body: inLang(tx, msg("lead.planOf.137", { refIn: { code: `${refIn(lastAct.ref)}` }, name: { code: `${name(s.exporter)}` } })),
      primary: { kind: "link", href: bankSetHref(me, s, atBank.id), label: inLang(tx, msg("lead.planOf.138")) }, secondary: message(s.bank) };
    // the accepted draft gone back to the seller, protested where it instructed: the importer holds the documents and the
    // goods on its acceptance, and the seller pursues the draft with it outside Sila (URC 522 Art. 24, 26)
    if (s.payment === "cad" && lastAct?.kind === "returned" && actsOf(atBank)?.some((x) => x.kind === "dishonoured")) {
      const protest = lastAct.protested || instructionKind(atBank) === "protest" || (!instructionOf(atBank) && s.collectionTerms?.protest);
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.139", { name: { code: `${name(s.exporter)}` } })),
        body: inLang(tx, msg("lead.planOf.140", { bankName: { code: `${bankName}` }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, part2: { text: { en: protest ? ", protested" : "", ar: protest ? " مع الاحتجاج" : "", ru: protest ? ", с протестом" : "" } }, ref: { code: lastAct.ref ? `${lastAct.ref}` : "" } })),
        primary: message(s.exporter) };
    }
    if (s.payment === "cad" && lastAct?.kind === "dishonoured") return { tone: "wait", title: inLang(tx, msg("lead.planOf.141")),
      body: inLang(tx, msg("lead.planOf.142", { bankName: { code: `${bankName}` }, refIn: { code: `${refIn(lastAct.ref)}` }, name: { code: `${name(s.exporter)}` } })), primary: message(s.exporter) };
    if ((lastAct && ["released", "accepted", "paid", "dishonoured", "returned", "remitted"].includes(lastAct.kind) && !owesDraft) || (fromBank && !owesDraft)) return undefined;
    const ref = lastAct ? `${refIn(lastAct.ref)}` : "";
    // the originals on their way to the bank: it examines or presents nothing before it holds them
    // (the eBL with the bank already, passed before the presentation: what it waits for is the paper originals)
    const eblWithBank = eblHeldBy(st, s, s.bank);
    if (!lastAct && !receivedOf(atBank) && eblOnFile(st, s) && !eblWithBank) return { tone: "wait", title: inLang(tx, msg("lead.planOf.143", { bankName: { code: `${bankName}` } })),
      body: inLang(tx, msg("lead.planOf.144", { name: { code: `${name(s.exporter)}` }, part2: { text: { en: s.payment === "lc" ? "The bank examines them once it holds the eBL, and records its decision here." : "The bank presents them to you once it holds the eBL.", ar: s.payment === "lc" ? "يفحصها البنك حين يصل إليه سند الشحن الإلكتروني، ويسجّل قراره هنا." : "يقدّمها البنك إليكم حين يصل إليه سند الشحن الإلكتروني.", ru: s.payment === "lc" ? "Банк проверяет их, когда получит электронный коносамент, и записывает здесь свое решение." : "Банк предъявляет их вам, когда получит электронный коносамент." } } })), primary: message(s.bank) };
    if (!lastAct && !receivedOf(atBank)) { const sent = setOriginalsSent(atBank); return { tone: "wait", title: inLang(tx, msg("lead.planOf.145", { bankName: { code: `${bankName}` } })),
      body: `${sent ? (inLang(tx, msg("lead.planOf.885", { exporter: { code: `${name(s.exporter)}` }, courier: { code: `${sent.courier ?? ""}` }, at: { date: sent.at }, ref: { code: sent.ref ? `${sent.ref}` : "" } })) + " ") : (inLang(tx, msg("lead.planOf.833", { exporter: { code: `${name(s.exporter)}` } })) + " ")}${s.payment === "lc"
        ? inLang(tx, msg("lead.planOf.146"))
        : inLang(tx, msg("lead.planOf.147"))}`, primary: message(s.bank) }; }
    if (!lastAct) return s.payment === "lc"
      ? { tone: "wait" as const, title: inLang(tx, msg("lead.planOf.148", { bankName: { code: `${bankName}` } })), body: inLang(tx, msg("lead.planOf.149", { name: { code: `${name(s.exporter)}` }, day: { text: { en: day(presentedOn(atBank), "en"), ar: day(presentedOn(atBank), "ar"), ru: day(presentedOn(atBank), "ru") } } })), primary: message(s.bank) }
      : { tone: "wait", title: inLang(tx, msg("lead.planOf.150", { bankName: { code: `${bankName}` } })), body: inLang(tx, msg("lead.planOf.151", { name: { code: `${name(s.exporter)}` }, day: { text: { en: day(presentedOn(atBank), "en"), ar: day(presentedOn(atBank), "ar"), ru: day(presentedOn(atBank), "ru") } }, part2: { text: { en: s.collection === "da" ? "acceptance of the bill of exchange" : "payment", ar: s.collection === "da" ? "لقبول الكمبيالة" : "للسداد", ru: s.collection === "da" ? "акцепта переводного векселя" : "оплаты" } } })), primary: message(s.bank) };
    if (lastAct.kind === "discrepant") {
      // (the documents the bank sent back for correction, said as that: the notice's discrepancies may lie elsewhere, a
      // late shipment or a late presentation, which no document corrects; manual run E5 read "The discrepancies are in
      // the commercial invoice" over a late shipment)
      const back = (lastAct.docs ?? []).filter((id) => !!st.docs[id]);
      // the applicant's answer is a signed instruction to its bank on the set (UCP 600, Art. 16 (b)); the bank decides.
      // It is asked only while the bank holds the documents for it: returning them, or acting on the presenter's
      // earlier instructions, the bank doesn't wait on a waiver
      const answered = waiverOf(atBank), asked = !answered && canAnswerWaiver(st, s, me.actor, atBank);
      const corrected = again ? inLang(tx, msg("lead.planOf.152", { day: { text: { en: day(again, "en"), ar: day(again, "ar"), ru: day(again, "ru") } } })) : "";
      const said = `${sentence(lastAct.note ?? "")}${back.length ? (inLang(tx, msg("lead.planOf.sentBack", { who: { key: "it" }, bank: { code: `${bankName}` }, docs: { list: back.map((id) => ({ docType: st.docs[id]!.type })) }, seller: { code: `${name(s.exporter)}` } }), { s }) + " ") : ""}`;
      const openSet = { kind: "link" as const, href: bankSetHref(me, s, atBank.id), label: inLang(tx, msg("lead.planOf.153")) };
      if (answered) return { tone: "wait", title: inLang(tx, msg("lead.planOf.154", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } } })),
        body: `${said}${waives(atBank) ? inLang(tx, msg("lead.planOf.155", { day: { text: { en: day(answered.at, "en"), ar: day(answered.at, "ar"), ru: day(answered.at, "ru") } } }))
          : `${inLang(tx, msg("lead.planOf.156", { day: { text: { en: day(answered.at, "en"), ar: day(answered.at, "ar"), ru: day(answered.at, "ru") } } }))} ${corrected}`}`.trim(),
        primary: openSet, secondary: message(s.bank) };
      if (!asked) return { tone: "wait", title: inLang(tx, msg("lead.planOf.157", { bankName: { code: `${bankName}` } })),
        body: `${said}${lastAct.disposal ? sentence(L(DISPOSAL[lastAct.disposal])) : ""}${corrected}`.trim(), primary: openSet, secondary: message(s.bank) };
      return { tone: "fix", title: inLang(tx, msg("lead.planOf.158", { bankName: { code: `${bankName}` } })),
        body: `${said}${lastAct.ref ? (inLang(tx, msg("lead.planOf.834", { ref: { code: `${lastAct.ref}` } })) + " ") : ""}${again ? inLang(tx, msg("lead.planOf.159", { name: { code: `${name(s.exporter)}` }, day: { text: { en: day(again, "en"), ar: day(again, "ar"), ru: day(again, "ru") } } })) : inLang(tx, msg("lead.planOf.160"))}`,
        primary: { ...openSet, label: inLang(tx, msg("lead.planOf.161")) }, secondary: message(s.bank) };
    }
    // a credit's complying documents: the bank honoured them, and the importer settles with it to take them up (UCP 600
    // Art. 7, 13; its credit application), at the bank as its facility there provides, never in Sila; it records it here
    const openDocs = { kind: "link" as const, href: bankSetHref(me, s, atBank.id), label: inLang(tx, msg("lead.planOf.138")) };
    const yours = (x?: { ref?: string }) => (x?.ref ? inLang(tx, msg("lead.planOf.162", { ref: { code: `${x.ref}` } })) : "");
    const goodsToo = bankHoldOf(s) ? tx(" and the goods consigned to it", " والبضاعة المرسلة إليه", " и товары, отгруженные на его имя") : "";
    const adv = adviceOf(atBank), theBank = { en: "the bank", ar: "البنك", ru: "банк" };
    const paid = (x: { on?: string; at: string; ref?: string }) => inLang(tx, msg("lead.planOf.163", { day: { text: { en: day(x.on ?? x.at, "en"), ar: day(x.on ?? x.at, "ar"), ru: day(x.on ?? x.at, "ru") } }, yours: { code: `${yours(x)}` } }));
    // no advice yet: the importer waits for the bank's own document
    const noAdvice = { tone: "wait" as const, title: inLang(tx, msg("lead.planOf.164", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } }, requestName: { text: requestName(s) } })), body: inLang(tx, msg("lead.planOf.165", { requestName: { text: requestName(s) } })), primary: openDocs, secondary: message(s.bank) };
    if (lastAct.kind === "complying") {
      const said = atBank.drawee;
      // financed by the bank, the importer pays nothing now: it signs the bank's trust receipt, or agrees its Murabaha sale
      const fin = financingGranted(s) ? financingKind(s) : undefined;
      const settled = (x: { on?: string; at: string; ref?: string }) => inLang(tx, msg("lead.planOf.166", { day: { text: { en: day(x.on ?? x.at, "en"), ar: day(x.on ?? x.at, "ar"), ru: day(x.on ?? x.at, "ru") } }, yours: { code: `${yours(x)}` } }));
      if (said?.pay) return { tone: "wait", title: inLang(tx, msg("lead.planOf.167", { bankName: { code: `${bankName}` } })), body: inLang(tx, msg("lead.planOf.168", { part2: { code: `${(fin ? settled : paid)(said)}` }, goodsToo: { code: `${goodsToo}` } })), primary: openDocs, secondary: message(s.bank) };
      if (!adv) return noAdvice;
      const title = fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.169", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } }, adviceTotal: { code: `${adviceTotal(adv)}` } }))
        : fin === "murabaha" ? inLang(tx, msg("lead.planOf.170", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } } }))
        : inLang(tx, msg("lead.planOf.171", { adviceTotal: { code: `${adviceTotal(adv)}` }, bankName: { code: `${bankName}` } }));
      return { tone: "do", title, body: `${actsOf(atBank)?.some((x) => x.kind === "discrepant") ? (inLang(tx, msg("lead.planOf.835", { ref: { code: `${ref}` } })) + " ") : (inLang(tx, msg("lead.planOf.836", { ref: { code: `${ref}` } })) + " ")}${fin ? financedLine() : L(adviceLine(adv, theBank))} ${fin === "murabaha" ? inLang(tx, msg("lead.planOf.172")) : fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.173")) : inLang(tx, msg("lead.planOf.174"))}`, primary: { ...openDocs, label: fin === "murabaha" ? inLang(tx, msg("lead.planOf.175")) : fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.176")) : inLang(tx, msg("lead.planOf.177")) }, secondary: message(s.bank) };
    }
    // against acceptance: the accepted draft falls due; the importer pays it at the bank then (a week ahead, it is its step)
    if (owesDraft) {
      const due = collectionDue(st, atBank), matures = maturityOf(atBank), said = maturityAnswer(atBank);
      if (said?.pay) return { tone: "wait", title: inLang(tx, msg("lead.planOf.134", { bankName: { code: `${bankName}` } })), body: inLang(tx, msg("lead.planOf.178", { paid: { code: `${paid(said)}` } })), primary: openDocs };
      if (said) return { tone: "wait", title: inLang(tx, msg("lead.planOf.179")), body: `${sentence(said.reason ?? "")}${inLang(tx, msg("lead.planOf.180", { bankName: { code: `${bankName}` }, name: { code: `${name(s.exporter)}` } }))}`, primary: openDocs, secondary: message(s.bank) };
      const soon = !!matures && Date.parse(matures) - now <= 7 * DAY;
      return { tone: soon ? "do" : "wait", title: soon ? inLang(tx, msg("lead.planOf.181", { due: { code: due ? `${due}` : "" }, matures: { date: matures } }))
        : draftAccepted(tx, due, atBank!),
        body: inLang(tx, msg("lead.planOf.182", { bankName: { code: `${bankName}` }, ref: { code: `${ref}` } })), primary: openDocs, secondary: message(s.bank) };
    }
    // a collection presented to the importer (URC 522): what the bank asks of it, for which documents. It pays at the
    // bank (or signs its acceptance on the draft there), never in Sila, and records it here; the bank confirms it and
    // releases the documents, as its own act
    const da = s.collection === "da", due = collectionDue(st, atBank), said = atBank.drawee, seller = name(s.exporter);
    const docsOf = tx(`${owns(seller)} ${countOf("document", atBank.docs.length).en}`, `مستندات ${seller}`, `документы компании ${seller}: ${ruOf(countOf("document", atBank.docs.length))}`);
    // (an eBL switched to paper is no longer endorsed: its paper originals are among the documents released, R22b)
    const ebl = isEbl(bl) && !eblBackOnPaper(bl) ? tx(", endorsing the eBL to you", " ويظهّر سند الشحن الإلكتروني إليكم", ", индоссировав вам электронный коносамент") : "";
    // financed by the bank against payment, the importer pays nothing now: it agrees the bank's Murabaha sale, or signs its
    // trust receipt, and the bank releases the documents against it
    const fin = da ? undefined : financedBy(s);
    if (fin && said?.pay) return { tone: "wait", title: inLang(tx, msg("lead.planOf.167", { bankName: { code: `${bankName}` } })),
      body: fin === "murabaha" ? inLang(tx, msg("lead.planOf.183", { day: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } }, yours: { code: `${yours(said)}` }, ebl: { code: `${ebl}` } }))
        : inLang(tx, msg("lead.planOf.184", { day: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } }, yours: { code: `${yours(said)}` }, ebl: { code: `${ebl}` } })),
      primary: openDocs, secondary: message(s.bank) };
    if (said?.pay) return { tone: "wait", title: da ? inLang(tx, msg("lead.planOf.185", { bankName: { code: `${bankName}` } })) : inLang(tx, msg("lead.planOf.186", { bankName: { code: `${bankName}` } })),
      body: da ? inLang(tx, msg("lead.planOf.187", { due: { code: due ? `${due}` : "" }, day: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } }, ebl: { code: `${ebl}` } }))
        : inLang(tx, msg("lead.planOf.188", { paid: { code: `${paid(said)}` }, ebl: { code: `${ebl}` } })),
      primary: openDocs, secondary: message(s.bank) };
    if (lastAct.kind === "unpaid") return { tone: "wait", title: da ? inLang(tx, msg("lead.planOf.189", { bankName: { code: `${bankName}` } })) : inLang(tx, msg("lead.planOf.190", { bankName: { code: `${bankName}` } })),
      body: `${inLang(tx, msg("lead.planOf.191", { part2: { text: { en: `${lastAct.ref ? `Reference ${lastAct.ref}.` : ""}`, ar: `${lastAct.ref ? `المرجع ${lastAct.ref}.` : ""}`, ru: `${lastAct.ref ? `Номер ${lastAct.ref}.` : ""}` } } }))} ${lastAct.note ? sentence(lastAct.note) : ""}${inLang(tx, msg("lead.planOf.192", { seller: { code: `${seller}` }, part2: { text: { en: da ? "accept the draft" : "pay", ar: da ? "قبول الكمبيالة" : "السداد", ru: da ? "акцептовать тратту" : "оплатить" } } }))}`,
      primary: openDocs, secondary: message(s.bank) };
    if (said) return { tone: "wait", title: da ? inLang(tx, msg("lead.planOf.193")) : inLang(tx, msg("lead.planOf.194")),
      body: `${sentence(said.reason ?? "")}${tx(`${bankName} records it and tells ${seller}. You can still ${da ? "accept the draft" : "pay"} at the bank while it holds the documents.`, `يسجّل البنك ذلك ويبلغ ${seller}. ويمكنكم ${da ? "قبول الكمبيالة" : "السداد"} لدى البنك ما دام يحتفظ بالمستندات.`, `${bankName} записывает это и сообщает компании ${seller}. Пока банк держит документы, вы еще можете ${da ? "акцептовать тратту" : "оплатить"} в банке.`)}`,
      primary: openDocs, secondary: message(s.bank) };
    if (!adv) return noAdvice;
    const anew = (actsOf(atBank) ?? []).some((x) => x.kind === "unpaid") ? tx(`Presented again on ${owns(seller)} new terms. `, `قُدّمت مجدداً بشروط ${seller} الجديدة. `, `Представлено повторно на новых условиях компании ${seller}. `) : "";
    const no = lastAct.ref ? (" " + inLang(tx, msg("lead.planOf.837", { ref: { code: `${lastAct.ref}` } }))) : "";
    if (fin) return { tone: "do", title: fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.169", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } }, adviceTotal: { code: `${adviceTotal(adv)}` } })) : inLang(tx, msg("lead.planOf.170", { owns: { text: { en: owns(bankName), ar: bankName, ru: bankName } } })),
      body: `${anew}${inLang(tx, msg("lead.planOf.195", { docsOf: { code: `${docsOf}` }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, requestName: { text: requestName(s) }, no: { code: `${no}` } }))} ${financedLine()} ${fin === "murabaha" ? inLang(tx, msg("lead.planOf.172")) : inLang(tx, msg("lead.planOf.173"))}`,
      primary: { ...openDocs, label: fin === "murabaha" ? inLang(tx, msg("lead.planOf.175")) : inLang(tx, msg("lead.planOf.176")) }, secondary: message(s.bank) };
    // a request for another amount than the invoice: the importer settles the difference with its seller first (Y7)
    const vs = askVsInvoice(st, s, atBank), vsNote = vs ? ` ${L(askVsInvoiceWords(vs, requestName(s), seller, "importer", da))}` : "";
    // (the charges the seller's collection instruction puts on the importer, which the bank's request adds: URC 522
    // Art. 21; manual run M9 F95, 13 November)
    const charges = s.payment === "cad" && chargesOnImporter(s, atBank) ? ` ${inLang(tx, msg("lead.planOf.196", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } }))}` : "";
    return { tone: "do", title: da ? inLang(tx, msg("lead.planOf.197", { money: { code: `${money(adv.currency, adv.amount)}` }, bankName: { code: `${bankName}` } })) : inLang(tx, msg("lead.planOf.198", { bankName: { text: { en: bankName, ar: arFor(bankName) } }, adviceTotal: { code: `${adviceTotal(adv)}` } })),
      body: `${anew}${inLang(tx, msg("lead.planOf.199", { docsOf: { code: `${docsOf}` }, day: { text: { en: day(lastAct.at, "en"), ar: day(lastAct.at, "ar"), ru: day(lastAct.at, "ru") } }, requestName: { text: requestName(s) }, no: { code: `${no}` }, part2: { text: { en: `${da && s.collectionTerms?.tenor ? `, the draft at ${tenorText(s.collectionTerms.tenor).en}` : ""}`, ar: `${da && s.collectionTerms?.tenor ? `، والكمبيالة لأجل ${tenorText(s.collectionTerms.tenor).ar}` : ""}`, ru: `${da && s.collectionTerms?.tenor ? `, тратта сроком ${ruOf(tenorText(s.collectionTerms.tenor))}` : ""}` } } }))} ${da
        ? inLang(tx, msg("lead.planOf.200", { payByOf: { text: payByOf(adv.payBy) }, ebl: { code: `${ebl}` } }))
        : `${L(adviceLine(adv, theBank))} ${inLang(tx, msg("lead.planOf.201", { ebl: { code: `${ebl}` } }))}`}${charges}${vsNote}`,
      primary: { ...openDocs, label: inLang(tx, msg("lead.planOf.177")) }, secondary: message(s.bank) };
  };

  // ---- documents that came in: with the importer until it releases them to the parties (docs/adr/0014); one waiting
  // for a correction waits for it
  if (isImporter) {
    // after arrival, the eBL's surrender leads: the goods wait on it (the documents still to send follow)
    { const p = surrenderCard(); if (p) return p; }
    // everything waiting, in one act: each document to the parties that use it (first: the broker and customs work
    // from them, and the post counts its notice from them; the bank's settlement follows). A declared file sends nothing
    const group = isClosed(s) ? undefined : releasePlan(st, s);
    // the bank's refusal held for the applicant's answer (UCP 600 Art. 16 (b)), or a collection ended at the bank: the
    // bank waits on it, so it leads the documents still to send on
    { const p = group ? bankPlan() : undefined; if (p?.tone === "fix") return p; }
    if (group) {
      const docs = group.docs.map((id) => st.docs[id]);
      const same = group.plan.every((x) => x.to.length === group.to.length);
      // who sent them, unless some are the importer's own (an appointment, a permit): then the list alone
      const from = docs.some((x) => x.submittedBy === me.org.id) ? [] : [...new Set(docs.map((x) => x.submittedBy))];
      const to = group.to;
      const names = (xs: string[]) => listBi(xs.map((x) => ({ en: x, ar: x })))[lang];
      // several of one type (each supplier's invoice, with its packing list: addInvoice) named once, in the plural
      const kinds = [...new Set(docs.map((x) => x.type))].map((t) => ({ t, n: docs.filter((x) => x.type === t).length }));
      const what = names(kinds.map((k, n) => { const v = L(docsNamed(s, k.t, k.n, kinds.length > 2 ? "short" : "name")); return lang === "en" && n > 0 ? lowerFirst(v) : v; }));
      const them = docs.length > 1 ? "them" : "it";
      // who gets them: the parties that use them, and those that had an earlier version, users or not (a new version
      // replaces theirs: a broker or customs sent the CMR before the truck changed reads that, not that it needs it)
      // (the step's title names who gets them: the line says why, never naming them again; manual runs M1-M11, F8)
      // (needed only where the file asks for each: one added beyond its list goes to those that use it, the title
      // says who, and no line calls it needed; manual run E1, the supplier's own packing list "needed for this
      // shipment" where the invoice stood in for it under Customs Instruction 43/2024)
      const asked = group.docs.every((id) => s.checklist.some((i) => rowDocId(i) === id));
      const sendTo = (to: string[], them: string) => {
        const had = to.filter((o) => group.docs.every((id) => hadEarlier(st, s, id).includes(o)));
        const use = to.filter((o) => !had.includes(o));
        return [use.length && asked ? inLang(tx, msg("lead.planOf.202", { part2: { text: { en: them === "them" ? "They are" : "It is", ar: them === "them" ? "وهذه المستندات مطلوبة" : "وهذا المستند مطلوب", ru: them === "them" ? "Они" : "Он" } } })) : "",
          had.length ? inLang(tx, msg("lead.planOf.203", { part2: { text: { en: them === "them" ? "They replace" : "It replaces", ar: them === "them" ? "وهي تحل" : "وهو يحل", ru: them === "them" ? "Они заменяют" : "Он заменяет" } } })) : ""].filter(Boolean).join(" ");
      };
      // what the bank asks of it next, with its date, so a dated payment isn't hidden behind a one-click send
      // (under financing, the day on the bank's document is the day the loan is repaid: not a day to act by)
      const next = bankPlan(), by = financedBy(s) ? undefined : adviceOf(atBank)?.payBy;
      const then = next?.tone === "do" ? tx(` Then ${lowerFirst(next.title)}${by && !next.title.includes(day(by, "en")) ? ` by ${day(by, "en")}` : ""}.`, ` ثم ${next.title}${by && !next.title.includes(day(by, "ar")) ? ` بحلول ${day(by, "ar")}` : ""}.`, ` Затем: ${lowerFirst(next.title)}${by && !next.title.includes(day(by, "ru")) ? ` до ${day(by, "ru")}` : ""}.`) : "";
      // what goes to whom, as the step's title says it and as the bank's step names it under its own (to whom: it is read
      // alone in the importer's list of what needs it)
      const sending = same
        ? (kinds.length <= 2 ? inLang(tx, msg("lead.planOf.204", { part2: { text: { en: lowerFirst(names(kinds.map((k, n) => { const v = L(docsNamed(s, k.t, k.n)); return n > 0 ? lowerFirst(v) : v; }))), ar: names(kinds.map((k) => L(docsNamed(s, k.t, k.n)))) } }, names: { code: `${names(to.map((o) => L(partyLabel(st, s, o))))}` } }))
          : inLang(tx, msg("audit.fromPaper.change", { label: { text: { en: countOf("document", docs.length).en, ar: countOf("document", docs.length, "obj").ar, ru: ruOf(countOf("document", docs.length)) } }, now: { code: `${names(to.map((o) => L(partyLabel(st, s, o))))}` } })))
        : inLang(tx, msg("lead.planOf.206", { countOf: { text: { en: countOf("document", docs.length).en, ar: countOf("document", docs.length, "obj").ar, ru: ruOf(countOf("document", docs.length)) } } }));
      // the bank's request in, its payment or settlement leads and the documents to send follow under it (the owner, 8
      // November: the bank waits on it, and the documents are a click), named as their own step names them: they go
      // whatever the bank's answer, so "also", never "then" (run K3 on Test, 10 November)
      if (next?.tone === "do" && adviceOf(atBank))
        return { ...next, body: `${next.body} ${inLang(tx, msg("lead.planOf.207", { sending: { code: `${sending}` } }))}` };
      return {
        tone: "do", title: inLang(tx, msg("lead.planOf.208", { sending: { code: `${sending}` } })),
        body: `${from.length ? tx(`${upperFirst(lang === "en" ? `the ${lowerFirst(what)} from ${names(from.map(name))}` : what)} ${docs.length > 1 ? "are" : "is"} in. `, `${what} من ${names(from.map(name))} لديكم الآن. `, `${upperFirst(what)}: ${docs.length > 1 ? "получены" : "получен"}. `) : ""}${same
          ? sendTo(to, them)
          // (each party by its role on the file where it has one: partiesUsingWords)
          : inLang(tx, msg("lead.planOf.209", { part2: { code: `${L(partiesUsingWords(st, s, to))}` } }))}${then}`,
        primary: { kind: "send", label: inLang(tx, msg("lead.planOf.210")) }, secondary: { kind: "release", label: inLang(tx, msg("lead.planOf.211")) }, help: "release",
      };
    }
    // then the bank asking to be paid (or settled under the credit): title and the goods wait on it
    { const p = bankPlan(); if (p?.tone === "do") return p; }
    // delivered against the bank's shipping guarantee: once the bank has released the original bills, one goes to the
    // agent in exchange for the guarantee (a bank not on Sila: its release recorded first)
    if (sg && docIn(dlv)) {
      if (canReturnGuarantee(st, s, me.actor)) return { tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.212", { anOriginal: { text: anOriginal(s) }, agentName: { code: `${agentName}` } })),
        body: inLang(tx, msg("lead.planOf.213", { owns: { text: { en: owns(sgBank), ar: sgBank, ru: sgBank } }, ref: { code: `${sg.ref}` }, part2: { text: { en: originalsReceived(s) ? "the original bills have reached you" : "the bank has released the original bills", ar: originalsReceived(s) ? "بعد أن وصلتكم أصول سند الشحن" : "بعد أن أفرج البنك عن أصول سند الشحن", ru: originalsReceived(s) ? "оригиналы коносамента поступили к вам" : "банк выдал оригиналы коносамента" } } })),
        primary: { kind: "guaranteeBack", label: inLang(tx, msg("lead.planOf.214")) }, ...(s.agent ? { secondary: message(s.agent) } : {}) };
      if (canRecordBankRelease(st, s, me.actor)) return outsideBank();
      // outside the banks, the original bills still on their way: recorded in hand once they come, one then goes in
      if (canReceiveBills(st, s, me.actor)) {
        const from = originalsOwed(st, s)?.from ?? s.exporter, sent = originalsSending(s);
        const where = sent ? inLang(tx, msg("lead.planOf.215", { name: { text: { en: name(from), ar: whoAr(from) } }, courier: { code: sent.courier ? `${sent.courier}` : "" }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } } }))
          : inLang(tx, msg("lead.planOf.216", { name: { text: { en: name(from), ar: whoAr(from) } } }));
        return { tone: sent ? "do" : "wait", ...(sent ? { offline: true } : {}),
          title: sent ? inLang(tx, msg("lead.planOf.217")) : inLang(tx, msg("lead.planOf.218")),
          body: inLang(tx, msg("lead.planOf.219", { agentName: { code: `${agentName}` }, owns: { text: { en: owns(sgBank), ar: agentWho, ru: sgBank } }, ref: { code: `${sg.ref}` }, where: { code: `${where}` }, agentName2: { text: { en: agentName, ar: sgBank } } })),
          primary: { kind: "billsIn", label: inLang(tx, msg("lead.planOf.220")) }, secondary: message(from) };
      }
    }
    // the guarantee given back for the original: the importer returns it to its bank, which cancels it (bills.ts)
    if (canReturnGuaranteeToBank(st, s, me.actor)) {
      const g = guaranteeOf(s)!, gBank = g.bank ? name(g.bank) : inLang(tx, msg("lead.planOf.88"));
      return { tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.221", { ref: { code: `${g.ref}` }, gBank: { code: `${gBank}` } })),
        body: `${L(guaranteeLine(st, s, me.org.id)!)} ${inLang(tx, msg("lead.planOf.222"))}`,
        primary: { kind: "guaranteeToBank", label: inLang(tx, msg("lead.planOf.223")) }, ...(g.bank && message(g.bank) ? { secondary: message(g.bank) } : {}) };
    }
    // outside the banks, the original bills sent by courier: the importer records them received; the delivery order is
    // collected with one (the goods in first, its bank's shipping guarantee may stand in)
    // (not while the set is due back to the bill's sender for a corrected bill: it goes back, below, B5 by hand on Test)
    // (its own overdue document first: the bills are recorded once they reach it, while a permit it owes holds up the
    // seller's certificate made from it; manual run 7, M105)
    if (originalsSentOut(s) && !originalsToReturn(s) && dlv && isOpen(dlv) && canReceiveBills(st, s, me.actor)
      && !mineNow.some((i) => isOverdue(i, now))) {
      const owed = originalsOwed(st, s)!, sent = originalsSending(s)!, by = sent.courier ? (" " + inLang(tx, msg("lead.planOf.838", { courier: { code: `${sent.courier}` } }))) : "";
      const track = sent.ref?.trim() ? inLang(tx, msg("lead.planOf.224", { part2: { code: `${sent.ref.trim()}` } })) : "";
      return offerGuarantee({ tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.217")),
        body: inLang(tx, msg("lead.planOf.225", { order: { docType: "DO" }, name: { text: { en: name(owed.from), ar: whoAr(owed.from) } }, by: { code: `${by}` }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } }, track: { code: `${track}` }, part2: { text: { en: s.broker ? name(s.broker) : "you", ar: `${s.broker ? `ليستلم ${whoAr(s.broker)}` : "لتستلموا"}`, ru: s.broker ? name(s.broker) : "вы" } }, agentName: { code: `${agentName}` } }), { s }),
        primary: { kind: "billsIn", label: inLang(tx, msg("lead.planOf.220")) }, secondary: message(owed.from) });
    }
  }

  // a supplier (or a forwarder) holding the file's eBL passes it on: to its bank with the documents under a credit or a
  // collection, else to the importer once paid
  const title = eblHeldDoc(st, s, me.org.id);
  const passOn = (): Plan => {
    // a company holding the eBL on its link registers on Sila before it acts on the title (policy: mustRegister; the
    // server refuses it until then, R22b): that is its step, its documents meanwhile sent from the link as they are
    if (mustRegister(st, s, me.org.id)) {
      if (me.claimSent) return setPassword({ en: `you pass the eBL on${eblReady(st, me.org.id) ? "" : " once Sila has verified your company"}`, ar: `تنقلون سند الشحن الإلكتروني${eblReady(st, me.org.id) ? "" : " بعد أن توثّق صلة شركتكم"}`, ru: `вы передаете электронный коносамент дальше${eblReady(st, me.org.id) ? "" : " после проверки вашей компании Sila"}` });
      const req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop();
      return { tone: "do", title: inLang(tx, msg("lead.planOf.226")),
        body: inLang(tx, msg("lead.planOf.227", { eblReady: { text: { en: eblReady(st, me.org.id) ? "" : " and Sila has verified your company", ar: eblReady(st, me.org.id) ? "" : " وبعد أن توثّق صلة شركتكم", ru: eblReady(st, me.org.id) ? "" : " и Sila проверит вашу компанию" } } })),
        ...(req ? { primary: { kind: "link" as const, href: `/request/?t=${req.token}#register`, label: inLang(tx, msg("lead.planOf.228")) } } : {}), secondary: message(counterpart) };
    }
    // the holder itself not verified (its verification on hold, or an eBL that reached it before D282): its
    // verification is its step, as it is before the eBL is issued (verifyStep), since an eBL passes only between
    // verified companies (R22e)
    if (!eblReady(st, me.org.id)) {
      const req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop(), kyb = me.org.kyb;
      const give = me.org.member ? { kind: "link" as const, href: "/trade/papers/", label: inLang(tx, msg("lead.planOf.229")) }
        : req ? { kind: "link" as const, href: `/request/?t=${req.token}#verify`, label: kyb?.refused ? inLang(tx, msg("lead.planOf.230")) : inLang(tx, msg("lead.planOf.231")) } : undefined;
      if (kyb?.refused) return { tone: "fix", title: inLang(tx, msg("notice.supplierRejected.1")),
        body: `${sentence(kyb.refused.reasons.map((r) => L(r)).join(lang === "ar" ? "، و" : lang === "ru" ? " и " : ", and "))}${inLang(tx, msg("lead.planOf.233"))}`,
        ...(give ? { primary: give } : {}), secondary: message(counterpart) };
      if (kyb?.given) return { tone: "wait", title: inLang(tx, msg("lead.planOf.9")),
        body: inLang(tx, msg("lead.planOf.234")), primary: message(counterpart) };
      return { tone: "do", title: inLang(tx, msg("notice.askKyb.1")),
        body: inLang(tx, msg("lead.planOf.236")),
        ...(give ? { primary: give } : {}), secondary: message(counterpart) };
    }
    const bank = s.payment === "lc" || s.payment === "cad" ? s.sellerBank ?? s.bank : undefined;
    // an eBL passes only between verified companies: until the bank is, there is nothing for the holder to do
    if (bank && !eblReady(st, bank)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.237", { owns: { text: { en: owns(name(bank)), ar: name(bank), ru: name(bank) } } })),
      body: inLang(tx, msg("lead.planOf.238")),
      primary: { kind: "link", href: "/trade/#titles", label: inLang(tx, msg("lead.planOf.239")) } };
    // the card's own verb (title-pass.tsx): a straight eBL is transferred, a bill to a named party's order goes to that
    // party by hand, and from there it is endorsed
    const how = eblOf(title)?.form === "straight" ? "transfer" : title && eblOf(title) && byHand(eblOf(title)!, title.consignee) ? "hand" : "endorse";
    const pass = (en: string, ar: string, ru?: string) => ({
      transfer: { en: `transfer the eBL to ${en}`, ar: `انقلوا سند الشحن إلى ${ar}`, ru: `передайте электронный коносамент компании ${ru ?? en}` },
      hand: { en: `hand the eBL over to ${en}`, ar: `سلّموا سند الشحن إلى ${ar}`, ru: `передайте электронный коносамент компании ${ru ?? en}` },
      endorse: { en: `endorse the eBL to ${en}`, ar: `ظهّروا سند الشحن إلى ${ar}`, ru: `индоссируйте электронный коносамент на ${ru ?? en}` } })[how];
    const imp = pass(name(s.importer), name(s.importer));
    return { tone: "do", title: inLang(tx, msg("lead.planOf.240")),
      body: s.payment === "lc" || s.payment === "cad"
        ? (() => { const v = pass(bank ? name(bank) : "the bank", bank ? name(bank) : "البنك", bank ? name(bank) : "банк"); return inLang(tx, msg("lead.planOf.241", { part2: { text: { en: upperFirst(v.en), ar: v.ar, ru: upperFirst(ruOf(v)) } } })); })()
        : s.payment === "advance"
          ? inLang(tx, msg("lead.planOf.242", { imp: { text: imp } }))
          : inLang(tx, msg("lead.planOf.243", { name: { code: `${name(s.importer)}` }, part2: { text: { en: upperFirst(imp.en), ar: imp.ar, ru: upperFirst(ruOf(imp)) } } })),
      primary: { kind: "link", href: "/trade/#titles", label: inLang(tx, msg("lead.planOf.239")) } };
  };
  // the seller's set at the buyer's bank, from its presentation to the bank's last act on it (it runs past the
  // declaration: a collection is paid, or a draft falls due, after the goods are cleared)
  const sellerSetPlan = (): Plan | undefined => {
    // the seller's set: presented to the buyer's bank once it is named, then the bank's acts on it
    // (the one presented to the buyer's bank, where there is one: a set made for the seller's own bank outside Sila, or
    // not presented yet, comes after it; one not presented is presented once every document is in)
    const mine = me.org.id === s.exporter ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.org === me.org.id && !replacementOf(x)) : [];
    const latest = (xs: typeof mine) => [...xs].sort((a, b) => (presentedOn(b) ?? b.at).localeCompare(presentedOn(a) ?? a.at))[0];
    const mySet = latest(mine.filter((x) => !!x.to)) ?? latest(mine);
    if (mySet && !mySet.to && s.bank && (s.payment === "lc" || s.payment === "cad") && canPresentSet(st, s, me.actor, mySet) && presentationDue(st, s, new Date(now).toISOString())) return {
      tone: "do", title: inLang(tx, msg("lead.planOf.244", { bankName: { code: `${bankName}` } })),
      body: inLang(tx, msg("lead.planOf.245", { file: { code: `${mySet.id}` }, owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } }, part2: { text: { en: s.payment === "lc" ? "credit" : "collection", ar: s.payment === "lc" ? "الاعتماد" : "التحصيل", ru: s.payment === "lc" ? "аккредитиву" : "инкассо" } } })),
      primary: { kind: "link", href: bankSetHref(me, s, mySet.id), label: inLang(tx, msg("lead.planOf.246")) }, secondary: message(counterpart),
    };
    if (mySet?.to) {
      // (under a credit the seller is paid on the bank's honour, whatever passes between the bank and the applicant after
      // it: the documents' release to the applicant isn't the seller's to read as its last act; UCP 600 Art. 7(c), 15(a))
      const ownActs = s.payment === "lc" ? (actsOf(mySet) ?? []).filter((x) => x.kind !== "released") : actsOf(mySet);
      const at = name(mySet.to), last = ownActs?.[ownActs.length - 1], ref = last ? `${refIn(last.ref)}` : "";
      const open = { kind: "link" as const, href: bankSetHref(me, s, mySet.id), label: inLang(tx, msg("lead.planOf.153")) };
      // presented with the eBL still with the seller: title goes to the bank with the documents
      if (!last && title) return passOn();
      // the eBL on its way through the seller's own bank: that bank passes it on
      const eblWith = eblActiveHolder(st, s);
      // (under eUCP the certificates an agency takes on paper go to the importer direct, not to the bank: originals.ts)
      const certs = eblOnFile(st, s) ? certsToBank(st, s, mySet.docs) : [];
      if (!last && !receivedOf(mySet) && eblWith && eblWith !== mySet.to && eblWith !== me.org.id && (!certs.length || setOriginalsSent(mySet))) return { tone: "wait", title: inLang(tx, msg("lead.planOf.247", { name: { code: `${name(eblWith)}` }, at: { code: `${at}` } })),
        body: inLang(tx, msg("lead.planOf.248", { part2: { text: { en: s.payment === "lc" ? "examines" : "presents", ar: s.payment === "lc" ? "يفحص" : "يقدّم", ru: s.payment === "lc" ? "проверяет" : "предъявляет" } } })), primary: open };
      // the originals go to the bank by courier (itself, or through its own bank): the bank examines or presents them
      // once it has them (UCP 600 Art. 14(b), URC 522 Art. 6); with an eBL, only the certificates an agency takes on paper
      if (!last && !receivedOf(mySet) && (!eblOnFile(st, s) || (certs.length && !paperInOf(mySet)))) {
        // (a last day already gone isn't a target: the originals go now, late, and the bank decides)
        const sent = setOriginalsSent(mySet), by0 = s.payment === "lc" ? presentBy(st, s) : undefined;
        const by = by0 && kwDay(by0) >= kwDay(new Date(now).toISOString()) ? by0 : undefined;
        const what = certs.length ? originalsWhat(s, { bills: false, certs: certs.map((d) => st.docs[d].type) }) : undefined;
        // presented again after a refusal the bank held them under: it holds the originals it had, only the corrected go
        const kept = !what && keptOf(mySet)?.length ? keptOf(mySet) : undefined;
        if (!sent && kept) {
          const named = (ids: string[], k: "en" | "ar" | "ru") => { const xs = ids.map((id) => st.docs[id]).filter(Boolean).map((d) => (k === "en" ? lowerFirst(docOn(s, d.type).en) : k === "ru" ? `«${ruOf(docOn(s, d.type))}»` : docOn(s, d.type).ar)); return listIn(xs, k); };
          const fresh = mySet.docs.filter((d) => !kept.includes(d));
          return { tone: "do", title: inLang(tx, msg("lead.planOf.253", { at: { code: `${at}` }, what: { text: fragment(msg("word.correctedOriginal", { n: { n: fresh.length } })) } })),
            body: inLang(tx, msg("lead.planOf.250", { named: { text: { en: named(kept, "en"), ar: named(kept, "ar"), ru: named(kept, "ru") } }, named2: { text: { en: named(fresh, "en"), ar: named(fresh, "ar"), ru: named(fresh, "ru") } }, through: { code: mySet.through ? `${mySet.through}` : "" }, part3: { text: { en: `${by ? ` to reach it by ${day(by, "en")}` : by0 ? " now, as it was due by " + day(by0, "en") : ""}`, ar: `${by ? ` ليصل بحلول ${day(by, "ar")}` : by0 ? ` الآن، فقد كان موعده ${day(by0, "ar")}` : ""}`, ru: `${by ? ` to reach it by ${day(by, "ru")}` : by0 ? " now, as it was due by " + day(by0, "ru") : ""}` } } })),
            primary: { kind: "link", href: `${bankSetHref(me, s, mySet.id)}#set-originals`, label: fresh.length > 1 ? inLang(tx, msg("lead.planOf.251")) : inLang(tx, msg("lead.planOf.252")) }, secondary: message(counterpart) };
        }
        // (a bill of exchange among them: signed, presented and protested on paper, which Kuwait's law keeps it on: the owner, 6 November)
        const draft = certs.some((d) => st.docs[d]?.type === "BOE"), certsToo = certs.some((d) => st.docs[d]?.type !== "BOE");
        if (!sent && what && draft) return { tone: "do", title: inLang(tx, msg("lead.planOf.253", { at: { code: `${at}` }, what: { text: what } })),
          body: tx(`The eBL passes electronically, but ${what.en} ${certs.length > 1 ? "go" : "goes"} on paper: a bill of exchange is signed and presented on paper, and protested on it if unpaid${certsToo ? ", and customs accepts the certificates only as originals" : ""}. Send ${certs.length > 1 ? "them" : "it"} by courier${mySet.through ? ` through ${mySet.through}` : ""}${by ? ` to reach the bank by ${day(by, "en")}` : ""}, and record the courier and tracking number.`,
            `ينتقل سند الشحن الإلكتروني إلكترونياً، لكن ${what.ar} ${certs.length > 1 ? "تُرسل" : "يُرسل"} ورقياً: فالكمبيالة تُوقَّع وتُقدَّم على الورق، ويُحرَّر عليها الاحتجاج ورقياً إن لم تُدفع${certsToo ? "، والمنفذ لا يقبل الشهادات إلا أصولاً" : ""}. أرسلوها بالبريد السريع${mySet.through ? ` عبر ${mySet.through}` : ""}${by ? ` لتصل إلى البنك بحلول ${day(by, "ar")}` : ""}، وسجّلوا شركة البريد ورقم التتبع.`, `Электронный коносамент передается электронно, но ${ruOf(what)} — на бумаге: переводной вексель подписывается и предъявляется на бумаге и при неоплате протестуется на ней${certsToo ? ", а сертификаты таможня принимает только в оригинале" : ""}. Отправьте ${certs.length > 1 ? "их" : "его"} курьером${mySet.through ? ` через ${mySet.through}` : ""}${by ? `, чтобы они поступили в банк до ${day(by, "ru")}` : ""}, и укажите курьерскую службу и номер отслеживания.`),
          primary: { kind: "link", href: `${bankSetHref(me, s, mySet.id)}#set-originals`, label: inLang(tx, msg("lead.planOf.251")) }, secondary: message(counterpart) };
        if (!sent) return { tone: "do", title: what ? inLang(tx, msg("lead.planOf.254", { at: { code: `${at}` } })) : inLang(tx, msg("lead.planOf.255", { at: { code: `${at}` } })),
          body: what ? inLang(tx, msg("lead.planOf.886", { length: { key: (certs.length > 1) ? "yes" : "no" }, what: { text: what }, through: { code: mySet.through ? `${mySet.through}` : "" }, by: { date: by } }))
            : tx(`It already has scans of your ${countOf("document", mySet.docs.length).en}, but it ${s.payment === "lc" ? "examines the originals" : `presents the originals to ${name(s.importer)}`}. Send them by courier${mySet.through ? ` through ${mySet.through}` : ""}${by ? ` to reach it by ${day(by, "en")}` : by0 ? " now, as they were due by " + day(by0, "en") : ""}, and record the courier and tracking number.`,
            `لديه صور مستنداتكم، لكنه ${s.payment === "lc" ? "يفحص الأصول" : `يقدّم الأصول إلى ${name(s.importer)}`}. أرسلوها بالبريد السريع${mySet.through ? ` عبر ${mySet.through}` : ""}${by ? ` لتصل بحلول ${day(by, "ar")}` : by0 ? ` الآن، فقد كان موعدها ${day(by0, "ar")}` : ""}، وسجّلوا شركة البريد ورقم التتبع.`, `У банка уже есть сканы ваших документов (${mySet.docs.length}), но он ${s.payment === "lc" ? "проверяет оригиналы" : `предъявляет оригиналы компании ${name(s.importer)}`}. Отправьте их курьером${mySet.through ? ` через ${mySet.through}` : ""}${by ? `, чтобы они поступили до ${day(by, "ru")}` : by0 ? " сейчас: срок был до " + day(by0, "ru") : ""}, и укажите курьерскую службу и номер отслеживания.`),
          primary: { kind: "link", href: `${bankSetHref(me, s, mySet.id)}#set-originals`, label: inLang(tx, msg("lead.planOf.251")) }, secondary: message(counterpart) };
        return { tone: "wait", title: inLang(tx, msg("lead.planOf.256", { at: { code: `${at}` } })), body: inLang(tx, msg("lead.planOf.257", { part2: { code: `${sent.courier ?? ""}` }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } }, ref: { code: sent.ref ? `${sent.ref}` : "" }, part4: { text: { en: `${s.payment === "lc" ? "The bank examines them once they're in, and records its decision here." : `The bank presents them to ${name(s.importer)} once they're in.`}`, ar: `${s.payment === "lc" ? "يفحصها البنك عند وصولها ويسجّل قراره هنا." : `يقدّمها البنك إلى ${name(s.importer)} عند وصولها.`}`, ru: `${s.payment === "lc" ? "Банк проверяет их после поступления и записывает здесь свое решение." : `Банк представляет их компании ${name(s.importer)} после поступления.`}` } } })), primary: open };
      }
      // the collecting bank advised documents missing or other than listed (URC 522 Art. 12(a)): the seller sends them
      if (shortOwed(mySet) && (!last || last.kind === "presented")) { const list = shortList(st, s, mySet);
        return { tone: "do", title: inLang(tx, msg("lead.planOf.258", { at: { code: `${at}` } })),
          body: inLang(tx, msg("lead.planOf.259", { list: { text: list } })),
          primary: { kind: "link", href: `${bankSetHref(me, s, mySet.id)}#set-originals`, label: inLang(tx, msg("lead.planOf.251")) }, secondary: message(counterpart) }; }
      if (!last) return s.payment === "lc"
        ? { tone: "wait", title: inLang(tx, msg("lead.planOf.154", { owns: { text: { en: owns(at), ar: at, ru: at } } })), body: inLang(tx, msg("lead.planOf.260", { day: { text: { en: day(presentedOn(mySet), "en"), ar: day(presentedOn(mySet), "ar"), ru: day(presentedOn(mySet), "ru") } } })), primary: open }
        : { tone: "wait", title: inLang(tx, msg("lead.planOf.261", { at: { code: `${at}` }, name: { code: `${name(s.importer)}` } })), body: s.collection === "da" ? inLang(tx, msg("lead.planOf.262", { draft: { docType: "BOE" }, day: { text: { en: day(presentedOn(mySet), "en"), ar: day(presentedOn(mySet), "ar"), ru: day(presentedOn(mySet), "ru") } } }), { s }) : inLang(tx, msg("lead.planOf.263", { day: { text: { en: day(presentedOn(mySet), "en"), ar: day(presentedOn(mySet), "ar"), ru: day(presentedOn(mySet), "ru") } } })), primary: open };
      // refused, or returned: the corrected documents may be presented again while the credit allows (UCP 600 Art. 16)
      const by = s.payment === "lc" ? presentBy(st, s) : undefined;
      const before = by ? (" " + inLang(tx, msg("lead.planOf.785", { dueAt: { date: by } }))) : "";
      const fixing = s.checklist.filter((i) => refusingBank(i) === mySet.to && isOpen(i));
      const refusal = actsOf(mySet)?.find((x) => x.kind === "discrepant");
      if (last.kind === "discrepant" || (last.kind === "returned" && s.payment === "lc")) {
        // (how the bank holds the documents, until the documents are back or the applicant's answer overtakes it)
        const overtaken = last.kind !== "discrepant" || !!waives(mySet) || (!!waiverOf(mySet) && refusal?.disposal === "waiver");
        const what = `${sentence(refusal?.note ?? "")}${refusal?.disposal && !overtaken ? sentence(L(DISPOSAL[refusal.disposal])) : ""}`;
        // the last day to present has passed: a new presentation is the bank's to refuse; the parties agree another way
        const late = !!by && kwDay(new Date(now).toISOString()) > kwDay(by);
        const ended = inLang(tx, msg("lead.planOf.264", { day: { text: { en: day(by ?? "", "en"), ar: day(by ?? "", "ar"), ru: day(by ?? "", "ru") } }, name: { code: `${name(s.importer)}` } }));
        // refused with notice of return, and not yet back: what it found is corrected meanwhile, and the documents go again
        // once the bank has sent them back, the originals with them (UCP 600 Art. 16(c)(iii)(c))
        const returning = refusal?.disposal === "returning" && last.kind === "discrepant";
        const again = returning ? inLang(tx, msg("lead.planOf.265", { by: { date: by } })) : "";
        if (fixing.length) {
          // (a document another issued, the carrier's bill, is asked of its issuer in the seller's name, bankAct: the
          // seller corrects its own, and the amended copy comes from the issuer. An eBL is amended only at its holder's
          // request, the bank holding it: the seller asks once the bank has returned it, and it is reissued in place)
          const refusedEbl = fixing.find((i) => i.owner !== s.exporter && docIn(i) && isActiveEbl(rowDoc(st, i)));
          const mine = fixing.filter((i) => i.owner === s.exporter), theirs = fixing.filter((i) => i.owner !== s.exporter && i !== refusedEbl);
          if (refusedEbl && !mine.length && !late) {
            const issuer = name(refusedEbl.owner), holder = eblHolderOf(rowDoc(st, refusedEbl))!;
            if (billAmendAsked(s)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.266", { issuer: { code: `${issuer}` } })),
              body: `${what}${inLang(tx, msg("lead.planOf.267", { at: { code: `${at}` }, before: { code: `${before}` } }))}`, primary: open, secondary: message(counterpart) };
            if (holder === me.org.id) return { tone: "fix", title: inLang(tx, msg("lead.planOf.268", { issuer: { code: `${issuer}` } })),
              body: `${what}${inLang(tx, msg("lead.planOf.269", { at: { code: `${at}` }, at2: { code: `${at}` }, before: { code: `${before}` } }))}`,
              primary: { kind: "link", href: "/trade/#titles", label: inLang(tx, msg("lead.planOf.239")) }, secondary: message(counterpart) };
          }
          // (each list said as a list, "A, B and C", never joined by commas alone: D501)
          const issuers = [...new Set(theirs.map((i) => i.owner))], who = listBi(issuers.map((o) => ({ en: name(o), ar: name(o) })))[lang];
          const labels = (xs: ChecklistItem[]) => listBi(xs.map((i) => ({ en: lowerFirst(i.label.en), ar: i.label.ar, ru: lowerFirst(ruOf(i.label)) })));
          const asked = `${theirs.length ? (inLang(tx, msg("lead.planOf.840", { length: { key: (issuers.length > 1) ? "yes" : "no" }, who: { code: `${who}` }, theirs: { text: labels(theirs) } })) + " ") : ""}${refusedEbl
            ? tx(`${name(refusedEbl.owner)} amends the eBL at its holder's request, so ask for the amendment once the bank returns it to you. `, `يعدّل ${whoAr(refusedEbl.owner)} سند الشحن الإلكتروني بطلب حامله، فاطلبوا تعديله بعد أن يعيده البنك إليكم. `, `${name(refusedEbl.owner)} изменяет электронный коносамент по запросу его держателя, поэтому запросите изменение, когда банк вернет его вам. `) : ""}`;
          const fix = !mine.length ? "" : returning ? (inLang(tx, msg("lead.planOf.841", { mine: { text: labels(mine) } })) + " ")
            : (inLang(tx, msg("lead.planOf.842", { mine: { text: labels(mine) }, before: { code: `${before}` } })) + " ");
          const next = returning ? again : mine.length || !theirs.length ? "" : inLang(tx, msg("lead.planOf.270", { by: { date: by } }));
          // (its own to correct: the step's button sends the correction, the set a link beside it)
          const send = mine.length ? { kind: "submit" as const, key: mine[0].key, label: inLang(tx, msg("lead.planOf.575")) } : undefined;
          return { tone: mine.length ? "fix" : "wait", title: inLang(tx, msg("lead.planOf.157", { bankName: { code: `${at}` } })), body: `${what}${late ? ended : `${asked}${fix}${next}`.trim()}`, primary: send ?? open, secondary: send ? open : message(counterpart) };
        }
        if (refusal?.docs?.length && last.kind !== "returned") return { tone: "wait", title: inLang(tx, msg("lead.planOf.272", { at: { code: `${at}` } })), body: `${what}${returning ? `${inLang(tx, msg("lead.planOf.273"))} ${again}` : inLang(tx, msg("lead.planOf.274", { before: { code: `${before}` } }))}`, primary: open };
        // (a refusal naming no document: any of them is corrected as a new version, and they are presented again)
        const correct = returning ? `${inLang(tx, msg("lead.planOf.275"))} ${again}`
          : inLang(tx, msg("lead.planOf.276", { before: { code: `${before}` } }));
        const said = waiverOf(mySet);
        if (last.kind === "returned") return { tone: "fix", title: inLang(tx, msg("lead.planOf.277", { at: { code: `${at}` } })), body: `${what}${inLang(tx, msg("lead.planOf.191", { part2: { text: { en: `${last.ref ? `Reference ${last.ref}. ` : ""}`, ar: `${last.ref ? `المرجع ${last.ref}. ` : ""}`, ru: `${last.ref ? `Номер ${last.ref}. ` : ""}` } } }))}${late ? ended : `${correct} ${inLang(tx, msg("lead.planOf.278", { name: { code: `${name(s.importer)}` } }))}`}`, primary: late ? message(counterpart) : open, secondary: late ? open : message(counterpart) };
        if (said && waives(mySet)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.279", { name: { code: `${name(s.importer)}` } })), body: `${what}${inLang(tx, msg("lead.planOf.280", { day: { text: { en: day(said.at, "en"), ar: day(said.at, "ar"), ru: day(said.at, "ru") } }, at: { code: `${at}` } }))}`, primary: open };
        const waivable = !said && (refusal?.disposal === "holding" || refusal?.disposal === "waiver");
        return { tone: "fix", title: said ? inLang(tx, msg("lead.planOf.281", { name: { code: `${name(s.importer)}` } })) : inLang(tx, msg("lead.planOf.157", { bankName: { code: `${at}` } })),
          body: `${what}${inLang(tx, msg("lead.planOf.191", { part2: { text: { en: `${last.ref ? `Reference ${last.ref}. ` : ""}`, ar: `${last.ref ? `المرجع ${last.ref}. ` : ""}`, ru: `${last.ref ? `Номер ${last.ref}. ` : ""}` } } }))}${late ? ended : `${correct}${waivable ? (" " + inLang(tx, msg("lead.planOf.843", { importer: { code: `${name(s.importer)}` } }))) : ""}`}`,
          primary: open, secondary: message(counterpart) };
      }
      if (last.kind === "accepted") return { tone: "wait", title: L(actName(s, last.kind)), body: inLang(tx, msg("lead.planOf.282", { at: { code: `${at}` }, ref: { code: `${ref}` }, maturity: { date: last.maturity }, off: { text: tenorOff(last) } })), primary: open };
      // a collection unpaid (or the draft not accepted), or the accepted draft unpaid at maturity: the bank holds them for
      // the seller's instruction, or acts on the one its collection instruction gave (URC 522 Art. 26(c)(iii))
      if (s.payment === "cad" && (last.kind === "unpaid" || last.kind === "dishonoured")) {
        const why = (last.kind === "dishonoured" ? maturityAnswer(mySet)?.reason : mySet.drawee?.reason) ?? last.note;
        // (the instruction that stands: at maturity, the accepted draft's protest, not the one for non-acceptance)
        const given = unpaidInstruction(mySet), standing = unpaidCalls(s, mySet), until = returnFreeFrom(mySet);
        const title = last.kind === "dishonoured" ? inLang(tx, msg("lead.planOf.283", { name: { code: `${name(s.importer)}` } })) : s.collection === "da" ? inLang(tx, msg("lead.planOf.284", { name: { code: `${name(s.importer)}` } })) : inLang(tx, msg("lead.planOf.285", { name: { code: `${name(s.importer)}` } }));
        // who recorded it and when, then the importer's own reason, quoted ("Its reason": the title names it)
        const head = `${(inLang(tx, msg("lead.planOf.844", { at: { code: `${at}` }, at2: { date: last.at }, ref: { code: `${ref}` } })) + " ")}${why ? `${inLang(tx, msg("lead.planOf.286"))} ${sentence(why)}` : ""}`;
        const instruct = { ...open, label: inLang(tx, msg("lead.planOf.287")) };
        // an instruction acted on is the bank's to record; holding waits for the next one (Art. 26(c)(iii))
        if (given && unpaidInstructionKind(mySet) !== "hold") return { tone: "wait", title, body: `${head}${inLang(tx, msg("lead.planOf.288", { day: { text: { en: day(given.at, "en"), ar: day(given.at, "ar"), ru: day(given.at, "ru") } }, instructionWhat: { text: instructionWhat(st, s, mySet, given) } }))}`, primary: open, secondary: message(counterpart) };
        const options = last.kind === "dishonoured" ? inLang(tx, msg("lead.planOf.289"))
          : inLang(tx, msg("lead.planOf.290"));
        if (given) return { tone: "wait", title, body: `${head}${inLang(tx, msg("lead.planOf.291", { day: { text: { en: day(given.at, "en"), ar: day(given.at, "ar"), ru: day(given.at, "ru") } }, part2: { text: { en: last.kind === "dishonoured" ? "the accepted draft" : "the documents", ar: last.kind === "dishonoured" ? "بالكمبيالة المقبولة" : "بالمستندات", ru: last.kind === "dishonoured" ? "акцептованную тратту" : "документы" } }, options: { code: `${options}` } }))}`, primary: instruct, secondary: message(counterpart) };
        const said = standing ? instructionWhat(st, s, mySet, { kind: standing, at: "", by: "" }) : undefined;
        return { tone: standing === "return" || standing === "protest" ? "wait" : "fix", title,
          body: `${head}${said ? (inLang(tx, msg("lead.planOf.845", { said: { text: said } })) + " ") : ""}${inLang(tx, msg("lead.planOf.292", { at: { code: `${at}` }, options: { code: `${options}` }, part2: { text: { en: `${until ? ` If you give no instruction by ${day(until, "en")}, ${at} may return ${last.kind === "dishonoured" ? "the accepted draft" : "the documents"}.` : ""}`, ar: `${until ? ` وإن لم تصله تعليماتكم بحلول ${day(until, "ar")} فله إعادة ${last.kind === "dishonoured" ? "الكمبيالة المقبولة" : "المستندات"}.` : ""}`, ru: `${until ? ` If you give no instruction by ${day(until, "ru")}, ${at} may return ${last.kind === "dishonoured" ? "the accepted draft" : "the documents"}.` : ""}` } } }))}`,
          primary: instruct, secondary: message(counterpart) };
      }
      // released to the party the seller named: against payment, the proceeds follow; free of it, the collection ended
      if (last.kind === "delivered") return instructionOf(mySet)?.against
        ? { tone: "wait", title: inLang(tx, msg("lead.planOf.293", { partyNamed: { text: partyNamed(st, instructionOf(mySet)!.to!) } })), body: inLang(tx, msg("lead.planOf.294", { at: { code: `${at}` }, ref: { code: `${ref}` }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } })), primary: open }
        : { tone: "done", title: inLang(tx, msg("lead.planOf.293", { partyNamed: { text: partyNamed(st, instructionOf(mySet)?.to ?? "") } })), body: inLang(tx, msg("lead.planOf.295", { at: { code: `${at}` }, ref: { code: `${ref}` }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } })), primary: open };
      // the accepted draft back with the seller, unpaid at maturity (protested where it instructed): the importer took the
      // documents, and the goods, on its acceptance; the seller's claim on the draft is pursued outside Sila (URC 522 Art. 24, 26)
      if (last.kind === "returned" && actsOf(mySet)?.some((x) => x.kind === "dishonoured")) {
        const protest = last.protested || instructionKind(mySet) === "protest" || (!instructionOf(mySet) && s.collectionTerms?.protest);
        return { tone: "done", title: inLang(tx, msg("lead.planOf.296", { at: { code: `${at}` } })),
          // (B3, 8 Nov: "Sila Test Bank (STB-PRT-26-1202), 8 Nov 2026, protested." said what happened in a list of fragments)
          body: inLang(tx, msg("lead.planOf.297", { part2: { text: { en: protest ? "had it protested and returned it" : "returned it", ar: protest ? "أعادها البنك بعد الاحتجاج عليها" : "أعادها البنك", ru: protest ? "опротестовал и вернул ее" : "вернул ее" } }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } }, ref: { code: `${ref}` }, name: { code: `${name(s.importer)}` } })),
          primary: message(counterpart), secondary: open };
      }
      // the collection ended with the documents back with the seller: the goods are still its own, to settle with the
      // buyer outside Sila
      // the documents back with the seller, the goods consigned to the collecting bank: they stay at the bank's disposal for
      // the seller, which says where they go (URC 522 Art. 10; owner, 13 November)
      if (last.kind === "returned" && holdingBank(s) === mySet.to && instructsBankOnGoods(st, s, me.actor)) {
        const ins = holdInstruction(s), head = `${last.ref ? (inLang(tx, msg("lead.planOf.846", { ref: { code: `${last.ref}` } })) + " ") : ""}${inLang(tx, msg("notice.applyRules.2", { note: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } }))}${tx(protestedEn(s, last), protestedAr(s, last), protestedRu(s, last))}`;
        const instruct = { kind: "goodsInstruction" as const, label: ins ? inLang(tx, msg("lead.planOf.299")) : inLang(tx, msg("lead.planOf.300")) };
        const title = inLang(tx, msg("lead.planOf.301", { at: { code: `${at}` } }));
        if (ins) return { tone: "wait", title, body: `${head} ${ins.kind === "release"
          ? inLang(tx, msg("lead.planOf.302", { day: { text: { en: day(ins.at, "en"), ar: day(ins.at, "ar"), ru: day(ins.at, "ru") } }, to: { code: `${ins.to}` } }))
          : inLang(tx, msg("lead.planOf.303", { day: { text: { en: day(ins.at, "en"), ar: day(ins.at, "ar"), ru: day(ins.at, "ru") } } }))}`,
          primary: message(counterpart), secondary: instruct };
        return { tone: "do", title, body: `${head} ${inLang(tx, msg("lead.planOf.304", { name: { code: `${name(s.importer)}` } }))}`,
          primary: instruct, secondary: message(counterpart) };
      }
      if (last.kind === "returned") return { tone: "fix", offline: true, title: s.payment === "cad" ? inLang(tx, msg("lead.planOf.301", { at: { code: `${at}` } })) : L(actName(s, last.kind)), body: inLang(tx, msg("lead.planOf.305", { part2: { text: { en: `${s.payment === "cad" ? (last.ref ? `Reference ${last.ref}, ` : "") : `${at}${ref}, `}`, ar: `${s.payment === "cad" ? (last.ref ? `المرجع ${last.ref}، ` : "") : `${at}${ref}، `}`, ru: `${s.payment === "cad" ? (last.ref ? `Номер ${last.ref}, ` : "") : `${at}${ref}, `}` } }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } }, protestedEn: { text: { en: protestedEn(s, last), ar: protestedAr(s, last), ru: protestedRu(s, last) } }, name: { code: `${name(s.importer)}` }, eblLive: { text: { en: eblHolderOf(eblLive(st, s)) === me.org.id ? " You hold the eBL again. If the sale is off, ask the line for paper originals in its place, so the file can be closed." : "", ar: eblHolderOf(eblLive(st, s)) === me.org.id ? " وعاد سند الشحن الإلكتروني إليكم. وإن أُلغي البيع فاطلبوا من الخط أصولاً ورقية بدلاً منه، ليمكن إغلاق الملف." : "", ru: eblHolderOf(eblLive(st, s)) === me.org.id ? " Электронный коносамент снова у вас. Если сделка отменена, запросите у линии бумажные оригиналы взамен, чтобы закрыть досье." : "" } } })), primary: message(counterpart), secondary: open };
      // the collection's last act: the proceeds remitted to the seller, under the bank's reference
      if (last.kind === "remitted") return { tone: "done", title: inLang(tx, msg("lead.planOf.306")), body: inLang(tx, msg("lead.planOf.307", { at: { code: `${at}` }, ref: { code: `${ref}` }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } })), primary: open };
      // (its buyer asked another amount than its invoice: the seller sees it too, Y7)
      const vs = s.payment === "cad" ? askVsInvoice(st, s, mySet) : undefined, vsNote = vs ? ` ${L(askVsInvoiceWords(vs, requestName(s), at, "seller", s.collection === "da"))}` : "";
      if (last.kind !== "released" && last.kind !== "paid" && last.kind !== "complying") return { tone: "wait", title: L(actName(s, last.kind)), body: `${s.collection === "da"
        ? inLang(tx, msg("lead.planOf.308", { at: { code: `${at}` }, ref: { code: `${ref}` }, name: { code: `${name(s.importer)}` } }))
        : inLang(tx, msg("lead.planOf.309", { at: { code: `${at}` }, ref: { code: `${ref}` }, name: { code: `${name(s.importer)}` } }))}${vsNote}`, primary: open };
      return { tone: "done", title: L(actName(s, last.kind, actsOf(mySet))), body: inLang(tx, msg("lead.planOf.310", { at: { code: `${at}` }, ref: { code: `${ref}` }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } })), primary: open };
    }
    return undefined;
  };

  // ---- a bank on the file: the documents presented to it to decide on, the eBL it holds to pass on, the goods consigned
  // to it to release. Each is its decision, recorded here under its own reference (its part runs past the declaration)
  const bankBody = () => s.bank === me.org.id && !bankSettledAt(s) && !isCancelled(s)
    // (as the documents card under it says it, D472)
    ? s.payment === "lc" ? L(comingAsReadyWords(st.orgs[s.exporter]?.short ?? { en: s.exporter, ar: s.exporter }, true))
      // (they never go for collection without the seller's collection instruction: URC 522 Art. 4(a))
      : !s.collectionTerms ? inLang(tx, msg("lead.planOf.311", { owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }))
      : L(comingAsReadyWords(st.orgs[s.exporter]?.short ?? { en: s.exporter, ar: s.exporter }, false))
    : inLang(tx, msg("lead.planOf.312"));
  if (me.org.kind === "bank") {
    const set = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === me.org.id && bankOpen(s, x, st.bankSets)).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0];
    const held = eblHeldDoc(st, s, me.org.id);
    const goods = holdingBank(s) === me.org.id && !holdReleased(s);
    const seller = name(s.exporter), buyer = name(s.importer), da = s.collection === "da";
    const open = set ? { kind: "link" as const, href: bankSetHref(me, s, set.id), label: inLang(tx, msg("lead.planOf.138")) } : undefined;
    // the bank's advice is its own document, uploaded on the set's page
    const advise = set ? { kind: "link" as const, href: `${bankSetHref(me, s, set.id)}#advice`, label: inLang(tx, msg("lead.planOf.313", { requestName: { text: requestName(s) } })) } : undefined;
    const last = actsOf(set)?.[actsOf(set)!.length - 1];
    const titlePass = { kind: "link" as const, href: "/trade/#titles", label: inLang(tx, msg("lead.planOf.239")) };
    // its shipping guarantee to the carrier stands until an original bill is handed in in its place and it is back with
    // the bank, cancelled: whatever else the bank has done on the file, it still has that outstanding
    const ownSg = guaranteeBank(s) === me.org.id && guaranteeLine(st, s, me.org.id) ? ` ${L(guaranteeLine(st, s, me.org.id)!)}` : "";
    // an original handed in for its guarantee: once the importer returned it, the bank records it cancelled (the
    // proceeds still to remit to the seller come first)
    if (canCancelGuarantee(st, s, me.actor) && !(set && nextActs(s, set, st.bankSets).includes("remitted"))) {
      const g = guaranteeOf(s)!, back = guaranteeReturned(s);
      return { tone: back ? "do" : "wait", title: back ? inLang(tx, msg("lead.planOf.314", { ref: { code: `${g.ref}` } })) : inLang(tx, msg("lead.planOf.315", { ref: { code: `${g.ref}` } })),
        body: `${L(guaranteeLine(st, s, me.org.id)!)} ${back ? inLang(tx, msg("lead.planOf.316")) : inLang(tx, msg("lead.planOf.317"))}`,
        primary: { kind: "guaranteeCancel", label: inLang(tx, msg("lead.planOf.318")) }, ...(message(counterpart) ? { secondary: message(counterpart) } : {}) };
    }
    // it released the documents in its own system, and the importer recorded it under its reference
    if (bankReleaseOf(s)?.bank === me.org.id && !held) return { tone: "done", title: inLang(tx, msg("lead.planOf.319")),
      body: `${inLang(tx, msg("lead.planOf.320", { buyer: { code: `${buyer}` }, day: { text: { en: day(bankReleaseOf(s)!.on, "en"), ar: day(bankReleaseOf(s)!.on, "ar"), ru: day(bankReleaseOf(s)!.on, "ru") } }, ref: { code: `${bankReleaseOf(s)!.ref}` } }))}${ownSg}`,
      ...(message(counterpart) ? { primary: message(counterpart) } : {}) };
    // the importer asks it to finance the goods: its decision, under its reference (the bank decides; Sila records it).
    // Under a collection too, before it takes the collection on: whether it buys the goods decides what it collects
    if (s.bank === me.org.id && canAnswerFinancing(st, s, me.actor)) {
      const space = bankSpace(st, s, me.org.id);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.321", { owns: { text: { en: owns(buyer), ar: buyer, ru: buyer } } })),
        body: financingKind(s) === "trust_receipt"
          ? inLang(tx, msg("lead.planOf.322"))
          // (by sea the bill is made out to the bank's order; an air waybill or a road consignment note, not a document of
          // title, names the bank as consignee)
          : s.mode === "sea" ? inLang(tx, msg("lead.planOf.323", { bill: { docType: "BL" } }), { s })
          : inLang(tx, msg("lead.planOf.324", { part2: { text: { en: s.mode === "air" ? "air waybill" : "road consignment note", ar: s.mode === "air" ? "بوثيقة الشحن الجوي" : "بسند النقل البري", ru: s.mode === "air" ? "авиагрузовая накладная" : "CMR" } } })),
        primary: { kind: "link" as const, href: space ? `/request/?t=${space.token}#financing` : `/trade/shipment/?id=${s.id}#financing`, label: inLang(tx, msg("lead.planOf.325")) }, secondary: message(counterpart) };
    }
    // named for a collection: it takes it on, or declines it, before the documents come to it (URC 522, Art. 1(c))
    if (canAnswerCollection(st, s, me.actor)) {
      const space = bankSpace(st, s, me.org.id);
      return { step: "agree", tone: "do", title: inLang(tx, msg("lead.planOf.326")),
        body: inLang(tx, msg("lead.planOf.327", { buyer: { code: `${buyer}` }, owns: { text: { en: owns(seller), ar: seller, ru: seller } }, part2: { text: { en: da ? "once it accepts the draft" : "once it pays", ar: da ? "بعد قبوله الكمبيالة" : "بعد أن يسدّد", ru: da ? "после акцепта тратты" : "после оплаты" } }, part3: { text: { en: holdingBank(s) === me.org.id ? " The goods are consigned to you, so the carrier delivers them only on your release, and handling the collection means agreeing to that." : "", ar: holdingBank(s) === me.org.id ? " والبضاعة مرسلة إليكم، فلا يسلّمها الناقل إلا بإفراجكم، وقبولكم التحصيل قبولٌ لذلك." : "", ru: holdingBank(s) === me.org.id ? " Товары отправлены в ваш адрес, поэтому перевозчик выдает их только с вашего разрешения, и ведение инкассо означает согласие на это." : "" } } })),
        ...(space ? { primary: { kind: "link" as const, href: `/request/?t=${space.token}#steps`, label: inLang(tx, msg("lead.planOf.15")) } } : {}) };
    }
    // under Murabaha the importer took delivery against its shipping guarantee, as its agent: its sale is due now, before
    // the importer uses or sells the goods (the owner, 3 November)
    if (s.bank === me.org.id && collectedForBank(s) && canRecordSale(st, s, me.actor)) {
      const space = bankSpace(st, s, me.org.id);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.328", { buyer: { code: `${buyer}` } })),
        body: inLang(tx, msg("lead.planOf.329", { refIn: { code: `${refIn(guaranteeOf(s)!.ref)}` } })),
        primary: { kind: "link" as const, href: space ? `/request/?t=${space.token}#financing` : `/trade/shipment/?id=${s.id}#financing`, label: inLang(tx, msg("lead.planOf.120")) }, secondary: message(counterpart) };
    }
    // the applicant asked it to amend the credit it issued: amended (a new version, for the beneficiary to accept) or
    // declined, under its reference (UCP 600 Art. 10(a))
    const amend = s.payment === "lc" ? s.checklist.find((i) => i.type === "LC" && i.owner === me.org.id && amendmentAsked(i)) : undefined;
    if (amendmentAsked(amend)) {
      const space = bankSpace(st, s, me.org.id);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.330", { buyer: { code: `${buyer}` } })),
        body: `${(inLang(tx, msg("lead.planOf.76", { part2: { code: `${L(amendmentAsked(amend)!.reason).replace(/[.\s]+$/, "")}` } })) + " ")}${inLang(tx, msg("lead.planOf.331"))}`,
        ...(space ? { primary: { kind: "link" as const, href: `/request/?t=${space.token}#asked`, label: inLang(tx, msg("lead.planOf.332")) } } : {}) };
    }
    // paid and the documents released: the proceeds go to the seller without delay (URC 522, Art. 16)
    if (set && nextActs(s, set, st.bankSets).includes("remitted"))
    { const k = s.collectionTerms, to = k ? ` ${k.account}${k.remitting ? `, ${k.remitting}` : ""}` : "";
      const payer = last?.kind === "delivered" ? instructionOf(set)?.to ?? buyer : buyer;
      // financed by the bank, the importer paid nothing: the bank bought the goods under Murabaha, or its import loan paid
      const fin = last?.kind === "delivered" ? undefined : financedBy(s), r = last?.ref ? `${refIn(last.ref)}` : "";
      const head = fin === "murabaha" ? (inLang(tx, msg("lead.planOf.848", { buyer: { code: `${buyer}` }, r: { code: `${r}` } })) + " ")
        : fin === "trust_receipt" ? (inLang(tx, msg("lead.planOf.849", { buyer: { code: `${buyer}` }, r: { code: `${r}` } })) + " ") : undefined;
      if (head) return { step: "remit", tone: "do", title: inLang(tx, msg("lead.planOf.333", { seller: { code: `${seller}` } })), body: `${head}${inLang(tx, msg("lead.planOf.334", { trim: { code: `${to.trim()}` }, to: { key: to ? "yes" : "no" }, part3: { text: { en: chargesOnImporter(s, set) ? "in full, as the collection charges are the importer's" : "less your charges", ar: chargesOnImporter(s, set) ? " كاملةً لأن رسوم التحصيل على المستورد" : " بعد خصم رسومكم", ru: chargesOnImporter(s, set) ? "полностью, так как инкассовые комиссии относятся на импортера" : "за вычетом ваших комиссий" } } }))}`, primary: open };
      return { step: "remit", tone: "do", title: inLang(tx, msg("lead.planOf.333", { seller: { code: `${seller}` } })), body: inLang(tx, msg("lead.planOf.335", { payer: { code: `${payer}` }, trim: { code: `${to.trim()}` }, to: { key: to ? "yes" : "no" }, part3: { text: { en: chargesOnImporter(s, set) ? "in full, as the collection charges are the importer's" : "less your charges", ar: chargesOnImporter(s, set) ? " كاملةً لأن رسوم التحصيل على المستورد" : " بعد خصم رسومكم", ru: chargesOnImporter(s, set) ? "полностью, так как инкассовые комиссии относятся на импортера" : "за вычетом ваших комиссий" } } })), primary: open }; }
    // the originals first: the scans let it check ahead; it examines or presents once it holds them, and records them
    // received under its own reference (the bill's or the collection's number)
    if (set && !last && !receivedOf(set)) { const sent = setOriginalsSent(set);
      // (under the credit's reference, as the bank files the presentation)
      const kRef = s.payment === "lc" ? creditOf(st, s)?.ref : undefined, under = kRef ? (" " + inLang(tx, msg("lead.planOf.850", { kRef: { code: `${kRef}` } }))) : "";
      const after = s.payment === "lc" ? inLang(tx, msg("lead.planOf.336")) : inLang(tx, msg("lead.planOf.337", { buyer: { code: `${buyer}` } }));
      // an eBL comes on the register: the set is received once it reaches you
      const certs = eblOnFile(st, s) ? certsToBank(st, s, set.docs) : [];
      const eblIn = eblReached(st, s, me.org.id);
      // with an eBL, the original certificates an agency takes on paper come by courier: recorded as they arrive
      const paperWhat = certs.some((d) => st.docs[d]?.type === "BOE") ? originalsWhat(s, { bills: false, certs: certs.map((d) => st.docs[d].type) }) : undefined;
      if (eblOnFile(st, s) && certs.length && sent && !paperInOf(set)) return { step: "docs", tone: "do", title: paperWhat ? inLang(tx, msg("lead.planOf.338", { paperWhat: { text: paperWhat } })) : inLang(tx, msg("lead.planOf.339")),
        body: `${inLang(tx, msg("lead.planOf.340", { seller: { code: `${seller}` }, part2: { code: `${sent.courier ?? ""}` }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } }, ref: { code: sent.ref ? `${sent.ref}` : "" }, part4: { text: { en: eblIn ? "" : ". The documents count as received once the eBL has reached you too", ar: eblIn ? "" : "، وتُعدّ المستندات مستلمة حين يصلكم سند الشحن الإلكتروني أيضاً", ru: eblIn ? "" : ". Документы считаются полученными, когда к вам поступит и электронный коносамент" } } }))} ${after}`, primary: open };
      if (eblOnFile(st, s)) { const now0 = eblActiveHolder(st, s);
        const from = now0 && now0 !== s.exporter && now0 !== me.org.id ? now0 : s.exporter;
        // an eBL passes only to a verified company: a bank without its account on Sila opens it first, or the documents
        // never count as received (its holder waits on it, as its own screen says)
        if (!eblIn && !eblReady(st, me.org.id)) return { step: "docs", tone: "do", title: inLang(tx, msg("lead.planOf.341")),
          body: `${inLang(tx, msg("lead.planOf.342", { seller: { code: `${seller}` }, part2: { text: { en: s.payment === "lc" ? "presented" : "sent", ar: s.payment === "lc" ? "قدّم" : "أرسل", ru: s.payment === "lc" ? "представил" : "направил" } }, countOf: { text: countOf("document", set.docs.length) }, under: { code: `${under}` }, name: { code: `${name(from)}` }, cONTACT: { code: `${CONTACT}` } }))} ${after}`, primary: open };
        return { step: "docs", tone: "wait", title: eblIn ? (paperWhat ? inLang(tx, msg("lead.planOf.343", { paperWhat: { text: paperWhat }, seller: { code: `${seller}` } })) : inLang(tx, msg("lead.planOf.344", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } }))) : inLang(tx, msg("lead.planOf.345", { name: { code: `${name(from)}` } })), body: `${inLang(tx, msg("lead.planOf.346", { part2: { text: { en: s.payment === "lc" ? "presented" : "sent", ar: s.payment === "lc" ? "قدّم" : "أرسل", ru: s.payment === "lc" ? "представил" : "направил" } }, countOf: { text: countOf("document", set.docs.length) }, under: { code: `${under}` }, eblIn: { key: eblIn ? "yes" : "no" }, length: { key: certs.length ? "yes" : "no" } }))} ${after}`, primary: open }; }
      return sent ? { step: "docs", tone: "do", title: inLang(tx, msg("lead.originalsIn")), body: `${tx(`${seller} sent the originals of its ${countOf("document", set.docs.length).en}${under} by ${sent.courier ?? ""} on ${day(sent.at, "en")}${sent.ref ? `, tracking number ${sent.ref}` : ""}. Record them here with your reference once they reach you.`, `أرسل المورد ${seller} أصول مستنداته${under} عبر ${sent.courier ?? ""} في ${day(sent.at, "ar")}${sent.ref ? `، رقم التتبع ${sent.ref}` : ""}. سجّلوا استلامها هنا بمرجعكم عند وصولها.`, `${seller} отправил оригиналы своих документов (${set.docs.length})${under} через ${sent.courier ?? ""} ${day(sent.at, "ru")}${sent.ref ? `, номер отслеживания ${sent.ref}` : ""}. Отметьте их здесь со своим номером, когда они поступят.`)} ${after}`, primary: open }
        : { step: "docs", tone: "wait", title: inLang(tx, msg("lead.planOf.348", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } })), body: `${inLang(tx, msg("lead.planOf.349", { part2: { text: { en: s.payment === "lc" ? "presented" : "sent", ar: s.payment === "lc" ? "قدّم" : "أرسل", ru: s.payment === "lc" ? "представил" : "направил" } }, countOf: { text: countOf("document", set.docs.length) }, under: { code: `${under}` } }))} ${after}`, primary: open }; }
    if (set && !last) {
      return s.payment === "lc"
        ? { tone: "do", title: inLang(tx, msg("lead.planOf.350")), body: inLang(tx, msg("lead.planOf.351", { seller: { code: `${seller}` }, countOf: { text: countOf("document", set.docs.length) }, creditOf: { text: { en: creditOf(st, s)?.ref ?? "the credit", ar: creditOf(st, s)?.ref ?? "الاعتماد", ru: creditOf(st, s)?.ref ?? "аккредитив" } } })), primary: open }
        : { step: "present", tone: "do", title: inLang(tx, msg("lead.planOf.244", { bankName: { code: `${buyer}` } })), body: inLang(tx, msg("lead.planOf.353", { seller: { code: `${seller}` }, countOf: { text: countOf("document", set.docs.length) }, part2: { text: { en: da ? " against acceptance of the draft" : "", ar: da ? " مقابل قبول الكمبيالة" : "", ru: da ? " против акцепта тратты" : "" } }, requestName: { text: requestName(s) } })), primary: advise! };
    }
    // what it advised missing or other than listed, sent since: recorded received under its reference (URC 522 Art. 12(a))
    if (set && shortDue(set)) { const sent = shortSent(set)!, list = shortList(st, s, set, false);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.354")),
        body: inLang(tx, msg("lead.planOf.355", { seller: { code: `${seller}` }, part2: { text: { en: lowerFirst(list.en), ar: list.ar, ru: lowerFirst(ruOf(list)) } }, courier: { code: `${sent.courier}` }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } }, ref: { code: sent.ref ? `${sent.ref}` : "" } })), primary: open }; }
    // taken up: released to the buyer once it settles, pays or accepts (with the eBL, endorsing it releases them). The
    // importer pays at the bank, never in Sila, and records it here; the bank confirms it with its own act
    if (set && last && (last.kind === "complying" || last.kind === "presented" || last.kind === "unpaid")) {
      const said = set.drawee, due = adviceOf(set) ? adviceTotal(adviceOf(set)!) : collectionDue(st, set);
      // (a credit's request is settled, as the importer and the set name it; a collection's is paid)
      const marked = (x: { on?: string; at: string; ref?: string }) => s.payment === "lc"
        ? inLang(tx, msg("lead.planOf.356", { day: { text: { en: day(x.on ?? x.at, "en"), ar: day(x.on ?? x.at, "ar"), ru: day(x.on ?? x.at, "ru") } }, ref: { code: x.ref ? `${x.ref}` : "" } }))
        : inLang(tx, msg("lead.planOf.357", { day: { text: { en: day(x.on ?? x.at, "en"), ar: day(x.on ?? x.at, "ar"), ru: day(x.on ?? x.at, "ru") } }, ref: { code: x.ref ? `${x.ref}` : "" } }));
      // the importer pays on the bank's advice: the bank sends it first (a credit's, once it took the documents up)
      if (!adviceOf(set) && adviceDue(s, set, st.bankSets)) return { tone: "do", title: inLang(tx, msg("lead.planOf.358", { buyer: { code: `${buyer}` }, requestName: { text: requestName(s) } })),
        // (financed by the bank: the importer signs its trust receipt, or agrees its Murabaha sale, and pays nothing now)
        body: financedBy(s)
          ? (financedBy(s) === "murabaha"
            ? tx(`${s.payment === "lc" ? "You hold the goods, bought under the credit." : `You buy the goods on ${owns(seller)} documents.`} Upload your Murabaha contract as your system issues it: the importer agrees it with you here, then you record the sale and release the documents.`, `البضاعة في حيازتكم، اشتريتموها بموجب الاعتماد. ارفعوا عقد المرابحة كما يصدره نظامكم، فيوافق عليه المستورد معكم هنا، ثم تسجّلون البيع وتفرجون عن المستندات.`, `${s.payment === "lc" ? "Товары у вас — куплены по аккредитиву." : `Вы покупаете товары по документам: ${seller}.`} Загрузите договор мурабахи из вашей системы: импортер согласует его здесь, затем вы записываете продажу и выдаете документы.`)
            : inLang(tx, msg("lead.planOf.359")))
          : tx(`Upload it as your system issues it. The importer ${s.payment === "lc" ? "settles" : da ? "accepts the draft" : "pays"} on it through you, and marks it here.`, `ارفعوه كما يصدره نظامكم. ${s.payment === "lc" ? "يسوّي" : da ? "يقبل" : "يسدّد"} المستورد${da && s.payment !== "lc" ? " الكمبيالة" : ""} بناءً عليه عبركم، ويعلّم ذلك هنا.`, `Загрузите его в том виде, в каком его выдает ваша система. Импортер ${s.payment === "lc" ? "производит расчет" : da ? "акцептует тратту" : "платит"} по нему через вас и отмечает это здесь.`), primary: advise! };
      const release = held ? inLang(tx, msg("lead.planOf.360")) : inLang(tx, msg("lead.planOf.361"));
      // (the same act releases the goods consigned to the bank: the endorsement, or the release it records; never a second act)
      const withGoods = !goods ? "" : held ? inLang(tx, msg("lead.planOf.362")) : inLang(tx, msg("lead.planOf.363"));
      // under Murabaha, the goods it bought are sold to the importer before the documents go to it
      if (said?.pay && !saleBeforeRelease(s)) { const space = bankSpace(st, s, me.org.id);
        return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.328", { buyer: { code: `${buyer}` } })),
          // (a bill of lading to the bank's order; an air waybill or a road consignment note names it consignee)
          body: inLang(tx, msg("lead.planOf.364", { refIn: { code: `${refIn(financingAnswer(s)!.ref)}` }, part2: { text: { en: `${held ? "with the eBL, endorsed to you" : s.mode === "sea" && s.billKind !== "swb" ? "under the bill of lading made out to your order" : `as consignee on the ${s.mode === "sea" ? lowerFirst(docOn(s, "BL").en) : s.mode === "air" ? "air waybill" : "road consignment note"}`}`, ar: `${held ? "بسند الشحن الإلكتروني المظهَّر إليكم" : s.mode === "sea" && s.billKind !== "swb" ? "بسند الشحن لأمركم" : `مرسلةً إليكم ${s.mode === "sea" ? `ب${docOn(s, "BL").ar}` : s.mode === "air" ? "بوثيقة الشحن الجوي" : "بسند النقل البري"}`}`, ru: `${held ? "по электронному коносаменту, индоссированному вам" : s.mode === "sea" && s.billKind !== "swb" ? "по коносаменту, выписанному вашему приказу" : `как грузополучатель по документу «${s.mode === "sea" ? ruOf(docOn(s, "BL")) : s.mode === "air" ? "авианакладная" : "автотранспортная накладная"}»`}` } } })),
          primary: { kind: "link" as const, href: space ? `/request/?t=${space.token}#financing` : `/trade/shipment/?id=${s.id}#financing`, label: inLang(tx, msg("lead.planOf.120")) } }; }
      // (financed by the bank: the importer signed its trust receipt, or agreed its Murabaha sale, and pays nothing now)
      const tr = financedBy(s) === "trust_receipt";
      // (under Murabaha, sold to the importer on deferred payment: nothing to wait for before the release)
      const sold = financedBy(s) === "murabaha" ? financingSold(s) : undefined;
      if (said?.pay && sold) return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.365", { buyer: { code: `${buyer}` } })),
        body: `${inLang(tx, msg("lead.planOf.366", { ref: { code: sold.ref ? `${sold.ref}` : "" }, day: { text: { en: day(sold.at, "en"), ar: day(sold.at, "ar"), ru: day(sold.at, "ru") } } }))} ${held
          ? inLang(tx, msg("lead.planOf.367", { part2: { text: { en: goods ? ", and the goods consigned to you with them" : "", ar: goods ? "، ومعها البضاعة المرسلة إليكم" : "", ru: goods ? ", а вместе с ними — товары, отправленные в ваш адрес" : "" } } }))
          : inLang(tx, msg("lead.planOf.368", { part2: { text: { en: goods ? ". This releases the goods consigned to you too" : "", ar: goods ? "، ويُفرج معه عن البضاعة المرسلة إليكم" : "", ru: goods ? ". Это также означает выдачу товаров, отправленных в ваш адрес" : "" } } }))}`,
        primary: held ? titlePass : open };
      if (said?.pay && tr) return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.365", { buyer: { code: `${buyer}` } })),
        body: `${inLang(tx, msg("lead.planOf.369", { day: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } } }))} ${held
          ? inLang(tx, msg("lead.planOf.370", { part2: { text: { en: goods ? ", and the goods consigned to you with them" : "", ar: goods ? "، ومعها البضاعة المرسلة إليكم" : "", ru: goods ? ", а вместе с ними — товары, отправленные в ваш адрес" : "" } } }))
          : inLang(tx, msg("lead.planOf.371", { part2: { text: { en: goods ? ". This releases the goods consigned to you too" : "", ar: goods ? "، ويُفرج معه عن البضاعة المرسلة إليكم" : "", ru: goods ? ". Это также означает выдачу товаров, отправленных в ваш адрес" : "" } } }))}`,
        primary: held ? titlePass : open };
      if (said?.pay && s.payment === "lc") return { tone: "do", title: inLang(tx, msg("lead.planOf.365", { buyer: { code: `${buyer}` } })),
        body: `${marked(said)}. ${tx("Once the funds are with you, ", "بعد وصول المبلغ إليكم ", "Когда средства поступят к вам, ")}${held ? inLang(tx, msg("lead.planOf.360")) : inLang(tx, msg("lead.planOf.372"))}${withGoods}.`,
        primary: held ? titlePass : open };
      if (said && !said.pay && last.kind === "presented") return { step: "settle", tone: "do", title: da ? inLang(tx, msg("lead.planOf.373")) : inLang(tx, msg("lead.planOf.374")),
        body: inLang(tx, msg("lead.planOf.375", { buyer: { code: `${buyer}` }, part2: { text: { en: da ? "to accept the draft" : "the documents", ar: da ? "قبول الكمبيالة" : "المستندات", ru: da ? "акцептовать тратту" : "документы" } }, sentence: { code: `${sentence(said.reason ?? "")}` }, part3: { text: { en: da ? "the draft as not accepted" : "the documents as unpaid", ar: da ? "الكمبيالة غير مقبولة" : "المستندات غير مسددة", ru: da ? "тратту как неакцептованную" : "документы как неоплаченные" } }, seller: { code: `${seller}` } })), primary: open };
      if (said?.pay) return da ? { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.376", { owns: { text: { en: owns(buyer), ar: buyer, ru: buyer } } })),
          body: inLang(tx, msg("lead.planOf.377", { day: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } }, part2: { text: { en: held ? "Endorse the eBL to it to release the documents" : "Record the acceptance with your reference and the draft's maturity date", ar: held ? "ظهّروا سند الشحن الإلكتروني إليه للإفراج عن المستندات" : "سجّلوا القبول بمرجعكم مع تاريخ استحقاق الكمبيالة", ru: held ? "Индоссируйте на него электронный коносамент, чтобы выдать документы" : "Запишите акцепт с вашим номером и датой платежа по тратте" } }, withGoods: { code: `${withGoods}` } })),
          primary: held ? titlePass : open }
        : { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.378", { owns: { text: { en: owns(buyer), ar: buyer, ru: buyer } } })),
          body: `${marked(said)}. ${tx("Once the funds are with you, ", "بعد وصول المبلغ إليكم ", "Когда средства поступят к вам, ")}${release}${withGoods}.`,
          primary: held ? titlePass : open };
      // not paid (or not accepted): the bank holds the documents for the seller's instruction and acts on it; it may
      // still release them if the importer pays after all (URC 522 Art. 26(c)(iii))
      if (last.kind === "unpaid") {
        const ins = unpaidInstruction(set), k = unpaidInstructionKind(set) ?? s.collectionTerms?.onUnpaid, until = returnFreeFrom(set);
        const from = ins ? inLang(tx, msg("lead.planOf.379", { day: { text: { en: day(ins.at, "en"), ar: day(ins.at, "ar"), ru: day(ins.at, "ru") } }, part2: { code: `${ins.note ? `: ${ins.note}` : ""}` } })) : k === "protest" ? inLang(tx, msg("lead.planOf.380", { part2: { text: { en: da ? "it isn't accepted" : "they aren't paid", ar: da ? "تُقبل" : "تُسدَّد", ru: da ? "она не акцептована" : "они не оплачены" } } }))
          : inLang(tx, msg("lead.planOf.381", { part2: { text: { en: da ? "the draft isn't accepted" : "they aren't paid", ar: da ? "تُقبل الكمبيالة" : "تُسدَّد", ru: da ? "тратта не акцептована" : "они не оплачены" } } }));
        // (its reference is on the row under the lead, with the day and the reason: said once, audit of 15 November)
        const didnt = inLang(tx, msg("lead.planOf.851", { da: { key: da ? "yes" : "no" }, buyer: { code: `${buyer}` } }));
        if (ins && unpaidInstructionKind(set) === "amend") return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.382", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } })),
          body: `${didnt} ${inLang(tx, msg("lead.planOf.383", { instructionWhat: { text: instructionWhat(st, s, set, ins) }, requestName: { text: requestName(s) } }))}`, primary: advise! };
        if (ins && unpaidInstructionKind(set) === "deliver") return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.365", { buyer: { code: `${ins.to}` } })),
          body: `${didnt} ${inLang(tx, msg("lead.planOf.385", { seller: { code: `${seller}` }, instructionWhat: { text: instructionWhat(st, s, set, ins) }, part2: { text: { en: goods ? ", which releases the goods consigned to you too" : "", ar: goods ? "، ويُفرج معه عن البضاعة المرسلة إليكم" : "", ru: goods ? ", что также означает выдачу товаров, отправленных в ваш адрес" : "" } } }))}`, primary: open };
        if (k === "return" || k === "protest") return { step: "settle", tone: "do", title: k === "protest" ? inLang(tx, msg("lead.planOf.386", { seller: { code: `${seller}` } })) : inLang(tx, msg("lead.planOf.387", { seller: { code: `${seller}` } })),
          body: `${didnt} ${from}. ${inLang(tx, msg("lead.planOf.388"))}`, primary: open };
        // no instruction 60 days after the advice: the bank may return them (Art. 26(c)(iii))
        if (!ins && until && kwDay(new Date(now).toISOString()) >= kwDay(until)) return { step: "settle", tone: "do", title: inLang(tx, msg("lead.planOf.389", { seller: { code: `${seller}` } })),
          body: `${didnt} ${inLang(tx, msg("lead.planOf.390"))}`, primary: open };
        return { step: "settle", tone: "wait", title: inLang(tx, msg("lead.planOf.391", { seller: { code: `${seller}` } })),
          body: `${didnt} ${ins ? inLang(tx, msg("lead.planOf.392")) : inLang(tx, msg("lead.planOf.393", { until: { date: until } }))} ${inLang(tx, msg("lead.planOf.394", { part2: { text: { en: da ? "accepts the draft" : "pays", ar: da ? "قبل" : "سدّد", ru: da ? "акцептует тратту" : "платит" } } }))}`,
          primary: open };
      }
      // (financed by the bank: the importer signs its trust receipt, or agrees its Murabaha sale, and pays nothing now)
      const fin = financedBy(s);
      const once = fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.395"))
        : fin === "murabaha" ? inLang(tx, msg("lead.planOf.396"))
        : s.payment === "lc" ? inLang(tx, msg("lead.planOf.397")) : da ? inLang(tx, msg("lead.planOf.398")) : inLang(tx, msg("lead.planOf.399"));
      // (until the importer answers, the bank waits on it: the release is its step once it has)
      return { step: "settle", tone: "wait", title: fin === "trust_receipt" ? inLang(tx, msg("lead.planOf.400", { buyer: { code: `${buyer}` } }))
        : fin === "murabaha" ? inLang(tx, msg("lead.planOf.401", { buyer: { code: `${buyer}` } }))
        : s.payment === "lc" ? inLang(tx, msg("lead.planOf.402", { buyer: { code: `${buyer}` }, part2: { code: `${due ? ` ${due}` : ""}` } })) : da ? inLang(tx, msg("lead.planOf.403", { buyer: { code: `${buyer}` } })) : inLang(tx, msg("lead.planOf.404", { buyer: { code: `${buyer}` }, part2: { code: `${due ? ` ${due}` : ""}` } })),
        body: held ? `${once}${inLang(tx, msg("lead.planOf.405", { part2: { text: { en: goods ? " and the goods consigned to you" : "", ar: goods ? " والبضاعة المرسلة إليكم" : "", ru: goods ? " и товары, отправленные в ваш адрес" : "" } } }))}`
          : `${once}${inLang(tx, msg("lead.planOf.406", { part2: { text: { en: goods ? ", which releases the goods consigned to you too" : "", ar: goods ? "، ويُفرج معه عن البضاعة المرسلة إليكم" : "", ru: goods ? ", что также означает выдачу товаров, отправленных в ваш адрес" : "" } } }))}${ownSg}`,
        primary: held ? titlePass : open };
    }
    // refused under the credit: what the bank does next follows what its notice said (UCP 600 Art. 16(c)(iii)) and the
    // applicant's answer on a waiver; each is its own decision, recorded here under its reference
    if (set && last?.kind === "discrepant" && s.payment === "lc") {
      const by = presentBy(st, s), until = by && kwDay(new Date(now).toISOString()) <= kwDay(by) ? (" " + inLang(tx, msg("lead.planOf.852", { by: { date: by } }))) : "";
      if (last.disposal === "returning") return { tone: "do", title: inLang(tx, msg("lead.planOf.387", { seller: { code: `${seller}` } })), body: inLang(tx, msg("lead.planOf.407", { refIn: { code: `${refIn(last.ref)}` } })), primary: open! };
      if (waives(set)) return { tone: "do", title: inLang(tx, msg("lead.planOf.279", { name: { code: `${buyer}` } })), body: inLang(tx, msg("lead.planOf.409", { day: { text: { en: day(waiverOf(set)!.at, "en"), ar: day(waiverOf(set)!.at, "ar"), ru: day(waiverOf(set)!.at, "ru") } }, seller: { code: `${seller}` } })), primary: open! };
      // (an eBL it holds among the documents it refused is amended only at its holder's request: back with the seller)
      const eblBack = (last.docs ?? []).map((d) => st.docs[d]).find((d) => holdsActiveEbl(d, me.org.id));
      if (waiverOf(set)) return { tone: "do", title: inLang(tx, msg("lead.planOf.281", { name: { code: `${buyer}` } })), body: eblBack
        ? inLang(tx, msg("lead.planOf.411", { day: { text: { en: day(waiverOf(set)!.at, "en"), ar: day(waiverOf(set)!.at, "ar"), ru: day(waiverOf(set)!.at, "ru") } }, seller: { code: `${seller}` }, name: { code: `${name(eblOf(eblBack)!.carrier)}` }, until: { code: `${until}` } }))
        : inLang(tx, msg("lead.planOf.412", { day: { text: { en: day(waiverOf(set)!.at, "en"), ar: day(waiverOf(set)!.at, "ar"), ru: day(waiverOf(set)!.at, "ru") } }, seller: { code: `${seller}` }, until: { code: `${until}` } })), primary: open! };
      if (last.disposal === "instructions") return { tone: "do", title: inLang(tx, msg("lead.planOf.413", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } })), body: inLang(tx, msg("lead.planOf.414", { refIn: { code: `${refIn(last.ref)}` }, until: { code: `${until}` } })), primary: open! };
      // (what it sent back for correction with its refusal is part of it, said here: never a correction it waits on
      // apart, which read "Waiting for … to correct the commercial invoice" over documents held for the applicant's
      // waiver; manual run E5)
      const back = (last.docs ?? []).filter((d) => !!st.docs[d]);
      const sentBackSaid = back.length ? `${inLang(tx, msg("lead.planOf.sentBack", { who: { key: "you" }, bank: { code: "" }, docs: { list: back.map((id) => ({ docType: st.docs[id]!.type })) }, seller: { code: `${seller}` } }), { s })} ` : "";
      return { tone: "wait", title: L(actName(s, last.kind)), body: `${sentence(L(DISPOSAL[last.disposal ?? "holding"]))}${sentBackSaid}${last.disposal === "waiver" ? inLang(tx, msg("lead.planOf.415", { buyer: { code: `${buyer}` } })) : inLang(tx, msg("lead.planOf.416", { buyer: { code: `${buyer}` }, seller: { code: `${seller}` } }))}${until}`, primary: open! };
    }
    const to = held ? titleNextNow(st, s, eblOf(held)!, held.consignee).find((x) => x.expected)?.to : undefined;
    // the buyer's bank holds title for the credit or the collection: it passes it to the buyer only on its release
    // (above, once the buyer has settled, paid or accepted); a bank on the way passes it on to the next
    // released on the seller's instruction to a party not on the file: the eBL reaches it outside Sila, on its own eBL
    // platform or as paper originals the line issues in its place (the file closes once the eBL ends: policy.ts eblLive)
    const mine = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === me.org.id && !replacementOf(x)).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0];
    const outside = held && s.payment === "cad" && instructionKind(mine) === "deliver" && !!instructionOf(mine)!.to && !instructionOf(mine)!.drawee ? actsOf(mine)?.find((x) => x.kind === "delivered") : undefined;
    if (held && outside) { const party = instructionOf(mine)!.to!, line = name(eblOf(held)!.carrier);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.417", { party: { code: `${party}` } })),
        body: inLang(tx, msg("lead.planOf.418", { owns: { text: { en: owns(seller), ar: seller, ru: seller } }, refIn: { code: `${refIn(outside.ref)}` }, line: { code: `${line}` } })),
        primary: titlePass }; }
    if (held && me.org.id === s.bank && to === s.importer && (s.payment === "lc" || s.payment === "cad")) return { tone: "wait", title: inLang(tx, msg("lead.planOf.419")),
      body: inLang(tx, msg("lead.planOf.420", { part2: { text: { en: s.payment === "lc" ? "credit" : "collection", ar: s.payment === "lc" ? "الاعتماد" : "التحصيل", ru: s.payment === "lc" ? "аккредитиву" : "инкассо" } }, buyer: { code: `${buyer}` }, part3: { text: { en: s.payment === "lc" ? "settled" : da ? "accepted the draft" : "paid", ar: s.payment === "lc" ? "تسوية المستورد" : da ? "قبول المستورد الكمبيالة" : "سداد المستورد", ru: s.payment === "lc" ? "произвел расчет" : da ? "акцептовал тратту" : "оплатил" } } })), primary: open ?? titlePass };
    if (held) return { tone: "do", title: inLang(tx, msg("lead.planOf.240")), body: to ? inLang(tx, msg("lead.planOf.421", { name: { code: `${name(to)}` } })) : inLang(tx, msg("lead.planOf.422")), primary: titlePass };
    // goods consigned to it: released once the importer has paid or accepted, from its page (GoodsAtBank)
    if (goods) {
      const space = bankSpace(st, s, me.org.id), here = { kind: "link" as const, href: space ? `/request/?t=${space.token}#goods` : `/trade/shipment/?id=${s.id}#goods`, label: inLang(tx, msg("lead.planOf.423")) };
      const settled = (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === me.org.id && releasedToImporter(x));
      // the documents went back unpaid, or refused: the goods stay at its disposal until it decides what to do with them
      const mine = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === me.org.id && !replacementOf(x)).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0];
      const back = actsOf(mine)?.at(-1);
      // (the seller's instruction on the goods, once given, leads: release them where it names, or keep them; owner, 13 November)
      // (given only once the collection ended unpaid: policy.ts instructsBankOnGoods)
      const told = !settled && holdingBank(s) === me.org.id && !holdReleased(s) ? holdInstruction(s) : undefined;
      if (told?.kind === "release") return { tone: "do", title: inLang(tx, msg("lead.planOf.424", { to: { code: `${told.to}` } })),
        body: inLang(tx, msg("lead.planOf.425", { part2: { text: { en: upperFirst(seller), ar: seller } }, day: { text: { en: day(told.at, "en"), ar: day(told.at, "ar"), ru: day(told.at, "ru") } }, to: { code: `${told.to}` } })), primary: here };
      if (told?.kind === "keep") return { tone: "wait", title: inLang(tx, msg("lead.planOf.426")),
        body: inLang(tx, msg("lead.planOf.427", { part2: { text: { en: upperFirst(seller), ar: seller } }, day: { text: { en: day(told.at, "en"), ar: day(told.at, "ar"), ru: day(told.at, "ru") } } })), primary: here };
      if (!settled && back && (back.kind === "returned" || back.kind === "dishonoured")) return { tone: "wait", title: inLang(tx, msg("lead.planOf.426")),
        body: inLang(tx, msg("lead.planOf.428", { part2: { text: { en: `${back.kind === "returned" ? `returned the documents to ${seller}` : "recorded the draft unpaid at maturity"}`, ar: `${back.kind === "returned" ? `أعدتم المستندات إلى ${seller}` : "سجّلتم الكمبيالة غير مسددة عند الاستحقاق"}`, ru: `${back.kind === "returned" ? `вернул документы компании ${seller}` : "записал тратту неоплаченной в срок"}` } }, refIn: { code: `${refIn(back.ref)}` }, owns: { text: { en: owns(seller), ar: seller, ru: seller } }, buyer: { code: `${buyer}` } })), ...(here ? { primary: here } : {}) };
      return settled ? { tone: "do", title: inLang(tx, msg("lead.planOf.424", { to: { code: `${buyer}` } })), body: inLang(tx, msg("lead.planOf.430", { part2: { text: { en: da ? "accepted the draft" : "paid", ar: da ? "قبل الكمبيالة" : "سدّد", ru: da ? "акцептовал тратту" : "оплатил" } } })), ...(here ? { primary: here } : {}) }
        // (until then there is nothing to release: what it can open is the documents)
        : { tone: "wait", title: inLang(tx, msg("lead.planOf.426")), body: financingKind(s) === "murabaha" && financingGranted(s)
          // (under Murabaha the goods are the bank's until it sells them to the importer)
          ? inLang(tx, msg("lead.planOf.431", { buyer: { code: `${buyer}` } }))
          : inLang(tx, msg("lead.planOf.432", { buyer: { code: `${buyer}` }, part2: { text: { en: s.payment === "lc" ? "settled under the credit" : da ? "accepted the draft" : "paid", ar: s.payment === "lc" ? "تسوية المستورد بموجب الاعتماد" : da ? "قبول المستورد الكمبيالة" : "سداد المستورد", ru: s.payment === "lc" ? "произведет расчет по аккредитиву" : da ? "акцептует тратту" : "оплатит" } } })), primary: open ?? message(counterpart) };
    }
    // the accepted draft unpaid at maturity: it goes back to the seller, protested where it instructed (URC 522 Art. 24, 26)
    if (set && last?.kind === "dishonoured") {
      const k = unpaidInstructionKind(set) ?? (s.collectionTerms?.protest ? "protest" : s.collectionTerms?.onUnpaid);
      // (held, and the importer marked it paid since: the bank confirms the payment once the funds are in)
      const paid = k === "hold" && paysAtMaturity(set) && maturityAnswer(set)!.at >= last.at ? maturityAnswer(set) : undefined;
      if (paid) return { step: "draft", tone: "do", title: inLang(tx, msg("lead.planOf.433", { owns: { text: { en: owns(buyer), ar: buyer, ru: buyer } } })),
        body: inLang(tx, msg("lead.planOf.434", { refIn: { code: `${refIn(last.ref)}` }, owns: { text: { en: owns(seller), ar: seller, ru: seller } }, day: { text: { en: day(paid.on ?? paid.at, "en"), ar: day(paid.on ?? paid.at, "ar"), ru: day(paid.on ?? paid.at, "ru") } } })), primary: open };
      return k === "hold" ? { step: "draft", tone: "wait", title: inLang(tx, msg("lead.planOf.435", { seller: { code: `${seller}` } })), body: inLang(tx, msg("lead.planOf.436", { refIn: { code: `${refIn(last.ref)}` }, buyer: { code: `${buyer}` } })), primary: open }
        : { step: "draft", tone: "do", title: k === "protest" ? inLang(tx, msg("lead.planOf.437", { seller: { code: `${seller}` } })) : inLang(tx, msg("lead.planOf.438", { seller: { code: `${seller}` } })),
          body: inLang(tx, msg("lead.planOf.439", { refIn: { code: `${refIn(last.ref)}` } })), primary: open };
    }
    // the accepted draft falls due: the bank records whether it was paid, with the importer's answer if it gave one
    if (set && last?.kind === "accepted" && last.maturity && kwDay(new Date(now).toISOString()) >= kwDay(last.maturity)) {
      const said = maturityAnswer(set);
      return { step: "draft", tone: "do", title: inLang(tx, msg("lead.planOf.440")), body: said?.pay ? inLang(tx, msg("lead.planOf.441", { day: { text: { en: day(last.maturity, "en"), ar: day(last.maturity, "ar"), ru: day(last.maturity, "ru") } }, buyer: { code: `${buyer}` }, day2: { text: { en: day(said.on ?? said.at, "en"), ar: day(said.on ?? said.at, "ar"), ru: day(said.on ?? said.at, "ru") } }, ref: { code: said.ref ? `${said.ref}` : "" }, seller: { code: `${seller}` } }))
        : said ? inLang(tx, msg("lead.planOf.442", { day: { text: { en: day(last.maturity, "en"), ar: day(last.maturity, "ar"), ru: day(last.maturity, "ru") } }, buyer: { code: `${buyer}` }, sentence: { code: `${sentence(said.reason ?? "")}` }, seller: { code: `${seller}` } }))
        : inLang(tx, msg("lead.planOf.443", { day: { text: { en: day(last.maturity, "en"), ar: day(last.maturity, "ar"), ru: day(last.maturity, "ru") } }, buyer: { code: `${buyer}` } })), primary: open };
    }
    // (collecting, the accepted draft is done on its step list and its maturity is the draft's step in hand: the list
    // leads with it and says its day; nothing above it says either again)
    // (the importer marked it paid before it falls due, as a drawee may: the bank confirms once the funds are in. The
    // heading read "Waiting for the draft to fall due" over "marked it paid", audit of 15 November)
    const early = set && last?.kind === "accepted" && s.payment === "cad" && s.bank === me.org.id && paysAtMaturity(set) ? maturityAnswer(set) : undefined;
    if (early) return { step: "draft", tone: "do", title: inLang(tx, msg("lead.planOf.440")),
      body: inLang(tx, msg("lead.planOf.444", { buyer: { code: `${buyer}` }, day: { text: { en: day(early.on ?? early.at, "en"), ar: day(early.on ?? early.at, "ar"), ru: day(early.on ?? early.at, "ru") } }, ref: { code: early.ref ? `${early.ref}` : "" }, part3: { text: { en: `${last?.maturity ? `, before it falls due on ${day(last.maturity, "en")}` : ""}`, ar: `${last?.maturity ? `، قبل استحقاقها في ${day(last.maturity, "ar")}` : ""}`, ru: `${last?.maturity ? `, до наступления срока ее оплаты ${day(last.maturity, "ru")}` : ""}` } }, seller: { code: `${seller}` } })), primary: open };
    if (set && last?.kind === "accepted" && s.payment === "cad" && s.bank === me.org.id) return { step: "draft", tone: "wait", title: inLang(tx, msg("lead.planOf.445")),
      // (the form under it records a payment made before then too: it sat there unexplained, audit of 15 November)
      body: inLang(tx, msg("lead.planOf.446", { buyer: { code: `${buyer}` } })), primary: open };
    if (set && last) return { tone: "wait", title: L(actName(s, last.kind, actsOf(set))), body: last.kind === "accepted" && last.maturity
      ? inLang(tx, msg("lead.planOf.447", { day: { text: { en: day(last.maturity, "en"), ar: day(last.maturity, "ar"), ru: day(last.maturity, "ru") } } }))
      : inLang(tx, msg("lead.planOf.448", { ref: { code: last.ref ? `${last.ref}` : "" }, day: { text: { en: day(last.at, "en"), ar: day(last.at, "ar"), ru: day(last.at, "ru") } } })), primary: open };
    // its part done: the last act on the set presented to it, whatever the declaration's state
    const ended = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === me.org.id && !replacementOf(x) && !bankDeclined(x) && actsOf(x)?.length).sort((a, b) => (presentedOn(b) ?? "").localeCompare(presentedOn(a) ?? ""))[0];
    const end = actsOf(ended)?.at(-1);
    // returned under a credit still open: the beneficiary may present corrected documents to it again (UCP 600 Art. 16)
    const openTill = s.payment === "lc" && end?.kind === "returned" && !isCancelled(s) ? presentBy(st, s) : undefined;
    // (its act, reference and day are on the set's row under the lead: the lead says what may still come, run 355, D470)
    if (ended && end && openTill && kwDay(new Date(now).toISOString()) <= kwDay(openTill) && !nextActs(s, ended, st.bankSets).length) return { tone: "wait",
      title: inLang(tx, msg("lead.planOf.449", { name: { code: `${name(s.exporter)}` }, day: { text: { en: day(openTill, "en"), ar: day(openTill, "ar"), ru: day(openTill, "ru") } } })),
      body: inLang(tx, msg("lead.planOf.450")),
      primary: { kind: "link", href: bankSetHref(me, s, ended.id), label: inLang(tx, msg("lead.planOf.138")) } };
    // (collecting, each act is on its collection's step list with its reference and day: the page leads with its part
    // done, never with its last act said again above the list)
    if (ended && end && !nextActs(s, ended, st.bankSets).length && s.payment === "cad" && s.bank === me.org.id) return { tone: "done", title: inLang(tx, msg("lead.planOf.451")),
      body: ownSg ? ownSg.trim() : inLang(tx, msg("lead.planOf.452", { name: { code: `${name(s.importer)}` }, name2: { code: `${name(s.exporter)}` } })),
      primary: { kind: "link", href: bankSetHref(me, s, ended.id), label: inLang(tx, msg("lead.planOf.138")) } };
    // (under a credit too: its last act, reference and day are on its set's row under the lead, which says the part is
    // done; the lead said the act and its reference again over it, run L1 on Test, D446)
    if (ended && end && !nextActs(s, ended, st.bankSets).length) return { tone: "done", title: inLang(tx, msg("lead.planOf.451")),
      body: ownSg ? ownSg.trim() : inLang(tx, msg("lead.planOf.452", { name: { code: `${name(s.importer)}` }, name2: { code: `${name(s.exporter)}` } })),
      primary: { kind: "link", href: bankSetHref(me, s, ended.id), label: inLang(tx, msg("lead.planOf.138")) } };
    // (its part ended: the clearance that follows is the importer's and its broker's, never the bank's to follow)
    if (bankSettledAt(s) && (s.bank === me.org.id || s.sellerBank === me.org.id)) return { tone: "done", title: inLang(tx, msg("lead.planOf.451")), body: inLang(tx, msg("lead.planOf.452", { name: { code: `${name(s.importer)}` }, name2: { code: `${name(s.exporter)}` } })) };
  }

  // the shipping agent that delivered against the bank's shipping guarantee: it holds the guarantee until an original
  // bill is handed in, once the bank has released them, and gives it back to the importer for it (where it stands: bills.ts)
  const agentGuarantee = (): Plan | undefined => {
    const stage = guaranteeStage(s);
    if (me.org.id === s.agent && (stage === "delivered" || stage === "recorded") && sg && !later.some((i) => i.owner === me.org.id && i.type === "DO")) {
      const released = canReturnGuarantee(st, s, me.actor), imp = name(s.importer);
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.453", { anOriginal: { text: anOriginal(s) } })),
        body: `${L(guaranteeLine(st, s, me.org.id)!)} ${released
          ? inLang(tx, msg("lead.planOf.454", { imp: { code: `${imp}` } }))
          : inLang(tx, msg("lead.planOf.455", { imp: { code: `${imp}` } }))}`,
        primary: released ? { kind: "guaranteeBack", label: inLang(tx, msg("lead.planOf.456")) } : message(counterpart) };
    }
    // an original handed in against it since, and the guarantee given back to the importer: the agent's part is done
    if (me.org.id === s.agent && guaranteeGivenBack(s) && !later.some((i) => i.owner === me.org.id && i.type === "DO"))
      return { tone: "done", title: inLang(tx, msg("lead.planOf.457", { part2: { text: { en: upperFirst(anOriginal(s).en), ar: anOriginal(s).ar, ru: upperFirst(ruOf(anOriginal(s))) } } })), body: L(guaranteeLine(st, s, me.org.id)!), primary: message(counterpart) };
    return undefined;
  };
  // (once the declaration is approved, the agent's step on the guarantee still leads its page: the declaration's state is
  // the importer's and its broker's to follow, never the agent's; RUN-PLAN D191)
  if (isDeclared(s)) { const p = agentGuarantee(); if (p) return p; }

  // ---- declared: the licensed broker approved the declaration, Sila's last step. The broker files it in the customs
  // system; what follows (customs' result, the duty, the release, the port) is in the systems that own it. Where the
  // declaration doesn't wait for the delivery order (home.ts), the party that issues the order still has it to issue
  // until the goods are released: its step follows below, as before the declaration
  // (the agent, the line, a forwarder, or whoever else the order is with: the importer and its broker read the file's
  // own steps below, the order's among them)
  const orderStill = !HOME.declaration.againstOrder && me.org.id !== s.importer && me.org.id !== s.broker
    && [s.agent, s.line, s.forwarder].includes(me.org.id) && s.checklist.some((i) => i.type === "DO" && isOpen(i) && !docIn(i));
  if (isDeclared(s) && !orderStill) {
    const sheet = `/broker/declaration/?id=${s.id}`;
    // the originals the seller still sends, by courier or with the truck: its step, whatever the declaration's state
    { const p = originalsStep(); if (p) return p; }
    // the original bills on their way to the importer past the declaration (by sea and land under one multimodal bill,
    // the goods delivered at the border against one): its second button beside the release, manual run 8, M128
    // (the step itself while the goods are on their way: nothing else is asked of the importer yet)
    const billsIn = (own = false) => {
      if (!isImporter || !originalsSentOut(s) || !canReceiveBills(st, s, me.actor)) return {};
      const act = { kind: "billsIn" as const, label: inLang(tx, msg("lead.originalsIn")) };
      return own ? { primary: act } : { secondary: act };
    };
    // the banking runs on past the declaration: a collection is paid, a draft falls due, the proceeds are remitted
    if (me.org.id === s.exporter && (s.payment === "lc" || s.payment === "cad")) { const p = sellerSetPlan(); if (p) return p; }
    // an agency refused the goods (re-export, destruction): decided in its system, acted on by the broker in MicroClear
    // (decided on its desk; one the broker or the importer recorded from its notice is the ending's: its disposal step)
    const decided = deciders(st, s).map((x) => (x.org ? { org: x.org, out: s.agencies?.[x.org.id]?.outcome } : undefined));
    const refusal = decided.find((x) => !!x?.out && isRefusal(x.out.kind));
    if (refusal && (isImporter || (isBroker && s.broker === me.org.id))) {
      const out = refusal.out!, ag = L(refusal.org.short), what = L(outcomeName(refusal.org, out.kind)), gone = disposalOf(s);
      // filed in MicroClear and recorded here: Sila's part done
      if (gone) return { tone: "done", title: inLang(tx, msg("lead.planOf.458", { ag: { code: `${ag}` } })),
        body: `${inLang(tx, msg("lead.planOf.459", { what: { code: `${what}` }, ref: { code: `${out.ref}` } }))} ${gone.how === "reexport" ? inLang(tx, msg("lead.planOf.460", { day: { text: { en: day(gone.on, "en"), ar: day(gone.on, "ar"), ru: day(gone.on, "ru") } }, ref: { code: `${gone.ref}` } }))
          : inLang(tx, msg("lead.planOf.461", { day: { text: { en: day(gone.on, "en"), ar: day(gone.on, "ar"), ru: day(gone.on, "ru") } }, ref: { code: `${gone.ref}` } }))}`,
        primary: message(isBroker ? s.importer : s.broker ?? refusal.org.id) };
      return { tone: "fix", offline: true, title: inLang(tx, msg("lead.planOf.458", { ag: { code: `${ag}` } })),
        body: `${inLang(tx, msg("lead.planOf.462", { what: { code: `${what}` }, day: { text: { en: day(out.at, "en"), ar: day(out.at, "ar"), ru: day(out.at, "ru") } }, ref: { code: `${out.ref}` } }))} ${out.note ? sentence(out.note) : ""}${isBroker ? inLang(tx, msg("lead.planOf.463")) : inLang(tx, msg("lead.planOf.464", { broker: { code: `${broker}` } }))}`,
        primary: isBroker ? { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.465")) } : message(s.broker ?? refusal.org.id), ...(isBroker ? { secondary: message(counterpart) } : {}) };
    }
    const by = d.approvedBy ? L(st.people[d.approvedBy]?.name ?? { en: broker, ar: broker }) : broker;
    const on = d.approvedAt ? (" " + inLang(tx, msg("lead.planOf.853", { approvedAt: { date: d.approvedAt } }))) : "";
    // the release is marked once the goods are here: customs releases goods that have arrived (the owner, 6 November)
    const toArrive = isImporter && releaseDue(st, me.actor, s) && !hasArrived(s, now);
    const arrival = `${s.eta ? inLang(tx, msg("lead.planOf.466", { day: { text: { en: day(s.eta, "en"), ar: day(s.eta, "ar"), ru: day(s.eta, "ru") } } })) : inLang(tx, msg("lead.planOf.467"))} ${inLang(tx, msg("lead.planOf.468"))}`;
    // filed, or marked released: the file goes on to the goods free to sell (ending.ts); every step is the importer's and
    // its broker's to record, a body's decision from its notice: none waits on a body acting on Sila
    if (declStage(s) !== "approved" || releaseOf(s)) {
      const no = d.tempNo ?? "", at = d.filedAt ? (" " + inLang(tx, msg("lead.planOf.853", { approvedAt: { date: d.filedAt } }))) : "";
      const end = endingOf(st, s, now), cur = stepNow(end);
      const ours = isImporter || (isBroker && s.broker === me.org.id);
      // where the declaration doesn't wait for the delivery order (home.ts), the goods are collected against it once they
      // are in: whoever clears them (the broker, else the importer) collects it at the agent's counter, outside Sila
      // (an eBL the importer holds is surrendered for the order first, as before the declaration)
      if (!HOME.declaration.againstOrder) { const p = surrenderCard(); if (p) return p; }
      const dlvOpen = !HOME.declaration.againstOrder && hasAgent(s.mode) ? s.checklist.find((i) => i.type === "DO" && isOpen(i) && !docIn(i)) : undefined;
      // (an order the collector adds itself, its issuer not on Sila: sent from this step, once nothing holds it)
      const mineToAdd = !!dlvOpen && dlvOpen.owner === me.org.id, held = mineToAdd && refusals(submitBlockers(st, s, me.actor, dlvOpen!)).length > 0;
      const addIt = mineToAdd && !held ? { primary: { kind: "submit" as const, key: dlvOpen!.key, label: inLang(tx, msg("lead.planOf.572")) } } : undefined;
      // (whoever the order is with on the importer's side, else whoever clears the goods)
      const collects = dlvOpen && (dlvOpen.owner === s.importer || dlvOpen.owner === s.broker) ? dlvOpen.owner : s.broker ?? s.importer;
      if (dlvOpen && !held && hasArrived(s, now) && me.org.id === collects)
        return { tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.548", { order: { docType: "DO" }, agentName: { code: `${agentName}` } }), { s }),
          // (against an original bill endorsed by the importer, where the bill is a paper one that needs it)
          body: s.mode === "sea" && s.billKind === "paper" && !telexRelease(s)
            ? inLang(tx, msg("lead.planOf.550", { order: { docType: "DO" }, anOriginal: { text: anOriginal(s) }, part2: { text: { en: isImporter ? "you" : name(s.importer), ar: isImporter ? "قبلكم" : name(s.importer), ru: isImporter ? "вами" : name(s.importer) } }, part3: { text: { en: "", ar: "", ru: "" } } }), { s })
            : inLang(tx, msg("lead.planOf.551", { order: { docType: "DO" } }), { s }), ...(addIt ?? (s.agent ? { primary: message(s.agent) } : {})) };
      const steps = { kind: "link" as const, href: isBroker ? sheet : `/trade/shipment/?id=${s.id}#customs`, label: inLang(tx, msg("lead.planOf.469")) };
      if (ours && end.find((x) => x.id === "free")?.state === "done") return { tone: "done", title: inLang(tx, msg("lead.planOf.470")), body: inLang(tx, msg("lead.planOf.471", { part2: { code: `${L(s.goods)}` } })), primary: steps };
      if (ours && cur) return { tone: "do", title: L(cur.name), body: `${cur.hint ? L(cur.hint) : ""}${cur.due ? inLang(tx, msg("lead.planOf.472", { day: { text: { en: day(cur.due, "en"), ar: day(cur.due, "ar"), ru: day(cur.due, "ru") } } })) : ""}. ${inLang(tx, msg("lead.planOf.473"))}`, primary: steps };
      const holds = end.filter((x) => x.state === "held");
      if (ours && holds.length && !cur) return { tone: "wait", title: releaseOf(s) ? inLang(tx, msg("lead.planOf.474")) : inLang(tx, msg("lead.planOf.475")), body: holds.map((x) => `${L(x.name)}: ${x.hint ? L(x.hint) : ""}`).join(" "), primary: steps };
      // released: the file's story ends here
      const relRef = releaseOf(s)?.ref ? { en: `, customs reference ${releaseOf(s)!.ref}`, ar: `، مرجع الجمارك ${releaseOf(s)!.ref}`, ru: `, номер таможни ${releaseOf(s)!.ref}` } : { en: "", ar: "", ru: "" };
      if (ours && releaseOf(s)) return { tone: "done", title: inLang(tx, msg("lead.planOf.476")),
        // (finished work in one line: who, when, and customs' own reference where the importer gave it)
        body: releaseOf(s)!.org === me.org.id ? inLang(tx, msg("lead.planOf.477", { day: { text: { en: day(releaseOf(s)!.on, "en"), ar: day(releaseOf(s)!.on, "ar"), ru: day(releaseOf(s)!.on, "ru") } }, relRef: { text: relRef } })) : inLang(tx, msg("lead.planOf.478", { part2: { text: { en: L(st.orgs[releaseOf(s)!.org]?.short ?? { en: "", ar: "", ru: "" }), ar: whoAr(releaseOf(s)!.org) } }, day: { text: { en: day(releaseOf(s)!.on, "en"), ar: day(releaseOf(s)!.on, "ar"), ru: day(releaseOf(s)!.on, "ru") } }, relRef: { text: relRef } })),
        ...(isBroker ? { primary: { kind: "link" as const, href: sheet, label: inLang(tx, msg("lead.planOf.479")) } } : {}) };
      if (toArrive) return { tone: "wait", title: inLang(tx, msg("lead.planOf.480")),
        body: `${inLang(tx, msg("lead.planOf.481", { broker: { code: `${broker}` }, at: { code: `${at}` }, part2: { text: { en: `${no ? `, temporary declaration ${no}` : ""}`, ar: `${no ? `، البيان المؤقت ${no}` : ""}`, ru: `${no ? `, ДТ ${no}` : ""}` } } }))} ${arrival}`, ...billsIn(true) };
      // filed: the file stays open until the importer marks its goods released (the owner, 6 November); the title says
      // what to do, the body where it stands, never the title again (the walks' step check, 10 November)
      if (ours && canRecordRelease(st, me.actor, s)) return { tone: "do", title: inLang(tx, msg("lead.planOf.482")),
        body: inLang(tx, msg("lead.planOf.481", { broker: { code: `${broker}` }, at: { code: `${at}` }, part2: { text: { en: `${no ? `, temporary declaration ${no}` : ""}`, ar: `${no ? `، البيان المؤقت ${no}` : ""}`, ru: `${no ? `, ДТ ${no}` : ""}` } } })),
        primary: { kind: "released", label: inLang(tx, msg("lead.planOf.483")) }, ...billsIn() };
      return isBroker && s.broker === me.org.id
        ? { tone: "done", title: inLang(tx, msg("lead.planOf.484")), body: inLang(tx, msg("lead.planOf.485", { no: { code: `${no}` }, at: { code: `${at}` }, name: { code: `${name(s.importer)}` } })), primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } }
        // (the duty payment request, and what the agencies decide on, are the importer's: the others just know it's filed)
        // (who, when and its number under the title, never the title again: release run 353's walks, D468)
        : { tone: "done", title: inLang(tx, msg("lead.planOf.484")), body: `${inLang(tx, msg("lead.planOf.486", { broker: { code: `${broker}` }, at: { code: `${at}` }, no: { code: no ? `${no}` : "" } }))}${isImporter ? ` ${L(dutyOnFiling(st, s))} ${L(agencyDecides(st, s))}` : ""}`.trim() };
    }
    return isBroker && s.broker === me.org.id
      ? { tone: "do", title: inLang(tx, msg("lead.planOf.487")), body: inLang(tx, msg("lead.planOf.488", { by: { code: `${by}` }, on: { code: `${on}` }, name: { code: `${name(s.importer)}` } })),
        primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } }
      // approved: the broker files it in the customs system, and the file stays open, customs' requests with it, until the
      // importer marks its goods released (the owner, 6 November: whatever number the customs system gives, nothing waits on it)
      : toArrive ? { tone: "wait", title: inLang(tx, msg("lead.planOf.480")),
        body: `${by === broker ? inLang(tx, msg("lead.planOf.489", { broker: { code: `${broker}` }, on: { code: `${on}` } })) : inLang(tx, msg("lead.planOf.490", { by: { code: `${by}` }, on: { code: `${on}` }, broker: { code: `${broker}` } }))} ${arrival}`, ...billsIn(true) }
      : canRecordRelease(st, me.actor, s) ? { tone: "do", title: inLang(tx, msg("lead.planOf.482")),
        body: `${by === broker ? inLang(tx, msg("lead.planOf.489", { broker: { code: `${broker}` }, on: { code: `${on}` } })) : inLang(tx, msg("lead.planOf.490", { by: { code: `${by}` }, on: { code: `${on}` }, broker: { code: `${broker}` } }))} ${L(agencyDecides(st, s))}`.replace(/\s+/g, " ").trim().trim(),
        primary: { kind: "released", label: inLang(tx, msg("lead.planOf.483")) }, ...billsIn() }
      : { tone: "done", title: inLang(tx, msg("lead.planOf.491")), body: `${(by === broker ? inLang(tx, msg("lead.planOf.489", { broker: { code: `${broker}` }, on: { code: `${on}` } })) : inLang(tx, msg("lead.planOf.490", { by: { code: `${by}` }, on: { code: `${on}` }, broker: { code: `${broker}` } })))} ${isImporter ? `${L(agencyDecides(st, s))} ` : ""}${isImporter && afterFilingOn() ? "" : inLang(tx, msg("lead.planOf.492"))}`.replace(/\s+/g, " ").trim() };
  }
  // an eBL from another platform, or from its carrier's own system, that reached the importer naming this file's
  // supplier as shipper, where Sila couldn't tell which of its files it is for (another from that supplier is open too):
  // the importer attaches it here
  // (or that its carrier issued from its own system to the supplier)
  const loose = (isImporter || me.org.id === s.exporter) && s.billKind === "ebl" && blItem && isOpen(blItem) && !ownFix
    ? Object.values(st.docs).find((x) => x.type === "EBL" && !x.shipment && holdsActiveEbl(x, me.org.id) && namedAs(st.orgs[s.exporter], eblOf(x)?.dcsa?.shipper)) : undefined;
  if (loose) { const le = eblOf(loose)!, from = le.dcsa?.api ? inLang(tx, msg("lead.planOf.493", { name: { code: `${name(le.carrier)}` } })) : inLang(tx, msg("lead.planOf.494", { part2: { code: `${L(le.platform)}` } }));
    return { tone: "do", title: inLang(tx, msg("lead.planOf.495", { number: { code: `${loose.number}` } })),
      body: inLang(tx, msg("lead.planOf.496", { bill: { docType: "BL" }, from: { code: `${from}` }, part2: { text: { en: me.org.id === s.exporter ? "you" : name(s.exporter), ar: `${me.org.id === s.exporter ? "وأنتم الشاحن فيه" : `والشاحن فيه ${name(s.exporter)}`}`, ru: me.org.id === s.exporter ? "вы" : name(s.exporter) } } }), { s }),
      primary: { kind: "link", href: "/trade/documents/", label: inLang(tx, msg("lead.planOf.497")) }, secondary: message(isImporter ? s.exporter : s.importer) }; }
  // shipped with no arrival date known (a transport document that states none): the importer adds it from the
  // carrier's notice, as what is due on arrival counts from it
  const shippedIn = s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && docIn(i));
  if (isImporter && !s.eta && shippedIn && !isDeclared(s) && !ownFix && !mineNow.length && !isCancelled(s)) return { tone: "do", title: inLang(tx, msg("lead.planOf.498")),
    body: inLang(tx, msg("lead.planOf.499", { order: { docType: "DO" }, arrivalNotice: { docType: "ARRIVAL" } }), { s }),
    primary: { kind: "link", href: "#dates", label: inLang(tx, msg("lead.planOf.500")) } };
  // the holder asked the line or its agent to take the eBL back (for delivery, or for paper originals in its place): it
  // waits for the answer, which is theirs to give
  const titleAsk = surrenderAsk(bl);
  if (titleAsk?.by === me.org.id && !ownFix && !mineNow.length) return titleAsk.why === "paper"
    ? { tone: "wait", title: inLang(tx, msg("lead.planOf.501", { owns: { text: { en: owns(name(titleAsk.to)), ar: name(titleAsk.to), ru: name(titleAsk.to) } } })),
      body: inLang(tx, msg("lead.planOf.502", { day: { text: { en: day(titleAsk.at, "en"), ar: day(titleAsk.at, "ar"), ru: day(titleAsk.at, "ru") } } })),
      primary: message(titleAsk.to) }
    : { tone: "wait", title: inLang(tx, msg("lead.planOf.503", { name: { code: `${name(titleAsk.to)}` } })),
      body: inLang(tx, msg("lead.planOf.504", { order: { docType: "DO" }, day: { text: { en: day(titleAsk.at, "en"), ar: day(titleAsk.at, "ar"), ru: day(titleAsk.at, "ru") } } }), { s }),
      primary: message(titleAsk.to) };
  // an eBL this holder asked its issuer to amend: it stays with it, and passes on or is surrendered once reissued
  const amending = holdsActiveEbl(bl, me.org.id) && billAmendingDoc(s, bl?.id);
  if (amending && !ownFix && !mineNow.length) return { tone: "wait", title: inLang(tx, msg("lead.planOf.505", { name: { text: { en: name(billIssuer(s)!), ar: whoAr(billIssuer(s)!) } } })),
    body: inLang(tx, msg("lead.planOf.506", { part2: { code: `${billAmendText(s)!.replace(/[.\s]+$/, "")}` } })),
    primary: message(billIssuer(s)!) };
  // an eBL with the importer and no shipping agent on the file: it surrenders it to the line that issued it, whose agent
  // gives the delivery order outside Sila (the broker adds it), or names the agent first
  if (!s.agent && !mineNow.length) { const p = surrenderCard(); if (p) return p; }
  // the broker prepares the declaration as soon as everything it is made from is in, before the goods arrive: by sea and
  // air it is approved and filed against the delivery order, after arrival, but not prepared against it
  const toPrepare = isBroker && declStage(s) === "not_ready" && !fix && preparable(s);
  // (what the delivery order waits on: the goods, until they arrive; then the agent's charges and what it is issued against)
  const doWaits: Bi = hasArrived(s, now) ? { en: `once its charges are settled, against ${deliveredAgainst(s, st).en}`, ar: `بعد تسوية رسومها، مقابل ${deliveredAgainst(s, st).ar}`, ru: `после оплаты его сборов (основание: ${ruOf(deliveredAgainst(s, st))})` }
    : { en: `when the goods arrive${s.eta ? ` on ${fmtDate(s.eta, "en")}` : ""}`, ar: `عند وصول البضاعة${s.eta ? ` في ${fmtDate(s.eta, "ar")}` : ""}`, ru: `по прибытии товаров${s.eta ? ` ${fmtDate(s.eta, "ru")}` : ""}` };
  // what holds a licensed broker's signing as its sheet holds it (signing prepares and approves in one go): its step
  // never says "Approve and sign" while the sheet won't let it sign, and says why instead (the test platform, 2
  // November: by road, paid through the banks, every document in and the bank not yet holding them)
  const signHeld = (): Plan | undefined => {
    if (!isBroker || !me.licensed || !beingPrepared(s)) return undefined;
    const asDraft = { ...s, declaration: { ...d, state: "draft" as const } };
    const held = [...(declStage(s) === "not_ready" ? refusals(prepareBlockers(st, s, me.actor)) : []), ...refusals(approveBlockers(st, asDraft, me.actor))]
      .filter((x) => x.code !== "not_licensed");
    return held.length ? { tone: "wait", title: inLang(tx, msg("lead.planOf.507")), body: L(held[0].reason).replace(/\.?$/, "."),
      primary: { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: inLang(tx, msg("lead.planOf.479")) }, secondary: message(counterpart) } : undefined;
  };
  // nobody at the brokerage holds a licence Sila has checked (the licensed broker's lapsed, or left): said wherever the
  // declaration waits on one, from preparing it to approving it
  const unlicensed = (sheet: string): Plan | undefined => {
    if (!isBroker || me.licensed) return undefined;
    const licensed = teamOf(st, me.person).find(isLicensed);
    const checking = !licensed && !me.licensed ? teamOf(st, me.person).find((p) => !!p.licence && !!p.checking) : undefined;
    if (!licensed && !me.licensed) return checking
      ? { tone: "wait", title: inLang(tx, msg("lead.planOf.508", { owns: { text: { en: owns(L(checking.name)), ar: L(checking.name), ru: L(checking.name) } } })),
        body: tx(`Only a licensed broker approves the declaration. Sila is checking licence ${checking.licence} with customs, and ${L(checking.name)} approves the declaration once it is checked.`, `لا يعتمد البيان إلا مخلّص مرخّص. وتتحقق صلة من الرخصة ${checking.licence} لدى الجمارك، ويُعتمد البيان بعد التحقق.`, `Утверждает декларацию только таможенный представитель. Sila проверяет свидетельство ${checking.licence} в таможне, и ${L(checking.name)} утверждает декларацию после проверки.`),
        primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } }
      : { tone: "do", title: inLang(tx, msg("lead.planOf.509")),
        body: inLang(tx, msg("lead.planOf.510", { part2: { code: `${L(me.org.short)}` } })),
        primary: { kind: "link", href: "/broker/team/", label: inLang(tx, msg("lead.planOf.511")) } };
    return undefined;
  };
  const prepareNow = (): Plan => signHeld() ?? unlicensed(`/broker/declaration/?id=${s.id}`) ?? ({ tone: "do", title: (me.licensed ? inLang(tx, msg("lead.planOf.512")) : inLang(tx, msg("lead.planOf.513"))),
    body: dlv && isOpen(dlv) && s.mode !== "land"
      ? inLang(tx, msg("lead.planOf.514", { order: { docType: "DO" }, agentName: { text: { en: agentName, ar: agentWho } }, doWaits: { text: doWaits } }), { s })
      : inLang(tx, msg("lead.planOf.515")),
    primary: { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: (me.licensed ? inLang(tx, msg("lead.planOf.512")) : inLang(tx, msg("lead.planOf.513"))) }, secondary: message(counterpart) });
  // ---- paid through the banks: the original documents (or the bank's release of goods consigned to it) come from the
  // importer's bank once it is paid or the draft accepted, and the delivery order follows them (P3.7–P3.10, P4.15–P4.17)
  const activeHolder = isActiveEbl(bl) ? eblHolderOf(bl) : undefined, titleBank = activeHolder && st.orgs[activeHolder]?.kind === "bank" ? activeHolder : undefined;
  const released = !!bankReleaseOf(s) || releasedToImporter(atBank) || eblPassed(bl, s.bank, s.importer);
  // (the broker knows the bank only where the goods are consigned to it: the rest of the banking is the sale's)
  // (by road no delivery order follows the bank's release: the declaration itself waits for it)
  const bankFirst = s.mode === "land" ? beingPrepared(s) : !!dlv && isOpen(dlv);
  const withBank = (s.payment === "lc" || s.payment === "cad") && bankFirst && !ownFix
    && (heldByBank(s) || (isImporter && !(sg && !s.broker) && ((originalsRecord(s)?.how === "bank" && !released) || !!titleBank)));
  // (the broker prepares the declaration first: only the delivery order waits for the bank)
  // (the importer settles once the documents are with its bank: on a bank working on Sila, once they were presented
  // to it, which happens with the last of them; before that it waits on whoever still owes one)
  // (a bank on Sila holding the eBL's title before the seller presented its documents to it hasn't them yet: the
  // importer settles once they are presented; one not on Sila presents outside it, and the title is what shows)
  const atItsBank = !s.bank || !!atBank || (!!titleBank && !bankJoined(st, s, s.bank));
  // (the importer waiting on the banks with a document of its own owed now, its contract: that document first, as the
  // broker's is)
  const ownFirst = isImporter && mineNow.length > 0;
  if (withBank && isImporter && !atItsBank && !ownFirst) {
    // the seller's documents all in, presented outside Sila (through its own bank) to a bank not on it: settled there,
    // and its release recorded here
    if (canRecordBankRelease(st, s, me.actor) && !s.checklist.some((i) => i.owner === s.exporter && isOpen(i))) return outsideBank();
    const bank = name(s.bank!), seller = name(s.exporter);
    // (the title names what is waited on now, as the line under it does: the bank's agreement, then the seller's
    // instruction, then its documents; the review of 10 November read "documents to reach the bank" with all of them in)
    const cadNow = collectingAnswer(s) !== "accepted" ? collectAgreeWait(tx, bank)
      : !s.collectionTerms ? inLang(tx, msg("lead.planOf.516", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } }))
      : inLang(tx, msg("lead.planOf.517", { owns: { text: { en: owns(seller), ar: seller, ru: seller } }, bank: { code: `${bank}` } }));
    return offerGuarantee({ tone: "wait", title: s.payment === "lc" ? inLang(tx, msg("lead.planOf.518", { seller: { code: `${seller}` } })) : cadNow,
      body: `${s.payment === "lc"
        ? inLang(tx, msg("lead.planOf.519", { credit: { docType: "LC" }, bank: { code: `${bank}` } }), { s })
        // (a collecting bank takes the collection on first, and the documents go to it only with the seller's collection
        // instruction: URC 522 Arts. 1(c), 4(a))
        : collectingAnswer(s) !== "accepted" ? inLang(tx, msg("lead.planOf.520", { owns: { text: { en: owns(seller), ar: seller, ru: seller } } }))
        : !s.collectionTerms ? inLang(tx, msg("lead.planOf.521", { bank: { code: `${bank}` } }))
        : inLang(tx, msg("lead.planOf.522"))}${againstSg}`,
      primary: message(s.exporter) });
  }
  const bankNow = withBank && isImporter && atItsBank ? bankPlan() : undefined;
  if (withBank && ((isImporter && atItsBank && !(bankNow?.tone === "wait" && ownFirst)) || (isBroker && !toPrepare && !mineNow.some((i) => i.type !== "DO")))) {
    if (bankNow) return bankNow;
    const bankId = holdingBank(s) ?? titleBank ?? s.bank;
    const bank = bankId ? name(bankId) : isImporter ? inLang(tx, msg("lead.planOf.88")) : inLang(tx, msg("lead.planOf.89", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }));
    const how = s.payment === "lc" ? inLang(tx, msg("lead.planOf.523"))
      : s.collection === "da" ? inLang(tx, msg("lead.planOf.524", { draft: { docType: "BOE" } }), { s }) : inLang(tx, msg("lead.planOf.525"));
    if (isImporter && canRecordBankRelease(st, s, me.actor)) return outsideBank();
    return isImporter
      // (the act the bank awaits, as the lead names it once a bank holds the documents: a collection's draft is accepted
      // or its documents paid, never "settled"; B2, 8 Nov)
      ? offerGuarantee({ tone: "do", title: s.payment === "lc" ? inLang(tx, msg("lead.planOf.109", { bankName: { code: `${bank}` } })) : s.collection === "da" ? inLang(tx, msg("lead.planOf.110", { bankName: { code: `${bank}` } })) : inLang(tx, msg("lead.planOf.111", { bankName: { code: `${bank}` } })), body: sg ? `${inLang(tx, msg("lead.planOf.529", { how: { code: `${how}` } }))}${againstSg}`
        : inLang(tx, msg("lead.planOf.530", { part2: { text: { en: bankHoldOf(s) ? " and the release of the goods" : "", ar: bankHoldOf(s) ? " والإفراج عن البضاعة" : "", ru: bankHoldOf(s) ? " и выдачи товаров" : "" } }, how: { code: `${how}` }, part3: { text: { en: s.mode === "land" ? "" : " The delivery order follows.", ar: s.mode === "land" ? "" : " ويتبعها إذن التسليم.", ru: s.mode === "land" ? "" : " Затем выдается деливери-ордер." } } })), primary: bankId ? message(bankId) : { kind: "bank", label: inLang(tx, msg("lead.planOf.531")) } })
      : { tone: "wait", title: inLang(tx, msg("lead.planOf.532", { owns: { text: { en: owns(bank), ar: bank, ru: bank } } })), body: lastAct?.kind === "returned"
        ? inLang(tx, msg("lead.planOf.533", { owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } }, refIn: { code: `${refIn(lastAct.ref)}` }, name: { code: `${name(s.importer)}` }, name2: { code: `${name(s.exporter)}` }, part2: { text: { en: s.mode === "land" ? "The declaration follows its release" : "The delivery order follows its release", ar: s.mode === "land" ? "ويُعتمد البيان بعد إفراجه" : "ويتبع إذن التسليم إفراجه", ru: s.mode === "land" ? "Декларация подается после выдачи" : "Деливери-ордер выдается после выдачи" } } }))
        : inLang(tx, msg("lead.planOf.534", { name: { code: `${name(s.importer)}` }, part2: { text: { en: s.mode === "land" ? "You approve and sign the declaration once it has" : "The delivery order follows", ar: s.mode === "land" ? "ثم تعتمدون البيان وتوقّعونه بعد إفراجه" : "ويتبعه إذن التسليم", ru: s.mode === "land" ? "Вы утверждаете и подписываете декларацию после этого" : "Затем выдается деливери-ордер" } } })), primary: message(counterpart) };
  }
  // (signing approves it too: by sea and air a licensed broker signs once the delivery order is in, which comes first)
  const orderFirst = HOME.declaration.againstOrder && me.licensed && !!dlv && isOpen(dlv) && s.mode !== "land";
  const signLater = (): Plan => ({ tone: "wait", title: inLang(tx, msg("lead.planOf.535", { order: { docType: "DO" } }), { s }),
    body: inLang(tx, msg("lead.planOf.536", { order: { docType: "DO" }, agentName: { text: { en: agentName, ar: agentWho } }, doWaits: { text: doWaits } }), { s }),
    primary: { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: inLang(tx, msg("lead.planOf.479")) }, secondary: message(counterpart) });
  if (toPrepare && !orderFirst) return prepareNow();
  // the agent issues the delivery order in Sila: as a member, or from its request link (the declaration may already be
  // prepared: it is approved and filed against the order)
  const agentDo = !!dlv && isOpen(dlv) && dlv.owner === s.agent && (!!st.orgs[s.agent ?? ""]?.member || byLink(st, s.agent ?? "")) && (isBroker || isImporter) && beingPrepared(s) && isActionable(dlv, s, now);
  if (agentDo && !fix && !mineNow.length) {
    const holder = isActiveEbl(bl) ? eblHolderOf(bl) : undefined;
    // the holder surrenders the eBL for it (the agent, or the line while the agent isn't on Sila)
    { const p = surrenderCard(); if (p) return p; }
    // paid through the banks: what the bank has to do comes first
    { const p = bankPlan(); if (p) return p; }
    // goods consigned to the bank: the agent gives them to the importer only on the bank's release
    // (reached where they are consigned to a bank other than the one the documents went through, URC 522 Art. 10 and
    // consignedToBank: the documents released, that bank still holds the goods. No walk consigns them so; with the
    // file's own bank, its release gives the goods' too, and the bank's step above leads until then)
    if (heldByBank(s)) {
      const bank = name(holdingBank(s)), tr = L(docOn(s, bl?.type ?? transportRowType(s), "short") ?? { en: "", ar: "", ru: "" });
      const after = isImporter ? tx(`, after you ${s.payment === "lc" ? "settle under the credit" : s.collection === "da" ? "accept the bill of exchange" : "pay against the documents"}`, s.payment === "lc" ? "، بعد السداد بموجب الاعتماد" : s.collection === "da" ? "، بعد قبول الكمبيالة" : "، بعد السداد مقابل المستندات", s.payment === "lc" ? " после вашего расчета по аккредитиву" : s.collection === "da" ? " после акцепта вами переводного векселя" : " после оплаты вами документов") : "";
      const to = isImporter ? inLang(tx, msg("lead.planOf.537")) : name(s.importer);
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.532", { owns: { text: { en: owns(bank), ar: bank, ru: bank } } })),
        body: s.mode === "land" ? inLang(tx, msg("lead.planOf.538", { part2: { text: { en: lowerFirst(tr), ar: tr } }, to: { text: { en: to, ar: `${isImporter ? "إليكم" : `إلى ${name(s.importer)}`}` } }, after: { code: `${after}` } }))
          : inLang(tx, msg("lead.planOf.539", { order: { docType: "DO" }, part2: { text: { en: lowerFirst(tr), ar: tr } }, agentName: { text: { en: agentName, ar: agentWho } }, to: { text: { en: to, ar: `${isImporter ? "لصالحكم" : `لصالح ${name(s.importer)}`}` } }, after: { code: `${after}` } }), { s }),
        primary: message(isImporter ? holdingBank(s) : s.importer) };
    }
    if (holder === s.exporter) return { tone: "wait", title: inLang(tx, msg("lead.planOf.540", { name: { code: `${name(holder)}` } })), body: inLang(tx, msg("lead.planOf.541", { order: { docType: "DO" }, isImporter: { key: isImporter ? "yes" : "no" }, importer: { code: `${name(s.importer)}` }, agentName: { code: `${agentName}` } }), { s }), primary: message(holder) };
    if (holder) return { tone: "wait", title: inLang(tx, msg("lead.planOf.542", { name: { code: `${name(holder)}` } })), body: inLang(tx, msg("lead.planOf.543", { order: { docType: "DO" }, agentName: { text: { en: agentName, ar: agentWho } } }), { s }), primary: message(holder) };
    // surrendered, not yet accepted: the delivery order follows the acceptance
    if (titleAsk?.why === "delivery") return { tone: "wait", title: inLang(tx, msg("lead.planOf.503", { name: { code: `${name(titleAsk.to)}` } })),
      body: inLang(tx, msg("lead.planOf.544", { order: { docType: "DO" }, name: { text: { en: name(titleAsk.by), ar: whoAr(titleAsk.by) } }, day: { text: { en: day(titleAsk.at, "en"), ar: day(titleAsk.at, "ar"), ru: day(titleAsk.at, "ru") } } }), { s }), primary: message(titleAsk.to) };
    // a sea waybill, like a telex release, needs no original
    // (an eBL switched to paper is a paper bill from then on: an original is handed in for the delivery order, R22b)
    const paper = !!bl && (!isEbl(bl) || eblBackOnPaper(bl)) && bl.type !== "SWB" && s.billKind !== "swb" && !telexRelease(s);
    const prepared = isBroker && declStage(s) === "draft" && HOME.declaration.againstOrder ? tx(" The declaration is prepared, and is approved and filed against the delivery order.", " البيان مُعدّ، ويُعتمد ويُقدَّم مقابل إذن التسليم.", " Декларация подготовлена; ее утверждают и подают на основании деливери-ордера.") : "";
    // the delivery order is collected at the agent's counter: whoever clears the goods (the broker, else the importer)
    // settles the agent's charges and, against a bill of lading, hands in an original endorsed by the importer
    const collector = s.broker ?? s.importer, mine = me.org.id === collector;
    // through the banks, the importer's bank releases the originals (a broker isn't shown which bank: still not by courier)
    const viaBank = paper && originalsRecord(s)?.how === "bank";
    const releasedBy = viaBank && s.bank ? name(s.bank) : "";
    // (released already: on the documents' release, or against the draft's acceptance or the payment under a collection,
    // where the originals are with the importer now; manual run 24 read "which Burgan Bank releases to you" after it had)
    const gave = !!actsOf(atBank)?.some((x) => x.kind === "released") || originalsAt(st, s) === "importer";
    const sheet = isBroker && declStage(s) === "draft" ? { kind: "link" as const, href: `/broker/declaration/?id=${s.id}`, label: inLang(tx, msg("lead.planOf.479")) } : undefined;
    // the bank sent the documents back to the seller, the original bills with them: nobody holds one to hand in
    if (releasedBy && lastAct?.kind === "returned") return { tone: "wait", title: inLang(tx, msg("lead.planOf.218")),
      body: `${inLang(tx, msg("lead.planOf.545", { order: { docType: "DO" }, bankName: { code: `${bankName}` }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } }, refIn: { code: `${refIn(lastAct.ref)}` } }), { s })} ${again ? inLang(tx, msg("lead.planOf.546", { name: { code: `${name(s.exporter)}` }, day: { text: { en: day(again, "en"), ar: day(again, "ar"), ru: day(again, "ru") } } })) : inLang(tx, msg("lead.planOf.547"))}`,
      primary: message(isImporter ? s.exporter : s.importer), ...(sheet ? { secondary: sheet } : {}) };
    // where the originals are: by courier from whoever holds them (through the banks, the bank releases them)
    const owed = paper && !viaBank ? originalsOwed(st, s) : undefined, sent = originalsSending(s);
    // (said while they are on their way, as the one answer has it, bills.ts originalsAt: once the importer has them, or one
    // went in for the delivery order, how they were sent is finished work; manual run 1, 15 November)
    const where = !owed?.bills || originalsAt(st, s) !== "toImporter" ? "" : sent ? tx(` ${name(owed.from)} sent the originals${sent.courier ? ` by ${sent.courier}` : ""} on ${day(sent.at, "en")}${sent.ref ? `, tracking number ${sent.ref}` : ""}.`, ` أرسل ${whoAr(owed.from)} الأصول${sent.courier ? ` عبر ${sent.courier}` : ""} في ${day(sent.at, "ar")}${sent.ref ? `، رقم التتبع ${sent.ref}` : ""}.`, ` ${name(owed.from)} отправила оригиналы${sent.courier ? ` через ${sent.courier}` : ""} ${day(sent.at, "ru")}${sent.ref ? `, номер отслеживания ${sent.ref}` : ""}.`)
      : tx(` ${name(owed.from)} hasn't recorded sending the originals yet.`, ` لم يسجّل ${whoAr(owed.from)} إرسال الأصول بعد.`, ` ${name(owed.from)} еще не отметила отправку оригиналов.`);
    // (the original bills are still with the importer's bank: nothing to hand in yet)
    const bankBill = paper ? billAtBank(st, s)[0] : undefined;
    if (mine && bankBill && !isImporter) return { tone: "wait", title: inLang(tx, msg("lead.planOf.453", { anOriginal: { text: anOriginal(s) } })),
      body: `${L(bankBill.reason)}.${prepared}`, primary: sheet ?? message(counterpart), ...(sheet ? { secondary: message(counterpart) } : {}) };
    // (the goods in before the original bills: against the bank's shipping guarantee instead)
    if (mine && sg) return { tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.548", { order: { docType: "DO" }, agentName: { code: `${agentName}` } }), { s }),
      body: `${inLang(tx, msg("lead.planOf.549", { order: { docType: "DO" }, owns: { text: { en: owns(sgBank), ar: sgBank, ru: sgBank } }, ref: { code: `${sg.ref}` }, anOriginal: { text: anOriginal(s) } }), { s })}${prepared}`,
      primary: sheet ?? message(s.agent), ...(sheet ? { secondary: message(s.agent) } : {}) };
    if (mine) return { tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.548", { order: { docType: "DO" }, agentName: { code: `${agentName}` } }), { s }),
      body: `${paper ? `${inLang(tx, msg("lead.planOf.550", { order: { docType: "DO" }, anOriginal: { text: anOriginal(s) }, part2: { text: { en: isImporter ? "you" : name(s.importer), ar: isImporter ? "قبلكم" : name(s.importer), ru: isImporter ? "вам" : `компании ${name(s.importer)}` } }, part3: { text: { en: `${releasedBy ? ` ${releasedBy} ${gave ? "released" : "releases"} the originals to ${isImporter ? "you" : name(s.importer)}.` : viaBank ? (gave || originalsReceived(s) ? " The importer's bank has released the originals to it." : " The importer gets the originals from its bank.") : ""}`, ar: `${releasedBy ? ` ${gave ? "أفرج" : "يفرج"} ${releasedBy} عن الأصول ${isImporter ? "إليكم" : `إلى ${name(s.importer)}`}.` : viaBank ? (gave || originalsReceived(s) ? " وقد أفرج بنك المستورد عن الأصول إليه." : " ويتسلّم المستورد الأصول من بنكه.") : ""}`, ru: `${releasedBy ? ` ${releasedBy} ${gave ? "выдал" : "выдает"} оригиналы ${isImporter ? "вам" : `компании ${name(s.importer)}`}.` : viaBank ? (gave || originalsReceived(s) ? " Банк импортера выдал ему оригиналы." : " Импортер получает оригиналы в своем банке.") : ""}` } } }), { s })}${where}`
        : inLang(tx, msg("lead.planOf.551", { order: { docType: "DO" } }), { s })}${prepared}`,
      primary: sheet ?? message(s.agent), ...(sheet ? { secondary: message(s.agent) } : {}) };
    // (the title names who issues it: the body says "the charges", never the issuer's name again)
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.552", { order: { docType: "DO" }, agentName: { code: `${agentName}` } }), { s }),
      body: sg ? inLang(tx, msg("lead.planOf.553", { name: { text: { en: name(collector), ar: whoAr(collector) } }, owns: { text: { en: owns(sgBank), ar: sgBank, ru: sgBank } }, ref: { code: `${sg.ref}` } }))
        : paper ? `${inLang(tx, msg("lead.planOf.554", { name: { text: { en: name(collector), ar: whoAr(collector) } }, anOriginal: { text: anOriginal(s) }, gave: { key: gave ? "yes" : "no" }, releasedBy: { code: releasedBy ? `${releasedBy}` : "" } }))}${where}`
        : inLang(tx, msg("lead.planOf.555", { name: { text: { en: name(collector), ar: whoAr(collector) } } })),
      primary: message(collector) };
  }
  if (isBroker) {
    const sheet = `/broker/declaration/?id=${s.id}`;
    // (prepared, with the delivery order its own to collect from the carrier's agent now the goods are in: that comes
    // first, below, and the approval against it)
    if (declStage(s) === "draft" && !(HOME.declaration.againstOrder && dlv && isOpen(dlv) && s.mode !== "land" && mineNow.includes(dlv))) {
      const licensed = teamOf(st, me.person).find(isLicensed);
      // a document it is made from, back for correction: approved once the corrected one is in
      const back = correctionsOpen(st, s, me.org.id)[0];
      if (back) return { tone: "wait", title: inLang(tx, msg("lead.planOf.556", { part2: { text: { en: lowerFirst(L(back.label)), ar: L(back.label) } } })),
        body: tx(`The declaration is prepared, and ${name(back.owner)} is correcting the ${lowerFirst(L(back.label))}. Approve the declaration once the corrected one is in, and check the values against it.`, `البيان مُعدّ، ويصحّح ${whoAr(back.owner)} المستند. اعتمدوا البيان بعد ورود النسخة المصحّحة، وراجعوا القيم مقابلها.`, `Декларация подготовлена, а ${name(back.owner)} исправляет документ «${L(back.label)}». Утвердите декларацию после поступления исправленного документа и сверьте с ним значения.`),
        primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) }, secondary: message(back.owner) };
      // a required document not in, or a plain error a check found: approved once it is put right
      const hold = refusals(approveBlockers(st, s, me.actor)).find((x) => ["missing", "not_released", "plain_error"].includes(x.code));
      if (hold) return { tone: "wait", title: inLang(tx, msg("lead.planOf.557")), body: L(hold.reason),
        primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } };
      // prepared before the goods are in: by sea and air it is approved and filed against the delivery order
      // (unless the delivery order is its own to add: with no shipping agent on Sila, it adds the one it collected)
      if (HOME.declaration.againstOrder && dlv && isOpen(dlv) && s.mode !== "land" && !mineNow.includes(dlv)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.558", { order: { docType: "DO" } }), { s }),
        body: hasArrived(s, now) ? inLang(tx, msg("lead.planOf.559", { order: { docType: "DO" }, agentName: { text: { en: agentName, ar: agentWho } }, doWaits: { text: doWaits } }), { s })
          : inLang(tx, msg("lead.planOf.560", { order: { docType: "DO" }, agentName: { text: { en: agentName, ar: agentWho } }, doWaits: { text: doWaits } }), { s }),
        primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } };
      // by road, goods consigned to a bank are declared in the importer's name once the bank releases them
      if (s.mode === "land" && heldByBank(s)) {
        const bank = name(holdingBank(s));
        return { tone: "wait", title: inLang(tx, msg("lead.planOf.561", { bank: { code: `${bank}` } })),
          body: tx(`The CMR names ${bank} as consignee. The goods are declared in ${owns(name(s.importer))} name once the bank releases them, after ${name(s.importer)} ${s.payment === "lc" ? "settles under the credit" : s.collection === "da" ? "accepts the bill of exchange" : "pays against the documents"}.`,
            `يذكر سند النقل البري ${bank} مرسلاً إليه. يُصرَّح بالبضاعة باسم ${name(s.importer)} بعد أن يُفرج عنها البنك، إثر ${s.payment === "lc" ? "السداد بموجب الاعتماد" : s.collection === "da" ? "قبول الكمبيالة" : "الدفع مقابل المستندات"}.`, `В CMR грузополучателем указан ${bank}. Товары декларируются от имени компании ${name(s.importer)} после их выдачи банком, когда ${name(s.importer)} ${s.payment === "lc" ? "произведет расчет по аккредитиву" : s.collection === "da" ? "акцептует переводной вексель" : "оплатит документы"}.`),
          primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) }, secondary: message(counterpart) };
      }
      { const u = unlicensed(sheet); if (u) return u; }
      return me.licensed
        ? { tone: "do", title: inLang(tx, msg("lead.planOf.562")), body: inLang(tx, msg("lead.planOf.563", { part2: { code: `${L(st.people[d.preparedBy!]?.name ?? { en: "", ar: "", ru: "" })}` } })), primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.564")) } }
        : { tone: "wait", title: inLang(tx, msg("lead.planOf.565", { part2: { code: `${L(licensed?.name ?? { en: "the licensed broker", ar: "المخلّص المرخّص", ru: "таможенный представитель" })}` } })), body: inLang(tx, msg("lead.planOf.566")), primary: { kind: "link", href: sheet, label: inLang(tx, msg("lead.planOf.479")) } };
    }
    // (the delivery order its own to collect: that step first, below)
    if (declStage(s) === "not_ready" && preparable(s) && !(orderFirst && mineNow.includes(dlv!))) return orderFirst ? signLater() : prepareNow();
  }

  // ---- a paper bill sent back once its originals were out: the full set goes back to the bill's sender first, and the
  // corrected bill is issued against it
  const back = originalsToReturn(s);
  if (back && back.from === me.org.id) {
    const n = originalsRecord(s)?.issued;
    return { tone: "do", title: inLang(tx, msg("lead.planOf.567", { name: { code: `${name(back.to)}` } })),
      body: tx(`The corrected bill is issued against the full set${n ? ` of ${countOf("original", n).en}` : ""}. Send ${n === 1 ? "it" : "them all"} back by courier and record it.`,
        `يصدر سند الشحن المصحح مقابل المجموعة الكاملة من الأصول. أعيدوها كلها بالبريد السريع وسجّلوا ذلك.`, `Исправленный коносамент выдается против полного комплекта${n ? ` (оригиналов: ${n})` : ""}. Отправьте ${n === 1 ? "его" : "их все"} обратно курьером и отметьте это.`),
      primary: { kind: "link", href: "#originals-back", label: inLang(tx, msg("lead.planOf.251")) }, secondary: message(back.to) };
  }
  if (back && ownFix?.type === "BL") return { tone: "wait", title: inLang(tx, msg("lead.planOf.568", { name: { code: `${name(back.from)}` } })),
    body: `${rowReason(ownFix) ? sentence(L(rowReason(ownFix)!)) : ""}${inLang(tx, msg("lead.planOf.569"))}`,
    primary: message(back.from) };

  // ---- the documents (what this viewer owes itself comes before following another party's correction)
  if (fix && (ownFix || !mineNow.length)) {
    const theirs = fix.owner !== me.org.id;
    // who asked for the correction, where a person did (a bank's return names the bank in its reason; Sila's own checks
    // say what failed)
    const backBy = (i: ChecklistItem) => { const o = sentBackBy(i) && !refusingBank(i) ? st.people[sentBackBy(i)!]?.org : undefined;
      return !o ? "" : o === me.org.id ? tx("You asked for the correction: ", "طلبتم التصحيح: ", "Вы запросили исправление: ") : tx(`${name(o)} asked for the correction: `, `طلب ${whoAr(o)} التصحيح: `, `${name(o)} запросила исправление: `); };
    // the bank refused them: the importer decides with its bank whether to take the documents as they are or wait
    if (lastAct?.kind === "discrepant") { const p = bankPlan(); if (p) return p; }
    // the bank that refused the presentation sent it back: the seller, its presenter, reads the refusal first (the
    // bank's notice, what it does with the documents, then what to correct), never a bare correction (UCP 600 Art.
    // 16(c); manual run E5: "Correct the commercial invoice" over a refusal held for the applicant's waiver)
    if (!theirs && me.org.id === s.exporter && refusingBank(fix)) { const p = sellerSetPlan(); if (p) return p; }
    // (one already on another file isn't corrected: the one issued for this shipment takes its place)
    if (!theirs && reusedHere(s, fix)) return { tone: "fix", title: inLang(tx, msg("lead.planOf.570", { doc: { code: `${doc(fix)}` } })), body: `${backBy(fix)}${rowReason(fix) ? sentence(L(rowReason(fix)!)) : ""}${inLang(tx, msg("lead.planOf.571"))}`, primary: { kind: "submit", key: fix.key, label: inLang(tx, msg("lead.planOf.572")) } };
    if (!theirs) return { tone: "fix", title: inLang(tx, msg("lead.planOf.573", { doc: { code: `${doc(fix)}` } })), body: `${backBy(fix)}${rowReason(fix) ? sentence(L(rowReason(fix)!)) : ""}${inLang(tx, msg("lead.planOf.574"))}`, primary: { kind: "submit", key: fix.key, label: inLang(tx, msg("lead.planOf.575")) } };
    // several out for correction: who corrects what, in one card
    const fixing = open.filter((i) => sentBack(i) && i.owner !== me.org.id);
    if (fixing.length > 1) {
      const owners = [...new Set(fixing.map((i) => i.owner))];
      const join = (xs: string[]) => listIn(xs, lang === "ar" ? "ar" : lang === "ru" ? "ru" : "en");
      const parts = owners.map((o) => { const its = fixing.filter((i) => i.owner === o); return inLang(tx, msg("lead.planOf.576", { join: { text: { en: join(its.map((i, n) => { const x = L(its.length > 2 ? docOn(s, i.type, "short") : i.label); return n > 0 ? lowerFirst(x) : x; })), ar: join(its.map((i) => L(its.length > 2 ? docOn(s, i.type, "short") : i.label))), ru: join(its.map((i, n) => { const x = L(its.length > 2 ? docOn(s, i.type, "short") : i.label); return n > 0 ? lowerFirst(x) : x; })) } }, name: { code: `${name(o)}` } })); });
      const links = owners.every((o) => byLink(st, o));
      // (their correction to make, not this party's: it waits for it)
      // (one company correcting several of its own: said as the one company)
      if (owners.length === 1) { const o = owners[0], what = join(fixing.map((i, n) => { const x = L(i.label); return lang === "en" && n > 0 ? lowerFirst(x) : x; }));
        return { tone: "wait", title: inLang(tx, msg("lead.asksOf.5", { who: { code: `${name(o)}` }, the: { text: { en: countOf("document", fixing.length).en, ar: countOf("document", fixing.length, "obj").ar, ru: ruOf(countOf("document", fixing.length)) } } })),
          body: `${tx(`The ${lowerFirst(what)} ${fixing.length > 1 ? "are" : "is"} back with ${name(o)} for correction.`, `${what} معادة إلى ${name(o)} للتصحيح.`, `${fixing.length > 1 ? "Документы" : "Документ"} «${what}» ${fixing.length > 1 ? "возвращены" : "возвращен"} компании ${name(o)} на исправление.`)} ${links ? inLang(tx, msg("lead.planOf.578")) : inLang(tx, msg("lead.planOf.579"))}`,
          primary: message(o) }; }
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.453", { anOriginal: { text: countOf("correctedDocument", fixing.length, "of") } })),
        body: `${inLang(tx, msg("notice.applyRules.2", { note: { text: { en: parts.join(". "), ar: parts.join("، و") } } }))} ${links ? inLang(tx, msg("lead.planOf.582")) : inLang(tx, msg("lead.planOf.583"))}`,
        primary: message(owners[0]) };
    }
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.584", { name: { text: { en: name(fix.owner), ar: whoAr(fix.owner) } }, doc: { code: `${doc(fix)}` } })), body: `${backBy(fix)}${rowReason(fix) ? sentence(L(rowReason(fix)!)) : ""}${byLink(st, fix.owner) ? inLang(tx, msg("lead.planOf.578")) : inLang(tx, msg("lead.planOf.579"))}`, primary: message(fix.owner) };
  }
  // the broker this file waits for has registered: their appointment is the importer's to sign, and the file goes to them
  // (or the brokerage the party arranging the clearance named, whichever appointment the importer holds with it)
  const named = !s.broker && !brokerAskedOn(s) && s.importer === me.org.id && !!brokerAwaited(s) && namedBroker(s) === brokerAwaited(s) && !!st.orgs[brokerAwaited(s)!]?.member;
  const pending = !s.broker && brokerAwaited(s) && s.importer === me.org.id && st.orgs[brokerAwaited(s)!]?.member
    ? st.mandates.find((m) => m.importer === me.org.id && m.broker === brokerAwaited(s) && (m.state === "pending" || (named && m.state === "active"))) : undefined;
  const awaited = pending ? pending.broker : "";
  // the title names the shipment, as it shows apart from the file too (Needs you); the choice is made on the shipment
  if (awaited) return { tone: "do", title: inLang(tx, msg("lead.planOf.585", { file: { code: `${s.id}` } })),
    // a brokerage that invited the importer asked for the appointment already: it takes effect as signed
    body: named
      ? inLang(tx, msg("lead.planOf.586", { name: { text: { en: name(clearanceParty(s)), ar: whoAr(clearanceParty(s)) } }, name2: { code: `${name(awaited)}` } }))
      : pending?.invitedBy === awaited
      ? inLang(tx, msg("lead.planOf.587", { name: { code: `${name(awaited)}` } }))
      : inLang(tx, msg("lead.planOf.588", { name: { code: `${name(awaited)}` } })),
    primary: { kind: "broker", label: inLang(tx, msg("lead.planOf.589")) } };
  // the appointment is signed, or the shipment put to its broker, and the broker hasn't answered: the shipment goes to
  // them once they accept
  const asking = s.importer === me.org.id && brokerAsked(st, s) ? brokerAwaited(s)! : "";
  // paid through the banks with no bank named yet: naming it comes first (under a credit, the bank uploads the credit)
  const bankToName = isImporter && !s.bank && canNameBank(st, s, me.actor) && !permitsOut.length;
  const nameBankPlan = (): Plan => {
    const what = s.payment === "lc" ? inLang(tx, msg("lead.planOf.590", { credit: { docType: "LC" } }), { s }) : inLang(tx, msg("lead.planOf.591"));
    // the bank asked before declined: its answer leads, and another is named (or the same, asked again)
    const no = s.payment === "lc" ? creditDeclinedOf(s) : collectionDeclined(s) ? { ...collectionDeclined(s)!, reason: collectionDeclined(s)!.reason ?? "" } : undefined;
    return { tone: "do", title: no ? inLang(tx, msg("lead.planOf.592", { name: { code: `${name(no.org)}` }, what: { code: `${what}` } })) : inLang(tx, msg("lead.planOf.593", { what: { text: { en: what, ar: arFor(what) } } })),
      body: no ? `${no.ref ? (inLang(tx, msg("lead.planOf.855", { ref: { code: `${no.ref}` } })) + " ") : ""}${sentence(no.reason)}${inLang(tx, msg("lead.planOf.594", { what: { text: { en: what, ar: arFor(what) } } }))}`
      : s.payment === "lc" ? L(creditRequestGoes(s))
        : s.collection === "da" ? inLang(tx, msg("lead.planOf.595", { name: { code: `${name(s.exporter)}` } }))
        : inLang(tx, msg("lead.planOf.596", { name: { code: `${name(s.exporter)}` } })),
      primary: { kind: "bank", label: inLang(tx, msg("lead.planOf.531")) }, help: s.payment === "lc" ? "lc" : "collection" };
  };
  // financing chosen with the file: the bank named is asked for it too, and decides it under its own reference first
  const nameBank = (): Plan => {
    const p = nameBankPlan(), f = financingOf(s) && !financingAnswer(s) && (s.payment === "lc" || s.payment === "cad") ? financingOf(s) : undefined;
    if (!f || (s.payment === "lc" ? !!creditDeclinedOf(s) : !!collectionDeclined(s))) return p;
    const kind = financingKind(s) === "murabaha" ? inLang(tx, msg("lead.asksOf.18")) : inLang(tx, msg("lead.asksOf.19"));
    return { ...p, body: `${p.body} ${inLang(tx, msg("lead.planOf.597", { kind: { code: `${kind}` } }))}` };
  };
  // under Murabaha the order it accepted stands firm once the buyer's bank agrees the financing; the credit follows it
  // (the owner, 3 November)
  // (a further shipment under a credit already issued: the bank's credit binds it already, the financing doesn't hold the
  // seller up, and its documents go under the credit)
  if (me.org.id === s.exporter && orderAnswer(s) === "accepted" && financingKind(s) === "murabaha" && !financingGranted(s) && !mineNow.length && !fix
    && !s.drawnUnder && !s.checklist.some((i) => i.type === "LC" && docIn(i)))
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.598", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
      body: inLang(tx, msg("lead.planOf.599", { part2: { text: { en: s.payment === "lc" ? ", and the letter of credit follows" : "", ar: s.payment === "lc" ? "، ثم يلي ذلك الاعتماد المستندي" : "", ru: s.payment === "lc" ? ", а затем аккредитив" : "" } } })),
      primary: message(counterpart) };
  if (creditWait && !mineNow.length && !fix) return { tone: "wait", title: inLang(tx, msg("lead.planOf.600", { credit: { docType: "LC" } }), { s }),
    body: `${permitsOut.length ? inLang(tx, msg("lead.planOf.601", { proforma: { docType: "PROFORMA" }, name: { code: `${name(s.importer)}` }, part2: { text: { en: listIn(permitsOut.map(doc), "en"), ar: listIn(permitsOut.map((x) => L(x.label)), "ar"), ru: listIn(permitsOut.map(doc), "ru") } } }), { s })
      : inLang(tx, msg("lead.planOf.602", { proforma: { docType: "PROFORMA" }, name: { code: `${name(s.importer)}` } }), { s })} ${inLang(tx, msg("lead.planOf.603"))}`,
    primary: message(counterpart) };
  // paid in advance: the seller makes and ships once the money is in its account, and says so here (the importer's
  // transfer confirmation shows the transfer was sent; what counts is the money arriving)
  // (the transfer sent, confirming the money arrived comes before any product paper still to send: it starts the shipment)
  const transferSent = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && docIn(i));
  // a transfer that differs from the proforma, said to both before the seller confirms what reached it (Sila's check
  // flags it; it holds nothing)
  const transferOff = s.checks.find((c) => c.key === "transfer" && c.state !== "pass"), differs = transferOff ? sentence(L(transferOff.detail)) : "";
  if (paymentWait && me.org.id === s.exporter && (!mineNow.length || ((!!transferSent || !!advanceSentOf(s)) && canConfirmPayment(st, s, me.actor))) && !fix) {
    const sent = transferSent, ref = sent ? rowDoc(st, sent)?.number : undefined;
    // the money in its account is what the seller ships on: confirming it is the seller's own act, never held by a
    // document the buyer may not have (the owner, 1 November)
    const confirm: Action | undefined = canConfirmPayment(st, s, me.actor) ? { kind: "payment", act: "arrived", label: inLang(tx, msg("lead.planOf.604")) } : undefined;
    const then = inLang(tx, msg("lead.planOf.605"));
    // the buyer's own word that it paid, with or without its bank's transfer confirmation
    const said = advanceSentOf(s) ? inLang(tx, msg("lead.planOf.606", { day: { text: { en: day(advanceSentOf(s)!.on, "en"), ar: day(advanceSentOf(s)!.on, "ar"), ru: day(advanceSentOf(s)!.on, "ru") } } })) : "";
    return sent || advanceSentOf(s) ? { tone: "do", title: inLang(tx, msg("lead.planOf.607", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
      body: `${sent ? inLang(tx, msg("lead.planOf.608", { part2: { code: `${ref ? ` ${ref}` : ""}` } })) : said} ${differs}${then}`, primary: confirm, secondary: message(counterpart) }
      : { tone: "wait", title: inLang(tx, msg("lead.planOf.609", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
        body: `${permitsOut.length ? inLang(tx, msg("lead.planOf.610", { proforma: { docType: "PROFORMA" }, part2: { text: { en: listIn(permitsOut.map(doc), "en"), ar: listIn(permitsOut.map((x) => L(x.label)), "ar"), ru: listIn(permitsOut.map(doc), "ru") } } }), { s })
          : inLang(tx, msg("lead.planOf.611", { proforma: { docType: "PROFORMA" } }), { s })} ${then}`, primary: confirm ?? message(counterpart), secondary: confirm ? message(counterpart) : undefined };
  }
  // a company whose documents all wait for the seller's payment or its proforma (bank.ts heldOn): the importer's
  // forwarder and the buyer's own carrier, for their own; a company the seller handed its documents to, for those
  const docsWait = me.org.id !== s.exporter && !isImporter && !isBroker && me.org.kind !== "bank" ? heldOn(st, s, me.org.id) : undefined;
  const handedOnly = !!docsWait && !s.checklist.some((i) => i.owner === me.org.id && isOpen(i));
  // (who handed them over: "it" where that is the seller the heading names, else by its name; manual run E2, and the
  // walks: an agent at origin the forwarder handed its bill to read that the seller had)
  const handers = [...new Set(s.checklist.filter((i) => rowSender(s, i) === me.org.id && i.owner !== me.org.id).map((i) => i.owner))];
  const handedBy = handers.length === 1 && handers[0] !== s.exporter ? handers[0] : undefined;
  const handedWords = (kind: "advance" | "proforma") => inLang(tx, kind === "advance"
    ? (handedBy ? msg("lead.heldHanded.advance.named", { from: { code: name(handedBy) } }) : msg("lead.heldHanded.advance.it"))
    : (handedBy ? msg("lead.heldHanded.proforma.named", { from: { code: name(handedBy) } }) : msg("lead.heldHanded.proforma.it")));
  if (paymentWait && docsWait === "advance" && !fix) return { tone: "wait",
    // (who acts next: the seller's proforma, the importer's payment against it, the seller confirming it arrived)
    title: proformaFirst ? inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s })
      : transferSent ? inLang(tx, msg("lead.planOf.613", { name: { code: `${name(s.exporter)}` }, owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }))
      : inLang(tx, msg("lead.planOf.614", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } }, name: { code: `${name(s.exporter)}` } })),
    body: `${proformaFirst ? (inLang(tx, msg("lead.planOf.668", { name: { code: `${name(s.importer)}` } })) + " ") : ""}${handedOnly ? handedWords("advance") : inLang(tx, msg("lead.planOf.615"))}`,
    primary: message(counterpart) };
  // the buyer's forwarder books once the deal stands: the seller's proforma first
  if (docsWait === "proforma" && !fix) return { tone: "wait",
    title: inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s }),
    body: handedOnly ? handedWords("proforma") : inLang(tx, msg("lead.planOf.616")),
    primary: message(counterpart) };
  if (forwarderWait && !fix && proformaFirst) return { tone: "wait", title: inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s }),
    body: inLang(tx, msg("lead.planOf.617", { name: { code: `${name(s.importer)}` } })),
    primary: message(counterpart) };
  if (forwarderWait && !fix) return { tone: "wait", title: inLang(tx, msg("lead.planOf.600", { credit: { docType: "LC" } }), { s }),
    body: inLang(tx, msg("lead.planOf.618", { name: { code: `${name(s.importer)}` } })),
    primary: message(counterpart) };
  // an amendment to the credit waits for the beneficiary's answer: the documents follow the credit as it stands
  const waiting = amendmentWaiting(st, s), amendment = me.org.id === s.exporter && waiting && canAnswerAmendment(st, s, me.actor, waiting.id) ? waiting : undefined;
  if (amendment) return { tone: "do", title: inLang(tx, msg("lead.planOf.619", { part2: { code: `${amendmentOf(amendment)!.no}` }, number: { code: `${amendment.number}` } })),
    body: inLang(tx, msg("lead.planOf.620", { name: { code: `${name(amendment.submittedBy)}` } })),
    primary: { kind: "link", href: "#amendment", label: inLang(tx, msg("lead.planOf.621")) }, secondary: message(counterpart) };
  // (ahead of its own documents: the carrier reissues the transport document)
  // goods consigned to a bank that hasn't agreed to them (declined the collection, or isn't collecting it): the seller
  // has the carrier name another consignee (URC 522 Art. 10(a))
  const stray = me.org.id === s.exporter && s.payment === "cad" && bankHoldOf(s) && !holdReleased(s)
    && (holdingBank(s) !== s.bank || collectionDeclinedBy(s, holdingBank(s))) ? holdingBank(s) : undefined;
  if (stray) { const to = s.bank ? name(s.bank) : name(s.importer);
    return { tone: "fix", offline: true, title: inLang(tx, msg("lead.planOf.622")),
      body: inLang(tx, msg("lead.planOf.623", { name: { code: `${name(stray)}` }, part2: { text: { en: collectionDeclinedBy(s, stray) ? "declined the collection" : "isn't collecting it", ar: collectionDeclinedBy(s, stray) ? "اعتذر عن التحصيل" : "ليس البنك المحصّل", ru: collectionDeclinedBy(s, stray) ? "отказался вести инкассо" : "не ведет инкассо" } }, to: { code: `${to}` } })),
      primary: message(counterpart) }; }
  // a forwarder, line or agent turned down what it was asked, and none has taken its place: whoever names the next one
  // hears it first, with its reason (the importer or its broker for the agent at arrival)
  const down = lastTurnedDown(s);
  if (down && !ownFix && !isCancelled(s)) {
    const namer = down.as === "line" || (down.as === "forwarder" && sellerCarries(s.incoterm)) ? s.exporter : s.importer;
    const empty = down.as === "forwarder" ? !s.forwarder : down.as === "line" ? !s.line : !s.agent;
    const left = s.checklist.find((i) => isOpen(i) && !docIn(i) && (down.as === "agent" ? i.type === "DO" : TRANSPORT_ITEMS.includes(i.type)));
    // (an eBL's line that declined: the supplier names another to issue it in Sila, as its eBL step says)
    if (empty && left && (me.org.id === namer || (down.as === "agent" && me.org.id === s.broker)) && !(down.as === "line" && s.billKind === "ebl")) {
      const why = (inLang(tx, msg("lead.planOf.76", { part2: { code: `${down.reason}` } })) + " ");
      if (down.as === "agent") return { tone: "do", title: inLang(tx, msg("lead.planOf.624", { order: { docType: "DO" }, name: { text: { en: name(down.org), ar: whoAr(down.org) } } }), { s }),
        body: `${why}${underHouseBill(me.st, s) ? inLang(tx, msg("lead.planOf.625", { agentOf: { text: agentOf(me.st, s) } }))
          : inLang(tx, msg("lead.planOf.626", { agentOf: { text: { en: agentOf(me.st, s).en.replace(/^the /, ""), ar: agentOf(me.st, s).ar, ru: ruOf(agentOf(me.st, s)).replace(/^the /, "") } } }))}`,
        primary: { kind: "sheet", key: left.key, label: inLang(tx, msg("lead.planOf.627")) } };
      if (me.org.id === s.exporter) return { tone: "do", title: down.as === "line" ? inLang(tx, msg("lead.planOf.628", { name: { text: { en: name(down.org), ar: whoAr(down.org) } }, part2: { text: { en: lowerFirst(L(docOn(s, left.type))), ar: L(docOn(s, left.type)) } } })) : inLang(tx, msg("lead.planOf.629", { name: { text: { en: name(down.org), ar: whoAr(down.org) } } })),
        body: `${why}${down.as === "line" ? inLang(tx, msg("lead.planOf.630")) : inLang(tx, msg("lead.planOf.631"))}`,
        primary: { kind: "submit", key: left.key, label: inLang(tx, msg("lead.planOf.632")) }, secondary: message(counterpart) };
      return { tone: "do", title: inLang(tx, msg("lead.planOf.629", { name: { text: { en: name(down.org), ar: whoAr(down.org) } } })),
        body: `${why}${inLang(tx, msg("lead.planOf.633"))}`,
        primary: { kind: "details", label: inLang(tx, msg("lead.planOf.634")), only: "forwarder" } };
    }
  }
  { const p = eblStep(); if (p) return p; }
  // a company a party handed its documents to: the party's documents, sent for it as it gives them over
  if (mineNow.length && mineNow[0].owner !== me.org.id) {
    const i = mineNow[0], from = name(i.owner);
    return { tone: "do", title: inLang(tx, msg("lead.planOf.635", { part2: { text: { en: lowerFirst(L(i.label)), ar: L(i.label) } }, from: { code: `${from}` } })),
      body: `${inLang(tx, msg("lead.planOf.636"))}${moreDocs(mineNow.slice(1))}`,
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) }, secondary: message(i.owner) };
  }
  // a party that handed its documents to another company: it may take them back
  const myHand = handOverBy(s, me.org.id);
  if (!mineNow.length && !fix && myHand && open.some((i) => i.owner === me.org.id && handed(i) && isActionable(i, s, now))) {
    const them = name(myHand.to), left = open.filter((i) => i.owner === me.org.id && handed(i) && isActionable(i, s, now));
    return { tone: "wait", title: inLang(tx, msg("lead.planOf.638", { them: { code: `${them}` } })),
      body: inLang(tx, msg("lead.planOf.858", { length: { key: (left.length === 1) ? "yes" : "no" }, at: { date: myHand.at }, length2: { code: `${left.length}` } })),
      primary: { kind: "takeBack", label: inLang(tx, msg("lead.planOf.639")) }, secondary: message(myHand.to) };
  }
  // under E and F terms with no forwarder on the file, the importer contracts the carriage itself, and tells the seller
  // when and where to hand the goods over (Incoterms 2020 B4, B10); under EXW its own carrier issues it the transport
  // document (B6), which it is asked for once booked
  const bookCarriage = (): Plan => ({
    tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.640")),
    body: incotermOf(s.incoterm).rule === "EXW"
      ? inLang(tx, msg("lead.planOf.641", { name: { code: `${name(s.exporter)}` } }))
      : inLang(tx, msg("lead.planOf.642", { incoterm: { code: `${s.incoterm}` }, sellers: { code: `${sellers()}` }, part2: { text: { en: s.mode === "air" ? "the flight" : s.mode === "land" ? "the truck and pick-up date" : "the vessel", ar: s.mode === "air" ? "الرحلة" : s.mode === "land" ? "الشاحنة وموعد الاستلام" : "السفينة", ru: s.mode === "air" ? "рейс" : s.mode === "land" ? "грузовик и дату забора груза" : "судно" } } })),
    // (the booking's dates are what it adds here; a forwarder it booked with is named on the file instead, M143)
    primary: { kind: "dates", label: inLang(tx, msg("lead.bookCarriage.dates")) }, secondary: { kind: "details", label: inLang(tx, msg("lead.planOf.643")), only: "forwarder" } });
  const ownCarriage = isImporter && !s.forwarder && !sellerCarries(s.incoterm) && !s.etd && mineNow.length > 0 && TRANSPORT_ITEMS.includes(mineNow[0].type) && !docIn(mineNow[0]) && !sentBack(mineNow[0]);
  if (ownCarriage) return bookCarriage();
  // booked (its dates on the file), the importer's own carrier issues the transport document once it has the goods: until
  // they are loaded, the importer gives the seller what it needs to hand them over (Incoterms 2020 B4, B10, EXW B6)
  const ownBill = isImporter && !s.forwarder && !sellerCarries(s.incoterm) && departureAhead(s.etd, now) && mineNow.length > 0
    && TRANSPORT_ITEMS.includes(mineNow[0].type) && !docIn(mineNow[0]) && !sentBack(mineNow[0]);
  if (ownBill) {
    const i = mineNow[0], seller = sellers(), exw = incotermOf(s.incoterm).rule === "EXW";
    return { tone: "do", offline: true,
      title: exw ? inLang(tx, msg("lead.planOf.644", { seller: { code: `${seller}` } })) : inLang(tx, msg("lead.planOf.645", { seller: { code: `${seller}` } })),
      body: exw
        ? inLang(tx, msg("lead.planOf.646", { day: { text: { en: day(s.etd!, "en"), ar: day(s.etd!, "ar"), ru: day(s.etd!, "ru") } }, doc: { code: `${doc(i)}` } }))
        : inLang(tx, msg("lead.planOf.647", { part2: { text: { en: s.mode === "air" ? "the flight" : s.mode === "land" ? "the truck" : "the vessel", ar: s.mode === "air" ? "الرحلة" : s.mode === "land" ? "الشاحنة" : "السفينة", ru: s.mode === "air" ? "рейс" : s.mode === "land" ? "грузовик" : "судно" } }, day: { text: { en: day(s.etd!, "en"), ar: day(s.etd!, "ar"), ru: day(s.etd!, "ru") } }, doc: { code: `${doc(i)}` } })),
      primary: message(s.exporter), secondary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) } };
  }
  // ---- a change to the order it accepted: answered before anything else it sends, the order standing until then
  if (canAnswerOrderChange(s, me.actor)) return { tone: "do", title: inLang(tx, msg("lead.planOf.648", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
    body: inLang(tx, msg("lead.planOf.649")),
    primary: { kind: "link", href: "#order-change", label: inLang(tx, msg("lead.planOf.650")) }, secondary: message(counterpart) };
  // ---- the order, before anything the supplier sends: it reads who orders what on which terms, and accepts or declines
  if (canAcceptOrder(s, me.actor)) return { tone: "do", title: inLang(tx, msg("lead.planOf.651", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
    body: inLang(tx, msg("lead.planOf.652", { part2: { text: { en: lowerFirst(L(s.goods)), ar: L(s.goods) } } })),
    primary: { kind: "link", href: "#order", label: inLang(tx, msg("lead.planOf.653")) }, secondary: message(counterpart) };
  // (ahead of the importer's own documents: the bank acts on the file only once it has the link, and an import approval
  // still to send hid it; manual runs M6 and M9, 12 and 13 November)
  // a bank that isn't on Sila hears of the file from the importer, who sends it the link: a collecting bank takes the
  // collection on there (URC 522 Art. 1(c)) and the seller's documents go to it; a bank asked for a document (the credit)
  // sends it there. Before waiting on anyone else: until then the bank knows nothing of the file
  // (never ahead of settling with it once the seller's documents are in: outsideBank below)
  if (!(isImporter && canRecordBankRelease(st, s, me.actor) && !s.checklist.some((i) => i.owner === s.exporter && isOpen(i)))) {
    const collecting = s.payment === "cad" && !!s.bank && !collectingOf(s);
    const owed = othersNow.filter((i) => st.orgs[i.owner]?.kind === "bank" && !!bankLink(i.owner));
    const bank = collecting && bankLink() ? s.bank : owed[0]?.owner;
    const send = bank ? bankLink(bank) : undefined;
    if (send && bank) {
      const asked = owed.filter((i) => i.owner === bank);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.654", { name: { code: `${name(bank)}` } })),
        body: `${inLang(tx, msg("lead.planOf.655"))} ${collecting && bank === s.bank
          ? inLang(tx, msg("lead.planOf.656", { owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }))
          : inLang(tx, msg("lead.planOf.657", { part2: { text: { en: asked.length === 1 ? doc(asked[0]) : lowerFirst(list(asked)), ar: asked.length === 1 ? doc(asked[0]) : list(asked) } } }))}`,
        primary: send, ...(message(bank) ? { secondary: message(bank) } : {}) };
    } }
  if (mineNow.length) {
    // under a collection the supplier's documents and the bill wait on the bank: naming it comes before the rest
    if (bankToName && (mineNow[0].type === "LC" || s.payment === "cad")) return nameBank();
    const i = mineNow[0];
    // the delivery order is held up by the eBL this viewer holds: that is theirs to do next, not the agent's
    const holding = holdsActiveEbl(bl, me.org.id) && !!dlv && isOpen(dlv) && dlv.owner === s.agent && isActionable(dlv, s, now);
    // the parties sending theirs meanwhile (a bank issues its credit; it isn't "sending" documents)
    // (the importer's appointment of its broker isn't a document it sends)
    // (nor is a transport document before the goods are loaded: the carrier issues it then)
    const unloaded = (x: ChecklistItem) => TRANSPORT_ITEMS.includes(x.type) && !docIn(x) && !openedShipped(s) && departureAhead(s.etd, now);
    // (nor the delivery order: the agent issues it once its charges are paid and the goods' title shown, it isn't "sending" it)
    const waiting = [...new Set(othersNow.filter((x) => x.type !== "DO" && x.type !== "MANDATE" && !unloaded(x)).map((x) => x.owner))].filter((o) => st.orgs[o]?.kind !== "bank");
    const names = (ids: string[]) => listBi(ids.map((id) => ({ en: name(id), ar: name(id) })))[lang];
    // who issues it, said to this viewer: theirs to issue, obtain or apply for
    // (the delivery order, to the agent that issues it: against what this file's transport document and banks call for)
    const g0 = sheetAs(s, i.type), how = i.type === "DO" && i.owner === me.org.id ? issueDeliveryWords(st, s) : g0 && whoTo(g0, i.type, me.org);
    // (each said as it stands: the supplier reads the order it hasn't answered yet; a party correcting a document returned
    // to it is correcting it; the rest are sending theirs)
    // (an order sent and not answered yet counts: the supplier is reading it)
    const reading = waiting.filter((o) => o === s.exporter && !orderAnswer(s) && !openedShipped(s));
    const fixing = waiting.filter((o) => !reading.includes(o) && othersNow.some((x) => x.owner === o && sentBack(x)));
    const sending = waiting.filter((o) => !reading.includes(o) && !fixing.includes(o));
    const order = me.org.id === s.importer ? inLang(tx, msg("lead.asksOf.10")) : inLang(tx, msg("lead.planOf.658", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }));
    const doingNow = [
      ...(reading.length ? [inLang(tx, msg("lead.planOf.659", { names: { code: `${names(reading)}` }, order: { code: `${order}` } }))] : []),
      ...(fixing.length ? [inLang(tx, msg("lead.planOf.859", { length: { key: (fixing.length > 1) ? "yes" : "no" }, fixing: { code: `${names(fixing)}` } }))] : []),
      ...(sending.length ? [inLang(tx, msg("lead.planOf.860", { length: { key: (sending.length > 1) ? "yes" : "no" }, sending: { code: `${names(sending)}` } }))] : []),
    ];
    // (said to the importer and its broker, who follow the file's other parties; another party reads only its own step)
    const meanwhile = doingNow.length && (isImporter || isBroker) ? tx(` Meanwhile ${listIn(doingNow, "en")}.`, ` وفي الأثناء ${listIn(doingNow, "ar", { serial: true })}.`, ` Тем временем: ${listIn(doingNow, "ru")}.`) : "";
    // asked by the importer's bank for its credit: each goes to the bank as it is uploaded (when it issues is its call)
    if (askingBank(i)) {
      const asked = mineNow.filter((x) => askingBank(x) === askingBank(i));
      const what = asked.length > 1 ? tx(`${countOf("document", asked.length).en}`, countOf("document", asked.length, "obj").ar, `${ruOf(countOf("document", asked.length))}`) : lang === "en" ? `the ${lowerFirst(L(docOn(s, i.type)))}` : L(docOn(s, i.type));
      return { tone: "do", title: inLang(tx, msg("lead.planOf.660", { name: { code: `${name(askingBank(i))}` }, what: { code: `${what}` } })),
        body: s.payment === "lc" ? tx(`For the letter of credit. Upload ${asked.length > 1 ? "them" : "it"} here and Sila sends ${asked.length > 1 ? "them" : "it"} to the bank.`, `للاعتماد المستندي. ${asked.length > 1 ? "ارفعوها هنا وترسلها" : "ارفعوه هنا وترسله"} صلة إلى البنك.`, `Для аккредитива. Загрузите ${asked.length > 1 ? "их" : "его"} здесь, и Sila направит ${asked.length > 1 ? "их" : "его"} в банк.`)
          : inLang(tx, msg("lead.planOf.862", { length: { key: (asked.length > 1) ? "yes" : "no" } })),
        primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.661", { part2: { text: { en: lowerFirst(L(docOn(s, i.type))), ar: L(docOn(s, i.type)) } } })) }, secondary: message(askingBank(i)) };
    }
    // the credit asked of a bank: whether to issue it is the bank's decision; the importer's date is what it needs
    if (i.type === "LC" && me.org.kind === "bank") return { tone: "do", title: inLang(tx, msg("lead.planOf.662", { credit: { docType: "LC" } }), { s }),
      body: inLang(tx, msg("lead.planOf.663", { name: { code: `${name(s.importer)}` }, dueAt: { date: dueOf(i) }, etd: { date: s.etd } })),
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.664")) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } };
    // paid in advance: the seller's proforma comes first, and the importer pays against it through its bank, never in
    // Sila, then uploads its bank's confirmation of the transfer for the seller to trace it with
    const then = moreDocs(mineNow.slice(1));
    if (i.type === "PROFORMA" && advancePending(s)) return { tone: "do", title: inLang(tx, msg("lead.planOf.666", { proforma: { docType: "PROFORMA" } }), { s }),
      body: `${permits.length ? inLang(tx, msg("lead.planOf.667", { name: { code: `${name(s.importer)}` }, part2: { text: { en: listIn(permits.map(doc), "en"), ar: listIn(permits.map((x) => L(x.label)), "ar"), ru: listIn(permits.map(doc), "ru") } } }))
        : inLang(tx, msg("lead.planOf.668", { name: { code: `${name(s.importer)}` } }))} ${inLang(tx, msg("lead.planOf.669"))}${then}`,
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.670", { proforma: { docType: "PROFORMA" } }), { s }) }, secondary: message(counterpart) };
    // by collection or on open account, the deal first: the seller's proforma states the terms, and its shipping
    // documents (with, under a collection, its instruction to the importer's bank) are asked once it is in
    if (i.type === "PROFORMA" && proformaPending(s) && me.org.id === s.exporter) return { tone: "do", title: inLang(tx, msg("lead.planOf.666", { proforma: { docType: "PROFORMA" } }), { s }),
      body: `${s.payment === "cad"
        ? inLang(tx, msg("lead.planOf.671", { part2: { text: { en: s.collection === "da" ? "against acceptance" : "against payment", ar: s.collection === "da" ? "مقابل القبول" : "مقابل الدفع", ru: s.collection === "da" ? "против акцепта" : "против платежа" } }, part3: { text: { en: `${s.bank ? name(s.bank) : `${owns(name(s.importer))} bank`}`, ar: `${s.bank ? name(s.bank) : `بنك ${name(s.importer)}`}`, ru: `${s.bank ? name(s.bank) : `банк компании ${name(s.importer)}`}` } } }))
        : inLang(tx, msg("lead.planOf.672"))}${then}`,
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.670", { proforma: { docType: "PROFORMA" } }), { s }) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } };
    // under a credit, the importer applies for its permits and then its credit with the proforma: the credit is advised
    // to the seller through the bank its proforma names
    if (i.type === "PROFORMA" && s.payment === "lc" && me.org.id === s.exporter) {
      const pm = permits.map(doc), pmAr = permits.map((x) => L(x.label));
      return { tone: "do", title: inLang(tx, msg("lead.planOf.666", { proforma: { docType: "PROFORMA" } }), { s }),
        body: `${pm.length ? inLang(tx, msg("lead.planOf.673", { credit: { docType: "LC" }, name: { code: `${name(s.importer)}` }, part2: { text: { en: listIn(pm, "en"), ar: listIn(pmAr, "ar"), ru: listIn(pm, "ru") } } }), { s })
          : inLang(tx, msg("lead.planOf.674", { credit: { docType: "LC" }, name: { code: `${name(s.importer)}` } }), { s })} ${inLang(tx, msg("lead.planOf.675"))}${then}${meanwhile}`,
        primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.670", { proforma: { docType: "PROFORMA" } }), { s }) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } };
    }
    // what the proforma asks before shipment, and when, are its own terms as it words them: Sila names no figure
    if (i.type === "SETTLE" && advancePending(s)) {
      const pf = rowDoc(st, s.checklist.find((x) => x.type === "PROFORMA" && docIn(x)));
      // the proforma's own validity, where it states one, is the day to pay by (nothing else sets one)
      const within = pf?.validUntil ? (" " + inLang(tx, msg("lead.planOf.863", { validUntil: { date: pf.validUntil } }))) : "";
      // said paid already: the seller confirms what reached its account, and the transfer confirmation may still come
      if (advanceSentOf(s)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.676", { name: { code: `${name(s.exporter)}` } })),
        body: `${inLang(tx, msg("lead.planOf.677", { day: { text: { en: day(advanceSentOf(s)!.on, "en"), ar: day(advanceSentOf(s)!.on, "ar"), ru: day(advanceSentOf(s)!.on, "ru") } } }))}${then}`,
        primary: message(s.exporter), secondary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.678")) } };
      return { tone: "do", title: inLang(tx, msg("lead.planOf.679", { proforma: { docType: "PROFORMA" }, name: { code: `${name(s.exporter)}` } }), { s }), offline: true,
        body: `${inLang(tx, msg("lead.planOf.680", { within: { code: `${within}` } }))}${then}`,
        primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.678")) },
        ...(canMarkPaid(st, s, me.actor) ? { secondary: { kind: "payment" as const, act: "paid" as const, label: inLang(tx, msg("lead.planOf.681")) } } : pf ? { secondary: { kind: "link" as const, href: "#documents", label: inLang(tx, msg("lead.planOf.682")) } } : {}) };
    }
    // no broker on the file yet: the appointment comes with choosing one
    // (the brokerage asked declined it: said first, with its reason)
    if (i.type === "MANDATE" && !s.broker && s.importer === me.org.id) return { tone: "do", title: brokerDeclinedOf(s) ? inLang(tx, msg("lead.planOf.683", { name: { text: { en: name(brokerDeclinedOf(s)!.org), ar: whoAr(brokerDeclinedOf(s)!.org) } }, file: { code: `${s.id}` } })) : inLang(tx, msg("lead.planOf.684", { file: { code: `${s.id}` } })),
      body: `${brokerDeclinedOf(s)?.reason ? (inLang(tx, msg("lead.planOf.76", { part2: { code: `${brokerDeclinedOf(s)!.reason}` } })) + " ") : ""}${brokerDeclinedOf(s) ? inLang(tx, msg("lead.planOf.685")) : inLang(tx, msg("lead.planOf.686"))}${moreDocs(mineNow.slice(1))}${meanwhile}`,
      primary: { kind: "broker", label: inLang(tx, msg("lead.planOf.687")) },
      // (the eBL it holds, with the goods in, goes for the delivery order meanwhile: no broker is needed for that)
      ...(agentDo && holdsActiveEbl(bl, me.org.id) ? { secondary: { kind: "surrender" as const, doc: bl!.id, label: inLang(tx, msg("lead.planOf.688")) } } : {}) };
    // under a credit, the seller's documents follow its dates: the last day to present, and a sailing after its latest
    // shipment date, which only an amendment cures (UCP 600 Art. 14(c), 20)
    const credit = me.org.id === s.exporter && s.payment === "lc" && creditConfirmed(st, s) ? creditOf(st, s) : undefined;
    // before it ships, the beneficiary checks it can meet the credit's terms, and asks the buyer for an amendment if not
    // (sailed: its transport document is in, or the day it ships has come)
    const shipped = transportIn(s) || departureCome(s.etd, now);
    // (shipped: the day its transport document says it shipped, in the past tense, which the bank may refuse unless an
    // amendment covers it; still to ship, the day planned. Manual run E5: "The goods are due to ship on 7 Nov" read
    // over a bill shipped on board that day)
    const sailedDoc = transportIn(s) ? transportDoc(st, s) : undefined, sailed = sailedDoc ? shippedOn(sailedDoc) : undefined;
    const lateOn = sailed ?? s.etd;
    const lateShip = credit?.latestShipment && lateOn && !datesInOrder(lateOn, credit.latestShipment)
      ? (" " + inLang(tx, msg(sailed ? "lead.planOf.shippedLate" : "lead.planOf.865", { etd: { date: lateOn }, latestShipment: { date: credit.latestShipment }, importer: { code: `${name(s.importer)}` } })))
      : credit?.latestShipment && !shipped && kwDay(credit.latestShipment) < kwDay(new Date(now).toISOString())
        ? (" " + inLang(tx, msg("lead.planOf.866", { latestShipment: { date: credit.latestShipment }, importer: { code: `${name(s.importer)}` } }))) : "";
    // (the latest shipment date first, while the goods haven't shipped: a later one makes the transport document
    // discrepant, and an extended expiry doesn't extend it, UCP 600 Art. 29(c); the owner, 31 October)
    const shipBy = credit?.latestShipment && !shipped && !lateShip ? credit.latestShipment : undefined;
    // (the last day to present already gone: said as late, which the bank may refuse, UCP 600 Art. 14(c), 16)
    const presentLate = !!presentLast && kwDay(presentLast) < kwDay(new Date(now).toISOString());
    // (before the transport document is in, only the credit's own days: its latest shipment date and its expiry; once in,
    // the last day to present runs from its date, UCP 600 Art. 14(c). The owner, 15 November: nothing worked out from the
    // day the file plans to ship)
    const fixed = transportIn(s), expires = credit?.expiry;
    const sameDay = !!shipBy && !!expires && kwDay(shipBy) === kwDay(expires);
    // (a credit available with a bank it names is presented there, the place for presentation, UCP 600 Art. 6(d)(ii): the
    // seller's late presentation is at that bank, never the issuing bank's; manual run 14, M154)
    const presentAt = creditNames(credit) ?? name(s.bank);
    const creditBy = !credit ? "" : presentLate && presentLast ? (" " + inLang(tx, msg("lead.planOf.867", { ref: { code: `${credit.ref}` }, presentAt: { code: `${presentAt}` }, presentLast: { date: presentLast } })))
      : fixed && presentLast ? (" " + inLang(tx, msg("lead.planOf.868", { ref: { code: `${credit.ref}` }, presentLast: { date: presentLast } })))
      // (one day for both, said once: "ship and present the documents by 21 Oct 2026", D468)
      : `${sameDay ? (" " + inLang(tx, msg("lead.planOf.869", { ref: { code: `${credit.ref}` }, shipBy: { date: shipBy! } })))
        : shipBy ? (" " + inLang(tx, msg("lead.planOf.887", { ref: { code: `${credit.ref}` }, shipBy: { date: shipBy }, expires: { date: expires } })))
        : expires ? (" " + inLang(tx, msg("lead.planOf.870", { ref: { code: `${credit.ref}` }, expires: { date: expires } }))) : ""}${shipped || lateShip ? "" : (" " + inLang(tx, msg("lead.planOf.871", { importer: { code: `${name(s.importer)}` } })))}`;
    // (its due day is the credit's last day to present, said with the credit: never a second time on its own, run L1)
    // (nor the latest shipment date the credit sentence gives as "ship by", which a transport document is due by: D526)
    const dueIsPresentation = (x: ChecklistItem) => !!creditBy && !presentLate && !!presentLast && !!dueOf(x) && (kwDay(dueOf(x)!) === kwDay(presentLast) || (!!shipBy && kwDay(dueOf(x)!) === kwDay(shipBy)));
    // a bill to order paid through the banks: the originals reach the importer from its bank once it pays, accepts the
    // draft or settles, and the delivery order is issued against one handed in (Maritime Commercial Law Art. 185)
    // (the delivery order from the carrier's agent, with the eBL not surrendered yet: it comes once it is)
    const titleOut = i.type === "DO" && me.org.id !== s.agent ? eblHeld(st, s)[0] : undefined;
    if (titleOut) { const holder = eblActiveHolder(st, s, true);
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.689")), body: L(titleOut.reason) + inLang(tx, msg("lead.planOf.690")), primary: message(holder && holder !== me.org.id ? holder : s.importer) }; }
    const atBankBill = i.type === "DO" && me.org.id === s.agent ? billAtBank(st, s)[0] : undefined;
    if (atBankBill) return { tone: "wait", title: inLang(tx, msg("lead.planOf.453", { anOriginal: { text: anOriginal(s) } })),
      body: inLang(tx, msg("lead.planOf.691", { order: { docType: "DO" }, part2: { code: `${L(atBankBill.reason)}` }, name: { text: { en: name(s.broker ?? s.importer), ar: whoAr(s.broker ?? s.importer) } } }), { s }),
      primary: message(s.broker ?? s.importer) };
    // the delivery order is issued when the consignee (or its broker) collects it, against the bill and the charges: no
    // date to keep, the goods having arrived
    const isDO = i.type === "DO";
    // (the goods in before the original bills: issued against the bank's shipping guarantee)
    if (isDO && sg && me.org.id === s.agent) return { tone: "do", title: inLang(tx, msg("lead.planOf.692", { order: { docType: "DO" }, name: { code: `${name(s.importer)}` } }), { s }),
      body: inLang(tx, msg("lead.planOf.693", { part2: { text: { en: s.broker ? name(s.broker) : "It", ar: `${s.broker ? ` ${whoAr(s.broker)}` : ""}`, ru: s.broker ? name(s.broker) : "Таможенный представитель" } }, part3: { text: { en: sg?.bank ? owns(sgBank) : "its bank's", ar: sg?.bank ? sgBank : "بنكه", ru: sg?.bank ? sgBank : "своего банка" } }, ref: { code: `${sg.ref}` }, anOriginal: { text: anOriginal(s) } })),
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } };
    // what the carrier's agent gives, while no agent is named: the importer or its broker collects it there and adds it
    const fromCarrier = !fromQuestion(i) && (isBroker || isImporter) && st.rules.find((r) => r.id === i.rule)?.owner === "agent";
    // (who gives it at arrival: the delivery order from the agent the file's bill makes it, the forwarder's under its
    // house bill, run I; what the carrier itself gives, the master's report or the journey's records, from its agent)
    const givenBy = (x: ChecklistItem): Bi => (x.type === "DO" ? agentOf(me.st, s) : { en: "the carrier's agent", ar: "وكيل الناقل", ru: "агент перевозчика" });
    // the importer's forwarder under E and F terms books the carriage first: the seller delivers the goods to the vessel
    // or the terminal it books, so the booking reaches the seller before the goods are loaded. The carrier issues the
    // transport document when it has the goods, and Sila takes it whenever it comes (its own date moves the departure)
    if (me.org.id === s.forwarder && me.org.id !== s.exporter && !sellerCarries(s.incoterm) && TRANSPORT_ITEMS.includes(i.type) && !sentBack(i)
      && (!s.etd || departureAhead(s.etd, now))) return {
      tone: "do", offline: true, title: inLang(tx, msg("lead.planOf.640")),
      body: inLang(tx, msg("lead.planOf.694", { sellers: { code: `${sellers()}` }, part2: { text: { en: s.mode === "air" ? "the flight" : s.mode === "land" ? "the truck and pick-up date" : "the vessel", ar: s.mode === "air" ? "الرحلة" : s.mode === "land" ? "الشاحنة وموعد الاستلام" : "السفينة", ru: s.mode === "air" ? "рейс" : s.mode === "land" ? "грузовик и дату забора груза" : "судно" } }, doc: { code: `${doc(i)}` }, etd: { date: s.etd } })),
      primary: message(s.exporter), secondary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) } };
    // the line, or a forwarder issuing its own bill, issues the transport document once it has the goods: before they are
    // loaded, it is told when (Maritime Law Art. 176; UCP 600 Art. 19–25)
    // (and the shipper booking it gets it from the carrier then)
    if (TRANSPORT_ITEMS.includes(i.type) && i.owner === me.org.id && me.org.id !== s.importer && !sentBack(i) && !openedShipped(s)
      && departureAhead(s.etd, now)) return me.org.id === s.exporter ? {
      tone: "do", title: inLang(tx, msg("lead.planOf.695", { doc: { code: `${doc(i)}` } })),
      // (under a credit, its dates with it: the transport document is due by its latest shipment date, said there once, D526)
      body: `${inLang(tx, msg("lead.planOf.696", { day: { text: { en: day(s.etd, "en"), ar: day(s.etd, "ar"), ru: day(s.etd, "ru") } } }))}${dueIsPresentation(i) ? "" : ` ${due(dueOf(i), true, i.due).trim()}.`}${creditBy}`,
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } } : {
      tone: "do", title: inLang(tx, msg("lead.planOf.697", { doc: { code: `${doc(i)}` } })),
      body: `${inLang(tx, msg("lead.planOf.698", { day: { text: { en: day(s.etd, "en"), ar: day(s.etd, "ar"), ru: day(s.etd, "ru") } } }))} ${due(dueOf(i), true, i.due).trim()}.`,
      primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) }, secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) } };
    return { tone: "do", title: fromQuestion(i) ? inLang(tx, msg("lead.planOf.208", { sending: { code: `${doc(i)}` } })) : fromCarrier ? inLang(tx, msg("lead.planOf.700", { doc: { code: `${doc(i)}` }, givenBy: { text: givenBy(i) } })) : isDO ? inLang(tx, msg("lead.planOf.692", { order: { docType: "DO" }, name: { code: `${name(s.importer)}` } }), { s }) : inLang(tx, msg("lead.planOf.701", { doc: { code: `${doc(i)}` } })), secondary: { kind: "sheet", key: i.key, label: inLang(tx, msg("lead.planOf.665")) }, body: `${fromQuestion(i) ? asked(i) : fromCarrier ? inLang(tx, msg("lead.planOf.702", { part2: { text: { en: upperFirst(givenBy(i).en), ar: givenBy(i).ar, ru: upperFirst(ruOf(givenBy(i))) } } })) + (isDO ? "." : ". ")
      + (i.type === "DO" && doAgainstWords(st, s, me.org.id) ? ` ${L(doAgainstWords(st, s, me.org.id)!)}` : "") : how ? sentence(L(how)) : note(i)}${isDO || !dueWords(i) || dueIsPresentation(i) ? "" : `${due(dueOf(i), true, i.due)}.`}${moreDocs(mineNow.slice(1))}${holding ? tx(` Then surrender the eBL to ${name(s.agent)} for the delivery order.`, ` ثم سلّموا سند الشحن الإلكتروني إلى ${name(s.agent)} لإذن التسليم.`, ` Затем сдайте электронный коносамент компании ${name(s.agent)} для получения деливери-ордера.`) : ""}${meanwhile}${creditBy}${lateShip}`, primary: { kind: "submit", key: i.key, label: inLang(tx, msg("lead.planOf.637")) } };
  }
  // ---- an eBL is never uploaded: the line or the forwarder drafts it in Sila from the file, the shipper checks the
  // draft, it is issued once the goods are on board, and the shipping agent issues the delivery order on its surrender.
  // Each of those is a step here, in place of a document to send (research/13, research/26)
  function eblStep(): Plan | undefined {
    if (s.billKind !== "ebl" || isImporter || isBroker || me.org.kind === "bank") return undefined;
    const f = draftBill(s), item = blItem && isOpen(blItem) ? blItem : undefined;
    // its own request link on the file: where its eBL steps are
    const req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop();
    // (`at`: the card on its own page where the step is taken)
    const page = (path: "/request/" | "/request/bl/", label: Bi, at = "") => (req ? { primary: { kind: "link" as const, href: `${path}?t=${req.token}${at}`, label: L(label) } } : {});
    const issuer = (o?: string) => !!o && (st.orgs[o]?.kind === "carrier" || st.orgs[o]?.profile === "forwarder");
    // the holder asked this agent or line to take the eBL back: its answer comes first
    const ask = surrenderAsk(bl);
    if (ask?.to === me.org.id) {
      const go = req ? page("/request/", { en: "Answer", ar: "أجيبوا", ru: "Ответить" }, "#ebl") : { primary: { kind: "link" as const, href: "/trade/#asked", label: inLang(tx, msg("lead.planOf.15")) } };
      return ask.why === "paper"
        ? { tone: "do", title: inLang(tx, msg("lead.planOf.703", { name: { text: { en: name(ask.by), ar: whoAr(ask.by) } } })),
          body: inLang(tx, msg("lead.planOf.704", { part2: { code: `${bl!.number}` } })), ...go, secondary: message(ask.by) }
        : { tone: "do", title: inLang(tx, msg("lead.planOf.705")),
          body: inLang(tx, msg("lead.planOf.706", { order: { docType: "DO" }, name: { text: { en: name(ask.by), ar: whoAr(ask.by) } }, part2: { code: `${bl!.number}` } }), { s }), ...go, secondary: message(ask.by) };
    }
    // the shipper checks the draft: approves it, or asks for a change
    if (billStage(s) === "checking" && f?.shipper === me.org.id) return { tone: "do", title: inLang(tx, msg("lead.planOf.707", { name: { code: `${name(f.issuer)}` } })),
      body: inLang(tx, msg("lead.planOf.708")),
      ...page("/request/", { en: "Check the draft", ar: "راجعوا المسودة", ru: "Проверить проект" }, "#draft"), secondary: message(f.issuer) };
    // the issuer amends what the holder asked
    if (f && billAmending(s) && f.issuer === me.org.id) { const by = eblHolderOf(issuedBillDoc(st, s)), who = by ? name(by) : undefined; return { tone: "do", title: inLang(tx, msg("lead.planOf.709")),
      body: inLang(tx, msg("lead.planOf.710", { part2: { text: { en: who ?? "Its holder", ar: who ?? "حامله", ru: who ?? "Его держатель" } }, part3: { code: `${(billAmendText(s) ?? "").replace(/[.\s]+$/, "")}` }, part4: { code: `${billVersion(s) + 1}` }, part5: { text: { en: who ?? "The holder", ar: who ?? "حامله", ru: who ?? "Держатель" } } })),
      ...page("/request/bl/", { en: "Amend it", ar: "عدّلوه", ru: "Изменить" }) }; }
    // (once it has accepted the order: until then the order leads, as its page shows it; D594)
    if (item && item.owner === me.org.id && isActionable(item, s, now) && !underCredit(item) && !canAcceptOrder(s, me.actor)) {
      // the supplier books the carriage: it names the line, which issues the eBL in Sila
      // (the line named before declined it: its reason first, and another named)
      const no = lastTurnedDown(s)?.as === "line" && !s.line ? lastTurnedDown(s) : undefined;
      // (the supplier's other documents due meanwhile are its to send beside it; nothing comes from another eBL platform
      // for now: the owner, 2 November)
      const alsoDue = mineNow.find((i) => i !== item);
      if (!issuer(me.org.id)) return { tone: "do", title: no ? inLang(tx, msg("lead.planOf.711", { name: { text: { en: name(no.org), ar: whoAr(no.org) } } })) : inLang(tx, msg("lead.planOf.712")),
        body: `${no ? (inLang(tx, msg("lead.planOf.76", { part2: { code: `${no.reason}` } })) + " ") : ""}${inLang(tx, msg("lead.planOf.713", { due: { code: `${due(dueOf(item), false, item.due) ? ` ${due(dueOf(item), true, item.due)}.` : ""}` } }))}${alsoDue ? tx(` ${upperFirst(doc(alsoDue))} is due from you too.`, ` ومطلوب منكم أيضاً: ${doc(alsoDue)}.`, ` ${upperFirst(doc(alsoDue))} также ожидается от вас.`) : ""}`,
        ...page("/request/", { en: "Name the line", ar: "سمّوا الخط", ru: "Указать линию" }, "#line"), secondary: alsoDue ? { kind: "submit", key: alsoDue.key, label: inLang(tx, msg("lead.planOf.701", { doc: { code: `${doc(alsoDue)}` } })) } : message(counterpart) };
      const shipper = f?.shipper ?? s.exporter;
      // issued only to a company Sila has verified, by one it has verified: the line's own verification first; the
      // shipper's holds only the issue, the draft is made and checked meanwhile (the line read "Waiting for … verification"
      // while it could draft, and its desk offered "Issue the eBL" under "Nothing needs you": run L10, D461)
      if (!eblReady(st, me.org.id) || (!eblReady(st, shipper) && billStage(s) === "approved")) { const who = !eblReady(st, me.org.id) ? me.org.id : shipper;
        // its own papers are this party's step: a Kuwait company gives them on its account's papers page (a foreign one
        // on the file, from the card that asks for them); Sila's reviewer then verifies it
        const papers = who === me.org.id && !st.orgs[me.org.id]?.kyb && st.orgs[me.org.id]?.member;
        // one working from its link registers first: an eBL's parties are companies with their own account on Sila
        if (who === me.org.id && !st.orgs[me.org.id]?.kyb && !st.orgs[me.org.id]?.member && me.claimSent) return setPassword({ en: "give your company's papers, and you issue the eBL once Sila has verified them", ar: "قدّموا مستندات شركتكم، وتصدرون سند الشحن الإلكتروني بعد أن توثّقها صلة", ru: "представьте документы вашей компании, и вы выдадите электронный коносамент после их проверки Sila" });
        if (who === me.org.id && !st.orgs[me.org.id]?.kyb && !st.orgs[me.org.id]?.member) return { tone: "do", title: inLang(tx, msg("lead.planOf.714")),
          body: inLang(tx, msg("lead.planOf.715")),
          ...page("/request/", { en: "Register", ar: "سجّلوا", ru: "Зарегистрироваться" }, "#register"), secondary: message(counterpart) };
        // its papers given, Sila's reviewer verifies them
        if (papers && !papersMissing(st, me.org.id).length) return { tone: "wait", title: inLang(tx, msg("lead.planOf.9")),
          body: inLang(tx, msg("lead.planOf.716")),
          primary: message(counterpart) };
        if (papers) return { tone: "do", title: inLang(tx, msg("lead.planOf.717")),
          body: inLang(tx, msg("lead.planOf.718")),
          primary: { kind: "link", href: "/trade/papers/", label: inLang(tx, msg("lead.planOf.229")) }, secondary: message(counterpart) };
        return { tone: "wait", title: who === me.org.id ? inLang(tx, msg("lead.planOf.717")) : inLang(tx, msg("lead.planOf.719", { name: { code: `${name(shipper)}` } })),
          body: inLang(tx, msg("lead.planOf.720", { waybill: { docType: "SWB" }, part2: { text: { en: who === me.org.id ? "Give your company's papers" : "It is giving its papers", ar: who === me.org.id ? "قدّموا مستندات شركتكم" : "ويقدّم مستندات شركته", ru: who === me.org.id ? "Предоставьте документы компании" : "Она предоставляет свои документы" } }, name: { code: `${name(s.importer)}` } }), { s }),
          primary: message(who === me.org.id ? s.importer : shipper) }; }
      if (!f || billStage(s) === "draft") return { tone: "do", title: f ? inLang(tx, msg("lead.planOf.721", { name: { code: `${name(shipper)}` } })) : inLang(tx, msg("lead.planOf.722")),
        body: inLang(tx, msg("lead.planOf.723", { f: { key: f ? "yes" : "no" }, shipper: { code: `${name(shipper)}` }, due: { code: `${due(dueOf(item), false, item.due) ? ` ${due(dueOf(item), true, item.due)}.` : ""}` } })),
        ...page("/request/bl/", f ? { en: "Open the draft", ar: "افتحوا المسودة", ru: "Открыть проект" } : { en: "Draft the eBL", ar: "أعدّوا سند الشحن", ru: "Составить электронный коносамент" }) };
      if (billStage(s) === "changes") { const asked = f.notes[f.notes.length - 1]?.text;
        return { tone: "fix", title: inLang(tx, msg("lead.planOf.724", { name: { code: `${name(shipper)}` } })),
          body: inLang(tx, msg("lead.planOf.725", { replace: { code: `${(asked ?? "").replace(/[.\s]+$/, "")}` }, asked: { key: asked ? "yes" : "no" } })),
          ...page("/request/bl/", { en: "Make the change", ar: "أجروا التعديل", ru: "Внести изменение" }), secondary: message(shipper) }; }
      if (billStage(s) === "checking") return { tone: "wait", title: inLang(tx, msg("lead.planOf.726", { name: { code: `${name(shipper)}` } })),
        body: inLang(tx, msg("lead.planOf.727")), primary: message(shipper) };
      const onBoard = !f.onBoard || kwDay(f.onBoard) <= kwDay(new Date(now + DAY).toISOString());
      if (billStage(s) === "approved" && !onBoard) return { tone: "wait", title: inLang(tx, msg("lead.planOf.728")),
        body: inLang(tx, msg("lead.planOf.729", { onBoard: { date: f.onBoard } })), ...page("/request/bl/", { en: "Open the draft", ar: "افتحوا المسودة", ru: "Открыть проект" }) };
      if (billStage(s) === "approved") return { tone: "do", title: inLang(tx, msg("lead.planOf.730")),
        body: inLang(tx, msg("lead.planOf.731", { name: { code: `${name(shipper)}` }, name2: { code: `${name(shipper)}` } })),
        ...page("/request/bl/", { en: "Issue it", ar: "أصدروه", ru: "Выдать" }) };
    }
    // the shipping agent: the delivery order follows the eBL's surrender, to it once it is on Sila, else to the line
    // (it sees the eBL once surrendered to it; until then its view names who holds it)
    const e = eblOf(bl), held = isEbl(bl) ? (isActiveEbl(bl) || isSurrenderingEbl(bl) ? eblHolderOf(bl) : undefined) : eblHeldByView(s);
    if (dlv && isOpen(dlv) && dlv.owner === me.org.id && held && isActionable(dlv, s, now)) {
      if (!me.org.member) { const line = e ? name(e.carrier) : s.line ? name(s.line) : inLang(tx, msg("lead.planOf.732"));
        return { tone: "wait", title: inLang(tx, msg("lead.planOf.689")),
          body: inLang(tx, msg("lead.planOf.733", { order: { docType: "DO" }, name: { code: `${name(held)}` }, line: { code: `${line}` } }), { s }),
          ...page("/request/", { en: "Register", ar: "سجّلوا", ru: "Зарегистрироваться" }, "#register") }; }
      return { tone: "wait", title: inLang(tx, msg("lead.planOf.734")),
        body: inLang(tx, msg("lead.planOf.735", { order: { docType: "DO" }, name: { code: `${name(held)}` } }), { s }),
        // (the one it waits on: whoever holds the eBL, not the shipper it was issued to; manual run 4, M57)
        primary: message(held) };
    }
    return undefined;
  }
  // an eBL is issued to the seller only once Sila has verified it: its company's details are its step once its own
  // documents are in (they go to the importer meanwhile)
  function verifyStep(): Plan | undefined {
    if (me.org.id !== s.exporter || s.billKind !== "ebl" || !!issuedBillDoc(st, s) || eblReady(st, me.org.id) || !me.org.kyb) return undefined;
    const req = st.requests.filter((r) => r.shipment === s.id && r.to === me.org.id).pop();
    // its application refused: what it gave doesn't verify it, and it gives again
    const refused = me.org.kyb.refused;
    if (refused) return { tone: "fix", title: inLang(tx, msg("notice.supplierRejected.1")),
      body: `${sentence(refused.reasons.map((r) => L(r)).join(lang === "ar" ? "، و" : lang === "ru" ? " и " : ", and "))}${inLang(tx, msg("lead.planOf.736"))}`,
      ...(req ? { primary: { kind: "link" as const, href: `/request/?t=${req.token}#verify`, label: inLang(tx, msg("lead.planOf.230")) } } : {}), secondary: message(counterpart) };
    if (me.org.kyb.given) return { tone: "wait", title: inLang(tx, msg("lead.planOf.9")),
      body: inLang(tx, msg("lead.planOf.737")), primary: message(counterpart) };
    return { tone: "do", title: inLang(tx, msg("notice.askKyb.1")),
      body: inLang(tx, msg("lead.planOf.738")),
      ...(req ? { primary: { kind: "link" as const, href: `/request/?t=${req.token}#verify`, label: inLang(tx, msg("lead.planOf.231")) } } : {}), secondary: message(counterpart) };
  }
  // the seller's documents are in, but the goods aren't loaded yet: its part isn't over, as the originals follow the
  // transport document (to the importer's bank with the documents it presents, or to the importer, the certificates an
  // agency takes as originals)
  function sellerAfterLoading(): string | undefined {
    if (me.org.id !== s.exporter || originalsSentOut(s) || s.checklist.some((x) => CARRIAGE_TYPES.includes(x.type) && docIn(x))) return undefined;
    const carriage = s.checklist.find((x) => CARRIAGE_TYPES.includes(x.type) && isOpen(x) && x.owner !== me.org.id);
    if (!carriage) return undefined;
    const when = s.etd ? (tx(" ", "", " ") + inLang(tx, msg("lead.planOf.888", { etd: { date: s.etd } }))) : "";
    // (once the loading day has passed, what the documents wait on is the carrier issuing its own)
    const loaded = departurePassed(s.etd, now);
    const mine = ORIGINAL_CERTS.filter((t) => s.checklist.some((x) => x.type === t && x.owner === me.org.id && docIn(x)));
    const banks = (s.payment === "lc" || s.payment === "cad") && !!s.bank;
    // (a certificate the credit doesn't call for goes to the importer direct)
    const certs = banks ? mine.filter((t) => !bankCalls(st, s).includes(t)) : mine;
    const also = banks && certs.length ? originalsWhat(s, { bills: false, certs }) : undefined;
    const direct = also ? { en: `, and send ${name(s.importer)} ${also.en} by courier, as customs accepts only originals`, ar: `، وترسلون إلى ${name(s.importer)} ${also.ar} بالبريد السريع، إذ لا تُقبل في المنفذ إلا أصولاً`, ru: `, и направьте компании ${name(s.importer)} ${ruOf(also)} курьером, так как таможня принимает только оригиналы` } : { en: "", ar: "", ru: "" };
    // (in the order things happen: what it waits on, what Sila then does, what the seller does after)
    if (banks && s.bank) {
      // (an eBL by its own name, as the next sentence says it: "issues its bill of lading … pass the eBL", run L12, D474)
      const ebl = billForm(s, carriage.type) === "EBL";
      const tr = ebl ? { en: "the eBL", ar: "سند الشحن الإلكتروني", ru: "электронный коносамент" } : { en: `its ${lowerFirst(docOn(s, carriage.type).en)}`, ar: docOn(s, carriage.type).ar, ru: `«${ruOf(docOn(s, carriage.type))}»` };
      const once = loaded ? { en: `Once ${name(carriage.owner)} issues ${tr.en}`, ar: `بعد أن يصدر ${name(carriage.owner)} ${tr.ar}`, ru: `После того как ${name(carriage.owner)} выдаст ${ruOf(tr)}` }
        : { en: `Once the goods are loaded${when} and ${name(carriage.owner)} issues ${tr.en}`, ar: `بعد تحميل البضاعة${when} وإصدار ${name(carriage.owner)} ${tr.ar}`, ru: `После погрузки товаров${when}, когда ${name(carriage.owner)} выдаст ${ruOf(tr)}` };
      const then = s.billKind === "ebl" ? { en: "you pass the eBL to the bank", ar: "تنقلون سند الشحن الإلكتروني إلى البنك", ru: "вы передаете электронный коносамент банку" } : { en: "you send the bank your original documents by courier", ar: "ترسلون إلى البنك مستنداتكم الأصلية بالبريد السريع", ru: "вы направляете банку оригиналы документов курьером" };
      return s.payment === "lc"
        ? inLang(tx, msg("lead.planOf.739", { once: { text: once }, name: { code: `${name(s.bank)}` }, then: { text: then }, direct: { text: direct } }))
        : inLang(tx, msg("lead.planOf.740", { once: { text: once }, name: { code: `${name(s.bank)}` }, then: { text: then }, direct: { text: direct } }));
    }
    if (!certs.length) return undefined;
    const what = originalsWhat(s, { bills: false, certs });
    return s.mode === "land"
      ? loaded ? tx(`Your documents are in. ${upperFirst(what.en)} ${certs.length === 1 ? "travels" : "travel"} with the truck.`, `مستنداتكم مقدّمة، و${what.ar} ترافق الشاحنة.`, `Ваши документы получены. ${upperFirst(ruOf(what))} ${certs.length === 1 ? "следует" : "следуют"} с грузовиком.`)
        : tx(`Your documents are in. ${upperFirst(what.en)} ${certs.length === 1 ? "travels" : "travel"} with the truck when the goods are loaded${when}.`, `مستنداتكم مقدّمة، و${what.ar} ترافق الشاحنة عند تحميل البضاعة${when}.`, `Ваши документы получены. ${upperFirst(ruOf(what))} ${certs.length === 1 ? "следует" : "следуют"} с грузовиком при погрузке товаров${when}.`)
      : inLang(tx, msg("lead.planOf.874", { length: { key: (certs.length === 1) ? "yes" : "no" }, when: { code: `${when}` }, importer: { code: `${name(s.importer)}` }, what: { text: what } }));
  }
  // the originals on paper, by courier or with the truck, once the scans are in (through the banks, presenting them is
  // sending them); past the declaration too, until they are sent (manual run 8, M127: the declared lead hid the step)
  function originalsStep(): Plan | undefined {
    const owedOriginals = originalsFor(st, s, me.org.id);
    if (owedOriginals && owedOriginals.from === me.org.id && owedOriginals.how !== "bank" && !originalsSentBy(s, me.org.id)) {
      const what = originalsWhat(s, owedOriginals);
      return { tone: "do", title: inLang(tx, msg("lead.planOf.255", { at: { code: `${name(owedOriginals.to)}` } })),
        body: owedOriginals.how === "truck" ? inLang(tx, msg("lead.planOf.875", { length: { key: (!owedOriginals.bills && owedOriginals.certs.length === 1) ? "yes" : "no" }, what: { text: what } }))
          : inLang(tx, msg("lead.planOf.742", { what: { text: what }, why: { msg: owedOriginals.bills
            ? (s.mode === "land" ? msg("lead.originals.why.land") : msg("lead.originals.why.agent", { agent: { text: s.agent ? me.st.orgs[s.agent]?.name ?? agentOf(me.st, s) : agentOf(me.st, s) }, order: { docType: "DO" } }))
            : msg("lead.originals.why.cert", { n: { n: owedOriginals.certs.length } }) } }), { s }),
        primary: { kind: "link", href: "#originals", label: tx(!owedOriginals.bills && owedOriginals.certs.length === 1 ? "Record sending it" : "Record sending them", "سجّلوا الإرسال", "Отметить отправку") }, secondary: message(counterpart) };
    }
    return undefined;
  }
  { const p = originalsStep(); if (p) return p; }
  { const p = bankPlan(); if (p) return p; }
  // the seller's documents all in and presented outside Sila to a bank not on it: settled there, its release recorded here
  if (isImporter && canRecordBankRelease(st, s, me.actor) && !s.checklist.some((i) => i.owner === s.exporter && isOpen(i))) return outsideBank();
  // under a credit the supplier's proforma comes first: the importer applies to its bank with it
  if (bankToName && !(s.payment === "lc" && s.checklist.some((i) => i.type === "PROFORMA" && isOpen(i)))) return nameBank();
  // (before waiting on its broker's answer) under E and F terms with no forwarder on the file, the importer contracts the carriage itself, and tells the seller
  // when and where to hand the goods over (Incoterms 2020 B4, B10). It gives the dates its booking has: with them on
  // the file, the booking is made
  const toBook = isImporter && !s.forwarder && !sellerCarries(s.incoterm) && !s.etd ? othersNow.find((i) => TRANSPORT_ITEMS.includes(i.type) && !docIn(i)) : undefined;
  if (toBook) return bookCarriage();
  // (the file's own page and its row in a list both name the file already: the line doesn't repeat its number)
  // (one wording with the line that waits on it beside another step: the file)
  if (asking) return { tone: "wait", title: brokerWait(tx, name(asking), !!st.orgs[asking]?.member),
    body: !st.orgs[asking]?.member ? brokerInvited(tx) : brokerAskedOn(s) ? inLang(tx, msg("lead.planOf.743")) : inLang(tx, msg("lead.planOf.744")), primary: message(asking) };
  // the seller paid through the banks: its documents went to the buyer's bank with the last of them; held only when
  // Sila's pre-check found something, which is the seller's to decide (correct the document, or present as they are)
  // a collection: the seller's instruction goes with its documents (URC 522 Art. 4); they wait for it
  if (me.org.id === s.exporter && s.payment === "cad" && !s.collectionTerms && canSetCollectionTerms(st, s, me.actor)) return {
    tone: "do", title: inLang(tx, msg("lead.planOf.745", { bankName: { code: `${bankName}` } })),
    body: tx(`Your documents go for collection with it: the account the proceeds are paid to, who bears the charges, ${s.collection === "da" ? "the draft's tenor, whether it is protested, " : ""}and what the bank does if ${name(s.importer)} doesn't ${s.collection === "da" ? "accept" : "pay"}.`, `تُرسل مستنداتكم للتحصيل معها: الحساب الذي تُحوّل إليه الحصيلة، ومن يتحمّل الرسوم، ${s.collection === "da" ? "وهل يُحتجّ على الكمبيالة، " : ""}وما يفعله البنك إن لم ${s.collection === "da" ? "يقبل" : "يسدّد"} المستورد ${name(s.importer)}${s.collection === "da" ? "، وأجل الكمبيالة" : ""}.`, `Ваши документы направляются на инкассо вместе с ним: счет для зачисления выручки, кто несет расходы, ${s.collection === "da" ? "срок тратты и опротестовывается ли она, " : ""}а также что делает банк, если ${name(s.importer)} не ${s.collection === "da" ? "акцептует" : "оплатит"}.`),
    primary: { kind: "link", href: "#collection", label: inLang(tx, msg("lead.planOf.746")) }, secondary: message(counterpart) };
  const bk = creditOf(st, s);
  const toPresent = me.org.id === s.exporter && s.bank ? presentationDue(st, s, new Date(now).toISOString()) : undefined;
  // (an amendment the beneficiary hasn't answered: a presentation that follows it is its acceptance)
  const openAmendment = s.payment === "lc" ? amendmentOf(amendmentWaiting(st, s))?.no : undefined;
  if (toPresent) return toPresent.held.length ? {
    tone: "fix", title: inLang(tx, msg("lead.planOf.747", { part2: { text: { en: `${toPresent.held.length === 1 ? "a problem" : `${countOf("problem", toPresent.held.length).en}`}`, ar: `${toPresent.held.length === 1 ? "ملاحظة" : `${toPresent.held.length} ملاحظات`}`, ru: `${toPresent.held.length === 1 ? "проблема" : `${ruOf(countOf("problem", toPresent.held.length))}`}` } }, bankName: { code: `${bankName}` } })),
    // (each problem as its own sentence, the check's detail; its rule's name stays in the card below)
    body: `${toPresent.held.map((r) => sentence(upperFirst(L(r.detail)))).join("")}${L(heldNext(toPresent.held, st.orgs[s.importer]?.short ?? { en: s.importer, ar: s.importer }))}`,
    primary: { kind: "link", href: "#bank", label: inLang(tx, msg("lead.planOf.751")) }, secondary: message(counterpart),
  } : {
    tone: "do", title: inLang(tx, msg("lead.planOf.752", { bankName: { code: `${bankName}` } })),
    body: `${inLang(tx, msg("lead.planOf.753", { part2: { text: { en: bk?.ref ?? (s.payment === "lc" ? "the credit" : "the collection"), ar: bk?.ref ?? (s.payment === "lc" ? "الاعتماد" : "التحصيل"), ru: bk?.ref ?? (s.payment === "lc" ? "аккредитив" : "инкассо") } } }))}${openAmendment ? ` ${inLang(tx, msg("lead.planOf.754", { openAmendment: { code: `${openAmendment}` } }))}` : ""}`,
    primary: { kind: "link", href: "#bank", label: inLang(tx, msg("lead.planOf.755")) }, secondary: message(counterpart),
  };
  { const p = sellerSetPlan(); if (p) return p; }
  // (a bank passes the title on from its own space: TitlePass)
  if (!isBroker && !isImporter && me.org.kind !== "bank" && title) return passOn();
  // a supplier, forwarder or shipping agent with nothing left to send (the delivery order comes with the goods, the
  // rest with their loading)
  const next = later.find((i) => i.owner === me.org.id);
  { const p = verifyStep(); if (p) return p; }
  // the shipping agent, the goods in, outside the banks: the delivery order is collected with an original, still on its way
  if (me.org.id === s.agent && later.some((i) => i.owner === me.org.id && i.type === "DO") && billsAwaited(s) && hasArrived(s, now)) return { tone: "wait",
    title: inLang(tx, msg("lead.planOf.453", { anOriginal: { text: anOriginal(s) } })),
    // (where the originals are is bills.ts originalsLine's: to come until whoever holds them records sending them)
    body: inLang(tx, msg("lead.planOf.756", { order: { docType: "DO" }, where: { text: (({ en, ar, ru }) => ({ en: upperFirst(en), ar, ru: upperFirst(ru ?? en) }))(originalsLine(me.st, s, me.org.id)!) }, part2: { text: { en: `${originalsSending(s)?.courier ? ` by ${originalsSending(s)!.courier}` : ""}`, ar: `${originalsSending(s)?.courier ? ` عبر ${originalsSending(s)!.courier}` : ""}`, ru: `${originalsSending(s)?.courier ? ` через ${originalsSending(s)!.courier}` : ""}` } }, name2: { text: { en: name(s.broker ?? s.importer), ar: whoAr(s.broker ?? s.importer) } }, name3: { code: `${name(s.importer)}` } }), { s }),
    primary: message(s.broker ?? s.importer) };
  { const p = agentGuarantee(); if (p) return p; }
  // the seller contracting the carriage, its own documents in, while the forwarder it named still owes what it sends for
  // it: it waits on that forwarder (policy.ts partDone; manual run 8, M120: "Nothing needed from you right now" with its
  // multimodal bill out)
  const viaForwarder = open.filter((i) => sentForSeller(s, me.org.id, i));
  if (!isBroker && !isImporter && viaForwarder.length) return { tone: "wait",
    title: inLang(tx, msg("lead.planOf.792", { name: { code: name(s.forwarder) }, doc: { code: listIn(viaForwarder.map(doc), lang === "ar" ? "ar" : lang === "ru" ? "ru" : "en") } })),
    body: inLang(tx, msg("lead.planOf.801")), primary: message(s.forwarder) };
  if (!isBroker && !isImporter) return {
    tone: "done", title: inLang(tx, msg("lead.planOf.757")),
    body: next?.type === "DO"
      // (the day is on its row: said once on the screen; once the goods are in, what it waits on now)
      ? (() => {
        if (!hasArrived(s, now)) return inLang(tx, msg("lead.planOf.758", { doc: { code: `${doc(next)}` } }));
        const tr = s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && isOpen(i) && !docIn(i));
        return tr ? inLang(tx, msg("lead.planOf.759", { doc: { code: `${doc(next)}` }, doc2: { code: `${doc(tr)}` } }))
          : heldByBank(s) ? inLang(tx, msg("lead.planOf.760", { doc: { code: `${doc(next)}` }, name: { code: `${name(holdingBank(s))}` }, name2: { code: `${name(s.importer)}` } }))
          : billsAwaited(s) ? inLang(tx, msg("lead.planOf.761", { doc: { code: `${doc(next)}` }, name: { code: `${name(s.importer)}` }, anOriginal: { text: anOriginal(s) } }))
          : inLang(tx, msg("lead.planOf.762", { doc: { code: `${doc(next)}` } }));
      })()
      // (a document made from another, such as a credit from its application's papers, waits for that one, not the loading)
      : next && waitsFor(next, s) ? inLang(tx, msg("lead.planOf.759", { doc: { code: `${doc(next)}` }, doc2: { code: `${doc(waitsFor(next, s)!)}` } }))
      : next ? (() => {
        // (once the loading day has passed: what it waits on now, the transport document still to come)
        if (departurePassed(s.etd, now)) {
          const tr = s.checklist.find((x) => TRANSPORT_ITEMS.includes(x.type) && isOpen(x) && !docIn(x));
          return tr ? inLang(tx, msg("lead.planOf.759", { doc: { code: `${doc(next)}` }, doc2: { code: `${doc(tr)}` } })) : inLang(tx, msg("lead.planOf.762", { doc: { code: `${doc(next)}` } }));
        }
        return inLang(tx, msg("lead.planOf.763", { doc: { code: `${doc(next)}` }, etd: { date: s.etd } }));
      })()
      : me.org.kind === "bank" ? bankBody()
      // (a company on the file only by what it was asked: whoever asked it takes it from here, nobody else named)
      : askedOnly(s, me.org.id) ? (() => {
        const by = askersOf(s, me.org.id).map(name);
        return tx(`Your documents are in. ${listIn(by, "en")} ${by.length > 1 ? "take" : "takes"} it from here.`, `مستنداتكم مقدّمة، ويتابع ${listIn(by, "ar")} من هنا.`, `Ваши документы получены. Дальше ими ${by.length > 1 ? "занимаются" : "занимается"} ${listIn(by, "ru")}.`);
      })()
      : sellerAfterLoading()
        // (under a collection, the seller's documents wait on the collecting bank taking it on: its payment rests on it)
        ?? (me.org.id === s.exporter && s.payment === "cad" && s.bank && !collectingOf(s)
          ? inLang(tx, msg("lead.planOf.764", { name: { code: `${name(s.bank)}` }, name2: { code: `${name(s.importer)}` }, part2: { text: { en: s.collection === "da" ? "for acceptance of your draft" : "for payment", ar: s.collection === "da" ? "لقبول كمبيالتكم" : "للسداد", ru: s.collection === "da" ? "для акцепта вашей тратты" : "для оплаты" } } }))
          // (no bank named yet: they go to the one the importer names, with the seller's collection instruction; B2, 8 Nov)
          : me.org.id === s.exporter && s.payment === "cad" && !s.bank
            ? tx(`Your documents are in. They go for collection, with your collection instruction, to the bank ${name(s.importer)} names, once it agrees to handle it. It presents them to ${name(s.importer)} ${s.collection === "da" ? "for acceptance of your draft" : "for payment"}.`,
              `مستنداتكم مقدّمة، وتُرسل للتحصيل مع تعليمات التحصيل إلى البنك الذي يسمّيه المستورد ${name(s.importer)} حين يقبل التحصيل، فيقدّمها إليه ${s.collection === "da" ? "لقبول كمبيالتكم" : "للسداد"}.`, `Ваши документы получены. Они направляются на инкассо с вашим инкассовым поручением в банк, который укажет ${name(s.importer)}, после его согласия. Банк представляет их компании ${name(s.importer)} ${s.collection === "da" ? "для акцепта вашей тратты" : "для оплаты"}.`)
          : undefined)
        ?? inLang(tx, msg("lead.planOf.765", { name: { code: `${name(s.importer)}` }, part2: { text: { en: s.broker ? broker : "its broker", ar: s.broker ? broker : "مخلّصه", ru: s.broker ? broker : "его таможенный представитель" } } })),
    primary: message(askedOnly(s, me.org.id) ? askersOf(s, me.org.id)[0] : s.importer),
  };
  // the eBL being prepared or amended in Sila: where it stands, while it's the only thing outstanding from others
  const blf = draftBill(s);
  if ((isImporter || isBroker) && blf && billStage(s) !== "issued" && othersNow.every((i) => isBill(i.type))) {
    const issuer = name(blf.issuer), shipper = name(blf.shipper);
    const amending = billAmending(s);
    // (nothing goes by courier but the certificates an agency takes as originals)
    const unpapered = !s.checklist.some((x) => ORIGINAL_CERTS.includes(x.type));
    // (when the eBL is issued: once the goods are loaded, around its day; that day passed, no day: the title names who)
    const issuedWhen = departurePassed(s.etd, now) ? { en: "Issued in Sila", ar: "يصدر في صلة", ru: "Выдается в Sila" }
      : { en: `Issued in Sila when the goods are loaded${s.etd ? `, around ${fmtDate(s.etd, "en")}` : ""}`, ar: `يصدر في صلة عند تحميل البضاعة${s.etd ? ` نحو ${fmtDate(s.etd, "ar")}` : ""}`, ru: `Выдается в Sila при погрузке товаров${s.etd ? `, около ${fmtDate(s.etd, "ru")}` : ""}` };
    return {
      tone: "wait",
      title: amending ? inLang(tx, msg("lead.planOf.766", { bill: { docType: "BL" }, issuer: { code: `${issuer}` } }), { s })
        : billStage(s) === "checking" ? inLang(tx, msg("lead.planOf.767", { shipper: { code: `${shipper}` } }))
        : billStage(s) === "approved" ? inLang(tx, msg("lead.planOf.768", { issuer: { code: `${issuer}` } }))
        : inLang(tx, msg("lead.planOf.769", { issuer: { code: `${issuer}` } })),
      body: amending ? inLang(tx, msg("lead.planOf.770", { part2: { code: `${billAmendText(s) ?? ""}` } }))
        : billStage(s) === "changes" ? inLang(tx, msg("lead.planOf.771", { shipper: { code: `${shipper}` } }))
        : s.payment === "lc" || s.payment === "cad"
          ? tx(`${issuedWhen.en}. It comes to ${isImporter ? "you" : name(s.importer)} through the banks once ${isImporter ? "you have" : `${name(s.importer)} has`} ${s.payment === "lc" ? "settled under the credit" : s.collection === "da" ? "accepted the draft" : "paid"}${unpapered ? ", with nothing to courier" : ""}.`, `${issuedWhen.ar}، ويصل ${isImporter ? "إليكم" : `إلى ${name(s.importer)}`} عبر البنوك بعد ${s.payment === "lc" ? "التسوية بموجب الاعتماد" : s.collection === "da" ? "قبول الكمبيالة" : "السداد"}${unpapered ? "، دون بريد" : ""}.`, `${ruOf(issuedWhen)}. Он поступает ${isImporter ? "вам" : `компании ${name(s.importer)}`} через банки после того, как ${isImporter ? "вы" : name(s.importer)} ${s.payment === "lc" ? (isImporter ? "произведете расчет по аккредитиву" : "произведет расчет по аккредитиву") : s.collection === "da" ? (isImporter ? "акцептуете тратту" : "акцептует тратту") : (isImporter ? "оплатите" : "оплатит")}${unpapered ? ", без курьера" : ""}.`)
          : inLang(tx, msg("lead.planOf.772", { issuedWhen: { text: issuedWhen }, part2: { text: { en: isImporter ? "you" : name(s.importer), ar: `${isImporter ? "إليكم" : `إلى ${name(s.importer)}`}`, ru: isImporter ? "вам" : `компании ${name(s.importer)}` } }, part3: { text: { en: unpapered ? ", with nothing to courier" : "", ar: unpapered ? "، دون بريد" : "", ru: unpapered ? ", без отправки курьером" : "" } } })),
      primary: message(blf.issuer),
    };
  }
  // under a credit the supplier is asked for its documents once the credit counts (its proforma first): until then,
  // that is the importer's wait
  const lcItem = s.payment === "lc" ? s.checklist.find((i) => i.type === "LC") : undefined;
  const proformaOpen = s.checklist.some((i) => i.type === "PROFORMA" && isOpen(i));
  if (lcItem && isImporter && !proformaOpen && !creditConfirmed(st, s)) {
    const issuer = rowDocId(lcItem) ? rowDoc(st, lcItem)?.submittedBy : lcItem.owner !== s.importer ? lcItem.owner : s.bank;
    const then = inLang(tx, msg("lead.planOf.773", { name: { code: `${name(s.exporter)}` } }));
    if (issuer && issuer !== s.importer) return { tone: "wait", title: inLang(tx, msg("lead.planOf.552", { order: { docType: "LC" }, agentName: { code: `${name(issuer)}` } }), { s }), body: then, primary: message(issuer) };
  }
  // paid in advance and the transfer sent: the seller confirms once the money is in its account
  // (what it still owes before the order, its product papers, said with it)
  if (paymentWait && isImporter && !!transferSent && othersNow.every((i) => i.owner === s.exporter)) return { tone: "wait", title: inLang(tx, msg("lead.asksOf.30", { name: { code: `${name(s.exporter)}` } })),
    body: `${differs}${transferOff ? `${inLang(tx, msg("lead.transferOff.do", { proforma: { docType: "PROFORMA" } }), { s })} ` : ""}${inLang(tx, msg("lead.planOf.775"))}${othersNow.length ? (" " + inLang(tx, msg("lead.planOf.876", { othersNow: { code: `${list(othersNow)}` } }))) : ""}`,
    // (and the new transfer's confirmation sent from here, as a corrected version of the one that differs)
    primary: message(s.exporter), ...(transferOff && correctable(st, s, me.actor, transferSent) ? { secondary: { kind: "submit" as const, key: transferSent.key, label: inLang(tx, msg("lead.transferOff.send")) } } : {}) };
  if (paymentWait && !isImporter && !othersNow.length) return { tone: "wait",
    // (who acts next: the seller's proforma, the importer's payment against it, the seller confirming it arrived)
    title: proformaFirst ? inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s })
      : transferSent ? inLang(tx, msg("lead.planOf.613", { name: { code: `${name(s.exporter)}` }, owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }))
      : inLang(tx, msg("lead.planOf.609", { owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } })),
    body: `${proformaFirst ? (inLang(tx, msg("lead.planOf.668", { name: { code: `${name(s.importer)}` } })) + " ") : ""}${inLang(tx, msg("lead.planOf.776", { part2: { text: { en: proformaFirst || transferSent ? "the supplier" : name(s.exporter), ar: `${proformaFirst || transferSent ? "" : ` ${name(s.exporter)}`}`, ru: proformaFirst || transferSent ? "поставщик" : name(s.exporter) } } }))}`,
    primary: message(counterpart) };
  // anyone else on the file (the broker, the forwarder): by collection or on open account, the supplier is asked for its
  // shipping documents once its proforma is in
  if (!othersNow.length && !isImporter && proformaPending(s) && open.some((i) => heldForProforma(s, i))) return { tone: "wait", title: inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s }),
    body: inLang(tx, msg("lead.planOf.777")),
    primary: message(counterpart) };
  // anyone else on the file (the broker, the forwarder): the supplier is asked for its documents once the credit is in
  if (!othersNow.length && !isImporter && open.some(underCredit) && proformaFirst) return { tone: "wait", title: inLang(tx, msg("lead.planOf.612", { proforma: { docType: "PROFORMA" }, owns: { text: { en: owns(name(s.exporter)), ar: name(s.exporter), ru: name(s.exporter) } } }), { s }),
    body: inLang(tx, msg("lead.planOf.778", { credit: { docType: "LC" }, name: { code: `${name(s.importer)}` } }), { s }),
    primary: message(counterpart) };
  if (!othersNow.length && !isImporter && open.some(underCredit)) return { tone: "wait", title: inLang(tx, msg("lead.planOf.779", { credit: { docType: "LC" }, owns: { text: { en: owns(name(s.importer)), ar: name(s.importer), ru: name(s.importer) } } }), { s }),
    body: inLang(tx, msg("lead.planOf.780", { name: { code: `${name(s.exporter)}` } })),
    primary: message(counterpart) };
  // the importer left the clearance to another party, which hasn't named the brokerage yet (the importer may still choose
  // one itself)
  if (isImporter && clearanceOpen(s) && !othersNow.length) return { tone: "wait", title: inLang(tx, msg("lead.planOf.781", { name: { text: { en: name(clearanceParty(s)), ar: whoAr(clearanceParty(s)) } } })),
    body: inLang(tx, msg("lead.planOf.782")),
    primary: message(clearanceParty(s)), secondary: { kind: "broker", label: inLang(tx, msg("lead.planOf.783")) } };
  if (othersNow.length) {
    const owner = othersNow[0].owner;
    const all = othersNow.filter((i) => i.owner === owner);
    const theirs = all;
    const rest = [...new Set(othersNow.filter((i) => i.owner !== owner).map((i) => i.owner))];
    const soon = theirs.some((i) => isDueSoon(i, now));
    const reminded = remindedToday(owner);
    const asked = askedRecently(st.requests, s, owner, now);
    const viaLink = byLink(st, owner);
    const req = st.requests.filter((r) => r.shipment === s.id && r.to === owner).pop();
    // a bank that hasn't joined the file isn't e-mailed by Sila: the importer sends it the link
    const unjoined = st.orgs[owner]?.kind === "bank" && !bankJoined(st, s, owner);
    const canRemind = (isBroker || isImporter) && soon && !reminded && !asked && remindable(st, s, owner);
    // a document of the viewer's made from one of theirs: say what comes next, so the wait has a reason
    // (in the import's order: PAAF's import permit, then the credit applied for with it)
    const madeFroms = later.filter((i) => i.owner === me.org.id && theirs.includes(waitsFor(i, s)!)).sort((a, c) => stepRank(a) - stepRank(c));
    const madeFrom = madeFroms[0], next = madeFroms[1];
    const pre = madeFrom ? waitsFor(madeFrom, s)! : undefined;
    const thenYou = madeFrom && pre ? (madeFrom.type === "SETTLE" ? tx("Then you pay against it through your bank, and upload its transfer confirmation. ", "ثم تدفعون بموجبها عبر بنككم، وترفعون تأكيد التحويل. ", "Затем вы платите по ней через свой банк и загружаете подтверждение перевода. ")
      : next?.type === "SETTLE" ? (inLang(tx, msg("lead.planOf.878", { madeFrom: { code: `${doc(madeFrom)}` }, type: { docType: pre.type, short: true } }), { st, s }) + " ")
      : next ? (inLang(tx, msg("lead.planOf.879", { madeFrom: { code: `${doc(madeFrom)}` }, type: { docType: pre.type, short: true }, next: { code: `${doc(next)}` } }), { st, s }) + " ")
      : (inLang(tx, msg("lead.planOf.880", { madeFrom: { code: `${doc(madeFrom)}` }, type: { docType: pre.type, short: true } }), { st, s }) + " ")) : "";
    // each day with its own documents, the overdue first (the proforma, which no rule times, with none: the owner's
    // decision A1)
    const days = new Map<string, ChecklistItem[]>();
    for (const i of [...theirs].sort(byDue)) { const k = !dueWords(i) ? "" : dueOf(i) ? kwDay(dueOf(i)!) : `~${i.due}`; days.set(k, [...(days.get(k) ?? []), i]); }
    // (each day's documents with the day: "by 4 Oct 2026", "overdue since 30 Sept 2026", "due before the goods ship")
    const by = (i: ChecklistItem) => (!dueOf(i) ? when(i.due) : isOverdue(i, now) ? inLang(tx, msg("lead.planOf.784", { dueAt: { date: dueOf(i) } })) : inLang(tx, msg("lead.planOf.785", { dueAt: { date: dueOf(i) } })));
    // (an overdue group says the day it was due: "the invoice and packing list, which were due on 30 Sept 2026")
    const late = (x: ChecklistItem) => isOverdue(x, now);
    // (a group with no day of its own: "the bill of lading before the goods arrive", "the invoice, with no due date yet")
    const when = (m: ChecklistItem["due"]) => momentPassed(s, m, now) ? inLang(tx, msg("lead.planOf.892", { start: { key: "no" }, m: { key: m === "before_shipping" ? "ship" : m === "before_arrival" ? "arrive" : "other" } }))
      : m === "before_shipping" ? inLang(tx, msg("lead.planOf.786"))
      : m === "before_arrival" && s.eta ? inLang(tx, msg("lead.planOf.787"))
      : s.eta ? inLang(tx, msg("lead.planOf.788")) : inLang(tx, msg("lead.planOf.789"));
    const groups = [...days].map(([k, xs]) => `${lang === "en" ? `the ${lowerFirst(list(xs))}` : list(xs)}${!k ? "" : late(xs[0]) ? inLang(tx, msg("lead.planOf.881", { length: { key: (xs.length > 1) ? "yes" : "no" }, dueAt: { date: dueOf(xs[0]) } })) : by(xs[0]).replace(/^(?![,،])/, " ")}`);
    const owed = listIn(groups, lang === "ar" ? "ar" : lang === "ru" ? "ru" : "en", { serial: true });
    const one = theirs.length === 1 ? theirs[0] : undefined;
    // the supplier hasn't accepted the order yet: that comes first, its documents after (TRADE-FLOWS S2–S3)
    const unanswered = owner === s.exporter && !orderOf(s) && !openedShipped(s);
    const theOrder = isImporter ? inLang(tx, msg("lead.asksOf.10")) : inLang(tx, msg("lead.planOf.790"));
    // (the delivery order its broker collects: against an original bill the importer holds, D451)
    const against = one?.type === "DO" && isImporter ? doAgainstWords(st, s, me.org.id, owner) : undefined;
    return {
      tone: "wait",
      title: unanswered ? inLang(tx, msg("lead.planOf.791", { name: { text: { en: name(owner), ar: whoAr(owner) } }, theOrder: { code: `${theOrder}` } }))
        // (a document the carrier's agent issues, held by the broker or importer that collects it while no agent is on the
        // file: collected from the agent, engine.ts issuerOf; manual run 7, M116)
        : one && issuerOf(s, one) === UNNAMED_AGENT ? inLang(tx, msg("lead.collectWait", { name: { text: { en: name(owner), ar: whoAr(owner) } }, doc: { code: doc(one) }, agent: { text: { en: lowerFirst(agentRoleOf(st, s).en), ar: agentRoleOf(st, s).ar, ru: lowerFirst(ruOf(agentRoleOf(st, s))) } } }))
        : one ? inLang(tx, msg("lead.planOf.792", { name: { code: `${name(owner)}` }, doc: { code: `${doc(one)}` } })) : inLang(tx, msg("lead.planOf.793", { owns: { text: { en: owns(name(owner)), ar: name(owner), ru: name(owner) } } })),
      body: `${unanswered ? inLang(tx, msg("lead.planOf.794", { owed: { code: `${owed}` } })) : one ? (late(one) ? inLang(tx, msg("lead.planOf.795", { dueAt: { date: dueOf(one) } })) : dueOf(one) ? inLang(tx, msg("lead.planOf.796", { dueAt: { date: dueOf(one) } })) : `${due(undefined, true, one.due)}.`) : inLang(tx, msg("lead.planOf.797", { owed: { code: `${owed}` } }))} ${unjoined ? (inLang(tx, msg("lead.planOf.882", { importer: { code: `${name(s.importer)}` } })) + " ") : viaLink ? (requestSent(req) ? inLang(tx, msg("lead.planOf.798", { day: { text: { en: day(requestSent(req), "en"), ar: day(requestSent(req), "ar"), ru: day(requestSent(req), "ru") } } })) : inLang(tx, msg("lead.planOf.799"))) + (req && openedSinceAsked(req) ? tx(", and it has been opened. ", "، وقد فُتح. ", "; письмо открыто. ") : tx(", and it hasn't been opened yet. ", "، ولم يُفتح بعد. ", "; письмо еще не открыто. ")) : asked && req && !reminded ? tx("Sila sent the request today. ", "أرسلت صلة الطلب اليوم. ", "Sila направила запрос сегодня. ") : ""}${reminded ? tx("Sila reminded it today. ", "أرسلت صلة التذكير اليوم. ", "Sila напомнила сегодня. ") : ""}${thenYou}${rest.length ? tx(`Also waiting for ${listBi(rest.map((o) => ({ en: name(o), ar: name(o) }))).en}. `, `وبانتظار ${listBi(rest.map((o) => ({ en: name(o), ar: name(o) }))).ar} أيضاً. `, `Также ожидаются: ${listIn(rest.map((o) => name(o)), "ru")}. `) : ""}${theirs.some((i) => isOverdue(i, now)) && canRemind ? inLang(tx, msg("lead.planOf.800")) : against ? L(against) : inLang(tx, msg("lead.planOf.801"))}`,
      // a reminder leads once something is overdue; before that, a message (a bank that hasn't joined: its link)
      primary: canRemind && theirs.some((i) => isOverdue(i, now)) ? { kind: "remind", owner, keys: theirs.map((i) => i.key), label: inLang(tx, msg("lead.planOf.802", { name: { code: `${name(owner)}` } })) } : message(owner),
      // while waiting: the party's link, to send however it already talks; else let customs review the file before the
      // goods arrive
      secondary: unjoined ? undefined
        : viaLink && req?.token && (isBroker || isImporter) ? { kind: "share", request: req.id, label: inLang(tx, msg("lead.planOf.803")) }
        : shareNow ? { kind: "link", href: "#customs", label: inLang(tx, msg("lead.planOf.804")) } : undefined,
      // and whether what comes in goes on by itself, and to whom
      ...(isImporter ? { auto: true as const } : {}),
    };
  }
  // (each card's title names the party it waits on: its body never names it again, D497)
  // the broker: documents in, which the importer hasn't sent on to it yet (one sent back for correction is with its sender)
  // only what it declares from: the letter of credit and the banks' papers never hold it up (the same rule as sending)
  const held = s.checklist.filter((i) => keptByImporter(i) && !sentBack(i) && (!s.broker || usersOf(st, s, i.type).includes(s.broker)));
  if (isBroker && held.length && declStage(s) === "not_ready") return {
    tone: "wait", title: inLang(tx, msg("lead.planOf.805", { name: { code: `${name(s.importer)}` }, part2: { text: { en: `${held.length === 1 ? doc(held[0]) : `${countOf("document", held.length).en}`}`, ar: held.length === 1 ? doc(held[0]) : countOf("document", held.length, "obj").ar, ru: `${held.length === 1 ? doc(held[0]) : `${ruOf(countOf("document", held.length))}`}` } } })),
    body: inLang(tx, msg("lead.planOf.883", { length: { key: (held.length > 1) ? "yes" : "no" }, held: { code: `${list(held)}` } })),
    primary: message(counterpart),
  };
  // outside the banks, the original bills not sent yet, or not in the importer's hands: the delivery order is collected
  // with one (the goods in, the importer's bank's shipping guarantee may stand in)
  if (dlv && isOpen(dlv) && billsAwaited(s) && (isImporter || isBroker) && s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && (docIn(i) || !!keptByImporter(i)))) {
    const from = originalsOwed(st, s)?.from ?? s.exporter, sent = originalsSending(s);
    const where = sent ? inLang(tx, msg("lead.planOf.806", { name: { text: { en: name(from), ar: whoAr(from) } }, courier: { code: sent.courier ? `${sent.courier}` : "" }, day: { text: { en: day(sent.at, "en"), ar: day(sent.at, "ar"), ru: day(sent.at, "ru") } } }))
      : inLang(tx, msg("lead.planOf.807", { name: { text: { en: name(from), ar: whoAr(from) } } }));
    return offerGuarantee({ tone: "wait", title: inLang(tx, msg("lead.planOf.218")),
      body: isImporter ? tx(`${where} ${s.broker ? name(s.broker) : "You"} collect${s.broker ? "s" : ""} the delivery order from ${agentName} against one of them, endorsed by you.`, `${where} ${s.broker ? `ويستلم ${whoAr(s.broker)}` : "وتستلمون"} إذن التسليم من ${agentName} مقابل أحدها مظهّراً منكم.`, `${where} ${s.broker ? `${name(s.broker)} получает` : "Вы получаете"} деливери-ордер у ${agentName} против одного из них с вашим индоссаментом.`)
        : inLang(tx, msg("lead.planOf.808", { order: { docType: "DO" }, where: { code: `${where}` }, name: { code: `${name(s.importer)}` }, part2: { code: `${agentName.replace(/\.$/, "")}` } }), { s }),
      primary: isImporter && canReceiveBills(st, s, me.actor) ? { kind: "billsIn", label: inLang(tx, msg("lead.planOf.220")) } : message(isImporter ? from : s.importer), ...(isImporter ? { secondary: message(from) } : {}) });
  }
  if (later.length) {
    const i = later[0];
    const pre = waitsFor(i, s);
    if (pre) return {
      tone: "wait",
      title: inLang(tx, msg("lead.planOf.809", { doc: { code: `${doc(i)}` } })),
      body: inLang(tx, msg("lead.planOf.810", { id: { key: (i.owner === me.org.id) ? "yes" : "no" }, owner: { code: `${name(i.owner)}` }, owns: { text: { en: owns(name(pre.owner)), ar: L(pre.label), ru: name(pre.owner) } }, part3: { text: { en: lowerFirst(L(pre.label)), ar: name(pre.owner) } }, due: { code: `${due(dueOf(i), true, i.due)}` } })),
      primary: message(pre.owner),
    };
    const transport = TRANSPORT_ITEMS.includes(i.type);
    return {
      tone: "wait",
      title: inLang(tx, msg("lead.planOf.809", { doc: { code: `${doc(i)}` } })),
      body: transport
        ? (st.orgs[i.owner]?.kind === "carrier" || st.orgs[i.owner]?.profile === "forwarder"
          ? (s.billKind === "ebl"
            ? inLang(tx, msg("lead.planOf.811", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } }))
            : inLang(tx, msg("lead.planOf.812", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } })))
          : i.type === "AWB"
            ? inLang(tx, msg("lead.planOf.813", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } }))
          : i.type === "CMR"
            ? inLang(tx, msg("lead.planOf.814", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } }))
          : s.billKind === "ebl" && isBill(i.type)
            ? inLang(tx, msg("lead.planOf.815", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } }))
          : inLang(tx, msg("lead.planOf.816", { etd: { date: s.etd }, name: { code: `${name(i.owner)}` } })))
        : i.type === "DO" && i.owner === s.agent
          ? inLang(tx, msg("lead.planOf.817", { name: { text: { en: name(s.agent), ar: whoAr(s.agent) } }, eta: { date: s.eta }, deliveredAgainst: { text: deliveredAgainst(s, st) } }))
        : i.type === "DO"
          ? inLang(tx, msg("lead.planOf.818", { part2: { text: { en: upperFirst(agentOf(me.st, s).en), ar: agentOf(me.st, s).ar, ru: upperFirst(ruOf(agentOf(me.st, s))) } }, eta: { date: s.eta }, isBroker: { key: isBroker ? "yes" : "no" }, broker: { code: `${broker}` } }))
          : `${note(i)}${dueWords(i) ? `${due(dueOf(i), true, i.due)}.` : ""}`.trim(),
      // (whoever it is waited for, where it can be reached on the file; else the importer's own side)
      primary: message(i.owner) ?? (isBroker ? message(counterpart) : message(s.broker)),
    };
  }
  // every document in, not yet declared
  return isBroker
    ? signHeld() ?? { tone: "do", title: (me.licensed ? inLang(tx, msg("lead.planOf.512")) : inLang(tx, msg("lead.planOf.513"))), body: inLang(tx, msg("lead.planOf.515")), primary: { kind: "link", href: `/broker/declaration/?id=${s.id}`, label: (me.licensed ? inLang(tx, msg("lead.planOf.512")) : inLang(tx, msg("lead.planOf.513"))) } }
    : { tone: "done", title: inLang(tx, msg("lead.planOf.819")), body: declStage(s) === "approved" ? inLang(tx, msg("lead.planOf.820", { broker: { code: `${broker}` } })) : s.mode === "land" && !hasArrived(s, now) ? inLang(tx, msg("lead.planOf.821", { broker: { code: `${broker}` } }))
      : s.mode === "land" ? inLang(tx, msg("lead.planOf.822", { broker: { code: `${broker}` } }))
      : inLang(tx, msg("lead.planOf.823", { broker: { code: `${broker}` }, now: { key: (s.eta && !arrivalCome(s.eta, now)) ? "yes" : "no" }, eta: { date: s.eta } })), primary: message(s.broker) };
}

/** Send what is waiting on the file, each document to the parties that use it (and nobody else). */
