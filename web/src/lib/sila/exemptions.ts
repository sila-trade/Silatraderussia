import type { Bi } from "../i18n";
import type { DutyBasis } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * What a shipment may be exempt from duty or VAT on, beside what the tariff exempts and the EAEU's preferences: who decides it
 * (always that body, which tells customs; Sila records its decision with its reference), what its reference is, and the
 * law (GCC Common Customs Law, Section VIII; its Rules of Implementation, Chapter V for charities). `row`: the
 * declaration sheet's line for it.
 */
export const DUTY_BASIS: Record<DutyBasis, { name: Bi; row: Bi; body: Bi; ref: Bi; law: Bi; hint: Bi }> = {
  industry: { name: b("PAI's industrial exemption", "الإعفاء الصناعي", "Освобождение от НДС: технологическое оборудование без российских аналогов"), row: b("Industrial exemption (PAI)", "الإعفاء الصناعي (الهيئة العامة للصناعة)", "Освобождение от НДС (заключение Минпромторга)"),
    body: b("the Public Authority for Industry", "الهيئة العامة للصناعة", "Минпромторг России"), ref: b("PAI's reference", "مرجع الهيئة", "Номер заключения Минпромторга"),
    law: b("GCC Unified Industrial Regulation Art. 17(1)", "النظام الموحد للتنظيم الصناعي لدول المجلس، المادة 17(1)", "НК РФ, ст. 150, п. 7; постановление Правительства РФ № 372"),
    hint: b("A licensed plant's machinery, parts and raw materials, under its certificate.", "آلات المصنع المرخّص وقطع غياره وموادّه الأولية، بموجب شهادته.", "Технологическое оборудование, комплектующие и запчасти, аналоги которых в России не производятся, — по заключению Минпромторга.") },
  investment: { name: b("KDIPA's investment exemption", "إعفاء هيئة تشجيع الاستثمار المباشر", "Вклад в уставный капитал"), row: b("Investment exemption (KDIPA)", "إعفاء الاستثمار (هيئة تشجيع الاستثمار المباشر)", "Вклад иностранного учредителя в уставный капитал"),
    body: b("the Kuwait Direct Investment Promotion Authority", "هيئة تشجيع الاستثمار المباشر", "таможенный орган"), ref: b("KDIPA's reference", "مرجع الهيئة", "Номер решения"),
    law: b("Law 116/2013; KDIPA Decision 388/2024", "القانون 116/2013؛ قرار الهيئة 388/2024", "Решение Комиссии Таможенного союза № 130, раздел 7 (тарифные льготы)"),
    hint: b("A licensed investment entity's imports, under the incentives KDIPA granted it.", "واردات الكيان الاستثماري المرخّص، بموجب الحوافز التي منحتها الهيئة.", "Основные средства, вносимые иностранным учредителем в уставный капитал в сроки, установленные учредительными документами.") },
  military: { name: b("The military exemption", "الإعفاء العسكري", "Освобождение для нужд обороны и безопасности"), row: b("Military exemption", "الإعفاء العسكري", "Освобождение для нужд обороны"),
    body: b("the Council of Ministers or the authority it empowers", "مجلس الوزراء أو الجهة المخوّلة", "Правительство Российской Федерации"), ref: b("The resolution's reference", "مرجع القرار", "Номер решения"),
    law: b("GCC Common Customs Law Art. 102", "قانون الجمارك الموحد، المادة 102", "Решение Комиссии Таможенного союза № 130, раздел 7 (тарифные льготы)"),
    hint: b("The armed forces' and internal security forces' imports.", "واردات القوات العسكرية وقوات الأمن الداخلي.", "Товары для нужд обороны и безопасности — по решению Правительства.") },
  diplomatic: { name: b("The diplomatic exemption", "الإعفاء الدبلوماسي", "Дипломатическое освобождение"), row: b("Diplomatic exemption", "الإعفاء الدبلوماسي", "Дипломатическое освобождение"),
    body: b("the Ministry of Foreign Affairs", "وزارة الخارجية", "МИД России"), ref: b("The ministry's reference", "مرجع الوزارة", "Номер подтверждения МИД"),
    law: b("GCC Common Customs Law Arts. 99–101", "قانون الجمارك الموحد، المواد 99–101", "Венская конвенция о дипломатических сношениях, ст. 36"),
    hint: b("Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "واردات البعثات الدبلوماسية والقنصليات والمنظمات الدولية، بشرط المعاملة بالمثل.", "Ввоз дипломатических представительств, консульств и международных организаций на условиях взаимности.") },
  charity: { name: b("The charities' exemption", "إعفاء الجمعيات الخيرية", "Освобождение для благотворительной и гуманитарной помощи"), row: b("Charities' exemption", "إعفاء الجمعيات الخيرية", "Благотворительная и гуманитарная помощь"),
    body: b("the Ministry of Social Affairs", "وزارة الشؤون الاجتماعية", "Комиссия по вопросам международной гуманитарной помощи при Правительстве РФ"), ref: b("The ministry's reference", "مرجع الوزارة", "Номер удостоверения"),
    law: b("GCC Common Customs Law Art. 104; Rules of Implementation Arts. 22–25", "قانون الجمارك الموحد، المادة 104؛ اللائحة التنفيذية، المواد 22–25", "Решение Комиссии Таможенного союза № 130, раздел 7; ФЗ № 135-ФЗ «О благотворительной деятельности»"),
    hint: b("A registered charity's imports for its work, in its own name, case by case.", "واردات الجمعية الخيرية المسجّلة لعملها، باسمها، كل حالة على حدة.", "Товары, признанные гуманитарной или благотворительной помощью, — по удостоверению комиссии.") },
  returned: { name: b("Goods returned", "البضائع المعادة", "Реимпорт"), row: b("Goods returned (exported before)", "بضائع معادة (سبق تصديرها)", "Реимпорт (ранее вывезенные товары)"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "رقم بيان التصدير", "Номер экспортной декларации"),
    law: b("GCC Common Customs Law Art. 105(1)–(2)", "قانون الجمارك الموحد، المادة 105(1)–(2)", "ТК ЕАЭС, гл. 29 (таможенная процедура реимпорта)"),
    hint: b("Goods of Kuwaiti origin exported before, or foreign goods re-exported and returned within a year.", "بضائع وطنية المنشأ سبق تصديرها، أو أجنبية أُعيد تصديرها وعادت خلال سنة.", "Товары, вывезенные ранее из Союза и ввезенные обратно в установленный срок в неизменном состоянии: без ввозных пошлин и налогов.") },
  repaired: { name: b("Goods returned after repair", "البضائع المعادة بعد الإصلاح", "Товары после переработки вне таможенной территории"), row: b("Returned after repair abroad", "معادة بعد الإصلاح في الخارج", "Возвращено после ремонта за рубежом"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "رقم بيان التصدير", "Номер экспортной декларации"),
    law: b("GCC Common Customs Law Art. 105(3)", "قانون الجمارك الموحد، المادة 105(3)", "ТК ЕАЭС, гл. 23 (переработка вне таможенной территории)"),
    hint: b("Goods exported for repair or finishing: duty only on the value the repair added.", "بضائع صُدّرت للإصلاح أو الاستكمال: الرسوم على ما أضافه الإصلاح من قيمة فقط.", "Товары, вывезенные для ремонта или переработки: пошлина только на стоимость операций по переработке.") },
};
/** A basis's name inside a sentence ("the military exemption", "goods returned"); one led by a body's initials stays. */
export const inSentence = (x: string) => (/^[A-Z]{2,}/.test(x) ? x : `${x.charAt(0).toLowerCase()}${x.slice(1)}`);
/** The bases that read an export declaration: its day is the export's, before the file. */
export const RETURNED: DutyBasis[] = ["returned", "repaired"];
