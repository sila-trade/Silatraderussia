import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import type { Db, Pool } from "./client";

/** The SQL migrations in drizzle/: next to the source in development, next to the bundle in production. */
export function migrationsFolder() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const dir of [path.resolve(here, "../../drizzle"), path.resolve(here, "drizzle"), path.resolve(here, "../drizzle")]) if (fs.existsSync(path.join(dir, "meta/_journal.json"))) return dir;
  throw new Error("migrations folder not found");
}

/** the lock every instance's migrations take, so two starting at once never apply the same step twice (AR-07) */
const LOCK = "sila:migrations";

/**
 * Held while `work` runs: a transaction on a connection of its own takes the lock, and keeps it until `work` is done;
 * another instance waits there, then finds the steps applied.
 */
async function locked(pool: Pool, work: () => Promise<void>) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [LOCK]);
    await work();
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
}

const poolOf = (db: Db) => (db as unknown as { $client: Pool }).$client;

/** Apply every migration not applied yet, under the lock. */
export async function migrate(db: Db, driver: "pg" | "neon") {
  const migrationsFolderPath = migrationsFolder();
  await locked(poolOf(db), async () => {
    if (driver === "neon") await migrateNeon(db as never, { migrationsFolder: migrationsFolderPath });
    else await migratePg(db, { migrationsFolder: migrationsFolderPath });
  });
}

/**
 * Take back the last `n` migrations applied, newest first: each one's `drizzle/down/<tag>.sql`, and its line in the log,
 * in one transaction, under the lock (AR-07; the release before is then deployed again). A migration without a down
 * stops it there: from 0039 on each has one (test/migration-safety.test.ts); one that drops data can't be taken back.
 */
export async function migrateDown(db: Db, n = 1): Promise<string[]> {
  const dir = migrationsFolder(), pool = poolOf(db);
  const journal = (JSON.parse(fs.readFileSync(path.join(dir, "meta/_journal.json"), "utf8")) as { entries: { tag: string; when: number }[] }).entries;
  const undone: string[] = [];
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [LOCK]);
    const applied = (await c.query<{ created_at: number }>("select created_at from drizzle.__drizzle_migrations order by created_at desc limit $1", [n])).rows;
    for (const { created_at } of applied) {
      const m = journal.find((e) => e.when === Number(created_at));
      const file = m && path.join(dir, "down", `${m.tag}.sql`);
      if (!file || !fs.existsSync(file)) throw new Error(`migration ${m?.tag ?? created_at} has no down: it can't be taken back`);
      for (const stmt of fs.readFileSync(file, "utf8").split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean)) await c.query(stmt);
      await c.query("delete from drizzle.__drizzle_migrations where created_at = $1", [created_at]);
      undone.push(m.tag);
    }
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
  return undone;
}
