// The tariff codes the requirements read (requirements.ts) beyond the bodies' marks on each line (the marks themselves
// come from the EAEU's and Russia's lists: scripts/tariff/ru/ru_marks.py), each list from the text that sets it. A line
// is on a list when its 10-digit ТН ВЭД code starts with one of the list's codes. Nothing here depends on the rest of the
// app, so every module can read the same lists.

/** The goods on a list of codes: a line's code starts with one of them. */
export const onList = (list: readonly string[], hs: string) => { const code = hs.replace(/\D/g, ""); return list.some((p) => code.startsWith(p)); };

/**
 * The agricultural products, raw materials and food Russia bars from the countries below to EMBARGO_TO
 * (Постановление Правительства РФ от 07.08.2014 № 778: its list, read by scripts/tariff/ru/ru_marks.py into
 * ru-tariff.json `lists.embargo`). The list's own exceptions (pedigree pigs, seed potatoes, lactose-free milk for
 * diets, …) are the body's to apply: the requirement says so.
 */
export const EMBARGO = ["0103", "0201", "0202", "0203", "0206", "0207", "0209", "0210", "0301", "0302", "0303", "0304", "0305", "0306", "0307",
  "0308", "0309", "0401", "0402", "0403", "0404", "0405", "0406", "0701", "070200000", "0703", "0704", "0705", "0706", "070700", "0708", "0709",
  "0710", "0711", "0712", "0713", "0714", "0801", "0802", "0803", "0804", "0805", "0806", "0807", "0808", "0809", "0810", "0811", "0813", "1501",
  "1502", "150300", "160100", "1604", "1605", "1901901100", "1901909200", "1901909800", "2106909300",
  "2106909804", "2106909805", "2106909808", "250100"];
/** The European Union's member states, which Russia's lists name together («государства - члены Европейского союза»). */
const EU = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
/** The countries of origin the embargo names (its п. 1 and the list's heading): the USA, the EU's states, Canada, Australia,
 * Norway, Ukraine, Albania, Montenegro, Iceland, Liechtenstein, the United Kingdom and New Zealand. */
export const EMBARGO_COUNTRIES = ["US", "CA", "AU", "NO", "UA", "AL", "ME", "IS", "LI", "GB", "NZ", ...EU];
/**
 * The states and territories that commit unfriendly actions against Russia (Распоряжение Правительства РФ от 05.03.2022
 * № 430-р, its list in the wording of 29.10.2022: the corpus' ru-rp-430-2022 A1; a test reads it there). The United
 * Kingdom with the Crown's dependencies (Guernsey, Jersey, the Isle of Man) and its overseas territories, as the list says.
 * Paying their suppliers isn't barred: a payment through their banks carries a sanctions risk, the banks' to weigh (CW-08).
 */
export const UNFRIENDLY_COUNTRIES = ["AU", "AL", "AD", "BS", "GB", "GG", "JE", "IM", "AI", "BM", "IO", "VG", "KY", "FK", "GI", "MS", "PN", "SH", "TC", "GS",
  ...EU, "IS", "CA", "LI", "FM", "MC", "NZ", "NO", "KR", "SM", "MK", "SG", "US", "TW", "UA", "ME", "CH", "JP"];
/** The embargo's last day: «по 31 декабря 2028 г.», ПП № 778 п. 1 in its wording from 18.11.2026 (the corpus'
 * ru-pp-778-2014 D1; a test reads it there). Past it the ban stands, flagged until a decree extending it is checked. */
export const EMBARGO_TO = "2028-12-31";

/** Live animals and fish: the veterinary import permit (Положение, утв. Решением КТС № 317, п. 6.1). */
export const LIVE_ANIMALS = ["01", "0301"];
/** Cat and dog food put up for retail sale: it comes in without an import permit (Решение КТС № 317, the Single
 * requirements, chapter 37). */
export const PET_FOOD_RETAIL = ["230910"];
/** Medicines (ФЗ № 61-ФЗ ст. 13, 47): the headings of medicaments; Решение № 30's section 2.14 names their substances too,
 * whose import the Ministry of Health licenses, not registers. */
export const MEDICINES = ["3002", "3003", "3004"];
/** Wheeled vehicles under ТР ТС 018/2011: their type approval (ОТТС) or the safety certificate of one vehicle's design (СБКТС). */
export const VEHICLES = ["8701", "8702", "8703", "8704", "8705", "8711", "871631", "871639", "871640"];
/**
 * The wheeled vehicles ТР ТС 018/2011 governs whole (its Annex 1: categories L, M, N, O): road tractors for
 * semi-trailers, buses, cars, lorries, motorcycles and trailers. Their conformity is the type approval or the safety
 * certificate of the design (vehicle-type), not a technical regulation's certificate or declaration: ТР ТС 010/2011
 * leaves them out (art. 1 p. 4: «колесные транспортные средства, кроме установленных на них машин и (или)
 * оборудования»), and a list that names their codes for other goods (ТР ЕАЭС 050/2021's civil-defence vehicles) names
 * special vehicles, not the car or the lorry. A special-purpose vehicle (8705: a crane lorry, a concrete mixer) keeps the
 * certificate for the machinery on it. A passenger car was asked a certificate under ТР ТС 010/2011 beside its ОТТС
 * (29 November).
 */
export const ROAD_VEHICLES = ["870121", "870122", "870123", "870124", "870129", "8702", "8703", "8704", "8711", "871631", "871639", "871640"];

/**
 * Alcohol under Federal Law 171-ФЗ: wine and sparkling wine, vermouth and spirits (alcohol products), and ethyl alcohol.
 * Beer and beer drinks, cider, poiré and mead are left out of its licence and its special marks (art. 12 p. 1, art. 18
 * p. 1: they are labelled through «Честный знак»), so heading 2206, where they sit beside fruit wines, isn't named whole.
 */
export const ALCOHOL = ["2204", "2205", "2207", "2208"];
/** The alcohol products of those that carry federal special marks (171-ФЗ ст. 12 п. 1): ethyl alcohol carries none. */
export const ALCOHOL_MARKED = ["2204", "2205", "2208"];

/** Meat of all kinds, poultry and their products (the veterinary list's meat headings): the goods a file names meat. */
export const MEAT_HS = ["0201", "0202", "0203", "0204", "0205", "0206", "0207", "0208", "0209", "0210", "1601", "1602"];

/** The radio-electronics whose release pays the top customs fee, 73,860 roubles, whatever the declaration's value: the codes
 * of Постановление Правительства РФ от 28.11.2024 № 1637, приложение № 1, in the wording of Постановление от 23.10.2025
 * № 1638 (the goods "defined solely by their ТН ВЭД codes", the annex's note); the parts of heading 8473 it names are the
 * rows 8473 30 and 8473 50. */
export const RADIO_FEE = [
  "844331", "844332", "8471", "847330", "847350", "8517130000", "8517140000", "851761000", "851762000", "851769",
  "851771", "851810", "851822000", "851840", "8518500000", "851920", "8519300000", "851981", "851989", "852110",
  "852190000", "852351", "852560000", "852610000", "852691", "852692000", "852712", "852713", "8527190000", "852721",
  "852729000", "852791", "852792", "8527990000", "852842", "852849", "852859", "852869", "852871", "852872",
  "8528730000", "853110", "853620", "8544700000", "9006300000", "9006400000", "900653", "900659000", "900669000",
  "9007100000", "9007200000", "9008500000", "9010500000", "9010600000", "901210", "9014100000", "901420", "9014800000",
  "901510", "901520", "901540", "901580", "901600", "901710", "901720", "902410", "902480", "902511", "902519",
  "902580", "902610", "902620", "902680", "902710", "9027200000", "9027300000", "9027500000", "902790", "9028100000",
  "9028200000", "902830", "902910000", "902920", "9030100000", "903020", "9030310000", "903033", "903039000",
  "9030400000", "903089", "9031200000", "9031410000", "903149", "903180", "903210", "9032200000", "9032810000",
  "9032890000", "9101910000", "9102120000", "9102190000", "9102910000", "910400000", "9106100000", "9106900000",
  "950450000"
];
