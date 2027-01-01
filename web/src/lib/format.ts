import { ruN, type Lang } from "./i18n";
import { HOME } from "./sila/home";

// each language's own locale (home.ts): Russian formats numbers and dates as Russian business software does
const loc = (lang: Lang) => HOME.locale[lang];

/**
 * Intl's formatters, each made once for its locale and options and kept. A formatter holds ICU memory outside the JS
 * heap, which the garbage collector doesn't weigh: made afresh on every call (homeDay runs in every rule on dates), they
 * grew a busy process by gigabytes before it collected them, and making one costs fifty times what using it does.
 */
const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();
export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions = {}): Intl.DateTimeFormat {
  const key = `date ${locale} ${JSON.stringify(options)}`;
  let f = formatters.get(key) as Intl.DateTimeFormat | undefined;
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(locale, options)));
  return f;
}
export function numberFormat(locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = `number ${locale} ${JSON.stringify(options)}`;
  let f = formatters.get(key) as Intl.NumberFormat | undefined;
  if (!f) formatters.set(key, (f = new Intl.NumberFormat(locale, options)));
  return f;
}

/**
 * The time zone the viewer reads clock times in (the owner, 3 November): its browser's, or the one it chose in its
 * account; Russia's where none is set (the server: e-mails and PDFs, which carry dates, not clock times). Dates stay
 * Moscow's days wherever the viewer is: deadlines are counted in them (banking days, customs), so a day stored as the
 * start of Moscow's day (`homeStart`) stays that day.
 */
let viewZone: string | null = null;
const knownZone = (z: string) => { try { dateFormat("en-US", { timeZone: z }); return true; } catch { return false; } };
export function setViewZone(z?: string | null) { viewZone = z && knownZone(z) ? z : null; }
export const viewTimeZone = () => viewZone ?? HOME.timeZone;
/** The viewer's zone named where it isn't Russia's: its city ("New York"), as the zone's name gives it. */
export function zoneName(_lang: Lang = "en", z = viewTimeZone()) {
  if (z === HOME.timeZone) return "";
  return (z.split("/").pop() ?? z).replace(/_/g, " ");
}
const named = (x: string, lang: Lang) => { const n = zoneName(lang); return n ? `${x} (${n})` : x; };

/** A date as people read it; a date not known yet (a shipment's, before it is booked) says so. With its time, the time
 * (and the day it falls on) is the viewer's, its zone named where it isn't Russia's. */
export function fmtDate(iso: string | undefined, lang: Lang, withTime = false) {
  if (!iso) return lang === "ru" ? "еще не известно" : "not known yet";
  const d = new Date(iso);
  const out = dateFormat(loc(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: withTime ? viewTimeZone() : HOME.timeZone,
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
  return withTime ? named(out, lang) : out;
}

/** A message's time, as short as it can be: "07:00" today, "30 Sept, 11:23" this year, the full date before that (the
 * viewer's clock and days). */
export function fmtWhen(iso: string, lang: Lang, now = Date.now(), withTime = true) {
  const z = viewTimeZone();
  const day = (t: number | string) => dateFormat("en-CA", { timeZone: z }).format(new Date(t));
  const d = new Date(iso);
  const time = dateFormat(loc(lang), { hour: "2-digit", minute: "2-digit", timeZone: z }).format(d);
  if (day(iso) === day(now)) return time;
  const sameYear = day(iso).slice(0, 4) === day(now).slice(0, 4);
  const date = dateFormat(loc(lang), { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: z }).format(d);
  return withTime ? `${date}, ${time}` : date;
}

/** The time of day on the viewer's clock, "07:00", its zone named where it isn't Russia's. */
export function fmtTime(iso: string, lang: Lang) {
  return named(dateFormat(loc(lang), { hour: "2-digit", minute: "2-digit", timeZone: viewTimeZone() }).format(new Date(iso)), lang);
}

/** The home time zone's offset from UTC at a moment, as an ISO offset ("+03:00"), from HOME.timeZone. */
export function homeOffset(t: string | number = Date.now()) {
  const zone = dateFormat("en-US", { timeZone: HOME.timeZone, timeZoneName: "longOffset" }).formatToParts(new Date(t)).find((p) => p.type === "timeZoneName")?.value ?? "";
  const m = zone.match(/GMT([+-]\d{2}):?(\d{2})?/);
  return m ? `${m[1]}:${m[2] ?? "00"}` : "Z";
}
/** A home day (YYYY-MM-DD) at a home time of day ("09:00"), as an ISO time. */
export const homeAt = (day: string, time = "00:00") => new Date(`${day}T${time}:00${homeOffset(`${day}T12:00:00Z`)}`).toISOString();
/** The home clock at a moment: its hour (0-23) and minute. */
export function homeClock(t: string | number = Date.now()) {
  const parts = dateFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: HOME.timeZone }).formatToParts(new Date(t));
  return { hour: Number(parts.find((p) => p.type === "hour")?.value ?? 0), minute: Number(parts.find((p) => p.type === "minute")?.value ?? 0) };
}
/** The moment a home day starts, as an ISO time (the day of `t`). */
export const dayStart = (t: string | number) => homeAt(homeDay(t));

/** The calendar day in Russia, "2026-10-01", for grouping by day. */
const days = new Map<string, string>();
export const homeDay = (t: string | number) => {
  // (each moment's day worked out once: every rule on dates asks, for every file at every step)
  const k = `${HOME.timeZone}\u0000${typeof t}\u0000${t}`;
  let d = days.get(k);
  if (d === undefined) { if (days.size >= 20000) days.clear(); d = dateFormat("en-CA", { timeZone: HOME.timeZone }).format(new Date(t)); days.set(k, d); }
  return d;
};
/** The calendar day at a moment in a time zone, "2026-10-01": a customs post's own (catalog.ts POSTS `zone`). */
export const zoneDay = (t: string | number, zone: string) => (zone === HOME.timeZone ? homeDay(t) : dateFormat("en-CA", { timeZone: zone }).format(new Date(t)));
/** Whole Moscow days from `from` to `to`: 0 on the same day whatever the hours, 1 the day after. Dates on Sila are
 * Moscow's days, so every rule on dates (due, overdue, valid on arrival, shipped by, expired) counts with this or
 * compares `homeDay`s, never timestamps or UTC days. */
export const homeDays = (to: string | number, from: string | number) => Math.round((Date.parse(homeDay(to)) - Date.parse(homeDay(from))) / 86_400_000);
/** The Moscow day of a date that may not be known yet: "" when it isn't (an empty date field). */
export const homeDayOf = (t?: string) => (t ? homeDay(t) : "");
/** A day picked in a date field (YYYY-MM-DD), as the moment it starts in Russia: dates on Sila are Russia's. */
export const homeStart = (day: string) => homeAt(day);

// a figure that can't be worked out (an amount in a currency without a rate) shows as a dash, never as NaN
/** An exchange rate as the language writes it, as the bank sets it (four decimal places, the unit rate of a nominal more
 * than one a few more): "108.2253", "108,2253". */
export const fmtRate = (r: number, lang: Lang) => numberFormat(loc(lang), { maximumFractionDigits: 6 }).format(r);
/** A rate in per cent as the language writes it: "12.5%", "12,5 %" (a space that never breaks before the sign). */
export const fmtPct = (n: number, lang: Lang) => `${fmtNum(n, lang)}${lang === "en" ? "" : "\u00a0"}%`;
export function fmtNum(n: number, lang: Lang) {
  return Number.isFinite(n) ? numberFormat(loc(lang)).format(n) : "—";
}

/** A currency's smallest unit, as decimals (ISO 4217: 2 for the rouble and the dollar, 0 for the yen); 2 for a code
 * Intl doesn't know. */
export function minorUnits(currency: string) {
  try { return numberFormat("en", { style: "currency", currency: currency.trim().toUpperCase() }).resolvedOptions().maximumFractionDigits ?? 2; } catch { return 2; }
}

/** An amount in a currency as documents write it: whole, or with the currency's own decimals once it has a fraction
 * ("EUR 11,640", "EUR 3,166.40", never "3,166.4"; manual run 11, M145). */
export function fmtAmount(n: number, currency: string, lang: Lang) {
  if (!Number.isFinite(n)) return "—";
  const digits = minorUnits(currency);
  return numberFormat(loc(lang), Number.isInteger(n) ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** A price for one unit as documents write it: whole, or with at least the currency's decimals and as many more as the
 * price carries, to four ("RUB 9.60", "RUB 0.085", never "9.6"; manual run 13, M148). */
export function fmtPrice(n: number, currency: string, lang: Lang) {
  if (!Number.isFinite(n)) return "—";
  const digits = minorUnits(currency);
  return numberFormat(loc(lang), Number.isInteger(n) ? {} : { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 4) }).format(n);
}

/** A unit price with its currency, written as fmtMoney writes an amount (the rouble as its sign in Russian), with the
 * price's own decimals. */
export function fmtPriceMoney(n: number, currency: string, lang: Lang) {
  const c = currency.trim().toUpperCase(), f = fmtPrice(n, c, lang);
  if (!c) return f;
  return lang === "ru" ? `${f}\u00a0${currencyShown(c, lang)}` : `${c} ${f}`;
}

/** How a currency is written beside a figure or in a column's heading: in Russian the rouble as its sign, every other
 * currency by its letter code (the declaration's boxes keep the letter code: currencyCoded). */
export function currencyShown(currency: string, lang: Lang) {
  const c = currency.trim().toUpperCase();
  return lang === "ru" && c === "RUB" ? "₽" : c;
}

/** The amount with its currency, as every screen, notice and e-mail writes money: in Russian the figure first and the
 * currency after it, the rouble as its sign ("3 696 000 ₽", "38 400 CNY"), as Russian documents write sums; in English
 * the code ahead of it ("RUB 3,696,000"). The figure alone where no currency is known. */
export function fmtMoney(n: number, currency: string | undefined, lang: Lang) {
  const c = (currency ?? "").trim().toUpperCase();
  if (!c) return fmtAmount(n, c, lang);
  return lang === "ru" ? `${fmtAmount(n, c, lang)}\u00a0${currencyShown(c, lang)}` : `${c} ${fmtAmount(n, c, lang)}`;
}

/** The home currency to its smallest unit (roubles to the kopeck), as agents and customs quote them. */
/** An amount in roubles; an estimate (`whole`) in whole roubles, as no one quotes an approximate figure to the kopeck. */
export function fmtHome(n: number, lang: Lang, whole = false) {
  const d = whole ? 0 : HOME.currency.decimals;
  return Number.isFinite(n) ? numberFormat(loc(lang), { style: "currency", currency: HOME.currency.code, minimumFractionDigits: d, maximumFractionDigits: d }).format(n) : "—";
}

/** The same, where the heading already names the currency. */
export function fmtHomeNum(n: number, lang: Lang) {
  return Number.isFinite(n) ? numberFormat(loc(lang), { minimumFractionDigits: HOME.currency.decimals, maximumFractionDigits: HOME.currency.decimals }).format(n) : "—";
}

export function short(hash: string) {
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

/** "in 3 days", "2 days ago", "today": calendar days in Russia, at `now` (a date due this morning is "today" all day) */
export function relDays(iso: string | undefined, lang: Lang, now: number) {
  if (!iso) return lang === "ru" ? "еще не известно" : "not known yet";
  return dayWord(homeDays(iso, now), lang);
}
/** A count of calendar days from today as said: 0 "today", 1 "tomorrow", -2 "2 days ago". */
export function dayWord(d: number, lang: Lang) {
  if (lang === "ru") {
    const n = Math.abs(d), unit = `${n} ${ruN(n, ["день", "дня", "дней"])}`;
    return d === 0 ? "сегодня" : d === 1 ? "завтра" : d === -1 ? "вчера" : d > 0 ? `через ${unit}` : `${unit} назад`;
  }
  
  return d === 0 ? "today" : d === 1 ? "tomorrow" : d === -1 ? "yesterday" : d > 0 ? `in ${d} days` : `${-d} days ago`;
}

/** lines run on as sentences, each ended once: a line that ends a sentence of its own (a reason someone typed, "…week.")
 * takes no second stop */
export function sentences(lines: string[]): string {
  return lines.map((x) => x.trim()).filter(Boolean).map((x) => (/[.!?。]$/.test(x) ? x : `${x}.`)).join(" ");
}
