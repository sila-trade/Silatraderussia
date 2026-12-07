import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { opsStatus, type Jobs } from "../src/ops/status";
import { SOURCES } from "../src/regulation/sources";
import { freshDb } from "./db";

// Sila's admin's monitoring page with every background job on, as Production runs them (the ledger anchored, the
// sanctions lists, the valuation benchmarks, the exchange rates, the government sources and due diligence on every
// party), and the admin's pages on e-mail and the public chain. Their queries ran nowhere before (the gap audit of 7
// November): each now reads the tables as the jobs leave them.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = { ...loadConfig(), LOG_LEVEL: "silent" as const };
const ALL: Jobs = { anchoring: true, screening: true, benchmarks: true, fx: true, screeningHours: 24, regulationHours: 168, diligenceDays: 30 };

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

async function seat(email: string, person: string) {
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [email])).rows[0].id;
  await pool.query("update people set user_id = $1 where id = $2", [user, person]);
  const s = await createSession(pool, user, { mfaDone: true, person });
  const cookie = `sila_session=${s.token}`;
  const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
  const call = (url: string) => app.inject({ method: "GET", url, headers: { cookie } });
  call.post = (url: string, payload: object = {}) => app.inject({ method: "POST", url, payload, headers: { cookie, "x-sila-csrf": csrf } });
  return call;
}

describe("the monitoring page, every job on", () => {
  it("reads each job's table: what waits for its anchor, a list that failed, the prices, the sources, the parties checked", async () => {
    // the ledger: a batch built two hours ago still waiting for its anchor, one anchored before it
    await pool.query(`insert into ledger_batches (n, root, prev, size, first_seq, last_seq, built_at, state, anchored_at) values
      (1, 'r1', 'p0', 1, 1, 1, now() - interval '3 hours', 'anchored', now() - interval '170 minutes'), (2, 'r2', 'r1', 1, 2, 2, now() - interval '2 hours', 'sent', null)`);
    // the sanctions lists: four read this morning, OFAC's last fetch failed
    // (the lists the deployment screens against, Russia's: RC-10)
    for (const id of ["rfm", "un", "pp851"])
      await pool.query("insert into sanction_lists (id, url, checked_at, error) values ($1, $2, now() - interval '1 hour', $3) on conflict (id) do update set checked_at = excluded.checked_at, error = excluded.error",
        [id, `https://lists.example/${id}`, id === "rfm" ? "HTTP 503" : null]);
    // the prices: one answered, one with none on Comtrade, one failing for two days
    await pool.query(`insert into ref_benchmarks (key, hs6, origin, usd_kg, fetched_at, checked_at, error, failed_since) values
      ('940542:CN', '940542', 'CN', 4.2, now() - interval '3 days', now() - interval '1 hour', null, null),
      ('851712:VN', '851712', 'VN', null, now() - interval '3 days', now() - interval '1 hour', null, null),
      ('020714:BR', '020714', 'BR', null, null, now() - interval '1 hour', 'HTTP 500', now() - interval '2 days')`);
    // the government sources: one read yesterday, one whose read failed; a change waiting for its reviewer
    const read = SOURCES.find((s) => s.id === "fts-news") ?? SOURCES[0], failed = SOURCES.find((s) => s !== read)!;
    await pool.query("insert into reg_sources (id, url, checked_at, error) values ($1, 'https://src.example/a', now() - interval '1 day', null), ($2, 'https://src.example/b', now() - interval '1 day', 'HTTP 404')", [read.id, failed.id]);
    await pool.query("insert into reg_changes (id, data, source, state, at) values ('RC-1', '{}', $1, 'open', now() - interval '5 hours')", [read.id]);
    // due diligence: two parties checked, one of them overdue, and two sources that couldn't be read on its last run
    await pool.query(`insert into diligence_runs (org, input, at, failed) values ('ningbo', 'x', now() - interval '2 days', null), ('gorizont', 'y', now() - interval '70 days', 'media,pep')`);

    const s = await opsStatus(pool, config, ALL);
    const by = Object.fromEntries(s.checks.map((c) => [c.name, c]));
    for (const name of ["ledger:batches", "ledger:anchors", "sanctions:un", "sanctions:rfm", "benchmarks", "reference:fx", `regulation:${read.id}`, `regulation:${failed.id}`,
      "regulation:review", "diligence", "verification", "reference:tariff", "reference:country-risk", "reference:rules", "storage"]) expect(by[name], name).toBeDefined();
    // (three anchor intervals and ten minutes: two hours is stuck)
    expect(by["ledger:anchors"]).toMatchObject({ ok: false });
    expect(by["ledger:anchors"].detail.en).toMatch(/^1 batch waiting for their anchor, oldest built 2 h ago; last anchored 3 h ago$/);
    expect(by["sanctions:un"].ok).toBe(true);
    expect(by["sanctions:rfm"]).toMatchObject({ ok: false, detail: { en: "Checked 60 min ago; last fetch failed: HTTP 503", ru: "Проверено: 60 мин назад; последняя загрузка не удалась: HTTP 503" } });
    expect(by.benchmarks.ok).toBe(false);
    expect(by.benchmarks.detail.en).toMatch(/^1 product and origin priced, 1 with none on Comtrade, 1 failing \(since 2 days ago\)/);
    expect(by["reference:fx"]).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/^Never fetched/) } });
    expect(by[`regulation:${read.id}`].ok).toBe(true);
    expect(by[`regulation:${failed.id}`]).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/last read failed: HTTP 404$/) } });
    expect(by["regulation:review"].detail).toEqual({ en: "1 change waiting for a reviewer, the oldest found 5 h ago", ru: "Изменений ждут проверки: 1, самое раннее найдено 5 ч назад" });
    expect(by.diligence.ok).toBe(false);
    expect(by.diligence.detail.en).toMatch(/^\d+ of \d+ parties checked .*; last run 2 days ago; \d+ waiting for their first check; \d+ overdue; couldn't read last time: media, pep$/);
    expect(s.ok).toBe(false);
  });
});

describe("Sila's admin's pages on e-mail and the chain", () => {
  it("are Sila's admin's alone", async () => {
    const sokolova = await seat("sokolova@ops.example", "p-sokolova");
    for (const url of ["/api/ops", "/api/admin/mail", "/api/admin/chain"]) expect((await sokolova(url)).statusCode, url).toBe(403);
  });
  it("say how e-mail goes out, what waits and the last error; and what the chain holds, with no network connected", async () => {
    const grigorieva = await seat("grigorieva@ops.example", "p-grigorieva");
    await pool.query("insert into outbox (kind, payload, status, last_error) values ('account', $1, 'failed', 'SMTP 550 mailbox unavailable'), ('account', $1, 'pending', null)", [{ to: "a@ops.example", template: "verify", data: {} }]);
    const mail = (await grigorieva("/api/admin/mail")).json();
    expect(mail).toMatchObject({ transport: config.MAIL_TRANSPORT, lastError: "SMTP 550 mailbox unavailable" });
    expect(mail.counts).toMatchObject({ failed: 1, pending: expect.any(Number) });
    const chain = (await grigorieva("/api/admin/chain")).json();
    expect(chain).toMatchObject({ connected: false, contracts: null, relayer: null, acts: { delivery: {}, title: {} }, tokens: 0, companies: 0, keys: { approved: 0, disabled: 0 } });
    const ops = (await grigorieva("/api/ops")).json();
    expect(ops.checks.map((c: { name: string }) => c.name)).toContain("storage");
  });
  it("read the government sources or the sanctions lists again on the admin's word, and say so when that job is off here", async () => {
    const sokolova = await seat("fatima2@ops.example", "p-sokolova"), grigorieva = await seat("mariam2@ops.example", "p-grigorieva");
    for (const url of ["/api/regulation/check", "/api/screening/run"]) expect((await sokolova.post(url)).statusCode, url).toBe(403);
    expect((await sokolova("/api/regulation")).statusCode).toBe(403);
    expect((await grigorieva("/api/regulation")).json()).toMatchObject({ on: false });
    expect((await grigorieva.post("/api/regulation/check")).json()).toMatchObject({ error: "regulation_watch_off" });
    expect((await grigorieva.post("/api/screening/run")).json()).toMatchObject({ error: "screening_off" });
  });
  it("list every source Sila is fed by, where each stands, and switch on the ones Sila reads, for good and on the record (QA RF-06)", async () => {
    const sokolova = await seat("fatima3@ops.example", "p-sokolova"), grigorieva = await seat("mariam3@ops.example", "p-grigorieva");
    expect((await sokolova("/api/admin/connections")).statusCode).toBe(403);
    expect((await sokolova.post("/api/admin/connections/regulation", { on: true })).statusCode).toBe(403);
    const state = async () => Object.fromEntries(((await grigorieva("/api/admin/connections")).json().connections as { id: string; state: string }[]).map((c) => [c.id, c.state]));
    // as the deployment starts them: the watcher and the screening off, the Russian registries waiting for Russia, the rest
    // waiting for access
    expect(await state()).toMatchObject({ regulation: "off", egrul: "waiting-russia", rosfinmonitoring: "off", "fts-statuses": "needs-access", opensanctions: "needs-access" });
    // switched on by the admin: the watcher's page says so and reading it again on the admin's word runs
    expect((await grigorieva.post("/api/admin/connections/regulation", { on: true })).statusCode).toBe(200);
    expect((await grigorieva("/api/regulation")).json()).toMatchObject({ on: true });
    expect((await state()).regulation).not.toBe("off");
    // a source that waits for an agreement can't be switched on
    expect((await grigorieva.post("/api/admin/connections/fts-statuses", { on: true })).json()).toMatchObject({ error: "not_switchable" });
    // and off again, each switch on the audit
    await grigorieva.post("/api/admin/connections/regulation", { on: false });
    expect((await grigorieva("/api/regulation")).json()).toMatchObject({ on: false });
    const audit = (await pool.query<{ what: string }>("select data->'what'->>'en' as what from audit where ws = 'admin' and data->'what'->>'en' like 'Switched%' order by at")).rows.map((r) => r.what);
    expect(audit).toEqual(["Switched on: Official acts and the bodies' pages", "Switched off: Official acts and the bodies' pages"]);
  });
});
