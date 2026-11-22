import type { Bi } from "../i18n";
import type { DutyBasis } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * What a shipment may be exempt from duty on, beside what the tariff exempts and the GCC and Arab origins: who decides it
 * (always that body, which tells customs; Sila records its decision with its reference), what its reference is, and the
 * law (GCC Common Customs Law, Section VIII; its Rules of Implementation, Chapter V for charities). `row`: the
 * declaration sheet's line for it.
 */
export const DUTY_BASIS: Record<DutyBasis, { name: Bi; row: Bi; body: Bi; ref: Bi; law: Bi; hint: Bi }> = {
  industry: { name: b("PAI's industrial exemption", "الإعفاء الصناعي", "Промышленное освобождение PAI"), row: b("Industrial exemption (PAI)", "الإعفاء الصناعي (الهيئة العامة للصناعة)", "Промышленное освобождение (PAI)"),
    body: b("the Public Authority for Industry", "الهيئة العامة للصناعة", "Государственное управление промышленности"), ref: b("PAI's reference", "مرجع الهيئة", "Номер PAI"),
    law: b("GCC Unified Industrial Regulation Art. 17(1)", "النظام الموحد للتنظيم الصناعي لدول المجلس، المادة 17(1)", "Единый промышленный регламент ССАГПЗ, ст. 17(1)"),
    hint: b("A licensed plant's machinery, parts and raw materials, under its certificate.", "آلات المصنع المرخّص وقطع غياره وموادّه الأولية، بموجب شهادته.", "Оборудование, запчасти и сырье лицензированного предприятия по его сертификату.") },
  investment: { name: b("KDIPA's investment exemption", "إعفاء هيئة تشجيع الاستثمار المباشر", "Инвестиционное освобождение KDIPA"), row: b("Investment exemption (KDIPA)", "إعفاء الاستثمار (هيئة تشجيع الاستثمار المباشر)", "Инвестиционное освобождение (KDIPA)"),
    body: b("the Kuwait Direct Investment Promotion Authority", "هيئة تشجيع الاستثمار المباشر", "Управление по содействию прямым инвестициям Кувейта"), ref: b("KDIPA's reference", "مرجع الهيئة", "Номер KDIPA"),
    law: b("Law 116/2013; KDIPA Decision 388/2024", "القانون 116/2013؛ قرار الهيئة 388/2024", "Закон 116/2013; Решение KDIPA 388/2024"),
    hint: b("A licensed investment entity's imports, under the incentives KDIPA granted it.", "واردات الكيان الاستثماري المرخّص، بموجب الحوافز التي منحتها الهيئة.", "Ввоз лицензированного инвестиционного предприятия в рамках льгот, предоставленных ему KDIPA.") },
  military: { name: b("The military exemption", "الإعفاء العسكري", "Военное освобождение"), row: b("Military exemption", "الإعفاء العسكري", "Военное освобождение"),
    body: b("the Council of Ministers or the authority it empowers", "مجلس الوزراء أو الجهة المخوّلة", "Совет министров или уполномоченный им орган"), ref: b("The resolution's reference", "مرجع القرار", "Номер постановления"),
    law: b("GCC Common Customs Law Art. 102", "قانون الجمارك الموحد، المادة 102", "Единый таможенный закон ССАГПЗ, ст. 102"),
    hint: b("The armed forces' and internal security forces' imports.", "واردات القوات العسكرية وقوات الأمن الداخلي.", "Ввоз вооруженных сил и сил внутренней безопасности.") },
  diplomatic: { name: b("The diplomatic exemption", "الإعفاء الدبلوماسي", "Дипломатическое освобождение"), row: b("Diplomatic exemption", "الإعفاء الدبلوماسي", "Дипломатическое освобождение"),
    body: b("the Ministry of Foreign Affairs", "وزارة الخارجية", "Министерство иностранных дел"), ref: b("The ministry's reference", "مرجع الوزارة", "Номер министерства"),
    law: b("GCC Common Customs Law Arts. 99–101", "قانون الجمارك الموحد، المواد 99–101", "Единый таможенный закон ССАГПЗ, ст. 99–101"),
    hint: b("Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "واردات البعثات الدبلوماسية والقنصليات والمنظمات الدولية، بشرط المعاملة بالمثل.", "Ввоз дипломатического представительства, консульства или международной организации на условиях взаимности.") },
  charity: { name: b("The charities' exemption", "إعفاء الجمعيات الخيرية", "Освобождение для благотворительных организаций"), row: b("Charities' exemption", "إعفاء الجمعيات الخيرية", "Освобождение для благотворительных организаций"),
    body: b("the Ministry of Social Affairs", "وزارة الشؤون الاجتماعية", "Министерство социальных дел"), ref: b("The ministry's reference", "مرجع الوزارة", "Номер министерства"),
    law: b("GCC Common Customs Law Art. 104; Rules of Implementation Arts. 22–25", "قانون الجمارك الموحد، المادة 104؛ اللائحة التنفيذية، المواد 22–25", "Единый таможенный закон ССАГПЗ, ст. 104; Правила применения, ст. 22–25"),
    hint: b("A registered charity's imports for its work, in its own name, case by case.", "واردات الجمعية الخيرية المسجّلة لعملها، باسمها، كل حالة على حدة.", "Ввоз зарегистрированной благотворительной организации для ее деятельности, на ее имя, в каждом случае отдельно.") },
  returned: { name: b("Goods returned", "البضائع المعادة", "Возвращенные товары"), row: b("Goods returned (exported before)", "بضائع معادة (سبق تصديرها)", "Возвращенные товары (ранее вывезенные)"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "رقم بيان التصدير", "Номер экспортной декларации"),
    law: b("GCC Common Customs Law Art. 105(1)–(2)", "قانون الجمارك الموحد، المادة 105(1)–(2)", "Единый таможенный закон ССАГПЗ, ст. 105(1)–(2)"),
    hint: b("Goods of Kuwaiti origin exported before, or foreign goods re-exported and returned within a year.", "بضائع وطنية المنشأ سبق تصديرها، أو أجنبية أُعيد تصديرها وعادت خلال سنة.", "Товары кувейтского происхождения, вывезенные ранее, или иностранные товары, вывезенные обратно и возвращенные в течение года.") },
  repaired: { name: b("Goods returned after repair", "البضائع المعادة بعد الإصلاح", "Товары, возвращенные после ремонта"), row: b("Returned after repair abroad", "معادة بعد الإصلاح في الخارج", "Возвращено после ремонта за рубежом"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير", "таможня, по экспортной декларации"), ref: b("The export declaration's number", "رقم بيان التصدير", "Номер экспортной декларации"),
    law: b("GCC Common Customs Law Art. 105(3)", "قانون الجمارك الموحد، المادة 105(3)", "Единый таможенный закон ССАГПЗ, ст. 105(3)"),
    hint: b("Goods exported for repair or finishing: duty only on the value the repair added.", "بضائع صُدّرت للإصلاح أو الاستكمال: الرسوم على ما أضافه الإصلاح من قيمة فقط.", "Товары, вывезенные для ремонта или доработки: пошлина только на стоимость, добавленную ремонтом.") },
};
/** A basis's name inside a sentence ("the military exemption", "goods returned"); one led by a body's initials stays. */
export const inSentence = (x: string) => (/^[A-Z]{2,}/.test(x) ? x : `${x.charAt(0).toLowerCase()}${x.slice(1)}`);
/** The bases that read an export declaration: its day is the export's, before the file. */
export const RETURNED: DutyBasis[] = ["returned", "repaired"];
