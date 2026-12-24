"use client";
import Link from "next/link";
import { useState } from "react";
import { ShieldQuestion } from "lucide-react";
import { useSay } from "@/components/sila/bits";
import { ALL_POSTS, sharedAt } from "@/components/sila/customs";
import { Card, Empty, PageHeader, TabBar, useHashTab } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { questionTexts } from "@/lib/sila/catalog";
import { customsQuestions } from "@/lib/sila/list-page";
import { useMe } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { useT } from "@/components/i18n-provider";
import { QuestionReplies } from "@/components/sila/questions";
import { CUSTOMS_QUESTIONS_UI } from "@/lib/sila/customs-ui";
import { questionOpen } from "@/lib/sila/rows";

/** Questions this post sent to the importer's side, open first. Answers come back inside Sila, often with the document. */
export default function CustomsQuestions() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  // the list as its model has it (list-page.ts customsQuestions): those waiting on the importer's side, those answered
  const list = customsQuestions(me?.st ?? ({ shipments: [], orgs: {} } as never), me ? sharedAt(me.st, ALL_POSTS) : []), all = list.data.all;
  // opens on the questions still waiting on a broker, or on the answers when none are
  const { tab, go, bar } = useHashTab(["open", "answered"] as const, list.data.first);
  const [find, setFind] = useState("");
  // (a question found by its file, the goods, the invoice, the document asked, or its words, answer and replies)
  const inTab = all.filter(({ q }) => (questionOpen(q)) === (tab === "open")), tabRows = list.rows(tab);
  const rows = inTab.map((x, i) => ({ ...x, row: tabRows[i] })).filter(({ s, q }) => found(find, ...questionTexts(s, q)));
  const { shown, top, pager } = usePages(rows, `${tab}|${find}`);
  if (!me) return null;
  const st = me.st;
  return (
    <>
      <PageHeader title={say(list.title)} sub={say(list.sub)} />
      {all.length > 0 && <div className="mb-4"><SearchBox value={find} onChange={setFind} placeholder={say(CUSTOMS_QUESTIONS_UI.searchByFileGoodsDocument)} /></div>}
      <TabBar barRef={bar} label={say(list.title)} value={tab} onChange={go} items={list.tabs.map((t) => ({ value: t.value, label: say(t.label), count: t.count, tone: t.warn ? "warn" as const : undefined }))} />
      <Card>
        {rows.length === 0 ? <Empty icon="inbox" title={find.trim() ? say(CUSTOMS_QUESTIONS_UI.nothingFound) : say(list.empty(tab))} sub={say(list.hint)} /> : (
          <><div ref={top}><ul className="divide-y divide-line">
            {shown.map(({ s, q, row }) => (
              <li key={q.id} data-row>
                <Link href={`/customs/pack/?id=${s.id}#questions`} className="block px-5 py-4 hover:bg-surface-2">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                    <ShieldQuestion className="size-4 text-mark" />
                    <span className="ltr font-mono text-[12px]">{s.id}</span>
                    <span>· {L(s.goods)}</span>
                    {row.about && <span className="text-faint">· {L(row.about)}</span>}
                    <span>· {L(st.people[q.by]?.name ?? { en: "" })} · {fmtDate(q.at, lang, true)}</span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] text-fg">{L(q.text)}</p>
                  <QuestionReplies q={q} st={st} s={s} />
                </Link>
              </li>
            ))}
          </ul></div>{pager}</>
        )}
      </Card>
    </>
  );
}
