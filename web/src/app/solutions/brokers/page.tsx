"use client";
import { FileOutput, Inbox, Landmark, PackageCheck, PenLine, UserCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: customs brokers. */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="desk"
      title={tx("Declare faster, with every value already checked", "Декларируйте быстрее: каждое значение уже проверено")}
      sub={tx("Your clients, their suppliers and forwarders submit into one file per shipment, and each document is checked before you declare.", "Ваши клиенты, их поставщики и экспедиторы подают документы в один файл на каждую поставку, и каждый документ проверяется до того, как вы подаете декларацию.")}
      action={{ href: "/register/?kind=broker", label: tx("Register your brokerage", "Зарегистрировать брокерскую компанию") }}
      items={[
        { icon: Inbox, title: tx("Every client on one desk", "Все клиенты на одном рабочем столе"), line: tx("What each file is waiting for and who owes it, the urgent ones first.", "Чего ждет каждый файл и кто за это отвечает, срочные — в первую очередь.") },
        { icon: FileOutput, title: tx("A ready declaration sheet", "Готовый декларационный лист"), line: tx("Every value from a checked document, in the customs system's order.", "Каждое значение взято из проверенного документа и расположено в порядке таможенной системы.") },
        { icon: PenLine, title: tx("The authorised signatory approves", "Утверждает уполномоченный сотрудник"), line: tx("Anyone on the team prepares; an authorised signatory approves and signs.", "Готовить может любой сотрудник; утверждает и подписывает уполномоченный сотрудник.") },
        { icon: PackageCheck, title: tx("A filing package", "Пакет для подачи"), line: tx("The check report and every document in one PDF customs can verify.", "Отчет о проверке и все документы одним PDF-файлом, подлинность которого таможня может проверить.") },
        { icon: UserCheck, title: tx("Appointments in Sila", "Назначения в Sila"), line: tx("Clients appoint you electronically, and you accept or decline each one.", "Клиенты назначают вас электронно, а вы принимаете или отклоняете каждое назначение.") },
        { icon: Landmark, title: tx("You remain the declarant", "Декларантом остаетесь вы"), line: tx("You file in the customs system as today; Sila never files for you.", "Вы подаете декларацию в таможенной системе, как и сейчас; Sila никогда не подает ее за вас.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open each shipment and name you as their broker.", "Они открывают каждую поставку и указывают вас своим брокером.") }} />
  );
}
