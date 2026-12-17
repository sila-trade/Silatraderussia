"use client";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarCheck, Coins, FileText, Gauge, Landmark, MessageCircle, Network, Radar, Route, Users } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg } from "@/components/ui";

/** Analytics: what the data of every shipment gives the state, customs and the controlling bodies, and business. Decisions stay with each body. */
export default function Analytics() {
  const tx = useTx();
  const how = [
    { title: tx("Data from every deal", "Данные каждой сделки"),
      line: tx("Documents for all imports arrive from the parties to each deal before the goods do, already checked against each other.", "Документы по всему импорту поступают от участников каждой сделки до прибытия товаров и уже сверены между собой.") },
    { title: tx("Artificial intelligence", "Искусственный интеллект"),
      line: tx("Finds patterns and outliers, builds forecasts and scenarios, and answers questions with a reference to the data.", "Выявляет закономерности и отклонения, строит прогнозы и сценарии и отвечает на вопросы со ссылкой на данные.") },
    { title: tx("Access by mandate", "Доступ по полномочиям"),
      line: tx("Each body sees data within its own powers, and makes its own decisions.", "Каждый орган видит данные в пределах своих полномочий и сам принимает решения.") },
  ];
  const state = [
    { icon: Coins, title: tx("Transaction prices", "Цены сделок"),
      line: tx("Market prices for every product and country, from real contracts. Undervaluation, dumping and the effect of duties on prices show at once.", "Рыночные цены по каждому товару и стране из реальных контрактов. Занижение стоимости, демпинг и влияние пошлин на цены видны сразу.") },
    { icon: Route, title: tx("Supply chains", "Цепочки поставок"),
      line: tx("Origin, country of dispatch and route for every shipment, by sea, rail, road or air, including goods re-routed through third countries to avoid duty.", "Страна происхождения, страна отправления и маршрут каждой партии морем, по железной дороге, автомобилем или самолетом, включая товары, перенаправленные через третьи страны для обхода пошлин.") },
    { icon: Network, title: tx("Links between companies", "Связи между компаниями"),
      line: tx("Importers, suppliers, carriers and banks across the full history of trade, showing shell companies and schemes that repeat.", "Импортеры, поставщики, перевозчики и банки за всю историю сделок: видны фирмы-однодневки и повторяющиеся схемы.") },
    { icon: CalendarCheck, title: tx("Forecasts", "Прогнозы"),
      line: tx("Customs payments on goods already on the way, weeks ahead, the load on ports, border crossings and rail border stations, and the supply of essential goods.", "Таможенные платежи по товарам в пути на недели вперед, загрузка портов, пунктов пропуска и пограничных железнодорожных станций и поставки товаров первой необходимости.") },
    { icon: Gauge, title: tx("Policy modelling", "Моделирование мер"),
      line: tx("How a new duty or requirement would change volumes, prices, origins and revenue, and its real effect shipment by shipment once it applies.", "Как новая пошлина или требование изменит объемы, цены, страны происхождения и поступления, и их фактический эффект по каждой партии после введения.") },
    { icon: Landmark, title: tx("Import payments", "Расчеты по импорту"),
      line: tx("Currencies and payment terms by product and country, the share paid in roubles, and advance payments with no confirmed import behind them.", "Валюта и условия оплаты по товарам и странам, доля расчетов в рублях, авансы без подтвержденного ввоза.") },
  ];
  const control = [
    { icon: Radar, title: tx("Risk profiles", "Профили риска"),
      line: tx("Sila finds new patterns of violations and proposes risk profiles. Customs decides whether to apply them.", "Sila выявляет новые схемы нарушений и предлагает профили риска. Применять ли их, решает таможня.") },
    { icon: MessageCircle, title: tx("Answers with sources", "Ответы со ссылкой на источник"),
      line: tx("Officers ask about a shipment, a requirement or the law and get an answer that cites its source.", "Инспекторы спрашивают о партии, требовании или законе и получают ответ со ссылкой на источник.") },
    { icon: BarChart3, title: tx("Reports and dashboards", "Отчеты и дашборды"),
      line: tx("For customs, the controlling bodies, ministries and banks, built from the data of every shipment.", "Для таможни, контролирующих органов, министерств и банков на данных каждой поставки.") },
  ];
  const business = [
    { icon: Coins, title: tx("Prices before you buy", "Цены до покупки"),
      line: tx("What the same goods cost from each country and supplier, from anonymised data across all shipments.", "Сколько стоят те же товары в каждой стране и у каждого поставщика, по обезличенным данным всех поставок.") },
    { icon: Users, title: tx("Supplier records", "История поставщиков"),
      line: tx("A supplier's history of shipments, documents and problems, before you place the order.", "История поставок, документов и проблем поставщика до размещения заказа.") },
    { icon: FileText, title: tx("Requirements up front", "Требования заранее"),
      line: tx("The duty, permits and documents a product needs, and how they have changed.", "Пошлины, разрешения и документы, необходимые для товара, и как они менялись.") },
  ];
  const grid = (cards: typeof state) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
    </div>
  );
  return (
    <SitePage>
      <PageHero
        title={tx("Analytics on all imports", "Аналитика по всему импорту")}
        sub={tx("Every consignment's documents pass through Sila before the goods arrive, so the data is complete, verified and current. Artificial intelligence analyses it and helps the state, customs, the controlling bodies and business make decisions. Each body sees only what its powers allow, and the decisions stay with it.",
          "Документы каждой партии проходят через Sila до прибытия товаров, поэтому данные полные, проверенные и актуальные. Искусственный интеллект анализирует их и помогает государству, таможне, контролирующим органам и бизнесу принимать решения. Каждый орган видит только то, что позволяют его полномочия, и решения остаются за ним.")}
        actions={<Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>}
        visual={
          <div className="space-y-6">
            {how.map((h) => (
              <div key={h.title} className="border-t-2 border-sea-600 pt-4">
                <h3 className="text-body font-semibold text-fg">{h.title}</h3>
                <p className="mt-1.5 text-small leading-relaxed text-muted">{h.line}</p>
              </div>
            ))}
          </div>
        } />
      <Section tone="white" title={tx("For the state", "Для государства")}
        sub={tx("A complete, current view of the country's imports, for revenue, trade policy and planning.", "Полная и актуальная картина импорта страны для доходов бюджета, торговой политики и планирования.")}>
        {grid(state)}
      </Section>
      <Section title={tx("For customs and the controlling bodies", "Для таможни и контролирующих органов")}
        sub={tx("The same data, at work on control.", "Те же данные в работе таможни и контролирующих органов.")}>
        {grid(control)}
      </Section>
      <Section tone="white" title={tx("For business", "Для бизнеса")}
        sub={tx("What to buy, where and from whom, from the data of real deals.", "Что, где и у кого покупать, по данным реальных сделок.")}>
        {grid(business)}
      </Section>
      <CtaBand title={tx("Analytics for your organisation", "Аналитика для вашей организации")}
        sub={tx("We show you what is available for your role.", "Покажем, какие данные доступны в вашей роли.")} />
    </SitePage>
  );
}
