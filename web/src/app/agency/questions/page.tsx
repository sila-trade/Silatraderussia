"use client";
import Link from "next/link";
import { useState } from "react";
import { ShieldQuestion } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { QuestionReplies } from "@/components/sila/questions";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { agencyFiles } from "@/lib/sila/agency";
import { agenciesAct } from "@/lib/sila/env";
import { docOn, questionTexts } from "@/lib/sila/catalog";
import { useMe, type Me } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { AG_QUESTIONS_UI } from "@/lib/sila/agency-ui";
import { useSay } from "@/components/sila/bits";

/** The agency's questions across its files, open first, with the answers from the importer's side. */
export default function AgencyQuestions() {
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  // (agencies only view on Sila: their questions are asked in their own system)
  if (!agenciesAct()) return <PageHeader title={say(AG_QUESTIONS_UI.questions)} sub={say(AG_QUESTIONS_UI.yourDeskShowsEachFile)} />;
  return <Questions me={me} />;
}

function Questions({ me }: { me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const st = me.st;
  const [find, setFind] = useState("");
  const all = agencyFiles(st, me.org).flatMap((s) => s.customs.questions.filter((q) => q.org === me.org.id).map((q) => ({ s, q })))
    .sort((a, b) => Number(b.q.state === "open") - Number(a.q.state === "open") || b.q.at.localeCompare(a.q.at));
  // (a question found by its file, the goods, the invoice, the document asked, or its words, answer and replies)
  const rows = all.filter(({ s, q }) => found(find, ...questionTexts(s, q)));
  const { shown, top, pager } = usePages(rows, `${all.length}|${find}`);
  return (
    <>
      <PageHeader title={say(AG_QUESTIONS_UI.questions)} />
      {all.length > 0 && <div className="mb-4"><SearchBox value={find} onChange={setFind} placeholder={say(AG_QUESTIONS_UI.searchByFileGoodsDocument)} /></div>}
      <Card>
        {rows.length === 0 ? <Empty icon="inbox" title={find.trim() ? say(AG_QUESTIONS_UI.nothingFound) : say(AG_QUESTIONS_UI.noQuestions)} sub={say(AG_QUESTIONS_UI.askFromAFileS)} /> : (
          <><div ref={top}><ul className="divide-y divide-line">
            {shown.map(({ s, q }) => (
              <li key={q.id} data-row className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <ShieldQuestion className="size-4 text-mark" />
                  <Link href={`/agency/file/?id=${s.id}#questions`} className="ltr font-mono text-[12px] text-accent-text hover:underline">{s.id}</Link>
                  <span>· {L(s.goods)} · {L(st.people[q.by]?.name ?? { en: "", ar: "" })} · {fmtDate(q.at, lang, true)}</span>
                  {q.type && <span className="text-faint">· {L(docOn(s, q.type, "short"))}</span>}
                  <Badge tone={q.state === "open" ? "warn" : "ok"} className="ms-auto">{q.state === "open" ? say(AG_QUESTIONS_UI.open) : say(AG_QUESTIONS_UI.answered)}</Badge>
                </div>
                <p className="mt-1.5 text-[13.5px]">{L(q.text)}</p>
                <QuestionReplies q={q} st={st} s={s} />
              </li>
            ))}
          </ul></div>{pager}</>
        )}
      </Card>
    </>
  );
}
