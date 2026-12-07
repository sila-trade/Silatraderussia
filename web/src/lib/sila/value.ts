import { carriesPastArrival, incotermOf, insuranceInPrice, sellerCarries, termsOf } from "./catalog";
import { docOf, shippedInvoice } from "./engine";
import { atRatesOf, hasRate, toRub } from "./tariff";
import { registeredDay } from "./declared";
import type { Doc, Shipment, State } from "./types";

// The value customs charges duty on: the price on the supplier's invoice, plus what the price leaves out of the cost of
// bringing the goods to their place of arrival in the Union's customs territory, the freight and the insurance. Each
// addition is an actual figure on a document, never a percentage (ТК ЕАЭС ст. 38–40: the freight, and the loading,
// handling and insurance, to the airport, port or other place of arrival in the Union). Which of them the price already
// includes follows the invoice's Incoterm: C terms the freight, CIF and CIP the insurance too, D terms both. A buyer
// that didn't insure the goods has no insurance to add.

/** One part of the value: in the price already, in from its document, owed (the freight under E and F terms), or none. */
export type ValuePart = { state: "included" | "in" | "owed" | "none"; rub: number; doc?: Doc; amount?: number; currency?: string;
  /** of a freight invoice for the whole route, the carriage on from the place of arrival it shows apart, left out */
  beyond?: { amount: number; currency: string } };
export type CustomsValue = {
  /** the Incoterms rule the price is on: the invoice's, else the file's */
  rule: string;
  /** `byCurrency`: invoices in more than one currency, each currency's sum (never added together) */
  invoice?: { rub: number; amount: number; currency: string; doc: Doc; byCurrency?: { currency: string; amount: number }[] };
  freight: ValuePart;
  insurance: ValuePart;
  /** the customs value in roubles, at approximate exchange rates */
  rub: number;
  /** every part is known: the invoice is in and, where the price leaves the freight out, its freight invoice */
  complete: boolean;
  /** every amount is in a currency Sila has a rate for */
  rated: boolean;
  /** the currencies it has no rate for: the declaration states no customs value or payments in them (DT-10) */
  unrated: string[];
  /**
   * The price is delivered duty paid (DDP): it includes Russia's duty and the costs after import, which the customs value
   * leaves out where the invoice shows them apart (WTO Valuation Agreement, note to Art. 1, which the EAEU rules follow).
   * Sila takes the price as it stands and says so: it doesn't work the duty out of it.
   */
  dutyInPrice?: true;
  /** what a price carrying the goods past their arrival in the Union (the D rules, CPT and CIP) includes after it and the
   * invoice shows apart (the carriage within the Union, Russia's duty and taxes): taken off the value (the owner, 8
   * November; ТК ЕАЭС ст. 40 п. 2 пп. 2, 3) */
  afterImport?: { rub: number; amount: number; currency: string };
};


/**
 * Whether the freight invoice or the insurance paper counts toward the customs value: only when the price leaves that
 * cost out (freight under the E and F terms; insurance under those and CFR and CPT). The invoice's terms, else the
 * file's; terms not known yet: it counts.
 */
export function valuationUses(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: Doc["type"]): boolean {
  if (type !== "FREIGHT" && type !== "INSCERT" && type !== "INSPOL") return true;
  const rule = incotermOf(docOf(st, s, "INV")?.incoterm).rule || incotermOf(s.incoterm).rule;
  if (!rule) return true;
  return type === "FREIGHT" ? !sellerCarries(rule) : !insuranceInPrice(rule);
}
const round3 = (n: number) => Math.round(n * 1000) / 1000;
/** The file's document of a kind: its checklist's, else the newest one added to the file (an insurance certificate). */
const latest = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: Doc["type"]) =>
  docOf(st, s, type) ?? s.docs.map((id) => st.docs[id]).filter((d): d is Doc => d?.type === type).sort((a, b) => b.at.localeCompare(a.at))[0];

/** The customs value, at the rates of the day the declaration was filed once Sila holds them, else the latest (RF-05). */
export const customsValue = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): CustomsValue => atRatesOf(registeredDay(s), () => customsValueAt(st, s));
function customsValueAt(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): CustomsValue {
  // (of an invoice shipped in partial shipments, the part this file carries: the goods imported are what customs values)
  const inv = shippedInvoice(st, s);
  const rule = incotermOf(inv?.incoterm).rule || incotermOf(s.incoterm).rule;
  const cur = (d: Doc) => d.currency?.trim().toUpperCase() || s.currency;
  let rated = true;
  const unrated = new Set<string>();
  const kwdOf = (amount: number, currency: string) => {
    const k = toRub(amount, currency);
    if (!hasRate(currency) || !Number.isFinite(k)) { rated = false; unrated.add(currency); return 0; }
    return round3(k);
  };
  const amount = inv ? inv.total ?? (inv.lines ?? []).reduce((n, l) => n + (l.value || 0), 0) : 0;
  // invoices in more than one currency (each line keeps its own: docOf), each currency's sum converted at its own rate
  const sums = new Map<string, number>();
  if (inv && inv.total === undefined) for (const l of inv.lines ?? []) { const c = l.currency?.trim().toUpperCase() || cur(inv); sums.set(c, (sums.get(c) ?? 0) + (l.value || 0)); }
  const byCurrency = sums.size > 1 ? [...sums].map(([currency, sum]) => ({ currency, amount: Math.round(sum * 100) / 100 })) : undefined;
  const invoice = !inv ? undefined : byCurrency ? { rub: round3(byCurrency.reduce((n, x) => n + kwdOf(x.amount, x.currency), 0)), amount, currency: cur(inv), doc: inv, byCurrency }
    : { rub: kwdOf(amount, cur(inv)), amount, currency: cur(inv), doc: inv };
  const part = (included: boolean, d: Doc | undefined, figure: number | undefined, owed: boolean): ValuePart => {
    if (included) return { state: "included", rub: 0 };
    if (d && figure !== undefined && figure >= 0) return { state: "in", rub: kwdOf(figure, cur(d)), doc: d, amount: figure, currency: cur(d) };
    return { state: owed ? "owed" : "none", rub: 0, doc: d };
  };
  const fr = latest(st, s, "FREIGHT");
  // the insurance's premium, from whichever of the certificate and the policy states it
  const covers = [latest(st, s, "INSCERT"), latest(st, s, "INSPOL")].filter((d): d is Doc => !!d);
  const ins = covers.find((d) => d.premium !== undefined) ?? covers[0];
  // (one consignment of several on the file: its share of the file's carriage and insurance, filing.ts consignments)
  const k = s.consignment, of = (x: number | undefined, by = 1) => (x === undefined ? x : Math.round(x * by * 100) / 100);
  // (a freight invoice for the whole route that shows apart the carriage within the Union from the place of arrival, as
  // rail from China through Kazakhstan to Moscow: only the carriage to the place of arrival is added, ТК ЕАЭС ст. 40 п. 1
  // пп. 4, п. 2 пп. 2)
  const ft = fr?.total, fa = fr?.afterImport ?? 0, beyond = ft !== undefined && fa > 0 && fa < ft ? fa : undefined;
  const freight = part(sellerCarries(rule), fr, of(ft !== undefined && beyond !== undefined ? Math.round((ft - beyond) * 100) / 100 : ft, k?.carriage), true);
  if (fr && freight.state === "in" && beyond !== undefined) freight.beyond = { amount: of(beyond, k?.carriage) ?? beyond, currency: cur(fr) };
  const insurance = part(insuranceInPrice(rule), ins, of(ins?.premium, k?.insurance), false);
  // a price carrying the goods past their arrival in the Union that shows apart what it includes after it (the carriage
  // within the Union, Russia's duty and taxes): customs values the goods without it (ТК ЕАЭС ст. 40 п. 2 пп. 2, 3)
  const off = inv?.afterImport;
  const afterImport = inv && carriesPastArrival(rule) && off !== undefined && off > 0 && off < amount ? { rub: kwdOf(off, cur(inv)), amount: off, currency: cur(inv) } : undefined;
  return { rule, invoice, freight, insurance, rub: round3((invoice?.rub ?? 0) - (afterImport?.rub ?? 0) + freight.rub + insurance.rub), complete: !!invoice && freight.state !== "owed", rated, unrated: [...unrated],
    ...(termsOf(rule)?.sellerClears ? { dutyInPrice: true as const } : {}), ...(afterImport ? { afterImport } : {}) };
}

/** How much the freight and insurance add to the invoice's value, the file's whole: its customs value over its price. */
export { valuationMethod } from "./declared";
export const valueUplift = (v: CustomsValue) => (v.invoice && v.invoice.rub > 0 ? v.rub / v.invoice.rub : 1);

/**
 * Each item's customs value in roubles (ТК ЕАЭС ст. 40 п. 1 пп. 4–6; Решение Коллегии ЕЭК от 22.05.2018 № 83, п. 1): its
 * price, with its share of the carriage (the freight, with the loading, unloading and transshipment it pays) by its gross
 * weight, and of the insurance and the rest (what a D-term price shows after import, taken off) by its price. `items`:
 * each item's price in roubles and gross weight, in the declaration's order. None while there is carriage to share and an
 * item states no gross weight: Sila never shares it by price instead (the declaration's gap is that weight).
 */
export function itemValues(v: CustomsValue, items: readonly { rub: number; grossKg?: number }[]): number[] | undefined {
  const carriage = v.freight.rub, price = v.invoice?.rub ?? 0, rest = v.rub - carriage - price;
  if (carriage > 0 && items.some((x) => !((x.grossKg ?? 0) > 0))) return undefined;
  const weight = items.reduce((a, x) => a + (x.grossKg ?? 0), 0);
  return items.map((x) => x.rub * (price > 0 ? (price + rest) / price : 1) + (carriage > 0 ? (carriage * (x.grossKg ?? 0)) / weight : 0));
}

/**
 * The documents the customs value rests on beyond the invoice: the freight invoice and the insurance certificate, where
 * the price leaves them out, wherever on the file they are (an insurance the buyer took is added beside the checklist).
 * Customs takes them with the checklist's documents (gov.ts govNeeds), and the filing package carries them (filing.ts).
 */
export const valueRestsOn = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): Doc[] => {
  const v = customsValue(st, s);
  return [v.freight.doc, v.insurance.doc].filter((d): d is Doc => !!d);
};
