"use client";
import { useState } from "react";
import { BadgeCheck, CircleAlert, Eye, FileUp, RefreshCcw } from "lucide-react";
import Link from "next/link";
import { useT } from "@/components/i18n-provider";
import { OrgLine, rel, useNow, useSay } from "@/components/sila/bits";
import { DocModal } from "@/components/sila/paper";
import { PaperUpload } from "@/components/sila/paper-upload";
import { Badge, btn, Card, CardHeader, cx, Empty, PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { papersPage } from "@/lib/sila/papers-page";
import { Cites } from "@/components/sila/law";
import type { DocType } from "@/lib/sila/types";
import { T_PAPERS_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";

// (one row for every paper, given or still to add: the name, its state, and its buttons in a column of their own on the
// right, the same width on every row and never wrapped, so they line up: the owner, c33)
const ROW = "grid grid-cols-1 items-center gap-x-4 gap-y-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto_15rem]";
const ACTIONS = "flex shrink-0 items-center gap-2 whitespace-nowrap sm:justify-end";

/**
 * The company's papers: given when it registered, kept on its account, used by every shipment, its broker and
 * customs' checks from there; expiry is watched, and a renewed one replaces the old for the open shipments.
 */
export default function Papers() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  const [adding, setAdding] = useState<DocType | null>(null);
  const now = useNow();
  if (!me) return null;
  const st = me.st;
  // the page as its model has it (papers-page.ts papersPage): each paper and where it stands, those still to add, how
  // Sila verified the company, and who uses them
  const page = papersPage(st, me.org, me.ws, now);
  return (
    <>
      <PageHeader title={say(page.title)} sub={say(page.sub)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title={say(T_PAPERS_UI.onYourAccount)} count={page.papers.length} />
          {page.papers.length === 0 && !page.missing.length ? <Empty icon="archive" title={say(page.empty)} /> : (
            <ul className="divide-y divide-line">
              {page.papers.map((p) => (
                  <li key={p.data.doc} className={ROW}>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{L(p.name)}</div>
                      <div className="mt-0.5 text-[12px] text-muted">{p.issuer ? <>{L(p.issuer)} · </> : null}<span className="ltr">{st.papers.find((x) => x.doc === p.data.doc)?.number}</span></div>
                      {p.upload && <div className="mt-0.5 text-[12px] text-warn">{say(p.upload)}</div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {p.status && <Badge tone={p.data.tone}>{say(p.status)}</Badge>}
                      {p.data.soon && p.data.until && <span className="text-[12px] text-warn">{rel(p.data.until, lang)}</span>}
                    </div>
                    <div className={ACTIONS}>
                      {!p.data.fileless && <button onClick={() => setView(p.data.doc)} aria-label={say(UI.view)} title={say(UI.view)} className={cx(btn.ghost, "px-2.5 py-1.5")}><Eye className="size-4" /></button>}
                      {p.data.fileless
                        ? <button onClick={() => setAdding(p.data.type)} className={cx(btn.primary, "px-3 py-1.5")}><FileUp className="size-4" />{say(T_PAPERS_UI.upload)}</button>
                        : <button onClick={() => setAdding(p.data.type)} className={cx(btn.secondary, "px-3 py-1.5")}><RefreshCcw className="size-4" />{say(T_PAPERS_UI.uploadRenewed)}</button>}
                    </div>
                  </li>
              ))}
              {page.missing.map((m) => (
                <li key={m.data.type} className={ROW}>
                  <div className="min-w-0"><div className="text-[14px] font-semibold">{L(m.name)}</div>{m.data.basis && <div className="mt-0.5 text-[12px] text-muted">{say(T_PAPERS_UI.askedUnder)} <Cites cs={m.data.basis} /></div>}</div>
                  <div />
                  <div className={ACTIONS}>{m.data.verify
                    ? <Link href="/trade/settings" className={cx(btn.primary, "px-3 py-1.5")}><BadgeCheck className="size-4" />{say(T_PAPERS_UI.verifyCompany)}</Link>
                    : <button onClick={() => setAdding(m.data.type)} className={cx(btn.primary, "px-3 py-1.5")}><FileUp className="size-4" />{say(T_PAPERS_UI.add)}</button>}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="space-y-6">
          {page.verified && <Card>
            <CardHeader title={say(page.verified.title)} action={page.verified.ok ? <BadgeCheck className="size-5 text-sea-500" /> : <CircleAlert className="size-5 text-warn" />} />
            <p className="px-5 py-4 text-[12.5px] leading-relaxed text-muted">{say(page.verified.line)}</p>
          </Card>}
          {page.brokers.length > 0 && (
            <Card>
              <CardHeader title={say(T_PAPERS_UI.yourBrokerSeesThese)} />
              <ul className="divide-y divide-line">{page.brokers.map((m) => <li key={m.data.org} className="px-5 py-3 text-[13px]"><OrgLine org={st.orgs[m.data.org]} /><div className="text-[12px] text-muted">{say(m.since)}</div></li>)}</ul>
            </Card>
          )}
          {page.used && <p className="px-1 text-[12.5px] text-muted">{say(page.used)}</p>}
        </div>
      </div>
      <DocModal docId={view} st={st} onClose={() => setView(null)} />
      {adding && <PaperUpload me={me} type={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
