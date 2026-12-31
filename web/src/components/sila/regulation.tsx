"use client";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { btn, Card, CardHeader, cx, field, label, Modal, More } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { api } from "@/lib/live/api";
import { DOC } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { decideRegChange, reviewRegAnalysis } from "@/lib/sila/store";
import { canReviewRegulation, canSayNoChange } from "@/lib/sila/policy";
import type { RegChange, State } from "@/lib/sila/types";
import { approveReading, BanFormFor, ImpactOf, LiftForm, ReadingOf } from "./circulars";
import { changeDecidedWords, linesChangedWords, moreAtSourceWords, readEveryWords, readFoundWords, sourcesSummaryWords, staleRegimeWords } from "@/lib/sila/watch-words";
import { L_REGULATION_UI } from "@/lib/sila/library-ui";
import { UI } from "@/lib/sila/ui-words";
import { listIn } from "@/lib/i18n";

// The regulation watcher on Sila's rules page (ADR 0016): what changed at the government sources the rules rest on,
// for a reviewer to say what it means for Sila's rules; and the sources it reads, with how each last went.

const lines = (c: RegChange) => c.added.length + c.removed.length + (c.more ?? 0);

/** The model's reading of a change, once the server has it: what changed, what for each rule, the draft on demand; and
 * the reviewer's word on it. */
function Analysis({ c }: { c: RegChange }) {
  const me = useMe();
  const say = useSay();
  const a = c.analysis;
  if (!me) return null;
  if (!a) return me.st.regulation?.reads && !c.file ? <p className="mt-2 text-[12.5px] text-muted">{say(L_REGULATION_UI.readingWaits)}</p> : null;
  return (
    <div className="mt-2 rounded-md border border-line px-3 py-2 text-[12.5px]">
      <div className="font-semibold">{say(L_REGULATION_UI.readingOfTheChange)}</div>
      <p dir="auto" className="mt-1 whitespace-pre-line">{a.summary}</p>
      {a.rules.length > 0 && <ul className="mt-1 space-y-0.5">{a.rules.map((r) => <li key={r.id} dir="auto"><span className="ltr font-mono">{r.id}</span>: {r.what}</li>)}</ul>}
      {a.draft && <details className="mt-1"><summary className="cursor-pointer text-accent-text">{say(L_REGULATION_UI.draftOfTheRule)}</summary><p dir="auto" className="mt-1 whitespace-pre-line">{a.draft}</p></details>}
      {a.review
        ? <div className="mt-1 text-muted">{say(a.review.ok ? L_REGULATION_UI.readingConfirmed : L_REGULATION_UI.readingRejected)}</div>
        : canReviewRegulation(me.st, me.actor) && <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={() => reviewRegAnalysis(me.actor, c.id, true)} className={cx(btn.secondary, "px-3 py-1 text-[12.5px]")}>{say(L_REGULATION_UI.readingRight)}</button>
          <button onClick={() => reviewRegAnalysis(me.actor, c.id, false)} className={cx(btn.ghost, "px-3 py-1 text-[12.5px]")}>{say(L_REGULATION_UI.readingWrong)}</button>
        </div>}
    </div>
  );
}

/** The changes waiting for a reviewer, each with its lines on demand, and the decision, signed. */
export function RegChanges({ st }: { st: State }) {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const open = (st.regChanges ?? []).filter((c) => c.state === "open");
  const [deciding, setDeciding] = useState<{ c: RegChange; outcome: "no_change" | "rules_changed" } | null>(null);
  const [note, setNote] = useState("");
  const [rules, setRules] = useState<string[]>([]);
  const [banning, setBanning] = useState<RegChange | null>(null);
  const [lifting, setLifting] = useState<RegChange | null>(null);
  if (!me || !open.length || !canReviewRegulation(me.st, me.actor)) return null;
  const close = () => { setDeciding(null); setNote(""); setRules([]); };
  const ruleName = (id: string) => { const r = st.rules.find((x) => x.id === id); return r ? `${id} · ${L(r.label ?? DOC[r.type].name)}` : id; };
  const ok = !!note.trim() && (deciding?.outcome !== "rules_changed" || rules.length > 0);
  return (
    <Card className="mb-6">
      <CardHeader title={say(L_REGULATION_UI.changesAtTheSources)} count={open.length} sub={say(L_REGULATION_UI.whatThePublisherChangedAnd)} />
      <ul className="divide-y divide-line">
        {open.map((c) => (
          <li key={c.id} className="px-5 py-4">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-72">
                <div className="text-[13.5px] font-semibold">{L(c.title)}</div>
                <div className="mt-0.5 text-[12px] text-muted">{L(c.publisher)} · {say(L_REGULATION_UI.found)} {fmtDate(c.at, lang)} · <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent-text">{say(L_REGULATION_UI.openTheSource)}<ExternalLink className="size-3" /></a></div>
                <div className="mt-0.5 text-[12px] text-faint">{say(L_REGULATION_UI.rulesThatCiteIt)}: {listIn(c.rules, "en", { and: false })}</div>
                {c.file ? <p className="mt-2 text-[12.5px]">{say(L_REGULATION_UI.itsDocumentChanged)}</p> : (
                  <details className="mt-2 text-[12.5px]">
                    <summary className="cursor-pointer text-accent-text">{lines(c) === 1 ? say(L_REGULATION_UI.n1LineChanged) : say(linesChangedWords(lines(c)))}</summary>
                    <ul className="mt-2 space-y-1">
                      {c.added.map((l, i) => <li key={`a${i}`} dir="auto" className="rounded bg-ok-soft px-2 py-1 text-start"><span className="font-semibold text-ok">+ </span>{l}</li>)}
                      {c.removed.map((l, i) => <li key={`r${i}`} dir="auto" className="rounded bg-bad-soft px-2 py-1 text-start"><span className="font-semibold text-bad">− </span>{l}</li>)}
                      {!!c.more && <li className="text-muted">{say(moreAtSourceWords(c.more))}</li>}
                    </ul>
                  </details>
                )}
                {/* the model's reading of it (the owner, c105): the reviewer confirms or rejects it; it decides nothing */}
                {!c.file && <Analysis c={c} />}
                {/* the measure, or the lift, Sila read in it: the reviewer approves it as read, or corrects it */}
                {c.proposal && <div className="mt-2"><ReadingOf st={st} r={c.proposal} /></div>}
                {/* what the lines it now says touch in Sila: codes, goods, countries, requirements, open files */}
                {!c.file && c.added.length > 0 && <details className="mt-2 text-[12.5px]">
                  <summary className="cursor-pointer text-accent-text">{say(L_REGULATION_UI.whatItTouches)}</summary>
                  <div className="mt-2"><ImpactOf st={st} text={c.added.join("\n")} /></div>
                </details>}
              </div>
              <div className="flex flex-wrap gap-2">
                {c.proposal && !c.proposal.missing.length && <button onClick={() => approveReading(me.actor, c.proposal!, c)} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>{say(L_REGULATION_UI.approve)}</button>}
                <button onClick={() => (c.proposal?.action === "lift" ? setLifting(c) : setBanning(c))} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>
                  {c.proposal ? (c.proposal.missing.length ? say(L_REGULATION_UI.completeIt) : say(L_REGULATION_UI.correctIt)) : say(L_REGULATION_UI.recordAMeasureFromIt)}</button>
                <button disabled={!canSayNoChange(me.st, me.actor, c)} onClick={() => { setNote(""); setRules([]); setDeciding({ c, outcome: "no_change" }); }} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(L_REGULATION_UI.noChangeToTheRules)}</button>
                <button onClick={() => { setNote(""); setRules([]); setDeciding({ c, outcome: "rules_changed" }); }} className={cx(c.proposal ? btn.secondary : btn.primary, "px-3 py-1.5 text-[12.5px]")}>{say(L_REGULATION_UI.rulesChanged)}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Modal open={!!deciding} onClose={close} wide
        title={deciding?.outcome === "rules_changed" ? say(L_REGULATION_UI.theRulesChangedForIt) : say(L_REGULATION_UI.noChangeToTheRules)}
        footer={<><button onClick={close} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!ok} onClick={() => { if (deciding) decideRegChange(me.actor, deciding.c.id, deciding.outcome, note.trim(), deciding.outcome === "rules_changed" ? rules : undefined); close(); }} className={btn.primary}>{say(L_REGULATION_UI.save)}</button></>}>
        {deciding?.outcome === "rules_changed" && (
          <fieldset className="mb-3">
            <legend className={label}>{say(L_REGULATION_UI.theRulesChangedInThe)}</legend>
            <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
              {[...new Set([...deciding.c.rules, ...st.rules.map((r) => r.id)])].filter((id) => st.rules.some((r) => r.id === id)).map((id) => (
                <label key={id} className="flex cursor-pointer items-center gap-2 text-[12.5px]">
                  <input type="checkbox" checked={rules.includes(id)} onChange={(e) => setRules((x) => (e.target.checked ? [...x, id] : x.filter((y) => y !== id)))} className="size-4 accent-[#0e2a4f]" />
                  <span className={deciding.c.rules.includes(id) ? "font-medium" : "text-muted"}>{ruleName(id)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label htmlFor="reg-note" className={label}>{say(L_REGULATION_UI.whatChangedAndWhyIt)}</label>
        <textarea id="reg-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={field} />
      </Modal>
      {banning && <BanFormFor st={st} text={banning.added.join("\n")} change={banning} onClose={() => setBanning(null)} />}
      {lifting?.proposal && <LiftForm st={st} body={lifting.proposal.body ?? "fts"} lifts={lifting.proposal.lifts ?? []} reading={lifting.proposal} change={lifting} onClose={() => setLifting(null)} />}
    </Card>
  );
}

/** The sources the watcher reads, how each last went, the changes already decided, and reading them all now. */
export function RegSources({ st }: { st: State }) {
  const { L, lang } = useT();
  const say = useSay();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [ran, setRan] = useState<{ changed: string[]; failed: string[] } & NonNullable<State["regulation"]> | null>(null);
  // after reading them now, the server's answer; until then, as the state last had them
  const r = ran ?? st.regulation;
  const decided = (st.regChanges ?? []).filter((c) => c.state !== "open");
  const run = () => { setBusy(true); setProblem(""); api<{ changed: string[]; failed: string[] } & NonNullable<State["regulation"]>>("POST", "/api/regulation/check", {}).then(setRan).catch((e: Error) => setProblem(e.message)).finally(() => setBusy(false)); };
  const name = (id: string) => st.people[id]?.name ? L(st.people[id].name) : "";
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={say(L_REGULATION_UI.sources)} count={r?.sources.length ?? 0} sub={r ? say(readEveryWords(r.every)) : undefined}
          action={<button onClick={run} disabled={busy} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{busy ? say(L_REGULATION_UI.reading) : say(L_REGULATION_UI.readThemNow)}</button>} />
        {problem && <p role="alert" className="px-5 pt-3 text-[12.5px] text-bad">{problem}</p>}
        {ran && <p role="status" className="px-5 pt-3 text-[12.5px] text-muted">{say(readFoundWords(ran.changed.length, ran.failed.length))}</p>}
        {/* (one line: how many, when last read, how many couldn't be read; the list on demand: the owner, c13) */}
        <p className="px-5 py-3 text-[12.5px] text-muted">{say(sourcesSummaryWords(r?.sources.length ?? 0, (r?.sources ?? []).map((x) => x.checked).filter((x): x is string => !!x).sort().at(-1), (r?.sources ?? []).filter((x) => !!x.error).length))}</p>
        {!!r?.sources.length && <div className="border-t border-line px-5 py-2"><More show={say(L_REGULATION_UI.showTheSources)} hide={say(L_REGULATION_UI.hideTheSources)}>
        <ul className="-mx-5 divide-y divide-line">
          {(r?.sources ?? []).map((s) => (
            <li key={s.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3.5">
              <div className="min-w-0 flex-1 basis-72">
                <div className="text-[13.5px] font-semibold">{L(s.title)}</div>
                <div className="mt-0.5 text-[12px] text-muted">{L(s.publisher)} · <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent-text">{new URL(s.url).host}<ExternalLink className="size-3" /></a></div>
                <div className="mt-0.5 text-[12px] text-faint">{say(L_REGULATION_UI.rulesThatCiteIt)}: {listIn(s.rules, "en", { and: false })}</div>
                {s.homeOnly && <p className="mt-1 text-[12px] text-muted">{say(L_REGULATION_UI.answersOnlyFromRussiaRead)}</p>}
                {s.error && <p className="mt-1 text-[12px] text-bad">{say(L_REGULATION_UI.couldnTBeRead)}: <span className="ltr">{s.error}</span></p>}
              </div>
              <div className="w-48 text-[12px] text-muted">
                {/* (its state once: the last read, or not read yet; a failed read is the red line beside it) */}
                {s.checked ? <div>{say(L_REGULATION_UI.read)} {fmtDate(s.checked, lang, true)}</div> : !s.error && <div>{say(L_REGULATION_UI.notReadYet)}</div>}
                {s.changed && <div className="text-faint">{say(L_REGULATION_UI.lastChanged)} {fmtDate(s.changed, lang)}</div>}
              </div>
            </li>
          ))}
        </ul></More></div>}
      </Card>
      {!!r?.stale?.length && (
        <Card>
          <CardHeader title={say(L_REGULATION_UI.regimesToRecheck)} count={r.stale.length} />
          <ul className="divide-y divide-line">{r.stale.map((x) => <li key={`${x.regime}-${x.law}`} className="px-5 py-3 text-[12.5px]">{say(staleRegimeWords(x))}</li>)}</ul>
        </Card>
      )}
      {!!decided.length && (
        <Card>
          <CardHeader title={say(L_REGULATION_UI.reviewed)} count={decided.length} />
          <ul className="divide-y divide-line">
            {decided.map((c) => (
              <li key={c.id} className="px-5 py-3 text-[12.5px]">
                <span className="font-medium">{L(c.title)}</span>
                <span className="text-muted"> · {say(changeDecidedWords(c.state, c.decided?.note, c.decided?.rules))} · {name(c.decided?.by ?? "")} · {c.decided ? fmtDate(c.decided.at, lang) : ""}</span>
                {c.decided?.note && <div className="mt-0.5 text-muted">{c.decided.note}</div>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
