"use client";
import { useState } from "react";
import { BellRing, Check, ChevronDown, Eye, FileUp, Handshake, MessagesSquare, Send, Wrench } from "lucide-react";
import { houseBillExpected, isDueSoon, isOpen, isOverdue, ruleNote } from "@/lib/sila/engine";
import { agentFieldFor } from "@/lib/sila/mode-words";
import { askForOrder, passOn } from "@/lib/sila/store";
import { canPassOn } from "@/lib/sila/policy";
import { addsFor } from "@/lib/sila/procedure";
import type { NewParty } from "@/lib/sila/actions";
import { AgentPicker, partyOk } from "./sailing";
import { sheetTo } from "@/lib/sila/guide";
import type { Me } from "@/lib/sila/me";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, Modal } from "../ui";
import { correctable, ItemBadge, notYet, OrgLine, submitOpen, submitWhy, useNow, useSay, useTx } from "./bits";
import { sheetWords } from "@/lib/sila/sheet-words";
import { askForWords } from "@/lib/sila/checklist-words";
import { SHEET_UI } from "@/lib/sila/broker-ui";
import { UI } from "@/lib/sila/ui-words";
import { keptByImporter, rowDoc, rowReason, sentBack, toAskOf } from "@/lib/sila/rows";


/**
 * One document on this file, for whoever opens it: what happens now and whether it is theirs to do (with the action
 * that moves it on), the steps from whoever provides it to whoever uses it, and, for the one who submits it, what it
 * must show. What the document is and where it comes from fold away underneath.
 */
export function RequirementSheet({ s, me, itemKey, onClose, onSubmit, onRemind, onMessage, onView, onBroker }: {
  s: Shipment; me: Me; itemKey: string | null; onClose: () => void;
  onSubmit: (key: string) => void; onRemind: (owner: string, keys: string[]) => void; onMessage: (org: string) => void; onView: (doc: string) => void;
  /** the importer chooses the file's broker, or signs the appointment of the one it waits for */
  onBroker?: () => void;
}) {
  const { L } = useT();
  const tx = useTx();
  const now = useNow();
  const [about, setAbout] = useState(false);
  // asking the agent at arrival for the delivery order: the line on the file, by default
  const [asking, setAsking] = useState(false);
  const [agent, setAgent] = useState<string | NewParty | undefined>(s.line ?? s.agent);
  const say = useSay();
  const it = itemKey ? s.checklist.find((i) => i.key === itemKey) : undefined;
  if (!it) return null;
  const mine = it.owner === me.org.id;
  // (who issues it, said to its sender in the second person)
  const g = sheetTo(me.st, s, it.type, mine ? me.org.id : undefined);
  const rule = me.st.rules.find((r) => r.id === it.rule);
  const owner = me.st.orgs[it.owner];
  const later = notYet(me.st, s, it, now);
  // what refuses sending it, and what is still open before it, which the sender may go past (procedure.ts)
  const why = submitWhy(me.st, s, me.actor, it);
  const still = submitOpen(me.st, s, me.actor, it)[0];
  const open = isOpen(it);
  const doc = rowDoc(me.st, it);
  const canChase = !mine && open && !later && (me.ws === "broker" || me.org.id === s.importer);
  // another party's document the reader has from it outside Sila (the supplier's pro-forma by e-mail): added for it, as
  // on the file's list (procedure.ts addsFor), recorded as added by the reader and not signed by its sender
  const forThem = !mine && open && !keptByImporter(it) && addsFor(me.st, s, me.actor, it) && !why;
  // what it says, from the rules core (sheet-words.ts): how it is got, who uses it, where it stands for the reader
  const sw = sheetWords(me.st, s, it, me.actor, now);
  // the delivery order still to come: the broker or the importer asks the agent at arrival for it, or another in place of
  // the one asked (the line on the file by default, or another agent by its company and e-mail: sheet-words.ts)
  const askable = !!sw.askAgent;
  const appoint = sw.appoint;
  const isImporter = me.org.id === s.importer;
  const appointing = isImporter && !!onBroker && (appoint === "choose" || appoint === "sign");
  const steps = sw.steps.map((x) => ({ text: say(x.text), when: x.when && say(x.when), state: x.state }));
  const nowText = say(sw.now);
  const tone = !open ? "border-ok/25 bg-ok-soft/60" : mine && !later && (!appoint || appointing) ? "border-sea-300 bg-ice-100" : sentBack(it) || isOverdue(it, now) ? "border-warn/30 bg-warn-soft/60" : "border-line bg-surface-2";

  return (
    <Modal open onClose={onClose} title={L(it.label)} footer={<button onClick={onClose} className={btn.ghost}>{say(SHEET_UI.close)}</button>}>
      <div className="space-y-5">
        <div className={cx("rounded-xl border px-4 py-3.5", tone)}>
          <div className="flex flex-wrap items-center gap-2">{!(appoint && open) && <ItemBadge it={it} />}<span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">{appoint && isImporter && sw.appointLine ? L(sw.appointLine) : mine ? say(SHEET_UI.yoursToProvide) : <>{say(SHEET_UI.from)} <OrgLine org={owner} className="font-medium text-fg" /></>}</span></div>
          <p className="mt-2 text-[14px] font-medium leading-snug text-fg">{nowText}</p>
          {sentBack(it) && rowReason(it) && <p className="mt-2 flex items-start gap-2 text-[13px] text-bad"><Wrench className="mt-0.5 size-4 shrink-0" />{L(rowReason(it)!)}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {!appoint && mine && open && (why ?? still?.reason) && <p className="w-full text-[12.5px] text-muted">{L((why ?? still?.reason)!)}</p>}
            {appointing && <button onClick={() => { onClose(); onBroker!(); }} className={btn.primary}><Handshake className="size-4" />{appoint === "sign" ? say(SHEET_UI.signTheAppointment) : say(SHEET_UI.chooseTheBroker)}</button>}
            {canPassOn(s, me.actor, it) && <button onClick={() => { passOn(me.actor, s.id, [it.key]); onClose(); }} className={btn.primary}><Send className="size-4 rtl:-scale-x-100" />{say(askForWords(me.st, toAskOf(it)))}</button>}
            {askable && !asking && <button onClick={() => setAsking(true)} className={btn.primary}><Send className="size-4 rtl:-scale-x-100" />{say(sw.askAgent!)}</button>}
            {!appoint && mine && open && !why && <button onClick={() => { onClose(); onSubmit(it.key); }} className={later || canPassOn(s, me.actor, it) || askable ? btn.secondary : btn.primary}>{sentBack(it) ? <><Wrench className="size-4" />{say(SHEET_UI.sendACorrection)}</> : <><FileUp className="size-4" />{say(SHEET_UI.submit)}</>}</button>}
            {/* its sender corrects a document already in, of its own accord: a new version, the earlier one kept */}
            {!appoint && !open && correctable(me.st, s, me.actor, it) && <button onClick={() => { onClose(); onSubmit(it.key); }} className={btn.secondary}><FileUp className="size-4" />{say(SHEET_UI.sendACorrectedVersion)}</button>}
            {canChase && isDueSoon(it, now) && <button onClick={() => { onRemind(it.owner, [it.key]); onClose(); }} className={btn.primary}><BellRing className="size-4" />{say(sw.remind)}</button>}
            {forThem && <button onClick={() => { onClose(); onSubmit(it.key); }} className={btn.secondary}><FileUp className="size-4" />{say(SHEET_UI.uploadAsReceivedOutsideSila)}</button>}
            {canChase && owner?.member && <button onClick={() => { onClose(); onMessage(it.owner); }} className={btn.secondary}><MessagesSquare className="size-4" />{say(SHEET_UI.message)}</button>}
            {doc && <button onClick={() => { onClose(); onView(doc.id); }} className={btn.secondary}><Eye className="size-4" />{say(SHEET_UI.open)}</button>}
          </div>
          {askable && asking && (
            <div className="mt-3 space-y-3 border-t border-line pt-3">
              <AgentPicker id="ask-agent" mode={s.mode} s={s} value={agent} onChange={setAgent} st={me.st} title={((f) => tx(f.en, f.ar, f.ru))(agentFieldFor(s.mode, houseBillExpected(me.st, s)))} />
              <div className="flex flex-wrap gap-2">
                <button disabled={!agent || !partyOk(agent)} onClick={() => { askForOrder(me.actor, s.id, agent!); setAsking(false); onClose(); }} className={btn.primary}><Send className="size-4 rtl:-scale-x-100" />{say(SHEET_UI.askForTheDeliveryOrder)}</button>
                <button onClick={() => setAsking(false)} className={btn.ghost}>{say(UI.cancel)}</button>
              </div>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-[12.5px] font-semibold text-fg">{say(SHEET_UI.steps)}</h3>
          <ol className="mt-2 space-y-2.5">
            {steps.map((x, i) => (
              <li key={i} className="flex items-start gap-3 text-[13px]">
                <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-semibold",
                  x.state === "done" ? "bg-ok text-white" : x.state === "now" ? "bg-navy-800 text-white" : x.state === "problem" ? "bg-bad text-white" : "border border-line-strong text-faint")}>
                  {x.state === "done" ? <Check className="size-3" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1"><span className={cx(x.state === "next" ? "text-muted" : "font-medium text-fg")}>{x.text.charAt(0).toUpperCase() + x.text.slice(1)}</span>{x.when && <span className="text-muted"> · {x.when}</span>}</span>
              </li>
            ))}
          </ol>
        </div>

        {mine && open && g?.shows && (
          <div>
            <h3 className="text-[12.5px] font-semibold text-fg">{say(SHEET_UI.checkBeforeYouSubmit)}</h3>
            <ul className="mt-1.5 space-y-1 text-[13px] text-muted">{g.shows.map((x) => <li key={x.en} className="flex gap-2"><span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-faint" />{L(x)}</li>)}</ul>
          </div>
        )}

        {(g || rule) && (
          <div className="border-t border-line pt-3">
            <button onClick={() => setAbout(!about)} aria-expanded={about} className="flex w-full items-center justify-between text-[12.5px] font-semibold text-fg">
              {say(SHEET_UI.aboutThisDocument)}<ChevronDown className={cx("size-4 text-faint transition", about && "rotate-180")} />
            </button>
            {about && (
              <div className="mt-2 space-y-2 text-[13px] leading-relaxed text-muted">
                {g ? <><p>{L(g.what)}</p>{!(mine && open) && g.shows && <ul className="space-y-1">{g.shows.map((x) => <li key={x.en} className="flex gap-2"><span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-faint" />{L(x)}</li>)}</ul>}<p>{L(g.who)}</p>{g.tip && <p>{L(g.tip)}</p>}{rule?.when.invoiceUncertified && <p>{L(ruleNote(rule, s, me.st))}</p>}</> : rule && <p>{L(ruleNote(rule, s, me.st))}</p>}
                {rule && <p className="text-[12px] text-faint">{say(SHEET_UI.requiredBy)}: {L(rule.source)}</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
