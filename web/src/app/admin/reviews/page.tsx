"use client";
import { useEffect, useState } from "react";
import { Eye, ScanText } from "lucide-react";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { Badge, btn, Card, CardHeader, cx, Empty, PageHeader } from "@/components/ui";
import { OrgLine, rel, useSay } from "@/components/sila/bits";
import { DocModal } from "@/components/sila/paper";
import { DOC, readField } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { useT } from "@/components/i18n-provider";
import { readAgreedWords } from "@/lib/sila/admin-words";
import { AD_REVIEWS_UI } from "@/lib/sila/admin-ui";

/**
 * Fields Sila read with low confidence, for Sila to see how its reading performs. The company that uploaded each
 * document confirms or corrects the field in its own file; nobody at Sila changes what a document says.
 */
export default function Reviews() {
  return LIVE ? <Performance /> : <Queue />;
}

type TypeStats = { type: keyof typeof DOC; mode: "shadow" | "prefill"; documents: number; agreed: number; total: number; rate: number | null; cleared: boolean };
type Stats = { on: boolean; reader: string | null; bar: number; min: number; types: TypeStats[] };

/**
 * The live product: how the reader performs per document type, measured on every document a sender states from an
 * uploaded file. Autofill reads every type onto senders' forms from the first document; the sender checks each field.
 */
function Performance() {
  const { L } = useT();
  const say = useSay();
  const [st, setSt] = useState<Stats | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => { api<Stats>("GET", "/api/reader/stats").then(setSt).catch((e: Error) => setProblem(e.message)); }, []);
  const set = (type: string, mode: "shadow" | "prefill") => api<Stats>("POST", "/api/reader/mode", { type, mode }).then(setSt).catch((e: Error) => setProblem(e.message));
  const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
  return (
    <>
      <PageHeader title={say(AD_REVIEWS_UI.autofill)} sub={st?.on ? say(AD_REVIEWS_UI.silaReadsEachUploadedDocument) : undefined} />
      {problem && <p role="alert" className="mb-3 text-[12.5px] text-bad">{problem}</p>}
      <Card>
        <CardHeader title={say(AD_REVIEWS_UI.byDocumentType)} count={st?.types.length} />
        {!st ? null : !st.on ? <Empty icon="queue" title={say(AD_REVIEWS_UI.noReaderIsOnSenders)} />
          : !st.types.length ? <Empty icon="queue" title={say(AD_REVIEWS_UI.noDocumentsMeasuredYet)} /> : (
          <ul className="divide-y divide-line">
            {st.types.map((t) => (
              <li key={t.type} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <ScanText className="size-5 shrink-0 text-sea-500" strokeWidth={1.5} />
                <div className="min-w-0 flex-1 basis-56">
                  <div className="text-[13.5px] font-semibold">{L(DOC[t.type]?.name ?? { en: t.type, ar: t.type })}</div>
                  <div className="mt-0.5 text-[12px] text-muted">{say(readAgreedWords(t.documents, t.agreed, t.total))}</div>
                </div>
                {t.rate !== null && <span className="ltr text-[13px] font-semibold tabular-nums">{pct(t.rate)}</span>}
                {t.mode === "prefill" ? <Badge tone="ok">{say(AD_REVIEWS_UI.fillsForms)}</Badge> : null}
                {t.mode === "prefill"
                  ? <button onClick={() => void set(t.type, "shadow")} className={btn.ghost} title={say(AD_REVIEWS_UI.silaKeepsReadingThisType)}>{say(AD_REVIEWS_UI.stopFillingForms)}</button>
                  : <button onClick={() => void set(t.type, "prefill")} className={btn.secondary}>{say(AD_REVIEWS_UI.fillSendersForms)}</button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function Queue() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  if (!me) return null;
  const st = me.st;
  const open = st.reviews.filter((r) => r.state === "open");
  const done = st.reviews.filter((r) => r.state !== "open");
  return (
    <>
      <PageHeader title={say(AD_REVIEWS_UI.uncertainReads)} />
      <Card>
        <CardHeader title={say(AD_REVIEWS_UI.waitingForTheSenderTo)} count={open.length} />
        {open.length === 0 ? <Empty icon="queue" title={say(AD_REVIEWS_UI.nothingWaiting)} /> : (
          <ul className="divide-y divide-line">
            {open.map((r) => {
              const d = st.docs[r.doc];
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <ScanText className="size-5 shrink-0 text-sea-500" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1 basis-64">
                    <div className="text-[13.5px] font-semibold">{L(DOC[d.type].name)} · {L(readField(r.field))}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted"><OrgLine org={st.orgs[d.submittedBy]} /> · <span className="ltr font-mono text-[12px]">{r.shipment}</span> · {rel(r.at, lang)}</div>
                  </div>
                  <span className="ltr font-mono text-[12.5px]">{r.read}</span>
                  <Badge tone={r.confidence < 65 ? "bad" : "warn"}>{r.confidence}% {say(AD_REVIEWS_UI.sure)}</Badge>
                  <button onClick={() => setView(r.doc)} aria-label={say(AD_REVIEWS_UI.viewTheDocument)} title={say(AD_REVIEWS_UI.viewTheDocument)} className={cx(btn.ghost, "px-2.5 py-1.5")}><Eye className="size-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {done.length > 0 && (
        <Card className="mt-6">
          <CardHeader title={say(AD_REVIEWS_UI.confirmedByTheSender)} count={done.length} />
          <ul className="divide-y divide-line text-[12.5px]">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-2.5">
                <span>{L(DOC[st.docs[r.doc].type].short)} · {L(readField(r.field))} · <span className="ltr font-mono">{r.value}</span>{r.state === "corrected" && <span className="text-muted"> ({say(AD_REVIEWS_UI.readAs)} <span className="ltr font-mono">{r.read}</span>)</span>}</span>
                <span className="flex items-center gap-2"><OrgLine org={st.orgs[st.docs[r.doc].submittedBy]} className="text-muted" /><Badge tone={r.state === "corrected" ? "warn" : "ok"}>{r.state === "corrected" ? say(AD_REVIEWS_UI.corrected) : say(AD_REVIEWS_UI.confirmed)}</Badge></span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <DocModal docId={view} st={st} onClose={() => setView(null)} />
    </>
  );
}
