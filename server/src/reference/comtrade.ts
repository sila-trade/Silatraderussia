import type { Pool } from "pg";
import type { Benchmark, BenchmarkStates } from "@core/valuation";
import type { Q } from "../db/q";
import { get as httpGet, type Getter } from "../lib/get";

// Valuation benchmarks (research/22 §valuation): what goods shipped to Russia were worth per kilo, and per item or square
// metre where they are counted, for each product (HS 6) from each country and from all countries together, from UN
// Comtrade's public data. Russia has published no import statistics there since 2022, so the figures are the mirror:
// what each country of origin reported exporting to Russia (partner Russia, exports, FOB), every exporter's summed for
// all countries. Fetched for the products and origins as files bring them, kept, and looked at again each month. A
// benchmark only
// points at a value worth a look; the customs value stays the transaction value (WTO Valuation Agreement).

export const COMTRADE = "https://comtradeapi.un.org";
/** Comtrade's code for the Russian Federation, the partner the exporters report. */
const RUSSIA = 643;
/** Comtrade's quantity units Sila compares with: items and square metres (the kilo is always compared). */
const UNIT: Record<number, "item" | "m2"> = { 5: "item", 2: "m2" };
// (Comtrade publishes each country's figures a year at a time and revises them: looking again each month picks up a new year
// or a revision within weeks; a failed try is made again at the next run, then less often, at most a day apart)
const STALE_DAYS = 30, PER_RUN = 8, RETRY_MINUTES = 10, RETRY_MAX_HOURS = 24;
/** How long after its last failed try a key is tried again: the next run, then four times longer each time, to a day. */
export const retryAfter = (failures: number) => Math.min(RETRY_MINUTES * 60_000 * 4 ** Math.max(0, failures - 1), RETRY_MAX_HOURS * 3_600_000);
/** The origin of a benchmark over every country's exports of a product to Russia, where its own has none. */
export const WORLD = "WLD";

export type BenchmarkCtx = { get: Getter; base: string; pause: number };
export const benchmarksFrom = (base = COMTRADE, get: Getter = httpGet, pause = 2500): BenchmarkCtx => ({ get, base, pause });
class RateLimited extends Error {}
/** Comtrade answered with no figures for a year a kept price was built from: a failed answer, not a product with none. */
class Withdrawn extends Error {}
type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };

let partners: Promise<Map<string, number>> | null = null;
/** Comtrade's partner codes by ISO 3166 alpha-2, from its reference file (the current code where a country had two). */
async function partnerCodes(ctx: BenchmarkCtx) {
  partners ??= (async () => {
    const r = await ctx.get(`${ctx.base}/files/v1/app/reference/partnerAreas.json`, { maxBytes: 2 * 1024 * 1024, timeoutMs: 30_000, accept: "application/json" });
    if (r.status !== 200) throw new Error(`Comtrade's partner list answered ${r.status}`);
    const m = new Map<string, number>();
    for (const x of JSON.parse(r.body.toString("utf8")).results as { PartnerCode: number; PartnerCodeIsoAlpha2?: string; entryExpiredDate?: string; isGroup?: boolean }[])
      if (x.PartnerCodeIsoAlpha2 && !x.isGroup && !x.entryExpiredDate) m.set(x.PartnerCodeIsoAlpha2, x.PartnerCode);
    return m;
  })().catch((e) => { partners = null; throw e; });
  return partners;
}

type Row = { period: string; qtyUnitCode: number; qty: number; netWgt: number; cifvalue: number | null; fobvalue?: number | null; primaryValue: number; isNetWgtEstimated: boolean; isQtyEstimated: boolean; customsCode: string; motCode: number; partner2Code: number };

/**
 * One product from one country: each of the last three years Comtrade has, the FOB value per kilo and per item or
 * square metre of its exports to Russia where it reported the quantity itself (estimated weights and counts are left
 * out), every exporting country's summed for the world; the lower of
 * the two most recent years for each measure. Any answer but Comtrade's figures (an error, a refusal) fails the fetch:
 * a year is skipped only when Comtrade answers that it has nothing for it.
 */
export async function fetchBenchmark(ctx: BenchmarkCtx, hs6: string, origin: string, thisYear = new Date().getUTCFullYear()): Promise<Benchmark | null> {
  // `WLD`: from every country (each country reporting its exports to Russia)
  const reporter = origin === WORLD ? undefined : (await partnerCodes(ctx)).get(origin);
  if (origin !== WORLD && reporter === undefined) return null;
  const years: { year: number; usdKg?: number; usdUnit?: number; unit?: "item" | "m2" }[] = [];
  const value = (x: Row) => x.fobvalue ?? x.primaryValue ?? 0;
  const sum = (xs: Row[], f: (x: Row) => number) => xs.reduce((n, x) => n + f(x), 0);
  for (let y = thisYear - 1; y >= thisYear - 3 && years.length < 2; y--) {
    const who = reporter === undefined ? "" : `reporterCode=${reporter}&`;
    const r = await ctx.get(`${ctx.base}/public/v1/preview/C/A/HS?${who}period=${y}&partnerCode=${RUSSIA}&cmdCode=${hs6}&flowCode=X`, { maxBytes: 1024 * 1024, timeoutMs: 30_000, accept: "application/json" });
    if (ctx.pause) await new Promise((res) => setTimeout(res, ctx.pause));
    if (r.status === 429) throw new RateLimited("Comtrade's rate limit");
    if (r.status !== 200) throw new Error(`UN Comtrade answered ${r.status} for ${y}`);
    const body = JSON.parse(r.body.toString("utf8")) as { data?: Row[]; error?: string };
    if (body.error) throw new Error(`UN Comtrade: ${String(body.error).slice(0, 200)}`);
    const rows = (body.data ?? []).filter((x) => x.partner2Code === 0 && x.customsCode === "C00" && x.motCode === 0);
    if (!rows.length || !sum(rows, value)) continue;
    // (each reporter's weight and count only where it gave them itself)
    const weighed = rows.filter((x) => !x.isNetWgtEstimated && x.netWgt > 0);
    const kg = weighed.length ? sum(weighed, value) / sum(weighed, (x) => x.netWgt) : undefined;
    const unit = UNIT[rows[0].qtyUnitCode];
    const counted = unit ? rows.filter((x) => UNIT[x.qtyUnitCode] === unit && !x.isQtyEstimated && x.qty > 0) : [];
    const per = counted.length ? sum(counted, value) / sum(counted, (x) => x.qty) : undefined;
    if (kg || per) years.push({ year: y, ...(kg ? { usdKg: kg } : {}), ...(per && unit ? { usdUnit: per, unit } : {}) });
  }
  const kgs = years.filter((y) => y.usdKg).map((y) => y.usdKg!);
  if (!kgs.length) return null;
  const units = years.filter((y) => y.usdUnit);
  const unit = units[0]?.unit;
  const round = (n: number) => Math.round(n * 100) / 100;
  const span = years.map((y) => y.year).sort();
  return {
    usdKg: round(Math.min(...kgs)),
    ...(unit ? { usdUnit: round(Math.min(...units.filter((u) => u.unit === unit).map((u) => u.usdUnit!))), unit } : {}),
    // the years used: a span where they follow on, else each ("2023, 2025": no weights reported for 2024)
    years: span.length > 1 && span[span.length - 1] - span[0] === span.length - 1 ? `${span[0]}–${span[span.length - 1]}` : span.join(", "),
  };
}

/** The products and origins on goods lines anywhere in Sila (invoices and files), as `hs6-CC`, and each product from
 * every country (`hs6-WLD`). */
async function pairsInUse(q: Q | Pool): Promise<string[]> {
  const r = await (q as Q).query<{ k: string }>(`
    select distinct substr(regexp_replace(l->>'hs', '\\D', '', 'g'), 1, 6) || '-' || upper(l->>'origin') as k from (
      select jsonb_array_elements(data->'lines') as l from docs where jsonb_typeof(data->'lines') = 'array'
      union all select jsonb_array_elements(data->'lines') as l from shipments where jsonb_typeof(data->'lines') = 'array'
    ) x where length(regexp_replace(l->>'hs', '\\D', '', 'g')) >= 6 and l->>'origin' ~ '^[A-Za-z]{2}$' and upper(l->>'origin') <> 'RU'`);
  const pairs = r.rows.map((x) => x.k);
  return [...pairs, ...new Set(pairs.map((k) => `${k.split("-")[0]}-${WORLD}`))];
}

/** The products and origins on files Comtrade hasn't been asked about yet. */
export async function benchmarksWaiting(pool: Pool): Promise<string[]> {
  const want = await pairsInUse(pool);
  if (!want.length) return [];
  const have = new Set((await pool.query<{ key: string }>("select key from ref_benchmarks where key = any($1)", [want])).rows.map((r) => r.key));
  return want.filter((k) => !have.has(k));
}

/**
 * Fetch the benchmarks that are due: products and origins on files never fetched first, then those whose last try
 * failed (tried again at the next run, then less often, to a day apart), then any Comtrade answered over a month ago,
 * oldest first. A few per run, so Comtrade's public rate limit is respected. A failed try keeps the last price; so does
 * an answer with no figures for a year that price was built from (Comtrade revises a year's figures, it doesn't remove
 * them): only a product Comtrade has never priced, or whose years have passed out of the three it is read for, has none.
 */
export async function refreshBenchmarks(pool: Pool, ctx: BenchmarkCtx, log: Log, now = Date.now()): Promise<{ fetched: number; none: number; failed: number }> {
  const want = await pairsInUse(pool);
  if (!want.length) return { fetched: 0, none: 0, failed: 0 };
  const have = new Map((await pool.query<{ key: string; fetched_at: string | null; checked_at: string; error: string | null; failures: number; usd_kg: number | null; years: string | null }>(
    "select key, fetched_at, checked_at, error, failures, usd_kg, years from ref_benchmarks where key = any($1)", [want])).rows.map((r) => [r.key, r]));
  const thisYear = new Date(now).getUTCFullYear();
  const due = want.map((k) => {
    const h = have.get(k);
    if (!h) return { k, rank: 0, at: 0 };
    if (h.error) return now - Date.parse(h.checked_at) >= retryAfter(h.failures) ? { k, rank: 1, at: Date.parse(h.checked_at) } : undefined;
    return h.fetched_at && now - Date.parse(h.fetched_at) > STALE_DAYS * 86_400_000 ? { k, rank: 2, at: Date.parse(h.fetched_at) } : undefined;
  }).filter((x): x is { k: string; rank: number; at: number } => !!x).sort((a, b) => a.rank - b.rank || a.at - b.at).slice(0, PER_RUN).map((x) => x.k);
  let fetched = 0, none = 0, failed = 0;
  for (const key of due) {
    const [hs6, origin] = key.split("-");
    try {
      const b = await fetchBenchmark(ctx, hs6, origin, thisYear);
      // nothing now for a year the kept price came from: not a product with none
      const kept = have.get(key);
      if (!b && kept?.usd_kg != null && (kept.years?.match(/\d{4}/g) ?? []).some((y) => Number(y) >= thisYear - 3)) throw new Withdrawn(`UN Comtrade answered with no figures for ${kept.years}`);
      await pool.query(`insert into ref_benchmarks (key, hs6, origin, usd_kg, usd_unit, unit, years, fetched_at, checked_at, error, failures, failed_since) values ($1, $2, $3, $4, $5, $6, $7, now(), now(), null, 0, null)
        on conflict (key) do update set usd_kg = $4, usd_unit = $5, unit = $6, years = $7, fetched_at = now(), checked_at = now(), error = null, failures = 0, failed_since = null`, [key, hs6, origin, b?.usdKg ?? null, b?.usdUnit ?? null, b?.unit ?? null, b?.years ?? null]);
      if (b) fetched++; else none++;
    } catch (e) {
      failed++;
      // over the public rate limit: stop here, and the rest (this one too) are fetched on the next run
      if (e instanceof RateLimited) { log.warn({ key }, "Comtrade's rate limit: the rest wait for the next run"); break; }
      // the last price stays, and the key is tried again
      await pool.query(`insert into ref_benchmarks (key, hs6, origin, checked_at, error, failures, failed_since) values ($1, $2, $3, now(), $4, 1, now())
        on conflict (key) do update set checked_at = now(), error = $4, failures = ref_benchmarks.failures + 1, failed_since = coalesce(ref_benchmarks.failed_since, now())`, [key, hs6, origin, (e as Error).message.slice(0, 300)]);
      log.warn({ key, err: (e as Error).message }, "benchmark not fetched");
    }
  }
  if (fetched || none || failed) log.info({ fetched, none, failed }, "valuation benchmarks");
  return { fetched, none, failed };
}

/** The benchmarks for these goods lines' products and origins (for the State the screens read). */
export async function benchmarksFor(q: Q | Pool, keys: string[]): Promise<Record<string, Benchmark>> {
  if (!keys.length) return {};
  const r = await (q as Q).query<{ key: string; usd_kg: number; usd_unit: number | null; unit: "item" | "m2" | null; years: string }>(
    "select key, usd_kg, usd_unit, unit, years from ref_benchmarks where key = any($1) and usd_kg is not null", [keys]);
  return Object.fromEntries(r.rows.map((x) => [x.key, { usdKg: x.usd_kg, ...(x.usd_unit && x.unit ? { usdUnit: x.usd_unit, unit: x.unit } : {}), years: x.years }]));
}

/**
 * Why there is no benchmark for these keys, where Comtrade was asked: it answered it has none, or the try failed (with
 * the day of the last try). A key in neither this nor the benchmarks isn't fetched yet.
 */
export async function benchmarkStatesFor(q: Q | Pool, keys: string[]): Promise<BenchmarkStates> {
  if (!keys.length) return {};
  const r = await (q as Q).query<{ key: string; error: string | null; checked_at: string }>(
    "select key, error, checked_at from ref_benchmarks where key = any($1) and usd_kg is null", [keys]);
  return Object.fromEntries(r.rows.map((x) => [x.key, x.error ? { state: "failed" as const, at: new Date(x.checked_at).toISOString() } : { state: "none" as const }]));
}
