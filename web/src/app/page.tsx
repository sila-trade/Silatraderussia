"use client";
import Link from "next/link";
import { ArrowRight, Package, Send, ShieldCheck, TrainFront } from "lucide-react";
import { FilmCurtain } from "@/components/film-intro";
import { ArrowLink, SitePage, useSiteL, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { btnLg, cx } from "@/components/ui";
import type { SceneId } from "@/lib/scenes";
import { SITE_NAV } from "@/lib/site";
import { learnMoreWords } from "@/lib/sila/site-words";

/**
 * The public home page: the sea film, then the ecosystem in a line (the business plan's narrative, the owner,
 * 17 December), a shipment file followed from the order to its release, each part of the ecosystem with the real screen
 * that shows it, and who works in Sila. The home page names no country: Russia appears on the pages where it is
 * product fact.
 */
export default function Home() {
  const tx = useTx();
  const L = useSiteL();

  /** one shipment file, from the order to its release */
  const stops = [
    { icon: Package, when: tx("Order", "Заказ"),
      title: tx("Requirements known before you buy", "Требования известны до покупки"),
      line: tx("The commodity code shows the prohibitions and restrictions, permits and customs payments.", "По коду ТН ВЭД видны запреты и ограничения, разрешительные документы и таможенные платежи.") },
    { icon: Send, when: tx("Shipment", "Отгрузка"),
      title: tx("Documents from whoever issued them", "Документы от тех, кто их выдал"),
      line: tx("The supplier, the carrier and the bank upload their documents straight into the file, and each is checked as it arrives.", "Поставщик, перевозчик и банк загружают документы прямо в досье, и каждый проверяется при поступлении.") },
    { icon: TrainFront, when: tx("On the way", "В пути"),
      title: tx("Errors fixed before arrival", "Ошибки исправляются до прибытия"),
      line: tx("Discrepancies in the documents are cleared while the goods are on the way, and customs and the controlling bodies see the file before arrival.", "Расхождения в документах устраняются, пока товар в пути, а таможня и контролирующие органы видят досье до прибытия.") },
    { icon: ShieldCheck, when: tx("Release", "Выпуск"),
      title: tx("The declaration is ready on arrival", "Декларация готова к прибытию"),
      line: tx("The customs broker files the goods declaration from verified data.", "Таможенный представитель подает декларацию на товары по проверенным данным.") },
  ];

  /** each part of the ecosystem: a line, the screen that shows it, and its page */
  const parts: { scene: SceneId; href: string; title: string; line: string }[] = [
    { scene: "shipments", href: "/platform/how-it-works/",
      title: tx("Every party to the deal in one ecosystem", "Все участники сделки в одной экосистеме"),
      line: tx("The importer, the supplier, the carrier, the bank and the customs broker work in one shipment file and see what is left for each of them to do.",
        "Импортер, поставщик, перевозчик, банк и таможенный представитель работают в одном досье поставки и видят, что осталось сделать каждому.") },
    { scene: "rail", href: "/solutions/suppliers/",
      title: tx("Any route and mode of transport", "Любой маршрут и вид транспорта"),
      line: tx("By sea, rail, road and air, from any country, including customs transit. For each mode the file asks for its own transport documents.",
        "Морем, по железной дороге, автомобилем и самолетом, из любой страны, в том числе в таможенном транзите. Для каждого вида транспорта досье запрашивает свои транспортные документы.") },
    { scene: "documents", href: "/platform/how-it-works/",
      title: tx("Checked before the goods arrive", "Проверка до прибытия товаров"),
      line: tx("Documents are compared with each other, with the requirements for the goods and with import prices for similar goods. The sender sees a discrepancy at once and corrects it.",
        "Документы сверяются между собой, с требованиями к товару и с ценами импорта однородных товаров. Расхождение сразу видит отправитель и исправляет его.") },
    { scene: "desk", href: "/solutions/brokers/",
      title: tx("Declarations from verified data", "Декларирование по проверенным данным"),
      line: tx("The customs broker prepares the declaration from documents already checked, with no retyping from scans.",
        "Таможенный представитель готовит декларацию по уже проверенным документам, без ручного переноса данных со сканов.") },
    { scene: "customs", href: "/solutions/government/",
      title: tx("Customs and the controlling bodies before arrival", "Таможня и контролирующие органы до прибытия"),
      line: tx("Customs sees the file and its risk signs while the goods are on the way, and the controlling bodies plan their control and sampling in advance.",
        "Таможня видит досье и признаки риска, пока товар в пути, а контролирующие органы заранее планируют контроль и отбор проб.") },
    { scene: "brief", href: "/analytics/",
      title: tx("Analytics and artificial intelligence", "Аналитика и искусственный интеллект"),
      line: tx("Prices, countries, routes and deviations for each deal and across all imports. Artificial intelligence finds signs of violations and shows where the risks are.",
        "Цены, страны, маршруты и отклонения по каждой сделке и по всему импорту. Искусственный интеллект находит признаки нарушений и показывает зоны риска.") },
  ];
  const who = SITE_NAV.find((m) => m.key === "solutions")?.items ?? [];

  return (
    <SitePage overlay>
      <FilmCurtain focus={{ desk: "50% 55%", phone: "50% 50%" }} label={tx("Continue to the site", "Перейти на сайт")}>
      {/* The ecosystem, and one shipment file from the order to its release */}
      <section className="rounded-t-[inherit] bg-[linear-gradient(180deg,var(--color-ice-50),#ffffff)]">
        <div className="mx-auto max-w-[1180px] px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-36">
          <div className="sm:text-center">
            <h1 className="hx-display mx-auto max-w-[52rem] text-fg">{tx("The foreign trade and customs ecosystem", "Экосистема внешней торговли и таможни")}</h1>
            <p className="mx-auto mt-5 max-w-[48rem] text-[15px] leading-relaxed text-fg/75 sm:mt-6 sm:text-[16px]">
              {tx("Every party to a foreign trade deal, from the supplier abroad to customs and the banks, works in one ecosystem on the same verified data. Documents are checked before the goods arrive, and artificial intelligence analyses trade for the state and business.",
                "Все участники внешнеторговой сделки, от иностранного поставщика до таможни и банков, работают в одной экосистеме с одними проверенными данными. Документы проверяются до прибытия товаров, а искусственный интеллект анализирует торговлю для государства и бизнеса.")}
            </p>
            <div className="mt-7 sm:mt-8"><Link href="/contact/" className={btnLg.primary}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link></div>
          </div>
          <ol className="relative mt-12 grid grid-cols-1 sm:mt-16 sm:grid-cols-4 sm:gap-6">
            <span aria-hidden className="absolute inset-x-[5%] top-6 hidden h-0.5 bg-[linear-gradient(90deg,#9fbbe6,var(--color-sea-600))] sm:block" />
            <span aria-hidden className="absolute bottom-10 start-5 top-3 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] sm:hidden" />
            {stops.map((s) => (
              <li key={s.when} className="relative pb-7 ps-16 sm:pb-0 sm:ps-0">
                <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 sm:static sm:mb-4 sm:size-12">
                  <s.icon className="size-[18px] sm:size-5" strokeWidth={1.75} />
                </span>
                <div className="text-caption font-semibold text-sea-600">{s.when}</div>
                <h3 className="mt-1 text-[15px] font-semibold leading-snug text-fg sm:text-[16px]">{s.title}</h3>
                <p className="mt-1.5 text-small text-muted">{s.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Each part of the ecosystem, with the screen that shows it */}
      <div className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1180px] space-y-14 px-5 py-14 sm:space-y-24 sm:px-8 sm:py-24">
          {parts.map((p, i) => (
            <section key={p.scene} className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.35fr] md:gap-14">
              <div className={cx(i % 2 === 1 && "md:order-2")}>
                <h2 className="hx-2 text-fg">{p.title}</h2>
                <p className="mt-3 text-body text-muted">{p.line}</p>
                <ArrowLink href={p.href} className="mt-5" label={((w) => tx(w.en, w.ru))(learnMoreWords(p.title))}>{tx("Learn more", "Подробнее")}</ArrowLink>
              </div>
              <ScreenMini scene={p.scene} className={cx(i % 2 === 1 && "md:order-1")} />
            </section>
          ))}
        </div>
      </div>

      {/* Who works in Sila */}
      <section className="border-t border-line bg-ice-50/60">
        <div className="mx-auto max-w-[1180px] px-5 py-12 text-center sm:px-8 sm:py-16">
          <h2 className="hx-2 text-fg">{tx("Who works in Sila", "Кто работает в Sila")}</h2>
          <ul className="mt-6 flex flex-wrap justify-center gap-2.5">
            {who.map((it) => (
              <li key={it.href}>
                <Link href={it.href} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-small font-medium text-fg transition hover:border-sea-600/40">
                  <it.icon className="size-4 text-sea-600" strokeWidth={1.75} />{L(it.title)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </FilmCurtain>
    </SitePage>
  );
}
