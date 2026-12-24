"use client";
import { BadgeCheck, Share2, ShieldCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Exporters and suppliers: what selling through Sila gives them (the owner, 21 December: "streamlined sales, organized
 * trade environment, results reliability"): each buyer's requirements with the order, documents right before they leave,
 * credit documents that match the credit, buyers who can rely on the shipment. Every visual is a computer screen of the
 * supplier's own.
 */
export default function Exporters() {
  const tx = useTx();
  return (
    <SolutionPage scene="request"
      title={tx("Get paid on time, with no rejected documents", "Оплата вовремя и без отклонённых документов")}
      sub={tx("Each buyer's requirements known from the order, and your documents checked before they leave.", "Требования покупателя известны с заказа, а документы проверены до отправки.")}
      action={{ href: "/contact/#exporters", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Every destination asks for something different, and each buyer's requirements arrive piecemeal.", "Каждая страна назначения требует своего, а требования покупателя приходят по частям."),
          tx("Requirements clear from the first order", "Требования ясны с первого заказа"),
          tx("The request lists every document the destination requires for these goods.", "В запросе перечислены все документы, которые страна назначения требует для этих товаров.")],
        [tx("Documents are rejected at the destination, and the goods are held.", "Документы отклоняют в стране назначения, и товар задерживают."),
          tx("Errors fixed before the goods leave", "Ошибки исправлены до отгрузки"),
          tx("A discrepancy shows as soon as you send the document, and you correct it at once.", "Расхождение видно сразу при отправке документа, и вы исправляете его немедленно.")],
        [tx("Most presentations under a letter of credit are refused the first time, 60 to 70% by the ICC's estimate, and payment waits.", "Большинство комплектов по аккредитиву отклоняют при первом представлении, 60–70% по оценке МТП, и оплата ждёт."),
          tx("Documents that match the credit", "Документы, соответствующие аккредитиву"),
          tx("They are compared with the credit's terms before they are presented.", "Их сверяют с условиями аккредитива до представления.")],
      ]}
      values={[
        { scene: "home-exporter", title: tx("Every order and what it needs from you", "Каждый заказ и что он требует от вас"),
          line: tx("What each buyer has asked for, what you still owe and when each shipment leaves, on one screen.", "Что запросил каждый покупатель, что вы ещё должны и когда отгрузка, на одном экране.") },
        { scene: "bankset", title: tx("Paid on time under a credit", "Оплата по аккредитиву вовремя"),
          line: tx("The documents a credit calls for, matched to its terms and put together for the bank in one PDF.", "Документы по аккредитиву, сверенные с его условиями и собранные для банка в один PDF.") },
      ]}
      items={[
        { icon: ShieldCheck, title: tx("No rejected documents at destination", "Без отклонённых документов в стране назначения"),
          line: tx("Each document is checked against the order and the destination's rules before it leaves.", "Каждый документ сверяется с заказом и правилами страны назначения до отправки.") },
        { icon: BadgeCheck, title: tx("A name buyers and banks trust", "Имя, которому доверяют покупатели и банки"),
          line: tx("Your company is verified when it registers, so buyers and banks know who they deal with.", "Ваша компания проверяется при регистрации, и покупатели и банки знают, с кем имеют дело.") },
        { icon: Share2, title: tx("One upload serves the whole deal", "Одна загрузка для всей сделки"),
          line: tx("Each document goes into the buyer's file once; its customs broker, bank and customs receive it from there.", "Каждый документ один раз попадает в досье покупателя, а его таможенный представитель, банк и таможня получают его оттуда.") },
      ]}
      end={{ title: tx("Prepare your next shipment", "Подготовьте следующую поставку"),
        sub: tx("Ask your buyer to request your documents through Sila.", "Попросите покупателя запросить ваши документы через Sila.") }} />
  );
}
