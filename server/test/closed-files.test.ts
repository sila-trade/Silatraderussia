import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { retentionDue, retentionNotices, sweepClosedFiles } from "../src/core/closed-files";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { checkLedger } from "../src/ledger/check";
import { noticeRetention } from "../src/mail/retention";
import { freshDb } from "./db";

// The retention of trade records (A6-08, В-38): a file is destroyed TRADE_RECORDS_YEARS after it closed (released,
// approved or cancelled), never an open one, and the ledger still checks afterwards.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

const age = (id: string, interval: string) => pool.query("update shipments set updated_at = now() - $2::interval where id = $1", [id, interval]);
const kept = async (id: string) => Number((await pool.query<{ n: string }>("select count(*) as n from shipments where id = $1", [id])).rows[0].n);

describe("closed files past their period", () => {
  it("destroys a closed or cancelled file after five years, keeps an open one and a recent one, and the ledger still checks", async () => {
    const [closed, recent, open, cancelled] = ["SF-26-0353", "SF-26-0361", "SF-26-0389", "SF-26-0377"];
    await pool.query("update shipments set cancelled = true, data = jsonb_set(data, '{cancelled}', $2::jsonb) where id = $1", [cancelled, JSON.stringify({ at: new Date(Date.now() - 6 * 365 * 86_400_000).toISOString(), by: "p", reason: { en: "x" } })]);
    await age(closed, "6 years"); await age(cancelled, "6 years"); await age(open, "6 years"); await age(recent, "2 years");
    expect(await sweepClosedFiles(pool, 5)).toBe(2);
    expect([await kept(closed), await kept(cancelled), await kept(open), await kept(recent)]).toEqual([0, 0, 1, 1]);
    expect(await sweepClosedFiles(pool, 5)).toBe(0);
    expect((await checkLedger(pool)).problems).toEqual([]);
  });

  it("tells the importer once, ninety days before", async () => {
    await age("SF-26-0361", "4 years 10 months");
    expect(await retentionDue(pool, 5)).toEqual({ soon: 1, overdue: 0 });
    expect((await retentionNotices(pool, 5)).map((x) => x.id)).toEqual(["SF-26-0361"]);
    const config = { TRADE_RECORDS_YEARS: 5, PUBLIC_URL: "https://sila.example" };
    expect(await noticeRetention(pool, config)).toBe(1);
    expect(await noticeRetention(pool, config)).toBe(0);
    expect(Number((await pool.query<{ n: string }>("select count(*) as n from outbox where payload->>'template' = 'retention'")).rows[0].n)).toBe(1);
  });
});
