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
