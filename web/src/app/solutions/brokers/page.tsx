"use client";
import { FileSpreadsheet, LayoutList, UserCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** For business: customs brokers. The declaration prepared from documents already checked. */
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
      items={[
        { icon: LayoutList, title: tx("Every client on one desk", "Все клиенты на одном рабочем столе"),
          line: tx("What each consignment is waiting for and who owes it, the urgent first.", "Чего ждет каждая партия и кто за это отвечает, срочное в первую очередь.") },
        { icon: FileSpreadsheet, title: tx("A draft declaration", "Проект декларации"),
          line: tx("Values from verified documents, in the order of the declaration's boxes.", "Сведения из проверенных документов в порядке граф декларации.") },
        { icon: UserCheck, title: tx("Signed by the authorised person", "Подписывает уполномоченное лицо"),
          line: tx("Anyone on the team prepares, and the person whose authority Sila checked signs.", "Готовит любой сотрудник, а подписывает уполномоченное лицо, полномочия которого проверены.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open consignments and name you as their customs broker.", "Они открывают партии и указывают вас своим таможенным представителем.") }} />
  );
}
