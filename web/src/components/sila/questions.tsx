"use client";
import { useState } from "react";
import { Paperclip, Send, ShieldQuestion } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { docOn } from "@/lib/sila/catalog";
import { currentDocs, seesDoc } from "@/lib/sila/view";
import type { Me } from "@/lib/sila/me";
import { answerQuestion, askDocuments, askQuestion, replyQuestion } from "@/lib/sila/store";
import { customsQuestions, isOpen } from "@/lib/sila/engine";
import { canReplyQuestion } from "@/lib/sila/policy";
import type { DocType, Shipment, State } from "@/lib/sila/types";
import { askableDocs } from "@/lib/sila/customs-card";
import { askSendWords } from "@/lib/sila/customs-words";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, cx, field, Select } from "../ui";
import { AnswerBy, byOf, useSay } from "./bits";
import { DocModal } from "./paper";
import { uploadForAnswerWords } from "@/lib/sila/doc-words";
import { AddDocument } from "./add-document";
import { questionsCard, type QuestionsCard } from "@/lib/sila/own-cards";
import { QUESTIONS_UI } from "@/lib/sila/customs-ui";
import { UI } from "@/lib/sila/ui-words";
import { questionMessages, questionOpen, rowQuestion } from "@/lib/sila/rows";

/**
 * Questions from customs and the agencies on a file, each a conversation: the officer asks, the importer or its broker
 * answers in words, and either side replies until it is settled. A document is asked for where its problem shows (the
 * export declaration, an agency's missing certificate): that adds it to the checklist of whoever owes it, and the
 * document answers the question once it is shared. Customs and each agency see their own; the importer's side sees
 * all, with who asked.
 */
/**
 * A document on the file to send with an answer (the owner, 1 November: an answer carries one): any the answering side
 * sees; one not on the file yet is added to it first, under Documents.
 */
export function AttachDoc({ s, st, org, value, onChange }: { s: Shipment; st: State; org: string; value: string; onChange: (id: string) => void }) {
  const { L } = useT();
  const say = useSay();
  // (each document's latest version: an earlier one it replaced isn't offered under the same name, D255)
  const docs = currentDocs(st, s).filter((d) => seesDoc(st, s, org, d));
  if (!docs.length) return null;
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label={say(QUESTIONS_UI.sendADocumentWithIt)} className={cx(field, "w-auto max-w-[16rem] shrink-0 py-2")}>
      <option value="">{say(QUESTIONS_UI.noDocument)}</option>
      {docs.map((d) => <option key={d} value={d}>{L(docOn(s, st.docs[d].type))}{st.docs[d].number ? ` · ${st.docs[d].number}` : ""}</option>)}
    </Select>
  );
}

export function Questions({ s, me, card }: { s: Shipment; me: Me; card?: QuestionsCard }) {
  const { L, lang } = useT();
  const say = useSay();
  const [text, setText] = useState("");
  // the documents the officer asks for with it, and the day to answer by (its own to give)
  const [asking, setAsking] = useState<DocType[]>([]);
  const [by, setBy] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const [attach, setAttach] = useState<Record<string, string>>({});
  const [viewing, setViewing] = useState<string | null>(null);
  // a document not on the file yet, uploaded for an answer: the question it is for, and the documents already there, so
  // the one it adds is picked for the answer once it is on the file (the owner, 8 November: Y11, the sales contract)
  const [upload, setUpload] = useState<{ qid: string; had: string[]; open: boolean } | null>(null);
  const seen = currentDocs(me.st, s).filter((d) => seesDoc(me.st, s, me.org.id, d));
  const added = upload && !upload.open ? seen.find((d) => !upload.had.includes(d)) : undefined;
  /** the document going with an answer: the one picked, else the one just uploaded for it */
  const picked = (qid: string) => attach[qid] || (upload?.qid === qid && added ? added : "");
  const gov = me.ws === "customs" || me.ws === "agency";
  // (the card as the page model has it: own-cards.ts questionsCard)
  const c = card ?? questionsCard(me.st, s, me.org.id, me.ws);
  const byId = new Map(customsQuestions(s).map((q) => [q.id, q]));
  const qs = c.rows.map((r) => byId.get(r.data.id)!);
  const person = (id: string) => L(me.st.people[id]?.name ?? { en: "—", ar: "—" });
  const asker = (q: (typeof qs)[number]) => (q.org ? L(me.st.orgs[q.org]?.short ?? { en: "", ar: "" }) : say(QUESTIONS_UI.customs));
  const send = (qid: string) => { const v = reply[qid]?.trim(); if (!v) return; replyQuestion(me.actor, s.id, qid, { en: v, ar: v }, picked(qid) || undefined); setReply({ ...reply, [qid]: "" }); setAttach({ ...attach, [qid]: "" }); if (upload?.qid === qid) setUpload(null); };
  // a document asked for is the importer's side to give, or to answer another way (an inspection in Kuwait): the answer
  // settles the request, and the one who asked decides what follows
  const answer = (qid: string) => { const v = reply[qid]?.trim(); if (!v) return; answerQuestion(me.actor, s.id, qid, { en: v, ar: v }); setReply({ ...reply, [qid]: "" }); };

  return (
    <Card id="questions">
      <DocModal docId={viewing} st={me.st} me={me} onClose={() => setViewing(null)} />
      {!gov && <AddDocument s={s} me={me} open={!!upload?.open} onClose={() => setUpload((u) => (u ? { ...u, open: false } : u))} />}
      <div className="border-b border-line px-5 py-3.5">
        <h2 className="text-[15px] font-semibold">{say(c.title)}{c.count && <span className="ms-2 font-normal text-faint">{say(c.count)}</span>}</h2>
      </div>
      <ul className="divide-y divide-line">
        {qs.map((q, n) => {
          const row = c.rows[n];
          // the conversation: the question, then each reply (an answer from before the conversation counts as the first)
          const said = questionMessages(q).map((m) => ({ ...m, gov: m.asker }));
          return (
            <li key={q.id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                <ShieldQuestion className="size-4 text-mark" />
                {row.asker && <span className="font-medium text-fg">{L(row.asker)}</span>}
                {row.about && <span>{gov ? "" : "· "}{say(row.about)}</span>}
                <Badge tone={questionOpen(q) ? "warn" : "ok"} className="ms-auto">{say(row.state)}</Badge>
              </div>
              <ol className="mt-2 space-y-1.5">
                {said.map((m, i) => (
                  <li key={i} className={cx("max-w-[92%] rounded-lg px-3 py-2 text-[13px]", m.gov ? "bg-mark-soft/60" : "ms-auto bg-ice-100")}>
                    <div className="text-[11.5px] text-muted"><span className="font-medium text-fg">{person(m.by)}</span>{m.gov ? ` · ${asker(q)}` : ""} · {fmtDate(m.at, lang, true)}</div>
                    <p className="mt-0.5 whitespace-pre-line text-fg">{L(m.text)}</p>
                    {m.doc && me.st.docs[m.doc] && <p className="mt-1 text-[12.5px]">{L(docOn(s, me.st.docs[m.doc].type))} <span className="ltr font-mono text-muted">{me.st.docs[m.doc].number}</span> <button type="button" onClick={() => setViewing(m.doc!)} className="font-medium text-sea-600 hover:underline">{say(UI.view)}</button></p>}
                  </li>
                ))}
              </ol>
              {canReplyQuestion(me.st, me.actor, s, q) && (
                <form onSubmit={(e) => { e.preventDefault(); send(q.id); }} className="mt-2.5 flex gap-2">
                  <input value={reply[q.id] ?? ""} onChange={(e) => setReply({ ...reply, [q.id]: e.target.value })} aria-label={say(QUESTIONS_UI.reply)}
                    placeholder={gov ? say(QUESTIONS_UI.reply) : q.type ? say(QUESTIONS_UI.replyOrSendTheDocument) : say(QUESTIONS_UI.yourAnswer)} className={cx(field, "py-2")} />
                  {!gov && <AttachDoc s={s} st={me.st} org={me.org.id} value={picked(q.id)} onChange={(id) => { setAttach({ ...attach, [q.id]: id }); if (upload?.qid === q.id) setUpload(null); }} />}
                  {!gov && <button type="button" onClick={() => setUpload({ qid: q.id, had: seen, open: true })} title={L(uploadForAnswerWords.hint)} className={cx(btn.secondary, "shrink-0 py-2")}><Paperclip className="size-4" />{L(uploadForAnswerWords.button)}</button>}
                  <button disabled={!reply[q.id]?.trim()} className={cx(btn.primary, "py-2")}><Send className="size-4 rtl:-scale-x-100" />{say(QUESTIONS_UI.send)}</button>
                  {!gov && questionOpen(q) && s.checklist.some((i) => rowQuestion(i) === q.id && isOpen(i)) && (
                    <button type="button" disabled={!reply[q.id]?.trim()} onClick={() => answer(q.id)} className={cx(btn.secondary, "shrink-0 py-2")}>{say(QUESTIONS_UI.answerWithoutIt)}</button>
                  )}
                </form>
              )}
            </li>
          );
        })}
      </ul>
      {gov && (
        <div className="space-y-2 border-t border-line px-5 py-4">
          <div className="text-[13px] font-semibold">{say(QUESTIONS_UI.askTheImporterAndIts)}</div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={say(QUESTIONS_UI.eGTheInvoiceDoesn)} className={field} />
          <div>
            <div className="mb-1.5 text-[12.5px] text-muted">{say(QUESTIONS_UI.documentsToSendWithThe)}</div>
            <div className="flex flex-wrap gap-1.5">
              {askableDocs(s).map((t) => {
                const on = asking.includes(t);
                return <button key={t} type="button" aria-pressed={on} onClick={() => setAsking(on ? asking.filter((x) => x !== t) : [...asking, t])}
                  className={cx("rounded-full border px-2.5 py-1 text-[12px]", on ? "border-accent bg-accent-soft text-accent-text" : "border-line text-muted hover:text-fg")}>{L(docOn(s, t, "short"))}</button>;
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
            {asking.length > 0 && <AnswerBy id="ask-by" value={by} onChange={setBy} />}
            <button disabled={!text.trim()} onClick={() => {
              const v = { en: text.trim(), ar: text.trim() };
              if (asking.length) askDocuments(me.actor, s.id, asking.map((type) => ({ type, text: v })), byOf(by)); else askQuestion(me.actor, s.id, v);
              setText(""); setAsking([]); setBy("");
            }} className={btn.primary}>
              <Send className="size-4 rtl:-scale-x-100" />{say(askSendWords(asking.length))}
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** The replies to a question, in order, as the question lists show them under it (rows.ts questionMessages). */
export function QuestionReplies({ q, st, s }: { q: Parameters<typeof questionMessages>[0]; st: { people: Record<string, { name: { en: string; ar: string; ru?: string } }>; docs: Record<string, { type: DocType; number?: string }> }; s: Shipment }) {
  const { L } = useT();
  return (<>{questionMessages(q).slice(1).map((m, i) => (
    <p key={i} className={cx("mt-1.5 rounded-xl px-3 py-2 text-[12.5px]", m.asker ? "bg-mark-soft/60" : "bg-ok-soft")}>
      <span className={cx("font-medium", m.asker ? "text-fg" : "text-ok")}>{L(st.people[m.by]?.name ?? { en: "", ar: "" })}:</span> {L(m.text)}
      {m.doc && st.docs[m.doc] && <span className="text-muted"> · {L(docOn(s, st.docs[m.doc].type))} <span className="ltr font-mono">{st.docs[m.doc].number}</span></span>}
    </p>))}</>);
}
