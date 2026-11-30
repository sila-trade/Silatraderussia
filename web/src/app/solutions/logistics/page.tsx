"use client";
import { ArrowLeftRight, FileCheck2, FileSignature, LayoutList, MessageSquareText, PackageCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: forwarders, shipping agents and carriers. */
export default function Logistics() {
  const tx = useTx();
  return (
    <SolutionPage scene="shipments-forwarder"
      title={tx("Transport documents, submitted once", "Транспортные документы подаются один раз")}
      sub={tx("Submit bills of lading, air waybills and road consignment notes into each client's file, where the importer, the broker and the agent see them.", "Подавайте коносаменты, авиагрузовые накладные и накладные CMR в досье каждого клиента: их сразу видят импортер, таможенный представитель и агент.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      items={[
        { icon: LayoutList, title: tx("Every client's files in one list", "Досье всех клиентов в одном списке"), line: tx("By stage and next action, by sea, air and land.", "По этапам и следующему действию — для морских, воздушных, автомобильных и железнодорожных перевозок.") },
        { icon: FileCheck2, title: tx("Checked against the invoice", "Сверка с инвойсом"), line: tx("Weights, packages and consignee reconciled as you submit.", "Вес, количество мест и грузополучатель сверяются при подаче.") },
        { icon: FileSignature, title: tx("Bills of lading issued in the file", "Коносаменты выдаются в досье поставки"), line: tx("As an eBL, a sea waybill or paper, after the shipper approves the draft.", "Электронный коносамент, морская накладная или бумажный коносамент — после согласования проекта грузоотправителем.") },
        { icon: ArrowLeftRight, title: tx("eBLs across platforms", "Электронные коносаменты между платформами"), line: tx("Sent and received over the DCSA standard, or issued from your own system.", "Передача и получение по стандарту DCSA или выдача из вашей собственной системы.") },
        { icon: PackageCheck, title: tx("Delivery order", "Деливери-ордер"), line: tx("The shipping agent issues it in the same file once the goods arrive.", "Морской агент выдает его в том же досье после прибытия товаров.") },
        { icon: MessageSquareText, title: tx("Status in the file", "Статус в досье"), line: tx("Clients and brokers follow the file instead of asking for updates.", "Клиенты и таможенные представители следят за досье, а не запрашивают новости.") },
      ]}
      end={{ title: tx("Bring your clients' files into Sila", "Ведите досье ваших клиентов в Sila"), sub: tx("Tell us which carriers you represent.", "Расскажите, каких перевозчиков вы представляете.") }} />
  );
}
