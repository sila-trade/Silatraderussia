import type { Bi } from "../i18n";
import type { DutyBasis } from "./types";

const b = (en: string, ar: string): Bi => ({ en, ar });

/**
 * What a shipment may be exempt from duty on, beside what the tariff exempts and the GCC and Arab origins: who decides it
 * (always that body, which tells customs; Sila records its decision with its reference), what its reference is, and the
 * law (GCC Common Customs Law, Section VIII; its Rules of Implementation, Chapter V for charities). `row`: the
 * declaration sheet's line for it.
 */
export const DUTY_BASIS: Record<DutyBasis, { name: Bi; row: Bi; body: Bi; ref: Bi; law: Bi; hint: Bi }> = {
  industry: { name: b("PAI's industrial exemption", "الإعفاء الصناعي"), row: b("Industrial exemption (PAI)", "الإعفاء الصناعي (الهيئة العامة للصناعة)"),
    body: b("the Public Authority for Industry", "الهيئة العامة للصناعة"), ref: b("PAI's reference", "مرجع الهيئة"),
    law: b("GCC Unified Industrial Regulation Art. 17(1)", "النظام الموحد للتنظيم الصناعي لدول المجلس، المادة 17(1)"),
    hint: b("A licensed plant's machinery, parts and raw materials, under its certificate.", "آلات المصنع المرخّص وقطع غياره وموادّه الأولية، بموجب شهادته.") },
  investment: { name: b("KDIPA's investment exemption", "إعفاء هيئة تشجيع الاستثمار المباشر"), row: b("Investment exemption (KDIPA)", "إعفاء الاستثمار (هيئة تشجيع الاستثمار المباشر)"),
    body: b("the Kuwait Direct Investment Promotion Authority", "هيئة تشجيع الاستثمار المباشر"), ref: b("KDIPA's reference", "مرجع الهيئة"),
    law: b("Law 116/2013; KDIPA Decision 388/2024", "القانون 116/2013؛ قرار الهيئة 388/2024"),
    hint: b("A licensed investment entity's imports, under the incentives KDIPA granted it.", "واردات الكيان الاستثماري المرخّص، بموجب الحوافز التي منحتها الهيئة.") },
  military: { name: b("The military exemption", "الإعفاء العسكري"), row: b("Military exemption", "الإعفاء العسكري"),
    body: b("the Council of Ministers or the authority it empowers", "مجلس الوزراء أو الجهة المخوّلة"), ref: b("The resolution's reference", "مرجع القرار"),
    law: b("GCC Common Customs Law Art. 102", "قانون الجمارك الموحد، المادة 102"),
    hint: b("The armed forces' and internal security forces' imports.", "واردات القوات العسكرية وقوات الأمن الداخلي.") },
  diplomatic: { name: b("The diplomatic exemption", "الإعفاء الدبلوماسي"), row: b("Diplomatic exemption", "الإعفاء الدبلوماسي"),
    body: b("the Ministry of Foreign Affairs", "وزارة الخارجية"), ref: b("The ministry's reference", "مرجع الوزارة"),
    law: b("GCC Common Customs Law Arts. 99–101", "قانون الجمارك الموحد، المواد 99–101"),
    hint: b("Imports of a diplomatic mission, a consulate or an international organisation, on reciprocity.", "واردات البعثات الدبلوماسية والقنصليات والمنظمات الدولية، بشرط المعاملة بالمثل.") },
  charity: { name: b("The charities' exemption", "إعفاء الجمعيات الخيرية"), row: b("Charities' exemption", "إعفاء الجمعيات الخيرية"),
    body: b("the Ministry of Social Affairs", "وزارة الشؤون الاجتماعية"), ref: b("The ministry's reference", "مرجع الوزارة"),
    law: b("GCC Common Customs Law Art. 104; Rules of Implementation Arts. 22–25", "قانون الجمارك الموحد، المادة 104؛ اللائحة التنفيذية، المواد 22–25"),
    hint: b("A registered charity's imports for its work, in its own name, case by case.", "واردات الجمعية الخيرية المسجّلة لعملها، باسمها، كل حالة على حدة.") },
  returned: { name: b("Goods returned", "البضائع المعادة"), row: b("Goods returned (exported before)", "بضائع معادة (سبق تصديرها)"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير"), ref: b("The export declaration's number", "رقم بيان التصدير"),
    law: b("GCC Common Customs Law Art. 105(1)–(2)", "قانون الجمارك الموحد، المادة 105(1)–(2)"),
    hint: b("Goods of Kuwaiti origin exported before, or foreign goods re-exported and returned within a year.", "بضائع وطنية المنشأ سبق تصديرها، أو أجنبية أُعيد تصديرها وعادت خلال سنة.") },
  repaired: { name: b("Goods returned after repair", "البضائع المعادة بعد الإصلاح"), row: b("Returned after repair abroad", "معادة بعد الإصلاح في الخارج"),
    body: b("customs, on the export declaration", "الجمارك، بموجب بيان التصدير"), ref: b("The export declaration's number", "رقم بيان التصدير"),
    law: b("GCC Common Customs Law Art. 105(3)", "قانون الجمارك الموحد، المادة 105(3)"),
    hint: b("Goods exported for repair or finishing: duty only on the value the repair added.", "بضائع صُدّرت للإصلاح أو الاستكمال: الرسوم على ما أضافه الإصلاح من قيمة فقط.") },
};
/** A basis's name inside a sentence ("the military exemption", "goods returned"); one led by a body's initials stays. */
export const inSentence = (x: string) => (/^[A-Z]{2,}/.test(x) ? x : `${x.charAt(0).toLowerCase()}${x.slice(1)}`);
/** The bases that read an export declaration: its day is the export's, before the file. */
export const RETURNED: DutyBasis[] = ["returned", "repaired"];
