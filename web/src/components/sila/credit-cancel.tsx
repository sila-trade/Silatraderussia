"use client";
import { useState } from "react";
import { creditOf } from "@/lib/sila/bank";
import type { Me } from "@/lib/sila/me";
import { canAnswerCreditCancel, canRecordCreditCancel, canSendCreditCancel } from "@/lib/sila/policy";
import { answerCreditCancel, recordCreditCancel, sendCreditCancel } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { SignDrawer } from "../sign-drawer";
import { btn, Card, cx, field, label } from "../ui";
import { useSay } from "./bits";
import { creditCancelWords } from "@/lib/sila/acts-words";
import { DOC } from "@/lib/sila/catalog";
import { T_CREDIT_CANCEL_UI } from "@/lib/sila/trade-ui";
import { cancelAccepted, cancelOutcome, creditCancelOf } from "@/lib/sila/money";

const signer = (me: Me) => ({ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country });

/**
 * The credit's cancellation on the pages of the credit's bank and its beneficiary (UCP 600 Art. 10(a)): the bank sends
 * it to the beneficiary under its reference, the beneficiary agrees or keeps the credit, and the bank records the
 * outcome under its reference. Each act is signed, as the bank's and the beneficiary's other acts on the credit are.
 */
export function CreditCancel({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const say = useSay();
  const [ref, setRef] = useState("");
  const [why, setWhy] = useState("");
  const [act, setAct] = useState<null | { kind: "send" } | { kind: "answer"; accept: boolean } | { kind: "record"; cancelled: boolean }>(null);
  const st = me.st, cc = creditCancelOf(s), k = creditOf(st, s), cw = ((card as ReturnType<typeof creditCancelWords>) ?? creditCancelWords(st, s, me.org.id))!;
  if (!cc || cancelOutcome(s) || !k) return null;
  const send = canSendCreditCancel(st, s, me.actor), answer = canAnswerCreditCancel(st, s, me.actor);
  const cancel = canRecordCreditCancel(st, s, me.actor, true), stand = canRecordCreditCancel(st, s, me.actor, false);
  if (!send && !answer && !cancel && !stand) return null;
  return (
    <Card className="mt-6 border-sea-300 px-5 py-4">
      <h2 className="text-[15px] font-semibold">{say(cw.title)}</h2>
      <p className="mt-1 text-[13px] text-muted">{say(cw.where)}</p>
      {(send || cancel || stand) && <div className="mt-3 max-w-xs"><label className={label} htmlFor="cc-ref">{say(T_CREDIT_CANCEL_UI.yourReferenceOptional)}</label><input id="cc-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={cx(field, "ltr")} /></div>}
      {answer && <div className="mt-3 max-w-lg"><label className={label} htmlFor="cc-why">{say(T_CREDIT_CANCEL_UI.ifYouKeepItWhy)}</label><textarea id="cc-why" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} maxLength={1000} className={field} /></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {send && <button onClick={() => setAct({ kind: "send" })} className={btn.primary}>{say(T_CREDIT_CANCEL_UI.sendTheCancellation)}</button>}
        {answer && <>
          <button onClick={() => setAct({ kind: "answer", accept: true })} className={btn.primary}>{say(T_CREDIT_CANCEL_UI.agreeToCancel)}</button>
          <button onClick={() => setAct({ kind: "answer", accept: false })} className={btn.secondary}>{say(T_CREDIT_CANCEL_UI.keepTheCredit)}</button>
        </>}
        {/* the outcome it has from the beneficiary, here or through its bank: what the beneficiary said here leads */}
        {cancel && <button onClick={() => setAct({ kind: "record", cancelled: true })} className={cancelAccepted(s) ? btn.primary : btn.secondary}>{say(T_CREDIT_CANCEL_UI.recordItCancelled)}</button>}
        {stand && <button onClick={() => setAct({ kind: "record", cancelled: false })} className={cancelAccepted(s) === false ? btn.primary : btn.secondary}>{say(T_CREDIT_CANCEL_UI.recordItStanding)}</button>}
      </div>
      <SignDrawer open={!!act} onClose={() => setAct(null)} tone="company" signer={signer(me)}
        act={{ name: act?.kind === "send" ? "sendCreditCancel" : act?.kind === "answer" ? "answerCreditCancel" : "recordCreditCancel", subject: s.id }}
        title={act ? say(cw.act(act)) : ""}
        fields={[
          { label: say(DOC.LC.name), value: k.ref, mono: true },
          ...(act?.kind !== "answer" && ref.trim() ? [{ label: say(T_CREDIT_CANCEL_UI.yourReference), value: ref.trim(), mono: true }] : []),
          ...(act?.kind === "answer" && !act.accept && why.trim() ? [{ label: say(T_CREDIT_CANCEL_UI.why), value: why.trim() }] : []),
        ]}
        confirmLabel={say(T_CREDIT_CANCEL_UI.signAndSend)}
        onSigned={() => {
          if (act?.kind === "send") sendCreditCancel(me.actor, s.id, ref.trim());
          else if (act?.kind === "answer") answerCreditCancel(me.actor, s.id, act.accept, act.accept ? "" : why.trim());
          else if (act?.kind === "record") recordCreditCancel(me.actor, s.id, act.cancelled, ref.trim());
          setAct(null);
        }} />
    </Card>
  );
}
