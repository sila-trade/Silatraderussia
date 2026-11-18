import type { Pool } from "pg";
import type { Q } from "../db/q";
import { FX_CBK, setRates } from "@core/tariff";
import { HOME } from "@core/home";
import { get as httpGet, type Getter } from "../lib/get";

// The Central Bank of Kuwait's exchange rates: its daily table (134 currencies against the dinar), read from
// Frankfurter's mirror of it (frankfurter.dev, provider CBKKW, no key). Kept by day in ref_fx_rates; the latest day's is
// what the rules convert with, on the server and, through each viewer's state, in the browser.

export const FX_SOURCE = FX_CBK;
export type FxFeed = { base: string; get: Getter };
export const fxFrom = (base: string, get: Getter = httpGet): FxFeed => ({ base: base.replace(/\/$/, ""), get });

type Row = { date: string; base: string; quote: string; rate: number };

/** Fetch the bank's latest table and keep it under its own day. The day stored, and how many currencies. */
export async function refreshRates(pool: Pool, feed: FxFeed): Promise<{ day: string; currencies: number }> {
  const r = await feed.get(`${feed.base}/v2/rates?base=${HOME.currency.code}&providers=cbkkw`, { accept: "application/json", timeoutMs: 30_000, maxBytes: 2 * 1024 * 1024 });
  if (r.status !== 200) throw new Error(`exchange rates: HTTP ${r.status}`);
  const rows = (JSON.parse(r.body.toString("utf8")) as Row[]).filter((x) => x.base === HOME.currency.code && /^[A-Z]{3}$/.test(x.quote) && x.quote !== HOME.currency.code && Number.isFinite(x.rate) && x.rate > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.date));
  if (rows.length < 10) throw new Error(`exchange rates: only ${rows.length} usable rows`);
  const day = rows.map((x) => x.date).sort().pop()!;
  const today = rows.filter((x) => x.date === day);
  const values: unknown[] = [], tuples: string[] = [];
  today.forEach((x, i) => { values.push(day, x.quote, 1 / x.rate, FX_SOURCE); const o = i * 4; tuples.push(`($${o + 1}, $${o + 2}, $${o + 3}, $${o + 4}, now())`); });
  await pool.query(`insert into ref_fx_rates (day, currency, kwd, source, fetched_at) values ${tuples.join(", ")}
    on conflict (day, currency) do update set kwd = excluded.kwd, source = excluded.source, fetched_at = excluded.fetched_at`, values);
  await installRates(pool);
  return { day, currencies: today.length };
}

/** The latest day's rates, as the viewer's state carries them; none before the first fetch. */
export async function latestRates(q: Q | Pool): Promise<{ date: string; source: string; kwd: Record<string, number> } | undefined> {
  const { rows } = await (q as Q).query<{ day: string; currency: string; kwd: number; source: string }>(
    "select day, currency, kwd, source from ref_fx_rates where day = (select max(day) from ref_fx_rates)");
  if (!rows.length) return undefined;
  return { date: rows[0].day, source: rows[0].source, kwd: Object.fromEntries(rows.map((x) => [x.currency, x.kwd])) };
}

/** Put the latest rates into the rules this server runs. */
export async function installRates(pool: Pool) {
  const fx = await latestRates(pool);
  if (fx) setRates(fx.kwd, { date: fx.date, source: fx.source });
  return fx;
}
