"use client";
import { PhoneOff, Truck, Users } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Forwarders and shipping agents: what they gain (the owner, 21 December: "value not communicated"): transport documents
 * submitted once and seen by every party, mismatches fixed before the port, title and release without couriers, fewer
 * calls. Every visual is a computer screen of the forwarder's own.
 */
export default function Logistics() {
  const tx = useTx();
  return (
    <SolutionPage scene="home-forwarder"
      title={tx("Move more freight with the same team", "Больше грузов тем же составом")}
      sub={tx("Each document submitted once and checked as it arrives, so clients' shipments clear on time without the calls.", "Каждый документ загружается один раз и проверяется при поступлении, и поставки клиентов оформляются вовремя без звонков.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Shipment data is re-keyed for every client and every border.", "Данные поставки перепечатывают для каждого клиента и каждой границы."),
          tx("Submitted once, seen by every party", "Загружено один раз, видно всем"),
          tx("Each document goes into the client's file, where the importer, the customs broker and the bank see it.", "Каждый документ попадает в досье клиента, где его видят импортёр, таможенный представитель и банк.")],
        [tx("Documents are chased from clients and their suppliers.", "Документы приходится выпрашивать у клиентов и их поставщиков."),
          tx("Status everyone can see", "Статус, который видят все"),
          tx("Clients and their customs brokers follow the file, and Sila reminds whoever owes a document.", "Клиенты и их таможенные представители следят за досье, а Sila напоминает тем, кто должен представить документ.")],
        [tx("A delivery order means a queue at the agent's counter, the paper bill of lading and powers of attorney.", "Деливери-ордер означает очередь у окна агента, бумажный коносамент и доверенности."),
          tx("Delivery orders without the counter", "Деливери-ордер без очереди"),
          tx("The agent issues the delivery order into the file, against the bill of lading surrendered there.", "Агент выпускает деливери-ордер в досье против сданного там коносамента.")],
      ]}
      values={[
        { scene: "shipments-forwarder", title: tx("Every client's shipment and what it needs", "Каждая поставка клиента и что ей нужно"),
          line: tx("By stage and next action, by sea, rail, road and air, on one screen.", "По этапам и следующим действиям, морем, по железной дороге, автомобилем и авиа, на одном экране.") },
        { scene: "ebl", title: tx("The delivery order issued in the file", "Деливери-ордер выпускается в досье"),
          line: tx("The bill of lading is surrendered in the file and the delivery order issued there: no queue and no paper copies.", "Коносамент сдаётся в досье, и деливери-ордер выпускается там же: без очередей и бумажных копий.") },
      ]}
      items={[
        { icon: PhoneOff, title: tx("Fewer calls from clients", "Меньше звонков клиентов"),
          line: tx("Clients and their customs brokers see each shipment's status in the file, so they stop calling to ask.", "Клиенты и их таможенные представители видят статус каждой поставки в досье и перестают звонить с вопросами.") },
        { icon: Users, title: tx("New clients through the file", "Новые клиенты через досье"),
          line: tx("Importers name their forwarder and shipping agent on each shipment, and you join its file.", "Импортёры указывают экспедитора и морского агента для каждой поставки, и вы подключаетесь к её досье.") },
        { icon: Truck, title: tx("Any mode of transport", "Любой вид транспорта"),
          line: tx("Sea, rail, road and air, including customs transit.", "Море, железная дорога, автомобиль и авиа, включая таможенный транзит.") },
      ]}
      end={{ title: tx("Bring your clients' files into Sila", "Перенесите досье клиентов в Sila"),
        sub: tx("Tell us which carriers you represent.", "Расскажите, каких перевозчиков вы представляете.") }} />
  );
}
