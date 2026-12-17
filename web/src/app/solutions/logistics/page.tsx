"use client";
import { FileCheck2, FileSignature, LayoutList, MessageSquareText, PackageCheck, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: forwarders, shipping agents and carriers. */
export default function Logistics() {
  const tx = useTx();
  return (
    <SolutionPage scene="shipments-forwarder"
      title={tx("Transport documents, submitted once", "Транспортные документы подаются один раз")}
      sub={tx("Submit bills of lading, SMGS rail waybills, road consignment notes and air waybills into each client's file, where the importer, the customs broker and the agent see them.", "Подавайте коносаменты, железнодорожные накладные СМГС, накладные CMR и авиагрузовые накладные в досье каждого клиента: их сразу видят импортер, таможенный представитель и агент.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      items={[
        { icon: LayoutList, title: tx("Every client's files in one list", "Досье всех клиентов в одном списке"), line: tx("By stage and next action, by sea, rail, road and air.", "По этапам и следующему действию: морем, по железной дороге, автомобилем и самолетом.") },
        { icon: FileCheck2, title: tx("Checked against the invoice", "Сверка с инвойсом"), line: tx("Weights, packages and consignee reconciled as you submit.", "Вес, количество мест и грузополучатель сверяются при подаче.") },
        { icon: FileSignature, title: tx("Bills of lading issued in the file", "Коносаменты выдаются в досье поставки"), line: tx("As an eBL, a sea waybill or paper, after the shipper approves the draft.", "Электронный коносамент, морская накладная или бумажный коносамент — после согласования проекта грузоотправителем.") },
        { icon: TrainFront, title: tx("Rail, road and customs transit", "Железная дорога, автомобиль и таможенный транзит"), line: tx("The SMGS waybill, the CMR and the TIR carnet, and the transit declaration for goods going on to a customs post inland.", "Накладная СМГС, CMR и книжка МДП, а также транзитная декларация для товаров, которые следуют до внутренней таможни.") },
        { icon: PackageCheck, title: tx("Delivery order", "Деливери-ордер"), line: tx("The shipping agent issues it in the same file once the goods arrive.", "Морской агент выдает его в том же досье после прибытия товаров.") },
        { icon: MessageSquareText, title: tx("Status in the file", "Статус в досье"), line: tx("Clients and brokers follow the file instead of asking for updates.", "Клиенты и таможенные представители следят за досье, а не запрашивают новости.") },
      ]}
      end={{ title: tx("Bring your clients' files into Sila", "Ведите досье ваших клиентов в Sila"), sub: tx("Tell us which carriers you represent.", "Расскажите, каких перевозчиков вы представляете.") }} />
  );
}
