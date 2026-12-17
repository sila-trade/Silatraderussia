"use client";
import { FileText, MessageCircle, TriangleAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** The controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and others), on their own screens. */
export default function Agencies() {
  const tx = useTx();
  return (
    <SolutionPage scene="agency"
      title={tx("Control is planned while the goods are on the way", "Контроль планируется, пока товар в пути")}
      sub={tx("Rosselkhoznadzor, Rospotrebnadzor and the other controlling bodies see the files of goods under their control before arrival, with the permits and certificates.",
        "Россельхознадзор, Роспотребнадзор и другие контролирующие органы видят досье подконтрольных товаров до прибытия, вместе с разрешительными документами.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Permits are checked once the goods have arrived.", "Разрешительные документы проверяются по прибытии товара."),
          tx("Permits are visible while the goods are on the way.", "Разрешительные документы видны, пока товар в пути.")],
        [tx("A missing certificate is requested from abroad after arrival.", "Недостающий сертификат запрашивают из-за рубежа после прибытия."),
          tx("The supplier sends a missing certificate before arrival.", "Недостающий сертификат поставщик присылает до прибытия.")],
        [tx("Inspection is planned when the goods are already at the border.", "Досмотр планируется, когда товар уже на границе."),
          tx("Inspection and sampling are scheduled in advance.", "Досмотр и отбор проб назначаются заранее.")],
      ]}
      values={[
        { scene: "agency-food", title: tx("Requirements for each product", "Требования по каждому товару"),
          line: tx("Which certificates and tests each line needs, what has been presented and which measures apply, with the supplier's record of rejected shipments beside it.",
            "Какие сертификаты и испытания нужны по каждой позиции, что уже представлено и какие меры действуют. Рядом история поставщика с отклоненными поставками.") },
        { scene: "agency-file", title: tx("A control plan before arrival", "План контроля до прибытия"),
          line: tx("Sampling, laboratory tests or inspection are scheduled while the goods are on the way, with the ground for each. The importer and the broker see the plan and prepare in advance.",
            "Отбор проб, лабораторные испытания или досмотр назначаются, пока товар в пути, с указанием основания. Импортер и таможенный представитель видят план и готовятся заранее.") },
      ]}
      items={[
        { icon: FileText, title: tx("Files when the goods ship", "Досье при отгрузке"),
          line: tx("At the latest five days before arrival.", "Не позднее чем за пять дней до прибытия.") },
        { icon: TriangleAlert, title: tx("Your measures on every file", "Ваши меры в каждом досье"),
          line: tx("A measure on a product or supplier applies to every new file.", "Мера по товару или поставщику применяется к каждому новому досье.") },
        { icon: MessageCircle, title: tx("Questions to the importer", "Вопросы импортеру"),
          line: tx("Ask for a document inside the file and see the answer there.", "Запросите документ прямо в досье и получите ответ там же.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"), sub: tx("We show a file of regulated goods and its documents.", "Покажем досье подконтрольных товаров и его документы.") }} />
  );
}
