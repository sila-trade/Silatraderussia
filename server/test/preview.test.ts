import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { allKcUsers, deleteKcUser } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";

// Sila's admin views a customs or agency desk as one of its officers: the files that officer sees, nothing more,
// nothing changed from it, and each viewing on the audit. No one else can.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const B = browsers(() => app, { password: PW, code: () => lastSignCode(pool) });
const AS = { "x-sila-preview": "p-petrov" };
const ids = (r: { json(): { state: { shipments: { id: string }[] } } }) => r.json().state.shipments.map((s) => s.id).sort();

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  for (const u of await allKcUsers(config)) if (!u.username.startsWith("service-account-")) await deleteKcUser(config, u.id);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

describe("viewing a desk as its officer", () => {
  it("is for Sila's admins only", async () => {
    const b = new B();
    expect((await b.login("e.sokolova@gorizont-trade.ru")).ok).toBe(true);
    expect((await b.call("GET", "/api/preview/desks")).json().error).toBe("sila_admins_only");
    expect((await b.call("GET", "/api/state", undefined, AS)).json().error).toBe("sila_admins_only");
  });

  it("lists the desks, and shows one exactly as its officer sees it", async () => {
    const officer = new B();
    expect((await officer.login("m.petrov@customs.gov.ru")).ok).toBe(true);
    const own = await officer.call("GET", "/api/state");
    const admin = new B();
    expect((await admin.login("a.grigorieva@sila.ru")).ok).toBe(true);
    const desks = (await admin.call("GET", "/api/preview/desks")).json().desks as { org: { id: string }; people: { id: string }[] }[];
    expect(desks.find((d) => d.org.id === "fts")?.people.some((p) => p.id === "p-petrov")).toBe(true);
    const seen = await admin.call("GET", "/api/state", undefined, AS);
    expect(seen.statusCode).toBe(200);
    expect(seen.json().me).toEqual({ org: "fts", person: "p-petrov" });
    expect(ids(seen)).toEqual(ids(own));
    // only a customs or agency officer's desk
    expect((await admin.call("GET", "/api/state", undefined, { "x-sila-preview": "p-sokolova" })).json().error).toBe("no_such_desk");
  });

  it("changes nothing, and is on the audit once a sitting", async () => {
    const admin = new B();
    expect((await admin.login("a.grigorieva@sila.ru")).ok).toBe(true);
    const before = (await pool.query("select count(*)::int as n from audit where data->'what'->>'en' like 'Viewed%'")).rows[0].n as number;
    await admin.call("GET", "/api/state", undefined, AS);
    await admin.call("GET", "/api/state", undefined, AS);
    const refused = await admin.call("POST", "/api/commands/viewPack", { args: ["SF-26-0398"] }, AS);
    expect(refused.statusCode).toBe(403);
    expect(refused.json().error).toBe("preview_read_only");
    const after = (await pool.query("select count(*)::int as n from audit where data->'what'->>'en' like 'Viewed%'")).rows[0].n as number;
    expect(after - before).toBe(1);
  });
});
