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
      sub={tx("Your clients' suppliers and carriers upload their documents straight into the shipment file.",
        "Поставщики и перевозчики ваших клиентов загружают документы прямо в досье поставки.")}
      points={[
        tx("Documents arrive checked and corrected by the sender", "Документы приходят проверенными и исправленными отправителем"),
        tx("Declarations without rework or repeated customs requests", "Декларация без переделок и повторных запросов таможни"),
        tx("The same team serves more clients", "Та же команда ведет больше клиентов"),
      ]}
      action={{ href: "/contact/#brokers", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("The team gathers documents by email and messenger.", "Команда собирает документы по почте и в мессенджерах."),
          tx("Documents come into the file from those who issued them.", "Документы поступают в досье от тех, кто их выдал.")],
        [tx("Errors in the documents come to light after the declaration is filed.", "Ошибки в документах выявляются после подачи декларации."),
          tx("The sender corrects a discrepancy before you file.", "Расхождение исправляет отправитель до подачи.")],
        [tx("Data for the declaration's boxes is retyped from scans.", "Сведения для граф декларации переносят со сканов вручную."),
          tx("The boxes are filled from verified documents.", "Графы заполняются по проверенным документам.")],
        [tx("The number of clients is limited by the size of the team.", "Число клиентов ограничено размером команды."),
          tx("The same team serves more clients.", "Та же команда ведет больше клиентов.")],
      ]}
      values={[
        { scene: "declaration", title: tx("A declaration from verified data", "Декларация по проверенным данным"),
          line: tx("Values grouped by the declaration's boxes, each taken from a verified document, ready to move into your filing software.",
            "Сведения сгруппированы по графам декларации, каждое значение взято из проверенного документа и готово к переносу в программу для подачи декларации.") },
        { scene: "package", title: tx("A filing package with the declaration", "Пакет для подачи вместе с декларацией"),
          line: tx("The check report, the declaration's values and the client's signed documents in one PDF to attach to the declaration.",
            "Отчет о проверке, сведения декларации и подписанные документы клиента одним PDF для приложения к декларации.") },
      ]}
      items={[
        { icon: UserPlus, title: tx("New clients", "Новые клиенты"),
          line: tx("Importers in Sila choose their customs broker in the shipment file.", "Импортеры в Sila выбирают таможенного представителя прямо в досье поставки.") },
        { icon: MessageSquareOff, title: tx("Fewer customs requests", "Меньше запросов таможни"),
          line: tx("Customs receives a verified set with the declaration.", "Таможня получает проверенный комплект вместе с декларацией.") },
        { icon: UserCheck, title: tx("Team work", "Командная работа"),
          line: tx("Specialists prepare the declaration and the authorised person signs it; each person's rights are set in Sila.", "Декларацию готовят специалисты, подписывает уполномоченное лицо; права каждого сотрудника заданы в Sila.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open shipment files and name you as their customs broker.", "Они открывают досье поставок и указывают вас своим таможенным представителем.") }} />
  );
}
