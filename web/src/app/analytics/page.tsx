"use client";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgePercent, CalendarCheck, Coins, Factory, Gauge, Landmark, Network, Route } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { TradePolicyExample } from "@/components/site/examples";
import { btnLg } from "@/components/ui";

/**
 * Analytics: what the data of all imports gives the state for trade policy, on a national scale, each area with the
 * bodies it serves (the business plan's six areas, deck/build_plan_ru.py ANALYTICS6), and the signals business gets.
 * Customs' work on one file (the undervaluation flag) is on the customs page (the owner, 17 December: "that is
 * micro-management level; analytics is for trade policy").
 */
export default function Analytics() {
  const tx = useTx();
  const state = [
    { icon: Coins, title: tx("Transaction prices", "Цены сделок"), who: tx("FTS, Ministry of Industry and Trade", "ФТС, Минпромторг"),
      line: tx("Market prices for each product and country from real contracts; undervaluation, dumping and the effect of duties on prices.", "Рыночные цены по каждому товару и стране из реальных контрактов; занижение, демпинг и влияние пошлин на цены.") },
    { icon: Route, title: tx("Supply chains", "Цепочки поставок"), who: tx("FTS, Ministry of Economic Development", "ФТС, Минэкономразвития"),
      line: tx("The country of origin, the country of dispatch and the route of every shipment; re-routing through third countries and schemes to avoid duties.", "Страна происхождения, страна отправки и маршрут каждой поставки; переотправка через третьи страны и схемы обхода пошлин.") },
    { icon: Network, title: tx("Links between parties", "Связи участников"), who: tx("FTS, FNS, Rosfinmonitoring", "ФТС, ФНС, Росфинмониторинг"),
      line: tx("Importers, suppliers, carriers and banks across the whole history of deals; one-day firms and repeated schemes.", "Импортеры, поставщики, перевозчики и банки по всей истории сделок; фирмы-однодневки и повторяющиеся схемы.") },
    { icon: CalendarCheck, title: tx("Forecasts", "Прогнозы"), who: tx("Ministry of Finance, Ministry of Transport, Ministry of Industry and Trade", "Минфин, Минтранс, Минпромторг"),
      line: tx("Customs payments on goods on the way, weeks ahead; the load on ports and border crossings; supplies of critical goods.", "Таможенные платежи по товарам в пути на недели вперед; загрузка портов и пунктов пропуска; поставки критически важных товаров.") },
    { icon: Gauge, title: tx("Modelling measures", "Моделирование мер"), who: tx("The Government, the Eurasian Economic Commission", "Правительство, Евразийская экономическая комиссия"),
      line: tx("How a new duty or requirement would change volumes, prices, countries and revenue; once introduced, its effect shows on every shipment.", "Как новая пошлина или требование скажется на объемах, ценах, странах и поступлениях; после введения эффект виден по каждой поставке.") },
    { icon: Landmark, title: tx("Import payments", "Расчеты по импорту"), who: tx("Bank of Russia", "Банк России"),
      line: tx("Currency and payment terms, advances with no confirmed import, the share paid in roubles by product and country.", "Валюта и сроки оплаты, авансы без подтвержденного ввоза, доля расчетов в рублях по товарам и странам.") },
  ];
  const business = [
    { icon: BadgePercent, title: tx("Price above the market", "Цена выше рынка"), line: tx("The supplier's price is above the average import price for the same goods from the same country.", "Цена поставщика выше средней цены импорта таких же товаров из той же страны.") },
    { icon: AlertTriangle, title: tx("Risk of a customs value adjustment", "Риск корректировки стоимости"), line: tx("The price is below import prices for similar goods: customs may request more documents and assess extra payments.", "Цена ниже цен импорта однородных товаров: таможня может запросить дополнительные документы и доначислить платежи.") },
    { icon: Factory, title: tx("Supplier's record", "Надежность поставщика"), line: tx("Refused consignments, document discrepancies and sanctions lists across the supplier's shipments.", "Отказы во ввозе, расхождения в документах и санкционные списки по истории поставщика.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Foreign trade analytics", "Аналитика внешней торговли")}
        sub={tx("The data of every shipment reaches Sila before the goods arrive, complete and verified. The state sees all imports: prices, countries, routes, payments, and what its measures do to them. Artificial intelligence finds patterns and deviations and builds forecasts and scenarios.",
          "Данные каждой поставки поступают в Sila до прибытия товаров, полные и проверенные. Государство видит весь импорт: цены, страны, маршруты, платежи и то, как на них влияют его меры. Искусственный интеллект находит закономерности и отклонения, строит прогнозы и сценарии.")}
        actions={<Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>}
        visual={<TradePolicyExample />} />
      <Section tone="white" title={tx("For the state", "Для государства")}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.map((c) => (
            <Card key={c.title} icon={c.icon} title={c.title}>
              {c.line}
              <span className="mt-2 block text-caption text-faint">{c.who}</span>
            </Card>
          ))}
        </div>
      </Section>
      <Section title={tx("For business", "Для бизнеса")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {business.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("Analytics for your organisation", "Аналитика для вашей организации")}
        sub={tx("We show you what is available to your organisation.", "Покажем, какие данные доступны вашей организации.")} />
    </SitePage>
  );
}
