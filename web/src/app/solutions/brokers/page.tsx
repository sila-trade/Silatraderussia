"use client";
import { MessageSquareOff, UserCheck, UserPlus } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Customs brokers (таможенные представители, the EAEU Customs Code's name for them): a different way of working, not a
 * list of features (the owner, 17 December). The documents reach the broker already checked and corrected by those who
 * issued them, so the team declares instead of chasing paper, files without rework and serves more clients.
 */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="desk"
      title={tx("Your team declares instead of chasing documents", "Ваша команда декларирует, а не собирает документы")}
      sub={tx("Your clients' suppliers and carriers upload their documents to the shipment file, where they are checked and corrected before they reach you. You file without rework or last-minute questions, and the same team serves more clients.",
        "Поставщики и перевозчики ваших клиентов загружают документы в досье поставки, и к вам они приходят уже проверенными и исправленными. Вы подаете декларацию без переделок и вопросов в последний момент, а та же команда ведет больше клиентов.")}
      action={{ href: "/contact/#brokers", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("The team gathers documents by email and messenger.", "Команда собирает документы по почте и в мессенджерах."),
          tx("Documents come into the file from those who issued them.", "Документы поступают в досье от тех, кто их выдал.")],
        [tx("Errors in the documents surface after filing.", "Ошибки в документах всплывают после подачи."),
          tx("The sender corrects a discrepancy before you file.", "Расхождение исправляет отправитель до подачи.")],
        [tx("Every box is retyped from scans.", "Каждую графу перепечатывают со сканов."),
          tx("The boxes are filled from verified documents.", "Графы заполнены по проверенным документам.")],
        [tx("The number of clients is limited by the size of the team.", "Число клиентов ограничено размером команды."),
          tx("The same team serves more clients.", "Та же команда ведет больше клиентов.")],
      ]}
      values={[
        { scene: "declaration", title: tx("A declaration from verified data", "Декларация по проверенным данным"),
          line: tx("Values grouped by the declaration's boxes, each taken from a verified document, ready to move into your filing software.",
            "Сведения сгруппированы по графам декларации, каждое значение взято из проверенного документа и готово к переносу в программу подачи.") },
        { scene: "package", title: tx("A filing package with the declaration", "Пакет для подачи вместе с декларацией"),
          line: tx("The check report, the declaration's values and the client's signed documents in one PDF to attach to the declaration.",
            "Отчет о проверке, сведения декларации и подписанные документы клиента одним PDF для приложения к декларации.") },
      ]}
      items={[
        { icon: UserPlus, title: tx("New clients", "Новые клиенты"),
          line: tx("Importers in Sila choose their customs broker in the shipment file.", "Импортеры в Sila выбирают таможенного представителя прямо в досье поставки.") },
        { icon: MessageSquareOff, title: tx("Fewer customs requests", "Меньше запросов таможни"),
          line: tx("Customs receives a verified set with the declaration.", "Таможня получает проверенный комплект вместе с декларацией.") },
        { icon: UserCheck, title: tx("The team prepares, the authorised person signs", "Готовит команда, подписывает уполномоченное лицо"),
          line: tx("Each person's authority is checked.", "Полномочия каждого сотрудника проверены.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open shipment files and name you as their customs broker.", "Они открывают досье поставок и указывают вас своим таможенным представителем.") }} />
  );
}
