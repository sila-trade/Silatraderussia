"use client";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgePercent, CalendarCheck, Coins, Factory, MessageCircle, Network, Radar, Route, TrendingDown } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg } from "@/components/ui";

/**
 * Analytics: what the data of every shipment gives the state, customs and the controlling bodies, and business. Sila
 * shows where the risks are; it proposes nothing (the owner, 17 December). The example is the business plan's own value
 * flag (deck/build_plan_ru.py flag_example: payments on the declared value and at import prices, its figures
 * illustrative), and business gets signals of its own.
 */
export default function Analytics() {
  const tx = useTx();
  const groups = [
    { title: tx("For the state", "Для государства"), cards: [
      { icon: Coins, title: tx("Transaction prices", "Цены сделок"), line: tx("Market prices by product and country, from real contracts.", "Рыночные цены по товарам и странам из реальных контрактов.") },
      { icon: Route, title: tx("Supply chains", "Цепочки поставок"), line: tx("Origin, route and re-routing through third countries.", "Происхождение, маршрут и переотправка через третьи страны.") },
      { icon: CalendarCheck, title: tx("Forecasts", "Прогнозы"), line: tx("Payments on goods in transit and the load on border crossings.", "Платежи по товарам в пути и загрузка пунктов пропуска.") },
    ] },
    { title: tx("For customs and the controlling bodies", "Для таможни и контролирующих органов"), cards: [
      { icon: Radar, title: tx("Risk zones", "Зоны риска"), line: tx("Goods, countries, suppliers and routes where prices and documents depart from the norm.", "Товары, страны, поставщики и маршруты, где цены и документы отклоняются от нормы.") },
      { icon: Network, title: tx("Links between parties", "Связи участников"), line: tx("Importers, suppliers and carriers across the whole history of deals: one-day firms and repeated schemes.", "Импортеры, поставщики и перевозчики по всей истории сделок: фирмы-однодневки и повторяющиеся схемы.") },
      { icon: MessageCircle, title: tx("Answers with sources", "Ответы со ссылкой на источник"), line: tx("Questions about a shipment, a requirement or the law.", "Вопросы о поставке, требовании или законе.") },
    ] },
    { title: tx("For business", "Для бизнеса"), cards: [
      { icon: BadgePercent, title: tx("Price above the market", "Цена выше рынка"), line: tx("The supplier asks more than the same goods cost from the same country.", "Поставщик просит больше, чем стоят такие же товары из той же страны.") },
      { icon: AlertTriangle, title: tx("Risk of extra payments", "Риск доначислений"), line: tx("The invoice price is below import prices for the same goods, so customs may ask you to support it.", "Цена в инвойсе ниже цен импорта таких же товаров, и таможня может запросить ее подтверждение.") },
      { icon: Factory, title: tx("Supplier's record", "Надежность поставщика"), line: tx("Refused consignments, document discrepancies and sanctions lists across the supplier's shipments.", "Отказы во ввозе, расхождения в документах и санкционные списки по истории поставщика.") },
    ] },
  ];
  const bar = (label: string, value: string, width: string, tone: string) => (
    <div className="mt-3">
      <div className="flex items-baseline justify-between gap-3 text-small"><span className="text-muted">{label}</span><span className="shrink-0 font-semibold text-fg">{value}</span></div>
      <div className="mt-1.5 h-2 rounded-full bg-ice-100"><div className={`h-2 rounded-full ${width} ${tone}`} /></div>
    </div>
  );
  const example = (
    <div>
      <div className="mb-2 text-caption text-faint">{tx("Example: a risk signal on a shipment file", "Пример: сигнал риска по досье поставки")}</div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="font-mono text-caption text-faint">{tx("HS 9405", "ТН ВЭД 9405")}</div>
        <div className="mt-1 text-[16px] font-semibold text-fg">{tx("LED lamps", "Светодиодные светильники")}</div>
        <div className="text-small text-muted">{tx("China → port of Saint Petersburg · arrives in 9 days", "Китай → порт Санкт-Петербург · прибытие через 9 дней")}</div>
        <div className="mt-4 flex flex-col gap-1 rounded-xl bg-bad-soft px-3.5 py-2.5 text-small font-semibold text-bad sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <span className="inline-flex items-start gap-2"><TrendingDown className="mt-0.5 size-4 shrink-0" />{tx("Price 55% below import prices for the same goods", "Цена на 55% ниже цен импорта таких же товаров")}</span>
          <span className="shrink-0 ps-6 sm:ps-0">{tx("at risk 3.1 m ₽", "под риском 3,1 млн ₽")}</span>
        </div>
        {bar(tx("Duty and VAT on the declared value", "Пошлина и НДС по заявленной стоимости"), tx("2.5 m ₽", "2,5 млн ₽"), "w-[45%]", "bg-faint")}
        {bar(tx("Duty and VAT at import prices", "Пошлина и НДС по ценам импорта"), tx("5.6 m ₽", "5,6 млн ₽"), "w-full", "bg-bad")}
      </div>
    </div>
  );
  return (
    <SitePage>
      <PageHero
        title={tx("Analytics on all imports", "Аналитика по всему импорту")}
        sub={tx("Shipment data reaches Sila before the goods arrive, complete and verified. Artificial intelligence finds patterns and deviations and shows where the risks are.",
          "Данные каждой поставки поступают в Sila до прибытия товаров, полные и проверенные. Искусственный интеллект находит закономерности и отклонения и показывает зоны риска.")}
        actions={<Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>}
        visual={example} />
      {groups.map((g, i) => (
        <Section key={g.title} tone={i % 2 === 0 ? "white" : "plain"} title={g.title}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {g.cards.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
          </div>
        </Section>
      ))}
      <CtaBand title={tx("Analytics for your organisation", "Аналитика для вашей организации")}
        sub={tx("We show you what is available for your role.", "Покажем, какие данные доступны в вашей роли.")} />
    </SitePage>
  );
}
