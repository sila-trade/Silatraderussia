"use client";
import Link from "next/link";
import { ArrowRight, Check, Package, ShieldCheck, TrainFront } from "lucide-react";
import { FilmCurtain } from "@/components/film-intro";
import { ArrowLink, CtaBand, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { btnLg, cx } from "@/components/ui";
import type { SceneId } from "@/lib/scenes";
import { learnMoreWords } from "@/lib/sila/site-words";

/**
 * The public home page, as the business plan tells it and in the order of the group's other sites (the owner,
 * 17 December): the sea film, then what Sila is, why it exists, what it does, what it gives the state and business, how
 * it works, what it is built on, and the way to start. High level only: the detail lives on each page. The home page
 * names no country: Russia appears on the pages where it is product fact.
 */
export default function Home() {
  const tx = useTx();

  /** what Sila does: a line each, the screen that shows it, and its page */
  const parts: { scene: SceneId; href: string; title: string; line: string }[] = [
    { scene: "shipments", href: "/platform/how-it-works/",
      title: tx("Every party in one environment", "Все участники сделки в одной среде"),
      line: tx("The supplier, the carrier, the bank, the importer and the customs broker work on one consignment. Each sends its documents once, and everyone who needs them for the deal uses them.",
        "Поставщик, перевозчик, банк, импортер и таможенный представитель работают с одной партией. Каждый отправляет свои документы один раз, и ими пользуются все, кому они нужны по сделке.") },
    { scene: "documents", href: "/platform/how-it-works/",
      title: tx("Checked before arrival", "Проверка до прибытия товаров"),
      line: tx("Documents are compared with each other, with the requirements for the goods and with import prices for the same goods while the cargo is on the way. The sender sees a discrepancy at once and sends a corrected document.",
        "Документы сверяются между собой, с требованиями к товару и с ценами импорта таких же товаров, пока груз в пути. Расхождение сразу видит отправитель и присылает исправленный документ.") },
    { scene: "desk", href: "/solutions/brokers/",
      title: tx("Declarations from verified data", "Декларирование по проверенным данным"),
      line: tx("The customs broker prepares the declaration from documents that have already been checked, with no retyping from scans. Customs decides on release in its own system.",
        "Таможенный представитель готовит декларацию по уже проверенным документам, без ручного переноса данных со сканов. Решение о выпуске принимает таможня в своей системе.") },
    { scene: "customs", href: "/analytics/",
      title: tx("Analytics and artificial intelligence", "Аналитика и искусственный интеллект"),
      line: tx("Prices, countries, routes and deviations for each deal and across all imports. Artificial intelligence finds signs of violations, proposes risk signals and answers questions with a reference to the source.",
        "Цены, страны, маршруты и отклонения по каждой сделке и по всему импорту. Искусственный интеллект находит признаки нарушений, предлагает сигналы риска и отвечает на вопросы со ссылкой на источник.") },
  ];

  /** what it gives: the state, and business */
  const gives = [
    { title: tx("For the state", "Государству"), href: "/solutions/government/",
      lead: tx("More customs revenue, control before the goods arrive and data for decisions, at no cost to the budget.", "Больше платежей в бюджет, контроль до прибытия товаров и данные для решений без расходов бюджета."),
      points: [
        tx("Underpaid duties found before release, with the amount at risk", "Недобор платежей выявляется до выпуска, вместе с суммой под риском"),
        tx("Customs and the controlling bodies see the consignment while it is on the way", "Таможня и контролирующие органы видят партию, пока товар в пути"),
        tx("Automatic release gets verified data", "Автоматический выпуск получает проверенные данные"),
        tx("Analytics for trade policy and planning", "Аналитика для торговой политики и планирования"),
      ] },
    { title: tx("For business", "Бизнесу"), href: "/solutions/importers/",
      lead: tx("Faster release, lower costs and documents that customs and banks rely on.", "Быстрый выпуск, меньше затрат и документы, которым доверяют таможня и банки."),
      points: [
        tx("Errors fixed before the goods arrive", "Ошибки исправляются до прибытия товаров"),
        tx("Fewer document requests and additional assessments after release", "Меньше запросов документов и доначислений после выпуска"),
        tx("One set of documents for customs and the bank", "Один комплект документов для таможни и банка"),
        tx("Weeks in transit become working time", "Недели в пути становятся рабочим временем"),
      ] },
  ];

  /** how it works: the consignment's three stages */
  const stages = [
    { icon: Package, title: tx("Before shipment", "До отгрузки"),
      line: tx("The requirements for each commodity code are known when the consignment is opened. The supplier, the carrier and the bank upload their documents to it.", "Требования по каждому коду ТН ВЭД известны при открытии партии. Поставщик, перевозчик и банк загружают в нее свои документы.") },
    { icon: TrainFront, title: tx("On the way", "В пути"),
      line: tx("Each document is checked as it arrives. Customs and the controlling bodies see the consignment, and the bank works from the same set of documents.", "Каждый документ проверяется при поступлении. Таможня и контролирующие органы видят партию, а банк работает с тем же комплектом документов.") },
    { icon: ShieldCheck, title: tx("On arrival", "По прибытии"),
      line: tx("The declaration is ready, prepared from verified data. Customs decides on release in its own system.", "Декларация готова по проверенным данным. Решение о выпуске принимает таможня в своей системе.") },
  ];

  /** what Sila is built on */
  const rules = [
    { title: tx("Decisions stay with the state and the banks", "Решения за государством и банками"),
      line: tx("Sila carries the request and records the decision of the body or the bank with its reference. Sila itself permits and refuses nothing.", "Sila передает запрос и фиксирует решение органа или банка с его реквизитами. Сама Sila ничего не разрешает и не запрещает.") },
    { title: tx("Rules based on law", "Правила по нормам права"),
      line: tx("Every check rests on a legal provision and gives the same result for the same documents.", "Каждая проверка опирается на норму права и дает одинаковый результат для одинаковых документов.") },
    { title: tx("Data where the law requires", "Данные там, где требует закон"),
      line: tx("Data is stored where the law requires it, and only the parties to a consignment can open it.", "Данные хранятся там, где этого требует закон, а открыть партию могут только ее участники.") },
    { title: tx("Records you can rely on", "Записи, которым можно доверять"),
      line: tx("Every document and action is signed and kept in the consignment's history. No record can be changed unnoticed.", "Каждый документ и каждое действие подписаны и сохраняются в истории партии. Изменить запись незаметно нельзя.") },
  ];

  return (
    <SitePage overlay>
      <FilmCurtain focus={{ desk: "50% 55%", phone: "50% 50%" }} label={tx("Continue to the site", "Перейти на сайт")}>
      {/* What Sila is */}
      <section className="rounded-t-[inherit] bg-[linear-gradient(180deg,var(--color-ice-50),#ffffff)]">
        <div className="mx-auto max-w-[1180px] px-5 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-36 sm:text-center">
          <h1 className="hx-display mx-auto max-w-[54rem] text-fg">{tx("Foreign trade and customs on one platform", "Внешняя торговля и таможня на одной платформе")}</h1>
          <p className="mx-auto mt-5 max-w-[48rem] text-[16px] leading-relaxed text-fg/75 sm:mt-6 sm:text-[18px]">
            {tx("Every party to a foreign trade deal, from the supplier abroad to customs and the banks, works in one environment on the same verified data. Each consignment's documents are checked before the goods arrive, and artificial intelligence analyses imports to help the state and business make decisions.",
              "Все участники внешнеторговой сделки, от иностранного поставщика до таможни и банков, работают в одной среде с одними проверенными данными. Документы каждой партии проверяются до прибытия товаров, а искусственный интеллект анализирует импорт и помогает государству и бизнесу принимать решения.")}
          </p>
          <div className="mt-8 grid gap-3 sm:flex sm:justify-center">
            <Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>
            <Link href="/platform/how-it-works/" className={btnLg.secondary}>{tx("How Sila works", "Как работает Sila")}</Link>
          </div>
        </div>
      </section>

      {/* Why Sila exists */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-[1180px] gap-6 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <h2 className="hx-2 text-fg">{tx("Why Sila", "Зачем нужна Sila")}</h2>
          <div className="space-y-5 text-[16px] leading-relaxed text-fg/80 sm:text-[17px]">
            <p>{tx("Import documents still travel as copies by email and messenger. Every party to the deal holds its own copy, and nobody compares them with each other or with their source. Customs sees the documents only at declaration, value and origin are often checked after release, and business loses time and money on delays and repeated requests.",
              "Документы к импорту по-прежнему ходят копиями по почте и в мессенджерах. У каждого участника сделки своя копия, и сверить их между собой и с источником некому. Таможня видит документы только при декларировании, стоимость и происхождение часто проверяются уже после выпуска, а бизнес теряет время и деньги на простоях и повторных запросах.")}</p>
            <p>{tx("Sila creates one digital environment for foreign trade. Each document comes from the party to the deal that answers for it, and is checked while the goods are still on the way.",
              "Sila создает единую цифровую среду внешней торговли. Каждый документ поступает от участника сделки, который за него отвечает, и проверяется, пока груз еще в пути.")}</p>
          </div>
        </div>
      </section>

      {/* What Sila does */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 sm:py-24">
          <div className="max-w-3xl">
            <h2 className="hx-2 text-fg">{tx("What Sila does", "Что делает Sila")}</h2>
            <p className="mt-4 text-body text-muted">{tx("A platform for the parties to a deal, and artificial intelligence to analyse trade.", "Платформа для участников сделки и искусственный интеллект для анализа торговли.")}</p>
          </div>
          <div className="mt-12 space-y-14 sm:mt-16 sm:space-y-24">
            {parts.map((p, i) => (
              <section key={p.scene} className="reveal grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.35fr] md:gap-14">
                <div className={cx(i % 2 === 1 && "md:order-2")}>
                  <h3 className="hx-3 text-fg">{p.title}</h3>
                  <p className="mt-3 text-body text-muted">{p.line}</p>
                  <ArrowLink href={p.href} className="mt-5" label={((w) => tx(w.en, w.ru))(learnMoreWords(p.title))}>{tx("Learn more", "Подробнее")}</ArrowLink>
                </div>
                <ScreenMini scene={p.scene} className={cx(i % 2 === 1 && "md:order-1")} />
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* What it gives the state and business */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 sm:py-24">
          <h2 className="hx-2 text-fg">{tx("What it gives", "Что это дает")}</h2>
          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {gives.map((g) => (
              <div key={g.title} className="flex flex-col rounded-2xl border border-line bg-[linear-gradient(180deg,#f4f8fd,#ffffff)] p-6 sm:p-8">
                <h3 className="hx-3 text-fg">{g.title}</h3>
                <p className="mt-3 text-body text-muted">{g.lead}</p>
                <ul className="mt-6 space-y-3">
                  {g.points.map((pt) => (
                    <li key={pt} className="flex gap-3 text-small text-fg">
                      <Check className="mt-0.5 size-4 shrink-0 text-sea-600" strokeWidth={2} />{pt}
                    </li>
                  ))}
                </ul>
                <ArrowLink href={g.href} className="mt-7" label={((w) => tx(w.en, w.ru))(learnMoreWords(g.title))}>{tx("Learn more", "Подробнее")}</ArrowLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 sm:py-24">
          <h2 className="hx-2 text-fg">{tx("How it works", "Как это работает")}</h2>
          <ol className="relative mt-10 grid grid-cols-1 sm:mt-14 sm:grid-cols-3 sm:gap-8">
            <span aria-hidden className="absolute inset-x-[8%] top-6 hidden h-0.5 bg-[linear-gradient(90deg,#9fbbe6,var(--color-sea-600))] sm:block" />
            <span aria-hidden className="absolute bottom-10 start-5 top-3 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] sm:hidden" />
            {stages.map((s) => (
              <li key={s.title} className="relative pb-8 ps-16 sm:pb-0 sm:ps-0">
                <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 sm:static sm:mb-5 sm:size-12">
                  <s.icon className="size-[18px] sm:size-5" strokeWidth={1.75} />
                </span>
                <h3 className="text-[17px] font-semibold text-fg">{s.title}</h3>
                <p className="mt-2 text-small text-muted">{s.line}</p>
              </li>
            ))}
          </ol>
          <ArrowLink href="/platform/how-it-works/" className="mt-10">{tx("How Sila works in detail", "Подробнее о том, как работает Sila")}</ArrowLink>
        </div>
      </section>

      {/* What Sila is built on */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 sm:py-24">
          <h2 className="hx-2 text-fg">{tx("What Sila is built on", "На чем строится Sila")}</h2>
          <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2">
            {rules.map((r) => (
              <div key={r.title} className="border-t-2 border-sea-600 pt-5">
                <h3 className="text-[17px] font-semibold text-fg">{r.title}</h3>
                <p className="mt-2 text-body text-muted">{r.line}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title={tx("Tell us about your shipments", "Расскажите о ваших поставках")}
        sub={tx("We show you Sila on a consignment like yours.", "Покажем работу Sila на партии, похожей на вашу.")}
        links={[
          { href: "/solutions/government/", label: tx("For customs", "Таможне") },
          { href: "/solutions/importers/", label: tx("For importers", "Импортерам") },
          { href: "/solutions/brokers/", label: tx("For customs brokers", "Таможенным представителям") },
          { href: "/solutions/banks/", label: tx("For banks", "Банкам") },
        ]} />
      </FilmCurtain>
    </SitePage>
  );
}
