"use client";
import Link from "next/link";
import { ArrowRight, ChevronRight, Package, Send, ShieldCheck, Ship } from "lucide-react";
import { ArrowLink, SitePage, useSiteL, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { SeaBand, SeaStage } from "@/components/site/sea";
import { btnLg, cx } from "@/components/ui";
import type { SceneId } from "@/lib/scenes";
import { SITE_NAV } from "@/lib/site";
import { learnMoreWords } from "@/lib/sila/site-words";

/**
 * The public home page, the Sea horizon way (the owner chose it from five redesigns, 21 December): the sea film plays in
 * one light band holding the ecosystem in a line (the narrative set for the Russian site, 17 December); a shipment from
 * the order to its arrival on frosted cards over the band's edge; each part of the ecosystem with its real screen as a
 * window on the sea; and who works in Sila. No splash screen. The home page names no country: Russia and the EAEU
 * appear on the pages where they are product fact. On a phone (the owner, 22 December: the words "bunched on top" over an empty sea
 * looked made by a machine) the film fills the first screen and the words stand low on its dark water, white, like a
 * title over a picture; as the page scrolls, the rest of it rises over the film as one sheet, and the shipment's four
 * steps are cards one under another.
 */
export default function Home() {
  const tx = useTx();
  const L = useSiteL();

  /** one shipment, from the order to its arrival */
  const stops = [
    { icon: Package, when: tx("Order", "Заказ"),
      title: tx("Requirements known before you buy", "Требования известны до покупки"),
      line: tx("The commodity code shows the prohibitions and restrictions, permits and duty.", "По коду ТН ВЭД видны запреты и ограничения, разрешительные документы и пошлины.") },
    { icon: Send, when: tx("Shipping", "Отгрузка"),
      title: tx("Every document in one file", "Все документы в одном досье"),
      line: tx("Each party to the deal adds its documents to the shipment file as they are issued, and each one is checked against the rest as it arrives.", "Каждый участник сделки добавляет свои документы в досье поставки по мере выпуска, и каждый документ сразу сверяется с остальными.") },
    { icon: Ship, when: tx("On the way", "В пути"),
      title: tx("Clearance planned in advance", "Оформление спланировано заранее"),
      line: tx("Discrepancies are corrected on the way. Customs and the controlling bodies see the file before arrival, plan inspection and sampling, and release the goods quickly.", "Расхождения исправляются в пути. Таможня и контролирующие органы видят досье до прибытия, планируют досмотр и отбор проб, и товар выпускается быстро.") },
    { icon: ShieldCheck, when: tx("Arrival", "Прибытие"),
      title: tx("The declaration prepared in advance", "Декларация на товары готова заранее"),
      line: tx("The customs broker gets it prepared from checked data well before arrival, with nothing to check by hand.", "Таможенный представитель получает её подготовленной по проверенным данным задолго до прибытия, без ручных проверок.") },
  ];

  /** each part of the ecosystem: a line, the screen that shows it, and its page */
  // each with the screen that proves it (the owner, 21 December: an error where errors are spoken of, the declaration
  // where declarations are, the signals where signals are); analytics waits for a screen of its own (the owner, 22
  // December: no window for it "until this whole side is developed")
  const parts: { scene?: SceneId; visual?: React.ReactNode; href: string; title: string; line: string }[] = [
    { scene: "release", href: "/platform/how-it-works/",
      title: tx("Every party to the deal in one ecosystem", "Все участники сделки в одной экосистеме"),
      line: tx("One shipment file for the whole deal: each party does its part in it, sees what is left to do, and works on documents already checked.",
        "Одно досье поставки на всю сделку: каждая сторона делает в нём свою часть, видит, что осталось, и работает с уже проверенными документами.") },
    { scene: "dates-checks", href: "/platform/how-it-works/",
      title: tx("Checked before the goods arrive", "Проверка до прибытия товаров"),
      line: tx("Errors are caught and corrected before the goods arrive, not at customs: every document is checked against the others, the requirements for the goods and import prices for similar goods.",
        "Ошибки выявляются и исправляются до прибытия товара, а не на таможне: каждый документ сверяется с остальными, с требованиями к товару и с ценами импорта однородных товаров.") },
    { scene: "declaration", href: "/solutions/brokers/",
      title: tx("Declarations prepared in advance", "Декларации готовы заранее"),
      line: tx("The customs broker gets each declaration prepared from documents already checked, well before the goods arrive: no manual checks and no retyping from scans.",
        "Таможенный представитель получает каждую декларацию подготовленной по уже проверенным документам задолго до прибытия товара: без ручных проверок и без переноса данных со сканов.") },
    { scene: "pack", href: "/solutions/government/",
      title: tx("Customs and the controlling bodies before arrival", "Таможня и контролирующие органы до прибытия"),
      line: tx("Customs and the controlling bodies see the file and its risk signs while the goods are on the way, so they plan inspection and sampling in advance and release the goods smoothly and quickly.",
        "Таможня и контролирующие органы видят досье и признаки риска, пока товар в пути, поэтому заранее планируют досмотр и отбор проб, и оформление проходит быстро и без задержек.") },
  ];
  const who = SITE_NAV.find((m) => m.key === "solutions")?.items ?? [];

  return (
    <SitePage>
      {/* The ecosystem in a line, on the sea film's light band (the Sea horizon direction, the owner, 21 December); on a
          phone the first screen whole, the sea dissolving into the page as it scrolls away (the owner, 22 December) */}
      <SeaBand film className="sea-home">
        <div className="sea-home-in relative mx-auto flex min-h-[100svh] max-w-[1240px] flex-col justify-end px-5 pb-[76px] pt-[120px] sm:min-h-[min(78vh,760px)] sm:justify-start sm:px-8 sm:pb-[148px] sm:pt-28 md:justify-center md:pb-28 md:pt-24 lg:min-h-[max(640px,min(78vh,760px))]">
          <h1 className="hx-display text-fg max-sm:text-white sm:max-w-[14ch]">{tx("The foreign trade and customs ecosystem", "Экосистема внешней торговли и таможни")}</h1>
          <p className="mt-4 max-w-[440px] text-[16.5px] leading-[1.55] text-[#33476a] max-sm:text-white/85 sm:mt-6 sm:text-[19px] sm:leading-relaxed">
            {tx("One verified file for every party to a trade deal, from the order to release.",
              "Одно проверенное досье для всех участников сделки, от заказа до выпуска.")}
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5 sm:mt-9 sm:gap-3">
            <Link href="/contact/" className={cx(btnLg.primary, "max-sm:bg-white max-sm:text-navy-900 max-sm:hover:bg-white")}>{tx("Talk to us", "Связаться с нами")}<ArrowRight className="size-4" /></Link>
            <Link href="/platform/how-it-works/" className="inline-flex h-11 items-center justify-center rounded-[10px] border border-white/90 bg-white/70 px-[18px] text-[15px] font-medium text-fg shadow-[0_8px_20px_-16px_rgb(8_28_56/0.35)] max-sm:border-white/45 max-sm:bg-white/10 max-sm:text-white max-sm:shadow-none sm:h-12 sm:px-5 sm:font-semibold">{tx("How Sila works", "Как работает Sila")}</Link>
          </div>
        </div>
      </SeaBand>

      {/* the rest of the page: on a phone one sheet rising over the film */}
      <div className="home-sheet">

      {/* One shipment, from the order to its arrival: frosted cards over the band's edge; on a phone, under their own
          heading, cards one under another */}
      <h2 className="px-5 pb-4 pt-10 text-[22px] font-semibold leading-tight tracking-[-0.015em] text-fg sm:hidden">{tx("From the order to release", "От заказа до выпуска")}</h2>
      <ol className="sea-steps relative z-10 flex sm:mx-auto sm:-mt-[72px] sm:grid sm:max-w-[1240px] sm:grid-cols-2 sm:gap-4 sm:px-8 lg:grid-cols-4">
        {stops.map((st) => (
          <li key={st.when} className="sea-step rounded-[20px] p-5 sm:rounded-2xl sm:p-6">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-sea-600 sm:gap-2.5 sm:text-[14px]"><st.icon className="size-4 sm:size-5" strokeWidth={1.75} />{st.when}</div>
            <h3 className="mt-3 text-[16px] font-semibold leading-snug text-fg sm:mt-3.5">{st.title}</h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-muted sm:text-small">{st.line}</p>
          </li>
        ))}
      </ol>

      {/* Each part of the ecosystem, its screen a window on the sea */}
      <div className="overflow-x-clip">
        <div className="mx-auto max-w-[1240px] space-y-20 px-5 pb-6 pt-16 sm:space-y-24 sm:px-8 sm:pt-28">
          {parts.map((p, i) => (
            <section key={p.href + p.title} className={cx("grid grid-cols-1 items-center gap-7 lg:gap-14", i % 2 === 1 ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]" : "lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]")}>
              <div className={cx(i % 2 === 1 && "lg:order-2")}>
                <h2 className="hx-2 text-fg">{p.title}</h2>
                <p className="mt-3 text-body text-muted sm:mt-4 lg:mt-5">{p.line}</p>
                <ArrowLink href={p.href} className="mt-5 sm:mt-6" label={((w) => tx(w.en, w.ru))(learnMoreWords(p.title))}>{tx("Learn more", "Подробнее")}</ArrowLink>
              </div>
              <SeaStage side={i % 2 === 1 ? "start" : "end"} className={cx(i % 2 === 1 && "lg:order-1")}>
                {p.visual ?? (p.scene && <ScreenMini scene={p.scene} />)}
              </SeaStage>
            </section>
          ))}
        </div>
      </div>

      {/* Who works in Sila: pills on a wide screen, a list on a phone */}
      <section className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24 sm:text-center">
        <h2 className="hx-2 text-fg">{tx("Who Sila is for", "Для кого Sila")}</h2>
        <ul className="sheet mt-6 divide-y divide-line overflow-hidden rounded-2xl sm:hidden">
          {who.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className="flex min-h-[52px] items-center gap-3 px-4 text-[15px] text-fg">
                <it.icon className="size-[18px] shrink-0 text-sea-600" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">{L(it.title)}</span>
                <ChevronRight className="size-4 shrink-0 text-faint" />
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-8 hidden flex-wrap justify-center gap-2.5 sm:flex">
          {who.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className="sheet inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-small font-medium text-fg transition hover:border-sea-600/40">
                <it.icon className="size-4 text-sea-600" strokeWidth={1.75} />{L(it.title)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      </div>
    </SitePage>
  );
}
