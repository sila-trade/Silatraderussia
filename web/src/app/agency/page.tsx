"use client";
import { homeDays } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { AgencyRow, agencyLive } from "@/components/sila/agency";
import { useNow, useSay, useTx } from "@/components/sila/bits";
import { ALL_POSTS, LocationPicker, useLocation } from "@/components/sila/customs";
import { btn, Card, cx, Empty, field, PageHeader, Select, TabBar, useHashTab } from "@/components/ui";
import { agencyFiles, agencyLines, agencyPlans, agencyWhen, regimeOf } from "@/lib/sila/agency";
import { agencyDesk } from "@/lib/sila/desk-groups";
import { agenciesAct } from "@/lib/sila/env";
import { useT } from "@/components/i18n-provider";
import { lineOf } from "@/lib/sila/tariff";
import { useMe, type Me } from "@/lib/sila/me";
import { useGroupPages } from "@/components/sila/pages";
import type { Shipment } from "@/lib/sila/types";
import { AG_AGENCY_UI } from "@/lib/sila/agency-ui";
import { SHELL_NAV_UI } from "@/lib/sila/shell-ui";

/** Look up any number. */
function QuickLookup() {
  const router = useRouter();
  const say = useSay();
  const [q, setQ] = useState("");
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/agency/lookup/?q=${encodeURIComponent(q.trim())}`); }} className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={say(AG_AGENCY_UI.lookUpANumber)} className={cx(field, "ps-9")}
          placeholder={say(AG_AGENCY_UI.lookUpAFileContainer)} />
      </div>
      <button disabled={!q.trim()} className={cx(btn.secondary, "shrink-0")}>{say(AG_AGENCY_UI.lookUp)}</button>
    </form>
  );
}

/** The day in Russia, as a number of days from today: 0 today, 1 tomorrow. */
const dayOffset = (iso: string, now: number) => homeDays(iso, now);

type Tab = "todo" | "planned" | "finished";
type Window = "all" | "3" | "7";
const WINDOW = "sila:agency-window";

/** The arrival window the desk shows: any date (the default), or the next 3 or 7 days; remembered on this device. */
function useWindow(): [Window, (w: Window) => void] {
  const [w, setW] = useState<Window>(() => {
    try { const v = typeof window === "undefined" ? null : window.localStorage.getItem(WINDOW); return v === "3" || v === "7" ? v : "all"; } catch { return "all"; }
  });
  return [w, (v) => { setW(v); try { window.localStorage.setItem(WINDOW, v); } catch { /* this visit only */ } }];
}

/**
 * The agency's desk, laid out as customs' is: every file whose goods it approves, at the location and within the arrival
 * window picked. Where agencies act on Sila, the files come by what the agency still has to do with them: those still
 * to check or plan before they arrive, by arrival day with document problems first; those checked and planned (checked,
 * for a body that doesn't plan on Sila); and those the agency has decided. While they only view, by where the goods
 * stand: arriving, arrived, and decided (its decision on the file) (deskTab).
 */
export default function AgencyDesk() {
  const me = useMe();
  return me ? <Desk me={me} /> : null;
}

function Desk({ me }: { me: Me }) {
  const tx = useTx(), say = useSay();
  const { L } = useT();
  const now = useNow();
  const acts = agenciesAct();
  const [post, setPost] = useLocation(me);
  const [win, setWin] = useWindow();
  const { tab, go, bar } = useHashTab(["todo", "planned", "finished"] as const);
  const st = me.st;
  const all = agencyFiles(st, me.org);
  // one account, several views (Rosselkhoznadzor: the veterinary and the agricultural quarantine): a view's files are those with a
  // goods line under its numbers
  const views = regimeOf(me.org)?.views;
  const [view, setView] = useState("all");
  const shownView = views?.find((v) => v.id === view);
  const inView = (x: Shipment) => !shownView || agencyLines(st, x, me.org).some((l) => (lineOf(l.hs)?.agencies ?? []).some((n) => shownView.numbers.includes(n)));
  const at = (posts: string[]) => all.filter((s) => posts.includes(s.post) && inView(s));
  const within = (x: Shipment) => win === "all" || (!!x.eta && dayOffset(x.eta, now) <= Number(win));
  const files = at(post === "all" ? ALL_POSTS : [post]).filter(within);
  const live = (s: Shipment) => agencyLive(s, me.org);
  // a body that doesn't plan on Sila checks the documents and decides in its own system: no plan to wait for
  const plans = agencyPlans(me.org);
  // its tabs, and a tab's files by arrival day (agency-page.ts agencyDesk)
  const desk = agencyDesk(st, files, me.org, now);
  const lists: Record<Tab, Shipment[]> = desk.lists;
  const days = desk.groups(tab).map((g) => ({ key: g.key!, title: g.title, files: (g.rows ?? []).map((r) => r.key!) }));
  // in pages that fit the screen
  const { shown, top, pager } = useGroupPages(days, `${tab}|${post}|${win}`);

  return (
    <>
      <PageHeader title={say(SHELL_NAV_UI.shipments)} sub={acts ? undefined : L(agencyWhen(me.org))} actions={
        <div className="flex flex-wrap items-center gap-2">
          {views && (
            <Select value={view} onChange={(e) => setView(e.target.value)} aria-label={say(AG_AGENCY_UI.view)} className={cx(field, "w-auto min-w-0 py-2 text-fg")}>
              <option value="all">{say(AG_AGENCY_UI.allFiles)}</option>
              {views.map((v) => <option key={v.id} value={v.id}>{tx(v.name.en, v.name.ru)}</option>)}
            </Select>
          )}
          <LocationPicker st={st} value={post} onChange={setPost} count={(posts) => at(posts).filter(live).length} />
          <label className="flex items-center gap-2 text-[12.5px] text-muted">
            <span className="shrink-0">{say(AG_AGENCY_UI.arriving)}</span>
            <Select value={win} onChange={(e) => setWin(e.target.value as Window)} className={cx(field, "w-auto min-w-0 py-2 text-fg")}>
              <option value="all">{say(AG_AGENCY_UI.anyDate)}</option>
              <option value="3">{say(AG_AGENCY_UI.inTheNext3Days)}</option>
              <option value="7">{say(AG_AGENCY_UI.inTheNext7Days)}</option>
            </Select>
          </label>
        </div>} />
      <div className="mb-5"><QuickLookup /></div>

      <TabBar barRef={bar} label={say(SHELL_NAV_UI.shipments)} value={tab} onChange={go} items={[
        { value: "todo", label: !acts ? say(AG_AGENCY_UI.arriving2) : plans ? say(AG_AGENCY_UI.toCheckAndPlan) : say(AG_AGENCY_UI.toCheck), count: lists.todo.length, tone: acts && lists.todo.length ? "warn" : undefined },
        { value: "planned", label: !acts ? say(AG_AGENCY_UI.arrived) : plans ? say(AG_AGENCY_UI.planned) : say(AG_AGENCY_UI.checked), count: lists.planned.length },
        { value: "finished", label: say(AG_AGENCY_UI.decided), count: lists.finished.length },
      ]} />
      {days.length ? (<>
        <div ref={top} className="space-y-5">
          {shown.map((d) => (
            <Card key={d.key}>
              {d.title && <div className="flex items-baseline gap-2 border-b border-line bg-surface-2 px-5 py-2 text-[12.5px] font-semibold">{say(d.title)}<span className="font-normal tabular-nums text-faint">{d.total}</span></div>}
              <div className="divide-y divide-line">{d.files.map((id) => { const s = st.shipments.find((x) => x.id === id); return s && <div key={id} data-row><AgencyRow s={s} st={st} inTodo={tab === "todo"} /></div>; })}</div>
            </Card>
          ))}
        </div>
        {pager}
      </>) : <Card><Empty icon="filings" title={tab === "todo" && acts ? say(AG_AGENCY_UI.nothingToCheck) : say(AG_AGENCY_UI.nothingHere)} /></Card>}
    </>
  );
}
