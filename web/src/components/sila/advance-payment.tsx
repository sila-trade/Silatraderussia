"use client";
import { useState } from "react";
import type { Me } from "@/lib/sila/me";
import { confirmPayment, markPaid } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { btn, Card } from "../ui";
import { useNow, useSay, useTx } from "./bits";
import { advanceCard, type AdvanceCard } from "@/lib/sila/own-cards";
import { partyAdvanceCard, type PartyAdvanceCard } from "@/lib/sila/party-cards";
import { planFor } from "@/lib/sila/plan";
import { importerSide } from "@/lib/sila/view";
import { useT } from "../i18n-provider";
import { ADVANCE_UI } from "@/lib/sila/bank-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * Paid in advance, the two sides of the money, each saying only what it knows.
 *
 * The buyer pays at its bank, outside Sila. Its bank's transfer confirmation (MT103) is worth having — the seller
 * traces the payment with it, and Sila checks the account and the currency on it against the proforma — but the sale
 * never waits on a document for money already sent: the buyer may simply say it has paid (the owner, 1 November); the
 * day it says so is the day recorded (6 November). Sila asks for no figure: how much, and when, are the sale's own terms.
 *
 * The seller makes and ships once the money is in its account, and says so here, whether the
 * transfer confirmation is in or not. That is all Sila asks: whether the sale has more to pay, and when, is the
 * parties' own business (the owner, 5 November). Once confirmed, one line.
 */
export function AdvancePayment({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const tx = useTx(), say = useSay(), { L, lang } = useT(), now = useNow();
  const st = me.st;
  // the file's next step says it, with its confirm, when it is the thing to do now: this card would only repeat it
  const inStep = () => { const p = planFor(s, me, now, { L, lang, tx }); return [p.primary, p.secondary].some((a) => a?.kind === "payment"); };
  const [open, setOpen] = useState(false);
  // (no day to give: the day it is said is the day recorded; the owner, 6 November)
  // (the confirm says what it confirms and what follows: advanceWords askPaid, askReceived)
  const ask = (done: () => void, cta: { en: string; ru?: string }, q: { en: string; ru?: string }) => (<>
    {open && <p className="mt-3 text-[13px] text-fg">{say(q)}</p>}
    <div className="mt-3 flex flex-wrap gap-2">
      {open ? <>
        <button onClick={() => { done(); setOpen(false); }} className={btn.primary}>{say(ADVANCE_UI.confirm)}</button>
        <button onClick={() => setOpen(false)} className={btn.ghost}>{say(UI.cancel)}</button>
      </> : <button onClick={() => setOpen(true)} className={btn.primary}>{tx(cta.en, cta.ru)}</button>}
    </div>
  </>);
  if (s.payment !== "advance") return null;
  // ---------------------------------------------------------------- the buyer: it says it has paid, with the day
  // (or the broker running the file for a client not on Sila, who stands for it: the owner, 18 December)
  if (me.org.id === importerSide(me.st, s)) {
    // (once the seller has confirmed what reached it, the file has moved on: its own card and the history carry it)
    // (said paid, the file's next step says so and what waits on it: this card only takes the day)
    // (the card as the page model has it: own-cards.ts advanceCard)
    const m = (card as AdvanceCard | undefined) ?? advanceCard(st, s, me.actor, inStep());
    if (!m) return null;
    return (
      <Card id="payment" className="mb-5 px-5 py-4">
        <h2 className="text-[15px] font-semibold">{say(m.title)}</h2>
        <p className="mt-1 text-[13px] text-muted">{say(m.line)}</p>
        {ask(() => markPaid(me.actor, s.id), { en: "I have paid", ru: "Отметить оплату" }, m.ask)}
      </Card>
    );
  }
  if (me.org.id !== s.exporter) return null;
  // (the seller's card as the page model has it: party-cards.ts partyAdvanceCard; once confirmed, one line)
  const m = (card as PartyAdvanceCard | undefined) ?? partyAdvanceCard(st, s, me.actor, inStep());
  if (!m) return null;
  if (!m.ask || !m.title) return <Card id="payment" className="mt-6 px-5 py-3 text-[13.5px]">{say(m.line)}</Card>;
  return (
    <Card id="payment" className="mt-6 px-5 py-4">
      <h2 className="text-[15px] font-semibold">{say(m.title)}</h2>
      <p className="mt-1 text-[13px] text-muted">{say(m.line)}</p>
      {ask(() => confirmPayment(me.actor, s.id), { en: "Confirm the payment arrived", ru: "Подтвердить поступление оплаты" }, m.ask)}
    </Card>
  );
}
