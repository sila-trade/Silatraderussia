import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { connect } from "../src/db/client";
import { migrate, migrateDown } from "../src/db/migrate";

// The migrations as a deploy runs them (AR-07): two instances starting at once apply each step once, under a lock in
// Postgres; and the last steps can be taken back, before the release before is deployed again.

const a = await connect(process.env.DATABASE_URL!, "pg", 3), b = await connect(process.env.DATABASE_URL!, "pg", 3);
afterAll(async () => { await a.close(); await b.close(); });
const columns = async () => (await a.pool.query<{ c: string }>("select column_name as c from information_schema.columns where table_name = 'messages'")).rows.map((r) => r.c);

describe("the migrations", () => {
  it("two instances starting at once on a new database: each step applied once, both start", async () => {
    const [{ name }] = (await a.db.execute(sql`select current_database() as name`)).rows as { name: string }[];
    expect(name).toMatch(/test/);
    await a.db.execute(sql`drop schema if exists drizzle cascade`);
    await a.db.execute(sql`drop schema public cascade`);
    await a.db.execute(sql`create schema public`);
    await Promise.all([migrate(a.db, "pg"), migrate(b.db, "pg")]);
    const logged = (await a.pool.query<{ n: number }>("select count(*)::int as n from drizzle.__drizzle_migrations")).rows[0].n;
    expect(logged).toBeGreaterThan(40);
    expect(new Set((await a.pool.query<{ hash: string }>("select hash from drizzle.__drizzle_migrations")).rows.map((r) => r.hash)).size).toBe(logged);
  });

  it("the last steps taken back, newest first, and applied again after", async () => {
    expect(await columns()).toContain("by_person");
    expect(await migrateDown(a.db, 14)).toEqual(["0052_russia_sources_only", "0051_drop_posts", "0050_drop_benchmarks", "0049_finance", "0048_closed_at", "0047_billing_ledger", "0046_mail_lang", "0045_registry_watch_dropped", "0044_sanction_details", "0043_command_retention", "0042_connection_switches", "0041_shipment_post_optional", "0040_fx_rub", "0039_messages_people"]);
    expect(await columns()).not.toContain("by_person");
    await migrate(a.db, "pg");
    expect(await columns()).toContain("by_person");
  });
});
