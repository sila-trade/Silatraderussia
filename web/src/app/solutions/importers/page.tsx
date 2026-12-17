"use client";
import { ListChecks, MessageSquareOff, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Importers: the shipment's documents collected and checked before the goods arrive, on the importer's own screens. */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="home-importer"
      title={tx("Your documents, checked before the goods arrive", "Документы поставки проверены до прибытия товаров")}
      sub={tx("Sila sets out the documents a shipment needs, collects them from the supplier, the carrier and the bank, and checks each one while the goods are on the way.",
        "Sila определяет нужные документы, собирает их у поставщика, перевозчика и банка и проверяет каждый, пока товар в пути.")}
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
          line: tx("The file shows what needs doing now and who does it, from the order to the declaration. Finished steps fold into one line.",
            "Досье показывает, что нужно сделать сейчас и кто это делает, от заказа до декларации. Завершенные шаги сворачиваются в одну строку.") },
        { scene: "checks", title: tx("Documents from each party, checked", "Документы от каждого участника, с проверкой"),
          line: tx("Sila asks the supplier, the carrier and the agent for their documents, reminds them of deadlines and checks each document as it arrives. You decide who receives each one.",
            "Sila запрашивает документы у поставщика, перевозчика и агента, напоминает о сроках и проверяет каждый документ при поступлении. Вы решаете, кому его передать.") },
        { scene: "bankset", title: tx("A set for the bank in one file", "Комплект для банка одним файлом"),
          line: tx("For a letter of credit or a collection, Sila joins the documents into one PDF with a list of contents.",
            "Для аккредитива или инкассо Sila объединяет документы в один PDF с описью.") },
      ]}
      items={[
        { icon: ListChecks, title: tx("Requirements in advance", "Требования заранее"),
          line: tx("Bans, permits and payments known before shipment.", "Запреты, разрешения и платежи известны до отгрузки.") },
        { icon: MessageSquareOff, title: tx("Fewer requests and assessments", "Меньше запросов и доначислений"),
          line: tx("Customs receives verified documents.", "Таможня получает проверенные документы.") },
        { icon: TrainFront, title: tx("Any route", "Любой маршрут"),
          line: tx("Sea, rail, road and air, including transit.", "Море, железная дорога, автомобиль и авиа, в том числе транзит.") },
      ]}
      end={{ title: tx("Start with your next shipment", "Начните со следующей поставки"), sub: tx("We open your first file with you.", "Откроем первое досье вместе с вами.") }} />
  );
}
