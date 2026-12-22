import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { buildApp, logReq } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { kcUser, wipeKcUsers } from "../src/auth/kc-admin";
import { seal } from "../src/auth/crypto";
import { idpCheck } from "../src/auth/kc-session";
import { createSession, endSessionsWith, readSession } from "../src/auth/sessions";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";
import { innOf, ogrnOf } from "./numbers";

// Accounts and sessions, past the happy path: the address changes only after its person signs in again; an account
// nobody confirmed is nobody's; a session that runs out ends at Keycloak too; sign-in tokens never reach the log.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const Browser = browsers(() => app, { password: PW, code: () => lastSignCode(pool) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await wipeKcUsers(config);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool);
});
afterAll(async () => { endSessionsWith(null); await app.close(); await close(); });

const lastMail = async (to: string) => (await pool.query<{ payload: { template: string; data?: { url?: string } } }>(
  "select payload from outbox where kind = 'account' and lower(ref) = lower($1) order by id desc limit 1", [to])).rows[0]?.payload;

describe("changing the sign-in address", () => {
  it("takes signing in again, as the same person, before a link goes to the new address", async () => {
    const b = new Browser();
    expect((await b.login("e.sokolova@gorizont-trade.ru")).ok).toBe(true);
    await b.me();
    const asked = await b.call("POST", "/api/auth/email", { email: "sokolova.new@gorizonttrade.example" });
    expect(asked.statusCode, asked.body).toBe(200);
    expect(await lastMail("sokolova.new@gorizonttrade.example")).toBeUndefined();
    // a wrong password at Keycloak changes nothing
    const start = await b.call("GET", asked.json().reauth);
    expect((await b.throughKeycloak(start.headers.location as string, { username: "e.sokolova@gorizont-trade.ru", password: "not-her-password-1" })).ok).toBe(false);
    expect(await lastMail("sokolova.new@gorizonttrade.example")).toBeUndefined();
    // signed in again: the link goes to the new address, and the account page says so
    const again = await b.call("POST", "/api/auth/email", { email: "sokolova.new@gorizonttrade.example" });
    const r = await b.throughKeycloak((await b.call("GET", again.json().reauth)).headers.location as string, { username: "e.sokolova@gorizont-trade.ru", password: PW });
    expect(r.location).toBe("/account/?email=sent");
    expect((await lastMail("sokolova.new@gorizonttrade.example"))?.template).toBe("emailChange");
    // nothing changed yet
    expect((await pool.query("select email from users where lower(email) = 'e.sokolova@gorizont-trade.ru'")).rowCount).toBe(1);
  });

  it("an address changed at Keycloak alone goes back to Sila's at the next sign-in", async () => {
    const kcId = (await pool.query<{ kc_id: string }>("select kc_id from users where lower(email) = 'orlov@tpartner.ru'")).rows[0]?.kc_id;
    if (!kcId) return;
    await (await import("../src/auth/kc-admin")).setKcEmail(config, kcId, "someone.else@elsewhere.example");
    const b = new Browser();
    // Keycloak signs in by username or e-mail: the changed one still finds the person once
    expect((await b.login("someone.else@elsewhere.example")).ok).toBe(true);
    expect((await kcUser(config, kcId)).email).toBe("orlov@tpartner.ru");
  });
});

describe("an account nobody confirmed", () => {
  it("is taken over by a registration with the same address: the squatter's password and seats go", async () => {
    const reg = (password: string, company: string) => new Browser().call("POST", "/api/auth/register", { consent: true,
      kind: "trading", company: { name: company, cr: ogrnOf(company.length), city: "Russia", email: `info@${company.split(" ")[0].toLowerCase()}.example`, customsCode: innOf(100077) },
      person: { name: "Tatiana Sokolova", role: "Owner", email: "thuraya@thuraya.example" }, password,
    });
    // a trading company registers with its code in Russian customs' system: the one its declarations are filed under
    const noCode = await new Browser().call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name: "No Code Co", cr: "1127746100019", city: "Russia", email: "info@nocode.example", licence: "IL-1" },
      person: { name: "Oleg", role: "", email: "oleg@nocode.example" }, password: "a-long-enough-password-1" });
    expect([noCode.statusCode, noCode.json().error]).toEqual([422, "customs_code_needed"]);
    expect((await reg("squatter-pass-2026-xx", "Squatter Co")).statusCode).toBe(201);
    const squatterSeat = (await pool.query<{ id: string }>("select p.id from people p join users u on u.id = p.user_id where lower(u.email) = 'thuraya@thuraya.example'")).rows[0].id;
    // the owner of the address registers: the same answer, and the account is theirs to confirm from the mailbox
    expect((await reg("owner-pass-2026-yyy", "Zvezda Trading")).statusCode).toBe(201);
    expect((await pool.query("select user_id from people where id = $1", [squatterSeat])).rows[0].user_id).toBeNull();
    const signIn = async (password: string) => { const b = new Browser(); const r = await b.login("thuraya@thuraya.example", password); return r; };
    // unconfirmed, nobody signs in; the squatter's password no longer works at Keycloak at all
    expect((await signIn("squatter-pass-2026-xx")).error ?? "").not.toBe("");
    expect((await lastMail("thuraya@thuraya.example"))?.template).toBe("verify");
  });
});

describe("registering from one address", () => {
  it("a room of companies registers at once from one network (a launch event, a large office): the limit holds off a script, not people", async () => {
    const room = "198.51.100.77";
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) {
      const b = new Browser(); b.ip = room;
      codes.push((await b.call("POST", "/api/auth/register", { consent: true, kind: "broker", company: { name: `Launch Day Brokerage ${i}`, cr: ogrnOf(7700 + i), city: "Russia", email: `info@launch${i}.example`, licence: `CB-LD-${i}`, customsCode: innOf(100200 + i) },
        person: { name: `Owner ${i}`, role: "Owner", email: `owner@launch${i}.example` }, password: `launch-day-pass-2026-${i}` })).statusCode);
    }
    expect(codes).toEqual(Array(12).fill(201));
  });
});

describe("sessions", () => {
  it("a session that ran out ends at Keycloak too", async () => {
    const ended: string[] = [];
    endSessionsWith(async (kc) => { ended.push(kc); });
    const user = (await pool.query<{ id: string }>("select id from users limit 1")).rows[0].id;
    const s = await createSession(pool, user, { mfaDone: true, strict: true });
    await pool.query("update sessions set kc_refresh = 'sealed-refresh', last_seen_at = now() - interval '31 minutes' where id = $1", [s.id]);
    expect(await readSession(pool, s.token)).toBeNull();
    expect(ended).toEqual(["sealed-refresh"]);
    endSessionsWith(null);
  });

  it("a Keycloak token Sila can't open any more ends the session", async () => {
    const check = idpCheck(pool, config);
    expect(await check({ id: "x", kcRefresh: seal("another-secret-entirely-xxxxxxxxxxxxxxx", "kc-refresh", "t"), kcCheckedAt: null })).toBe(false);
  });

  it("signing out ends Sila's session even when Keycloak can't be reached", async () => {
    const b = new Browser();
    expect((await b.login("e.sokolova@gorizont-trade.ru")).ok).toBe(true);
    await b.me();
    // a refresh token sealed under another key: Keycloak's half fails, Sila's still ends
    await pool.query("update sessions set kc_refresh = $1", [seal("another-secret-entirely-xxxxxxxxxxxxxxx", "kc-refresh", "t")]);
    expect((await b.call("POST", "/api/auth/logout")).statusCode).toBe(200);
    expect((await b.call("GET", "/api/auth/me")).statusCode).toBe(401);
  });
});

describe("the request log", () => {
  it("keeps a request's path and the names of its query values, never the values", () => {
    expect(logReq({ method: "GET", url: "/request/?t=SECRET-TOKEN&lang=ar", ip: "1.2.3.4" })).toEqual({ method: "GET", url: "/request/?t=-&lang=-", remoteAddress: "1.2.3.4" });
    expect(JSON.stringify(logReq({ method: "GET", url: "/api/auth/oidc/callback?code=abc&state=def" }))).not.toMatch(/abc|def/);
  });
});
