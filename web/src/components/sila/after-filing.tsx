"use client";
import { useState } from "react";
import { isRefusal } from "@/lib/sila/agency";
import { canRecordAfterFiling, canUndoFiling } from "@/lib/sila/policy";
import { homeDayOf, fmtDate } from "@/lib/format";
import type { Me } from "@/lib/sila/me";
import { recordAfterFiling, recordFilingUndone } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, field, label, More } from "../ui";
import { useTx } from "./bits";
import { DOC } from "@/lib/sila/catalog";
import { AFTER_FILING_UI, FILING_UNDONE_UI } from "@/lib/sila/broker-ui";
import { useSay } from "@/components/sila/bits";
import { declStage, disposalOf, examinationOf, releaseOf } from "@/lib/sila/engine";

/**
 * After the filing: what customs decided as the customs system shows it (the physical examination, the release), as recorded on
 * the file by an officer or the broker, and, for them, a way to record it. Optional: the decision is customs', in
 * the customs system; recording it lets the importer's side and the post read where the goods stand (docs/adr/0028).
 */
export function AfterFiling({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const who = (p: string, org: string) => `${L(me.st.people[p]?.name ?? me.st.orgs[org]?.short ?? { en: "" })}`;
  const rows: [string, string][] = [];
  if (examinationOf(s)) rows.push([say(AFTER_FILING_UI.physicalExamination), `${examinationOf(s)!.result === "matches" ? say(AFTER_FILING_UI.matchesTheDeclaration) : examinationOf(s)!.note ?? ""} · ${fmtDate(examinationOf(s)!.on, lang)} · ${who(examinationOf(s)!.by, examinationOf(s)!.org)}`]);
  if (releaseOf(s)) rows.push([say(AFTER_FILING_UI.released), `${releaseOf(s)!.ref ? `${releaseOf(s)!.ref} · ` : ""}${fmtDate(releaseOf(s)!.on, lang)} · ${who(releaseOf(s)!.by, releaseOf(s)!.org)}`]);
  if (disposalOf(s)) rows.push([disposalOf(s)!.how === "reexport" ? say(AFTER_FILING_UI.reExportDeclared) : say(AFTER_FILING_UI.destructionUnderCustomsSupervision), `${disposalOf(s)!.ref} · ${fmtDate(disposalOf(s)!.on, lang)} · ${who(disposalOf(s)!.by, disposalOf(s)!.org)}`]);
  const can = canRecordAfterFiling(me.st, me.actor, s);
  if (declStage(s) !== "filed" || (!rows.length && !can)) return null;
  return (
    <div className="space-y-2.5 text-[12.5px]">
      {rows.length > 0 && <dl className="divide-y divide-line rounded-xl border border-line">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-3.5 py-2"><dt className="shrink-0 text-muted">{k}</dt><dd className="min-w-0 text-end">{v}</dd></div>)}</dl>}
      {can && !releaseOf(s) && !disposalOf(s) && <More show={say(AFTER_FILING_UI.recordWhatTheCustomsSystem)} hide={say(AFTER_FILING_UI.hide)}><RecordForm s={s} me={me} /></More>}
    </div>
  );
}

function RecordForm({ s, me }: { s: Shipment; me: Me }) {
  const tx = useTx(), say = useSay();
  // goods an agency refused are re-exported or destroyed, not released: what the broker filed for them is recorded instead
  const refused = Object.values(s.agencies ?? {}).some((x) => !!x.outcome && isRefusal(x.outcome.kind));
  const kinds = refused ? (["examination", "reexport", "destroy"] as const) : (["examination", "release"] as const);
  const [kind, setKind] = useState<(typeof kinds)[number]>(examinationOf(s) ? kinds[1] : "examination");
  const [result, setResult] = useState<"matches" | "differs">("matches");
  const [note, setNote] = useState("");
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(homeDayOf(new Date().toISOString()));
  const ready = kind === "examination" ? result === "matches" || !!note.trim() : /^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref.trim());
  const go = () => recordAfterFiling(me.actor, s.id, kind, kind === "examination" ? { result, ...(note.trim() ? { note: note.trim() } : {}), on } : { ref: ref.trim(), on });
  return (
    <div className="mt-2 space-y-2.5">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{say(AFTER_FILING_UI.whatToRecord)}</legend>
        {kinds.map((k) => (
          <label key={k} className={cx("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5", kind === k ? "border-sea-400 bg-accent-soft" : "border-line")}>
            <input type="radio" name="after" checked={kind === k} onChange={() => setKind(k)} className="size-4" />
            {{ examination: say(AFTER_FILING_UI.physicalExamination), release: tx(DOC.RELEASE.short.en, DOC.RELEASE.short.ru), reexport: say(AFTER_FILING_UI.reExportDeclared), destroy: say(AFTER_FILING_UI.destruction) }[k]}
          </label>
        ))}
      </fieldset>
      {kind === "examination" ? <>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{say(AFTER_FILING_UI.result)}</legend>
          {(["matches", "differs"] as const).map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2"><input type="radio" name="exam" checked={result === r} onChange={() => setResult(r)} className="size-4" />{r === "matches" ? say(AFTER_FILING_UI.matchesTheDeclaration) : say(AFTER_FILING_UI.differsFromTheDeclaration)}</label>
          ))}
        </fieldset>
        {result === "differs" && <div><label htmlFor="exam-note" className={label}>{say(AFTER_FILING_UI.whatDiffered)}</label><input id="exam-note" value={note} onChange={(e) => setNote(e.target.value)} className={cx(field, "py-2")} /></div>}
      </> : <div><label htmlFor="rel-ref" className={label}>{kind === "release" ? say(AFTER_FILING_UI.releaseReferenceInTheCustoms) : say(AFTER_FILING_UI.referenceInTheCustomsSystem)}</label><input id="rel-ref" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" spellCheck={false} className={cx(field, "ltr py-2 font-mono")} /></div>}
      <div><label htmlFor="after-on" className={label}>{say(AFTER_FILING_UI.on)}</label><input id="after-on" type="date" value={on} max={homeDayOf(new Date().toISOString())} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr py-2")} /></div>
      <button disabled={!ready} onClick={go} className={cx(btn.primary, "w-full sm:w-auto")}>{say(AFTER_FILING_UI.recordIt)}</button>
    </div>
  );
}

/**
 * The broker records that the filing came to nothing, as the customs system shows it: customs refused to register the
 * declaration, it was withdrawn with customs' permission, or customs refused to release the goods. The declaration goes back
 * to a draft, to be approved and filed again under a new number (QA WL-03).
 */
export function FilingUndone({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay();
  const [how, setHow] = useState<"refused" | "withdrawn" | "releaseRefused">("refused");
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(homeDayOf(new Date().toISOString()));
  if (!canUndoFiling(me.st, me.actor, s)) return null;
  const ready = /^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref.trim());
  return (
    <More show={say(FILING_UNDONE_UI.recordWhatHappened)} hide={say(AFTER_FILING_UI.hide)}>
      <div className="mt-2 space-y-2.5 text-[12.5px]">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{say(AFTER_FILING_UI.whatToRecord)}</legend>
          {(["refused", "withdrawn", "releaseRefused"] as const).map((k) => (
            <label key={k} className={cx("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5", how === k ? "border-sea-400 bg-accent-soft" : "border-line")}>
              <input type="radio" name="undone" checked={how === k} onChange={() => setHow(k)} className="size-4" />{say(FILING_UNDONE_UI[k])}
            </label>
          ))}
        </fieldset>
        <div><label htmlFor="undone-ref" className={label}>{say(FILING_UNDONE_UI.decisionNumber)}</label><input id="undone-ref" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" spellCheck={false} className={cx(field, "ltr py-2 font-mono")} /></div>
        <div><label htmlFor="undone-on" className={label}>{say(AFTER_FILING_UI.on)}</label><input id="undone-on" type="date" value={on} max={homeDayOf(new Date().toISOString())} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr py-2")} /></div>
        <button disabled={!ready} onClick={() => recordFilingUndone(me.actor, s.id, how, { ref: ref.trim(), on })} className={cx(btn.primary, "w-full sm:w-auto")}>{say(AFTER_FILING_UI.recordIt)}</button>
      </div>
    </More>
  );
}
