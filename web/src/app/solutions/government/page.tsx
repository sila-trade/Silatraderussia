"use client";
import { Database, MonitorCheck, Radar } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";
import { UndervaluationExample } from "@/components/site/examples";

/** Customs: the shipment file before the goods arrive, on customs' own screens. */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="customs"
      title={tx("Customs sees the file before the goods arrive", "Таможня видит досье до прибытия товаров")}
      sub={tx("With the importer's consent, the documents reach the post from the parties to the deal, checked and signed, while the goods are on the way. No changes to the customs systems are needed.",
        "С согласия импортера документы поступают на пост от участников сделки, проверенные и подписанные, пока товар в пути. Дорабатывать системы таможни не нужно.")}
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
        { visual: <UndervaluationExample />, title: tx("Underpaid duties before release", "Недобор платежей до выпуска"),
          line: tx("The invoice price is compared with import prices for the same goods. The deviation shows with the payments at risk, while the goods are on the way.",
            "Цена в инвойсе сравнивается с ценами импорта таких же товаров. Отклонение видно вместе с суммой платежей под риском, пока товар в пути.") },
        { scene: "pack", title: tx("Each file with its signals and the amount at risk", "Каждое досье с сигналами и суммой под риском"),
          line: tx("The post sees the documents and what the checks found: a reused invoice, a value below the exporter's own export declaration, an unsupported preference. The possible underpayment is shown beside them.",
            "Пост видит документы и результаты проверок: повторно использованный инвойс, стоимость ниже экспортной декларации, неподтвержденную преференцию. Рядом показан возможный недобор платежей.") },
        { scene: "package", title: tx("A verified set with the declaration", "Проверенный комплект вместе с декларацией"),
          line: tx("The check report and every document of the file arrive with the declaration as one PDF. The documents are signed by the parties to the deal and need not be requested again.",
            "Отчет о проверке и все документы досье поступают вместе с декларацией одним PDF. Документы подписаны участниками сделки, и запрашивать их повторно не нужно.") },
        { scene: "brief", title: tx("A brief for the head of the post", "Аналитическая справка для руководителя"),
          line: tx("Files received before arrival, problems found before filing and the underpayment at stake, for each post and each month.",
            "Досье, поступившие до прибытия, проблемы, выявленные до подачи деклараций, и возможный недобор платежей по каждому посту за каждый месяц.") },
      ]}
      items={[
        { icon: MonitorCheck, title: tx("Works in the browser", "Работа в браузере"),
          line: tx("No installation and no changes to the customs systems.", "Без установки и без доработки систем таможни.") },
        { icon: Radar, title: tx("Risk zones across all imports", "Зоны риска по всему импорту"),
          line: tx("Prices, routes and documents that depart from the norm, by goods, country and supplier.", "Отклонения цен, маршрутов и документов по товарам, странам и поставщикам.") },
        { icon: Database, title: tx("Data on the WCO model", "Данные по модели ВТамО"),
          line: tx("Each file downloads on the World Customs Organization's Data Model.", "Каждое досье выгружается по Модели данных Всемирной таможенной организации.") },
      ]}
      end={{ title: tx("Arrange a briefing for your customs office", "Договоритесь о презентации для вашей таможни"), sub: tx("We show files before arrival on examples from your post.", "Покажем досье до прибытия на примерах вашего поста.") }} />
  );
}
