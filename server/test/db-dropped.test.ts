import { afterAll, beforeAll, expect, it } from "vitest";
import { connect, type Pool } from "../src/db/client";
import { tx } from "../src/db/q";

// A connection the database closes while a transaction holds it (Neon asleep, a restart): the transaction fails, the
// server goes on, and the next query opens a new connection (QA AR-01).

let pool: Pool, admin: Pool, close: () => Promise<void>, closeAdmin: () => Promise<void>;
beforeAll(async () => {
  ({ pool, close } = await connect(process.env.DATABASE_URL!, "pg", 2));
  ({ pool: admin, close: closeAdmin } = await connect(process.env.DATABASE_URL!, "pg", 1));
});
afterAll(async () => { await close(); await closeAdmin(); });

it("a connection killed mid-transaction fails that transaction only", async () => {
  const failed = await tx(pool, async (q) => {
    const { rows } = await q.query<{ pid: number }>("select pg_backend_pid() as pid");
    await admin.query("select pg_terminate_backend($1)", [rows[0].pid]);
    await q.query("select pg_sleep(0.2)");
  }).then(() => false, () => true);
  expect(failed).toBe(true);
  expect((await pool.query<{ one: number }>("select 1 as one")).rows[0].one).toBe(1);
});
