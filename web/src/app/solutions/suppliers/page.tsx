"use client";
import { FileCheck2, Link2, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Suppliers, carriers and forwarders of any country, on their own screens. Documents go straight into the buyer's file. */
export default function Suppliers() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Documents straight into the buyer's file", "Документы прямо в досье покупателя")}
      sub={tx("Suppliers, carriers and forwarders of any country upload invoices, transport documents and certificates through a link, with no account. Each document is checked as it is sent.",
        "Поставщики, перевозчики и экспедиторы любой страны загружают инвойсы, транспортные документы и сертификаты по ссылке, без учетной записи. Каждый документ проверяется при отправке.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("The same document is emailed to several recipients.", "Один и тот же документ рассылается разным адресатам."),
          tx("The document goes into the file and reaches everyone who needs it.", "Документ загружается в досье и доступен всем, кому он нужен.")],
        [tx("An error is found at customs.", "Ошибку находят на таможне."),
          tx("A discrepancy shows as soon as the document is sent.", "Расхождение видно сразу при отправке.")],
        [tx("The client asks for status by phone.", "Статус груза уточняют по телефону."),
          tx("The client and the broker see the status in the file.", "Клиент и представитель видят статус в досье.")],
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
