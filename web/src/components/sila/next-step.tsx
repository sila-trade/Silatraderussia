"use client";
import { agenciesOn } from "@/lib/sila/env";
import Link from "next/link";
import { useState } from "react";
import { ArrowRightLeft, ArrowUpRight, BellRing, Check, CircleCheck, FileUp, Hourglass, MessagesSquare, PenLine, Send, Share2, Wrench } from "lucide-react";
import { MarkReleased } from "./released-mark";
import type { Me } from "@/lib/sila/me";
import { type Action, partyLabel, planFor } from "@/lib/sila/plan";
import { docOn } from "@/lib/sila/catalog";
import { answerBrokerAsk, confirmPayment, markPaid, passOn, releaseDocuments, resolveReview, setDistribution, takeBack } from "@/lib/sila/store";
import { SurrenderSign } from "./surrender";
import { ShareLink } from "./share-link";
import { requestChat, requestMessage } from "@/lib/sila/request-message";
import { ReleaseModal } from "./release";
import { InstructGoods } from "./bank-acts";
import { autoGov, autoRoute, invoiceIn, needsDoc, releasePlan } from "@/lib/sila/view";
import { canNameBroker, canSetDistribution, releaseTargets } from "@/lib/sila/policy";
import { NameBank, RecordBankRelease, RecordCollectionTaken, RecordGuarantee, ReturnGuarantee } from "./bank-space";
import { NameSupplier } from "./name-supplier";
import { NameBroker } from "./name-broker";
import { tidy, listBi } from "@/lib/i18n";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, Switch } from "../ui";
import { useNow, useSay, useTx, WithRefs } from "./bits";
import { advanceWords } from "@/lib/sila/acts-words";
import { TermHelp } from "./explain";
import { ReceiveBills } from "./bills-in";
import { sentOnToWords } from "@/lib/sila/file-words";
import { T_NEXT_STEP_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { sharedWithCustoms } from "@/lib/sila/engine";

/**
 * What to do now on this file, for the person looking at it: where it stands, the one thing to do (or that there is
 * nothing to do yet), and who acts next. Worked out from the checklist, the dates and the declaration; it changes as
 * soon as anything in the file does.
 */
export function NextStep({ s, me, here, onSubmit, onRemind, onMessage, onOpen, onBroker, onDetails, onDates, onCloseFile }: {
  s: Shipment; me: Me;
  /** the request link of the page it leads (a party working from its link, or in its account from one): the step's
   * links into that page go to the card on it where the step is taken */
  here?: string;
  onSubmit: (key: string) => void; onRemind: (owner: string, keys: string[]) => void; onMessage: (org: string) => void; onOpen?: (key: string) => void;
  /** a file with no broker yet: choose one (an appointed broker, one on Sila to appoint, or one to invite) */
  onBroker?: () => void;
  /** the file's details to correct (the shipping agent at the port, when the file doesn't know it) */
  onDetails?: (only?: "forwarder") => void;
  onDates?: () => void;
  /** the file's close dialog, where the sale is off */
  onCloseFile?: () => void;
}) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const now = useNow();
  const plan = planFor(s, me, now, { L, lang, tx });
  // surrendering title is signed, as everywhere else
  const [surrender, setSurrender] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [marking, setMarking] = useState(false);
  const [naming, setNaming] = useState(false);
  const [recording, setRecording] = useState(false);
  const [taking, setTaking] = useState(false);
  const [guaranteeing, setGuaranteeing] = useState<"" | "record" | "back">("");
  const [billsIn, setBillsIn] = useState(false);
  const [supplying, setSupplying] = useState(false);
  const [brokering, setBrokering] = useState(false);
  const [sharing, setSharing] = useState(false);
  // paid in advance: the act said here, once confirmed (no day to give: the day it is said is the day recorded)
  const [paying, setPaying] = useState<"" | "paid" | "arrived">("");
  // the seller's instruction to the bank its goods are consigned to
  const [instructing, setInstructing] = useState(false);
  const Icon = plan.tone === "do" ? PenLine : plan.tone === "fix" ? Wrench : plan.tone === "done" ? CircleCheck : Hourglass;
  const run = (a: Action) => {
    if (a.kind === "submit") onSubmit(a.key);
    else if (a.kind === "remind") onRemind(a.owner, a.keys);
    else if (a.kind === "passOn") passOn(me.actor, s.id, a.keys);
    else if (a.kind === "askSeller") answerBrokerAsk(me.actor, s.id, a.key, { seller: true });
    else if (a.kind === "message") onMessage(a.org);
    else if (a.kind === "sheet") onOpen?.(a.key);
    else if (a.kind === "surrender") setSurrender(a.doc);
    else if (a.kind === "release") setReleasing(true);
    else if (a.kind === "released") setMarking(true);
    else if (a.kind === "send") sendWaiting(me, s);
    else if (a.kind === "confirm") resolveReview(me.actor, a.review);
    else if (a.kind === "broker") onBroker?.();
    else if (a.kind === "details") onDetails?.(a.only);
    else if (a.kind === "dates") onDates?.();
    else if (a.kind === "bank") setNaming(true);
    else if (a.kind === "bankRelease") setRecording(true);
    else if (a.kind === "collectionTaken") setTaking(true);
    else if (a.kind === "guarantee") setGuaranteeing("record");
    else if (a.kind === "guaranteeBack" || a.kind === "guaranteeToBank" || a.kind === "guaranteeCancel") setGuaranteeing("back");
    else if (a.kind === "billsIn") setBillsIn(true);
    else if (a.kind === "takeBack") takeBack(me.actor, s.id);
    else if (a.kind === "supplier") setSupplying(true);
    else if (a.kind === "nameBroker") setBrokering(true);
    else if (a.kind === "share") setSharing(!sharing);
    else if (a.kind === "payment") setPaying(a.act);
    else if (a.kind === "goodsInstruction") setInstructing(true);
    else if (a.kind === "close") onCloseFile?.();
  };
  // on the party's own page, a step taken there is a card further down, and the eBL it holds is on it too
  const local = (href: string) => !here ? href : href.startsWith(`/request/?t=${here}#`) ? href.slice(href.indexOf("#")) : href === "/trade/#titles" ? "#ebl" : href;
  const button = (a: Action, primary: boolean) => {
    const cls = cx(primary ? btn.primary : btn.secondary, "w-full justify-center sm:w-auto");
    if (a.kind === "link") a = { ...a, href: local(a.href) };
    const icon = a.kind === "submit" ? <FileUp className="size-4" /> : a.kind === "surrender" ? <ArrowRightLeft className="size-4" /> : a.kind === "confirm" ? <Check className="size-4" /> : a.kind === "remind" ? <BellRing className="size-4" /> : a.kind === "passOn" ? <Send className="size-4" /> : a.kind === "message" ? <MessagesSquare className="size-4" /> : a.kind === "share" ? <Share2 className="size-4" /> : a.kind === "link" && a.external ? <ArrowUpRight className="size-4" /> : null;
    // a tab of this file (#customs, #documents) is a plain anchor: the router's link changes the address without the
    // hashchange the file's tabs follow
    if (a.kind === "link") return a.external
      ? <a key={a.label} href={a.href} target="_blank" rel="noreferrer" className={cls}>{a.label}{icon}</a>
      : a.href.startsWith("#") ? <a key={a.label} href={a.href} className={cls}>{a.label}</a>
      : <Link key={a.label} href={a.href} className={cls}>{a.label}</Link>;
    return <button key={a.label} onClick={() => run(a)} className={cls}>{icon}{a.label}</button>;
  };
  return (
    // (a step taken outside Sila, at a counter or in another system: marked for the hosted runs, which read it as such)
    <section aria-label={say(T_NEXT_STEP_UI.nextStep)} data-offline={plan.offline ? "" : undefined}
      className={cx("mb-5 rounded-xl border p-4 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-3 sm:p-5",
        plan.tone === "do" ? "border-sea-300 bg-white shadow-[0_8px_24px_-18px_rgb(6_18_42/0.35)]" : plan.tone === "fix" ? "border-bad/25 bg-bad-soft/40" : plan.tone === "done" ? "border-ok/25 bg-ok-soft/50" : "border-line bg-surface-solid/70")}>
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:basis-[24rem]">
        <span className={cx("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full",
          plan.tone === "do" ? "bg-sea-600 text-white" : plan.tone === "fix" ? "bg-bad-soft text-bad" : plan.tone === "done" ? "bg-ok-soft text-ok" : "bg-ice-100 text-sea-600")}>
          <Icon className="size-[18px]" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15.5px] font-semibold leading-snug text-fg"><WithRefs text={plan.title} numbered />{plan.help && <TermHelp term={plan.help} className="ms-1" />}</h2>
          {plan.body.trim() && <p className="mt-1 text-[13.5px] leading-relaxed text-muted"><WithRefs text={tidy(plan.body)} numbered /></p>}
          {/* what else the party waits on, that it asked others for (the owner, 3 November: the exact current status) */}
          {plan.also?.length ? (
            <div className="mt-2.5">
            <p className="text-[12px] font-medium text-faint">{say(T_NEXT_STEP_UI.alsoWaiting)}:</p>
            <ul aria-label={say(T_NEXT_STEP_UI.alsoWaiting)} className="mt-1 space-y-1 text-[13px] leading-snug text-muted">
              {plan.also.map((x) => { const I = plan.settle?.includes(x) ? Wrench : Hourglass; return <li key={x} className="flex items-start gap-1.5"><I className="mt-px size-3.5 shrink-0 text-faint" aria-hidden />{x}</li>; })}
            </ul>
            </div>
          ) : null}
          {plan.auto && canSetDistribution(me.st, me.actor, s) && <AutoSend s={s} me={me} />}
        </div>
      </div>
      {paying ? (<>
        {/* (the confirm says what it confirms and what follows: acts-words.ts advanceWords) */}
        <p className="mt-3 text-[13px] text-fg sm:mt-0 sm:basis-full">{say(paying === "paid" ? advanceWords(me.st, s).askPaid : advanceWords(me.st, s).askReceived)}</p>
        <div id="payment" className="mt-3.5 flex flex-col gap-2 sm:mt-0 sm:ms-auto sm:shrink-0 sm:flex-row">
          <button onClick={() => setPaying("")} className={cx(btn.ghost, "w-full justify-center sm:w-auto")}>{say(UI.cancel)}</button>
          <button onClick={() => { if (paying === "paid") markPaid(me.actor, s.id); else confirmPayment(me.actor, s.id); setPaying(""); }}
            className={cx(btn.primary, "w-full justify-center sm:w-auto")}><Check className="size-4" />{say(T_NEXT_STEP_UI.confirm)}</button>
        </div>
      </>) : (plan.primary || plan.secondary) && (
        <div className="mt-3.5 sm:mt-0 sm:ms-auto sm:shrink-0">
        {/* (the company the buttons go to, in the line above them, never inside a button: the owner, c103) */}
        {(() => { const to = [plan.secondary, plan.primary].map((a) => a?.kind === "message" ? a.org : a?.kind === "surrender" ? a.to : undefined).filter((x, i, xs): x is string => !!x && xs.indexOf(x) === i);
          return to.length ? <p className="mb-1.5 text-[12.5px] text-muted sm:text-end">{to.map((o) => L(me.st.orgs[o]?.short ?? me.st.orgs[o]?.name ?? { en: o })).join(" · ")}</p> : null; })()}
        <div className="flex flex-col gap-2 sm:flex-row">
          {plan.secondary && (plan.secondary.kind !== "sheet" || onOpen) && button(plan.secondary, false)}
          {/* (a message is never the step's act, and a finished step has none: nothing more is needed of the reader) */}
          {plan.primary && button(plan.primary, plan.primary.kind !== "message" && plan.tone !== "done")}
        </div></div>
      )}
      {sharing && (() => {
        const r = me.st.requests.find((x) => x.id === (plan.primary?.kind === "share" ? plan.primary.request : plan.secondary?.kind === "share" ? plan.secondary.request : ""));
        if (!r) return null;
        const url = `${location.origin}/request/?t=${r.token}`, m = requestMessage(me.st, s, r, url);
        return <ShareLink url={url} chat={requestChat(me.st, s, r, url)} title={m.subject} className="mt-3 sm:mt-0 sm:basis-full sm:justify-end" />;
      })()}
      <SurrenderSign s={s} me={me} doc={surrender} onClose={() => setSurrender(null)} />
      <ReleaseModal s={s} me={me} open={releasing} onClose={() => setReleasing(false)} />
      {(plan.primary?.kind === "released") && <MarkReleased s={s} me={me} open={marking} onClose={() => setMarking(false)} />}
      <NameBank s={s} me={me} open={naming} onClose={() => setNaming(false)} />
      {(plan.primary?.kind === "bankRelease" || plan.secondary?.kind === "bankRelease") && <RecordBankRelease s={s} me={me} open={recording} onClose={() => setRecording(false)} />}
      {(plan.primary?.kind === "collectionTaken" || plan.secondary?.kind === "collectionTaken") && <RecordCollectionTaken s={s} me={me} open={taking} onClose={() => setTaking(false)} />}
      {(plan.primary?.kind === "guarantee" || plan.secondary?.kind === "guarantee") && <RecordGuarantee s={s} me={me} open={guaranteeing === "record"} onClose={() => setGuaranteeing("")} />}
      {(plan.primary?.kind === "guaranteeBack" || plan.primary?.kind === "guaranteeToBank" || plan.primary?.kind === "guaranteeCancel") && <ReturnGuarantee s={s} me={me} open={guaranteeing === "back"} onClose={() => setGuaranteeing("")} />}
      {(plan.primary?.kind === "billsIn" || plan.secondary?.kind === "billsIn") && <ReceiveBills s={s} me={me} open={billsIn} onClose={() => setBillsIn(false)} />}
      {!s.exporter && <NameSupplier s={s} me={me} open={supplying} onClose={() => setSupplying(false)} />}
      {canNameBroker(s, me.actor) && <NameBroker s={s} me={me} open={brokering} onClose={() => setBrokering(false)} />}
      {(plan.primary?.kind === "goodsInstruction" || plan.secondary?.kind === "goodsInstruction") && <InstructGoods s={s} me={me} open={instructing} onClose={() => setInstructing(false)} />}
    </section>
  );
}

function sendWaiting(me: Me, s: Shipment) {
  const targets = releaseTargets(me.st, me.actor, s);
  const plan = (releasePlan(me.st, s)?.plan ?? []).map((x) => ({ doc: x.doc, to: x.to.filter((o) => targets.includes(o) && needsDoc(me.st, s, o, x.doc)) })).filter((x) => x.to.length);
  if (plan.length) releaseDocuments(me.actor, s.id, [...new Set(plan.flatMap((x) => x.to))], plan.map((x) => x.doc), plan);
}

/**
 * The importer's choice, under the step: documents go on by hand, or automatically as they come in. Who they go to,
 * party by party, and what each gets.
 */
function AutoSend({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const on = !!s.autoRelease;
  const route = autoRoute(me.st, s, releaseTargets(me.st, me.actor, s));
  const who = route.map((x) => L(partyLabel(me.st, s, x.org)));
  const gov = !autoGov(me.st, s) ? "" : !sharedWithCustoms(s) ? "share" : !invoiceIn(s) ? "invoice" : "";
  const label = on ? say(T_NEXT_STEP_UI.sentOnAutomaticallyAsThey) : say(T_NEXT_STEP_UI.sendThemOnAutomaticallyAs);
  return (
    <div className="mt-3 rounded-lg border border-line bg-surface-2/60 px-3 py-2.5 text-[12.5px]">
      <div className="flex items-start gap-3">
        <Switch checked={on} onChange={(v) => setDistribution(me.actor, s.id, v)} label={label} />
        <div className="min-w-0">
          <div className="font-medium text-fg">{label}</div>
          {/* one sentence, so a name ending in a full stop ("W.L.L.") doesn't get a second one */}
          {who.length > 0 && <div className="text-muted">{say(sentOnToWords(who, gov, agenciesOn() ? { en: "Customs and the agencies", ru: "Таможня и контролирующие органы" } : { en: "Customs", ru: "Таможня" }))}</div>}
          {route.length > 0 && (
            <details className="mt-1">
              <summary className="cursor-pointer text-accent-text">{say(T_NEXT_STEP_UI.whatEachGets)}</summary>
              <ul className="mt-1 space-y-0.5 text-muted">
                {route.map((x) => <li key={x.org}><span className="text-fg">{L(partyLabel(me.st, s, x.org))}</span>: {L(listBi(x.types.map((t) => docOn(s, t)), { things: true, and: false }))}</li>)}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
