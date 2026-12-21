/**
 * A unit of quantity as a document writes it, by the weight it measures: a kilo or a tonne, in words or as the UN/ECE
 * Recommendation 20 codes (KGM, TNE) invoices and packing lists print. One reading for the declaration's quantity
 * (filing.ts tariffQty) and the price per kilo customs compares (valuation.ts lineKg).
 */
const KILO = /^(kgs?|kgm|kilos?|kilograms?|kilogrammes?)$/i;
const TONNE = /^(t|mt|tne|tons?|tonnes?|metric tons?|metric tonnes?)$/i;
/** Kilos in one of the unit (1 for a kilo, 1,000 for a tonne), or undefined where the unit is no weight. */
export function kgPer(unit?: string): number | undefined {
  const u = (unit ?? "").trim().replace(/\.$/, "");
  return KILO.test(u) ? 1 : TONNE.test(u) ? 1000 : undefined;
}

/**
 * A count as a document writes it, by the tariff unit it measures in (the ЕТТ's unit names): pieces, litres, square or
 * running metres, cubic metres, carats, pairs, megawatt-hours. One reading for the declaration's quantity (filing.ts
 * tariffQty) and the specific duty on it (tariff.ts dutyLine).
 */
export const COUNTS: Record<string, RegExp> = {
  // (live animals are counted by the head)
  // (bottles, cans and packs are pieces too: шт)
  unit: /^(pcs?|pieces?|items?|units?|nos?|ea|each|sets?|pce|c62|h87|heads?|hd|bottles?|btls?|cans?|шт)$/,
  litre: /^(l|lt|ltrs?|litres?|liters?)$/,
  "m²": /^(m2|m²|sqm|sq\.? ?m|mtk)$/,
  "m³": /^(m3|m³|cbm|mtq)$/,
  metre: /^(m|mtrs?|metres?|meters?|lm)$/,
  carat: /^(ct|cts|carats?)$/,
  pairs: /^(pairs?|prs?)$/,
  "1,000 kWh": /^mwh$/,
};
/** A unit as a document writes it, for matching against COUNTS: "Pcs." is "pcs". */
export const unitKey = (unit?: string) => (unit ?? "").trim().toLowerCase().replace(/\.$/, "");

/**
 * A unit of the ТН ВЭД ЕАЭС (the tariff's own name, as tariff.ts keys it) by its code in the classifier of units of
 * measurement (Решение КТС № 378, прил. 15, web/public/law/cu-378-2010.json provision A15), which the declaration
 * states beside it (графы 31, 41; RF-08). None for a unit the classifier lists no code for ("1000 м", "шт, м").
 */
export const OKEI: Record<string, string> = {
  kg: "166", unit: "796", "100 шт": "797", "1,000 pieces": "798", litre: "112", "л 100%": "831", metre: "006", "m²": "055",
  "m³": "113", "1,000 kWh": "246", pairs: "715", carat: "162", "г": "163", "г Д/И": "306", "Ки": "305", "кг 90% с/в": "845",
  "кг H2O2": "841", "кг K2O": "852", "кг KOH": "859", "кг N": "861", "кг P2O5": "865", "кг U": "867",
  // (and two the Commission's own list of the ТН ВЭД's units gives, «Единицы измерения, применяемые в ТН ВЭД», eec.eaeunion.org/comission/department/catr/ett: 1000 литров 130, кг NaOH 863; QA L2-05)
  "1,000 litres": "130", "кг NaOH": "863",
};

/**
 * A supplementary unit of the ТН ВЭД ЕАЭС (the tariff's own name) as UN/ECE Recommendation 20 codes it, for the
 * declaration's data in the WCO model; none for a code with no supplementary unit (the net weight, "–"), nor for one
 * counted two ways ("шт, м").
 */
export const REC20: Record<string, string> = {
  "шт": "H87", "100 шт": "CEN", "1000 шт": "T3", "пар": "PR", "л": "LTR", "л 100%": "LPA", "м": "MTR", "1000 м": "KMT",
  "1000 кВт·ч": "MWH", "г": "GRM", "кар": "CTM", "Ки": "CUR", "г Д/И": "GFI", "кг 90% с/в": "KSD", "кг N": "KNI",
  "кг P2O5": "KPP", "кг KOH": "KPH", "кг K2O": "KPO", "кг H2O2": "KHY", "кг U": "KUR",
};
