"use client";
import { useState } from "react";
import { btn, Card, CardHeader, cx, Empty, field, label, Modal, PageHeader } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { JournalTable } from "@/components/sila/finance";
import { useT } from "@/components/i18n-provider";
import { fmtMoney } from "@/lib/format";
import { LIVE } from "@/lib/mode";
import { useMe } from "@/lib/sila/me";
import { msg, renderBi } from "@/lib/sila/msg";
import { canTopUp, canSeeBalance } from "@/lib/sila/policy";
import { balanceOf, MIN_TOP_UP } from "@/lib/sila/payments";
import { financeOf, journalOf, paymentPurpose, sellerGaps, unpaidInvoices } from "@/lib/sila/finance";
import { FINANCE_UI as F } from "@/lib/sila/finance-ui";
import { requestInvoice } from "@/lib/sila/store";
import { UI } from "@/lib/sila/ui-words";
import { showAllWords } from "@/lib/sila/chain-words";

/** An importer's balance with Sila (decision В-41, SCREENS.html §2): where it stands and the one thing to do (top up by
 * invoice), the invoices waiting for payment, then the journal. Every member of the importer sees it; its administrator
 * tops it up. */
export default function Balance() {
  const me = useMe();
  const say = useSay();
  const { lang } = useT();
  const [topping, setTopping] = useState(false);
  const [amount, setAmount] = useState("");
  const [shown, setShown] = useState(20);
  if (!me) return null;
  if (!canSeeBalance(me.st, me.actor)) return <Card><Empty icon="inbox" title={say(F.balanceClosed)} sub={say(F.balanceClosedSub)} /></Card>;
  const st = me.st, org = me.org.id, seller = financeOf(st)?.seller, invoicing = !!seller && !sellerGaps(seller).length;
  const rub = (n: number) => fmtMoney(n, "RUB", lang);
  const m = (key: string, p: Record<string, unknown>) => say(renderBi(msg(key as never, p as never), { st, viewer: me.org.id }));
  const rows = journalOf(st, org), last = rows.find((e) => e.kind === "charge"), waiting = unpaidInvoices(st, org).reverse();
  const n = Number(amount.replace(/\s/g, ""));
  return (
    <>
      <PageHeader title={say(F.balanceAndInvoices)} sub={say(F.balanceSub)} />
      <Card className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-5">
          <div>
            <div className="text-[12px] text-muted">{say(F.onBalance)}</div>
            <div className="text-[28px] font-semibold tabular-nums">{rub(balanceOf(st, org))}</div>
            {last && <div className="text-[12.5px] text-muted">{m("finance.lastCharge", { sum: { code: rub(last.rub) }, file: { code: last.shipment ?? "" }, date: { date: last.at } })}</div>}
          </div>
          {canTopUp(st, me.actor) ? (invoicing ? <button className={btn.primary} onClick={() => { setAmount(""); setTopping(true); }}>{say(F.topUp)}</button>
            : <p className="text-[12.5px] text-muted">{say(F.noInvoicesYet)}</p>)
            : <p className="text-[12.5px] text-muted">{say(F.adminTopsUp)}</p>}
        </div>
      </Card>

      {waiting.length > 0 && (
        <Card className="mb-6">
          <CardHeader title={say(F.waitingPayment)} count={waiting.length} sub={say(F.waitingNote)} />
          <ul className="divide-y divide-line">{waiting.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13px]">
              <div>
                <div className="font-medium">{m("finance.invoiceLine", { no: { code: i.id }, date: { date: i.at }, sum: { code: rub(i.rub) } })}</div>
                {seller && <div className="text-[12px] text-muted">{paymentPurpose(i, seller)}</div>}
              </div>
              {LIVE && <a className={btn.secondary} href={`/api/billing/invoices/${encodeURIComponent(i.id)}/pdf`} target="_blank" rel="noreferrer">{say(F.invoicePdf)}</a>}
            </li>))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader title={say(F.journal)} count={rows.length} />
        <JournalTable rows={rows.slice(0, shown)} />
        {rows.length > shown && <div className="px-5 py-3"><button className={btn.ghost} onClick={() => setShown(rows.length)}>{say(showAllWords(rows.length))}</button></div>}
      </Card>

      <Modal open={topping} onClose={() => setTopping(false)} title={say(F.topUp)}
        footer={<><button className={btn.secondary} onClick={() => setTopping(false)}>{say(UI.cancel)}</button>
          <button className={btn.primary} disabled={!Number.isInteger(n) || n < MIN_TOP_UP} onClick={() => { requestInvoice(me.actor, n); setTopping(false); }}>{say(F.issueInvoice)}</button></>}>
        <label className={label} htmlFor="top-rub">{say(F.topUpAmount)}</label>
        <input id="top-rub" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={cx(field, "max-w-xs")} />
        <p className="mt-3 text-[12.5px] text-muted">{say(F.topUpNote)}</p>
      </Modal>
    </>
  );
}
