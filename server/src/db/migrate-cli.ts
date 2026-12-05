import { connect } from "./client";
import { migrate, migrateDown } from "./migrate";
import { grantApp } from "./roles";

// The migrations, under the login that owns the schema. With APP_DB_ROLE, the app's own login is then granted its
// rights on what the migrations made (db/roles.ts): the app server runs under that login with MIGRATE_ON_START=false.
// `--down N`: the last N migrations taken back, before the release before is deployed again (db/migrate.ts).
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const driver = (process.env.DB_DRIVER ?? "pg") as "pg" | "neon";
const { db, pool, close } = await connect(url, driver, 2);
const down = process.argv.indexOf("--down");
if (down >= 0) {
  console.log(`migrations taken back: ${(await migrateDown(db, Number(process.argv[down + 1] ?? 1))).join(", ") || "none"}`);
} else {
  await migrate(db, driver);
  console.log("migrations applied");
  const role = process.env.APP_DB_ROLE;
  if (role) { await grantApp(pool, role); console.log(`rights granted to ${role}`); }
}
await close();
