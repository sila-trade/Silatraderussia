"use client";
import { TrendingDown } from "lucide-react";
import { useTx } from "./shell";

/** A bar with its label and value, filled to a width class (the CSP drops inline styles, so widths are classes). */
function Bar({ label, value, width, tone }: { label: string; value: string; width: string; tone: string }) {
  return (
    <div className="mt-3">
      <div className="flex items-baseline justify-between gap-3 text-small"><span className="text-muted">{label}</span><span className="shrink-0 font-semibold text-fg">{value}</span></div>
      <div className="mt-1.5 h-2 rounded-full bg-ice-100"><div className={`h-2 rounded-full ${width} ${tone}`} /></div>
    </div>
  );
}

/**
 * The business plan's value flag on one shipment file, as customs sees it before release (deck/build_plan_ru.py
 * flag_example: the payments on the declared value and at import prices; the shipment is an example and its figures
 * illustrative). It is customs' work on one file, so it sits on the customs page, not with the state's analytics (the
 * owner, 17 December).
 */
export function UndervaluationExample() {
  const tx = useTx();
  return (
    <div>
      <div className="mb-2 text-caption text-faint">{tx("Example: a sign of undervaluation on a shipment file", "Пример: признак заниженной стоимости по досье поставки")}</div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="font-mono text-caption text-faint">{tx("HS 9405", "ТН ВЭД 9405")}</div>
        <div className="mt-1 text-[16px] font-semibold text-fg">{tx("LED lamps", "Светодиодные светильники")}</div>
        <div className="text-small text-muted">{tx("China → port of Saint Petersburg · arrives in 9 days", "Китай → порт Санкт-Петербург · прибытие через 9 дней")}</div>
        <div className="mt-4 flex flex-col gap-1 rounded-xl bg-bad-soft px-3.5 py-2.5 text-small font-semibold text-bad sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <span className="inline-flex items-start gap-2"><TrendingDown className="mt-0.5 size-4 shrink-0" />{tx("Price 55% below import prices for similar goods", "Цена на 55% ниже цен импорта однородных товаров")}</span>
          <span className="shrink-0 ps-6 sm:ps-0">{tx("possible shortfall 3.1 m ₽", "возможный недобор 3,1 млн ₽")}</span>
        </div>
        <Bar label={tx("Duty and VAT on the declared value", "Пошлина и НДС по заявленной стоимости")} value={tx("2.5 m ₽", "2,5 млн ₽")} width="w-[45%]" tone="bg-faint" />
        <Bar label={tx("Duty and VAT at prices of similar goods", "Пошлина и НДС по ценам однородных товаров")} value={tx("5.6 m ₽", "5,6 млн ₽")} width="w-full" tone="bg-bad" />
      </div>
    </div>
  );
}

/**
 * The state's view of one product group across all imports, for trade policy: the year's imports, the payments to the
 * budget, the goods on the way now, the shift between countries of origin, and what a change of duty would do (the
 * business plan's analytics areas: prices, supply chains, forecasts, the modelling of measures; the owner, 17 December:
 * "analytics for trade policy, on a national scale"). The figures are illustrative and say so; they hold together: the
 * payments are the duty at 10% and the VAT at 22% on the year's imports, and the change of duty is worked on the same
 * base less the fall in imports.
 */
export function TradePolicyExample() {
  const tx = useTx();
  const shares = [
    { name: tx("China", "Китай"), v: "71%", d: tx("+8 pp", "+8 п. п."), w: "w-[71%]", c: "bg-sea-600" },
    { name: tx("Türkiye", "Турция"), v: "9%", d: tx("−3 pp", "−3 п. п."), w: "w-[9%]", c: "bg-sea-600/60" },
    { name: tx("Malaysia", "Малайзия"), v: "6%", d: tx("+1 pp", "+1 п. п."), w: "w-[6%]", c: "bg-sea-600/35" },
    { name: tx("Other", "Прочие"), v: "14%", d: tx("−6 pp", "−6 п. п."), w: "w-[14%]", c: "bg-sea-600/15" },
  ];
  const kpi = [
    [tx("1.9 bn $", "1,9 млрд $"), tx("imports over 12 months", "импорт за 12 месяцев")],
    [tx("58.5 bn ₽", "58,5 млрд ₽"), tx("duty and VAT to the budget", "пошлина и НДС в бюджет")],
    [tx("7,300", "7 300"), tx("shipments on the way now", "поставок сейчас в пути")],
  ];
  return (
    <div>
      <div className="mb-2 text-caption text-faint">{tx("Example: one product group across all imports, illustrative figures", "Пример: товарная группа по всему импорту, данные условные")}</div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="font-mono text-caption text-faint">{tx("HS 9403", "ТН ВЭД 9403")}</div>
        <div className="mt-1 text-[16px] font-semibold text-fg">{tx("Furniture: all imports into Russia", "Мебель: весь импорт в Россию")}</div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {kpi.map(([v, l]) => (
            <div key={l} className="rounded-xl bg-ice-50 px-2.5 py-2.5 sm:px-3">
              <div className="whitespace-nowrap text-[13.5px] font-semibold tabular-nums text-fg sm:text-[16px]">{v}</div>
              <div className="mt-0.5 text-caption leading-snug text-muted">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-caption text-muted">{tx("Countries of origin, share and change over the year", "Страны происхождения: доля и изменение за год")}</div>
        <div className="mt-1.5 flex h-2.5 gap-1 overflow-hidden rounded-full">
          {shares.map((x) => <span key={x.name} className={`${x.c} ${x.w} shrink`} />)}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
          {shares.map((x) => <span key={x.name} className="inline-flex items-center gap-1.5"><span className={`size-2 rounded-full ${x.c}`} />{x.name} {x.v} <span className="text-faint">{x.d}</span></span>)}
        </div>
        <div className="mt-4 rounded-xl border border-sea-600/20 bg-ice-50 px-3.5 py-3">
          <div className="text-caption font-semibold text-fg">{tx("Modelling a measure: duty from 10% to 15%", "Моделирование меры: пошлина 10% → 15%")}</div>
          <div className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1 text-small">
            <span className="text-muted">{tx("Imports", "Импорт")} <span className="font-semibold text-fg">−9%</span></span>
            <span className="text-muted">{tx("Payments to the budget", "Платежи в бюджет")} <span className="font-semibold text-fg">{tx("+4.2 bn ₽ a year", "+4,2 млрд ₽ в год")}</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}
