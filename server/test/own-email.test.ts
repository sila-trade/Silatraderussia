import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { emailChangeAfterReauth } from "../src/auth/email-change";
import { createSession, csrfFor } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// A person's e-mail is theirs alone: they ask for a new one from their account and sign in again (an open browser isn't
// them), it changes only once the link sent to the new address is opened, and then it is what Sila writes to at every
// company they work for. The old address can take the account back for a week. Nobody else sets it.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = { ...loadConfig(), LOG_LEVEL: "silent" as const };
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

const lastMail = async (to: string) => (await pool.query<{ payload: { template: string; data: { url?: string; to?: string } } }>(
  "select payload from outbox where kind = 'account' and ref = $1 order by id desc limit 1", [to])).rows[0]?.payload;
const person = async (id: string) => (await pool.query<{ data: { email: string } }>("select data from people where id = $1", [id])).rows[0].data;

describe("a person's own e-mail", () => {
  it("changes once the new address is confirmed, on the account and at their company, and the old address hears of it", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('orlov@own.example', 'Alexey Orlov', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-orlov'", [user]);
    const s = await createSession(pool, user, { mfaDone: true, person: "p-orlov" });
    const post = (url: string, body: unknown) => app.inject({ method: "POST", url, payload: body as object, cookies: { sila_session: s.token }, headers: { "x-sila-csrf": csrfFor(config.APP_SECRET, s.id) } });

    expect((await post("/api/auth/email", { email: "orlov@own.example" })).json()).toMatchObject({ error: "same_email" });
    const asked = await post("/api/auth/email", { email: "Orlov.New@Own.Example" });
    expect(asked.statusCode, asked.body).toBe(200);
    // first the person signs in again: until then nothing goes to the new address
    const reauth = asked.json().reauth as string;
    expect(reauth).toMatch(/^\/api\/auth\/oidc\/reauth\?t=/);
    expect(await lastMail("orlov.new@own.example")).toBeUndefined();
    // signed in again (routes/oidc.ts): the link goes out
    expect(await emailChangeAfterReauth(pool, config, user, new URL(reauth, "http://x").searchParams.get("t")!)).toBe("sent");
    // nothing changes until the link is opened
    expect((await pool.query("select email from users where id = $1", [user])).rows[0].email).toBe("orlov@own.example");
    const mail = await lastMail("orlov.new@own.example");
    expect(mail.template).toBe("emailChange");
    const token = new URL(mail.data.url!).searchParams.get("change")!;

    const done = await app.inject({ method: "POST", url: "/api/auth/email/confirm", payload: { token } });
    expect(done.statusCode, done.body).toBe(200);
    expect((await pool.query("select email from users where id = $1", [user])).rows[0].email).toBe("orlov.new@own.example");
    expect((await person("p-orlov")).email).toBe("orlov.new@own.example");
    const told = await lastMail("orlov@own.example");
    expect(told).toMatchObject({ template: "emailChanged", data: { to: "orlov.new@own.example" } });
    // the link works once
    expect((await app.inject({ method: "POST", url: "/api/auth/email/confirm", payload: { token } })).statusCode).toBe(410);

    // it wasn't them: the old address takes the account back, every session ends, a reset link goes there
    const revert = new URL(told.data.url!).searchParams.get("revert")!;
    const back = await app.inject({ method: "POST", url: "/api/auth/email/revert", payload: { token: revert } });
    expect(back.statusCode, back.body).toBe(200);
    expect((await pool.query("select email from users where id = $1", [user])).rows[0].email).toBe("orlov@own.example");
    expect((await person("p-orlov")).email).toBe("orlov@own.example");
    expect((await pool.query("select count(*)::int as n from sessions where user_id = $1", [user])).rows[0].n).toBe(0);
    // (the e-mail says to set one now, never that it may be ignored: whoever changed the address may know the password)
    expect(await lastMail("orlov@own.example")).toMatchObject({ template: "reset", data: { back: true } });
    expect((await app.inject({ method: "POST", url: "/api/auth/email/revert", payload: { token: revert } })).statusCode).toBe(410);
  });

  it("only the newest link works: an earlier change or reset ends when a newer one is asked for", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('hind@own.example', 'Hind', now()) returning id")).rows[0].id;
    const s = await createSession(pool, user, { mfaDone: true });
    const post = (body: unknown) => app.inject({ method: "POST", url: "/api/auth/email", payload: body as object, cookies: { sila_session: s.token }, headers: { "x-sila-csrf": csrfFor(config.APP_SECRET, s.id) } });
    const t = async (email: string) => new URL((await post({ email })).json().reauth, "http://x").searchParams.get("t")!;
    const first = await t("hind.typo@own.example"), second = await t("hind.right@own.example");
    expect(await emailChangeAfterReauth(pool, config, user, first)).toBe("expired");
    expect(await emailChangeAfterReauth(pool, config, user, second)).toBe("sent");
    // and someone else's pending address is never spent by another person
    const other = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('popova@own.example', 'Nina Popova', now()) returning id")).rows[0].id;
    expect(await emailChangeAfterReauth(pool, config, other, await t("hind.again@own.example"))).toBe("expired");
  });

  it("never becomes another account's address, and says the same as for any other", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('lebedeva@own.example', 'Irina Lebedeva', now()) returning id")).rows[0].id;
    await pool.query("insert into users (email, name, email_verified_at) values ('taken@own.example', 'Taken', now())");
    const s = await createSession(pool, user, { mfaDone: true });
    const r = await app.inject({ method: "POST", url: "/api/auth/email", payload: { email: "taken@own.example" }, cookies: { sila_session: s.token }, headers: { "x-sila-csrf": csrfFor(config.APP_SECRET, s.id) } });
    expect(r.statusCode).toBe(200);
    expect(await emailChangeAfterReauth(pool, config, user, new URL(r.json().reauth, "http://x").searchParams.get("t")!)).toBe("sent");
    expect(await lastMail("taken@own.example")).toBeUndefined();
  });

  it("is set by no one else: the command is the system's, after the link", async () => {
    const r = await app.inject({ method: "POST", url: "/api/commands/setOwnEmail", payload: { args: ["someone@else.example"], key: "x" } });
    expect(r.statusCode).not.toBe(200);
  });
});
