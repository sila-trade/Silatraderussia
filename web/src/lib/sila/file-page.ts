import { msg, renderBi, fragment } from "./msg";
import { listBi, type Bi, ruOf } from "../i18n";
import { pageOpens } from "./page-opens";
import { accountLineCard, carriageCard, collectionInstructionCard, eblAccountCard, messagesCard, orderAnswerCard, orderChangeCard, ownChecksCard, partyAdvanceCard, verifyCard } from "./party-cards";
import { creditConfirmed, creditOf, heldBack, heldOn } from "./bank";
import { creditCancelWords, financingWords } from "./acts-words";
import { kybStatus } from "./kyb";
import { fileSteps } from "./workflow/act-plan";
import { amendmentCard, collectionStepList, collectionTermsRows, comingCard, goodsCard, presentCard, presentedCard } from "./bank-card";
import { billIssuedOnce, billIssuer, billShipper, billStage, draftBill, guaranteeLine, guaranteeOf, handOverBy, isEbl } from "./bills";
import { askedAgain, billRow, docAs, docOn, isBill, sellerCarries, TRANSPORT_ITEMS, MODE_DOCS } from "./catalog";
import { agentOf, declStage, dueOf, handable, handOf, hasArrived, isAsk, isDeclared, isOpen, owedBy, reasonNow, ruleNote, UNNAMED_BROKER, verifyAsk } from "./engine";
import { sendsForYouWords } from "./file-words";
import { clock } from "./env";
import { arrivedWords, brokerWaitsWords, dutyExemptWords, guideItemLine, industryCoverWords, paymentStepWords } from "./guide-words";
import { onePage, pageNames, pageThings, type PageBlock, type PageStep } from "./page";
export { pageNames, pageThings };
import { sentForSeller, canAcceptOrder, canAnswerOrderChange, canDate, movesArrival, canHandOver, canOpenAsked, canSendOriginals, canRecordGuarantee, canRecordIndustry, canNameForwarder, canSetCarriage, declinedOrder, industryLines, mustRegister, type Actor } from "./policy";
import { byDue, stepTitle, UNNAMED_AGENT, type Step } from "./process";
import { creditNote, ownWarnings } from "./doc-words";
import { askedByWords, askedDueWords, askedItemLine, askedWords, cameInWords, handedRowWords, declineAskedWords, handOverAskWords, draftCheckWords, lineIssuesWords, linkHeadWords, originalsCardWords } from "./link-words";
import { releasedCard } from "./link-card";
import { originalsFor, originalsSentBy } from "./originals";
import { submitBlockers } from "./procedure";
import { usuallyWords } from "./item-words";
import { brokerAskWords } from "./checklist-words";
import { correctable } from "./plan";
import { blPreference, sheetOn, sheetTo } from "./guide";
import type { ChecklistItem, Doc, Shipment, State } from "./types";
import { creditAskedByWords, eblCardWords, eblGoesTo } from "./bank-words";
import { creditDetails } from "./credit";
import { bankSpace } from "./view";
import { runsForClient, usersOf } from "./view";
import { leftToSay } from "./workflow/text-props";
import { amendmentAsked, creditCalls, customsAsked, docIn, fromQuestion, keptByImporter, replacedIn, rowAskedBy, rowDoc, rowDocId, sentBack } from "./rows";
import { openedShipped, orderChange } from "./stage";
import { bankHoldOf, bankSettledAt, cancelOutcome, creditCancelOf, financingOf } from "./money";
import { wentAheadBlock } from "./went-ahead";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// The file's page as a party on it reads it (party-screen.tsx PartyScreen), as data (page.ts): the step that leads it,
// then the blocks under it in the page's order, each shown or not by the same rule the page uses. The walks read it at
// every step of every generated file (journeys.test.ts), with the page checks (text-props.ts saidTwiceOnPage, dayTwice).
// Blocks join it as their page moves onto it: first the collecting bank's step list, where a status was said twice (run
// K3 on Test, 10 November).

/** The collecting bank's page shows the collection as its step list (party-screen.tsx: bank, under a collection it runs). */
export const collectsHere = (st: Pick<State, "orgs">, s: Shipment, org: string) => st.orgs[org]?.kind === "bank" && s.payment === "cad" && s.bank === org;

/** The lead step is the collection's step in hand (plan.ts Plan.step): the list leads the page then, its step in hand
 * saying the lead's lines, and no step above it names that step again (the agencies' and the broker's declaration
 * pages lead with their step lists the same way). */
export function stepsLead(st: State, s: Shipment, org: string, a: Actor, step?: string): boolean {
  if (!step || !collectsHere(st, s, org)) return false;
  return !!collectionStepList(st, s, org, a)?.some((x) => x.key === step && x.state === "current");
}

/** The seller under a credit or a collection, everything sent and the transport document in: presenting to the bank is
 * what comes next, so its card comes first on its page (party-screen.tsx). */
export function presentsFirst(st: State, s: Shipment, org: string, asked?: ReturnType<typeof askedList>): boolean {
  if (org !== s.exporter || !asked || asked.left || !asked.items.length) return false;
  const billOut = s.checklist.some((i) => TRANSPORT_ITEMS.includes(i.type) && isOpen(i));
  return (s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad") && !billOut;
}

/** Where each block carrying an act is on a party's page: the element id its screen gives it (party-screen.tsx draws it
 * around the block), what a step's link names to take the party there ("#goods"). The walks hold every such link to a
 * block the page shows (D593). */
export const PARTY_ANCHORS: Record<string, string> = {
  "the order to answer": "order", "the order change": "order-change", "the credit's cancellation": "credit-cancel",
  "the collection's steps": "steps", "the goods consigned to it": "goods", "the draft eBL to check": "draft", "the eBL": "ebl",
  "its verification refused": "verify", "its verification": "verify", "the amendment to answer": "amendment",
  "the documents for the bank": "bank", "the financing": "financing",
  "what it is asked for": "asked", "the originals it sends": "originals", "the collection instruction": "collection",
  "its account for the eBL": "register",
};

/**
 * The party's page on the file (party-screen.tsx PartyScreen), every block of it in the page's order, each shown or not
 * by the rule the page follows: the page draws this list as it stands, block by block, and the walks read the same list.
 * A block whose words are here carries them; one whose card still says its own words (its form, its thread) is here by
 * its place and whether it shows, its words to follow. The page is said once (page.ts onePage): what a block would say
 * that the page has said above it, it leaves out. The importer's and its broker's own file (file-view.tsx), not drawn
 * from this list yet, is read as its screen says it, unchanged.
 * `register`: the party registers for the eBL first (on a link, as the server says: policy.ts mustRegister);
 * `from`: who sent the link.
 */
export function partyFilePage(st: State, s: Shipment, org: string, a: Actor, lead?: { title: Bi; body: Bi; step?: string; links?: string[]; pays?: boolean }, now = clock(),
  opts: { register?: boolean; from?: string } = {}): PageBlock[] {
  const o = st.orgs[org], bank = o?.kind === "bank";
  const steps = collectsHere(st, s, org) ? collectionStepList(st, s, org, a) : undefined;
  const led = !!lead && stepsLead(st, s, org, a, lead.step);
  // (the step in hand headed by where it stands, as the lead said it, and opening with its lines)
  // (with the lead's links to where its act is taken elsewhere, unless the step carries its own form: bank-acts.tsx
  // CollectionSteps, D449)
  const list = led ? steps?.map((x) => x.state === "current" ? { ...x, name: lead!.title,
    text: [...(lead!.body.en ? [lead!.body] : []), ...(x.text ?? []).map((t) => leftUnderLead(st, s, lead!, t)).filter((t): t is Bi => !!t)], links: linksInStep(x.form, lead!.links ?? []) } : x) : steps;
  const own = fileViewHere(s, org);
  // (a party on its link's page: what it is asked for, unless its order waits on its answer or it declined it)
  const asked = own ? undefined : askedList(st, s, org, now);
  const ordering = org === s.exporter && canAcceptOrder(s, a);
  // (and a change to its order to answer: the change itself, in the step's place, as the order is)
  const changing = !own && !ordering && org === s.exporter && !!orderChangeToAnswer(s, a);
  const first = presentsFirst(st, s, org, asked), present = presentBlock(st, s, org, a, now);
  const register = opts.register ?? mustRegister(st, s, org);
  const head = o && !own ? linkHeadWords(st, s, o, { from: opts.from, space: bankSpace(st, s, org), now }) : undefined;
  // (with the seller's collection instruction under them, which the bank acts on: bank-card.ts collectionTermsRows)
  const terms = list ? collectionTermsRows(s) : [];
  const steplist: PageBlock = { id: "the collection's steps", shown: !!list, steps: list, ...(terms.length ? { rows: terms } : {}) };
  // (a block whose card still says its own words: here by its place on the page and whether it shows; one whose card
  // the model carries, with it: the screen draws that, and the walks read it with the page)
  const card = (id: string, shown: boolean, model?: () => unknown): PageBlock => { const m = shown && model ? model() : undefined; return { id, shown, ...(m !== undefined ? { card: m } : {}) }; };
  // (a card its model alone decides: shown only where the model has it)
  const only = (id: string, shown: boolean, model: () => unknown): PageBlock => { const m = shown ? model() : undefined; return { id, shown: m !== undefined, ...(m !== undefined ? { card: m } : {}) }; };
  // (the credit's cancellation to answer, to whoever answers it: the importer, the seller, the bank that issued it)
  const cancelling = !!creditCancelOf(s) && !cancelOutcome(s) && (org === s.importer || org === s.exporter || org === st.docs[creditOf(st, s)?.doc ?? ""]?.submittedBy);
  const blocks: PageBlock[] = [
    // (the supplier with the order, or a change to it, unanswered reads it in the step's place: party-screen.tsx draws it on
    // top; the step and the card under it led with two dark buttons for one answer, by-hand review of 30 November)
    { id: "the step leading the page", shown: !!lead && !led && !ordering && !changing, title: lead?.title, line: lead?.body },
    ...(led ? [steplist] : []),
    cameInBlock(st, s, a),
    card("the order to answer", !own && org === s.exporter, () => orderAnswerCard(st, s)),
    card("the order change", changing, () => orderChangeCard(st, s, a)),
    card("the credit's cancellation", !own, () => cancelling ? creditCancelWords(st, s, org) : undefined),
    comingBlock(st, s, org),
    ...(led ? [] : [steplist]),
    presentedBlock(st, s, org),
    goodsBlock(st, s, org, a),
    draftBlock(st, s, org),
    { id: "the draft answered", shown: !!head?.draft, title: head?.draft?.title, line: head?.draft?.sub },
    billBlock(st, s, org),
    eblBlock(st, s, org, a, now),
    card("its verification refused", !own && !!o?.kyb?.refused, () => verifyCard(st, a)),
    amendmentBlock(st, s, org, a),
    only("the advance payment", !own && (org === s.exporter || org === s.importer), () => partyAdvanceCard(st, s, a, !!lead?.pays)),
    ...(first ? [present] : []),
    card("the financing", !own && bank && org === s.bank && !!financingOf(s), () => financingWords(st, s, org)),
    handOverBlock(st, s, org, a),
    // (its links to a set's documents, as the page reads them: the step leading it already opens them)
    { id: "how this import goes", shown: own, steps: own ? guideStepList(st, s, org, a, now, lead) : undefined },
    only("how the goods travel", !own && canSetCarriage(st, s, a), () => carriageCard(st, s)),
    askedBlock(st, s, org, a, now, asked),
    creditTermsBlock(st, s, org),
    { id: "the dates it moves", shown: !!datesCard(s, org, a), title: datesCard(s, org, a)?.title, act: true },
    card("what it declines", !own, () => declineAskedWords(st, s, org)),
    originalsBlock(st, s, org, a),
    only("the collection instruction", !own && org === s.exporter && s.payment === "cad", () => collectionInstructionCard(st, s, a)),
    { id: "what it asked for", shown: requestedBy(s, org).length > 0, title: REQUESTED_BY_YOU, rows: requestedBy(s, org).map((i) => ({ heading: i.label })) },
    { id: "what it sent of its own", shown: sentOfOwn(st, s, org).length > 0, title: ALSO_SENT_BY_YOU, rows: sentOfOwn(st, s, org).map((d) => ({ heading: docAs(s, d, d.type) })) },
    card("its account for the eBL", !own && register, () => eblAccountCard(s, o)),
    card("its verification", !own && !o?.kyb?.refused, () => verifyCard(st, a)),
    ...releasedBlocks(st, s, org),
    // (what was still open as someone on the file took a step, as this party reads it: went-ahead.ts)
    wentAheadBlock(st, s),
    ...(first ? [] : [present]),
    card("its messages", !own, () => messagesCard(st, s, org, opts.from)),
    card("its own checks", !own && !!o?.member && kybStatus(o) === "verified", () => ownChecksCard(st, org)),
    card("its account line", !own && !!o && !o.member && !register && verifyAsk(st, o) !== "needed", () => accountLineCard(o)),
    // (what the page shows outside its cards, the dialogs and sheets it opens with them: page-opens.ts)
    ...pageOpens(st, s, org, a),
  ];
  const anchored = blocks.map((b) => (PARTY_ANCHORS[b.id] ? { ...b, anchor: PARTY_ANCHORS[b.id] } : b));
  return own ? anchored : onePage(anchored, pageNames(st, s), pageThings(s));
}

/** The bill the line or forwarder issues, on the seller's page while it is still to come (party-screen.tsx): who issues
 * it, and, for an eBL, the seller's bank named ahead (its own line, a form). */
function billBlock(st: State, s: Shipment, org: string): PageBlock {
  const it = billRow(s);
  const shown = org === s.exporter && !(draftBill(s) && !billIssuedOnce(s) && billStage(s) !== "draft") && !!it && isOpen(it) && it.owner !== org;
  return { id: "the bill the line issues", shown, title: shown ? docOn(s, "BL") : undefined, line: shown ? lineIssuesWords(st, s, it!.owner) : undefined, act: s.billKind === "ebl" || undefined };
}

/** The credit asked for, as the file states it, until it is in (credit-request.tsx CreditTerms): to the importer for its
 * bank's application form, to the bank for the importer's application. */
export function creditTermsCard(st: State, s: Shipment, org: string) {
  const lc = s.checklist.find((i) => i.type === "LC");
  if (s.payment !== "lc" || !lc || !isOpen(lc)) return undefined;
  const rows = creditDetails(st, s);
  if (!rows.length) return undefined;
  const bank = st.orgs[org]?.kind === "bank";
  return { rows, title: creditAskedByWords(bank ? st.orgs[s.importer]?.short ?? b("the importer", "импортер") : undefined),
    sub: bank ? b("As the file states it, for your application.", "Сведения из досье для заявления на аккредитив.") : b("As the file states it, for your bank's application form.", "Сведения из досье для формы заявления вашего банка.") };
}
function creditTermsBlock(st: State, s: Shipment, org: string): PageBlock {
  // (the bank's page shows it; the importer's own file shows it with what its bank asked of it)
  const c = st.orgs[org]?.kind === "bank" ? creditTermsCard(st, s, org) : undefined;
  return { id: "the credit asked for", shown: !!c, title: c?.title, line: c?.sub, rows: c?.rows.map((r) => ({ heading: r.k, line: r.v })) };
}
/** The goods consigned to the bank (bank-acts.tsx GoodsAtBank): released, or what it says until it releases them. */
export const GOODS_CONSIGNED = { title: b("Goods consigned to you", "Товары, отгруженные на ваше имя"), sub: b("The transport document names you as consignee.", "Транспортный документ называет вас грузополучателем.") };
/** The goods consigned to the bank as its card says it (bank-acts.tsx GoodsAtBank): released, or what it says until it
 * releases them, and the release itself where the bank may give it (said once under the step leading its page: page.ts
 * onePage; "Goods consigned to you" said by the step and again by the card, D487). */
export function goodsAtBankCard(st: State, s: Shipment, org: string, a: Actor) {
  const m = bankHoldOf(s) ? goodsCard(st, s, org, a) : undefined;
  if (!m) return undefined;
  return { m, title: GOODS_CONSIGNED.title, sub: m.released ? undefined : GOODS_CONSIGNED.sub, line: m.released ? m.words.released : m.words.body };
}
function goodsBlock(st: State, s: Shipment, org: string, a: Actor): PageBlock {
  const c = goodsAtBankCard(st, s, org, a);
  return { id: "the goods consigned to it", shown: !!c, title: c?.title, line: c?.line, text: c?.sub ? [c.sub] : undefined, act: c?.m.form || undefined, card: c };
}

/** Whether the page says who sends the party's documents for it: not once nothing of its own is left to send but what
 * the company it handed them to sends (the step leading the page says so then). */
export const handedBackShown = (s: Shipment, org: string) => s.checklist.some((i) => i.owner === org && isOpen(i) && !docIn(i) && !(handable(s, i) && handOf(s, i)));
/** The party's documents handed to another company to send for it (hand-over.tsx HandOver): who sends them, or the
 * offer to hand them over. */
export function handOverCard(st: State, s: Shipment, org: string, a: Actor, back = handedBackShown(s, org)): { handed: boolean; line: Bi } | undefined {
  const mine = handOverBy(s, org);
  if (mine) {
    if (!back) return undefined;
    const them = st.orgs[mine.to]?.short ?? b("");
    return { handed: true, line: sendsForYouWords(b(them.en, ruOf(them)), mine.at, mine.keys?.length) };
  }
  return canHandOver(st, s, a) ? { handed: false, line: handOverAskWords(s, org) } : undefined;
}
function handOverBlock(st: State, s: Shipment, org: string, a: Actor): PageBlock {
  const c = handOverCard(st, s, org, a);
  return { id: "who sends its documents", shown: !!c, line: c?.line, act: true };
}

/** The dates this party moves on its page (party-screen.tsx DatesUpdate): the ship date by whoever books the carriage,
 * until the transport document is in or the goods have arrived (a file opened after the goods left has its ship date
 * behind it); the arrival by the forwarder, the agent, or the seller that booked the carriage itself (C and D terms, no
 * forwarder). Not while the supplier's order waits on its answer. */
export function datesCard(s: Shipment, org: string, a: Actor) {
  const ship = (org === s.forwarder || (org === s.exporter && sellerCarries(s.incoterm))) && !s.checklist.some((i) => TRANSPORT_ITEMS.includes(i.type) && docIn(i))
    && !openedShipped(s) && !hasArrived(s);
  // (once the declaration is filed, only the importer's and the carrier's side move the arrival: policy.ts movesArrival)
  const arrive = (org === s.forwarder || org === s.agent || (org === s.exporter && !s.forwarder && sellerCarries(s.incoterm))) && movesArrival(s, org);
  if (!(ship || arrive) || !canDate(s, a) || (org === s.exporter && canAcceptOrder(s, a))) return undefined;
  const title = !s.etd && !s.eta ? b("When does it ship and arrive?", "Когда отгрузка и прибытие?") : ship && arrive ? b("The dates changed?", "Даты изменились?")
    : ship ? b("The ship date changed?", "Дата отгрузки изменилась?") : b("The arrival date changed?", "Дата прибытия изменилась?");
  return { ship, arrive, title };
}

/** What came in for what the party asked, until it opens it (party-screen.tsx CameIn). */
export const cameIn = (st: State, s: Shipment, a: Actor): ChecklistItem[] => s.checklist.filter((i) => canOpenAsked(st, s, a, i.key) && !sentBack(i) && docIn(i) && !!rowDoc(st, i));
function cameInBlock(st: State, s: Shipment, a: Actor): PageBlock {
  const came = cameIn(st, s, a);
  return { id: "what came in for it", shown: came.length > 0, rows: came.map((i) => { const w = cameInWords(st, s, i); return { heading: w.title, line: w.received }; }) };
}
/** The originals on paper this party sends itself (party-screen.tsx OriginalsCard): released by telex, sent, or how they go;
 * through the banks, presenting them sends them, and the card isn't there. */
export function originalsCard(st: State, s: Shipment, org: string, a: Actor) {
  const owed = originalsFor(st, s, org), w = originalsCardWords(st, s, org);
  if (w?.telex) return { owed, w, line: w.sent as Bi | undefined, sent: true };
  if (!owed || !canSendOriginals(st, s, a) || owed.how === "bank" || !w) return undefined;
  const sent = !!originalsSentBy(s, org);
  // (unsent, what goes and how: said once under the step leading the page, page.ts onePage; "The original health
  // certificate travels with the truck" over "The original health certificate, with the truck", D486)
  return { owed, w, line: sent ? w.sent : w.how, sent };
}
function originalsBlock(st: State, s: Shipment, org: string, a: Actor): PageBlock {
  const c = originalsCard(st, s, org, a);
  return { id: "the originals it sends", shown: !!c, title: c?.w.title, line: c?.line, act: c && !c.sent ? true : undefined, card: c };
}
/** The documents sent to this party, a card for each company that sent them (party-screen.tsx ReleasedToYou). */
function releasedBlocks(st: State, s: Shipment, org: string): PageBlock[] {
  return (releasedCard(st, s, org)?.senders ?? []).map((g) => ({ id: "the documents sent to it", key: g.data.org, shown: true, title: g.title, card: g,
    rows: [...g.asked.map((x) => ({ heading: x.name, line: x.line })), ...g.docs.map((x) => ({ heading: x.name, line: x.line, more: [x.amendment, x.returned, x.creditCopy].filter((t): t is Bi => !!t) }))] }));
}

/** The supplier's order changed after it accepted it, for it to answer (party-screen.tsx OrderChange). */
export const orderChangeToAnswer = (s: Shipment, a: Actor) => { const ch = orderChange(s); return ch && canAnswerOrderChange(s, a) ? ch : undefined; };
/** The file's eBL as this party's card shows it (party-screen.tsx EblHeld): the bill issued, and what it says to this
 * party, or nothing where the party has no part in it. */
export function eblHeldCard(st: State, s: Shipment, org: string, a: Actor, now = clock()): { doc: Doc; words: NonNullable<ReturnType<typeof eblCardWords>> } | undefined {
  const it = s.checklist.find((i) => isBill(i.type) && rowDocId(i));
  const doc = rowDoc(st, it);
  if (!isEbl(doc)) return undefined;
  const words = eblCardWords(st, s, doc, org, eblGoesTo(st, s, a, new Date(now).toISOString()));
  return words ? { doc, words } : undefined;
}
/** What the party asked another for on the file (party-screen.tsx RequestedByYou): in, or still to come. */
export const requestedBy = (s: Shipment, org: string) => s.checklist.filter((i) => rowAskedBy(i, org) && (docIn(i) || isOpen(i)));
/** What the party sent of its own, beyond what it is asked for (party-screen.tsx SentByYou): its latest versions, latest first. */
export const sentOfOwn = (st: Pick<State, "docs">, s: Shipment, org: string): Doc[] => s.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.submittedBy === org
  && !s.checklist.some((i) => rowDocId(i) === d.id) && !replacedIn(s.docs.map((x) => st.docs[x]), d.id)).sort((a, z) => z.at.localeCompare(a.at));
export const REQUESTED_BY_YOU: Bi = b("Requested by you", "Запрошено вами");
export const ALSO_SENT_BY_YOU: Bi = b("Also sent by you", "Также отправлено вами");

/** An amendment to the credit for the seller to answer (bank-acts.tsx AmendmentAnswer): what it is, what it changes. */
function amendmentBlock(st: State, s: Shipment, org: string, a: Actor): PageBlock {
  const m = org === s.exporter ? amendmentCard(st, s, a) : undefined;
  return { id: "the amendment to answer", shown: !!m, title: m?.words.title, line: m?.words.body, act: true, card: m,
    rows: m?.changes.map((c) => ({ heading: c.label, line: fragment(msg("filePage.amendmentBlock.1", { was: { text: c.was }, now: { text: c.now } })) })) };
}

/** The seller's documents for the bank (bank-present.tsx PresentToBank): where they stand, and what Sila's check holds
 * before they are presented, each with what it found, then what the seller may do. */
function presentBlock(st: State, s: Shipment, org: string, a: Actor, now: number): PageBlock {
  const m = presentCard(st, s, org, a, new Date(now).toISOString()), held = m && !m.words.presented ? m.due?.held ?? [] : [];
  return { id: "the documents for the bank", shown: !!m, title: m?.words.title, line: m?.words.sub, act: true, card: m,
    rows: held.map((r) => ({ heading: r.label, line: r.detail })), text: m && !m.words.presented && m.words.heldWhat ? [m.words.heldWhat] : undefined };
}

/** The buyer's bank under a credit before anything is presented to it (bank-present.tsx ComingToBank): the documents the
 * credit calls for, each in or still to come (a collecting bank reads its collection's steps instead). */
function comingBlock(st: State, s: Shipment, org: string): PageBlock {
  const m = s.payment === "lc" ? comingCard(st, s, org) : undefined;
  return { id: "the documents coming to the bank", shown: !!m, title: m?.words.title, line: m?.words.sub, card: m,
    rows: m?.calls.map((c) => ({ heading: docAs(s, c.call.doc, c.call.type), line: c.status })) };
}

/** The draft eBL its shipper checks (party-screen.tsx DraftCheck): the draft itself, and where it differs from the
 * shipper's own packing list or invoice (the lead says to check it and from whom: D473). */
function draftBlock(st: State, s: Shipment, org: string): PageBlock {
  const w = billShipper(s) === org && billStage(s) === "checking" ? draftCheckWords(st, s, org) : undefined;
  return { id: "the draft eBL to check", shown: !!w, title: w?.title, line: w?.sub, text: w?.differs.length ? w.differs : undefined, act: true, card: w };
}

/** The eBL's card (party-screen.tsx EblHeld): who holds it and what this party does with it. */
function eblBlock(st: State, s: Shipment, org: string, a: Actor, now: number): PageBlock {
  const c = eblHeldCard(st, s, org, a, now);
  return { id: "the eBL", shown: !!c, title: c?.words.title, line: c?.words.sub, act: true, card: c };
}

/** "Asked of you" on a party's link (party-screen.tsx): its documents, each with its line and what it says under it. */
function askedBlock(st: State, s: Shipment, org: string, a: Actor, now: number, asked = fileViewHere(s, org) ? undefined : askedList(st, s, org, now)): PageBlock {
  const bank = st.orgs[org]?.kind === "bank";
  return { id: "what it is asked for", shown: !!asked && (!bank || asked.items.length > 0) && !declinedOrder(s, a) && !(org === s.exporter && canAcceptOrder(s, a)), act: true,
    title: asked?.words.title, line: asked?.words.sub, rows: asked?.items.map((it) => ({ heading: it.label, line: asked.rowLine(it), more: rowNotes(st, s, it, org, a) })),
    // (the row where it names the line or its forwarder, the place its step's link names: party-screen.tsx WhoSends)
    ...(asked?.items.some((it) => askedRowCard(st, s, org, a, it, now, asked.rowLine).whoSends) ? { places: ["line"] } : {}) };
}

/** What a row of "Asked of you" says under its line (party-screen.tsx): the amendment asked of a credit, a warning on the
 * party's own document, and why a document is sent back or what customs or an agency asks of it. */
export function rowNotes(st: State, s: Shipment, it: ChecklistItem, org: string, a: Actor): Bi[] {
  const q = askedByWords(st, s, it, org);
  const why = reasonNow(it), reason = why ? (q ? fragment(msg("act.bankAct.5", { said: { text: q }, next: { text: why } })) : why) : undefined;
  // a document another company on the file asked of it: who asked (manual run E1 again: the broker's request for a
  // packing list reached the supplier as "Submit the packing list", no word of who wanted it)
  const asker = isAsk(it) && isOpen(it) && !!it.asker && it.asker !== org ? st.orgs[it.asker]?.short : undefined;
  const askedBy = asker ? renderBi(msg("filePage.rowNotes.asked", { n: { text: asker } })) : undefined;
  const also = brokerAskWords(st, s, it, org).also;
  return [...(askedBy ? [askedBy] : []), ...(amendmentAsked(it) ? [amendmentAsked(it)!.reason] : []), ...ownWarnings(s, it, org, correctable(st, s, a, it)), ...(reason ? [reason] : []), ...(also ? [also] : [])];
}

/** The sets presented to a bank, or through it (bank-acts.tsx PresentedToYou): each by its number, its documents and
 * where it stands, and what it asks of the bank now. */
function presentedBlock(st: State, s: Shipment, org: string): PageBlock {
  // (a collecting bank reads its collection's steps in its place: party-screen.tsx)
  const m = st.orgs[org]?.kind === "bank" && !collectsHere(st, s, org) ? presentedCard(st, s, org) : undefined;
  return { id: "the sets at the bank", shown: !!m, title: m?.title, card: m,
    rows: m?.sets.flatMap((x) => [{ heading: b(x.set.id), line: fragment(msg("requests.askedDeskLine.1", { goods: { text: x.count }, at: { text: x.standing } })) },
      ...(x.todo ? [{ heading: x.todo, sentence: true as const }] : [])]) };
}

/** What the page shows under its lead that the lead doesn't say again (plan.ts): the collecting bank's list, while the
 * lead isn't its step in hand; the amendment the seller answers, and its documents for the bank (run L1 on Test, 11
 * November: the lead said each card's sentences over it); the sets presented to a bank (run 355). */
export function underLead(st: State, s: Shipment, org: string, a: Actor, step?: string, now = clock()): PageBlock[] {
  const list = collectsHere(st, s, org) && !stepsLead(st, s, org, a, step) ? collectionStepList(st, s, org, a) : undefined;
  // (the sets presented to a bank too, each row with its last act and reference: the lead said a returned set's act
  // over its row, run 355, D470)
  return [{ id: "the collection's steps", shown: !!list?.length, steps: list }, amendmentBlock(st, s, org, a), presentBlock(st, s, org, a, now), comingBlock(st, s, org), presentedBlock(st, s, org), draftBlock(st, s, org), askedBlock(st, s, org, a, now)].filter((x) => x.shown);
}

/** The file's own page (file-view.tsx), for the importer and its broker: the step leading it, then the import step by
 * step (guide.tsx Guide). */
export const fileViewHere = (s: Shipment, org: string) => org === s.importer || org === s.broker;

/**
 * "How this import goes" (guide.tsx Guide), as the page lays it out: each step's title with its day beside it, who does
 * it, the line on where it stands, and, while it is under way, its documents each with its line. The Guide draws its
 * lines from here; its buttons stay its own.
 */
export function guideStepList(st: State, s: Shipment, org: string, a: Actor, now: number, lead?: { title: Bi; body?: Bi; links?: string[] }): PageStep[] {
  const steps = guideSteps(st, s, org, now);
  const who = (x: Step) => guideBy(st, s, org, x);
  const before = new Set<string>();
  return steps.map((x): PageStep => {
    const line = guideStatus(st, s, org, a, x, now, lead);
    // (only the step under way opens its documents; the rest fold to their line and open on a tap)
    const here = new Set<string>();
    const rows = x.state === "now" ? x.items.map((it) => ({ heading: it.label, line: guideItemLine(st, s, it, org, x, now, { before, here }) })) : [];
    for (const k of here) before.add(k);
    const title = stepTitle(s, x.key);
    return { key: x.key, name: title, done: title, state: x.state === "done" ? "done" : x.state === "now" ? "current" : "later", day: x.when,
      by: who(x), text: line ? [line] : [], always: true, rows };
  });
}

/** The steps of "How this import goes" a party sees (the Guide draws these, and the page model lays them out): the
 * broker's appointment is between the importer and its broker, the payment the sale's parties' and their banks'. */
export function guideSteps(st: State, s: Shipment, org: string, now: number): Step[] {
  const kind = st.orgs[org]?.kind;
  const sale = org === s.importer || org === s.exporter || kind === "bank" || kind === "operator";
  return fileSteps(st, s, now)
    .filter((x) => (x.key !== "papers" || org === s.importer || org === s.broker || kind === "operator") && (x.key !== "payment" || sale));
}

/** Who does a step of the Guide, one line under its title ("By Ningbo Brightway and you"). */
export function guideBy(st: State, s: Shipment, org: string, x: Pick<Step, "who">): Bi | undefined {
  // (a party not named yet, the supplier of a file a broker opened, is no one to show; the agent before the file names
  // it, as the file's bill makes it: engine.ts agentOf)
  // (on a file its broker runs for a client off Sila, the broker does what falls to the importer: runsForClient)
  const stands = org === s.broker && runsForClient(st, s);
  const xs = [...new Set(x.who.filter(Boolean).map((o) => (stands && o === s.importer ? org : o)))].map((o) => (o === org ? b("you", "вы") : o === UNNAMED_AGENT ? agentOf(st, s) : o === UNNAMED_BROKER ? b("a customs broker, not chosen yet", "таможенный представитель (пока не выбран)") : st.orgs[o]?.short ?? b(o)));
  if (!xs.length) return undefined;
  const l = listBi(xs);
  return renderBi(msg("filePage.guideBy.1", { l: { text: l } }));
}

/**
 * The lead's links a step in hand shows: all of them, except, where the step carries its act's own form, the link to the
 * set's own page, which only offers that act again (D449). A link that takes the act elsewhere stays: an eBL is passed
 * on the titles page, never by the form that records a refusal (D456).
 */
export const linksInStep = (form: boolean | undefined, links: string[]): string[] => form ? links.filter((h) => !h.includes("set=")) : links;

/**
 * A line of the step in hand, under the lead that heads it (the collecting bank's list, file-page.ts stepsLead): what the
 * lead says already is left to it, sentence by sentence, by the walks' own measure (text-props.ts leftToSay), as the
 * Guide's lines are. Run by the full walks, 11 November: "Gorizont Trade marked it paid on 23 Nov 2026" in the
 * bank's lead and again on the step under it; "Return the documents to …" over "… instruction: return the documents"
 * (D455). Undefined when nothing is left, in either language.
 */
export function leftUnderLead(st: Pick<State, "orgs">, s: Shipment, lead: { title: Bi; body: Bi }, line: Bi): Bi | undefined {
  const names = pageNames(st, s), things = pageThings(s);
  const left = (l: "en") => leftToSay(line[l], `${lead.title[l]}\n${lead.body[l]}`, names, things);
  const en = left("en");
  // (the Russian as the English: whole where nothing was left out, else what is left of it, else whole)
  const ru = line.ru === undefined ? undefined : en === line.en ? line.ru : leftToSay(line.ru, `${ruOf(lead.title)}\n${ruOf(lead.body)}`, names, things) || line.ru;
  return en ? { en, ...(ru !== undefined ? { ru } : {}) } : undefined;
}

/** The line under a step of the Guide on where it stands, where there is one (guide.tsx status). */
export function guideStatus(st: State, s: Shipment, org: string, a: Actor, x: Step, now: number, lead?: { title: Bi; body?: Bi; links?: string[] }): Bi | undefined {
  const said = stepStatus(st, s, org, a, x, now, lead);
  if (!said || !lead) return said;
  // (said once on the page: what the step leading it says already is left to it, sentence by sentence, by the walks'
  // own measure of two sentences saying the same: text-props.ts leftToSay)
  const names = pageNames(st, s), things = pageThings(s);
  const left = (l: "en") => leftToSay(said[l], `${lead.title[l]}\n${lead.body?.[l] ?? ""}`, names, things);
  const en = left("en");
  const ru = said.ru === undefined ? undefined : en === said.en ? said.ru : leftToSay(said.ru, `${ruOf(lead.title)}\n${lead.body ? ruOf(lead.body) : ""}`, names, things) || said.ru;
  return en ? { en, ...(ru !== undefined ? { ru } : {}) } : undefined;
}
function stepStatus(st: State, s: Shipment, org: string, a: Actor, x: Step, now: number, lead?: { links?: string[] }): Bi | undefined {
  const leadLinks = (set: string) => !!lead?.links?.some((h) => h.includes(`set=${set}`));
  if (x.key === "payment") {
    if (x.state === "upcoming") return undefined;
    const w = paymentStepWords(st, s, org, new Date(now).toISOString());
    if (!w || w.open) return undefined;
    // (a link to the documents only, where the step leading the page links to them already)
    if (w.ask && leadLinks(w.ask)) return undefined;
    return w.text;
  }
  if (x.key === "arrival" && guaranteeOf(s)) return guaranteeLine(st, s, org);
  if (x.key === "arrival" && canRecordGuarantee(st, s, a)) return arrivedWords(st, s, org);
  if (x.key !== "declaration") return undefined;
  const isBroker = org === s.broker;
  const held = s.checklist.filter((i) => keptByImporter(i) && !sentBack(i) && (!s.broker || usersOf(st, s, i.type).includes(s.broker)));
  const base = declStage(s) === "draft" ? (isBroker ? undefined : preparedWords)
    : declStage(s) === "approved" || isDeclared(s) ? undefined
    : x.state === "now" && isBroker && held.length ? brokerWaitsWords(st, s) : undefined;
  const ind = s.dutyExempt && (org === s.importer || isBroker) ? dutyExemptWords(s)
    : canRecordIndustry(st, s, a) ? industryCoverWords(s.lines.filter((l) => industryLines(st, s).includes(l.hs)).length, s.lines.length) : undefined;
  return base && ind ? fragment(msg("filePage.stepStatus.1", { base: { text: base }, ind: { text: ind } })) : base ?? ind;
}

/** The declaration prepared by an unlicensed hand, waiting on the authorised signatory (guide.tsx). */
export const preparedWords: Bi = b("Prepared, waiting for the authorised signatory's approval.", "Подготовлена, ожидает подписания таможенным представителем.");

/**
 * What a party's link page lists as asked of it (party-screen.tsx, its "asked" card): everything it owes on the file,
 * its forwarder's too, in the order they are sent (the proforma, then the commercial invoice, which says whether the
 * packing list and the certificate of origin are still asked under ТК ЕАЭС ст. 108, then the rest as its next
 * step takes them, process.ts byDue); under a
 * credit the seller's wait on it, all but the proforma; what the list says; each document's line, the day most are due
 * said once above them.
 */
export function askedList(st: State, s: Shipment, org: string, now: number) {
  const o = st.orgs[org];
  const first = (i: ChecklistItem) => (i.type === "PROFORMA" ? 0 : i.type === "INV" ? 1 : 2);
  const owed = s.checklist.filter((i) => owedBy(s, org, i));
  // (what waits for the credit, the payment or the proforma isn't asked yet, bank.ts heldBack: the seller's own and those
  // another company sends for it alike; a forwarder handed them under a credit still to come listed them as asked)
  const items = owed.filter((i) => !heldBack(st, s, i)).sort((a, b) => first(a) - first(b) || byDue(a, b));
  // nothing asked yet: what its documents wait for (the credit, the payment, or the supplier's proforma invoice)
  const held = items.length ? undefined : heldOn(st, s, org);
  const left = items.filter(isOpen).length, fixes = items.filter((i) => isOpen(i) && sentBack(i)).length;
  const counts = new Map<string, number>();
  for (const i of items) { const due = dueOf(i); if (isOpen(i) && due && !creditCalls(i)) counts.set(due, (counts.get(due) ?? 0) + 1); }
  // (two days with as many: the sooner leads, so a document due today is never under a later date)
  const oneDue = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  const space = bankSpace(st, s, org);
  // (what the forwarder it named sends for it counts among them, listed under them: "2 of 4 not submitted yet", never
  // "All submitted" while its bill is out; manual run 8, M120)
  const viaFwd = s.checklist.filter((i) => sentForSeller(s, org, i));
  const words = askedWords(st, s, o, { space, items: items.length + viaFwd.length, held, left: left + viaFwd.filter(isOpen).length, fixes, oneDue, dueCount: oneDue ? counts.get(oneDue) : undefined, now });
  const line = (it: ChecklistItem) => askedItemLine(st, s, it, o, { space: o.kind === "bank" ? space : undefined, open: isOpen(it), now });
  // (a document's own line; still to send, the day it is due unless that is the day said above the list)
  // (sent, with where a credit's amendment stands for whoever didn't add it)
  const rowLine = (it: ChecklistItem): Bi | undefined => {
    const l = line(it);
    if (!l) return oneDue && dueOf(it) === oneDue ? undefined : askedDueWords(st, s, it, now);
    const d = !isOpen(it) && rowDoc(st, it), am = d && d.addedFor !== org ? creditNote(st, s, it) : undefined;
    return am ? fragment(msg("requests.askedDeskLine.1", { goods: { text: l }, at: { text: am } })) : l;
  };
  return { items, held, left, fixes, oneDue, words, line, rowLine };
}

/** every transport document, by sea, air, road or rail (as the party's page names who sends it) */
const CARRIAGE_DOCS: string[] = MODE_DOCS;
const ASKED = {
  add: b("Add a document", "Добавить документ"),
  needs: b("What it needs", "Что требуется"),
  upload: b("Upload", "Загрузить"),
  correction: b("Send a correction", "Направить исправление"),
  amendment: b("Send an amendment", "Направить изменение"),
  corrected: b("Send a corrected version", "Направить исправленную версию"),
};

/**
 * One row of what a party is asked for (party-screen.tsx, "what it is asked for"): the document, its line, what it
 * needs on demand, the notes said on it, and the one thing the party may do on it, or why it may not. The screen draws
 * the row and decides nothing.
 */
export function askedRowCard(st: State, s: Shipment, org: string, a: Actor, it: ChecklistItem, now: number, rowLine: (it: ChecklistItem) => Bi | undefined) {
  const o = st.orgs[org], bank = o?.kind === "bank", open = isOpen(it);
  const rule = st.rules.find((r) => r.id === it.rule), sheet = sheetOn(st, s, it.type);
  // a document in that customs or an agency asked for again, amended or replaced: its new row carries the status
  const correcting = !fromQuestion(it) && !open && s.checklist.some((y) => fromQuestion(y) && y.type === it.type && isOpen(y));
  // its own document it handed to another company, still to send: that company sends it (audit C2)
  const handed = open && !docIn(it) && it.owner === org && handable(s, it) ? handOf(s, it) : undefined;
  // an eBL is issued in Sila, by the line or by the forwarder for its house bill; a bill issued in Sila is amended there
  const issuesEbl = s.billKind === "ebl" && org !== s.exporter && (o?.kind === "carrier" || o?.profile === "forwarder");
  const amendsBl = org !== s.exporter && billIssuer(s) === org && billIssuedOnce(s);
  // what refuses sending it (the file cancelled), and what is usually done first, said beside it
  const refused = submitBlockers(st, s, a, it).filter((x) => x.code !== "already_in").find((x) => !x.flag);
  const usually = usuallyWords(st, s, a, it, now);
  const act =
    isBill(it.type) && open && (issuesEbl || amendsBl) ? { kind: "bill" as const }
    : open && refused ? { kind: "refused" as const, line: refused.reason }
    : handed ? { kind: "handed" as const, line: handedRowWords(st, handed.to) }
    // (never the page's dark button: the step above the list leads with the one thing to do, this row's upload among
    // them; both dark read as two things to do, by-hand review, 29 November)
    : open ? { kind: "send" as const, label: sentBack(it) ? ASKED.correction : ASKED.upload, primary: false, usually, declineCredit: it.type === "LC" && bank }
    // the credit's bank amends the credit it issued: a new version, accepted or rejected by the beneficiary
    : it.type === "LC" && bank && it.owner === org && !bankSettledAt(s) ? { kind: "amend" as const, label: ASKED.amendment, primary: !!amendmentAsked(it) }
    // its own document, corrected of its own accord while it can change (or refused, or returned, by the bank, or held
    // by Sila's check before it): a corrected version, the earlier one kept
    : correctable(st, s, a, it) ? { kind: "corrected" as const, label: ASKED.corrected }
    : !correcting ? { kind: "done" as const } : undefined;
  return {
    data: { key: it.key, type: it.type, open, handed: !!handed },
    name: it.label, line: rowLine(it),
    // what the document must show and how to get it, on demand (and why one asked only on a condition is: the invoice
    // that doesn't certify the origin, O-COO-INV)
    needs: open && (rule || sheet) ? {
      label: ASKED.needs,
      note: rule && (!sheet?.shows || rule.when.invoiceUncertified) ? ruleNote(rule, s, st) : undefined,
      preference: it.type === "BL" ? blPreference(s) : undefined,
      sheet: sheetTo(st, s, it.type, it.owner),
    } : undefined,
    // the supplier names the shipping line, which sends the bill from its own link; or names its forwarder
    whoSends: open && !handed && CARRIAGE_DOCS.includes(it.type) && ((isBill(it.type) && org === s.exporter && it.owner === org) || canNameForwarder(s, a))
      ? { line: isBill(it.type) && org === s.exporter && it.owner === org, forwarder: canNameForwarder(s, a) } : undefined,
    amend: amendmentAsked(it)?.reason,
    // a warning on its own document: said to it, the one that corrects a mistake (doc-words.ts ownWarnings)
    warnings: ownWarnings(s, it, org, correctable(st, s, a, it)),
    reason: reasonNow(it) ? { by: askedByWords(st, s, it, org), text: reasonNow(it)!, customs: customsAsked(it) } : undefined,
    // the importer's own point beside the bank's, on a document the bank refused
    also: brokerAskWords(st, s, it, org).also,
    // an amended or replacement copy asked for: its own row carries the status
    status: correcting ? askedAgain(it.type) : undefined,
    act,
  };
}
export type AskedRow = ReturnType<typeof askedRowCard>;
export const ASKED_ADD = ASKED.add;
