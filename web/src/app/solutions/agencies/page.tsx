"use client";
import { CircleCheck, FileText, MessageCircle, TriangleAlert } from "lucide-react";
import { useTx } from "@/components/site/shell";
import { SolutionPage } from "@/components/site/solution";

/**
 * The controlling bodies (Rosselkhoznadzor, Rospotrebnadzor and others). The page leads with what the law requires for
 * a product, as the inspector's file sets it out with the act it comes from (the owner, 17 December: "not one text the
 * law prescribes is shown"). The requirements and the plan are the product's own for Rosselkhoznadzor (lib/sila/desk.ts:
 * the import permit in force on arrival, the exporting country's veterinary certificate issued before shipment,
 * documentary and physical control at the point of entry, enhanced laboratory control after a refused consignment),
 * all under Решение Комиссии Таможенного союза № 317; the shipment is an example.
 */
export default function Agencies() {
  const tx = useTx();
  const lawRow = (text: string) => (
    <li className="flex items-start gap-2.5 py-2.5">
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2} />
      <span className="flex-1 text-small text-fg">{text}</span>
      <span className="shrink-0 rounded-md bg-ok-soft px-2 py-0.5 text-caption font-medium text-ok">{tx("Checked", "Проверено")}</span>
    </li>
  );
  const example = (
    <div>
      <div className="mb-2 text-caption text-faint">{tx("Example: a file of regulated goods at the inspector's desk", "Пример: досье подконтрольных товаров у инспектора")}</div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="font-mono text-caption text-faint">{tx("HS 0207", "ТН ВЭД 0207")}</div>
        <div className="mt-1 text-[16px] font-semibold text-fg">{tx("Frozen chicken meat", "Мясо кур замороженное")}</div>
        <div className="text-small text-muted">{tx("Brazil → port of Saint Petersburg · arrives in 6 days", "Бразилия → порт Санкт-Петербург · прибытие через 6 дней")}</div>
        <div className="mt-4 text-caption font-semibold text-fg">{tx("Required by law", "Требуется по закону")}</div>
        <div className="text-caption text-faint">{tx("Decision No. 317 of the Customs Union Commission of 18 June 2010", "Решение Комиссии Таможенного союза от 18.06.2010 № 317")}</div>
        <ul className="mt-1 divide-y divide-line">
          {lawRow(tx("Rosselkhoznadzor's import permit in force on the day of arrival", "Разрешение Россельхознадзора на ввоз действует на дату прибытия"))}
          {lawRow(tx("The exporting country's veterinary certificate issued before shipment", "Ветеринарный сертификат страны-экспортера выдан до отгрузки"))}
        </ul>
        <div className="mt-3 rounded-xl bg-ice-50 px-3.5 py-3">
          <div className="text-caption font-semibold text-fg">{tx("Control plan under the law", "План контроля по закону")}</div>
          <p className="mt-1 text-small text-fg/80">{tx("Documentary and physical control at the point of entry; laboratory control where the risk calls for it.", "Документарный и физический контроль в пункте пропуска, лабораторный по оценке риска.")}</p>
        </div>
        <div className="mt-2.5 flex items-start gap-2.5 rounded-xl bg-warn-soft px-3.5 py-3">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" strokeWidth={2} />
          <p className="text-small text-fg/85">{tx("This supplier was refused entry before: enhanced laboratory control, samples to the laboratory and the goods held until the results.", "Этому поставщику ранее отказано во ввозе: усиленный лабораторный контроль, пробы в лабораторию, товары задерживаются до получения результатов.")}</p>
        </div>
      </div>
    </div>
  );
  return (
    <SolutionPage visual={example}
      title={tx("What the law requires, before the goods arrive", "Требования закона видны до прибытия товаров")}
      sub={tx("For each product under control, Sila shows the documents and the control the law requires, with the act they come from, and checks the file's documents against them while the goods are on the way.",
        "По каждому подконтрольному товару Sila показывает документы и контроль, которые требует закон, со ссылкой на норму, и сверяет с ними документы досье, пока товар в пути.")}
      action={{ href: "/contact/#government", label: tx("Arrange a briefing", "Договориться о презентации") }}
      compare={[
        [tx("Permits and certificates are checked once the goods have arrived.", "Разрешения и сертификаты проверяются по прибытии товара."),
          tx("They are checked against the law while the goods are on the way.", "Они сверяются с требованиями закона, пока товар в пути.")],
        [tx("A missing certificate is requested from abroad after arrival.", "Недостающий сертификат запрашивают из-за рубежа после прибытия."),
          tx("The supplier sends a missing certificate before arrival.", "Недостающий сертификат поставщик присылает до прибытия.")],
        [tx("Inspection is planned when the goods are already at the border.", "Досмотр планируется, когда товар уже на границе."),
          tx("Inspection and sampling are planned in advance, on the ground the law gives.", "Досмотр и отбор проб планируются заранее, по основанию из закона.")],
      ]}
      values={[
        { scene: "agency-tests", title: tx("Which certificates and tests each product needs", "Какие сертификаты и испытания нужны для товара"),
          line: tx("For each group of goods: the certificates on the file and those missing, what the inspector checks on every consignment, and what the laboratory tests, with the act for each.",
            "По каждой группе товаров: какие сертификаты уже в досье и каких не хватает, что инспектор проверяет при каждом ввозе и какие показатели исследует лаборатория, со ссылкой на норму.") },
        { scene: "agency-food", title: tx("Measures and the supplier's record", "Меры и история поставщика"),
          line: tx("Enhanced laboratory control applies to the goods of a supplier refused entry before, and the importer sees it before the goods arrive.",
            "Усиленный лабораторный контроль применяется к товарам поставщика, которому ранее отказано во ввозе, и импортер видит это до прибытия товаров.") },
      ]}
      items={[
        { icon: FileText, title: tx("Files when the goods ship", "Досье при отгрузке"),
          line: tx("At the latest five days before arrival.", "Не позднее чем за пять дней до прибытия.") },
        { icon: TriangleAlert, title: tx("Your measures on every file", "Ваши меры в каждом досье"),
          line: tx("A measure on a product or supplier applies to every new file.", "Мера по товару или поставщику применяется к каждому новому досье.") },
        { icon: MessageCircle, title: tx("Questions to the importer", "Вопросы импортеру"),
          line: tx("Ask for a document inside the file and see the answer there.", "Запросите документ прямо в досье и получите ответ там же.") },
      ]}
      end={{ title: tx("Arrange a briefing for your inspectors", "Договоритесь о презентации для ваших инспекторов"), sub: tx("We show a file of regulated goods and its documents.", "Покажем досье подконтрольных товаров и его документы.") }} />
  );
}
