"use client";
import { agenciesOn } from "@/lib/sila/env";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { fmtHome, fmtMoney, fmtPct } from "@/lib/format";
import { unitIn } from "@/lib/i18n";
import { DOC } from "@/lib/sila/catalog";
import { declStage, dutyOf, isClosed } from "@/lib/sila/engine";
import { ownDuty } from "@/lib/sila/filing";
import { customsValue, type ValuePart } from "@/lib/sila/value";
import type { Me } from "@/lib/sila/me";
import { confirmCodes } from "@/lib/sila/store";
import { atRatesOf, conformityOf, dutyEstimate, FX_CBR, lineName, ratesAsOf, ratesBehind, isTariffCode } from "@/lib/sila/tariff";
import { msg, renderBi } from "@/lib/sila/msg";
import { registeredDay } from "@/lib/sila/declared";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, Card, CardHeader, cx, Empty } from "../ui";
import { useSay, useTx } from "./bits";
import { afterImportWords, freightBeyondWords, ratesWords,     inPriceWords } from "@/lib/sila/goods-words";
import { useTariff } from "./tariff-codes";
import { dutyCard } from "@/lib/sila/goods-card";
import { GOODS_UI } from "@/lib/sila/broker-ui";
import { SPEC_WIDTHS, summarySpec, summarySpecTable } from "@/lib/sila/summary-spec";
import { xlsxOf } from "@/lib/xlsx-write";

/**
 * The goods as the supplier's invoice lists them, against the EAEU tariff: what each code is, its duty rate here, the
 * agency it needs, and an estimate of the duty. The broker confirms the codes; the customs system makes the final calculation.
 */
/**
 * One part of the customs value, as a line: in the price already, its figure and the document it comes from, owed, or
 * none on the file.
 */
// (`rated`: whether every currency on the file has a rate; without one no figure is shown, rather than a zero)
function PartLine({ name, p, rule, kind, rated }: { name: string; p: ValuePart; rule: string; kind: "freight" | "insurance"; rated: boolean }) {
  const { L, lang } = useT();
  const say = useSay();
  const what = p.state === "included" ? say(inPriceWords(rule))
    : p.state === "in" ? `${(p.items ?? []).map((x) => `${fmtMoney(x.amount, x.currency, lang)} · ${L(DOC[x.doc.type].name)} ${x.doc.number}`).join("; ")}${p.beyond ? `, ${L(freightBeyondWords(p.beyond))}` : ""}`
    : p.state === "owed" && kind === "freight" ? say(GOODS_UI.waitingForTheFreightInvoice)
    : p.doc ? say(GOODS_UI.theDocumentDoesnTState) : say(GOODS_UI.noneOnTheFile);
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className={cx("min-w-0", p.state === "owed" && "text-warn")}>{name} · {what}</span>
      {/* (a premium the document doesn't state is not known, never a zero: D253) */}
      <span className="shrink-0 tabular-nums">{!rated || p.state === "included" || p.state === "owed" || (p.state === "none" && !!p.doc) ? "—" : fmtHome(p.state === "in" ? p.rub : 0, lang)}</span>
    </li>
  );
}

/**
 * The value customs charges duty on (the invoice, with the freight and insurance its terms leave out) and the duty it
 * comes to, at approximate rates: the same figures for the trader and for customs; only the trader is told what it can add.
 */
/** `said`: the duty in the sheet's words where the file pays on terms of its own (filing.ts `ownDuty`) */
export function ValueAndDuty({ s, v, est, trader, said }: { s: Shipment; v: ReturnType<typeof customsValue>; est: ReturnType<typeof dutyEstimate>; trader?: boolean; said?: string }) {
  const { lang } = useT();
  const say = useSay();
  // the Bank of Russia's official table, named with its date, once the server has it; approximate rates until then
  // (a filed declaration's figures are at its registration day's table where Sila holds it: customsValue, RF-05)
  const rates = atRatesOf(registeredDay(s), ratesAsOf);
  // (no invoice to value yet, as the part of one shipped in parts until its packing list gives each line's quantity: the
  // freight alone is no customs value, nor a duty on it; audit R2-111)
  return (
    <>
      <div className="flex items-baseline justify-between gap-3"><span className="font-medium text-fg">{say(GOODS_UI.customsValueCif)}</span><span className="tabular-nums text-fg">{v.rated && v.invoice ? fmtHome(v.rub, lang) : "—"}</span></div>
      <ul className="mt-1 space-y-0.5 text-muted">
        {v.invoice && <li className="flex items-baseline justify-between gap-3"><span className="min-w-0">{say(DOC.INV.short)} · {fmtMoney(v.invoice.amount, v.invoice.currency, lang)}</span><span className="shrink-0 tabular-nums">{v.rated ? fmtHome(v.invoice.rub, lang) : "—"}</span></li>}
        {v.afterImport && <li className="flex items-baseline justify-between gap-3"><span className="min-w-0">{say(afterImportWords(v.afterImport).line)}</span><span className="shrink-0 tabular-nums">{v.rated ? `−${fmtHome(v.afterImport.rub, lang)}` : "—"}</span></li>}
        <PartLine name={say(GOODS_UI.freight)} p={v.freight} rule={v.rule} kind="freight" rated={v.rated} />
        <PartLine name={say(GOODS_UI.insurance)} p={v.insurance} rule={v.rule} kind="insurance" rated={v.rated} />
      </ul>
      <div className="mt-2.5 flex items-baseline justify-between gap-3"><span className="font-medium text-fg">{say(GOODS_UI.estimatedDuty)}</span><span className="font-semibold tabular-nums text-fg">{est.rated && v.invoice ? fmtHome(est.rub + est.adRub, lang) : "—"}</span></div>
      {said && <p className="mt-1 text-muted">{said}.</p>}
      {/* (the rates in use older than today's table: said in one line, until the declaration's own day sets them; c35) */}
      {(() => { const behind = !registeredDay(s) ? ratesBehind() : undefined; return behind && <p role="alert" className="mt-1 font-medium text-bad">{say(renderBi(msg("tariff.ratesBehind", { day: { date: behind } })))}</p>; })()}
      <p className="mt-1 leading-relaxed text-faint">{!v.rated || !est.rated ? say(GOODS_UI.noExchangeRateForOne)
        : <>{v.freight.state === "owed" ? say(GOODS_UI.withoutTheFreightStillTo) : v.insurance.state === "owed" && say(GOODS_UI.withoutThePremiumStillTo)}{v.afterImport && say(afterImportWords(v.afterImport).note)}{v.dutyInPrice && !v.afterImport && say(GOODS_UI.theDdpPriceIncludesRussian)}{trader && v.insurance.state === "none" && !v.insurance.doc && say(GOODS_UI.ifTheGoodsAreInsured)}{est.each.some((x) => x.free) && say(GOODS_UI.withTheDutyFreeOrigin)}{rates?.source === FX_CBR ? say(ratesWords(rates.date)) : say(GOODS_UI.atApproximateExchangeRates)}</>} {say(GOODS_UI.theCustomsSystemMakesThe)}</p>
    </>
  );
}

export function GoodsCard({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const ready = useTariff();
  // what it holds and says for this reader: the rules core decides (goods-card.ts dutyCard)
  const m = (ready ? (card as ReturnType<typeof dutyCard> | undefined) : undefined) ?? dutyCard(me.st, s, me.org.id, me.ws, ready);
  if (m.waiting) return (
    <Card>
      <CardHeader title={say(GOODS_UI.goodsAndDuty)} />
      <Empty icon="documents" title={say(m.waiting.title)} sub={say(m.waiting.sub)} />
    </Card>
  );
  const { lines, est } = m.data;
  // the value customs charges duty on: the invoice, with the freight and insurance its terms leave out; the duty as the
  // declaration sheet estimates it (the file's exemption)
  const v = customsValue(me.st, s);
  const said = ownDuty(me.st, s, { L, tx, lang });
  return (
    <Card>
      <CardHeader title={say(GOODS_UI.goodsAndDuty)} count={lines.length} sub={say(GOODS_UI.fromTheSupplierSInvoice)} />
      <ul className="divide-y divide-line">
        {est.each.map((x, i) => {
          const l = lines[i];
          const short = !isTariffCode(l.hs), r = m.rows[i];
          return (
            <li key={i} className="px-5 py-3 text-[12.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-medium text-fg"><bdi>{L(l.desc)}</bdi></span>
                <span className="shrink-0 tabular-nums text-fg">{`${fmtPct(x.rate, lang)}${x.antiDumping ? ` + ${fmtPct(x.antiDumping.rate, lang)}` : ""}${x.pref || x.fta ? ` · ${say(GOODS_UI.preference)}` : ""}`}</span>
              </div>
              <div className="mt-0.5 text-muted"><span className={cx("ltr font-mono text-[12px]", (short || (ready && !x.tariff)) && "text-bad")}>{l.hs}</span> · {x.tariff ? L(lineName(x.tariff)) : !ready ? say(GOODS_UI.checkingTnved) : <span className="text-bad">{say(GOODS_UI.notALineInTnved)}</span>}</div>
              {r.short && <div className="mt-0.5 text-bad">{say(r.short)}</div>}
              {r.specific && <div className="mt-0.5 text-warn">{say(r.specific)}</div>}
              {r.antiDumping && <div className="mt-0.5 text-muted">{L(r.antiDumping)}</div>}
              {r.national && <div className={cx("mt-0.5", r.national.applied ? "text-muted" : "text-warn")}>{L(r.national.words)}</div>}
              {x.prohibited.length > 0 && <div className="mt-0.5 font-medium text-bad">{say(GOODS_UI.importProhibited)} ({x.prohibited.map(L).join(say(GOODS_UI.text))})</div>}
              {((agenciesOn() && x.agencies.length > 0) || (x.tariff && conformityOf(x.tariff))) && <div className="mt-0.5 text-faint">{[agenciesOn() && x.agencies.length ? `${say(GOODS_UI.releasedBy)} ${x.agencies.map(L).join(say(GOODS_UI.text))}` : "", x.tariff && conformityOf(x.tariff) ? L(conformityOf(x.tariff)!) : ""].filter(Boolean).join(" · ")}</div>}
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line px-5 py-3.5 text-[12.5px]">
        <ValueAndDuty s={s} v={v} est={est} trader={!isClosed(s) && declStage(s) !== "approved"} said={said} />
        {m.claim && (m.claim.fails
          ? <p className="mt-1.5 flex items-start gap-1.5 text-bad"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" />{say(m.claim.words)}</p>
          : <p className="mt-1.5 text-muted">{say(m.claim.words)}</p>)}
        {dutyOf(s) && (
          <div className="mt-2 flex items-baseline justify-between gap-3"><span className="text-muted">{say(GOODS_UI.theCustomsSystemSFigure)}</span><span className="tabular-nums text-fg">{fmtHome(dutyOf(s)!.amount, lang)}</span></div>
        )}
        {m.gap && (
          <p className="mt-1.5 flex items-start gap-1.5 text-warn"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" />{say(m.gap)}</p>
        )}
        {m.codes && <div className="mt-3">
          {"confirmed" in m.codes
            ? <span className="inline-flex items-center gap-1.5 text-ok"><CircleCheck className="size-4" />{say(m.codes.confirmed)}</span>
            : "confirm" in m.codes
              ? <button disabled={m.codes.blocked} onClick={() => confirmCodes(me.actor, s.id)} className={cx(btn.secondary, "w-full")}><CircleCheck className="size-4" />{say(GOODS_UI.confirmTheCodes)}</button>
              : <span className="inline-flex items-center gap-1.5 text-muted"><TriangleAlert className="size-4 text-faint" />{say(GOODS_UI.yourBrokerConfirmsTheCodes)}</span>}
        </div>}
      </div>
      <SummarySpec s={s} me={me} />
    </Card>
  );
}

/** Several invoices in one carriage: the summary specification Sila draws up from their confirmed lines (summary-spec.ts). */
function SummarySpec({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay();
  const { lang } = useT();
  const spec = summarySpec(me.st, s);
  if (!spec) return null;
  // (an Excel workbook: its numbers stay numbers and its codes codes in any locale, PS-01)
  const save = () => {
    const url = URL.createObjectURL(new Blob([xlsxOf("Спецификация", summarySpecTable(spec), SPEC_WIDTHS) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${s.id}-сводная-спецификация.xlsx`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <details className="border-t border-line px-5 py-3 text-[12.5px]">
      <summary className="cursor-pointer font-medium text-fg">{say(GOODS_UI.summarySpec)} <span className="font-normal text-muted">· {spec.invoices}</span></summary>
      <p className="mt-1 text-muted">{say(GOODS_UI.summarySpecSub)}</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[12px]">
          <thead className="text-muted"><tr>
            <th className="py-1 pr-2 font-medium">{say(GOODS_UI.specInvoice)}</th><th className="py-1 pr-2 font-medium">{say(GOODS_UI.specGoods)}</th>
            <th className="py-1 pr-2 font-medium">ТН ВЭД</th><th className="py-1 pr-2 text-right font-medium">{say(GOODS_UI.specQty)}</th>
            <th className="py-1 pr-2 text-right font-medium">{say(GOODS_UI.specPackages)}</th><th className="py-1 pr-2 text-right font-medium">{say(GOODS_UI.specGross)}</th>
            <th className="py-1 text-right font-medium">{say(GOODS_UI.specValue)}</th>
          </tr></thead>
          <tbody className="divide-y divide-line">
            {spec.rows.map((r, i) => (
              <tr key={i}>
                <td className="py-1 pr-2 ltr font-mono">{r.invoice}</td><td className="py-1 pr-2"><bdi>{r.desc}</bdi></td>
                <td className="py-1 pr-2 ltr font-mono">{r.hs}</td><td className="py-1 pr-2 text-right tabular-nums">{`${r.qty} ${unitIn(r.unit, lang)}`}</td>
                <td className="py-1 pr-2 text-right tabular-nums">{r.packages}</td><td className="py-1 pr-2 text-right tabular-nums">{r.grossKg}</td>
                <td className="py-1 text-right tabular-nums">{fmtMoney(r.value, r.currency, lang)}</td>
              </tr>
            ))}
            <tr className="font-medium">
              <td className="py-1 pr-2" colSpan={4}>{say(GOODS_UI.specTotal)}</td>
              <td className="py-1 pr-2 text-right tabular-nums">{spec.packages}</td><td className="py-1 pr-2 text-right tabular-nums">{spec.grossKg}</td>
              <td className="py-1 text-right tabular-nums">{spec.values.map((v) => fmtMoney(v.value, v.currency, lang)).join(" · ")}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" onClick={save} className={cx(btn.secondary, "mt-2 inline-flex px-2.5 py-1 text-[12.5px]")}>{say(GOODS_UI.saveTable)}</button>
    </details>
  );
}
