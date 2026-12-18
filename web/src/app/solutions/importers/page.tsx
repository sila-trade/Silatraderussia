"use client";
import { Coins, Factory, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Importers: the documents and permits the import will need, known before the purchase, the duty worked out from the
 * invoice by the commodity code, and the documents collected and checked while the goods are on the way, on the importer's own screens
 * (the owner, 17 December: "show the tariff and the rest; think each page through").
 */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="open"
      title={tx("Requirements known before you buy, errors fixed before arrival", "Требования известны до покупки, ошибки исправлены до прибытия")}
      sub={tx("Sila collects the shipment's documents from the supplier and the carrier and checks each one while the goods are on the way.",
        "Sila собирает документы поставки у поставщика и перевозчика и проверяет каждый, пока товар в пути.")}
      points={[
        tx("The documents and permits your goods need, by the commodity code", "Нужные документы и разрешения по коду ТН ВЭД"),
        tx("The duty worked out before the goods arrive", "Пошлина рассчитана до прибытия товара"),
        tx("The declaration ready on arrival, no idle days at the warehouse", "Декларация готова к прибытию, товар не простаивает на складе"),
      ]}
      action={{ href: "/contact/#importers", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Requirements for the goods come to light after the purchase.", "Требования к товару выясняются после покупки."),
          tx("The documents and permits are known before the order.", "Документы и разрешения известны до заказа.")],
        [tx("Documents arrive by email and messenger.", "Документы приходят по почте и в мессенджерах."),
          tx("Each document is uploaded by whoever issued it.", "Каждый документ загружает тот, кто его выдал.")],
        [tx("Errors come to light at customs, and the goods sit in temporary storage.", "Ошибки выявляются на таможне, и товар простаивает на складе временного хранения."),
          tx("Discrepancies are fixed while the goods are on the way.", "Расхождения исправляются, пока товар в пути.")],
        [tx("The bank, the broker and customs each ask for the documents.", "Банк, представитель и таможня запрашивают документы по отдельности."),
          tx("Everyone works from one verified set.", "Все работают с одним проверенным комплектом.")],
      ]}
      values={[
        { scene: "duty", title: tx("Duty by the commodity code, in advance", "Пошлины по коду ТН ВЭД заранее"),
          line: tx("Sila checks the invoice's codes against the EAEU commodity nomenclature and works out the customs value and the duty before the goods arrive, so you know the payments in advance.",
            "Sila сверяет коды из инвойса с ТН ВЭД ЕАЭС и рассчитывает таможенную стоимость и пошлину до прибытия товаров, поэтому сумма платежей известна заранее.") },
        { scene: "file", title: tx("Every step of the import in order", "Каждый шаг ввоза по порядку"),
          line: tx("The file shows what needs doing now and who does it, from the order to release. Finished steps fold into one line.",
            "Досье показывает, что нужно сделать сейчас и кто это делает, от заказа до выпуска. Завершенные шаги сворачиваются в одну строку.") },
        { scene: "checks", title: tx("Documents from each party, checked on arrival", "Документы от каждого участника, проверенные при поступлении"),
          line: tx("Sila asks the supplier, the carrier and the agent for their documents, reminds them of deadlines and checks each document as it arrives.",
            "Sila запрашивает документы у поставщика, перевозчика и агента, напоминает о сроках и проверяет каждый документ при поступлении.") },
      ]}
      items={[
        { icon: Coins, title: tx("Import prices before you buy", "Цены импорта до покупки"),
          line: tx("What the same goods cost from each country.", "Сколько стоят такие же товары из разных стран.") },
        { icon: Factory, title: tx("The supplier's record", "Надежность поставщика"),
          line: tx("Refused consignments, discrepancies and sanctions lists.", "Отказы во ввозе, расхождения в документах и санкционные списки.") },
        { icon: TrainFront, title: tx("Any route", "Любой маршрут"),
          line: tx("Sea, rail, road and air, including transit.", "Море, железная дорога, автомобиль и авиа, в том числе транзит.") },
      ]}
      end={{ title: tx("Start with your next shipment", "Начните со следующей поставки"), sub: tx("We open your first file with you.", "Откроем первое досье вместе с вами.") }} />
  );
}
