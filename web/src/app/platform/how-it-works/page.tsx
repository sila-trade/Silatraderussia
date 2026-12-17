"use client";
import { Anchor, Banknote, Globe, ListChecks, Package, Scale, Search, Send, ShieldCheck, TrainFront } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: how Sila works, drawn as the shipment file's journey: five stages, and at each one who does what (the owner,
 * 17 December: "the workflow, short, clear and visual"). Then what is checked, and what Sila covers. High level only.
 */
export default function HowItWorks() {
  const tx = useTx();
  const stages = [
    { icon: Package, name: tx("Order", "Заказ"), outcome: tx("Requirements known before you buy", "Требования известны до покупки"),
      acts: [
        [tx("Importer", "Импортер"), tx("Opens the file and names the goods", "Открывает досье и указывает товары")],
        [tx("Sila", "Sila"), tx("Sets out documents, permits and payments by commodity code", "Определяет документы, разрешения и платежи по коду ТН ВЭД")],
        [tx("Supplier", "Поставщик"), tx("Accepts the order through a link", "Принимает заказ по ссылке")],
      ] },
    { icon: Send, name: tx("Shipment", "Отгрузка"), outcome: tx("Documents from whoever issued them", "Документы от тех, кто их выдал"),
      acts: [
        [tx("Supplier", "Поставщик"), tx("Invoice, packing list, certificates", "Инвойс, упаковочный лист, сертификаты")],
        [tx("Carrier", "Перевозчик"), tx("Bill of lading, SMGS, CMR or air waybill", "Коносамент, СМГС, CMR или авианакладная")],
        [tx("Bank", "Банк"), tx("Letter of credit or payment documents", "Аккредитив или документы по расчетам")],
      ] },
    { icon: TrainFront, name: tx("On the way", "В пути"), outcome: tx("Errors fixed in advance", "Ошибки исправляются заранее"),
      acts: [
        [tx("Sila", "Sila"), tx("Checks each document and flags discrepancies", "Сверяет документы и сообщает о расхождениях")],
        [tx("Customs", "Таможня"), tx("Sees the file and its risk signals", "Видит досье и сигналы риска")],
        [tx("Controlling body", "Контролирующий орган"), tx("Schedules inspection or sampling", "Назначает досмотр или отбор проб")],
      ] },
    { icon: Anchor, name: tx("Arrival", "Прибытие"), outcome: tx("The declaration is ready", "Декларация готова"),
      acts: [
        [tx("Customs broker", "Таможенный представитель"), tx("Files the declaration from verified data", "Подает декларацию по проверенным данным")],
        [tx("Shipping agent", "Морской агент"), tx("Issues the delivery order", "Выдает деливери-ордер")],
      ] },
    { icon: ShieldCheck, name: tx("Release", "Выпуск"), outcome: tx("The goods are released", "Товары выпущены"),
      acts: [
        [tx("Customs", "Таможня"), tx("Releases the goods", "Выпускает товары")],
        [tx("Importer", "Импортер"), tx("Sees the release in the file and collects the goods", "Видит выпуск в досье и забирает груз")],
      ] },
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
    { icon: Banknote, title: tx("Any payment terms", "Любые условия расчетов"),
      line: tx("Advance, deferred payment, collection and letter of credit.", "Предоплата, отсрочка, инкассо и аккредитив.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("How Sila works", "Как работает Sila")}
        sub={tx("One shipment file for every party to the deal, from the order to release.", "Одно досье поставки для всех участников сделки, от заказа до выпуска товаров.")}
        visual={<ScreenMini scene="file" />} />
      <Section tone="white" title={tx("The file's journey", "Путь досье")}>
        <ol className="relative grid grid-cols-1 lg:grid-cols-5 lg:gap-5">
          <span aria-hidden className="absolute inset-x-[6%] top-6 hidden h-0.5 bg-[linear-gradient(90deg,#9fbbe6,var(--color-sea-600))] lg:block" />
          <span aria-hidden className="absolute bottom-6 start-5 top-3 w-0.5 bg-[linear-gradient(180deg,#9fbbe6,var(--color-sea-600))] lg:hidden" />
          {stages.map((st) => (
            <li key={st.name} className="relative pb-9 ps-16 lg:pb-0 lg:ps-0">
              <span className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border-2 border-sea-600 bg-white text-sea-600 lg:static lg:mb-4 lg:size-12">
                <st.icon className="size-[18px] lg:size-5" strokeWidth={1.75} />
              </span>
              <div className="text-caption font-semibold text-sea-600">{st.name}</div>
              <h3 className="mt-1 text-[15px] font-semibold leading-snug text-fg">{st.outcome}</h3>
              <ul className="mt-3 space-y-2.5 rounded-xl border border-line bg-ice-50/60 p-3.5">
                {st.acts.map(([who, what]) => (
                  <li key={who + what}>
                    <div className="text-caption font-semibold text-fg">{who}</div>
                    <div className="text-caption text-muted">{what}</div>
                  </li>
                ))}
              </ul>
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
