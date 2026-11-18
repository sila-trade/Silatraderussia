"use client";
import { agencyActs, atCustoms } from "@/lib/sila/policy";
import { addProofText, agencyNoteWords, agencyViewWords, askAgainText, askAgainWords, askedFor, askedOnWords, byDocument, checkedCountWords, decisionRecordWords, docsStandWords, liftedWords, onFileWords, outcomeShort, pathShort, placesFor, recordedByWords, refusalRecordWords, refusedTimesWords, requestedOnWords, worst, type About } from "@/lib/sila/agency-words";
import Link from "next/link";
import { useState } from "react";
import { CalendarCheck, CheckCheck, ChevronDown, CircleCheck, CircleDashed, CircleX, FileText, ShieldBan, TriangleAlert } from "lucide-react";
import { fmtDate, fmtNum, homeAt, kwDayOf } from "@/lib/format";
import { decisionOf, agencyScope, agencyChecks, agencyItems, agencyLines, deciders, forAgency, BOOKING, checkSummary, CLASS, isRefusal, kucasClass, lineRisk, measuresFor, measureText, needsBooking, outcomesOf, regimeOf, outcomeName, pathName, PLAN_RULES, planMeaning, refusals, RISK, sidesFor, suggestPath, type AgencyCheck } from "@/lib/sila/agency";
import { docOn, POSTS } from "@/lib/sila/catalog";
import { seesDoc } from "@/lib/sila/view";
import { hasArrived } from "@/lib/sila/engine";
import { flags, outcomeBlockers } from "@/lib/sila/procedure";
import type { Blocker } from "@/lib/sila/refuse";
import { GoAhead } from "./go-ahead";
import type { Me } from "@/lib/sila/me";
import { askDocuments, askQuestion, markAgencyChecked, planAgency, recordOutcome } from "@/lib/sila/store";
import { agencyNames, lineOf } from "@/lib/sila/tariff";
import { acceptedFor, standingOf, type Proof } from "@/lib/sila/conformity";
import { authority, type Cite, govName } from "@/lib/sila/law";
import { endingOf } from "@/lib/sila/ending";
import { agenciesOn } from "@/lib/sila/env";
import { Cites } from "./law";
import { type Bi, kgIn, unitIn } from "@/lib/i18n";
import type { AgencyPath, ChecklistItem, DocType, Measure, Outcome, Shipment, State } from "@/lib/sila/types";
import { useMe } from "@/lib/sila/me";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, field, Flag, label, More, Select } from "../ui";
import { AnswerBy, byOf, useNow, useSay, WithRefs } from "./bits";
import { MetaLine, StepList, type Step } from "./steps";
import type { Meta, PageBlock } from "@/lib/sila/page";
import { agencyRowCard } from "@/lib/sila/agency-page";
import { AG_SCREEN_UI } from "@/lib/sila/agency-ui";
import { UI } from "@/lib/sila/ui-words";
import { AG_DATA_UI } from "@/lib/sila/agency-ui";
import { rowDoc, rowDocId } from "@/lib/sila/rows";

export { agencyLive, releaseOf } from "@/lib/sila/agency";

/**
 * A file as a row in the agency's lists, in three lines: the goods and when they land; who sends them and where they
 * arrive; and the one thing that matters now (a document problem, still to plan, or the plan).
 */
export function AgencyRow({ s, st, inTodo }: { s: Shipment; st: State; inTodo?: boolean }) {
  const me = useMe();
  const { L, lang } = useT();
  if (!me) return null;
  const exp = st.orgs[s.exporter];
  // what the row says: the rules core decides (agency-page.ts agencyRowCard)
  const m = agencyRowCard(st, s, me.org, inTodo), tone = { ok: "text-ok", bad: "text-bad", warn: "font-medium text-warn", plain: "text-fg", muted: "text-muted" } as const;
  const marks: React.ReactNode[] = [
    m.problems && <Badge key="f" tone="bad">{L(m.problems)}</Badge>,
    m.mark && <span key="m" className={tone[m.mark.tone]}>{L(m.mark.text)}{m.mark.booked && <span className="text-muted"> · {L(m.mark.booked.kind)} · {fmtDate(m.mark.booked.on, lang)}</span>}</span>,
    m.toCome && <span key="c" className="text-muted">{L(m.toCome)}</span>,
  ].filter(Boolean);
  return (
    <Link href={`/agency/file/?id=${s.id}`} className="block px-5 py-3 hover:bg-surface-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[13.5px] font-semibold leading-snug">{L(s.goods)}</span>
        <span className="shrink-0 text-[12.5px] font-medium">{fmtDate(s.eta, lang)}</span>
      </div>
      <div className="mt-0.5 flex items-baseline justify-between gap-3 text-[12px] text-muted">
        <span className="min-w-0 truncate"><Flag cc={exp?.country ?? s.origin.country} /> {L(exp?.short ?? { en: "", ar: "" })} → {L(POSTS[s.post].name)}</span>
        <span className="ltr shrink-0 font-mono text-faint">{s.id}</span>
      </div>
      {marks.length > 0 && <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">{marks}</div>}
    </Link>
  );
}

const MARK = { pass: CircleCheck, fail: CircleX, warn: TriangleAlert, pending: CircleDashed } as const;
const MARK_TONE = { pass: "text-ok", fail: "text-bad", warn: "text-warn", pending: "text-faint" } as const;

/** Everything Sila checked on the documents, on demand: each check, what it found, and the rule behind it. */
function CheckRows({ checks }: { checks: AgencyCheck[] }) {
  const { L } = useT();
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-surface-solid">
      {checks.map((c) => {
        const Icon = MARK[c.state];
        return (
          <li key={c.key} className="flex items-start gap-2.5 px-3 py-2.5">
            <Icon className={cx("mt-0.5 size-4 shrink-0", MARK_TONE[c.state])} />
            <div className="min-w-0 flex-1">
              <div className="font-medium text-fg">{L(c.label)}</div>
              <div className={c.state === "fail" ? "text-bad" : c.state === "warn" ? "text-warn" : "text-muted"}><WithRefs text={L(c.detail)} /></div>
              <Cites cs={c.cite} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The documents as the agency needs to know them: what's wrong with each, in plain words, and one press that asks the
 * importer's side for every correction (one question per document, onto the checklist of whoever sent it). What's still
 * to come and what's in order are one line each; every check and its rule open on demand.
 */
function DocumentCheck({ s, me, checks, ahead, readOnly }: { s: Shipment; me: Me; checks: AgencyCheck[]; ahead: boolean; readOnly?: boolean }) {
  const { L } = useT();
  const say = useSay();
  const groups = byDocument(checks);
  const wrong = groups.filter((g) => worst(g) === "fail" || worst(g) === "warn");
  const coming = groups.filter((g) => worst(g) === "pending");
  // the documents in order (the goods themselves only say something when something is wrong with them)
  const fine = groups.filter((g) => worst(g) === "pass" && !!g.doc);
  const asked = (g: About) => askedFor(s, me.org.id, g.doc);
  const toAsk = readOnly ? [] : wrong.filter((g) => g.doc && !asked(g));
  const [by, setBy] = useState("");
  // a certificate is replaced by whoever issued it; the supplier's own papers are amended
  const askAll = () => askDocuments(me.actor, s.id, toAsk.map((g) => ({ type: g.doc!, text: askAgainText(g.doc!, g.checks, ahead) })), byOf(by));
  const names = (gs: About[]) => gs.map((g) => L(g.name)).join(say(AG_SCREEN_UI.text));
  return (
    <div className="space-y-3">
      {wrong.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface-solid">
          {wrong.map((g) => {
            const q = asked(g);
            return (
              <li key={g.key} className="px-3 py-2.5">
                <div className="flex items-center gap-2">
                  {worst(g) === "fail" ? <CircleX className="size-4 shrink-0 text-bad" /> : <TriangleAlert className="size-4 shrink-0 text-warn" />}
                  <span className="min-w-0 flex-1 font-medium text-fg">{L(g.name)}</span>
                  {q ? <span className="shrink-0 text-[12px] text-muted">{say(requestedOnWords(q.at))}</span>
                    : !g.doc && <span className="shrink-0 text-[12px] text-muted">{say(AG_SCREEN_UI.canTBeCorrectedOn)}</span>}
                </div>
                <ul className="mt-1 space-y-0.5 ps-6">
                  {g.checks.filter((c) => c.state === "fail" || c.state === "warn").map((c) => <li key={c.key} className={c.state === "fail" ? "text-bad" : "text-warn"}><WithRefs text={L(c.detail)} /></li>)}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      {coming.length > 0 && <p className="flex items-start gap-2 text-muted"><CircleDashed className="mt-0.5 size-4 shrink-0 text-faint" /><span>{say(AG_SCREEN_UI.notSentYet)}{names(coming)}</span></p>}
      {fine.length > 0 && <p className="flex items-start gap-2 text-muted"><CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /><span>{say(AG_SCREEN_UI.inOrder)}{names(fine)}</span></p>}
      {toAsk.length > 0 && <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><button onClick={askAll} className={cx(btn.primary, "w-full sm:w-auto")}>{say(askAgainWords(toAsk.map((g) => g.doc!)))}</button>
        <AnswerBy id="agency-by" value={by} onChange={setBy} /></div>}
      <div><More show={say(checkedCountWords(checks.length))} hide={say(AG_SCREEN_UI.hide)}><div className="my-2"><CheckRows checks={checks} /></div></More></div>
    </div>
  );
}

/**
 * The agency's work on a shared file, as steps, drawn from its page's model (agency-page.ts agencyStepList): check the
 * documents against its rules before the goods land, plan what happens on arrival, and record the outcome its own system
 * decided. The model says each step; the screen carries the forms. `onPlan`: open the plan's form, or close it.
 */
export function AgencySteps({ s, me, block, onPlan }: { s: Shipment; me: Me; block: PageBlock; onPlan: (on: boolean) => void }) {
  const say = useSay();
  const st = me.st;
  const side = s.agencies?.[me.org.id];
  // (the checks themselves, and what the outcome's form records was still open: the forms' data)
  const checks = agencyChecks(st, s, me.org), sum = checkSummary(checks);
  const open = flags(outcomeBlockers(st, s, me.org.id, "-"));
  const now = useNow();
  const ahead = !hasArrived(s, now);
  const allChecks = (show: Bi) => <More show={say(show)} hide={say(AG_SCREEN_UI.hide)}><div className="my-2"><CheckRows checks={checks} /></div></More>;
  const lines = (ts?: Bi[]) => ts?.map((t, i) => <p key={i} className="text-muted">{say(t)}</p>);
  const steps: Step[] = (block.steps ?? []).map((x) => {
    const head: Step = { name: say(x.name), done: say(x.done), state: x.state, ...(x.hint ? { hint: say(x.hint) } : {}) };
    const metaOf = (m?: Meta) => m && <span className="block"><MetaLine m={m} /></span>;
    switch (x.key) {
      case "check": return { ...head,
        meta: x.meta && <>{metaOf({ ...x.meta, extra: undefined })}{x.meta.extra && checks.length > 0 && allChecks(x.meta.extra)}</>,
        body: x.state === "current" && <>
          {checks.length > 0 && <DocumentCheck s={s} me={me} checks={checks} ahead={ahead} />}
          {lines(x.text)}
          {!sum.fail && !sum.pending && <button onClick={() => markAgencyChecked(me.actor, s.id)} className={cx(btn.primary, "w-full sm:w-auto")}><CheckCheck className="size-4" />{say(AG_SCREEN_UI.markTheDocumentsChecked)}</button>}
        </> };
      case "plan": return { ...head,
        meta: x.meta && <>
          {x.meta.status && <span className="block font-medium text-fg">{say(x.meta.status)}</span>}
          {metaOf({ ...x.meta, status: undefined })}
          {x.warn && <span className="block font-medium text-warn">{say(x.warn)}</span>}
          {x.state === "done" && x.form && <button onClick={() => onPlan(true)} className="mt-1 text-[12.5px] font-medium text-accent-text hover:underline">{say(AG_SCREEN_UI.changeThePlan)}</button>}
        </>,
        ...(x.state === "later" && x.form ? { hint: <>{x.hint && say(x.hint)} <button onClick={() => onPlan(true)} className="font-medium text-accent-text hover:underline">{say(AG_SCREEN_UI.planNow)}</button></> } : {}),
        body: x.state === "current" && <PlanForm s={s} me={me} onDone={() => onPlan(false)} onCancel={side?.plan ? () => onPlan(false) : undefined} /> };
      default: return { ...head,
        meta: metaOf(x.meta),
        ...(x.state === "later" && x.form ? { hint: <>{x.hint && <span className="block">{say(x.hint)}</span>}<EarlyOutcome s={s} me={me} open={open} /></> } : {}),
        body: x.state === "current" && <>{lines(x.text)}<OutcomeForm s={s} me={me} /></> };
    }
  });
  return <StepList title={block.title ? say(block.title) : undefined} status={block.line ? say(block.line) : undefined} steps={steps} />;
}

/**
 * The plan for the goods on arrival: Sila suggests one from the risk (food) or the inspection report and the product
 * class (KUCAS goods); the inspector decides it, with the day and place expected, and the importer and broker see it.
 * The appointment itself is made in the agency's own system.
 */
function PlanForm({ s, me, onDone, onCancel }: { s: Shipment; me: Me; onDone: () => void; onCancel?: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const side = s.agencies?.[me.org.id];
  const call = suggestPath(me.st, s, me.org);
  const paths = agencyScope(me.org)?.paths ?? [];
  const [path, setPath] = useState<AgencyPath>(side?.plan?.path ?? call?.path ?? paths[0]);
  const places = placesFor(s, path);
  const [day, setDay] = useState(() => kwDayOf(side?.booked?.on ?? s.eta));
  const [place, setPlace] = useState(() => Math.max(0, places.findIndex((p) => p.en === side?.booked?.place.en)));
  // the rule's plan, confirmed in one press; another plan, the one the agency set in its own system, is recorded under "Your system set another plan"
  const [choosing, setChoosing] = useState(!call?.path || !!side?.plan);
  const booking = needsBooking(me.org, path);
  // the plan stands without a day: the day is added once the arrival date is known
  const save = (p: AgencyPath) => { planAgency(me.actor, s.id, p, needsBooking(me.org, p) && day ? { on: homeAt(day, "09:00"), place: places[place] } : undefined); onDone(); };
  const reasons = (rs: { text: Bi; cite: Cite[] }[] | undefined, tone?: "bad") => <Reasons rs={rs} tone={tone} />;
  const how = <AllRules me={me} call={call} />;
  const hasRules = (PLAN_RULES[authority(me.org)] ?? []).length > 0 || !!call?.always?.length;
  const missing = <Missing call={call} />;
  const why = <Why call={call} />;
  // the goods can't come in: nothing to plan
  if (call && !call.path) return <div className="space-y-3"><NoEntry call={call} />{missing}{why}{how}</div>;
  const or = <Or me={me} call={call} />;
  if (call?.path && !choosing) {
    const book = needsBooking(me.org, call.path) || (!!call.alt && needsBooking(me.org, call.alt));
    return (
      <div className="space-y-3">
        {/* the plan once, in the law's words; whether the law requires it, and where; then when and where it happens */}
        <div className="rounded-xl bg-accent-soft px-3 py-2.5">
          <div className="font-medium text-fg">{L(call.required ?? pathName(me.org, call.path))}</div>
          <div className="mt-0.5 text-[12.5px] text-muted">{call.set ? say(AG_SCREEN_UI.requiredByLaw) : say(AG_SCREEN_UI.defaultUnderTheLaw)} · <Cites cs={call.cite} /></div>
          {book && <div className="mt-0.5 text-muted">{day ? <>{say(AG_SCREEN_UI.expected)} {fmtDate(homeAt(day, "09:00"), lang)} · {L(places[place])}</> : say(AG_SCREEN_UI.theDayIsAddedOnce)}</div>}
        </div>
        {missing}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => save(call.path!)} className={btn.primary}><CalendarCheck className="size-4" />{call.set ? say(AG_SCREEN_UI.confirmThePlan) : L(pathShort(me.org, call.path))}</button>
          {call.alt && !call.set && <button onClick={() => save(call.alt!)} className={btn.secondary}>{L(pathShort(me.org, call.alt))}</button>}
          {/* the agency decides in its own system: what it set there is recorded, whatever the rules give */}
          {call.set && <button onClick={() => setChoosing(true)} className={btn.ghost}>{say(AG_SCREEN_UI.yourSystemSetAnotherPlan)}</button>}
        </div>
        {or}
        {(!!call.triggers?.length || hasRules) && (
          <More show={say(AG_SCREEN_UI.whyThisPlan)} hide={say(AG_SCREEN_UI.hide)}>
            <div className="my-2 space-y-3">
              {!!call.triggers?.length && reasons(call.triggers)}
              {how}
            </div>
          </More>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {missing}
      {call?.path && <p className="text-muted">{call.set ? say(AG_SCREEN_UI.requiredByLaw) : say(AG_SCREEN_UI.defaultUnderTheLawUnless)}: <span className="font-medium text-fg">{L(call.required ?? pathName(me.org, call.path))}</span> <Cites cs={call.cite} /></p>}
      {or}
      {call?.path && call.set && <p className="text-muted">{say(AG_SCREEN_UI.recordThePlanYourSystem)}</p>}
      {why}
      <fieldset className="space-y-1.5">
        <legend className={label}>{say(AG_SCREEN_UI.onArrival)}</legend>
        {paths.map((p) => (
          <label key={p} className={cx("flex cursor-pointer items-center gap-2.5 rounded-lg border bg-surface-solid px-3 py-2", path === p ? "border-sea-400 bg-accent-soft" : "border-line")}>
            <input type="radio" name="plan" checked={path === p} onChange={() => setPath(p)} className="size-4" />
            <span className="text-[13px]">{L(pathName(me.org, p))}</span>
          </label>
        ))}
      </fieldset>
      {booking && (
        <div className="flex flex-wrap items-end gap-2">
          <div><label htmlFor="ag-day" className={label}>{say(AG_SCREEN_UI.expectedOn)}</label><input id="ag-day" type="date" value={day} min={s.eta ? kwDayOf(s.eta) : undefined} onChange={(e) => setDay(e.target.value)} className={cx(field, "w-auto py-2")} /></div>
          <div className="min-w-0 flex-1"><label htmlFor="ag-place" className={label}>{say(AG_SCREEN_UI.where)}</label>
            <Select id="ag-place" value={place} onChange={(e) => setPlace(Number(e.target.value))} className={cx(field, "py-2")}>{places.map((p, i) => <option key={i} value={i}>{L(p)}</option>)}</Select></div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => save(path)} className={btn.primary}><CalendarCheck className="size-4" />{say(AG_SCREEN_UI.saveThePlan)}</button>
        {(onCancel || (call?.path && !side?.plan)) && <button onClick={() => (onCancel ? onCancel() : setChoosing(false))} className={btn.ghost}>{say(UI.cancel)}</button>}
      </div>
      {how}
    </div>
  );
}

type Call = ReturnType<typeof suggestPath>;
/** Reasons the rules give, each with its law. */
function Reasons({ rs, tone }: { rs?: { text: Bi; cite: Cite[] }[]; tone?: "bad" }) {
  const { L } = useT();
  if (!rs?.length) return null;
  return (
    <ul className={cx("space-y-1.5 text-[12.5px]", tone === "bad" ? "text-bad" : "text-fg")}>
      {rs.map((r, i) => <li key={i}><span className="first-letter:uppercase">{L(r.text)}</span> <Cites cs={r.cite} /></li>)}
    </ul>
  );
}
/** Every rule that sets the agency's plan, in order, and what applies to every consignment, on demand. */
function AllRules({ me, call }: { me: Me; call: Call }) {
  const { L } = useT();
  const say = useSay();
  const rules = PLAN_RULES[authority(me.org)] ?? [];
  if (!rules.length && !call?.always?.length) return null;
  return (
    <More show={say(AG_SCREEN_UI.allTheRules)} hide={say(AG_SCREEN_UI.hide)}>
      {!!call?.always?.length && (
        <div className="my-2">
          <div className="mb-1 text-[12px] font-medium text-muted">{say(AG_SCREEN_UI.onEveryConsignmentWhateverThe)}</div>
          <Reasons rs={call.always} />
        </div>
      )}
      <ol className="my-2 divide-y divide-line rounded-lg border border-line bg-surface-solid text-[12.5px]">
        {rules.map((r, i) => (
          <li key={i} className="px-3 py-2">
            <div className="text-fg">{L(r.when)} <span className="text-muted">{say(AG_SCREEN_UI.text2)} {L(r.then)}</span></div>
            <Cites cs={r.cite} />
          </li>
        ))}
      </ol>
      <p className="text-[12px] text-faint">{say(AG_SCREEN_UI.theFirstRuleThatApplies)}</p>
    </More>
  );
}
/** What's missing comes first: the plan is what it therefore takes. */
function Missing({ call }: { call: Call }) {
  const say = useSay();
  if (!call?.seizure?.length) return null;
  return <div className="rounded-xl bg-bad-soft px-3 py-2.5"><div className="mb-1 text-[12px] font-medium text-bad">{say(AG_SCREEN_UI.missingTheConsignmentMayBe)}</div><Reasons rs={call.seizure} tone="bad" /></div>;
}
function Why({ call }: { call: Call }) {
  const say = useSay();
  if (!call?.triggers?.length) return null;
  return <div><div className="mb-1 text-[12px] font-medium text-muted">{say(AG_SCREEN_UI.whyOnThisFile)}</div><Reasons rs={call.triggers} /></div>;
}
/** The goods can't come in: nothing to plan. */
function NoEntry({ call }: { call: NonNullable<Call> }) {
  const { L } = useT();
  return <div className="rounded-xl bg-bad-soft px-3 py-2.5 text-bad"><div className="font-medium">{L(call.required ?? call.why)}</div><Cites cs={call.cite} /></div>;
}
/** The condition under which the rules allow the other plan. */
function Or({ me, call }: { me: Me; call: Call }) {
  const { L } = useT();
  const say = useSay();
  if (!call?.path || call.set || !call.alt || !call.altWhen) return null;
  return <p className="text-[12.5px] text-muted"><span className="font-medium text-fg">{say(AG_SCREEN_UI.or)} {L(pathShort(me.org, call.alt)).toLowerCase()}</span>: {L(call.altWhen.text)} <Cites cs={call.altWhen.cite} /></p>;
}

/**
 * The file as the agency's desk shows it while agencies only view on Sila (env.ts): its decision as the broker recorded
 * it from the agency's notice, Sila's checks on the documents it reads, and the plan its rules give for arrival. The
 * agency decides in its own system.
 */
export function AgencyReview({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const st = me.st;
  const checks = agencyChecks(st, s, me.org);
  const sum = checkSummary(checks);
  const body = authority(me.org);
  const end = endingOf(st, s, now);
  const decision = end.find((x) => x.id === `decision:${body}`), hold = end.find((x) => x.id === `hold:${body}`);
  const call = suggestPath(st, s, me.org);
  const plans = (agencyScope(me.org)?.paths.length ?? 0) > 0;
  const yours = s.checklist.filter((i) => rowDocId(i) && seesDoc(st, s, me.org.id, rowDocId(i)!)).map((i) => docOn(s, i.type));
  const rec = decision?.state === "done" ? decision.rec : undefined;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={say(AG_SCREEN_UI.decision)} sub={rec
          ? <>{L(rec.what ?? decision!.done)}{rec.ref && <> · <span className="ltr font-mono">{rec.ref}</span></>} · {fmtDate(rec.on, lang)}</>
          : say(agencyViewWords(s, now))} />
        <div className="space-y-2 px-5 py-4 text-[13px]">
          <p className="text-muted">{say(decisionRecordWords(st, s, rec))}</p>
          {hold && <p><span className="font-medium text-fg">{L(hold.state === "done" ? hold.done : hold.name)}</span>{hold.rec?.ref && <> · <span className="ltr font-mono">{hold.rec.ref}</span></>}{hold.state !== "done" && hold.hint && <span className="text-muted"> · {L(hold.hint)}</span>}</p>}
        </div>
      </Card>
      <Card>
        <CardHeader title={say(AG_SCREEN_UI.documents)} sub={say(docsStandWords(sum, checks.length > 0)) || undefined} />
        <div className="px-5 py-4 text-[13px]">
          {checks.length ? <DocumentCheck s={s} me={me} checks={checks} ahead={false} readOnly />
            : <p className="text-muted">{yours.length ? say(onFileWords(yours)) : say(AG_SCREEN_UI.nothingToCheckOnThe)}</p>}
        </div>
      </Card>
      {plans && call && (
        <Card>
          <CardHeader title={say(AG_SCREEN_UI.arrivalPlan)} sub={call.path ? (call.set ? say(AG_SCREEN_UI.requiredByLaw) : say(AG_SCREEN_UI.defaultUnderTheLaw)) : undefined} />
          <div className="space-y-3 px-5 py-4 text-[13px]">
            {call.path ? <div className="font-medium text-fg">{L(call.required ?? pathName(me.org, call.path))} <Cites cs={call.cite} /></div> : <NoEntry call={call} />}
            <Missing call={call} />
            <Or me={me} call={call} />
            <Why call={call} />
            <AllRules me={me} call={call} />
          </div>
        </Card>
      )}
    </div>
  );
}

/** The goods lines that need the agency, with their risk (food) or KUCAS class, as Kuwait's tariff names them. */
export function AgencyGoods({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const lines = agencyLines(me.st, s, me.org);
  const pl = s.checklist.find((i) => i.type === "PL" && rowDocId(i));
  const plLines = pl ? rowDoc(me.st, pl)?.lines ?? [] : [];
  return (
    <Card>
      <CardHeader title={say(AG_SCREEN_UI.goodsForYourRelease)} count={lines.length} />
      {lines.length ? (
        <ul className="divide-y divide-line">
          {lines.map((l, i) => {
            const kw = lineOf(l.hs);
            const risk = regimeOf(me.org)?.scheme === "food" ? lineRisk(me.st, s, l, me.org) : undefined;
            const packed = plLines.find((x) => x.hs === l.hs);
            return (
              <li key={i} className="px-5 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"><span className="text-[13.5px] font-medium">{L(l.desc)}</span><span className="ltr font-mono text-[12px] text-muted">{l.hs}</span></div>
                <div className="mt-0.5 text-[12px] text-muted"><Flag cc={l.origin ?? s.origin.country} /> {fmtNum(l.qty, lang)} {unitIn(l.unit, lang)}{l.grossKg > 0 ? ` · ${kgIn(fmtNum(l.grossKg, lang), lang)}` : ""}{l.model ? ` · ${l.model}` : ""}{kw && kw.agencies.length ? ` · ${agencyNames(kw.agencies).map(L).join(say(AG_SCREEN_UI.text))}` : ""}</div>
                {packed?.batch && <div className="text-[12px] text-muted">{say(AG_SCREEN_UI.batch)} <span className="ltr font-mono">{packed.batch}</span>{packed.produced ? ` · ${say(AG_SCREEN_UI.made)} ${fmtDate(packed.produced, lang)}` : ""}{packed.expires ? ` · ${say(AG_SCREEN_UI.expires)} ${fmtDate(packed.expires, lang)}` : ""}</div>}
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px]">{risk
                  ? <><Badge tone={risk.risk === "high" ? "bad" : risk.risk === "medium" ? "warn" : "neutral"}>{L(RISK[risk.risk])}</Badge><span className="text-muted first-letter:uppercase">{L(risk.reason)}</span></>
                  : regimeOf(me.org)?.scheme === "conformity" && <span className="text-muted">{L(CLASS[kucasClass(l.hs)])}</span>}</div>
              </li>
            );
          })}
        </ul>
      ) : <p className="px-5 py-4 text-[12.5px] text-muted">{say(AG_SCREEN_UI.waitingForTheSupplierS)}</p>}
    </Card>
  );
}

/**
 * Proof of conformity, for each kind of regulated goods on the file: what Kuwait accepts in place of testing again, what
 * of it is on the file and what is missing (asked of the broker in one press), when the agency tests, and, on demand,
 * what the inspector checks on every consignment, the tests and the rule. The decisions are the agency's.
 */
/** One list of the conformity card, opened under its own heading. */
function Opens({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text hover:underline">
        {label}<ChevronDown className={cx("size-3.5 transition", open && "rotate-180")} />
      </button>
      {open && <div className="mb-2 mt-1.5">{children}</div>}
    </div>
  );
}

export function AgencyConformity({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const { consignment, groups } = standingOf(me.st, s, me.org);
  if (!groups.length) return null;
  const asked = (type?: DocType) => s.customs.questions.find((q) => q.org === me.org.id && q.type === type && q.state === "open");
  // (asking the broker is an act: only where agencies act on Sila)
  const acts = agencyActs(me.st, me.actor, s);
  const ask = (p: Proof, goods: Bi) => askQuestion(me.actor, s.id, addProofText(p.what, goods), p.doc);
  const head = "mb-1 mt-3 text-[12px] font-semibold text-muted first:mt-0";
  return (
    <div data-show="agency-tests" className="scroll-mt-28"><Card>
      <CardHeader title={say(AG_SCREEN_UI.certificatesAndTests)} />
      <ul className="divide-y divide-line">
        {consignment && (
          <li className="px-5 py-3.5 text-[13px]">
            <div className="mb-1.5 font-semibold">{say(AG_SCREEN_UI.thisShipment)}</div>
            {consignment.missing ? <MissingProof p={consignment.missing} q={asked(consignment.missing.doc)} onAsk={acts ? () => ask(consignment.missing!, AG_DATA_UI.shipment) : undefined} />
              : consignment.onFile && <OnFileProof p={consignment.onFile} />}
          </li>
        )}
        {groups.map(({ group, lines, missing, onFile, testing, tests }) => (
          <li key={group.id} className="px-5 py-4 text-[13px]">
            <div className="font-semibold">{L(group.goods)}</div>
            <ul className="mt-2 space-y-2">
              {/* what comes inside the shipment's missing report is asked for there, once */}
              {missing.map((p, i) => <li key={`m${i}`}><MissingProof p={p} q={asked(p.doc)} onAsk={!acts || consignment?.missing?.doc === p.doc ? undefined : () => ask(p, group.goods)} /></li>)}
              {onFile.map((p, i) => <li key={`f${i}`}><OnFileProof p={p} /></li>)}
            </ul>
            <p className="mt-2 text-fg">{L(testing)}</p>
            <div className="mt-2">
              <Opens label={say(AG_SCREEN_UI.details)}>
                <div className="rounded-xl bg-surface-2/60 px-4 py-3 text-[12.5px]">
                  <div className={head}>{say(AG_SCREEN_UI.whatKuwaitAccepts)}</div>
                  <ul className="list-disc space-y-0.5 ps-5 text-fg">{acceptedFor(group, lines).map((x, i) => <li key={i}>{L(x)}</li>)}</ul>
                  <div className={head}>{say(AG_SCREEN_UI.checkedOnArrival)}</div>
                  <ul className="list-disc space-y-0.5 ps-5 text-fg">{group.inspect.map((x, i) => <li key={i}>{L(x)}</li>)}</ul>
                  <div className={head}>{tests === "needed" ? say(AG_SCREEN_UI.theTestCovers) : say(AG_SCREEN_UI.ifSampledTheLabChecks)}</div>
                  <ul className="space-y-1">
                    {group.tests.map((t, i) => (
                      <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="min-w-0 flex-1 basis-56 text-fg">{L(t.what)}</span>{t.cite ? <Cites cs={t.cite} className="min-w-0" /> : <span className="ltr min-w-0 text-muted">{t.basis}</span>}
                      </li>
                    ))}
                  </ul>
                  <div className={head}>{say(AG_SCREEN_UI.tariffLines)}</div>
                  <p className="ltr text-start font-mono text-muted">{lines.map((l) => l.hs).join(" · ")}</p>
                  <div className={head}>{say(AG_SCREEN_UI.sources)}</div>
                  <ul className="space-y-0.5">{group.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer noopener" className="ltr text-accent-text hover:underline">{x.name}</a></li>)}</ul>
                </div>
              </Opens>
            </div>
          </li>
        ))}
      </ul>
    </Card></div>
  );
}

/** Proof Kuwait accepts that isn't on the file: what it is, and the question to the broker (or when it was asked). */
function MissingProof({ p, q, onAsk }: { p: Proof; q?: { at: string }; onAsk?: () => void }) {
  const { L } = useT();
  const say = useSay();
  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" />
      <span className="min-w-0 flex-1 basis-48"><span className="font-medium text-fg">{say(AG_SCREEN_UI.missing)}{L(p.what)}</span>{p.detail && <span className="block text-[12.5px] text-muted">{L(p.detail)}</span>}</span>
      {onAsk && (q ? <span className="shrink-0 text-muted">{say(askedOnWords(q.at))}</span>
        : <button type="button" onClick={onAsk} className={cx(btn.secondary, "shrink-0 px-2.5 py-1 text-[12.5px]")}>{say(AG_SCREEN_UI.askTheBroker)}</button>)}
    </div>
  );
}

function OnFileProof({ p }: { p: Proof }) {
  const { L } = useT();
  return (
    <div className="flex items-start gap-3">
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" />
      <span className="min-w-0"><span className="text-fg">{L(p.what)}</span>{p.detail && <span className="block text-[12.5px] text-muted">{L(p.detail)}</span>}</span>
    </div>
  );
}

/** The agency's views of the file, which the trader sees too. */
export function AgencyViews({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const views = s.agencies?.[me.org.id]?.views ?? [];
  return (
    <Card>
      <CardHeader title={say(AG_SCREEN_UI.accessLog)} count={views.length} action={<FileText className="size-4 text-faint" />} />
      <ul className="divide-y divide-line text-[12.5px]">
        {[...views].reverse().slice(0, 12).map((v, i) => <li key={i} className="flex justify-between gap-3 px-5 py-2.5"><span>{L(me.st.people[v.by]?.name ?? { en: "", ar: "" })}</span><span className="text-faint">{fmtDate(v.at, lang, true)}</span></li>)}
      </ul>
    </Card>
  );
}

/** On an approval, for the importer and the broker: what the agency plans and checked ahead of arrival. */
export function AgencyNote({ s, st, it, className }: { s: Shipment; st: State; it: ChecklistItem; className?: string }) {
  const say = useSay();
  const sides = sidesFor(st, s, it);
  if (!sides.length) return null;
  return (
    <>
      {sides.map(({ o, side }) => (
        <div key={o.id} className={cx("mt-1 text-[12px] font-medium text-sea-600", className)}>{say(agencyNoteWords(o, side))}</div>
      ))}
    </>
  );
}

/**
 * Every agency whose release the goods need, and where it stands: for the importer and the broker what it plans and
 * when, and for customs too, whose release of the goods follows the agencies' (the declaration is held for them).
 * An agency that hasn't acted yet is listed all the same.
 */
export function AgenciesCard({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const measures = measuresFor(me.st, s);
  const needed = Object.values(me.st.orgs).filter((o) => o.kind === "agency" && !o.removed && forAgency(me.st, s, o)).map((o) => o.id);
  const ids = [...new Set([...needed, ...Object.keys(s.agencies ?? {}), ...measures.map((m) => m.org)])];
  const sides = ids.map((id) => ({ o: me.st.orgs[id], side: s.agencies?.[id] ?? { views: [] }, ms: measures.filter((m) => m.org === id) })).filter((x) => x.o);
  // the bodies the tariff names that the file doesn't reach on Sila: they decide on the declaration in their own systems
  const off = deciders(me.st, s).filter((d) => !d.org || !sides.some((x) => x.o.id === d.org!.id));
  if (!atCustoms(s) || (!sides.length && !off.length)) return null;
  // (no agency in the MVP: none on Sila, and none on the trade's, the broker's or customs' screens)
  if (!agenciesOn()) return null;
  const customs = me.ws === "customs";
  // each body's decision as the file holds it: from its desk, or as the broker or the importer recorded it from its notice
  const bodies = deciders(me.st, s);
  const decided = (o: { id: string }) => { const x = bodies.find((d) => d.org?.id === o.id); return x ? decisionOf(me.st, s, x) : undefined; };
  return (
    <Card>
      <CardHeader title={say(AG_SCREEN_UI.agencies)} count={sides.length + off.length} sub={customs ? say(AG_SCREEN_UI.theirReleaseComesBeforeCustoms) : undefined} />
      <ul className="divide-y divide-line">
        {sides.map(({ o, side, ms }) => {
          const release = agencyItems(s, o).approvals[0], dec = decided(o);
          const status = dec ? <Badge tone={isRefusal(dec.kind) ? "bad" : dec.kind === "released" ? "ok" : "warn"}>{L(outcomeShort(o, dec.kind))}</Badge>
            : side.plan ? <Badge tone="neutral">{say(AG_SCREEN_UI.planned)}</Badge>
              // a body without a plan step here: nothing to badge until it decides
              : agencyScope(o)?.paths.length ? <Badge tone="warn">{say(AG_SCREEN_UI.notPlannedYet)}</Badge> : null;
          return (
            <li key={o.id} className="space-y-1.5 px-5 py-3.5 text-[12.5px]">
              <div className="flex items-center justify-between gap-2"><span className="text-[13px] font-semibold">{L(govName(o))}{release && <span className="font-normal text-muted"> · {L(release.label)}</span>}</span>{status}</div>
              {ms.map((m) => <p key={m.id} className={cx("flex items-start gap-1.5", m.action === "ban" ? "font-medium text-bad" : "text-fg")}><ShieldBan className="mt-0.5 size-3.5 shrink-0" /><span>{L(measureText(me.st, m))} <span className="ltr font-mono text-[12px] text-muted">{m.ref}</span></span></p>)}
              {/* the badge names the outcome; what follows its colon ("re-export within 30 days") is said here */}
              {dec && <p className="text-muted">{say(AG_SCREEN_UI.decidedInItsOwnSystem)}{(([, ...r]) => r.length ? `: ${r.join(":").trim()}` : "")(L(outcomeName(o, dec.kind)).split(":"))}{dec.ref && <> · <span className="ltr font-mono">{dec.ref}</span></>} · {fmtDate(dec.on, lang)}{dec.note ? ` · ${dec.note}` : ""}
                {/* (recorded from its notice by the broker or the importer: the person, or its company where this desk doesn't see its people) */}
                {dec.from === "record" && <> · {say(recordedByWords(me.st, dec.by, dec.org))}</>}</p>}
              {!dec && side.plan && <p><span className="font-medium">{L(pathName(o, side.plan.path))}</span>{side.booked && <> · {L(BOOKING[side.booked.kind])} {say(AG_SCREEN_UI.on)} {fmtDate(side.booked.on, lang)} · {L(side.booked.place)}</>}</p>}
              {!dec && side.plan && !customs && <p className="text-muted">{L(planMeaning(o, side.plan.path))}</p>}
              {!dec && <p className="text-muted">{side.checked ? say(AG_SCREEN_UI.checkedTheDocuments) : say(AG_SCREEN_UI.hasnTCheckedTheDocuments)}</p>}
            </li>
          );
        })}
        {off.map((d) => (
          <li key={d.id} className="space-y-1.5 px-5 py-3.5 text-[12.5px]">
            <div className="text-[13px] font-semibold">{L(d.org ? govName(d.org) : d.name)}</div>
            <p className="text-muted">{say(AG_SCREEN_UI.decidesOnTheDeclarationIn)}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * The outcome on the goods, decided in the agency's own system and recorded here with its reference: release, re-test,
 * re-export or destruction. A refusal goes on the supplier's record.
 */
/** The agency's outcome before the procedure expects it (the goods not here yet): its own call. */
function EarlyOutcome({ s, me, open }: { s: Shipment; me: Me; open: Blocker[] }) {
  const say = useSay();
  const [shown, setShown] = useState(false);
  return (
    <>
      {!shown ? <button onClick={() => setShown(true)} className={cx(btn.secondary, "mt-2 px-3 py-1.5 text-[12.5px]")}>{say(AG_SCREEN_UI.recordItNow)}</button>
        : <div className="mt-2 text-fg"><OutcomeForm s={s} me={me} open={open} /></div>}
    </>
  );
}

function OutcomeForm({ s, me, open = [] }: { s: Shipment; me: Me; open?: Blocker[] }) {
  const { L } = useT();
  const say = useSay();
  const kinds = outcomesOf(me.org);
  const [kind, setKind] = useState<Outcome | null>(null);
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const refused = kind ? isRefusal(kind) : false;
  const ready = !!kind && !!ref.trim() && (!refused || !!note.trim());
  return (
    <div className="space-y-2.5">
      <div className="text-[13px] font-medium text-fg">{say(AG_SCREEN_UI.recordTheOutcomeDecidedIn)}</div>
      <fieldset className="space-y-1.5">
        <legend className="sr-only">{say(AG_SCREEN_UI.outcome)}</legend>
        {kinds.map((k) => (
          <label key={k} className={cx("flex cursor-pointer items-center gap-2.5 rounded-lg border bg-surface-solid px-3 py-2", kind === k ? "border-sea-400 bg-accent-soft" : "border-line")}>
            <input type="radio" name="outcome" checked={kind === k} onChange={() => setKind(k)} className="size-4" /><span className="text-[13px]">{L(outcomeName(me.org, k))}</span>
          </label>
        ))}
      </fieldset>
      <div><label htmlFor="out-ref" className={label}>{say(AG_SCREEN_UI.reference)}</label><input id="out-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr py-2")} /></div>
      {refused && <div><label htmlFor="out-note" className={label}>{say(AG_SCREEN_UI.reason)}</label><input id="out-note" value={note} onChange={(e) => setNote(e.target.value)} className={cx(field, "py-2")} placeholder={say(AG_SCREEN_UI.eGAflatoxinsAboveThe)} /></div>}
      {refused && <p className="text-muted">{say(refusalRecordWords(me.org, me.st.orgs[s.exporter]?.short))}</p>}
      <GoAhead disabled={!ready} open={open} listed={open.length > 0} anyway={say(AG_SCREEN_UI.recordItAnyway)} onGo={() => kind && recordOutcome(me.actor, s.id, kind, ref, note.trim())} className={btn.primary}>{say(AG_SCREEN_UI.recordTheOutcome)}</GoAhead>
    </div>
  );
}

/** The supplier's consignments this agency refused (its record, which raises the risk), as lines. */
export function SupplierRecord({ s, me }: { s: Shipment; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const rs = refusals(me.st, s.exporter, me.org.id);
  return (
    <div className="border-t border-line px-5 py-3 text-[12.5px]">
      {rs.length ? <>
        <div className="font-medium text-bad">{say(refusedTimesWords(rs.length))}</div>
        <ul className="mt-1 space-y-0.5 text-muted">
          {rs.map((r, i) => <li key={i}>{L(r.goods)} · {fmtDate(r.at, lang)} · {L(outcomeName(me.org, r.outcome))} · <span className="ltr whitespace-nowrap font-mono">{r.ref}</span></li>)}
        </ul>
      </> : <span className="text-muted">{say(AG_SCREEN_UI.noConsignmentRefusedByYou)}</span>}
    </div>
  );
}

/** One measure in a list: what it covers, since when, under which reference. */
export function MeasureRow({ m, st, action }: { m: Measure; st: State; action?: React.ReactNode }) {
  const { L, lang } = useT();
  const say = useSay();
  return (
    <li className="flex items-start justify-between gap-3 px-5 py-3 text-[12.5px]">
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2"><span className="font-medium">{L(m.product)}</span>{m.lifted ? <Badge tone="ok">{say(AG_SCREEN_UI.lifted)}</Badge> : m.action === "ban" ? <Badge tone="bad">{say(AG_SCREEN_UI.suspended)}</Badge> : <Badge tone="warn">{say(AG_SCREEN_UI.everyConsignmentSampled)}</Badge>}</span>
        <span className="mt-0.5 block text-muted">{L(measureText(st, m))}</span>
        <span className="block text-[12px] text-faint"><span className="ltr font-mono">{m.ref}</span> · HS <span className="ltr font-mono">{m.hs}</span> · {say(AG_SCREEN_UI.since)} {fmtDate(m.since, lang)}
          {m.lifted && <> · {say(liftedWords(m.lifted))}</>}</span>
      </span>
      {action}
    </li>
  );
}
