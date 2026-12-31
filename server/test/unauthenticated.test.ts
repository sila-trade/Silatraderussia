import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { testDatabase } from "../src/routes/test";
import { testRealm, wipeKcUsers } from "../src/auth/kc-admin";
import { freshDb } from "./db";

// Every route of the API, asked by someone with no session and no link: nothing but what is public by design answers,
// and nothing answers with an error of the server's own. The routes are read from the server itself, so a route added
// later is swept too, and has to be named here if it is meant to be public.

/** Public by design: health, Sila Verify and the ledger's proofs, the EAEU tariff (public data, rate-limited), sign-in's
 * own steps, DCSA's endpoints (each request is checked by its signature), the public eBL page, the contact form and the operator of personal data the policy names. */
const PUBLIC = [
  /^\/api\/ref\/tariff(\/|$)/,
  /^\/api\/health/, /^\/api\/verify/, /^\/api\/ledger\/(proof|event|chain|batches)/, /^\/api\/auth\//, /^\/api\/dcsa\//, /^\/v\d\//,
  /^\/api\/ebl\//, /^\/api\/contact/, /^\/api\/operator$/, /^\/api\/link\//, /^\/api\/sign\/idp\/done/,
];

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent" }, pool);
  await app.ready();
});
afterAll(async () => { await app.close(); await close(); });

/** Every route the server holds, with its methods, from Fastify's own listing. */
function routes(): { method: string; url: string }[] {
  const out: { method: string; url: string }[] = [];
  for (const line of app.printRoutes({ commonPrefix: false }).split("\n")) {
    const m = /(\/\S*) \(([A-Z, ]+)\)/.exec(line);
    if (!m) continue;
    for (const method of m[2].split(",").map((x) => x.trim()).filter((x) => x !== "HEAD" && x !== "OPTIONS")) out.push({ method, url: m[1] });
  }
  return out;
}

describe("the API, asked by no one", () => {
  it("refuses every route that isn't public, and fails on none", async () => {
    // a test build's own routes (refused in production) reset the data: not called
    const all = routes().filter((r) => (r.url.startsWith("/api/") || /^\/v\d\//.test(r.url)) && !r.url.startsWith("/api/test/"));
    expect(all.length).toBeGreaterThan(50);
    const answered: string[] = [], broke: string[] = [];
    for (const r of all) {
      const url = r.url.replace(/:[^/]+/g, "x").replace(/\*$/, "x");
      const res = await app.inject({ method: r.method as "GET", url, ...(r.method === "GET" ? {} : { payload: {} }) });
      if (res.statusCode >= 500 && res.statusCode !== 503) broke.push(`${r.method} ${r.url} → ${res.statusCode} ${res.body.slice(0, 120)}`);
      if (res.statusCode < 300 && !PUBLIC.some((p) => p.test(r.url))) answered.push(`${r.method} ${r.url} → ${res.statusCode}`);
    }
    expect(answered, "answered with no session").toEqual([]);
    expect(broke, "failed on its own").toEqual([]);
  });
  it("a test build's own routes answer only with the secret it was started with, as if not there (QA SEC-20)", async () => {
    const mail = (secret?: string) => app.inject({ method: "GET", url: "/api/test/mail?to=x@sila.example", headers: secret === undefined ? {} : { "x-sila-test": secret } });
    expect([(await mail()).statusCode, (await mail("guess-guess-guess-guess")).statusCode, (await mail(loadConfig().TEST_ROUTES_SECRET)).statusCode]).toEqual([404, 404, 200]);
    expect(() => loadConfig({ ...process.env, TEST_ROUTES: "true", TEST_ROUTES_SECRET: "" })).toThrow(/TEST_ROUTES_SECRET/);
    // and its reset empties only a database named for tests or development, never a stack's working one
    expect(["sila_test", "sila_live", "sila_scenario", "sila_load_test", "sila_dev", "sila", "sila_production", "sila_ru"].map(testDatabase))
      .toEqual([true, true, true, true, true, false, false, false]);
    // nor the sign-ins of a realm not named for tests: the reset refuses, the tests' wipe too
    expect(["sila_test", "sila_live", "sila_dev", "sila"].map(testRealm)).toEqual([true, true, true, false]);
    await expect(wipeKcUsers({ ...loadConfig(), KEYCLOAK_REALM: "sila" })).rejects.toThrow(/refusing to delete the users of realm sila/);
  });
});
