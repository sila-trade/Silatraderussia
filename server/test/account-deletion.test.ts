import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { deleteAccount, deletionAfterReauth } from "../src/auth/account-deletion";
import { createApiKey } from "../src/auth/apikeys";
import { createSession } from "../src/auth/sessions";
import { endedSignIns } from "../src/core/hooks";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// Any account can be deleted (the privacy policy: personal data deleted once the account closes). From the account
// page, after signing in again: every seat the account holds ends, its sign-in, sessions and keys go, and the person's
// name stays on the files' records. Sila's admin deletes one at the person's request the same way. A colleague removed
// by the company's admin loses their sign-in too, once they work nowhere else.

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

/** A user holding these seats, signed in to the first, with its cookie and CSRF token. */
async function account(email: string, people: string[]) {
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [email])).rows[0].id;
  await pool.query("update people set user_id = $1 where id = any($2)", [user, people]);
  const s = await createSession(pool, user, { mfaDone: true, person: people[0] });
  const cookie = `sila_session=${s.token}`;
  const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
  const call = (method: "GET" | "POST", url: string, payload?: unknown) =>
    app.inject({ method, url, payload: payload as never, headers: { cookie, ...(method === "POST" ? { "x-sila-csrf": csrf } : {}) } });
  return { user, session: s.id, call };
}
const person = async (id: string) => (await pool.query<{ left: boolean; email: string | null; user_id: string | null; name: string }>(
  `select "left", coalesce(email, data->>'email', '') as email, user_id, data->'name'->>'en' as name from people where id = $1`, [id])).rows[0];
const userGone = async (id: string) => !(await pool.query("select 1 from users where id = $1", [id])).rowCount;

describe("deleting one's own account", () => {
  it("is refused at once when it would leave a company without an admin, and changes nothing", async () => {
    const sokolova = await account("sokolova@deleting.example", ["p-sokolova"]);
    const r = await sokolova.call("POST", "/api/auth/delete");
    expect(r.statusCode).toBe(409);
    expect(r.json()).toMatchObject({ error: "refused", refused: "admin_first" });
    expect((await person("p-sokolova")).left).toBe(false);
  });

  it("after signing in again, ends every seat the account holds and takes its sign-in, sessions and keys", async () => {
    // one person working at two companies
    const a = await account("volkov@deleting.example", ["p-volkov", "p-lina"]);
    await createApiKey(pool, { userId: a.user, person: "p-volkov", org: "gorizont", name: "Reports", access: "read", days: 90 });
    const asked = await a.call("POST", "/api/auth/delete");
    expect(asked.statusCode, asked.body).toBe(200);
    const reauth = asked.json().reauth as string;
    expect(reauth).toMatch(/^\/api\/auth\/oidc\/reauth\?for=delete&t=/);
    // signing in again, stood in for here (routes/oidc.ts does it after Keycloak)
    const ready = await deletionAfterReauth(pool, a.user, decodeURIComponent(reauth.split("t=")[1]));
    expect(ready).toBeTruthy();
    const done = await a.call("POST", "/api/auth/delete/confirm", { token: ready });
    expect(done.statusCode, done.body).toBe(200);
    for (const id of ["p-volkov", "p-lina"]) expect(await person(id)).toMatchObject({ left: true, email: "", user_id: null });
    expect((await person("p-volkov")).name).not.toBe("");
    expect(await userGone(a.user)).toBe(true);
    expect((await pool.query("select 1 from sessions where user_id = $1", [a.user])).rowCount).toBe(0);
    expect((await pool.query("select 1 from api_keys where user_id = $1 and revoked_at is null", [a.user])).rowCount).toBe(0);
    // what its commands carried goes; their name, company, outcome and time stay (QA AR-11)
    const log = (await pool.query<{ args: unknown; erased_at: string | null }>("select args, erased_at from commands where user_id = $1", [a.user])).rows;
    expect(log.length).toBeGreaterThan(0);
    expect(log.every((r) => r.erased_at && JSON.stringify(r.args) === '{"erased":true}')).toBe(true);
    expect((await a.call("GET", "/api/auth/me")).statusCode).toBe(401);
    // the token works once, and only for that session
    expect((await a.call("POST", "/api/auth/delete/confirm", { token: ready })).statusCode).toBe(401);
  });

  it("takes a ready token only in the session that signed in again", async () => {
    const a = await account("kozlova@deleting.example", ["p-kozlova"]);
    const asked = await a.call("POST", "/api/auth/delete");
    const ready = await deletionAfterReauth(pool, a.user, decodeURIComponent((asked.json().reauth as string).split("t=")[1]));
    const other = await createSession(pool, a.user, { mfaDone: true, person: "p-kozlova" });
    const oc = `sila_session=${other.token}`;
    const ocsrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie: oc } })).json().csrf;
    const r = await app.inject({ method: "POST", url: "/api/auth/delete/confirm", payload: { token: ready }, headers: { cookie: oc, "x-sila-csrf": ocsrf } });
    expect(r.statusCode).toBe(410);
    expect((await person("p-kozlova")).left).toBe(false);
  });
});

describe("Sila deleting someone's account at their request", () => {
  it("ends every seat with the reason on Sila's log, on the same terms", async () => {
    const grigorieva = await account("grigorieva@deleting.example", ["p-grigorieva"]);
    const popov = await account("popov@deleting.example", ["p-popov"]);
    const r = await grigorieva.call("POST", "/api/admin/people/delete", { person: "p-popov", reason: "Asked by e-mail" });
    expect(r.statusCode, r.body).toBe(200);
    expect(await person("p-popov")).toMatchObject({ left: true, email: "" });
    expect(await userGone(popov.user)).toBe(true);
    const log = (await pool.query("select 1 from audit where data->'what'->>'en' like 'Deleted Nikolay%account%Asked by e-mail'")).rowCount;
    expect(log).toBe(1);
    const refused = await grigorieva.call("POST", "/api/admin/people/delete", { person: "p-orlov", reason: "Asked" });
    expect(refused.json()).toMatchObject({ refused: "admin_first" });
    // nobody else's to ask
    const other = await account("smirnov@deleting.example", ["p-smirnov"]);
    expect((await other.call("POST", "/api/admin/people/delete", { person: "p-slebedev", reason: "x" })).statusCode).toBe(403);
  });
});

describe("a colleague removed by the company's admin", () => {
  it("loses the sign-in once they work nowhere else", async () => {
    const orlov = await account("orlov@deleting.example", ["p-orlov"]);
    const kozlova = (await pool.query<{ user_id: string }>("select user_id from people where id = 'p-kozlova'")).rows[0].user_id;
    const r = await orlov.call("POST", "/api/commands/removeMember", { args: ["p-kozlova"], key: `remove-p-mona-${Date.now()}` });
    expect(r.statusCode, r.body).toBe(200);
    expect(await person("p-kozlova")).toMatchObject({ left: true, email: "" });
    expect(await userGone(kozlova)).toBe(true);
  });
});

describe("a sign-in whose every seat ended before it went with the last", () => {
  it("goes in the daily round; one with a seat left stays", async () => {
    const old = await account("officer@deleting.example", ["p-ivanova"]);
    const both = await account("two@deleting.example", ["p-petrov", "p-vasiliev"]);
    // seats ended the old way, the sign-in left behind
    await pool.query(`update people set "left" = true where id in ('p-ivanova', 'p-vasiliev')`);
    expect(await endedSignIns(pool, undefined)).toBeGreaterThanOrEqual(1);
    expect(await userGone(old.user)).toBe(true);
    expect((await person("p-ivanova")).user_id).toBeNull();
    expect(await userGone(both.user)).toBe(false);
    expect(await endedSignIns(pool, undefined)).toBe(0);
  });
});

describe("an account that never held a seat", () => {
  it("goes whole: the sign-in, its sessions, its unused links and its keys (the gap audit of 7 November: no test reached it)", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('none@deleting.example', 'None', now()) returning id")).rows[0].id;
    await createSession(pool, user, { mfaDone: true });
    await pool.query("insert into auth_tokens (id, purpose, user_id, expires_at) values ($1, 'verify', $2, now() + interval '1 day')", ["f".repeat(64), user]);
    await createApiKey(pool, { userId: user, person: "p-volkov", org: "gorizont", name: "Old", access: "read", days: 30 });
    await deleteAccount(pool, loadConfig(), user);
    expect(await userGone(user)).toBe(true);
    expect((await pool.query("select 1 from sessions where user_id = $1", [user])).rowCount).toBe(0);
    expect((await pool.query("select 1 from auth_tokens where user_id = $1 and used_at is null", [user])).rowCount).toBe(0);
    expect((await pool.query("select 1 from api_keys where user_id = $1 and revoked_at is null", [user])).rowCount).toBe(0);
  });
});
