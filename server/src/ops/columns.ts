import type { Pool } from "pg";
import { agencyLive } from "@core/agency";
import type { Org, Shipment } from "@core/types";

// A column written from the rules on every save, filled on start for the files saved before it existed (a file isn't
// changed by it: no version, no history).

/** Each file's agencies still acting on it (core/rows.ts): the files with agencies that don't say yet. */
export async function fillAgenciesLive(pool: Pool): Promise<number> {
  const orgs = new Map((await pool.query<{ id: string; data: Org }>("select id, data from orgs where kind = 'agency'")).rows.map((r) => [r.id, { ...r.data, id: r.id }]));
  let n = 0;
  for (;;) {
    const { rows } = await pool.query<{ id: string; data: Shipment; agency_orgs: string[] }>("select id, data, agency_orgs from shipments where agencies_live is null order by id limit 200");
    if (!rows.length) return n;
    for (const r of rows) {
      const live = r.agency_orgs.filter((id) => orgs.has(id) && agencyLive(r.data, orgs.get(id)!));
      await pool.query("update shipments set agencies_live = $2 where id = $1 and agencies_live is null", [r.id, live]);
    }
    n += rows.length;
  }
}
