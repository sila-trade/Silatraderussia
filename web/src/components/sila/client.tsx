"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, FileUp, Wrench } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { btn, cx } from "@/components/ui";
import { POSTS } from "@/lib/sila/catalog";
import { dueOf, hasArrived, isOpen, isOverdue, leavesFrom } from "@/lib/sila/engine";
import type { Me } from "@/lib/sila/me";
import type { ChecklistItem, Shipment } from "@/lib/sila/types";
import { MODE_ICON, notYet, rel, StageBadge, submitWhy, useNow, useSay } from "./bits";
import { dueWords, issuedByWords, pastFilesWords } from "@/lib/sila/broker-words";
import { brokerNextStep } from "@/lib/sila/broker-words";
import { laterWords } from "@/lib/sila/item-words";

const TONE = { neutral: "text-muted", warn: "text-warn", bad: "text-bad", ok: "text-ok", mark: "text-mark" } as const;
import { openFor } from "@/lib/sila/policy";
import { T_CLIENT_UI } from "@/lib/sila/trade-ui";
import { rowReason, sentBack, toAskOf } from "@/lib/sila/rows";

/** A client's files: the open ones with what each still needs, and the past ones folded away (open when nothing else is). */
export function ClientFiles({ me, files, onSubmit }: { me: Me; files: Shipment[]; onSubmit: (file: string, key: string) => void }) {
  const say = useSay();
  const open = files.filter((s) => openFor(me.st, s, me.org.id));
  const done = files.filter((s) => !openFor(me.st, s, me.org.id));
  const [showDone, setShowDone] = useState(open.length === 0);
  return (
    <>
      {open.length === 0 && <p className="px-5 py-4 text-[13px] text-muted">{say(T_CLIENT_UI.noOpenFiles)}</p>}
      <ul className="divide-y divide-line">
        {open.map((s) => <FileRow key={s.id} me={me} s={s} onSubmit={onSubmit} />)}
      </ul>
      {done.length > 0 && (
        <div className="border-t border-line">
          <button onClick={() => setShowDone(!showDone)} aria-expanded={showDone} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-[12.5px] font-medium text-muted hover:text-fg">
            {say(pastFilesWords(done.length))}<ChevronDown className={cx("size-4 transition", showDone && "rotate-180")} />
          </button>
          {showDone && <ul className="divide-y divide-line border-t border-line">{done.map((s) => <FileRow key={s.id} me={me} s={s} onSubmit={onSubmit} />)}</ul>}
        </div>
      )}
    </>
  );
}

function FileRow({ me, s, onSubmit }: { me: Me; s: Shipment; onSubmit: (file: string, key: string) => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const st = me.st;
  const Icon = MODE_ICON[s.mode];
  const items = s.checklist.filter(isOpen);
  const groups = new Map<string, ChecklistItem[]>();
  for (const it of items) groups.set(it.owner, [...(groups.get(it.owner) ?? []), it]);
  const order = [...groups.keys()].sort((a, b) => Number(b === me.org.id) - Number(a === me.org.id));
  const n = brokerNextStep(s, st, me.org.id);
  const href = `/broker/file/?id=${s.id}`;
  return (
    <li className="px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <Link href={href} className="group min-w-0">
          <div className="text-[14px] font-semibold leading-snug text-fg group-hover:underline">{L(s.goods)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">
            <span className="ltr font-mono text-[12px]">{s.id}</span><span className="text-faint">·</span>
            <Icon className="size-3.5 text-faint" /><span>{L(leavesFrom(s))} <span className="inline-block text-faint rtl:-scale-x-100">→</span> {L(POSTS[s.post].name)}</span>
            <span className="text-faint max-sm:hidden">·</span><span className="max-sm:basis-full">{!s.eta ? say(T_CLIENT_UI.arrivalUnknown) : <>{say(hasArrived(s) ? T_CLIENT_UI.arrived : T_CLIENT_UI.arrives)} {rel(s.eta, lang)}</>}</span>
          </div>
        </Link>
        <StageBadge s={s} className="shrink-0" />
      </div>

      {order.length > 0 ? (
        <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-[12.5px] sm:grid-cols-[11rem_minmax(0,1fr)]">
          {order.map((owner) => {
            const mine = owner === me.org.id;
            return (
              <div key={owner} className="contents">
                <dt className={cx("pt-0.5 font-semibold", mine && groups.get(owner)!.some((it) => !notYet(st, s, it, now)) ? "text-warn" : "text-fg")}>{mine ? say(T_CLIENT_UI.fromYou) : <>{say(T_CLIENT_UI.from)} {L(st.orgs[owner]?.short ?? { en: owner, ar: owner })}</>}</dt>
                <dd className="min-w-0">
                  <ul className="space-y-1.5">
                    {groups.get(owner)!.map((it) => {
                      const late = isOverdue(it, now), fix = sentBack(it), wait = notYet(st, s, it, now);
                      return (
                        <li key={it.key} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="min-w-0 text-fg">{L(it.label)}{toAskOf(it) && st.orgs[toAskOf(it)!] && <span className="text-muted"> · {say(issuedByWords(st.orgs[toAskOf(it)!].short))}</span>}</span>
                          {fix && <span className="inline-flex items-center gap-1 rounded-md bg-bad-soft px-1.5 py-0.5 text-[12px] font-medium text-bad"><Wrench className="size-3" />{say(T_CLIENT_UI.toCorrect)}</span>}
                          {(wait || late || dueOf(it)) && <span className={cx(late ? "font-medium text-warn" : "text-faint")}>{wait ? laterWords(it, s, st, true)[lang] : late ? say(T_CLIENT_UI.overdue) : say(dueWords({ en: rel(dueOf(it), "en"), ar: rel(dueOf(it), "ar"), ru: rel(dueOf(it), "ru") }))}</span>}
                          {mine && !wait && !submitWhy(st, s, me.actor, it) && <button onClick={() => onSubmit(s.id, it.key)} className={cx(btn.primary, "ms-auto px-2.5 py-1 text-[12px]")}><FileUp className="size-3.5" />{fix ? say(T_CLIENT_UI.sendACorrection) : say(T_CLIENT_UI.submit)}</button>}
                          {fix && rowReason(it) && <span className="basis-full text-[12px] text-bad">{L(rowReason(it)!)}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <div className={cx("mt-2.5 text-[12.5px] font-medium", TONE[n.tone])}>{L(n.text)}</div>
      )}
    </li>
  );
}
