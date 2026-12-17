"use client";
import { BadgeCheck, FileText, MessageCircle, Search, ShieldCheck, TriangleAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: the controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and others). Each decides in its own system. */
export default function Agencies() {
  const tx = useTx();
  return (
    <SolutionPage scene="agency-food"
      title={tx("See regulated goods before they arrive", "Подконтрольные товары — еще до прибытия")}
      sub={tx("Rosselkhoznadzor, Rospotrebnadzor and the other controlling bodies get every file with goods under their control before arrival, with the certificates already checked. Inspectors plan sampling and inspection early, and each body decides in its own system.",
        "Россельхознадзор, Роспотребнадзор и другие контролирующие органы получают каждое досье с подконтрольными им товарами до прибытия, с уже проверенными сертификатами. Инспекторы заранее планируют отбор проб и досмотр, а каждый орган принимает решение в своей системе.")}
      action={{ href: "/contact/#government", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Regulated goods are first seen at the border.", "О подконтрольном товаре узнают только на границе."),
          tx("You see them while they are still on the way.", "Вы видите их, пока они еще в пути.")],
        [tx("Certificates arrive as scans that cannot be checked.", "Сертификаты приходят сканами, которые невозможно проверить."),
          tx("Each certificate comes from its issuer and can be verified by its number.", "Каждый сертификат поступает от выдавшей его организации и проверяется по номеру.")],
        [tx("Sampling and inspection are planned after arrival.", "Отбор проб и досмотр планируются после прибытия."),
          tx("Inspectors plan sampling and inspection before the goods arrive.", "Инспекторы планируют отбор проб и досмотр до прибытия товаров.")],
      ]}
      items={[
        { icon: FileText, title: tx("Files before the goods arrive", "Досье до прибытия товаров"),
          line: tx("Every file with goods under your control reaches your desk when they ship, by sea, rail, road or air.", "Каждое досье с подконтрольными вам товарами поступает к вам при отгрузке, морем, по железной дороге, автомобилем или самолетом.") },
        { icon: BadgeCheck, title: tx("Certificates already checked", "Сертификаты уже проверены"),
          line: tx("Veterinary and phytosanitary certificates, conformity certificates and declarations are checked against the goods, and any problem is listed on the file.", "Ветеринарные и фитосанитарные сертификаты, сертификаты и декларации о соответствии сверяются с товаром, а каждая проблема указывается в досье.") },
        { icon: Search, title: tx("Look up and verify", "Поиск и проверка"),
          line: tx("Find any file, container, wagon, waybill or certificate by its number, and confirm a document is genuine.", "Найдите любое досье, контейнер, вагон, накладную или сертификат по номеру и убедитесь в подлинности документа.") },
        { icon: TriangleAlert, title: tx("Your measures on every file", "Ваши меры — в каждом досье"),
          line: tx("Measures you set on a product or a supplier, such as sampling every consignment, are recorded with their reference and applied to every new file.", "Меры по товару или поставщику, например отбор проб от каждой партии, записываются с реквизитами вашего решения и применяются к каждому новому досье.") },
        { icon: MessageCircle, title: tx("Questions to the importer", "Вопросы импортеру"),
          line: tx("Ask the importer for a document or an answer from inside the file, and see the reply there.", "Запросите у импортера документ или ответ прямо в досье и получите ответ там же.") },
        { icon: ShieldCheck, title: tx("Your decision stays yours", "Решение остается за вами"),
          line: tx("You decide in your own system. Sila brings you the file and never records a decision on your behalf.", "Вы принимаете решение в своей системе. Sila передает вам досье и никогда не фиксирует решение за вас.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"), sub: tx("We walk your inspectors through a file and its certificates.", "Мы покажем вашим инспекторам досье и его сертификаты.") }} />
  );
}
