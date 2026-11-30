"use client";
import { BarChart3, Braces, FileSearch, MonitorSmartphone, Search, ShieldCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: customs and the approving agencies. Every decision stays in their own systems. */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="customs"
      title={tx("The file, ready before the goods arrive", "Досье готово до прибытия товаров")}
      sub={tx("With the importer's consent, signed and checked documents reach your post and the approving agencies before arrival. Nothing to integrate; every decision stays in your own system.", "С согласия импортера подписанные и проверенные документы поступают на ваш пост и в разрешительные органы до прибытия товаров. Никакой интеграции; каждое решение остается в вашей собственной системе.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Supporting documents arrive as scans attached to the declaration, at the last moment.", "Подтверждающие документы приходят сканами, приложенными к декларации, в последний момент."),
          tx("Signed documents reach the post as they are submitted, often weeks before arrival.", "Подписанные документы поступают на пост по мере подачи, нередко за несколько недель до прибытия.")],
        [tx("A scan can't be verified: a forged or altered invoice looks like any other.", "Скан невозможно проверить: поддельный или измененный инвойс выглядит как любой другой."),
          tx("Every document is signed by its sender, fingerprinted and verifiable by its number or the copy received.", "Каждый документ подписан отправителем, имеет цифровой отпечаток и проверяется по номеру или по полученной копии.")],
        [tx("Problems surface at the port, during inspection.", "Проблемы обнаруживаются в порту, во время досмотра."),
          tx("The checks have already run; each file is ranked by what they found and the duty at stake.", "Проверки уже проведены; досье ранжированы по их результатам и возможному недобору пошлин.")],
        [tx("Undervaluation is hard to prove.", "Занижение таможенной стоимости трудно доказать."),
          tx("Declared values are set against the exports of the same goods to Russia and the exporter's own export declaration.", "Заявленная стоимость сопоставляется с экспортом тех же товаров в Россию и с экспортной декларацией самого экспортера.")],
        [tx("Approving agencies meet regulated goods when they arrive.", "Контролирующие органы видят подконтрольные товары только по их прибытии."),
          tx("Rosselkhoznadzor and Rospotrebnadzor see them before arrival and plan sampling and inspection.", "Россельхознадзор и Роспотребнадзор видят их до прибытия и планируют отбор проб и досмотр.")],
        [tx("Questions go back and forth by phone and paper.", "Вопросы и ответы передаются по телефону и на бумаге."),
          tx("Questions and answers stay on the file's record.", "Вопросы и ответы сохраняются в истории досье.")],
      ]}
      items={[
        { icon: MonitorSmartphone, title: tx("Nothing to integrate", "Никакой интеграции"), line: tx("Officers use Sila in the browser, beside the clearance system.", "Должностные лица таможни работают в Sila через браузер, наряду с системой таможенного оформления.") },
        { icon: Search, title: tx("Look up a shipment", "Поиск поставки"), line: tx("By declaration, bill of lading, container or truck plate.", "По номеру ДТ, коносамента, контейнера или по госномеру автомобиля.") },
        { icon: ShieldCheck, title: tx("Verify any paper", "Проверка любого документа"), line: tx("By its number or the copy received: who sent it, when, and whether it has changed.", "По номеру или по полученной копии: кто отправил, когда и изменялся ли документ.") },
        { icon: FileSearch, title: tx("A filing package with the declaration", "Пакет для подачи вместе с декларацией"), line: tx("The check report and every document in one PDF the officer can verify.", "Отчет о проверке и все документы одним PDF-файлом, подлинность которого должностное лицо таможни может проверить.") },
        { icon: BarChart3, title: tx("Monthly integrity brief", "Ежемесячная аналитическая справка"), line: tx("For the head of each post: problems caught before filing, in aggregate.", "Для начальника каждого поста: проблемы, выявленные до подачи деклараций, в обобщенном виде.") },
        { icon: Braces, title: tx("Data in the WCO structure", "Данные по Модели данных ВТамО"), line: tx("Each file downloads on the WCO Data Model, ready for a clearance system.", "Каждое досье выгружается по Модели данных Всемирной таможенной организации (ВТамО) и готов для системы таможенного оформления.") },
      ]}
      end={{ title: tx("Arrange a briefing for your post", "Договоритесь о презентации для вашего поста"), sub: tx("We walk your officers through a shipment file and its checks.", "Мы покажем должностным лицам вашего поста досье поставки и его проверки.") }} />
  );
}
