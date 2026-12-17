"use client";
import { FileCheck2, Landmark, Link2 } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Banks: credits and collections on the consignment's verified set, on the bank's own screens. Examination and payment stay with the bank. */
export default function Banks() {
  const tx = useTx();
  return (
    <SolutionPage scene="credit"
      title={tx("Credits and collections on a verified set", "Аккредитивы и инкассо по проверенному комплекту")}
      sub={tx("The importer sends the bank the consignment's documents as soon as they are signed: from verified senders, set against the terms of the credit and protected from unnoticed changes. Examination and payment stay with the bank.",
        "Импортер передает банку документы партии сразу после подписания: от проверенных отправителей, сверенные с условиями аккредитива и защищенные от незаметных изменений. Проверка документов и платеж остаются за банком.")}
      action={{ href: "/contact/#banks", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents arrive by courier or as scans, days after shipment.", "Документы приходят курьером или сканами через несколько дней после отгрузки."),
          tx("Documents arrive through a secure link as soon as they are signed.", "Документы поступают по защищенной ссылке сразу после подписания.")],
        [tx("The same invoice can be presented more than once.", "Один и тот же инвойс может быть предъявлен несколько раз."),
          tx("An invoice already presented for another consignment shows at once.", "Инвойс, уже предъявленный по другой партии, виден сразу.")],
        [tx("A payment for imports is hard to match with the goods.", "Оплату за импорт трудно сверить с ввозом."),
          tx("The bank matches the payment with the import for each consignment.", "Банк сверяет оплату с ввозом по каждой партии.")],
      ]}
      values={[
        { scene: "bankset", title: tx("The documents a credit calls for, in one set", "Документы по аккредитиву одним комплектом"),
          line: tx("The importer gathers the documents the credit calls for into one set with a list of contents. The bank receives it through a secure link as soon as the documents are signed, not by courier days later, and sees which documents have arrived and which are still expected.",
            "Импортер собирает документы, которых требует аккредитив, в один комплект с описью. Банк получает его по защищенной ссылке сразу после подписания документов, а не курьером через несколько дней, и видит, какие документы поступили, а какие еще ожидаются.") },
      ]}
      items={[
        { icon: Link2, title: tx("Nothing to install", "Ничего не нужно устанавливать"),
          line: tx("A secure link to one consignment, open while the credit or collection runs.", "Защищенная ссылка на одну партию, которая действует, пока длится аккредитив или инкассо.") },
        { icon: FileCheck2, title: tx("Set against the credit's terms", "Сверка с условиями аккредитива"),
          line: tx("Each document is set against the terms before presentation, for reference.", "Каждый документ сверяется с условиями до представления, для справки.") },
        { icon: Landmark, title: tx("Currency control", "Валютный контроль"),
          line: tx("The invoice, the transport document and the declaration for each consignment, to match payment with import.", "Инвойс, транспортный документ и декларация по каждой партии для сверки оплаты с ввозом.") },
      ]}
      end={{ title: tx("Receive your next consignment's documents through Sila", "Получайте документы по следующей партии через Sila"), sub: tx("We show a consignment to your trade finance team.", "Покажем партию вашему подразделению торгового финансирования.") }} />
  );
}
