// What each government party's work on Sila should be, written from its law and kept apart from the app's code: the
// tests (bodies.test.ts) compare the app with these cards, and a disagreement means the app or the card is wrong, each
// one decided, never papered over (docs/build/STAGE-B-PLAN.md §3).
//
// Nothing here imports the app. Citations name the corpus instrument (web/public/law/<id>.json, or a reference entry in
// law.ts) and its articles; a step no text sources says so in `open`.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });
export type Words = { en: string; ru?: string };
/** a body's own terms as the platform gives them: in English (its source) and Russian */
const wr = (en: string, ru: string): Words => ({ en, ru });

/** A tariff line the card speaks for: an existing 10-digit line of ТН ВЭД ЕАЭС, and what it is. */
export type Sample = { code: string; goods: string };
/** A document the trade must have, from whom, by when. */
/** `optional`: no rule asks it; the importer may ask it all the same. */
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
  body: "ru-rsn";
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

// ------------------------------------------------------------------ the desks

const vet = (...a: string[]) => r("cu-317-2010", ...a);
const plant = (...a: string[]) => r("cu-318-2010", ...a);
const phyto = (...a: string[]) => r("eec-157-2016", ...a);
/**
 * Россельхознадзор at the border post: veterinary control of the goods on the EAEU's veterinary list (Решение КТС № 317
 * and its Regulation: the import permit, the exporting country's veterinary certificate, documentary, physical and
 * laboratory control) and quarantine phytosanitary control of the products on the phytosanitary list (Решение КТС № 318;
 * the phytosanitary requirements of Решение Совета ЕЭК № 157). It decides in its own systems (FGIS Argus, Mercury).
 */
const RSN: DeskCard = {
  body: "ru-rsn", name: wr("Federal Service for Veterinary and Phytosanitary Surveillance", "Федеральная служба по ветеринарному и фитосанитарному надзору"),
  numbers: [1, 2, 3, 13, 14], licensing: [],
  views: [
    { id: "veterinary", name: wr("Veterinary control", "Ветеринарный контроль"), numbers: [1, 13] },
    { id: "plant", name: wr("Plant quarantine control", "Карантинный фитосанитарный контроль"), numbers: [2, 3, 14] },
  ],
  reach: [
    { code: "0104103000", goods: "live lambs" },
    { code: "0407110000", goods: "hatching eggs" },
    { code: "2309901000", goods: "fish solubles for feed" },
    { code: "0602903000", goods: "vegetable plants" },
    { code: "1209210000", goods: "alfalfa seed" },
    { code: "0805102000", goods: "fresh sweet oranges" },
  ],
  pass: [{ code: "1509200000", goods: "extra virgin olive oil" }],
  before: [
    { doc: "IMPPERMIT", from: "importer", due: "before_shipping", on: ["0104103000", "2309901000"], cite: [vet()] },
    { doc: "VET", from: "exporter", due: "before_shipping", on: ["0104103000", "0407110000", "2309901000"], cite: [vet()] },
    { doc: "PHYTO", from: "exporter", due: "before_shipping", on: ["0602903000", "1209210000", "0805102000"], cite: [phyto("A1-6")] },
  ],
  checks: [
    { what: "the import permit is in force when the goods arrive", doc: "IMPPERMIT", backTo: "importer", cite: [vet()] },
    { what: "the veterinary certificate was issued before the goods shipped", doc: "VET", backTo: "exporter", cite: [vet()] },
    { what: "the phytosanitary certificate was issued before the goods shipped", doc: "PHYTO", backTo: "exporter", cite: [phyto("A1-6")] },
  ],
  reads: ["IMPPERMIT", "VET", "PHYTO", "COO", "CITES"],
  never: [...COMMERCIAL_ONLY],
  paths: [
    { id: "quarantine", name: wr("Held in quarantine for observation and tests", "Карантинирование для наблюдения и исследований"), when: "live animals: on the terms of the import permit", cite: [vet()] },
    { id: "sample", name: wr("Samples for the lab; goods held until the results", "Пробы в лабораторию; товары задерживаются до получения результатов"), when: "semen, embryos and hatching eggs, always; any other good where the control finds cause or a measure has every consignment sampled", cite: [vet(), phyto("A1-21")] },
    { id: "inspection", name: wr("Inspection at the border post", "Досмотр в пункте пропуска"), when: "any other good under veterinary or plant quarantine control", cite: [vet(), plant()] },
  ],
  tests: [
    { goods: "live animals", on: ["0104103000"], tests: ["clinical examination", "the tests the import permit and the veterinary requirements name"], cite: [vet("A4_1")] },
    { goods: "semen, embryos and hatching eggs", on: ["0407110000"], tests: ["tests for infectious disease"], cite: [vet("A4_1")] },
    { goods: "animal feed", on: ["2309901000"], tests: ["toxic elements and mycotoxins"], cite: [vet("A4-1")] },
    { goods: "plants and plant products", on: ["0602903000", "1209210000", "0805102000"], tests: ["quarantine pests"], cite: [phyto("A1-21")] },
  ],
  decisions: [
    { id: "released", name: wr("Import allowed", "Ввоз разрешен"), final: true, refusal: false, cite: [vet(), plant()] },
    { id: "quarantine", name: wr("Held in quarantine", "Карантинирование"), final: false, refusal: false, cite: [vet()] },
    { id: "treat", name: wr("Disinfection or treatment", "Обеззараживание"), final: false, refusal: false, cite: [phyto()] },
    { id: "reexport", name: wr("Import refused: the goods are taken out", "Ввоз запрещен: товары вывозятся"), final: true, refusal: true, cite: [vet()] },
    { id: "destroy", name: wr("Import refused: destruction", "Ввоз запрещен: уничтожение"), final: true, refusal: true, cite: [vet()] },
  ],
  after: [
    { what: "live animals held in quarantine on the terms of the import permit", on: ["0104103000"], cite: [vet()] },
  ],
  messages: [],
};

export const DESKS: DeskCard[] = [RSN];

// ------------------------------------------------------------------ customs

/**
 * Each post, its mode, and the code the declaration names it by: its eight-digit code in the classifier of customs
 * bodies (КТО, nsi.eaeunion.org, dictionary 2054), and its place by UN/LOCODE (UNECE, the code list's Russian entries).
 * The road crossings have no UN/LOCODE of their own.
 */
export const POSTS: { id: string; mode: "sea" | "air" | "land"; code: string; locode?: string; from?: string }[] = [
  { id: "spb", mode: "sea", code: "10228020", locode: "RULED" }, { id: "novorossiysk", mode: "sea", code: "10323020", locode: "RUNVS" },
  { id: "vladivostok", mode: "sea", code: "10702030", locode: "RUVVO" }, { id: "airport", mode: "air", code: "10005020", locode: "RUSVO" },
  // the Caspian ports (Распоряжение Правительства РФ № 1674-р, QA CW-05)
  { id: "astrakhan", mode: "sea", code: "10311020", locode: "RUASF" }, { id: "olya", mode: "sea", code: "10311070", locode: "RUOYA" },
  { id: "makhachkala", mode: "sea", code: "10801050", locode: "RUMCX" },
  // a road crossing takes the trucks of the neighbour it faces, and of the states whose road runs through that neighbour
  { id: "pogranichny", mode: "land", code: "10716060", from: "CN" }, { id: "verkhny_lars", mode: "land", code: "10803040", from: "GE" },
  { id: "kani_kurgan", mode: "land", code: "10703200", from: "CN" }, { id: "yarag_kazmalyar", mode: "land", code: "10801060", from: "AZ" },
  // the posts inland, where goods come on in customs transit from the border
  { id: "lvovsky", mode: "land", code: "10132110" }, { id: "mineralnye_vody", mode: "land", code: "10802040" },
];

export const CUSTOMS = {
  /** the file reaches the post with the commercial set: the invoice, and its packing list where the file asks one
   * (графы 31, 35 и 38 ДТ, Решение КТС № 257) */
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
