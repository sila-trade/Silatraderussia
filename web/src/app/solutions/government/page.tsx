"use client";
import { Database, MonitorCheck, Radar } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";
import { UndervaluationExample } from "@/components/site/examples";

/**
 * Customs: the shipment file before the goods arrive, on customs' own screens, in the terms of customs practice (the
 * customs value, customs payments, the declarant's electronic archive, automatic registration and release; the owner,
 * 18 December: "use the real terms of practice").
 */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="customs"
      title={tx("Customs sees the file before the goods arrive", "Таможня видит досье до прибытия товаров")}
      sub={tx("With the importer's consent, the shipment's documents reach the customs post from the parties to the deal while the goods are on the way.",
        "С согласия импортера документы поставки поступают на таможенный пост от участников сделки, пока товар в пути.")}
      points={[
        tx("Documents from those who issued them, checked and signed", "Документы от их составителей, проверенные и подписанные"),
        tx("Signs of undervaluation, with the possible shortfall in customs payments", "Признаки заниженной стоимости и возможный недобор таможенных платежей"),
        tx("No changes to the customs information systems", "Без доработки информационных систем таможни"),
      ]}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Documents arrive as copies with the declaration.", "Документы поступают копиями вместе с декларацией."),
          tx("Documents arrive from the parties to the deal as they are uploaded, before the declaration is filed.", "Документы поступают от участников сделки по мере их загрузки, до подачи декларации.")],
        [tx("The customs value is checked on the declarant's documents at release, and in depth after release.", "Таможенная стоимость проверяется по документам декларанта при выпуске, а углубленно после выпуска."),
          tx("Signs of undervaluation show before the declaration is filed, with the possible shortfall in customs payments.", "Признаки заниженной стоимости видны до подачи декларации, с расчетом возможного недобора таможенных платежей.")],
        [tx("Automatic release relies on documents from the declarant's electronic archive.", "Автоматический выпуск опирается на документы из электронного архива декларанта."),
          tx("Documents for automatic registration and release come from those who issued them, checked before filing.", "Документы для автоматической регистрации и выпуска получены от их составителей и сверены до подачи.")],
      ]}
      values={[
        { visual: <UndervaluationExample />, title: tx("Undervaluation before release", "Заниженная стоимость до выпуска"),
          line: tx("The invoice price is compared with import prices for similar goods. The deviation shows with the possible shortfall in customs payments, while the goods are on the way.",
            "Цена в инвойсе сравнивается с ценами импорта однородных товаров. Отклонение видно вместе с возможным недобором таможенных платежей, пока товар в пути.") },
        { scene: "pack", title: tx("Risk signs on each file", "Признаки риска по каждому досье"),
          line: tx("The post sees the documents and the results of the checks: an invoice already used in another file, a value below the export declaration, a tariff preference without proof of origin. The possible shortfall in payments shows beside them.",
            "Пост видит документы и результаты проверок: инвойс, уже использованный в другом досье, стоимость ниже указанной в экспортной декларации, тарифную преференцию без подтверждения происхождения. Рядом показан возможный недобор таможенных платежей.") },
        { scene: "package", title: tx("A verified set with the declaration", "Проверенный комплект вместе с декларацией"),
          line: tx("The check report and every document of the file arrive with the declaration as one PDF, signed by the parties to the deal; there is no need to request them again.",
            "Отчет о проверке и все документы досье поступают вместе с декларацией одним PDF, подписанные участниками сделки. Запрашивать их повторно не нужно.") },
        { scene: "brief", title: tx("A brief for the head of the post", "Аналитическая справка для руководителя"),
          line: tx("Files received before arrival, discrepancies found before declarations were filed and the possible shortfall in payments, for each customs post and month.",
            "Досье, поступившие до прибытия, расхождения, выявленные до подачи деклараций, и возможный недобор платежей по каждому таможенному посту за месяц.") },
      ]}
      items={[
        { icon: MonitorCheck, title: tx("Works in the browser", "Работа в браузере"),
          line: tx("No installation and no changes to the customs information systems.", "Без установки и без доработки информационных систем таможни.") },
        { icon: Radar, title: tx("Risk zones across all imports", "Зоны риска по всему импорту"),
          line: tx("Prices, routes and documents that depart from the norm, by goods, country and supplier.", "Отклонения цен, маршрутов и документов по товарам, странам и поставщикам.") },
        { icon: Database, title: tx("Data on the WCO model", "Данные по модели ВТамО"),
          line: tx("Each file downloads on the World Customs Organization's Data Model.", "Каждое досье выгружается по Модели данных Всемирной таможенной организации.") },
      ]}
      end={{ title: tx("Arrange a briefing for your customs office", "Договоритесь о презентации для вашей таможни"), sub: tx("We show files before arrival on examples from your post.", "Покажем досье до прибытия на примерах вашего поста.") }} />
  );
}
