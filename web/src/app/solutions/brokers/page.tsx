"use client";
import { FileOutput, Inbox, Landmark, PackageCheck, PenLine, UserCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: customs brokers. */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="desk"
      title={tx("Declare faster, with every value already checked", "Декларируйте быстрее: все сведения уже проверены")}
      sub={tx("Your clients, their suppliers and forwarders submit into one file per shipment, and each document is checked before you declare.", "Ваши клиенты, их поставщики и экспедиторы подают документы в одно досье на каждую поставку, и каждый документ проверяется до подачи декларации.")}
      action={{ href: "/register/?kind=broker", label: tx("Register your brokerage", "Зарегистрироваться как таможенный представитель") }}
      items={[
        { icon: Inbox, title: tx("Every client on one desk", "Все клиенты на одном рабочем столе"), line: tx("What each file is waiting for and who owes it, the urgent ones first.", "Чего ждет каждое досье и кто за это отвечает, срочные — в первую очередь.") },
        { icon: FileOutput, title: tx("A ready declaration sheet", "Готовый проект декларации"), line: tx("Every value from a checked document, in the customs system's order.", "Все сведения — из проверенных документов, в порядке граф ДТ.") },
        { icon: PenLine, title: tx("The authorised signatory approves", "Подписывает уполномоченное лицо"), line: tx("Anyone on the team prepares; an authorised signatory approves and signs.", "Готовит любой сотрудник, подписывает уполномоченное лицо.") },
        { icon: PackageCheck, title: tx("A filing package", "Пакет для подачи"), line: tx("The check report and every document in one PDF customs can verify.", "Отчет о проверке и все документы одним PDF-файлом, подлинность которого таможня может проверить.") },
        { icon: UserCheck, title: tx("Appointments in Sila", "Договоры с клиентами в Sila"), line: tx("Clients appoint you electronically, and you accept or decline each one.", "Клиенты выбирают вас таможенным представителем в Sila, а вы принимаете или отклоняете каждое предложение.") },
        { icon: Landmark, title: tx("You remain the declarant", "Декларацию подаете вы"), line: tx("You file in the customs system as today; Sila never files for you.", "Вы подаете декларацию в таможенный орган, как и сейчас; Sila никогда не подает ее за вас.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open each shipment and name you as their broker.", "Они открывают досье на каждую поставку и указывают вас своим таможенным представителем.") }} />
  );
}
