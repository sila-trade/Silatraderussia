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
  unit: /^(pcs?|pieces?|items?|units?|nos?|ea|each|sets?|pce|c62|h87|heads?|hd)$/,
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
 * A supplementary unit of the ТН ВЭД ЕАЭС (the tariff's own name) as UN/ECE Recommendation 20 codes it, for the
 * declaration's data in the WCO model; none for a code with no supplementary unit (the net weight, "–"), nor for one
 * counted two ways ("шт, м").
 */
export const REC20: Record<string, string> = {
  "шт": "H87", "100 шт": "CEN", "1000 шт": "T3", "пар": "PR", "л": "LTR", "л 100%": "LPA", "м": "MTR", "1000 м": "KMT",
  "1000 кВт·ч": "MWH", "г": "GRM", "кар": "CTM", "Ки": "CUR", "г Д/И": "GFI", "кг 90% с/в": "KSD", "кг N": "KNI",
  "кг P2O5": "KPP", "кг KOH": "KPH", "кг K2O": "KPO", "кг H2O2": "KHY", "кг U": "KUR",
};
