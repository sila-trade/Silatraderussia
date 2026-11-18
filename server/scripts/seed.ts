import { connect } from "../src/db/client";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario, type Scenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";

// Load a scenario into an empty database: `npm run db:seed -- base` (staging and production start here) or
// `npm run db:seed -- demo` with FIXTURE_PASSWORD set to give every demo person a sign-in at Keycloak (never in
// production).
const scenario = (process.argv[2] ?? "base") as Scenario;
if (!["base", "demo"].includes(scenario)) throw new Error("scenario: base or demo");
installServerEnv();
loadTariffFile(tariffPath(process.env.TARIFF_FILE));
const { pool, close } = await connect(process.env.DATABASE_URL!, (process.env.DB_DRIVER ?? "pg") as "pg" | "neon", 2);
const existing = await pool.query("select count(*)::int as n from orgs");
if (existing.rows[0].n > 0) throw new Error("the database already has companies in it: reset it first (npm run db:reset)");
await loadScenario(pool, scenario, { password: process.env.FIXTURE_PASSWORD, config: process.env.FIXTURE_PASSWORD ? loadConfig() : undefined });
console.log(`loaded the ${scenario} scenario${process.env.FIXTURE_PASSWORD && scenario === "demo" ? " with sign-ins" : ""}`);
await close();
