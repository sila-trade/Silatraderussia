"use client";
import { FileText, MessageCircle, TriangleAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** The controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and others), on their own screens. Each decides in its own system. */
export default function Agencies() {
  const tx = useTx();
  return (
    <SolutionPage scene="agency"
      title={tx("Control is planned while the goods are on the way", "Контроль планируется, пока товар в пути")}
      sub={tx("Rosselkhoznadzor, Rospotrebnadzor and the other controlling bodies see consignments of goods under their control before arrival, with their permits and certificates. Inspection and sampling are scheduled in advance, and the decision stays with the body.",
        "Россельхознадзор, Роспотребнадзор и другие контролирующие органы видят партии подконтрольных товаров до прибытия, вместе с разрешительными документами. Досмотр и отбор проб назначаются заранее, а решение остается за органом.")}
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
          line: tx("For each line you see which certificates and tests are required, what has been presented and which measures apply. The supplier's record is beside it, with rejected consignments and their dates, so stricter control rests on evidence.",
            "По каждой позиции видно, какие сертификаты и испытания требуются, что уже представлено и какие меры действуют. Рядом история поставщика с отклоненными партиями и датами, поэтому усиленный контроль назначается обоснованно.") },
        { scene: "agency-file", title: tx("A control plan before arrival", "План контроля до прибытия"),
          line: tx("Sampling, laboratory tests or inspection are scheduled while the goods are on the way, with the ground for each. The importer and the customs broker see the plan and prepare in advance, and you take the decision in your own system and record it with its number.",
            "Отбор проб, лабораторные испытания или досмотр назначаются, пока товар в пути, с указанием основания. Импортер и таможенный представитель видят план и готовятся заранее, а решение вы принимаете в своей системе и фиксируете с номером.") },
      ]}
      items={[
        { icon: FileText, title: tx("Consignments when they ship", "Партии при отгрузке"),
          line: tx("Consignments of goods under your control reach your desk when they ship, and at the latest five days before arrival.", "Партии подконтрольных вам товаров поступают на ваш рабочий стол при отгрузке и не позднее чем за пять дней до прибытия.") },
        { icon: TriangleAlert, title: tx("Your measures on every consignment", "Ваши меры в каждой партии"),
          line: tx("A measure you set on a product or a supplier, such as sampling every consignment, applies to every new consignment.", "Мера по товару или поставщику, например отбор проб от каждой партии, применяется к каждой новой партии.") },
        { icon: MessageCircle, title: tx("Questions to the importer", "Вопросы импортеру"),
          line: tx("Ask for a document or an explanation inside the consignment, and see the answer there.", "Запросите документ или пояснение прямо в партии и получите ответ там же.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"), sub: tx("We show a consignment of regulated goods and its documents.", "Покажем партию подконтрольных товаров и ее документы.") }} />
  );
}
