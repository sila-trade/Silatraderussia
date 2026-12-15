"use client";
import type { InvoicesCard, OtherDocsCard, QuestionsCard } from "@/lib/sila/own-cards";
import { customsFilePage } from "@/lib/sila/customs-page";
import { wordsOf } from "@/components/sila/page-block";
import type { PageBlock } from "@/lib/sila/page";
import type { Bi } from "@/lib/i18n";
import { afterFilingOn } from "@/lib/sila/env";
import { atCustoms } from "@/lib/sila/policy";
import { Fragment, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCheck, ChevronRight, Eye } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { LedgerTimeline } from "@/components/ledger";
import { OnChain } from "@/components/sila/on-chain";
import { Parties, useNow, useSay, WithRefs } from "@/components/sila/bits";
import { packFactsCard, signalsCard, standsCard } from "@/lib/sila/customs-card";
import { Checklist } from "@/components/sila/checklist";
import { Checks } from "@/components/sila/checks";
import { govChecks } from "@/lib/sila/filing";
import { ExportCard, InvoiceCompare, OriginCard, ValueCard } from "@/components/sila/customs";
import { WcoDownload } from "@/components/sila/wco";
import { DocumentsCard, FileHeader } from "@/components/sila/file-view";
import { AfterFiling } from "@/components/sila/after-filing";
import { DocModal } from "@/components/sila/paper";
import { AgenciesCard } from "@/components/sila/agency";
import { Questions } from "@/components/sila/questions";
import { Badge, btn, Card, CardHeader, cx, Empty, TabBar, useHashTab } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { customsQuestions, customsSide, isOpen } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { markReviewed, undoReview, viewPack } from "@/lib/sila/store";
import type { Me } from "@/lib/sila/me";
import type { Shipment } from "@/lib/sila/types";
import { useFileById } from "@/lib/live/state";
import { TermHelp } from "@/components/sila/explain";
import { Cites } from "@/components/sila/law";
import { PACK_UI } from "@/lib/sila/customs-ui";
import { questionOpen } from "@/lib/sila/rows";
import { isCancelled } from "@/lib/sila/stage";

type Tab = "review" | "documents" | "goods" | "checks" | "questions" | "history";
const TABS: Tab[] = ["review", "documents", "goods", "checks", "questions", "history"];
// (where a card sits: the column beside the tab's main one)
const SIDE = new Set(["the key facts", "other documents", "the access log"]);

/**
 * A shared file, for customs, one question per tab: what to do with it and what to look at (review), the documents,
 * the goods and their value against the ТН ВЭД, the checks, the questions to the broker, and its history.
 * Read-only: the decision stays in the customs system.
 */
function Inner() {
  const id = useSearchParams().get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  const me = useMe();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  const { tab, go: pick, bar } = useHashTab(TABS);
  // (a file its importer cancelled has left customs' desk)
  const s = me?.st.shipments.find((x) => x.id === id && atCustoms(x) && !isCancelled(x));
  const meId = me?.person.id;
  useEffect(() => { if (s && me) viewPack(me.actor, s.id); }, [s?.id, meId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return null;
  if (!s) return waiting ? null : <Card><Empty icon="verify" title={say(PACK_UI.notSentToCustoms)} sub={say(PACK_UI.customsOnlySeesFilesThe)} /></Card>;
  // a signal's link also brings the tab into view
  const go = (t: Tab, reveal = false) => {
    pick(t);
    if (reveal && bar.current) window.scrollTo({ top: bar.current.getBoundingClientRect().top + window.scrollY - 61, behavior: "smooth" });
  };
  const open = s.checklist.filter(isOpen).length;
  const fails = govChecks(s).filter((c) => c.state === "fail").length;
  const openQs = customsQuestions(s).filter((q) => questionOpen(q) && !q.org).length;
  const tabs: { value: Tab; label: React.ReactNode; count?: number; tone?: "warn" | "bad" | "mark" }[] = [
    { value: "review", label: say(PACK_UI.review) },
    { value: "documents", label: say(PACK_UI.documents), count: open || undefined },
    { value: "goods", label: say(PACK_UI.goodsAndValue) },
    { value: "checks", label: say(PACK_UI.checks), count: fails || undefined, tone: fails ? "bad" : undefined },
    { value: "questions", label: say(PACK_UI.questions), count: openQs || undefined, tone: openQs ? "mark" : undefined },
    { value: "history", label: say(PACK_UI.history) },
  ];
  // the file as customs reads it, tab by tab, from the rules core (customs-page.ts customsFilePage)
  const page = customsFilePage(me.st, s, me.actor);
  const shown = (t: Tab) => page[t].filter((b) => b.shown);
  const draw = (b: PageBlock): React.ReactNode => {
    switch (b.id) {
      case "where it stands": return <StandsCard s={s} me={me} block={b} />;
      case "the signals": return <SignalsCard s={s} me={me} onGo={(t) => go(t, true)} block={b} />;
      case "the agencies": return <AgenciesCard s={s} me={me} />;
      case "the key facts": return <PackFacts s={s} me={me} card={b.card} />;
      case "the checklist": return <Checklist s={s} me={me} onView={setView} readOnly card={b.card} />;
      case "other documents": return <DocumentsCard s={s} me={me} onView={setView} card={b.card as OtherDocsCard} />;
      case "the value": return <ValueCard s={s} st={me.st} me={me} card={b.card} />;
      case "the invoice against the proforma": return <InvoiceCompare s={s} st={me.st} card={b.card as InvoicesCard} />;
      case "the origin": return <OriginCard s={s} st={me.st} card={b.card} />;
      case "the export": return <ExportCard s={s} st={me.st} me={me} card={b.card} />;
      case "the checks": return <Checks s={s} st={me.st} me={me} onView={setView} card={b.card} />;
      case "the questions": return <Questions s={s} me={me} card={b.card as QuestionsCard} />;
      case "the timeline": return (
        <Card>
                <CardHeader title={say(PACK_UI.timeline)} />
                <div className="px-5 py-4"><LedgerTimeline events={s.events} history={`file:${s.id}`} /></div>
              </Card>
      );
      case "on the chain": return <OnChain s={s} st={me.st} />;
      case "the access log": return <AccessLog s={s} me={me} />;
      default: return null;
    }
  };
  const drawn = (b: PageBlock) => <Fragment key={b.id}>{draw(b)}</Fragment>;
  return (
    <>
      <FileHeader s={s} me={me} back={{ href: "/customs/", label: say(PACK_UI.preArrival) }} actions={<WcoDownload s={s} st={me.st} />} />
      <TabBar label={say(PACK_UI.file)} value={tab} onChange={go} barRef={bar} items={tabs} back={{ href: "/customs/", label: say(PACK_UI.preArrival) }} />
      <div role="tabpanel" className="min-w-0">
        {/* each tab as its model lays it out, card by card in its order, said once (customs-page.ts customsFilePage); where a
            card sits (the column beside, the narrow column) is the screen's */}
        {tab === "review" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-6">{shown("review").filter((b) => !SIDE.has(b.id)).map(drawn)}</div>
            <div className="space-y-6">{shown("review").filter((b) => SIDE.has(b.id)).map(drawn)}</div>
          </div>
        )}
        {tab === "documents" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0">{shown("documents").filter((b) => !SIDE.has(b.id)).map(drawn)}</div>
            {shown("documents").filter((b) => SIDE.has(b.id)).map(drawn)}
          </div>
        )}
        {tab === "goods" && <div className="max-w-[760px] space-y-4">{shown("goods").map(drawn)}</div>}
        {tab === "checks" && shown("checks").map(drawn)}
        {tab === "questions" && <div className="max-w-[760px]">{shown("questions").map(drawn)}</div>}
        {tab === "history" && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-6">{shown("history").filter((b) => !SIDE.has(b.id)).map(drawn)}</div>
            {shown("history").filter((b) => SIDE.has(b.id)).map(drawn)}
          </div>
        )}
      </div>
      <DocModal docId={view} st={me.st} onClose={() => setView(null)} />
    </>
  );
}

/**
 * Where the file stands for customs, and the one thing to do: before arrival, the pre-arrival review; then the
 * declaration as the broker's office prepared, approved and filed it, with what the authorised signatory approved it past.
 * What customs decides after the filing (an examination, the release) is decided in the customs system, and the agencies'
 * decisions in their own systems; an officer or the broker may record it on the file (docs/adr/0028).
 */
function StandsCard({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const say = useSay();
  // where it stands and the one thing to do, as customs reads it (customs-card.ts), its words as its tab's model has
  // them, said once (customs-page.ts)
  const c = standsCard(me.st, s, me.actor), w = wordsOf(block, { title: c.title, line: c.sub, text: [c.preparing, c.after].filter((t): t is Bi => !!t) });
  const said = (t?: Bi) => !!t && (w.text ?? []).some((x) => x.en === t.en);
  return (
    <Card>
      {w.title ? <CardHeader title={<span className="inline-flex items-center gap-1">{say(w.title)}{c.before && <TermHelp term="preArrival" />}</span>}
        sub={w.line ? say(w.line) : undefined} /> : w.line ? <p className="border-b border-line px-5 py-3.5 text-[12.5px] text-muted">{say(w.line)}</p> : null}
      <div className="space-y-3 px-5 py-4 text-[12.5px]">
        {c.canReview && <button onClick={() => markReviewed(me.actor, s.id)} className={cx(btn.primary, "w-full sm:w-auto")}><CheckCheck className="size-4" />{say(PACK_UI.markReviewedBeforeArrival)}</button>}
        {/* (a slip: the officer who marked it takes the mark back the same day) */}
        {c.canUndo && <button onClick={() => undoReview(me.actor, s.id)} className="font-medium text-muted hover:text-fg">{say(PACK_UI.undoNotReviewedYet)}</button>}
        {said(c.preparing) && <p className="text-muted">{say(c.preparing!)}</p>}
        {c.rows.length > 0 && <dl className="divide-y divide-line rounded-xl border border-line">{c.rows.map((x) => <div key={x.label.en} className="flex justify-between gap-4 px-3.5 py-2"><dt className="shrink-0 text-muted">{say(x.label)}</dt><dd className="min-w-0 text-end">{say(x.value)}</dd></div>)}</dl>}
        {c.recordNote && <p className="text-faint">{say(c.recordNote)}</p>}
        {c.past.length > 0 && <div>
          <h3 className="font-medium text-fg">{say(PACK_UI.approvedWithTheseStillOpen)}</h3>
          <ul className="mt-1.5 list-disc space-y-1 ps-5 text-muted">{c.past.map((x, i) => <li key={i}>{say(x)}</li>)}</ul>
        </div>}
        {said(c.after) && <p className="text-muted">{say(c.after!)}</p>}
        {afterFilingOn() && <AfterFiling s={s} me={me} />}
      </div>
    </Card>
  );
}

/** The facts an officer weighs: how complete the file is, how much notice the post had, and who is on it. */
function PackFacts({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const say = useSay();
  const now = useNow();
  // how complete the file is, the notice the post had, the terms, the tests still owed (customs-card.ts)
  const f = (card as ReturnType<typeof packFactsCard> | undefined) ?? packFactsCard(me.st, s, now), owed = f.tests;
  const rows: [string, React.ReactNode][] = [
    [say(f.arrival.label), say(f.arrival.value)],
    [say(PACK_UI.documentsIn), say(f.docsIn)],
    [say(PACK_UI.noticeGiven), <>{say(f.notice)}{f.sent ? <span className="text-faint"> · {say(f.sent)}</span> : null}</>],
    [say(PACK_UI.terms), say(f.data.terms)],
  ];
  return (
    <Card>
      <CardHeader title={say(PACK_UI.keyFacts)} />
      <dl className="divide-y divide-line text-[12.5px]">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-5 py-2.5"><dt className="shrink-0 text-muted">{k}</dt><dd className="min-w-0 text-end">{v}</dd></div>)}
      </dl>
      {owed.length > 0 && (
        <div className="border-t border-line px-5 py-2.5 text-[12.5px]">
          <div className="text-muted">{say(PACK_UI.furtherTests)}</div>
          <ul className="mt-1 space-y-2">{owed.map((x) => (
            <li key={`${x.line.en}|${x.goods.en}`}>
              <div>{say(x.line)} <span className="text-muted">· {say(x.goods)}</span></div>
              {x.tests.length > 0 && <><div className="mt-1 text-muted">{say(PACK_UI.testedFor)}</div>
                <ul className="list-disc space-y-0.5 ps-5 text-muted">{x.tests.map((t) => <li key={t.what.en}>{say(t.what)}{t.cite?.length ? <> <Cites cs={t.cite} /></> : null}</li>)}</ul></>}
              {x.inspect.length > 0 && <><div className="mt-1 text-muted">{say(PACK_UI.checkedOnArrival)}</div>
                <ul className="list-disc space-y-0.5 ps-5 text-muted">{x.inspect.map((t) => <li key={t.en}>{say(t)}</li>)}</ul></>}
            </li>
          ))}</ul>
        </div>
      )}
      <div className="border-t border-line px-5 py-4"><Parties s={s} st={me.st} /></div>
    </Card>
  );
}

/** Every customs view of the file, which the trader sees too. */
function AccessLog({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  return (
    <Card>
      <CardHeader title={say(PACK_UI.accessLog)} count={customsSide(s).views.length} sub={say(PACK_UI.visibleToTheTrader)} action={<Eye className="size-4 text-faint" />} />
      <ul className="divide-y divide-line text-[12.5px]">
        {[...customsSide(s).views].reverse().slice(0, 12).map((v, i) => <li key={i} className="flex justify-between gap-3 px-5 py-2.5"><span>{L(me.st.people[v.by]?.name ?? { en: "" })}</span><span className="text-faint">{fmtDate(v.at, lang, true)}</span></li>)}
      </ul>
    </Card>
  );
}

/** Sila's signals on the file, most serious first, each with the tab that shows its evidence. Advisory. */
function SignalsCard({ s, me, onGo, block }: { s: Shipment; me: Me; onGo: (t: Tab) => void; block?: PageBlock }) {
  const say = useSay();
  // each signal with where its evidence is, as customs reads it (customs-card.ts)
  const c = (block?.card as ReturnType<typeof signalsCard> | undefined) ?? signalsCard(me.st, s);
  return (
    <Card>
      <CardHeader title={<span className="inline-flex items-center gap-1">{say(PACK_UI.signals)}<TermHelp term="signals" /></span>} count={c.count}
        action={c.stake ? <span className="text-[12.5px] font-medium text-warn">{say(c.stake)}</span> : undefined} />
      {c.rows.length ? (
        <ul className="divide-y divide-line">
          {c.rows.map((x) => (
            <li key={x.data.key} className="flex items-start gap-3 px-5 py-3 text-[13px]">
              <Badge tone={x.tone}>{say(x.level)}</Badge>
              {/* the line, then what is behind it; the duty at stake is the card's, and a signal's own only beside others' */}
              <span className="min-w-0 flex-1"><WithRefs text={say(x.text)} />{x.stake ? say(x.stake) : ""}{x.more && <span className="mt-0.5 block text-[12.5px] text-muted">{say(x.more)}</span>}{x.go && <button onClick={() => onGo(x.go!.tab)} className="ms-1.5 inline-flex items-center gap-0.5 whitespace-nowrap text-[12.5px] font-medium text-accent-text hover:underline">{say(x.go.words)}<ChevronRight className="size-3.5" /></button>}<span className="mt-0.5 block text-[12.5px] text-faint">{say(x.why)}</span></span>
            </li>
          ))}
        </ul>
      ) : (block ? block.text?.[0] : c.none) ? <p className="px-5 py-4 text-[13px] text-muted">{say((block ? block.text?.[0] : c.none)!)}</p> : null}
    </Card>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
