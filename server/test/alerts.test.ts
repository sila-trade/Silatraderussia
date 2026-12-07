import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { alertOps, changes } from "../src/ops/alerts";
import type { Check, Jobs } from "../src/ops/status";
import { freshDb } from "./db";

// A check on Sila's monitoring page that goes red, or comes back, is told to Sila's admin by a notification, read on
// opening Sila (the owner, 29 October): only a change is told, and a check first seen only if it is red.

let pool: Pool, close: () => Promise<void>;
const config = loadConfig();
// (the exchange rates' check among the jobs: red with no table fetched, green once one is in; the test database's other
// checks, its tariff not imported, are told too, and left out here)
const jobs: Jobs = { anchoring: false, screening: false, benchmarks: false, fx: true, screeningHours: 24 };
const told = async () => (await pool.query<{ title: string; body: string }>(
  "select data->'title'->>'en' as title, data->'body'->>'en' as body from notices where org = 'sila' and ws = 'admin' and data->>'href' = '/admin/monitoring/' and data->'title'->>'en' like '%Exchange rates%' order by at")).rows;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  await pool.query("delete from ref_fx_rates");
});
afterAll(async () => { await close(); });

describe("the admin told when a monitoring check goes red or comes back", () => {
  it("tells a change only: red when first seen, back to normal, and nothing while it stays as it was", () => {
    const check = (ok: boolean): Check => ({ name: "reference:fx", ok, detail: { en: "" } });
    expect(changes([check(false)], {}, "t1").tell.map((c) => c.ok)).toEqual([false]);
    expect(changes([check(true)], {}, "t1").tell).toEqual([]);
    const red = changes([check(false)], {}, "t1").seen;
    expect(changes([check(false)], red, "t2")).toEqual({ tell: [], seen: red });
    expect(changes([check(true)], red, "t2").tell.map((c) => c.ok)).toEqual([true]);
    // the regulation watcher's sources, none read yet: one notice for the line, never one per source
    const source = (id: string): Check => ({ name: `regulation:${id}`, ok: false, detail: { en: `${id}: read never`, ru: `${id}: прочитано никогда` } });
    expect(changes([source("fts-news"), source("eec-list"), check(false)], {}, "t1").tell).toEqual([
      { name: "regulation:sources", ok: false, detail: { en: "2 sources, among them fts-news: read never", ru: "Источников: 2, среди них fts-news: прочитано никогда" } },
      check(false),
    ]);
    expect(changes([source("fts-news")], {}, "t1").tell.map((c) => c.name)).toEqual(["regulation:fts-news"]);
  });

  it("notifies Sila's admin, on the server, once a check goes red and once it comes back", async () => {
    // no exchange rates fetched: the check is red, and the admin hears it once
    expect(await alertOps(pool, config, jobs, () => {})).toContain("reference:fx");
    expect(await alertOps(pool, config, jobs, () => {})).toEqual([]);
    expect(await told()).toEqual([{ title: "Needs attention: Exchange rates (Bank of Russia)", body: "Never fetched: no duty estimates or value comparisons until it is" }]);
    // the bank's table comes in: back to normal
    await pool.query("insert into ref_fx_rates (day, currency, rub, source, fetched_at) select current_date::text, c, 0.3, 'Bank of Russia', now() from unnest(array['USD','EUR','GBP','SAR','AED','CNY','JPY','INR','TRY','CHF']) as c");
    expect(await alertOps(pool, config, jobs, () => {})).toEqual(["reference:fx"]);
    expect((await told()).map((x) => x.title)).toEqual(["Needs attention: Exchange rates (Bank of Russia)", "Back to normal: Exchange rates (Bank of Russia)"]);
  });
});
