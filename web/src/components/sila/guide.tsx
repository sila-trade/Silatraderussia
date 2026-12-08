"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, Circle, CircleCheck, CircleDot } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { clock } from "@/lib/sila/env";
import { askedAgain, hasAgent } from "@/lib/sila/catalog";
import { agentOf, docOf, isOpen } from "@/lib/sila/engine";
import { sheetDuty } from "@/lib/sila/filing";
import { canAmend, canAskAnotherBank, canRecordDutyExempt, canRecordGuarantee, canRecordIndustry, canReturnGuarantee } from "@/lib/sila/policy";
import type { Me } from "@/lib/sila/me";
import { stepDetail, stepTitle, type Step } from "@/lib/sila/process";
import { bankSetHref, planBi, planFor } from "@/lib/sila/plan";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Card, CardHeader, cx } from "../ui";
import { ItemBadge, notYet, useNow, useSay, useTx } from "./bits";
import { NameAgent } from "./checklist";
import { AnotherBank, RecordGuarantee, ReturnGuarantee } from "./bank-space";
import { RecordIndustry } from "./industry";
import { anotherBankWords } from "@/lib/sila/bank-words";
import { guideBy, guideStatus, guideSteps } from "@/lib/sila/file-page";
import { guideItemLine, paymentStepWords, stepDocsWords } from "@/lib/sila/guide-words";
import { L_GUIDE_UI } from "@/lib/sila/library-ui";
import { guaranteeOf } from "@/lib/sila/bills";
import { docIn, fromQuestion } from "@/lib/sila/rows";

/**
 * The import, step by step, for this file: what has happened, what is happening now and what comes next, who does
 * each part and when. Each document opens its sheet, so the process explains itself as you go.
 */
export function Guide({ s, me, onOpen }: { s: Shipment; me: Me; onOpen: (key: string) => void }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const now = useNow();
  // (the steps this party sees, as the page model lays them out: file-page.ts guideSteps)
  const steps = guideSteps(me.st, s, me.org.id, now);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [returning, setReturning] = useState(false);
  const [guaranteeing, setGuaranteeing] = useState(false);
  const [asking, setAsking] = useState(false);
  // (Minpromtorg's, where the importer's certificate covers the goods; any other body's, chosen in it)
  const [exempting, setExempting] = useState<"industry" | "any" | null>(null);
  // (the agent where the goods arrive, before the file names it, as the file's bill makes it: the carrier's, or the
  // forwarder's under its house bill; engine.ts agentOf)
  const agentIs = agentOf(me.st, s);
  // (who does it, as the page model says it: file-page.ts guideBy, what the walks read)
  const who = (st: Step) => say(guideBy(me.st, s, me.org.id, st));
  const title = (st: Step) => L(stepTitle(s, st.key));
  // documents in that the importer hasn't sent this broker yet: the declaration starts once they come
  const isBroker = me.org.id === s.broker;
  // (where each step stands, as the page model says it: file-page.ts guideStatus, what the walks read; said once on
  // the page, a line the step leading it says already left to it; the buttons are the page's own)
  const lead = planBi(s, me, now);
  const said = (st: Step) => { const x = guideStatus(me.st, s, me.org.id, me.actor, st, now, lead); return x ? say(x) : null; };
  const status = (st: Step): React.ReactNode => {
    if (st.key === "payment") return paying(st);
    // the credit asked of a bank and not issued yet: the importer may ask another instead, from the step itself
    if (st.key === "credit") return canAskAnotherBank(me.st, s, me.actor) ? <button onClick={() => setAsking(true)} className="font-medium text-sea-700 underline-offset-2 hover:underline">{say(anotherBankWords(me.st, s).title)}</button> : null;
    if (st.key === "arrival" && guaranteeOf(s)) return guaranteed(st);
    // the goods in, the original bills still with the bank: the importer may take them against its bank's guarantee
    if (st.key === "arrival" && canRecordGuarantee(me.st, s, me.actor)) return <>{said(st)} <button onClick={() => setGuaranteeing(true)} className="font-medium text-sea-700 underline-offset-2 hover:underline">{say(L_GUIDE_UI.recordAShippingGuarantee)}</button></>;
    if (st.key !== "declaration") return null;
    // (the declaration's state, and a duty exemption where there is one: the model's line; the exemption's button here)
    const t = said(st), act = exempting_();
    return t && act ? <>{t} {act}</> : t ?? act;
  };
  // a plant's inputs under the VAT exemption for process equipment: the importer records the shipment's exemption once Minpromtorg has sent
  // it to the customs system, and the broker claims it on the declaration
  function exempting_(): React.ReactNode {
    const ex = s.dutyExempt;
    if (ex && (me.org.id === s.importer || isBroker)) return null;
    if (canRecordIndustry(me.st, s, me.actor)) {
      return <button onClick={() => setExempting("industry")} className="font-medium text-sea-700 underline-offset-2 hover:underline">{say(L_GUIDE_UI.recordIndustryExemption)}</button>;
    }
    // another body's exemption (customs, the military, a mission, a charity) or goods returned: the importer records it
    if (!canRecordDutyExempt(me.st, s, me.actor)) return null;
    // (goods with no duty to pay, an EAEU origin's say, have nothing to exempt)
    const est = docOf(me.st, s, "INV")?.lines?.length ? sheetDuty(me.st, s) : undefined;
    if (est?.rated && est.rub + est.adRub === 0) return null;
    return <button onClick={() => setExempting("any")} className="font-medium text-accent-text underline-offset-2 hover:underline">{say(L_GUIDE_UI.exemptFromDutyRecordThe)}</button>;
  }

  // the goods in before the original bills: the bank's shipping guarantee where it stands, as this party reads it
  // (bills.ts: one answer for every screen; the broker's view doesn't carry the bank)
  function guaranteed(st: Step): React.ReactNode {
    // (the agent records the original it took here; the importer's next step leads it there)
    return me.org.id === s.agent && canReturnGuarantee(me.st, s, me.actor)
      ? <>{said(st)} <button onClick={() => setReturning(true)} className="font-medium text-sea-700 underline-offset-2 hover:underline">{say(L_GUIDE_UI.recordTheOriginalTaken)}</button></>
      : said(st);
  }
  // where the money stands: the supplier's to present, the bank's to decide, or what the bank decided
  function paying(st: Step): React.ReactNode {
    if (st.state === "upcoming") return null;
    // what it says, from the rules core (guide-words.ts); the documents to open where the bank asks the importer, once:
    // here unless the step at the top of the file links to them
    const w = paymentStepWords(me.st, s, me.org.id, new Date(clock()).toISOString());
    if (!w) return null;
    if (w.open) return <Link href={bankSetHref(me, s, w.open)} className="text-accent-text hover:underline">{say(L_GUIDE_UI.openTheDocuments)}</Link>;
    if (w.ask) {
      const href = bankSetHref(me, s, w.ask), lead = planFor(s, me, now, { L, lang, tx });
      if ([lead.primary, lead.secondary].some((x) => x?.kind === "link" && x.href === href)) return <Link href={href} className="text-accent-text hover:underline">{say(L_GUIDE_UI.openTheDocuments)}</Link>;
      return <>{said(st)}{" "}<Link href={href} className="whitespace-nowrap text-accent-text hover:underline">{say(L_GUIDE_UI.open)}</Link></>;
    }
    return said(st);
  }
  return (
    <Card>
      <CardHeader title={say(L_GUIDE_UI.howThisImportGoes)} />
      <ol className="divide-y divide-line">
        {steps.map((st) => {
          const Icon = st.state === "done" ? CircleCheck : st.state === "now" ? CircleDot : Circle;
          const line = status(st);
          // only the steps under way stay open: finished and later ones fold to a line, and open on a tap; what a step is
          // about opens on demand
          const folded = st.state !== "now" && !shown[st.key];
          const explained = st.state !== "done" && !!shown[st.key];
          const toggle = () => setShown({ ...shown, [st.key]: !shown[st.key] });
          // (a finished step dated by when it finished, the rest by when they are due: stepsOf)
          const when = st.when;
          return (
            <li key={st.key} className={cx("px-5 py-3", st.state === "now" && "bg-sea-300/[0.06]")}>
              <div className="flex items-start gap-3">
                <Icon className={cx("mt-0.5 size-5 shrink-0", st.state === "done" ? "text-ok" : st.state === "now" ? "text-sea-600" : "text-faint")} strokeWidth={1.9} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <h3 className={cx("text-[14px] font-semibold", st.state === "upcoming" ? "text-muted" : "text-fg")}>{title(st)}</h3>
                    {when && <span className="text-[12px] text-faint">{fmtDate(when, lang)}</span>}
                  </div>
                  {/* who does it and, for a finished or later step, what's behind it: one line */}
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted">
                    {st.who.some(Boolean) && <span>{who(st)}</span>}
                    {st.who.some(Boolean) && st.items.length + (st.state === "done" ? 0 : 1) > 0 && <span aria-hidden className="text-faint">·</span>}
                    {st.state === "done" && st.items.length > 0 && (
                      <button onClick={toggle} aria-expanded={!folded} className="inline-flex items-center gap-1 font-medium text-accent-text">
                        {say(stepDocsWords(st.items.length).allIn)}<ChevronDown className={cx("size-4 transition", !folded && "rotate-180")} />
                      </button>
                    )}
                    {st.state !== "done" && (
                      <button onClick={toggle} aria-expanded={explained} className="inline-flex items-center gap-1 font-medium text-accent-text">
                        {say(stepDocsWords(st.state === "upcoming" ? st.items.length : 0).whatHappens)}<ChevronDown className={cx("size-4 transition", explained && "rotate-180")} />
                      </button>
                    )}
                  </div>
                  {line && <p className="mt-1.5 text-[13px] font-medium text-fg">{line}</p>}
                  {explained && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{L(stepDetail(s, st.key, agentIs))}</p>}
                  {st.items.length > 0 && !folded && (
                    <ul className="mt-2.5 overflow-hidden rounded-xl border border-line bg-white">
                      {st.items.map((it) => {
                        const wait = notYet(me.st, s, it, now), line = guideItemLine(me.st, s, it, me.org.id, st, now);
                        const correcting = !fromQuestion(it) && !isOpen(it) && s.checklist.some((x) => fromQuestion(x) && x.type === it.type && isOpen(x));
                        return (
                          <li key={it.key} className="border-b border-line last:border-b-0">
                            <button onClick={() => onOpen(it.key)} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-start hover:bg-surface-2">
                              <span className="min-w-0 flex-1">
                                <span className="block text-[13px] font-medium leading-snug text-fg">{L(it.label)}</span>
                                {line && <span className="block text-[12px] text-muted">{say(line)}</span>}
                              </span>
                              {wait ? <span className="shrink-0 text-[12px] text-faint">{say(L_GUIDE_UI.later)}</span> : correcting ? <span className="shrink-0 text-[12px] text-muted">{L(askedAgain(it.type))}</span> : <ItemBadge it={it} quiet />}
                              <ChevronRight className="size-4 shrink-0 text-faint" />
                            </button>
                            {/* the delivery order with no agent named yet: who changes the file names the line's agent, sent its own link */}
                            {it.type === "DO" && isOpen(it) && !docIn(it) && !s.agent && hasAgent(s.mode) && canAmend(me.st, s, me.actor) && <div className="px-3.5 pb-3"><NameAgent s={s} me={me} /></div>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <ReturnGuarantee s={s} me={me} open={returning} onClose={() => setReturning(false)} />
      {asking && <AnotherBank s={s} me={me} onClose={() => setAsking(false)} />}
      {canRecordGuarantee(me.st, s, me.actor) && <RecordGuarantee s={s} me={me} open={guaranteeing} onClose={() => setGuaranteeing(false)} />}
      {exempting && (exempting === "industry" ? canRecordIndustry(me.st, s, me.actor) : canRecordDutyExempt(me.st, s, me.actor)) && <RecordIndustry s={s} me={me} open onClose={() => setExempting(null)} basis={exempting === "industry" ? "industry" : undefined} />}
    </Card>
  );
}
