import type { Bi } from "../i18n";
import type { DutyBasis } from "./types";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * What a shipment may be exempt from duty or VAT on, beside what the tariff exempts and the EAEU's preferences: who decides it
 * (always that body, which tells customs; Sila records its decision with its reference), what its reference is, and the
 * law (Customs Union Commission Decision No. 130, the Tax Code, the EAEU Customs Code's procedures). `row`: the
 * declaration sheet's line for it.
 */
export const DUTY_BASIS: Record<DutyBasis, { name: Bi; row: Bi; body: Bi; ref: Bi; law: Bi; hint: Bi }> = {
  industry: { name: b("The VAT exemption for process equipment", "Освобождение от НДС: технологическое оборудование без российских аналогов"), row: b("VAT exemption for process equipment (Minpromtorg)", "Освобождение от НДС (заключение Минпромторга)"),
    body: b("the Ministry of Industry and Trade", "Минпромторг России"), ref: b("Minpromtorg's conclusion number", "Номер заключения Минпромторга"),
    law: b("Tax Code of the Russian Federation, Art. 150(7); Government Decree No. 372", "НК РФ, ст. 150, п. 7; постановление Правительства РФ № 372"),
    hint: b("Process equipment, its components and spare parts with no Russian analogue, on the Ministry's conclusion.", "Технологическое оборудование, комплектующие и запчасти, аналоги которых в России не производятся, — по заключению Минпромторга.") },
  investment: { name: b("The charter capital contribution exemption", "Вклад в уставный капитал"), row: b("Foreign founder's contribution to the charter capital", "Вклад иностранного учредителя в уставный капитал"),
    body: b("customs", "таможенный орган"), ref: b("The decision's number", "Номер решения"),
    law: b("Treaty on the EAEU, Annex 6, point 3(1) (tariff exemptions)", "Договор о ЕАЭС, приложение № 6, п. 3 подп. 1 (тарифные льготы)"),
    hint: b("Fixed assets a foreign founder contributes to the charter capital, within the period the founding documents set.", "Основные средства, вносимые иностранным учредителем в уставный капитал в сроки, установленные учредительными документами.") },
  military: { name: b("The defence and security exemption", "Освобождение для нужд обороны и безопасности"), row: b("Defence and security exemption", "Освобождение для нужд обороны"),
    body: b("the Government of the Russian Federation", "Правительство Российской Федерации"), ref: b("The decision's number", "Номер решения"),
    law: b("Treaty on the EAEU, Annex 6, point 4: the other tariff exemptions the Commission's decisions set", "Договор о ЕАЭС, приложение № 6, п. 4: иные тарифные льготы, установленные решениями Комиссии"),
    hint: b("Goods for defence and security, on the Government's decision.", "Товары для нужд обороны и безопасности — по решению Правительства.") },
  diplomatic: { name: b("The diplomatic exemption", "Дипломатическое освобождение"), row: b("Diplomatic exemption", "Дипломатическое освобождение"),
    body: b("the Ministry of Foreign Affairs of Russia", "МИД России"), ref: b("The Ministry's confirmation number", "Номер подтверждения МИД"),
    law: b("Vienna Convention on Diplomatic Relations, Art. 36", "Венская конвенция о дипломатических сношениях, ст. 36"),
    hint: b("Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "Ввоз дипломатических представительств, консульств и международных организаций на условиях взаимности.") },
  charity: { name: b("The charitable and humanitarian aid exemption", "Освобождение для благотворительной и гуманитарной помощи"), row: b("Charitable and humanitarian aid", "Благотворительная и гуманитарная помощь"),
    body: b("the Government Commission on international humanitarian aid", "Комиссия по вопросам международной гуманитарной помощи при Правительстве РФ"), ref: b("The certificate's number", "Номер удостоверения"),
    law: b("Treaty on the EAEU, Annex 6, point 3(5), (6); Federal Law No. 135-FZ on charitable activity", "Договор о ЕАЭС, приложение № 6, п. 3 подп. 5, 6; ФЗ № 135-ФЗ «О благотворительной деятельности»"),
    hint: b("Goods recognised as humanitarian or charitable aid, under the Commission's certificate.", "Товары, признанные гуманитарной или благотворительной помощью, — по удостоверению комиссии.") },
  returned: { name: b("Re-import", "Реимпорт"), row: b("Re-import (exported before)", "Реимпорт (ранее вывезенные товары)"),
    body: b("customs, on the export declaration", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "Номер экспортной декларации"),
    law: b("EAEU Customs Code, Chapter 31, Arts. 235–237 (the re-import procedure)", "ТК ЕАЭС, гл. 31, ст. 235–237 (таможенная процедура реимпорта)"),
    hint: b("Goods exported from the Union before and brought back unchanged, within the procedure's terms.", "Товары, вывезенные ранее из Союза и ввезенные обратно в установленный срок в неизменном состоянии: без ввозных пошлин и налогов.") },
  repaired: { name: b("Goods returned after processing abroad", "Товары после переработки вне таможенной территории"), row: b("Returned after processing abroad", "Возвращено после ремонта за рубежом"),
    body: b("customs, on the export declaration", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "Номер экспортной декларации"),
    law: b("EAEU Customs Code, Chapter 25, Arts. 176–187 (processing outside the customs territory)", "ТК ЕАЭС, гл. 25, ст. 176–187 (переработка вне таможенной территории)"),
    // (the owner, c86: what happened, what it costs and what to give, in the words of the trade)
    hint: b("The goods went abroad for repair: duty is charged only on the cost of the repair. Give the number and date of the export declaration (export for processing).", "Товар вывозили на ремонт: пошлина — только со стоимости ремонта. Укажите номер и дату экспортной декларации (вывоз на переработку).") },
};
/** A basis's name inside a sentence ("the military exemption", "goods returned"); one led by a body's initials stays. */
export const inSentence = (x: string) => (/^[A-Z]{2,}/.test(x) ? x : `${x.charAt(0).toLowerCase()}${x.slice(1)}`);
/** The bases that read an export declaration: its day is the export's, before the file. */
export const RETURNED: DutyBasis[] = ["returned", "repaired"];
