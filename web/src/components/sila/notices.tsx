"use client";
import Link from "next/link";
import { useState } from "react";
import { Bell } from "lucide-react";
import { btn, Card, cx, PageHeader } from "@/components/ui";
import { useT } from "@/components/i18n-provider";
import { fmtDate } from "@/lib/format";
import { said } from "@/lib/sila/msg";
import { useMe } from "@/lib/sila/me";
import { markRead, noticesFor } from "@/lib/sila/store";
import type { Notice } from "@/lib/sila/types";

/**
 * Every notice Sila gave the person, in their workspace (the owner, 21 December: what isn't e-mailed is told here, the
 * bell holding the latest): the unread first, the read ones on demand.
 */
export function NoticesPage() {
  const me = useMe();
  const { L, lang } = useT();
  const [shown, setShown] = useState(false);
  if (!me) return null;
  const list = noticesFor(me.st, me.ws, me.org.id, me.person);
  const unread = list.filter((n) => !n.read), read = list.filter((n) => n.read);
  const row = (n: Notice) => (
    <li key={n.id}>
      <Link href={n.href} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
        <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-sea-400")} />
        <span className="min-w-0">
          <span className="block text-[13.5px] font-medium">{L(n.title)}</span>
          <span className="block text-[12.5px] text-muted">{L(n.body)}</span>
          <span className="mt-1 block text-[12px] text-faint">{fmtDate(n.at, lang, true)}</span>
        </span>
      </Link>
    </li>
  );
  return (
    <>
      <PageHeader title={said(lang, "shell.notifications")} sub={said(lang, "shell.newCount", { n: { code: String(unread.length) } })}
        actions={unread.length ? <button onClick={() => markRead(me.ws, me.org.id, me.person.id)} className={btn.secondary}>{said(lang, "shell.markAllRead")}</button> : undefined} />
      <Card className="overflow-hidden p-0">
        {unread.length
          ? <ul className="divide-y divide-line">{unread.map(row)}</ul>
          : <p className="flex items-center gap-2 px-4 py-6 text-sm text-muted"><Bell className="size-4" />{said(lang, "shell.nothingNew")}</p>}
      </Card>
      {read.length > 0 && (
        <div className="mt-4">
          <button onClick={() => setShown(!shown)} className="text-[13px] font-medium text-accent-text">
            {shown ? said(lang, "shell.hideRead") : said(lang, "shell.showRead", { n: { code: String(read.length) } })}
          </button>
          {shown && <Card className="mt-2 overflow-hidden p-0"><ul className="divide-y divide-line">{read.map(row)}</ul></Card>}
        </div>
      )}
    </>
  );
}
