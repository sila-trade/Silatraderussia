import type { Pool } from "pg";
import { execute, systemCaller } from "../core/execute";
import { REMINDED } from "../core/registry";

/** Files to a page of the daily reminders (security finding O4). */
export const REMIND_PAGE = 200;

/**
 * The day's reminders on open files, a page at a time, each page its own command: a round over thousands of files never
 * holds them all at once. The first page also asks companies for their verification papers. Each page runs once a day
 * (its key carries the day and the page); a server that restarts mid-round takes the pages it hadn't.
 */
export async function remindInPages(pool: Pool, day: string, ctx: { publicUrl: string }, size = REMIND_PAGE) {
  const ids = (await pool.query<{ id: string }>(`select id from shipments where ${REMINDED} order by id`)).rows.map((r) => r.id);
  const shipments: string[] = [];
  let pages = 0;
  for (let i = 0; i === 0 || i < ids.length; i += size) {
    const out = await execute(pool, systemCaller("system"), "remindDue", [ids.slice(i, i + size), i === 0], `round:remindDue:${day}:${i / size}`, ctx);
    if (!out.replay) shipments.push(...out.shipments);
    pages++;
  }
  return { files: ids.length, pages, shipments };
}
