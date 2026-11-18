import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import type { Db } from "./client";

/** The SQL migrations in drizzle/: next to the source in development, next to the bundle in production. */
export function migrationsFolder() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const dir of [path.resolve(here, "../../drizzle"), path.resolve(here, "drizzle"), path.resolve(here, "../drizzle")]) if (fs.existsSync(path.join(dir, "meta/_journal.json"))) return dir;
  throw new Error("migrations folder not found");
}

/** Apply every migration not applied yet (a lock in Postgres keeps two instances from racing). */
export async function migrate(db: Db, driver: "pg" | "neon") {
  const migrationsFolderPath = migrationsFolder();
  if (driver === "neon") await migrateNeon(db as never, { migrationsFolder: migrationsFolderPath });
  else await migratePg(db, { migrationsFolder: migrationsFolderPath });
}
