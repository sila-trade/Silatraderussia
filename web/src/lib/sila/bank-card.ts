import { type Bi, listBi, ruOf } from "../i18n";
import { msg, renderBi } from "./msg";
import { eblActive, isEbl } from "./bills";
import { docAs } from "./catalog";
import type { Meta, PageStep } from "./page";
import { againstTerms, awaitingOriginals, bankOpen, shortList, heldBack, bankSetDocs, callsOnFile, creditConfirmed, eblWithPresentation, nextActs, presentationDue, setFooter, setTransport } from "./bank";
import { actMatures, adviceWords, amendmentWords, creditChanges, answerCollectionWords, callStatus, collectionSetOf, collectionStepsWords, collectionTermsLine, comingToBankWords, docsCount, draweeSaidWords, goodsAtBankWords, importerBankRow, importerBanksSub, instructBankWords, presentationAnswerWords, presentedSetOf, presentSetWords, presentToBankWords, receiveOriginalsWords, recordActWords, replacedSince, sellerBankWords, setCardSub, setPageWords, sendAdviceWords, sendOriginalsWords, setAtBankWords, setStandingWords, waiverAnswerWords } from "./bank-words";
import { amendmentWaiting, collectingOf, creditAmendedBy, creditDoc, isOpen } from "./engine";
import { eblReady } from "./kyb";
import { type Actor, bankingLive, bankJoined, billNotHeld, canAskAnotherBank, canActOnSet, canAnswerAmendment, canAnswerCollection, canMakeBankSet, onImporterSide, canAnswerPresentation, canAnswerWaiver, canInstructCollection, canNameBank, canPresentNow, canPresentSet, canReceiveOriginals, canReleaseGoods, canSendAdvice, canSendSetOriginals } from "./policy";
import type { BankAct, BankActKind, BankSet, Doc, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { bankAtWork, bankSpace } from "./view";
import { BANK_ACTS_UI } from "./bank-ui";
import { newerIn, requestOpen, requestWithdrawn } from "./rows";
import { isCancelled } from "./stage";
import { actsOf, lastAct, shortOf, adviceOf, bankHoldOf, bankSettledAt, collectingAnswer, holdingBank, holdReleased, instructionOf, maturityAnswer, presentedOn, receivedOf, setOriginalsSent, waiverOf } from "./money";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// The bank's cards on a file (bank-acts.tsx, bank-present.tsx, bank-space.tsx), each as one reader sees it: whether it shows, which of
// its lines and forms show, and what each says. The screen lays it out and decides nothing; the walks read the same
// with the page that draws it (page.ts), so what the walks hold to the file is what the screen shows (the owner, 5 November: the same
// scenario reads the same, for every company).

/** The card for a presented set, for one reader; undefined where it doesn't show. */
export function setCard(st: State, s: Shipment, set: BankSet, org: string, a: Actor) {
  const present = canPresentSet(st, s, a, set);
  // (a set not presented yet shows to its seller, who presents it from here)
  if (!set.to && !present && !(set.org === org && org === s.exporter)) return undefined;
  // with an eBL on the file the documents are released by endorsing it to the importer, never recorded apart; a
  // collection is presented to the importer by sending it the bank's advice
  const viaEbl = eblActive(st, s), acting = canActOnSet(st, a, set), next = acting ? nextActs(s, set, st.bankSets) : [];
  const acts = next.filter((k) => (k !== "released" || !viaEbl) && (k !== "presented" || s.payment !== "cad"));
  const seesAdvice = !!adviceOf(set) && (org === s.importer || org === set.to);
  return {
    present,
    /** the acts the bank may record here */
    acts,
    /** released by endorsing the eBL, said instead of recorded */
    toEndorse: viaEbl && acting && next.includes("released"),
    /** the bank's advice: shown, and with which presentation it went (its number is the act's), or on its own line */
    seesAdvice,
    advisedBy: adviceOf(set)?.ref ? (actsOf(set) ?? []).findLastIndex((x) => x.kind === "presented" && x.ref === adviceOf(set)!.ref) : -1,
    /** the applicant's answer to a refusal, in its place: after the act it answers */
    waiverAfter: waiverOf(set) ? (actsOf(set) ?? []).findLastIndex((x) => x.at <= waiverOf(set)!.at) : -1,
    words: setAtBankWords(st, s, set, org),
    presentWords: present ? presentSetWords(st, s, set) : undefined,
    drawee: set.drawee ? draweeSaidWords(st, s, set, false, org) : undefined,
    atMaturity: maturityAnswer(set) ? draweeSaidWords(st, s, set, true, org) : undefined,
    advice: seesAdvice ? adviceWords(st, s, set) : undefined,
    // the seller's instruction is for its bank: the importer sees what it is asked (the amount, the charges, the tenor)
    terms: set.to && s.payment === "cad" && s.collectionTerms && org !== s.importer ? collectionTermsLine(s) : undefined,
    sendAdvice: canSendAdvice(st, s, a, set) ? sendAdviceWords(st, s, set) : undefined,
    sendOriginals: canSendSetOriginals(st, s, a, set) ? sendOriginalsWords(st, s, set) : undefined,
    receiveOriginals: canReceiveOriginals(st, s, a, set),
    record: acts.map((k) => recordActWords(st, s, set, k)),
    instruct: canInstructCollection(st, s, a, set) ? instructBankWords(st, s, set) : undefined,
    waiver: canAnswerWaiver(st, s, a, set) ? waiverAnswerWords(st, set) : undefined,
    presentation: canAnswerPresentation(st, s, a, set) ? presentationAnswerWords(st, s, set) : undefined,
  };
}
export type SetCard = NonNullable<ReturnType<typeof setCard>>;

/** Each document called for, in or still to come, and where it stands as the reader reads it. */
/** `findings`: for the seller, what Sila's pre-check against the credit finds on each document as it comes in (an invoice
 *  above the credit's amount, UCP 600 Art. 18 b), not only once the last is in (by-hand review, 30 November: the supplier
 *  read "Commercial invoice — In" for an invoice USD 1,200 over the credit). */
const callsOf = (st: State, s: Shipment, org: string, named?: string, findings = false) => {
  const wrong = findings ? againstTerms(st, s).filter((r) => r.ok === false) : [];
  return callsOnFile(st, s).map((c) => ({ call: { type: c.type, doc: c.doc, in: c.in }, status: callStatus(st, c, org, named, !!c.item && heldBack(st, s, c.item)),
    finding: c.in && c.doc ? wrong.find((r) => r.docs.includes(c.doc!.id))?.detail : undefined }));
};
export type CardCall = ReturnType<typeof callsOf>[number];

/** The seller's card for presenting to the buyer's bank (bank-present.tsx PresentToBank), for one reader; undefined where it
 * doesn't show. `now`: the day the presentation is worked out for. */
export function presentCard(st: State, s: Shipment, org: string, a: Actor, now: string) {
  if (org !== s.exporter || !(s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad")) return undefined;
  const set = presentedSetOf(st, s), due = s.bank ? presentationDue(st, s, now) : undefined;
  // the eBL the seller holds goes with the documents, under the same signature, when the bank is its next holder
  const ebl = eblWithPresentation(st, s, org), eblGoes = !!ebl && eblReady(st, org) && eblReady(st, ebl.to);
  const words = presentToBankWords(st, s, org, due, eblGoes);
  // presented: where the bank stands on them, and the set itself; presented without a set of its own here: nothing
  if (words.presented && !set) return undefined;
  return {
    words, set, due, ebl, eblGoes,
    can: canPresentNow(st, s, a),
    sendOriginals: set && words.presented && canSendSetOriginals(st, s, a, set) ? sendOriginalsWords(st, s, set) : undefined,
    // (before anything is due: each document called for, in or still to come)
    calls: !words.presented && !due && s.bank ? callsOf(st, s, org, undefined, true) : undefined,
  };
}

/** The buyer's bank before anything is presented to it (bank-present.tsx ComingToBank); undefined where it doesn't show. */
export function comingCard(st: State, s: Shipment, org: string) {
  if (org !== s.bank || !(s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad")) return undefined;
  if ((st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === org)) return undefined;
  return { words: comingToBankWords(st, s), calls: callsOf(st, s, org, s.exporter) };
}

/** The importer's card for its banks on the file (bank-space.tsx BankSpaceCard); undefined where it doesn't show. */
export function importerBanksCard(st: State, s: Shipment, org: string, a: Actor) {
  if (org !== s.importer || isCancelled(s)) return undefined;
  // the importer's own banks: the seller's bank has its link from the seller, never the importer's to manage
  // (a bank whose request the importer withdrew, asking another for the credit, is one line in the file's history, never a
  // row here: the owner, c80)
  const asked = st.requests.filter((r) => r.shipment === s.id && r.from === s.importer && st.orgs[r.to]?.kind === "bank");
  const banks = [...new Set(asked.map((r) => r.to))].filter((bank) => bank === s.bank || !asked.filter((r) => r.to === bank).every((r) => !!requestWithdrawn(r)));
  if (!banks.length && !throughBanks(s)) return undefined;
  // paid through the banks: the bank the credit or the collection goes through, named first
  const unnamed = canNameBank(st, s, a) && !s.bank;
  // the bank's part on the file done (the documents released under the credit, the collection settled): its space
  // shows as finished, nothing more to send it (the owner, 3 November)
  const done = (bank: string) => bank === s.bank && !!bankSettledAt(s);
  return {
    unnamed, allDone: banks.length > 0 && banks.every(done),
    // (a short card: the bank, its status, its link; the line under the title only while no bank is named, the owner c47)
    sub: unnamed ? importerBanksSub(st, s, unnamed) : undefined,
    banks: banks.map((bank) => {
      const space = !!bankSpace(st, s, bank), finished = done(bank);
      const last = st.requests.filter((r) => r.shipment === s.id && r.to === bank).sort((x, y) => y.at.localeCompare(x.at))[0];
      const owed = s.checklist.some((i) => i.owner === bank && isOpen(i));
      return { bank, row: importerBankRow(st, s, bank), last,
        sendMore: space && !finished, close: (space || owed) && !finished && !bankAtWork(st, s, bank),
        // the credit asked of this bank, not issued yet: the importer may ask another bank instead (askAnotherBank)
        another: bank === s.bank && canAskAnotherBank(st, s, a),
        // (a bank that hasn't joined the file hears of it only by the link the importer sends it; but the bank named to
        // collect is e-mailed the request to take the collection on, on that link: actions.ts notify, QA CF-10)
        ...(() => { const off = space && !!last && !finished && !bankJoined(st, s, bank), collects = bank === s.bank && s.payment === "cad";
          return { notOnSila: off && !collects, collectionMailed: off && collects ? renderBi(msg("plan.bank.link.mailed")) : undefined }; })() };
    }),
  };
}

/** The bank the seller presents through, on its card (bank-space.tsx SellerBankLine); undefined where it doesn't show. */
export function sellerBankCard(st: State, s: Shipment, org: string) {
  if (org !== s.exporter || !throughBanks(s)) return undefined;
  const named = s.sellerBank ? st.orgs[s.sellerBank] : undefined;
  // (no form to name it where the rule refuses one: the file cancelled, or settled through the banks; FD-10)
  if (!named && !bankingLive(s)) return undefined;
  const link = named && !bankJoined(st, s, named.id) ? st.requests.find((r) => r.shipment === s.id && r.to === named.id && r.from === s.exporter && requestOpen(r)) : undefined;
  return { named, link, words: sellerBankWords(st, s) };
}

/** The goods consigned to the bank, on its link (bank-acts.tsx GoodsAtBank); undefined where it doesn't show. */
export function goodsCard(st: State, s: Shipment, org: string, a: Actor) {
  const hold = bankHoldOf(s);
  // with an eBL, the bank releases the goods by endorsing it to the importer (its own card): nothing here till then
  if (!hold || holdingBank(s) !== org || (!holdReleased(s) && eblActive(st, s))) return undefined;
  const can = canReleaseGoods(st, s, a), words = goodsAtBankWords(st, s, org, { can })!;
  // released; or what it says while the bank can't release them yet; or the release itself
  const form = !holdReleased(s) && can && !billNotHeld(st, s, org);
  return { released: !!holdReleased(s), form, words };
}

/** An amendment to the credit, on the seller's link, to accept or reject (bank-acts.tsx AmendmentAnswer). */
export function amendmentCard(st: State, s: Shipment, a: Actor) {
  const w = amendmentWaiting(st, s), d = w && canAnswerAmendment(st, s, a, w.id) ? w : undefined;
  if (!d) return undefined;
  // what it changes, against the credit in force: an amendment the beneficiary rejected, or one still waiting, never
  // changed it, and this one changes only the terms the bank changed in sending it (UCP 600, Art. 10; QA CF-04)
  const was = creditDoc(st, s);
  return { doc: d, was, words: amendmentWords(st, d), changes: was ? creditChanges(was, creditAmendedBy(st, s, d)) : [] };
}

/** On the bank's link: the sets presented to it, or (the seller's bank) those that went through it (bank-acts.tsx
 * PresentedToYou); undefined where there are none. */
export function presentedCard(st: State, s: Shipment, org: string) {
  const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && (x.to === org || x.via === org)).sort((x, y) => (presentedOn(y) ?? "").localeCompare(presentedOn(x) ?? ""));
  if (!sets.length) return undefined;
  const through = sets.every((x) => x.via === org);
  return {
    title: through ? s.payment === "lc" ? b("Presented through you", "Представлено через вас") : b("Sent for collection through you", "Отправлено на инкассо через вас") : s.payment === "lc" ? b("Presented under the credit", "Представлено по аккредитиву") : b("For collection", "На инкассо"),
    sets: sets.map((x) => {
      const todo = x.to === org && bankOpen(s, x, st.bankSets), next = todo ? nextActs(s, x, st.bankSets) : [];
      const deciding = next.includes("complying") || next.includes("discrepant"), waiting = !next.length && awaitingOriginals(x);
      // the examination's deadline while the decision is to make; after it, the set to open (what to do next is the
      // bank's banner's: an act's name is its record, never an order to act)
      const todoLabel = !todo ? undefined
        : !deciding && next.length ? b("Open", "Открыть") : awaitingOriginals(x) ? (x.docs.some((id) => isEbl(st.docs[id])) ? b("Waiting for the eBL", "Ожидается eBL") : b("Waiting for the originals", "Ожидаются оригиналы")) : b("Record your decision", "Отметить решение");
      // (its status beside it says what it waits for: the line says where the documents are, D476)
      return { set: x, count: docsCount(x.docs.length), standing: setStandingWords(st, s, x, org, !!todoLabel && awaitingOriginals(x)), todo: todoLabel, waiting };
    }),
  };
}

/** The collecting bank's page under a documentary collection, its steps as its job runs (URC 522; bank-acts.tsx
 * CollectionSteps), for the bank reading it; undefined where it doesn't show. */
export function collectionCard(st: State, s: Shipment, org: string, a: Actor) {
  const words = collectionStepsWords(st, s, org);
  if (!words) return undefined;
  const set = collectionSetOf(st, s, org), acts = actsOf(set) ?? [];
  const act = (k: BankActKind) => lastAct(set, k);
  const next = set && canActOnSet(st, a, set) ? nextActs(s, set, st.bankSets) : [];
  const take = s.collection === "da" ? "accepted" as const : "released" as const;
  const ended = act("returned") ?? act("dishonoured") ?? (act("delivered") && !instructionOf(set)?.against ? act("delivered") : undefined);
  // with an eBL on the file, endorsing it to the importer is the release (and records the acceptance): never apart from it
  const viaEbl = eblActive(st, s), said = set?.drawee;
  // (a bank already acting on documents presented before banks answered a collection took it on by acting)
  const tookOn = collectingAnswer(s) === "accepted" || acts.length > 0;
  const state = (done: boolean, now: boolean) => (done ? "done" as const : tookOn && now ? "current" as const : ended ? "skipped" as const : "later" as const);
  const remit = state(!!act("remitted"), next.includes("remitted"));
  return {
    words, set, take, ended, tookOn,
    /** the importer answers the bank's request: nothing to record before it is sent (a presentation recorded before the
     * request was uploaded shows the upload first) */
    answering: !!set && (!!adviceOf(set) || !!said || !!act("unpaid")),
    answerActs: next.filter((k) => k !== "presented" && !(viaEbl && (k === "accepted" || k === "released"))),
    /** the form to record the importer's answer, open at once: it answered with something for the bank to record, or the
     * documents were recorded unpaid. Paid with an eBL on the file, the bank releases by endorsing the eBL: the refusal
     * left to record stays behind its link, never open (and chosen) under the payment (manual run 21) */
    answerOpen: !!act("unpaid") || (!!said && !(said.pay && viaEbl)),
    next,
    steps: {
      agree: tookOn ? "done" as const : "current" as const,
      docs: set && !awaitingOriginals(set) ? "done" as const : tookOn ? "current" as const : "later" as const,
      present: state(!!act("presented"), next.includes("presented")),
      settle: state(!!act(take), next.includes(take)),
      draft: words.draft ? state(!!act("paid"), next.includes("paid")) : undefined,
      // (dropped once it can no longer happen: the documents, or the accepted draft, went back unpaid)
      remit: remit === "skipped" ? undefined : remit,
    },
    answerCollection: canAnswerCollection(st, s, a) ? answerCollectionWords(st, s) : undefined,
    receiveOriginals: !!set && canReceiveOriginals(st, s, a, set),
    sendAdvice: set && canSendAdvice(st, s, a, set) ? sendAdviceWords(st, s, set) : undefined,
    record: set ? [...new Set([...next, "remitted" as const])].map((k) => recordActWords(st, s, set, k)) : [],
    /** each act's maturity, where the bank recorded one */
    matures: acts.map((x) => actMatures(x)),
    /** the seller's collection instruction, which the bank acts on (URC 522 Art. 4): shown with its steps from the
     * moment it is given, before the bank agrees to handle the collection (manual run M9 F94, 13 November) */
    terms: collectionTermsRows(s),
  };
}

/** The seller's collection instruction as rows under the collecting bank's steps: its terms, then its other
 * instructions as the seller wrote them. */
export const collectionTermsRows = (s: Shipment): { heading: Bi; line?: Bi }[] => !s.collectionTerms ? [] : [
  { heading: BANK_ACTS_UI.collectionInstruction, line: collectionTermsLine(s, true) },
  ...(s.collectionTerms.other ? [{ heading: BANK_ACTS_UI.otherInstructions, line: b(s.collectionTerms.other) }] : []),
];

/** The bank's own record of a set's originals received, as its finished step shows it: its reference, and its day where
 * they came by courier apart from the documents sent through Sila (run L5 on Test, 11 November: the step said when Sila
 * sent the scans and never the receipt the bank recorded under STB-RCV-L5; D450). */
export const receiptOf = (set: BankSet): Pick<Meta, "ref" | "at"> => ({
  ...(receivedOf(set)?.ref ? { ref: receivedOf(set)!.ref } : {}),
  ...(setOriginalsSent(set) && receivedOf(set) ? { at: receivedOf(set)!.at } : {}),
});

/**
 * The collecting bank's step list as its page lays it out (bank-acts.tsx CollectionSteps draws it, adding the forms):
 * each step's name, done name, state, one line, hint and what it says in hand. The walks read it with the rest of the
 * page (page.ts), so the page saying a status twice, or a day twice in a row, fails there.
 */
export function collectionStepList(st: State, s: Shipment, org: string, a: Actor): PageStep[] | undefined {
  const m = collectionCard(st, s, org, a);
  if (!m) return undefined;
  const { words: w, set, take, ended } = m, answer = collectingOf(s);
  const act = (k: BankActKind) => lastAct(set, k);
  const meta = (x?: BankAct, extra?: Bi): Meta | undefined => x ? { ref: x.ref, at: x.at, extra: extra ?? (x.note || actMatures(x) ? b(`${actMatures(x)?.en ?? ""}${x.note ? ` · ${x.note}` : ""}`.replace(/^ · /, ""), `${actMatures(x) ? ruOf(actMatures(x)!) : ""}${x.note ? ` · ${x.note}` : ""}`.replace(/^ · /, "")) : undefined) } : undefined;
  const docNames = set ? listBi(set.docs.map((id) => docAs(s, st.docs[id])), { things: true, and: false }) : undefined;
  // (and what it advised of them, as the set's page has it: a short set otherwise vanishes from its own step; E6 file D)
  const setInfo = set ? [docNames!, ...(shortOf(set) ? [shortList(st, s, set)] : []), ...(w.sentBy ? [w.sentBy] : []), ...(w.originals ? [w.originals] : []), ...(w.noHold ? [w.noHold] : [])] : [];
  // (the form bare in the list: no title, its line only for a new one in the last one's place; bank-acts.tsx SendAdvice)
  const advice = m.sendAdvice?.anew ? [m.sendAdvice.sub] : [];
  const settleEnd = !act(take) && !!w.settle.ended && !!ended;
  const draftEnd = !!w.draft && !act("paid") && !!w.draft.ended && !!(act("returned") ?? act("dishonoured"));
  const steps: PageStep[] = [
    { key: "agree", name: w.agree.name, done: w.agree.done, state: m.steps.agree, meta: answer ? { ref: answer.ref, at: answer.at } : undefined, text: m.answerCollection ? [m.answerCollection.body] : [], ...(m.answerCollection ? { form: true as const } : {}) },
    { key: "docs", name: w.docs.name, done: w.docs.done, state: m.steps.docs, hint: w.docs.hint, meta: set ? { ...receiptOf(set), extra: listBi(setInfo, { and: false }) } : undefined, ...(set && m.receiveOriginals ? { form: true as const } : {}),
      // (with the form to record them received, which says in the list what it draws there: bank-acts.tsx ReceiveOriginalsForm bare)
      text: set ? [...setInfo, ...(m.receiveOriginals ? Object.values(receiveOriginalsWords(st, s, set, true)).filter((x): x is Bi => !!x) : [])] : [...(w.docs.count ? [w.docs.count] : []), ...w.docs.list.map((x) => x.name)] },
    { key: "present", name: w.present.name, done: w.present.done, state: m.steps.present, meta: meta(act("presented")), hint: w.present.hint, ...(set && m.sendAdvice && !act("presented") ? { form: true as const } : {}),
      text: set && !act("presented") ? advice : [] },
    // (a step the collection ended otherwise reads as the act that ended it, never as what didn't happen: "the importer's
    // payment, and the documents released" over the documents returned, or released free of payment; manual run E6, F10)
    { key: "settle", name: w.settle.name, done: settleEnd ? w.settle.ended! : w.settle.done, state: settleEnd ? "done" : m.steps.settle, hint: w.settle.hint, ...(set && (m.answering || (act("presented") && m.sendAdvice)) ? { form: true as const } : {}),
      meta: meta(act(take) ?? ended),
      text: set ? [...(act("presented") ? advice : []), ...(w.instructed ? [w.instructed] : [])] : [] },
    ...(w.draft ? [{ key: "draft", name: w.draft.name, done: draftEnd ? w.draft.ended! : w.draft.done, state: draftEnd ? "done" as const : m.steps.draft ?? "later" as const, ...(set ? { form: true as const } : {}),
      meta: draftEnd ? meta(act("returned") ?? act("dishonoured")) : meta(act("paid")),
      text: set ? [...(act("dishonoured") ? [] : w.draft.body ? [w.draft.body] : w.draft.fallsDue ? [w.draft.fallsDue] : [])] : [] }] : []),
    ...(m.steps.remit ? [{ key: "remit", name: w.remit.name, done: w.remit.done, state: m.steps.remit, meta: meta(act("remitted")), hint: w.remit.hint, text: [], ...(set ? { form: true as const } : {}) }] : []),
  ];
  return steps;
}

/** A set is seen by the company that made it, the banks it went to and through, and the importer and its broker (the
 * file is theirs). */
export const seesSet = (s: Shipment, set: BankSet, org: string) => set.org === org || set.to === org || set.via === org || onImporterSide(s, org);
/** The sets on a file one company sees, the newest first. */
export const setsSeen = (st: Pick<State, "bankSets">, s: Shipment, org: string) => (st.bankSets ?? []).filter((x) => x.shipment === s.id && seesSet(s, x, org)).sort((x, y) => y.at.localeCompare(x.at));

/** On the file, paid through the banks: the sets made for the bank, and making one (bank-set.tsx BankSetCard). */
export function bankSetsCard(st: State, s: Shipment, org: string, a: Actor) {
  if (!canMakeBankSet(st, s, a)) return undefined;
  const sets = setsSeen(st, s, org);
  if (!sets.length && !bankSetDocs(st, s).length) return undefined;
  return { sub: setCardSub(st, s), sets: sets.map((x) => ({ set: x, count: docsCount(x.docs.length), standing: x.to ? setStandingWords(st, s, x, org) : undefined })) };
}

/** A set's own page, its cover and schedule (bank-set.tsx BankSetPrint), for one reader; undefined where it isn't theirs. */
export function setPage(st: State, s: Shipment, set: BankSet, org: string) {
  if (!seesSet(s, set, org)) return undefined;
  const docs = set.docs.map((id) => st.docs[id]).filter(Boolean), all = Object.values(st.docs);
  return { words: setPageWords(st, s, set, docs.length, org), replaced: docs.map((d) => { const n = newerIn(all, d.id); return n ? replacedSince(n.version) : undefined; }),
    // (its footer, as the page and the PDF print it: the walks read it with the rest, D479)
    footer: () => setFooter(s, setTransport(docs as Doc[])) };
}
