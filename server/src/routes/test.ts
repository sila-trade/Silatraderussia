import { createHash, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import type { Config } from "../config";
import { keycloakOn } from "../auth/accounts";
import { testRealm, wipeKcUsers } from "../auth/kc-admin";
import { createStaff } from "../auth/staff";
import fs from "node:fs";
import { loadScenario, loadState } from "../core/fixtures";
import { latestRates, storeRates } from "../reference/fx";
import { connect } from "../db/client";
import { tx } from "../db/q";
import type { Bus } from "../http/bus";
import type { State } from "@core/types";
/** A database a test reset may empty: one named for tests or a developer's own (sila_test, sila_live, sila_scenario,
 * sila_load_test, sila_dev); never a stack's working one (sila, sila_production). */
export const testDatabase = (name: string) => /(^|_)(test|live|scenario|e2e|dev)(_|$)/.test(name);
/** The append-only evidence: its guards refuse a truncate, a delete or a change; a test reset lifts them for its own database. */
const GUARDED = ["audit", "ledger_events", "ledger_batches", "signatures"];

// Test-only routes, for the end-to-end suite against a live server: put the database back to a scenario, and read the
// last e-mail sent to an address (there is no mailbox in tests). Refused in production (config.ts), and answered only
// with the secret the server was started with (TEST_ROUTES_SECRET, sent as x-sila-test): without it they aren't there.

export function testRoutes(app: FastifyInstance, pool: Pool, config: Config, bus: Bus) {
  if (!config.TEST_ROUTES || config.NODE_ENV === "production") return;
  // (QA SEC-20: a test server anyone could reach was wiped, and its sign-in links read, by one request)
  const digest = (v: string) => createHash("sha256").update(v).digest();
  const secret = digest(config.TEST_ROUTES_SECRET ?? "");
  app.addHook("onRequest", async (req, reply) => {
    if (!req.url.startsWith("/api/test/") || timingSafeEqual(digest(String(req.headers["x-sila-test"] ?? "")), secret)) return;
    reply.code(404).send({ error: "not_found" });
    return reply;
  });
  // (`state`: a whole state a walk saved at a step, for reviewing each party's screens on that file as it stood)
  app.post("/api/test/reset", { bodyLimit: 32 * 1024 * 1024 }, async (req, reply) => {
    // The reset empties the database it serves and deletes every sign-in at its Keycloak, so it runs only on a database
    // named for tests or a developer's own (testDatabase), as test/db.ts freshDb does: a stack that
    // holds real work, started with the test routes on by mistake, refuses it (the audit, on the developers' report of
    // 8 December 2026: one live run against such a stack wiped its database and its users)
    const [{ name }] = (await pool.query<{ name: string }>("select current_database() as name")).rows;
    if (!testDatabase(name)) return reply.code(409).send({ error: "not_a_test_database", message: `refusing to reset ${name}: the test reset runs on a database named for tests or development (*_test, *_live, *_scenario, *_dev)` });
    if (keycloakOn(config) && !testRealm(config.KEYCLOAK_REALM)) return reply.code(409).send({ error: "not_a_test_realm", message: `refusing to reset realm ${config.KEYCLOAK_REALM}: the test reset deletes the sign-ins of a realm named for tests or development only (*_test, *_live, *_scenario, *_dev)` });
    const b = z.object({
      scenario: z.enum(["base", "demo"]).default("demo"), password: z.string().min(12).optional(), state: z.record(z.string(), z.unknown()).optional(),
      // a Sila staff account, as `npm run admin:create` makes one (what production starts from with the base scenario)
      staff: z.object({ email: z.string().email(), name: z.string().min(1), username: z.string().optional(), password: z.string().min(12) }).optional(),
    }).parse(req.body ?? {});
    // the reference data stays (the tariff, and what the feeds brought in: exchange rates, import prices): it is what
    // production starts from too, not part of a scenario, and a feed fills it again only on its next day
    const tables = (await pool.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public' and tablename not like 'ref\\_%'")).rows.map((r) => r.tablename);
    // the evidence's guards are lifted for this one transaction, by the schema's owner (where the app serves under its
    // own login, which can't)
    const owner = config.TEST_RESET_DATABASE_URL ? await connect(config.TEST_RESET_DATABASE_URL, "pg", 1) : null;
    try {
      // (a viewer's read in progress may hold one table while it waits for another the wipe already took: Postgres
      // then drops the wipe as a deadlock, release run 270; it is made again once that read is done)
      for (let attempt = 1; ; attempt++) {
        try {
          await tx(owner?.pool ?? pool, async (c) => {
            for (const t of GUARDED) await c.query(`alter table "${t}" disable trigger user`);
            await c.query(`truncate ${tables.map((t) => `"${t}"`).join(", ")} restart identity`);
            for (const t of GUARDED) await c.query(`alter table "${t}" enable trigger user`);
          });
          break;
        } catch (e) {
          if ((e as { code?: string }).code !== "40P01" || attempt >= 5) throw e;
          await new Promise((r) => setTimeout(r, 250 * attempt));
        }
      }
      await (owner?.pool ?? pool).query("alter sequence file_seq restart with 1001");
    } finally { await owner?.close(); }
    // and every sign-in at Keycloak, but Sila's own clients' service accounts
    if (keycloakOn(config)) await wipeKcUsers(config);
    if (b.state) await loadState(pool, b.state as unknown as State, { password: b.password, config, accounts: true });
    else await loadScenario(pool, b.scenario, { password: b.password, config });
    if (b.staff) await createStaff(pool, config, b.staff);
    // a test database the Bank of Russia's feed doesn't fill (FX_RATES off) takes one day's table of the bank's from the
    // fixture, so a live run's declaration sheet estimates the duty in roubles as production's does
    if (!(await latestRates(pool))) await storeRates(pool, fs.readFileSync(new URL("../../test/fixtures/fx/XML_daily.xml", import.meta.url), "utf8"));
    // what was read before is read again (http/kept.ts)
    bus.publish({ orgs: ["*"], shipments: [], quiet: true });
    return { ok: true };
  });
  // the newest e-mail to an address (`all`: the last fifty, newest first)
  app.get("/api/test/mail", async (req) => {
    const q = req.query as { to?: string; all?: string };
    const to = String(q.to ?? "").toLowerCase();
    const { rows } = await pool.query<{ payload: { rendered?: { text: string; subject: string } }; status: string }>(
      `select payload, status from outbox where lower(coalesce(payload->>'to', payload->'rendered'->>'to', '')) = $1 order by id desc limit ${q.all ? 50 : 1}`, [to]);
    return q.all ? rows : rows[0] ?? null;
  });
}
