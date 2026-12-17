"use client";
import { Banknote, Globe, ListChecks, Scale, Search, TrainFront } from "lucide-react";
import { Card, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";
import { cx } from "@/components/ui";
import type { SceneId } from "@/lib/scenes";

/**
 * Platform: how Sila works, one consignment from the order to release (the business plan's "weeks in transit become
 * working time"). High level only: what happens at each stage, what is checked, and what Sila covers (the owner,
 * 17 December).
 */
export default function HowItWorks() {
  const tx = useTx();
  const stages: { scene: SceneId; title: string; line: string }[] = [
    { scene: "documents", title: tx("Before shipment", "До отгрузки"),
      line: tx("The importer opens the consignment and names the goods. By their commodity code Sila sets out the documents, permits and payments they need, and asks each document of whoever issues it: the invoice of the supplier, the transport document of the carrier, the payment documents of the bank.",
        "Импортер открывает партию и указывает товары. По коду ТН ВЭД Sila определяет нужные документы, разрешения и платежи и запрашивает каждый документ у того, кто его выдает: инвойс у поставщика, транспортный документ у перевозчика, документы по расчетам у банка.") },
    { scene: "customs", title: tx("On the way", "В пути"),
      line: tx("Each document is checked as it arrives. The sender sees a discrepancy at once and sends a corrected document. Customs and the controlling bodies see the consignment before it arrives and plan their control in advance.",
        "Каждый документ проверяется при поступлении. Расхождение сразу видит отправитель и присылает исправленный документ. Таможня и контролирующие органы видят партию до прибытия и заранее планируют контроль.") },
    { scene: "desk", title: tx("On arrival", "По прибытии"),
      line: tx("The customs broker files the declaration from verified data. Customs decides on release in its own system, and Sila records the decision with its reference.",
        "Таможенный представитель подает декларацию по проверенным данным. Решение о выпуске принимает таможня в своей системе, а Sila фиксирует его с реквизитами.") },
  ];
  const checks = [
    { icon: ListChecks, title: tx("Documents against each other", "Сверка документов между собой"),
      line: tx("Weights, packages and values, the parties, ports and dates across every document of the consignment, and the terms of a letter of credit.", "Вес, число мест и стоимость, стороны, порты и даты во всех документах партии, условия аккредитива.") },
    { icon: Scale, title: tx("Requirements for the goods", "Требования к товару"),
      line: tx("The commodity code, rates, bans and permits for each line, the country of origin and the right to a tariff preference.", "Код ТН ВЭД, ставки, запреты и разрешительные документы по каждой позиции, страна происхождения и право на тарифную преференцию.") },
    { icon: Search, title: tx("Value and reuse", "Стоимость и повторное использование"),
      line: tx("The price against import prices for the same goods, an invoice or bill of lading already presented for another consignment, and the parties against sanctions lists.", "Цена в сравнении с ценами импорта таких же товаров, инвойс или коносамент, уже предъявленные по другой партии, участники сделки по санкционным спискам.") },
  ];
  const covers = [
    { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
      line: tx("By sea, rail, road and air, including customs transit to an inland customs post.", "Морем, по железной дороге, автомобилем и самолетом, в том числе в таможенном транзите до внутренней таможни.") },
    { icon: Globe, title: tx("Any country", "Любая страна"),
      line: tx("Suppliers, carriers and banks of any country work in Sila through a link, with no account.", "Поставщики, перевозчики и банки любой страны работают в Sila по ссылке, без учетной записи.") },
    { icon: Banknote, title: tx("Any payment terms", "Любые условия расчетов"),
      line: tx("Advance payment, deferred payment, collection and letter of credit. The bank joins when it takes part in the deal.", "Предоплата, отсрочка, инкассо и аккредитив. Банк подключается, когда участвует в сделке.") },
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("How Sila works", "Как работает Sila")}
        sub={tx("Every party to the deal works in one ecosystem on one consignment and the same verified data, from the order to release.", "Все участники сделки работают в одной экосистеме с одной партией и одними проверенными данными, от заказа до выпуска товаров.")}
        visual={<ScreenMini scene="shipments" />} />
      <Section tone="white" title={tx("From the order to release", "От заказа до выпуска")}>
        <div className="space-y-14 sm:space-y-20">
          {stages.map((s, i) => (
            <div key={s.scene} className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_1.35fr] md:gap-14">
              <div className={cx(i % 2 === 1 && "md:order-2")}>
                <h3 className="hx-3 text-fg">{s.title}</h3>
                <p className="mt-3 text-body text-muted">{s.line}</p>
              </div>
              <ScreenMini scene={s.scene} className={cx(i % 2 === 1 && "md:order-1")} />
            </div>
          ))}
        </div>
      </Section>
      <Section title={tx("What Sila checks", "Что проверяет Sila")}
        sub={tx("Each check is a fixed rule based on law and gives the same result for the same documents.", "Каждая проверка опирается на норму права и дает одинаковый результат для одинаковых документов.")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {checks.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <Section tone="white" title={tx("Any route, any terms", "Любой маршрут, любые условия")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {covers.map((c) => <Card key={c.title} icon={c.icon} title={c.title}>{c.line}</Card>)}
        </div>
      </Section>
      <CtaBand title={tx("See it on your consignment", "Посмотрите на примере вашей партии")}
        sub={tx("We open a consignment like yours and take it from the order to release.", "Откроем партию, похожую на вашу, и проведем ее от заказа до выпуска.")} />
    </SitePage>
  );
}
