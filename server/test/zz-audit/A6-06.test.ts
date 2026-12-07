import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp, proxies } from "../../src/app";
import { loadConfig } from "../../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { freshDb } from "../db";

// A6-06: TRUST_PROXY defaults to "true" (config.ts; server/.env.example sets it so too) and production accepts it: every
// X-Forwarded-For hop is trusted, so the address Sila takes for a client is whatever the client writes. The per-address
// limits (link tokens 100 a quarter-hour, password sign-in 20, API keys 30: auth/ratelimit.ts) then limit nothing, and a
// signature's evidence records the address written. SECURITY.md: "never from what the client writes".

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // the app as it starts when TRUST_PROXY isn't set
  const env = { ...process.env };
  delete env.TRUST_PROXY;
  app = await buildApp({ ...loadConfig(env), LOG_LEVEL: "silent" as const }, pool);
});
afterAll(async () => { await app.close(); await close(); });

describe("A6-06: the client's address is never what the client writes", () => {
  it("in production, an unset TRUST_PROXY trusts no X-Forwarded-For the client wrote", async () => {
    // 110 guesses at request links, each with an X-Forwarded-For of its own: none is held back
    const codes: Record<number, number> = {};
    for (let i = 0; i < 110; i++) {
      const r = await app.inject({ method: "GET", url: "/api/state", headers: { "x-sila-link": `guess-${i}`, "x-forwarded-for": `198.51.100.${i}` } });
      codes[r.statusCode] = (codes[r.statusCode] ?? 0) + 1;
    }
    console.log(`A6-06: 110 link guesses with a written X-Forwarded-For each: ${JSON.stringify(codes)}`);

    const prod = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", CLAMAV: "off",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    let trust: ReturnType<typeof proxies> | "refused";
    try { trust = proxies(loadConfig(prod).TRUST_PROXY); } catch (e) { trust = /TRUST_PROXY/.test((e as Error).message) ? "refused" : (() => { throw e; })(); }
    expect(trust).not.toBe(true);
    expect(codes[429] ?? 0).toBeGreaterThan(0);
  });
});
