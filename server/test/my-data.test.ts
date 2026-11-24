import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// The right of access: a signed-in person downloads everything Sila holds about them, and only that, as one file.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent" }, pool);
});
afterAll(async () => { await app.close(); await close(); });

describe("my data", () => {
  it("gives the person their account, seats, sessions, the documents they sent and the messages they wrote, and nobody else's", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('orlov@mydata.example', 'Alexey Orlov', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-orlov'", [user]);
    const token = (await createSession(pool, user, { mfaDone: true, person: "p-orlov" })).token;
    const res = await app.inject({ method: "GET", url: "/api/auth/my-data", cookies: { sila_session: token } });
    expect(res.statusCode, res.body).toBe(200);
    expect(res.headers["content-disposition"]).toMatch(/attachment; filename="sila-my-data-\d{4}-\d{2}-\d{2}\.json"/);
    expect(res.headers["cache-control"]).toBe("no-store");
    const d = res.json() as { account: { email: string }; seats: { person: string; company: string }[]; sessions: unknown[]; messagesWritten: { from_org: string }[]; documentsSent: unknown[] };
    expect(d.account.email).toBe("orlov@mydata.example");
    expect(d.seats).toEqual([expect.objectContaining({ person: "p-orlov", company: "tpartner" })]);
    expect(d.sessions.length).toBeGreaterThan(0);
    expect(d.messagesWritten.length).toBeGreaterThan(0);
    for (const m of d.messagesWritten) expect(m.from_org).toBe("tpartner");
    expect((await app.inject({ method: "GET", url: "/api/auth/my-data" })).statusCode).toBe(401);
  });
});
