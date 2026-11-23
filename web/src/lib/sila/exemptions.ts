import type { Bi } from "../i18n";
import type { DutyBasis } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * What a shipment may be exempt from duty or VAT on, beside what the tariff exempts and the EAEU's preferences: who decides it
 * (always that body, which tells customs; Sila records its decision with its reference), what its reference is, and the
 * law (Customs Union Commission Decision No. 130, the Tax Code, the EAEU Customs Code's procedures). `row`: the
 * declaration sheet's line for it.
 */
export const DUTY_BASIS: Record<DutyBasis, { name: Bi; row: Bi; body: Bi; ref: Bi; law: Bi; hint: Bi }> = {
  industry: { name: b("The VAT exemption for process equipment", "The VAT exemption for process equipment", "Освобождение от НДС: технологическое оборудование без российских аналогов"), row: b("VAT exemption for process equipment (Minpromtorg)", "VAT exemption for process equipment (Minpromtorg)", "Освобождение от НДС (заключение Минпромторга)"),
    body: b("the Ministry of Industry and Trade", "the Ministry of Industry and Trade", "Минпромторг России"), ref: b("Minpromtorg's conclusion number", "Minpromtorg's conclusion number", "Номер заключения Минпромторга"),
    law: b("Tax Code of the Russian Federation, Art. 150(7); Government Decree No. 372", "Tax Code of the Russian Federation, Art. 150(7); Government Decree No. 372", "НК РФ, ст. 150, п. 7; постановление Правительства РФ № 372"),
    hint: b("Process equipment, its components and spare parts with no Russian analogue, on the Ministry's conclusion.", "Process equipment, its components and spare parts with no Russian analogue, on the Ministry's conclusion.", "Технологическое оборудование, комплектующие и запчасти, аналоги которых в России не производятся, — по заключению Минпромторга.") },
  investment: { name: b("The charter capital contribution exemption", "The charter capital contribution exemption", "Вклад в уставный капитал"), row: b("Foreign founder's contribution to the charter capital", "Foreign founder's contribution to the charter capital", "Вклад иностранного учредителя в уставный капитал"),
    body: b("customs", "customs", "таможенный орган"), ref: b("The decision's number", "The decision's number", "Номер решения"),
    law: b("Customs Union Commission Decision No. 130, section 7 (tariff preferences)", "Customs Union Commission Decision No. 130, section 7 (tariff preferences)", "Решение Комиссии Таможенного союза № 130, раздел 7 (тарифные льготы)"),
    hint: b("Fixed assets a foreign founder contributes to the charter capital, within the period the founding documents set.", "Fixed assets a foreign founder contributes to the charter capital, within the period the founding documents set.", "Основные средства, вносимые иностранным учредителем в уставный капитал в сроки, установленные учредительными документами.") },
  military: { name: b("The defence and security exemption", "The defence and security exemption", "Освобождение для нужд обороны и безопасности"), row: b("Defence and security exemption", "Defence and security exemption", "Освобождение для нужд обороны"),
    body: b("the Government of the Russian Federation", "the Government of the Russian Federation", "Правительство Российской Федерации"), ref: b("The decision's number", "The decision's number", "Номер решения"),
    law: b("Customs Union Commission Decision No. 130, section 7 (tariff preferences)", "Customs Union Commission Decision No. 130, section 7 (tariff preferences)", "Решение Комиссии Таможенного союза № 130, раздел 7 (тарифные льготы)"),
    hint: b("Goods for defence and security, on the Government's decision.", "Goods for defence and security, on the Government's decision.", "Товары для нужд обороны и безопасности — по решению Правительства.") },
  diplomatic: { name: b("The diplomatic exemption", "The diplomatic exemption", "Дипломатическое освобождение"), row: b("Diplomatic exemption", "Diplomatic exemption", "Дипломатическое освобождение"),
    body: b("the Ministry of Foreign Affairs of Russia", "the Ministry of Foreign Affairs of Russia", "МИД России"), ref: b("The Ministry's confirmation number", "The Ministry's confirmation number", "Номер подтверждения МИД"),
    law: b("Vienna Convention on Diplomatic Relations, Art. 36", "Vienna Convention on Diplomatic Relations, Art. 36", "Венская конвенция о дипломатических сношениях, ст. 36"),
    hint: b("Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "Ввоз дипломатических представительств, консульств и международных организаций на условиях взаимности.") },
  charity: { name: b("The charitable and humanitarian aid exemption", "The charitable and humanitarian aid exemption", "Освобождение для благотворительной и гуманитарной помощи"), row: b("Charitable and humanitarian aid", "Charitable and humanitarian aid", "Благотворительная и гуманитарная помощь"),
    body: b("the Government Commission on international humanitarian aid", "the Government Commission on international humanitarian aid", "Комиссия по вопросам международной гуманитарной помощи при Правительстве РФ"), ref: b("The certificate's number", "The certificate's number", "Номер удостоверения"),
    law: b("Customs Union Commission Decision No. 130, section 7; Federal Law No. 135-FZ on charitable activity", "Customs Union Commission Decision No. 130, section 7; Federal Law No. 135-FZ on charitable activity", "Решение Комиссии Таможенного союза № 130, раздел 7; ФЗ № 135-ФЗ «О благотворительной деятельности»"),
    hint: b("Goods recognised as humanitarian or charitable aid, under the Commission's certificate.", "Goods recognised as humanitarian or charitable aid, under the Commission's certificate.", "Товары, признанные гуманитарной или благотворительной помощью, — по удостоверению комиссии.") },
  returned: { name: b("Re-import", "Re-import", "Реимпорт"), row: b("Re-import (exported before)", "Re-import (exported before)", "Реимпорт (ранее вывезенные товары)"),
    body: b("customs, on the export declaration", "customs, on the export declaration", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "The export declaration's number", "Номер экспортной декларации"),
    law: b("EAEU Customs Code, Chapter 29 (the re-import procedure)", "EAEU Customs Code, Chapter 29 (the re-import procedure)", "ТК ЕАЭС, гл. 29 (таможенная процедура реимпорта)"),
    hint: b("Goods exported from the Union before and brought back unchanged, within the procedure's terms.", "Goods exported from the Union before and brought back unchanged, within the procedure's terms.", "Товары, вывезенные ранее из Союза и ввезенные обратно в установленный срок в неизменном состоянии: без ввозных пошлин и налогов.") },
  repaired: { name: b("Goods returned after processing abroad", "Goods returned after processing abroad", "Товары после переработки вне таможенной территории"), row: b("Returned after processing abroad", "Returned after processing abroad", "Возвращено после ремонта за рубежом"),
    body: b("customs, on the export declaration", "customs, on the export declaration", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "The export declaration's number", "Номер экспортной декларации"),
    law: b("EAEU Customs Code, Chapter 23 (processing outside the customs territory)", "EAEU Customs Code, Chapter 23 (processing outside the customs territory)", "ТК ЕАЭС, гл. 23 (переработка вне таможенной территории)"),
    hint: b("Goods exported for repair or processing: duty only on the value the processing added.", "Goods exported for repair or processing: duty only on the value the processing added.", "Товары, вывезенные для ремонта или переработки: пошлина только на стоимость операций по переработке.") },
};
/** A basis's name inside a sentence ("the military exemption", "goods returned"); one led by a body's initials stays. */
export const inSentence = (x: string) => (/^[A-Z]{2,}/.test(x) ? x : `${x.charAt(0).toLowerCase()}${x.slice(1)}`);
/** The bases that read an export declaration: its day is the export's, before the file. */
export const RETURNED: DutyBasis[] = ["returned", "repaired"];
