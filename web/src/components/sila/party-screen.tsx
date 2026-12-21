"use client";
import { OwnChecks } from "@/components/sila/kyb";
import { SellerBankLine } from "@/components/sila/bank-space";
import { VerifyCompany } from "@/components/sila/verify-company";
import { AddDocument } from "@/components/sila/add-document";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { LIVE } from "@/lib/mode";
import { api } from "@/lib/live/api";
import { linkClaimSent, linkMustRegister, refetch } from "@/lib/live/state";
import { Loading, useLinkState } from "@/components/live";
import { Problem, problemText } from "@/components/live/auth";
import { useRouter } from "next/navigation";
import { chooseSeat, currentMe, signInUrl } from "@/lib/live/session";
import { ArrowLeft, BadgeCheck, Check, ChevronDown, CircleCheck, FilePen, FileUp, Inbox, Lock, Mail, Plus, Wrench } from "lucide-react";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { FromTo, ItemBadge, relArrival, StillNeeded, TermsLine, useNow, useSay, useTx, WithRefs } from "@/components/sila/bits";
import { releasedCard } from "@/lib/sila/link-card";
import { cameInWords, claimedWords, datesNowWords, draftCheckWords, forwarderSendsLine, packagesWeight, requestedLine, declineAskedWords, declinedWords, issuerWords, linkClosedWords, linkHeadWords, withdrawnWords, declinedLinkWords, takenBackWords, linkDoneWords } from "@/lib/sila/link-words";
import { sentForSeller, canOpenAsked, canWithdrawAsk, canAcceptOrder, canAddInvoice, canDeclineOrder, canReleaseByTelex, canReplace, declinableAs, mustRegister } from "@/lib/sila/policy";
import { MoreInvoices, RequestDocument, ShareAsked } from "./checklist";
import { Suggestions } from "./suggestions";
import { Thread } from "@/components/sila/messages";
import { SubmitModal } from "@/components/sila/submit";
import { btn, Card, CardHeader, cx, DayInput, Empty, field, label, Select } from "@/components/ui";
import { fmtDate, homeDay, homeDayOf } from "@/lib/format";
import { docOn, isBill, travelsBy } from "@/lib/sila/catalog";
import { useTariff } from "@/components/sila/tariff-codes";
import { NewCompanyFields, newCompany, newCompanyOk } from "@/components/sila/new-company";
import { isOpen, openedSinceAsked } from "@/lib/sila/engine";
import { HandOver } from "@/components/sila/hand-over";
import { FinancingCard } from "@/components/sila/financing";
import { type Sheet } from "@/lib/sila/guide";
import type { Me } from "@/lib/sila/me";
import type { Doc, Org, Shipment } from "@/lib/sila/types";
import { onDay } from "@/components/sila/sailing";
import { answerBl, answerOrder, answerOrderChange, askLine, claimAccount, declineRequest, nameForwarder, openAsked, openedLink, releaseByTelex, sendOriginals, setCarriage, updateDates, useSila, withdrawAsk } from "@/lib/sila/store";
import { BlPaper } from "@/components/sila/bill";
import { TitlePass } from "@/components/sila/title-pass";
import { SurrenderAnswer } from "@/components/sila/surrender";
import { ComingToBank, PresentToBank } from "@/components/sila/bank-present";
import { CreditTerms } from "@/components/sila/credit-request";
import { SUBMIT_UI } from "@/lib/sila/doc-ui";
import { accountLineCard, type AccountLineCard, carriageCard, type CarriageCard, eblAccountCard, type EblAccountCard, messagesCard, type MessagesCard, orderAnswerCard, type OrderAnswerCard, orderChangeCard, type OrderChangeCard } from "@/lib/sila/party-cards";
import { AdvancePayment } from "@/components/sila/advance-payment";
import { AmendmentAnswer, CollectionSteps, CollectionTerms, DeclineAmendment, DeclineCredit, GoodsAtBank, PresentedToYou } from "@/components/sila/bank-acts";
import { inSandbox } from "@/lib/sila/env";
import { DocModal } from "@/components/sila/paper";
import { bankKeeps, bankRole, bankSpace,  seesDoc, viewFor } from "@/lib/sila/view";
import { HOME, useSession } from "@/lib/auth";
import { useT } from "@/components/i18n-provider";
import { type Bi } from "@/lib/i18n";
import { blActionWords, PARTY_UI } from "@/lib/sila/party-words";
import { UI } from "@/lib/sila/ui-words";
import { DocHelp } from "@/components/sila/explain";
import { NextStep } from "@/components/sila/next-step";
import { ALSO_SENT_BY_YOU, ASKED_ADD, askedList, askedRowCard, cameIn, datesCard, handedBackShown, partyFilePage, eblHeldCard, originalsCard, REQUESTED_BY_YOU, requestedBy, sentOfOwn, stepsLead } from "@/lib/sila/file-page";
import { planBi, planFor } from "@/lib/sila/plan";
import { BlockHeader, wordsOf } from "./page-block";
import { WentAheadCard } from "./went-ahead";
import type { PageBlock } from "@/lib/sila/page";
import { CreditCancel } from "@/components/sila/credit-cancel";
import { CONTACT } from "@/lib/sila/home";
import { linesFor } from "@/lib/sila/parties";
import { consigneeBox } from "@/lib/sila/ebl-words";
import { versionWords } from "@/lib/sila/doc-words";
import { draftBill, eblHolderOf, eblStage, holdsActiveEbl, surrenderAsk } from "@/lib/sila/bills";
import { docIn, rowDoc, rowDocId } from "@/lib/sila/rows";
import { openedShipped, turnedDownOf } from "@/lib/sila/stage";
import { collectingAnswer } from "@/lib/sila/money";

/**
 * What a party is asked for on one file, and everything it does there: a supplier, a forwarder, a shipping agent or a
 * bank. On its request link (`app/request`) for a company not on Sila, which submits inside Sila from the one request it
 * was sent: the e-mail carried only the link, never a document (07 §5.4; CargoX's remote-signing pattern). In its own
 * account (`seat`) for a company that has one: the same screen, as the signed-in seat, and its old links lead there.
 */
export function PartyScreen({ token, seat, onDeclined }: { token: string; seat?: Me; onDeclined?: (w: { title: Bi; sub: Bi }) => void }) {
  const all = useSila();
  const router = useRouter();
  const session = useSession();
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const [key, setKey] = useState<string | null>(null);
  const [how, setHow] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // the party its step says to write to: its thread opens below
  const [talk, setTalk] = useState<{ org: string } | null>(null);
  // declined what it was asked: its link closes, and the page says what happens next
  const [declined, setDeclined] = useState<{ title: Bi; sub: Bi } | null>(null);
  const now = useNow();
  const link = useLinkState(seat ? null : token);
  const req0 = all.requests.find((r) => r.token === token);
  // what the party the link is for may see (docs/adr/0014): the same the server sends it
  const st = useMemo(() => (req0 ? viewFor(all, req0.to) : all), [all, req0]);
  const req = st.requests.find((r) => r.token === token);
  const s = req ? st.shipments.find((x) => x.id === req.shipment) : undefined;
  const org = req ? st.orgs[req.to] : undefined;
  const person = org ? Object.values(st.people).find((p) => p.org === org.id) : undefined;
  // someone signed in at another company (the importer or broker looking at what the party sees) only looks: the server
  // takes nothing they send from here, and the link isn't marked opened. In a sandbox they act through it as the party,
  // recorded as at the keys (one tester playing every party on one device; a Sila admin likewise)
  const elsewhere = !seat && !!session?.org && !!req && session.org !== req.to && session.ws !== "admin";
  const preview = elsewhere && !inSandbox();
  // (opened, or opened again since another document was asked on it: the asker's step read "it hasn't been opened yet"
  // of a supplier at work on the link, since only the first opening was sent; audit of 15 November)
  useEffect(() => { if (req && !openedSinceAsked(req) && session !== undefined && !elsewhere) openedLink(req.token); }, [req, session, elsewhere]);
  // a supplier, forwarder, shipping line, shipping agent or bank with an account works in it: its link signs in there and
  // opens the file in the account, at its seat at the company (the request's e-mails since its account went to its
  // people, with the file's address)
  const inAccount = LIVE && !seat && !!org?.member && (org.kind === "trading" || org.kind === "carrier" || org.kind === "bank");
  const mine = inAccount && session ? currentMe()?.seats.find((x) => x.org === org!.id) : undefined;
  useEffect(() => {
    if (!mine || !s) return;
    void (async () => {
      if (currentMe()?.seat !== mine.person) await chooseSeat(mine.person);
      router.replace(`/trade/shipment/?id=${encodeURIComponent(s.id)}`);
    })();
  }, [mine, s, router]);

  const frame = (body: React.ReactNode) => seat ? <div className="min-w-0">{body}</div> : (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[980px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <LangToggle wrap="ms-auto" className="rounded-lg text-muted hover:bg-surface-2" />
        </div>
      </header>
      <div className="mx-auto max-w-[980px] px-4 pb-28 pt-8 sm:px-8">{body}</div>
      {!preview && <Suggestions />}
    </main>
  );

  if (declined) return frame(<Card><Empty icon="inbox" title={say(declined.title)} sub={say(declined.sub)} /></Card>);
  if (LIVE && !link.ready && !link.failed) return <Loading />;
  if (mine) return <Loading />;
  // a suspended company acts on no file: said before any one file's state
  if (link.failed === "company_suspended") return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.suspended)} sub={say(PARTY_UI.fail.suspendedSub)} /></Card>);
  if (link.failed === "file_cancelled") return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.cancelled)} sub={say(link.why ?? PARTY_UI.fail.cancelledSub)} /></Card>);
  if (link.failed === "link_done") return frame(<Card><Empty icon="inbox" title={say(linkDoneWords().title)} sub={say(linkDoneWords().sub)} /></Card>);
  if (link.failed === "link_withdrawn") { const w = withdrawnWords(); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (link.failed === "link_declined") { const w = declinedLinkWords(); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (link.failed === "link_taken_back") { const w = takenBackWords(); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (link.failed === "link_closed") return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.closed)} sub={say(PARTY_UI.fail.closedSub)} /></Card>);
  // declined from here just now: the file left this party's view at once, and the page says what it declined (from the
  // file's record, which outlives the screen's own state)
  const gone = !s && req0 ? all.shipments.find((x) => x.id === req0.shipment) : undefined;
  const down = (gone ? turnedDownOf(gone) : []).filter((d) => d.org === req0!.to).at(-1);
  if (gone && down) { const w = declinedWords(all, gone, down.as); return frame(<Card><Empty icon="inbox" title={say(w.title)} sub={say(w.sub)} /></Card>); }
  if (!req || !s || !org || !person) return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.invalid)} sub={say(PARTY_UI.fail.invalidSub)} /></Card>);
  if (org.suspended) return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.suspended)} sub={say(linkClosedWords(st, s, org).suspended)} /></Card>);
  // (titled as its step is)
  const closed = linkClosedWords(st, s, org);
  if (closed.cancelled) return frame(<Card><Empty icon="inbox" title={say(closed.cancelled.title)} sub={say(closed.cancelled.sub)} /></Card>);
  // not signed in: the company's account, where this file is
  if (inAccount && session === null) return frame(
    <Card><Empty icon="inbox" title={say(closed.signedOut.title)} sub={say(closed.signedOut.sub)}
      action={<a href={signInUrl({ to: `/request/?t=${encodeURIComponent(token)}`, lang })} className={btn.primary}>{say(UI.signIn)}</a>} /></Card>);
  // (on its link, the password e-mail sent and not used yet: the lead reads that as its step, plan.ts setPassword)
  const me: Me = seat ? { ...seat, st } : { ws: "trade", org, person, actor: { org: org.id, person: person.id }, admin: true, licensed: false, st, via: token, ...(LIVE && linkClaimSent() ? { claimSent: true } : {}) };
  // a bank: the importer's exchange space with it, open until it closes
  const bank = org.kind === "bank";
  const space = bank ? bankSpace(st, s, org.id) : undefined;
  // the collecting bank's page is its step list, the order the collection runs in
  const collecting = bank && s.payment === "cad" && s.bank === org.id;
  // (its lead step the collection's step in hand: the list leads the page with it, the step said once; file-page.ts)
  const plan = collecting ? planFor(s, me, now, { L, lang, tx }) : undefined;
  const stepsLed = !!plan && stepsLead(st, s, org.id, me.actor, plan.step);
  // the page's head, from the rules core (link-words.ts): a bank's page is named for the customer and what it runs for it
  const head = linkHeadWords(st, s, org, { from: req.from, space, now });
  // a bank the goods are consigned to still releases them after its space closed, a bank holding the file's eBL still
  // passes it on, and the issuing bank's shipping guarantee stands until it comes back
  if (bank && !space && !bankKeeps(st, s, org.id)) return frame(<Card><Empty icon="inbox" title={say(PARTY_UI.fail.spaceClosed)} sub={say(closed.spaceClosed)} /></Card>);
  // everything this party owes on the file, what its list says and each document's line (file-page.ts askedList, what
  // the walks read)
  // (where the seller's documents for the bank come on the page: file-page.ts presentsFirst, in the page's block list)
  const { items, rowLine } = askedList(st, s, org.id, now);
  // the ship date moves until the goods are loaded: the forwarder's, and the supplier's where it books the carriage (C and
  // D terms); under E and F terms the buyer books it, itself or through its forwarder, and the supplier only hands the
  // goods over; the forwarder and the agent move the arrival (a file opened after the goods left, or once they are in,
  // has its ship date behind it)
  // (the dates it moves, by the page model: file-page.ts datesCard)
  const dates = datesCard(s, org.id, me.actor);
  // (each document row, what it says and the one thing the party may do on it: file-page.ts askedRowCard)

  // the file's eBL passes through this party: it registers before it issues, holds or passes the eBL (policy:
  // mustRegister, decided on the whole file, which this party's own view of it doesn't show); its documents it sends now
  // (a collecting bank registers for the eBL once it has taken the collection on: until then it may still decline it)
  const register = seat || (s.payment === "cad" && org.id === s.bank && collectingAnswer(s) !== "accepted") ? false : LIVE ? linkMustRegister() : mustRegister(all, s, org.id);
  // the supplier reads the order and answers it before anything it sends (its documents are asked once it accepts)
  const ordering = org.id === s.exporter && canAcceptOrder(s, me.actor);
  // a further supplier on the file sells its own goods: its own invoice's number and itself as the seller, never the
  // first supplier's
  const further = org.id !== s.exporter && (s.suppliers ?? []).includes(org.id);
  const ownInvoice = further ? s.checklist.find((i) => i.type === "INV" && i.owner === org.id && docIn(i)) : undefined;
  const sellerRef = further ? (ownInvoice ? rowDoc(st, ownInvoice)?.number : undefined) : s.refs.invoice;

  // the page's blocks, in its order, each said once, from the rules core (file-page.ts partyFilePage, what the walks read)
  const page = partyFilePage(st, s, org.id, me.actor, planBi(s, me, now), now, { register, from: req.from });
  // (a block the screen draws on top, outside its loop, keeps the anchor its model gives it)
  const anchorOf = (id: string) => page.find((b) => b.id === id)?.anchor;
  // (a change to its order to answer is read in the step's place too, as its page model has it: file-page.ts)
  const change = page.find((b) => b.id === "the order change" && b.shown);
  // (each block as its card draws it: the card takes its words from the block, its form and its buttons its own)
  const draw = (b: PageBlock): React.ReactNode => {
    switch (b.id) {
      case "the order to answer": return <OrderAnswer s={s} me={me} card={b.card} />;
      case "the order change": return <OrderChange s={s} me={me} card={b.card} />;
      // (the credit's cancellation the importer asked: the bank sends it and records it, the beneficiary answers)
      case "the credit's cancellation": return <CreditCancel s={s} me={me} card={b.card} />;
      case "the documents coming to the bank": return <ComingToBank s={s} me={me} block={b} />;
      case "the collection's steps": return <CollectionSteps s={s} me={me} token={seat ? undefined : token} />;
      case "the sets at the bank": return <PresentedToYou s={s} me={me} token={seat ? undefined : token} block={b} />;
      // (the goods consigned to the bank: released after the documents, never before them on the page)
      case "the goods consigned to it": return <GoodsAtBank s={s} me={me} block={b} />;
      case "the draft eBL to check": return <DraftCheck s={s} me={me} block={b} />;
      // (the shipper answered the draft: where it stands until the eBL is issued)
      case "the draft answered": return (
        <Card className="mt-6 px-5 py-4 text-[13.5px]">
          {b.title && <div className="font-semibold text-fg">{say(b.title)}</div>}
          {b.line && <p className="mt-0.5 text-muted">{say(b.line)}</p>}
        </Card>
      );
      // (the line or forwarder it named: issues the eBL in Sila, or sends a paper bill or sea waybill as it issued it; an
      // eBL passes to the bank the seller presents through, named ahead so Sila can verify it before then)
      case "the bill the line issues": return (
        <Card className="mt-6 px-5 py-4 text-[13.5px]">
          {b.title && <div className="font-semibold text-fg">{say(b.title)}</div>}
          {b.line && <p className="mt-0.5 text-muted">{say(b.line)}</p>}
          {s.billKind === "ebl" && <div className="mt-2"><SellerBankLine s={s} me={me} /></div>}
        </Card>
      );
      case "the eBL": return <EblHeld s={s} me={me} block={b} />;
      // (Sila couldn't verify the company: what to correct comes before anything else)
      case "its verification refused": return <VerifyCompany me={me} className="mt-6" onLink card={b.card} />;
      case "the amendment to answer": return <AmendmentAnswer s={s} me={me} block={b} />;
      // (paid in advance: the buyer says it has paid, the seller confirms the money reached it and ships)
      case "the advance payment": return <AdvancePayment s={s} me={me} card={b.card} />;
      case "the documents for the bank": return <PresentToBank s={s} me={me} token={seat ? undefined : token} className="mt-6" block={b} />;
      // (the importer's bank: the financing it was asked for)
      case "the financing": return <FinancingCard s={s} me={me} className="mt-6" card={b.card} />;
      // (another company may send this party's documents for it)
      case "who sends its documents": return <HandOver s={s} me={me} className="mt-6" back={handedBackShown(s, org.id)} block={b} />;
      // (how the goods travel, for the seller contracting the carriage or the forwarder issuing the transport document)
      case "how the goods travel": return <CarriageLine s={s} me={me} card={b.card} />;
      case "what it is asked for": return (
      <Card className="mt-6">
        <BlockHeader title={b.title} sub={b.line} action={bank ? undefined : <button onClick={() => setAdding(true)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Plus className="size-4" />{L(ASKED_ADD)}</button>} />
        <ul className="divide-y divide-line">
          {items.map((it) => askedRowCard(st, s, org.id, me.actor, it, now, rowLine)).map((r) => (
            <li key={r.data.key} id={`item-${r.data.key}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex items-center gap-1 text-[14px] font-semibold">{L(r.name)}<DocHelp type={r.data.type} s={s} /></div>
                {/* sent: when; still to send: when it's due, once the dates that set it are known */}
                <div className="mt-0.5 text-[12px] text-muted">{L(r.line ?? { en: "" })}</div>
                {/* what the document must show and how to get it, on demand */}
                {r.needs && (
                  <>
                    <button onClick={() => setHow(how === r.data.key ? null : r.data.key)} aria-expanded={how === r.data.key} className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text">
                      {L(r.needs.label)}<ChevronDown className={cx("size-3.5 transition", how === r.data.key && "rotate-180")} />
                    </button>
                    {how === r.data.key && <>
                      {r.needs.note && <p className="mt-1.5 text-[12.5px] text-muted">{L(r.needs.note)}</p>}
                      {r.needs.preference && <p className="mt-1 text-[12.5px] font-medium text-sea-600">{L(r.needs.preference)}</p>}
                      {r.needs.sheet && <HowTo sheet={r.needs.sheet} />}
                    </>}
                  </>
                )}
                {isBill(r.data.type) && r.data.open && s.billKind === "ebl" && <div className="mt-2"><SellerBankLine s={s} me={me} /></div>}
                {r.whoSends && <WhoSends s={s} me={me} line={r.whoSends.line} forwarder={r.whoSends.forwarder} />}
                {r.amend && <div className="mt-2 flex items-start gap-2 rounded-lg bg-mark-soft px-3 py-2 text-[12.5px] text-mark"><Wrench className="mt-px size-3.5 shrink-0" /><span>{L(r.amend)}</span></div>}
                {/* a warning on its own document: said to it, the one that corrects a mistake (doc-words.ts ownWarnings) */}
                {r.warnings.map((w) => <div key={w.en} className="mt-2 flex items-start gap-2 rounded-lg bg-mark-soft px-3 py-2 text-[12.5px] text-mark"><Wrench className="mt-px size-3.5 shrink-0" /><span>{L(w)}</span></div>)}
                {r.reason && <div className={cx("mt-2 flex items-start gap-2 rounded-lg px-3 py-2 text-[12.5px]", r.reason.customs ? "bg-mark-soft text-mark" : "bg-bad-soft text-bad")}><Wrench className="mt-px size-3.5 shrink-0" /><span>{r.reason.by && <span className="font-medium">{say(r.reason.by)}</span>}{L(r.reason.text)}</span></div>}
                {r.also && <div className="mt-2 flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-[12.5px] text-bad"><Wrench className="mt-px size-3.5 shrink-0" /><span>{L(r.also)}</span></div>}
              </div>
              {/* an amended or replacement copy asked for: its own row carries the status */}
              {r.status
                ? <span className="text-[12px] text-muted">{L(r.status)}</span>
                : r.data.open && <ItemBadge it={items.find((x) => x.key === r.data.key)!} quiet />}
              {/* the one thing it may do on the row, or why it may not (file-page.ts askedRowCard) */}
              {r.act?.kind === "bill" ? <BlAction s={s} href={seat ? `/trade/bl/?id=${encodeURIComponent(s.id)}` : `/request/bl/?t=${token}`} />
                : r.act?.kind === "refused" || r.act?.kind === "handed" ? <span className="text-[12.5px] text-muted">{L(r.act.line)}</span>
                : r.act?.kind === "send" ? <span className="flex flex-wrap items-center justify-end gap-2">
                  {r.act.usually && <span className="text-[12.5px] text-muted">{L(r.act.usually)}</span>}
                  {r.act.declineCredit && <DeclineCredit s={s} me={me} />}
                  <button onClick={() => setKey(r.data.key)} className={cx(r.act.primary ? btn.primary : btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{L(r.act.label)}</button>
                </span>
                : r.act?.kind === "amend" ? <span className="flex flex-wrap items-center justify-end gap-2"><DeclineAmendment s={s} me={me} itemKey={r.data.key} /><button onClick={() => setKey(r.data.key)} className={cx(r.act.primary ? btn.primary : btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{L(r.act.label)}</button></span>
                : r.act?.kind === "corrected" ? <span className="flex items-center gap-2"><CircleCheck className="size-5 text-ok" /><button onClick={() => setKey(r.data.key)} className={cx(btn.ghost, "px-2.5 py-1 text-[12.5px]")}><FileUp className="size-4" />{L(r.act.label)}</button></span>
                : r.act?.kind === "done" && <CircleCheck className="size-5 text-ok" />}
            </li>
          ))}
          {/* what the supplier handed to its forwarder: who sends it now (once in, it is under the forwarder's name below) */}
          {s.checklist.filter((i) => sentForSeller(s, org.id, i) && (isOpen(i) || !docIn(i) || !seesDoc(st, s, org.id, rowDocId(i)!))).map((it) => {
            return (
              <li key={it.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <div className="text-[14px] font-semibold">{L(it.label)}</div>
                  <div className="mt-0.5 text-[12px] text-muted">{say(forwarderSendsLine(st, s, it))}</div>
                </div>
                {!isOpen(it) && <CircleCheck className="size-5 text-ok" />}
              </li>
            );
          })}
        </ul>
        {!bank && canAddInvoice(st, me.actor, s) && <MoreInvoices s={s} me={me} />}
      </Card>
      );
      // (the credit asked for, as the file states it, until it is in)
      case "the credit asked for": return <CreditTerms s={s} me={me} block={b} />;
      // (the dates it books, below what it is asked for: the upload comes first)
      case "the dates it moves": return dates && <Card id={anchorOf("the dates it moves")} className="mt-6 scroll-mt-20 px-5 py-4"><DatesUpdate key={`${s.etd}|${s.eta}`} s={s} me={me} dates={dates} block={b} /></Card>;
      // (a forwarder, line or agent that can't take on what it is asked for says so, with its reason)
      case "what it declines": return <DeclineAsked s={s} me={me} card={b.card} onDone={(w) => { setDeclined(w); onDeclined?.(w); }} />;
      case "the originals it sends": return <OriginalsCard s={s} me={me} block={b} />;
      case "the collection instruction": return <CollectionTerms s={s} me={me} card={b.card} />;
      case "what it asked for": return <RequestedByYou s={s} me={me} block={b} />;
      case "what it sent of its own": return <SentByYou s={s} me={me} block={b} />;
      // (the company's setup, after what is asked of it on this file: the account an eBL passing through it needs, then
      // verification, once given, with the account it may work from instead)
      case "its account for the eBL": return <AccountCard s={s} org={org} token={token} card={b.card} />;
      case "its verification": return <VerifyCompany me={me} className="mt-6" onLink card={b.card} footer={!org.member && !register && org.kyb?.given ? <AccountLine org={org} token={token} /> : undefined} />;
      case "the documents sent to it": return <ReleasedToYou s={s} me={me} block={b} />;
      case "steps taken with something open": return <WentAheadCard block={b} />;
      case "its messages": return <PartyMessages s={s} me={me} asker={req.from} talk={talk} card={b.card} />;
      // (in the account the company changes its own details; on a link it signs in to do it; its verified accounts)
      case "its own checks": return <OwnChecks me={me} onLink={!seat} s={s} card={b.card} />;
      // (any party may work from an account instead of a link for each file)
      case "its account line": return <Card className="mt-6 px-5 py-4"><AccountLine org={org} token={token} card={b.card} /></Card>;
      default: return null;
    }
  };

  return frame(
    <fieldset disabled={LIVE && preview} className="m-0 min-w-0 border-0 p-0">
      <div className="rise">
        {elsewhere && (session?.ws === "trade" || session?.ws === "broker") && (
          <Link href={`${HOME[session.ws!]}${session.ws === "trade" ? "shipment" : "file"}/?id=${s.id}`} className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface-solid px-3 py-2 text-[13px] text-muted hover:text-fg">
            <ArrowLeft className="size-4" />{say(preview ? head.preview : head.acting)}
          </Link>
        )}
        {!seat && <div className="mb-1 flex items-center gap-1.5 text-[13px] text-muted"><Lock className="size-3.5" />{say(head.secure)}</div>}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <h1 className="title text-[24px] text-fg sm:text-[28px]">{say(head.title)}</h1>
          {!preview && !ordering && <RequestDocument s={s} me={me} />}
        </div>
        {/* where it stands for this party and the one thing to do now: the step Sila holds for it, as on every screen;
            for the supplier with the order unanswered, the order itself, read before anything is sent */}
        {ordering ? <div id={anchorOf("the order to answer")} className="scroll-mt-20"><OrderAnswer s={s} me={me} /></div>
          : change ? <div id={anchorOf("the order change")} className="mt-4 scroll-mt-20"><OrderChange s={s} me={me} card={change.card} /></div> : stepsLed ? <div id={anchorOf("the collection's steps")} className="scroll-mt-20"><CollectionSteps s={s} me={me} token={seat ? undefined : token} lead={plan} /></div> : (
          <div className="mt-4">
            <NextStep s={s} me={me} here={token} onSubmit={setKey} onRemind={() => undefined}
              onMessage={(o) => { setTalk({ org: o }); goTo("messages"); }} onOpen={(k) => { setHow(k); goTo(`item-${k}`); }}
              onDates={() => { const at = anchorOf("the dates it moves"); if (at) goTo(at); setTimeout(() => document.getElementById("d-ship")?.focus({ preventScroll: true }), 400); }} />
          </div>
        )}
        {/* what came in for what this party asked, until it opens it (the owner, 1 November: nothing on the screen said so) */}
        {!preview && page.some((b) => b.id === "what came in for it" && b.shown) && <CameIn s={s} me={me} />}
        {/* a bank's space outlives its part only until the day the importer gave it */}
        {bank && head.openUntil && !bankRole(s, org.id) && <p className="-mt-2 text-[13px] text-muted">{say(head.openUntil)}</p>}
      </div>

      <Card className="mt-6 px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <div className="ltr text-start font-mono text-[12px] text-faint">{s.id}{sellerRef ? ` · ${sellerRef}` : ""}</div>
            <div className="text-[15px] font-semibold">{L(s.goods)}</div>
            {/* (a further supplier: itself, where it is, as the sender; D249) */}
            <FromTo s={further ? { ...s, exporter: org.id, origin: { country: org.country } } : s} st={st} self={org.id} />
            {head.accepted && <div className="mt-1 text-[12.5px] text-muted">{say(head.accepted)}</div>}
            {head.named && <div className="mt-1 text-[12.5px] text-muted">{say(head.named)}</div>}
          </div>
          <div className="text-[12.5px] sm:text-end"><div className="font-medium">{say(head.when)}</div><div className="text-muted">{L(travelsBy(s))}{s.eta ? ` · ${relArrival(s, lang)}` : ""}</div></div>
        </div>
      </Card>

      {/* the page as its model lays it out, block by block in its order, each said once (file-page.ts partyFilePage) */}
      {page.filter((b) => b.shown && !TOP.has(b.id) && !(stepsLed && b.id === "the collection's steps") && !(ordering && b.id === "the order to answer") && b !== change).map((b) => b.anchor
        // (where a step's link takes the party: the block's anchor, as its model gives it; file-page.ts PARTY_ANCHORS)
        ? <div key={`${b.id}|${b.key ?? ""}`} id={b.anchor} className="scroll-mt-20">{draw(b)}</div>
        : <Fragment key={`${b.id}|${b.key ?? ""}`}>{draw(b)}</Fragment>)}
      <AddDocument s={s} me={me} open={adding} onClose={() => setAdding(false)} />
      <SubmitModal key={key ?? "none"} s={s} itemKey={key} me={me} via={org.member ? "member" : "link"} onClose={() => setKey(null)} />
    </fieldset>,
  );
}

/**
 * The forwarder, the shipping line or the agent at arrival turns down what it was asked for, while it has sent nothing:
 * whoever named it names another.
 */
function DeclineAsked({ s, me, onDone, card }: { s: Shipment; me: Me; onDone: (w: { title: Bi; sub: Bi }) => void; card?: unknown }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState("");
  const as = declinableAs(s, me.org.id);
  if (!as) return null;
  // what it says, from the rules core (link-words.ts): the party that names it names another
  const w = ((card as ReturnType<typeof declineAskedWords>) ?? declineAskedWords(me.st, s, me.org.id))!, title = say(w.title), body = say(w.body);
  return (
    <Card className="mt-6 px-5 py-4">
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-[13px] text-muted">{body}</p>
          <button onClick={() => setOpen(true)} className={cx(btn.secondary, "max-w-full px-3 py-1.5 text-start")}>{title}</button>
        </div>
      ) : (
        <div className="space-y-2">
          <label className={label} htmlFor="asked-why">{say(w.why)}</label>
          <textarea id="asked-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} maxLength={500} className={field} />
          <div className="flex flex-wrap gap-2">
            <button disabled={!why.trim()} onClick={async () => { const done = w.done; await declineRequest(me.actor, s.id, why.trim()); onDone(done); }} className={btn.danger}>{title}</button>
            <button onClick={() => { setOpen(false); setWhy(""); }} className={btn.ghost}>{say(UI.cancel)}</button>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * The order to answer, as its model says it (party-cards.ts orderAnswerCard): the buyer and its papers, the deal, the
 * goods and the supplier's documents. It accepts the order or declines it with the reason the importer reads.
 */
function OrderAnswer({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  useTariff();
  const [declining, setDeclining] = useState(false);
  const [why, setWhy] = useState("");
  // goods shipped before the order: the supplier can only decline it
  const shippedFirst = openedShipped(s);
  if (shippedFirst ? !canDeclineOrder(s, me.actor) : !canAcceptOrder(s, me.actor)) return null;
  const w = (card as OrderAnswerCard | undefined) ?? orderAnswerCard(me.st, s);
  return (
    <Card className="mt-4 border-sea-300 px-5 py-4">
      {shippedFirst
        ? <p className="text-[13px] text-muted">{say(w.shipped)}</p>
        : <>
          <h2 className="text-[15px] font-semibold">{say(w.title)}</h2>
          <p className="mt-1 text-[13px] text-muted">{say(w.read)}</p>
          <dl className="mt-3 divide-y divide-line text-[13px]">
            {w.rows.map((r) => <div key={r.label.en} className="grid gap-x-4 py-2 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{L(r.label)}</dt><dd className="text-fg"><span className={r.ltr ? "ltr" : undefined}>{L(r.value!)}</span>{r.note && <span className="text-muted">{L(r.note)}</span>}</dd></div>)}
            <div className="grid gap-x-4 py-2 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{L(w.goods.label)}</dt>
              <dd><ul className="space-y-1">{w.goods.lines.map((l, i) => <li key={`${l.code}-${i}`}><span className="ltr font-mono text-[12.5px] text-muted">{l.code}</span> <bdi className="text-fg">{L(l.name)}</bdi></li>)}</ul></dd></div>
            {w.docs && <div className="grid gap-x-4 py-2 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{L(w.docs.label)}</dt><dd className="text-fg">{L(w.docs.value)}</dd></div>}
          </dl>
        </>}
      {!declining ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {!shippedFirst && <button onClick={() => answerOrder(me.actor, s.id, true)} className={btn.primary}><Check className="size-4" />{L(w.acts.accept)}</button>}
          {canDeclineOrder(s, me.actor) && <button onClick={() => setDeclining(true)} className={btn.secondary}>{L(w.acts.decline)}</button>}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <label className={label} htmlFor="order-why">{say(w.why)}</label>
          <textarea id="order-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} maxLength={500} className={field} />
          <div className="flex flex-wrap gap-2">
            <button disabled={!why.trim()} onClick={() => answerOrder(me.actor, s.id, false, why.trim())} className={btn.danger}>{L(w.acts.confirm)}</button>
            <button onClick={() => { setDeclining(false); setWhy(""); }} className={btn.ghost}>{L(w.acts.cancel)}</button>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * A change to the order the supplier accepted, put to it by the importer's side (party-cards.ts orderChangeCard): each
 * term from what to what. It accepts the change or declines it with the reason the importer reads; the order stands as
 * accepted until it answers.
 */
function OrderChange({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  const [declining, setDeclining] = useState(false);
  const [why, setWhy] = useState("");
  const ow = (card as OrderChangeCard | undefined) ?? orderChangeCard(me.st, s, me.actor);
  if (!ow.lines.length) return null;
  return (
    <Card className="mt-4 border-sea-300 px-5 py-4">
      {/* (the step above it says the order stands until the supplier answers) */}
      <h2 className="text-[15px] font-semibold">{say(ow.title)}</h2>
      <ul className="mt-3 divide-y divide-line text-[13px]">{ow.lines.map((l) => <li key={l.en} className="py-2 text-fg">{L(l)}</li>)}</ul>
      {!declining ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => answerOrderChange(me.actor, s.id, true)} className={btn.primary}><Check className="size-4" />{L(ow.acts.accept)}</button>
          <button onClick={() => setDeclining(true)} className={btn.secondary}>{L(ow.acts.decline)}</button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <label className={label} htmlFor="change-why">{say(ow.why)}</label>
          <textarea id="change-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} maxLength={500} className={field} />
          <div className="flex flex-wrap gap-2">
            <button disabled={!why.trim()} onClick={() => answerOrderChange(me.actor, s.id, false, why.trim())} className={btn.danger}>{L(ow.acts.confirm)}</button>
            <button onClick={() => { setDeclining(false); setWhy(""); }} className={btn.ghost}>{L(ow.acts.cancel)}</button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Sila's own address, to write to. */
const ContactLink = () => <a href={`mailto:${CONTACT}`} className="ltr inline-block font-medium text-accent-text hover:text-navy-800">{CONTACT}</a>;

/** Asking for the account: Sila e-mails the company's contact the link that sets the password (routes/auth.ts, claim). */
function useClaim(org: Org, token: string) {
  const tx = useTx();
  // (the e-mail already sent from this link, its link still to be used: the page says so, reloaded or not)
  const [claimed, setClaimed] = useState(() => LIVE && !!linkClaimSent());
  const [problem, setProblem] = useState<string | null>(null);
  const [again, setAgain] = useState(false);
  const claim = async (name: string) => {
    if (!LIVE) { claimAccount(org.id, name); setClaimed(true); return; }
    setProblem(null);
    // (the page's lead then reads the password e-mail as the step: the state as the server has it, claim sent)
    try { await api("POST", "/api/auth/claim", { link: token, name }); setClaimed(true); void refetch(); }
    catch (e) { setProblem(problemText(e, tx)); }
  };
  /** the e-mail sent once more, on request only */
  const resend = async () => {
    setProblem(null);
    try { await api("POST", "/api/auth/claim", { link: token, again: true }); setAgain(true); }
    catch (e) { setProblem(problemText(e, tx)); }
  };
  return { claimed, problem, claim, resend, again };
}

/** Once claimed: where the account stands, and the e-mail sent once more only on request. */
function Claimed({ org, c }: { org: Org; c: ReturnType<typeof useClaim> }) {
  const say = useSay();
  return LIVE
    ? <div className="flex items-start gap-3"><Mail className="size-6 shrink-0 text-sea-500" /><div><div className="text-[14px] font-semibold">{say(PARTY_UI.account.checkEmail)}</div><p className="mt-1 text-[12.5px] text-muted"><WithRefs text={say(claimedWords(org))} /></p>
      {c.again ? <p role="status" className="mt-2 text-[12.5px] text-muted">{say(PARTY_UI.account.sentAgain)}</p>
        : <button onClick={() => c.resend()} className={cx(btn.secondary, "mt-2 px-3 py-1.5 text-[12.5px]")}>{say(PARTY_UI.account.sendAgain)}</button>}
      <div className="mt-2"><Problem text={c.problem} /></div></div></div>
    : <div className="flex items-start gap-3"><BadgeCheck className="size-6 shrink-0 text-sea-500" /><div><div className="text-[14px] font-semibold">{say(PARTY_UI.account.setUp)}</div></div></div>;
}

/**
 * Optional: the party works from an account instead of a link for each file (a supplier, a line, a bank holding eBLs
 * across many files). One line, opened on demand; for a supplier, offered once its verification is given.
 */
function AccountLine({ org, token, card }: { org: Org; token: string; card?: unknown }) {
  const say = useSay();
  // (the line as the page model has it: party-cards.ts accountLineCard)
  const w = (card as AccountLineCard | undefined) ?? accountLineCard(org)!;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const c = useClaim(org, token), { claimed, problem, claim } = c;
  // a bank's account is opened by Sila's team
  if (w.data.bank) return (
    <div className="text-[13px]"><span className="font-medium">{say(w.title)}</span>
      <span className="block text-[12.5px] text-muted">{say(w.line)}<ContactLink /></span></div>
  );
  if (claimed) return <Claimed org={org} c={c} />;
  return (
    <div className="text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0"><span className="font-medium">{say(w.title)}</span>
          <span className="block text-[12.5px] text-muted">{say(w.line)}</span></span>
        {!open && <button onClick={() => setOpen(true)} className={cx(btn.secondary, "shrink-0 px-3 py-1.5 text-[12.5px]")}>{say(PARTY_UI.account.create)}</button>}
      </div>
      {open && <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1"><label htmlFor="acc-name" className={label}>{say(UI.yourName)}</label><input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} className={field} /></div>
        <button disabled={!name.trim()} onClick={() => claim(name)} className={btn.primary}>{say(PARTY_UI.account.create)}</button>
        <TermsLine act="account" className="w-full" />
      </div>}
      {LIVE && <div className="mt-2"><Problem text={problem} /></div>}
    </div>
  );
}

/**
 * A party the file's eBL passes through registers its company first: the eBL passes only between companies on Sila.
 */
/** Registering before the eBL reaches this party: it is issued, held and passed only between companies on Sila. */
function AccountCard({ s, org, token, card }: { s: Shipment; org: Org; token: string; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  // (the card as the page model has it: party-cards.ts eblAccountCard)
  const w = (card as EblAccountCard | undefined) ?? eblAccountCard(s, org)!;
  const [name, setName] = useState("");
  const c = useClaim(org, token), { claimed, problem, claim } = c;
  // a bank's account is opened by Sila's team, once the bank gets in touch
  if (w.data.bank) return (
    <Card className="mt-6 border-sea-300 p-6">
      <h2 className="text-[15px] font-semibold">{say(w.title)}</h2>
      <p className="mt-1 text-[12.5px] text-muted">{say(w.line)}<ContactLink />{w.after && say(w.after)}</p>
    </Card>
  );
  return (
    <Card className="mt-6 border-sea-300 p-6">
      {claimed ? <Claimed org={org} c={c} /> : (
        <>
          <h2 className="text-[15px] font-semibold">{say(w.title)}</h2>
          <p className="mt-1 text-[12.5px] text-muted">{say(w.line)}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div><label className={label}>{say(UI.company)}</label><input readOnly aria-label={say(UI.company)} value={L(org.name)} className={cx(field, "bg-surface-2")} /></div>
            <div><label className={label}>{say(UI.email)}</label><input readOnly aria-label={say(UI.email)} value={org.email} className={cx(field, "ltr bg-surface-2")} /></div>
            <div><label className={label}>{say(UI.yourName)}</label><input value={name} onChange={(e) => setName(e.target.value)} aria-label={say(UI.yourName)} className={field} /></div>
          </div>
          {LIVE && <div className="mt-3"><Problem text={problem} /></div>}
          <button disabled={!name.trim()} onClick={() => claim(name)} className={cx(btn.primary, "mt-4")}>{say(PARTY_UI.account.register)}</button>
          <StillNeeded items={[!name.trim() && say(UI.needYourName)]} className="mt-2" />
          <TermsLine act="register" className="mt-2" />
        </>
      )}
    </Card>
  );
}

/**
 * A document this party asked another company for has come in: said at the top of its page, with the document to open,
 * until it opens it (openAsked). Its own work stays its step; this is what arrived for it meanwhile.
 */
function CameIn({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  const came = cameIn(me.st, s, me.actor);
  if (!came.length && !view) return null;
  return (
    <div className="mt-4 space-y-2">
      {came.map((i) => {
        const d = rowDoc(me.st, i)!, w = cameInWords(me.st, s, i);
        return (
          <div key={i.key} role="status" className="flex items-center gap-3 rounded-xl border border-sea-300 bg-surface-solid px-4 py-3">
            <Inbox className="size-4 shrink-0 text-sea-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium text-fg">{say(w.title)}</span>
              <span className="block text-[12px] text-muted">{say(w.received)}</span>
            </span>
            <button onClick={() => { setView(d.id); openAsked(me.actor, s.id, i.key); }} className={cx(btn.primary, "shrink-0 px-3 py-1.5")}>{say(UI.openIt)}</button>
          </div>
        );
      })}
      <DocModal docId={view} st={me.st} me={me} onClose={() => setView(null)} />
    </div>
  );
}

/**
 * The documents this party requested of others on the file, while they are still to come: each can be withdrawn. What
 * is sent for one shows with the documents others sent it (view.ts seesDoc).
 */
function RequestedByYou({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const { L } = useT();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  // (and once one is in, it can be shared with another company on the file: ShareAsked)
  const asks = requestedBy(s, me.org.id);
  if (!asks.length) return null;
  return (
    <Card className="mt-6">
      <BlockHeader title={wordsOf(block, { title: REQUESTED_BY_YOU }).title} count={asks.length} />
      <ul className="divide-y divide-line">
        {asks.map((i) => {
          const d = rowDoc(me.st, i);
          return (
            <li key={i.key} className="flex items-center gap-3 px-5 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{L(i.label)}</span>
                {/* once it is in, the receipt: from whom and when, and the document itself (the owner, 1 November) */}
                <span className="block truncate text-[12px] text-muted">{say(requestedLine(me.st, i))}</span>
              </span>
              {d ? <>
                <button onClick={() => { setView(d.id); if (canOpenAsked(me.st, s, me.actor, i.key)) openAsked(me.actor, s.id, i.key); }} className="shrink-0 text-[12.5px] font-medium text-accent-text">{say(UI.view)}</button>
                <ShareAsked s={s} me={me} it={i} />
              </> : canWithdrawAsk(i, me.actor) && <button onClick={() => withdrawAsk(me.actor, s.id, i.key)} className="shrink-0 text-[12.5px] font-medium text-accent-text">{say(UI.withdraw)}</button>}
            </li>
          );
        })}
      </ul>
      <DocModal docId={view} st={me.st} me={me} onClose={() => setView(null)} />
    </Card>
  );
}

/**
 * What this party added to the file beyond its checklist (an insurance certificate, a weight certificate), each at its
 * latest version: to look at, and to send a new version of (a corrected one goes to whoever had the earlier).
 */
function SentByYou({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const { L, lang } = useT();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  const [replacing, setReplacing] = useState<Doc | null>(null);
  const docs = sentOfOwn(me.st, s, me.org.id);
  if (!docs.length) return null;
  return (
    <Card className="mt-6">
      <BlockHeader title={wordsOf(block, { title: ALSO_SENT_BY_YOU }).title} count={docs.length} />
      <ul className="divide-y divide-line">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center">
            <button onClick={() => setView(d.id)} className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3 text-start hover:bg-surface-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{L(docOn(s, d.type))}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</span>
                <span className="block truncate text-[12px] text-muted"><span className="ltr font-mono">{d.number}</span> · {fmtDate(d.at, lang)}</span>
              </span>
              <span className="text-[12.5px] font-medium text-accent-text">{say(UI.view)}</span>
            </button>
            {canReplace(me.st, s, me.actor, d) && <button onClick={() => setReplacing(d)} className="shrink-0 pe-5 text-[12.5px] font-medium text-accent-text">{say(PARTY_UI.newVersion)}</button>}
          </li>
        ))}
      </ul>
      <DocModal docId={view} st={me.st} me={me} onClose={() => setView(null)} />
      {replacing && <AddDocument key={replacing.id} s={s} me={me} open replace={replacing} onClose={() => setReplacing(null)} />}
    </Card>
  );
}

/**
 * The documents on the file others sent this party (docs/adr/0014), one card per sender: whoever sent it here (the
 * release that carried it), else whoever uploaded it. A bank also sees, under the importer, what it asked the importer
 * for: what is still out first.
 */
function ReleasedToYou({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  // the documents sent to this party, by the company that sent them (link-card.ts): the same for every company
  // (a block carries its sender's documents, as the walks read them: file-page.ts releasedBlocks)
  const one = block?.card as NonNullable<ReturnType<typeof releasedCard>>["senders"][number] | undefined;
  const card = one ? { senders: [one] } : releasedCard(me.st, s, me.org.id);
  if (!card) return null;
  return (
    <>
      {card.senders.filter((g) => !block?.key || g.data.org === block.key).map((g) => (
        <Card key={g.data.org} className="mt-6">
          <BlockHeader title={block ? block.title : g.title} count={g.count || undefined} />
          <ul className="divide-y divide-line">
            {/* asked of the importer and not in yet */}
            {g.asked.map((x) => (
              <li key={x.data.item.key} className="px-5 py-3">
                <span className="block truncate text-[13px] font-medium">{say(x.name)}</span>
                <span className="block truncate text-[12px] text-muted">{say(x.line)}</span>
              </li>
            ))}
            {g.docs.map((x) => {
              const d = x.data.doc;
              return (
                <li key={d.id}>
                  <button onClick={() => setView(d.id)} className="flex w-full items-center gap-3 px-5 py-3 text-start hover:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{say(x.name)}{d.version > 1 && <span className="text-faint"> · {say(versionWords(d.version))}</span>}</span>
                      <span className="block truncate text-[12px] text-muted">{d.number && <><span className="ltr font-mono">{d.number}</span> · </>}{say(x.line)}</span>
                      {x.amendment && <span className="block text-[12px] text-muted">{say(x.amendment)}</span>}
                      {x.returned && <span className="block text-[12px] font-medium text-warn">{say(x.returned)}</span>}
                      {x.creditCopy && <span className="block text-[12px] text-muted">{say(x.creditCopy)}</span>}
                    </span>
                    <span className="text-[12.5px] font-medium text-accent-text">{say(UI.view)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
      <DocModal docId={view} st={me.st} me={me} onClose={() => setView(null)} />
    </>
  );
}

/**
 * Dates the party on the link knows best: the supplier the ship date, the agent the arrival, the forwarder both.
 * Every deadline on the file moves with them, and everyone on it is told.
 */
function DatesUpdate({ s, me, dates, block }: { s: Shipment; me: Me; dates: NonNullable<ReturnType<typeof datesCard>>; block?: PageBlock }) {
  const { ship, arrive } = dates;
  
  const [etd, setEtd] = useState(homeDayOf(s.etd));
  const [eta, setEta] = useState(homeDayOf(s.eta));
  const [saved, setSaved] = useState(false);
  const changed = etd !== homeDayOf(s.etd) || eta !== homeDayOf(s.eta);
  // the dates the file has, as they stand (none said while none is known): a day passed reads as done, as the header says it
  const today = homeDay(useNow()), say = useSay();
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-60">
          {wordsOf(block, { title: dates.title }).title && <h2 className="text-[13.5px] font-semibold">{say(wordsOf(block, { title: dates.title }).title!)}</h2>}
          {saved && <p className="mt-0.5 text-[12.5px] text-muted">{say(datesNowWords(saved))}</p>}
        </div>
        {ship && <div className="w-44"><label className="mb-1 block text-[12px] text-muted" htmlFor="d-ship">{etd && etd <= today ? say(PARTY_UI.dates.shipped) : say(PARTY_UI.dates.ships)}</label><DayInput id="d-ship" value={etd} onChange={(e) => { setEtd(e.target.value); setSaved(false); }} className={field} aria-label={say(PARTY_UI.dates.newShip)} /></div>}
        {arrive && <div className="w-44"><label className="mb-1 block text-[12px] text-muted" htmlFor="d-arrive">{eta && eta <= today ? say(PARTY_UI.dates.arrived) : say(PARTY_UI.dates.arrives)}</label><DayInput id="d-arrive" min={etd} value={eta} onChange={(e) => { setEta(e.target.value); setSaved(false); }} className={field} aria-label={say(PARTY_UI.dates.newArrival)} /></div>}
        <button disabled={!changed || (!!eta && !!etd && eta < etd)} onClick={() => {
          // a later sailing pushes the arrival back by the same days unless the arrival was changed too
          const shift = s.etd && s.eta && etd && eta === homeDay(s.eta) ? Math.round((new Date(etd).getTime() - new Date(homeDay(s.etd)).getTime()) / 86_400_000) : 0;
          const newEtd = etd ? onDay(s.etd, etd) : undefined, newEta = shift ? new Date(new Date(s.eta!).getTime() + shift * 86_400_000).toISOString() : eta ? onDay(s.eta, eta) : undefined;
          updateDates(me.actor, s.id, newEtd, newEta); setSaved(true);
        }} className={btn.secondary}>{say(UI.update)}</button>
        {!!eta && !!etd && eta < etd && <p role="status" className="w-full text-[12.5px] text-warn">{say(SUBMIT_UI.theArrivalCanTBe)}</p>}
      </div>
    </div>
  );
}

/** The originals on paper (a paper bill's full set, the certificates an agency takes as originals): sent by courier
 * with its tracking number, or with the truck; through the banks, presenting them sends them. */
function OriginalsCard({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const tx = useTx(), say = useSay();
  const st = useSila();
  const [courier, setCourier] = useState("");
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  const [telex, setTelex] = useState(false);
  // (the card as the page model has it, said once under the step leading the page: file-page.ts originalsCard, page.ts
  // onePage)
  const card = (block?.card as ReturnType<typeof originalsCard> | undefined) ?? originalsCard(st, s, me.org.id, me.actor);
  if (!card) return null;
  const { w, sent } = card, owed = card.owed!;
  const said = wordsOf(block, { title: w.title, line: card.line });
  if (w.telex) return <Card className="mt-6 px-5 py-4">{said.title && <h2 className="text-[13.5px] font-semibold">{say(said.title)}</h2>}{said.line && <p className="mt-0.5 text-[12.5px] text-muted">{say(said.line)}</p>}</Card>;
  return (
    <Card className="mt-6 px-5 py-4">
      {/* (unsent, the step above asks for them: here, the originals themselves and how they go) */}
      {said.title && <h2 className="text-[13.5px] font-semibold">{say(said.title)}</h2>}
      {said.line && <p className="mt-0.5 text-[12.5px] text-muted">{say(said.line)}</p>}
      {!sent && <>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {owed.how === "courier" && <div className="w-48"><label htmlFor="orig-courier" className={label}>{say(PARTY_UI.originals.courier)}</label><input id="orig-courier" value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={80} className={field} /></div>}
          <div className="w-48"><label htmlFor="orig-ref" className={label}>{owed.how === "courier" ? say(PARTY_UI.originals.tracking) : say(PARTY_UI.originals.truck)}</label><input id="orig-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={field} /></div>
          <button disabled={owed.how === "courier" && !courier.trim()} onClick={() => { try { setErr(""); sendOriginals(me.actor, s.id, courier, ref); } catch (e) { setErr(problemText(e, tx)); } }} className={btn.secondary}>{say(PARTY_UI.originals.record)}</button>
        </div>
        {/* a paper bill no bank holds title through: surrendered at origin instead, the carrier releasing it by telex */}
        {owed.bills && canReleaseByTelex(st, s, me.actor) && (telex
          ? <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-line pt-3">
              <div className="w-48"><label htmlFor="telex-ref" className={label}>{say(w.releaseRef)}</label><input id="telex-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={field} /></div>
              <button onClick={() => { try { setErr(""); releaseByTelex(me.actor, s.id, ref); } catch (e) { setErr(problemText(e, tx)); } }} className={btn.secondary}>{say(PARTY_UI.originals.recordTelex)}</button>
            </div>
          : <p className="mt-3 text-[12.5px] text-muted">{say(w.surrender)} <button onClick={() => setTelex(true)} className="font-medium text-accent-text">{say(PARTY_UI.originals.telex)}</button></p>)}
        {err && <p className="mt-2 text-[12.5px] text-bad">{err}</p>}
      </>}
    </Card>
  );
}

/** Messages about this shipment with the buyer, its broker, and anyone else on the file who wrote. */
function PartyMessages({ s, me, asker, talk, card }: { s: Shipment; me: Me; asker?: string; talk?: { org: string } | null; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  const mine = me.st.messages.filter((m) => m.shipment === s.id && (m.to === me.org.id || m.from === me.org.id));
  // first whoever asked it here, then whom it may write to (the card as the page model has it: party-cards.ts messagesCard)
  const c = (card as MessagesCard | undefined) ?? messagesCard(me.st, s, me.org.id, asker);
  const { parties, first } = c.data;
  const latest = [...mine].reverse().find((m) => m.to === me.org.id && !m.read)?.from;
  const [with_, setWith] = useState(latest ?? first);
  // the party its step said to write to (taken when the step asks, not on every render)
  const [asked, setAsked] = useState(talk);
  if (talk !== asked) { setAsked(talk); if (talk && parties.includes(talk.org)) setWith(talk.org); }
  const unread = (org: string) => mine.filter((m) => m.from === org && m.to === me.org.id && !m.read).length;
  return (
    <Card id="messages" className="mt-6">
      <CardHeader title={say(c.title)} />
      {parties.length > 1 && (
        <div className="scroll-row flex gap-1.5 overflow-x-auto border-b border-line px-4 py-2.5">
          {parties.map((id) => (
            <button key={id} onClick={() => setWith(id)} aria-pressed={id === with_} className={cx("shrink-0 rounded-lg px-3 py-1.5 text-[13px]", id === with_ ? "bg-ice-100 font-semibold text-fg" : "text-muted hover:bg-surface-2")}>
              {L(me.st.orgs[id].short)}{unread(id) > 0 && <span className="ms-1.5 rounded-full bg-accent px-1.5 text-[12px] font-semibold text-accent-fg">{unread(id)}</span>}
            </button>
          ))}
        </div>
      )}
      <Thread me={me} other={with_} shipment={s.id} className="h-[420px]" />
    </Card>
  );
}

// (the blocks the page shows above the file's own card: the step leading it, the list leading it, what came in)
const TOP = new Set(["the step leading the page", "what came in for it"]);

/** A card further down the page, brought into view once it has rendered. */
const goTo = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));

/** The issuer's way into the eBL, and where it stands: started, with the shipper, approved, or being amended. */
function BlAction({ s, href }: { s: Shipment; href: string }) {
  const { L } = useT();
  const w = blActionWords(s);
  if (w.checking) return <span className="text-[12.5px] text-muted">{L(w.checking)}</span>;
  return <Link href={href} className={cx(btn.primary, "px-3 py-1.5")}><FilePen className="size-4" />{L(w.label)}</Link>;
}

/** The shipper checks the draft eBL: approve it, or ask for a change. */
function DraftCheck({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  
  const [change, setChange] = useState(false);
  const [note, setNote] = useState("");
  const w = ((block?.card as ReturnType<typeof draftCheckWords>) ?? draftCheckWords(me.st, s, me.org.id))!, say = useSay();
  return (
    <Card className="mt-6 border-sea-300">
      {/* (its title, line and differences as its page's model has them, said once: page.ts onePage) */}
      {(() => { const x = wordsOf(block, { title: w.title, line: w.sub, text: w.differs.length ? w.differs : undefined }); return <>
        <BlockHeader title={x.title} sub={x.line} />
        {!!x.text?.length && <ul className="space-y-1 border-b border-line bg-warn-soft px-5 py-3 text-[12.5px] text-warn">{x.text.map((t) => <li key={t.en}>{say(t)}</li>)}</ul>}</>; })()}
      <div className="px-5 py-4"><BlPaper f={draftBill(s)!} st={me.st} /></div>
      <div className="space-y-2 border-t border-line px-5 py-4">
        {change ? <>
          <label className={label} htmlFor="bl-change">{say(PARTY_UI.draft.whatChange)}</label>
          <textarea id="bl-change" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
          <div className="flex flex-wrap gap-2"><button disabled={!note.trim()} onClick={() => answerBl(me.actor, s.id, false, note)} className={btn.primary}>{say(PARTY_UI.draft.send)}</button><button onClick={() => setChange(false)} className={btn.ghost}>{say(UI.cancel)}</button></div>
        </> : <div className="flex flex-wrap gap-2">
          <button onClick={() => answerBl(me.actor, s.id, true)} className={btn.primary}><CircleCheck className="size-4" />{say(PARTY_UI.draft.approve)}</button>
          <button onClick={() => setChange(true)} className={btn.secondary}>{say(PARTY_UI.draft.ask)}</button>
        </div>}
      </div>
    </Card>
  );
}

/**
 * How the goods travel, stated by the seller contracting the carriage or the forwarder issuing the transport document,
 * while that document is still to come: by sea on a paper bill, in containers or in bulk on a chartered vessel; by road,
 * under the truck's consignment note or one multimodal bill from origin.
 */
function CarriageLine({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const tx = useTx(), say = useSay();
  const [err, setErr] = useState("");
  // (the card as the page model has it: party-cards.ts carriageCard)
  const c = (card as CarriageCard | undefined) ?? carriageCard(me.st, s);
  if (!c) return null;
  const set = (x: { bulk?: boolean; multimodal?: boolean }) => { try { setErr(""); setCarriage(me.actor, s.id, x); } catch (e) { setErr(problemText(e, tx)); } };
  return (
    <div id="carriage" className="mt-6 rounded-lg bg-ice-50 px-4 py-3 text-[12.5px]">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-muted">{say(c.now)}</span>
        <button onClick={() => set(c.data.next)} className="font-medium text-accent-text">{say(c.ask)}</button>
      </div>
      {c.then && <p className="mt-1 text-faint">{say(c.then)}</p>}
      {err && <p className="mt-1 text-bad">{err}</p>}
    </div>
  );
}

/**
 * Who sends the transport document, one question: the shipping line (by sea, from its own link), the supplier's
 * forwarder, or the supplier itself with the row's Upload. Each moves the document to the party named.
 */
export function WhoSends({ s, me, line, forwarder }: { s: Shipment; me: Pick<Me, "st" | "actor">; line: boolean; forwarder: boolean }) {
  const { L } = useT();
  const say = useSay();
  // (the lines that carry this way; none chosen until the supplier picks one)
  const lines = linesFor(me.st, s), issuer = issuerWords(s);
  const [who, setWho] = useState<"line" | "forwarder" | null>(null);
  const [lineId, setLineId] = useState("");
  // (a company not on Sila yet, its country stated with its name: new-company.tsx)
  const [fresh, setFresh] = useState(newCompany());
  const named = who === "forwarder" || lineId === "__new";
  const ok = (who !== "line" || !!lineId) && (!named || newCompanyOk(fresh));
  const party = { name: fresh.name.trim(), email: fresh.email.trim(), country: fresh.country };
  const send = () => who === "line" ? askLine(me.actor, s.id, lineId === "__new" ? party : lineId) : nameForwarder(me.actor, s.id, party);
  const pick = (k: "line" | "forwarder", label: string) => (
    <button onClick={() => setWho(who === k ? null : k)} aria-pressed={who === k} className={cx("rounded-md px-2 py-0.5 font-medium", who === k ? "bg-white text-fg ring-1 ring-line" : "text-accent-text")}>{label}</button>
  );
  return (
    <div id="line" className="mt-2 rounded-lg bg-ice-50 px-3 py-2.5 text-[12.5px]">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="text-muted">{say(PARTY_UI.whoSends.who)}</span>
        {line && pick("line", L(issuer.who))}
        {forwarder && pick("forwarder", say(PARTY_UI.whoSends.forwarder))}
        {s.billKind !== "ebl" && <span className="text-faint">{say(PARTY_UI.whoSends.yourselves)}</span>}
      </div>
      {who && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {who === "line" && (
            <Select aria-label={L(issuer.list)} value={lineId} onChange={(e) => setLineId(e.target.value)} className={cx(field, "sm:col-span-2")}>
              <option value="" disabled>{say(UI.choose)}</option>
              {lines.map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}
              <option value="__new">{L(issuer.other)}</option>
            </Select>
          )}
          {named && <NewCompanyFields id={`who-${who}`} value={fresh} onChange={setFresh} nameLabel={who === "line" ? L(issuer.name) : say(PARTY_UI.whoSends.fwdName)} className="sm:col-span-2" />}
          <button disabled={!ok} onClick={send} className={cx(btn.primary, "sm:col-span-2")}>{L(issuer.ask(who, s.billKind === "ebl"))}</button>
        </div>
      )}
    </div>
  );
}

/**
 * The eBL on a link: the supplier passes title on, to the buyer once paid or to the bank on a file paid through the
 * banks; a bank on the file passes it on or returns it under its own reference, and sees where it is meanwhile.
 */
function EblHeld({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const { L } = useT();
  const say = useSay();
  // the eBL itself, as issued: what its holder holds, with the holder's own acts on it (an amendment asked of its issuer)
  const [viewing, setViewing] = useState(false);
  // who holds it now and what this party does with it, from the rules core (file-page.ts eblHeldCard, what the walks read)
  const card = (block?.card as ReturnType<typeof eblHeldCard> | undefined) ?? eblHeldCard(me.st, s, me.org.id, me.actor);
  if (!card) return null;
  const { doc, words: w } = card, org = me.org.id;
  const name = (id: string) => L(me.st.orgs[id]?.short ?? { en: "" });
  const held = holdsActiveEbl(doc, org);
  // the holder asked this agent or line to take it back: for delivery, or for paper originals in its place
  const ask = surrenderAsk(doc);
  const askedMe = ask?.to === org;
  return (
    <Card className={cx("mt-6", (held || askedMe) && "border-sea-300")}>
      <BlockHeader title={wordsOf(block, { title: w.title, line: w.sub }).title} sub={wordsOf(block, { title: w.title, line: w.sub }).line}
        action={<button onClick={() => setViewing(true)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}>{say(PARTY_UI.ebl.view)}</button>} />
      {held && <div className="px-5 py-4"><TitlePass s={s} doc={doc} me={me} /></div>}
      {askedMe && <div className="px-5 py-4"><SurrenderAnswer s={s} me={me} doc={doc} bare /></div>}
      {/* surrendered to this agent: the bill's particulars it issues the delivery order against */}
      {((eblStage(doc) === "surrendered" && eblHolderOf(doc) === org) || (askedMe && ask!.why === "delivery")) && (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 border-t border-line px-5 py-4 text-[12.5px] sm:grid-cols-2">
          {([
            [say(PARTY_UI.ebl.number), doc.number, true],
            [say(PARTY_UI.ebl.vessel), [doc.vessel, doc.voyage].filter(Boolean).join(" · "), true],
            [say(PARTY_UI.ebl.containers), doc.container ?? "", true],
            [say(PARTY_UI.ebl.packages), say(packagesWeight(doc)), false],
            [say(PARTY_UI.ebl.consignee), L(consigneeBox(me.st, doc) ?? { en: "" }), false],
            [say(PARTY_UI.ebl.deliverTo), name(s.importer), false],
          ] as [string, string, boolean][]).filter(([, v]) => !!v).map(([k, v, mono]) => (
            <div key={k}><dt className="text-muted">{k}</dt><dd className={cx("font-medium", mono && "ltr font-mono")}>{v}</dd></div>
          ))}
        </dl>
      )}
      <DocModal docId={viewing ? doc.id : null} st={me.st} me={me} onClose={() => setViewing(false)} />
    </Card>
  );
}

/** For the sender: what the document must show, who issues or stamps it, where, and a tip. */
function HowTo({ sheet }: { sheet: Sheet }) {
  const { L } = useT();
  const say = useSay();
  return (
    <div className="mt-2 space-y-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
      {sheet.shows && <div><span className="font-medium text-fg">{say(PARTY_UI.sheet.mustShow)}</span><ul className="mt-1 space-y-0.5">{sheet.shows.map((x) => <li key={x.en} className="flex gap-2"><span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-faint" />{L(x)}</li>)}</ul></div>}
      <div><span className="font-medium text-fg">{say(PARTY_UI.sheet.whoIssues)}</span> · {L(sheet.who)}</div>
      {sheet.where && <div><span className="font-medium text-fg">{say(PARTY_UI.sheet.where)}</span> · {L(sheet.where)}</div>}
      {sheet.tip && <div>{L(sheet.tip)}</div>}
    </div>
  );
}
