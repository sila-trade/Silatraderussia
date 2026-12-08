import type { Pool } from "pg";
import { tx, type Q } from "../db/q";
import type { Change } from "./persist";
import { appendEvents } from "../ledger/events";
import { OPERATOR } from "@core/gov";

// Trade records are kept for TRADE_RECORDS_YEARS (5) after the file closes (isms/privacy.md; 152-ФЗ ст. 5 ч. 7, ст. 21
// ч. 4; the decision of 8 December, В-38), then destroyed: the file, its documents, their stored files, links, reviews,
// messages, e-mails and notices, and the eBL platforms' envelopes and requests about its documents. Each row goes with a ledger event that says so (the fingerprints and numbers stay in the
// history, so the ledger still checks); the command log's names and papers were erased long before (COMMAND_LOG_DAYS).

/**
 * When a file closed, as a query reads it: the rules core's fact (engine.ts closedAt), kept on the row as `closed_at`
 * (rows.ts), and never later than the row's last write; null while it is open.
 */
const closedAtOf = (a = "") => `(case when ${a}closed_at is not null then least(${a}closed_at, ${a}updated_at) end)`;
const CLOSED_AT = closedAtOf();

/** The tables whose rows of a file go with it (all recorded in the ledger). */
const OF_FILE = ["docs", "requests", "reviews", "bank_sets", "messages", "mails", "notices"] as const;

/** The files closed this many days ago or longer, the oldest first. */
const closedBefore = (q: Q, days: number, limit: number) =>
  q.query<{ id: string }>(`select id from shipments where ${CLOSED_AT} < now() - make_interval(days => $1) order by ${CLOSED_AT} limit $2`, [days, limit]);

/** How many files reach their retention period within `soon` days, and how many are past it by more than `late` days. */
export async function retentionDue(pool: Pool, years: number, soon = 90, late = 30): Promise<{ soon: number; overdue: number }> {
  const r = (await pool.query<{ soon: number; overdue: number }>(
    `select count(*) filter (where ${CLOSED_AT} < now() - make_interval(days => $1) and ${CLOSED_AT} >= now() - make_interval(days => $2))::int as soon,
            count(*) filter (where ${CLOSED_AT} < now() - make_interval(days => $2))::int as overdue
       from shipments where ${CLOSED_AT} is not null`, [years * 365 - soon, years * 365 + late])).rows[0];
  return r;
}

/** The importers of the files that reach their period within `soon` days: file, importer's address, the day it closed. */
export async function retentionNotices(pool: Pool, years: number, soon = 90): Promise<{ id: string; to: string; closed: string }[]> {
  const at = closedAtOf("s.");
  return (await pool.query<{ id: string; to: string; closed: string }>(
    `select s.id, o.data->>'email' as to, ${at}::date::text as closed from shipments s join orgs o on o.id = s.importer
      where ${at} < now() - make_interval(days => $1) and coalesce(o.data->>'email', '') <> ''`, [years * 365 - soon])).rows;
}

/**
 * Destroy the files past the period, a few at a time (run again until it returns 0). Their stored files go unless
 * another document or a bank's set still names them.
 */
export async function sweepClosedFiles(pool: Pool, years: number, n = 20): Promise<number> {
  let total = 0, done: number;
  do {
    done = await tx(pool, async (q) => {
      const ids = (await closedBefore(q, years * 365, n)).rows.map((r) => r.id);
      if (!ids.length) return 0;
      const changes: Change[] = [];
      const files = (await q.query<{ id: string; data: unknown }>("select id, data from shipments where id = any($1)", [ids])).rows;
      for (const x of files) changes.push({ table: "shipments", id: x.id, op: "delete", was: x.data });
      for (const t of OF_FILE) for (const x of (await q.query<{ id: string; data: unknown }>(`select id, data from ${t} where shipment = any($1)`, [ids])).rows)
        changes.push({ table: t, id: x.id, op: "delete", was: x.data });
      const docs = changes.filter((c) => c.table === "docs");
      const blobs = (await q.query<{ sha256: string }>(`select b.sha256 from blobs b where (b.sha256 = any($1) or b.sha256 = any($2))
        and not exists (select 1 from docs d where d.shipment <> all($3) and (d.blob = b.sha256 or d.data->'file'->>'sha256' = b.sha256))
        and not exists (select 1 from bank_sets x where x.shipment <> all($3) and strpos(x.data::text, b.sha256) > 0)
        and not exists (select 1 from briefs x where strpos(x.data::text, b.sha256) > 0)`,
        [(await q.query<{ b: string }>("select blob as b from docs where shipment = any($1) and blob is not null", [ids])).rows.map((r) => r.b),
          docs.map((c) => ((c.was as { file?: { sha256?: string } }).file?.sha256) ?? ""), ids])).rows.map((r) => r.sha256);
      await appendEvents(q, { at: new Date().toISOString(), cmd: "sweepClosedFiles", by: { org: OPERATOR, person: OPERATOR, via: "system" }, changes });
      await q.query("delete from readings where doc = any($1)", [docs.map((c) => c.id)]);
      // (the eBL platforms' envelopes and requests about its documents: the transfer of its eBLs, kept as long as they are)
      for (const t of ["dcsa_envelopes", "dcsa_requests"]) await q.query(`delete from ${t} where doc = any($1)`, [docs.map((c) => c.id)]);
      for (const t of ["chain_acts", "chain_files"]) await q.query(`delete from ${t} where shipment = any($1)`, [ids]);
      for (const t of OF_FILE) await q.query(`delete from ${t} where shipment = any($1)`, [ids]);
      await q.query("delete from shipments where id = any($1)", [ids]);
      await q.query("delete from blob_chunks where sha256 = any($1)", [blobs]);
      await q.query("delete from blob_uploads where sha256 = any($1)", [blobs]);
      await q.query("delete from blobs where sha256 = any($1)", [blobs]);
      return ids.length;
    });
    total += done;
  } while (done === n);
  return total;
}
