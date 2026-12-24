"use client";
import { BadgeCheck, Link2, Timer } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Banks: trade finance on documents the bank can rely on, said as the bank's gain: the full set on the day it is issued,
 * fewer discrepancies at examination, duplicate financing caught, title it can see. Sila's comparison with a credit's
 * terms is for reference: the bank examines a credit's documents, and under a collection they are only presented
 * (UCP 600, URC 522). Every visual is a computer screen of the bank's own link.
 */
export default function Banks() {
  const tx = useTx();
  return (
    <SolutionPage scene="credit"
      title={tx("Finance more trade, with less risk", "Финансируйте больше торговли с меньшим риском")}
      sub={tx("The full document set the day it is issued, compared with the credit's terms and checked for double financing.", "Полный комплект документов в день выпуска, сверенный с условиями аккредитива и проверенный на двойное финансирование.")}
      action={{ href: "/contact/#banks", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Original documents travel by courier, days after shipment.", "Оригиналы документов едут курьером через несколько дней после отгрузки."),
          tx("The set on the day it is issued", "Комплект в день выпуска"),
          tx("It arrives through a secure link as each document is issued.", "Он поступает по защищённой ссылке по мере выпуска документов.")],
        [tx("Most presentations under a credit are refused the first time, 60 to 70% by the ICC's estimate, mostly for inconsistencies between documents.", "Большинство комплектов по аккредитиву отклоняют при первом представлении, 60–70% по оценке МТП, в основном из-за несоответствий между документами."),
          tx("Fewer discrepancies at examination", "Меньше расхождений при проверке"),
          tx("Each document is compared with the others and the credit's terms as it arrives, for reference, before it is presented.", "Каждый документ при поступлении сверяется с остальными и с условиями аккредитива для справки, до представления.")],
        [tx("The same goods can be financed twice.", "Один и тот же товар можно профинансировать дважды."),
          tx("Double financing caught", "Двойное финансирование выявлено"),
          tx("An invoice number already used on another shipment file shows at once.", "Номер инвойса, уже использованный в другом досье, виден сразу.")],
      ]}
      values={[
        { scene: "bankset", title: tx("Examination from day one", "Проверка с первого дня"),
          line: tx("The complete set the credit calls for, in one PDF with a schedule and a reference you can verify, the day it is issued.", "Полный комплект по аккредитиву одним PDF с описью и реквизитом для проверки, в день выпуска.") },
      ]}
      items={[
        { icon: BadgeCheck, title: tx("Less fraud risk", "Меньше риска мошенничества"),
          line: tx("Each supplier is verified at its registry, signatory and bank account, and screened against sanctions lists every day.", "Каждый поставщик проверяется по реестру, подписанту и банковскому счёту и ежедневно сверяется с санкционными списками.") },
        { icon: Timer, title: tx("Your customers' goods released sooner", "Товар ваших клиентов выпускается быстрее"),
          line: tx("Documents in hours rather than days by courier, so the importers you finance clear their goods on arrival.", "Документы за часы, а не дни курьером, и импортёры, которых вы финансируете, оформляют товар по прибытии.") },
        { icon: Link2, title: tx("No new system to install", "Без новой системы"),
          line: tx("Your team opens each set through a secure link; there is nothing to integrate.", "Ваша команда открывает каждый комплект по защищённой ссылке, без интеграции.") },
      ]}
      end={{ title: tx("Receive your next shipment's documents through Sila", "Получите документы следующей поставки через Sila"),
        sub: tx("We show your trade finance team a shipment file.", "Покажем вашей команде торгового финансирования досье поставки.") }} />
  );
}
