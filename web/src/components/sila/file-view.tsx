"use client";
import { ownFilePage, type OwnTab } from "@/lib/sila/own-page";
import { TESTS_UI } from "@/lib/sila/customs-ui";
import { TestsCard } from "./tests-card";
import type { TestsList } from "@/lib/sila/conformity";
import { factsCard, type FactsCard } from "@/lib/sila/facts-card";
import { declarationCard, otherDocsCard, type CreditRequestCard, type DeclarationCardModel, type EndingCardModel, type OtherDocsCard, type QuestionsCard, type AdvanceCard } from "@/lib/sila/own-cards";
import { type LeadAct, planBi } from "@/lib/sila/plan";
import { wordsOf } from "./page-block";
import type { PageBlock } from "@/lib/sila/page";
import { agenciesOn } from "@/lib/sila/env";
import { agentFieldFor, SEA_BILL_FIELDS, BULK_CARGO, forwarderArrangesWords } from "@/lib/sila/mode-words";
import { openingWords } from "@/lib/sila/goods-words";
import { AgenciesCard } from "./agency";
import { EndingCard } from "./ending";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BellRing, CalendarClock, Eye, FileSignature, History, Mail, MessagesSquare, PencilLine, Plus, Share2, ShieldCheck, ShieldOff, XCircle } from "lucide-react";
import { fmtDate,  homeDay, homeDayOf, homeStart } from "@/lib/format";
import { billChoices, billRow, BILLS, countriesBy, DOC, docOn, GOODS, hasAgent, incotermOf, INCOTERMS, isBill, MODE, multimodalTo, paymentOf, PAYMENTS, postBy, POSTS, postTakes } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import { requestChat, requestMessage } from "@/lib/sila/request-message";
import { InvitationLink, InvitationShare, ShareLink } from "./share-link";
import { brokerageAt } from "@/lib/sila/actions";
import { assignFile, arrangeClearance, cancelShipment, chooseBroker, correctDetails, withdrawOrderChange, setCarriage, deleteShipment, inviteOrg, releaseDocuments, askImporter, requestItems, returnItem, returnOriginals, setDistribution, setShared, unreadFor, untouched, updateDates, signedAct, runSigned } from "@/lib/sila/store";
import { SignDrawer } from "../sign-drawer";
import { problemText } from "@/components/live/auth";
import { canAssignFile, fileTeam, handlerOf, paymentFixed, atCustoms, creditsToDraw, canReturnOriginals, canWithdrawOrderChange, canSetDistribution, canAmend as mayAmend, canReclassify, canChangeSupplier, canClose, canDate as mayDate, canReplace, canShare as mayShare, canNameLine, isLive, redirectTo } from "@/lib/sila/policy";
import { INCOTERM_RULES } from "@/lib/sila/incoterms";
import { throughBanks, MODES, type BlKind, type Doc, type DocType, type Mode, type Payment, type Shipment } from "@/lib/sila/types";
import { LedgerTimeline } from "../ledger";
import { OnChain } from "./on-chain";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, DayInput, field, label, Modal, Select, Switch, TabBar } from "../ui";
import { EmailLine } from "./change-email";
import { PartyModal } from "./party";
import { DocIcon, OrgLine, Parties, useNow, useSay, useTx } from "./bits";
import { WhoSends } from "./party-screen";
import { FileHeader } from "./file-header";
export { FileHeader };

/**
 * Who answers for the file at the viewer's company (the owner, c106): named under the file's head where the team has
 * more than one person; its administrator names another (policy.ts canAssignFile).
 */
function Handler({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const team = fileTeam(me.st, me.org.id);
  if (team.length < 2) return null;
  const h = handlerOf(me.st, s, me.org.id);
  const label = say(FILE_UI.handler);
  if (!canAssignFile(me.st, me.actor, s)) return h ? <div className="mt-2 text-[12.5px] text-muted">{label}: <span className="text-fg">{L(me.st.people[h].name)}</span></div> : null;
  return (
    <label className="mt-2 flex items-center gap-2 text-[12.5px] text-muted">{label}
      <Select value={h ?? ""} onChange={(e) => e.target.value && assignFile(me.actor, s.id, e.target.value)} className="rounded-md border border-line bg-surface px-2 py-1 text-[12.5px] text-fg">
        {team.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}
      </Select>
    </label>
  );
}
import { WentAheadCard } from "./went-ahead";
import { addDays, customsDeclined, customsQuestions, DAY, declarationOf, docOf, hasArrived, houseBillExpected, inParts, isOpen, partDocs, partnersOf, sharedWithCustoms, shipped, withinUnion } from "@/lib/sila/engine";
import { approvalsOf, lineOf, tariffLines, tariffReady, isTariffCode } from "@/lib/sila/tariff";
import { dotted, GoodsPicker, useTariff } from "./tariff-codes";
import { BankSetCard } from "./bank-set";
import { CreditRequest } from "./credit-request";
import { BankSpaceCard } from "./bank-space";
import { creditOf } from "@/lib/sila/bank";
import { Checklist, RequestDocument } from "./checklist";
import { Checks } from "./checks";
import { AddDocument } from "./add-document";
import { GoodsCard } from "./goods";
import { Guide } from "./guide";
import { NextStep } from "./next-step";
import { AdvancePayment } from "./advance-payment";
import { RequirementSheet } from "./sheet";
import { DocModal } from "./paper";
import { Questions } from "./questions";
import { SubmitModal } from "./submit";
import { PlacePicker, type PickedPlace } from "./place-picker";
import { AgentPicker, partyOk } from "./sailing";
import type { NewParty } from "@/lib/sila/actions";
import { NewCompanyFields, newCompany, newCompanyOk } from "@/components/sila/new-company";
import { commercialSet, CUSTOMS,  govShare,   seesGovSide } from "@/lib/sila/view";
import {  ReleaseModal } from "./release";
import { partiesCard } from "@/lib/sila/parties-card";
import { Explain, IncotermHelp, TermHelp } from "./explain";
import { TERM } from "@/lib/sila/terms";
import { HOME } from "@/lib/sila/home";
import { FinancingCard } from "./financing";
import { brokerChoices } from "@/lib/sila/broker-window";
import { amendWords, brokerModalWords, closeOf, closeWords, creditDrawWords, customsCardWords, customsSwitchWords, historyTitle, originalsBackWords, correctionAskWords } from "@/lib/sila/file-words";
import { FILE_UI } from "@/lib/sila/file-ui";
import { UI, APPOINTMENT } from "@/lib/sila/ui-words";
import { listIn } from "@/lib/i18n";
import { versionWords } from "@/lib/sila/doc-words";
import { billStage, telexRelease } from "@/lib/sila/bills";
import { docIn, questionOpen, rowDoc, rowDocId } from "@/lib/sila/rows";
import { brokerAwaited, clearanceOf, openedShipped, orderAnswer, turnedDownBy } from "@/lib/sila/stage";
import { cancelOutcome, creditCancelOf } from "@/lib/sila/money";

/** The file's identity: back link, number, goods, stage and route, then the stage tracker. Kept short so the tabs sit high. */
export function DocumentsCard({ s, me, onView, onSubmit, card }: { s: Shipment; me: Me; onView: (id: string) => void; onSubmit?: (key: string) => void; card?: OtherDocsCard }) {
  const { L, lang } = useT();
  const say = useSay();
  const [adding, setAdding] = useState(false);
  const [replacing, setReplacing] = useState<Doc | null>(null);
  // (the card as the page model has it: own-cards.ts otherDocsCard, the documents beyond the checklist and earlier
  // versions; a credit stays in force until the beneficiary accepts its amendment, UCP 600, Art. 10 (c))
  const c = card ?? otherDocsCard(me.st, s, me.org.id, me.ws);
  if (!c) return null;
  const canAdd = c.data.canAdd;
  return (
    <Card>
      <CardHeader title={say(c.title)} count={c.rows.length || undefined} sub={say(c.sub)}
        action={canAdd ? <button onClick={() => setAdding(true)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Plus className="size-4" />{say(FILE_UI.add)}</button> : undefined} />
      <AddDocument s={s} me={me} open={adding} onClose={() => setAdding(false)} onSubmit={onSubmit} />
      {replacing && <AddDocument key={replacing.id} s={s} me={me} open replace={replacing} onClose={() => setReplacing(null)} />}
      {c.empty && <p className="px-5 py-3.5 text-[12.5px] text-muted">{say(c.empty)}</p>}
      <ul className="divide-y divide-line">
        {c.rows.map((r) => { const d = me.st.docs[r.data.doc]; return (
          <li key={d.id} className="flex items-center">
            <button onClick={() => onView(d.id)} className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3 text-start hover:bg-surface-2">
              <DocIcon className="shrink-0 text-faint" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{L(r.name)}{d.number && <span className="ltr font-mono font-normal text-muted"> · {d.number}</span>}{r.data.versioned && <span className="font-normal text-faint"> · {L(versionWords(d.version))}</span>}{r.after && <span className="font-normal text-faint">{say(r.after)}</span>}</span>
                <span className="block truncate text-[12px] text-muted"><OrgLine org={me.st.orgs[d.submittedBy]} /> · {fmtDate(d.at, lang)}</span>
              </span>
              <Eye className="size-4 text-faint" />
            </button>
            {canReplace(me.st, s, me.actor, d) && <button onClick={() => setReplacing(d)} className="shrink-0 px-4 text-[12.5px] font-medium text-accent-text">{say(FILE_UI.newVersion)}</button>}
          </li>
        ); })}
      </ul>
    </Card>
  );
}

export function CustomsCard({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const canShare = mayShare(me.st, me.actor, s);
  // sharing is one step: the documents in now that the post and the agencies use go with it
  const share = canShare && !sharedWithCustoms(s) ? govShare(me.st, s, me.org.id) : undefined;
  const now = useNow(), say = useSay();
  const w = (card as ReturnType<typeof customsCardWords> | undefined) ?? customsCardWords(me.st, s, { canShare, share, now });
  return (
    <Card>
      {/* whoever has the switch reads where things stand on it; anyone else in the header and the card */}
      <CardHeader title={say(FILE_UI.customs)} sub={<>{w.status && <>{say(w.status)} · </>}{say(w.post)}</>} action={atCustoms(s) ? <ShieldCheck className="size-5 text-sea-500" /> : <ShieldOff className="size-5 text-faint" />} />
      {/* what is seen, and when: one line, with what it means under the "?" (the owner, c71) */}
      {(() => {
        const status = canShare ? undefined : atCustoms(s) ? (hasArrived(s) ? (agenciesOn() ? FILE_UI.customsAndTheAgenciesThat : FILE_UI.customsSeesThisFileWith)
          : agenciesOn() ? FILE_UI.customsAndTheAgenciesThat2 : FILE_UI.customsSeesThisFileBefore)
          : sharedWithCustoms(s) ? (commercialSet(s).many ? FILE_UI.thePostSeesItBefore : FILE_UI.thePostSeesItBefore2)
          : isLive(s) ? FILE_UI.theImporterDecidesWhetherThe : undefined;
        const why = [...w.agencyWhen, ...(w.alsoSeen ? [w.alsoSeen] : []), ...(w.theySee ? [w.theySee] : [])];
        const open = customsQuestions(s).filter((q) => questionOpen(q)).length;
        if (!status && !atCustoms(s) && !customsQuestions(s).length) return null;
        return (
          <div className="space-y-1.5 px-5 py-3.5 text-[12.5px] text-muted">
            {status && <p className="inline-flex items-center gap-1">{say(status)}{why.length > 0 && <Explain title={FILE_UI.customs} body={why} />}</p>}
            {atCustoms(s) && <div>{say(FILE_UI.viewedByCustoms)}: {say(w.viewed)}</div>}
            {customsQuestions(s).length > 0 && <div>{say(FILE_UI.questions)}: {open} {say(FILE_UI.open)} / {customsQuestions(s).length}</div>}
          </div>
        );
      })()}
      <CustomsSwitch s={s} me={me} />
    </Card>
  );
}

/**
 * The importer's switch for customs seeing the file before arrival: on from the opening unless it chose otherwise, and
 * off again in one place it can find, with what stopping means said before it does.
 */
export function CustomsSwitch({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay(), w = customsSwitchWords(me.st, s, me.org.id), pending = w.pending;
  const [asking, setAsking] = useState(false);
  if (!mayShare(me.st, me.actor, s) || withinUnion(s)) return null;
  const turnOn = () => {
    const share = govShare(me.st, s, me.org.id);
    if (!share.docs.length) { setShared(me.actor, s.id, true); return; }
    releaseDocuments(me.actor, s.id, share.to, share.docs);
    if (!share.to.includes(CUSTOMS)) setShared(me.actor, s.id, true);
  };
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-[12.5px]">
      <div className="inline-flex min-w-0 items-center gap-1 font-medium text-fg">{say(w.title)}<Explain title={w.title} body={[w.state]} /></div>
      <Switch checked={sharedWithCustoms(s) || pending} onChange={(on) => (on ? turnOn() : setAsking(true))} label={say(w.title)} />
      <Modal open={asking} onClose={() => setAsking(false)} title={say(FILE_UI.stopCustomsSeeingThisFile)}
        footer={<>
          <button onClick={() => setAsking(false)} className={btn.ghost}>{say(FILE_UI.keepItOn)}</button>
          <button onClick={() => { setShared(me.actor, s.id, false); setAsking(false); }} className={btn.danger}>{say(FILE_UI.stop)}</button>
        </>}>
        <p className="text-[13px] text-muted">{say(w.stop)}</p>
      </Modal>
    </div>
  );
}

export function DeclarationCard({ s, me, card }: { s: Shipment; me: Me; card?: DeclarationCardModel }) {
  const { L } = useT();
  const say = useSay();
  // (the card as the page model has it: own-cards.ts declarationCard)
  const c = card ?? declarationCard(me.st, s);
  return (
    <Card>
      <CardHeader title={L(c.title)} sub={<><span className="font-medium text-fg">{L(c.label)}</span> · {L(c.by)}</>} action={me.ws === "broker" ? <Link href={`/broker/declaration/?id=${s.id}`} className={cx(btn.secondary, "px-3 py-1.5")}><FileSignature className="size-4" />{say(FILE_UI.sheet)}</Link> : undefined} />
      <dl className="divide-y divide-line text-[12.5px]">
        {c.data.prepared && <div className="flex justify-between gap-3 px-5 py-2.5"><dt className="text-muted">{say(FILE_UI.prepared)}</dt><dd>{L(c.data.prepared)}</dd></div>}
        {c.data.approved && <div className="flex justify-between gap-3 px-5 py-2.5"><dt className="text-muted">{say(FILE_UI.approved)}</dt><dd>{L(c.data.approved)}</dd></div>}
        {c.note && <div className="px-5 py-3 text-muted">{L(c.note)}</div>}
      </dl>
    </Card>
  );
}

/**
 * Everyone on the file, in one list: each party's role and where it stands. A party asked for documents shows what it
 * still owes; one reached by a link, the e-mail the link went to (correctable), whether it opened it, the link itself and
 * a reminder. The parties documents are sent on to (customs, the agencies) show how many of theirs they have, and the
 * documents are sent on from here.
 */
export function PartiesCard({ s, me, card: model, lead }: { s: Shipment; me: Me; card?: unknown; lead?: LeadAct }) {
  const say = useSay();
  const now = useNow();
  const st = me.st;
  const [sending, setSending] = useState(false);
  // everyone on the file and where each stands, as the reader sees it (parties-card.ts), the same for every company
  // (as the file's page model carries it, own-page.ts; else worked out here)
  const card = (model as ReturnType<typeof partiesCard> | undefined) ?? partiesCard(st, s, me.org.id, me.actor, me.ws, now), { targets, ids } = card.data, waiting = card.waiting;
  const auto = !!s.autoRelease;
  if (!ids.length) return null;
  return (
    <Card>
      <CardHeader title={say(FILE_UI.parties)} count={waiting || undefined} sub={say(card.sub) || undefined}
        action={targets.length > 0 && <button onClick={() => setSending(true)} className={cx(waiting && (!lead || lead.kind === "send" || lead.kind === "release") ? btn.primary : btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Share2 className="size-4" />{say(FILE_UI.sendDocuments)}</button>} />
      <ul className="divide-y divide-line text-[12.5px]">
        {card.rows.map((row) => {
          const { org: o, request: r, keys } = row.data, org = st.orgs[o];
          return (
            <li key={o} className="space-y-1 px-5 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  {row.you ? <span className="font-medium">{say(FILE_UI.you)}</span> : row.label ? <span className="font-medium">{say(row.label)}</span> : <OrgLine org={org} className="font-medium" />}
                  {row.role.en && <span className="text-muted">{say(row.role)}</span>}
                </span>
                {row.status && <span className={cx("shrink-0", row.status.opened ? "text-ok" : "text-muted")}>{say(row.status.words)}</span>}
              </div>
              {row.email && <EmailLine org={org} me={me} s={s} />}
              {row.unsent && <div role="alert" className="font-medium text-bad">{say(row.unsent)}</div>}
              {row.unanswered && <div className="text-mark">{say(row.unanswered)}</div>}
              {row.owes && <div className="text-muted">{say(row.owes)}</div>}
              {row.link && (
                <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-faint">
                    {/* only what Sila itself sent: an e-mail from the importer's own mailbox, Sila can't see */}
                    <span>{say(row.link.emailed)}</span>
                    <Link href={`/request/?t=${r!.token}`} className="inline-flex items-center gap-1 font-medium text-accent-text">{say(row.link.seesWhat)}<ArrowUpRight className="size-3.5" /></Link>
                  </div>
                  {/* the same link, sent however the party already talks */}
                  {(() => {
                    const url = `${typeof location === "undefined" ? "" : location.origin}/request/?t=${r!.token}`;
                    const m = requestMessage(st, s, r!, url);
                    return <ShareLink url={url} chat={requestChat(st, s, r!, url)} title={m.subject} className="pt-1.5" />;
                  })()}
                </>
              )}
              {row.remind && <div className="text-faint">{say(row.remind)}</div>}
              {row.canRemind && <button onClick={() => requestItems(me.actor, s.id, o, keys)} className={cx(btn.secondary, "mt-1 px-2.5 py-1 text-[12.5px]")}><BellRing className="size-3.5" />{say(FILE_UI.sendAReminder)}</button>}
            </li>
          );
        })}
      </ul>
      {canSetDistribution(st, me.actor, s) && (
        <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-[12.5px]">
          <div className="min-w-0">
            <div className="font-medium text-fg">{say(FILE_UI.sendDocumentsAutomatically)}</div>
            <div className="text-muted">{auto
              ? say(FILE_UI.eachDocumentGoesToThe)
              : say(FILE_UI.documentsWaitForYouTo)}</div>
          </div>
          <Switch checked={auto} onChange={(on) => setDistribution(me.actor, s.id, on)} label={say(FILE_UI.sendDocumentsAutomatically)} />
        </div>
      )}
      <ReleaseModal s={s} me={me} open={sending} onClose={() => setSending(false)} />
    </Card>
  );
}

type TabId = "overview" | "documents" | "customs" | "tests";
const TAB_IDS: TabId[] = ["overview", "documents", "customs", "tests"];
/** older links to a file's tabs: the checks are with the documents, the goods and duty with customs */
// (and a card on a tab that a next step links to)
const OLD_TAB: Record<string, TabId> = { payment: "overview", balance: "overview", checklist: "documents", checks: "documents", goods: "customs", questions: "customs", "originals-back": "documents" };

/**
 * A paper bill sent back for correction once its originals were out: whoever holds the full set records sending it back
 * to the bill's sender, by courier with the tracking number (the corrected bill is issued against it).
 */
function OriginalsBackCard({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const tx = useTx(), say = useSay();
  const [courier, setCourier] = useState("");
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  if (!canReturnOriginals(me.st, me.actor, s)) return null;
  const w = originalsBackWords(me.st, s)!;
  return (
    <Card className="px-5 py-4">
      {/* (its title and line as its tab's model has them, said once: page.ts onePage) */}
      {(() => { const x = wordsOf(block, { title: w.title, line: w.body }); return <>
        {x.title && <h2 className="text-[13.5px] font-semibold">{say(x.title)}</h2>}
        {x.line && <p className="mt-0.5 text-[12.5px] text-muted">{say(x.line)}</p>}</>; })()}
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="w-48"><label htmlFor="back-courier" className={label}>{say(FILE_UI.courier)}</label><input id="back-courier" value={courier} onChange={(e) => setCourier(e.target.value)} maxLength={80} className={field} /></div>
        <div className="w-48"><label htmlFor="back-ref" className={label}>{say(FILE_UI.trackingNumber)}</label><input id="back-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={cx(field, "ltr")} /></div>
        <button disabled={!courier.trim()} onClick={() => { try { setErr(""); returnOriginals(me.actor, s.id, courier, ref); } catch (e) { setErr(problemText(e, tx)); } }} className={btn.primary}>{say(FILE_UI.recordSendingThem)}</button>
      </div>
      {err && <p className="mt-2 text-[12.5px] text-bad">{err}</p>}
    </Card>
  );
}
// (where a card sits: the column beside the tab's main one, and the customs tab's grid)
const SIDE = new Set(["the file's facts", "who is on the file", "other documents", "its bank", "the financing", "the credit it asks for", "the sets for the bank"]);
const GRID = new Set(["the declaration", "customs", "the agencies"]);
const tabFrom = (h: string): TabId | undefined => (TAB_IDS as string[]).includes(h) ? (h as TabId) : OLD_TAB[h];
/** a link to the file's history (#history, or the older #details) opens it */
const HISTORY = ["history", "details"];


/** Who is on the file, the dates that matter and the references: the facts beside the guide (facts-card.ts). */
function Facts({ s, me, card }: { s: Shipment; me: Me; card?: FactsCard }) {
  // the approvals and the duty come from Russia's whole tariff: loaded here, and drawn again once it is in
  useTariff();
  const { L } = useT();
  const say = useSay();
  const mono = (v?: string) => v ? <span className="ltr font-mono">{v}</span> : null;
  // a reference shows once the document that carries it is in the file, not before
  const sent = (...types: DocType[]) => s.checklist.some((i) => types.includes(i.type) && docIn(i));
  const pay = paymentOf(s);
  const blItem = s.checklist.find((i) => isBill(i.type) && rowDocId(i));
  const blDoc = blItem ? rowDoc(me.st, blItem) : undefined;
  // the letter of credit, as its copy in the file states it
  const credit = creditOf(me.st, s), f = card ?? factsCard(me.st, s, me.org.id, me.actor);
  const [dates, setDates] = useState(false);
  const [fix, setFix] = useState<"details" | "close" | "broker" | null>(null);
  // a party on the file, opened to its profile
  const [party, setParty] = useState<string | null>(null);
  const awaited = brokerAwaited(s) ? me.st.orgs[brokerAwaited(s)!] : undefined;
  const canDate = mayDate(s, me.actor);
  // the importer (or the broker who opened it) corrects or closes the file until it is declared
  const canAmend = f.data.amend;
  const approvals = approvalsOf([...new Set(s.lines.map((l) => l.hs))]);
  // the approvals are the customs side's: the importer's, its broker's and the officers'
  const govSide = seesGovSide(me.st, s, me.org.id);
  const invNos = partDocs(me.st, s, "INV").map((d) => d.number), partial = inParts(me.st, s);
  const rows: [React.ReactNode, React.ReactNode][] = ([
    // (when it ships is on the tracker above; where it arrives is said here)
    [say(f.arrives.label), say(f.arrives.value)],
    // ready by arrival: the documents the declaration still waits for against the days left (readiness.ts)
    [f.ready && say(f.ready.label), f.ready && say(f.ready.value)],
    // the carrier's free time, as the delivery order states it: demurrage, detention and storage start after it
    [say(FILE_UI.freeTimeEnds), f.freeUntil && say(f.freeUntil)],
    // the agencies whose approval the goods need, by their tariff lines (the kind of goods until the tariff is in)
    // (not in the MVP, with no agency on Sila: the approvals the law asks for are documents on the checklist)
    [say(FILE_UI.approvals), govSide && agenciesOn() && (approvals ? (approvals.length ? approvals.map(L).join(" · ") : say(FILE_UI.noneNeeded)) : L(GOODS[s.category].name))],
    [<>{say(FILE_UI.terms)}<IncotermHelp terms={s.incoterm} className="ms-1" /></>, say(f.terms)],
    [<>{say(FILE_UI.payment)}{pay && <Explain title={pay.name} body={[pay.hint, ...(s.payment === "lc" ? [TERM.lc.body] : s.payment === "cad" ? [TERM.collection.body] : [])]} className="ms-1" />}</>, f.payment && say(f.payment)],
    // the financing chosen with the file: the importer's and its bank's only (a party's view never carries another's)
    [say(FILE_UI.financing), f.financing && say(f.financing)],
    [say(DOC.LC.name), credit && f.credit && <><span className="ltr font-mono">{credit.ref}</span>{credit.bank ? ` · ${L(credit.bank)}` : ""}{f.credit.expires && <span className="block text-muted">{say(f.credit.expires)}</span>}</>],
    // (a transport document covering several invoices: each one's number)
    // (and one whose goods ship in parts: this file carries one of them)
    [invNos.length > 1 ? say(FILE_UI.invoices) : L(docOn(s, "INV", "short")), sent("INV") && <>{mono(invNos.length > 1 ? listIn(invNos, "en", { and: false }) : s.refs.invoice)}{partial && say(FILE_UI.partialShipment)}</>],
    // by sea, the form agreed until the bill is in, then its number
    [sent(...BILLS) ? L(docOn(s, "BL")) : say(FILE_UI.transportDocument), sent(...BILLS) ? mono(s.refs.bl) : f.bill && say(f.bill)],
    [say(DOC.AWB.name), sent("AWB") && mono(s.refs.awb)],
    [say(DOC.CMR.short), sent("CMR") && mono(s.refs.cmr)],
    [say(DOC.CIM.short), sent("CIM") && mono(s.refs.smgs)],
    [<>{say(FILE_UI.originals)}<TermHelp term={telexRelease(s) ? "telex" : "originals"} className="ms-1" /></>, f.originals && say(f.originals)],
    [say(SEA_BILL_FIELDS.vessel), blDoc?.vessel && `${blDoc.vessel}${blDoc.voyage ? ` · ${blDoc.voyage}` : ""}`],
    [say(FILE_UI.containers), sent(...BILLS) && mono(s.refs.container)],
    // the declaration's number in the customs system, for the importer and its broker: filed, then released (the owner, 2 November)
    [say(DOC.DECL.name), f.declaration && <>{declarationOf(s).tempNo && <>{mono(declarationOf(s).tempNo)} · </>}{f.declaration.line && say(f.declaration.line)}</>],
    [say(FILE_UI.truckPlate), sent("CMR") && mono(s.refs.plate)],
    [<>{say(DOC.DO.name)}<TermHelp term="deliveryOrder" className="ms-1" /></>, sent("DO") && mono(s.refs.do)],
    [<>{say(FILE_UI.duty)}{f.data.estimate && <TermHelp term="dutyEstimate" className="ms-1" />}</>, f.duty && <a href="#customs" className="text-accent-text hover:underline">{say(f.duty)}</a>],
  ] as [React.ReactNode, React.ReactNode][]).filter(([, v]) => v);
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={say(FILE_UI.whoSOnThisFile)} />
        <div className="px-5 py-4"><Parties s={s} st={me.st} self={me.org.id} onParty={setParty} />
          {/* the line that issues the bill, named by whoever books the carriage, the importer's broker for it (policy.ts namesLine) */}
          {canNameLine(me.st, s, me.actor) && <WhoSends s={s} me={me} line forwarder={false} />}
        </div>
        {f.accepted && (
          <div className="border-t border-line px-5 py-2.5 text-[12.5px]"><span className="text-muted">{say(FILE_UI.order)}</span> <span className="ms-3 text-fg">{say(f.accepted)}</span></div>
        )}
        {/* a change to the order put to the supplier: the order stands as accepted until it answers */}
        {f.change && (() => {
          const ch = f.change;
          return (
            <div className="border-t border-line px-5 py-2.5 text-[12.5px]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-fg">{say(ch.line)}</span>
                {canWithdrawOrderChange(me.st, s, me.actor) && <button onClick={() => withdrawOrderChange(me.actor, s.id)} className="font-medium text-fg hover:text-accent-text">{say(FILE_UI.withdrawTheChange)}</button>}
              </div>
              <ul className="mt-1 text-muted">{ch.lines.map((l) => <li key={l.en}>{L(l)}</li>)}</ul>
            </div>
          );
        })()}
        {party && <PartyModal id={party} s={s} me={me} onClose={() => setParty(null)} />}
        {canAmend && <CustomsSwitch s={s} me={me} />}
        {/* a broker on the file is changed to another appointed one until the declaration is approved */}
        {f.changeBroker && (
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-line px-5 py-2.5">
            {f.changeBroker.moving && <span className="me-auto text-[12.5px] text-muted">{say(f.changeBroker.moving)}</span>}
            <button onClick={() => setFix("broker")} className={cx(btn.ghost, "px-2 py-1 text-[12.5px]")}>{say(FILE_UI.changeTheBroker)}</button>
          </div>
        )}
        {f.broker && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 py-3 text-[12.5px]">
            <span><span className="text-muted">{say(FILE_UI.broker)}</span> <span className="ms-3 text-fg">{say(f.broker.line)}</span>
              {awaited && f.broker.invite && <InvitationShare st={me.st} from={me.org.id} org={awaited.id} className="mt-1.5 flex" />}</span>
            {/* (a plain button: choosing or confirming the broker is the banner's act, the screen's one primary) */}
            <button onClick={() => setFix("broker")} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(f.broker.act)}</button>
          </div>
        )}
      </Card>
      <Card id="dates">
        <CardHeader title={say(FILE_UI.keyFacts)}
          action={canDate && !f.noDates && <button onClick={() => setDates(true)} className={cx(btn.ghost, "-my-1 px-2 py-1 text-[12.5px]")}><CalendarClock className="size-4" />{say(FILE_UI.changeDates)}</button>} />
        {f.noDates && <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-2.5 text-[12.5px]">
          <span className="text-muted">{say(f.noDates)}</span>
          {canDate && <button onClick={() => setDates(true)} className="font-medium text-accent-text hover:underline">{say(FILE_UI.give)}</button>}
        </div>}
        <dl className="divide-y divide-line text-[12.5px]">
          {rows.map(([k, v], i) => <div key={i} className="flex justify-between gap-4 px-5 py-2.5"><dt className="inline-flex max-w-[45%] items-center text-muted">{k}</dt><dd className="min-w-0 text-end [overflow-wrap:anywhere]">{v}</dd></div>)}
        </dl>
        {/* (the file's broker gives the goods their codes, nothing else of the file) */}
        {!canAmend && canReclassify(me.st, s, me.actor) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 text-[12.5px]">
            <button onClick={() => setFix("details")} className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-accent-text"><PencilLine className="size-3.5" />{say(FILE_UI.changeTheCodes)}</button>
          </div>
        )}
        {canAmend && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 text-[12.5px]">
            <button onClick={() => setFix("details")} className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-accent-text"><PencilLine className="size-3.5" />{say(FILE_UI.correctTheDetails)}</button>
            {/* (asked of the credit's bank, the cancellation is its to record: the file closes then) */}
            {!(creditCancelOf(s) && !cancelOutcome(s)) && canClose(me.st, s, me.actor) && <button onClick={() => setFix("close")} className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-bad"><XCircle className="size-3.5" />{say(FILE_UI.closeThisFile)}</button>}
          </div>
        )}
      </Card>
      {dates && <DatesModal s={s} me={me} onClose={() => setDates(false)} />}
      {fix === "details" && <DetailsModal s={s} me={me} onClose={() => setFix(null)} />}
      {fix === "broker" && <BrokerModal s={s} me={me} onClose={() => setFix(null)} />}
      {fix === "close" && <CloseModal s={s} me={me} onClose={() => setFix(null)} />}
    </div>
  );
}

/** New sailing or arrival dates: the deadlines that hang off them move with them. */
function DatesModal({ s, me, onClose }: { s: Shipment; me: Me; onClose: () => void }) {
  const say = useSay();
  const [etd, setEtd] = useState(homeDayOf(s.etd));
  const [eta, setEta] = useState(homeDayOf(s.eta));
  // a date moved keeps its time of day; one set for the first time starts that day in Russia
  const shift = (iso: string | undefined, day: string) => (iso ? addDays(iso, Math.round((new Date(day).getTime() - new Date(homeDay(iso)).getTime()) / DAY)) : homeStart(day));
  const ok = !!etd && !!eta && eta >= etd;
  const left = shipped(s);
  return (
    <Modal open onClose={onClose} title={say(s.etd || s.eta ? FILE_UI.changeDates : FILE_UI.giveDates)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={() => { updateDates(me.actor, s.id, shift(s.etd, etd), shift(s.eta, eta)); onClose(); }} className={btn.primary}>{say(FILE_UI.saveTheNewDates)}</button>
      </>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label}>{left ? say(FILE_UI.leftOn) : say(FILE_UI.leavesAround)}</label><DayInput aria-label={left ? say(FILE_UI.leftOn) : say(FILE_UI.leavesAround)} value={etd} onChange={(e) => setEtd(e.target.value)} className={field} /></div>
          <div><label className={label}>{say(FILE_UI.arrivesAround)}</label><DayInput aria-label={say(FILE_UI.arrivesAround)} min={etd} value={eta} onChange={(e) => setEta(e.target.value)} className={field} /></div>
        </div>
        <p className="text-[13px] leading-relaxed text-muted">{say(FILE_UI.theDeadlinesForEachDocument)}</p>
      </div>
    </Modal>
  );
}

/**
 * The broker for a shipment with none yet, chosen on the shipment: one shortlist of the brokerages this importer added
 * (the one the shipment waits for first: appointed, registered and waiting for its signature, invited and not on Sila
 * yet), or one to add by its e-mail. One button does what the choice needs: hand the shipment over, sign the
 * appointment (the shipment goes to them in the same step), wait for them, or add them.
 */
function BrokerModal({ s, me, onClose }: { s: Shipment; me: Me; onClose: () => void }) {
  const { L } = useT();
  const say = useSay();
  const st = me.st;
  const broker = (id: string) => st.orgs[id];
  // the brokerages to choose from, each with what choosing it does, and the one chosen as it opens (broker-window.ts)
  const { changing, namedBy, choices, known, first } = brokerChoices(st, s);
  type Pick = { how: "give" | "sign" | "wait"; id: string } | { how: "invite" };
  const [pick, setPick] = useState<Pick | null>(() => (first ? { how: first.how, id: first.id } : null));
  // (the importer's answer on this file, where it gave one: ticked unless it said no)
  const [share, setShare] = useState(!customsDeclined(s));
  const [sign, setSign] = useState(false);
  const [invite, setInvite] = useState("");
  const [invited_, setInvited] = useState("");
  const bw = brokerModalWords(st, s, { changing, named: !!namedBy, invited: invited_ || undefined });
  const [invitedOrg, setInvitedOrg] = useState("");
  const on = (p: Pick) => !arr && !!pick && pick.how === p.how && (!("id" in p) || ("id" in pick && pick.id === p.id));
  // or the clearance left to another party, which names the broker: the importer's forwarder, the shipping line (by
  // sea), the supplier delivering under D terms
  const [arr, setArr] = useState<"forwarder" | "line" | "supplier" | null>(null);
  const [arrOrg, setArrOrg] = useState("");
  const [arrNew, setArrNew] = useState(newCompany());
  const arranges = !changing && !brokerAwaited(s) && !clearanceOf(s) && me.org.id === s.importer;
  const fwds = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.profile === "forwarder" && !o.removed);
  const lines = Object.values(st.orgs).filter((o) => o.kind === "carrier" && !o.removed && (!o.modes || o.modes.includes("sea")));
  const arrPick = arr === "forwarder" ? arrOrg || s.forwarder || "" : arrOrg;
  const arrOk = arr === "supplier" || (!!arrPick && (arrPick !== "__new" || newCompanyOk(arrNew)));
  const leave = () => {
    if (!arr) return;
    arrangeClearance(me.actor, s.id, { as: arr, ...(arr === "supplier" ? {} : { org: arrPick === "__new" ? { name: arrNew.name.trim(), email: arrNew.email.trim(), country: arrNew.country } : arrPick }) });
    onClose();
  };
  const choice = (sel: boolean) => cx("flex w-full flex-col items-start rounded-xl border px-4 py-3 text-start text-[13.5px]", sel ? "border-sea-400 bg-white ring-2 ring-sea-400/20" : "border-line bg-white hover:border-line-strong");
  const card = (p: Pick & { id: string }, note: string) => (
    <button key={p.how + p.id} onClick={() => { setPick(p); setArr(null); }} aria-pressed={on(p)} className={choice(on(p))}>
      <OrgLine org={broker(p.id)} className="font-medium text-fg" />
      <span className="mt-0.5 block text-[12px] text-muted">{note}</span>
    </button>
  );
  // a broker the importer appointed already takes the shipment under its appointment, nothing signed (the owner, 7
  // November); one it appoints now is signed for, once
  const signing = pick?.how === "sign" ? pick.id : "";
  // added by its e-mail: appointed by it, signed (one not on Sila yet is invited, and this shipment waits for it)
  const byEmail = pick?.how === "invite" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.trim()) ? invite.trim().toLowerCase() : "";
  const at = byEmail ? brokerageAt(st, byEmail) : undefined;
  const waitingNow = pick?.how === "wait" && pick.id === brokerAwaited(s);
  const go = () => {
    if (!pick) return;
    if (pick.how === "give") { chooseBroker(me.actor, s.id, pick.id, share); onClose(); }
    else if (pick.how === "sign" || byEmail) setSign(true);
    else if (pick.how === "wait") { correctDetails(me.actor, s.id, { awaiting: pick.id }); onClose(); }
  };
  const action = !pick ? "" : pick.how === "give" ? say(FILE_UI.askTheBrokerToClear) : pick.how === "sign" ? say(FILE_UI.signTheAppointment)
    : pick.how === "wait" ? say(FILE_UI.thisShipmentWaitsForThe) : say(FILE_UI.addAndSignTheAppointment);
  const ready = !!pick && !invited_ && !waitingNow && (pick.how !== "invite" || !!byEmail);
  return (
    <Modal open onClose={onClose} title={say(bw.title)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{invited_ ? say(FILE_UI.done) : say(FILE_UI.close)}</button>
        {!invited_ && arr && <button disabled={!arrOk} onClick={leave} className={btn.primary}>{arr && say(openingWords.askArrange(arr))}</button>}
        {!invited_ && !arr && pick && !waitingNow && <button disabled={!ready} onClick={go} className={btn.primary}>{pick.how === "sign" ? <FileSignature className="size-4" /> : pick.how === "invite" ? <Mail className="size-4" /> : null}{action}</button>}
      </>}>
      {invited_ ? (
        <div className="space-y-3">
          <p className="text-[13.5px] text-muted">{say(bw.invited)}</p>
          <InvitationLink st={st} from={me.org.id} org={invitedOrg} />
        </div>
      ) : (
      <div className="space-y-2">
        <p className="mb-3 text-[12.5px] text-muted">{L(s.goods)} {say(FILE_UI.from)} {L(st.orgs[s.exporter]?.short ?? { en: "" })}</p>
        {choices.map((c) => card({ how: c.how, id: c.id }, say(c.note)))}
        {!changing && (
        <div className={choice(on({ how: "invite" }))}>
          <button onClick={() => { setPick({ how: "invite" }); setArr(null); }} className="w-full text-start">
            <span className="block font-medium text-fg">{known.size ? say(FILE_UI.addAnotherBroker) : say(FILE_UI.addMyBroker)}</span>
            <span className="mt-0.5 block text-[12px] text-muted">{say(FILE_UI.enterItsEMailAnd)}</span>
          </button>
          {on({ how: "invite" }) && (
            <div className="mt-2 w-full max-w-sm">
              <label className={label} htmlFor="bm-email">{say(FILE_UI.theBrokerageSEMail)}</label><input id="bm-email" autoComplete="off" type="email" value={invite} onChange={(e) => setInvite(e.target.value)} className={cx(field, "ltr")} />
            </div>
          )}
        </div>
        )}
        {arranges && <>
          <h3 className="pt-3 text-[13px] font-semibold text-muted">{say(FILE_UI.orAnotherPartyArrangesIt)}</h3>
          <button onClick={() => setArr("forwarder")} aria-pressed={arr === "forwarder"} className={choice(arr === "forwarder")}><span className="block font-medium text-fg">{say(FILE_UI.yourForwarder)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(forwarderArrangesWords(s.mode))}</span></button>
          {s.mode === "sea" && <button onClick={() => setArr("line")} aria-pressed={arr === "line"} className={choice(arr === "line")}><span className="block font-medium text-fg">{say(FILE_UI.theShippingLineOrIts)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(FILE_UI.doorDeliveryTheLineHas)}</span></button>}
          {/^D/.test(incotermOf(s.incoterm).rule) && <button onClick={() => setArr("supplier")} aria-pressed={arr === "supplier"} className={choice(arr === "supplier")}><span className="block font-medium text-fg">{say(FILE_UI.theSupplier)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(bw.supplier)}</span></button>}
          {(arr === "forwarder" || arr === "line") && (
            <div className="max-w-sm space-y-2 pt-1">
              <label className={label} htmlFor="clr-org">{arr === "forwarder" ? say(FILE_UI.yourForwarder) : say(FILE_UI.theShippingLineOrIts)}</label>
              <Select id="clr-org" value={arrPick} onChange={(e) => setArrOrg(e.target.value)} className={field}>
                <option value="" disabled>{say(UI.choose)}</option>
                {(arr === "forwarder" ? fwds : lines).map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}
                <option value="__new">{arr === "forwarder" ? say(FILE_UI.aNewForwarder) : say(FILE_UI.anotherLineOrAgent)}</option>
              </Select>
              {arrPick === "__new" && <NewCompanyFields id="clr" value={arrNew} onChange={setArrNew} nameLabel={say(FILE_UI.companyName)} />}
              <p className="text-[12px] text-faint">{say(FILE_UI.itGetsItsOwnLink)}</p>
            </div>
          )}
        </>}
        {!arr && (pick?.how === "sign" || pick?.how === "give" || byEmail) && !sharedWithCustoms(s) && (
          <label className="flex items-center gap-2 pt-2 text-[12.5px] text-muted"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="size-4 accent-[#0e2a4f]" />{pick?.how === "give" ? say(FILE_UI.sendThisShipmentToCustoms) : say(FILE_UI.sendMyFilesToCustoms)}</label>
        )}
      </div>
      )}
      <SignDrawer open={sign} onClose={() => setSign(false)} act={() => (byEmail ? signedAct("appointBrokerByEmail", byEmail, share, s.id) : signedAct("appointBroker", signing, share, s.id))} title={say(FILE_UI.customsBrokerAppointment)}
        fields={[{ label: say(FILE_UI.customsBroker), value: signing ? L(st.orgs[signing].name) : at?.member ? L(at.name) : byEmail },
          { label: say(FILE_UI.licence), value: signing ? st.orgs[signing].ids.brokerLicence ?? "" : at?.member ? at.ids.brokerLicence ?? "" : say(FILE_UI.checkedBySilaAsIt) },
          { label: say(APPOINTMENT.covers), value: say(APPOINTMENT.everyShipment) }, { label: say(FILE_UI.thisShipment), value: `${s.id} · ${L(s.goods)}` }, ...(sharedWithCustoms(s) ? [] : [{ label: say(FILE_UI.sendToCustomsBeforeArrival), value: share ? say(FILE_UI.yes) : say(FILE_UI.no) }])]}
        confirmLabel={say(FILE_UI.signAppointment)} onSigned={async (a) => {
          if (!byEmail) { runSigned(me.actor, a); onClose(); return; }
          const r = await runSigned(me.actor, a);
          // not on Sila yet: Sila e-mailed the invitation; the link, to send as well
          if (r && typeof r === "object" && !at?.member) { setSign(false); setInvited(byEmail); setInvitedOrg(r.broker); } else onClose();
        }} />
    </Modal>
  );
}

/** Correcting what was entered when the file was opened. A party who already sent something stays. */
/** One of the invoice's goods lines and the line of the ТН ВЭД it is classified in, changed by picking another. */
function LineCode({ desc, code, onChange, union }: { desc: string; code: string; onChange: (code: string) => void; union?: boolean }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-2.5 text-[13px]">
      <div className="flex items-start gap-3">
        <span className="min-w-0 flex-1"><span className="font-medium">{desc}</span> <span className="ltr font-mono text-[12.5px] text-muted">{dotted(code)}</span></span>
        <button type="button" onClick={() => setOpen(!open)} className="text-[12.5px] font-medium text-accent-text hover:underline">{open ? say(FILE_UI.done) : say(FILE_UI.change)}</button>
      </div>
      {open && <div className="mt-2"><GoodsPicker union={union} codes={[code]} onChange={(codes) => { const next = codes.find((x) => x !== code); if (next) { onChange(next); setOpen(false); } }} label={say(FILE_UI.itsLineInTnved)} /></div>}
    </div>
  );
}

const isEmail = (x: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim());
type Fresh = Record<"sup" | "fwd", NewParty>;
/** A company new to the importer, named on the file by its name, e-mail and country (as at opening): new-company.tsx. */
function NewCompany({ id, k, what, fresh, setFresh, home }: { id: string; k: "sup" | "fwd"; what: string; fresh: Fresh; setFresh: (f: Fresh) => void; home: boolean }) {
  return <NewCompanyFields id={id} value={fresh[k]} onChange={(v) => setFresh({ ...fresh, [k]: v })} nameLabel={what} except={home ? [] : [HOME.country]} className="sm:col-span-2" />;
}

/** `only`: the one field the lead names (a forwarder that declined: "Name another forwarder", manual run M4 F42), alone. */
function DetailsModal({ s, me, onClose, only }: { s: Shipment; me: Me; onClose: () => void; only?: "forwarder" }) {
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const st = me.st;
  const [f, setF] = useState({ codes: s.lines.map((l) => l.hs), payment: (s.payment ?? "") as Payment | "", exporter: s.exporter, forwarder: s.forwarder ?? "", broker: s.broker ?? "" });
  // once the supplier's invoice lists the goods, they are its lines: each keeps its place, under the line of Russia's
  // tariff it is classified in
  const fromInvoice = !!docOf(st, s, "INV")?.lines?.length;
  // (the file's broker, who doesn't correct the file, gives its goods their codes and nothing else: policy.ts canReclassify)
  const codesOnly = !mayAmend(st, s, me.actor);
  const kw = tariffLines(f.codes.map((hs) => ({ hs })));
  const recoded = f.codes.join() !== s.lines.map((l) => l.hs).join();
  const goodsOk = (fromInvoice && !recoded) || (!!kw && !kw.some((l) => l.prohibited.length));
  // the supplier is the importer's to change, among the suppliers it has shipped with (there is no public directory)
  const usual = partnersOf(st, s.importer);
  const exporters = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.profile === "exporter" && !o.removed && (usual.has(o.id) || o.id === s.exporter));
  // (the importer, or its broker running the file for it: the rule the action checks)
  const ownSupplier = !!s.exporter && canChangeSupplier(st, s, me.actor);
  // (not one that declined this file's booking)
  const forwarders = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.profile === "forwarder" && !o.removed && !turnedDownBy(s, o.id, "forwarder"));
  // a supplier or forwarder new to the importer, named by its e-mail: it gets its own link
  const [fresh, setFresh] = useState<Fresh>({ sup: newCompany(), fwd: newCompany() });
  const freshOk = (k: "sup" | "fwd") => !!fresh[k].name.trim() && isEmail(fresh[k].email) && !!fresh[k].country;
  const newOk = (f.exporter !== "__new" || freshOk("sup")) && (f.forwarder !== "__new" || freshOk("fwd"));
  const brokers = st.mandates.filter((m) => m.importer === s.importer && m.state === "active").map((m) => st.orgs[m.broker]).filter(Boolean);
  const supplierFixed = !untouched(s, s.exporter), forwarderFixed = !!s.forwarder && !untouched(s, s.forwarder);
  // by sea or air, the agent at arrival who issues the delivery order, until it has sent something
  const [agent, setAgent] = useState<string | NewParty | undefined>(s.agent);
  const agentFixed = !!s.agent && s.checklist.some((i) => i.owner === s.agent && i.type === "DO" && docIn(i));
  const agentChanged = hasAgent(s.mode) && !agentFixed && !!agent && agent !== s.agent;
  // the delivery terms, if the deal changed: the rule, and its place where the contract names one (E and F terms in the
  // country the goods leave, C and D terms in Russia)
  const was = incotermOf(s.incoterm);
  const [terms, setTerms] = useState<{ rule: string; place: PickedPlace | null }>({ rule: was.rule, place: s.termsCode ? { code: s.termsCode, name: was.place } : null });
  const aw = amendWords(st, s, { rule: was.rule, place: was.place && !terms.place && terms.rule === was.rule ? was.place : undefined });
  const placeIn = /^[EF]/.test(terms.rule) ? s.origin.from ?? s.origin.country : HOME.country;
  const termsChanged = !!terms.rule && (terms.rule !== was.rule || (!!terms.place && terms.place.code !== s.termsCode));
  // by sea, the bill of lading the buyer and seller agreed, until it is issued
  const [bill, setBill] = useState<BlKind | "">(s.billKind ?? "");
  const billFixed = docIn(billRow(s)) || billStage(s) === "issued";
  // how the goods travel, until the transport document is in (under a credit already in, the credit states it)
  const [way, setWay] = useState({ mode: s.mode as Mode, post: s.post, bulk: !!s.bulk, multimodal: !!s.multimodal });
  const wayFixed = shipped(s) || billStage(s) === "issued" ? say(FILE_UI.theTransportDocumentIsIn)
    : s.payment === "lc" && creditOf(st, s) ? say(FILE_UI.theLetterOfCreditStates) : undefined;
  // (the payment, while a bank acts on it; the way, while the terms are for sea only: each fixed with its reason, as Sila holds it)
  const payFixed = paymentFixed(st, s);
  const modeFixed = s.mode === "sea" && INCOTERM_RULES[was.rule as keyof typeof INCOTERM_RULES]?.seaOnly
    ? say(aw.seaOnly) : undefined;
  const leaves = s.origin.from ?? s.origin.country;
  const firstPost = (m: Mode) => Object.entries(POSTS).find(([k, p]) => p.mode === m && postTakes(k, leaves))?.[0] ?? "";
  // (the transport document in, the goods still on their way: the post they are delivered to moves to the one it names,
  // the way they travel staying as it says; policy.ts canRedirect, actions.ts setCarriage. The real shipments' run: a CMR
  // to another post than the file's was sent back to its carrier while the file could not be brought to it)
  const redirect = shipped(s) || billStage(s) === "issued" ? redirectTo(st, s, me.actor) : [];
  const postFixed = redirect === "any" || redirect.length ? undefined : wayFixed;
  const wayChanged = (!wayFixed && (way.mode !== s.mode || way.post !== s.post || way.bulk !== !!s.bulk || way.multimodal !== !!s.multimodal)) || (!postFixed && !!wayFixed && way.post !== s.post);
  // where the goods come from, as the supplier's invoice states it
  const [origin, setOrigin] = useState(s.origin.country);
  // a paper bill no bank holds title through: its originals by courier, or released by telex at origin, until it is in
  const [telex, setTelex] = useState(telexRelease(s));
  const telexOpen = way.mode === "sea" && (bill || "paper") === "paper" && !!f.payment && !throughBanks(f) && !billFixed;
  // under a letter of credit, a further shipment under one already issued to this supplier, while this file's own isn't in
  const draws = !s.drawnUnder && !s.checklist.some((i) => i.type === "LC" && docIn(i)) && me.org.id === s.importer ? creditsToDraw(st, s.importer, s.exporter).filter((x) => x.file !== s.id) : [];
  const [credit, setCredit] = useState("");
  const save = async () => {
    if (codesOnly) { if (recoded) correctDetails(me.actor, s.id, { codes: f.codes }); onClose(); return; }
    if (only === "forwarder") {
      const fwd = f.forwarder === "__new" ? await inviteOrg(me.actor, fresh.fwd.name.trim(), fresh.fwd.country, fresh.fwd.email.trim(), "forwarder") : f.forwarder;
      if (fwd && fwd !== (s.forwarder ?? "")) correctDetails(me.actor, s.id, { forwarder: fwd });
      onClose(); return;
    }
    if (wayChanged) setCarriage(me.actor, s.id, { ...(way.mode !== s.mode ? { mode: way.mode } : {}), ...(way.post !== s.post ? { post: way.post } : {}), ...(way.bulk !== !!s.bulk ? { bulk: way.bulk } : {}), ...(way.multimodal !== !!s.multimodal ? { multimodal: way.multimodal } : {}) });
    const invite = (k: "sup" | "fwd") => inviteOrg(me.actor, fresh[k].name.trim(), fresh[k].country, fresh[k].email.trim(), k === "fwd" ? "forwarder" : "exporter");
    const exporter = f.exporter === "__new" ? await invite("sup") : f.exporter;
    const forwarder = f.forwarder === "__new" ? await invite("fwd") : f.forwarder;
    correctDetails(me.actor, s.id, { codes: recoded ? f.codes : undefined, payment: f.payment || undefined, exporter, forwarder: forwarder === (s.forwarder ?? "") ? undefined : forwarder || null, broker: f.broker || undefined,
      ...(termsChanged ? { terms: { rule: terms.rule, ...(terms.place ? { place: terms.place.name, code: terms.place.code } : {}) } } : {}),
      ...(agentChanged ? { agent } : {}), ...(bill && bill !== s.billKind && !billFixed && way.mode === "sea" ? { billKind: bill } : {}),
      ...(origin !== s.origin.country ? { origin } : {}), ...(telexOpen && telex !== (telexRelease(s)) ? { telex } : {}),
      ...(f.payment === "lc" && credit && draws.some((x) => x.file === credit) ? { credit } : {}) });
    onClose();
  };
  // (a value the choices don't hold reads as unset: ui.tsx Select)
  const sel = (id: string, lab: string, value: string, on: (v: string) => void, choices: { v: string; l: string; off?: boolean }[], fixed?: string) => (
    <div><label className={label} htmlFor={id}>{lab}</label>
      <Select id={id} value={value} disabled={!!fixed} onChange={(e) => on(e.target.value)} className={field}>{choices.map((o) => <option key={o.v} value={o.v} disabled={o.off}>{o.l}</option>)}</Select>
      {fixed && <p className="mt-1 text-[12px] text-faint">{fixed}</p>}</div>
  );
  return (
    only === "forwarder" ? <Modal open onClose={onClose} title={say(s.forwarder ? FILE_UI.nameAnotherForwarder : FILE_UI.nameAForwarder)}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!f.forwarder || f.forwarder === (s.forwarder ?? "") || !newOk} onClick={save} className={btn.primary}>{say(s.forwarder ? FILE_UI.nameAnotherForwarder : FILE_UI.nameAForwarder)}</button></>}>
      <div className="space-y-4">
        {sel("cd-forwarder", say(FILE_UI.forwarder), f.forwarder, (v) => setF({ ...f, forwarder: v }), [{ v: "", l: "—" }, ...forwarders.filter((o) => o.id !== s.forwarder).map((o) => ({ v: o.id, l: L(o.short) })), { v: "__new", l: say(FILE_UI.aNewForwarder) }])}
        {f.forwarder === "__new" && <NewCompany id="cd-fwd" k="fwd" what={say(FILE_UI.forwarderSCompanyName)} fresh={fresh} setFresh={setFresh} home />}
      </div>
    </Modal>
    : <Modal open onClose={onClose} title={codesOnly ? say(FILE_UI.changeTheCodes) : say(FILE_UI.correctTheDetails)}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!goodsOk || !partyOk(agent) || !newOk || (codesOnly && !recoded)} onClick={save} className={btn.primary}>{say(FILE_UI.saveTheCorrections)}</button></>}>
      <div className="space-y-4">
        {/* the order the supplier accepted changes only as it agrees */}
        {!codesOnly && orderAnswer(s) === "accepted" && !openedShipped(s) && <p className="text-[13px] text-muted">{say(aw.toSupplier)}</p>}
        {fromInvoice
          ? <div className="space-y-2">
              <p className="text-[13px] text-muted">{say(FILE_UI.theGoodsAsTheSupplier)}</p>
              {s.lines.map((l, i) => <LineCode key={i} union={withinUnion(s)} desc={L(l.desc)} code={f.codes[i]} onChange={(code) => setF({ ...f, codes: f.codes.map((x, j) => (j === i ? code : x)) })} />)}
            </div>
          : <GoodsPicker union={withinUnion(s)} codes={f.codes} onChange={(codes) => setF({ ...f, codes })} label={say(FILE_UI.addGoods)} />}
        {!codesOnly && <>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* (FAS, FOB, CFR and CIF by sea only, Incoterms 2020) */}
          {sel("cd-terms", say(FILE_UI.deliveryTerms), terms.rule, (v) => setTerms({ rule: v, place: null }), INCOTERMS.filter((t) => s.mode === "sea" || !INCOTERM_RULES[t].seaOnly || t === was.rule).map((t) => ({ v: t, l: t })))}
          <PlacePicker id="cd-place" country={placeIn} mode={s.mode} value={terms.place} onChange={(p) => setTerms({ ...terms, place: p })}
            label={say(aw.place)} />
          {sel("cd-payment", say(FILE_UI.payment), f.payment, (v) => setF({ ...f, payment: v as Payment }), [{ v: "", l: "—" }, ...PAYMENTS.map((p) => ({ v: p.k, l: L(p.name) }))], payFixed ? L(payFixed) : undefined)}
          {sel("cd-origin", say(FILE_UI.countryOfOrigin), origin, setOrigin, countriesBy(L).map(([k, v]) => ({ v: k, l: L(v) })))}
          {sel("cd-mode", say(FILE_UI.howTheGoodsTravel), way.mode, (v) => setWay({ mode: v as Mode, post: v === s.mode ? s.post : firstPost(v as Mode), bulk: false, multimodal: false }), MODES.map((m) => ({ v: m, l: L(MODE[m]) })), wayFixed ?? modeFixed)}
          {/* (by road, the border the goods come in at from where they leave: none other is offered, as Sila holds it) */}
          {!withinUnion(s) && sel("cd-post", say(FILE_UI.arrivesAt), way.post, (v) => setWay({ ...way, post: v }), [...(way.post ? [] : [{ v: "", l: "—" }]), ...Object.entries(POSTS).filter(([k]) => postBy(k, way.mode) && postTakes(k, leaves) && (!wayFixed || redirect === "any" || k === s.post || redirect.includes(k))).map(([k, p]) => ({ v: k, l: L(p.name) }))], postFixed)}
          {way.mode === "sea" && (bill || "paper") === "paper" && sel("cd-bulk", say(FILE_UI.cargo), way.bulk ? "bulk" : "containers", (v) => setWay({ ...way, bulk: v === "bulk" }), [{ v: "containers", l: say(FILE_UI.inContainers) }, { v: "bulk", l: say(BULK_CARGO) }], wayFixed)}
          {multimodalTo(way.mode) && sel("cd-multimodal", say(FILE_UI.transportDocument), way.multimodal ? "fbl" : "cmr", (v) => setWay({ ...way, multimodal: v === "fbl" }), [{ v: "cmr", l: say(DOC.CMR.name) }, { v: "fbl", l: say(FILE_UI.multimodalBillOfLadingFrom) }], wayFixed)}
          {way.mode === "sea" && sel("cd-bill", say(FILE_UI.transportDocument), bill, (v) => setBill(v as BlKind), [...(s.billKind ? [] : [{ v: "", l: "—" }]), ...billChoices(s.billKind).map((k) => ({ v: k.k, l: L(k.name), off: !!k.off }))], billFixed ? say(FILE_UI.itSInTheFile) : undefined)}
          {telexOpen && sel("cd-originals", say(FILE_UI.originalBillsOfLading), telex ? "telex" : "courier", (v) => setTelex(v === "telex"), [{ v: "courier", l: say(FILE_UI.sentByCourier) }, { v: "telex", l: say(FILE_UI.releasedByTelexAtOrigin) }])}
          {f.payment === "lc" && draws.length > 0 && sel("cd-credit", say(DOC.LC.name), credit, setCredit, [{ v: "", l: say(FILE_UI.aNewCreditForThis) }, ...draws.map((k) => ({ v: k.file, l: say(creditDrawWords(k)) }))])}
          {ownSupplier && sel("cd-supplier", say(FILE_UI.supplier), f.exporter, (v) => setF({ ...f, exporter: v }), [...exporters.map((o) => ({ v: o.id, l: L(o.short) })), { v: "__new", l: say(FILE_UI.aNewSupplier) }], supplierFixed ? say(FILE_UI.alreadySentDocuments) : undefined)}
          {ownSupplier && f.exporter === "__new" && <NewCompany id="cd-sup" k="sup" what={say(FILE_UI.supplierSCompanyName)} fresh={fresh} setFresh={setFresh} home={false} />}
          {sel("cd-forwarder", say(FILE_UI.forwarder), f.forwarder, (v) => setF({ ...f, forwarder: v }), [{ v: "", l: say(FILE_UI.none) }, ...forwarders.map((o) => ({ v: o.id, l: L(o.short) })), { v: "__new", l: say(FILE_UI.aNewForwarder) }], forwarderFixed ? say(FILE_UI.alreadySentDocuments) : undefined)}
          {f.forwarder === "__new" && <NewCompany id="cd-fwd" k="fwd" what={say(FILE_UI.forwarderSCompanyName)} fresh={fresh} setFresh={setFresh} home />}
          {brokers.length > 0 && sel("cd-broker", say(FILE_UI.broker), f.broker, (v) => setF({ ...f, broker: v }), brokers.map((o) => ({ v: o.id, l: L(o.short) })))}
        </div>
        {hasAgent(s.mode) && (agentFixed
          ? <p className="text-[13px] text-muted">{say(aw.agentStays)}</p>
          : <AgentPicker id="cd-agent" mode={s.mode} s={s} value={agent} onChange={setAgent} st={st} title={((f) => tx(f.en, f.ru))(agentFieldFor(s.mode, houseBillExpected(st, s)))} />)}
        <p className="text-[13px] leading-relaxed text-muted">{say(FILE_UI.aNewSupplierOrForwarder)}</p>
        </>}
      </div>
    </Modal>
  );
}

/**
 * Closing the file, one action (the owner, 1 November): while nobody else has touched it, it is deleted with everything
 * on it, for everyone; once someone has, it is cancelled with the reason everyone on it sees, and stays in their records
 * (policy.ts closeDeletes). A bank at work on it, or a credit standing, keeps it open as before.
 */
function CloseModal({ s, me, onClose }: { s: Shipment; me: Me; onClose: () => void }) {
  const router = useRouter();
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  // money gone abroad: refunded (day, amount) or the goods still to come by a day (QA CF-09)
  const [paidKind, setPaidKind] = useState<"refunded" | "importBy">("refunded");
  const [paidOn, setPaidOn] = useState(""), [paidAmount, setPaidAmount] = useState("");
  const say = useSay(), c = closeOf(me.st, s, me.actor), cw = closeWords(me.st, s, me.actor);
  const { deletes, bank, goods, holder, credit: k, byImporter, paid } = c;
  const outcome = !paid ? undefined : paidKind === "importBy" ? (paidOn ? { kind: "importBy" as const, on: paidOn } : undefined)
    : paidOn && Number(paidAmount) > 0 ? { kind: "refunded" as const, on: paidOn, amount: Number(paidAmount) } : undefined;
  const go = async () => {
    if (!deletes) { cancelShipment(me.actor, s.id, why, outcome); onClose(); return; }
    setBusy(true);
    const r = await deleteShipment(me.actor, s.id);
    setBusy(false);
    if (r === undefined && me.st.shipments.some((x) => x.id === s.id)) return;
    onClose();
    router.push(me.ws === "broker" ? "/broker/" : "/trade/");
  };
  return (
    <Modal open onClose={onClose} title={say(cw.title)}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(FILE_UI.keepTheFile)}</button><button disabled={deletes ? busy : !why.trim() || !!bank || !!goods || holder !== undefined || (!!k && !byImporter)} onClick={() => void go()} className={btn.danger}>{say(cw.button)}</button></>}>
      <p className={cx("text-[13px] leading-relaxed text-muted", !deletes && "mb-3")}>{say(cw.body)}</p>
      {!deletes && holder === undefined && <>
        <label className={label} htmlFor="cx-why">{say(FILE_UI.why)}</label>
        <input id="cx-why" value={why} onChange={(e) => setWhy(e.target.value)} className={field} placeholder={say(FILE_UI.eGOrderCancelledBy)} />
        {paid && <fieldset className="mt-3">
          <legend className={label}>{say(FILE_UI.paidAbroad)}</legend>
          {(["refunded", "importBy"] as const).map((x) => <label key={x} className="mt-1 flex items-center gap-2 text-[13px]">
            <input type="radio" name="cx-paid" checked={paidKind === x} onChange={() => setPaidKind(x)} />{say(x === "refunded" ? FILE_UI.paidRefunded : FILE_UI.paidImportBy)}</label>)}
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div><label className={label} htmlFor="cx-paid-on">{say(paidKind === "refunded" ? FILE_UI.refundedOn : FILE_UI.importBy)}</label><DayInput id="cx-paid-on" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={field} /></div>
            {paidKind === "refunded" && <div><label className={label} htmlFor="cx-paid-amount">{say(FILE_UI.refundedAmount)} ({s.currency})</label><input id="cx-paid-amount" type="number" min="0" step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className={field} /></div>}
          </div>
        </fieldset>}
      </>}
    </Modal>
  );
}

/** Everything that happened on the file, in order and chained, opened from the file's header. */
function HistoryModal({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  return (
    <Modal open={open} onClose={onClose} wide title={say(historyTitle(s))}>
      <p className="mb-4 text-[12.5px] text-muted">{say(FILE_UI.everyStepInOrderNothing)}</p>
      <LedgerTimeline events={s.events} history={`file:${s.id}`} />
      <div className="mt-6"><OnChain s={s} st={me.st} /></div>
    </Modal>
  );
}

/**
 * The whole file for a trading company or a broker, in three tabs: an overview (the next step, the import step by
 * step and the key facts), the documents with their checks and who has them, and customs (the goods and duty, the
 * declaration, customs and the agencies, their questions). Messages and the history open from the header. Any
 * document opens its sheet: what it is, what it must show, who provides it, where and when.
 */
export function FileView({ s, me, back, actions }: { s: Shipment; me: Me; back?: { href: string; label: React.ReactNode }; actions?: React.ReactNode }) {
  const say = useSay(), now = useNow();
  const { L } = useT();
  const [tab, setTab] = useState<TabId>(() => {
    const h = typeof window === "undefined" ? "" : window.location.hash.slice(1);
    return tabFrom(h) ?? "overview";
  });
  const [showHistory, setShowHistory] = useState(() => typeof window !== "undefined" && HISTORY.includes(window.location.hash.slice(1)));
  const closeHistory = () => { setShowHistory(false); if (HISTORY.includes(window.location.hash.slice(1))) history.replaceState(null, "", window.location.pathname + window.location.search); };
  const bar = useRef<HTMLDivElement>(null);
  const router = useRouter();
  // an old link to the shipment's messages opens its folder in Messages
  useEffect(() => {
    const onHash = () => { if (window.location.hash === "#messages") router.replace(`/${me.ws === "broker" ? "broker" : "trade"}/messages/?file=${s.id}`); };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [router, me.ws, s.id]);
  // A link to #documents, #customs… while the file is open switches the tab too.
  useEffect(() => {
    const onHash = () => { const h = window.location.hash.slice(1), t = tabFrom(h); if (t) { setTab(t); setShowHistory(false); } if (HISTORY.includes(h)) setShowHistory(true); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  // a link to a card on a tab (#credit-check) scrolls to it once its tab shows
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (h && OLD_TAB[h] === tab) requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView({ block: "start" }));
  }, [tab]);
  const [submitKey, setSubmitKey] = useState<string | null>(null);
  const [sheetKey, setSheetKey] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [details, setDetails] = useState<false | "all" | "forwarder">(false);
  // (the booking's dates, from the step leading the page: the same form the file's facts open)
  const [dating, setDating] = useState(false);
  const [closing, setClosing] = useState(false);
  // a link to #broker (the home's "Confirm the broker for shipment …") opens the shipment on its broker choice
  const choosable = !s.broker && s.importer === me.org.id;
  useEffect(() => {
    const onHash = () => { if (window.location.hash === "#broker" && choosable) setChoosing(true); };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [choosable]);
  const closeChoosing = () => { setChoosing(false); if (window.location.hash === "#broker") history.replaceState(null, "", window.location.pathname + window.location.search); };
  // a link to one document on the file (?doc= its id, or the type of the checklist's document) opens it
  const [viewDoc, setViewDoc] = useState<string | null>(() => {
    const d = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("doc") ?? "";
    return !d ? null : me.st.docs[d] ? d : [...s.docs, ...s.checklist.map((i) => rowDocId(i))].find((x) => x && me.st.docs[x]?.type === d) ?? null;
  });
  const [returnKey, setReturnKey] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const returning = s.checklist.find((i) => i.key === returnKey);
  // what the dialog asks: a credit's amendment of its bank, the importer's correction, or the document sent back
  const asking = returning ? correctionAskWords(me.st, s, me.actor, returning) : undefined;

  const open = s.checklist.filter(isOpen);
  const mine = open.filter((i) => i.owner === me.org.id).length;
  const fails = s.checks.filter((c) => c.state === "fail").length;
  const openQs = customsQuestions(s).filter((q) => questionOpen(q)).length;
  const unreadMsgs = unreadFor(me.st, me.org.id, s.id);
  // invoice lines whose code is short, isn't a line of the ТН ВЭД, or is prohibited
  const invLines = docOf(me.st, s, "INV")?.lines ?? [];
  const badLines = invLines.filter((l) => { const t = lineOf(l.hs); return !isTariffCode(l.hs) || (tariffReady() && !t) || (t?.prohibited.length ?? 0) > 0; }).length;
  // the file's own page, tab by tab, from the rules core (own-page.ts ownFilePage, what the walks read)
  // (built again once the whole tariff has loaded: a code the core's short table lacks is a line of it, own-page.ts)
  useTariff();
  const lead = planBi(s, me, now), page = ownFilePage(me.st, s, me.org.id, me.actor, lead, now, me.ws);
  const tabs: { id: TabId; label: React.ReactNode; count?: number; tone?: "warn" | "bad" | "mark" }[] = [
    { id: "overview", label: say(FILE_UI.overview) },
    { id: "documents", label: say(FILE_UI.documents), count: open.length || undefined, tone: fails ? "bad" : mine ? "warn" : undefined },
    // customs' and the agencies' side, where its model has one (own-page.ts: the importer's, its broker's and theirs)
    ...(page.customs.length ? [{ id: "customs" as const, label: say(FILE_UI.customs), count: badLines + openQs || undefined, tone: badLines ? "bad" as const : openQs ? "mark" as const : undefined }] : []),
    // the tests the bodies at the border still make on the goods, as a note, where there are any (own-page.ts)
    ...(page.tests.some((b) => b.shown) ? [{ id: "tests" as const, label: say(TESTS_UI.tab) }] : []),
  ];
  const at = tabs.some((t) => t.id === tab) ? tab : "overview";
  const go = (t: TabId, reveal = false) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
    const top = bar.current ? bar.current.getBoundingClientRect().top + window.scrollY - 61 : 0;
    if (reveal || window.scrollY > top) window.scrollTo({ top, behavior: reveal ? "smooth" : "auto" });
  };
  const remind = (owner: string, keys: string[]) => requestItems(me.actor, s.id, owner, keys);
  // the shipment's conversations are in Messages, in its own folder
  const folder = (org?: string) => `/${me.ws === "broker" ? "broker" : "trade"}/messages/?file=${s.id}${org ? `&with=${org}` : ""}`;
  const message = (org: string) => router.push(folder(org));

  const shown = (t: OwnTab) => page[t].filter((b) => b.shown);
  // (each card as its block draws it: its words from the block, its form and buttons its own)
  const draw = (b: PageBlock): React.ReactNode => {
    switch (b.id) {
      case "the step leading the page": return <NextStep s={s} me={me} onSubmit={setSubmitKey} onRemind={remind} onMessage={message} onOpen={setSheetKey} onBroker={() => setChoosing(true)} onDetails={(only) => setDetails(only ?? "all")} onDates={() => setDating(true)} onCloseFile={() => setClosing(true)} />;
      // (paid in advance: the importer's "I have paid", where the next step isn't already the payment)
      case "the advance payment": return <AdvancePayment s={s} me={me} card={b.card as AdvanceCard} />;
      case "how this import goes": return <Guide s={s} me={me} onOpen={setSheetKey} />;
      case "the file's facts": return <Facts s={s} me={me} card={b.card as FactsCard} />;
      case "the originals back": return <OriginalsBackCard s={s} me={me} block={b} />;
      case "the checklist": return <Checklist s={s} me={me} card={b.card} lead={lead.act} initial="open" onSubmit={setSubmitKey} onView={setViewDoc} onOpen={setSheetKey} onBroker={choosable ? () => setChoosing(true) : undefined} onReturn={me.ws === "broker" || me.org.id === s.importer ? setReturnKey : undefined} onRemind={remind} />;
      case "steps taken with something open": return <WentAheadCard block={b} />;
      // (the documents whose files read otherwise than stated: the same list of rows, form-reading.ts readOtherwiseBlock)
      case "documents whose files read otherwise": return <WentAheadCard block={b} />;
      case "the checks": return <Checks s={s} st={me.st} me={me} onView={setViewDoc} card={b.card} />;
      case "who is on the file": return <PartiesCard s={s} me={me} card={b.card} lead={lead.act} />;
      case "other documents": return <DocumentsCard s={s} me={me} onView={setViewDoc} onSubmit={setSubmitKey} card={b.card as OtherDocsCard} />;
      case "its bank": return <BankSpaceCard s={s} me={me} card={b.card} />;
      case "the financing": return <FinancingCard s={s} me={me} card={b.card} />;
      case "the credit it asks for": return <CreditRequest s={s} me={me} card={b.card as CreditRequestCard} />;
      case "the sets for the bank": return <BankSetCard s={s} me={me} card={b.card} />;
      case "goods and duty": return <GoodsCard s={s} me={me} card={b.card} />;
      case "the declaration": return <DeclarationCard s={s} me={me} card={b.card as DeclarationCardModel} />;
      case "customs": return <CustomsCard s={s} me={me} card={b.card} />;
      case "the agencies": return <AgenciesCard s={s} me={me} />;
      case "the tests": return <TestsCard card={b.card as TestsList} />;
      case "how the file ends": return <EndingCard s={s} me={me} card={b.card as EndingCardModel} />;
      case "customs' questions": return <Questions s={s} me={me} card={b.card as QuestionsCard} />;
      default: return null;
    }
  };
  // (where a step's link takes it: the block's anchor, as its model gives it; own-page.ts OWN_ANCHORS)
  const drawn = (b: PageBlock) => b.anchor
    ? <div key={`${b.id}|${b.key ?? ""}`} id={b.anchor} className="scroll-mt-20">{draw(b)}</div>
    : <Fragment key={`${b.id}|${b.key ?? ""}`}>{draw(b)}</Fragment>;

  return (
    <>
      <FileHeader s={s} me={me} back={back} notes={<Handler s={s} me={me} />} actions={<>
        {actions}
        <RequestDocument s={s} me={me} />
        <button onClick={() => setShowHistory(true)} className={cx(btn.secondary, "px-3 py-1.5 text-[13px]")}><History className="size-4" />{say(FILE_UI.history)}</button>
        <Link href={folder()} className={cx(btn.secondary, "px-3 py-1.5 text-[13px]")}><MessagesSquare className="size-4" />{say(FILE_UI.messages)}
          {unreadMsgs > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sea-600 px-1.5 text-[12px] font-semibold tabular-nums text-white">{unreadMsgs}</span>}</Link>
      </>} />
      <TabBar label={say(FILE_UI.shipmentFile)} value={at} onChange={go} barRef={bar} back={back && typeof back.label === "string" ? { href: back.href, label: back.label } : undefined}
        items={tabs.map((t) => ({ value: t.id, label: t.label, count: t.count, tone: t.tone }))} />

      <div role="tabpanel" className="min-w-0">
        {/* each tab as its model lays it out, card by card in its order, said once (own-page.ts ownFilePage); where a
            card sits (the column beside, the grid) is the screen's */}
        {at === "overview" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0">{shown("overview").filter((b) => !SIDE.has(b.id)).map(drawn)}</div>
            {shown("overview").filter((b) => SIDE.has(b.id)).map(drawn)}
          </div>
        )}
        {at === "documents" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-6">{shown("documents").filter((b) => !SIDE.has(b.id)).map(drawn)}</div>
            <div className="space-y-6">{shown("documents").filter((b) => SIDE.has(b.id)).map(drawn)}</div>
          </div>
        )}
        {at === "tests" && <div className="max-w-[760px]">{shown("tests").map(drawn)}</div>}
        {at === "customs" && (
          <div className="space-y-6">
            {shown("customs").filter((b) => !GRID.has(b.id)).slice(0, 1).map(drawn)}
            <div className="grid gap-6 lg:grid-cols-2">{shown("customs").filter((b) => GRID.has(b.id)).map(drawn)}</div>
            {shown("customs").filter((b) => !GRID.has(b.id)).slice(1).map(drawn)}
          </div>
        )}
      </div>

      <HistoryModal s={s} me={me} open={showHistory} onClose={closeHistory} />

      <SubmitModal key={submitKey ?? "none"} s={s} itemKey={submitKey} me={me} onClose={() => setSubmitKey(null)} />
      <RequirementSheet s={s} me={me} itemKey={sheetKey} onClose={() => setSheetKey(null)} onSubmit={setSubmitKey} onRemind={remind} onMessage={message} onView={setViewDoc} onBroker={choosable ? () => setChoosing(true) : undefined} />
      {choosing && <BrokerModal s={s} me={me} onClose={closeChoosing} />}
      {details && <DetailsModal s={s} me={me} only={details === "forwarder" ? "forwarder" : undefined} onClose={() => setDetails(false)} />}
      {dating && <DatesModal s={s} me={me} onClose={() => setDating(false)} />}
      {closing && <CloseModal s={s} me={me} onClose={() => setClosing(false)} />}
      <DocModal docId={viewDoc} st={me.st} me={me} onClose={() => setViewDoc(null)} />
      <Modal open={!!asking} onClose={() => setReturnKey(null)} title={<>{asking ? say(asking.title) : ""} · {returning ? L(docOn(s, returning.type)) : ""}</>}
        footer={<>
          <button onClick={() => setReturnKey(null)} className={btn.ghost}>{say(UI.cancel)}</button>
          <button disabled={!reason.trim()} onClick={() => { const v = reason.trim(); (asking?.kind === "importer" ? askImporter : returnItem)(me.actor, s.id, returnKey!, { en: v }); setReturnKey(null); setReason(""); }} className={btn.danger}>{asking ? say(asking.button) : ""}</button>
        </>}>
        <p className="mb-3 text-[12.5px] text-muted">{asking ? say(asking.hint) : ""}</p>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={field} aria-label={asking ? say(asking.field) : ""} placeholder={asking ? say(asking.field) : ""} />
      </Modal>
    </>
  );
}

export { Badge };
