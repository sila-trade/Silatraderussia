"use client";
import { ChevronRight } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { postOf } from "@/components/sila/customs";
import { Card, CardHeader, cx, field, label, PageHeader, TabBar, useHashTab } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { setPostConfig } from "@/lib/sila/store";
import { headsPost } from "@/lib/sila/policy";
import { postPage } from "@/lib/sila/post-page";
import type { Layer } from "@/lib/sila/types";
import { POST_UI } from "@/lib/sila/customs-ui";

const LAYERS: Layer[] = ["baseline", "origin", "mode", "goods", "terms"];

/**
 * The post's own way of working, for its head (research/10 A5): how many days before arrival files should be sent.
 * The document rules that apply here are shown as they stand: Sila writes each from the law it cites, the same at every
 * post (the documents a declaration needs are the law's and the Director General's, GCC Common Customs Law Art. 48).
 */
export default function PostSettings() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const { tab, go, bar } = useHashTab(["overview", ...LAYERS] as const);
  if (!me) return null;
  if (!me.admin) return <Card className="p-8 text-center text-muted">{say(POST_UI.forTheHeadOfThe)}</Card>;
  const st = me.st;
  const post = postOf(me);
  // the post's settings as their model has them (post-page.ts postPage): its notice, and the rules layer by layer
  const page = postPage(st, post), notice = page.data.notice;
  const layers = page.layers.map((l) => l.data.layer);
  const shown = tab !== "overview" && layers.includes(tab) ? tab : null;

  return (
    <>
      <PageHeader title={say(page.title)} sub={say(page.sub)} />
      <TabBar barRef={bar} label={say(POST_UI.postSettings)} value={shown ?? "overview"} onChange={go}
        items={[{ value: "overview" as const, label: say(POST_UI.overview) },
          ...page.layers.map((l) => ({ value: l.data.layer, label: L(l.title), count: l.count }))]} />
      {!shown ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title={say(POST_UI.notice)} />
            <div className="px-5 py-4 text-[13px]">
              <label className={label} htmlFor="notice">{say(POST_UI.daysBeforeArrivalAFile)}</label>
              <input id="notice" type="number" min={0} max={30} value={notice ?? ""} placeholder={say(POST_UI.none)} disabled={!headsPost(st, me.actor, post)} onChange={(e) => setPostConfig(me.actor, post, { notice: Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))) })} className={cx(field, "w-28")} />
              <p className="mt-2 text-[12.5px] text-muted">{say(page.notice)}</p>
            </div>
          </Card>
          <Card>
            <CardHeader title={say(POST_UI.rulesAtThisPost)} count={page.data.rules} />
            <ul className="divide-y divide-line">
              {page.layers.map((l) => (
                <li key={l.data.layer}><button onClick={() => go(l.data.layer)} className="flex w-full items-center gap-3 px-5 py-3 text-start hover:bg-surface-2">
                  <span className="min-w-0 flex-1 text-[13.5px] font-semibold">{L(l.title)}</span>
                  <span className="text-[12.5px] tabular-nums text-muted">{l.count}</span>
                  <ChevronRight className="size-4 text-faint rtl:-scale-x-100" />
                </button></li>
              ))}
            </ul>
          </Card>
        </div>
      ) : page.layers.filter((l) => l.data.layer === shown).map((l) => {
        return (
          <Card key={l.data.layer} className="max-w-4xl">
            <CardHeader title={L(l.title)} count={l.count} />
            <ul className="divide-y divide-line">
              {l.rules.map((r) => (
                <li key={r.data.id} className="px-5 py-3">
                  <div className="text-[13.5px] font-semibold">{L(r.name)}</div>
                  <div className="mt-0.5 text-[12px] text-muted">{L(r.when)} · {L(r.note)}</div>
                  <div className="mt-0.5 text-[12px] text-faint">{L(r.source)}</div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </>
  );
}
