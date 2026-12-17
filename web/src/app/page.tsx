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
 * The public home page: the sea film fills the first screen and the site slides up over it (components/film-intro); then
 * what Sila does in a line, a shipment followed from the order to its arrival, each part of the work with the real
 * screen that shows it, and who works in Sila. The home page names no country: Russia appears on the pages where it is
 * product fact.
 */
export default function Home() {
  const tx = useTx();
  const L = useSiteL();

  /** one shipment, from the order to its arrival */
  const stops = [
    { icon: Package, when: tx("Order", "Заказ"),
      title: tx("Know what you need before you buy", "Требования известны еще до покупки"),
      line: tx("Pick the goods and Sila tells you, by their commodity code, which documents, permits and payments apply.", "Укажите товар, и Sila по коду ТН ВЭД покажет нужные документы, разрешения и таможенные платежи.") },
    { icon: Send, when: tx("Shipping", "Отгрузка"),
      title: tx("Each document comes from whoever issued it", "Каждый документ загружает тот, кто его выдал"),
      line: tx("Your supplier uploads the invoice, the carrier the bill of lading, the SMGS waybill or the CMR, the bank its papers. Sila checks each one as it is uploaded.", "Поставщик загружает инвойс, перевозчик — коносамент, накладную СМГС или CMR, банк — свои документы. Sila проверяет каждый сразу при загрузке.") },
    { icon: TrainFront, when: tx("On the way", "В пути"),
      title: tx("Errors are fixed before the goods arrive", "Ошибки исправляют до прибытия груза"),
      line: tx("If a weight or a value doesn't match, whoever issued the document corrects it. Customs and the controlling bodies can review the file early.", "Если не сходятся вес или стоимость, документ исправляет тот, кто его выдал. Таможня и контролирующие органы могут изучить досье заранее.") },
    { icon: ShieldCheck, when: tx("Arrival", "Прибытие"),
      title: tx("Your customs broker files straight away", "Таможенный представитель сразу подает декларацию"),
      line: tx("The declaration is prepared from data that has already been checked. Customs makes its decision in its own system.", "Декларацию готовят по уже проверенным данным, а решение таможня принимает в своей системе.") },
  ];

  /** each part of the work: a line, the screen that shows it, and its page */
  const parts: { scene: SceneId; href: string; title: string; line: string }[] = [
    { scene: "shipments", href: "/platform/shipment-files/",
      title: tx("All your shipments in one list", "Все ваши поставки в одном списке"),
      line: tx("The importer, supplier, forwarder and customs broker work in one file per shipment, with no documents passed around by email or messenger. Each sees what is left for them to do.",
        "Импортер, поставщик, экспедитор и таможенный представитель работают в одном досье поставки, без пересылки документов по почте и в мессенджерах. Каждый видит, что осталось сделать именно ему.") },
    { scene: "rail", href: "/solutions/logistics/",
      title: tx("By sea, rail, road or air", "Морем, по железной дороге, автомобилем или самолетом"),
      line: tx("Each mode brings its own documents: the bill of lading, the SMGS waybill, the CMR and the TIR carnet, the air waybill. Goods cleared at an inland customs post travel there under customs transit, and the transit declaration is kept in the same file.",
        "Для каждого вида транспорта — свои документы: коносамент, накладная СМГС, CMR и книжка МДП, авианакладная. Если товар оформляется на внутренней таможне, он следует туда в таможенном транзите, а транзитная декларация хранится в том же досье.") },
    { scene: "documents", href: "/platform/checks/",
      title: tx("Documents checked as they come in", "Документы проверяются при поступлении"),
      line: tx("Sila works out which documents a shipment needs and requests each one from whoever issues it. The documents are compared with each other, and a mismatch shows as soon as a document is uploaded.",
        "Sila определяет, какие документы нужны для поставки, и запрашивает каждый у того, кто его выдает. Документы сверяются между собой, и расхождение видно сразу после загрузки.") },
    { scene: "desk", href: "/solutions/brokers/",
      title: tx("Declarations prepared from checked data", "Декларации по проверенным данным"),
      line: tx("The declaration's boxes are filled in from documents the senders have already confirmed, and every client's files are on one desk.",
        "Графы декларации заполняются по документам, которые уже подтвердили отправители, а досье всех клиентов собраны на одном рабочем столе.") },
    { scene: "customs", href: "/solutions/government/",
      title: tx("Customs sees the file before the goods arrive", "Таможня видит досье до прибытия товаров"),
      line: tx("With the importer's consent, customs sees the documents days before arrival, together with the problems Sila has already found. Customs makes its decisions in its own system.",
        "С согласия импортера таможня видит документы за несколько дней до прибытия, вместе с замечаниями, которые уже нашла Sila. Решения таможня принимает в своей системе.") },
    { scene: "agency-food", href: "/solutions/agencies/",
      title: tx("The controlling bodies see it too", "Контролирующие органы тоже видят досье"),
      line: tx("If the goods are under veterinary, phytosanitary or sanitary control, the controlling body gets the file with its certificates before arrival. Sampling and inspection can be planned early, and the body decides in its own system.",
        "Если товар подлежит ветеринарному, фитосанитарному или санитарному контролю, контролирующий орган получает досье с сертификатами до прибытия. Отбор проб и досмотр можно спланировать заранее, а решение орган принимает в своей системе.") },
  ];
  const who = SITE_NAV.find((m) => m.key === "solutions")?.items ?? [];

  return (
    <SitePage overlay>
      <FilmCurtain focus={{ desk: "50% 55%", phone: "50% 50%" }} label={tx("Continue to the site", "Перейти на сайт")}>
      {/* What Sila does, and one shipment from the order to its arrival */}
      <section className="rounded-t-[inherit] bg-[linear-gradient(180deg,var(--color-ice-50),#ffffff)]">
        <div className="mx-auto max-w-[1180px] px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-36">
          <div className="sm:text-center">
            <h1 className="hx-display mx-auto max-w-[52rem] text-fg">{tx("Your shipment's paperwork, ready before the goods arrive", "Документы вашей поставки готовы до прибытия товаров")}</h1>
            <p className="mx-auto mt-5 max-w-[46rem] text-[16px] leading-relaxed text-fg/75 sm:mt-6 sm:text-[17px]">
              {tx("Sila collects a shipment's documents from whoever issues them, checks them against each other and gets them to your customs broker, your bank and customs while the goods are still on the way.",
                "Sila собирает документы поставки у тех, кто их выдает, сверяет между собой и передает таможенному представителю, банку и таможне, пока груз еще в пути.")}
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

      {/* Each part of the work, with the screen that shows it */}
      <div className="border-t border-line bg-white">
        <div className="mx-auto max-w-[1180px] space-y-14 px-5 py-14 sm:space-y-24 sm:px-8 sm:py-24">
          {parts.map((p, i) => (
            <section key={p.scene} className="reveal grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.35fr] md:gap-14">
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
          <h2 className="hx-2 text-fg">{tx("Who uses Sila", "Кто работает в Sila")}</h2>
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
