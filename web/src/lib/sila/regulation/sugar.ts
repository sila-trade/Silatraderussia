import type { Bi } from "../../i18n";
import { SUGAR_PRICES } from "./sugar-prices";

// Raw sugar and sugar with flavouring or colouring in the ЕТТ ЕАЭС (chapter 17, as the Commission publishes it): the
// code's last digits are the period of the year the goods are imported in and, for cane sugar and flavoured sugar, the
// band the month's average price of raw sugar on the New York exchange falls in. The Commission works that price out
// and sends it to the customs authorities by the 15th of the next month (Решение КТС от 27.11.2009 № 131, п. 2-4, in the
// wording of № 238 and № 859), and customs apply it the month after: November's price picks January's code (ФТС, письмо
// от 25.12.2012 № 05-99/64181). So the code, and with it the duty, is the declaration day's: Sila names it and flags a
// line declared under another; the classification stays the declarant's (QA RF-10).

type Period = { from: number; to: number; digit: string; said: Bi; bands?: number[] };
const said = (en: string, ru: string): Bi => ({ en, ru });
/** cane sugar and flavoured sugar: three periods, each with the upper bounds of its price bands, US dollars a tonne */
const CANE: Period[] = [
  { from: 1, to: 4, digit: "1", said: said("from 1 January to 30 April", "с 1 января по 30 апреля"), bands: [286.6, 324.08, 361.56, 396.83] },
  { from: 5, to: 7, digit: "2", said: said("from 1 May to 31 July", "с 1 мая по 31 июля"), bands: [286.6, 326.28, 365.97, 405.65, 445.33, 485.02] },
  { from: 8, to: 12, digit: "3", said: said("from 1 August to 31 December", "с 1 августа по 31 декабря"), bands: [286.6, 324.08, 361.56, 396.83] },
];
/** beet sugar: two periods, the code's last digit, one rate */
const BEET: Period[] = [
  { from: 1, to: 6, digit: "1", said: said("from 1 January to 30 June", "с 1 января по 30 июня") },
  { from: 7, to: 12, digit: "9", said: said("from 1 July to 31 December", "с 1 июля по 31 декабря") },
];
/** the subheadings whose ninth digit is the period and tenth the price band (1701 13 10, 13 90, 14 10, 14 90, 91 00) */
const BANDED = ["17011310", "17011390", "17011410", "17011490", "17019100"];
/** the subheadings whose tenth digit is the period (1701 12 100, 12 900) */
const BY_HALF = ["170112100", "170112900"];

/** The month whose average price picks the band on a day of import: the one before the last. */
export function sugarPriceMonth(day: string): string {
  const [y, m] = day.split("-").map(Number), k = y * 12 + (m - 1) - 2;
  return `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`;
}

/**
 * The ЕТТ's code for sugar under a price-band or a half-year subheading on a day of import: the subheading of the
 * day's period (`stem`), and the full code where the Commission's price for the month is in (`code`), with that price.
 * Undefined for any other code.
 */
export function sugarCodeOn(hs: string, day: string): { stem: string; code?: string; period: Bi; month?: string; price?: number } | undefined {
  const c = hs.replace(/\D/g, ""), m = Number(day.slice(5, 7));
  if (c.length !== 10 || !m) return undefined;
  const half = BY_HALF.find((s) => c.startsWith(s));
  if (half) { const p = BEET.find((x) => m >= x.from && m <= x.to)!; return { stem: half, code: half + p.digit, period: p.said }; }
  const stem = BANDED.find((s) => c.startsWith(s));
  if (!stem) return undefined;
  const p = CANE.find((x) => m >= x.from && m <= x.to)!, month = sugarPriceMonth(day), price = SUGAR_PRICES[month];
  const band = price === undefined ? undefined : 1 + p.bands!.filter((b) => price > b).length;
  return { stem: stem + p.digit, ...(band ? { code: stem + p.digit + band } : {}), period: p.said, month, ...(price !== undefined ? { price } : {}) };
}
