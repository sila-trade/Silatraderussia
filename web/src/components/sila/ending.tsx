"use client";
import { useState } from "react";
import { fmtDate, homeDayOf } from "@/lib/format";
import { type EndStep, type Recorded, recordable } from "@/lib/sila/ending";
import { endingCard, type EndingCardModel } from "@/lib/sila/own-cards";
import type { Me } from "@/lib/sila/me";
import { canRecordStep } from "@/lib/sila/policy";
import { recordStep } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, field, label } from "../ui";
import { useNow, useSay } from "./bits";
import { Cites } from "./law";
import { StepList } from "./steps";
import { T_ENDING_UI } from "@/lib/sila/trade-ui";

/**
 * What follows the declaration, to the goods free to sell (ending.ts): the duty, each body's decision, customs' release
 * and the gate pass, the goods received, the holds that outlast the release and the dated obligations. The importer and
 * its broker record each step with the reference the body or system gave it, a body's decision from its notice; a body
 * that works on Sila may record its own first. A step waiting on a body's next decision stays open to record it.
 */
export function EndingCard({ s, me, className, card }: { s: Shipment; me: Me; className?: string; card?: EndingCardModel }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  // (the card as the page model has it: own-cards.ts endingCard)
  const c = card ?? endingCard(me.st, s, now);
  if (!c) return null;
  const steps = c.data.steps, cur = c.data.cur;
  const can = canRecordStep(me.st, me.actor, s);
  const who = (p?: string, org?: string) => L(me.st.people[p ?? ""]?.name ?? me.st.orgs[org ?? ""]?.short ?? { en: "", ar: "" });
  return (
    <StepList className={className} title={say(c.title)} status={say(c.status)}
      steps={steps.map((x, i) => ({
        name: L(x.name), done: L(c.steps[i].name),
        state: x.state === "done" ? "done" : x.id === cur || x.state === "held" ? "current" : "later",
        meta: x.rec && <>{x.rec.ref && <span className="ltr font-mono">{x.rec.ref}</span>}{x.rec.ref && " · "}{fmtDate(x.rec.on, lang)}{(x.rec.by || x.rec.org) && <> · {who(x.rec.by, x.rec.org)}</>}</>,
        hint: <>{x.hint && L(x.hint)}{x.due && <> · {say(T_ENDING_UI.by)} {fmtDate(x.due, lang)}</>}{x.cite && <> <Cites cs={x.cite} /></>}</>,
        body: <StepBody s={s} me={me} x={x} can={can} />,
      }))} />
  );
}

function StepBody({ s, me, x, can }: { s: Shipment; me: Me; x: EndStep; can: boolean }) {
  const { L, lang } = useT();
  const say = useSay();
  // held: what the body decided so far, with its reference
  const sofar = x.state === "held" && x.rec?.what && <p><span className="font-semibold">{L(x.rec.what)}</span>{x.rec.ref && <> · <span className="ltr font-mono">{x.rec.ref}</span></>} · {fmtDate(x.rec.on, lang)}</p>;
  const hint = <>{sofar}<p className="text-muted">{x.hint && L(x.hint)}{x.due && <> · {say(T_ENDING_UI.by)} {fmtDate(x.due, lang)}</>}</p></>;
  if (!can || !recordable(x.id)) return hint;
  return <>{hint}<RecordForm s={s} me={me} x={x} /></>;
}

function RecordForm({ s, me, x }: { s: Shipment; me: Me; x: EndStep }) {
  const say = useSay();
  const { L } = useT();
  const decision = !!x.says;
  const [kind, setKind] = useState<Recorded>("released");
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(homeDayOf(new Date().toISOString()));
  const needsRef = x.id !== "delivered";
  const ready = !needsRef || /^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(ref.trim());
  const go = () => recordStep(me.actor, s.id, x.id, { ...(ref.trim() ? { ref: ref.trim() } : {}), on, ...(decision ? { kind } : {}) });
  return (
    <div className="space-y-2.5">
      {decision && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{say(T_ENDING_UI.itsDecision)}</legend>
          {x.says!.map(({ kind: k, name }) => (
            <label key={k} className={cx("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5", kind === k ? "border-sea-400 bg-accent-soft" : "border-line")}>
              <input type="radio" name={`decision-${x.id}`} checked={kind === k} onChange={() => setKind(k)} className="size-4" />
              {L(name)}
            </label>
          ))}
        </fieldset>
      )}
      {needsRef && <div><label htmlFor={`ref-${x.id}`} className={label}>{decision ? say(T_ENDING_UI.itsReferenceFromItsNotice) : say(T_ENDING_UI.reference)}</label>
        <input id={`ref-${x.id}`} value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr py-2 font-mono")} /></div>}
      <div><label htmlFor={`on-${x.id}`} className={label}>{say(T_ENDING_UI.on)}</label>
        <input id={`on-${x.id}`} type="date" value={on} max={homeDayOf(new Date().toISOString())} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr py-2")} /></div>
      <button disabled={!ready} onClick={go} className={cx(btn.primary, "w-full sm:w-auto")}>{say(T_ENDING_UI.recordIt)}</button>
    </div>
  );
}
