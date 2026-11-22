import { spellOut } from "../spell";
import type { Bi } from "../../i18n";
import { type BodyId, BODY_BY_KGAC, type Cite, cite } from "../law";
import type { DocType, Goods, Milestone, Mode, RuleOwner } from "../types";
import { ANIMAL_FEED, ASBESTOS, BARRED_ANIMALS, HAZARDOUS_WASTE, BEES, CAVIAR, CHEMICAL_PRODUCTS, CHILLED_MEAT, COLD_CHAIN, CONVENTION_PESTICIDES, DRONES, FIREWORKS, FISH_SHRIMP, GMARK_LIST2, GROUND_PEPPER, HALAL_HS,
  HIGH_RISK, IVORY, LIVE_ANIMALS, MEAT_HS, NATURAL_FERTILISERS, PESTICIDES, SOIL, TOBACCO_NICOTINE, VEHICLES } from "./lists";
import type { Trigger } from "./trigger";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

// What the law requires of an import, as data (docs/adr/0025, regulation/README.md): the one place Sila's regulatory
// requirements live. Each requirement says what brings it in (the trigger: the agencies Kuwait's tariff names on a goods
// line, its code, and what the file says of origin and mode), what it asks for (a document, an approval, an inspection,
// a sample, a ban), who gives it and when, what follows when it isn't met, and the articles it rests on.
//
// The tariff names the bodies whose approval a line needs; each body's own law says what it asks and of which goods. A
// requirement fires on the lines the tariff names its body on, within the goods its law covers.
//
// A requirement a party answers with a document on the file carries `ask`: the checklist rule it puts on every file it
// fits (regulation/checklist.ts builds the rules from these; several requirements answered by one document share a
// rule). One whose condition sits on a list the body keeps and Sila doesn't hold (the countries affected by a disease,
// the species CITES lists) says so in `onList`: the body applies it, Sila shows it. Nothing here decides for an agency:
// where the decision is the agency's (an approval, a release), the requirement says so and Sila records the decision
// with the agency's reference.
//
// `basis` says how firmly the corpus backs it: "text" (the article is in the corpus), "list" (an official list Sila holds:
// the tariff's agency and prohibition marks, an agency's published document list), "service" (the agency's own service
// page, which answers only from Kuwait), "secondary" (a reliable secondary source, named in the instrument), "practice"
// (the trade's workflow as Sila's research found it, with no Kuwaiti text behind it; its `ask.source` says where from).
// A screen shows the citation in every case.

export type { Trigger } from "./trigger";

/** The checklist rule a requirement asks: whose document it is and when it is due, how the file names it. */
export type Ask = {
  /** the rule's id: stable, the database and the files' items carry it */
  rule: string;
  owner: RuleOwner;
  due: Milestone;
  note: Bi;
  /** a more specific name than the document's own, where the requirement gives one */
  label?: Bi;
  /** a document no rule requires that helps the goods through: what having it gets the importer */
  optional?: Bi;
  /** the types of goods that stand in for the tariff lines until the file's codes are known */
  goods?: Goods[];
  /** where the rule comes from, when not from the citations (a practice rule) */
  source?: Bi;
  /** the Kuwaiti body that issues the document, for a permit or approval (the item names it, whatever line brought it in) */
  issuer?: BodyId;
  /** the carriages the document is asked for on Sila under, where not every one: by road the temperature records travel
   * with the truck to PAFN at the border and are nothing of Sila's (the owner, 29 October) */
  modes?: Mode[];
};

export type Requirement = {
  id: string;
  body: BodyId;
  when: Trigger;
  kind: "licence" | "registration" | "approval" | "document" | "inspection" | "sampling" | "prohibition" | "hold" | "origin";
  /** what it asks for, as the law puts it */
  what: Bi;
  /** the document on Sila's checklist that answers it, where one does */
  doc?: DocType;
  /** who gives it */
  by?: "exporter" | "importer" | "broker" | "carrier" | "agency" | "customs";
  /** when it is due */
  stage: "before-import" | "before-shipment" | "with-documents" | "on-arrival" | "before-release";
  /** what follows when it isn't met, and where that is written */
  unmet?: { what: Bi; cite: Cite[] };
  cite: Cite[];
  basis: "text" | "list" | "service" | "secondary" | "practice";
  /** the checklist rule that asks for its document */
  ask?: Ask;
  /** the body may lift it for some goods, on the risk it judges, by its own decision: the article that lets it */
  waivable?: Cite[];
  /** it applies where a list the body keeps names the goods or their origin: the body applies it, Sila can't tell */
  onList?: Bi;
  /** a prohibition on goods more than this many years past the year of manufacture the invoice gives (Line.year),
   * counted to the year the goods arrive: Sila decides it once the year is on the invoice */
  maxAge?: number;
};

const R = (id: string, body: BodyId, when: Trigger, kind: Requirement["kind"], what: Bi, stage: Requirement["stage"], citeTo: Cite[], basis: Requirement["basis"], x: Partial<Requirement> = {}): Requirement =>
  ({ id, body, when, kind, what, stage, cite: citeTo, basis, ...x });

const pafn = (...a: string[]) => cite("pafn-res-6-2023", ...a);
const ccl = (...a: string[]) => cite("gcc-ccl", ...a);
const agri = (...a: string[]) => cite("gcc-agri-quarantine", ...a);
const vet = (...a: string[]) => cite("gcc-vet-quarantine", ...a);
const vetReg = (...a: string[]) => cite("kw-decree-151-2015", ...a);
const epa = (...a: string[]) => cite("kw-law-42-2014", ...a);
const tariff = cite("kw-tariff");
/** an agency's approval before release: KGAC's tariff names it on the line (the single window, Cabinet Resolution 73/2015), and customs releases restricted goods only on it (GCC Common Customs Law, Art. 24) */
const release = (body: BodyId, codes: number[], what: Bi, extra: Cite[] = [], basis: Requirement["basis"] = "list", x: Partial<Requirement> = {}): Requirement =>
  R(`${body}-release`, body, { kgac: codes }, "approval", what, "before-release", [...ccl("24"), ...tariff, ...cite("cabinet-73-2015"), ...extra], basis,
    { by: "agency", unmet: { what: b("Customs doesn't release the goods", "لا تفرج الجمارك عن البضاعة"), cite: ccl("24") }, ...x });

/**
 * the approval, licence or permit of a body that licenses before import: the importer obtains it in the body's own
 * system and puts it on the file before the goods ship, where Sila checks it is in force when they arrive. The body has
 * no desk on Sila; its decision is the document.
 */
const approval = (note: Bi): Partial<Requirement> => ({ doc: "AGENCY", ask: { rule: "G-AGENCY", owner: "importer", due: "before_shipping", note } });

// the goods each body's law covers, on the lines the tariff names the body on
/** PAAF's veterinary quarantine: every line the tariff names its Animal Health Department on, and the live animals and fish it names PAAF on (Law 2/2013, Art. 1–2) */
const VET_GOODS: Trigger = { any: [{ kgac: [24] }, { all: [{ kgac: [1] }, { hs: LIVE_ANIMALS }] }] };
const LIVE: Trigger = { all: [{ kgac: [1, 24] }, { hs: LIVE_ANIMALS }] };
/** PAAF's agricultural quarantine: plants, plant products and articles that can harbour pests (Law 19/2009, Art. 2), not chemical products, not the bees Art. 16 provides for */
const PLANT_GOODS: Trigger = { all: [{ kgac: [26] }, { any: [{ not: { hs: CHEMICAL_PRODUCTS } }, { hs: NATURAL_FERTILISERS }] }, { not: { hs: BEES } }] };
/** pesticides PAAF releases (the GCC Pesticides Law, Art. 2–4) */
const PAAF_PESTICIDES: Trigger = { all: [{ kgac: [1, 26] }, { hs: PESTICIDES }] };

export const REQUIREMENTS: Requirement[] = [
  // ---------------------------------------------------------------- customs and the right to import
  R("import-licence", "moci", { always: true }, "licence", b("The importer holds a valid import licence: a Kuwaiti or a company at least 51% Kuwaiti-owned, in the commercial register and the Chamber of Commerce", "أن يحمل المستورد ترخيص استيراد سارياً: كويتياً أو شركة لا تقل نسبة رأس مال الكويتيين فيها عن 51%، مقيداً في السجل التجاري والغرفة"),
    "before-import", cite("kw-law-43-1964", "1", "2"), "text", { by: "importer", unmet: { what: b("Customs may not release the goods; the importer re-exports them within a month", "لا يجوز للجمارك الإفراج عن البضاعة، ويعيد المستورد تصديرها خلال شهر"), cite: cite("kw-law-43-1964", "6") } }),
  R("declaration", "kgac", { always: true }, "document", b("A detailed customs declaration, on the GCC form, filed by the importer or its licensed broker", "بيان جمركي تفصيلي على النموذج الخليجي، يقدمه المستورد أو مخلّصه المرخص"),
    "before-release", ccl("47", "48"), "text", { by: "broker" }),
  R("invoice", "kgac", { always: true }, "document", b("The detailed original invoice with the declaration, stating the goods' origin and certified by the exporter: each line's goods by HS code, quantity, value, packages and gross and net weight. It stands for the certificate of origin (one that doesn't state the origin certified is followed by a certificate), and, where it gives each line's packages and weights, for the packing list", "الفاتورة الأصلية التفصيلية مع البيان، تذكر منشأ البضاعة ومصدّقة من المصدِّر: بضاعة كل بند برمز النظام المنسق وكميتها وقيمتها وطرودها ووزنها القائم والصافي. وتغني عن شهادة المنشأ (وإن لم تذكر المنشأ مصدّقاً تلزم الشهادة)، وعن قائمة التعبئة إذا ذكرت طرود كل بند ووزنه"),
    "with-documents", [...ccl("27"), ...cite("kgac-instr-43-2024")], "text", { doc: "INV", by: "exporter" }),
  // (a certificate of origin only for a duty-free origin: Customs Instruction 43/2024 cancelled it for the rest)
  R("origin-proof", "kgac", { any: [{ origin: "gcc" }, { origin: "arab" }] }, "document", b("Proof of origin under the rules of origin of the agreements in force, for the duty-free entry they give", "إثبات المنشأ وفق قواعد المنشأ في الاتفاقيات النافذة، للإعفاء من الرسوم الذي تمنحه"), "with-documents", [...ccl("25"), ...cite("kgac-instr-43-2024")], "text", { doc: "COO", by: "exporter" }),
  R("restricted", "kgac", { any: [{ kgac: Object.keys(BODY_BY_KGAC).map(Number).filter((n) => n !== 99) }] }, "approval", b("Restricted goods enter only with the approval of the competent authority", "لا تدخل البضائع المقيدة إلا بموافقة الجهة المختصة"),
    "before-release", [...ccl("24"), ...tariff], "text", { by: "agency" }),
  R("prohibited", "kgac", { prohibited: true }, "prohibition", b("Goods the tariff marks as prohibited are not admitted", "لا تُقبل البضائع التي يحظرها التعريف الجمركي"), "before-import", [...ccl("24"), ...tariff], "list",
    { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: ccl("24") } }),
  R("gcc-origin", "kgac", { origin: "gcc" }, "origin", b("Goods of national origin of a GCC State are exempt from duty. A manufactured product counts as national when the value added in the GCC is at least 40% of its final value and GCC citizens own at least 51% of the producing plant, and it comes with a certificate of origin authenticated by the producing State's competent government agency", "تُعفى منتجات دول المجلس الوطنية من الرسوم، ويُعد المنتج المصنع وطنياً إذا لم تقل القيمة المضافة في دول المجلس عن 40% من قيمته النهائية ولم تقل حصة مواطني دول المجلس في ملكية المصنع المنتج عن 51%، وكان مصحوباً بشهادة منشأ مصدقة من الجهة الحكومية المختصة في الدولة المنتجة"),
    "with-documents", [...cite("gcc-uea-1981", "1", "2", "3"), ...ccl("25")], "text", { doc: "COO", by: "exporter", unmet: { what: b("The goods pay the common external tariff's duty", "تخضع البضاعة للرسوم الجمركية للتعرفة الموحدة"), cite: tariff } }),
  R("boycott", "kgac", { country: ["IL"] }, "prohibition", b("Goods of Israeli origin may not be imported into Kuwait", "لا يجوز استيراد بضائع منشؤها إسرائيل إلى الكويت"), "before-import", cite("kw-law-21-1964"), "secondary",
    { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: cite("kw-law-21-1964") } }),
  R("free-zone", "kgac", { origin: "gcc" }, "origin", b("Goods taken out of a free zone are treated as foreign goods, even when made there", "تعامل البضائع الخارجة من المناطق الحرة معاملة البضائع الأجنبية، ولو صنعت فيها"), "with-documents", ccl("85", "88"), "text"),

  // ---------------------------------------------------------------- imported food (PAFN, KGAC agency 2)
  release("pafn", [2], b("PAFN's final release of the food, after its inspection", "الإفراج النهائي من الهيئة العامة للغذاء والتغذية بعد فحصها"), [...pafn("D1"), ...cite("kw-law-112-2013", "12")], "text"),
  R("pafn-prior-approval", "pafn", { kgac: [2] }, "approval", b("PAFN's prior approval to import the food, as its Board sets it", "موافقة مسبقة من الهيئة على الاستيراد على النحو الذي يقرره مجلس إدارتها"), "before-import", pafn("7"), "text", { by: "importer" }),
  R("pafn-registration", "pafn", { kgac: [2] }, "registration", b("The products registered with PAFN, shown by the product registration certificate where PAFN asks for it", "تسجيل المنتجات لدى الهيئة، وإبراز شهادة تسجيلها متى طُلبت"), "before-import", pafn("29"), "text", { by: "importer" }),
  R("pafn-file-number", "pafn", { kgac: [2] }, "registration", b("The importer's file number (computer number) with PAFN's Imported Food Department", "رقم ملف المستورد (رقم الكمبيوتر) لدى إدارة الأغذية المستوردة"), "before-import", [...pafn("1"), ...cite("pafn-arrival-docs", "5")], "text", { by: "importer" }),
  R("pafn-health-cert", "pafn", { kgac: [2] }, "document", b("An original health certificate (paper or electronic) from the official authority of the country of origin or export, issued after production, giving the packages, total weight and production batches, verifiable by its reference or QR code", "شهادة صحية أصلية (ورقية أو إلكترونية) من الجهة الرقابية الرسمية في بلد المنشأ أو التصدير، صادرة بعد الإنتاج، تذكر العبوات والوزن الإجمالي ودفعات الإنتاج، ويمكن التحقق منها برقمها أو رمز QR"),
    "with-documents", pafn("18", "19", "20"), "text", { doc: "HEALTH", by: "exporter", unmet: { what: b("The consignment is seized", "يُحجز على الإرسالية"), cite: pafn("54.3") },
      ask: { rule: "G-HEALTH", owner: "exporter", due: "before_shipping", goods: ["food", "meat"], note: b("Issued by the exporting country's authority", "تصدرها جهة الدولة المصدّرة") } }),
  R("pafn-packing-list", "pafn", { kgac: [2] }, "document", b("A packing list from the exporting food establishment giving, for every item, the packages, their size, net weight, expiry and batch, and the total weight", "قائمة تعبئة صادرة من المنشأة الغذائية المصدرة تذكر لكل صنف عدد العبوات وحجمها والوزن الصافي وتاريخ الصلاحية ورقم التشغيلة، والوزن الإجمالي"),
    "with-documents", pafn("15", "18"), "text", { doc: "PL", by: "exporter", unmet: { what: b("The consignment is seized", "يُحجز على الإرسالية"), cite: pafn("54.1") } }),
  R("pafn-halal-slaughter", "pafn", { all: [{ kgac: [2] }, { hs: MEAT_HS }] }, "document", b("An original halal slaughter certificate from an Islamic body Kuwait accredits, issued after slaughter, on Kuwait's form, giving the quantities and the slaughter dates (day, month and year for chilled meat; month and year for frozen)", "شهادة ذبح حلال أصلية من جهة إسلامية معتمدة لدى الكويت، صادرة بعد الذبح، على النموذج المعتمد، تذكر الكميات وتواريخ الذبح (باليوم والشهر والسنة للمبرد، وبالشهر والسنة للمجمد)"),
    "with-documents", [...pafn("18", "23", "24"), ...cite("pafn-arrival-docs", "12")], "text", { doc: "HALAL", by: "exporter", unmet: { what: b("The consignment is seized", "يُحجز على الإرسالية"), cite: pafn("54.7", "54.8") },
      ask: { rule: "G-HALAL", owner: "exporter", due: "before_shipping", goods: ["meat"], note: b("From an approved halal certifier", "من جهة اعتماد حلال معترف بها") } }),
  R("pafn-halal", "pafn", { all: [{ kgac: [2] }, { hs: HALAL_HS.filter((h) => !MEAT_HS.includes(h)) }] }, "document", b("An original halal certificate from an Islamic body Kuwait accredits, for food made with meat, fats or other ingredients of animal origin", "شهادة حلال أصلية من جهة إسلامية معتمدة لدى الكويت للأغذية التي يدخل في تصنيعها لحوم أو دهون أو مكونات حيوانية"),
    "with-documents", [...pafn("18", "26"), ...cite("pafn-arrival-docs", "13")], "text", { doc: "HALAL", by: "exporter",
      ask: { rule: "G-HALAL", owner: "exporter", due: "before_shipping", goods: ["meat"], note: b("From an approved halal certifier", "من جهة اعتماد حلال معترف بها") } }),
  R("pafn-temperature", "pafn", { all: [{ kgac: [2] }, { hs: COLD_CHAIN }] }, "document", b("Records of the temperature the chilled or frozen food travelled at, paper or electronic, for the whole journey", "سجلات قراءة درجات الحرارة أثناء النقل للأغذية المبردة والمجمدة، ورقية أو إلكترونية، طيلة فترة النقل"),
    "with-documents", pafn("1", "18"), "text", { doc: "TEMP", by: "carrier",
      ask: { rule: "G-TEMP", owner: "agent", due: "before_declaration", goods: ["meat"], modes: ["sea", "air"], note: b("The logger's record of the temperature in the container or hold for the whole journey, from the carrier", "سجل جهاز تسجيل الحرارة في الحاوية أو العنبر طيلة الرحلة، من الناقل") } }),
  R("pafn-fish-permit", "pafn", { all: [{ kgac: [2] }, { hs: FISH_SHRIMP }] }, "approval", b("PAAF's import permit, for fish and shrimp", "إذن استيراد من الهيئة العامة لشئون الزراعة والثروة السمكية للأسماك والروبيان"), "before-import", cite("pafn-arrival-docs", "15"), "list",
    { doc: "PAAF", by: "importer", ask: { rule: "G-PAAF", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "paaf", note: b("PAAF's import permit for the fish or shrimp, before the goods ship", "إذن استيراد من الهيئة العامة للزراعة للأسماك أو الروبيان، قبل شحن البضاعة") } }),
  R("pafn-sudan", "pafn", { all: [{ kgac: [2] }, { hs: GROUND_PEPPER }] }, "document", b("An original certificate from the country of origin that the ground red pepper is free of Sudan I and Para red", "شهادة أصلية من بلد المنشأ بخلو الفلفل الأحمر المطحون من صبغتي السودان والبارا ريد"), "with-documents", cite("pafn-arrival-docs", "16"), "list",
    { doc: "COA", by: "exporter", ask: { rule: "G-COA", owner: "exporter", due: "before_shipping", goods: ["medical"], note: b("The laboratory's analysis of the batch, showing the ground red pepper is free of Sudan I and Para red", "تحليل المختبر للتشغيلة، يثبت خلو الفلفل الأحمر المطحون من صبغتي السودان والبارا ريد") } }),
  R("pafn-caviar", "pafn", { all: [{ kgac: [2] }, { hs: CAVIAR }] }, "document", b("A certificate from the official authority of the country of origin approving the export of the caviar", "شهادة صادرة من الجهة الرسمية ببلد المنشأ تفيد بالموافقة على تصدير الكافيار"), "with-documents", cite("pafn-arrival-docs", "17"), "list",
    { doc: "CITES", by: "exporter", ask: { rule: "G-CITES", owner: "exporter", due: "before_shipping", note: b("The CITES export permit for the caviar, from the CITES authority of the country of origin", "تصريح سايتس لتصدير الكافيار، من سلطة سايتس في بلد المنشأ") } }),
  R("pafn-heat-treatment", "pafn", { all: [{ kgac: [2] }, { hs: ["160231", "160232", "160239"] }] }, "document", b("A health certificate of heat treatment, for processed poultry meat from countries affected by avian influenza", "شهادة صحية تفيد بالمعالجة الحرارية لإرساليات لحوم الدواجن المصنعة المستوردة من الدول المصابة بأنفلونزا الطيور"),
    "with-documents", cite("pafn-arrival-docs", "14"), "list", { by: "exporter", onList: b("PAFN's list of the countries affected by avian influenza", "قائمة الهيئة العامة للغذاء والتغذية للدول المصابة بأنفلونزا الطيور") }),
  R("pafn-warehouse", "pafn", { kgac: [2] }, "document", b("Proof the importer owns or leases a warehouse licensed for food, and the undertaking not to dispose of the goods before PAFN's final release", "ما يثبت ملكية المستورد أو استئجاره مخزناً مرخصاً صحياً، والتعهد بعدم التصرف في البضاعة قبل الإفراج النهائي"),
    "on-arrival", [...pafn("43", "44"), ...cite("pafn-arrival-docs", "6", "8")], "text", { by: "importer", unmet: { what: b("PAFN doesn't open the transaction", "لا تُفتح المعاملة"), cite: pafn("44") } }),
  R("pafn-identity", "pafn", { kgac: [2] }, "inspection", b("Product identity, the container or vehicle, and the documents checked against the goods, on every consignment", "التحقق من هوية المنتج والحاوية أو وسيلة النقل ومطابقة الوثائق للبضاعة في كل إرسالية"), "on-arrival", pafn("29", "30"), "text", { by: "agency" }),
  R("pafn-visual", "pafn", { kgac: [2] }, "inspection", b("A visual and detailed inspection of the food at the border", "فحص ظاهري وتفصيلي للأغذية في المنفذ"), "on-arrival", pafn("31", "33"), "text", { by: "agency",
    unmet: { what: b("Spoilage or damage in the representative sample: the whole consignment is refused", "فساد أو تلف في العينة الممثلة: تُرفض الإرسالية كلها"), cite: pafn("33") } }),
  R("pafn-veterinary", "pafn", { all: [{ kgac: [2] }, { hs: CHILLED_MEAT }] }, "inspection", b("A veterinary inspection of chilled carcasses and cuts, and of poultry and birds", "كشف بيطري على ذبائح وقطع اللحوم المبردة ولحوم الدواجن والطيور"), "on-arrival", pafn("31"), "text", { by: "agency" }),
  R("pafn-sampling", "pafn", { kgac: [2] }, "sampling", b("Once the visual inspection finds the food sound, representative samples to PAFN's laboratories or those it accredits; visual inspection alone only where PAFN's risk programme for the food allows it", "بعد التأكد ظاهرياً من سلامة الغذاء، سحب عينات ممثلة إلى مختبرات الهيئة أو المعتمدة لديها؛ ولا يُكتفى بالفحص الظاهري إلا حيث يسمح بذلك برنامج الهيئة لدرجة خطورة الغذاء"),
    "on-arrival", pafn("32", "34", "35", "36", "39"), "text", { by: "agency" }),
  R("pafn-high-risk", "pafn", { all: [{ kgac: [2] }, { any: [{ hs: HIGH_RISK }, { firstImport: true }] }] }, "inspection", b("High-risk food: strict control, closer inspection, further documents and certificates, which may include holding the consignment", "أغذية عالية الخطورة: إجراءات مشددة وتدقيق وتفتيش وطلب وثائق وشهادات إضافية، وقد تشمل الحجز على الإرسالية"),
    "on-arrival", pafn("1", "6"), "text", { by: "agency" }),
  R("pafn-hold", "pafn", { kgac: [2] }, "hold", b("The food may not be sold or moved before PAFN finds it fit and conforming; it is held where PAFN decides, under the importer's undertaking", "لا يجوز بيع الغذاء أو التصرف فيه قبل تقرير صلاحيته ومطابقته، ويُتحفظ عليه حيث تحدد الهيئة بتعهد من صاحب الشأن"),
    "before-release", [...pafn("49", "50"), ...cite("kw-law-112-2013", "12")], "text", { by: "importer", unmet: { what: b("A fine of KD 2,000 to 5,000 for moving held food without PAFN's permission", "غرامة من 2000 إلى 5000 دينار لنقل الأغذية المتحفظ عليها دون إذن الهيئة"), cite: pafn("64") } }),

  // ---------------------------------------------------------------- agriculture, animals and fish (PAAF, KGAC agencies 1, 24, 26)
  release("paaf", [1], b("PAAF's approval", "موافقة الهيئة العامة لشئون الزراعة والثروة السمكية"), cite("kw-law-94-1983")),
  // the veterinary quarantine: animals, their products and wastes, feed and biological preparations (Law 2/2013)
  release("paaf-animal", [24], b("Veterinary quarantine release by PAAF's Animal Health Department, on the import permit and the exporting country's veterinary health certificate", "إفراج الحجر البيطري من إدارة الصحة الحيوانية، على إذن الاستيراد والشهادة الصحية البيطرية من بلد التصدير"), [...vet("2", "3", "5"), ...vetReg("2")], "text"),
  R("vet-permit", "paaf-animal", VET_GOODS, "licence", b("PAAF's licence to import the animals, their products or wastes, applied for on its form before the goods are imported", "ترخيص الهيئة باستيراد الحيوانات أو منتجاتها أو مخلفاتها، يُطلب على نموذجها قبل الاستيراد"),
    "before-shipment", [...vet("3"), ...vetReg("2", "3")], "text", { doc: "PAAF", by: "importer",
      ask: { rule: "G-PAAF", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "paaf", note: b("PAAF's import permit for the animals or their products, before the goods ship; it sets the conditions the exporting country's veterinary health certificate must meet", "إذن استيراد من الهيئة العامة للزراعة للحيوانات أو منتجاتها، قبل شحن البضاعة، ويحدد الشروط التي يجب أن تستوفيها الشهادة الصحية البيطرية من بلد التصدير") } }),
  R("vet-certificate", "paaf-animal", { all: [VET_GOODS, { origin: "non_gcc" }] }, "document", b("A valid official veterinary health certificate from the exporting country: the goods' marks and origin, examined just before shipment and free of the epidemic and infectious diseases PAAF sets, signed, stamped and attested", "شهادة صحية بيطرية رسمية سارية من البلد المصدر توضح العلامات المميزة ومنشأها وأنها فُحصت قبل شحنها مباشرة وخالية من الأمراض الوبائية والمعدية التي تحددها الهيئة، موقعة ومختومة ومعتمدة"),
    "with-documents", [...vet("5"), ...vetReg("6")], "text", { doc: "VET", by: "exporter",
      unmet: { what: b("The animals are quarantined until shown free of disease", "تُحجر الحيوانات حتى يثبت خلوها من الأمراض"), cite: vetReg("8") },
      ask: { rule: "G-VET", owner: "exporter", due: "before_shipping", note: b("Issued by the exporting country's veterinary authority", "تصدرها الجهة البيطرية في الدولة المصدّرة") } }),
  R("vet-feed", "paaf-animal", { all: [{ kgac: [24] }, { hs: ANIMAL_FEED }] }, "document", b("A veterinary health certificate from the exporting country that the feed is free of every epidemic and infectious disease, of toxins (mycotoxins above all) and of forbidden matter such as shed blood and pork", "شهادة صحية بيطرية من الدولة المصدرة بخلو الأعلاف من جميع الأمراض الوبائية والمعدية ومن السموم خاصة الفطرية ومن المواد المحرمة مثل الدم المسفوح ولحم الخنزير"),
    "with-documents", vet("22"), "text", { doc: "VET", by: "exporter", ask: { rule: "G-VET", owner: "exporter", due: "before_shipping", note: b("Issued by the exporting country's veterinary authority", "تصدرها الجهة البيطرية في الدولة المصدّرة") } }),
  R("vet-master", "paaf-animal", { all: [LIVE, { origin: "non_gcc" }, { mode: ["sea", "air"] }] }, "document", b("The ship's master's or the aircraft captain's report on any deaths among the animals on the voyage, that they mixed with no diseased animals and landed in or passed through no infected area, handed to the veterinary quarantine on arrival, before unloading", "تقرير ربان السفينة أو قائد الطائرة بشأن وجود نفوق بين الحيوانات أثناء السفر وأنها لم تخالط حيوانات مصابة ولم تنزل أو تمر بمناطق موبوءة، يُقدَّم إلى مندوب الحجر البيطري فور الوصول وقبل التفريغ"),
    "on-arrival", vet("5"), "text", { doc: "MASTER", by: "carrier",
      ask: { rule: "G-MASTER", owner: "agent", due: "before_declaration", note: b("From the ship's master or the aircraft's captain, through the carrier's agent, on arrival before the animals are unloaded", "من ربان السفينة أو قائد الطائرة، عبر وكيل الناقل، عند الوصول وقبل تفريغ الحيوانات") } }),
  R("vet-origin", "paaf-animal", { all: [VET_GOODS, { origin: "non_gcc" }] }, "document", b("A certificate of origin attested by the embassy", "شهادة منشأ معتمدة من السفارة"), "with-documents", vet("5"), "text", { doc: "COO", by: "exporter",
    ask: { rule: "G-COO-VET", owner: "exporter", due: "before_shipping", note: b("Attested by the Kuwaiti embassy, as PAAF's veterinary quarantine asks for the animals and their products", "معتمدة من السفارة الكويتية، كما يطلب الحجر البيطري للحيوانات ومنتجاتها") },
    unmet: { what: b("The animals are quarantined until shown free of disease", "تُحجر الحيوانات حتى يثبت خلوها من الأمراض"), cite: vetReg("8") } }),
  R("vet-radiation", "paaf-animal", { all: [VET_GOODS, { origin: "non_gcc" }] }, "document", b("A valid, attested certificate that the goods are free of radioactive material, from an exporting country suspected of a radiation leak", "شهادة خلو من المواد المشعة سارية ومعتمدة، من البلد المصدر المشتبه بوجود تسرب إشعاعي فيه"),
    "with-documents", vet("5"), "text", { by: "exporter", onList: b("The countries PAAF suspects of a radiation leak", "الدول التي تشتبه الهيئة بوجود تسرب إشعاعي فيها") }),
  R("vet-cites", "paaf-animal", LIVE, "document", b("CITES certificates for the species the convention lists", "شهادات سايتس للأنواع المدرجة بالاتفاقية"), "with-documents", vetReg("6"), "text",
    { doc: "CITES", by: "exporter", onList: b("The species the CITES appendices list", "الأنواع المدرجة في ملاحق اتفاقية سايتس") }),
  R("vet-quarantine", "paaf-animal", VET_GOODS, "inspection", b("Held in the veterinary quarantine to be observed and given the necessary tests before entering, for the period PAAF sets on the import permit; an animal found diseased on examination is returned at the importer's cost, a suspect one kept for the disease's incubation period", "تُحجز في المحاجر البيطرية لمراقبتها وإجراء الاختبارات اللازمة قبل دخولها للمدة التي تحددها الهيئة على إذن الاستيراد؛ ويُعاد الحيوان المصاب على نفقة المستورد، ويُحتفظ بالمشتبه بإصابته مدة حضانة المرض"),
    "on-arrival", [...vet("4", "7", "8"), ...vetReg("7", "9")], "text", { by: "agency" }),
  R("vet-barred", "paaf-animal", { all: [{ kgac: [24] }, { hs: BARRED_ANIMALS }] }, "prohibition", b("Endangered wild animals, wild carnivores dangerous to human life (lions, leopards, tigers, wolves, bears, crocodiles and the like), venomous and constricting reptiles, and wild primates may be imported only by licensed scientific and research bodies, zoos, scientific exhibitions and circuses, with PAAF's approval", "لا يجوز استيراد الحيوانات البرية المهددة بالانقراض، والحيوانات البرية المفترسة التي تشكل خطراً على حياة الإنسان (كالأسود والفهود والنمور والذئاب والدببة والتماسيح وما شابهها)، والزواحف السامة والعاصرة، والرئيسات البرية، إلا للجهات العلمية والبحثية وحدائق الحيوان والمعارض العلمية والسيرك المرخصة، بعد موافقة الهيئة"),
    "before-import", vetReg("4"), "text", { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: vetReg("4") } }),
  R("paaf-animal-welfare", "paaf-animal", { all: [{ kgac: [24] }, { hs: ["01"] }] }, "inspection", b("Live animals transported under the GCC animal welfare rules", "نقل الحيوانات الحية وفق أحكام نظام الرفق بالحيوان الخليجي"), "on-arrival", cite("gcc-animal-welfare"), "text", { by: "carrier" }),
  // the agricultural quarantine: plants, plant products and articles that can harbour pests (Law 19/2009)
  release("paaf-plant", [26], b("Agricultural quarantine release: no consignment of plants or plant products enters without an import permit and the exporting country's phytosanitary certificate", "إفراج الحجر الزراعي: لا تدخل أي شحنة من النباتات أو منتجاتها إلا بموجب ترخيص استيراد وشهادة صحة نباتية من بلد التصدير"), agri("15"), "text"),
  R("plant-permit", "paaf-plant", PLANT_GOODS, "licence", b("An import permit for the consignment of plants, plant products or articles that can harbour pests, whose conditions the exporting country's phytosanitary certificate must meet before the consignment leaves", "ترخيص استيراد لشحنة النباتات أو منتجاتها أو المواد الخاضعة للوائح، تحدد شروط شهادة الصحة النباتية الواجب استيفاؤها قبل مغادرة الشحنة للبلد المصدر"),
    "before-shipment", agri("2", "15"), "text", { doc: "PAAF", by: "importer", waivable: agri("15"),
      ask: { rule: "G-PAAF", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "paaf", note: b("PAAF's import permit for the plants or plant products, before the goods ship; it sets the conditions the exporting country's phytosanitary certificate must meet", "إذن استيراد من الهيئة العامة للزراعة للنباتات أو منتجاتها، قبل شحن البضاعة، ويحدد الشروط التي يجب أن تستوفيها شهادة الصحة النباتية من بلد التصدير") } }),
  R("plant-phyto", "paaf-plant", PLANT_GOODS, "document", b("A phytosanitary certificate from the competent authority of the exporting country, meeting the import permit's conditions", "شهادة صحة نباتية صادرة من السلطة المختصة في البلد المصدر، مستوفية لشروط ترخيص الاستيراد"),
    "with-documents", agri("2", "15"), "text", { doc: "PHYTO", by: "exporter", waivable: agri("15"),
      ask: { rule: "G-PHYTO", owner: "exporter", due: "before_shipping", goods: ["agri"], note: b("Issued by the exporting country's plant protection authority", "تصدرها جهة وقاية النبات في الدولة المصدّرة") } }),
  R("plant-bees", "paaf-plant", { all: [{ kgac: [24, 26] }, { hs: BEES }] }, "document", b("A health certificate attested by the competent authorities of the bees' original supplier that they are free of every bee pest", "شهادة صحية مصدقة من الجهات المختصة بالمورد الأصلي للإرسالية تثبت خلو نحل العسل من جميع آفات النحل"),
    "with-documents", agri("16"), "text", { doc: "VET", by: "exporter", ask: { rule: "G-VET", owner: "exporter", due: "before_shipping", note: b("Issued by the exporting country's veterinary authority", "تصدرها الجهة البيطرية في الدولة المصدّرة") } }),
  R("plant-bees-permit", "paaf-plant", { all: [{ kgac: [26] }, { hs: BEES }] }, "licence", b("PAAF's licence to import the bees", "ترخيص الهيئة باستيراد النحل"), "before-shipment", [...agri("15"), ...vet("3")], "text", { doc: "PAAF", by: "importer",
    ask: { rule: "G-PAAF", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "paaf", note: b("PAAF's licence to import the bees, before they ship", "ترخيص الهيئة العامة للزراعة باستيراد النحل، قبل شحنه") } }),
  R("plant-soil", "paaf-plant", { all: [{ kgac: [26] }, { hs: [...SOIL, ...NATURAL_FERTILISERS] }] }, "prohibition", b("Sand, soil and organic fertilisers may not enter untreated and unsterilised", "يحظر دخول الرمل أو التربة أو الأسمدة العضوية غير المعالجة وغير المعقمة"), "before-import", agri("20"), "text",
    { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: agri("20") } }),
  R("plant-inspection", "paaf-plant", { kgac: [26] }, "inspection", b("Declared and inspected at the point of entry; goods that carry a pest or fall short of the law are treated, returned or destroyed at the importer's cost", "يُفصح عنها وتُفتَّش في نقطة الدخول؛ وما يحمل آفة أو لا يستوفي متطلبات القانون يُعالَج أو يُعاد أو يُعدَم على نفقة المستورد"),
    "on-arrival", agri("17", "18"), "text", { by: "agency" }),
  // pesticides PAAF releases (Law 21/2009)
  R("paaf-pesticides", "paaf-plant", PAAF_PESTICIDES, "licence", b("A pesticide may be imported only once registered and licensed by the competent authority", "لا يجوز استيراد أي مبيد إلا بعد تسجيله والحصول على ترخيص من السلطة المختصة"), "before-shipment", cite("gcc-pesticides", "3", "4"), "text", { doc: "PAAF", by: "importer",
    unmet: { what: b("Up to three years in prison and a fine of KD 1,000 to 4,000", "الحبس حتى ثلاث سنوات وغرامة من 1000 إلى 4000 دينار"), cite: cite("gcc-pesticides", "D2") },
    ask: { rule: "G-PAAF", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "paaf", note: b("PAAF's import permit for the pesticide, registered with it, before the goods ship", "إذن استيراد من الهيئة العامة للزراعة للمبيد المسجّل لديها، قبل شحن البضاعة") } }),
  R("pesticides-inspection", "paaf-plant", PAAF_PESTICIDES, "inspection", b("Imports inspected at the agricultural quarantines and customs points; a damaged, adulterated or expired pesticide may not be imported", "تفتيش الواردات في المحاجر الزراعية ونقاط التفتيش الجمركي؛ ولا يجوز استيراد مبيد تالف أو مغشوش أو منتهي الصلاحية"),
    "on-arrival", cite("gcc-pesticides", "8", "10"), "text", { by: "agency" }),

  // ---------------------------------------------------------------- health (MOH, KGAC agencies 4, 29, 37, 38)
  release("moh", [4], b("The Ministry of Health's approval", "موافقة وزارة الصحة"), [], "list"),
  R("moh-tobacco", "moh", { all: [{ kgac: [4] }, { hs: ["24"] }] }, "approval", b("Cigarettes, tobacco and its products and smoking goods enter only if they meet the conditions the Ministry of Health sets", "لا يجوز إدخال السجائر والتبغ ومشتقاته ولوازم التدخين إلا إذا توافرت فيها الشروط التي تقررها وزارة الصحة"),
    "before-release", cite("kw-law-15-1995", "2"), "text", { by: "agency", unmet: { what: b("Confiscated", "تُصادر"), cite: cite("kw-law-15-1995", "7") } }),
  release("moh-drugs", [29], b("Release by MOH's Drug and Medical Products Registration and Control Administration, on the invoice naming each product, its maker and origin, its batch and its manufacturing and expiry dates, and the documents its resolution lists, to the warehouse of the local agent, distributor or company branch MOH licenses", "الإفراج من إدارة تسجيل ورقابة الأدوية والمنتجات الطبية على الفاتورة التي تذكر كل منتج والشركة المنتجة وبلد المنشأ ورقم التشغيلة وتاريخ التصنيع وتاريخ انتهاء الصلاحية، والمستندات المذكورة في القرار، إلى مستودع الوكيل أو الموزع المحلي أو فرع الشركة المرخص من وزارة الصحة"), cite("moh-340-2025", "1", "2", "3", "4"), "text"),
  R("moh-analysis", "moh-drugs", { kgac: [29] }, "document", b("The certificate of analysis of the product in its finished form for pharmaceuticals, or the batch's quality conformity certificate for medical devices, showing it meets the specifications the Administration approved", "شهادة تحليل المنتج في شكله النهائي للمستحضرات الصيدلانية أو شهادة مطابقة جودة التشغيلة للأجهزة الطبية، تفيد بمطابقته للمواصفات المعتمدة من الإدارة"),
    "with-documents", cite("moh-340-2025", "3"), "text", { doc: "COA", by: "exporter",
      ask: { rule: "G-COA", owner: "exporter", due: "before_shipping", goods: ["medical"], note: b("The finished product's certificate of analysis for each batch shipped (for a medical device, the batch's quality conformity certificate), naming the batches", "شهادة تحليل المنتج في شكله النهائي لكل تشغيلة مشحونة (وللجهاز الطبي شهادة مطابقة جودة التشغيلة)، تذكر التشغيلات") } }),
  R("moh-release-letter", "moh-drugs", { kgac: [29] }, "document", b("An undertaking from the local agent, distributor or licensed company branch not to circulate the products until the Administration permits their circulation", "تعهد من الوكيل أو الموزع المحلي أو فرع الشركة المرخص بعدم تداول المنتجات لحين الحصول على التصريح بالتداول من الإدارة"),
    "with-documents", cite("moh-340-2025", "3"), "text", { doc: "RELREQ", by: "importer",
      unmet: { what: b("Not released", "لا يُفرج عنها"), cite: cite("moh-340-2025", "16") },
      ask: { rule: "G-RELREQ", owner: "importer", due: "before_declaration", goods: ["medical"], note: b("Your letter to the Ministry of Health asking it to release the products, undertaking not to sell them until it permits their circulation", "كتابكم إلى وزارة الصحة بطلب الإفراج عن المنتجات، مع التعهد بعدم بيعها لحين التصريح بتداولها") } }),
  R("moh-samples", "moh-drugs", { kgac: [29] }, "sampling", b("Released to the importer's licensed warehouse and held there; the importer brings samples (for medicines, with the reference standards and reagents), which the Administration compares with the invoice and the registration and examines, visually alone for costly products, small quantities or repeat batches, before it permits circulation. Devices and supplies that need no examination are released and permitted to circulate together", "يُفرج عنها إلى مستودع المستورد المرخص وتُحفظ فيه؛ ويُسلّم المستورد عينات (وللأدوية مع المادة القياسية والكواشف)، فتطابقها الإدارة مع الفاتورة والتسجيل وتفحصها، ويُكتفى بالفحص الظاهري للمنتجات باهظة الثمن أو قليلة الكمية أو التشغيلات المتكررة، قبل التصريح بالتداول. والأجهزة واللوازم التي لا تحتاج إلى فحص يُفرج عنها ويُصرَّح بتداولها معاً"),
    "before-release", cite("moh-340-2025", "4", "5"), "text", { by: "agency",
      unmet: { what: b("Not released or permitted for circulation; re-exported or destroyed", "لا يُفرج عنها ولا يُصرَّح بتداولها، وتُعاد أو تُتلف"), cite: cite("moh-340-2025", "16", "17") } }),
  R("moh-controlled", "moh-drugs", { kgac: [29] }, "licence", b("A narcotic or psychotropic substance, or a chemical precursor, is released only on an import permit from the Ministry's Control of Licences for Narcotic and Psychotropic Substances and Preparations", "لا يُفرج عن المواد المخدرة أو المؤثرات العقلية أو السلائف الكيميائية إلا بإذن استيراد صادر من مراقبة تراخيص المواد والمستحضرات المخدرة والمؤثرات العقلية"),
    "before-import", cite("moh-340-2025", "3", "7"), "text", { by: "importer",
      onList: b("The schedules of narcotics, psychotropics and precursors of Law 159/2025", "جداول المخدرات والمؤثرات العقلية والسلائف في القانون 159/2025"),
      unmet: { what: b("Not released", "لا يُفرج عنها"), cite: cite("moh-340-2025", "3", "7") } }),
  R("moh-agent", "moh-drugs", { kgac: [29] }, "licence", b("Only the local agent, local distributor or company branch the Ministry of Health licenses obtains the release, and the invoice gives its details", "يحصل على الإفراج الوكيل أو الموزع المحلي أو فرع الشركة المرخص من وزارة الصحة، وتتضمن الفاتورة بياناته"),
    "before-import", cite("moh-340-2025", "3"), "text", { by: "importer" }),
  release("moh-rodent", [37], b("MOH's licence to import public-health pesticides", "ترخيص وزارة الصحة باستيراد مبيدات الصحة العامة"), cite("egov-moh-pesticides"), "service",
    approval(b("The Ministry of Health's licence to import the public-health pesticides, before the goods ship", "ترخيص وزارة الصحة باستيراد مبيدات الصحة العامة، قبل شحن البضاعة"))),
  release("moh-radiation", [38], b("MOH Radiation Protection Department's import licence and approval to release the radiation source or device", "ترخيص إدارة الوقاية من الإشعاع بالاستيراد والموافقة على الإفراج عن المصدر أو الجهاز المشع"), cite("egov-moh-radiation"), "service",
    approval(b("The Radiation Protection Department's licence to import the radiation source or device, before the goods ship", "ترخيص إدارة الوقاية من الإشعاع باستيراد المصدر أو الجهاز المشع، قبل شحن البضاعة"))),
  R("tobacco-seeds", "moh", { hs: ["120799", "1209"] }, "prohibition", b("Tobacco seeds and seedlings may be imported only for scientific purposes", "يحظر استيراد بذور التبغ وشجيراته إلا للأغراض العلمية"), "before-import", cite("kw-law-15-1995", "1"), "text"),
  R("moh-nicotine", "moh", { all: [{ hs: TOBACCO_NICOTINE }, { from: "2027-01-01" }] }, "registration", b("Every tobacco and nicotine product registered and approved by the Ministry of Health, its maker and supplier disclosing its ingredients, nicotine concentration, country of origin and batch; products of unknown origin, failing the approved specifications or over the approved limits for nicotine, ingredients or emissions may not be imported", "تسجيل جميع منتجات التبغ والنيكوتين واعتمادها من وزارة الصحة، مع إفصاح المصنع والمورد عن مكوناتها وتركيز النيكوتين وبلد المنشأ والتشغيلة؛ ويحظر استيراد مجهول المصدر منها أو غير المطابق للمواصفات المعتمدة أو المتجاوز للحدود المعتمدة للنيكوتين أو المكونات أو الانبعاثات"),
    "before-import", cite("moh-237-2026"), "secondary", { by: "importer" }),

  // ---------------------------------------------------------------- industry and conformity (PAI, KGAC agencies 5, 51, 52, 53)
  release("pai", [5, 51, 52, 53], b("PAI's conformity approval: on a technical inspection report from a PAI-approved body backed by a valid technical evaluation (the exporting-country route), or inspection and testing at the point of entry (the local route)", "موافقة المطابقة من الهيئة العامة للصناعة: على تقرير فحص فني من جهة معتمدة لدى الهيئة يستند إلى تقييم فني ساري (مسار بلد التصدير)، أو الفحص والاختبار في المنفذ (المسار المحلي)"),
    [...cite("kucas-guidelines"), ...cite("pai-conformity-list"), ...cite("kw-law-56-1996", "29")], "list"),
  R("pai-report", "pai-ksm", { any: [{ kgac: [5, 51, 52, 53] }, { decree: true }] }, "document", b("A technical inspection report on the consignment from a PAI-approved body, before it ships: with it, PAI clears the goods on the report instead of inspecting them at the point of entry", "تقرير فحص فني للإرسالية من جهة معتمدة لدى الهيئة قبل شحنها: بوجوده تفرج الهيئة عن البضاعة بناءً على التقرير بدلاً من فحصها في المنفذ"),
    "before-shipment", cite("kucas-guidelines", "1", "3"), "text", { doc: "KTIR", by: "exporter",
      ask: { rule: "G-KTIR", owner: "exporter", due: "before_shipping", goods: ["regulated"], source: b("KUCAS: technical inspection report from a PAI-approved certification and inspection body", "KUCAS: تقرير الفحص الفني من جهة اعتماد وفحص معتمدة لدى هيئة الصناعة"),
        note: b("From a PAI-approved inspection body (SGS, Bureau Veritas, Intertek or TÜV), before the goods ship", "من جهة فحص معتمدة لدى هيئة الصناعة (SGS أو بيرو فيريتاس أو إنترتك أو TÜV)، قبل شحن البضاعة"),
        // KUCAS lets the goods in either way: on the report, or through the authority's own inspection at the port
        optional: b("With it, the Public Authority for Industry can clear the goods on the report instead of inspecting them at the point of entry.", "بوجوده تستطيع الهيئة العامة للصناعة الإفراج عن البضاعة بناءً على التقرير بدلاً من فحصها في المنفذ.") } }),
  R("gmark", "pai-ksm", { hs: GMARK_LIST2 }, "document", b("For low-voltage appliances on the Gulf List (2): a GSO notified body's type-examination certificate and the G-mark", "للأجهزة ذات الجهد المنخفض في القائمة الخليجية (2): شهادة فحص النوع من جهة مُخطَرة لدى الهيئة الخليجية وعلامة G"),
    "before-shipment", cite("gso-lvd"), "secondary", { doc: "GTEC", by: "exporter",
      ask: { rule: "G-GTEC", owner: "exporter", due: "before_shipping", source: b("GSO Technical Regulation BD-142004-01 on low-voltage equipment, List (2) TC143307-01; KUCAS: List 2 goods bear the GCC mark", "اللائحة الفنية الخليجية BD-142004-01 للأجهزة منخفضة الجهد، القائمة (2) TC143307-01؛ وفق KUCAS تحمل سلع القائمة 2 علامة المطابقة الخليجية"),
        note: b("From a GSO notified body, for the models on the invoice. The product carries the G-mark with its QR code", "من جهة مُخطَرة لدى هيئة التقييس الخليجية للطرازات الواردة في الفاتورة، ويحمل المنتج علامة G مع رمز QR") } }),

  // ---------------------------------------------------------------- environment (EPA, KGAC agencies 30, 31, 32)
  release("epa-chem", [30], b("EPA's approval to import the chemical, after its testing and compliance checks", "موافقة الهيئة العامة للبيئة على استيراد المادة الكيميائية بعد استكمال إجراءات الفحص والمطابقة"), epa("21", "22", "23"), "text"),
  release("epa-ozone", [31], b("EPA's approval to import substances under the ozone agreement, their mixtures or recycled alternatives, and the devices that contain or work with them", "موافقة الهيئة على استيراد المواد الخاضعة للاتفاقية الدولية للمواد المستنفدة للأوزون ومخاليطها وبدائلها المعاد تدويرها، والأجهزة المحتوية عليها أو العاملة بها"), epa("58", "59", "62"), "text"),
  release("epa-waste", [32], b("EPA's approval; hazardous waste may not be imported at all, nor nuclear waste", "موافقة الهيئة؛ ويحظر استيراد النفايات الخطرة والنفايات النووية حظراً تاماً"), epa("25", "27"), "text"),
  R("epa-hazardous-waste", "epa-waste", { hs: HAZARDOUS_WASTE }, "prohibition", b("Hazardous waste may not be imported at all: waste that is highly toxic, corrosive, flammable or explosive, or a danger to health or the environment. The Environment Public Authority decides whether the consignment is", "يحظر استيراد النفايات الخطرة حظراً تاماً: النفايات شديدة السمية أو المسببة للتآكل أو القابلة للاشتعال أو الانفجار، أو التي تشكل خطراً على الصحة أو البيئة. وتقرر الهيئة العامة للبيئة ما إذا كانت الإرسالية منها"),
    "before-import", epa("1", "27"), "text", { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: epa("27") } }),
  R("epa-approval", "epa", { kgac: [30, 31, 32] }, "approval", b("The Environment Public Authority's approval before the goods are imported: chemicals, ozone-depleting substances and the devices that contain them, and wastes", "موافقة الهيئة العامة للبيئة قبل الاستيراد: للمواد الكيميائية، والمواد المستنفدة للأوزون والأجهزة المحتوية عليها، والنفايات"),
    "before-import", epa("21", "23", "27", "58", "59", "62"), "text", { doc: "CHEM", by: "importer",
      ask: { rule: "G-CHEM", owner: "importer", due: "before_declaration", goods: ["chemicals"], issuer: "epa", note: b("The Environment Public Authority's approval for the chemicals, ozone-depleting substances or the devices that contain them, or the wastes", "موافقة الهيئة العامة للبيئة على المواد الكيميائية أو المواد المستنفدة للأوزون أو الأجهزة المحتوية عليها أو النفايات") } }),
  R("epa-testing", "epa", { kgac: [30] }, "sampling", b("The approval follows testing, compliance and audit procedures by EPA or companies qualified for it", "تشترط الموافقة استكمال إجراءات الفحص والمطابقة والتدقيق من الهيئة أو من الشركات المؤهلة لذلك"), "before-import", epa("23"), "text", { by: "agency" }),
  R("epa-conventions", "epa-chem", { all: [{ kgac: [30] }, { hs: CONVENTION_PESTICIDES }] }, "prohibition", b("Pesticides containing a chemical the Rotterdam or Stockholm convention lists: persistent organic pollutants may not be imported, and the Environment Public Authority sets which of the others may be", "مبيدات تحتوي مادة كيميائية مدرجة في اتفاقية روتردام أو استكهولم: يحظر استيراد الملوثات العضوية الثابتة، وتحدد الهيئة العامة للبيئة ما يجوز استيراده من غيرها"),
    "before-import", [...epa("24", "42"), ...cite("stockholm-2001"), ...cite("rotterdam-1998")], "text", { by: "agency", onList: b("The chemicals the conventions' annexes list", "المواد الكيميائية المدرجة في ملاحق الاتفاقيتين") }),
  // the importer's undertaking not to dispose of the chemicals until EPA's laboratories give their results, attached to
  // the declaration (Customs Instruction 1/2025); and who may import chemicals at all (Customs Instruction 69/2022)
  R("epa-undertaking", "epa-chem", { kgac: [30] }, "document", b("The importer's undertaking not to dispose of the chemicals and to keep them in its warehouse until the Environment Public Authority's laboratories give their results, attached to the customs declaration", "تعهد المستورد بعدم التصرف بالمواد الكيميائية وإبقائها في مخازنه حتى ظهور نتائج الفحص في مختبرات الهيئة العامة للبيئة، يُرفق بالبيان الجمركي"),
    "with-documents", cite("kgac-instr-1-2025"), "text", { doc: "NODISPOSE", by: "importer",
      ask: { rule: "G-NODISPOSE", owner: "importer", due: "before_declaration", goods: ["chemicals"], note: b("On your letterhead, signed by your authorised signatory and stamped, naming the warehouse the chemicals stay in, with a copy of the signatory's Civil ID and of the signature authentication", "على كتاب رسمي من شركتكم، يوقّعه المفوض بالتوقيع ويختمه، يذكر المخزن الذي تبقى فيه المواد، مع صورة البطاقة المدنية للمفوض بالتوقيع وصورة من اعتماد التوقيع") } }),
  R("chem-trader", "kgac", { kgac: [30] }, "licence", b("Only a company licensed to buy and sell chemicals, or one the Public Authority for Industry licenses to import them, may import chemicals", "لا يجوز استيراد المواد الكيماوية إلا للشركات والمؤسسات المرخص لها بمزاولة نشاط بيع وشراء المواد الكيماوية، أو المرخص لها من الهيئة العامة للصناعة باستيرادها"),
    "before-import", cite("kgac-instr-69-2022"), "text", { by: "importer" }),
  // trade in the species CITES lists, and their parts and products (the Environment Protection Law, Art. 101)
  R("epa-cites", "epa", { hs: IVORY }, "prohibition", b("Trade in endangered species of wild organisms, any part of them or their products, as CITES lists them, is banned, except where the competent authorities license it and the Environment Public Authority approves it for scientific or treatment purposes, zoos or exhibitions", "يحظر الاتجار في الأنواع المهددة بالانقراض من الكائنات الفطرية أو أي جزء منها أو منتجاتها وفقاً لاتفاقية سايتس، إلا في الحالات التي ترخصها الجهات المختصة وتوافق عليها الهيئة للأغراض العلمية أو العلاجية أو لحدائق الحيوان والمعارض"),
    "before-import", [...epa("101"), ...cite("cites-1973")], "text", { onList: b("The species the CITES appendices list", "الأنواع المدرجة في ملاحق اتفاقية سايتس"), unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: epa("101") } }),
  R("cites-ivory", "paaf", { hs: IVORY }, "document", b("CITES permits or certificates for ivory of the species the convention lists, from the CITES authority of the exporting country", "تصاريح أو شهادات سايتس للعاج من الأنواع المدرجة بالاتفاقية، من سلطة سايتس في البلد المصدر"), "with-documents", cite("cites-1973"), "secondary",
    { doc: "CITES", by: "exporter", onList: b("The species the CITES appendices list", "الأنواع المدرجة في ملاحق اتفاقية سايتس") }),
  // the safety data sheet: the Environment Public Authority's chemical release asks for a current one, approved, with the
  // invoice, the bill of lading and the import licence (its own published procedure, under Law 42/2014 Arts. 22–23)
  R("sds", "epa-chem", { kgac: [30, 32] }, "document", b("A safety data sheet for each chemical product", "صحيفة بيانات السلامة لكل منتج كيميائي", "Паспорт безопасности на каждый химический продукт"), "with-documents", cite("epa-chem-release"), "service", { doc: "SDS", by: "exporter",
    ask: { rule: "G-SDS", owner: "exporter", due: "before_shipping", goods: ["chemicals"], source: b("The Environment Public Authority's customs release of chemicals asks for a current, approved safety data sheet, with the invoice, the bill of lading and the import licence", "يطلب الإفراج الجمركي عن المواد الكيميائية لدى الهيئة العامة للبيئة صحيفة بيانات سلامة حديثة ومعتمدة، مع الفاتورة وسند الشحن وترخيص الاستيراد"),
      note: b("Safety data sheet for each product", "صحيفة بيانات السلامة لكل منتج") } }),

  // ---------------------------------------------------------------- telecommunications (CITRA, KGAC agency 28)
  release("citra", [28], b("CITRA's type approval: no telecommunications equipment may be imported unless it meets the regulation's technical conditions; CITRA accepts the EU's rules and CE conformity, and tests the rest", "اعتماد النوع من الهيئة العامة للاتصالات: لا يجوز استيراد أي جهاز اتصالات إلا إذا استوفى الشروط الفنية للائحة؛ وتقبل الهيئة قواعد الاتحاد الأوروبي وعلامة المطابقة الأوروبية وتختبر ما عداها"),
    cite("citra-153-2021", "D1", "2", "4", "6", "7", "8"), "text"),
  R("citra-type", "citra", { kgac: [28] }, "approval", b("A type approval certificate for the equipment, obtained before it is imported; valid three years for every unit of the approved type", "شهادة اعتماد نوع للأجهزة قبل استيرادها، سارية ثلاث سنوات لجميع أجهزة النوع المعتمد"),
    "before-import", cite("citra-153-2021", "4", "11", "15"), "text", { doc: "TYPE", by: "importer",
      ask: { rule: "G-TYPE", owner: "importer", due: "before_declaration", goods: ["radio"], issuer: "citra", note: b("For radio and telecom equipment", "للأجهزة اللاسلكية والاتصالات") } }),
  R("citra-testing", "citra", { kgac: [28] }, "sampling", b("Equipment without the CE mark is tested by a laboratory accredited to ISO/IEC 17025; CITRA may ask for samples to test", "تُختبر الأجهزة التي لا تحمل علامة المطابقة الأوروبية في مختبر معتمد وفق ISO/IEC 17025؛ وللهيئة طلب عينات لاختبارها"),
    "before-import", cite("citra-153-2021", "6", "7"), "text", { by: "agency" }),
  R("citra-records", "citra", { kgac: [28] }, "document", b("The importer keeps, and gives CITRA on request, the equipment's name, type and model, its technical features, the shipment's transport document and the serial numbers", "يحتفظ المستورد بالاسم والنوع ورقم الطراز والخصائص الفنية وتفاصيل الشحن والأرقام المتسلسلة، ويقدمها للهيئة عند طلبها"),
    "on-arrival", cite("citra-153-2021", "15"), "text", { by: "importer" }),

  // ---------------------------------------------------------------- fire safety (KFF, KGAC agency 14)
  release("kff", [14], b("The Kuwait Fire Force's approval of the fire-safety equipment, on samples approved by it", "موافقة قوة الإطفاء العام على معدات السلامة، على عينات تعتمدها"), [...cite("kw-law-13-2020", "5", "7"), ...cite("egov-kff-release")], "service"),
  R("kff-approved", "kff", { kgac: [14] }, "approval", b("Fire equipment and engineering services not approved by the Kuwait Fire Force may not be imported; its agent supplies samples and test devices when applying for the approval", "لا يجوز استيراد معدات إطفاء أو خدمات هندسية غير معتمدة من قوة الإطفاء؛ ويزوّد الوكيل قوة الإطفاء بعينات وأجهزة فحص عند طلب الاعتماد"),
    "before-import", cite("kw-law-13-2020", "R90", "R91"), "text", { by: "importer",
      ...approval(b("The Kuwait Fire Force's approval, before the goods ship", "موافقة قوة الإطفاء العام، قبل شحن البضاعة")), unmet: { what: b("Up to a year in prison and a fine of KD 5,000 to 50,000", "الحبس حتى سنة وغرامة من 5000 إلى 50000 دينار"), cite: cite("kw-law-13-2020", "21") } }),

  // ---------------------------------------------------------------- the other agencies the tariff names
  release("moinfo", [7], b("The Ministry of Information's approval", "موافقة وزارة الإعلام"), cite("kw-dl-102-2026"), "secondary"),
  R("printed-deposit", "moinfo", { kgac: [7] }, "document", b("For printed matter imported from abroad, the importer notifies the Ministry and deposits a paper or electronic copy within ten working days of receiving the shipment, signing the undertaking; a book deposited before needs only the deposit receipt, and nothing is circulated before its copy is deposited", "في حالة المطبوعات المستوردة من الخارج يخطر المستورد الوزارة ويودع نسخة ورقية أو إلكترونية خلال عشرة أيام عمل من موعد استلام الشحنة بعد توقيع التعهد اللازم؛ ويكتفى بإيصال الإيداع لكتاب سبق إيداعه، ولا يجوز عرض المطبوع للتداول قبل إيداع نسخة منه"),
    "on-arrival", cite("moinfo-62-2023", "4", "5", "6"), "text", { by: "importer", unmet: { what: b("The importer is summoned to deposit the copy, or legal action is taken", "يُستدعى المستورد لإيداع النسخة أو تُتخذ الإجراءات القانونية ضده"), cite: cite("moinfo-62-2023", "4") } }),
  release("moinfo-works", [71], b("Approval of the artistic works (films, recordings) by the Ministry of Information", "إجازة المصنفات الفنية (الأفلام والتسجيلات) من وزارة الإعلام"), cite("kw-dl-102-2026"), "secondary"),
  release("moinfo-eng", [72], b("The Ministry of Information's approval of broadcasting equipment", "موافقة وزارة الإعلام على أجهزة البث"), [], "list", approval(b("The Ministry of Information's approval of the broadcasting equipment, before the goods ship", "موافقة وزارة الإعلام على أجهزة البث، قبل شحن البضاعة"))),
  release("moi", [8], b("The Ministry of Interior's approval", "موافقة وزارة الداخلية"), [], "list", approval(b("The Ministry of Interior's approval, before the goods ship", "موافقة وزارة الداخلية، قبل شحن البضاعة"))),
  R("moi-fireworks", "moi", { all: [{ kgac: [8] }, { hs: FIREWORKS }] }, "approval", b("Fireworks are operated only with the security approvals of the competent bodies, and importing, storing or operating them against the rules is a crime", "لا تُشغَّل الألعاب النارية إلا بعد الحصول على الموافقات الأمنية اللازمة من الجهات المختصة، واستيرادها أو تخزينها أو تشغيلها بطرق مخالفة للأنظمة والتعليمات جريمة يعاقب عليها القانون"),
    "before-import", cite("moi-fireworks-2025"), "secondary", { by: "importer" }),
  release("moi-forensic", [81], b("The approval of MOI's Forensic Laboratories", "موافقة إدارة المختبرات الجنائية"), [], "list"),
  release("moi-counterfeit", [82], b("The approval of MOI's Counterfeiting and Forgery Department", "موافقة إدارة مكافحة التزييف والتزوير"), [], "list", approval(b("The approval of MOI's Counterfeiting and Forgery Department, before the goods ship", "موافقة إدارة مكافحة التزييف والتزوير، قبل شحن البضاعة"))),
  release("moi-security", [83], b("The approval of MOI's General Department of Security Systems", "موافقة الإدارة العامة للأنظمة الأمنية"), [], "list", approval(b("The approval of MOI's General Department of Security Systems, before the goods ship", "موافقة الإدارة العامة للأنظمة الأمنية، قبل شحن البضاعة"))),
  release("moi-weapons", [85], b("Release by MOI's General Department of Weapons Investigations, on the Minister's import licence", "إفراج الإدارة العامة لمباحث السلاح بوزارة الداخلية، على ترخيص الوزير بالاستيراد"), cite("kw-law-13-1991", "16"), "text"),
  R("weapons-licence", "moi-weapons", { kgac: [85] }, "licence", b("Weapons and ammunition are imported only under a licence from the Minister of Interior or the Minister's delegate, which may be limited to types of weapon or carry conditions and may not be transferred; it is granted only to a Kuwaiti of 21 or over, of good conduct, holding the licences of the other bodies concerned, and runs one year without renewal", "لا يجوز بغير ترخيص من وزير الداخلية أو من يفوضه استيراد الأسلحة أو الذخائر، وله قصر الترخيص على أنواع معينة أو تقييده بشروط، ولا يجوز النزول عنه أو تحويله إلى الغير؛ ويشترط فيمن يرخص له أن يكون كويتي الجنسية لا يقل سنه عن إحدى وعشرين سنة، محمود السيرة، حاصلاً على التراخيص اللازمة من الجهات المعنية الأخرى، ويصدر ترخيص الاستيراد لمدة عام غير قابلة للتجديد"),
    "before-import", cite("kw-law-13-1991", "16", "17", "R21"), "text", { by: "importer",
      unmet: { what: b("Up to seven years in prison and a fine of up to KD 7,000; the shop closed and the weapons confiscated", "الحبس حتى سبع سنوات وغرامة حتى 7000 دينار، وغلق المحل ومصادرة الأسلحة"), cite: cite("kw-law-13-1991", "24") },
      ...approval(b("The Minister of Interior's licence to import the weapons or ammunition, valid one year, before the goods ship", "ترخيص وزير الداخلية باستيراد الأسلحة أو الذخائر، ساري لمدة عام، قبل شحن البضاعة")) }),
  // (named only on silencers and exhaust parts, 8708.92: not on vehicles, which customs examines as any goods)
  release("moi-traffic", [86], b("The release of the silencers and exhaust parts by the General Traffic Department's technical inspection section", "إفراج قسم الفحص الفني في الإدارة العامة للمرور عن كاتمات الصوت وأجزاء العوادم"), [], "list"),
  release("cbk", [10], b("The Central Bank of Kuwait's approval", "موافقة بنك الكويت المركزي"), [], "list", approval(b("The Central Bank of Kuwait's approval, before the goods ship", "موافقة بنك الكويت المركزي، قبل شحن البضاعة"))),
  release("moc", [11], b("The Ministry of Communications' approval", "موافقة وزارة المواصلات"), [], "list"),
  release("mod", [12], b("The Ministry of Defence's approval", "موافقة وزارة الدفاع"), [], "list", approval(b("The Ministry of Defence's approval, before the goods ship", "موافقة وزارة الدفاع، قبل شحن البضاعة"))),
  release("mod-cwc", [88], b("The approval of the national committee for the Chemical Weapons Convention", "موافقة اللجنة الوطنية لاتفاقية حظر الأسلحة الكيميائية"), [], "list", approval(b("The approval of the national committee for the Chemical Weapons Convention, before the goods ship", "موافقة اللجنة الوطنية لاتفاقية حظر الأسلحة الكيميائية، قبل شحن البضاعة"))),
  release("dgca", [13], b("The Directorate General of Civil Aviation's approval", "موافقة الإدارة العامة للطيران المدني"), [], "list", approval(b("The Directorate General of Civil Aviation's approval, before the goods ship", "موافقة الإدارة العامة للطيران المدني، قبل شحن البضاعة"))),
  R("drone-permit", "dgca", { hs: DRONES }, "licence", b("No drone, its programming or systems, or any of its parts may be imported without a permit from the Civil Aviation Authority", "لا يجوز استيراد الطائرة بدون طيار أو برمجتها أو أنظمتها أو قطع أو أجزاء منها إلا بعد الحصول على تصريح من الهيئة العامة للطيران المدني"),
    "before-import", cite("kw-dl-89-2026", "12"), "text", { by: "importer", unmet: { what: b("Up to three years in prison and a fine of KD 3,000 to 5,000; the drone may be confiscated", "الحبس حتى ثلاث سنوات وغرامة من 3000 إلى 5000 دينار، ويجوز مصادرة الطائرة"), cite: cite("kw-dl-89-2026", "35", "37") },
      ...approval(b("The Civil Aviation Authority's permit and the Ministry of Interior's approval for the drones, before the goods ship", "تصريح الهيئة العامة للطيران المدني وموافقة وزارة الداخلية للطائرات بدون طيار، قبل شحن البضاعة")) }),
  R("drone-approval", "moi", { hs: DRONES }, "approval", b("No drone, its programming or systems, or any of its parts may be imported without the approval of the Ministry of Interior", "لا يجوز استيراد الطائرة بدون طيار أو برمجتها أو أنظمتها أو قطع أو أجزاء منها إلا بعد الحصول على موافقة وزارة الداخلية"),
    "before-import", cite("kw-dl-89-2026", "12"), "text", { by: "importer", unmet: { what: b("Up to three years in prison and a fine of KD 3,000 to 5,000; the drone may be confiscated", "الحبس حتى ثلاث سنوات وغرامة من 3000 إلى 5000 دينار، ويجوز مصادرة الطائرة"), cite: cite("kw-dl-89-2026", "35", "37") },
      ...approval(b("The Civil Aviation Authority's permit and the Ministry of Interior's approval for the drones, before the goods ship", "تصريح الهيئة العامة للطيران المدني وموافقة وزارة الداخلية للطائرات بدون طيار، قبل شحن البضاعة")) }),
  R("drone-frequencies", "citra", { hs: DRONES }, "document", b("The radio frequencies a drone's operating and control systems use lie within the bands CITRA assigns and allows", "تكون الترددات اللاسلكية المستخدمة في أنظمة تشغيل الطائرة والتحكم فيها ضمن النطاقات المخصصة والمسموح بها من هيئة الاتصالات"),
    "before-import", cite("kw-dl-89-2026", "22"), "text", { by: "importer" }),
  release("kpc", [15], b("Kuwait Petroleum Corporation's approval", "موافقة مؤسسة البترول الكويتية"), [], "list", approval(b("Kuwait Petroleum Corporation's approval, before the goods ship", "موافقة مؤسسة البترول الكويتية، قبل شحن البضاعة"))),
  release("nccal", [19], b("The National Council for Culture, Arts and Letters' approval", "موافقة المجلس الوطني للثقافة والفنون والآداب"), cite("kw-amiri-11-1960"), "list"),
  R("nccal-notice", "nccal", { kgac: [19] }, "document", b("Whoever imports an antiquity reports it to the National Council for Culture, Arts and Letters within three days of its arrival", "على كل من يستورد أثراً أن يبلغ عنه المجلس الوطني للثقافة والفنون والآداب خلال ثلاثة أيام من وصوله"),
    "on-arrival", cite("kw-amiri-11-1960", "22"), "text", { by: "importer" }),
  release("moci-metals", [27], b("Inspection and hallmarking by MOCI's Precious Metals Department", "الفحص والدمغ من إدارة المعادن الثمينة بوزارة التجارة والصناعة"), cite("moci-165-2019", "3"), "list"),
  R("hallmark", "moci-metals", { kgac: [27] }, "inspection", b("Imported precious metal articles are examined and hallmarked under Decree-Law 23/1980, except those bearing a brand whose hallmark a published resolution approves, and 24-carat gold and silver bars of 1 to 100 grams of those brands, engraved with serial numbers and backed by a certificate of origin the Embassy of Kuwait attests and the purchase invoice", "تُفحص مشغولات المعادن الثمينة المستوردة وتُدمغ وفق المرسوم بالقانون 23/1980، عدا الموسومة بعلامة تجارية اعتُمد خاتم دمغها بقرار منشور، والسبائك الذهبية والفضية عيار 24 من وزن 1 إلى 100 جرام الموسومة بتلك العلامات المحفورة بأرقام مسلسلة والمصحوبة بشهادة منشأ مصدقة من سفارة دولة الكويت وفاتورة الشراء"),
    "before-release", cite("moci-165-2019", "1", "2", "3"), "text", { by: "agency" }),
  release("other", [99], b("Another government agency's approval, as the tariff marks it", "موافقة جهة حكومية أخرى كما يحددها التعريف الجمركي"), [], "list"),
  R("exhausts", "moci", { hs: ["870892"] }, "prohibition", b("Modified sports exhaust systems may not be imported", "يحظر استيراد أنظمة العوادم الرياضية المعدلة"), "before-import", cite("moci-76-2022", "1"), "text"),
  R("asbestos", "moci", { hs: ASBESTOS }, "prohibition", b("Asbestos materials, and the pipes, sheets and every other product made with asbestos, may not be imported", "يحظر استيراد مواد الأسبستوس وأنابيبه وألواحه وسائر المنتجات المصنوعة منه"), "before-import", cite("kw-decree-26-1995", "2", "annex"), "text",
    { unmet: { what: b("Not admitted", "لا تُقبل", "Не допускается"), cite: cite("kw-decree-26-1995", "2") } }),
  R("vehicle-age", "moci", { hs: VEHICLES }, "prohibition", b("Vehicles more than ten years past their year of manufacture may not be imported. The Minister may waive it in the public interest; the resolution exempts, once, the vehicles Kuwaiti students and employees abroad owned there, and exempts vehicles equipped for people with disabilities, private cars registered in Kuwait and brought back, the vehicles of diplomats and international organisations, and historic and rare vehicles", "يحظر استيراد المركبات التي مضى على سنة صنعها أكثر من عشر سنوات. وللوزير التجاوز عن ذلك وفقاً لمقتضيات المصلحة العامة، ويستثني القرار لمرة واحدة مركبات الطلبة المبتعثين والموظفين الكويتيين العاملين في الخارج التي امتلكوها أثناء دراستهم أو عملهم، ويستثني المركبات المجهزة لذوي الاحتياجات الخاصة، والسيارات الخاصة المسجلة في الكويت المعاد استيرادها، ومركبات أعضاء السلك الدبلوماسي والمنظمات الدولية، والمركبات التاريخية والأثرية والنادرة"),
    "before-import", cite("moci-59-2010", "2"), "secondary", { maxAge: 10, doc: "VEHEX", by: "importer",
      // (the Ministry's exemption is its decision: the importer puts it on the file, at any time, and the check shows it)
      ask: { rule: "G-VEHEX", owner: "importer", due: "before_declaration", note: b("The Ministry of Commerce and Industry's exemption, if it gave one for a vehicle past the age limit", "استثناء وزارة التجارة والصناعة، إن منحته لمركبة تجاوزت حد العمر"),
        optional: b("With it, a vehicle more than ten years past its year of manufacture shows as exempted, with the Ministry's decision.", "بوجوده تظهر المركبة التي مضى على صنعها أكثر من عشر سنوات مستثناة، بقرار الوزارة.") },
      unmet: { what: b("Not admitted unless the Ministry of Commerce and Industry exempts the vehicle", "لا تُقبل ما لم تستثنِ وزارة التجارة والصناعة المركبة"), cite: cite("moci-59-2010", "2") } }),
];

/** A requirement by its id. */
export const REQUIREMENT: Record<string, Requirement> = Object.fromEntries(REQUIREMENTS.map((r) => [r.id, r]));
