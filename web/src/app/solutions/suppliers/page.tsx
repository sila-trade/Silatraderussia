"use client";
import { LayoutList, Link2, TrainFront } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** For business: suppliers, carriers and forwarders of any country. Each document sent once, into the consignment. */
export default function Suppliers() {
  const tx = useTx();
  return (
    <SolutionPage scene="shipments-forwarder"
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
      items={[
        { icon: TrainFront, title: tx("Any mode of transport", "Любой вид транспорта"),
          line: tx("The bill of lading, the SMGS rail waybill, the CMR and the TIR carnet, the air waybill, including customs transit.", "Коносамент, железнодорожная накладная СМГС, CMR и книжка МДП, авианакладная, в том числе в таможенном транзите.") },
        { icon: Link2, title: tx("No account to start", "Без учетной записи"),
          line: tx("The first request opens from a secure link in the email.", "Первый запрос открывается по защищенной ссылке из письма.") },
        { icon: LayoutList, title: tx("Every client in one list", "Все клиенты в одном списке"),
          line: tx("Every client's consignments by stage and next step.", "Партии всех клиентов по этапам и следующему шагу.") },
      ]}
      end={{ title: tx("Prepare your next shipment in Sila", "Подготовьте следующую отгрузку в Sila"), sub: tx("Ask your client to request your documents through Sila.", "Попросите клиента запросить ваши документы через Sila.") }} />
  );
}
