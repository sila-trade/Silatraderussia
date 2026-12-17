"use client";
import { ListChecks, MessageSquareOff, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Importers: the consignment's documents collected and checked before the goods arrive, on the importer's own screens. */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="home-importer"
      title={tx("Your documents, checked before the goods arrive", "Документы партии проверены до прибытия товаров")}
      sub={tx("Sila sets out the documents a consignment needs, collects them from the supplier, the carrier and the bank, and checks each one while the goods are on the way. Errors are fixed in advance, and your customs broker prepares the declaration from verified data.",
        "Sila определяет нужные документы, собирает их у поставщика, перевозчика и банка и проверяет каждый, пока товар в пути. Ошибки исправляются заранее, а таможенный представитель готовит декларацию по проверенным данным.")}
      action={{ href: "/contact/#importers", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents arrive by email and messenger.", "Документы приходят по почте и в мессенджерах."),
          tx("Each document is uploaded by whoever issued it.", "Каждый документ загружает тот, кто его выдал.")],
        [tx("Errors come to light at customs.", "Ошибки обнаруживаются на таможне."),
          tx("Discrepancies are fixed before the goods arrive.", "Расхождения исправляются до прибытия товаров.")],
        [tx("The bank, the broker and customs each ask for the same documents.", "Банк, представитель и таможня запрашивают один и тот же комплект по отдельности."),
          tx("One set of documents serves every party.", "Один комплект документов для всех участников.")],
      ]}
      values={[
        { scene: "file", title: tx("Every step of the import in order", "Каждый шаг ввоза по порядку"),
          line: tx("The consignment shows what needs doing now and who does it: accept the order, pay against the proforma, receive the documents, file the declaration. The next step is always in view, and finished stages fold into one line.",
            "Партия показывает, что нужно сделать сейчас и кто это делает: принять заказ, оплатить по проформе, получить документы, подать декларацию. Следующий шаг всегда на виду, а завершенные этапы сворачиваются в одну строку.") },
        { scene: "checks", title: tx("Documents from each party, checked", "Документы от каждого участника, с проверкой"),
          line: tx("Sila asks the supplier, the carrier and the shipping agent for their documents, reminds them of the deadline and checks each document as it arrives. You decide who receives each document, by hand or automatically.",
            "Sila запрашивает документы у поставщика, перевозчика и морского агента, напоминает о сроках и проверяет каждый документ при поступлении. Вы решаете, кому передать каждый документ, вручную или автоматически.") },
        { scene: "bankset", title: tx("A set for the bank in one file", "Комплект для банка одним файлом"),
          line: tx("For a letter of credit or a collection you pick the documents, and Sila joins them into one PDF with a list of contents, ready to present to the bank.",
            "Для аккредитива или инкассо вы выбираете документы, и Sila объединяет их в один PDF с описью, готовый к представлению в банк.") },
      ]}
      items={[
        { icon: ListChecks, title: tx("Requirements in advance", "Требования заранее"),
          line: tx("Bans, permits and payments for each commodity code are known before shipment.", "Запреты, разрешения и платежи по каждому коду ТН ВЭД известны до отгрузки.") },
        { icon: MessageSquareOff, title: tx("Fewer requests and assessments", "Меньше запросов и доначислений"),
          line: tx("Customs receives verified documents, so there are fewer repeated requests and additional assessments.", "Таможня получает проверенные документы, поэтому повторных запросов и доначислений становится меньше.") },
        { icon: TrainFront, title: tx("Any route", "Любой маршрут"),
          line: tx("By sea, rail, road and air, including customs transit to an inland customs post.", "Морем, по железной дороге, автомобилем и самолетом, в том числе в таможенном транзите до внутренней таможни.") },
      ]}
      end={{ title: tx("Start with your next consignment", "Начните со следующей партии"), sub: tx("We open your first consignment with you.", "Откроем первую партию вместе с вами.") }} />
  );
}
