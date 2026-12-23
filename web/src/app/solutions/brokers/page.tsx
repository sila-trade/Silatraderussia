"use client";
import { FileSignature, MonitorCheck, UserPlus } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * Customs brokers: the page leads with the broker's main gain (the owner, 21 December: "the main value of automated
 * checking and declaration information preparation"): every document checked by Sila's fixed rules, the declaration's
 * data grouped by its boxes, more clients for the same team. The customs broker reviews and files from its own filing
 * software as today; Sila never files for them.
 */
export default function Brokers() {
  const tx = useTx();
  return (
    <SolutionPage scene="declaration"
      title={tx("Declarations prepared for you, from documents already checked", "Декларации готовятся за вас по уже проверенным документам")}
      sub={tx("Serve more clients with the same team: review and file, instead of chasing, checking and retyping.", "Больше клиентов тем же составом: проверяйте и подавайте, а не собирайте, сверяйте и переносите данные вручную.")}
      action={{ href: "/register/?kind=broker", label: tx("Register your company", "Зарегистрировать компанию") }}
      compare={[
        [tx("Each declaration costs hours of collecting, checking and retyping, so more clients means more staff.", "Каждая декларация стоит часов сбора, сверки и ручного ввода, и новые клиенты требуют новых сотрудников."),
          tx("More clients, the same team", "Больше клиентов тем же составом"),
          tx("Collecting, checking and typing are done before your team opens the file; its time goes to review and filing, so the same people handle more shipments.", "Сбор, сверка и ввод сделаны до того, как команда открывает досье; её время уходит на проверку и подачу, и те же люди ведут больше поставок.")],
        [tx("The team chases documents from clients and their suppliers by messenger and email.", "Команда собирает документы у клиентов и их поставщиков в мессенджерах и по почте."),
          tx("Documents come in, already checked", "Документы поступают уже проверенными"),
          tx("Each party uploads into the file, and Sila compares weights, values, codes, parties and references across every document; the sender corrects any discrepancy.", "Каждая сторона загружает документы в досье, Sila сверяет вес, стоимость, коды, стороны и реквизиты по всем документам, а отправитель исправляет расхождения.")],
        [tx("Declaration values are retyped from scans.", "Сведения для граф декларации переносят со сканов вручную."),
          tx("Declaration data ready to file", "Данные декларации готовы к подаче"),
          tx("Every value comes from a checked document, grouped by the declaration's boxes.", "Каждое значение взято из проверенного документа и сгруппировано по графам декларации.")],
        [tx("Declarations come back rejected or queried.", "Декларации возвращаются с отказом или запросами."),
          tx("Fewer rejections and queries", "Меньше отказов и запросов"),
          tx("Discrepancies are settled before you file, and the check report goes with the declaration.", "Расхождения устранены до подачи, а отчёт о проверке идёт вместе с декларацией.")],
      ]}
      values={[
        { scene: "package", title: tx("Declarations right the first time", "Декларации верны с первого раза"),
          line: tx("Every document is cross-checked before you file, and the check report goes with the declaration, so fewer come back queried.", "Каждый документ сверен до подачи, а отчёт о проверке идёт с декларацией, поэтому меньше деклараций возвращается с запросами.") },
        { scene: "desk", title: tx("Your whole client book at a glance", "Все клиенты с первого взгляда"),
          line: tx("Every client's files, sorted by what needs doing next, so nothing slips and each person handles more.", "Досье всех клиентов по тому, что нужно сделать дальше: ничего не упущено, и каждый сотрудник ведёт больше.") },
      ]}
      items={[
        { icon: UserPlus, title: tx("New business from importers on Sila", "Новые клиенты из импортёров в Sila"),
          line: tx("Importers on Sila name you as their customs broker, and each appointment comes to you to accept.", "Импортёры в Sila назначают вас таможенным представителем, и каждое назначение приходит вам на принятие.") },
        { icon: FileSignature, title: tx("Only the authorised person signs", "Подписывает только уполномоченное лицо"),
          line: tx("Anyone on the team prepares a declaration; only the authorised person approves and signs it.", "Готовить декларацию может любой в команде, утверждает и подписывает только уполномоченное лицо.") },
        { icon: MonitorCheck, title: tx("Nothing to change in how you file", "Подача без изменений"),
          line: tx("You file from your filing software as you do today, with the data already grouped by the declaration's boxes.", "Вы подаёте декларацию из своей программы, как сегодня, а сведения уже сгруппированы по её графам.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open each shipment and name you as their customs broker.", "Они открывают каждую поставку и указывают вас своим таможенным представителем.") }} />
  );
}
