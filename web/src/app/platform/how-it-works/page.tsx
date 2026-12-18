"use client";
import { Anchor, Banknote, CircleCheck, FileText, Globe, ListChecks, ScrollText, Scale, Search, Send, ShieldCheck, SlidersHorizontal, TrainFront } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import type { SceneId } from "@/lib/scenes";

/**
 * Platform: how Sila works, as the shipment file runs, in the order the trade runs it (the product's own steps,
 * lib/sila/process.ts): the order is set up, the supplier accepts it, permits and payment, the supplier's documents,
 * loading, the declaration before arrival, arrival and release; at each step who acts and what Sila does (the owner, 17
 * December: "chronological, starting from the order's set-up"), and the importer's own screen at the steps that are
 * the importer's to see or do (the owner, 17 December: "more screens, where things stand, what depends on the
 * importer"). Then what is checked, and what Sila covers.
 */
export default function HowItWorks() {
  const tx = useTx();
  const steps = [
    { icon: SlidersHorizontal, name: tx("The order", "Заказ"), who: [tx("Importer", "Импортер"), "Sila"],
      scene: "open" as SceneId, cap: tx("The importer's screen: a new shipment, and what it will need.", "Экран импортера: новая поставка и все, что для нее потребуется."),
      line: tx("The importer opens the file and names the supplier, the goods with their commodity codes, the Incoterms delivery terms, the mode of transport and the customs broker. Sila at once shows the documents, permits and customs payments the shipment needs.",
        "Импортер открывает досье и указывает поставщика, товары с кодами ТН ВЭД, условия поставки по Инкотермс, вид транспорта и таможенного представителя. Sila сразу показывает необходимые документы, разрешения и таможенные платежи.") },
    { icon: CircleCheck, name: tx("Order acceptance", "Подтверждение заказа"), who: [tx("Supplier", "Поставщик"), tx("Customs broker", "Таможенный представитель")],
      line: tx("The supplier receives the request through a link, accepts the order and issues its proforma invoice. The customs broker takes the shipment on.",
        "Поставщик получает запрос по ссылке, принимает заказ и выставляет проформа-инвойс. Таможенный представитель принимает поставку к оформлению.") },
    { icon: Banknote, name: tx("Permits and payment", "Разрешения и оплата"), who: [tx("Importer", "Импортер"), tx("Bank", "Банк")],
      scene: "permits" as SceneId, cap: tx("The importer's screen: the document the commodity code calls for, and the importer's action.", "Экран импортера: документ, который требуется по коду ТН ВЭД, и действие импортера."),
      line: tx("The importer obtains the permits the goods need. The bank issues the letter of credit, or the importer pays in advance.",
        "Импортер получает разрешительные документы, если они нужны для товара. Банк открывает аккредитив, или импортер перечисляет аванс.") },
    { icon: FileText, name: tx("The supplier's documents", "Документы поставщика"), who: [tx("Supplier", "Поставщик"), "Sila"],
      scene: "documents" as SceneId, cap: tx("The importer's screen: which documents are in, which are expected, and from whom.", "Экран импортера: какие документы получены, какие ожидаются и от кого."),
      line: tx("Before the goods ship, the supplier uploads the invoice, the packing list and the certificates. Sila checks each against the order and the file's other documents, and the sender corrects any discrepancy.",
        "До отгрузки поставщик загружает инвойс, упаковочный лист и сертификаты. Sila сверяет каждый документ с заказом и с остальными документами досье, а расхождение исправляет отправитель.") },
    { icon: Send, name: tx("Loading", "Погрузка"), who: [tx("Carrier", "Перевозчик"), tx("Bank", "Банк")],
      scene: "bankset" as SceneId, cap: tx("The importer's screen: the documents a letter of credit calls for, put together for the bank in one PDF.", "Экран импортера: документы по аккредитиву, собранные для банка в один PDF."),
      line: tx("The carrier issues the transport document: the bill of lading, the SMGS or CMR consignment note or the air waybill. Under a letter of credit or a collection, the set of documents goes to the bank.",
        "Перевозчик выдает транспортный документ: коносамент, накладную СМГС или CMR либо авианакладную. При аккредитиве и инкассо комплект документов направляется в банк.") },
    { icon: ScrollText, name: tx("On the way", "В пути"), who: [tx("Customs broker", "Таможенный представитель"), tx("Customs", "Таможня"), tx("Controlling bodies", "Контролирующие органы")],
      scene: "duty" as SceneId, cap: tx("The importer's screen: the customs value and the duty by the commodity code, before arrival.", "Экран импортера: таможенная стоимость и пошлина по коду ТН ВЭД до прибытия."),
      line: tx("The customs broker files the goods declaration from verified data before the goods arrive. Customs and the controlling bodies receive the file in advance and plan their control.",
        "Таможенный представитель подает декларацию на товары по проверенным данным до их прибытия. Таможня и контролирующие органы получают досье заранее и планируют контроль.") },
    { icon: Anchor, name: tx("Arrival and release", "Прибытие и выпуск"), who: [tx("Customs", "Таможня"), tx("Carrier", "Перевозчик"), tx("Importer", "Импортер")],
      scene: "history" as SceneId, cap: tx("The importer's screen: the file's history, every step with its time.", "Экран импортера: история досье, каждый шаг с отметкой времени."),
      line: tx("The controlling bodies carry out their control at the point of entry, customs releases the goods and the carrier hands them to the consignee. The whole history of the shipment stays in the file.",
        "Контролирующие органы проводят контроль в пункте пропуска, таможня выпускает товары, перевозчик выдает груз получателю. Вся история поставки остается в досье.") },
  ];
  const checks = [
    { icon: ListChecks, title: tx("Documents against each other", "Сверка документов"),
      line: tx("Gross and net weight, packages, value, the parties and the dates across the file.", "Вес брутто и нетто, количество мест, стоимость, стороны сделки и даты во всех документах досье.") },
    { icon: Scale, title: tx("Requirements for the goods", "Требования к товару"),
      line: tx("The commodity code, duty rates, prohibitions and restrictions, permits and origin.", "Код ТН ВЭД, ставки пошлин, запреты и ограничения, разрешительные документы и происхождение.") },
    { icon: Search, title: tx("Value and repeated documents", "Стоимость и повторные документы"),
      line: tx("The price compared with import prices for similar goods, documents already used in another file, sanctions lists.", "Сравнение цены с ценами импорта однородных товаров, документы, уже использованные в другом досье, санкционные списки.") },
  ];
  const covers = [
    { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
      line: tx("Sea, rail, road and air transport, including customs transit.", "Морской, железнодорожный, автомобильный и воздушный транспорт, в том числе таможенный транзит.") },
    { icon: Globe, title: tx("Any country", "Любая страна"),
      line: tx("Suppliers, carriers and banks abroad work through a secure link, with no account.", "Иностранные поставщики, перевозчики и банки работают по защищенной ссылке, без учетной записи.") },
    { icon: ShieldCheck, title: tx("Any payment terms", "Любые условия расчетов"),
      line: tx("Advance payment, deferred payment, documentary collection and letter of credit.", "Предоплата, отсрочка платежа, документарное инкассо и аккредитив.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("How Sila works", "Как работает Sila")}
        sub={tx("One shipment file carries the deal from the order to release. Each party does its part of the work in it.", "Одно досье поставки ведет сделку от заказа до выпуска товаров. Каждый участник выполняет в нем свою часть работы.")}
        visual={<ScreenMini scene="file" />} />
      <Section tone="white" title={tx("From the order to release", "От заказа до выпуска")}>
        <ol className="relative mx-auto max-w-[1080px]">
          <span aria-hidden className="absolute bottom-8 start-5 top-5 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] sm:start-6" />
          {steps.map((st) => (
            <li key={st.name} className="relative grid grid-cols-1 gap-2 pb-10 ps-16 last:pb-0 sm:grid-cols-[220px_1fr] sm:gap-8 sm:pb-14 sm:ps-20">
              <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 sm:size-12">
                <st.icon className="size-[18px] sm:size-5" strokeWidth={1.75} />
              </span>
              <div className="sm:pt-2.5">
                <h3 className="text-[15px] font-semibold leading-snug text-fg sm:text-[16px]">{st.name}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {st.who.map((w) => <span key={w} className="rounded-full border border-line bg-ice-50 px-2.5 py-0.5 text-caption text-fg/80">{w}</span>)}
                </div>
              </div>
              <div className="sm:pt-2.5">
                <p className="text-small text-muted">{st.line}</p>
                {"scene" in st && st.scene && (
                  <figure className="mt-5 md:max-w-[680px]">
                    <ScreenMini scene={st.scene} />
                    <figcaption className="mt-2.5 text-center text-caption text-faint md:text-start">{st.cap}</figcaption>
                  </figure>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={tx("What Sila checks", "Что проверяет Sila")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {checks.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <Section tone="white" title={tx("Any route, any terms", "Любой маршрут, любые условия")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {covers.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("See Sila on your shipment", "Покажем Sila на примере вашей поставки")}
        sub={tx("We go through every step with you, from the order to release.", "Пройдем вместе все шаги, от заказа до выпуска.")} />
    </SitePage>
  );
}
