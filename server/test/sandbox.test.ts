import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import type { AuditEntry } from "@core/types";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { allKcUsers, deleteKcUser } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";

// A sandbox (a test deployment, SANDBOX=on): one tester signed in can act through another party's link, recorded as
// who was at the keys. Nowhere else: outside a sandbox, someone signed in at another company only looks.

const PW = "fixture-password-2026";
let off: FastifyInstance, on: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const Off = browsers(() => off, { password: PW, code: () => lastSignCode(pool) });
const On = browsers(() => on, { password: PW, code: () => lastSignCode(pool) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  for (const u of await allKcUsers(config)) if (!u.username.startsWith("service-account-")) await deleteKcUser(config, u.id);
  await loadScenario(pool, "demo", { password: PW, config });
  off = await buildApp(config, pool);
  on = await buildApp({ ...config, SANDBOX: "on" }, pool);
});
afterAll(async () => { await off.close(); await on.close(); await close(); });

describe("a sandbox", () => {
  it("records the admin at the keys when they act through a party's link", async () => {
    const b = new On();
    await b.login("a.grigorieva@sila.ru");
    b.link = "t-0412";
    const r = await b.cmd("submitDocument", ["SF-26-0412", "PL", null, null, null, { number: "NB-PL-26-SBX", packages: 450, grossKg: 10900, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 10900, packages: 450, origin: "" }] }]);
    expect(r.statusCode, r.body).toBe(200);
    const cmd = (await pool.query<{ user_id: string | null; person: string; request: string | null }>("select user_id, person, request from commands where name = 'submitDocument' order by created_at desc limit 1")).rows[0];
    expect(cmd.request).toBe("REQ-0412");
    expect(cmd.user_id).toBe((await pool.query<{ id: string }>("select id from users where lower(email) = 'a.grigorieva@sila.ru'")).rows[0].id);
    const ev = (await pool.query<{ body: { by: { via: string; sandbox?: string } } }>("select body from ledger_events where cmd = 'submitDocument' order by seq desc limit 1")).rows[0];
    expect(ev.body.by).toMatchObject({ via: "link", sandbox: "p-grigorieva" });
  });

  it("lets one tester signed in at a company act through another party's link, recorded at the keys; only in a sandbox", async () => {
    const off1 = new Off();
    await off1.login("e.sokolova@gorizont-trade.ru");
    off1.link = "t-0412";
    const looked = await off1.cmd("submitDocument", ["SF-26-0412", "PL", null, null, null, { number: "NB-PL-26-OFF", packages: 450, grossKg: 10900, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 10900, packages: 450, origin: "" }] }]);
    expect([looked.statusCode, looked.json().error]).toEqual([403, "preview_only"]);
    const b = new On();
    await b.login("e.sokolova@gorizont-trade.ru");
    b.link = "t-0412";
    const r = await b.cmd("submitDocument", ["SF-26-0412", "PL", null, null, null, { number: "NB-PL-26-TST", packages: 450, grossKg: 10900, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 10900, packages: 450, origin: "" }] }]);
    expect(r.statusCode, r.body).toBe(200);
    const ev = (await pool.query<{ body: { by: { via: string; org: string; sandbox?: string } } }>("select body from ledger_events where cmd = 'submitDocument' order by seq desc limit 1")).rows[0];
    expect(ev.body.by).toMatchObject({ via: "link", org: "ningbo", sandbox: "p-sokolova" });
    const audit = (await pool.query<{ data: AuditEntry }>("select data from audit where org = 'ningbo' order by at desc limit 1")).rows[0].data;
    expect(audit.who.en).toMatch(/ · opened by Fatima [^(]+\(Gorizont[^)]*\) in the sandbox$/);
  });
});
