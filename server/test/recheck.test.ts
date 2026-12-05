import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { NOT_DONE } from "../src/core/projection";
import { checkLedger } from "../src/ledger/check";
import { recheckOpenFiles } from "../src/ops/papers";
import { freshDb } from "./db";

// After a release changes how a rule reads, files nobody has touched since show the rules as they read now.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("checks on live files after a release", () => {
  it("a check worded by an older release reads as the rules do now; nothing else changes, and the ledger checks out", async () => {
    await recheckOpenFiles(pool);
    const row = (await pool.query<{ id: string; data: { checks: { key: string; detail: { en: string } }[] } }>(
      "select id, data from shipments where not cancelled and decl_state <> 'released' and jsonb_array_length(data->'checks') > 0 order by id limit 1")).rows[0];
    const now = row.data.checks[0].detail.en;
    await pool.query("update shipments set data = jsonb_set(data, '{checks,0,detail,en}', '\"worded by an older release\"') where id = $1", [row.id]);
    expect(await recheckOpenFiles(pool)).toBe(1);
    const after = (await pool.query<{ data: { checks: { detail: { en: string } }[] } }>("select data from shipments where id = $1", [row.id])).rows[0].data;
    expect(after.checks[0].detail.en).toBe(now);
    expect(await recheckOpenFiles(pool)).toBe(0);
    // a page of files at a time, each page its own command, until a stop (AR-05, PP-09)
    const runs = async () => (await pool.query<{ n: number }>("select count(*)::int as n from commands where id like 'system:recheck-files:%'")).rows[0].n;
    const live = (await pool.query<{ n: number }>(`select count(*)::int as n from shipments where ${NOT_DONE}`)).rows[0].n;
    expect(live).toBeGreaterThan(1);
    await pool.query("update shipments set data = jsonb_set(data, '{checks,0,detail,en}', '\"worded by an older release\"') where id = $1", [row.id]);
    let before = await runs();
    expect(await recheckOpenFiles(pool, 1)).toBe(1);
    expect(await runs()).toBe(before + live);
    before = await runs();
    expect(await recheckOpenFiles(pool, 1, () => true)).toBe(0);
    expect(await runs()).toBe(before);
    expect((await checkLedger(pool)).problems).toEqual([]);
  });
});
