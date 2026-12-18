"use client";
import { FileCheck2, Landmark, Link2 } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Banks: credits and collections on the shipment file's verified documents, and every import payment matched with the
 * import, on the bank's own screens; a different way of working, not a list of features (the owner, 17 December). The
 * bank examines a credit's documents and presents a collection's (UCP 600, URC 522); Sila brings them checked.
 */
export default function Banks() {
  const tx = useTx();
  return (
    <SolutionPage scene="credit"
      title={tx("Every import payment backed by documents and the import itself", "Каждый платеж за импорт подтвержден документами и ввозом")}
      sub={tx("Documents under a credit or a collection reach the bank from the shipment file, checked against each other.",
        "Документы по аккредитиву и инкассо поступают в банк из досье поставки, сверенные между собой.")}
      points={[
        tx("A complete set as soon as they are issued, with no couriers or scans", "Полный комплект сразу после выдачи, без курьеров и сканов"),
        tx("An invoice presented twice shows at once", "Повторно предъявленный инвойс виден сразу"),
        tx("Each import payment matched with the goods declaration", "Каждая оплата за импорт сверена с декларацией на товары"),
      ]}
      action={{ href: "/contact/#banks", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Documents arrive by courier or as scans, days after shipment.", "Документы приходят курьером или сканами через несколько дней после отгрузки."),
          tx("Documents arrive through a secure link as soon as they are issued.", "Документы поступают по защищенной ссылке сразу после выдачи.")],
        [tx("Documents under a credit come with discrepancies.", "Документы по аккредитиву приходят с расхождениями."),
          tx("The set is checked against the credit's terms before presentation.", "Комплект сверен с условиями аккредитива до представления.")],
        [tx("The same invoice can be presented more than once.", "Один и тот же инвойс может быть предъявлен несколько раз."),
          tx("An invoice already presented for another shipment shows at once.", "Инвойс, уже предъявленный по другой поставке, виден сразу.")],
        [tx("An advance for imports leaves, and the import is never confirmed.", "Аванс за импорт уходит, а ввоз не подтверждается."),
          tx("The bank sees the invoice, the transport document and the declaration for each payment.", "Банк видит инвойс, транспортный документ и декларацию на товары по каждой оплате.")],
      ]}
      values={[
        { scene: "bankset", title: tx("The documents a credit calls for, in one set", "Документы по аккредитиву одним комплектом"),
          line: tx("The bank receives the set with a list of contents through a secure link and sees which documents have arrived and which are still expected.",
            "Банк получает комплект с описью по защищенной ссылке и видит, какие документы поступили, а какие еще ожидаются.") },
      ]}
      items={[
        { icon: Link2, title: tx("Nothing to install", "Без установки"),
          line: tx("Access to the shipment file through a secure link.", "Доступ к досье поставки по защищенной ссылке.") },
        { icon: FileCheck2, title: tx("Documents from those who issued them", "Документы от тех, кто их выдал"),
          line: tx("The supplier and the carrier upload their own.", "Поставщик и перевозчик загружают свои документы сами.") },
        { icon: Landmark, title: tx("Currency control", "Валютный контроль"),
          line: tx("Supporting documents for each shipment: the invoice, the transport document and the goods declaration.", "Подтверждающие документы по каждой поставке: инвойс, транспортный документ и декларация на товары.") },
      ]}
      end={{ title: tx("Receive your next shipment's documents through Sila", "Получайте документы по следующей поставке через Sila"), sub: tx("We show a shipment file to your trade finance team.", "Покажем досье поставки вашему подразделению торгового финансирования.") }} />
  );
}
