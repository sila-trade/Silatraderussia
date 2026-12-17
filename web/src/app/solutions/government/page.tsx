"use client";
import { BarChart3, Coins, Radar } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** For the state: customs. The consignment before the goods arrive; decisions stay in customs' own systems. */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="customs"
      title={tx("Customs sees the consignment before the goods arrive", "Таможня видит партию до прибытия товаров")}
      sub={tx("With the importer's consent, the consignment's documents arrive from the parties to the deal, checked and signed, while the goods are on the way. Customs decides in its own systems, and they need no changes.",
        "С согласия импортера документы партии поступают от участников сделки, проверенные и подписанные, пока товар в пути. Решения таможня принимает в своих системах, и дорабатывать их не нужно.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Documents arrive as copies with the declaration.", "Документы приходят копиями вместе с декларацией."),
          tx("Documents arrive from the parties to the deal as the goods ship.", "Документы поступают от участников сделки по мере отгрузки.")],
        [tx("Value and origin are checked after release.", "Стоимость и происхождение проверяются после выпуска."),
          tx("Underpaid duties show before release, with the amount at risk.", "Недобор платежей виден до выпуска, вместе с суммой под риском.")],
        [tx("Automatic release rests on the declarant's copies.", "Автоматический выпуск опирается на копии декларанта."),
          tx("Automatic release gets verified data.", "Автоматический выпуск получает проверенные данные.")],
      ]}
      items={[
        { icon: Radar, title: tx("Consignments by risk", "Партии по степени риска"),
          line: tx("A reused invoice, an unsupported preference or a weight discrepancy. Consignments are ranked for each customs post.", "Повторно использованный инвойс, неподтвержденная преференция, расхождение в весе. Партии упорядочены по каждому посту.") },
        { icon: Coins, title: tx("Value and origin", "Стоимость и происхождение"),
          line: tx("The price is set against import prices for the same goods, and a deviation is shown with the payments at risk.", "Цена сравнивается с ценами импорта таких же товаров, а отклонение показывается вместе с суммой платежей под риском.") },
        { icon: BarChart3, title: tx("A monthly brief", "Ежемесячная справка"),
          line: tx("For the head of each customs office: what was found before declarations were filed.", "Для руководителя каждой таможни: что выявлено до подачи деклараций.") },
      ]}
      end={{ title: tx("Arrange a briefing for your customs office", "Договоритесь о презентации для вашей таможни"), sub: tx("We show consignments before arrival on examples from your post.", "Покажем партии до прибытия на примерах вашего поста.") }} />
  );
}
