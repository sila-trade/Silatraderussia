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
// (the Commission's page of each regulation, eec.eaeunion.org, read 7 December 2026, names the decisions it has taken on
// it: a customs list is among them as "Перечень продукции с кодами ТН ВЭД")
const NO_LIST = { en: "The Commission has adopted no list of the products whose customs declaration is filed with its document of conformity (its page at the Commission names none)", ru: "Перечень продукции, в отношении которой подача таможенной декларации сопровождается представлением документа об оценке соответствия, Комиссия не утверждала (на ее странице регламента он не назван)" };

/** Why a regulation brings nothing into a file: no customs list read and no requirement of its own. */
export const NOT_AT_IMPORT: Readonly<Record<string, Bi>> = {
  "014/2011": r("It governs motor roads and their building, not goods brought in as such", "Устанавливает требования к автомобильным дорогам и их строительству, а не к ввозимым товарам"),
  "022/2011": r("It sets how food is labelled and has no form of conformity assessment of its own: the labelling's conformity is ensured by meeting its requirements and those of the regulations on the kinds of food (art. 5)",
    "Устанавливает требования к маркировке пищевой продукции и собственной формы оценки соответствия не предусматривает: соответствие маркировки обеспечивается выполнением его требований и требований технических регламентов на отдельные виды пищевой продукции (ст. 5)"),
  "049/2020": r("It governs main pipelines as facilities, not goods brought in as such", "Устанавливает требования к магистральным трубопроводам как объектам, а не к ввозимым товарам"),
  "053/2026": r("It comes into force in Russia on 1 January 2028, and the Commission has not yet adopted its customs list", "Вступает в силу на территории Российской Федерации с 1 января 2028 г.; таможенный перечень к нему Комиссия еще не утвердила"),
  "012/2011": r("The Commission has adopted no list of the products whose customs declaration is filed with its document of conformity: Rostekhnadzor's position, put to the Commission's Consultative Committee on technical regulation on 26 May 2023 (the Ministry of Industry and Trade's letter of 17 March 2023 No. 25469/10), is that none can be drawn up, the regulation's scope being open",
    "Перечень продукции, в отношении которой подача таможенной декларации сопровождается представлением документа об оценке соответствия, Комиссия не утверждала: по позиции Ростехнадзора, представленной Консультативному комитету по техническому регулированию 26 мая 2023 г. (письмо Минпромторга России от 17 марта 2023 г. № 25469/10), сформировать его невозможно ввиду открытой области применения регламента"),
  "021/2011": r(`${NO_LIST.en}: food comes into a file by the lists of the regulations on its kinds and by the veterinary and phytosanitary controls`,
    `${NO_LIST.ru}: пищевая продукция входит в досье по перечням технических регламентов на ее отдельные виды и по ветеринарному и фитосанитарному контролю`),
  "026/2012": r(NO_LIST.en, NO_LIST.ru),
  "041/2017": r("Its coming into force rests on the condition of point 4 of Council Decision No. 19 of 3 March 2017 (the procedures for the register of chemical substances and mixtures and for notifying new substances, adopted by Council Decision No. 61 of 1 August 2025), and the Commission has adopted no list of the products whose customs declaration is filed with its document of conformity",
    "Вступление в силу зависит от условия пункта 4 Решения Совета ЕЭК от 3 марта 2017 г. № 19 (порядки ведения реестра химических веществ и смесей и нотификации новых химических веществ утверждены Решением Совета ЕЭК от 1 августа 2025 г. № 61); перечень продукции, в отношении которой подача таможенной декларации сопровождается представлением документа об оценке соответствия, Комиссия не утверждала"),
};
