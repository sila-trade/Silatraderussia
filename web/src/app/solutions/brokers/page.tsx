"use client";
import { FileOutput, Inbox, Landmark, PackageCheck, PenLine, UserCheck } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/** Solutions: customs brokers. */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="desk"
      title={tx("Declare faster, with every value already checked", "قدّموا بياناتكم بسرعة أكبر، وكل قيمة فيها مفحوصة مسبقاً", "Декларируйте быстрее: каждое значение уже проверено")}
      sub={tx("Your clients, their suppliers and forwarders submit into one file per shipment, and each document is checked before you declare.",
        "يقدّم عملاؤكم ومورّدوهم ووكلاء الشحن مستنداتهم في ملف واحد لكل شحنة، ويُفحص كل مستند قبل أن تقدّم البيان.", "Ваши клиенты, их поставщики и экспедиторы подают документы в один файл на каждую поставку, и каждый документ проверяется до того, как вы подаёте декларацию.")}
      action={{ href: "/register/?kind=broker", label: tx("Register your brokerage", "سجّلوا مكتب التخليص", "Зарегистрировать брокерскую компанию") }}
      items={[
        { icon: Inbox, title: tx("Every client on one desk", "كل العملاء في مكتب واحد", "Все клиенты на одном рабочем столе"), line: tx("What each file is waiting for and who owes it, the urgent ones first.", "ما ينتظره كل ملف ومن المسؤول عنه، والعاجل أولاً.", "Чего ждёт каждый файл и кто за это отвечает, срочные — в первую очередь.") },
        { icon: FileOutput, title: tx("A ready declaration sheet", "ورقة بيان جاهزة", "Готовый декларационный лист"), line: tx("Every value from a checked document, in the customs system's order.", "كل قيمة من مستند مفحوص، بترتيب النظام الجمركي.", "Каждое значение взято из проверенного документа и расположено в порядке таможенной системы.") },
        { icon: PenLine, title: tx("The licensed broker approves", "يعتمد المخلّص المرخّص", "Утверждает уполномоченный сотрудник"), line: tx("Anyone on the team prepares; a licensed broker approves and signs.", "يُعدّ البيانَ أيُّ عضو في الفريق، ويعتمده المخلّص المرخّص ويوقّعه.", "Готовить может любой сотрудник; утверждает и подписывает уполномоченный сотрудник.") },
        { icon: PackageCheck, title: tx("A filing package", "ملف تقديم", "Пакет для подачи"), line: tx("The check report and every document in one PDF customs can verify.", "تقرير الفحص وكل المستندات في ملف PDF واحد تتحقق منه الجمارك.", "Отчёт о проверке и все документы одним PDF-файлом, подлинность которого таможня может проверить.") },
        { icon: UserCheck, title: tx("Appointments in Sila", "التفويض في صلة", "Назначения в Sila"), line: tx("Clients appoint you electronically, and you accept or decline each one.", "يفوّضكم العملاء إلكترونياً، وتقبلون كل تفويض أو تعتذرون عنه.", "Клиенты назначают вас электронно, а вы принимаете или отклоняете каждое назначение.") },
        { icon: Landmark, title: tx("You remain the declarant", "تبقون أنتم مقدّم البيان", "Декларантом остаётесь вы"), line: tx("You file in the customs system as today; Sila never files for you.", "تقدّمون البيان في النظام الجمركي كما تفعلون اليوم، ولا تقدّمه صلة نيابة عنكم.", "Вы подаёте декларацию в таможенной системе, как и сейчас; Sila никогда не подаёт её за вас.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "ادعوا عملاءكم إلى صلة", "Пригласите клиентов в Sila"), sub: tx("They open each shipment and name you as their broker.", "يفتحون كل شحنة ويسمّونكم مخلّصاً لها.", "Они открывают каждую поставку и указывают вас своим брокером.") }} />
  );
}
