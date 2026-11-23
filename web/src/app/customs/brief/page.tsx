"use client";
import { useState } from "react";
import { HOME } from "@/lib/sila/home";
import { FileDown, Printer } from "lucide-react";
import { useNow, useSay } from "@/components/sila/bits";
import { DailyBars, ShareRows, StackBar } from "@/components/sila/bars";
import { ownPosts } from "@/components/sila/customs";
import { btn, Card, CardHeader, cx, Empty, Flag, PageHeader, Stat, TabBar, useHashTab } from "@/components/ui";
import { download } from "@/lib/live/api";
import { monthName, sharedAt } from "@/lib/sila/brief";
import { briefPage } from "@/lib/sila/brief-page";
import { COUNTRY, POSTS } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import type { Brief as Kept } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { TermHelp } from "@/components/sila/explain";
import { monthBriefWords } from "@/lib/sila/brief-words";
import { BRIEF_UI } from "@/lib/sila/customs-ui";

/**
 * The integrity brief for the head of the post: numbers Russia doesn't have today (07 §8.2). Every figure is counted
 * from the files actually shared with the post; nothing is sample history (research/10 §7). Each month's brief, made by
 * Sila at the start of the next, is kept as a PDF under "Monthly briefs".
 */
export default function Brief() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const { tab, go, bar } = useHashTab(["overview", "files", "problems", "months"] as const);
  if (!me) return null;
  if (!me.admin) return <Card className="p-8 text-center text-muted">{say(BRIEF_UI.theBriefIsForThe)}</Card>;
  const st = me.st;
  // the head of a post: its files; the pre-arrival desk, which covers every post: all of them
  const posts = ownPosts(me);
  const files = sharedAt(st, posts);
  // the brief as its model has it (brief-page.ts briefPage): every figure counted there, the page draws them
  const page = briefPage(st, files, now), { g, weekly, flagged } = page.data;
  const live = g.files, totalCaught = g.caught, stake = g.stake;
  const labels = weekly.map((_, i) => (i === 7 ? say(BRIEF_UI.thisWeek) : lang === "ar" ? `قبل ${7 - i}` : lang === "ru" ? `−${7 - i} нед.` : `−${7 - i}w`));
  // the briefs Sila kept for each month just ended, newest first
  const months = (st.briefs ?? []).filter((x) => !me.person.post || x.post === me.person.post);

  return (
    <>
      <PageHeader title={say(BRIEF_UI.integrityBrief)}
        sub={posts.length === 1 ? L(POSTS[posts[0]].name) : say(BRIEF_UI.allPosts)}
        actions={<button onClick={() => window.print()} className={btn.secondary}><Printer className="size-4" />{say(BRIEF_UI.print)}</button>} />
      <TabBar barRef={bar} label={say(BRIEF_UI.integrityBrief)} value={tab} onChange={go} items={[
        { value: "overview", label: say(BRIEF_UI.overview) },
        { value: "files", label: say(BRIEF_UI.filesSentIn), count: live },
        // (what the tab lists: the problems the checks found and the signals on the files)
        { value: "problems", label: say(BRIEF_UI.problemsAndSignals), count: totalCaught + flagged, tone: totalCaught + flagged ? "warn" : undefined },
        { value: "months", label: say(BRIEF_UI.monthlyBriefs), count: months.length },
      ]} />
      {/* one tab on screen; the whole brief on paper */}
      <section className={cx("space-y-6", tab !== "overview" && "hidden print:block")}>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Stat label={say(BRIEF_UI.filesSentIn8Weeks)} value={page.data.sent} hint={say(page.hints.week)} />
          <Stat label={say(BRIEF_UI.reviewedBeforeArrival)} value={`${page.data.reviewedShare}%`} hint={say(page.hints.reviewed)} />
          <Stat label={<span className="inline-flex items-center gap-1">{say(BRIEF_UI.dutyAtStake)}<TermHelp term="dutyAtStake" /></span>} value={lang === "ar" ? <>{stake.toLocaleString("en-GB")}<span className="text-[18px] text-muted"> {HOME.currency.ar}</span></> : <><span className="text-[18px] text-muted">{HOME.currency.code} </span>{stake.toLocaleString("en-GB")}</>} hint={say(page.hints.stake)} tone={stake ? "warn" : "ok"} />
          <Stat label={say(BRIEF_UI.problemsTheChecksFound)} value={totalCaught} hint={say(BRIEF_UI.inTheDocumentsBeforeDeclaration)} tone={totalCaught ? "warn" : "ok"} />
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title={say(BRIEF_UI.summary)} />
            <ul className="space-y-2 px-5 py-4 text-[13.5px] leading-relaxed text-fg">
              {page.summary.map((w, i) => <li key={i}>· {say(w)}</li>)}
            </ul>
          </Card>
          <Card>
            <CardHeader title={say(BRIEF_UI.currentFilesByStage)} />
            <div className="px-5 py-5"><StackBar parts={[
              { key: "c", label: say(BRIEF_UI.collecting), value: g.stages.collecting, tone: "info" },
              { key: "p", label: say(BRIEF_UI.problems), value: g.stages.problems, tone: "bad" },
              { key: "r", label: say(BRIEF_UI.ready), value: g.stages.ready, tone: "ok" },
              { key: "d", label: say(BRIEF_UI.declared), value: g.stages.declared, tone: "mark" },
            ]} /></div>
          </Card>
        </div>
      </section>
      <section className={cx("grid gap-6 xl:grid-cols-2", tab !== "files" && "hidden print:mt-6 print:grid")}>
        <Card>
          <CardHeader title={say(BRIEF_UI.filesSentInPerWeek)} sub={say(BRIEF_UI.byTheWeekSent)} />
          <div className="px-5 py-5"><DailyBars data={weekly} labels={labels} /></div>
        </Card>
        <Card>
          <CardHeader title={say(BRIEF_UI.whereTheFilesComeFrom)} />
          <div className="px-5 py-5"><ShareRows rows={g.origins.map(([cc, n]) => ({ key: cc, lead: <Flag cc={cc} />, label: L(COUNTRY[cc] ?? { en: cc, ar: cc }), share: Math.round((n / Math.max(1, live)) * 100) }))} /></div>
        </Card>
      </section>
      <section className={cx("grid gap-6 xl:grid-cols-2", tab !== "problems" && "hidden print:mt-6 print:grid")}>
        <Card>
          <CardHeader title={say(BRIEF_UI.problemsByType)} />
          <div className="px-5 py-5"><ShareRows rows={page.problems.map((c) => ({ key: c.data.key, label: L(c.label), share: c.data.n, value: String(c.data.n) }))} /></div>
        </Card>
        <Card>
          <CardHeader title={say(BRIEF_UI.signalsOnTheFiles)} sub={say(BRIEF_UI.filesCarryingEachSignal)} />
          <div className="px-5 py-5"><ShareRows rows={page.signals.map((k) => ({ key: k.data.key, label: L(k.label), share: k.data.n, value: String(k.data.n) }))} /></div>
        </Card>
      </section>
      <section className={cx(tab !== "months" && "hidden", "print:hidden")}>
        <Card>
          <CardHeader title={say(BRIEF_UI.monthlyBriefs)} count={months.length} />
          {months.length ? <ul className="divide-y divide-line">{months.map((m) => <MonthRow key={m.id} m={m} />)}</ul>
            : <Empty icon="verify" title={say(BRIEF_UI.noMonthlyBriefYet)} sub={say(BRIEF_UI.silaMakesEachMonthS)} />}
        </Card>
      </section>
    </>
  );
}

/** A month's brief as Sila kept it: the month, its figures in one line, and its PDF. */
function MonthRow({ m }: { m: Kept }) {
  const { lang } = useT();
  const say = useSay();
  const [saving, setSaving] = useState(false), [failed, setFailed] = useState(false);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
      <div className="min-w-0">
        <div className="text-[13.5px] font-semibold">{monthName(m.month, lang)}</div>
        <div className="mt-0.5 text-[12.5px] text-muted">
          {say(monthBriefWords(m))}
        </div>
        {failed && <p role="alert" className="mt-1 text-[12px] text-bad">{say(BRIEF_UI.thePdfCouldnTBe)}</p>}
      </div>
      <button disabled={saving} onClick={() => { setSaving(true); setFailed(false); void download(`/api/briefs/${encodeURIComponent(m.id)}/pdf`, `${m.id}.pdf`).catch(() => setFailed(true)).finally(() => setSaving(false)); }}
        className={btn.secondary}><FileDown className="size-4" />{saving ? say(BRIEF_UI.preparing) : say(BRIEF_UI.saveAsPdf)}</button>
    </li>
  );
}
