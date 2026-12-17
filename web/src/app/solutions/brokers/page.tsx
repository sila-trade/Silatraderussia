"use client";
import { FileSearch, LayoutList, UserCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Customs brokers: the declaration prepared from documents already checked, on the broker's own screens. */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="desk"
      title={tx("Declarations from verified data", "Декларация по проверенным данным")}
      sub={tx("Your clients, their suppliers and carriers upload documents to one consignment, and each document is checked before you declare. You prepare the declaration with no retyping from scans and file it as you do today.",
        "Клиенты, их поставщики и перевозчики загружают документы в одну партию, и каждый документ проверяется до подачи декларации. Вы готовите декларацию без ручного переноса данных со сканов и подаете ее так же, как сейчас.")}
      action={{ href: "/contact/#brokers", label: tx("Talk to us", "Связаться с нами") }}
      compare={[
        [tx("Data is retyped from scans by hand.", "Данные переносятся со сканов вручную."),
          tx("The declaration's boxes are filled from verified documents.", "Графы декларации заполняются по проверенным документам.")],
        [tx("Missing documents are chased at the last moment.", "Недостающие документы собираются в последний момент."),
          tx("Missing documents are requested while the goods are on the way.", "Недостающее запрашивается, пока товар в пути.")],
        [tx("Customs asks for documents after filing.", "Запросы таможни приходят после подачи."),
          tx("Customs receives a verified set of documents.", "Таможня получает проверенный комплект документов.")],
      ]}
      values={[
        { scene: "declaration", title: tx("A draft declaration from verified data", "Проект декларации по проверенным данным"),
          line: tx("The values for the customs system are grouped by the declaration's boxes, and each one is taken from a verified document. They go into your filing software with no retyping, and the authorised person signs.",
            "Сведения для таможенной системы сгруппированы по графам декларации, и каждое значение взято из проверенного документа. Они переносятся в программу подачи без перепечатки, а подписывает уполномоченное лицо.") },
        { scene: "package", title: tx("A filing package", "Пакет для подачи"),
          line: tx("The check report, the declaration's values and the client's signed documents are joined into one PDF to attach to the declaration. The cross-checks show in the report itself.",
            "Отчет о проверке, сведения декларации и подписанные документы клиента объединяются в один PDF для приложения к декларации. Перекрестные проверки видны прямо в отчете.") },
      ]}
      items={[
        { icon: LayoutList, title: tx("Every client on one desk", "Все клиенты на одном рабочем столе"),
          line: tx("What each consignment is waiting for and who owes it, the urgent first.", "Чего ждет каждая партия и кто за это отвечает, срочное в первую очередь.") },
        { icon: FileSearch, title: tx("Missing documents in advance", "Недостающее заранее"),
          line: tx("A missing document is requested from the client or the supplier while the goods are on the way.", "Недостающий документ запрашивается у клиента или поставщика, пока товар в пути.") },
        { icon: UserCheck, title: tx("The team prepares, the authorised person signs", "Готовит команда, подписывает уполномоченное лицо"),
          line: tx("Anyone on the team works on clients' consignments, and the person whose authority Sila checked signs.", "Любой сотрудник работает с партиями клиентов, а подписывает уполномоченное лицо, полномочия которого проверены.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open consignments and name you as their customs broker.", "Они открывают партии и указывают вас своим таможенным представителем.") }} />
  );
}
