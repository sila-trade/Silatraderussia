import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config";
import { eraseOldCommands } from "../../src/core/command-log";
import { freshDb } from "../db";

// A6-05: what the command log carried (names, passport numbers, papers) is kept COMMAND_LOG_DAYS (180) and then erased by
// the hourly sweep (main.ts: eraseOldCommands(pool, config.COMMAND_LOG_DAYS), at most 1000 a run): 24 000 commands a day
// at most. A platform that takes more commands a day than that never catches up, and their contents stay past the 180
// days that isms/privacy.md promises (152-ФЗ ст. 5 ч. 7).

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { ({ pool, close } = await freshDb()); });
afterAll(async () => { await close(); });

describe("A6-05: a day's sweeps erase a day's commands past their days", () => {
  it("erases 30 000 commands that turned 180 days old on one day, within that day's hourly sweeps", async () => {
    const days = loadConfig().COMMAND_LOG_DAYS;
    await pool.query(`insert into commands (id, name, org, person, args, status, created_at)
      select 'old:' || g, 'sendMessage', 'gorizont', 'p-sokolova', '{"text":"Иванов Иван Иванович, паспорт 4510 123456"}'::jsonb, 'changed',
             now() - make_interval(days => $1 + 1) from generate_series(1, 30000) g`, [days]);
    // one day: the sweep as main.ts runs it, once an hour
    for (let h = 0; h < 24; h++) await eraseOldCommands(pool, days);
    const kept = Number((await pool.query<{ n: string }>("select count(*) as n from commands where erased_at is null and created_at < now() - make_interval(days => $1)", [days])).rows[0].n);
    console.log(`A6-05: after a day of sweeps, ${kept} commands older than ${days} days still hold their arguments`);
    expect(kept).toBe(0);
  });
});
