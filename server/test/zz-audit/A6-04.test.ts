import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { loadConfig } from "../../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { diligenceDue, diligenceFrom } from "../../src/diligence/diligence";
import type { Getter } from "../../src/lib/get";
import { freshDb } from "../db";

// A6-04: due diligence sends no Russian party's data to a source abroad (152-ФЗ, ст. 12): for an individual
// entrepreneur (ИП) its name is the person's full name and ОГРНИП. Since the owner's c10 no source abroad is read at all.

let pool: Pool, close: () => Promise<void>;
const asked: string[] = [];
const stub: Getter = async (url) => {
  asked.push(url);
  return { status: 200, body: Buffer.from("{}"), type: "application/json", url };
};


beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // a Russian supplier that is an individual entrepreneur: its name is a person's full name
  await pool.query(`update orgs set data = jsonb_set(data, '{name}', $2::jsonb) where id = $1`,
    ["dalprodukt", JSON.stringify({ en: "IP Ivanov Ivan Ivanovich", ru: "ИП Иванов Иван Иванович" })]);
});
afterAll(async () => { await close(); });

describe("A6-04: a Russian party's personal data stays in Russia during due diligence", () => {
  it("doesn't send an individual entrepreneur's name (a person's full name) to a register abroad", async () => {
    const config = { ...loadConfig(), DILIGENCE: "on" as const };
    const ctx = diligenceFrom(config, stub, async () => {})!;
    const country = (await pool.query<{ c: string }>("select data->>'country' as c from orgs where id = 'dalprodukt'")).rows[0].c;
    expect(country).toBe("RU");
    await diligenceDue(pool, ctx, { info: () => {}, warn: () => {} }, () => {}, 1, "dalprodukt");
    // (Russia's registers aren't read here: no source is asked anything)
    expect(asked).toEqual([]);
  });
});
