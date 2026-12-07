import type { Bi } from "../../i18n";

// Every technical regulation of the Customs Union and the EAEU, by its number, and the library's text of it (QA RG-10:
// ТР ЕАЭС 047/2018 was neither in the library nor in any rule, so wine and whisky were asked for nothing).
//
// A regulation comes into a file one of two ways: the Commission's list of the products whose customs declaration is filed
// with its document of conformity, read into the tariff's lines (scripts/tariff/ru/conformity_eec.py LISTS; the tariff's
// `lists.conformity` names the lists read), or a requirement of its own (requirements.ts). One that comes in neither way
// says why in NOT_AT_IMPORT. The guard (server/test/law-corpus.test.ts) fails a regulation the library holds that isn't
// here, a number here without its text in the library, one that comes in no way without a reason, and a reason kept for
// one that now comes in. The Commission's list of the regulations is on the regulation watcher (regulation/sources.ts
// "eec-technical-regulations"): when it names a new number, the number goes here, and the guard asks how it comes in.

/** The regulations by number as the Commission's list names them (TR_general.php, 7 December 2026: 001/2011 to
 * 053/2026), each with the library's id of its text (001–003/2011 are one decision's three regulations). */
export const TECH_REGS: readonly (readonly [no: string, law: string])[] = [
  ["001/2011", "tr-ts-001-003"], ["002/2011", "tr-ts-001-003"], ["003/2011", "tr-ts-001-003"],
  ...["004", "005", "006", "007", "008", "009", "010", "011", "012", "013", "014", "015", "016", "017", "018", "019", "020",
    "021", "022", "023", "024"].map((n) => [`${n}/2011`, `tr-ts-${n}`] as const),
  ...["025", "026", "027", "028", "029", "030", "031"].map((n) => [`${n}/2012`, `tr-ts-${n}`] as const),
  ...["032", "033", "034"].map((n) => [`${n}/2013`, `tr-ts-${n}`] as const),
  ["035/2014", "tr-ts-035"],
  ...["036", "037", "038", "039", "040"].map((n) => [`${n}/2016`, `tr-eaeu-${n}`] as const),
  ...["041", "042", "043", "044", "045"].map((n) => [`${n}/2017`, `tr-eaeu-${n}`] as const),
  ["046/2018", "tr-eaeu-046"], ["047/2018", "tr-eaeu-047"], ["048/2019", "tr-eaeu-048"], ["049/2020", "tr-eaeu-049"],
  ...["050", "051", "052"].map((n) => [`${n}/2021`, `tr-eaeu-${n}`] as const),
  ["053/2026", "tr-eaeu-053"],
];

const r = (en: string, ru: string): Bi => ({ en, ru });
const TO_CHECK = r("Not yet checked whether the Commission has a list of the products whose customs declaration is filed with its document of conformity: until it is, Sila asks for nothing under it (docs/NEXT-STEPS.md)",
  "Не проверено, утвердила ли Комиссия перечень продукции, в отношении которой подача таможенной декларации сопровождается представлением документа об оценке соответствия: до проверки Sila по нему ничего не запрашивает (docs/NEXT-STEPS.md)");

/** Why a regulation brings nothing into a file: no customs list read and no requirement of its own. */
export const NOT_AT_IMPORT: Readonly<Record<string, Bi>> = {
  "014/2011": r("It governs motor roads and their building, not goods brought in as such", "Устанавливает требования к автомобильным дорогам и их строительству, а не к ввозимым товарам"),
  "022/2011": r("It sets how food is labelled and has no form of conformity assessment of its own: the labelling's conformity is ensured by meeting its requirements and those of the regulations on the kinds of food (art. 5)",
    "Устанавливает требования к маркировке пищевой продукции и собственной формы оценки соответствия не предусматривает: соответствие маркировки обеспечивается выполнением его требований и требований технических регламентов на отдельные виды пищевой продукции (ст. 5)"),
  "049/2020": r("It governs main pipelines as facilities, not goods brought in as such", "Устанавливает требования к магистральным трубопроводам как объектам, а не к ввозимым товарам"),
  "053/2026": r("It comes into force in Russia on 1 January 2028, and the Commission has not yet adopted its customs list", "Вступает в силу на территории Российской Федерации с 1 января 2028 г.; таможенный перечень к нему Комиссия еще не утвердила"),
  "006/2011": TO_CHECK,
  "012/2011": TO_CHECK,
  "021/2011": TO_CHECK,
  "026/2012": TO_CHECK,
  "041/2017": TO_CHECK,
};
