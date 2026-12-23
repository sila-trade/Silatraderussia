"use client";
import { Crosshair, FileLock, MonitorCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Customs: what the post gains, said first: risk targeted before arrival, customs payments protected, compliant goods
 * released sooner. Both ways of misdeclaring value are named (signals.ts: valuation-, overvalue-, antidumping-), nothing
 * suggests Sila proves a document genuine, and every visual is a computer screen of customs' own (customs/pack,
 * broker/package, customs/brief), each cropped to the part that proves its line, in the terms of customs practice (the
 * customs value, customs payments, the declarant's electronic archive, control after release; the owner, 18 December:
 * "use the real terms of practice"). Customs decides; Sila carries what it decides on.
 */
export default function Government() {
  const tx = useTx();
  return (
    <SolutionPage scene="pack"
      title={tx("Know every shipment before it arrives", "Каждая поставка известна до прибытия")}
      sub={tx("Risk signals and the possible duty shortfall on every file, while the goods are on the way.", "Признаки риска и возможный недобор пошлины по каждому досье, пока товар ещё в пути.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("The deal's documents arrive as copies with the declaration.", "Документы сделки поступают копиями вместе с декларацией."),
          tx("Days or weeks of notice", "Дни и недели на подготовку"),
          tx("The documents reach the post from the parties to the deal as they are issued, while the goods are on the way.", "Документы поступают на пост от участников сделки по мере выпуска, пока товар в пути.")],
        [tx("The customs value is checked on the declarant's own documents at release, and in depth only after release.", "Таможенная стоимость проверяется по документам самого декларанта при выпуске, а углублённо только после выпуска."),
          tx("Valuation risk caught before release", "Риск по стоимости выявлен до выпуска"),
          tx("A price far below or above import prices for similar goods, or the exporter's own export declaration, shows before the declaration is filed, with the possible duty shortfall.", "Цена намного ниже или выше цен импорта однородных товаров или экспортной декларации видна до подачи декларации, с возможным недобором пошлины.")],
        [tx("The declarant uploads the documents to its own electronic archive, and an invoice swapped for a lower one is hard to spot.", "Документы в электронный архив декларанта загружает сам декларант, и подмену инвойса другим, с меньшей суммой, трудно заметить."),
          tx("Documents from their senders, reuse flagged", "Документы от отправителей, повторы отмечены"),
          tx("Each document comes into the file from the company that issued it, signed, and one already used on another file shows at once.", "Каждый документ поступает в досье от выпустившей его компании с подписью, а уже использованный в другом досье отмечается сразу.")],
        [tx("The controlling bodies see controlled goods only at the checkpoint, and waiting for inspection and laboratory results holds the goods at the border.", "Контролирующие органы видят подконтрольные товары только в пункте пропуска, и ожидание досмотра и результатов исследований держит товар на границе."),
          tx("Inspection planned, compliant goods released sooner", "Досмотр спланирован, добросовестные товары выпускаются быстрее"),
          tx("Rosselkhoznadzor and Rospotrebnadzor see controlled goods before arrival and plan sampling and inspection; attention goes to the files that need it.", "Россельхознадзор и Роспотребнадзор видят подконтрольные товары до прибытия и планируют отбор проб и досмотр; внимание уходит на досье, которым оно нужно.")],
      ]}
      values={[
        { scene: "pack-reuse", title: tx("Risk signals on every file", "Признаки риска по каждому досье"),
          line: tx("What the checks found, before arrival: here an invoice and packing list already used on another shipment to the same importer, the two files side by side.",
            "Что нашли проверки до прибытия: здесь инвойс и упаковочный лист, уже использованные в другой поставке тому же импортёру, оба досье рядом.") },
        { scene: "pack-duty", title: tx("The possible duty shortfall, before release", "Возможный недобор пошлины до выпуска"),
          line: tx("The customs value set against export prices of the product to Russia and the exporter's own export declaration, with the possible duty shortfall in roubles.",
            "Таможенная стоимость в сравнении с ценами экспорта товара в Россию и экспортной декларацией, с возможным недобором пошлины в рублях.") },
        { scene: "package", title: tx("A verified set with every declaration", "Проверенный комплект с каждой декларацией"),
          line: tx("The check report and every document of the file reach the post with the declaration as one PDF, each document signed by the company that sent it.",
            "Отчёт о проверке и все документы досье поступают на пост вместе с декларацией одним PDF, каждый документ подписан отправившей его компанией.") },
        { scene: "brief", title: tx("A brief for the head of the post", "Аналитическая справка для начальника поста"),
          line: tx("Each month: files received before arrival, problems found before filing and the possible duty shortfall, for every post.",
            "Каждый месяц: досье, поступившие до прибытия, проблемы, найденные до подачи деклараций, и возможный недобор пошлины по каждому посту.") },
      ]}
      items={[
        { icon: MonitorCheck, title: tx("No integration needed", "Без интеграции"),
          line: tx("Officers open files in a browser; the customs information systems stay as they are, and every decision is taken in them.", "Должностные лица открывают досье в браузере; информационные системы таможни остаются как есть, и все решения принимаются в них.") },
        { icon: Crosshair, title: tx("Officers' time where the risk is", "Время должностных лиц там, где риск"),
          line: tx("Files with no signals need no extra look, so attention goes to the ones that do.", "Досье без признаков риска не требуют лишней проверки, и внимание уходит туда, где оно нужно.") },
        { icon: FileLock, title: tx("Evidence for control after release", "Доказательства для контроля после выпуска"),
          line: tx("Every document signed by its sender and kept unchanged, ready when an audit or a dispute needs it.", "Каждый документ подписан отправителем и хранится без изменений, на случай проверки или спора.") },
      ]}
      end={{ title: tx("Arrange a briefing for your post", "Договоритесь о презентации для вашего поста"),
        sub: tx("We walk your officers through files before arrival, on examples from your post.", "Покажем должностным лицам вашего поста досье до прибытия на ваших примерах.") }} />
  );
}
