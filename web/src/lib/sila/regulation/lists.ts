// The tariff codes the requirements read (requirements.ts) beyond the bodies' marks on each line (the marks themselves
// come from the EAEU's and Russia's lists: scripts/tariff/ru/ru_marks.py), each list from the text that sets it. A line
// is on a list when its 10-digit ТН ВЭД code starts with one of the list's codes. Nothing here depends on the rest of the
// app, so every module can read the same lists.

/** The goods on a list of codes: a line's code starts with one of them. */
export const onList = (list: readonly string[], hs: string) => { const code = hs.replace(/\D/g, ""); return list.some((p) => code.startsWith(p)); };

/**
 * The agricultural products, raw materials and food Russia bars from the countries below until 31 December 2026
 * (Постановление Правительства РФ от 07.08.2014 № 778, as amended by № 1653 of 28.11.2024: its list, read by
 * scripts/tariff/ru/ru_marks.py into ru-tariff.json `lists.embargo`). The list's own exceptions (pedigree pigs, seed
 * potatoes, lactose-free milk for diets, …) are the body's to apply: the requirement says so.
 */
export const EMBARGO = ["0103", "0201", "0202", "0203", "0206", "0207", "0209", "0210", "0301", "0302", "0303", "0304", "0305", "0306", "0307",
  "0308", "0309", "0401", "0402", "0403", "0404", "0405", "0406", "0701", "070200000", "0703", "0704", "0705", "0706", "070700", "0708", "0709",
  "0710", "0711", "0712", "0713", "0714", "0801", "0802", "0803", "0804", "0805", "0806", "0807", "0808", "0809", "0810", "0811", "0813", "1501",
  "1502", "150300", "160100", "1604", "1605", "1901901100", "1901909200", "1901909800", "2106909300",
  "2106909804", "2106909805", "2106909808", "250100"];
/** The countries of origin the embargo names (its п. 1 and the list's heading): the USA, the EU's states, Canada, Australia,
 * Norway, Ukraine, Albania, Montenegro, Iceland, Liechtenstein, the United Kingdom and New Zealand. */
export const EMBARGO_COUNTRIES = ["US", "CA", "AU", "NO", "UA", "AL", "ME", "IS", "LI", "GB", "NZ",
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];

/** Live animals and fish: the veterinary import permit (Положение, утв. Решением КТС № 317, п. 6.1). */
export const LIVE_ANIMALS = ["01", "0301"];
/** Animal feed and the genetic material of animals: the veterinary import permit as for live animals. */
export const ANIMAL_FEED = ["2309", "051110", "051199"];
/** Medicines (ФЗ № 61-ФЗ ст. 13, 47): the headings of medicaments; Решение № 30's section 2.14 names their substances too,
 * whose import the Ministry of Health licenses, not registers. */
export const MEDICINES = ["3002", "3003", "3004"];
/** Wheeled vehicles under ТР ТС 018/2011: their type approval (ОТТС) or the safety certificate of one vehicle's design (СБКТС). */
export const VEHICLES = ["8701", "8702", "8703", "8704", "8705", "8711", "871631", "871639", "871640"];

/** Meat of all kinds, poultry and their products (the veterinary list's meat headings): the goods a file names meat. */
export const MEAT_HS = ["0201", "0202", "0203", "0204", "0205", "0206", "0207", "0208", "0209", "0210", "1601", "1602"];
/** Food made with meat or other ingredients of animal origin, with the meat itself. */
export const HALAL_HS = [...MEAT_HS, "0504", "1501", "1502", "1503", "1506", "3503", "2104", "190220"];
/** Russia's EAC mark List 2 has no place in Russia's rules: empty, for the conformity tests that still read it. */
export const GMARK_LIST2: string[] = [];
