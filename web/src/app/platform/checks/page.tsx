"use client";
import { BadgeCheck, Calculator, Copy, Cpu, FileDiff, FileOutput, Globe2, Hash, Scale, UserCheck } from "lucide-react";
import { Callout, CtaBand, PageHero, Section, SitePage, useTx } from "@/components/site/shell";
import { ScreenMini } from "@/components/site/product-shot";

/**
 * Platform: the nine checks on every shipment file (research/22 §6.2). They compare the file's documents with each other
 * and with what the file declares, and flag what doesn't match. Each is a fixed rule (research/21): information for the
 * parties; the broker stays responsible for the declaration, and customs for the decision.
 */
export default function Checks() {
  const tx = useTx();
  const checks: [typeof Scale, string, string][] = [
    [Scale, tx("Weights and packages", "Вес и количество мест"), tx("The same on the invoice, the packing list where there is one, and the transport document.", "Совпадают в инвойсе, в упаковочном листе, если он есть, и в транспортном документе.")],
    [Hash, tx("Tariff codes", "Тарифные коды"), tx("Each invoice line is a line of the destination's tariff, and not prohibited.", "Каждая позиция инвойса соответствует позиции тарифа страны назначения и не входит в число запрещенных.")],
    [Calculator, tx("Invoice totals", "Итоги инвойса"), tx("Quantities times prices add up to the invoice total.", "Произведения количества на цену в сумме дают итог инвойса.")],
    [BadgeCheck, tx("Consignee", "Грузополучатель"), tx("The importer, by its state registration, is the consignee, or the transport document reaches it by endorsement.", "Импортер по данным ЕГРЮЛ является грузополучателем, или транспортный документ передан ему индоссаментом.")],
    [Copy, tx("Invoices used before", "Ранее использованные инвойсы"), tx("The invoice number hasn't appeared on another file.", "Номер инвойса не встречался в другом файле.")],
    [FileDiff, tx("Documents and the declared goods", "Документы и декларируемые товары"), tx("Codes and quantities match the goods the file declares.", "Коды и количества соответствуют товарам, заявленным в файле.")],
    [Globe2, tx("Origin", "Происхождение"), tx("The same country on the invoice, certified by the exporter, and on the certificate where there is one; a duty-free origin is backed by it.", "Одна и та же страна указана в инвойсе, заверенном экспортером, и в сертификате, если он есть; беспошлинное происхождение подтверждено сертификатом.")],
    [FileOutput, tx("The export declaration", "Экспортная декларация"), tx("When the file has it, the invoice is not below what the exporter declared on leaving.", "Если она есть в файле, сумма инвойса не ниже заявленной экспортером при вывозе.")],
    [UserCheck, tx("Signed and unchanged", "Подписан и не изменен"), tx("Signed by a verified company, and unchanged since.", "Подписан верифицированной компанией и с тех пор не изменялся.")],
  ];
  return (
    <SitePage>
      <PageHero
        title={tx("Fix document errors before they hold up a shipment", "Исправляйте ошибки в документах до того, как они задержат поставку")}
        sub={tx("Each document is compared with the rest of the file as it arrives, and what doesn't match goes back to whoever issued it, while there is still time.", "Каждый документ при поступлении сверяется с остальными документами файла, а несоответствия возвращаются тому, кто его выдал, пока еще есть время.")}
        visual={<ScreenMini scene="checks" />} />

      <Section tone="white" title={tx("What Sila checks on each file", "Что Sila проверяет в каждом файле")}>
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-card md:grid-cols-3">
          {checks.map(([Icon, t, d]) => (
            <li key={t} className="flex items-start gap-4 bg-white px-5 py-4 sm:px-6">
              <Icon className="mt-0.5 size-5 shrink-0 text-sea-600" strokeWidth={1.75} />
              <span className="min-w-0"><span className="block text-small font-semibold text-fg">{t}</span><span className="mt-0.5 block text-small text-muted">{d}</span></span>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <Callout icon={Cpu} title={tx("Rules, not AI", "Правила, а не ИИ")}>
            {tx("Each check is a fixed rule that gives the same answer every time. AI only reads uploads into fields, and the sender confirms them.", "Каждая проверка — фиксированное правило, которое всегда дает один и тот же ответ. ИИ только переносит данные из загруженных документов в поля, а отправитель их подтверждает.")}
          </Callout>
        </div>
      </Section>

      <CtaBand title={tx("Catch mismatches before the goods arrive", "Выявляйте несоответствия до прибытия товаров")} sub={tx("Every party on the file sees the same flags.", "Все участники файла видят одни и те же отметки.")} />
    </SitePage>
  );
}
