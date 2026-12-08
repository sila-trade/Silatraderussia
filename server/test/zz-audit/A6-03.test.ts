import { spawnSync } from "node:child_process";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../../src/app";
import { loadConfig } from "../../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { sealOldTokens } from "../../src/core/sealed";
import { checkLedger } from "../../src/ledger/check";
import { freshDb } from "../db";

// A6-03: the operators' ledger check (`npm run ledger -- check`, ARCHITECTURE.md §"Operators run"; the check a restore
// is judged by, continuity.md step 3) never installs the key request links are sealed under (core/sealed.ts
// useRowSecret): on a sound database every request and e-mail that carries a sealed link reads "changed since its last
// recorded event", and the script exits 1. The same check inside the server finds nothing.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = { ...loadConfig(), LOG_LEVEL: "silent" as const };

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // the server, as main.ts starts it: its key installed, the links stored before sealed
  app = await buildApp(config, pool);
  while ((await sealOldTokens(pool, 200)) > 0);
});
afterAll(async () => { await app.close(); await close(); });

describe("A6-03: the operators' ledger check passes a sound database", () => {
  it("finds what the server's own check finds: nothing", async () => {
    expect((await checkLedger(pool)).problems).toEqual([]);
    const run = spawnSync("npx", ["tsx", "scripts/ledger.ts", "check"], { cwd: path.resolve(__dirname, "../.."), env: process.env, encoding: "utf8", timeout: 120_000 });
    const problems = (run.stdout ?? "").split("\n").filter((l) => l.startsWith("PROBLEM"));
    console.log(`A6-03: exit ${run.status}; ${problems.length} problems, e.g. ${problems.slice(0, 2).join(" | ")}`);
    expect(problems).toEqual([]);
    expect(run.status).toBe(0);
  });
});
