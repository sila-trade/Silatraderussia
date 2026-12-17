"use client";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarCheck, Coins, FileText, MessageCircle, Radar, Route, Users } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg } from "@/components/ui";

/**
 * Analytics: what the data of every shipment gives the state, customs and the controlling bodies, and business, shown on
 * an example (the business plan's own, its figures illustrative) and kept short (the owner, 17 December).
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
      { icon: Radar, title: tx("Risk signals", "Сигналы риска"), line: tx("New patterns of violations, proposed for customs to apply.", "Новые схемы нарушений, которые таможня может применить.") },
      { icon: MessageCircle, title: tx("Answers with sources", "Ответы со ссылкой на источник"), line: tx("Questions about a shipment, a requirement or the law.", "Вопросы о поставке, требовании или законе.") },
      { icon: BarChart3, title: tx("Reports by post", "Отчеты по постам"), line: tx("For each post and the head of each customs office.", "По каждому посту и для руководителя таможни.") },
    ] },
    { title: tx("For business", "Для бизнеса"), cards: [
      { icon: Coins, title: tx("Prices before you buy", "Цены до покупки"), line: tx("What the same goods cost from each country.", "Сколько стоят те же товары в разных странах.") },
      { icon: Users, title: tx("Supplier records", "История поставщика"), line: tx("Shipments and problems, before you order.", "Поставки и проблемы до размещения заказа.") },
      { icon: FileText, title: tx("Requirements up front", "Требования заранее"), line: tx("Duty, permits and documents for a product.", "Пошлины, разрешения и документы для товара.") },
    ] },
  ];
  const shares = [["81%", tx("China", "Китай"), "bg-sea-600", "w-[81%]"], ["7%", tx("Türkiye", "Турция"), "bg-sea-600/60", "w-[7%]"], ["5%", tx("India", "Индия"), "bg-sea-600/35", "w-[5%]"], ["7%", tx("Other", "Прочие"), "bg-sea-600/15", "w-[7%]"]] as const;
  const example = (
    <div>
      <div className="mb-2 text-caption text-faint">{tx("Example: one product's imports while the goods are on the way", "Пример: импорт одной товарной позиции, пока товар в пути")}</div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="font-mono text-caption text-faint">{tx("HS 9405", "ТН ВЭД 9405")}</div>
        <div className="mt-1 text-[16px] font-semibold text-fg">{tx("Lamps and lighting fittings", "Светильники и осветительное оборудование")}</div>
        <div className="text-small text-muted">{tx("On the way: 1,180 shipments worth 46.2 million dollars", "В пути: 1 180 поставок на 46,2 млн долларов")}</div>
        <div className="mt-4 text-caption text-muted">{tx("Country of origin", "Страна происхождения")}</div>
        <div className="mt-1.5 flex h-2.5 gap-1 overflow-hidden rounded-full">
          {shares.map(([v, , c, w]) => <span key={v + c} className={`${c} ${w} shrink`} />)}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
          {shares.map(([v, name, c]) => <span key={name} className="inline-flex items-center gap-1.5"><span className={`size-2 rounded-full ${c}`} />{name} {v}</span>)}
        </div>
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-[#fbecee] px-3 py-2 text-small"><span className="text-fg">{tx("Average contract price, three months", "Средняя цена контракта за три месяца")}</span><span className="font-semibold text-[#b83a48]">−14%</span></div>
          <div className="flex items-center justify-between rounded-lg bg-ice-50 px-3 py-2 text-small"><span className="text-fg">{tx("Paid in roubles and yuan", "Расчеты в рублях и юанях")}</span><span className="font-semibold text-fg">93%</span></div>
        </div>
      </div>
    </div>
  );
  return (
    <SitePage>
      <PageHero
        title={tx("Analytics on all imports", "Аналитика по всему импорту")}
        sub={tx("Shipment data reaches Sila before the goods arrive, complete and verified. Artificial intelligence finds patterns and deviations, and each body sees only what its powers allow.",
          "Данные каждой поставки поступают в Sila до прибытия товаров, полные и проверенные. Искусственный интеллект находит закономерности и отклонения, а каждый орган видит только то, что позволяют его полномочия.")}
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
