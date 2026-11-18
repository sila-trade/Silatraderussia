import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import type { Goods } from "./types";
import { listIn } from "../i18n";

// Sila's regulatory corpus (docs/adr/0025): the bodies that take part in an import into Kuwait, the instruments they act
// under, and how a rule cites them. The texts themselves, article by article as their publishers print them, are in
// web/public/law/<instrument>.json (built by scripts/law/build.py from the sources named here, watched for changes by the
// regulation watcher); the rules that read a file (requirements.ts, agency.ts, engine.ts) cite them with `cite()`.
//
// Nothing here is a summary of what a law says: each instrument is named as its publisher names it, with where its text
// comes from. Where Sila holds no text (a standard sold by its publisher, a rulebook under licence, a page that answers only
// from Kuwait, a law not yet obtained), the instrument is listed for what cites it, marked as such, and no rule says more
// than its source does.

const b = (en: string, ar: string): Bi => ({ en, ar });

// ------------------------------------------------------------------ the bodies

export type BodyId =
  | "kgac" | "moci" | "moci-metals" | "pafn" | "paaf" | "paaf-animal" | "paaf-plant" | "moh" | "moh-drugs" | "moh-rodent" | "moh-radiation"
  | "pai" | "pai-cs" | "pai-ksm" | "pai-labs" | "moinfo" | "moinfo-works" | "moinfo-eng" | "moi" | "moi-forensic" | "moi-counterfeit"
  | "moi-security" | "moi-weapons" | "moi-traffic" | "cbk" | "moc" | "mod" | "mod-cwc" | "dgca" | "kff" | "kpc" | "nccal" | "citra"
  | "epa" | "epa-chem" | "epa-ozone" | "epa-waste" | "other"
  | "gcc" | "gso" | "kcci" | "pam" | "cait" | "kpa" | "fiu" | "kdipa" | "icc" | "uncitral" | "dcsa" | "wco" | "un";

export type Body = {
  id: BodyId;
  name: Bi;
  /** the initials it goes by, where it has them */
  abbr?: string;
  /** the name it goes by on a file and in a list of approvals, where shorter than its full name */
  short?: Bi;
  /** the kind of goods its approval marks a file's goods as (its departments take their authority's unless they set one) */
  goods?: Goods;
  parent?: BodyId;
  /** KGAC's numbers for it in the customs system: the tariff names it on each line whose release it gives */
  kgac?: number[];
  /** what it does in an import, in one line */
  role: Bi;
  /** the systems it decides in (Sila records its decisions with their reference) */
  systems?: Bi[];
  site?: string;
};

const body = (id: BodyId, name: Bi, role: Bi, x: Partial<Body> = {}): Body => ({ id, name, role, ...x });

export const BODIES: Body[] = [
  body("kgac", b("General Administration of Customs", "الإدارة العامة للجمارك"), b("Clears goods in and out: the declaration, duty, inspection and release, in its automated customs system. Releases restricted goods only once the agency that approves them has.", "تتولى التخليص على البضائع: البيان الجمركي والرسوم والمعاينة والإفراج في نظامها الجمركي الآلي، ولا تفرج عن البضائع المقيدة إلا بعد موافقة الجهة المختصة."),
    { abbr: "KGAC", systems: [b("The automated customs system", "النظام الجمركي الآلي"), b("Customs eServices", "الخدمات الإلكترونية للجمارك")], site: "https://www.customs.gov.kw" }),
  body("moci", b("Ministry of Commerce and Industry", "وزارة التجارة والصناعة"), b("Licenses importers (the import licence and commercial registration), issues Kuwaiti certificates of origin, and polices commercial fraud and consumer protection.", "ترخّص للمستوردين (ترخيص الاستيراد والسجل التجاري)، وتصدر شهادات المنشأ الكويتية، وتراقب الغش التجاري وحماية المستهلك."),
    { abbr: "MOCI", site: "https://www.moci.gov.kw" }),
  body("moci-metals", b("Ministry of Commerce and Industry, Precious Metals Department", "وزارة التجارة والصناعة – إدارة المعادن الثمينة"), b("Inspects and hallmarks imported gold, jewellery and precious stones.", "تفحص الذهب والمجوهرات والأحجار الكريمة المستوردة وتدمغها."), { parent: "moci", kgac: [27] }),
  body("pafn", b("Public Authority for Food and Nutrition", "الهيئة العامة للغذاء والتغذية"), b("Approves imported food: the importer's prior approval and product registration, the documents, the inspection at the border, samples to its laboratories, and the food's release.", "تعتمد الأغذية المستوردة: الموافقة المسبقة وتسجيل المنتجات والوثائق والفحص في المنفذ وسحب العينات إلى مختبراتها والإفراج عن الغذاء."),
    { abbr: "PAFN", short: b("PAFN", "هيئة الغذاء"), kgac: [2], systems: [b("The automated system for imported food", "النظام الآلي للأغذية المستوردة"), b("Raqeb (product registration)", "منصة رقيب (تسجيل المنتجات)")], site: "https://www.pafn.gov.kw", goods: "food" }),
  body("paaf", b("Public Authority for Agriculture Affairs and Fish Resources", "الهيئة العامة لشئون الزراعة والثروة السمكية"), b("Animal and plant health at the border: import permits for live animals, animal products, fish, plants, seeds, fertilisers and pesticides, and their quarantine.", "الصحة الحيوانية والنباتية في المنافذ: تصاريح استيراد الحيوانات الحية ومنتجاتها والأسماك والنباتات والبذور والأسمدة والمبيدات، والحجر عليها."),
    { abbr: "PAAF", short: b("PAAF", "هيئة الزراعة"), kgac: [1], site: "https://www.paaf.gov.kw", goods: "agri" }),
  body("paaf-animal", b("PAAF, Animal Health Department", "الهيئة العامة لشئون الزراعة والثروة السمكية – إدارة الصحة الحيوانية"), b("Veterinary quarantine of live animals and animal products.", "الحجر البيطري على الحيوانات الحية والمنتجات الحيوانية."), { parent: "paaf", kgac: [24] }),
  body("paaf-plant", b("PAAF, Plant Resources Sector", "الهيئة العامة لشئون الزراعة والثروة السمكية – قطاع الثروة النباتية"), b("Agricultural quarantine: plants, plant products, seeds, soil and fertilisers.", "الحجر الزراعي على النباتات ومنتجاتها والبذور والتربة والأسمدة."), { parent: "paaf", kgac: [26] }),
  body("moh", b("Ministry of Health", "وزارة الصحة"), b("Approves medicines, medical products and cosmetics, public-health pesticides and radiation sources before they are released.", "تعتمد الأدوية والمنتجات الطبية ومستحضرات التجميل ومبيدات الصحة العامة والمصادر المشعة قبل الإفراج عنها."), { goods: "medical", abbr: "MOH", kgac: [4], site: "https://www.moh.gov.kw" }),
  body("moh-drugs", b("MOH, Drug and Medical Products Registration and Control Administration", "وزارة الصحة – إدارة تسجيل ومراقبة الأدوية الطبية والنباتية"), b("Releases imported medical products and authorises their circulation.", "تفرج عن المنتجات الطبية المستوردة وتصرّح بتداولها."), { parent: "moh", kgac: [29] }),
  body("moh-rodent", b("MOH, Rodent Control Project", "وزارة الصحة – مشروع مكافحة القوارض"), b("Licenses the import of public-health pesticides.", "ترخّص استيراد مبيدات الصحة العامة."), { parent: "moh", kgac: [37] }),
  body("moh-radiation", b("MOH, Radiation Protection Department", "وزارة الصحة – إدارة الوقاية من الإشعاع"), b("Licenses the import of radioactive sources and radiation-emitting devices.", "ترخّص استيراد المصادر المشعة والأجهزة المصدرة للإشعاع."), { parent: "moh", kgac: [38] }),
  body("pai", b("Public Authority for Industry", "الهيئة العامة للصناعة"), b("Conformity of regulated products to Kuwaiti, Gulf and international standards (the Kuwait Conformity Assurance Scheme, KUCAS), industrial licences and the customs exemptions for industry.", "مطابقة المنتجات الخاضعة للرقابة للمواصفات الكويتية والخليجية والدولية (نظام ضمان المطابقة الكويتي KUCAS)، والتراخيص الصناعية والإعفاءات الجمركية للصناعة."),
    { abbr: "PAI", short: b("PAI", "هيئة الصناعة"), kgac: [5], systems: [b("Tabeq, the conformity platform", "منصة طابق للمطابقة")], site: "https://www.pai.gov.kw", goods: "regulated" }),
  body("pai-cs", b("PAI, Customer Service Department", "الهيئة العامة للصناعة – إدارة خدمة العملاء"), b("Receives conformity requests for imported goods.", "تستقبل طلبات المطابقة للسلع المستوردة."), { parent: "pai", kgac: [51] }),
  body("pai-ksm", b("PAI, Standards and Metrology Department", "الهيئة العامة للصناعة – إدارة المواصفات والمقاييس"), b("Runs KUCAS: the inspection report and technical evaluation behind each consignment, and the certificate of conformity.", "تدير نظام KUCAS: تقرير الفحص والتقييم الفني لكل إرسالية، وشهادة المطابقة."), { parent: "pai", kgac: [52], site: "https://ksm.pai.gov.kw" }),
  body("pai-labs", b("PAI, Quality Laboratories Department", "الهيئة العامة للصناعة – إدارة مختبرات الجودة"), b("Tests samples of regulated products.", "تختبر عينات المنتجات الخاضعة للرقابة."), { parent: "pai", kgac: [53] }),
  body("moinfo", b("Ministry of Information", "وزارة الإعلام"), b("Approves printed matter, recordings and broadcast equipment brought into Kuwait.", "تعتمد المطبوعات والتسجيلات وأجهزة البث الواردة إلى الكويت."), { kgac: [7] }),
  body("moinfo-works", b("Ministry of Information, Artistic Works Department", "وزارة الإعلام – إدارة المصنفات الفنية"), b("Approves films, recordings and other artistic works.", "تجيز الأفلام والتسجيلات والمصنفات الفنية."), { parent: "moinfo", kgac: [71] }),
  body("moinfo-eng", b("Ministry of Information, Engineering Affairs Sector", "وزارة الإعلام – قطاع الشؤون الهندسية"), b("Approves broadcasting and transmission equipment.", "تعتمد أجهزة البث والإرسال."), { parent: "moinfo", kgac: [72] }),
  body("moi", b("Ministry of Interior", "وزارة الداخلية"), b("Approves weapons, ammunition, security systems and other goods that touch public security, and inspects imported vehicles.", "تعتمد الأسلحة والذخائر والأنظمة الأمنية وغيرها مما يمس الأمن العام، وتفحص المركبات المستوردة."), { abbr: "MOI", kgac: [8] }),
  body("moi-forensic", b("MOI, Forensic Laboratories Department", "وزارة الداخلية – إدارة المختبرات الجنائية"), b("Examines controlled substances and chemicals.", "تفحص المواد والكيماويات الخاضعة للرقابة."), { goods: "chemicals", parent: "moi", kgac: [81] }),
  body("moi-counterfeit", b("MOI, Counterfeiting and Forgery Department", "وزارة الداخلية – إدارة مكافحة التزييف والتزوير"), b("Approves equipment and material that can be used to counterfeit currency or documents.", "تعتمد الأجهزة والمواد التي يمكن استخدامها في تزييف العملة أو المستندات."), { parent: "moi", kgac: [82] }),
  body("moi-security", b("MOI, General Department of Security Systems", "وزارة الداخلية – الإدارة العامة للأنظمة الأمنية"), b("Approves security and surveillance systems.", "تعتمد الأنظمة الأمنية وأنظمة المراقبة."), { parent: "moi", kgac: [83] }),
  body("moi-weapons", b("MOI, General Department of Weapons Investigations", "وزارة الداخلية – الإدارة العامة لمباحث السلاح"), b("Licenses weapons and ammunition.", "ترخّص الأسلحة والذخائر."), { parent: "moi", kgac: [85] }),
  body("moi-traffic", b("MOI, General Traffic Department, Technical Inspection", "وزارة الداخلية – الإدارة العامة للمرور – قسم الفحص الفني"), b("Inspects imported vehicles.", "تفحص المركبات المستوردة."), { parent: "moi", kgac: [86] }),
  body("cbk", b("Central Bank of Kuwait", "بنك الكويت المركزي"), b("Banking and payments regulator; approves the import of banknotes and coins.", "الجهة الرقابية على البنوك والمدفوعات، وتعتمد استيراد الأوراق النقدية والمسكوكات."), { abbr: "CBK", kgac: [10], site: "https://www.cbk.gov.kw" }),
  body("moc", b("Ministry of Communications", "وزارة المواصلات"), b("Approves the communications goods the tariff names it for.", "تعتمد سلع الاتصالات التي يحددها لها التعريف الجمركي."), { kgac: [11] }),
  body("mod", b("Ministry of Defence", "وزارة الدفاع"), b("Approves goods with military use.", "تعتمد السلع ذات الاستخدام العسكري."), { kgac: [12] }),
  body("mod-cwc", b("Ministry of Defence, National Committee for the Chemical Weapons Convention", "وزارة الدفاع – اللجنة الوطنية لمتابعة اتفاقية حظر الأسلحة الكيميائية"), b("Approves chemicals scheduled under the Chemical Weapons Convention.", "تعتمد الكيماويات المدرجة في جداول اتفاقية حظر الأسلحة الكيميائية."), { goods: "chemicals", parent: "mod", kgac: [88] }),
  body("dgca", b("Directorate General of Civil Aviation", "الإدارة العامة للطيران المدني"), b("Approves aircraft, their parts and drones.", "تعتمد الطائرات وقطع غيارها والطائرات المسيّرة."), { abbr: "DGCA", kgac: [13] }),
  body("kff", b("Kuwait Fire Force", "قوة الإطفاء العام"), b("Approves fire-fighting and fire-safety equipment and material.", "تعتمد معدات ومواد مكافحة الحريق والسلامة من الحريق."), { goods: "chemicals", abbr: "KFF", kgac: [14] }),
  body("kpc", b("Kuwait Petroleum Corporation", "مؤسسة البترول الكويتية"), b("Approves petroleum products the tariff names it for.", "تعتمد المنتجات البترولية التي يحددها لها التعريف الجمركي."), { abbr: "KPC", kgac: [15] }),
  body("nccal", b("National Council for Culture, Arts and Letters", "المجلس الوطني للثقافة والفنون والآداب"), b("Antiquities and works of art.", "الآثار والأعمال الفنية."), { abbr: "NCCAL", kgac: [19] }),
  body("citra", b("Communication and Information Technology Regulatory Authority", "الهيئة العامة للاتصالات وتقنية المعلومات"), b("Type approval of telecommunications and radio equipment, released at its offices in the customs posts.", "اعتماد نوع أجهزة الاتصالات والأجهزة الراديوية، والإفراج عنها من مكاتبها في المنافذ الجمركية."), { goods: "radio", abbr: "CITRA", kgac: [28], site: "https://www.citra.gov.kw" }),
  body("epa", b("Environment Public Authority", "الهيئة العامة للبيئة"), b("Chemicals, ozone-depleting substances, wastes and protected species.", "المواد الكيميائية والمواد المستنفدة للأوزون والنفايات والأنواع المحمية."), { abbr: "EPA", site: "https://epa.gov.kw" }),
  body("epa-chem", b("EPA, Chemical Safety Department", "الهيئة العامة للبيئة – إدارة السلامة الكيميائية"), b("Approves imported chemicals: the documents (licence, safety data sheet), samples to accredited laboratories, then release.", "تعتمد المواد الكيميائية المستوردة: المستندات (الترخيص وصحيفة بيانات السلامة) ثم العينات إلى المختبرات المعتمدة ثم الإفراج."), { goods: "chemicals", parent: "epa", kgac: [30] }),
  body("epa-ozone", b("EPA, Air Quality Monitoring Department, Ozone Section", "الهيئة العامة للبيئة – إدارة رصد جودة الهواء – قسم الأوزون"), b("Ozone-depleting substances and the equipment that contains them.", "المواد المستنفدة لطبقة الأوزون والأجهزة المحتوية عليها."), { parent: "epa", kgac: [31] }),
  body("epa-waste", b("EPA, Waste Management Department", "الهيئة العامة للبيئة – إدارة المخلفات"), b("Wastes, used goods and scrap.", "النفايات والسلع المستعملة والخردة."), { goods: "chemicals", parent: "epa", kgac: [32] }),
  body("other", b("Another government agency", "جهة حكومية أخرى"), b("Goods the tariff marks for another agency's release, or as prohibited.", "سلع يحدد التعريف الجمركي إفراجها من جهة أخرى، أو يحظرها."), { kgac: [99] }),
  // bodies the corpus cites that release nothing at the border
  body("gcc", b("Cooperation Council for the Arab States of the Gulf", "مجلس التعاون لدول الخليج العربية"), b("The customs union: the common customs law, the common tariff and the treatment of Gulf products.", "الاتحاد الجمركي: القانون الجمركي الموحد والتعرفة الموحدة ومعاملة المنتجات الخليجية."), { abbr: "GCC" }),
  body("gso", b("GCC Standardization Organization", "هيئة التقييس لدول مجلس التعاون"), b("Gulf technical regulations and standards, and the G-mark.", "اللوائح الفنية والمواصفات الخليجية وعلامة المطابقة الخليجية."), { abbr: "GSO" }),
  body("kcci", b("Kuwait Chamber of Commerce and Industry", "غرفة تجارة وصناعة الكويت"), b("Registers traders and certifies documents.", "تسجل التجار وتصادق على المستندات."), { abbr: "KCCI" }),
  body("pam", b("Public Authority for Manpower", "الهيئة العامة للقوى العاملة"), b("Authenticates the signatures of a company's authorised signatories.", "تعتمد تواقيع المفوضين بالتوقيع عن الشركة."), { abbr: "PAM" }),
  body("cait", b("Central Agency for Information Technology", "الجهاز المركزي لتكنولوجيا المعلومات"), b("Electronic transactions and electronic signatures.", "المعاملات الإلكترونية والتوقيع الإلكتروني."), { abbr: "CAIT" }),
  body("kpa", b("Kuwait Ports Authority", "مؤسسة الموانئ الكويتية"), b("Ports: berths, cargo handling and shipping agents.", "الموانئ: الأرصفة ومناولة البضائع والوكلاء الملاحيون."), { abbr: "KPA" }),
  body("fiu", b("Kuwait Financial Intelligence Unit", "وحدة التحريات المالية الكويتية"), b("Anti-money-laundering reporting.", "الإخطار عن غسل الأموال وتمويل الإرهاب."), { abbr: "KwFIU" }),
  body("kdipa", b("Kuwait Direct Investment Promotion Authority", "هيئة تشجيع الاستثمار المباشر"), b("Licensed investments and their customs exemptions.", "الاستثمارات المرخصة وإعفاءاتها الجمركية."), { abbr: "KDIPA" }),
  body("icc", b("International Chamber of Commerce", "غرفة التجارة الدولية"), b("Trade rules parties adopt by contract: Incoterms, UCP, URC and their electronic supplements.", "قواعد تجارية يعتمدها الأطراف بالعقد: إنكوترمز وUCP وURC وملاحقها الإلكترونية."), { abbr: "ICC" }),
  body("uncitral", b("United Nations Commission on International Trade Law", "لجنة الأمم المتحدة للقانون التجاري الدولي"), b("Model laws on electronic commerce and transferable records.", "القوانين النموذجية للتجارة الإلكترونية والسجلات القابلة للتحويل."), { abbr: "UNCITRAL" }),
  body("dcsa", b("Digital Container Shipping Association", "رابطة الشحن الرقمي بالحاويات"), b("Open standards for the electronic bill of lading and its transfer between platforms.", "معايير مفتوحة لسند الشحن الإلكتروني ونقله بين المنصات."), { abbr: "DCSA" }),
  body("wco", b("World Customs Organization", "منظمة الجمارك العالمية"), b("The Harmonized System and the customs data model.", "النظام المنسق ونموذج البيانات الجمركية."), { abbr: "WCO" }),
  body("un", b("United Nations", "الأمم المتحدة"), b("Conventions on carriage of goods and on chemicals and wastes.", "اتفاقيات نقل البضائع والمواد الكيميائية والنفايات."), { abbr: "UN" }),
];

export const BODY: Record<BodyId, Body> = Object.fromEntries(BODIES.map((x) => [x.id, x])) as Record<BodyId, Body>;
/** The body KGAC's number stands for, as the tariff uses it. */
export const BODY_BY_KGAC: Record<number, BodyId> = Object.fromEntries(BODIES.flatMap((x) => (x.kgac ?? []).map((n) => [n, x.id]))) as Record<number, BodyId>;
/**
 * The legal body an agency is on Sila: the body behind the tariff's agency numbers it answers for. Everything an agency
 * does here follows from that body's scheme, never from the record's own id.
 */
export const bodyOf = (o?: { id: string; agencies?: number[] }): string => o?.agencies?.map((n) => BODY_BY_KGAC[n]).find((x) => !!x && x !== "other") ?? o?.id ?? "";
/** The kind of goods a KGAC number's approval marks a file's goods as: its body's, else its authority's. */
export const goodsOfNumber = (n: number): Goods | undefined => { const id = BODY_BY_KGAC[n]; return id ? BODY[id].goods ?? BODY[authorityOf(id) as BodyId]?.goods : undefined; };
/** A tariff line's agencies make it food: the food authority's approval (goods "food" in the corpus). */
export const isFoodBy = (agencies: number[]) => agencies.some((n) => goodsOfNumber(n) === "food");
/** The authority a body belongs to: PAAF for its Animal Health Department, the body itself otherwise. */
export const authorityOf = (id: string): string => BODY[id as BodyId]?.parent ?? id;
/** The authority an agency on Sila is (bodyOf, then authorityOf). */
export const authority = (o?: { id: string; agencies?: number[] }) => authorityOf(bodyOf(o));
/** The tariff's agency numbers for an authority: its own and its departments'. */
export const numbersOf = (id: string) => [...(BODY[id as BodyId]?.kgac ?? []), ...BODIES.filter((x) => x.parent === id).flatMap((x) => x.kgac ?? [])];
/**
 * The bodies that act on a file before the goods arrive, each a desk on Sila, with the tariff's numbers its desk answers
 * for (docs/build/STAGE-B-PLAN.md §2). A body's other numbers mark a licence the importer brings (the Ministry of
 * Health's for public-health pesticides and radiation, the Environment Public Authority's for ozone and waste): an
 * approval on the trader's file, not a file for the desk. Every other body the tariff names acts through the trader's
 * file: an approval before shipping, a ban, or a step once the goods are here.
 */
export const DESKS: Record<string, number[]> = { pafn: [2], paaf: [1, 24, 26], pai: [5, 51, 52, 53], moh: [4, 29], epa: [30], citra: [28] };
/** The bodies Sila can put on the platform as agencies: the desks. */
export const AGENCY_BODIES = BODIES.filter((x) => !!DESKS[x.id]);
/** The authorities the tariff's agency numbers stand for, each once. */
export const authoritiesOf = (numbers: number[]) => [...new Set(numbers.map((n) => BODY_BY_KGAC[n]).filter((x): x is BodyId => !!x).map(authorityOf))];

/** The name a body goes by on a file: its short name, else its initials with its Arabic name. */
export const bodyShort = (id: BodyId): Bi => { const x = BODY[id]; return x.short ?? (x.abbr ? b(x.abbr, x.name.ar) : x.name); };
/**
 * A body named in full, its initials in brackets after: "Public Authority for Food and Nutrition (PAFN)"; a department
 * after its authority, so named in full too: "Public Authority for Agriculture Affairs and Fish Resources (PAAF), Animal
 * Health Department". Arabic names the body in full and needs no initials.
 */
export const bodyName = (id: BodyId): Bi => {
  const x = BODY[id];
  const p = x.parent ? BODY[x.parent] : undefined;
  if (p?.abbr && x.name.en.startsWith(`${p.abbr}, `)) return b(`${p.name.en} (${p.abbr}), ${x.name.en.slice(p.abbr.length + 2)}`, x.name.ar);
  return x.abbr ? b(`${x.name.en} (${x.abbr})`, x.name.ar) : x.name;
};

// ------------------------------------------------------------------ the instruments

/**
 * `text`: what the corpus holds of it. "full": every article, verbatim, in web/public/law/<id>.json; "partial": the
 * articles its source page prints; "reference": no text (a standard or rulebook its publisher sells, a source that answers
 * only from Kuwait, a text not yet obtained), cited for what it is.
 */
export type Instrument = {
  id: string;
  body: BodyId;
  kind: "law" | "decree-law" | "amiri-decree" | "gcc-law" | "agreement" | "regulation" | "ministerial-resolution" | "decision" | "list" | "guideline" | "technical-regulation" | "standard" | "rules" | "model-law" | "convention" | "instruction" | "service" | "data";
  title: Bi;
  /** how a citation names it: "PAFN Resolution 6/2023" */
  short: Bi;
  issued?: string;
  status: "in-force" | "superseded" | "unverified";
  text: "full" | "partial" | "reference";
  /** where its text, or the page that describes it, is published */
  source: string;
  /** the text answers only from Kuwait (Sila reads it once it runs there) */
  kuwaitOnly?: true;
  /** where the corpus's knowledge of it comes from, when not from its text */
  via?: Bi;
  note?: Bi;
};

const inst = (id: string, body: BodyId, kind: Instrument["kind"], title: Bi, short: Bi, source: string, x: Partial<Instrument> = {}): Instrument =>
  ({ id, body, kind, title, short, source, status: "in-force", text: "full", ...x });

/** an instruction read from the PDF customs publishes, which answers only from Kuwait; its text not yet in the corpus */
const KGAC_PDF = { text: "reference" as const, kuwaitOnly: true as const,
  via: b("The PDF customs publishes in its list of circulars and instructions, read 29 October 2026; text not yet in the corpus", "ملف PDF المنشور في قائمة التعاميم والتعليمات الجمركية، قُرئ في 29 أكتوبر 2026؛ النص لم يُضَف إلى السجل بعد") };

export const INSTRUMENTS: Instrument[] = [
  // ---------------------------------------------------------------- customs, origin and the right to import
  inst("gcc-ccl", "gcc", "gcc-law", b("Common Customs Law of the GCC States", "قانون (نظام) الجمارك الموحد لدول مجلس التعاون لدول الخليج العربية"), b("GCC Common Customs Law", "قانون الجمارك الموحد"),
    "https://gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1274258180.pdf", { issued: "2003-01-01", note: b("In force in Kuwait by Law 10/2003. The corpus holds the GCC Secretariat's English reference text; the Arabic is authentic.", "نافذ في الكويت بالقانون 10/2003. يحتفظ السجل بالنص الإنجليزي المرجعي للأمانة العامة؛ والنص العربي هو المعتمد.") }),
  inst("gcc-uea-1981", "gcc", "agreement", b("Unified Economic Agreement between the GCC States (1981)", "الاتفاقية الاقتصادية الموحدة بين دول مجلس التعاون (1981)"), b("GCC Unified Economic Agreement", "الاتفاقية الاقتصادية الموحدة"),
    "https://www.gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1274259370.pdf", { issued: "1981-11-11", status: "superseded", note: b("Replaced by the GCC Economic Agreement of 2001; its rule for national products (Art. 3: 40% value added in the GCC, a certificate of origin authenticated by the government) is the one the customs union's practice still follows.", "حلّت محلها الاتفاقية الاقتصادية لعام 2001، وما زال عمل الاتحاد الجمركي يتبع قاعدتها للمنتجات الوطنية (المادة 3: قيمة مضافة 40% وشهادة منشأ مصدقة من الجهة الحكومية).") }),
  inst("gcc-ea-2001", "gcc", "agreement", b("Economic Agreement between the GCC States (2001)", "الاتفاقية الاقتصادية بين دول مجلس التعاون (2001)"), b("GCC Economic Agreement", "الاتفاقية الاقتصادية لدول المجلس"),
    "https://www.gcc-sg.org", { issued: "2001-12-31", text: "reference", via: b("GCC Secretariat General; text not yet in the corpus", "الأمانة العامة لمجلس التعاون؛ النص لم يُضَف إلى السجل بعد") }),
  inst("kw-tariff", "kgac", "data", b("Kuwait's integrated customs tariff (12-digit): the GCC Integrated Customs Tariff on HS 2022", "التعريفة الجمركية المتكاملة لدولة الكويت (12 رقماً): التعرفة الجمركية المتكاملة لدول مجلس التعاون على النظام المنسق 2022"), b("Kuwait customs tariff", "التعريفة الجمركية الكويتية"),
    "https://www.customs.gov.kw/CustomAnnouncement", { issued: "2025-01-01", text: "reference", kuwaitOnly: true,
      via: b("Held by Sila as data: the GCC Integrated Customs Tariff's codes and descriptions as Dubai Customs publishes them (HS Code Master), the WCO's HS 2022 names, and each line's duty, unit, the agencies whose release it needs and the prohibitions by KGAC's own numbers (hscode-kw.com)", "يحتفظ بها صلة كبيانات: رموز التعرفة الجمركية المتكاملة لدول مجلس التعاون وأوصافها كما تنشرها جمارك دبي، وأسماء النظام المنسق 2022 من منظمة الجمارك العالمية، ورسوم كل بند ووحدته والجهات التي يلزم إفراجها والمحظورات بأرقام الجمارك نفسها"),
      note: b("Issued by the GCC Customs Union Authority in December 2024 and applied in Kuwait from 1 January 2025 (Customs Instruction 57/2024). Lines of HS 2022 that Kuwait's copy lacked are taken from the GCC tariff and carry, until KGAC's own line is read, the agencies of the line that held their goods before.", "أصدرتها هيئة الاتحاد الجمركي لدول مجلس التعاون في ديسمبر 2024 وتطبق في الكويت منذ 1 يناير 2025 (التعليمات الجمركية 57/2024). البنود التي خلت منها نسخة الكويت من النظام المنسق 2022 مأخوذة من التعرفة الخليجية، وتحمل الجهات التي كانت على البند الذي حمل بضاعتها من قبل، حتى يُقرأ بند الجمارك نفسه.") }),
  inst("kgac-instr-57-2024", "kgac", "instruction", b("Customs Instruction 57 of 2024 on applying the GCC Integrated Customs Tariff at 12 digits", "التعليمات الجمركية رقم 57 لسنة 2024 بشأن تطبيق التعرفة الجمركية المتكاملة لدول مجلس التعاون على مستوى 12 رقماً"), b("Customs Instruction 57/2024", "التعليمات الجمركية 57/2024"),
    "https://www.customs.gov.kw/CustomAnnouncement", { issued: "2024-12-18", text: "reference", kuwaitOnly: true, via: b("KGAC's list of customs circulars and instructions; text not yet in the corpus", "قائمة التعاميم والتعليمات الجمركية؛ النص لم يُضَف إلى السجل بعد") }),
  inst("wco-hs-2022", "wco", "convention", b("The Harmonized Commodity Description and Coding System, 2022 edition", "النظام المنسق لتصنيف وتبويب السلع، إصدار 2022"), b("HS 2022", "النظام المنسق 2022"),
    "https://www.wcoomd.org/en/topics/nomenclature/instrument-and-tools/hs-nomenclature-2022-edition/hs-nomenclature-2022-edition.aspx", { issued: "2022-01-01", text: "reference",
      via: b("Held by Sila as data: the names of its headings, groups and subheadings", "يحتفظ بها صلة كبيانات: أسماء البنود والمجموعات والبنود الفرعية") }),
  inst("kw-law-43-1964", "moci", "law", b("Law 43 of 1964 on Import", "القانون رقم 43 لسنة 1964 بشأن الاستيراد"), b("Import Law 43/1964", "قانون الاستيراد 43/1964"), "https://naserlawyer.com", { issued: "1964-11-26" }),
  inst("kw-law-21-1964", "kgac", "law", b("Law 21 of 1964 on the Uniform Law for the Boycott of Israel", "القانون رقم 21 لسنة 1964 بشأن القانون الموحد لمقاطعة إسرائيل"), b("Boycott Law 21/1964", "قانون المقاطعة 21/1964"),
    "https://www.customs.gov.kw", { text: "reference", via: b("Text not yet in the corpus", "النص لم يُضَف إلى السجل بعد") }),
  inst("cabinet-73-2015", "kgac", "decision", b("Council of Ministers Resolution 73 of 2015 on the integration of government agencies with customs", "قرار مجلس الوزراء رقم 73 لسنة 2015 بشأن ربط الجهات الحكومية بالجمارك"), b("Cabinet Resolution 73/2015", "قرار مجلس الوزراء 73/2015"),
    "https://tfadatabase.org/en/members/kuwait/publication-of-information-for-governments-and-traders", { text: "reference", via: b("KGAC's notification to the WTO (single window: 18 agencies integrated, their approvals configured per HS code and required before release)", "إخطار الجمارك لمنظمة التجارة العالمية (النافذة الواحدة: 18 جهة مرتبطة، وموافقاتها معرّفة لكل بند وإلزامية قبل الإفراج)") }),
  inst("kgac-instr-24-2026", "kgac", "instruction", b("Customs Instruction 24 of 2026 on pre-clearance of goods arriving by land through the customs system", "التعليمات الجمركية رقم 24 لسنة 2026 بشأن تنظيم إجراءات التخليص المسبق للبضائع الواردة عبر المنافذ البرية من خلال النظام الجمركي الآلي"), b("Customs Instruction 24/2026", "التعليمات الجمركية 24/2026"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/5196975800_pdfFile.pdf", { issued: "2026-05-12", ...KGAC_PDF }),
  // the instructions the rules in force rest on (the owner, 29 October: the instrument in force, the newest where several
  // speak to the same thing), each read from the PDF customs publishes (docs/build/KUWAIT-SOURCES-REVIEW.md)
  inst("kgac-instr-104-2017", "kgac", "instruction", b("Customs Instruction 104 of 2017 on the direct automatic transfer of customs duties between the GCC States", "التعليمات الجمركية رقم 104 لسنة 2017 بشأن آلية التحويل الآلي المباشر للرسوم الجمركية بين دول مجلس التعاون"), b("Customs Instruction 104/2017", "التعليمات الجمركية 104/2017"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/1042017.pdf", { issued: "2017-08-14", ...KGAC_PDF, note: b("The broker enters the duty's entitlement number from the barcode on the GCC declaration; a barcode that can't be read needs the import control's approval to enter it by hand", "يُدخل المخلص رقم الاستحقاق من الباركود المطبوع على البيان الخليجي؛ وإذا تعذرت قراءته يلزم موافقة مراقبة الوارد على إدخاله يدوياً") }),
  inst("kgac-instr-24-2024", "kgac", "instruction", b("Customs Instruction 24 of 2024 on the customs system's electronic link with the Ministry of Foreign Affairs for the electronic attestation of documents", "التعليمات الجمركية رقم 24 لسنة 2024 بشأن الربط الإلكتروني مع وزارة الخارجية لإجراء التصديق الإلكتروني على المستندات من خلال النظام الجمركي الآلي"), b("Customs Instruction 24/2024", "التعليمات الجمركية 24/2024"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/1534934600_pdfFile.pdf", { issued: "2024-04-29", ...KGAC_PDF, note: b("In force from 2 June 2024 (Customs Instruction 28/2024 moved its start from 14 May)", "يُعمل بها اعتباراً من 2 يونيو 2024 (عدّلت التعليمات الجمركية 28/2024 موعد تطبيقها من 14 مايو)") }),
  inst("kgac-instr-11-2024", "kgac", "instruction", b("Customs Instruction 11 of 2024 ending the requirement of the Chamber of Commerce and Industry's signature authentication", "التعليمات الجمركية رقم 11 لسنة 2024 بشأن إلغاء اشتراط اعتماد توقيع غرفة تجارة وصناعة الكويت"), b("Customs Instruction 11/2024", "التعليمات الجمركية 11/2024"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/367237200_pdfFile.pdf", { issued: "2024-02-18", ...KGAC_PDF, note: b("Carries the Minister of Commerce and Industry's decision of 4 February 2024: the signature authentication of the Ministry of Social Affairs or the Public Authority for Manpower in place of the Chamber's", "تتضمن قرار وزير التجارة والصناعة بتاريخ 4 فبراير 2024: اعتماد توقيع وزارة الشؤون الاجتماعية أو الهيئة العامة للقوى العاملة بدلاً من اعتماد الغرفة") }),
  inst("kgac-instr-1-2025", "kgac", "instruction", b("Customs Instruction 1 of 2025 adding the undertaking not to dispose to the customs declaration's attachments for imported chemicals", "التعليمات الجمركية رقم 1 لسنة 2025 بشأن إضافة مستند (تعهد بعدم التصرف) في مرفقات البيان الجمركي لشحنات المواد الكيميائية المستوردة في المنافذ الجمركية"), b("Customs Instruction 1/2025", "التعليمات الجمركية 1/2025"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/9141654700_pdfFile.pdf", { issued: "2025-01-06", ...KGAC_PDF }),
  inst("kgac-instr-69-2022", "kgac", "instruction", b("Customs Instruction 69 of 2022: no company or establishment not licensed to buy and sell chemicals may import them, save those the Public Authority for Industry licenses to", "التعليمات الجمركية رقم 69 لسنة 2022: حظر استيراد المواد الكيماوية على جميع الشركات والمؤسسات غير المرخص لها بمزاولة نشاط بيع وشراء المواد الكيماوية، ويستثنى من ذلك المرخص لها من الهيئة العامة للصناعة"), b("Customs Instruction 69/2022", "التعليمات الجمركية 69/2022"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/7444564300_pdfFile.pdf", { issued: "2022-08-11", ...KGAC_PDF, note: b("Carries the Ministry of Commerce and Industry's decision 47/36/2022 amending Article 1 of Ministerial Decision 34/2005", "تتضمن قرار وزارة التجارة والصناعة رقم 47/36/2022 بتعديل المادة الأولى من القرار الوزاري رقم 34/2005") }),
  inst("kgac-instr-101-2022", "kgac", "instruction", b("Customs Instruction 101 of 2022 postponing the 100% customs duty on nicotine cartridges and liquids until further notice", "التعليمات الجمركية رقم 101 لسنة 2022 بشأن تأجيل تطبيق خضوع الخراطيش وعبوات السوائل أو الجل المحتوية على نيكوتين للضريبة الجمركية بنسبة 100% حتى إشعار آخر"), b("Customs Instruction 101/2022", "التعليمات الجمركية 101/2022"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/7899595900_pdfFile.pdf", { issued: "2022-12-15", ...KGAC_PDF }),
  inst("kgac-instr-41-2024", "kgac", "instruction", b("Customs Instruction 41 of 2024 extending the duty on rebar and steel coils at 10% for one year", "التعليمات الجمركية رقم 41 لسنة 2024 بشأن تمديد رفع الرسوم الجمركية على واردات حديد التسليح ولفائف الحديد من 5% إلى 10%"), b("Customs Instruction 41/2024", "التعليمات الجمركية 41/2024"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/8748162300_pdfFile.pdf", { issued: "2024-08-01", status: "superseded", ...KGAC_PDF, note: b("For one year from the GCC Financial and Economic Cooperation Committee's decision of 30 May 2024; no later extension among customs' instructions: the tariff's 5% applies again from 30 May 2025", "لمدة عام من قرار لجنة التعاون المالي والاقتصادي بتاريخ 30 مايو 2024؛ ولا تمديد لاحق في تعليمات الجمارك: تعود نسبة 5% من 30 مايو 2025") }),
  inst("kgac-instr-16-2025", "kgac", "instruction", b("Customs Instruction 16 of 2025 imposing final anti-dumping duties on coated or painted aluminium sheet and coils from China", "التعليمات الجمركية رقم 16 لسنة 2025 بشأن فرض تدابير نهائية لمكافحة الإغراق ضد واردات دول المجلس من صفائح وألواح ولفائف الألمنيوم المطلية أو الملونة ذات منشأ أو المصدرة من جمهورية الصين الشعبية"), b("Customs Instruction 16/2025", "التعليمات الجمركية 16/2025"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/1920828500_pdfFile.pdf", { issued: "2025-05-01", ...KGAC_PDF }),
  inst("kgac-instr-25-2025", "kgac", "instruction", b("Customs Instruction 25 of 2025 imposing final anti-dumping duties on ceramic sanitary ware from China and India", "التعليمات الجمركية رقم 25 لسنة 2025 بشأن فرض رسوم نهائية لمكافحة الإغراق ضد واردات دول مجلس التعاون من منتجات الأدوات الصحية ذات منشأ أو المصدرة من جمهورية الصين الشعبية وجمهورية الهند"), b("Customs Instruction 25/2025", "التعليمات الجمركية 25/2025"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/9204589100_pdfFile.pdf", { issued: "2025-06-01", ...KGAC_PDF }),
  inst("kgac-instr-43-2024", "kgac", "instruction", b("Customs Instruction 43 of 2024 cancelling the requirement to submit certificates of origin with some customs declarations", "التعليمات الجمركية رقم 43 لسنة 2024 بشأن إلغاء شرط تقديم شهادات المنشأ في بعض البيانات الجمركية"), b("Customs Instruction 43/2024", "التعليمات الجمركية 43/2024"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/293955300_pdfFile.pdf", { issued: "2024-08-18", ...KGAC_PDF }),
  inst("kgac-instr-26-2026", "kgac", "instruction", b("Customs Instruction 26 of 2026 applying the updated lists of goods and products released under the control of the Ministry of Health's Occupational Health Department", "التعليمات الجمركية رقم 26 لسنة 2026 بشأن العمل بالقوائم المحدثة للسلع والمنتجات المقيدة برقابة وإفراج وزارة الصحة – إدارة الصحة المهنية"), b("Customs Instruction 26/2026", "التعليمات الجمركية 26/2026"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/7840236600_pdfFile.pdf", { issued: "2026-07-28", ...KGAC_PDF }),
  inst("kgac-instr-41-2023", "kgac", "instruction", b("Customs Instruction 41 of 2023 continuing the anti-dumping duties on car batteries of 35 to 115 Ah from Korea", "التعليمات الجمركية رقم 41 لسنة 2023 بشأن استمرار تطبيق رسوم مكافحة الإغراق على واردات دول المجلس من منتج بطاريات السيارات ذات سعة 35 إلى 115 أمبير ذات منشأ أو المصدرة من جمهورية كوريا"), b("Customs Instruction 41/2023", "التعليمات الجمركية 41/2023"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/5186437000_pdfFile.pdf", { issued: "2023-10-15", ...KGAC_PDF }),
  inst("kgac-instr-22-2025", "kgac", "instruction", b("Customs Instruction 22 of 2025 imposing final anti-dumping duties on hydraulic cement and clinker from Iran, and on ceramic and porcelain tiles from China and India", "التعليمات الجمركية رقم 22 لسنة 2025 بشأن فرض رسوم نهائية لمكافحة الإغراق على واردات دول مجلس التعاون الخليجي من الأسمنت المائي بكافة أنواعه بما فيه الكلنكر ذي المنشأ أو المصدر من الجمهورية الإسلامية الإيرانية، ومن بلاط السيراميك والبورسلان ذي المنشأ أو المصدر من جمهورية الصين الشعبية وجمهورية الهند"), b("Customs Instruction 22/2025", "التعليمات الجمركية 22/2025"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/5570593100_pdfFile.pdf", { issued: "2025-05-20", ...KGAC_PDF }),
  inst("kgac-instr-64-2025", "kgac", "instruction", b("Customs Instruction 64 of 2025 imposing final anti-dumping measures on lead-acid starter batteries from China and Malaysia", "التعليمات الجمركية رقم 64 لسنة 2025 بشأن فرض تدابير نهائية لمكافحة الإغراق ضد واردات دول مجلس التعاون من منتج مدخرات (جماعات) كهربائية بالرصاص والحامض من الأنواع المستعملة لإطلاق الحركة للمحركات ذات المكابس ذات منشأ أو المصدرة من جمهورية الصين الشعبية وماليزيا"), b("Customs Instruction 64/2025", "التعليمات الجمركية 64/2025"),
    "https://www.customs.gov.kw/Content/Files/CustomsAnnouncement/129236100_pdfFile.pdf", { issued: "2025-12-29", ...KGAC_PDF }),
  inst("kgac-instr-12-2008", "kgac", "instruction", b("Customs Instruction 12 of 2008 banning the import and export of persistent organic pollutants", "التعليمات الجمركية رقم 12 لسنة 2008 بحظر استيراد وتصدير الملوثات العضوية الثابتة"), b("Customs Instruction 12/2008", "التعليمات الجمركية 12/2008"),
    "https://www.exports2kuwait.com/resourcelibrary/managed/cc7f2350-cd83-4443-8445-036b341f8cb4.pdf", { text: "reference", kuwaitOnly: true, status: "unverified",
      note: b("Not among customs' published instructions: its list for 2008 holds 78 to 82, 128 and 129, none on persistent organic pollutants. The ban rests on the Environment Protection Law and the Stockholm and Rotterdam conventions, which the rule cites", "ليست ضمن التعليمات الجمركية المنشورة: قائمة عام 2008 تضم 78 إلى 82 و128 و129، وليس بينها ما يخص الملوثات العضوية الثابتة. ويستند الحظر إلى قانون حماية البيئة واتفاقيتي استكهولم وروتردام اللتين تذكرهما القاعدة"),
      via: b("KGAC's list of goods barred from export (Legal Affairs Office, 5 April 2012), which cites it with the Environment Public Authority's letter of 2003; text not yet in the corpus", "قائمة الجمارك بالسلع الممنوع تصديرها (مكتب الشؤون القانونية، 5 أبريل 2012)، التي تستند إليها مع كتاب الهيئة العامة للبيئة لعام 2003؛ النص لم يُضَف إلى السجل بعد") }),
  inst("gafta-roo", "other", "agreement", b("Greater Arab Free Trade Area: rules of origin of Arab goods", "منطقة التجارة الحرة العربية الكبرى: قواعد المنشأ للسلع العربية"), b("GAFTA rules of origin", "قواعد منشأ السلع العربية"),
    "https://www.goeic.gov.eg/ar/documents/show/355", { text: "reference", via: b("Text not yet in the corpus", "النص لم يُضَف إلى السجل بعد") }),
  // ---------------------------------------------------------------- commerce, carriage, banking and electronic records
  inst("kw-dl-68-1980", "moci", "decree-law", b("Decree-Law 68 of 1980 issuing the Commercial Code", "المرسوم بالقانون رقم 68 لسنة 1980 بإصدار قانون التجارة"), b("Commercial Code", "قانون التجارة"), "https://naserlawyer.com", { issued: "1980-10-14" }),
  inst("kw-dl-28-1980", "moci", "decree-law", b("Decree-Law 28 of 1980 issuing the Maritime Commercial Law", "المرسوم بالقانون رقم 28 لسنة 1980 بإصدار قانون التجارة البحرية"), b("Maritime Commercial Law", "قانون التجارة البحرية"), "https://naserlawyer.com", { issued: "1980-06-24" }),
  inst("kw-law-13-2016", "moci", "law", b("Law 13 of 2016 regulating Commercial Agencies", "القانون رقم 13 لسنة 2016 بتنظيم الوكالات التجارية"), b("Commercial Agencies Law 13/2016", "قانون الوكالات التجارية 13/2016"), "https://naserlawyer.com"),
  inst("kw-law-62-2007", "moci", "law", b("Law 62 of 2007 on Suppressing Fraud in Commercial Dealings", "القانون رقم 62 لسنة 2007 في شأن قمع الغش في المعاملات التجارية"), b("Commercial Fraud Law 62/2007", "قانون قمع الغش 62/2007"), "https://naserlawyer.com"),
  inst("kw-law-39-2014", "moci", "law", b("Law 39 of 2014 on Consumer Protection", "القانون رقم 39 لسنة 2014 بشأن حماية المستهلك"), b("Consumer Protection Law 39/2014", "قانون حماية المستهلك 39/2014"),
    "https://www.wipo.int/wipolex/ar/legislation/details/19925", { text: "reference", via: b("WIPO Lex; text not yet in the corpus", "ويبو لكس؛ النص لم يُضَف إلى السجل بعد") }),
  inst("moci-76-2022", "moci", "ministerial-resolution", b("MOCI Resolution 76 of 2022 banning the import of modified sports exhaust systems", "قرار وزارة التجارة والصناعة رقم 76 لسنة 2022 بحظر استيراد أنظمة العوادم الرياضية المعدلة"), b("MOCI Resolution 76/2022", "قرار وزارة التجارة والصناعة 76/2022"), "https://naserlawyer.com"),
  inst("moci-59-2010", "moci", "ministerial-resolution", b("MOCI Resolution 59 of 2010 on the import of vehicles, Article 2 as amended in February 2021", "قرار وزارة التجارة والصناعة رقم 59 لسنة 2010 بشأن استيراد المركبات، والمادة الثانية منه بتعديلها في فبراير 2021"), b("MOCI Resolution 59/2010", "قرار وزارة التجارة والصناعة 59/2010"),
    "https://al-sharq.com/article/27/02/2021/%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA-%D8%AA%D8%AD%D8%B8%D8%B1-%D8%A7%D8%B3%D8%AA%D9%8A%D8%B1%D8%A7%D8%AF-%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D9%8A-%D9%85%D8%B6%D9%89-%D8%B9%D9%84%D9%89-%D8%B5%D9%86%D8%B9%D9%87%D8%A7-10-%D8%A3%D8%B9%D9%88%D8%A7%D9%85", { text: "reference",
      via: b("Al-Anba, as Al-Sharq reported it on 27 February 2021: the amendment raised the bar from five years to ten from the year of manufacture, with its exceptions; the US Commercial Service's guide to Kuwait (April 2026) gives the same ten years. Text not yet in the corpus", "صحيفة الأنباء كما نقلتها الشرق في 27 فبراير 2021: رفع التعديل مدة الحظر من خمس سنوات إلى عشر من سنة الصنع، مع استثناءاته؛ ويذكر دليل الخدمة التجارية الأمريكية للكويت (أبريل 2026) السنوات العشر نفسها. النص لم يُضَف إلى السجل بعد") }),
  inst("kw-decree-26-1995", "moci", "ministerial-resolution", b("Ministerial Decree 26 of 1995 on preventing the importation of asbestos materials", "القرار الوزاري رقم 26 لسنة 1995 بشأن منع استيراد مواد الأسبستوس"), b("Ministerial Decree 26/1995", "القرار الوزاري 26/1995"),
    "https://faolex.fao.org/docs/pdf/kuw149227.pdf", { issued: "1995-02-15", text: "partial",
      note: b("Its table of codes runs on to a page FAOLEX's copy doesn't hold: it lists headings 25.24, 68.11 and 68.12 in the numbering of 1995, and 68.12's text points on to 68.13 (friction material).", "يمتد جدول البنود المرفق به إلى صفحة لا تتضمنها نسخة فاولكس: فيه البنود 25.24 و68.11 و68.12 بترقيم عام 1995، ويحيل نص البند 68.12 إلى البند 68.13 (مواد الاحتكاك).") }),
  inst("kw-law-20-2014", "cait", "law", b("Law 20 of 2014 on Electronic Transactions, with its Executive Regulation (Resolution 48/2014)", "القانون رقم 20 لسنة 2014 في شأن المعاملات الإلكترونية ولائحته التنفيذية (القرار 48/2014)"), b("Electronic Transactions Law 20/2014", "قانون المعاملات الإلكترونية 20/2014"), "https://naserlawyer.com",
    { note: b("Articles 2 and 3 replaced by Decree-Law 148/2025 (in force 2 Nov 2025), not yet in the corpus.", "استُبدلت المادتان 2 و3 بالمرسوم بالقانون 148/2025 (نافذ من 2 نوفمبر 2025)، ولم يُضَف بعد إلى السجل.") }),
  inst("kw-law-106-2013", "fiu", "law", b("Law 106 of 2013 on Combating Money Laundering and the Financing of Terrorism", "القانون رقم 106 لسنة 2013 في شأن مكافحة غسل الأموال وتمويل الإرهاب"), b("AML/CFT Law 106/2013", "قانون مكافحة غسل الأموال 106/2013"), "https://naserlawyer.com"),
  inst("moci-4-2023", "moci", "ministerial-resolution", b("MOCI Resolution 4 of 2023 on identifying the beneficial owner", "قرار وزارة التجارة والصناعة رقم 4 لسنة 2023 بشأن إجراءات تحديد هوية المستفيد الفعلي"), b("MOCI Resolution 4/2023 (beneficial owners)", "قرار وزارة التجارة والصناعة 4/2023 (المستفيد الفعلي)"), "https://naserlawyer.com"),
  inst("moci-139-2021", "moci", "ministerial-resolution", b("MOCI Resolution 139 of 2021: AML/CFT violations and sanctions", "القرار الوزاري رقم 139 لسنة 2021 بشأن مصفوفة المخالفات والجزاءات في شأن مكافحة غسل الأموال"), b("MOCI Resolution 139/2021", "قرار وزارة التجارة والصناعة 139/2021"), "https://naserlawyer.com"),
  inst("cbk-epay-2023", "cbk", "regulation", b("CBK Instructions for Regulating the Electronic Payment of Funds (Resolution 45/471 of 2023)", "تعليمات بنك الكويت المركزي لتنظيم الدفع الإلكتروني للأموال (القرار 45/471 لسنة 2023)"), b("CBK e-payment Instructions 2023", "تعليمات بنك الكويت المركزي للدفع الإلكتروني 2023"),
    "https://www.cbk.gov.kw/en/images/e-payment-instructions-2023-161512_v40_tcm10-161512.pdf", { issued: "2023-05-14" }),
  inst("hague-1924", "un", "convention", b("International Convention for the Unification of Certain Rules of Law relating to Bills of Lading (Hague Rules, 1924)", "الاتفاقية الدولية لتوحيد بعض القواعد المتعلقة بسندات الشحن (قواعد لاهاي 1924)"), b("Hague Rules", "قواعد لاهاي"),
    "https://treaties.un.org", { text: "reference", via: b("Kuwait acceded on 25 Jul 1969", "انضمت الكويت في 25 يوليو 1969") }),
  inst("uncitral-mletr", "uncitral", "model-law", b("UNCITRAL Model Law on Electronic Transferable Records (2017)", "القانون النموذجي للسجلات الإلكترونية القابلة للتحويل (2017)"), b("UNCITRAL MLETR", "القانون النموذجي للسجلات القابلة للتحويل"),
    "https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_transferable_records", { text: "reference", via: b("Not enacted in Kuwait; the standard eBL platforms are built to", "لم تعتمده الكويت؛ المعيار الذي تُبنى عليه منصات سند الشحن الإلكتروني") }),
  inst("dcsa-ebl", "dcsa", "standard", b("DCSA electronic bill of lading standard and the Platform Interoperability (PINT) API", "معيار سند الشحن الإلكتروني وواجهة التشغيل البيني بين المنصات (PINT) من DCSA"), b("DCSA eBL / PINT", "معيار رابطة الشحن الرقمي بالحاويات (DCSA)"),
    "https://dcsa.org/standards/bill-of-lading", { text: "reference" }),
  inst("icc-ucp600", "icc", "rules", b("ICC Uniform Customs and Practice for Documentary Credits (UCP 600) and eUCP v2.1", "الأصول والأعراف الموحدة للاعتمادات المستندية (UCP 600) وملحقها الإلكتروني eUCP"), b("UCP 600", "UCP 600"),
    "https://iccwbo.org", { text: "reference", via: b("ICC rulebook, applies when the credit incorporates it", "قواعد غرفة التجارة الدولية، تسري إذا أحال إليها الاعتماد") }),
  inst("icc-urc522", "icc", "rules", b("ICC Uniform Rules for Collections (URC 522) and eURC", "القواعد الموحدة للتحصيل المستندي (URC 522) وملحقها الإلكتروني"), b("URC 522", "URC 522"),
    "https://iccwbo.org", { text: "reference", via: b("ICC rulebook, applies when the collection instruction incorporates it", "قواعد غرفة التجارة الدولية، تسري إذا أحالت إليها تعليمات التحصيل") }),
  // ---------------------------------------------------------------- the parties to a bill of lading and its payment
  inst("kw-law-1-2016", "moci", "law", b("Law 1 of 2016 issuing the Companies Law", "القانون رقم 1 لسنة 2016 بإصدار قانون الشركات"), b("Companies Law 1/2016", "قانون الشركات 1/2016"),
    "https://www.moci.gov.kw", { text: "reference", via: b("Who may bind a company: its board and the persons it authorises; text not yet in the corpus", "من يُلزم الشركة: مجلس إدارتها ومن يفوّضه؛ النص لم يُضَف إلى السجل بعد") }),
  inst("kw-law-32-1968", "cbk", "law", b("Law 32 of 1968 on Currency, the Central Bank of Kuwait and the Organisation of Banking", "القانون رقم 32 لسنة 1968 في شأن النقد وبنك الكويت المركزي وتنظيم المهنة المصرفية"), b("Banking Law 32/1968", "قانون النقد والبنوك 32/1968"),
    "https://www.cbk.gov.kw", { text: "reference", via: b("Only banks registered with the Central Bank of Kuwait carry on banking in Kuwait; text not yet in the corpus", "لا يزاول المهنة المصرفية في الكويت إلا البنوك المسجلة لدى بنك الكويت المركزي؛ النص لم يُضَف إلى السجل بعد") }),
  inst("kpa-shipping-agents", "kpa", "service", b("Kuwait Ports Authority: shipping agent process and approved agents", "مؤسسة الموانئ الكويتية: إجراءات الوكيل الملاحي والوكلاء المعتمدون"), b("KPA shipping agents", "الوكلاء الملاحيون لدى مؤسسة الموانئ الكويتية"),
    "https://www.kpa.gov.kw/en/services/shipping-agent-process/", { text: "reference", via: b("KPA's service page, read by the regulation watcher", "صفحة خدمة المؤسسة، يقرؤها مراقب التشريعات") }),
  inst("icc-incoterms-2020", "icc", "rules", b("Incoterms® 2020", "قواعد إنكوترمز 2020"), b("Incoterms 2020", "إنكوترمز 2020"), "https://iccwbo.org", { text: "reference" }),
  // ---------------------------------------------------------------- food (PAFN)
  inst("kw-law-112-2013", "pafn", "law", b("Law 112 of 2013 establishing the Public Authority for Food and Nutrition", "القانون رقم 112 لسنة 2013 بإنشاء الهيئة العامة للغذاء والتغذية"), b("PAFN Law 112/2013", "قانون الهيئة العامة للغذاء والتغذية 112/2013"), "https://naserlawyer.com"),
  inst("pafn-res-6-2023", "pafn", "ministerial-resolution", b("Ministerial Resolution 6 of 2023 issuing the Imported Food Regulation", "القرار الوزاري رقم 6 لسنة 2023 بشأن لائحة الأغذية المستوردة"), b("PAFN Resolution 6/2023", "قرار الهيئة العامة للغذاء والتغذية 6/2023"), "https://naserlawyer.com",
    { issued: "2023-04-30", note: b("In force 1 Sep 2023; replaced Ministerial Resolution 19/2017. Arabic text as gazetted; PAFN publishes an English translation (https://www.pafn.gov.kw/assets/images/Uploads/40118122204.pdf) whose article order differs in places, so citations follow the Arabic.", "نافذ من 1 سبتمبر 2023؛ وحلّ محل القرار 19/2017. النص العربي كما نُشر؛ وتنشر الهيئة ترجمة إنجليزية يختلف ترتيب بعض موادها، فالإحالات تتبع النص العربي.") }),
  inst("pafn-arrival-docs", "pafn", "list", b("PAFN, Imported Food Department: documents needed to open a transaction when the consignment arrives", "الهيئة العامة للغذاء والتغذية – إدارة الأغذية المستوردة: المستندات المطلوبة لفتح معاملة عند وصول الإرسالية"), b("PAFN arrival documents list", "قائمة مستندات الهيئة العامة للغذاء والتغذية عند الوصول"),
    "https://assets.ippc.int/static/media/files/reportingobligation/2022/10/06/", { issued: "2022-10-06", note: b("As Kuwait reported it to the International Plant Protection Convention. PAFN asks importers to check with its Imported Food Department for the latest bans and requirements.", "كما أبلغت به الكويت الاتفاقية الدولية لوقاية النباتات. وتطلب الهيئة من المستوردين مراجعة إدارة الأغذية المستوردة لمعرفة آخر قرارات الحظر والمتطلبات.") }),
  inst("pafn-procedures", "pafn", "guideline", b("PAFN procedures manual and forms", "دليل إجراءات الهيئة ونماذجها"), b("PAFN procedures manual", "دليل إجراءات الهيئة العامة للغذاء والتغذية"), "https://www.pafn.gov.kw/AR/ProceduresManual",
    { text: "reference", via: b("Watched by Sila's regulation watcher", "يتابعها مراقب التشريعات في صلة") }),
  inst("pafn-halal-guide", "pafn", "guideline", b("PAFN guide to the terms and requirements for importing halal food (Aug 2025)", "دليل الهيئة لشروط ومتطلبات استيراد الأغذية الحلال (أغسطس 2025)"), b("PAFN halal import guide", "دليل الهيئة العامة للغذاء والتغذية لاستيراد الحلال"), "https://www.pafn.gov.kw/AR/ProceduresManual",
    { issued: "2025-08-01", text: "reference" }),
  // ---------------------------------------------------------------- agriculture and fish (PAAF)
  inst("kw-law-94-1983", "paaf", "law", b("Law 94 of 1983 establishing PAAF, as amended by Law 69/2020", "القانون رقم 94 لسنة 1983 بإنشاء الهيئة العامة لشئون الزراعة والثروة السمكية وتعديلاته بالقانون 69/2020"), b("PAAF Law 94/1983", "قانون الهيئة العامة لشئون الزراعة والثروة السمكية 94/1983"), "https://naserlawyer.com", { text: "partial" }),
  inst("gcc-agri-quarantine", "paaf-plant", "gcc-law", b("Agricultural Quarantine Law (System) of the GCC States, issued in Kuwait by Law 19 of 2009", "قانون (نظام) الحجر الزراعي لدول مجلس التعاون، الصادر في الكويت بالقانون رقم 19 لسنة 2009"), b("GCC Agricultural Quarantine Law", "قانون الحجر الزراعي الخليجي"), "https://naserlawyer.com", { issued: "2009-07-12" }),
  inst("gcc-pesticides", "paaf-plant", "gcc-law", b("Pesticides Law (System) of the GCC States, issued in Kuwait by Law 21 of 2009", "قانون (نظام) المبيدات لدول مجلس التعاون، الصادر في الكويت بالقانون رقم 21 لسنة 2009"), b("GCC Pesticides Law", "قانون المبيدات الخليجي"), "https://naserlawyer.com", { text: "partial" }),
  inst("gcc-animal-welfare", "paaf-animal", "gcc-law", b("Animal Welfare Law (System) of the GCC States, approved in Kuwait by Law 112 of 2015, with Resolution 1002/2017", "قانون (نظام) الرفق بالحيوان لدول مجلس التعاون، الموافق عليه بالقانون رقم 112 لسنة 2015، ولائحته بالقرار 1002/2017"), b("GCC Animal Welfare Law", "قانون الرفق بالحيوان الخليجي"), "https://naserlawyer.com"),
  inst("gcc-vet-quarantine", "paaf-animal", "gcc-law", b("Veterinary Quarantine Law (System) of the GCC States, issued in Kuwait by Law 2 of 2013", "قانون (نظام) الحجر البيطري في دول مجلس التعاون، الصادر في الكويت بالقانون رقم 2 لسنة 2013"), b("GCC Veterinary Quarantine Law", "قانون الحجر البيطري الخليجي"), "https://faolex.fao.org/docs/pdf/kuw148495.pdf",
    { issued: "2013", text: "partial" }),
  inst("kw-decree-151-2015", "paaf-animal", "regulation", b("Decree 151 of 2015 issuing the executive regulation of the GCC Veterinary Quarantine Law", "المرسوم رقم 151 لسنة 2015 باللائحة التنفيذية لقانون (نظام) الحجر البيطري بدول مجلس التعاون"), b("Veterinary Quarantine Regulation (Decree 151/2015)", "اللائحة التنفيذية للحجر البيطري (المرسوم 151/2015)"), "https://faolex.fao.org/docs/pdf/kuw183948.pdf",
    { issued: "2015-05-26", text: "partial" }),
  // ---------------------------------------------------------------- industry and conformity (PAI)
  inst("kw-law-56-1996", "pai", "law", b("Law 56 of 1996 issuing the Industry Law", "القانون رقم 56 لسنة 1996 في شأن إصدار قانون الصناعة"), b("Industry Law 56/1996", "قانون الصناعة 56/1996"), "https://naserlawyer.com", { text: "partial" }),
  inst("gcc-industrial-regulation", "pai", "gcc-law", b("Unified Industrial Regulation Law (System) of the GCC States, approved by Law 22 of 2009", "قانون (نظام) التنظيم الصناعي الموحد لدول مجلس التعاون، الموافق عليه بالقانون رقم 22 لسنة 2009"), b("GCC Unified Industrial Regulation", "نظام التنظيم الصناعي الموحد"), "https://naserlawyer.com"),
  inst("kucas-guidelines", "pai-ksm", "guideline", b("PAI, Kuwait Conformity Assurance Scheme (KUCAS) guidelines", "الهيئة العامة للصناعة – دليل نظام ضمان المطابقة الكويتي (KUCAS)"), b("KUCAS guidelines", "دليل نظام الكويت لتقييم المطابقة (KUCAS)"),
    "https://verigates.bureauveritas.com/sites/verigates/files/2019-06/Kuwait%20-%20KUCAS%20Guidelines.pdf", { text: "partial", note: b("As published by Bureau Veritas, an inspection body PAI approves.", "كما نشرتها بيورو فيريتاس، إحدى جهات الفحص المعتمدة لدى الهيئة.") }),
  inst("pai-conformity-list", "pai-ksm", "list", b("PAI's list of goods under conformity, with the decree for each code", "قائمة الهيئة العامة للصناعة بالسلع الخاضعة للمطابقة، مع القرار لكل بند"), b("PAI conformity list", "قائمة المطابقة لدى الهيئة العامة للصناعة"),
    "https://ksm.pai.gov.kw", { text: "reference", via: b("Held by Sila as data on each tariff line", "يحتفظ بها صلة كبيانات على كل بند جمركي") }),
  inst("gso-lvd", "gso", "technical-regulation", b("Gulf Technical Regulation for Low Voltage Electrical Equipment and Appliances (BD-142004-01) and its List (2)", "اللائحة الفنية الخليجية للأجهزة والمعدات الكهربائية ذات الجهد المنخفض (BD-142004-01) وقائمتها (2)"), b("GSO BD-142004-01", "اللائحة الخليجية BD-142004-01"),
    "https://static.gso.org.sa/gso-public-docs/conformity/g-mark/G-Mark_HS_LV_Guidance_V2_English.pdf", { text: "reference", via: b("GSO's customs guidance for the regulation and its HS codes", "إرشادات الهيئة الخليجية للجمارك وبنود اللائحة") }),
  // Gulf standards the food rules test against (Resolution 6/2023, Art. 2–4 and 31: "the technical regulations and
  // standards"). GSO sells their texts; the corpus names each edition in force, from GSO's catalogue.
  ...([
    ["gso-1016", "1016:2015", "Microbiological criteria for foodstuffs", "المعايير الميكروبيولوجية للسلع والمواد الغذائية", "https://www.gso.org.sa/store/standards/GSO:693280/GSO%201016:2015?lang=en"],
    ["gso-193", "193:2021", "Contaminants and toxins in food and feed", "الملوثات والسموم في الأغذية والأعلاف", "https://www.gso.org.sa/store/standards/GSO:781074/GSO%20193:2021?lang=en"],
    ["gso-382", "382:2021", "Maximum limits of pesticide residues in agricultural and food products", "الحدود القصوى لمتبقيات المبيدات في المنتجات الزراعية والغذائية", "https://gso.org.sa/store/standards/GSO:781069/GSO%20382:2021?lang=en"],
    ["gso-2481", "2481:2021", "Maximum residue limits of veterinary drugs in food", "الحدود القصوى لمتبقيات الأدوية البيطرية في الأغذية", "https://dgsm.gso.org.sa/store/standards/GSO:781224/GSO%202481:2021?lang=en"],
    ["gso-993", "993:2015", "Animal slaughtering requirements according to Islamic rules", "اشتراطات الذبح وفقاً للشريعة الإسلامية", "https://gso.org.sa/store/standards/GSO:693260/GSO%20993:2015?lang=en"],
    ["gso-2055-1", "2055-1:2015", "Halal food, part 1: general requirements", "الأغذية الحلال – الجزء الأول: الاشتراطات العامة", "https://www.gso.org.sa/store/standards/?lang=en"],
    ["gso-996", "996:2021", "Livestock meat, chilled and frozen", "لحوم الماشية المبردة والمجمدة", "https://dgsm.gso.org.sa/store/standards/GSO:781140?lang=en"],
    ["gso-1753", "1753", "Frozen fish", "الأسماك المجمدة", "https://www.gso.org.sa/store/standards/?lang=en"],
    ["gso-1861", "1861", "Fish products: determination of histamine (reference method)", "منتجات الأسماك: تقدير الهستامين (طريقة مرجعية)", "https://www.gso.org.sa/store/standards/?lang=en"],
    ["gso-9", "9:2022", "Labelling of prepackaged foodstuffs", "بطاقات المواد الغذائية المعبأة", "https://www.gso.org.sa/store/standards/?lang=en"],
    ["gso-150-1", "150-1:2013", "Expiration dates for food products, part 1: mandatory expiration dates", "فترات صلاحية المنتجات الغذائية – الجزء الأول: فترات الصلاحية الإلزامية", "https://www.gso.org.sa/store/standards/?lang=en"],
    ["gso-656", "656", "Prepackaged whole dates", "التمور المعبأة", "https://dgsm.gso.org.sa/store/standards/GSO:532029/GSO%20656:2010?lang=en"],
  ] as const).map(([id, no, en, ar, url]) => inst(id, "gso", "standard", b(`GSO ${no}, ${en}`, `المواصفة الخليجية ${no}، ${ar}`), b(`GSO ${no.split(":")[0]}`, `م.ق.خ ${no.split(":")[0]}`), url,
    { text: "reference", via: b("GSO catalogue; the text is sold by GSO", "فهرس هيئة التقييس الخليجية؛ النص تبيعه الهيئة") })),
  inst("pai-tabeq", "pai", "guideline", b("PAI, Tabeq user guide: temporary release of imported goods", "الهيئة العامة للصناعة – دليل منصة طابق: الإفراج المؤقت للسلع المستوردة"), b("PAI Tabeq guide", "دليل منصة طابق لدى الهيئة العامة للصناعة"),
    "https://ksm.pai.gov.kw/Documents/Temporary_Release_NonVehicle.pdf", { text: "reference" }),
  // ---------------------------------------------------------------- health (MOH)
  inst("moh-211-2022", "moh-drugs", "ministerial-resolution", b("MOH Resolution 211 of 2022 on release and circulation of imported medical products", "قرار وزارة الصحة رقم 211 لسنة 2022 بشأن تنظيم إجراءات الإفراج والتداول للمنتجات الطبية المستوردة"), b("MOH Resolution 211/2022", "قرار وزارة الصحة 211/2022"), "https://naserlawyer.com",
    { status: "superseded", note: b("Replaced by Resolution 340/2025 wherever they conflict (its Art. 19).", "حل محله القرار 340/2025 فيما يتعارض معه (المادة 19 منه).") }),
  inst("moh-340-2025", "moh-drugs", "ministerial-resolution", b("MOH Resolution 340 of 2025 regulating the release and circulation of imported products under the control of the Drug and Medical Products Registration and Control Administration", "قرار وزارة الصحة رقم 340 لسنة 2025 بشأن تنظيم إجراءات الإفراج والتداول للمنتجات المستوردة الخاضعة لرقابة إدارة تسجيل ورقابة الأدوية والمنتجات الطبية"), b("MOH Resolution 340/2025", "قرار وزارة الصحة 340/2025"),
    "https://mesferlaw.com", { note: b("Issued in December 2025 with the Ministry's resolutions on registering medicines (341–343) and cosmetics (344); in force from its issue.", "صدر في ديسمبر 2025 مع قرارات الوزارة في تسجيل الأدوية (341–343) ومستحضرات التجميل (344)، ويعمل به من تاريخ صدوره.") }),
  inst("moh-344-2025", "moh-drugs", "ministerial-resolution", b("MOH Resolution 344 of 2025 regulating the registration of cosmetic materials and products", "قرار وزارة الصحة رقم 344 لسنة 2025 بشأن تنظيم تسجيل مواد ومستحضرات التجميل"), b("MOH Resolution 344/2025", "قرار وزارة الصحة 344/2025"),
    "https://mesferlaw.com", { text: "reference" }),
  inst("kw-law-15-1995", "moh", "law", b("Law 15 of 1995 on Combating Smoking", "القانون رقم 15 لسنة 1995 في شأن مكافحة التدخين"), b("Anti-Smoking Law 15/1995", "قانون مكافحة التدخين 15/1995"), "https://naserlawyer.com"),
  inst("moh-237-2026", "moh", "ministerial-resolution", b("MOH Decision 237 of 2026 on registering tobacco and nicotine products", "قرار وزارة الصحة رقم 237 لسنة 2026 بشأن تسجيل منتجات التبغ والنيكوتين"), b("MOH Decision 237/2026", "قرار وزارة الصحة 237/2026"),
    "https://kuwaittimes.com/article/48218/kuwait/kuwait-health-ministry-issues-new-regulations-governing-tobacco-and-nicotine-products/", { text: "reference",
      via: b("Kuwait Times and Khaleej Times, August 2026: every tobacco and nicotine product (e-cigarettes, heated tobacco, nicotine liquids and cartridges, nicotine pouches, oral and smokeless tobacco) registered and approved by the Ministry, its maker and supplier disclosing its ingredients, nicotine concentration, country of origin and batch; products of unknown origin, failing the approved specifications or over the approved limits may not be imported. Text not yet in the corpus", "كويت تايمز وخليج تايمز، أغسطس 2026: تُسجَّل جميع منتجات التبغ والنيكوتين (السجائر الإلكترونية والتبغ المسخّن وسوائل النيكوتين وخراطيشه وأكياس النيكوتين والتبغ الفموي وعديم الدخان) وتعتمدها الوزارة، ويفصح المصنع والمورد عن مكوناتها وتركيز النيكوتين وبلد المنشأ والتشغيلة؛ ويُحظر استيراد مجهول المصدر منها وغير المطابق للمواصفات المعتمدة أو المتجاوز للحدود المعتمدة. النص لم يُضَف إلى السجل بعد"),
      note: b("In force from 1 January 2027.", "يسري اعتباراً من 1 يناير 2027.") }),
  inst("egov-moh-radiation", "moh-radiation", "service", b("MOH, Radiation Protection: import licence and approval to release radiation sources", "وزارة الصحة – الوقاية من الإشعاع: ترخيص استيراد المصادر المشعة والموافقة على الإفراج عنها"), b("MOH radiation import licence (e-service)", "ترخيص استيراد المصادر المشعة (خدمة إلكترونية)"),
    "https://e.gov.kw/sites/kgoenglish/Pages/Services/MOH/ApprovalReleaseBodiesSourcesIonizingRadiation.aspx", { text: "reference", kuwaitOnly: true }),
  inst("egov-moh-pesticides", "moh-rodent", "service", b("MOH: licence to import pesticides", "وزارة الصحة: ترخيص استيراد المبيدات"), b("MOH pesticide import licence (e-service)", "ترخيص استيراد المبيدات (خدمة إلكترونية)"),
    "https://e.gov.kw/sites/kgoenglish/Pages/Services/MOH/LicenseImportPesticides.aspx", { text: "reference", kuwaitOnly: true }),
  // ---------------------------------------------------------------- environment (EPA)
  inst("epa-chem-release", "epa-chem", "service", b("EPA, Chemical Safety Department: the chemical import licence and the customs release of chemicals", "الهيئة العامة للبيئة – إدارة السلامة الكيميائية: ترخيص استيراد المواد الكيميائية والإفراج الجمركي عنها"), b("EPA chemical import and release", "استيراد المواد الكيميائية والإفراج عنها"),
    "https://epa.gov.kw/IndustrialDept/ChemicalSection", { text: "reference" }),
  inst("kw-law-42-2014", "epa", "law", b("Law 42 of 2014 on Environment Protection, as amended by Law 99/2015", "القانون رقم 42 لسنة 2014 في شأن حماية البيئة وتعديلاته بالقانون 99/2015"), b("Environment Protection Law 42/2014", "قانون حماية البيئة 42/2014"),
    "https://kdipa.gov.kw/wp-content/uploads/2022/08/Law-No.-42-of-2014-regarding-Environment-protection.pdf", { note: b("English translation hosted by KDIPA; the Arabic is authentic.", "ترجمة إنجليزية تستضيفها هيئة تشجيع الاستثمار؛ والنص العربي هو المعتمد.") }),
  inst("kw-law-21-1995", "epa", "law", b("Law 21 of 1995 establishing the Environment Public Authority", "القانون رقم 21 لسنة 1995 بإنشاء الهيئة العامة للبيئة"), b("EPA Law 21/1995", "قانون الهيئة العامة للبيئة 21/1995"), "https://naserlawyer.com",
    { status: "superseded", note: b("Superseded by Law 42/2014 for the Authority's establishment and powers.", "حل محله القانون 42/2014 في إنشاء الهيئة واختصاصاتها.") }),
  inst("epa-9-2022", "epa", "decision", b("EPA Decision 9 of 2022 on biodiversity (Articles 100–110 of the Environment Protection Law)", "قرار الهيئة العامة للبيئة رقم 9 لسنة 2022 بشأن التنوع الأحيائي (المواد 100–110 من قانون حماية البيئة)"), b("EPA Decision 9/2022", "قرار الهيئة العامة للبيئة 9/2022"), "https://naserlawyer.com"),
  inst("stockholm-2001", "un", "convention", b("Stockholm Convention on Persistent Organic Pollutants (2001)", "اتفاقية استكهولم بشأن الملوثات العضوية الثابتة (2001)"), b("Stockholm Convention", "اتفاقية استكهولم"),
    "https://www.pops.int", { issued: "2001-05-22", text: "reference", via: b("The Environment Public Authority's list of the agreements Kuwait is party to; text not yet in the corpus", "قائمة الهيئة العامة للبيئة بالاتفاقيات التي انضمت إليها الكويت؛ النص لم يُضَف إلى السجل بعد"),
      note: b("In force for Kuwait by Law 11 of 2006 (ratified 12 June 2006).", "نافذة في الكويت بالقانون رقم 11 لسنة 2006 (صُدّق عليها في 12 يونيو 2006).") }),
  inst("rotterdam-1998", "un", "convention", b("Rotterdam Convention on the Prior Informed Consent Procedure for Certain Hazardous Chemicals and Pesticides in International Trade (1998)", "اتفاقية روتردام بشأن إجراء الموافقة المسبقة عن علم على مواد كيميائية ومبيدات آفات معينة خطرة متداولة في التجارة الدولية (1998)"), b("Rotterdam Convention", "اتفاقية روتردام"),
    "https://www.pic.int", { issued: "1998-09-10", text: "reference", via: b("The Environment Public Authority's list of the agreements Kuwait is party to; text not yet in the corpus", "قائمة الهيئة العامة للبيئة بالاتفاقيات التي انضمت إليها الكويت؛ النص لم يُضَف إلى السجل بعد"),
      note: b("In force for Kuwait by Law 12 of 2006.", "نافذة في الكويت بالقانون رقم 12 لسنة 2006.") }),
  inst("cites-1973", "un", "convention", b("Convention on International Trade in Endangered Species of Wild Fauna and Flora (CITES, 1973)", "اتفاقية الاتجار الدولي بأنواع الحيوانات والنباتات البرية المهددة بالانقراض (سايتس، 1973)"), b("CITES", "اتفاقية سايتس"),
    "https://cites.org/eng/disc/text.php", { issued: "1973-03-03", text: "reference", via: b("CITES Secretariat; text not yet in the corpus", "أمانة اتفاقية سايتس؛ النص لم يُضَف إلى السجل بعد"),
      note: b("Kuwait is a party since 2002; PAAF issues its permits and certificates, the Environment Public Authority is its focal point (Kuwait's CITES report, 2007–08).", "الكويت طرف فيها منذ 2002؛ تصدر الهيئة العامة للزراعة تصاريحها وشهاداتها، والهيئة العامة للبيئة جهة الاتصال (تقرير الكويت لاتفاقية سايتس 2007–2008).") }),
  // ---------------------------------------------------------------- telecommunications (CITRA)
  inst("citra-law-37-2014", "citra", "law", b("Law 37 of 2014 establishing CITRA, as amended by Law 98/2015", "القانون رقم 37 لسنة 2014 بإنشاء الهيئة العامة للاتصالات وتقنية المعلومات وتعديلاته بالقانون 98/2015"), b("CITRA Law 37/2014", "قانون الهيئة العامة للاتصالات وتقنية المعلومات 37/2014"), "https://citra.gov.kw/sites/en/LawofCITRA/Law%20No.%2037-%202014.pdf"),
  inst("citra-regs-993-2015", "citra", "regulation", b("Executive Regulations of Law 37/2014 (Council of Ministers Resolution 993/2015)", "اللائحة التنفيذية للقانون 37/2014 (قرار مجلس الوزراء 993/2015)"), b("CITRA Executive Regulations", "اللائحة التنفيذية للهيئة العامة للاتصالات وتقنية المعلومات"), "https://citra.gov.kw/sites/en/LawofCITRA/regulations.pdf"),
  inst("citra-153-2021", "citra", "decision", b("CITRA Decision 153 of 2021 issuing the Type Approval Regulation for telecommunications equipment", "قرار الهيئة رقم 153 لسنة 2021 بشأن لائحة اعتماد نوع أجهزة الاتصالات"), b("CITRA Type Approval Regulation", "لائحة اعتماد نوع أجهزة الاتصالات"), "https://naserlawyer.com", { issued: "2021-09-09" }),
  // ---------------------------------------------------------------- fire, culture, security
  inst("kw-law-13-2020", "kff", "law", b("Law 13 of 2020 on the Kuwait Fire Force, with its Executive Regulation (Resolution 44/2020)", "القانون رقم 13 لسنة 2020 في شأن قوة الإطفاء العام ولائحته التنفيذية (القرار 44/2020)"), b("Fire Force Law 13/2020", "قانون قوة الإطفاء 13/2020"), "https://naserlawyer.com"),
  inst("egov-kff-release", "kff", "service", b("Kuwait Fire Force: approval for the customs release of fire-safety equipment", "قوة الإطفاء العام: الموافقة على الإفراج الجمركي لمعدات السلامة"), b("KFF release approval (e-service)", "موافقة الإفراج من قوة الإطفاء (خدمة إلكترونية)"),
    "https://e.gov.kw/sites/kgoEnglish/Pages/Services/FireDep/ApplyForCustomsReleaseLiftsTheirSpareParts.aspx", { text: "reference", kuwaitOnly: true }),
  inst("kw-amiri-11-1960", "nccal", "amiri-decree", b("Amiri Decree 11 of 1960 on the Antiquities Law", "المرسوم الأميري رقم 11 لسنة 1960 بقانون الآثار"), b("Antiquities Law", "قانون الآثار"), "https://naserlawyer.com"),
  inst("kw-law-4-2005", "moi-weapons", "law", b("Law 4 of 2005 on inspection to seize weapons, ammunition and explosives held unlawfully", "القانون رقم 4 لسنة 2005 بشأن إجراءات التفتيش الخاصة بضبط الأسلحة والذخائر والمفرقعات المحظور حيازتها"), b("Law 4/2005 (weapons)", "القانون 4/2005 (الأسلحة)"), "https://naserlawyer.com"),
  inst("kw-law-13-1991", "moi-weapons", "decree-law", b("Decree-Law 13 of 1991 on weapons and ammunition, as amended, with its Executive Regulation (Resolution 214/1992)", "المرسوم بالقانون رقم 13 لسنة 1991 في شأن الأسلحة والذخائر وتعديلاته، ولائحته التنفيذية (القرار 214/1992)"), b("Weapons Law 13/1991", "قانون الأسلحة 13/1991"),
    "https://mesferlaw.com/%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%b1%d9%82%d9%85-13-%d9%84%d8%b3%d9%86%d8%a9-1991-%d9%81%d9%8a-%d8%b4%d8%a7%d9%86-%d8%a7%d9%84%d8%a3%d8%b3%d9%84%d8%ad%d8%a9-%d9%88%d8%a7%d9%84%d8%b0%d8%ae%d8%a7%d8%a6/",
    { text: "partial", note: b("Amended lately by Decree-Law 90/2025. The corpus holds the articles on importing weapons and ammunition.", "عُدّل آخر مرة بالمرسوم بالقانون 90/2025. يحتفظ السجل بالمواد الخاصة باستيراد الأسلحة والذخائر.") }),
  inst("moi-fireworks-2025", "moi", "decision", b("Ministry of Interior decision barring fireworks without its security approvals", "قرار وزارة الداخلية بمنع تشغيل الألعاب النارية دون الحصول على الموافقات الأمنية"), b("MOI fireworks decision (2025)", "قرار وزارة الداخلية بشأن الألعاب النارية (2025)"),
    "https://www.alraimedia.com/article/1751882", { issued: "2025-12-31", text: "reference",
      via: b("Al-Rai, 31 December 2025: fireworks are operated only with the security approvals of the competent bodies, and importing, storing or operating them against the rules is a crime. Text not yet in the corpus", "الراي، 31 ديسمبر 2025: لا تُشغَّل الألعاب النارية إلا بعد الحصول على الموافقات الأمنية من الجهات المختصة، واستيرادها أو تخزينها أو تشغيلها بطرق مخالفة للأنظمة جريمة يعاقب عليها القانون. النص لم يُضَف إلى السجل بعد") }),
  inst("kw-dl-102-2026", "moinfo", "decree-law", b("Decree-Law 102 of 2026 issuing the Media Regulation Law", "المرسوم بالقانون رقم 102 لسنة 2026 بإصدار قانون تنظيم الإعلام"), b("Media Law 102/2026", "قانون الإعلام 102/2026"),
    "https://mesferlaw.com/%d9%85%d8%b1%d8%b3%d9%88%d9%85-%d8%a8%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%b1%d9%82%d9%85-102-%d9%84%d8%b3%d9%86%d8%a9-2026-%d8%a8%d8%a5%d8%b5%d8%af%d8%a7%d8%b1-%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%aa/",
    { issued: "2026-09-27", text: "partial", note: b("Takes effect six months after its publication in the Official Gazette (issuing Art. 5), repealing Law 3/2006 on printed matter and publication, Law 61/2007 on audiovisual media and Law 8/2016 on electronic media (issuing Art. 4). The corpus holds the articles on what is imported.", "يُعمل به بعد ستة أشهر من نشره في الجريدة الرسمية (المادة الخامسة من مرسوم الإصدار)، ويلغي القانون 3/2006 في شأن المطبوعات والنشر والقانون 61/2007 بشأن الإعلام المرئي والمسموع والقانون 8/2016 بتنظيم الإعلام الإلكتروني (المادة الرابعة). يحتفظ السجل بالمواد الخاصة بما يُستورد.") }),
  inst("moinfo-62-2023", "moinfo", "decision", b("Ministry of Information Decision 62 of 2023 on the rules and system for censoring books, novels and printed matter", "قرار وزارة الإعلام رقم 62 لسنة 2023 بشأن قواعد ونظام رقابة الكتب والروايات والمطبوعات المقروءة"), b("MoInfo Decision 62/2023", "قرار وزارة الإعلام 62/2023"),
    "https://mesferlaw.com/%d9%88%d8%b2%d8%a7%d8%b1%d8%a9-%d8%a7%d9%84%d8%a7%d8%b9%d9%84%d8%a7%d9%85-%d9%82%d8%b1%d8%a7%d8%b1-%d8%b1%d9%82%d9%85-62-%d9%84%d8%b3%d9%86%d8%a9-2023-%d8%a8%d8%b4%d8%a7%d9%86-%d9%82%d9%88%d8%a7%d8%b9/",
    { text: "partial", note: b("Issued under Law 3/2006 on printed matter and publication, which the Media Law (Decree-Law 102/2026) repeals once it takes effect; that law leaves printed matter from abroad to its executive regulation (its Art. 22).", "صدر استناداً إلى القانون 3/2006 في شأن المطبوعات والنشر، الذي يلغيه قانون تنظيم الإعلام (المرسوم بالقانون 102/2026) عند العمل به؛ ويترك ذلك القانون المطبوعات الواردة من الخارج للائحته التنفيذية (المادة 22 منه).") }),

  // ---------------------------------------------------------------- aviation, precious metals
  inst("kw-dl-89-2026", "dgca", "decree-law", b("Decree-Law 89 of 2026 regulating the use of unmanned aircraft, light sport aircraft and air sports", "المرسوم بالقانون رقم 89 لسنة 2026 في شأن تنظيم استخدام الطائرة بدون طيار والطائرة الرياضية الخفيفة والرياضات الجوية"), b("Drones Law 89/2026", "قانون الطائرات بدون طيار 89/2026"),
    "https://mesferlaw.com/%d9%85%d8%b1%d8%b3%d9%88%d9%85-%d8%a8%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%b1%d9%82%d9%85-89-%d9%84%d8%b3%d9%86%d8%a9-2026-%d9%81%d9%8a-%d8%b4%d8%a3%d9%86-%d8%aa%d9%86%d8%b8%d9%8a%d9%85-%d8%a7%d8%b3/",
    { issued: "2026-09-08", text: "partial", note: b("In force from its publication in the Official Gazette (Art. 44); its executive regulation is due by 31 December 2026 (Art. 43). The corpus holds the articles on importing drones and light sport aircraft.", "يُعمل به من تاريخ نشره في الجريدة الرسمية (المادة 44)، وتصدر لائحته التنفيذية في موعد أقصاه 31 ديسمبر 2026 (المادة 43). يحتفظ السجل بالمواد الخاصة باستيراد الطائرات بدون طيار والطائرات الرياضية الخفيفة.") }),
  inst("moci-165-2019", "moci-metals", "ministerial-resolution", b("MOCI Resolution 165 of 2019 reorganising the hallmarking of imported precious metals and articles, as amended by Resolution 127/2020", "قرار وزارة التجارة والصناعة رقم 165 لسنة 2019 بشأن إعادة تنظيم وإجراءات دمغ المعادن والمشغولات الثمينة المستوردة، المعدل بالقرار 127/2020"), b("MOCI Resolution 165/2019", "قرار التجارة 165/2019"),
    "https://mesferlaw.com/%d9%82%d9%80%d8%b1%d8%a7%d8%b1-%d9%88%d8%b2%d8%a7%d8%b1%d9%8a-%d8%b1%d9%82%d9%85-165-%d9%84%d8%b3%d9%86%d8%a9-2019-%d8%a8%d8%b4%d8%a7%d9%86-%d8%a5%d8%b9%d9%80%d8%a7%d8%af%d8%a9-%d8%aa%d9%86%d8%b8/",
    { text: "partial", note: b("Applies the examination and hallmarking of Decree-Law 23/1980 on precious metals and stones to every import it doesn't exempt (Art. 3). The brands whose hallmarks are approved are listed by resolutions every two years (Resolutions 98/2023 and 178/2023 among them).", "يطبق أحكام الفحص والدمغ في المرسوم بالقانون 23/1980 بشأن المعادن الثمينة والأحجار ذات القيمة على كل ما لا يستثنيه من الواردات (المادة 3). وتُدرج العلامات التجارية المعتمد خاتم دمغها في قرارات تصدر كل سنتين (منها القراران 98/2023 و178/2023).") }),
  inst("kw-dl-23-1980", "moci-metals", "decree-law", b("Decree-Law 23 of 1980 on supervising and controlling precious metals and stones of value, as amended by Law 5/1995", "المرسوم بالقانون رقم 23 لسنة 1980 في شأن الإشراف والرقابة على المعادن الثمينة والأحجار ذات القيمة، المعدل بالقانون 5/1995"), b("Precious Metals Law 23/1980", "قانون المعادن الثمينة 23/1980"),
    "https://mesferlaw.com", { text: "reference", via: b("Cited by MOCI Resolutions 165/2019 and 98/2023; text not yet in the corpus", "يشير إليه قرارا وزارة التجارة 165/2019 و98/2023؛ النص لم يُضَف إلى السجل بعد") }),
];

export const INSTRUMENT: Record<string, Instrument> = Object.fromEntries(INSTRUMENTS.map((x) => [x.id, x]));

// ------------------------------------------------------------------ citing

/**
 * A citation: an instrument, and the article in it (its id in the corpus: "34", "D2" for the issuing decree's, "R12" for
 * the regulation's), and the numbered item inside the article where the rule rests on one ("2.12": Art. 2, item 12).
 */
export type Cite = { law: string; art?: string; item?: string };
export const cite = (law: string, ...arts: string[]): Cite[] =>
  (arts.length ? arts.map((a) => { const [art, item] = a.split("."); return item ? { law, art, item } : { law, art }; }) : [{ law }]);

/** What an instrument's provisions are called: articles, a list's items, a guideline's sections. */
const unitOf = (law?: string): "art" | "item" | "sec" => { const k = law ? INSTRUMENT[law]?.kind : undefined; return k === "list" ? "item" : k === "guideline" ? "sec" : "art"; };

/** How a provision is named: "Art. 34", "Art. 2 of the issuing text", "Art. 12 of the Executive Regulation", "item 12", "§3". */
export function articleName(art: string, law?: string): Bi {
  const u = unitOf(law);
  if (u === "item") return b(`item ${art}`, `البند ${art}`);
  if (u === "sec") return b(`§${art}`, `القسم ${art}`);
  if (art === "annex") return b("the attached table", "الجدول المرفق");
  const m = /^([DR]?)(\d+)(bis.*)?$/.exec(art);
  if (!m) return b(art, art);
  const n = `${m[2]}${m[3] ? " bis" : ""}`, na = `${m[2]}${m[3] ? " مكرراً" : ""}`;
  if (m[1] === "D") return b(`Art. ${n} of the issuing text`, `المادة ${na} من أداة الإصدار`);
  if (m[1] === "R") return b(`Art. ${n} of the Executive Regulation`, `المادة ${na} من اللائحة التنفيذية`);
  return b(`Art. ${n}`, `المادة ${na}`);
}

/** Citations in words, the provisions of one instrument joined: "PAFN Resolution 6/2023, Art. 34, 35". */
export function citeText(cs: Cite[]): Bi {
  const by = new Map<string, string[]>();
  for (const c of cs) by.set(c.law, [...new Set([...(by.get(c.law) ?? []), ...(c.art ? [c.item ? `${c.art}(${c.item})` : c.art] : [])])]);
  const parts = [...by].map(([law, arts]) => {
    const i = INSTRUMENT[law];
    const s = i?.short ? b(spellOut(i.short.en), i.short.ar) : b(law, law);
    if (!arts.length) return s;
    const u = unitOf(law);
    const plain = arts.every((a) => /^\d+(\(\d+\))?$/.test(a));
    const list = u === "item" ? b(`item ${listIn(arts, "en", { and: false })}`, `البند ${listIn(arts, "ar", { and: false })}`)
      : u === "sec" ? b(listIn(arts.map((a) => `§${a}`), "en", { and: false }), listIn(arts.map((a) => `القسم ${a}`), "ar", { and: false }))
        : plain ? b(`Art. ${listIn(arts, "en", { and: false })}`, `المادة ${listIn(arts, "ar", { and: false })}`) : { en: listIn(arts.map((a) => articleName(a, law).en), "en", { and: false }), ar: listIn(arts.map((a) => articleName(a, law).ar), "ar", { and: false }) };
    return b(`${s.en}, ${list.en}`, `${s.ar}، ${list.ar}`);
  });
  return { en: parts.map((p) => p.en).join("; "), ar: parts.map((p) => p.ar).join("؛ ") };
}

/** The corpus file an instrument's text is in, for the screens that show an article (none for a reference). */
export const lawFile = (law: string) => (INSTRUMENT[law] && INSTRUMENT[law].text !== "reference" ? `/law/${law}.json` : undefined);

/** One instrument's text as the corpus holds it (web/public/law/<id>.json). */
export type LawText = {
  id: string;
  source: { url: string; lang: "ar" | "en"; official: boolean; sha256: string; read: string; note?: string };
  heading?: Bi;
  /** `blank`: the publisher prints the article's number with no text (repealed, or not published) */
  provisions: { id: string; marker: string; chapter?: string; text: Partial<Bi>; blank?: true }[];
};

/** A government party on Sila named as its body is ("Public Authority for Food and Nutrition (PAFN)"), any other by its own name. */
export const govName = (o: { id: string; name: Bi }): Bi => (o.id in BODY ? bodyName(o.id as BodyId) : o.name);
