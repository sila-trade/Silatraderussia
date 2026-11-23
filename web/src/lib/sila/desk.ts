import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import { type Cite, cite, citeText } from "./law";
import type { AgencyPath, DocType, Org, Outcome, Shipment } from "./types";

import { ruOf } from "../i18n";
// Every desk on Sila as data (docs/build/STAGE-B-PLAN.md §2): the bodies that control the goods at the border before
// customs releases them, one model for each. A desk's record says what it reads, the plans its law gives for the goods
// on arrival, the rules that choose one (first that applies), the checks Sila runs on its documents for the trade, its
// decisions in its own terms and which of them end its part, and where its law lets the goods in. agency.ts runs any
// desk from its record, with one vocabulary of rule conditions and checks; a desk's law is in its citations.
//
// Россельхознадзор: Решение КТС № 317 (veterinary control) and № 318 with Решение Совета ЕЭК № 157 (plant quarantine).

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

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
export type DeskCheck = { kind: "in-force" | "before-shipping" | "lines-give" | "covers-batches" | "covers-models" | "on-file" | "entry"; doc?: DocType; label: Bi; cite: Cite[] };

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
const called = (o: { name?: Bi; short: Bi }) => (!o.name || o.short.en === o.name.en || o.short.en.includes("(") ? o.short : { en: `${o.name.en} (${o.short.en})`, ar: o.name.ar, ru: `${ruOf(o.name)} (${ruOf(o.short)})` });

const SAMPLED = b("Samples for the lab; goods held until the results", "عينات للمختبر، وتُحجز البضاعة حتى ظهور النتائج", "Пробы в лабораторию; товары задерживаются до получения результатов");

/** A body's ban, from its circular: the goods can't come in (any desk whose circulars carry measures). */
const banStep = (body: Bi, then: Bi, cs: Cite[]): Step => ({ if: "ban", rule: rule(b(`A ${body.en} ban covers the goods or their origin`, `قرار حظر من ${body.ar} يشمل البضاعة أو منشأها`, `Запрет ${ruOf(body)} распространяется на товары или их происхождение`), then, cs) });
/** A body's measure sampling every consignment of the goods. */
const everyStep = (body: Bi, cs: Cite[]): Step => ({ if: "every-sampled", path: "sample", set: true, required: SAMPLED,
  rule: rule(b(`A ${body.en} measure has every consignment of the goods sampled`, `إجراء من ${body.ar} يقضي بسحب عينات من كل إرسالية من هذه البضاعة`, `По мере ${ruOf(body)} от каждой партии этих товаров отбираются пробы`), SAMPLED, cs) });

export const DESK: Record<string, Desk> = {
  // Россельхознадзор at the point of entry: veterinary control of the goods on the veterinary list (Решение КТС № 317 and
  // its Regulation: documentary, physical and laboratory control, the import permit, the exporting country's
  // certificate) and plant quarantine control of the products on the phytosanitary list (Решение КТС № 318; the
  // phytosanitary requirements of Решение Совета ЕЭК № 157). It decides in its own systems (FGIS Argus, FGIS Mercury);
  // Sila records the decision with its reference.
  "ru-rsn": {
    scheme: "quarantine", desk: b("Veterinary and plant quarantine control", "Veterinary and plant quarantine control", "Ветеринарный и карантинный фитосанитарный контроль"),
    views: [{ id: "veterinary", name: b("Veterinary control", "Veterinary control", "Ветеринарный контроль"), numbers: [1, 13] }, { id: "plant", name: b("Plant quarantine control", "Plant quarantine control", "Карантинный фитосанитарный контроль"), numbers: [2, 3, 14] }],
    uses: ["COO", "PHYTO", "IMPPERMIT", "VET", "CITES"],
    certificates: ["IMPPERMIT", "VET", "PHYTO", "CITES"], bookOnDocuments: true, measures: true, decreeLines: false,
    paths: {
      quarantine: b("Held in quarantine for observation and tests", "Held in quarantine for observation and tests", "Карантинирование для наблюдения и исследований"),
      sample: SAMPLED,
      inspection: b("Inspection at the point of entry", "Inspection at the point of entry", "Досмотр в пункте пропуска"),
    },
    onDocuments: b("Documentary control at the point of entry.", "Documentary control at the point of entry.", "Документарный контроль в пункте пропуска."),
    outcomes: {
      released: { name: b("Import allowed", "Import allowed", "Ввоз разрешен"), final: true },
      quarantine: { name: b("Held in quarantine", "Held in quarantine", "Карантинирование"), final: false },
      treat: { name: b("Disinfection or treatment", "Disinfection or treatment", "Обеззараживание"), final: false },
      reexport: { name: b("Import refused: the goods are taken out", "Import refused: the goods are taken out", "Ввоз запрещен: товары вывозятся"), final: true },
      destroy: { name: b("Import refused: destruction", "Import refused: destruction", "Ввоз запрещен: уничтожение"), final: true },
    },
    plan: [
      banStep(b("Rosselkhoznadzor", "Rosselkhoznadzor", "Россельхознадзора"), b("Not admitted: the goods are taken out by their owner (Regulation, point 9.4)", "Not admitted: the goods are taken out by their owner (Regulation, point 9.4)", "Не допускается: товары вывозятся владельцем (п. 9.4 Положения)"), cite("cu-317-2010")),
      { if: "live-animals", path: "quarantine", set: true, required: b("Held in quarantine for observation and tests, as the import permit sets", "Held in quarantine for observation and tests, as the import permit sets", "Карантинирование для наблюдения и исследований на условиях разрешения на ввоз"),
        rule: rule(b("Live animals", "Live animals", "Живые животные"), b("Held in quarantine for observation and tests", "Held in quarantine for observation and tests", "Карантинирование для наблюдения и исследований"), cite("cu-317-2010")) },
      { if: "germplasm", path: "sample", set: true, required: SAMPLED,
        rule: rule(b("Semen, embryos and hatching eggs", "Semen, embryos and hatching eggs", "Сперма, эмбрионы и инкубационные яйца"), SAMPLED, cite("cu-317-2010")) },
      everyStep(b("Rosselkhoznadzor", "Rosselkhoznadzor", "Россельхознадзора"), cite("cu-317-2010")),
      { if: "enhanced", path: "sample", set: true, required: SAMPLED,
        rule: rule(b("Rosselkhoznadzor refused a consignment of the supplier's before: its goods are under enhanced laboratory control", "Rosselkhoznadzor refused a consignment of the supplier's before: its goods are under enhanced laboratory control", "Россельхознадзор ранее не допустил партию поставщика: его товары под усиленным лабораторным контролем"), SAMPLED, cite("cu-317-2010")) },
      { if: "default", path: "inspection", alt: "sample", required: b("Documentary and physical control at the point of entry, laboratory control where the risk calls for it", "Documentary and physical control at the point of entry, laboratory control where the risk calls for it", "Документарный и физический контроль в пункте пропуска, лабораторный — по риску"),
        altWhen: { text: b("where the control finds a pest or a sign of disease", "where the control finds a pest or a sign of disease", "если контроль выявляет карантинный объект или признак болезни"), cite: [...cite("cu-317-2010"), ...cite("eec-157-2016", "A1-21")] },
        rule: rule(b("Any other good under veterinary or plant quarantine control", "Any other good under veterinary or plant quarantine control", "Любой другой подконтрольный или подкарантинный товар"), b("Inspected at the point of entry", "Inspected at the point of entry", "Досмотр в пункте пропуска"), [...cite("cu-317-2010"), ...cite("cu-318-2010")]) },
    ],
    always: [{ text: b("The consignment's documents checked against it at the point of entry: the import permit where one is needed, and the exporting country's veterinary or phytosanitary certificate", "The consignment's documents checked against it at the point of entry: the import permit where one is needed, and the exporting country's veterinary or phytosanitary certificate", "Документы партии сверяются с ней в пункте пропуска: разрешение на ввоз, где оно нужно, и ветеринарный или фитосанитарный сертификат страны-экспортера"), cite: [...cite("cu-317-2010"), ...cite("eec-157-2016", "A1-6")] }],
    checks: [
      { kind: "in-force", doc: "IMPPERMIT", label: b("Import permit in force when the goods arrive", "Import permit in force when the goods arrive", "Разрешение на ввоз действует на момент прибытия товаров"), cite: cite("cu-317-2010") },
      { kind: "before-shipping", doc: "VET", label: b("Veterinary certificate issued before the goods shipped", "Veterinary certificate issued before the goods shipped", "Ветеринарный сертификат выдан до отгрузки товаров"), cite: cite("cu-317-2010") },
      { kind: "before-shipping", doc: "PHYTO", label: b("Phytosanitary certificate issued before the goods shipped", "Phytosanitary certificate issued before the goods shipped", "Фитосанитарный сертификат выдан до отгрузки товаров"), cite: cite("eec-157-2016", "A1-6") },
      { kind: "entry", label: b("Live animals enter at a point of entry with veterinary control", "Live animals enter at a point of entry with veterinary control", "Живые животные ввозятся через пункт пропуска с ветеринарным контролем"), cite: cite("cu-317-2010") },
    ],
    decides: (o) => ({ en: `${called(o).en} decides at the point of entry in its own systems (FGIS Argus, FGIS Mercury) and records the decision on the consignment's documents.`, ar: `${called(o).en} decides at the point of entry in its own systems.`,
      ru: `${ruOf(called(o))} принимает решение в пункте пропуска в своих системах (ФГИС «Аргус», ФГИС «Меркурий») и отмечает его на документах партии.` }),
  },
};

/** Each desk's plan rules, in the order applied (what a screen lists under "All the rules"). */
export const PLAN_RULES: Record<string, PlanRule[]> = Object.fromEntries(Object.entries(DESK).map(([id, d]) => [id, d.plan.map((x) => x.rule)]));

/**
 * The posts live animals may enter at: goods under veterinary control come in only through posts equipped for it
 * (Решение КТС № 317, the Regulation on veterinary control), and every post Sila knows is one where Россельхознадзор
 * controls them. A post added without it stops a file of live animals on the trader's side.
 */
export const VET_POSTS = ["spb", "novorossiysk", "vladivostok", "airport", "pogranichny", "verkhny_lars", "kani_kurgan"];
/** Semen, embryos and hatching eggs: sampled on every consignment. */
export const GERMPLASM = ["040711", "040719", "051110", "051199"];
/** Medical devices, supplies and consumables (ФЗ № 323-ФЗ, ст. 38). */
export const MEDICAL_DEVICES = ["3005", "3006", "9018", "9019", "9020", "9021", "9022", "9402"];
