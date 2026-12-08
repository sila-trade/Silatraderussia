"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileUp, LoaderCircle, ScanText, Sparkles } from "lucide-react";
import { fmtMoney, fmtNum, homeDayOf } from "@/lib/format";
import { madeUpSailing, readDocument } from "@/lib/sila/engine";
import { agentAsk, departureDateAsk, modeTerms } from "@/lib/sila/mode-words";
import { billForm, DOC, DOC_GROUPS, givesSailing, issuesOriginals, pickerAccept, takesSheet } from "@/lib/sila/catalog";
import { useSplitParts } from "./split-tray";
import type { Me } from "@/lib/sila/me";
import { shareAsk, signedAct, runSigned } from "@/lib/sila/store";
import { ShareAsked } from "./checklist";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { SignDrawer } from "../sign-drawer";
import { btn, cx, label, Modal } from "../ui";
import { submitOpen, useTx, useSay } from "./bits";
import { addedForWords, docForFileWords, pagesWords, splitPartWords } from "@/lib/sila/upload-words";
import { onDay, partyOk, readContainers, SailingFields, type SailingValue } from "./sailing";
import { OriginalsCount, originalsRoute } from "./bill";
import { LIVE } from "@/lib/mode";
import { uploadChosen, uploadTrouble } from "@/lib/live/state";
import { amendmentsWaiting, codesAt, creditDoc, docOf, isOpen, formParties, reasonNow, ruleNote } from "@/lib/sila/engine";
import type { Entered } from "@/lib/sila/actions";
import type { DocFile } from "@/lib/sila/types";
import { AutofillForm, autofillWidth, useAutofill } from "./autofill";
import { entryProblem, entryOut, fromPrevious, lawMissing, startEntry } from "./entry";
import { lawRequires } from "@/lib/sila/agency";
import { sharedWithWords } from "@/lib/sila/file-words";
import { SUBMIT_UI } from "@/lib/sila/doc-ui";
import { UI } from "@/lib/sila/ui-words";
import { kgIn, listIn } from "@/lib/i18n";
import { originalsRecord } from "@/lib/sila/bills";
import { fromQuestion, isRequested, rowDoc, rowDocId, sentBack } from "@/lib/sila/rows";

const FLAW: Record<string, string> = { INV: "hs", PL: "weight" };

/**
 * Submitting into a checklist slot: choose the file (or the prototype's sample), state what it says (Autofill reads it
 * onto the form when the sender asks, every filled field tinted until they have checked it against the document shown
 * beside it), confirm the sailing on a transport document, then sign and send. Nothing is sent until the sender signs.
 */
export function SubmitModal({ s, itemKey, me, onClose, via = "member" }: { s: Shipment; itemKey: string | null; me: Me; onClose: () => void; via?: "member" | "link" }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const it = s.checklist.find((i) => i.key === itemKey);
  const [file, setFile] = useState<DocFile | null>(null);
  const [entered, setEntered] = useState<Entered | null>(null);
  /** Autofill: Sila's reading of the file, laid over the form only when the sender asks (components/sila/autofill.tsx) */
  const auto = useAutofill();
  const [uploadProblem, setUploadProblem] = useState<string | null>(null);
  const [phase, setPhase] = useState<"choose" | "reading" | "read">("choose");
  const [sign, setSign] = useState(false);
  // the sailing as the file has it: where the form starts, and starts again with another file (its flight date followed
  // the first file's date: manual run 5, M69, a re-chosen waybill dated 15 Nov kept the first one's 18 Nov)
  // (the demo's made-up transport document states the made-up sailing, as its other fields: the sender only checks it)
  const sailingStart = (): SailingValue => { const d = LIVE ? s : madeUpSailing(s); return { etd: homeDayOf(d.etd), eta: homeDayOf(d.eta), containers: readContainers(s) }; };
  const [sailSet, setSail] = useState<SailingValue>(sailingStart);
  // a paper bill's originals: how many were issued (a corrected bill starts from the one it replaces); how they travel is
  // the file's, as the importer opened it: through the banks under a credit or a collection, else by courier or, as it
  // agreed with the supplier, surrendered at origin (a telex release)
  const [issued, setIssued] = useState<number | undefined>(originalsRecord(s)?.issued);
  const paperBill = !!it && issuesOriginals(it.type, s);
  const input = useRef<HTMLInputElement>(null);
  const rule = me.st.rules.find((r) => r.id === it?.rule);

  const preview = useMemo(() => {
    if (!it) return null;
    const flaws = (s.demoFlaws ?? []).filter((f) => FLAW[it.type] === f);
    return readDocument(s, billForm(s, it.type), me.org.id, me.person.id, new Date().toISOString(), { flaws });
  }, [s, it, me]);

  // closed and opened again, or for another document: from the start, with no file chosen
  // (a document a party asked for: who else on the file its sender shares it with as it sends it, ShareAsked)
  const [shareTo, setShareTo] = useState<string[]>([]);
  // the chosen file, uploaded, read into the form: a correction starts from the version it replaces; so does a document
  // asked for again in a question (a credit's bank sending an amendment starts from the credit as it stands, and says
  // which amendment it is; an amendment starts from the credit in force, never from an amendment not accepted; while some
  // wait for the beneficiary, from the last of them, as the bank's own form does, D438, QA CF-04)
  const take = (f: File, up: { name: string; size: number; sha256: string; mime: string }) => {
    if (!it) return;
    const was = it.type === "LC" && !isOpen(it) && rowDocId(it) ? amendmentsWaiting(me.st, s).at(-1) ?? creditDoc(me.st, s) ?? rowDoc(me.st, it) : (sentBack(it) || !isOpen(it)) && rowDocId(it) ? rowDoc(me.st, it) : fromQuestion(it) && it.type !== "OTHER" ? docOf(me.st, s, it.type) : undefined;
    const start = was ? fromPrevious(startEntry(it.type, s, me.st, me.org.id, it.rule), was) : startEntry(it.type, s, me.st, me.org.id, it.rule);
    auto.begin(f, up.sha256, it.type);
    setFile(up); setEntered(start); setPhase("read");
  };
  // the parts of a scan split in this visit (QA RD-07)
  const tray = useSplitParts();
  const restart = () => { setFile(null); setEntered(null); setPhase("choose"); setUploadProblem(null); auto.reset(); setShareTo([]); setSail(sailingStart()); setIssued(originalsRecord(s)?.issued); };
  const [openFor, setOpenFor] = useState(itemKey);
  if (openFor !== itemKey) { setOpenFor(itemKey); restart(); setSign(false); }

  useEffect(() => {
    if (phase !== "reading" || LIVE) return;
    const t = setTimeout(() => setPhase("read"), 1100);
    return () => clearTimeout(t);
  }, [phase]);

  if (!it || !preview) return null;
  // (the multimodal bill and the sea waybill too: the core takes none without the arrival)
  const transport = givesSailing(it.type);
  // a transport document's date is the day it left (shipped on board, the flight's, taken over): the sailing follows it,
  // read or typed, until the sender sets a day of their own
  const onEntered = (read: Entered) => {
    // the arrival the document prints (read by Autofill) goes to the sailing, not the document's own fields; the originals
    // a paper bill states go to its count, where the sender hasn't given one
    const { eta, originals, ...e } = read as Entered & { eta?: string; originals?: number };
    if (paperBill && originals && Number.isInteger(originals) && originals >= 1 && originals <= 9) setIssued((v) => v ?? originals);
    const d = e.date?.slice(0, 10);
    if (transport && d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== entered?.date?.slice(0, 10))
      setSail((v) => (!v.etd || v.etd === homeDayOf(s.etd) || v.etd === entered?.date?.slice(0, 10) ? { ...v, etd: d } : v));
    if (transport && eta && /^\d{4}-\d{2}-\d{2}$/.test(eta)) setSail((v) => (!v.eta || v.eta === homeDayOf(s.eta) ? { ...v, eta } : v));
    setEntered(e);
  };
  // the departure the document states (its own date until the sender gives another); the arrival when the sender knows it
  const docDay = entered?.date?.slice(0, 10) ?? "";
  const sail = transport && !sailSet.etd && /^\d{4}-\d{2}-\d{2}$/.test(docDay) ? { ...sailSet, etd: docDay } : sailSet;
  // the sender of the transport document gives the expected arrival too: customs and the declaration work from it
  const sailOk = !transport || (!!sail.etd && !!sail.eta && sail.eta >= sail.etd && partyOk(sail.agent));
  // a sea transport document's own form asks its container numbers: the sailing doesn't ask them twice
  const entryContainers = LIVE && entered && (DOC_GROUPS.sea as readonly string[]).includes(it.type) ? entered.container ?? "" : undefined;
  // the dates once both are given (the form can't be signed before)
  const confirmed = transport ? { ...(sail.etd ? { dates: { etd: onDay(s.etd, sail.etd), ...(sail.eta ? { eta: onDay(s.eta, sail.eta) } : {}) } } : {}), agent: sail.agent, ...(s.mode === "sea" ? { containers: entryContainers ?? sail.containers ?? "" } : {}),
    ...(paperBill && issued ? { originals: { issued } } : {}) }
    : undefined;
  const n = (x: number) => fmtNum(x, lang);
  // why it can't be signed yet, in a word: the document's fields, then the sailing
  // what the law asks this document to state on this file: the form stars it, and won't sign while it's empty
  const law = LIVE && entered ? lawRequires(me.st, s, it.type, entered) : [];
  const entryWrong = (LIVE ? (entered ? entryProblem(it.type, entered, tx, codesAt(me.st, s, it.type, it.part), me.org.id === s.exporter, s.payment) ?? (lawMissing(entered, law).length ? say(SUBMIT_UI.fillTheFieldsMarkedRed) : null) : say(SUBMIT_UI.chooseTheFileFirst)) : null)
    ?? (sailOk ? null : !sail.etd ? tx(departureDateAsk(s.mode).en, departureDateAsk(s.mode).ru)
      : !sail.eta ? say(SUBMIT_UI.giveTheExpectedArrivalFrom)
      : sail.eta < sail.etd ? say(SUBMIT_UI.theArrivalCanTBe) : tx(agentAsk(s.mode).en, agentAsk(s.mode).ru));
  const rows: [string, string][] = [
    [say(SUBMIT_UI.number), preview.number],
    ...(preview.total !== undefined ? [[say(SUBMIT_UI.total), fmtMoney(preview.total, preview.currency, lang)] as [string, string]] : []),
    ...(preview.lines?.length ? [[say(SUBMIT_UI.linesHsCodes), `${preview.lines.length} · ${listIn(preview.lines.map((l) => l.hs), "en", { and: false })}`] as [string, string]] : []),
    ...(preview.packages !== undefined ? [[say(SUBMIT_UI.packagesGross), `${n(preview.packages)} · ${kgIn(n(preview.grossKg ?? 0), lang)}`] as [string, string]] : []),
    ...(preview.consignee ? [[say(SUBMIT_UI.consignee), L(me.st.orgs[preview.consignee]?.short ?? { en: "—" })] as [string, string]] : []),
    ...(preview.legalised !== undefined && it.type === "COO" ? [[say(SUBMIT_UI.legalisation), preview.legalised ? say(SUBMIT_UI.stampsPresent) : say(SUBMIT_UI.missing)] as [string, string]] : []),
  ];

  return (
    <>
      <Modal open={!sign} onClose={onClose} wide={LIVE && phase === "read" ? autofillWidth(auto) : false} title={<>{sentBack(it) ? say(SUBMIT_UI.sendACorrection) : !isOpen(it) && it.type === "LC" && me.org.kind === "bank" ? say(SUBMIT_UI.sendAnAmendment) : !isOpen(it) ? say(SUBMIT_UI.sendACorrectedVersion) : say(SUBMIT_UI.submit)} · {L(it.label)}</>}
        footer={phase === "read" ? <>
          {entryWrong && <span className="me-auto self-center text-[12px] text-muted">{entryWrong}</span>}
          <button onClick={onClose} className={btn.ghost}>{say(UI.cancel)}</button>
          <button disabled={!sailOk || !!entryWrong} onClick={() => setSign(true)} className={btn.primary}>{say(SUBMIT_UI.signAndSendIntoThe)}</button>
        </> : undefined}>
        <div className="space-y-4">
          <div className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-[12.5px] text-muted">
            <span className="ltr font-mono text-[12px] text-fg">{s.id}</span> · {L(s.goods)}
            {rule && <div className="mt-1 text-[12px]">{L(ruleNote(rule, s, me.st))}</div>}
            {reasonNow(it) && <div className="mt-1.5 text-[12px] font-medium text-bad">{L(reasonNow(it)!)}</div>}
            {/* another party's document, added because it won't send it in Sila: recorded as received from it outside Sila */}
            {it.owner !== me.org.id && <div className="mt-1.5 text-[12px] font-medium text-fg">{say(addedForWords(me.st.orgs[it.owner]?.short))}</div>}
            {/* what is still open before this document (procedure.ts flags): sending it now is the sender's call */}
            {submitOpen(me.st, s, me.actor, it).map((x, i) => <div key={i} className="mt-1.5 text-[12px] font-medium text-warn">{L(x.reason)}. {say(SUBMIT_UI.youCanSendItNow)}</div>)}
          </div>

          {phase === "choose" && (
            <>

              <button onClick={() => input.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface-solid/60 px-6 py-8 text-center hover:border-sea-400">
                <FileUp className="size-7 text-sea-500" strokeWidth={1.5} />
                <span className="text-[13.5px] font-semibold">{say(SUBMIT_UI.chooseTheFile)}</span>
                <span className="text-[12px] text-muted">{say(takesSheet(it.type) ? (isRequested(it) ? SUBMIT_UI.aPdfPhotosOrSheetAsked : SUBMIT_UI.aPdfPhotosOrSheetOf) : isRequested(it) ? SUBMIT_UI.aPdfOrPhotosAsked : SUBMIT_UI.aPdfOrPhotosOf)}</span>
              </button>
              <input ref={input} type="file" multiple className="hidden" accept={pickerAccept(it.type)} onChange={async (e) => {
                const fs = Array.from(e.target.files ?? []);
                e.target.value = "";
                if (!fs.length) return;
                if (!LIVE) { setFile({ name: fs.length > 1 ? say(pagesWords(fs.length)) : fs[0].name, size: fs.reduce((n, f) => n + f.size, 0) }); setPhase("reading"); return; }
                setUploadProblem(null); setPhase("reading");
                try { const { file: f, up } = await uploadChosen(fs); take(f, up); }
                catch (e) { setUploadProblem(uploadTrouble(fs, tx, e)); setPhase("choose"); }
              }} />
              {/* a part of a scan split in this visit: one truck's documents for several buyers, each to its own row (QA RD-07) */}
              {LIVE && tray.length > 0 && <div>
                <p className="mb-1 text-[12.5px] text-muted">{say(SUBMIT_UI.fromTheScanYouSplit)}</p>
                <ul className="space-y-0.5">{tray.map((p) => <li key={p.up.sha256}><button type="button" onClick={() => take(p.file, p.up)} className={cx(btn.ghost, "px-2 py-1 text-[12.5px]")}><FileUp className="size-4" />{say(splitPartWords(p.from, p.to, p.type && DOC[p.type].name))}</button></li>)}</ul>
              </div>}
              {uploadProblem && <p role="alert" className="text-[12.5px] text-bad">{uploadProblem}</p>}
              {!LIVE && <button onClick={() => { setFile(null); setPhase("reading"); }} className={cx(btn.secondary, "w-full")}>
                <Sparkles className="size-4" />{say(SUBMIT_UI.useAnExampleDocument)}
              </button>}
            </>
          )}

          {phase === "reading" && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <span className="relative grid size-16 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-sea-300/30" /><ScanText className="relative size-8 text-sea-600" strokeWidth={1.4} /></span>
              <div className="text-[13.5px] font-semibold">{LIVE ? say(SUBMIT_UI.uploading) : say(SUBMIT_UI.readingTheDocument)}</div>
              <div className="text-[12px] text-muted">{file?.name ?? say(SUBMIT_UI.example)}</div>
              <LoaderCircle className="size-4 animate-spin text-faint" />
            </div>
          )}


          {phase === "read" && (
            <div>
              {LIVE && entered ? <>
                <div className="mb-3 flex items-center justify-between gap-3 text-[12.5px] text-muted"><span className="min-w-0 truncate">{file?.name}</span>
                  <button onClick={restart} className={cx(btn.ghost, "shrink-0 px-2 py-1 text-[12.5px]")}><FileUp className="size-4" />{say(SUBMIT_UI.chooseAnotherFile)}</button></div>
                <AutofillForm a={auto} type={it.type} value={entered} onChange={onEntered} s={s} st={me.st} law={law} by={me.org.id} part={it.part} parties={formParties(me.st, s)} onSplit={(f, up) => { auto.begin(f, up.sha256, it.type); setFile(up); }} />
              </> : <>
              <div className="mb-2 text-[13px] font-semibold">{say(SUBMIT_UI.whatSilaReadCheckIt)}</div>
              <dl className="divide-y divide-line rounded-xl border border-line bg-surface-solid/80 text-[12.5px]">
                {rows.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-2.5">
                    <dt className="text-muted">{k}</dt>
                    <dd className="ltr min-w-0 break-words text-start font-medium">{v}</dd>
                  </div>
                ))}
              </dl></>}
              {transport && (
                <div className="mt-4">
                  <div className="mb-2 text-[13px] font-semibold">{tx(modeTerms(s.mode).journey.en, modeTerms(s.mode).journey.ru)}</div>
                  <SailingFields s={s} me={me} value={sail} onChange={setSail} containers={entryContainers === undefined} issuer={entered?.issuingBody} />
                  {paperBill && <div className="mt-3 grid gap-3 sm:grid-cols-2"><OriginalsCount id="sub-count" value={issued} onChange={setIssued} />
                    <div><div className={label}>{say(SUBMIT_UI.theOriginalBills)}</div><p className="py-2 text-[13px] text-fg">{L(originalsRoute(s))}</p></div></div>}
                </div>
              )}
              {isRequested(it) && <ShareAsked s={s} me={me} it={it} pick={{ value: shareTo, onChange: setShareTo }} />}
              {/* (a document a party asked for isn't checked, and goes only to its asker and those ticked above: manual run E1
                  again, the form said both "Nobody else sees it" and "Everyone on the file sees the result") */}
              <p className="mt-3 text-[12px] text-muted">{say(isRequested(it) ? SUBMIT_UI.afterYouSignAsked : SUBMIT_UI.afterYouSignTheChecks)}</p>
            </div>
          )}
        </div>
      </Modal>
      <SignDrawer open={sign} onClose={() => setSign(false)} tone="company" act={() => signedAct("submitDocument", s.id, it.key, file ?? undefined, via, confirmed, LIVE && entered ? entryOut(entered, it.type, s.payment) : undefined)} certify
        title={say(docForFileWords(it.label, s.id))}
        fields={[{ label: say(SUBMIT_UI.document), value: L(it.label) }, { label: say(SUBMIT_UI.number), value: (LIVE ? entered?.number : undefined) || preview.number, mono: true }, { label: say(SUBMIT_UI.shipment), value: s.id, mono: true }, { label: say(SUBMIT_UI.intoTheFileOf), value: L((me.st.orgs[s.importer] ?? me.st.orgs[it.asker ?? ""])?.short ?? { en: "" }) }, ...sharedWithWords(me.st, me.actor, s, it.type).map((x) => ({ label: L(x.label), value: L(x.value) }))]}
        confirmLabel={say(SUBMIT_UI.signAndSend)} signer={{ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country }}
        onSigned={(a) => { if (shareTo.length) shareAsk(me.actor, s.id, it.key, shareTo); runSigned(me.actor, a); onClose(); }} />
    </>
  );
}
