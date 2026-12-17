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
      sub={tx("Your clients, their suppliers and carriers upload documents to the shipment file, and each one is checked before you declare. No retyping from scans.",
        "Клиенты, их поставщики и перевозчики загружают документы в досье поставки, и каждый проверяется до подачи декларации. Без ручного переноса данных со сканов.")}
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
          line: tx("Values grouped by the declaration's boxes, each taken from a verified document, ready to move into your filing software.",
            "Сведения сгруппированы по графам декларации, каждое значение взято из проверенного документа и готово к переносу в программу подачи.") },
        { scene: "package", title: tx("A filing package", "Пакет для подачи"),
          line: tx("The check report, the declaration's values and the client's signed documents in one PDF to attach to the declaration.",
            "Отчет о проверке, сведения декларации и подписанные документы клиента одним PDF для приложения к декларации.") },
      ]}
      items={[
        { icon: LayoutList, title: tx("Every client on one desk", "Все клиенты на одном рабочем столе"),
          line: tx("What each file is waiting for, the urgent first.", "Чего ждет каждое досье, срочное первым.") },
        { icon: FileSearch, title: tx("Missing documents in advance", "Недостающее заранее"),
          line: tx("Requested while the goods are on the way.", "Запрашивается, пока товар в пути.") },
        { icon: UserCheck, title: tx("The team prepares, the authorised person signs", "Готовит команда, подписывает уполномоченное лицо"),
          line: tx("Authority checked by Sila.", "Полномочия проверены Sila.") },
      ]}
      end={{ title: tx("Invite your clients to Sila", "Пригласите клиентов в Sila"), sub: tx("They open shipment files and name you as their customs broker.", "Они открывают досье поставок и указывают вас своим таможенным представителем.") }} />
  );
}
