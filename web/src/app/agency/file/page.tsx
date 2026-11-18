"use client";
import { atAgency } from "@/lib/sila/policy";
import { Fragment, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LedgerTimeline } from "@/components/ledger";
import { OnChain } from "@/components/sila/on-chain";
import { AgencyGoods, AgencyConformity, AgencyReview, AgencySteps, AgencyViews, SupplierRecord } from "@/components/sila/agency";
import { agenciesAct } from "@/lib/sila/env";
import { Parties, useNow, useSay } from "@/components/sila/bits";
import { Checklist } from "@/components/sila/checklist";
import { FileHeader } from "@/components/sila/file-view";
import { DocModal } from "@/components/sila/paper";
import { Questions } from "@/components/sila/questions";
import { Card, CardHeader, Empty, TabBar, useHashTab } from "@/components/ui";
import { forAgency } from "@/lib/sila/agency";
import { isOpen } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { viewAgencyFile } from "@/lib/sila/store";
import type { Me } from "@/lib/sila/me";
import type { Shipment } from "@/lib/sila/types";
import { useFileById } from "@/lib/live/state";
import { agencyFilePage } from "@/lib/sila/agency-page";
import type { PageBlock } from "@/lib/sila/page";
import { BlockHeader } from "@/components/sila/page-block";
import { AG_FILE_UI } from "@/lib/sila/agency-ui";

type Tab = "review" | "documents" | "goods" | "questions" | "history";
const TABS: Tab[] = ["review", "documents", "goods", "questions", "history"];

/**
 * A shared file, for the agency that approves its goods: its decision as the broker recorded it, Sila's checks on the
 * documents it reads and the plan its rules give for arrival (its work as steps, where agencies act on Sila: env.ts),
 * then the documents, the goods that need the agency, questions to the broker (where it acts) and the history. The
 * release itself is given in the agency's own system.
 */
function Inner() {
  const id = useSearchParams().get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  const me = useMe();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  // the plan's form opened ahead of its turn, or to change the plan
  const [planning, setPlanning] = useState(false);
  const now = useNow();
  const { tab, go, bar } = useHashTab(TABS);
  const s = me?.st.shipments.find((x) => x.id === id && atAgency(x, me.org.id) && !x.cancelled && forAgency(me.st, x, me.org));
  const meId = me?.person.id;
  useEffect(() => { if (s && me) viewAgencyFile(me.actor, s.id); }, [s?.id, meId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return null;
  if (!s) return waiting ? null : <Card><Empty icon="verify" title={say(AG_FILE_UI.notSentToYou)} sub={say(AG_FILE_UI.youSeeTheFilesTraders)} /></Card>;
  const openQs = s.customs.questions.filter((q) => q.org === me.org.id && q.state === "open").length;
  const acts = agenciesAct();
  const tabs: { value: Tab; label: React.ReactNode; count?: number; tone?: "warn" | "bad" | "mark" }[] = [
    { value: "review", label: say(AG_FILE_UI.review) },
    { value: "documents", label: say(AG_FILE_UI.documents), count: s.checklist.filter(isOpen).length || undefined },
    { value: "goods", label: say(AG_FILE_UI.goods) },
    ...(acts ? [{ value: "questions" as const, label: say(AG_FILE_UI.questions), count: openQs || undefined, tone: openQs ? "mark" as const : undefined }] : []),
    { value: "history", label: say(AG_FILE_UI.history) },
  ];
  // each tab as its model lays it out (agency-page.ts agencyFilePage): the blocks in order, each said once
  const page = agencyFilePage(me.st, s, me.org, now, planning);
  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "the steps": return <AgencySteps s={s} me={me} block={b} onPlan={setPlanning} />;
      case "the review": return <AgencyReview s={s} me={me} />;
      case "who's on the file": return <Facts s={s} me={me} block={b} />;
      case "the checklist": return <Checklist s={s} me={me} onView={setView} readOnly />;
      case "its conformity": return <AgencyConformity s={s} me={me} />;
      case "the goods": return <AgencyGoods s={s} me={me} />;
      case "the questions": return <Questions s={s} me={me} />;
      case "the timeline": return (
        <Card>
          {b.title && <CardHeader title={say(b.title)} />}
          <div className="px-5 py-4"><LedgerTimeline events={s.events} history={`file:${s.id}`} /></div>
        </Card>
      );
      case "on the chain": return <OnChain s={s} st={me.st} />;
      case "who viewed it": return <AgencyViews s={s} me={me} />;
    }
  };
  // (the side column of a tab: who is on the file, and who viewed it)
  const SIDE = new Set(["who's on the file", "who viewed it"]);
  const drawn = (bs: PageBlock[], side: boolean) => bs.filter((b) => b.shown && SIDE.has(b.id) === side).map((b) => <Fragment key={b.id}>{draw(b)}</Fragment>);
  return (
    <>
      <FileHeader s={s} me={me} back={{ href: "/agency/", label: say(AG_FILE_UI.files) }} />
      <TabBar label={say(AG_FILE_UI.file)} value={tab} onChange={go} barRef={bar} items={tabs} back={{ href: "/agency/", label: say(AG_FILE_UI.files) }} />
      {/* each tab as its model lays it out */}
      <div role="tabpanel" className="min-w-0">
        {(tab === "review" || tab === "history") && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-6">{drawn(page[tab], false)}</div>
            <div className="space-y-6">{drawn(page[tab], true)}</div>
          </div>
        )}
        {tab === "documents" && <div className="max-w-4xl">{drawn(page.documents, false)}</div>}
        {tab === "goods" && <div className="max-w-[760px] space-y-6">{drawn(page.goods, false)}</div>}
        {tab === "questions" && <div className="max-w-[760px]">{drawn(page.questions, false)}</div>}
      </div>
      <DocModal docId={view} st={me.st} onClose={() => setView(null)} />
    </>
  );
}

/** Who is on the file, and the supplier's record with this agency (the route and the dates are already on the page). */
function Facts({ s, me, block }: { s: Shipment; me: Me; block: PageBlock }) {
  return (
    <Card>
      <BlockHeader title={block.title} sub={block.line} />
      <div className="px-5 py-4"><Parties s={s} st={me.st} /></div>
      <SupplierRecord s={s} me={me} />
    </Card>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
