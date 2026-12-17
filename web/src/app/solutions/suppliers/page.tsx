"use client";
import { FileCheck2, Link2, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Suppliers, carriers and forwarders of any country, on their own screens. Each document sent once, into the consignment. */
export default function Suppliers() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Each document sent once", "Каждый документ отправляется один раз")}
      sub={tx("Suppliers, carriers and forwarders of any country upload invoices, transport documents and certificates to the consignment through a link, with no account. Each document is checked as it is sent, and everyone who needs it for the deal uses it.",
        "Поставщики, перевозчики и экспедиторы любой страны загружают инвойсы, транспортные документы и сертификаты в партию по ссылке, без учетной записи. Документ проверяется при отправке, и им пользуются все, кому он нужен по сделке.")}
      action={{ href: "/contact/#logistics", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("The same document is sent to several recipients.", "Один и тот же документ отправляется разным адресатам."),
          tx("The document is uploaded to the consignment once.", "Документ загружается в партию один раз.")],
        [tx("An error is found at customs.", "Ошибку находят на таможне."),
          tx("A discrepancy shows as soon as the document is sent.", "Расхождение видно сразу при отправке.")],
        [tx("The client asks for status by phone.", "Статус груза уточняют по телефону."),
          tx("The client and the broker see the status in the consignment.", "Клиент и представитель видят статус в партии.")],
      ]}
      values={[
        { scene: "home-exporter", title: tx("All shipments to your buyers in one place", "Все поставки покупателям на одном экране"),
          line: tx("What is waiting for you, which documents are expected and when each consignment arrives. The buyer's order is accepted or declined in Sila, and each document is uploaded once.",
            "Что ждет вас, какие документы ожидаются и когда прибывает каждая партия. Заказ покупателя принимается или отклоняется в Sila, а каждый документ загружается один раз.") },
        { scene: "home-forwarder", title: tx("Carriage and transport documents", "Перевозка и транспортные документы"),
          line: tx("The forwarder sees its clients' consignments, books the carriage and uploads the bill of lading, the SMGS waybill, the CMR or the air waybill to the consignment. The client and the customs broker see the status without calling.",
            "Экспедитор видит партии клиентов, бронирует перевозку и загружает в партию коносамент, накладную СМГС, CMR или авианакладную. Клиент и таможенный представитель видят статус без звонков.") },
      ]}
      items={[
        { icon: Link2, title: tx("No account to start", "Без учетной записи"),
          line: tx("The first request opens from a secure link in the email.", "Первый запрос открывается по защищенной ссылке из письма.") },
        { icon: FileCheck2, title: tx("Checked as you send", "Проверка при отправке"),
          line: tx("A document that disagrees with the invoice shows at once, while it can still be corrected.", "Расхождение с инвойсом видно сразу, пока документ еще можно исправить.") },
        { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
          line: tx("Sea, rail, road and air, the TIR carnet and customs transit to an inland customs post.", "Море, железная дорога, автомобиль и авиа, книжка МДП и таможенный транзит до внутренней таможни.") },
      ]}
      end={{ title: tx("Prepare your next shipment in Sila", "Подготовьте следующую отгрузку в Sila"), sub: tx("Ask your client to request your documents through Sila.", "Попросите клиента запросить ваши документы через Sila.") }} />
  );
}
