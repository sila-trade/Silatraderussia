"use client";
import { FileCheck2, Link2, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Suppliers, carriers and forwarders of any country, on their own screens: a different way of working, not a list of
 * features (the owner, 17 December). Documents go straight into the buyer's file and are checked as they are sent, so
 * nothing is corrected at the border.
 */
export default function Suppliers() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Shipments without back-and-forth or corrections at the border", "Отгрузка без переписки и исправлений на границе")}
      sub={tx("Suppliers, carriers and forwarders of any country upload their documents straight into the buyer's file, through a link and with no account. An error shows when the document is sent, not at customs, so the goods are not held, the documents under a credit match its terms and the buyer sees the status without calling.",
        "Поставщики, перевозчики и экспедиторы любой страны загружают документы прямо в досье покупателя, по ссылке и без учетной записи. Ошибка видна при отправке, а не на таможне, поэтому груз не задерживается, документы по аккредитиву соответствуют его условиям, а покупатель видит статус без звонков.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents are emailed to every party to the deal.", "Документы рассылаются по почте каждому участнику сделки."),
          tx("The document goes into the file, and everyone who needs it sees it.", "Документ загружается в досье, и его видят все, кому он нужен.")],
        [tx("An error is found at customs, and the goods are held.", "Ошибку находят на таможне, и груз стоит."),
          tx("A discrepancy shows as soon as the document is sent.", "Расхождение видно сразу при отправке.")],
        [tx("The bank returns the documents under a credit with discrepancies.", "Банк возвращает документы по аккредитиву с расхождениями."),
          tx("The documents are checked against the credit's terms before they are presented.", "Документы сверены с условиями аккредитива до представления.")],
        [tx("The buyer asks for status by phone.", "Покупатель уточняет статус по телефону."),
          tx("The buyer and its broker see the status in the file.", "Покупатель и его представитель видят статус в досье.")],
      ]}
      values={[
        { scene: "home-exporter", title: tx("All shipments to your buyers in one place", "Все поставки покупателям на одном экране"),
          line: tx("What is waiting for you, which documents are expected and when each shipment arrives. Orders are accepted or declined in Sila.",
            "Что ждет вас, какие документы ожидаются и когда прибывает каждая поставка. Заказы принимаются или отклоняются в Sila.") },
        { scene: "home-forwarder", title: tx("Carriage and transport documents", "Перевозка и транспортные документы"),
          line: tx("The forwarder books the carriage and uploads the bill of lading, SMGS, CMR or air waybill. The client and the broker see the status without calling.",
            "Экспедитор бронирует перевозку и загружает коносамент, СМГС, CMR или авианакладную. Клиент и представитель видят статус без звонков.") },
      ]}
      items={[
        { icon: Link2, title: tx("No account to start", "Без учетной записи"),
          line: tx("The first request opens from a secure link.", "Первый запрос открывается по защищенной ссылке.") },
        { icon: FileCheck2, title: tx("Checked as you send", "Проверка при отправке"),
          line: tx("A mismatch with the invoice shows at once.", "Расхождение с инвойсом видно сразу.") },
        { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
          line: tx("Sea, rail, road, air, TIR and transit.", "Море, железная дорога, автомобиль, авиа, МДП и транзит.") },
      ]}
      end={{ title: tx("Prepare your next shipment in Sila", "Подготовьте следующую отгрузку в Sila"), sub: tx("Ask your client to request your documents through Sila.", "Попросите клиента запросить ваши документы через Sila.") }} />
  );
}
