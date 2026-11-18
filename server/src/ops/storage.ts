import type { Pool } from "pg";

// What the database holds, uploads included (they are kept in it, `blob_chunks`): Sila's admin sees it against the
// hosting plan's storage (`STORAGE_LIMIT_MB`, ops/status.ts), and uploads stop short of the limit (routes/api.ts), so a
// full database never stops every other change from writing.

export type Storage = { at: number; bytes: number; uploads: number; files: number };

/** uploads stop at this share of the limit; Sila's admin is warned from `WARN` */
export const STOP = 0.95, WARN = 0.8;

let kept: Storage | null = null;

/** The database's size and its uploads', in bytes: looked up at most once a minute unless `fresh`. */
export async function storageUsed(pool: Pool, fresh = false): Promise<Storage> {
  if (!fresh && kept && Date.now() - kept.at < 60_000) return kept;
  const r = (await pool.query<{ bytes: string; uploads: string; files: number }>(
    "select pg_database_size(current_database()) as bytes, (select coalesce(sum(size), 0) from blobs) as uploads, (select count(*)::int from blobs) as files")).rows[0];
  kept = { at: Date.now(), bytes: Number(r.bytes), uploads: Number(r.uploads), files: r.files };
  return kept;
}

/** Whether these many more bytes would take the database past where uploads stop. */
export async function storageFull(pool: Pool, limitMb: number | undefined, more: number) {
  if (!limitMb) return false;
  const s = await storageUsed(pool);
  if (s.bytes + more <= STOP * limitMb * 1024 ** 2) return false;
  // past the line on the figure kept (up to a minute old): look again before refusing
  return (await storageUsed(pool, true)).bytes + more > STOP * limitMb * 1024 ** 2;
}
