import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import { type Cite, cite, citeText } from "./law";
import { CARRIAGE_TYPES } from "./catalog";
import type { AgencyPath, DocType, Org, Outcome, Shipment } from "./types";

import { ruOf } from "../i18n";
// Every desk on Sila as data (docs/build/STAGE-B-PLAN.md §2): the six bodies that act on a file before the goods arrive,
// one model for each. A desk's record says what it reads, the plans its law gives for the goods on arrival, the rules
// that choose one (first that applies), the checks Sila runs on its documents for the trade, its decisions in its own
// terms and which of them end its part, and where its law lets the goods in. agency.ts runs any desk from its record,
// with one vocabulary of rule conditions and checks; a desk's law is in its citations.
//
// PAFN: Ministerial Resolution 6/2023 on imported food. PAI: the Kuwait Conformity Assurance Scheme (KUCAS). PAAF: the
// GCC veterinary quarantine law and Decree 151/2015 (animals and their products), the GCC agricultural quarantine law
// (plants). The Ministry of Health: Resolution 340/2025 (medicines, health and cosmetic products, medical devices). The
// Environment Public Authority: Law 42/2014 and its chemical release procedure. CITRA: Decision 153/2021 (type approval).

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

const art6 = (...a: string[]): Cite[] => cite("pafn-res-6-2023", ...a);
const ks = (...sec: string[]) => cite("kucas-guidelines", ...sec);
const vet = (...a: string[]) => cite("gcc-vet-quarantine", ...a);
const vetReg = (...a: string[]) => cite("kw-decree-151-2015", ...a);
const agri = (...a: string[]) => cite("gcc-agri-quarantine", ...a);
const moh = (...a: string[]) => cite("moh-340-2025", ...a);
const epa = (...a: string[]) => cite("kw-law-42-2014", ...a);
const epaRelease = cite("epa-chem-release");
const citra = (...a: string[]) => cite("citra-153-2021", ...a);

/** A rule for the plan, as the desk's law reads: what brings it in, what follows, where it is written. */
export type PlanRule = { when: Bi; then: Bi; cite: Cite[]; basis: Bi };
/**
 * A step of the plan: the condition that brings it in (`if`, from agency.ts's vocabulary), and, for a step agency.ts
 * builds from its data alone, the plan it sets. `path` none: the goods can't come in. `set`: the rule fixes the plan;
 * otherwise it is the default, and `alt` the other plan the law allows where `altWhen` says.
 */
export type Step = {
  if: string; rule: PlanRule;
  path?: AgencyPath; alt?: AgencyPath; set?: boolean; required?: Bi; altWhen?: { text: Bi; cite: Cite[] };
};
/** A check Sila runs on one of the desk's documents for the trade: its kind (agency.ts), the document, and its law. */
export type DeskCheck = { kind: "pafn" | "pai" | "in-force" | "before-shipping" | "lines-give" | "covers-batches" | "covers-models" | "on-file" | "entry"; doc?: DocType; label: Bi; cite: Cite[] };

export type Desk = {
  scheme: "food" | "conformity" | "quarantine" | "medicines" | "chemicals" | "telecom";
  /** its desk, by what it does */
  desk: Bi;
  /** one account, several views: each view's numbers in the tariff */
  views?: { id: string; name: Bi; numbers: number[] }[];
  /** the documents it reads besides the invoice and the packing list (gov.ts: what goes to it) */
  uses: DocType[];
  /** the certificates and approvals it reads on the file, shown with its approvals */
  certificates: DocType[];
  /** the plans it may make for the goods on arrival, in its own words */
  paths: Partial<Record<AgencyPath, Bi>>;
  /** what the plan on documents means for the importer */
  onDocuments: Bi;
  /** a plan on documents still needs a day and place (the food inspection is at the port either way) */
  bookOnDocuments: boolean;
  /** its decisions in its own terms; `final`: the decision ends its part (a hold or a release to the warehouse doesn't) */
  outcomes: Partial<Record<Outcome, { name: Bi; final: boolean }>>;
  /** its rules provide precautionary measures on products */
  measures: boolean;
  /** goods the tariff lists under a decree it administers are its, whatever their line says */
  decreeLines: boolean;
  /** the steps of its plan, in the order its law applies them */
  plan: Step[];
  /** what it does on every consignment, whatever the plan */
  always?: { text: Bi; cite: Cite[] }[];
  /** its checks on the documents, for the trade, before the goods arrive */
  checks: DeskCheck[];
  /** where it decides, after the declaration, and what it takes there */
  decides: (o: Pick<Org, "short"> & { name?: Bi }, s: Shipment) => Bi;
};

const rule = (when: Bi, then: Bi, cs: Cite[]): PlanRule => ({ when, then, cite: cs, basis: citeText(cs) });
/** an agency as a sentence names it: in full, with the abbreviation it goes by */
const called = (o: { name?: Bi; short: Bi }) => (!o.name || o.short.en === o.name.en || o.short.en.includes("(") ? o.short : { en: `${o.name.en} (${o.short.en})`, ar: o.name.ar });

const RELEASED = b("Released", "أُفرج عنها", "Выпущено");
const REFUSED = b("Refused", "مرفوضة", "Отклонено");
const SAMPLED = b("Samples for the lab; goods held until the results", "عينات للمختبر، وتُحجز البضاعة حتى ظهور النتائج", "Пробы в лабораторию; товары задерживаются до получения результатов");

/** A body's ban, from its circular: the goods can't come in (any desk whose circulars carry measures). */
const banStep = (body: Bi, then: Bi, cs: Cite[]): Step => ({ if: "ban", rule: rule(b(`A ${body.en} ban covers the goods or their origin`, `قرار حظر من ${body.ar} يشمل البضاعة أو منشأها`, `Запрет ${ruOf(body)} распространяется на товары или их происхождение`), then, cs) });
/** A body's measure sampling every consignment of the goods. */
const everyStep = (body: Bi, cs: Cite[]): Step => ({ if: "every-sampled", path: "sample", set: true, required: SAMPLED,
  rule: rule(b(`A ${body.en} measure has every consignment of the goods sampled`, `إجراء من ${body.ar} يقضي بسحب عينات من كل إرسالية من هذه البضاعة`, `По мере ${ruOf(body)} от каждой партии этих товаров отбираются пробы`), SAMPLED, cs) });

export const DESK: Record<string, Desk> = {
  pafn: {
    scheme: "food", desk: b("Food release", "إفراج الأغذية", "Выпуск продовольствия"),
    uses: ["COO", "HEALTH", "HALAL", "VET", "COA", "FREESALE", "FUMIGATION", "PHYTO", "FOOD", "DO"],
    certificates: ["HEALTH", "HALAL", "PHYTO", "COO"], bookOnDocuments: true, measures: true, decreeLines: false,
    paths: { documents: b("Visual inspection, no samples", "معاينة ظاهرية دون عينات", "Визуальный осмотр, без проб"), sample: SAMPLED },
    onDocuments: b("A visual inspection on arrival, with no samples.", "معاينة ظاهرية عند الوصول دون عينات.", "Визуальный осмотр по прибытии, без отбора проб."),
    outcomes: {
      released: { name: RELEASED, final: true },
      temporary: { name: b("Released under undertaking, pending the results", "إفراج مؤقت بتعهد حتى ظهور النتائج", "Выпущено под обязательство до получения результатов"), final: false },
      retest: { name: b("Re-test within 15 days", "إعادة الفحص خلال 15 يوماً", "Повторное испытание в течение 15 дней"), final: false },
      reexport: { name: b("Refused: re-export within 30 days", "مرفوضة: إعادة التصدير خلال 30 يوماً", "Отклонено: обратный вывоз в течение 30 дней"), final: true },
      destroy: { name: b("Refused: destruction", "مرفوضة: الإتلاف", "Отклонено: уничтожение"), final: true },
    },
    plan: [
      { if: "pafn-ban", rule: rule(b("A PAFN ban or precautionary prohibition covers the goods or their origin", "قرار حظر أو حظر احترازي من الهيئة يشمل البضاعة أو منشأها", "Запрет или запретительная мера предосторожности PAFN распространяется на товары или их происхождение"), b("Not admitted: the consignment is re-exported", "لا تُقبل: يعاد تصدير الإرسالية", "Не допускается: партия подлежит обратному вывозу"), art6("5", "57", "58")) },
      { if: "pafn-every", rule: rule(b("A PAFN measure has every consignment of the goods sampled", "إجراء من الهيئة يقضي بسحب عينات من كل إرسالية من هذه البضاعة", "По мере PAFN от каждой партии этих товаров отбираются пробы"), b("Samples for the lab; the food held until the results", "عينات للمختبر، ويُتحفظ على الغذاء حتى ظهور النتائج", "Пробы в лабораторию; продовольствие задерживается до получения результатов"), art6("6", "32", "34")) },
      { if: "pafn-high", rule: rule(b("The food is imported for the first time, or its record shows repeated non-compliance", "الغذاء مستورد لأول مرة، أو يبين سجله تكرار عدم المطابقة", "Продукт ввозится впервые, или по нему есть повторные несоответствия"), b("High risk whatever the food: strict control and further documents; samples for the lab; the food held until the results", "عالي الخطورة أياً كان نوعه: إجراءات مشددة ووثائق إضافية، وعينات للمختبر، ويُتحفظ عليه حتى ظهور النتائج", "Высокий риск независимо от продукта: строгий контроль и дополнительные документы; пробы в лабораторию; продовольствие задерживается до получения результатов"), art6("6", "34", "49")) },
      { if: "pafn-high", rule: rule(b("Meat of all kinds, poultry, birds, fish, dairy, and their products", "اللحوم بأنواعها والدواجن والطيور والأسماك والألبان ومنتجاتها", "Мясо всех видов, птица, рыба, молочные продукты и продукты из них"), b("High-risk food: samples for the lab after the visual inspection; the food held until the results", "أغذية عالية الخطورة: عينات للمختبر بعد الفحص الظاهري، ويُتحفظ عليها حتى ظهور النتائج", "Продовольствие высокого риска: пробы в лабораторию после визуального осмотра; продовольствие задерживается до получения результатов"), art6("1", "34", "49")) },
      { if: "pafn-default", rule: rule(b("Any other food", "أي غذاء آخر", "Любое другое продовольствие"), b("Samples for the lab after the visual inspection, or the visual inspection alone where the risk programme of the Public Authority for Food and Nutrition (PAFN) for the food provides for it", "عينات للمختبر بعد الفحص الظاهري، أو الاكتفاء بالفحص الظاهري حيث ينص على ذلك برنامج الهيئة لدرجة خطورة الغذاء", "Пробы в лабораторию после визуального осмотра или только визуальный осмотр, если это предусматривает программа рисков Государственного управления по продовольствию и питанию (PAFN) для этого продукта"), art6("1", "32", "34", "35")) },
    ],
    checks: [{ kind: "pafn", label: b("Resolution 6/2023's documents", "مستندات القرار 6/2023", "Документы по Постановлению 6/2023"), cite: art6("15", "19", "54") }],
    // (Art. 18 items 6–7: the original health certificate, and the halal certificate where the goods need one)
    decides: (o, s) => { const halal = s.checklist.some((i) => i.type === "HALAL"); return { en: `${called(o).en} decides on the declaration in its own system; its Imported Food Department takes the original health${halal ? " and halal" : ""} certificates.`, ar: `تبتّ ${called(o).ar} في البيان في نظامها، وتتسلّم إدارة الأغذية المستوردة فيها أصول الشهادات الصحية${halal ? " وشهادات الحلال" : ""}.`, ru: `${ruOf(called(o))} принимает решение по декларации в своей системе; его отдел импортного продовольствия принимает оригиналы санитарного${halal ? " и халяльного" : ""} сертификатов.` }; },
  },

  pai: {
    scheme: "conformity", desk: b("Kuwait Conformity Assessment Scheme (KUCAS)", "نظام الكويت لتقييم المطابقة (KUCAS)", "Схема оценки соответствия Кувейта (KUCAS)"),
    uses: ["KTIR", "GTEC", "COC", "INSPECTION"],
    certificates: ["KTIR", "COO"], bookOnDocuments: false, measures: false, decreeLines: true,
    paths: { documents: b("Clearance on the inspection report", "إفراج على تقرير الفحص", "Выпуск по отчету об инспекции"), inspection: b("Technical inspection at the point of entry", "فحص فني في المنفذ", "Техническая инспекция в пункте ввоза"), sample: b("Inspection and samples for the lab", "فحص وعينات للمختبر", "Инспекция и пробы в лабораторию") },
    onDocuments: b("Released on the inspection report, unless picked for a check.", "يُفرج عنها على تقرير الفحص ما لم تُختر للفحص.", "Выпускается по отчету об инспекции, если не выбрано для проверки."),
    outcomes: {
      released: { name: RELEASED, final: true },
      temporary: { name: b("Released under undertaking, pending the tests", "إفراج مؤقت بتعهد حتى انتهاء الاختبارات", "Выпущено под обязательство до получения результатов испытаний"), final: false },
      retest: { name: b("Further testing", "اختبارات إضافية", "Дополнительные испытания"), final: false },
      reexport: { name: b("Refused: re-export within 2 weeks", "مرفوضة: إعادة التصدير خلال أسبوعين", "Отклонено: обратный вывоз в течение 2 недель"), final: true },
    },
    plan: [
      { if: "pai-gmark", rule: rule(b("Low-voltage goods on List 2 without a valid G-mark certificate", "سلع جهد منخفض في القائمة 2 دون شهادة علامة G سارية", "Низковольтные товары из Списка 2 без действующего сертификата знака G"), b("Technical inspection at the point of entry: they can't be placed on the market", "فحص فني في المنفذ: لا يجوز طرحها في السوق", "Техническая инспекция в пункте ввоза: их нельзя выпускать на рынок"), cite("gso-lvd")) },
      { if: "pai-fails", rule: rule(b("The inspection report fails a check", "تقرير الفحص لا يجتاز فحصاً", "Отчет об инспекции не проходит проверку"), b("Local procedures: technical inspection, and a sample tested in the laboratory of the Public Authority for Industry (PAI)", "الإجراءات المحلية: فحص فني، وعينة تُختبر في مختبر الهيئة", "Местные процедуры: техническая инспекция и испытание пробы в лаборатории Государственного управления промышленности (PAI)"), ks("1", "2", "4")) },
      { if: "pai-no-report", rule: rule(b("No inspection report from a PAI-approved body, or one not yet checkable", "لا تقرير فحص من جهة معتمدة لدى الهيئة، أو تقرير لم يكتمل فحصه", "Нет отчета об инспекции от органа, одобренного PAI, или его пока нельзя проверить"), b("Local procedures: technical inspection at the point of entry", "الإجراءات المحلية: فحص فني في المنفذ", "Местные процедуры: техническая инспекция в пункте ввоза"), ks("1", "3", "4")) },
      { if: "pai-in-order", rule: rule(b("Inspection report in order", "تقرير الفحص سليم", "Отчет об инспекции в порядке"), b("Clearance Approval on the report; samples where the risk assessment system of the Public Authority for Industry (PAI) selects the consignment: frequently for process products, from time to time for others", "موافقة إفراج على التقرير؛ وعينات حيث يختار نظام تقييم المخاطر لدى الهيئة الإرسالية: كثيراً لمنتجات التصنيع على دفعات، ومن حين لآخر لغيرها", "Разрешение на выпуск по отчету; пробы, если система оценки рисков Государственного управления промышленности (PAI) выбирает партию: часто для продукции технологического процесса, выборочно для прочей"), ks("3", "4")) },
    ],
    always: [{ text: b("Customs refers the consignment to the Conformity Unit of the Public Authority for Industry (PAI); its Certificate of Conformity or Clearance Approval comes before final customs clearance", "تحيل الجمارك الإرسالية إلى وحدة المطابقة بالهيئة؛ وشهادة المطابقة أو موافقة الإفراج شرط للإفراج الجمركي النهائي", "Таможня направляет партию в отдел соответствия Государственного управления промышленности (PAI); его сертификат соответствия или разрешение на выпуск предшествует окончательному таможенному оформлению"), cite: ks("4") }],
    checks: [{ kind: "pai", label: b("The inspection report", "تقرير الفحص", "Отчет об инспекции"), cite: ks("1", "3", "4") }],
    // (KUCAS §4: on the application made on PAI's portal with the declaration's details, the inspection report's and the undertakings)
    decides: (o) => ({ en: `${called(o).en} decides in its own system on the application made on its portal with the declaration's details.`, ar: `تبتّ ${called(o).ar} في نظامها في الطلب المقدَّم على بوابتها ببيانات البيان الجمركي.`, ru: `${ruOf(called(o))} принимает решение в своей системе по заявке, поданной на его портале с данными декларации.` }),
  },

  paaf: {
    scheme: "quarantine", desk: b("Veterinary and agricultural quarantine", "الحجر البيطري والزراعي", "Ветеринарный и сельскохозяйственный карантин"),
    views: [{ id: "veterinary", name: b("Veterinary quarantine", "الحجر البيطري", "Ветеринарный карантин"), numbers: [1, 24] }, { id: "agricultural", name: b("Agricultural quarantine", "الحجر الزراعي", "Сельскохозяйственный карантин"), numbers: [26] }],
    uses: ["COO", "PHYTO", "PAAF", "VET", "FUMIGATION", "HEALTH", "CITES", "MASTER"],
    certificates: ["PAAF", "VET", "PHYTO", "COO", "CITES", "MASTER"], bookOnDocuments: true, measures: true, decreeLines: false,
    paths: {
      quarantine: b("Held in the veterinary quarantine for observation and tests", "الحجز في المحجر البيطري للمراقبة والفحوص", "Содержится в ветеринарном карантине для наблюдения и испытаний"),
      sample: SAMPLED,
      inspection: b("Inspection at the point of entry", "التفتيش في نقطة الدخول", "Досмотр в пункте ввоза"),
    },
    onDocuments: b("Inspected at the point of entry.", "تُفتَّش في نقطة الدخول.", "Досмотрено в пункте ввоза."),
    outcomes: {
      released: { name: RELEASED, final: true },
      quarantine: { name: b("Held in quarantine for the incubation period", "محجوزة في المحجر طوال فترة الحضانة", "Содержится в карантине на инкубационный период"), final: false },
      treat: { name: b("Treatment within a week", "المعالجة خلال أسبوع", "Обработка в течение недели"), final: false },
      reexport: { name: b("Refused: returned at the importer's cost", "مرفوضة: تُعاد على نفقة المستورد", "Отклонено: возврат за счет импортера"), final: true },
      destroy: { name: b("Refused: destruction", "مرفوضة: الإعدام", "Отклонено: уничтожение"), final: true },
    },
    plan: [
      banStep(b("PAAF", "الهيئة", "PAAF"), b("Not admitted: the consignment is returned, or destroyed where it can't be", "لا تُقبل: تُعاد الإرسالية، أو تُعدم إن تعذّرت إعادتها", "Не допускается: партия возвращается или, если это невозможно, уничтожается"), [...vetReg("9"), ...agri("18")]),
      { if: "live-animals", path: "quarantine", set: true, required: b("Held in the veterinary quarantine for observation and the necessary tests, for the period on the import permit", "الحجز في المحجر البيطري للمراقبة والفحوص اللازمة، طوال المدة المحددة في إذن الاستيراد", "Содержится в ветеринарном карантине для наблюдения и необходимых испытаний в течение срока, указанного в разрешении на ввоз"),
        rule: rule(b("Live animals", "الحيوانات الحية", "Живые животные"), b("Held in the veterinary quarantine for observation and tests, for the period on the import permit", "تُحجز في المحجر البيطري للمراقبة والفحوص، طوال المدة المحددة في إذن الاستيراد", "Содержатся в ветеринарном карантине для наблюдения и испытаний в течение срока, указанного в разрешении на ввоз"), [...vetReg("7"), ...vet("4", "8")]) },
      { if: "germplasm", path: "sample", set: true, required: SAMPLED,
        rule: rule(b("Semen, embryos and hatching eggs", "السائل المنوي والأجنة وبيض التفريخ", "Сперма, эмбрионы и инкубационные яйца"), SAMPLED, vet("16", "17")) },
      everyStep(b("PAAF", "الهيئة", "PAAF"), agri("21")),
      { if: "default", path: "inspection", alt: "sample", required: b("Declared and inspected at the point of entry, or at its destination under seal", "يُفصح عنها وتُفتَّش في نقطة الدخول، أو في وجهتها النهائية وهي مختومة", "Декларируется и досматривается в пункте ввоза или в месте назначения под пломбой"),
        altWhen: { text: b("where the inspection finds a pest or a sign of disease", "حيث يكشف التفتيش آفة أو علامة مرض", "если досмотр выявляет вредителя или признак болезни"), cite: [...agri("18", "21"), ...vet("8")] },
        rule: rule(b("Any other animal product, feed, plant or plant product", "أي منتج حيواني أو علف أو نبات أو منتج نباتي آخر", "Любая другая продукция животного происхождения, корма, растения или продукция растительного происхождения"), b("Inspected at the point of entry, or at its destination under seal; samples where the inspection finds cause", "تُفتَّش في نقطة الدخول أو في وجهتها النهائية وهي مختومة؛ وتُسحب عينات حيث يكشف التفتيش سبباً", "Досматривается в пункте ввоза или в месте назначения под пломбой; пробы, если досмотр дает основание"), [...agri("17", "18", "21"), ...vet("5")]) },
    ],
    always: [{ text: b("The consignment declared on arrival and its documents checked against it: the import permit, and the exporting country's veterinary or phytosanitary certificate", "الإفصاح عن الإرسالية عند وصولها ومطابقة مستنداتها لها: إذن الاستيراد، والشهادة البيطرية أو شهادة الصحة النباتية من بلد التصدير", "Партия декларируется по прибытии, и ее документы сверяются с ней: разрешение на ввоз и ветеринарный или фитосанитарный сертификат страны-экспортера"), cite: [...vet("5"), ...agri("17")] }],
    checks: [
      { kind: "in-force", doc: "PAAF", label: b("Import permit in force when the goods arrive", "إذن الاستيراد ساري عند وصول البضاعة", "Разрешение на ввоз действует на момент прибытия товаров"), cite: [...vetReg("2"), ...agri("15")] },
      { kind: "before-shipping", doc: "VET", label: b("Veterinary health certificate issued before the goods shipped", "الشهادة الصحية البيطرية صادرة قبل شحن البضاعة", "Ветеринарный сертификат выдан до отгрузки товаров"), cite: vet("5") },
      { kind: "before-shipping", doc: "PHYTO", label: b("Phytosanitary certificate issued before the goods shipped", "شهادة الصحة النباتية صادرة قبل شحن البضاعة", "Фитосанитарный сертификат выдан до отгрузки товаров"), cite: agri("15") },
      { kind: "entry", label: b("Live animals enter at a post with a veterinary quarantine", "الحيوانات الحية تدخل من منفذ فيه محجر بيطري", "Живые животные ввозятся через пост с ветеринарным карантином"), cite: vetReg("5") },
    ],
    decides: (o) => ({ en: `${called(o).en} decides at the point of entry in its own system: its veterinary or agricultural quarantine releases the goods on the import permit and the exporting country's certificate.`, ar: `تبتّ ${called(o).ar} في نقطة الدخول في نظامها: يُفرج حجرها البيطري أو الزراعي عن البضاعة على إذن الاستيراد وشهادة بلد التصدير.`, ru: `${ruOf(called(o))} принимает решение в пункте ввоза в своей системе: его ветеринарный или сельскохозяйственный карантин выпускает товары по разрешению на ввоз и сертификату страны-экспортера.` }),
  },

  moh: {
    scheme: "medicines", desk: b("Drug and medical products release", "إفراج الأدوية والمنتجات الطبية", "Выпуск лекарств и медицинской продукции"),
    uses: ["COO", "MOH", "COA", "FREESALE", "RELREQ"],
    certificates: ["COA", "RELREQ", "COO", "FREESALE"], bookOnDocuments: false, measures: false, decreeLines: false,
    paths: {
      sample: b("Release to the licensed warehouse; samples for the permission to circulate", "الإفراج إلى المستودع المرخص، وعينات لتصريح التداول", "Выпуск на лицензированный склад; пробы для разрешения на оборот"),
      inspection: b("Release to the licensed warehouse; visual examination for the permission to circulate", "الإفراج إلى المستودع المرخص، وفحص ظاهري لتصريح التداول", "Выпуск на лицензированный склад; визуальный осмотр для разрешения на оборот"),
      documents: b("Release and permission to circulate together", "الإفراج وتصريح التداول معاً", "Выпуск и разрешение на оборот одновременно"),
    },
    onDocuments: b("Released and permitted to circulate together, with no examination.", "يُفرج عنها ويُصرَّح بتداولها معاً دون فحص.", "Выпущено и допущено к обороту одновременно, без осмотра."),
    outcomes: {
      released: { name: b("Released to the licensed warehouse", "أُفرج عنها إلى المستودع المرخص", "Выпущено на лицензированный склад"), final: false },
      circulation: { name: b("Permitted to circulate", "صُرّح بتداولها", "Разрешено к обороту"), final: true },
      reexport: { name: b("Refused: re-export", "مرفوضة: إعادة التصدير", "Отклонено: обратный вывоз"), final: true },
      destroy: { name: b("Refused: destruction", "مرفوضة: الإتلاف", "Отклонено: уничтожение"), final: true },
    },
    plan: [
      banStep(b("Ministry of Health", "وزارة الصحة", "Министерство здравоохранения"), b("Not released: the products are re-exported or destroyed", "لا يُفرج عنها: تُعاد المنتجات أو تُتلف", "Не выпущено: продукция подлежит обратному вывозу или уничтожению"), moh("16", "17")),
      { if: "repeat-batch", path: "inspection", alt: "sample", required: b("Release to the licensed warehouse; a visual examination of the samples for the permission to circulate", "الإفراج إلى المستودع المرخص، وفحص ظاهري للعينات لتصريح التداول", "Выпуск на лицензированный склад; визуальный осмотр проб для разрешения на оборот"),
        altWhen: { text: b("where the Administration finds a laboratory examination needed", "حيث ترى الإدارة لزوم الفحص المخبري", "если Управление сочтет необходимым лабораторное исследование"), cite: moh("4") },
        rule: rule(b("A product the importer has imported before: a repeat batch", "منتج سبق أن استورده المستورد: تشغيلة متكررة", "Продукт, который импортер ввозил ранее: повторная партия"), b("Release to the licensed warehouse; a visual examination alone may suffice for the permission to circulate", "الإفراج إلى المستودع المرخص؛ ويجوز الاكتفاء بالفحص الظاهري لتصريح التداول", "Выпуск на лицензированный склад; для разрешения на оборот может быть достаточно визуального осмотра"), moh("4")) },
      { if: "devices", path: "inspection", alt: "documents", required: b("Release to the licensed warehouse; a visual examination for the permission to circulate", "الإفراج إلى المستودع المرخص، وفحص ظاهري لتصريح التداول", "Выпуск на лицензированный склад; визуальный осмотр для разрешения на оборот"),
        altWhen: { text: b("where the Administration finds the device needs no visual or laboratory examination and no samples", "حيث ترى الإدارة أن الجهاز لا يحتاج فحصاً ظاهرياً أو مخبرياً ولا عينات", "если Управление сочтет, что изделию не нужны визуальный осмотр, лабораторное исследование и пробы"), cite: moh("5") },
        rule: rule(b("Medical devices, supplies and consumables", "الأجهزة والمستلزمات والمستهلكات الطبية", "Медицинские изделия, принадлежности и расходные материалы"), b("Release to the licensed warehouse and a visual examination; release and permission to circulate together where the device needs no examination", "الإفراج إلى المستودع المرخص وفحص ظاهري؛ والإفراج وتصريح التداول معاً حيث لا يحتاج الجهاز فحصاً", "Выпуск на лицензированный склад и визуальный осмотр; выпуск и разрешение на оборот одновременно, если изделию осмотр не нужен"), moh("4", "5")) },
      { if: "default", path: "sample", alt: "inspection", required: b("Release to the licensed warehouse; samples with the reference standards and reagents for the permission to circulate", "الإفراج إلى المستودع المرخص، وعينات مع المواد المرجعية والكواشف لتصريح التداول", "Выпуск на лицензированный склад; пробы со стандартными образцами и реактивами для разрешения на оборот"),
        altWhen: { text: b("for costly products or small quantities, where the Administration finds a visual examination enough", "للمنتجات مرتفعة الثمن أو الكميات الصغيرة، حيث ترى الإدارة الفحص الظاهري كافياً", "для дорогостоящей продукции или малых количеств, если Управление сочтет достаточным визуальный осмотр"), cite: moh("4") },
        rule: rule(b("Medicines, health and cosmetic products", "الأدوية والمنتجات الصحية ومستحضرات التجميل", "Лекарства, медицинская и косметическая продукция"), b("Release to the licensed warehouse; samples examined for the permission to circulate, visually or in the laboratory as the product requires", "الإفراج إلى المستودع المرخص، وفحص العينات لتصريح التداول ظاهرياً أو مخبرياً بحسب المنتج", "Выпуск на лицензированный склад; пробы исследуются для разрешения на оборот визуально или в лаборатории, как требует продукт"), moh("4")) },
    ],
    always: [{ text: b("The invoice and documents checked against the registration data before the invoice is released; the goods held in the licensed warehouse, not sold or circulated, until the permission to circulate", "مطابقة الفاتورة والمستندات لبيانات التسجيل قبل الإفراج عن الفاتورة؛ وتبقى البضاعة في المستودع المرخص دون بيع أو تداول حتى تصريح التداول", "Инвойс и документы сверяются с регистрационными данными до выдачи инвойса; товары хранятся на лицензированном складе, не продаются и не поступают в оборот до разрешения на оборот"), cite: moh("4") }],
    checks: [
      { kind: "lines-give", doc: "INV", label: b("Invoice gives each product's batch and its manufacturing and expiry dates", "الفاتورة تذكر تشغيلة كل منتج وتاريخي صنعه وانتهائه", "В инвойсе указаны партия каждого продукта, даты производства и срок годности"), cite: moh("3") },
      { kind: "covers-batches", doc: "COA", label: b("Certificate of analysis covers every batch shipped", "شهادة التحليل تشمل كل تشغيلة مشحونة", "Сертификат анализа охватывает каждую отгруженную партию"), cite: moh("3") },
      { kind: "on-file", doc: "RELREQ", label: b("The agent's undertaking not to circulate the products before permission", "تعهد الوكيل بعدم تداول المنتجات قبل التصريح", "Обязательство агента не пускать продукцию в оборот до разрешения"), cite: moh("3") },
    ],
    decides: (o) => ({ en: `${called(o).en} releases the invoice in its own system once it matches the registration; the goods go to the licensed warehouse and stay there until it permits their circulation.`, ar: `تُفرج ${called(o).ar} عن الفاتورة في نظامها متى طابقت التسجيل؛ وتنقل البضاعة إلى المستودع المرخص وتبقى فيه حتى تصرّح بتداولها.`, ru: `${ruOf(called(o))} выдает инвойс в своей системе, когда он соответствует регистрации; товары поступают на лицензированный склад и остаются там до разрешения на оборот.` }),
  },

  epa: {
    scheme: "chemicals", desk: b("Chemical safety", "السلامة الكيميائية", "Химическая безопасность"),
    // (its chemical release takes the bill of lading with the invoice and the licence: its own published procedure)
    uses: ["CHEM", "SDS", "NODISPOSE", "DGD", ...CARRIAGE_TYPES],
    certificates: ["CHEM", "SDS", "NODISPOSE"], bookOnDocuments: false, measures: false, decreeLines: false,
    paths: {
      documents: b("Release on the licence: the invoice matched to it and signed", "الإفراج على الترخيص: مطابقة الفاتورة له وتوقيعها", "Выпуск по лицензии: инвойс сверяется с ней и подписывается"),
      sample: b("Samples by a qualified company at the inspection site", "عينات تسحبها شركة مؤهلة في موقع المعاينة", "Пробы отбирает квалифицированная компания на месте досмотра"),
    },
    onDocuments: b("Released on the import licence: the authority matches the invoice to it and signs it.", "يُفرج عنها على ترخيص الاستيراد: تطابق الهيئة الفاتورة معه وتوقّعها.", "Выпускается по лицензии на импорт: орган сверяет с ней инвойс и подписывает его."),
    outcomes: { released: { name: RELEASED, final: true }, refused: { name: REFUSED, final: true } },
    plan: [
      banStep(b("Environment Public Authority", "الهيئة العامة للبيئة", "Государственное управление по охране окружающей среды"), b("Not admitted", "لا تُقبل", "Не допускается"), epa("21")),
      everyStep(b("Environment Public Authority", "الهيئة العامة للبيئة", "Государственное управление по охране окружающей среды"), epa("23")),
      { if: "default", path: "documents", alt: "sample", required: b("Released on the import licence: the invoice matched to the licence and signed", "يُفرج عنها على ترخيص الاستيراد: تُطابق الفاتورة مع الترخيص وتُوقَّع", "Выпускается по лицензии на импорт: инвойс сверяется с лицензией и подписывается"),
        altWhen: { text: b("where the authority selects the consignment, and for small quantities: samples taken by a qualified company at the inspection site", "حيث تختار الهيئة الإرسالية، وللكميات الصغيرة: عينات تسحبها شركة مؤهلة في موقع المعاينة", "если орган выбирает партию, а также для малых количеств: пробы отбирает квалифицированная компания на месте досмотра"), cite: [...epa("23"), ...epaRelease] },
        rule: rule(b("Chemicals the import licence lists", "مواد كيميائية يذكرها ترخيص الاستيراد", "Химические вещества, указанные в лицензии на импорт"), b("Released on the licence; samples by a qualified company where the authority selects the consignment", "يُفرج عنها على الترخيص؛ وعينات تسحبها شركة مؤهلة حيث تختار الهيئة الإرسالية", "Выпуск по лицензии; пробы отбирает квалифицированная компания, если орган выбирает партию"), [...epa("23"), ...epaRelease]) },
    ],
    checks: [
      { kind: "in-force", doc: "CHEM", label: b("Import licence in force when the goods arrive", "ترخيص الاستيراد ساري عند وصول البضاعة", "Лицензия на импорт действует на момент прибытия товаров"), cite: [...epa("23"), ...epaRelease] },
      { kind: "on-file", doc: "SDS", label: b("A safety data sheet for each chemical product", "صحيفة بيانات السلامة لكل منتج كيميائي", "Паспорт безопасности на каждый химический продукт"), cite: epaRelease },
    ],
    decides: (o) => ({ en: `${called(o).en} matches the invoice to the import licence and signs it; customs releases on the signed invoice.`, ar: `تطابق ${called(o).ar} الفاتورة مع ترخيص الاستيراد وتوقّعها؛ وتُفرج الجمارك على الفاتورة الموقّعة.`, ru: `${ruOf(called(o))} сверяет инвойс с лицензией на импорт и подписывает его; таможня выпускает по подписанному инвойсу.` }),
  },

  citra: {
    scheme: "telecom", desk: b("Type approval", "اعتماد النوع", "Одобрение типа"),
    uses: ["TYPE", "DOCONF"],
    certificates: ["TYPE", "DOCONF"], bookOnDocuments: false, measures: false, decreeLines: false,
    paths: { documents: b("Release on the type approval", "الإفراج على شهادة اعتماد النوع", "Выпуск по одобрению типа"), sample: b("Samples for testing", "عينات للاختبار", "Пробы для испытаний") },
    onDocuments: b("Released on the type approval.", "يُفرج عنها على شهادة اعتماد النوع.", "Выпускается по одобрению типа."),
    outcomes: { released: { name: RELEASED, final: true }, refused: { name: REFUSED, final: true } },
    plan: [
      banStep(b("CITRA", "الهيئة", "CITRA"), b("Not admitted", "لا تُقبل", "Не допускается"), citra("4", "15")),
      { if: "type-fails", rule: rule(b("The type approval doesn't cover the models, or runs out before the goods arrive", "شهادة اعتماد النوع لا تشمل الطرازات، أو تنتهي قبل وصول البضاعة", "Одобрение типа не охватывает модели или истекает до прибытия товаров"), b("Not admitted until the type is approved: no equipment is imported without its type approval", "لا تُقبل حتى يُعتمد النوع: لا يُستورد جهاز دون شهادة اعتماد نوعه", "Не допускается до одобрения типа: оборудование без одобрения типа не ввозится"), citra("11", "15")) },
      { if: "default", path: "documents", alt: "sample", required: b("Released on the type approval, for every unit of the approved type", "يُفرج عنها على شهادة اعتماد النوع، لكل أجهزة النوع المعتمد", "Выпускается по одобрению типа для каждой единицы одобренного типа"),
        altWhen: { text: b("where CITRA asks for samples to test", "حيث تطلب الهيئة عينات لاختبارها", "если CITRA запрашивает пробы для испытаний"), cite: citra("6") },
        rule: rule(b("Equipment its type approval covers", "أجهزة تشملها شهادة اعتماد النوع", "Оборудование, охваченное его одобрением типа"), b("Released on the type approval; samples where CITRA asks for them", "يُفرج عنها على شهادة اعتماد النوع؛ وعينات حيث تطلبها الهيئة", "Выпускается по одобрению типа; пробы, если их запрашивает CITRA"), citra("6", "11")) },
    ],
    checks: [
      { kind: "covers-models", doc: "TYPE", label: b("Type approval covers the models on the invoice", "شهادة اعتماد النوع تشمل الطرازات الواردة في الفاتورة", "Одобрение типа охватывает модели в инвойсе"), cite: citra("11") },
      { kind: "in-force", doc: "TYPE", label: b("Type approval in force when the goods arrive", "شهادة اعتماد النوع سارية عند وصول البضاعة", "Одобрение типа действует на момент прибытия товаров"), cite: citra("11") },
    ],
    decides: (o) => ({ en: `${called(o).en} decides in its own system on the type approval it issued.`, ar: `تبتّ ${called(o).ar} في نظامها على شهادة اعتماد النوع التي أصدرتها.`, ru: `${ruOf(called(o))} принимает решение в своей системе по выданному им одобрению типа.` }),
  },
};

/** Each desk's plan rules, in the order applied (what a screen lists under "All the rules"). */
export const PLAN_RULES: Record<string, PlanRule[]> = Object.fromEntries(Object.entries(DESK).map(([id, d]) => [id, d.plan.map((x) => x.rule)]));

/** The posts with a veterinary quarantine, where live animals enter (Decree 151/2015, Art. 5). */
export const VET_POSTS = ["airport", "verkhny_lars", "pogranichny", "kani_kurgan", "vladivostok", "spb"];
/** Semen, embryos and hatching eggs: sampled on every consignment (GCC veterinary quarantine law, Art. 16). */
export const GERMPLASM = ["040711", "040719", "051110", "051199"];
/** Medical devices, supplies and consumables (Resolution 340/2025, Art. 4 second, Art. 5). */
export const MEDICAL_DEVICES = ["3005", "3006", "9018", "9019", "9020", "9021", "9022", "9402"];
