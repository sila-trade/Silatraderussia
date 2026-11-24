import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { drainOutbox, queueMail } from "../src/mail/outbox";
import { freshDb } from "./db";

// Sila's admin sees the last e-mails, or those to one address: when, what, and whether each went, and why not. In a
// sandbox, the e-mail itself, its links in it, as the sandbox keeps them; elsewhere the links are gone once it is out.

let pool: Pool, close: () => Promise<void>;
let admin = "", trader = "";
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  const seat = async (email: string, person: string) => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, 'x', now()) returning id", [email])).rows[0].id;
    await pool.query("update people set user_id = $1 where id = $2", [user, person]);
    return `sila_session=${(await createSession(pool, user, { mfaDone: true, person })).token}`;
  };
  admin = await seat("grigorieva@mail-view.example", "p-grigorieva");
  trader = await seat("orlov@mail-view.example", "p-orlov");
});
afterAll(async () => { await close(); });

describe("the admin's view of Sila's e-mail", () => {
  it("lists each e-mail to an address with whether it went; the e-mail itself only in a sandbox", async () => {
    const config = loadConfig({ ...process.env, MAIL_TRANSPORT: "log", SANDBOX: "on", TEST_ROUTES: "false" });
    await queueMail(pool, "friend@brokerage.ru", "verify", { url: "https://sila.example/verify-email/?t=abc", name: "Pavel" });
    await queueMail(pool, "someone@else.ru", "verify", { url: "https://sila.example/verify-email/?t=def", name: "Natalia" });
    await drainOutbox(pool, config, quiet);
    // one no mailbox can have, kept and never sent
    await pool.query("insert into outbox (kind, payload, status) values ('account', $1, 'skipped')", [{ to: "chen@ningbo.example", rendered: { to: "chen@ningbo.example", subject: "Confirm your e-mail address", text: "…" } }]);

    const sandbox = await buildApp({ ...config, LOG_LEVEL: "silent" }, pool);
    const get = (to: string, cookie = admin) => sandbox.inject({ method: "GET", url: `/api/admin/mail/recent?to=${encodeURIComponent(to)}`, headers: { cookie } });
    const friend = (await get("FRIEND@")).json();
    expect(friend).toHaveLength(1);
    expect(friend[0]).toMatchObject({ status: "sent", to: "friend@brokerage.ru" });
    expect(friend[0].subject).toMatch(/^Confirm your e-mail address/);
    expect(friend[0].text).toContain("https://sila.example/verify-email/?t=abc");
    expect((await get("ningbo")).json()[0]).toMatchObject({ status: "skipped", example: true });
    expect((await get("")).json()).toHaveLength(3);
    // a wildcard is a character like any other
    expect((await get("%")).json()).toEqual([]);
    // Sila's admin only
    expect((await get("", trader)).statusCode).toBe(403);
    await sandbox.close();

    const live = await buildApp({ ...config, SANDBOX: "off", LOG_LEVEL: "silent" }, pool);
    const row = (await live.inject({ method: "GET", url: "/api/admin/mail/recent?to=friend", headers: { cookie: admin } })).json()[0];
    expect(row).toMatchObject({ status: "sent", to: "friend@brokerage.ru" });
    expect(row.text).toBeUndefined();
    await live.close();
  });
});
