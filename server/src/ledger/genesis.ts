import type { Pool } from "pg";
import { tx } from "../db/q";
import { COLLS } from "../core/rows";
import type { Change } from "../core/persist";
import { appendEvents } from "./events";
import { OPERATOR } from "@core/gov";

// A database that had rows before the ledger existed (reference data loaded earlier) gets one `import` event per
// history recording what was there, so every later change links back to a known start.

const LOCK = 7_317_002;

export async function ensureGenesis(pool: Pool): Promise<number> {
  return tx(pool, async (q) => {
    await q.query("select pg_advisory_xact_lock($1)", [LOCK]);
    if ((await q.query("select 1 from ledger_events limit 1")).rowCount) return 0;
    const changes: Change[] = [];
    for (const coll of COLLS) for (const r of (await q.query<{ id: string; data: unknown }>(`select id, data from ${coll.table} order by id`)).rows) changes.push({ table: coll.table, id: r.id, op: "insert", row: r.data });
    if (!changes.length) return 0;
    return (await appendEvents(q, { at: new Date().toISOString(), cmd: "import", by: { org: OPERATOR, person: "", via: "system" }, changes })).length;
  });
}
