"use client";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Coins, Gauge, Landmark, Network, Route } from "lucide-react";
import { CtaBand, IconTile, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { btnLg } from "@/components/ui";

/**
 * Analytics: the state's view of its foreign trade, sold on the macro level (the owner, 21 December: "analytics is to
 * enhance the government's knowledge and assist in structuring foreign trade policy"): the whole of imports, what each
 * measure changes, revenue and supply ahead, for the bodies that set trade, fiscal and supply policy. No analytics for
 * business: Sila offers none (the owner, 21 December). What the state sees is one concise grid, each area with the bodies
 * it serves. Sila shows where the risks are and proposes nothing; no AI is claimed (the owner, 6 December). No chart and
 * no figure until the analytics are built (the owner, 22 December: nothing illustrative, "make it solid").
 */
export default function Analytics() {
  const tx = useTx();
  const state = [
    { icon: Coins, title: tx("Market prices", "Рыночные цены"), who: tx("FTS, Ministry of Industry and Trade", "ФТС, Минпромторг"),
      line: tx("By product and country, from real contracts; dumping and the effect of duties on prices.", "По товарам и странам из реальных контрактов; демпинг и влияние пошлин на цены.") },
    { icon: Route, title: tx("Supply chains", "Цепочки поставок"), who: tx("FTS, Ministry of Economic Development", "ФТС, Минэкономразвития"),
      line: tx("Origin, dispatch and route of every shipment; re-routing through third countries to avoid duty.", "Происхождение, отправка и маршрут каждой поставки; переотправка через третьи страны и обход пошлин.") },
    { icon: Network, title: tx("Links between companies", "Связи между компаниями"), who: tx("FTS, FNS, Rosfinmonitoring", "ФТС, ФНС, Росфинмониторинг"),
      line: tx("Importers, suppliers, carriers and banks across all deals; one-day firms and repeated schemes.", "Импортёры, поставщики, перевозчики и банки по всем сделкам; фирмы-однодневки и повторяющиеся схемы.") },
    { icon: Gauge, title: tx("Measures modelled", "Моделирование мер"), who: tx("The Government, the Eurasian Economic Commission", "Правительство, Евразийская экономическая комиссия"),
      line: tx("What a new duty or requirement would change before it is set, and its effect after.", "Что изменит новая пошлина или требование до введения, и эффект после.") },
    { icon: CalendarCheck, title: tx("Forecasts", "Прогнозы"), who: tx("Ministry of Finance, Ministry of Transport, Ministry of Industry and Trade", "Минфин, Минтранс, Минпромторг"),
      line: tx("Customs payments on goods on the way, the load on ports and border crossings, and the supply of critical goods.", "Таможенные платежи по товарам в пути, загрузка портов и пунктов пропуска и поставки критически важных товаров.") },
    { icon: Landmark, title: tx("Import payments", "Расчёты по импорту"), who: tx("Bank of Russia", "Банк России"),
      line: tx("Currencies and terms by product; advance payments with no confirmed import.", "Валюты и сроки оплаты по товарам; авансы без подтверждённого ввоза.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Foreign trade analytics for policy", "Аналитика внешней торговли для политики")}
        sub={tx("The country's imports as they happen: prices, supply and what each measure would change.", "Импорт страны в реальном времени: цены, снабжение и то, что изменит каждая мера.")}
        actions={<Link href="/contact/#government" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>} />
      {/* What the state sees: one concise grid, each area with the bodies it serves (the owner, 21 December: "comprehensive
          but concise", not a long scroll) */}
      <Section tone="white" title={tx("What the state sees", "Что видит государство")}>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[rgb(11_29_59/0.08)] bg-[rgb(11_29_59/0.08)] shadow-card lg:grid-cols-3">
          {state.map((x) => (
            <div key={x.title} className="bg-white p-4 sm:p-6">
              <IconTile icon={x.icon} size="sm" />
              <h3 className="mt-3 text-[15px] font-semibold leading-snug text-fg sm:mt-4 sm:text-title">{x.title}</h3>
              <p className="mt-1 text-[13.5px] leading-snug text-muted sm:text-small">{x.line}</p>
              <p className="mt-2 text-caption text-faint">{x.who}</p>
            </div>
          ))}
        </div>
      </Section>
      <CtaBand title={tx("See what the data answers for your ministry", "Посмотрите, на что данные ответят вашему ведомству")}
        sub={tx("We walk your team through the analytics, on your own questions.", "Покажем вашей команде аналитику на ваших собственных вопросах.")}
        primary={{ href: "/contact/#government", label: tx("Talk to us", "Связаться с нами") }} />
    </SitePage>
  );
}
