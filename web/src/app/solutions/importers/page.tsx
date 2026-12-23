"use client";
import { FileCheck2, KeyRound, Repeat } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Importers: the page answers the importer's pain first (the owner, 21 December: "late clearance, overdue fees for goods
 * staying too long"): goods held in temporary storage, demurrage, storage charges and penalties from documents that are
 * late or wrong. The value is said as outcomes, the means after; every visual is a computer screen of the importer's
 * own. Customs decides on release; Sila has the file ready for it.
 */
export default function Importers() {
  const tx = useTx();
  return (
    <SolutionPage scene="documents"
      title={tx("Ready for clearance the day your goods arrive", "Готово к оформлению в день прибытия")}
      sub={tx("Documents checked and the declaration ready before arrival, so nothing waits in temporary storage.", "Документы проверены, а декларация готова до прибытия, и товар не простаивает на СВХ.")}
      action={{ href: "/contact/", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Customs queries come as a surprise at clearance.", "Запросы таможни при оформлении становятся неожиданностью."),
          tx("No surprises at clearance", "Никаких сюрпризов при оформлении"),
          tx("The documents, permits and duty for each line are known from the commodity code before you order, and every document is checked before arrival.", "Документы, разрешения и пошлина по каждой позиции известны по коду ТН ВЭД до заказа, и каждый документ проверяется до прибытия.")],
        [tx("Documents travel by email and messenger, and errors surface when the goods are declared.", "Документы ходят по почте и в мессенджерах, а ошибки всплывают при декларировании."),
          tx("Errors fixed while the goods are on the way", "Ошибки исправлены, пока товар в пути"),
          tx("Each document is checked as it arrives, and the sender corrects any discrepancy before arrival.", "Каждый документ проверяется при поступлении, и отправитель исправляет расхождения до прибытия.")],
        [tx("Release is unpredictable, and demurrage and storage charges build up while the goods wait.", "Срок выпуска непредсказуем, а демередж и плата за хранение на СВХ растут, пока товар ждёт."),
          tx("Goods released sooner", "Товар выпускается быстрее"),
          tx("The declaration is prepared before arrival, so your customs broker files it as soon as the goods arrive.", "Декларация готова до прибытия, и таможенный представитель подаёт её сразу, как товар прибыл.")],
      ]}
      values={[
        { scene: "docs-due", title: tx("Nothing missing when the goods land", "К прибытию ничего не упущено"),
          line: tx("Every document and approval the shipment needs, with who owes it and by when; Sila reminds whoever is late.", "Все документы и разрешения, нужные поставке, с тем, кто и к какому сроку их представляет; Sila напоминает опаздывающим.") },
        { scene: "dates-fix", title: tx("Errors fixed before they cost you", "Ошибки исправлены до того, как обойдутся вам"),
          line: tx("A discrepancy shows the moment a document comes in, and its sender corrects it while the goods are on the way, not at customs.", "Расхождение видно в момент поступления документа, и отправитель исправляет его, пока товар в пути, а не на таможне.") },
        { scene: "home-importer", title: tx("Every shipment's status, without a phone call", "Статус каждой поставки без звонков"),
          line: tx("What needs you, what is arriving and when, across every supplier and route.", "Что требует вашего участия, что и когда прибывает, по всем поставщикам и маршрутам.") },
      ]}
      items={[
        { icon: Repeat, title: tx("No more relaying documents", "Больше никаких пересылок"),
          line: tx("Every party to the deal works in the same file, so you stop passing documents between them.", "Все участники сделки работают в одном досье, и вам не нужно пересылать документы между ними.") },
        { icon: FileCheck2, title: tx("Your customs broker ready on arrival", "Представитель готов к прибытию"),
          line: tx("Your customs broker gets the declaration's data from checked documents before the goods arrive.", "Ваш таможенный представитель получает данные декларации из проверенных документов до прибытия товара.") },
        { icon: KeyRound, title: tx("Your documents stay yours", "Ваши документы остаются вашими"),
          line: tx("You decide which party gets each document, and every view is logged.", "Вы решаете, кто получает каждый документ, и каждый просмотр фиксируется.") },
      ]}
      end={{ title: tx("Start with your next shipment", "Начните со следующей поставки"),
        sub: tx("We set up your first file with you.", "Мы вместе настроим ваше первое досье.") }} />
  );
}
