import { carriesPastArrival, carriesToArrival, incotermOf, insuredToArrival, termsOf, transportDocType } from "./catalog";
import { docOf, docsOf, partDocs, shippedInvoice } from "./engine";
import { placeInUnion } from "./places";
import { atRatesOf, hasRate, toRub } from "./tariff";
import { registeredDay } from "./declared";
import type { Doc, Shipment, State } from "./types";

// The value customs charges duty on: the price on the supplier's invoice, plus what the price leaves out of the cost of
// bringing the goods to their place of arrival in the Union's customs territory, the freight and the insurance. Each
// addition is an actual figure on a document, never a percentage (ТК ЕАЭС ст. 38–40: the freight, and the loading,
// handling and insurance, to the airport, port or other place of arrival in the Union). Which of them the price already
// includes follows the invoice's Incoterm and the place it names: C terms the freight, CIF and CIP the insurance too, D
// terms both, to that place: where it lies outside the Union, the carriage from it to the Union is the buyer's, and added
// (carriesToArrival). A buyer that didn't insure the goods has no insurance to add.

/** One part of the value: in the price already, in from its document, owed (the freight under E and F terms), or none. */
export type ValuePart = { state: "included" | "in" | "owed" | "none"; rub: number; doc?: Doc; amount?: number; currency?: string;
  /** every document the figure is made of (a freight invoice for each carrier), each with its own amount and currency */
  docs?: Doc[]; items?: { doc: Doc; amount: number; currency: string }[];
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
 * What each invoice's terms leave to the buyer (E and F rules; the C and D rules where their place is outside the Union):
 * its rule, whether its price carries the freight and the insurance to the place of arrival, and its gross weight. The
 * invoice's own terms, else the file's: one entry for the file's alone until an invoice is in.
 */
function termsOfInvoices(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment) {
  const one = (text: string | undefined, kg?: number) => {
    const t = incotermOf(text), inUnion = placeInUnion(t.place, text?.trim() === s.incoterm?.trim() ? s.termsCode : undefined);
    return { rule: t.rule, freight: carriesToArrival(t.rule, inUnion), insurance: insuredToArrival(t.rule, inUnion), kg };
  };
  const invs = partDocs(st, s, "INV");
  return invs.length ? invs.map((d) => one(d.incoterm?.trim() || s.incoterm, d.grossKg ?? (d.lines?.some((l) => l.grossKg > 0) ? d.lines.reduce((n, l) => n + (l.grossKg || 0), 0) : undefined))) : [one(s.incoterm)];
}
/**
 * The share of what the buyer pays for the carriage that belongs to the goods whose price leaves it out: none where every
 * invoice's price carries it to the place of arrival (undefined); all where none does; else the gross weight of the
 * invoices that leave it out over the whole (a groupage truck of suppliers on different terms: ТК ЕАЭС ст. 39 п. 1, one
 * sale each). shortcut: an invoice without its gross weight makes it all, never a share by price; upgrade with the weights.
 */
function leftOutShare(terms: ReturnType<typeof termsOfInvoices>, what: "freight" | "insurance"): number | undefined {
  const out = terms.filter((t) => !t[what]);
  if (!out.length) return undefined;
  if (out.length === terms.length || terms.some((t) => !(t.kg! > 0))) return 1;
  return out.reduce((n, t) => n + t.kg!, 0) / terms.reduce((n, t) => n + t.kg!, 0);
}

/**
 * Whether the freight invoice or the insurance paper counts toward the customs value: only when the price of some invoice
 * leaves that cost out (freight under the E and F terms and under C and D terms naming a place outside the Union;
 * insurance under those and CFR and CPT). The invoices' terms, else the file's; terms not known yet: it counts.
 */
export function valuationUses(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: Doc["type"]): boolean {
  if (type !== "FREIGHT" && type !== "INSCERT" && type !== "INSPOL") return true;
  const terms = termsOfInvoices(st, s);
  if (!terms.some((t) => t.rule)) return true;
  return leftOutShare(terms, type === "FREIGHT" ? "freight" : "insurance") !== undefined;
}
const round3 = (n: number) => Math.round(n * 1000) / 1000;
/** The file's document of a kind: its checklist's, else the newest one added to the file (the insurance certificate). */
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
  // what each part is made of: the documents' figures (each in its own currency), `figure` of each; owed where one lacks
  // its figure (the freight without an invoice; the insurance document with no premium: the buyer insured, so it is due)
  const part = (included: boolean, ds: Doc[], figure: (d: Doc) => number | undefined, owed: boolean): ValuePart => {
    if (included) return { state: "included", rub: 0 };
    const xs = ds.map(figure);
    if (ds.length && xs.every((x) => x !== undefined && x >= 0)) {
      const items = ds.map((doc, i) => ({ doc, amount: xs[i]!, currency: cur(doc) }));
      return { state: "in", rub: round3(items.reduce((n, x) => n + kwdOf(x.amount, x.currency), 0)), doc: ds[0], docs: ds, amount: items[0].amount, currency: items[0].currency, items };
    }
    return { state: owed ? "owed" : "none", rub: 0, doc: ds[0], docs: ds };
  };
  // (every freight invoice the file holds, a carrier's each: the pre-carriage and the sea freight; an invoice for the whole
  // truck, with other buyers' goods, is shared out below, and the buyer's own invoice for its part replaces the share)
  const frs = docsOf(st, s, "FREIGHT"), own = frs.filter((d) => !d.truckKg), frAll = own.length ? own : frs;
  // the insurance's premium, from whichever of the certificate and the policy states it
  const covers = [latest(st, s, "INSCERT"), latest(st, s, "INSPOL")].filter((d): d is Doc => !!d);
  const ins = covers.find((d) => d.premium !== undefined) ?? covers[0];
  // (one consignment of several on the file: its share of the file's carriage and insurance, filing.ts consignments)
  const k = s.consignment, of = (x: number | undefined, by = 1) => (x === undefined ? x : Math.round(x * by * 100) / 100);
  // the invoices whose price leaves the freight and the insurance out, and the share of the goods they are (A7-04, В-44)
  const terms = termsOfInvoices(st, s), leftOut = { freight: leftOutShare(terms, "freight"), insurance: leftOutShare(terms, "insurance") };
  // (the goods' gross weight, from the transport document, else the invoice's: the share of a truck's freight one buyer
  // pays, ТК ЕАЭС ст. 40 п. 3, ст. 38 п. 10; В-17)
  const fileKg = docOf(st, s, transportDocType(s))?.grossKg ?? inv?.grossKg;
  // (a freight invoice for the whole route that shows apart the carriage within the Union from the place of arrival, as
  // rail from China through Kazakhstan to Moscow: only the carriage to the place of arrival is added, ТК ЕАЭС ст. 40 п. 1
  // пп. 4, п. 2 пп. 2)
  const frFigure = (d: Doc) => {
    const ft = d.total, fa = d.afterImport ?? 0, to = ft !== undefined && fa > 0 && fa < ft ? Math.round((ft - fa) * 100) / 100 : ft;
    const truck = d.truckKg ? (fileKg && fileKg > 0 ? Math.min(1, fileKg / d.truckKg) : NaN) : 1;
    return Number.isNaN(truck) ? undefined : of(to, (k?.carriage ?? 1) * truck * (leftOut.freight ?? 1));
  };
  const freight = part(leftOut.freight === undefined, frAll, frFigure, true);
  const beyondOf = (d: Doc) => { const fa = d.afterImport ?? 0; return d.total !== undefined && fa > 0 && fa < d.total ? fa : undefined; };
  const cut = frAll.find((d) => beyondOf(d) !== undefined);
  if (cut && freight.state === "in") freight.beyond = { amount: of(beyondOf(cut), k?.carriage) ?? beyondOf(cut)!, currency: cur(cut) };
  const insurance = part(leftOut.insurance === undefined, ins ? [ins] : [], (d) => of(d.premium, (k?.insurance ?? 1) * (leftOut.insurance ?? 1)), !!ins);
  // a price carrying the goods past their arrival in the Union that shows apart what it includes after it (the carriage
  // within the Union, Russia's duty and taxes): customs values the goods without it (ТК ЕАЭС ст. 40 п. 2 пп. 2, 3)
  const off = inv?.afterImport;
  const afterImport = inv && carriesPastArrival(rule) && off !== undefined && off > 0 && off < amount ? { rub: kwdOf(off, cur(inv)), amount: off, currency: cur(inv) } : undefined;
  return { rule, invoice, freight, insurance, rub: round3((invoice?.rub ?? 0) - (afterImport?.rub ?? 0) + freight.rub + insurance.rub), complete: !!invoice && freight.state !== "owed" && insurance.state !== "owed", rated, unrated: [...unrated],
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
  return [...(v.freight.docs ?? []), ...(v.insurance.docs ?? [])];
};
