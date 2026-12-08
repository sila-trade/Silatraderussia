import type { Pool } from "pg";
import type { Q } from "../db/q";
import { FX_CBR, setRates, setRatesByDay, TABLE_STANDS } from "@core/tariff";
import { HOME } from "@core/home";
import { get as httpGet, type Getter } from "../lib/get";

// The Bank of Russia's official exchange rates: its daily table of the rouble against each currency it sets a rate
// for (cbr.ru, XML_daily.asp, no key), in roubles per its nominal (100 yen, 10 rupees, one dollar). Kept by day in
// ref_fx_rates as roubles per unit; the latest day's is what the rules convert with, on the server and, through each
// viewer's state, in the browser.

export const FX_SOURCE = FX_CBR;
export type FxFeed = { base: string; get: Getter };
export const fxFrom = (base: string, get: Getter = httpGet): FxFeed => ({ base: base.replace(/\/$/, ""), get });

/** The bank's table: its day ("Date" on ValCurs, dd.mm.yyyy) and each currency's roubles per unit. */
export function cbrTable(xml: string): { day?: string; rows: { currency: string; rate: number }[] } {
  const d = /<ValCurs\b[^>]*\bDate="(\d{2})\.(\d{2})\.(\d{4})"/.exec(xml);
  const rows = [...xml.matchAll(/<Valute\b[^>]*>([\s\S]*?)<\/Valute>/g)].map((m) => {
    const tag = (t: string) => new RegExp(`<${t}>([^<]*)</${t}>`).exec(m[1])?.[1].trim() ?? "";
    const nominal = Number(tag("Nominal")), value = Number(tag("Value").replace(",", "."));
    return { currency: tag("CharCode"), rate: value / nominal };
  }).filter((x) => /^[A-Z]{3}$/.test(x.currency) && x.currency !== HOME.currency.code && Number.isFinite(x.rate) && x.rate > 0);
  return { day: d ? `${d[3]}-${d[2]}-${d[1]}` : undefined, rows };
}

/** Fetch the bank's latest table and keep it under its own day. The day stored, and how many currencies. */
export async function refreshRates(pool: Pool, feed: FxFeed): Promise<{ day: string; currencies: number }> {
  const r = await feed.get(`${feed.base}/scripts/XML_daily.asp`, { accept: "application/xml", timeoutMs: 30_000, maxBytes: 512 * 1024 });
  if (r.status !== 200) throw new Error(`exchange rates: HTTP ${r.status}`);
  // (the bank writes its table in windows-1251)
  return storeRates(pool, new TextDecoder("windows-1251").decode(r.body));
}

/** Keep one table of the bank's (its XML) under its own day, and put it into the rules this server runs. */
export async function storeRates(pool: Pool, xml: string): Promise<{ day: string; currencies: number }> {
  const { day, rows } = cbrTable(xml);
  if (!day || rows.length < 10) throw new Error(`exchange rates: only ${rows.length} usable rows`);
  const values: unknown[] = [], tuples: string[] = [];
  rows.forEach((x, i) => { values.push(day, x.currency, x.rate, FX_SOURCE); const o = i * 4; tuples.push(`($${o + 1}, $${o + 2}, $${o + 3}, $${o + 4}, now())`); });
  await pool.query(`insert into ref_fx_rates (day, currency, rub, source, fetched_at) values ${tuples.join(", ")}
    on conflict (day, currency) do update set rub = excluded.rub, source = excluded.source, fetched_at = excluded.fetched_at`, values);
  await installRates(pool);
  return { day, currencies: rows.length };
}

/** The latest day's rates, as the viewer's state carries them; none before the first fetch. */
export async function latestRates(q: Q | Pool): Promise<{ date: string; source: string; rub: Record<string, number> } | undefined> {
  const { rows } = await (q as Q).query<{ day: string; currency: string; rub: number; source: string }>(
    "select day, currency, rub, source from ref_fx_rates where day = (select max(day) from ref_fx_rates)");
  if (!rows.length) return undefined;
  return { date: rows[0].day, source: rows[0].source, rub: Object.fromEntries(rows.map((x) => [x.currency, x.rub])) };
}

/** The tables in force on the given days, each under its own day, as the viewer's state carries them (a filed declaration
 * converts at its registration day's, RF-05): the bank publishes a table under the day it takes effect from, so a Sunday, a
 * Monday or a day after the holidays has the last table before it (ТК ЕАЭС ст. 38 п. 8). A day before the first table kept
 * has none. Held by the rules this server runs. */
export async function ratesOn(q: Q | Pool, days: string[]): Promise<Record<string, Record<string, number>>> {
  if (!days.length) return {};
  const { rows } = await (q as Q).query<{ day: string; currency: string; rub: number }>(
    "select day, currency, rub from ref_fx_rates where day in (select (select max(day) from ref_fx_rates where day <= d and day::date >= d::date - $2::int) from unnest($1::text[]) d)", [days, TABLE_STANDS]);
  const out: Record<string, Record<string, number>> = {};
  for (const x of rows) (out[x.day] ??= {})[x.currency] = x.rub;
  setRatesByDay(out);
  return out;
}

/** Put the latest rates into the rules this server runs. */
export async function installRates(pool: Pool) {
  const fx = await latestRates(pool);
  if (fx) setRates(fx.rub, { date: fx.date, source: fx.source });
  return fx;
}
