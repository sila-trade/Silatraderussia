"use client";
import { LayoutList, MessageCircle, ShieldAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * The controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and the others). The page sells what a body gains (the
 * owner, 21 December: "necessary tests shown, streamline workflow, increase efficiency"): every controlled shipment
 * known before it arrives, the control the law sets for each product, inspectors' time where the risk is. Sila never
 * checks a certificate on the body's behalf: the body decides. Every visual is a computer screen of the body's own (its
 * week of arrivals, a file under its own control), cropped to what proves the line. The requirements are the product's
 * own for Rosselkhoznadzor (lib/sila/desk.ts: the permit in force on arrival, the exporting country's certificate issued
 * before shipment, documentary and physical control at the point of entry, enhanced laboratory control after a refused
 * consignment), under Решение Комиссии Таможенного союза № 317 and № 318; no test made up for the example.
 */
export default function Agencies() {
  const tx = useTx();
  return (
    <SolutionPage scene="agency-plan"
      title={tx("Inspection planned before the goods arrive", "Досмотр планируется до прибытия товара")}
      sub={tx("Every controlled shipment reaches you before it arrives, with the control its goods require.", "Каждая подконтрольная поставка приходит к вам до прибытия, с контролем, которого требуют её товары.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Permits and certificates are checked only at the checkpoint.", "Разрешительные документы проверяются только в пункте пропуска."),
          tx("Every controlled shipment known before it arrives", "Каждая подконтрольная поставка известна до прибытия"),
          tx("The file arrives when the goods ship, with the goods, their commodity codes and the documents the law asks for.", "Досье поступает при отгрузке, с товарами, их кодами ТН ВЭД и документами, которых требует закон.")],
        [tx("A missing veterinary or phytosanitary certificate is requested after arrival, and the goods wait.", "Недостающий ветеринарный или фитосанитарный сертификат запрашивают после прибытия, и товар ждёт."),
          tx("Missing documents supplied before arrival", "Недостающие документы поступают до прибытия"),
          tx("The importer sees what is missing while the goods are on the way, and the supplier provides it.", "Импортёр видит, чего не хватает, пока товар в пути, и поставщик это представляет.")],
        [tx("Control and sampling are planned once the goods are at the checkpoint.", "Контроль и отбор проб планируются, когда товар уже в пункте пропуска."),
          tx("Sampling ready when the goods arrive", "Отбор проб готов к прибытию товара"),
          tx("The week's arrivals show the control and laboratory samples each needs, so inspectors and laboratories are scheduled in advance.", "По прибывающим за неделю поставкам видно, какой контроль и пробы нужны каждой, и инспекторы и лаборатории планируются заранее.")],
      ]}
      values={[
        { scene: "agency", title: tx("Control planned by arrival day", "Контроль запланирован ко дню прибытия"),
          line: tx("Each controlled arrival with the control it needs, by arrival day and checkpoint, so inspectors are scheduled ahead.", "Каждая подконтрольная поставка с нужным ей контролем, по дню прибытия и пункту пропуска, и инспекторы планируются заранее.") },
        { scene: "agency-goods", title: tx("The control for each product", "Контроль по каждому товару"),
          line: tx("Each product with its commodity code and quantity, the control it falls under and the supplier's past refusals.", "Каждый товар с кодом ТН ВЭД и количеством, вид контроля и прежние отказы во ввозе поставщику.") },
      ]}
      items={[
        { icon: LayoutList, title: tx("Every checkpoint on one desk", "Все пункты пропуска на одном месте"),
          line: tx("Files for each sea port, airport, rail and road checkpoint, by checkpoint and arrival day.", "Досье по каждому морскому порту, аэропорту, железнодорожному и автомобильному пункту пропуска, по пункту и дню прибытия.") },
        { icon: ShieldAlert, title: tx("Repeat offenders flagged", "Повторные нарушители отмечены"),
          line: tx("A supplier refused entry before is marked for enhanced laboratory control on its next file.", "Поставщик, которому ранее отказано во ввозе, отмечается для усиленного лабораторного контроля в следующем досье.") },
        { icon: MessageCircle, title: tx("Answers without letters or calls", "Ответы без писем и звонков"),
          line: tx("Ask the importer for a document or an explanation in the file; the answer comes back there.", "Запросите у импортёра документ или пояснение в досье, и ответ придёт туда же.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"),
        sub: tx("We walk your inspectors through a file of controlled goods.", "Покажем вашим инспекторам досье подконтрольных товаров.") }} />
  );
}
