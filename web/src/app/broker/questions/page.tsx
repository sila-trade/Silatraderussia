"use client";
import Link from "next/link";
import { useState } from "react";
import { MessageSquareReply, ShieldQuestion } from "lucide-react";
import { Badge, btn, Card, cx, Empty, field, PageHeader } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { fmtDate } from "@/lib/format";
import { questionTexts } from "@/lib/sila/catalog";
import { brokerQuestions } from "@/lib/sila/list-page";
import { useMe, type Me } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { AttachDoc, QuestionReplies } from "@/components/sila/questions";
import { replyQuestion } from "@/lib/sila/store";
import { useT } from "@/components/i18n-provider";
import { BROKER_QUESTIONS_UI } from "@/lib/sila/broker-ui";
import { questionOpen } from "@/lib/sila/rows";

/** Questions from customs officers and the agencies across this brokerage's files. Answer in words, or the owner submits the document. */
export default function BrokerQuestions() {
  const me = useMe();
  return me ? <Questions me={me} /> : null;
}

function Questions({ me }: { me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const [reply, setReply] = useState<Record<string, string>>({});
  const [attach, setAttach] = useState<Record<string, string>>({});
  const st = me.st;
  const [find, setFind] = useState("");
  // the list as its model has it (list-page.ts brokerQuestions): open first, each one's state and what it waits on
  const list = brokerQuestions(st, me.org.id), all = list.data.all;
  // (a question found by its file, the goods, the invoice, the document asked, or its words, answer and replies)
  const rows = all.map((x, i) => ({ ...x, row: list.rows[i] })).filter(({ s, q }) => found(find, ...questionTexts(s, q)));
  const { shown, top, pager } = usePages(rows, `${all.length}|${find}`);
  return (
    <>
      <PageHeader title={say(list.title)} />
      {all.length > 0 && <div className="mb-4"><SearchBox value={find} onChange={setFind} placeholder={say(BROKER_QUESTIONS_UI.searchByFileGoodsDocument)} /></div>}
      <Card>
        {rows.length === 0 ? <Empty icon="inbox" title={find.trim() ? say(BROKER_QUESTIONS_UI.nothingFound) : say(list.empty)} /> : (
          <><div ref={top}><ul className="divide-y divide-line">
            {shown.map(({ s, q, row }) => {
              // a document asked for: the document answers it; words here are a reply to the officer
              const owed = row.data.owed;
              return (
                <li key={q.id} data-row className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                    <ShieldQuestion className="size-4 text-mark" />
                    <Link href={`/broker/file/?id=${s.id}`} className="ltr font-mono text-[12px] text-accent-text hover:underline">{s.id}</Link>
                    <span>· {L(s.goods)} · {L(st.people[q.by]?.name ?? { en: "", ar: "" })}{say(BROKER_QUESTIONS_UI.text)}{row.asker && L(row.asker)} · {fmtDate(q.at, lang, true)}</span>
                    {row.about && <span className="text-faint">· {L(row.about)}</span>}
                    {row.state && <Badge tone={row.data.open ? "warn" : "ok"} className="ms-auto">{say(row.state)}</Badge>}
                  </div>
                  <p className="mt-1.5 text-[13.5px]">{L(q.text)}</p>
                  {row.waiting && <p className="mt-1 text-[12px] text-muted">{say(row.waiting)}{row.due && <> · {say(row.due)}</>}</p>}
                  <QuestionReplies q={q} st={st} s={s} />
                  {questionOpen(q) && (
                    <div className="mt-2 flex gap-2">
                      <input value={reply[q.id] ?? ""} onChange={(e) => setReply({ ...reply, [q.id]: e.target.value })} placeholder={owed ? say(BROKER_QUESTIONS_UI.reply) : say(BROKER_QUESTIONS_UI.answerInWords)} className={cx(field, "py-2")} />
                      <AttachDoc s={s} st={st} org={me.org.id} value={attach[q.id] ?? ""} onChange={(id) => setAttach({ ...attach, [q.id]: id })} />
                      <button disabled={!reply[q.id]?.trim()} onClick={() => { const v = reply[q.id].trim(); replyQuestion(me.actor, s.id, q.id, { en: v, ar: v }, attach[q.id] || undefined); setReply({ ...reply, [q.id]: "" }); setAttach({ ...attach, [q.id]: "" }); }} className={cx(owed ? btn.secondary : btn.primary, "py-2")}><MessageSquareReply className="size-4" />{owed ? say(BROKER_QUESTIONS_UI.reply) : say(BROKER_QUESTIONS_UI.answer)}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul></div>{pager}</>
        )}
      </Card>
    </>
  );
}
