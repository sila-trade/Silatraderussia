"use client";
import { useEffect, useRef, useState } from "react";
import { FileText, LoaderCircle, ScanText } from "lucide-react";
import { readForForm, withPlaces, withReading, type ReadForForm } from "@/lib/live/reader";
import type { FormParty } from "@/lib/sila/form-reading";
import type { Entered } from "@/lib/sila/actions";
import { CARRIAGE } from "@/lib/sila/gov";
import type { DocType, Shipment, State } from "@/lib/sila/types";
import { btn, cx } from "../ui";
import { useSay } from "./bits";
import { wrongTitleWords } from "@/lib/sila/doc-words";
import { EntryFields, type LawField } from "./entry";
import { autofillMarks, changedFields, withoutFields } from "@/lib/sila/entry-rules";
import { hiddenRows } from "@/lib/sila/doc-fields";
import { DOC_GROUPS } from "@/lib/sila/catalog";
import { voyagePlaces } from "@/lib/sila/entry-rules";
import { Chosen } from "../live/original";
import { autofillWords, pagesReadWords, splitButtonWords, splitPartWords, splitWords } from "@/lib/sila/upload-words";
import { splitFile } from "@/lib/live/state";
import { DOC } from "@/lib/sila/catalog";
import { keepParts } from "./split-tray";
import { T_AUTOFILL_UI } from "@/lib/sila/trade-ui";

// Autofill, the same on every form a sender states an uploaded document on: Sila reads the file as it uploads, and
// fills the form only when the sender presses Autofill. Each field it filled stays tinted until the sender changes it,
// the ones it isn't sure of are marked, and the document shows beside the form to check against. Nothing is sent until
// the sender signs.

type Fill = "idle" | "reading" | "done" | "unreadable" | "unfinished" | "off";

export function useAutofill() {
  const reading = useRef<Promise<ReadForForm> | null>(null);
  // (the request again, for a reading the OCR couldn't finish: Autofill pressed again asks anew, QA RD-13)
  const again = useRef<(() => Promise<ReadForForm>) | null>(null);
  const [filled, setFilled] = useState<string[]>([]);
  const [doubt, setDoubt] = useState<string[]>([]);
  // what the reading stated: on a corrected version, a form already holding the same details is filled by none of it
  const [stated, setStated] = useState(0);
  // the document's own title, as Sila read it: the form says so where it names another document
  const [title, setTitle] = useState<DocType | undefined>(undefined);
  // a file longer than Sila reads: the pages it read (QA RD-08)
  const [pages, setPages] = useState<ReadForForm["pages"]>(undefined);
  // a file that holds several documents: where each begins, and the file it is of (QA RD-08)
  const [split, setSplit] = useState<ReadForForm["split"]>(undefined);
  const [sha, setSha] = useState<string | undefined>(undefined);
  // the parts the sender split it into, kept for their own rows (they outlast the form's moving on to its own part)
  const [kept, setKept] = useState<{ url: string; from: number; to: number; type?: DocType }[]>([]);
  const [fill, setFill] = useState<Fill>("idle");
  const [view, setView] = useState<{ url: string; image: boolean; name: string; file: Blob } | null>(null);
  const [showDoc, setShowDoc] = useState(true);
  useEffect(() => () => { if (view) URL.revokeObjectURL(view.url); }, [view]);
  return {
    filled, doubt, stated, fill, view, showDoc, setShowDoc, title, pages, split, sha, kept,
    keep: setKept,
    /** the file put aside: nothing read, nothing shown */
    reset() { reading.current = null; setFilled([]); setDoubt([]); setStated(0); setTitle(undefined); setPages(undefined); setSplit(undefined); setSha(undefined); kept.forEach((k) => URL.revokeObjectURL(k.url)); setKept([]); setFill("idle"); setView(null); },
    /** a file just uploaded: read it in the background (nothing filled yet), and show it beside the form */
    begin(f: File, sha256: string | undefined, type: DocType) {
      reading.current = sha256 ? readForForm(sha256, type) : null;
      again.current = sha256 ? () => readForForm(sha256, type) : null;
      setFilled([]); setDoubt([]); setStated(0); setTitle(undefined); setPages(undefined); setSplit(undefined); setSha(sha256); setFill("idle");
      setView({ url: URL.createObjectURL(f), image: f.type.startsWith("image/"), name: f.name, file: f });
      // beside the form on a wide screen; on a phone, one tap away so the form comes first
      setShowDoc(typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches);
    },
    /** the sender pressed Autofill: what Sila read, laid over the form */
    async run(entered: Entered, parties: FormParty[], set: (e: Entered) => void, from?: string, transport?: DocType, shipper?: string, air = false) {
      setFill("reading");
      const r = await (reading.current ?? Promise.resolve<ReadForForm>({ mode: "off" }));
      setTitle(r.title); setPages(r.pages); setSplit(r.split);
      if (r.unfinished && again.current) reading.current = again.current();
      const read = withReading(entered, r, parties, shipper);
      if (!read) { setFill(r.unfinished ? "unfinished" : r.unreadable ? "unreadable" : "off"); return; }
      // the transport document a credit calls for is the one the file holds (its sea waybill, its bill of lading)
      if (transport && read.entered.calls) read.entered.calls = [...new Set(read.entered.calls.map((t) => CARRIAGE.includes(t) ? transport : t))];
      // a transport document's places, matched to Sila's lists (the country the goods leave from for the loading place)
      const placed = from !== undefined ? await withPlaces(read.entered, from, air).catch(() => read.entered) : read.entered;
      const marks = autofillMarks(entered, placed, read.doubt);
      set(placed); setDoubt(marks.doubt); setFilled(marks.filled);
      setStated(r.mode === "prefill" && r.entered ? Object.values(r.entered).filter((v) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)).length : 0); setFill("done");
    },
    /** filled where the form has no field for it (a line's tariff code on a proforma): kept, but not counted or tinted */
    unmark(keys: string[]) {
      setFilled((x) => x.filter((k) => !keys.includes(k)));
    },
    /** read with low confidence where the form shows no mark: never kept, the sender being the only one to confirm it */
    drop(keys: string[]) {
      setFilled((x) => x.filter((k) => !keys.includes(k)));
      setDoubt((x) => x.filter((k) => !keys.includes(k)));
    },
    /** the sender changed the form: what they changed is theirs now, no longer tinted or marked */
    edit(prev: Entered, next: Entered) {
      const changed = changedFields(prev, next);
      setFilled((x) => x.filter((k) => !changed.includes(k)));
      setDoubt((x) => x.filter((k) => !changed.includes(k)));
    },
  };
}
export type Autofill = ReturnType<typeof useAutofill>;

/** The modal's width: the page's when the document shows beside the form. */
export const autofillWidth = (a: Autofill) => (a.view && a.showDoc ? "page" as const : true);

/** A file that holds several documents: the pages each begins on, and the split once the sender confirms it (QA RD-08). */
function SplitOffer({ a, type, onSplit }: { a: Autofill; type: DocType; onSplit: (f: File, up: { name: string; size: number; sha256: string; mime: string }) => void }) {
  const say = useSay();
  const [busy, setBusy] = useState(false);
  const list: { url?: string; from: number; to: number; type?: DocType }[] | undefined = a.kept.length ? a.kept : a.split;
  if (!list || (!a.kept.length && !a.sha)) return null;
  return (
    <div className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-[12.5px]">
      <p className="mb-1.5">{say(splitWords(list.length))}</p>
      <ul className="mb-2 space-y-0.5">
        {list.map((p) => { const w = say(splitPartWords(p.from, p.to, p.type && DOC[p.type].name)); return <li key={p.from}>{p.url ? <a href={p.url} download={`${p.from}-${p.to}.pdf`} className="underline">{w}</a> : w}</li>; })}
      </ul>
      {!a.kept.length && <button type="button" disabled={busy} className={cx(btn.secondary, "px-3 py-1 text-[12.5px]")} onClick={async () => {
        setBusy(true);
        try {
          const parts = await splitFile(a.sha!, a.split!);
          a.keep(parts.map((x, i) => ({ url: URL.createObjectURL(x.file), from: x.from, to: x.to, type: a.split![i].type })));
          // (each part kept for the other rows and files it belongs to: one truck's scan for several buyers, QA RD-07)
          keepParts(parts.map((x, i) => ({ ...x, type: a.split![i].type })));
          const mine = parts.find((_, i) => a.split![i].type === type);
          if (mine) onSplit(mine.file, mine.up);
        } finally { setBusy(false); }
      }}>{say(splitButtonWords())}</button>}
    </div>
  );
}

/** The form of an uploaded document, with Autofill and the document beside it. */
export function AutofillForm({ a, type, value, onChange, s, st, parties, title, law, by, part, onSplit }: {
  a: Autofill; type: DocType; value: Entered; onChange: (e: Entered) => void; s?: Shipment; st: Pick<State, "orgs" | "docs">; parties: FormParty[]; title?: string; law?: LawField[];
  /** the company filling it in: a seller's own pro-forma asks for its own bank */
  by?: string;
  /** the part of a split file that is this document's: the form carries on with it (QA RD-08) */
  onSplit?: (f: File, up: { name: string; size: number; sha256: string; mime: string }) => void;
  /** a further invoice's document (ChecklistItem.part) */
  part?: number;
}) {
  const say = useSay();
  // a value read with low confidence is kept only where the form shows its mark for the sender to confirm; one the form
  // has no field for (a name, say) is dropped, never kept unseen (research/21_AI_SCOPE.md); so is any read for a field
  // the form hides on this file, however sure (QA RD-18)
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!form.current || (!a.doubt.length && !a.filled.length)) return;
    const marked = new Set([...form.current.querySelectorAll("[data-doubt]")].map((e) => e.getAttribute("data-doubt")));
    const hidden = hiddenRows({ type, value, s, st, by, payment: s?.payment });
    const unseen = [...new Set([...a.doubt.filter((k) => !marked.has(k)), ...a.filled.filter((k) => hidden.includes(k))])];
    if (!unseen.length) return;
    onChange(withoutFields(value, unseen));
    a.drop(unseen);
  }, [a, onChange, value, type, s, st, by]);
  // "Sila filled N fields" counts the fields the sender checks on this form, each naming its key (entry.tsx Check), not
  // values it has no field for
  useEffect(() => {
    if (!form.current || a.fill !== "done" || !a.filled.length) return;
    const shown = new Set([...form.current.querySelectorAll("[data-field]")].map((e) => e.getAttribute("data-field")));
    const off = a.filled.filter((k) => !shown.has(k));
    if (off.length) a.unmark(off);
  }, [a]);
  const n = a.filled.length, m = a.doubt.length;
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[13px] font-semibold">{title ?? say(T_AUTOFILL_UI.theDocumentSDetailsAs)}</span>
        {a.view && <button type="button" onClick={() => a.setShowDoc(!a.showDoc)} className="inline-flex items-center gap-1 text-[12px] font-medium text-sea-700 hover:underline">
          <FileText className="size-3.5" />{a.showDoc ? say(T_AUTOFILL_UI.hideTheDocument) : say(T_AUTOFILL_UI.showTheDocument)}</button>}
        {a.fill !== "done" && <button type="button" onClick={() => a.run(value, parties, onChange, voyagePlaces(type, s)?.from, s?.checklist.find((i) => CARRIAGE.includes(i.type))?.type, s?.exporter, voyagePlaces(type, s)?.air ?? (DOC_GROUPS.air as DocType[]).includes(type))} disabled={a.fill === "reading"} className={cx(btn.secondary, "ms-auto")}>
          {a.fill === "reading" ? <LoaderCircle className="size-4 animate-spin" /> : <ScanText className="size-4" />}
          {a.fill === "reading" ? say(T_AUTOFILL_UI.readingTheDocument) : say(T_AUTOFILL_UI.autofillFromTheDocument)}</button>}
      </div>
      <p className="mb-3 text-[12px] text-muted">
        {a.fill === "done" ? (n
          ? say(autofillWords(n, m))
          : a.stated || m
          ? say(autofillWords(0, m))
          : say(T_AUTOFILL_UI.silaFoundNothingToFill))
          : a.fill === "unfinished" ? say(T_AUTOFILL_UI.silaCouldnTReadYet)
          : a.fill === "unreadable" ? say(T_AUTOFILL_UI.silaCouldnTReadThis)
          : a.fill === "off" ? say(T_AUTOFILL_UI.silaDoesnTReadThis)
          : a.view?.name}
      </p>
      {/* the file names another document by its own title: said before signing, the sender deciding (doc-words.ts) */}
      {a.fill === "done" && onSplit && <SplitOffer a={a} type={type} onSplit={onSplit} />}
      {a.fill === "done" && a.pages && <p className="mb-3 text-[12px] text-warn">{say(pagesReadWords(a.pages.read, a.pages.of))}</p>}
      {a.fill === "done" && wrongTitleWords(s, a.title, type) && <p role="alert" className="mb-3 rounded-lg bg-mark-soft px-3 py-2 text-[12.5px] text-mark">{say(wrongTitleWords(s, a.title, type)!)}</p>}
      <div className={cx(a.view && a.showDoc && "lg:grid lg:grid-cols-2 lg:gap-5")}>
        {a.view && a.showDoc && (
          <div className="mb-4 lg:sticky lg:top-0 lg:mb-0 lg:self-start">
            {/* eslint-disable-next-line @next/next/no-img-element -- the uploaded image itself, drawn from its own address */}
            {a.view.image ? <img src={a.view.url} alt={a.view.name} className="max-h-[60vh] w-full rounded-lg border border-line object-contain lg:max-h-[70vh]" />
              // (drawn page by page: a phone shows no PDF inside a page, and this is what the fields are checked against)
              : <div className="h-[60vh] overflow-y-auto rounded-lg border border-line bg-surface-2 p-2 lg:h-[70vh]"><Chosen file={a.view.file} url={a.view.url} fallback={<iframe src={a.view.url} title={a.view.name} className="h-full w-full" />} /></div>}
          </div>
        )}
        <div ref={form} className="min-w-0">
          <EntryFields type={type} value={value} onChange={(e) => { a.edit(value, e); onChange(e); }} s={s} st={st} doubt={a.doubt} filled={a.filled} law={law} by={by} part={part} />
        </div>
      </div>
    </div>
  );
}
