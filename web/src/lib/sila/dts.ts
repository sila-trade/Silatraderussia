// The declaration of customs value by the first method, ДТС-1 (Решение Коллегии ЕЭК от 16.10.2018 № 160, Порядок
// заполнения ДТС, пп. 21–37): each item's price and what is added to it and taken off it, in roubles, to its customs
// value in roubles and in US dollars. Read from the one valuation (value.ts customsValue) and the declaration's items
// (filing.ts declItems): never valued twice (DT-09).
import { docOf, goodsLines } from "./engine";
import { declItems } from "./filing";
import { atRatesOf, hasRate, toRub } from "./tariff";
import { registeredDay } from "./declared";
import { customsValue, itemValues, valuationMethod } from "./value";
import type { Shipment, State } from "./types";

/** One item's boxes of ДТС-1, in roubles: none of them guessed; what Sila doesn't know is the declarant's to fill. */
export type Dts1Item = {
  /** «Товар №» and «Код ТН ВЭД ЕАЭС»: the declaration's item (графа 32) and its code */
  no: number; hs: string;
  /** графа 11 «а»: the price in the invoice's currency (none where the item's lines are in more than one) and in roubles */
  price: { amount?: number; currency?: string; rub: number };
  /** графа 12: the price with the indirect payments (11 «б», which Sila doesn't know: none) */
  box12: number;
  /** графа 17: its share of the carriage to the place of arrival, by gross weight (Решение Коллегии ЕЭК № 83, п. 1) */
  box17: number;
  /** графа 19: its share of the insurance, by price */
  box19: number;
  /** графа 20: the additions, 13 to 19 */
  box20: number;
  /** графа 24: what is taken off, the duties and the delivery after import a delivered price shows apart (21 to 23) */
  box24: number;
  /** графа 25 «а» and «б»: the customs value in roubles, and in US dollars where Sila has the rate */
  box25: { rub: number; usd?: number };
};

const kop = (x: number) => Math.round(x * 100) / 100;

/**
 * ДТС-1 by item, for a file valued by the first method with a rate for every currency: none otherwise (the others are
 * declared on ДТС-2, which Sila doesn't make), nor while there is carriage to share and an item states no gross weight
 * (value.ts itemValues). Boxes 1 to 10 (the parties, terms, invoice and the questions of related parties, restrictions
 * and royalties) are the declarant's: Sila never answers its questions «Нет» for it.
 */
export const dts1 = (st: State, s: Shipment) => atRatesOf(registeredDay(s), () => dts1At(st, s));
/**
 * The customs value as the declaration states it (графы 12, 45): the sum of its items' boxes 25 «а», each in kopecks (the
 * valuation itself keeps a thousandth of a rouble); the valuation's, in kopecks, where ДТС-1 isn't made. The customs fee's
 * range and the sheet's customs value are read from it.
 */
export const valueInDt = (st: State, s: Shipment) => Math.round((dts1(st, s)?.reduce((a, x) => a + x.box25.rub, 0) ?? customsValue(st, s).rub) * 100) / 100;
function dts1At(st: State, s: Shipment): Dts1Item[] | undefined {
  const v = customsValue(st, s), inv = docOf(st, s, "INV");
  if (valuationMethod(s) !== 1 || !v.invoice || !v.rated || !inv?.lines?.length) return undefined;
  const lines = goodsLines(st, s), cur = inv.currency?.trim().toUpperCase() || s.currency;
  const items = declItems(st, s, lines);
  const rubOf = (i: number) => toRub(lines[i].value, lines[i].currency ?? cur);
  const rubs = items.map((it) => it.lines.reduce((a, i) => a + rubOf(i), 0));
  // (each item's customs value is the one valuation's, shared out as the declaration shares it: value.ts itemValues)
  const values = itemValues(v, items.map((it, k) => ({ rub: rubs[k], grossKg: it.grossKg })));
  if (!values) return undefined;
  const price = v.invoice.rub, carriage = v.freight.rub, weight = items.reduce((a, x) => a + (x.grossKg ?? 0), 0);
  const usd = hasRate("USD") ? toRub(1, "USD") : undefined;
  return items.map((it, k) => {
    const rub = rubs[k], share = price > 0 ? rub / price : 0, value = values[k];
    const currencies = [...new Set(it.lines.map((i) => lines[i].currency ?? cur))];
    const box17 = carriage > 0 ? (carriage * (it.grossKg ?? 0)) / weight : 0, box19 = v.insurance.rub * share, box24 = (v.afterImport?.rub ?? 0) * share;
    return {
      no: k + 1, hs: it.hs,
      price: { ...(currencies.length === 1 ? { amount: it.value, currency: currencies[0] } : {}), rub: kop(rub) },
      box12: kop(rub), box17: kop(box17), box19: kop(box19), box20: kop(box17 + box19), box24: kop(box24),
      box25: { rub: kop(value), ...(usd ? { usd: kop(value / usd) } : {}) },
    };
  });
}
