"use client";
import { FileCheck2, Landmark, Link2 } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Banks: credits and collections on the shipment file's verified documents, on the bank's own screens. */
export default function Banks() {
  const tx = useTx();
  return (
    <SolutionPage scene="credit"
      title={tx("Credits and collections on verified documents", "Аккредитивы и инкассо по проверенным документам")}
      sub={tx("The importer sends the bank the shipment's documents as soon as they are signed: from verified senders, set against the credit's terms and protected from unnoticed changes.",
        "Импортер передает банку документы поставки сразу после подписания: от проверенных отправителей, сверенные с условиями аккредитива и защищенные от незаметных изменений.")}
      action={{ href: "/contact/#banks", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents arrive by courier or as scans, days after shipment.", "Документы приходят курьером или сканами через несколько дней после отгрузки."),
          tx("Documents arrive through a secure link as soon as they are signed.", "Документы поступают по защищенной ссылке сразу после подписания.")],
        [tx("The same invoice can be presented more than once.", "Один и тот же инвойс может быть предъявлен несколько раз."),
          tx("An invoice already presented for another shipment shows at once.", "Инвойс, уже предъявленный по другой поставке, виден сразу.")],
        [tx("A payment for imports is hard to match with the goods.", "Оплату за импорт трудно сверить с ввозом."),
          tx("The bank matches the payment with the import for each shipment.", "Банк сверяет оплату с ввозом по каждой поставке.")],
      ]}
      values={[
        { scene: "bankset", title: tx("The documents a credit calls for, in one set", "Документы по аккредитиву одним комплектом"),
          line: tx("The bank receives the set with a list of contents through a secure link and sees which documents have arrived and which are still expected.",
            "Банк получает комплект с описью по защищенной ссылке и видит, какие документы поступили, а какие еще ожидаются.") },
      ]}
      items={[
        { icon: Link2, title: tx("Nothing to install", "Ничего не нужно устанавливать"),
          line: tx("A secure link to one shipment file.", "Защищенная ссылка на одно досье поставки.") },
        { icon: FileCheck2, title: tx("Set against the credit's terms", "Сверка с условиями аккредитива"),
          line: tx("Each document checked before presentation.", "Каждый документ сверяется до представления.") },
        { icon: Landmark, title: tx("Currency control", "Валютный контроль"),
          line: tx("Invoice, transport document and declaration for each shipment.", "Инвойс, транспортный документ и декларация по каждой поставке.") },
      ]}
      end={{ title: tx("Receive your next shipment's documents through Sila", "Получайте документы по следующей поставке через Sila"), sub: tx("We show a shipment file to your trade finance team.", "Покажем досье поставки вашему подразделению торгового финансирования.") }} />
  );
}
