"use client";
import { BadgeCheck, FileText, TriangleAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** For the state: the controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and others). Each decides in its own system. */
export default function Agencies() {
  const tx = useTx();
  return (
    <SolutionPage scene="agency-food"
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
      items={[
        { icon: FileText, title: tx("Consignments before arrival", "Партии до прибытия"),
          line: tx("Every consignment of goods under your control reaches you when it ships, by any mode of transport.", "Каждая партия подконтрольных вам товаров поступает к вам при отгрузке, любым видом транспорта.") },
        { icon: BadgeCheck, title: tx("Certificates set against the goods", "Сертификаты сверены с товаром"),
          line: tx("Veterinary and phytosanitary certificates and conformity documents are checked against the goods, and every problem shows on the consignment.", "Ветеринарные и фитосанитарные сертификаты и документы о соответствии сверяются с товаром, а каждая проблема видна в партии.") },
        { icon: TriangleAlert, title: tx("Your measures on every consignment", "Ваши меры в каждой партии"),
          line: tx("A measure you set on a product or a supplier, such as sampling every consignment, applies to every new consignment.", "Мера по товару или поставщику, например отбор проб от каждой партии, применяется к каждой новой партии.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"), sub: tx("We show a consignment of regulated goods and its documents.", "Покажем партию подконтрольных товаров и ее документы.") }} />
  );
}
