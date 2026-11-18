"use client";
import { useState } from "react";
import Link from "next/link";
import { FileDown, ShieldCheck, X } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { docOn } from "@/lib/sila/catalog";
import type { State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Paper, PrintDocs } from "./paper";
import { LIVE } from "@/lib/mode";
import { Original } from "../live/original";
import { download } from "@/lib/live/api";
import { T_DOC_INLINE_UI } from "@/lib/sila/trade-ui";
import { useSay } from "@/components/sila/bits";
import { versionWords } from "@/lib/sila/doc-words";

/**
 * A document shown where it is discussed: embedded under the line that reads it, as its sender uploaded it, with who
 * sent it, a download, and the public check of its fingerprint.
 */
export function DocInline({ id, st, onClose }: { id: string; st: State; onClose?: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  // a counter, so every tap prints again even where the browser never says the last print finished
  const [printing, setPrinting] = useState(0);
  const doc = st.docs[id];
  if (!doc) return null;
  const s = st.shipments.find((x) => x.id === doc.shipment);
  // the document as its sender uploaded it, stamps and all; one made in Sila as Sila lays it out
  const original = LIVE && !!doc.file?.sha256;
  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-line bg-[linear-gradient(180deg,#f3f7fc,#e8eff8)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-white/80 px-3.5 py-2 text-[12px]">
        <span className="min-w-0 flex-1 text-muted"><span className="font-medium text-fg">{L(docOn(s, doc.type))}</span> · {L(st.orgs[doc.submittedBy]?.short ?? { en: "", ar: "" })} · {fmtDate(doc.at, lang)}{doc.version > 1 ? ` · ${L(versionWords(doc.version))}` : ""}</span>
        <button onClick={() => (original ? void download(`/api/blobs/${doc.file!.sha256}`, doc.file!.name || `${doc.number}.pdf`).catch(() => {}) : setPrinting((n) => n + 1))} className="inline-flex items-center gap-1 font-medium text-fg hover:text-accent-text"><FileDown className="size-3.5" />{say(T_DOC_INLINE_UI.download)}</button>
        <Link href={`/verify/?fp=${doc.fingerprint}`} className="inline-flex items-center gap-1 font-medium text-fg hover:text-accent-text"><ShieldCheck className="size-3.5" />{say(T_DOC_INLINE_UI.verify)}</Link>
        {onClose && <button onClick={onClose} className="rounded p-0.5 text-faint hover:text-fg" aria-label={say(T_DOC_INLINE_UI.close)}><X className="size-4" /></button>}
      </div>
      {/* in full on a phone (no box scrolling inside the page); a scrolling window on wider screens */}
      <div className="px-2 py-4 sm:max-h-[560px] sm:overflow-y-auto sm:px-5">{original ? <Original sha256={doc.file!.sha256!} fallback={<Paper doc={doc} st={st} />} /> : <Paper doc={doc} st={st} />}</div>
      {printing > 0 && <PrintDocs key={printing} ids={[id]} st={st} onDone={() => setPrinting(0)} />}
    </div>
  );
}
