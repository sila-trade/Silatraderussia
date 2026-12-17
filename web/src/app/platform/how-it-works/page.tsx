"use client";
import { Anchor, Banknote, CircleCheck, FileText, Globe, ListChecks, ScrollText, Scale, Search, Send, ShieldCheck, SlidersHorizontal, TrainFront } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: how Sila works, as the shipment file runs, in the order the trade runs it (the product's own steps,
 * lib/sila/process.ts): the order is set up, the supplier accepts it, permits and payment, the supplier's documents,
 * loading, the declaration before arrival, arrival and release; at each step who acts and what Sila does (the owner, 17
 * December: "chronological, starting from the order's set-up"). Then what is checked, and what Sila covers.
 */
export default function HowItWorks() {
  const tx = useTx();
  const steps = [
    { icon: SlidersHorizontal, name: tx("The order", "Заказ"), who: [tx("Importer", "Импортер"), "Sila"],
      line: tx("The importer opens the file: the supplier, the goods and their commodity codes, the terms of the deal, the transport and the customs broker. Sila at once shows the documents, permits and payments the shipment will need.",
        "Импортер открывает досье: поставщик, товары и коды ТН ВЭД, условия сделки, транспорт и таможенный представитель. Sila сразу показывает, какие документы, разрешения и платежи понадобятся.") },
    { icon: CircleCheck, name: tx("Order acceptance", "Подтверждение заказа"), who: [tx("Supplier", "Поставщик"), tx("Customs broker", "Таможенный представитель")],
      line: tx("The supplier receives the request through a link, accepts the order and issues its proforma invoice. The customs broker accepts the shipment.",
        "Поставщик получает запрос по ссылке, принимает заказ и выставляет проформа-инвойс. Таможенный представитель принимает поставку.") },
    { icon: Banknote, name: tx("Permits and payment", "Разрешения и оплата"), who: [tx("Importer", "Импортер"), tx("Bank", "Банк")],
      line: tx("The importer obtains the import permit where the goods need one. The bank issues the letter of credit, or the importer pays in advance.",
        "Импортер получает разрешение на ввоз, если товар его требует. Банк открывает аккредитив, или импортер платит аванс.") },
    { icon: FileText, name: tx("The supplier's documents", "Документы поставщика"), who: [tx("Supplier", "Поставщик"), "Sila"],
      line: tx("Before the goods ship, the supplier uploads the invoice, the packing list and the certificates. Sila checks each against the order and the other documents, and the sender corrects a discrepancy straight away.",
        "До отгрузки поставщик загружает инвойс, упаковочный лист и сертификаты. Sila сверяет каждый документ с заказом и с другими документами, а расхождение сразу исправляет отправитель.") },
    { icon: Send, name: tx("Loading", "Погрузка"), who: [tx("Carrier", "Перевозчик"), tx("Bank", "Банк")],
      line: tx("The carrier uploads the bill of lading, the SMGS or CMR consignment note or the air waybill. Under a letter of credit or a collection, the documents go to the bank.",
        "Перевозчик загружает коносамент, накладную СМГС или CMR либо авианакладную. По аккредитиву и инкассо комплект документов поступает в банк.") },
    { icon: ScrollText, name: tx("On the way", "В пути"), who: [tx("Customs broker", "Таможенный представитель"), tx("Customs", "Таможня"), tx("Controlling bodies", "Контролирующие органы")],
      line: tx("The customs broker files the declaration from verified data before the goods arrive. Customs and the controlling bodies see the file in advance and plan their control.",
        "Таможенный представитель подает декларацию по проверенным данным до прибытия товаров. Таможня и контролирующие органы видят досье заранее и планируют контроль.") },
    { icon: Anchor, name: tx("Arrival and release", "Прибытие и выпуск"), who: [tx("Customs", "Таможня"), tx("Carrier", "Перевозчик"), tx("Importer", "Импортер")],
      line: tx("The controlling bodies carry out their control at the point of entry, customs releases the goods and the carrier hands them over. The whole history of the shipment stays in the file.",
        "Контролирующие органы проводят контроль в пункте пропуска, таможня выпускает товары, перевозчик выдает груз. Вся история поставки остается в досье.") },
  ];
  const checks = [
    { icon: ListChecks, title: tx("Documents against each other", "Сверка документов"),
      line: tx("Weights, packages, values, parties and dates across the file.", "Вес, места, стоимость, стороны и даты во всех документах досье.") },
    { icon: Scale, title: tx("Requirements for the goods", "Требования к товару"),
      line: tx("Commodity code, rates, bans, permits and origin.", "Код ТН ВЭД, ставки, запреты, разрешения и происхождение.") },
    { icon: Search, title: tx("Value and reuse", "Стоимость и повторное использование"),
      line: tx("Price against import prices, reused invoices, sanctions lists.", "Цена против цен импорта, повторные инвойсы, санкционные списки.") },
  ];
  const covers = [
    { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
      line: tx("Sea, rail, road and air, including customs transit.", "Море, железная дорога, автомобиль и авиа, в том числе транзит.") },
    { icon: Globe, title: tx("Any country", "Любая страна"),
      line: tx("Suppliers, carriers and banks join through a link.", "Поставщики, перевозчики и банки работают по ссылке.") },
    { icon: ShieldCheck, title: tx("Any payment terms", "Любые условия расчетов"),
      line: tx("Advance, deferred payment, collection and letter of credit.", "Предоплата, отсрочка, инкассо и аккредитив.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("How Sila works", "Как работает Sila")}
        sub={tx("One shipment file carries the deal from the order to release. Each party does its part in it, in order.", "Одно досье поставки ведет сделку от заказа до выпуска товаров. Каждый участник делает в нем свою часть, по порядку.")}
        visual={<ScreenMini scene="open" />} />
      <Section tone="white" title={tx("From the order to release", "От заказа до выпуска")}>
        <ol className="relative mx-auto max-w-[920px]">
          <span aria-hidden className="absolute bottom-8 start-5 top-5 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] sm:start-6" />
          {steps.map((st) => (
            <li key={st.name} className="relative grid grid-cols-1 gap-2 pb-8 ps-16 last:pb-0 sm:grid-cols-[230px_1fr] sm:gap-8 sm:ps-20">
              <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 sm:size-12">
                <st.icon className="size-[18px] sm:size-5" strokeWidth={1.75} />
              </span>
              <div className="sm:pt-2.5">
                <h3 className="text-[15px] font-semibold leading-snug text-fg sm:text-[16px]">{st.name}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {st.who.map((w) => <span key={w} className="rounded-full border border-line bg-ice-50 px-2.5 py-0.5 text-caption text-fg/80">{w}</span>)}
                </div>
              </div>
              <p className="text-small text-muted sm:pt-2.5">{st.line}</p>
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
      <CtaBand title={tx("See it on your shipment", "Посмотрите на примере вашей поставки")}
        sub={tx("We take a shipment like yours from the order to release.", "Проведем поставку, похожую на вашу, от заказа до выпуска.")} />
    </SitePage>
  );
}
