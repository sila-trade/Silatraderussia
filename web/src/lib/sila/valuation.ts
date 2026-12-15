import { type Bi, lowerFirst, lowerFirstRu, noStop } from "../i18n";
import { HOME } from "./home";
import { fmtMoney } from "../format";
import { COUNTRY } from "./catalog";
import { fabricating } from "./env";
import { kgPer } from "./units";
import { dutyLine, hasRate, toRub } from "./tariff";
import type { Line, Shipment } from "./types";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * The exports of each product (HS 6) to Russia from each country, from UN Comtrade (Russia publishes no import figures
 * there since 2022: the mirror, each origin reporting its exports to Russia, FOB value): the lower of the two most recent
 * years' values per kilo and, where the exporter reports a count or an area, per item or square metre. A benchmark points at a value worth a look; it is never the customs value, which stays the transaction
 * value (WTO Valuation Agreement).
 */
export type Benchmark = { usdKg: number; usdUnit?: number; unit?: "item" | "m2"; years: string };
/** Benchmarks by `hs6-CC`: the server's, kept fresh from UN Comtrade (State.benchmarks), or the demo's table below. */
export type Benchmarks = Record<string, Benchmark>;
/**
 * Why a key has no benchmark, where the server asked Comtrade (State.benchmarkStates): it answered it has none, or the
 * last try failed (`at`). A key in neither isn't fetched yet.
 */
export type BenchmarkStates = Record<string, { state: "none" } | { state: "failed"; at: string }>;
/** A benchmark's years in words: a span ("2024–2025"), or each where a year between had no figures ("2023, 2025"). */
export const yearsSaid = (years: string): Bi => b(years.replace(", ", " and "), years.replace(", ", " и "));
const BENCHMARK: Benchmarks = {
  "080410-SA": { usdKg: 1.63, years: "2023–2024" },
  "090421-IN": { usdKg: 2.64, years: "2023–2024" },
  "091030-IN": { usdKg: 1.39, years: "2023–2024" },
  "200989-SA": { usdKg: 0.70, years: "2023–2024" },
  "401110-TH": { usdKg: 4.22, usdUnit: 63.51, unit: "item", years: "2023–2024" },
  "520821-CN": { usdKg: 4.12, years: "2023–2024" },
  "690721-ES": { usdKg: 0.57, usdUnit: 11.63, unit: "m2", years: "2023–2024" },
  "721631-TR": { usdKg: 0.84, years: "2023–2024" },
  "721632-TR": { usdKg: 0.71, years: "2023–2024" },
  "841810-TR": { usdKg: 4.73, usdUnit: 379.12, unit: "item", years: "2023–2024" },
  "841830-TR": { usdKg: 4.68, usdUnit: 211.63, unit: "item", years: "2023–2024" },
  "848340-DE": { usdKg: 27.64, years: "2023–2024" },
  "853952-CN": { usdKg: 14.62, years: "2023–2024" },
  "940542-CN": { usdKg: 6.25, years: "2023–2024" },
  "940599-CN": { usdKg: 2.80, years: "2023–2024" },
};

/**
 * One level at every post: a value under half the benchmark is worth a close look by customs controlling the customs
 * value (ТК ЕАЭС ст. 313 п. 1–3; a check of documents, ст. 325; risk management, ст. 376–378). The number is taken from
 * the EU's published method (OLAF's lowest acceptable price, half a cleaned average; WCO guidelines on valuation
 * databases: a risk tool, never a value), its source, not its basis (audit 14.12, RL-06). Which files get attention is
 * targeting, set centrally (ТК ЕАЭС ст. 378), not by a post.
 */
export const LOOK_CLOSELY = 0.5;
/**
 * A value over three times the export price of the same goods to Russia is worth a look too, with no duty at stake: the
 * level the owner set (30 October). What it means is customs' to judge.
 */
export const FAR_ABOVE = 3;

const PER: Record<"kg" | "item" | "m2", Bi> = { kg: b("a kilo", "за килограмм"), item: b("each", "за штуку"), m2: b("a square metre", "за квадратный метр") };
const UNIT_OF: Record<string, "item" | "m2"> = { pcs: "item", sets: "item", "m²": "m2" };

/**
 * A goods line's value against the exports of the same product to Russia from the same country, measured per kilo and,
 * where both sides count it, per item or square metre; the measure kinder to the trader is the one used. The line counts
 * at its share of the file's customs value (`uplift`: the customs value over the invoice's price, which adds the freight
 * and insurance to the Union's border an FOB or EXW price leaves out); the benchmark is FOB, so a line reads a little
 * higher against it than it would at FOB, the kinder side for the trader. The duty at stake is what the
 * gap to the benchmark would carry at the line's rate (nothing for duty-free goods).
 */
/** A line's net weight: as the document states it, else its quantity where that is a weight (goods sold by the kilo or the tonne). */
export const lineKg = (l: Pick<Line, "netKg" | "qty" | "unit">): number =>
  l.netKg || l.qty * (kgPer(l.unit) ?? 0) || 0;
/**
 * The net weight a goods line states, as one fact: the packing list's line where it states one (the packer weighs the
 * goods), else the line's own (the invoice's). The declaration's box 38 (filing.ts packedLines) and the value checks
 * (signals.ts weighedLines) both read it; where the two documents differ, the weights check says so (engine.ts runChecks 1).
 */
export const statedNetKg = (own: Pick<Line, "netKg">, packing?: Pick<Line, "netKg">): number => packing?.netKg || own.netKg || 0;

/** `rate`: the line's rate as the file pays duty (engine.ts `stakeRate`); the tariff's where not given. `side`: which
 * way the value is weighed, under the benchmark or over it, each on the measure kinder to the trader that way. */
export function valuationOf(l: Line, s: Pick<Shipment, "currency"> & { uplift?: number; rate?: number }, table?: Benchmarks, side: "under" | "over" = "under") {
  // the real product compares only with what the server fetched; the demo with its own table. Where the exports of the
  // product to Russia from the line's country give no price, the exports from every country do (`world`)
  const t = table ?? (fabricating() ? BENCHMARK : {}), hs6 = l.hs.replace(/\D/g, "").slice(0, 6);
  // a country's price more than three times the world's, or under a third of it, is a few shipments of another product
  // under the same code (a vitamin premix among feed pellets), not a reference: the world's price is used, as averages
  // are cleaned of outliers in practice (OLAF)
  const all = t[`${hs6}-WLD`], mine = t[`${hs6}-${l.origin}`];
  const own = mine && !(all?.usdKg && mine.usdKg && (mine.usdKg > 3 * all.usdKg || mine.usdKg < all.usdKg / 3)) ? mine : undefined;
  const bm = own ?? all;
  const world = !own;
  const kg = lineKg(l);
  if (!bm || !kg || !l.value || !hasRate(s.currency)) return undefined;
  const rub = (usd: number) => toRub(usd, "USD");
  const cif = toRub(l.value, s.currency) * (s.uplift ?? 1);
  const measures: { per: "kg" | "item" | "m2"; declared: number; benchmark: number; qty: number }[] = [
    { per: "kg", declared: cif / kg, benchmark: rub(bm.usdKg), qty: kg },
  ];
  if (bm.usdUnit && bm.unit && UNIT_OF[l.unit] === bm.unit && l.qty) measures.push({ per: bm.unit, declared: cif / l.qty, benchmark: rub(bm.usdUnit), qty: l.qty });
  const m = measures.reduce((a, x) => ((side === "under" ? x.declared / x.benchmark > a.declared / a.benchmark : x.declared / x.benchmark < a.declared / a.benchmark) ? x : a));
  const rate = s.rate ?? dutyLine(l, s).rate;
  const stake = Math.round(Math.max(0, m.benchmark - m.declared) * m.qty * (rate / 100) * 1000) / 1000;
  return { ...m, ratio: m.declared / m.benchmark, rate, stake, years: bm.years, per: PER[m.per], world };
}

/**
 * Where a declared price stands against the export price to Russia, in words first: well below (under the level worth a close
 * look), below, on par (within a tenth either way), above, or far above (over three times it). Well below and far above
 * are signals; the rest says where it is.
 */
export function priceStand(ratio: number): { state: "ok" | "bad"; word: Bi } {
  return ratio < LOOK_CLOSELY ? { state: "bad", word: b("Well below the export price to Russia", "Значительно ниже цены экспорта в Россию") }
    : ratio > FAR_ABOVE ? { state: "bad", word: b("Far above the export price to Russia", "Значительно выше цены экспорта в Россию") }
    : ratio < 0.9 ? { state: "ok", word: b("Below the export price to Russia", "Ниже цены экспорта в Россию") }
      : ratio <= 1.1 ? { state: "ok", word: b("On par with the export price to Russia", "На уровне цены экспорта в Россию") }
        : { state: "ok", word: b("Above the export price to Russia", "Выше цены экспорта в Россию") };
}

/** The signal's words: the line, where its price stands, the benchmark, and the duty at stake where there is some. */
export function valuationText(l: Line, v: NonNullable<ReturnType<typeof valuationOf>>): Bi {
  const c = v.world ? b("all countries", "все страны") : COUNTRY[l.origin] ?? b(l.origin);
  const pct = Math.round(v.ratio * 100), stand = priceStand(v.ratio).word;
  const rub = (x: number, lang: "en" | "ru") => fmtMoney(Math.round(x * 100) / 100, HOME.currency.code, lang);
  const stake = v.stake > 0 ? b(` Duty at stake: about ${rub(Math.round(v.stake), "en")}`, ` Возможный недобор пошлины: около ${rub(Math.round(v.stake), "ru")}`) : b("");
  return b(`${noStop(l.desc.en)}: ${lowerFirst(stand.en)}, ${pct}% of it. ${rub(v.declared, "en")} ${v.per.en}, against ${rub(v.benchmark, "en")} on exports of this product to Russia from ${c.en} (UN Comtrade, ${yearsSaid(v.years).en}, FOB).${stake.en}`,
    `${noStop(l.desc.ru ?? l.desc.en)}: ${lowerFirstRu(stand.ru ?? stand.en)}, ${pct}% от нее. ${rub(v.declared, "ru")} ${v.per.ru ?? v.per.en} против ${rub(v.benchmark, "ru")} по экспорту этого товара в Россию из: ${c.ru ?? c.en} (UN Comtrade, ${yearsSaid(v.years).ru}, FOB).${stake.ru ?? stake.en}`);
}
