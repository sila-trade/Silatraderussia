import type { Pool } from "pg";
import type { State } from "@core/types";
import { COLLS, emptyState, rowsOf } from "../src/core/rows";

/** Everything in the database, as the rules' State. */
export async function dbState(pool: Pool): Promise<State> {
  const st = emptyState();
  for (const c of COLLS) {
    const { rows } = await pool.query<{ id: string; data: unknown }>(`select id, data from ${c.table}`);
    for (const r of rows) {
      if (c.shape === "record") (st[c.key] as Record<string, unknown>)[r.id] = r.data;
      // (a collection a State may lack, as the fee's journal, starts when its first row comes: as the slice does, slice.ts put)
      else ((st[c.key] ??= [] as never) as unknown[]).push(r.data);
    }
  }
  return st;
}

/** A State as plain maps by id, so two States compare regardless of array order. */
export function byId(st: State) {
  return Object.fromEntries(COLLS.map((c) => [c.key, Object.fromEntries(rowsOf(st, c))]));
}
