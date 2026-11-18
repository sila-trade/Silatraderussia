"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, CircleCheck, FileUp } from "lucide-react";
import { dateFormat } from "@/lib/format";
import {  onImporterSide } from "@/lib/sila/policy";
import type { Me } from "@/lib/sila/me";
import type {  Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, Card, cx } from "../ui";
import { BlockHeader } from "./page-block";
import type { PageBlock } from "@/lib/sila/page";
import { AppointRow } from "./appoint";
import { MODE_ICON, PartBadge, PartiesLine, rel, StageBadge, useNow, useSay, useTx } from "./bits";
import { planFor } from "@/lib/sila/plan";
import { SubmitModal } from "./submit";
import { HOME } from "@/lib/sila/home";
import { usePages } from "./pages";


/** A line that names a shipment by its number: the number shows as the link to the shipment that the line is. */
function withRef(text: string, id: string) {
  const i = text.indexOf(id);
  if (i < 0) return text;
  return <>{text.slice(0, i)}<span className="ltr text-sea-600 underline decoration-sea-300 underline-offset-2">{id}</span>{text.slice(i + id.length)}</>;
}

import { liveFiles, needsYou } from "@/lib/sila/desk-card";
import { fileHref } from "@/lib/sila/actions";
import { T_OVERVIEW_UI } from "@/lib/sila/trade-ui";
export { liveFiles, needsYou };

export function NeedsYou({ me, block }: { me: Me; block: PageBlock }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const now = useNow();
  const [sel, setSel] = useState<{ s: Shipment; key: string } | null>(null);
  const rows = block.rows ?? [];
  const { shown, top, pager } = usePages(rows, rows.length);
  const fileOf = (id?: string) => me.st.shipments.find((x) => x.id === id);
  return (
    <Card>
      <BlockHeader title={block.title} count={rows.length || undefined} />
      {rows.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-5 text-[13.5px] text-muted"><CircleCheck className="size-5 shrink-0 text-ok" />{block.line && say(block.line)}</div>
      ) : (
        <div ref={top}><ul className="divide-y divide-line">
          {shown.map((r) => {
            const href = r.kind === "answer" ? "/broker/requests/" : r.kind === "paper" ? "/trade/papers/" : fileHref(me.ws, r.key ?? "");
            const s = r.kind === "file" ? fileOf(r.key) : undefined;
            // (the file's button, as its step offers it: plan.ts planFor)
            const p = s ? planFor(s, me, now, { L, lang, tx }) : undefined;
            if (r.kind === "appoint") return <AppointRow key={r.key} me={me} broker={r.key!} row={r} />;
            return (
              <li key={`${r.kind} ${r.key}`} data-row className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <Link href={href} className="group min-w-0 flex-1 basis-60">
                  <span className="block text-[14px] font-semibold text-fg group-hover:underline">{s ? withRef(say(r.heading), s.id) : say(r.heading)}</span>
                  {/* a long name gives way: the file's reference always shows */}
                  {r.meta?.ref ? <span className="mt-0.5 flex min-w-0 text-[12.5px] text-muted"><span className="truncate">{r.line && say(r.line)}</span><span className="shrink-0">&nbsp;· <span className="ltr font-mono text-[12px] text-sea-600 underline decoration-sea-300 underline-offset-2">{r.meta.ref}</span></span></span>
                    : r.line && <span className="mt-0.5 block truncate text-[12.5px] text-muted">{say(r.line)}</span>}
                </Link>
                {r.kind === "answer" ? <Link href={href} className={cx(btn.primary, "px-3 py-1.5")}>{say(T_OVERVIEW_UI.answer)}<ChevronRight className="size-4 rtl:-scale-x-100" /></Link>
                  : !s || !p ? <Link href={href} className={cx(btn.secondary, "px-3 py-1.5")}>{say(T_OVERVIEW_UI.open)}<ChevronRight className="size-4 rtl:-scale-x-100" /></Link>
                  : p.primary?.kind === "submit" ? <button onClick={() => setSel({ s, key: (p.primary as { key: string }).key })} className={cx(btn.primary, "px-3 py-1.5")}><FileUp className="size-4" />{p.primary.label}</button>
                  // the broker is chosen on the shipment itself
                  : p.primary?.kind === "broker" ? <Link href={`${href}#broker`} className={cx(btn.primary, "px-3 py-1.5")}>{p.primary.label}<ChevronRight className="size-4 rtl:-scale-x-100" /></Link>
                  // a card on the file's own page (the order to answer): the file, opened at it
                  : p.primary?.kind === "link" && p.primary.href.startsWith("#") ? <Link href={`${href}${p.primary.href}`} className={cx(btn.primary, "px-3 py-1.5")}>{p.primary.label}<ChevronRight className="size-4 rtl:-scale-x-100" /></Link>
                  : <Link href={href} className={cx(btn.secondary, "px-3 py-1.5")}>{say(T_OVERVIEW_UI.open)}<ChevronRight className="size-4 rtl:-scale-x-100" /></Link>}
              </li>
            );
          })}
        </ul></div>
      )}
      {rows.length > 0 && pager}
      {sel && <SubmitModal key={sel.s.id + sel.key} s={sel.s} itemKey={sel.key} me={me} onClose={() => setSel(null)} />}
    </Card>
  );
}

/** Every live file by arrival date: where the goods are, and who the file is waiting on. */
export function Arriving({ me, block }: { me: Me; block: PageBlock }) {
  const { lang } = useT();
  const say = useSay();
  const rows = (block.rows ?? []).map((r) => ({ r, s: me.st.shipments.find((x) => x.id === r.key) })).filter((x): x is { r: (typeof x)["r"]; s: Shipment } => !!x.s);
  const { shown, top, pager } = usePages(rows, rows.length);
  return (
    <Card>
      <BlockHeader title={block.title} count={rows.length || undefined} />
      {rows.length === 0 ? <p className="px-5 py-5 text-[13.5px] text-muted">{block.line && say(block.line)}</p> : (
        <div ref={top}><ul className="@container divide-y divide-line">
          {shown.map(({ r, s }) => {
            const Icon = MODE_ICON[s.mode];
            return (
              <li key={s.id} data-row>
                <Link href={fileHref(me.ws, s.id)} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-surface-2">
                  <span className="w-14 shrink-0 text-center">
                    <span className="block text-[17px] font-semibold leading-none tabular-nums text-fg">{s.eta ? dateFormat(HOME.locale[lang], { day: "numeric", timeZone: HOME.timeZone }).format(new Date(s.eta)) : "—"}</span>
                    <span className="mt-1 block text-[12px] text-muted">{s.eta ? dateFormat(HOME.locale[lang as "en" | "ar"], { month: "short", timeZone: HOME.timeZone }).format(new Date(s.eta)) : null}</span>
                  </span>
                  <span className="min-w-0 flex-1 basis-0">
                    <span className="block truncate text-[14px] font-semibold text-fg"><bdi>{say(r.heading)}</bdi></span>
                    <PartiesLine s={s} st={me.st} self={me.org.id} className="mt-0.5" />
                    <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted"><Icon className="size-3.5 shrink-0 text-faint rtl:-scale-x-100" /><span className="truncate"><span className="ltr font-mono text-[12px]">{r.meta?.ref}</span>{r.meta?.status && <> · {say(r.meta.status)}</>}{r.meta?.extra && <> · {say(r.meta.extra)}</>}</span></span>
                    {r.more?.map((x, i) => <span key={i} className={cx("mt-0.5 line-clamp-2 text-[12.5px]", r.kind === "to fix" ? "font-medium text-fg" : "text-muted")}>{withRef(say(x), s.id)}</span>)}
                  </span>
                  {/* a narrow list (a phone, the desk's side column) puts the stage under the text, so the names keep their room */}
                  <span className="flex shrink-0 items-center gap-2 @max-md:basis-full @max-md:ps-[4.5rem] @md:flex-col @md:items-end @md:gap-1.5">{onImporterSide(s, me.org.id) ? <StageBadge s={s} /> : <PartBadge s={s} me={me} />}{s.eta && <span className="text-[12px] text-faint">{rel(s.eta, lang)}</span>}</span>
                </Link>
              </li>
            );
          })}
        </ul></div>
      )}
      {pager}
    </Card>
  );
}

/**
 * Every document still owed with a due date, across every file and from anyone, soonest first (the overdue lead): the
 * deadlines to keep an eye on, one line per file and party, so a supplier owing four documents is one line, not four. A shipping line or agent sees only its own.
 */
export function DueSoon({ me, block }: { me: Me; block: PageBlock }) {
  const { L } = useT();
  const say = useSay();
  const rows = (block.rows ?? []).map((r) => ({ r, s: me.st.shipments.find((x) => x.id === r.meta?.ref) })).filter((x): x is { r: (typeof x)["r"]; s: Shipment } => !!x.s);
  const { shown, top, pager } = usePages(rows, rows.length);
  return (
    <Card>
      {/* one line per file and party, counted as shown */}
      <BlockHeader title={block.title} count={rows.length || undefined} />
      {rows.length === 0 ? <p className="px-5 py-5 text-[13.5px] text-muted">{block.line && say(block.line)}</p> : (
        <div ref={top}><ul className="divide-y divide-line">
          {shown.map(({ r, s }) => (
            <li key={r.key} data-row>
              <Link href={`${fileHref(me.ws, s.id)}#documents`} className="block px-5 py-3 hover:bg-surface-2">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-[13px] font-medium text-fg">{say(r.heading)}<span className="font-normal text-muted"> · {L(s.goods)}</span></span>
                  <span className={cx("shrink-0 text-[12px]", r.kind === "overdue" ? "font-medium text-warn" : "text-faint")}>{r.meta?.status && say(r.meta.status)}</span>
                </span>
                {/* which file: two of a supplier's files of the same goods read alike without it (W6) */}
                <span className="mt-0.5 flex min-w-0 gap-1 text-[12.5px] text-muted"><span className="ltr shrink-0 font-mono text-[12px] text-sea-600">{s.id}</span><span className="truncate">· {r.line && say(r.line)}</span></span>
              </Link>
            </li>
          ))}
        </ul></div>
      )}
      {pager}
    </Card>
  );
}
