import type { Bi } from "../../i18n";
import { fmtPct } from "../../format";
import { msg, renderBi } from "../msg";
import { UNFRIENDLY_COUNTRIES } from "./lists";
import { NATIONAL_RATES, type NationalRate } from "./national-rates";

// Russia's own import duty rates, other than the ЕТТ's, on certain goods originating in the states and territories of
// Распоряжение № 430-р (Постановление Правительства РФ от 07.12.2022 № 2240, as amended: national-rates.ts, generated
// from its wording in force by scripts/tariff/ru/national.py). Its points 1.1 and 1.2 set how they meet a line: goods on
// its list whose origin is unknown or unconfirmed (ТК ЕАЭС ст. 314 п. 5) pay its rates; their origin is confirmed by a
// certificate of origin under the non-preferential rules (Решение Совета ЕЭК от 13.07.2018 № 49), or, for goods under a
// free trade agreement or the Union's preferences, by that agreement's or Decision No. 60's certificate and a
// declaration of origin; for the parallel-import list and the decree's annex, a certificate under the Chamber of
// Commerce and Industry's procedure will also do.

export type { NationalRate };

/** A row covers a line's code: under one of its codes, and not under those it leaves out. */
const coversCode = (r: NationalRate, hs: string) => r.hs.some((c) => hs.startsWith(c)) && !r.except?.some((c) => hs.startsWith(c));
const inForce = (r: NationalRate, day: string) => (!r.from || day >= r.from) && day <= r.until;
/** The row's rate is for goods of this country: one it names, or a state of the list it doesn't except. */
export const rateFor = (r: NationalRate, country: string) => (r.only ? r.only.includes(country) : UNFRIENDLY_COUNTRIES.includes(country) && !r.notFrom?.includes(country));

/**
 * Russia's own rate on a line on the day, where the decree's list holds its code: the row for the goods' origin
 * (`covered`); for goods of another origin, or none known yet, the row whose rate applies until a certificate of
 * origin confirms the origin (п. 1.1, 1.2): the one for every state of the list, else the first.
 */
export function nationalRate(hs: string | undefined, origin: string | undefined, day: string): { row: NationalRate; covered: boolean } | undefined {
  if (!hs) return undefined;
  const rows = NATIONAL_RATES.filter((r) => coversCode(r, hs) && inForce(r, day));
  if (!rows.length) return undefined;
  const own = origin ? rows.find((r) => rateFor(r, origin)) : undefined;
  return own ? { row: own, covered: true } : { row: rows.find((r) => r.unfriendly) ?? rows[0], covered: false };
}

/** A row's rate as the decree writes it: its percent, its specific duty, or both. */
const rateWords = (r: NationalRate): Bi => {
  const at = (lang: "en" | "ru") => (r.rate === null ? r.note : r.note ? `${fmtPct(r.rate, lang)}, ${r.note}` : fmtPct(r.rate, lang));
  return { en: at("en"), ru: at("ru") };
};
/** What the decree's footnotes leave out of a row, or add to it. */
const FOOT = { 3: "national.foot.3", 4: "national.foot.4", 5: "national.foot.5" } as const;

/** Russia's own rate on a line, as the goods card and the declaration sheet say it (`nationalRate`). */
export function nationalSaid(n: { row: NationalRate; covered: boolean }): Bi {
  const r = n.row, foot = (r.foot ?? []).filter((f): f is keyof typeof FOOT => f in FOOT).map((f) => ({ msg: msg(FOOT[f]) }));
  const main = n.covered ? msg("national.covered", { rate: { text: rateWords(r) }, until: { date: r.until } }) : msg("national.other", { rate: { text: rateWords(r) }, coo: { docType: "COO" } });
  return renderBi(msg("notice.applyRules.lines", { lines: { list: [{ msg: main }, ...foot], join: "stop" } }));
}
