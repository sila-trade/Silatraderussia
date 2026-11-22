// What each government party's work on Sila should be, written from its law and kept apart from the app's code: the
// tests (bodies.test.ts) compare the app with these cards, and a disagreement means the app or the card is wrong, each
// one decided, never papered over (docs/build/STAGE-B-PLAN.md §3).
//
// Nothing here imports the app. Citations name the corpus instrument (web/public/law/<id>.json, or a reference entry in
// law.ts) and its articles; a step no text sources says so in `open`.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });
export type Words = { en: string; ar: string };
const w = (en: string, ar: string): Words => ({ en, ar });

/** A tariff line the card speaks for: an existing 12-digit line of Kuwait's tariff, and what it is. */
export type Sample = { code: string; goods: string };
/** A document the trade must have, from whom, by when. */
/** `optional`: no rule asks it; the importer may, as it gets the goods through on documents (KUCAS). */
export type Ask = { doc: string; from: "exporter" | "importer" | "carrier"; due: "before_shipping" | "before_declaration"; on: string[]; optional?: true; cite: Ref[] };
/** A check Sila runs for the trade before the goods arrive: which document fails it, and whose it is to put right. */
export type Check = { what: string; doc: string; backTo: "exporter" | "importer"; cite: Ref[] };
/** A plan for the goods on arrival the body may make, in its own words. */
export type Path = { id: "documents" | "inspection" | "sample" | "quarantine"; name: Words; when: string; cite: Ref[] };
/** What a sample of these goods is tested for, and on what basis. */
export type Tests = { goods: string; on: string[]; tests: string[]; cite: Ref[] };
/** A decision in the body's own terms: whether it ends the body's part, and whether it refuses the goods. */
export type Decision = { id: string; name: Words; final: boolean; refusal: boolean; cite: Ref[] };
/** What follows release: a hold on the goods until a result, or a dated obligation on the importer. */
export type After = { what: string; on?: string[]; days?: number; cite: Ref[] };
/** An event on the body's side, and who hears of it. */
export type Message = { event: string; to: ("desk" | "importer" | "broker" | "supplier" | "customs" | "agent")[] };

export type DeskCard = {
  body: "pafn" | "paaf" | "pai" | "moh" | "epa" | "citra";
  name: Words;
  /** the tariff's agency numbers whose files reach the desk */
  numbers: number[];
  /** the body's own numbers that mark a licence the importer brings, not a file for this desk */
  licensing: number[];
  /** one account, several views: each view's numbers */
  views?: { id: string; name: Words; numbers: number[] }[];
  /** lines whose files reach the desk */
  reach: Sample[];
  /** lines whose files don't, though the body's name is on them */
  pass: Sample[];
  /** what the trade must have before the goods ship or are declared */
  before: Ask[];
  /** Sila's checks for the trade on these goods */
  checks: Check[];
  /** where the goods may enter at all, where the body's law limits it */
  entry?: { on: string[]; posts: string[]; cite: Ref[] };
  /** the documents the desk reads besides the invoice and the packing list */
  reads: string[];
  /** the documents the desk never sees */
  never: string[];
  /** the plans it may make for the goods on arrival */
  paths: Path[];
  /** the suggested tests, by goods */
  tests: Tests[];
  /** its decisions, in its own terms */
  decisions: Decision[];
  /** holds and obligations after release */
  after: After[];
  /** body-specific events, beside the ones every desk has (DESK_MESSAGES) */
  messages: Message[];
  /** what no text sources yet: researched, still open */
  open?: string[];
};

/** When a desk gets a file: the goods shipped, or every document its rules ask is in and passed Sila's checks, whichever is first; otherwise the backstop. */
export const MILESTONE = { backstopDays: 5, headSets: true } as const;

/** Every desk: the file reaching it, leaving it, cancelled; its questions, plan and decision. */
export const DESK_MESSAGES: Message[] = [
  { event: "file reaches the desk", to: ["desk"] },
  { event: "goods no longer the desk's", to: ["desk"] },
  { event: "file cancelled", to: ["desk"] },
  { event: "desk asks for a document", to: ["importer", "broker"] },
  { event: "question answered", to: ["desk"] },
  { event: "arrival plan made", to: ["importer", "broker"] },
  { event: "decision recorded", to: ["importer", "broker", "customs"] },
];

/** Bank and payment papers, the credit, the sale's contract and insurance: never a regulator's. */
const COMMERCIAL_ONLY = ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKADV", "BANKREF", "PO", "CONTRACT", "PROFORMA", "INSCERT", "INSPOL"];

// ------------------------------------------------------------------ the six desks

const res6 = (...a: string[]) => r("pafn-res-6-2023", ...a);
const PAFN: DeskCard = {
  body: "pafn", name: w("Public Authority for Food and Nutrition", "الهيئة العامة للغذاء والتغذية"),
  numbers: [2], licensing: [],
  reach: [
    { code: "020712000002", goods: "frozen whole chickens" },
    { code: "040610100000", goods: "fresh cheese" },
    { code: "080410100000", goods: "fresh dates" },
    { code: "150920000000", goods: "extra virgin olive oil" },
    { code: "030389700000", goods: "frozen barracuda" },
  ],
  pass: [{ code: "010410900001", goods: "live sheep for slaughter" }],
  before: [
    { doc: "HEALTH", from: "exporter", due: "before_shipping", on: ["020712000002", "040610100000", "150920000000"], cite: [res6("18", "19")] },
    { doc: "HALAL", from: "exporter", due: "before_shipping", on: ["020712000002"], cite: [res6("23", "26")] },
    { doc: "PAAF", from: "importer", due: "before_shipping", on: ["030389700000"], cite: [r("pafn-arrival-docs", "15")] },
  ],
  checks: [
    { what: "the packing list gives each food item's batch and expiry", doc: "PL", backTo: "exporter", cite: [res6("15", "54.1")] },
    { what: "the health certificate covers the batches on the packing list", doc: "HEALTH", backTo: "exporter", cite: [res6("19", "54.2")] },
    { what: "the health certificate can be verified with its issuer", doc: "HEALTH", backTo: "exporter", cite: [res6("19", "54.3")] },
    { what: "the health certificate is issued after production and before shipping", doc: "HEALTH", backTo: "exporter", cite: [res6("19", "54.4", "54.5")] },
  ],
  reads: ["HEALTH", "HALAL", "PHYTO", "COO"],
  never: [...COMMERCIAL_ONLY, "BL", "AWB", "CMR"],
  paths: [
    { id: "documents", name: w("Visual inspection, no samples", "معاينة ظاهرية دون عينات"), when: "low and medium risk, where PAFN's risk programme provides", cite: [res6("32", "35")] },
    { id: "sample", name: w("Samples for the lab; goods held until the results", "عينات للمختبر، وتُحجز البضاعة حتى ظهور النتائج"), when: "high risk, a first import, a measure, or as selected", cite: [res6("1", "6", "34")] },
  ],
  tests: [
    { goods: "poultry", on: ["020712000002"], tests: ["microbiological limits", "veterinary drug residues"], cite: [res6("2.2", "2.12")] },
    { goods: "dairy", on: ["040610100000"], tests: ["microbiological limits", "contaminants"], cite: [res6("2.2", "2.11")] },
    { goods: "fruit and vegetables", on: ["080410100000"], tests: ["pesticide residues"], cite: [res6("2.11")] },
  ],
  decisions: [
    { id: "released", name: w("Released", "أُفرج عنها"), final: true, refusal: false, cite: [res6("40")] },
    { id: "temporary", name: w("Released under undertaking, pending the results", "إفراج مؤقت بتعهد حتى ظهور النتائج"), final: false, refusal: false, cite: [res6("46", "49")] },
    { id: "retest", name: w("Re-test within 15 days", "إعادة الفحص خلال 15 يوماً"), final: false, refusal: false, cite: [res6("41")] },
    { id: "reexport", name: w("Refused: re-export within 30 days", "مرفوضة: إعادة التصدير خلال 30 يوماً"), final: true, refusal: true, cite: [res6("42")] },
    { id: "destroy", name: w("Refused: destruction", "مرفوضة: الإتلاف"), final: true, refusal: true, cite: [res6("42")] },
  ],
  after: [
    { what: "held until the lab results, at the port or in the importer's licensed warehouse under undertaking", cite: [res6("34", "46", "49", "56")] },
  ],
  messages: [],
};

const vetLaw = (...a: string[]) => r("gcc-vet-quarantine", ...a);
const vetReg = (...a: string[]) => r("kw-decree-151-2015", ...a);
const agri = (...a: string[]) => r("gcc-agri-quarantine", ...a);
const PAAF: DeskCard = {
  body: "paaf", name: w("Public Authority for Agriculture Affairs and Fish Resources", "الهيئة العامة لشؤون الزراعة والثروة السمكية"),
  numbers: [1, 24, 26], licensing: [],
  views: [
    { id: "veterinary", name: w("Veterinary quarantine", "الحجر البيطري"), numbers: [1, 24] },
    { id: "agricultural", name: w("Agricultural quarantine", "الحجر الزراعي"), numbers: [26] },
  ],
  reach: [
    { code: "010410900001", goods: "live sheep for slaughter" },
    { code: "040711000000", goods: "hatching eggs" },
    { code: "230990200000", goods: "poultry feed" },
    { code: "060290009999", goods: "live plants" },
    { code: "120921000000", goods: "alfalfa seed" },
    { code: "080510000001", goods: "fresh oranges" },
  ],
  pass: [{ code: "150920000000", goods: "extra virgin olive oil" }],
  before: [
    { doc: "PAAF", from: "importer", due: "before_shipping", on: ["010410900001", "040711000000", "060290009999", "080510000001"], cite: [vetReg("2"), agri("15")] },
    { doc: "VET", from: "exporter", due: "before_shipping", on: ["010410900001", "040711000000", "230990200000"], cite: [vetLaw("5", "16", "22")] },
    { doc: "PHYTO", from: "exporter", due: "before_shipping", on: ["060290009999", "120921000000", "080510000001"], cite: [agri("2", "15")] },
  ],
  checks: [
    { what: "the import permit is in force when the goods arrive", doc: "PAAF", backTo: "importer", cite: [vetReg("2"), agri("15")] },
    { what: "the veterinary certificate names the consignment's goods and was issued just before shipment", doc: "VET", backTo: "exporter", cite: [vetLaw("5")] },
    { what: "the phytosanitary certificate names the consignment's goods", doc: "PHYTO", backTo: "exporter", cite: [agri("15")] },
  ],
  entry: { on: ["010410900001"], posts: ["airport", "verkhny_lars", "pogranichny", "kani_kurgan", "vladivostok", "spb"], cite: [vetReg("5")] },
  reads: ["PAAF", "VET", "PHYTO", "COO", "CITES", "MASTER"],
  never: [...COMMERCIAL_ONLY],
  paths: [
    { id: "quarantine", name: w("Held in the veterinary quarantine for observation and tests", "الحجز في المحجر البيطري للمراقبة والفحوص"), when: "live animals: for the period on the import permit", cite: [vetReg("7"), vetLaw("4", "8")] },
    { id: "sample", name: w("Samples for the lab; goods held until the results", "عينات للمختبر، وتُحجز البضاعة حتى ظهور النتائج"), when: "semen, embryos and hatching eggs, always; feed and plants where the inspection finds cause", cite: [vetLaw("16"), agri("21")] },
    { id: "inspection", name: w("Inspection at the point of entry", "التفتيش في نقطة الدخول"), when: "plants and plant products, and animal products: declared and inspected on arrival, or at their destination under seal", cite: [agri("17", "18")] },
  ],
  tests: [
    { goods: "live animals", on: ["010410900001"], tests: ["clinical examination", "the tests the import permit names for the diseases PAAF sets"], cite: [vetLaw("7", "8"), vetReg("7")] },
    { goods: "semen, embryos and hatching eggs", on: ["040711000000"], tests: ["the necessary tests for epidemic disease"], cite: [vetLaw("16", "17")] },
    { goods: "animal feed", on: ["230990200000"], tests: ["mycotoxins and other toxins", "forbidden matter: blood and pork"], cite: [vetLaw("22")] },
    { goods: "plants and plant products", on: ["060290009999", "120921000000", "080510000001"], tests: ["pests the import permit names"], cite: [agri("18", "21")] },
  ],
  decisions: [
    { id: "released", name: w("Released", "أُفرج عنها"), final: true, refusal: false, cite: [vetReg("2"), agri("18")] },
    { id: "quarantine", name: w("Held in quarantine for the incubation period", "محجوزة في المحجر طوال فترة الحضانة"), final: false, refusal: false, cite: [vetLaw("8")] },
    { id: "treat", name: w("Treatment within a week", "المعالجة خلال أسبوع"), final: false, refusal: false, cite: [agri("18", "19")] },
    { id: "reexport", name: w("Refused: returned at the importer's cost", "مرفوضة: تُعاد على نفقة المستورد"), final: true, refusal: true, cite: [vetLaw("7"), vetReg("9"), agri("18")] },
    { id: "destroy", name: w("Refused: destruction", "مرفوضة: الإعدام"), final: true, refusal: true, cite: [vetLaw("17", "18"), vetReg("9"), agri("18")] },
  ],
  after: [
    { what: "live animals held in the veterinary quarantine for the period on the permit, the importer providing care and feed", on: ["010410900001"], cite: [vetReg("7", "11")] },
    { what: "hatching eggs held until the lab results", on: ["040711000000"], cite: [vetLaw("16", "17")] },
    { what: "treatment, return or destruction within a week of PAAF's written notice", on: ["060290009999"], days: 7, cite: [agri("18")] },
  ],
  messages: [
    { event: "master's report asked on arrival", to: ["agent"] },
    { event: "perishables: inspection out of hours asked", to: ["desk"] },
  ],
};

const kucas = (...s: string[]) => r("kucas-guidelines", ...s);
const PAI: DeskCard = {
  body: "pai", name: w("Public Authority for Industry", "الهيئة العامة للصناعة"),
  numbers: [5, 51, 52, 53], licensing: [],
  reach: [
    { code: "841810000000", goods: "fridge-freezers" },
    { code: "401110100000", goods: "car tyres" },
    { code: "721410400000", goods: "steel bars" },
  ],
  pass: [{ code: "020712000002", goods: "frozen whole chickens" }],
  before: [
    { doc: "KTIR", from: "exporter", due: "before_shipping", on: ["841810000000", "401110100000"], optional: true, cite: [kucas("1", "3")] },
  ],
  checks: [
    { what: "the inspection report is from a PAI-approved body", doc: "KTIR", backTo: "exporter", cite: [kucas("1", "3")] },
    { what: "the report covers the consignment's models and quantity, once", doc: "KTIR", backTo: "exporter", cite: [kucas("3", "4")] },
    { what: "the technical evaluation behind it is valid on arrival", doc: "KTIR", backTo: "exporter", cite: [kucas("2")] },
  ],
  reads: ["KTIR", "GTEC", "COO"],
  never: [...COMMERCIAL_ONLY, "BL", "AWB", "CMR"],
  paths: [
    { id: "documents", name: w("Clearance on the inspection report", "إفراج على تقرير الفحص"), when: "a report in order, not selected", cite: [kucas("3", "4")] },
    { id: "inspection", name: w("Technical inspection at the port", "فحص فني في المنفذ"), when: "no report, or one not checkable", cite: [kucas("1", "3", "4")] },
    { id: "sample", name: w("Inspection and samples for the lab", "فحص وعينات للمختبر"), when: "a report that fails, or process products selected", cite: [kucas("1", "2", "4")] },
  ],
  tests: [
    { goods: "household appliances", on: ["841810000000"], tests: ["electrical safety", "electromagnetic compatibility"], cite: [kucas("3")] },
    { goods: "tyres", on: ["401110100000"], tests: ["the Gulf tyre regulation's requirements"], cite: [kucas("3")] },
  ],
  decisions: [
    { id: "released", name: w("Released", "أُفرج عنها"), final: true, refusal: false, cite: [kucas("4")] },
    { id: "temporary", name: w("Released under undertaking, pending the tests", "إفراج مؤقت بتعهد حتى انتهاء الاختبارات"), final: false, refusal: false, cite: [kucas("4")] },
    { id: "retest", name: w("Further testing", "اختبارات إضافية"), final: false, refusal: false, cite: [kucas("4")] },
    { id: "reexport", name: w("Refused: re-export within 2 weeks", "مرفوضة: إعادة التصدير خلال أسبوعين"), final: true, refusal: true, cite: [kucas("4")] },
  ],
  after: [{ what: "temporary clearance while tests taking more than four days run, the goods not disposed of", cite: [kucas("4")] }],
  messages: [],
};

const moh = (...a: string[]) => r("moh-340-2025", ...a);
const MOH: DeskCard = {
  body: "moh", name: w("Ministry of Health", "وزارة الصحة"),
  numbers: [4, 29], licensing: [37, 38],
  reach: [
    { code: "300410000001", goods: "penicillin for human use" },
    { code: "901811000000", goods: "electro-cardiographs" },
    { code: "330300100001", goods: "liquid perfumes" },
  ],
  // public-health pesticides: the ministry's licence on the file, no file for the desk (a line with 29 as well still reaches it)
  pass: [{ code: "380859000000", goods: "other pesticides (DDT group)" }],
  before: [
    { doc: "COA", from: "exporter", due: "before_shipping", on: ["300410000001", "901811000000"], cite: [moh("3")] },
    { doc: "RELREQ", from: "importer", due: "before_declaration", on: ["300410000001", "901811000000", "330300100001"], cite: [moh("3")] },
  ],
  checks: [
    { what: "the invoice gives each product's batch and its manufacturing and expiry dates", doc: "INV", backTo: "exporter", cite: [moh("3")] },
    { what: "the certificate of analysis covers every batch shipped", doc: "COA", backTo: "exporter", cite: [moh("3")] },
  ],
  reads: ["COA", "RELREQ", "COO", "FREESALE"],
  never: [...COMMERCIAL_ONLY, "BL", "AWB", "CMR"],
  paths: [
    { id: "sample", name: w("Release to the licensed warehouse; samples for the permission to circulate", "الإفراج إلى المستودع المرخص، وعينات لتصريح التداول"), when: "medicines and products that need a laboratory examination", cite: [moh("4")] },
    { id: "inspection", name: w("Release to the licensed warehouse; visual examination for the permission to circulate", "الإفراج إلى المستودع المرخص، وفحص ظاهري لتصريح التداول"), when: "costly products, small quantities or repeat batches", cite: [moh("4")] },
    { id: "documents", name: w("Release and permission to circulate together", "الإفراج وتصريح التداول معاً"), when: "devices and supplies that need no examination or samples", cite: [moh("5")] },
  ],
  tests: [
    { goods: "medicines", on: ["300410000001"], tests: ["the samples against the invoice and the registration certificate", "laboratory analysis with the reference standards and reagents"], cite: [moh("4")] },
  ],
  decisions: [
    { id: "released", name: w("Released to the licensed warehouse", "أُفرج عنها إلى المستودع المرخص"), final: false, refusal: false, cite: [moh("4")] },
    { id: "circulation", name: w("Permitted to circulate", "صُرّح بتداولها"), final: true, refusal: false, cite: [moh("4", "5")] },
    { id: "reexport", name: w("Refused: re-export", "مرفوضة: إعادة التصدير"), final: true, refusal: true, cite: [moh("16", "17")] },
    { id: "destroy", name: w("Refused: destruction", "مرفوضة: الإتلاف"), final: true, refusal: true, cite: [moh("16", "17")] },
  ],
  after: [{ what: "held in the licensed warehouse, not sold or circulated, until the permission to circulate", on: ["300410000001"], cite: [moh("4")] }],
  messages: [{ event: "permission to circulate recorded", to: ["importer", "broker"] }],
};

const epa = (...a: string[]) => r("kw-law-42-2014", ...a);
const EPA: DeskCard = {
  body: "epa", name: w("Environment Public Authority", "الهيئة العامة للبيئة"),
  numbers: [30], licensing: [31, 32],
  reach: [
    { code: "281511000000", goods: "caustic soda, solid" },
    { code: "290512000002", goods: "isopropyl alcohol" },
    { code: "280700100000", goods: "sulphuric acid" },
  ],
  // ozone: the authority's approval on the file; the fridge reaches PAI's desk, not EPA's
  pass: [{ code: "841810000000", goods: "fridge-freezers" }],
  before: [
    { doc: "CHEM", from: "importer", due: "before_declaration", on: ["281511000000", "290512000002"], cite: [epa("21", "23")] },
    { doc: "SDS", from: "exporter", due: "before_shipping", on: ["281511000000", "290512000002"], cite: [r("epa-chem-release")] },
    // the undertaking not to dispose, attached to the declaration (Customs Instruction 1/2025)
    { doc: "NODISPOSE", from: "importer", due: "before_declaration", on: ["281511000000", "290512000002"], cite: [r("kgac-instr-1-2025")] },
  ],
  checks: [
    { what: "the import licence is in force and lists the chemicals on the invoice", doc: "CHEM", backTo: "importer", cite: [epa("23"), r("epa-chem-release")] },
    { what: "a safety data sheet for each chemical product", doc: "SDS", backTo: "exporter", cite: [r("epa-chem-release")] },
  ],
  reads: ["CHEM", "SDS", "NODISPOSE", "BL", "AWB", "CMR"],
  never: [...COMMERCIAL_ONLY],
  paths: [
    { id: "documents", name: w("Release on the licence: the invoice matched to it and signed", "الإفراج على الترخيص: مطابقة الفاتورة له وتوقيعها"), when: "chemicals the licence lists", cite: [r("epa-chem-release")] },
    { id: "sample", name: w("Samples by a qualified company at the inspection site", "عينات تسحبها شركة مؤهلة في موقع المعاينة"), when: "as EPA selects, and small quantities", cite: [epa("23"), r("epa-chem-release")] },
  ],
  tests: [
    { goods: "chemicals", on: ["281511000000", "290512000002", "280700100000"], tests: ["the goods matched to the licence and the safety data sheet", "laboratory identification of the substance"], cite: [epa("23")] },
  ],
  decisions: [
    { id: "released", name: w("Released", "أُفرج عنها"), final: true, refusal: false, cite: [epa("23")] },
    { id: "refused", name: w("Refused", "مرفوضة"), final: true, refusal: true, cite: [epa("21", "23")] },
  ],
  after: [],
  messages: [],
  open: ["what follows a refusal of a chemical (re-export or destruction): the Executive Bylaw's procedure isn't in the corpus"],
};

const citra = (...a: string[]) => r("citra-153-2021", ...a);
const CITRA: DeskCard = {
  body: "citra", name: w("Communication and Information Technology Regulatory Authority", "الهيئة العامة للاتصالات وتقنية المعلومات"),
  numbers: [28], licensing: [],
  reach: [
    { code: "851762200004", goods: "routers" },
    { code: "852691100000", goods: "GPS receivers" },
    { code: "854231000000", goods: "processors and controllers" },
  ],
  pass: [{ code: "841810000000", goods: "fridge-freezers" }],
  before: [{ doc: "TYPE", from: "importer", due: "before_declaration", on: ["851762200004", "852691100000"], cite: [citra("4", "15")] }],
  checks: [
    { what: "the type approval covers the models on the invoice", doc: "TYPE", backTo: "importer", cite: [citra("11")] },
    { what: "the type approval is in force when the goods arrive (three years)", doc: "TYPE", backTo: "importer", cite: [citra("11")] },
  ],
  reads: ["TYPE", "DOCONF"],
  never: [...COMMERCIAL_ONLY, "BL", "AWB", "CMR"],
  paths: [
    { id: "documents", name: w("Release on the type approval", "الإفراج على شهادة اعتماد النوع"), when: "the models the approval covers", cite: [citra("11")] },
    { id: "sample", name: w("Samples for testing", "عينات للاختبار"), when: "as CITRA asks", cite: [citra("6")] },
  ],
  tests: [
    { goods: "radio and telecom equipment", on: ["851762200004"], tests: ["the CE declaration of conformity and its documents", "testing by an ISO/IEC 17025 laboratory for equipment without the CE mark"], cite: [citra("6", "7")] },
  ],
  decisions: [
    { id: "released", name: w("Released", "أُفرج عنها"), final: true, refusal: false, cite: [citra("15")] },
    { id: "refused", name: w("Refused", "مرفوضة"), final: true, refusal: true, cite: [citra("4", "15")] },
  ],
  after: [{ what: "the importer keeps the models, specifications, shipping details and serial numbers, and gives them to CITRA on request", cite: [citra("15")] }],
  messages: [],
};

export const DESKS: DeskCard[] = [PAFN, PAAF, PAI, MOH, EPA, CITRA];

// ------------------------------------------------------------------ customs

/**
 * Each post, its mode, and the code the declaration names it by: the customs bodies classifier's eight-digit code (as
 * Alta-Soft's directory prints it, alta.ru/tam), and its place by UN/LOCODE (UNECE, the code list's Russian entries).
 * The road crossings have no UN/LOCODE of their own.
 */
export const POSTS: { id: string; mode: "sea" | "air" | "land"; code: string; locode?: string }[] = [
  { id: "spb", mode: "sea", code: "10228020", locode: "RULED" }, { id: "novorossiysk", mode: "sea", code: "10323020", locode: "RUNVS" },
  { id: "vladivostok", mode: "sea", code: "10702030", locode: "RUVVO" }, { id: "airport", mode: "air", code: "10005020", locode: "RUSVO" },
  { id: "pogranichny", mode: "land", code: "10716060" }, { id: "verkhny_lars", mode: "land", code: "10803040" }, { id: "kani_kurgan", mode: "land", code: "10703200" },
];

export const CUSTOMS = {
  /** the file reaches the post with the commercial set: the invoice, and its packing list where the file asks one (Customs
   * Instruction 43/2024) */
  reachesWith: ["INV", "PL"],
  /** before the goods ship, the pre-arrival desk ranks on risk alone */
  beforeShipment: ["origin", "export declaration", "valuation", "supplier sanctions", "supplier registry", "measures", "duplicate"],
  /** a document's correctness is the trade's to put right before shipment; a signal only once shipped */
  correctnessAfterShipment: true,
  /** never customs' unless the importer gives them in answer to a valuation query */
  never: ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKADV", "BANKREF"],
  messages: [
    { event: "file reaches the post", to: ["desk"] },
    { event: "agency decision recorded", to: ["desk"] },
    { event: "question asked", to: ["importer", "broker"] },
  ] satisfies Message[],
};

// ------------------------------------------------------------------ the bodies that act once the goods are here

/** No desk: a dated step in the file's ending, recorded from the body's notice with its reference. */
/** `id`: the step on the file's ending: the body's decision (`decision:<authority>`), or the obligation's own. */
export const ENDING_STEPS: { body: string; id: string; numbers: number[]; on: Sample; step: string; when: "before release" | "after release"; days?: number; cite: Ref[] }[] = [
  { body: "moci-metals", id: "decision:moci", numbers: [27], on: { code: "711319100000", goods: "gold jewellery" }, step: "examined and hallmarked by the Precious Metals Department", when: "before release", cite: [r("moci-165-2019", "1", "2", "3")] },
  { body: "moinfo", id: "deposit", numbers: [7], on: { code: "490199190000", goods: "printed books" }, step: "the printed-matter deposit, within ten working days of receiving the shipment", when: "after release", days: 10, cite: [r("moinfo-62-2023", "4")] },
  { body: "nccal", id: "antiquity", numbers: [19], on: { code: "970610000000", goods: "antiques over 250 years old" }, step: "the antiquity reported within three days of arrival", when: "after release", days: 3, cite: [r("kw-amiri-11-1960", "22")] },
];
