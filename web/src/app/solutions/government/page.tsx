"use client";
import { Database, Eye, MonitorCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Customs: the consignment before the goods arrive, on customs' own screens. Decisions stay in customs' own systems. */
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
      values={[
        { scene: "pack", title: tx("Each consignment with its signals and the amount at risk", "Каждая партия с сигналами и суммой под риском"),
          line: tx("The post sees the consignment's documents, its key facts and what the checks found: an invoice already used on another consignment, a value below the exporter's own export declaration, an unsupported preference. The possible underpayment is shown beside them, so the officer knows at once where to look. The transaction value remains the basis, and a signal only points to the consignment.",
            "На посту видны документы партии, ключевые сведения и результаты проверок: инвойс, уже использованный в другой партии, стоимость ниже экспортной декларации самого экспортера, неподтвержденная преференция. Рядом показан возможный недобор платежей, поэтому инспектор сразу видит, на что обратить внимание. Основой стоимости остается цена сделки, а сигнал лишь указывает на партию.") },
        { scene: "package", title: tx("A verified set with the declaration", "Проверенный комплект вместе с декларацией"),
          line: tx("The customs broker attaches the check report and every document of the consignment to the declaration as one file. The documents come from the parties to the deal and are signed by them, so they need not be requested again, and automatic release works from reliable data.",
            "Таможенный представитель прикладывает к декларации отчет о проверке и все документы партии одним файлом. Документы получены от участников сделки и подписаны ими, поэтому их не нужно запрашивать повторно, а автоматический выпуск опирается на надежные данные.") },
        { scene: "brief", title: tx("An analytical brief for the head of the post", "Аналитическая справка для руководителя"),
          line: tx("How many consignments arrived before the goods, what the checks found before declarations were filed and what underpayment it could have meant. The brief is kept for each post and each month.",
            "Сколько партий поступило до прибытия товаров, что выявили проверки до подачи деклараций и какой недобор платежей это могло означать. Справка формируется по каждому посту и за каждый месяц.") },
      ]}
      items={[
        { icon: MonitorCheck, title: tx("No changes to the customs systems", "Без доработки систем таможни"),
          line: tx("Officers work in Sila in the browser, and decisions are taken in the customs systems as today.", "Должностные лица работают в Sila через браузер, а решения принимаются в системах таможни, как и сейчас.") },
        { icon: Eye, title: tx("Only the post's own consignments", "Только партии своего поста"),
          line: tx("A post sees the consignments sent to it with the importer's consent, and every opening is logged.", "Пост видит партии, направленные ему с согласия импортера, а каждое открытие фиксируется.") },
        { icon: Database, title: tx("Data on the WCO model", "Данные по модели ВТамО"),
          line: tx("Each consignment downloads on the World Customs Organization's Data Model, for reference.", "Каждая партия выгружается по Модели данных Всемирной таможенной организации для справки.") },
      ]}
      end={{ title: tx("Arrange a briefing for your customs office", "Договоритесь о презентации для вашей таможни"), sub: tx("We show consignments before arrival on examples from your post.", "Покажем партии до прибытия на примерах вашего поста.") }} />
  );
}
