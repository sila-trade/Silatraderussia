import fs from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import type { State } from "@core/types";
import { resetEnv } from "@core/env";
import { cifUplift, signalsOf, valueReview } from "@core/signals";
import { setRates } from "@core/tariff";
import { valuationOf, yearsSaid } from "@core/valuation";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import type { Getter } from "../src/lib/get";
import { benchmarksFor, benchmarksFrom, benchmarksWaiting, fetchBenchmark, refreshBenchmarks, retryAfter } from "../src/reference/comtrade";
import { benchmarksCheck } from "../src/ops/status";
import { execute } from "../src/core/execute";
import { freshDb } from "./db";
import { dbState } from "./state";

// Valuation benchmarks from UN Comtrade: the exports of each product to Russia from each country (the mirror: Russia
// publishes no import figures), per kilo (and per item or square metre where the exporter counts them), fetched for the
// products and origins on files. The stand-in answers with figures shaped as Comtrade's public API returns them.

let pool: Pool, close: () => Promise<void>;
const quiet = { info: () => {}, warn: () => {} };
const asked: string[] = [];
let limit = Infinity;
// how the stand-in answers the data requests: Comtrade's figures, an error, or no rows
let mode: "ok" | "503" | "empty" = "ok";
const row = (period: number, cif: number, netWgt: number, more: object = {}) => ({ period: String(period), partnerCode: 156, partner2Code: 0, cmdCode: "940542", customsCode: "C00", motCode: 0, qtyUnitCode: 8, qty: netWgt, netWgt, cifvalue: cif, primaryValue: cif, isNetWgtEstimated: false, isQtyEstimated: false, ...more });
const COMTRADE: Record<string, object[]> = {
  "2025-156-940542": [row(2025, 14227058.225, 2230861.34)],
  // a year China's weight is estimated: left out
  "2024-156-940542": [row(2024, 11852800, 353501.336, { isNetWgtEstimated: true, isQtyEstimated: true })],
  "2023-156-940542": [row(2023, 11940023.873, 1909466.2)],
  // refrigerators from Türkiye, counted in items
  "2025-792-841821": [{ ...row(2025, 3000000, 600000), partnerCode: 792, cmdCode: "841821", qtyUnitCode: 5, qty: 9000 }],
  "2024-792-841821": [{ ...row(2024, 2600000, 560000), partnerCode: 792, cmdCode: "841821", qtyUnitCode: 5, qty: 8200 }],
};
const stand: Getter = async (url) => {
  asked.push(url);
  if (asked.length > limit) return { status: 429, body: Buffer.from("{}"), type: "application/json", url };
  const u = new URL(url);
  const json = (x: unknown) => ({ status: 200, body: Buffer.from(JSON.stringify(x)), type: "application/json", url });
  if (u.pathname.endsWith("/partnerAreas.json")) return json({ results: [
    { PartnerCode: 156, PartnerCodeIsoAlpha2: "CN", isGroup: false }, { PartnerCode: 792, PartnerCodeIsoAlpha2: "TR", isGroup: false },
    { PartnerCode: 280, PartnerCodeIsoAlpha2: "DE", isGroup: false, entryExpiredDate: "1990-12-31T00:00:00" }, { PartnerCode: 276, PartnerCodeIsoAlpha2: "DE", isGroup: false },
  ] });
  if (mode === "503") return { status: 503, body: Buffer.from("Service Unavailable"), type: "text/plain", url };
  if (mode === "empty") return json({ count: 0, data: [] });
  const p = u.searchParams;
  return json({ count: 1, data: COMTRADE[`${p.get("period")}-${p.get("reporterCode") ?? 0}-${p.get("cmdCode")}`] ?? [] });
};
const ctx = benchmarksFrom("https://comtrade.test", stand, 0);

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // the LED file reaches the post: the supplier's invoice and packing list in, the invoice sent to customs
  const supplier = { kind: "link" as const, requestId: "REQ-0412", shipment: "SF-26-0412", actor: { org: "ningbo", person: "p-chen" } };
  // (customs gets the file with the commercial set: the packing list as well, sent first, as the invoice giving each line's
  // packages and weights would stand for one still to send, графы 31, 35 и 38 ДТ, Решение КТС № 257)
  const pl = (await dbState(pool)).shipments.find((s) => s.id === "SF-26-0412")!.checklist.find((i) => i.type === "PL")!.key;
  await execute(pool, supplier, "submitDocument", ["SF-26-0412", pl, { name: "packing.pdf", size: 60_000 }, null, null, { number: "NB-PL-26-0091", date: "2026-10-01T06:00:00.000Z", packages: 200, grossKg: 2720, netKg: 2400, lines: [{ desc: { en: "LED panel fittings" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 2400, grossKg: 2720, packages: 200, origin: "" }] }], "ref-pl");
  await execute(pool, supplier, "submitDocument", ["SF-26-0412", "INV", { name: "invoice.pdf", size: 120_000 }, null, null, {
    number: "NB-INV-26-0091", date: "2026-10-01T06:00:00.000Z", currency: "USD", incoterm: "CFR Saint Petersburg",
    lines: [{ desc: { en: "LED panel fittings" }, hs: "9405420039", qty: 800, unit: "pcs", unitPrice: 14.5, value: 11600, netKg: 2400, grossKg: 2720, packages: 200, origin: "CN" }] }], "ref-inv");
  const inv = (await dbState(pool)).shipments.find((s) => s.id === "SF-26-0412")!.checklist.find((i) => i.type === "INV")!.doc!;
  await execute(pool, { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } }, "releaseDocuments", ["SF-26-0412", ["fts"], [inv]], "ref-rel");
});
afterAll(async () => { await close(); });

describe("valuation benchmarks from UN Comtrade", () => {
  it("per kilo, from the years the exporter reported its weights, the lower of the two most recent", async () => {
    // (2024's weight is estimated: the years used are 2023 and 2025, not a span)
    expect(await fetchBenchmark(ctx, "940542", "CN", 2026)).toEqual({ usdKg: 6.25, years: "2023, 2025" });
    expect(yearsSaid("2023, 2025")).toEqual({ en: "2023 and 2025" });
    expect(yearsSaid("2024–2025")).toEqual({ en: "2024–2025" });
    expect(asked.filter((u) => u.includes("cmdCode=940542"))).toHaveLength(3);
    // and per item where the exporter counts them
    expect(await fetchBenchmark(ctx, "841821", "TR", 2026)).toEqual({ usdKg: 4.64, usdUnit: 317.07, unit: "item", years: "2024–2025" });
    // nothing for a product not exported to Russia from there, or a country Comtrade doesn't list
    expect(await fetchBenchmark(ctx, "010121", "CN", 2026)).toBeNull();
    expect(await fetchBenchmark(ctx, "940542", "ZZ", 2026)).toBeNull();
  });

  it("is fetched for the products and origins on files, kept, and shown with the files in view", async () => {
    // a few per run: the demo's files carry 16 products and origins, and 15 products, each also from every country
    asked.length = 0;
    const total = { fetched: 0, none: 0, runs: 0 };
    for (;;) {
      const r = await refreshBenchmarks(pool, ctx, quiet);
      if (!r.fetched && !r.none && !r.failed) break;
      total.fetched += r.fetched; total.none += r.none; total.runs++;
    }
    // the stand-in has Comtrade's figures for LED panels from China only; the rest are kept as nothing to compare with
    expect(total).toEqual({ fetched: 1, none: 31, runs: 4 });
    // from every country: Comtrade's partner 0, the world
    expect(asked.some((u) => /\?period=\d+&partnerCode=643&cmdCode=940542/.test(String(u)))).toBe(true);
    const kept = (await pool.query("select key, usd_kg, years from ref_benchmarks where key = '940542-CN'")).rows[0];
    expect(kept).toMatchObject({ usd_kg: 6.25, years: expect.stringMatching(/^20\d\d/) });
    // not asked again until due
    asked.length = 0;
    expect(await refreshBenchmarks(pool, ctx, quiet)).toEqual({ fetched: 0, none: 0, failed: 0 });
    expect(asked).toHaveLength(0);
    // customs sees the benchmark beside the file's goods line, and the rule compares the line's value with it
    const st = await projection(pool, { kind: "seat", ws: "customs", org: "fts", person: "p-ivanova" });
    expect(st.benchmarks?.["940542-CN"]).toMatchObject({ usdKg: 6.25 });
    // a trader never gets the reference prices its values are compared with
    expect((await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" })).benchmarks).toEqual({});
    const on = st.shipments.flatMap((x) => x.lines.map((l) => ({ s: x, l }))).find(({ l }) => l.hs.startsWith("940542") && l.origin === "CN");
    expect(on).toBeTruthy();
    // compared in roubles, at the Bank of Russia's rate (no rate, no comparison)
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Bank of Russia" });
    expect(valuationOf(on!.l, on!.s, st.benchmarks)).toMatchObject({ per: { en: "a kilo" }, years: expect.stringMatching(/^20\d\d/) });
    expect(Object.keys(await benchmarksFor(pool, ["940542-CN", "999999-CN"]))).toEqual(["940542-CN"]);
    // no price from the line's own country: every country's exports of the product to Russia
    expect(valuationOf({ ...on!.l, origin: "VN" }, on!.s, { "940542-WLD": { usdKg: 5, years: "2024–2025" } })).toMatchObject({ world: true });
    expect(valuationOf(on!.l, on!.s, { ...st.benchmarks, "940542-WLD": { usdKg: 5, years: "2024–2025" } })).toMatchObject({ world: false });
  });

  it("a line priced far under it raises the duty-at-stake signal on customs' screen, from the benchmark the server holds", async () => {
    // customs' own view, as the server sends it: the benchmark from the table, the rule run in the browser on it
    const st = await projection(pool, { kind: "seat", ws: "customs", org: "fts", person: "p-ivanova" });
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Bank of Russia" });
    const s = st.shipments.find((x) => x.lines.some((l) => l.hs.startsWith("940542") && l.origin === "CN"))!;
    // the supplier's invoice on CFR terms, released to customs, as its lines state the goods
    const lines = s.lines.map((l) => ({ ...l, estimate: undefined, unitPrice: 0, value: 0, grossKg: l.grossKg || 1000 }));
    const inv = { id: "D-INV-VAL", type: "INV", number: "LED-26-0412", shipment: s.id, issuer: s.exporter, submittedBy: s.exporter, person: "p-chen", at: s.createdAt,
      version: 1, fingerprint: "x", source: "link", date: s.createdAt, currency: "USD", incoterm: "CFR Saint Petersburg", lines, total: 0 } as never as State["docs"][string];
    st.docs[inv.id] = inv;
    const item = s.checklist.find((i) => i.type === "INV")!;
    item.doc = inv.id; item.state = "checked";
    const line = inv.lines!.find((l) => l.hs.startsWith("940542"))!;
    const price = (usdKg: number) => { line.value = Math.round(line.grossKg * usdKg * 100) / 100; line.unitPrice = line.value / (line.qty || 1); inv.total = inv.lines!.reduce((n, l) => n + l.value, 0); };
    price(6.25);
    expect(cifUplift(st, s)).toBeDefined();
    // at the benchmark's own price nothing is raised; the officer still sees what it was compared with
    expect(signalsOf(st, s).some((x) => x.key === `valuation-${line.hs}`)).toBe(false);
    const inLine = valueReview(st, s)!.lines.find((x) => x.line.hs === line.hs)!;
    // where the price stands, in words first, then the two prices
    expect(inLine.bench).toMatchObject({ state: "ok", text: { en: expect.stringMatching(/^(On par with|Below|Above) the export price to Russia: \d+% of it\. Declared RUB .+; exports to Russia from China: RUB .+ \(UN Comtrade, 20\d\d.*, FOB\)$/) } });
    // what there was nothing to compare with says so, rather than nothing
    expect(valueReview(st, s)!.export).toMatchObject({ state: "none", text: { en: "Not on the file" } });
    // at a sixth of it, the duty at stake is raised, to look at closely
    price(1.05);
    const sig = signalsOf(st, s).find((x) => x.key === `valuation-${line.hs}`);
    expect(sig).toMatchObject({ level: "high", stake: expect.any(Number) });
    expect(sig!.stake!).toBeGreaterThan(0);
    // and the value card leads with the same duty at stake
    const review = valueReview(st, s)!;
    expect(review.lines.find((x) => x.line.hs === line.hs)!.bench).toMatchObject({ state: "bad", stake: sig!.stake });
    expect(review.stake).toBe(sig!.stake);
    expect(review.lines.find((x) => x.line.hs === line.hs)!.bench.text.en).toMatch(/^Well below the export price to Russia: \d+% of it\./);
    // at five times it, far above: medium, with nothing at stake (the owner, 30 October)
    price(6.25 * 5);
    expect(signalsOf(st, s).some((x) => x.key === `valuation-${line.hs}`)).toBe(false);
    const over = signalsOf(st, s).find((x) => x.key === `overvalue-${line.hs}`);
    expect(over).toMatchObject({ level: "medium", why: { en: "Because the value is more than 3 times the export price to Russia" } });
    expect(over!.stake).toBeUndefined();
    expect(over!.text.en).toMatch(/: far above the export price to Russia, \d+% of it\. RUB .+ a kilo, against RUB .+ on exports of this product to Russia from China \(UN Comtrade, 20\d\d.*, FOB\)\.$/);
    expect(valueReview(st, s)!.lines.find((x) => x.line.hs === line.hs)!.bench).toMatchObject({ state: "bad", text: { en: expect.stringMatching(/^Far above the export price to Russia: \d+% of it\. Declared RUB [^;]+; exports to Russia from China: RUB .+ \(UN Comtrade, 20\d\d.*, FOB\)$/) } });
    // at twice it, only above: no signal
    price(6.25 * 2);
    expect(signalsOf(st, s).some((x) => x.key.endsWith(line.hs))).toBe(false);
    price(1.05);
    // duty-free goods as far under it: no signal, nothing being at stake and the prices too coarse to say the goods are
    // other than declared (the owner, 30 October); the comparison still says where the price stands
    const hs6 = line.hs.slice(0, 6);
    st.benchmarks = { ...st.benchmarks, "851762-CN": (st.benchmarks?.[`${hs6}-CN`] ?? st.benchmarks?.[`${hs6}-WLD`])! };
    line.hs = "8517620003";
    expect(signalsOf(st, s).some((x) => x.key === `valuation-${line.hs}`)).toBe(false);
    expect(valueReview(st, s)!.lines.find((x) => x.line.hs === line.hs)!.bench.text.en).toMatch(/^Well below the export price to Russia: .*No duty at stake: the goods are duty-free$/);
    // and far above it, signalled as any goods are, duty or none
    price(6.25 * 5);
    expect(signalsOf(st, s).find((x) => x.key === `overvalue-${line.hs}`)).toMatchObject({ level: "medium" });
  });

  it("stops at Comtrade's rate limit and fetches the rest on the next run, without marking them failed", async () => {
    await pool.query("delete from ref_benchmarks");
    asked.length = 0; limit = 2;
    const run = await refreshBenchmarks(pool, ctx, quiet);
    limit = Infinity;
    expect(run.failed).toBe(1);
    expect((await pool.query("select count(*)::int as n from ref_benchmarks where error is not null")).rows[0].n).toBe(0);
  });
});

// Findings 54 to 57: a price once fetched stays until Comtrade answers with another; a failed try is made again soon;
// products new to Sila come first; customs is told why a line has no price; the monitoring line says when it is behind.
describe("the import prices kept current", () => {
  const customs = { kind: "seat" as const, ws: "customs" as const, org: "fts", person: "p-ivanova" };
  const fill = async () => {
    mode = "ok";
    await pool.query("delete from ref_benchmarks");
    for (;;) { const r = await refreshBenchmarks(pool, ctx, quiet); if (!r.fetched && !r.none && !r.failed) break; }
  };
  const monthOld = (key?: string) => pool.query(`update ref_benchmarks set fetched_at = now() - interval '31 days'${key ? " where key = $1" : ""}`, key ? [key] : []);
  const row = async (key: string) => (await pool.query("select usd_kg, years, error, failures, failed_since, fetched_at from ref_benchmarks where key = $1", [key])).rows[0];
  afterEach(() => { mode = "ok"; });

  it("a refresh Comtrade answers with an error keeps the price, and is tried again at the next run", async () => {
    await fill(); await monthOld("940542-CN");
    mode = "503";
    expect(await refreshBenchmarks(pool, ctx, quiet)).toEqual({ fetched: 0, none: 0, failed: 1 });
    expect(await row("940542-CN")).toMatchObject({ usd_kg: 6.25, years: "2023, 2025", error: expect.stringMatching(/503/), failures: 1, failed_since: expect.any(String) });
    // customs still compares with it
    expect((await projection(pool, customs)).benchmarks?.["940542-CN"]).toMatchObject({ usdKg: 6.25 });
    // not again within the run's ten minutes; at the next run, and then less often, at most a day apart
    mode = "ok";
    expect(await refreshBenchmarks(pool, ctx, quiet)).toEqual({ fetched: 0, none: 0, failed: 0 });
    expect([1, 2, 3, 4, 5, 9].map((n) => retryAfter(n) / 60_000)).toEqual([10, 40, 160, 640, 1440, 1440]);
    expect(await refreshBenchmarks(pool, ctx, quiet, Date.now() + 11 * 60_000)).toEqual({ fetched: 1, none: 0, failed: 0 });
    expect(await row("940542-CN")).toMatchObject({ usd_kg: 6.25, error: null, failures: 0, failed_since: null });
  });

  it("an answer with no figures for the years a price came from keeps it; a product Comtrade never priced has none", async () => {
    await fill(); await monthOld("940542-CN");
    mode = "empty";
    expect(await refreshBenchmarks(pool, ctx, quiet)).toEqual({ fetched: 0, none: 0, failed: 1 });
    expect(await row("940542-CN")).toMatchObject({ usd_kg: 6.25, error: expect.stringMatching(/no figures for 2023, 2025/) });
    // every country's exports of the product to Russia: the stand-in never had a price for them
    expect(await row("940542-WLD")).toMatchObject({ usd_kg: null, error: null, fetched_at: expect.any(String) });
    const st = await projection(pool, customs);
    expect(st.benchmarkStates?.["940542-WLD"]).toEqual({ state: "none" });
    // a trader gets neither the prices nor why there are none
    expect((await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" })).benchmarkStates).toEqual({});
  });

  it("a product new to Sila is fetched before the monthly refreshes, and one that fails tells customs so", async () => {
    await fill(); await monthOld();
    await pool.query("delete from ref_benchmarks where key = '940542-CN'");
    expect(await benchmarksWaiting(pool)).toEqual(["940542-CN"]);
    asked.length = 0; mode = "503";
    await refreshBenchmarks(pool, ctx, quiet);
    expect(asked.find((u) => u.includes("cmdCode="))).toMatch(/reporterCode=156&period=\d+&partnerCode=643&cmdCode=940542/);
    expect(await row("940542-CN")).toMatchObject({ usd_kg: null, fetched_at: null, error: expect.stringMatching(/503/) });
    expect((await projection(pool, customs)).benchmarkStates?.["940542-CN"]).toEqual({ state: "failed", at: expect.stringMatching(/^20\d\d-/) });
  });

  it("customs reads why a line has no price: being fetched, couldn't be reached, or none on Comtrade", async () => {
    const st = await projection(pool, customs);
    setRates({ USD: 0.3065 }, { date: "2026-10-04", source: "Bank of Russia" });
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const said = (benchmarkStates: State["benchmarkStates"]) => valueReview({ ...st, benchmarks: {}, benchmarkStates }, s)!.lines.find((x) => x.line.hs.startsWith("940542"))!.bench.text;
    expect(said({}).en).toBe("No reference price yet: the prices of exports of HS 940542 to Russia are being fetched from UN Comtrade");
    expect(said({ "940542-CN": { state: "failed", at: "2026-10-29T03:00:00.000Z" } }).en).toBe("No reference price yet: UN Comtrade couldn't be reached for HS 940542 on 29 Oct 2026; Sila tries again");
    // none from the line's country, the world's still to come: not "none" yet
    expect(said({ "940542-CN": { state: "none" } }).en).toMatch(/being fetched/);
    expect(said({ "940542-CN": { state: "none" }, "940542-WLD": { state: "none" } }).en).toMatch(/^No reference price: no country's export statistics \(UN Comtrade\) price exports of HS 940542/);
  });

  it("the monitoring line goes red when a try has failed for a day, a price is over 45 days old, or nothing is tried", () => {
    const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    const base = { priced: 36, none: 16, failing: 0, failing_since: null, oldest: at(10), tried: at(0.01), waiting: 0 };
    expect(benchmarksCheck(base)).toMatchObject({ ok: true, detail: { en: "36 products and origins priced, 16 with none on Comtrade, 0 failing, 0 not fetched yet; the oldest price answered 10 days ago",
      ru: "С ценой пар «товар — происхождение»: 36, без цены в Comtrade: 16, с ошибкой: 0, еще не загружено: 0; самая старая цена получена: 10 дней назад" } });
    expect(benchmarksCheck({ ...base, failing: 1, failing_since: at(0.5) }).ok).toBe(true);
    expect(benchmarksCheck({ ...base, failing: 1, failing_since: at(1.5) })).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/1 failing \(since 36 h ago\).*Comtrade has failed for over a day/) } });
    expect(benchmarksCheck({ ...base, oldest: at(46) })).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/over 45 days old/) } });
    expect(benchmarksCheck({ ...base, waiting: 3, tried: at(2) })).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/the job isn't running/) } });
    expect(benchmarksCheck({ ...base, waiting: 3 }).ok).toBe(true);
  });
});

// FATF's lists, from HM Treasury's advisory notice on GOV.UK (the June 2026 one, as GOV.UK's content API serves it):
// read whole or not at all, kept by the day FATF published them, and weighed by on the server and in each viewer's state.
describe("FATF's lists of high-risk and monitored jurisdictions", () => {
  const JUNE = fs.readFileSync(path.join(__dirname, "fixtures/hmt-advisory-notice-june-2026.json"), "utf8");
  const answer = (body: string): Getter => async (url) => ({ status: 200, type: "application/json", url, body: Buffer.from(body) });
  // FATF's next lists, as the notice would carry them: three jurisdictions off the monitored list
  const october = JUNE.replace("On 19 June 2026, the FATF published", "On 30 October 2026, the FATF published")
    .replace(/\s*<li>Monaco<\/li>/, "").replace(/\s*<li>Bulgaria<\/li>/, "").replace(/\s*<li>Côte d’Ivoire<\/li>/, "");
  afterAll(async () => { (await import("@core/diligence")).setCountryRisk(); });

  it("reads both lists whole, each name as the country it is, and the day FATF published them", async () => {
    const { readNotice } = await import("../src/reference/country-risk");
    const { fatfLists } = await import("@core/diligence");
    const r = readNotice(JSON.parse(JUNE));
    expect(r).toMatchObject({ asOf: "2026-06-19", callForAction: ["IR", "KP", "MM"], published: "2026-06-22T10:00:07+01:00" });
    // (Lao PDR, Côte d'Ivoire, the Democratic Republic of the Congo, the British Virgin Islands among them)
    expect(r.monitored).toEqual([...fatfLists().monitored].sort());
    expect(r.source.en).toBe("FATF's lists of 19 June 2026, as HM Treasury republishes them");
  });

  it("refuses a notice it can't read whole: a list missing, a name it doesn't know, no day", async () => {
    const { readNotice } = await import("../src/reference/country-risk");
    const notice = (body: string) => ({ details: { body } });
    const html = JSON.parse(JUNE).details.body as string;
    expect(() => readNotice(notice(html.replace(/High-Risk Jurisdictions subject to a Call for Action/g, "Other jurisdictions")))).toThrow(/doesn't hold both of FATF's lists/);
    expect(() => readNotice(notice(html.replace("<li>Kenya</li>", "<li>Atlantis</li>")))).toThrow(/names not known: Atlantis/);
    expect(() => readNotice(notice(html.replace(/On 19 June 2026, the FATF published/, "The FATF published")))).toThrow(/the day FATF published/);
  });

  it("keeps each plenary's lists and weighs countries by the latest, here and in each viewer's state", async () => {
    const { refreshCountryRisk, riskFrom, latestCountryRisk } = await import("../src/reference/country-risk");
    const { countryRisk, fatfLists } = await import("@core/diligence");
    const url = "https://notice.example/api";
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(JUNE)))).toMatchObject({ asOf: "2026-06-19", changed: true });
    expect(countryRisk("MC")).toBe("monitored");
    // the same notice the next day: the same lists, read again
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(JUNE)))).toMatchObject({ changed: false });
    expect((await pool.query("select count(*)::int as n from ref_country_risk")).rows[0].n).toBe(1);
    // FATF's next plenary: Monaco, Bulgaria and Côte d'Ivoire off the monitored list, applied as read
    expect(await refreshCountryRisk(pool, riskFrom(url, answer(october)))).toMatchObject({ asOf: "2026-10-30", changed: true });
    expect([countryRisk("MC"), countryRisk("BG"), countryRisk("CI"), countryRisk("LB"), countryRisk("IR")]).toEqual([undefined, undefined, undefined, "monitored", "callForAction"]);
    expect(fatfLists()).toMatchObject({ asOf: "2026-10-30", source: { en: "FATF's lists of 30 October 2026, as HM Treasury republishes them" } });
    expect((await latestCountryRisk(pool))?.monitored).toHaveLength(19);
    const st = await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" });
    expect(st.countryRisk).toMatchObject({ asOf: "2026-10-30", callForAction: ["IR", "KP", "MM"] });
    expect(st.countryRisk?.monitored).not.toContain("MC");
    // a notice it can't read changes nothing
    await expect(refreshCountryRisk(pool, riskFrom(url, answer(october.replace("<li>Kenya</li>", "<li>Atlantis</li>"))))).rejects.toThrow(/Atlantis/);
    await expect(refreshCountryRisk(pool, riskFrom(url, async (u) => ({ status: 503, type: "text/plain", url: u, body: Buffer.from("") })))).rejects.toThrow(/HTTP 503/);
    expect(fatfLists().asOf).toBe("2026-10-30");
  });
});

// The Bank of Russia's daily table (cbr.ru, XML_daily.asp), in windows-1251, each currency in roubles per its nominal.
// The stand-in answers in the bank's format with round figures of its own: the test is of the reading, not the market.
describe("exchange rates from the Bank of Russia", () => {
  const TABLE = [["USD", 1, "81,2345"], ["EUR", 1, "94,1000"], ["CNY", 1, "11,3200"], ["INR", 10, "9,5400"], ["JPY", 100, "53,2100"], ["AED", 1, "22,1200"],
    ["TRY", 10, "23,5000"], ["KZT", 100, "15,8700"], ["BYN", 1, "24,9000"], ["GBP", 1, "107,4500"], ["UZS", 10000, "64,1000"], ["AMD", 100, "20,7300"]] as const;
  const xml = (date: string, rows: readonly (readonly [string, number, string])[]) => new TextEncoder().encode(`<?xml version="1.0" encoding="windows-1251"?><ValCurs Date="${date}" name="Foreign Currency Market">${rows.map(([c, n, v], i) => `<Valute ID="R${i}"><NumCode>000</NumCode><CharCode>${c}</CharCode><Nominal>${n}</Nominal><Name>x</Name><Value>${v}</Value></Valute>`).join("")}</ValCurs>`);
  const feed: Getter = async (url) => {
    expect(url).toBe("https://fx.example/scripts/XML_daily.asp");
    return { status: 200, type: "application/xml", url, body: Buffer.from(xml("04.10.2026", TABLE)) };
  };
  it("keeps the day's table, and the rules convert with it here and in each viewer's state", async () => {
    const { fxFrom, refreshRates, latestRates } = await import("../src/reference/fx");
    const { toRub, ratesAsOf } = await import("@core/tariff");
    expect(await refreshRates(pool, fxFrom("https://fx.example/", feed))).toEqual({ day: "2026-10-04", currencies: TABLE.length });
    const fx = await latestRates(pool);
    expect(fx).toMatchObject({ date: "2026-10-04", source: "Bank of Russia" });
    expect(fx!.rub.USD).toBeCloseTo(81.2345, 8);
    // an invoice in rupees or yen is converted at its own rate, per its own nominal, not the dollar's
    expect(toRub(1000, "USD")).toBeCloseTo(81234.5, 2);
    expect(toRub(100000, "INR")).toBeCloseTo(95400, 2);
    expect(toRub(1000000, "JPY")).toBeCloseTo(532100, 2);
    expect(ratesAsOf()).toEqual({ date: "2026-10-04", source: "Bank of Russia" });
    const st = await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" });
    expect(st.fx?.rub.CNY).toBeCloseTo(11.32, 8);
    // the same day again changes nothing
    expect((await refreshRates(pool, fxFrom("https://fx.example", feed))).day).toBe("2026-10-04");
    expect((await pool.query("select count(*)::int as n from ref_fx_rates")).rows[0].n).toBe(TABLE.length);
  });
  it("keeps each day's table, and hands out the days asked for, never one filled from another", async () => {
    const { fxFrom, refreshRates, ratesOn } = await import("../src/reference/fx");
    const { atRatesOf, toRub } = await import("@core/tariff");
    const day = (d: string, usd: string): Getter => async (url) => ({ status: 200, type: "application/xml", url, body: Buffer.from(xml(d, TABLE.map((r) => (r[0] === "USD" ? ["USD", 1, usd] as const : r)))) });
    await refreshRates(pool, fxFrom("https://fx.example", day("02.10.2026", "80,0000")));
    await refreshRates(pool, fxFrom("https://fx.example", day("03.10.2026", "90,0000")));
    const t = await ratesOn(pool, ["2026-10-02", "2026-10-03", "2026-09-01"]);
    expect(Object.keys(t).sort()).toEqual(["2026-10-02", "2026-10-03"]);
    // a day with no table of its own has the last one before it (a Sunday, a Monday, a day after the holidays), kept under its own day
    const last = (await pool.query<{ d: string }>("select max(day) as d from ref_fx_rates where day <= '2026-10-05'")).rows[0].d;
    expect(Object.keys(await ratesOn(pool, ["2026-10-05"]))).toEqual([last]);
    expect(atRatesOf("2026-10-02", () => toRub(1, "USD"))).toBe(80);
    expect(atRatesOf("2026-09-01", () => toRub(1, "USD"))).toBe(toRub(1, "USD"));
    expect(await ratesOn(pool, [])).toEqual({});
  });
  it("refuses a table that isn't the bank's", async () => {
    const { fxFrom, refreshRates } = await import("../src/reference/fx");
    const bad: Getter = async (url) => ({ status: 200, type: "application/json", url, body: Buffer.from(JSON.stringify([{ date: "2026-10-05", base: "EUR", quote: "USD", rate: 1.1 }])) });
    await expect(refreshRates(pool, fxFrom("https://fx.example", bad))).rejects.toThrow(/usable rows/);
    // (the bank's own format, with too few currencies to be its table)
    const few: Getter = async (url) => ({ status: 200, type: "application/xml", url, body: Buffer.from(xml("05.10.2026", [["USD", 1, "81,2"]])) });
    await expect(refreshRates(pool, fxFrom("https://fx.example", few))).rejects.toThrow(/usable rows/);
    const down: Getter = async (url) => ({ status: 503, type: "text/plain", url, body: Buffer.from("") });
    await expect(refreshRates(pool, fxFrom("https://fx.example", down))).rejects.toThrow(/HTTP 503/);
  });
});
