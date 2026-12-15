"use client";
import { useRef, useState } from "react";
import { btn, Card, CardHeader, cx, DayInput, Empty, field, label, Modal, PageHeader, Select, Switch, Td, Th, useConfirm } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { useT } from "@/components/i18n-provider";
import { fmtDate, fmtMoney } from "@/lib/format";
import { useMe } from "@/lib/sila/me";
import { msg, renderBi } from "@/lib/sila/msg";
import { canManageFinances } from "@/lib/sila/policy";
import { roleOf } from "@/lib/sila/parties";
import { FEE_BANDS, balanceOf } from "@/lib/sila/payments";
import { feeOn, feesInMonth, financeOf, journalCsv, journalOf, lastTopUp, moscowMonth, sellerGaps, SELLER_FIELDS, unpaidInvoices, VAT_REGIMES, type Seller } from "@/lib/sila/finance";
import { FINANCE_UI as F, SELLER_LABEL, VAT_LABEL } from "@/lib/sila/finance-ui";
import { recordRefund, recordTopUp, saveSeller, setBilling } from "@/lib/sila/store";
import { UI } from "@/lib/sila/ui-words";
import { JournalTable } from "@/components/sila/finance";

const BLANK: Seller = { name: "", inn: "", kpp: "", ogrn: "", address: "", bik: "", bank: "", account: "", corrAccount: "", head: "", accountant: "", vat: "osn22" };

/** Sila's fee (decision В-41, docs/build/audit/2026-12-07/SCREENS.html §3): switching it on, Sila's details for its
 * invoices, the invoices waiting for their payment, and each importer's balance and journal. Sila's administrator alone. */
export default function Finances() {
  const me = useMe();
  const say = useSay();
  const { lang } = useT();
  const form = useRef<HTMLDivElement>(null);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Seller | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [pay, setPay] = useState({ order: "", paidOn: "", rub: "", payerInn: "" });
  const [journal, setJournal] = useState<string | null>(null);
  const [refund, setRefund] = useState<{ rub: string; order: string; paidOn: string } | null>(null);
  const [confirm, ask] = useConfirm();
  if (!me) return null;
  if (!canManageFinances(me.st, me.actor)) return <Card><Empty icon="verify" title={say(F.financesClosed)} sub={say(F.financesClosedSub)} /></Card>;
  const st = me.st, fin = financeOf(st), seller = fin?.seller, gaps = sellerGaps(seller), on = feeOn(st);
  const rub = (n: number) => fmtMoney(n, "RUB", lang);
  const day = (iso?: string) => (iso ? fmtDate(iso, lang) : "—");
  const m = (key: string, p: Record<string, unknown>) => say(renderBi(msg(key as never, p as never), { st, viewer: me.org.id }));
  const f = draft ?? { ...BLANK, ...seller };
  const draftGaps = sellerGaps(f);
  const unpaid = unpaidInvoices(st);
  const month = moscowMonth(new Date().toISOString());
  const importers = Object.values(st.orgs).filter((o) => roleOf(o) === "importer" && !o.removed && ((st.billing ?? []).some((e) => e.org === o.id) || o.member))
    .sort((a, b) => balanceOf(st, b.id) - balanceOf(st, a.id));
  const inv = unpaid.find((i) => i.id === paying);
  const payRub = Number(pay.rub.replace(/\s/g, "").replace(",", "."));
  const payer = inv ? st.orgs[inv.org] : undefined;
  const exportCsv = () => {
    const blob = new Blob(["﻿" + journalCsv(st, month)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `sila-journal-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  const input = (k: keyof Seller, hint?: string) => (
    <div key={k} className={k === "name" || k === "address" ? "sm:col-span-2" : undefined}>
      <label className={label} htmlFor={`fin-${k}`}>{say(SELLER_LABEL[k as keyof typeof SELLER_LABEL])}</label>
      <input id={`fin-${k}`} value={(f[k] as string) ?? ""} placeholder={hint} onChange={(e) => setDraft({ ...f, [k]: e.target.value })}
        className={cx(field, draft && draftGaps.includes(k as never) && (f[k] as string)?.trim() && "border-bad!")} />
    </div>
  );
  const save = () => { saveSeller(me.actor, { ...f, accountant: f.accountant?.trim() || undefined }); setDraft(null); setEdit(false); };
  const switchTo = (to: boolean) => ask(to
    ? { title: say(F.switchOnQ), body: `${say(F.switchOnWhat)} ${m("finance.switchOnWho", { importers: { n: importers.length }, funded: { n: importers.filter((o) => balanceOf(st, o.id) > 0).length }, seller: { code: seller?.name ?? "" }, inn: { code: seller?.inn ?? "" } })}`, confirm: say(F.switchOn), run: () => setBilling(me.actor, true) }
    : { title: say(F.switchOffQ), body: say(F.switchOffWhat), confirm: say(F.switchOff), danger: true, run: () => setBilling(me.actor, false) });

  return (
    <>
      {confirm}
      <PageHeader title={say(F.finances)} sub={say(F.financesSub)} />
      {gaps.length > 0 && !on && (
        <Card className="mb-6 border-warn/40">
          <CardHeader title={say(F.needYou)} count={1} />
          <div className="px-5 pb-4 text-[13.5px]">
            <p>{say(F.feeOffFill)}</p>
            <p className="mt-1 text-[12.5px] text-muted">{m("finance.missing", { fields: { list: gaps.map((g) => ({ text: SELLER_LABEL[g] })), join: "bare" } })}</p>
            <button className={cx(btn.primary, "mt-3")} onClick={() => { setEdit(true); form.current?.scrollIntoView({ behavior: "smooth" }); }}>{say(F.fillDetails)}</button>
          </div>
        </Card>
      )}

      {unpaid.length > 0 && (
        <Card className="mb-6">
          <CardHeader title={say(F.unpaid)} count={unpaid.length} sub={say(F.unpaidSub)} />
          <div className="overflow-x-auto"><table className="w-full text-[13px]">
            <thead><tr><Th>{say(F.invoice)}</Th><Th>{say(F.company)}</Th><Th end>{say(F.amount)}</Th><Th>{say(F.issued)}</Th><Th /></tr></thead>
            <tbody>{unpaid.map((i) => (
              <tr key={i.id} className="border-t border-line">
                <Td>{i.id}</Td><Td><div>{say(st.orgs[i.org]?.short)}</div><div className="text-[12px] text-muted">ИНН {st.orgs[i.org]?.ids.customsCode ?? "—"}</div></Td>
                <Td className="text-end tabular-nums">{rub(i.rub)}</Td><Td>{day(i.at)}</Td>
                <Td className="text-end"><button className={btn.secondary} onClick={() => { setPaying(i.id); setPay({ order: "", paidOn: new Date().toISOString().slice(0, 10), rub: String(i.rub), payerInn: st.orgs[i.org]?.ids.customsCode ?? "" }); }}>{say(F.recordPayment)}</button></Td>
              </tr>))}
            </tbody>
          </table></div>
        </Card>
      )}

      <Card className="mb-6">
        <CardHeader title={say(F.balances)} count={importers.length} action={<button className={btn.ghost} onClick={exportCsv}>{say(F.exportCsv)}</button>} />
        <div className="overflow-x-auto"><table className="w-full text-[13px]">
          <thead><tr><Th>{say(F.company)}</Th><Th end>{say(F.balance)}</Th><Th end>{say(F.filesInMonth)}</Th><Th end>{say(F.feesInMonth)}</Th><Th>{say(F.lastTopUp)}</Th></tr></thead>
          <tbody>{importers.map((o) => { const mm = feesInMonth(st, o.id, month), t = lastTopUp(st, o.id); return (
            <tr key={o.id} className="cursor-pointer border-t border-line hover:bg-surface-2" onClick={() => setJournal(o.id)}>
              <Td><div>{say(o.short)}</div><div className="text-[12px] text-muted">ИНН {o.ids.customsCode ?? "—"}</div></Td>
              <Td className="text-end tabular-nums">{rub(balanceOf(st, o.id))}</Td><Td className="text-end tabular-nums">{mm.files}</Td>
              <Td className="text-end tabular-nums">{rub(mm.rub)}</Td><Td>{day(t?.at)}</Td>
            </tr>); })}
          </tbody>
        </table></div>
      </Card>

      <Card className="mb-6">
        <CardHeader title={say(F.feeTitle)} sub={say(F.feeWho)}
          action={<div className="flex items-center gap-2 text-[12.5px]"><span className={on ? "text-ok" : "text-muted"}>{say(on ? F.on : F.off)}</span>
            <Switch checked={on} disabled={!on && gaps.length > 0} label={say(F.feeTitle)} onChange={switchTo} /></div>} />
        <div className="px-5 pb-4 text-[12.5px] text-muted">
          {on && fin?.at ? m("finance.onSince", { date: { date: fin.at }, person: { person: fin.by ?? "" } }) : !on && gaps.length ? say(F.onceDetails) : null}
          <details className="mt-2"><summary className="cursor-pointer text-fg">{say(F.bands)}</summary>
            <table className="mt-2 w-full max-w-md text-[13px]"><thead><tr><Th>{say(F.value)}</Th><Th end>{say(F.feeWithVat)}</Th></tr></thead>
              <tbody>{FEE_BANDS.map(([from, upTo, fee]) => (
                <tr key={fee} className="border-t border-line"><Td>{upTo === Infinity ? m("finance.bandOver", { from: { code: rub(from) } }) : from ? `${rub(from)} — ${rub(upTo)}` : m("finance.bandUpTo", { upTo: { code: rub(upTo) } })}</Td><Td className="text-end tabular-nums">{rub(fee)}</Td></tr>))}
              </tbody></table>
            <p className="mt-2">{say(F.bandsNote)}</p>
          </details>
        </div>
      </Card>

      <div ref={form}>
        <Card>
          <CardHeader title={say(F.detailsTitle)} sub={say(F.detailsSub)} action={seller && !edit && !gaps.length ? <button className={btn.ghost} onClick={() => setEdit(true)}>{say(F.change)}</button> : undefined} />
          {seller && !edit && !gaps.length ? (
            <p className="px-5 pb-4 text-[13px]">{m("finance.sellerLine", { name: { code: seller.name }, inn: { code: seller.inn }, account: { code: seller.account }, bank: { code: seller.bank } })} · {say(VAT_LABEL[seller.vat])}</p>
          ) : (
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              {SELLER_FIELDS.map((k) => input(k))}
              {input("accountant")}
              <div><label className={label} htmlFor="fin-vat">{say(F.vatInInvoices)}</label>
                <Select id="fin-vat" value={f.vat} onChange={(e) => setDraft({ ...f, vat: e.target.value as Seller["vat"] })} className={field}>
                  {VAT_REGIMES.map((v) => <option key={v} value={v}>{say(VAT_LABEL[v])}</option>)}</Select></div>
              {draft && draftGaps.length > 0 && <p className="text-[12.5px] text-bad sm:col-span-2">{m("finance.missing", { fields: { list: draftGaps.map((g) => ({ text: SELLER_LABEL[g] })), join: "bare" } })}</p>}
              <div className="sm:col-span-2"><button className={btn.primary} disabled={!draft || draftGaps.length > 0} onClick={save}>{say(F.saveDetails)}</button></div>
            </div>
          )}
        </Card>
      </div>

      <Modal open={!!inv} onClose={() => setPaying(null)} title={inv ? m("finance.recordPaymentOf", { no: { code: inv.id } }) : ""}
        footer={<><button className={btn.secondary} onClick={() => setPaying(null)}>{say(UI.cancel)}</button>
          <button className={btn.primary} disabled={!pay.order.trim() || !(payRub > 0) || !pay.paidOn}
            onClick={() => { recordTopUp(me.actor, inv!.id, { order: pay.order.trim(), paidOn: pay.paidOn, rub: payRub, payerInn: pay.payerInn.trim() }); setPaying(null); }}>
            {inv && payRub > 0 && payRub !== inv.rub ? m("finance.creditAmount", { sum: { code: rub(payRub) } }) : say(F.recordPayment)}</button></>}>
        {inv && <div className="grid gap-3 sm:grid-cols-2">
          <p className="text-[13px] text-muted sm:col-span-2">{say(payer?.short)}, ИНН {payer?.ids.customsCode ?? "—"} · {rub(inv.rub)} · {day(inv.at)}</p>
          <div><label className={label} htmlFor="pay-order">{say(F.orderNo)}</label><input id="pay-order" value={pay.order} onChange={(e) => setPay({ ...pay, order: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="pay-day">{say(F.paidOn)}</label><DayInput id="pay-day" value={pay.paidOn} onChange={(e) => setPay({ ...pay, paidOn: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="pay-rub">{say(F.statementAmount)}</label><input id="pay-rub" inputMode="decimal" value={pay.rub} onChange={(e) => setPay({ ...pay, rub: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="pay-inn">{say(F.payerInn)}</label><input id="pay-inn" inputMode="numeric" value={pay.payerInn} onChange={(e) => setPay({ ...pay, payerInn: e.target.value })} className={field} /></div>
          {payRub > 0 && payRub !== inv.rub && <p className="text-[12.5px] text-warn sm:col-span-2">{m("finance.amountDiffers", { invoiced: { code: rub(inv.rub) }, sum: { code: rub(payRub) } })}</p>}
          {pay.payerInn.trim() && payer?.ids.customsCode && pay.payerInn.trim() !== payer.ids.customsCode && <p className="text-[12.5px] text-warn sm:col-span-2">{m("finance.otherPayer", { org: { org: payer.id } })}</p>}
          <p className="text-[12.5px] text-muted sm:col-span-2">{say(F.creditNote)}</p>
        </div>}
      </Modal>

      <Modal open={!!journal} wide onClose={() => { setJournal(null); setRefund(null); }} title={journal ? `${say(st.orgs[journal]?.short)} · ${say(F.balance).toLowerCase()} ${rub(balanceOf(st, journal))}` : ""}
        footer={journal && !refund && balanceOf(st, journal) > 0 ? <button className={btn.secondary} onClick={() => setRefund({ rub: String(balanceOf(st, journal)), order: "", paidOn: new Date().toISOString().slice(0, 10) })}>{say(F.recordRefund)}</button>
          : journal && refund ? <><button className={btn.secondary} onClick={() => setRefund(null)}>{say(UI.cancel)}</button>
            <button className={btn.primary} disabled={!refund.order.trim() || !(Number(refund.rub) > 0)} onClick={() => { recordRefund(me.actor, journal, { rub: Number(refund.rub), order: refund.order.trim(), paidOn: refund.paidOn }); setRefund(null); }}>{say(F.recordRefund)}</button></> : undefined}>
        {journal && <>
          {refund && <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <p className="text-[12.5px] text-muted sm:col-span-3">{say(F.refundNote)}</p>
            <div><label className={label} htmlFor="ref-rub">{say(F.topUpAmount)}</label><input id="ref-rub" inputMode="decimal" value={refund.rub} onChange={(e) => setRefund({ ...refund, rub: e.target.value })} className={field} /></div>
            <div><label className={label} htmlFor="ref-order">{say(F.orderNo)}</label><input id="ref-order" value={refund.order} onChange={(e) => setRefund({ ...refund, order: e.target.value })} className={field} /></div>
            <div><label className={label} htmlFor="ref-day">{say(F.paidOn)}</label><DayInput id="ref-day" value={refund.paidOn} onChange={(e) => setRefund({ ...refund, paidOn: e.target.value })} className={field} /></div>
          </div>}
          <JournalTable rows={journalOf(st, journal)} />
        </>}
      </Modal>
    </>
  );
}
