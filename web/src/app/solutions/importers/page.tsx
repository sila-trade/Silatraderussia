"use client";
import { ListChecks, MessageSquareOff, PackageSearch } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** For business: importers. The consignment's documents collected and checked before the goods arrive. */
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
      items={[
        { icon: ListChecks, title: tx("Requirements in advance", "Требования заранее"),
          line: tx("Bans, permits and payments for each commodity code are known before shipment.", "Запреты, разрешения и платежи по каждому коду ТН ВЭД известны до отгрузки.") },
        { icon: PackageSearch, title: tx("The whole consignment in view", "Вся партия на виду"),
          line: tx("You see where each document is and what is missing, and decide who receives it.", "Вы видите, где каждый документ партии и чего не хватает, и решаете, кому его передать.") },
        { icon: MessageSquareOff, title: tx("Fewer requests and assessments", "Меньше запросов и доначислений"),
          line: tx("Customs receives verified documents, so there are fewer repeated requests and additional assessments.", "Таможня получает проверенные документы, поэтому повторных запросов и доначислений становится меньше.") },
      ]}
      end={{ title: tx("Start with your next consignment", "Начните со следующей партии"), sub: tx("We open your first consignment with you.", "Откроем первую партию вместе с вами.") }} />
  );
}
