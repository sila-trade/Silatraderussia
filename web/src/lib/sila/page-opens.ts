import { isBill, billRow } from "./catalog";
import { eblCardWords, eblGoesTo, bankFileLine, bankReleaseWords, titlePassWords, titleStepWords,     recordGuaranteeWords, returnGuaranteeWords, anotherBankWords } from "./bank-words";
import { sentForSeller, canAnswerSurrender, brokerAsked, canAmend, canShare, onImporterSide,   canRecordBankRelease, canRecordGuarantee,  canReturnGuarantee, canReturnGuaranteeToBank, canCancelGuarantee, canAskAnotherBank, openFor, type Actor } from "./policy";
import { titleNextNow } from "./bank";
import { bankRole, CUSTOMS, importerSide, seesDoc } from "./view";
import { nowIso } from "./env";
import { billIssuer, draftBill, eblOf, guaranteeLine, holdsActiveEbl, isEbl, originalsLine } from "./bills";
import { fileParties, hasArrived, isOpen, owedBy, ruleOptional, withinUnion } from "./engine";
import { askedByWords, askedItemLine, askedWords, cameInWords, forwarderSendsLine, originalsCardWords, requestedLine, declineAskedWords, linkClosedWords, linkHeadWords } from "./link-words";
import { laterWords, notYet, usuallyWords } from "./item-words";
import { brokerLineWords, closeWords, customsSwitchWords, overviewWords } from "./file-words";
import { checklistRowWords, readToConfirmWords } from "./checklist-words";
import { docDetailsWords } from "./doc-words";
import { eblHolderWords, eblStepWords, eblTitleWords } from "./ebl-words";
import { surrenderee } from "./parties";
import { packRowCard } from "./customs-card";
import { checklistCard } from "./checklist-card";

import { briefCard, requestsCard } from "./requests-card";
import { amendmentCard, bankSetsCard, collectionCard, comingCard, goodsCard, importerBanksCard, presentCard, presentedCard, sellerBankCard, setCard, setPage } from "./bank-card";
import { sheetWords } from "./sheet-words";
import { arrivedWords, brokerWaitsWords, dutyExemptWords, guideItemLine, paymentStepWords } from "./guide-words";
import { blIssueWords } from "./bl-words";
import { advanceWords, creditCancelWords, financingWords, surrenderAnswerWords } from "./acts-words";
import { dueOn, whereNow } from "./desk-card";
import { fileSteps } from "./workflow/act-plan";
import { journeySteps } from "./journey";
import { opens, type PageBlock } from "./page";
import type { Shipment, State } from "./types";
import { askerOpened, docIn, rowAskedBy, rowDoc, rowDocId, sentBack } from "./rows";
import { brokerAwaited } from "./stage";
import { advanceReceivedOf, cancelOutcome, creditCancelOf, financingOf } from "./money";

/**
 * What a party's page on a file shows outside the cards its blocks carry (page.ts): the head of its page, the dialogs and
 * sheets it opens (closing the file, recording a release or a guarantee, a document's details and an eBL's title, each
 * document's requirement sheet), and the lines a card lays out row by row (the checklist's). Each entry is the model its
 * screen draws, from the rules core; the page models append them (own-page.ts, file-page.ts, customs-page.ts) and the
 * walks read them with the page, at every step of every walk (server/test/journeys.test.ts), as they read the cards.
 * The page is the one place that says what a party reads: no list of a screen's words is kept apart (the owner's
 * consolidation, 11 November).
 */
export function pageOpens(st: State, s: Shipment, org: string, a: Actor): PageBlock[] {
  const out: PageBlock[] = [];
  const add = (id: string, w: unknown): void => { if (w !== undefined && w !== null) out.push(opens(id, w)); };
  // customs' own cards on a file shared with it: its row on the arrivals, the value, the origin, the export declaration
  // (customs.tsx; customs-card.ts)
  if (org === CUSTOMS) {
    add("customs' row for the file", packRowCard(st, s, Date.parse(nowIso())));
    // (the file as customs reads it carries its cards in its page model, which the walks read with the page:
    // customs-page.ts; the value, the origin, the export declaration, the checks, where it stands, the key facts, the
    // signals, the documents)
    return out;
  }
  add("step rows", { originals: originalsLine(st, s, org), guarantee: guaranteeLine(st, s, org) });
  // the stages along the top of the file (bits.tsx Journey; journey.ts)
  add("the stages along the top", journeySteps(st, s, Date.parse(nowIso())).map((x) => x.label));
  // (the importer's and its broker's own file carries its cards in its page model, which the walks read with the page:
  // own-page.ts; the goods and duty, the checks, the parties, the customs card, its bank, the sets for the bank, the
  // checklist)
  const ownPage = onImporterSide(s, org);
  // (a party's page carries the goods consigned to its bank, its eBL and the originals it sends on their blocks:
  // file-page.ts; the importer's side reads them here)
  if (onImporterSide(s, org)) add("card for the goods consigned to the bank", goodsCard(st, s, org, a));
  // each set's card at the bank as the screen lays it out, its lines and forms where it shows them (bank-card.ts)
  for (const set of (st.bankSets ?? []).filter((x) => x.shipment === s.id)) add(`card for set ${set.id} at the bank`, setCard(st, s, set, org, a));
  add("collecting bank's steps", collectionCard(st, s, org, a));
  // the sets made for the bank on the file, and each set's own page (bank-set.tsx)
  if (!ownPage) add("document sets for the bank", bankSetsCard(st, s, org, a));
  for (const set of (st.bankSets ?? []).filter((x) => x.shipment === s.id)) { const p = setPage(st, s, set, org); if (p) add("a set's footer", [p.footer("sila.example/verify")]); }
  // the seller's presentation card, the bank's documents to come, the sets on a bank's link, the credit's amendment,
  // the importer's banks and the seller's (bank-present.tsx, bank-acts.tsx, bank-space.tsx; bank-card.ts)
  // (a party's page carries these cards in its model, file-page.ts: the documents for the bank, those coming to it, the
  // sets at the bank, the amendment to answer; the importer's side reads them here)
  if (onImporterSide(s, org)) {
    add("card for the documents to the bank", presentCard(st, s, org, a, nowIso()));
    add("card for the documents coming to the bank", comingCard(st, s, org));
    add("sets presented to the bank", presentedCard(st, s, org));
    add("amendment to the credit", amendmentCard(st, s, a));
  }
  add("the bank the seller presents through", sellerBankCard(st, s, org));
  if (!ownPage) add("card for the importer's bank", importerBanksCard(st, s, org, a));
  if (canRecordBankRelease(st, s, a)) add("recording the bank's release", bankReleaseWords(st, s));
  if (canRecordGuarantee(st, s, a)) add("recording the shipping guarantee", recordGuaranteeWords(st, s));
  if (canReturnGuarantee(st, s, a)) add("recording the original handed in", returnGuaranteeWords(st, s, org));
  if (canReturnGuaranteeToBank(st, s, a)) add("recording the shipping guarantee returned", returnGuaranteeWords(st, s, org));
  if (canCancelGuarantee(st, s, a)) add("recording the shipping guarantee cancelled", returnGuaranteeWords(st, s, org));
  if (canAskAnotherBank(st, s, a)) add("asking another bank for the credit", anotherBankWords(st, s));
  // the eBL its holder passes on, each step it may take (title-pass.tsx), and a bank's desk and line (titles.tsx)
  for (const doc of s.docs.map((id) => st.docs[id]).filter((d) => holdsActiveEbl(d, org))) {
    add("the eBL's next holder", titlePassWords(st, s, doc, org, eblGoesTo(st, s, a, nowIso())));
    add("the eBL's next holder", titleNextNow(st, s, eblOf(doc)!, doc.consignee).map((x) => titleStepWords(st, doc, x, org, s)));
  }
  if (bankRole(s, org)) add("the bank's desk", [bankFileLine(st, s, org)]);
  // the eBL's card on the file, for every party it concerns (party-screen.tsx EblHeld)
  const bill = s.checklist.find((i) => isBill(i.type) && rowDocId(i)), eblDoc = rowDoc(st, bill);
  if (isEbl(eblDoc) && onImporterSide(s, org)) add("card for the eBL", eblCardWords(st, s, eblDoc, org, eblGoesTo(st, s, a, nowIso())));
  // a party's own page on the file (party-screen.tsx): its head, and each document asked of it with its line
  const o = st.orgs[org], now = Date.parse(nowIso());
  if (o && org !== s.importer) {
    const mine = s.checklist.filter((i) => owedBy(s, org, i));
    add("the party's page on the file", [linkHeadWords(st, s, o, { now }), linkClosedWords(st, s, o)]);
    // (a party's page carries what it declines and its order to answer in its model: file-page.ts partyFilePage)
    if (onImporterSide(s, org)) add("the party's page on the file", declineAskedWords(st, s, org));
    if (mine.length) add("documents asked of the party", [askedWords(st, s, o, { items: mine.length, left: mine.filter(isOpen).length, fixes: mine.filter((i) => isOpen(i) && sentBack(i)).length, now }),
      ...mine.map((i) => askedItemLine(st, s, i, o, { open: isOpen(i), now })), ...mine.filter(isOpen).map((i) => [usuallyWords(st, s, a, i, now), askedByWords(st, s, i, o.id)])]);
    // what the seller's forwarder sends for it, the originals it sends on paper, the draft bill it checks
    if (s.checklist.some((i) => sentForSeller(s, org, i))) add("documents the forwarder sends for the seller", s.checklist.filter((i) => sentForSeller(s, org, i)).map((i) => forwarderSendsLine(st, s, i)));
    if (onImporterSide(s, org)) add("card for the originals on paper", originalsCardWords(st, s, org));
    // (the draft bill to check rides on its block of the party's page: file-page.ts draftBlock)
  }
  // the file on the reader's desk: where the goods are, and the documents due on it, by who owes them (overview.tsx
  // Arriving, DueSoon; desk-card.ts). A shipping line or agent sees only its own deadlines.
  if (o && o.kind !== "bank" && o.kind !== "agency" && fileParties(s).includes(org) && openFor(st, s, org)) add("the file on the desk", [whereNow(s, now), dueOn(st, s, org, a, now, o.kind === "carrier")]);
  // the documents sent to a party on its own page, by who sent them (party-screen.tsx ReleasedToYou; link-card.ts)
  // (the documents sent to a party ride on their blocks of its page: file-page.ts releasedBlocks)
  // the brokerage's requests: the shipments and appointments waiting for its answer, each shipment in brief
  // (broker/requests/page.tsx; requests-card.ts)
  if (brokerAwaited(s) === org) {
    const r = requestsCard(st, org);
    add("the broker's requests", r);
    for (const x of [...r.shipments, ...r.appointments.flatMap((m) => m.files)]) add("a shipment asked of the broker, in brief", briefCard(st, x.data.x, now));
  }
  // what this party asked of another company: in, or still asked (party-screen.tsx CameIn, RequestedByYou)
  for (const i of s.checklist.filter((x) => rowAskedBy(x, org) && (docIn(x) || isOpen(x)))) {
    add("documents requested by the party", requestedLine(st, i));
    if (rowDocId(i) && !askerOpened(i) && !sentBack(i) && rowDoc(st, i)) add("documents requested by the party", cameInWords(st, s, i));
  }
  // the importer's (and its broker's) view of the file (file-view.tsx): the customs card's switch, the overview, the
  // broker, closing the file (its cards, the originals sent back among them, in its page model: own-page.ts)
  if (onImporterSide(s, org)) {
    if (canShare(st, a, s) && !withinUnion(s)) add("the customs card", customsSwitchWords(st, s, org));
    add("the overview", overviewWords(st, s));
    if (org === s.importer && !s.broker) add("the overview", brokerLineWords(st, s, brokerAsked(st, s)));
    if (canAmend(st, s, a)) add("closing the file", closeWords(st, s, a));
    // the checklist (checklist.tsx): each row under its document's name, and what Sila waits for its sender to confirm
    const blDoc = rowDocId(billRow(s));
    const surrender = blDoc && holdsActiveEbl(st.docs[blDoc], org) ? blDoc : undefined;
    const list = checklistCard(st, s, org, now);
    // (and its "good to add" rows: each a rule, a record the gathering skips, its line what the row shows; an air file's
    // read "inspecting them at the port", 10 November)
    add("the checklist's good to add", list.data.extra.map((r) => ruleOptional(r, s)));
    add("the checklist", s.checklist.map((i) => checklistRowWords(st, s, i, a, { later: notYet(st, s, i, now), surrender: i.type === "DO" && i.owner === s.agent ? surrender : undefined })));
    add("the checklist", st.reviews.filter((r) => r.shipment === s.id && r.state === "open" && st.docs[r.doc]).map((r) => readToConfirmWords(st, r)));
  }
  // each document's requirement sheet, and the guide's steps (sheet.tsx, guide.tsx), to the importer's side
  if (onImporterSide(s, org)) {
    add("a document's sheet", s.checklist.map((i) => { const w = sheetWords(st, s, i, a, now); return [w.steps.map((x) => [x.text, x.when]), w.now]; }));
    add("the guide", [paymentStepWords(st, s, org, nowIso()), hasArrived(s) ? arrivedWords(st, s, org) : undefined, org === s.broker ? brokerWaitsWords(st, s) : undefined, dutyExemptWords(s)]);
    add("the guide", fileSteps(st, s, now).flatMap((step) => step.items.map((i) => guideItemLine(st, s, i, org, step, now))));
  }
  // the bill prepared in Sila, to its issuer (bl-screen.tsx)
  const draft = draftBill(s);
  if (draft && billIssuer(s) === org) add("the bill's issue screen", blIssueWords(st, { ...s, bl: draft }, org));
  // the cards for single acts: a surrender asked of this party, the credit's cancellation, the financing, the advance
  for (const doc of s.docs.map((id) => st.docs[id]).filter((d) => !!d && canAnswerSurrender(st, a, d))) add("answering the eBL's holder", surrenderAnswerWords(st, s, doc));
  // (the importer's own file; a party's page carries these in its model: file-page.ts partyFilePage)
  if (onImporterSide(s, org) && creditCancelOf(s) && !cancelOutcome(s) && org === s.importer) add("the credit's cancellation", creditCancelWords(st, s, org));
  if (financingOf(s) && org === importerSide(st, s)) add("the financing", financingWords(st, s, org));
  // (as advance-payment.tsx shows it: the importer its line on paying, the seller its payment's state)
  if (s.payment === "advance" && (org === s.importer || org === s.exporter)) { const aw = advanceWords(st, s); add("the payment in advance", org === s.importer ? [aw.paid] : advanceReceivedOf(s) ? [aw.confirmed] : [aw.title, aw.where]); }
  // (the broker's declaration sheet carries its card in its page model: declaration-page.ts)
  // an eBL's title, its steps and what its holder may do (paper.tsx EblTitle), and each document's details (DocModal)
  for (const doc of s.docs.map((id) => st.docs[id]).filter((d) => !!d && seesDoc(st, s, org, d.id))) {
    add("a document's details", docDetailsWords(st, doc));
    if (!isEbl(doc)) continue;
    add("the eBL's title", eblTitleWords(st, doc, s));
    // (its chain of title is the document's own record, printed with it: every holder by name, the reader too)
    add("the eBL's chain of title", eblOf(doc)!.steps.map((x, i) => eblStepWords(st, doc, x, i)));
    if (holdsActiveEbl(doc, org)) add("the eBL's title", eblHolderWords(st, doc, s, { agent: surrenderee(st, s, eblOf(doc)!) }));
  }
  // when a document not due yet can be sent, on the importer's checklist and the broker's sheet (item-words.ts)
  if (org === s.importer || org === s.broker) add("documents not due yet", s.checklist.filter((i) => notYet(st, s, i, now)).map((i) => [laterWords(i, s, st), laterWords(i, s, st, true)]));
  return out;
}
