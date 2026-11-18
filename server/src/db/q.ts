import type { Pool, PoolClient } from "pg";

// Plain parameterised SQL for the generic aggregate reads and writes (the typed Drizzle API is used elsewhere). One
// interface over a pool, a client in a transaction, and Neon's pg-compatible pool.

export type Q = { query: <R = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<{ rows: R[]; rowCount: number | null }> };

/** A version check failed, or a unique key was taken: the command re-runs on fresh data. */
export class Conflict extends Error {}

export async function tx<T>(pool: Pool, fn: (q: Q) => Promise<T>): Promise<T> {
  const client: PoolClient = await pool.connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client as unknown as Q);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    if ((e as { code?: string }).code === "23505" || (e as { code?: string }).code === "40001") throw new Conflict((e as Error).message);
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Reads that have to agree with each other, such as one viewer's state: one snapshot of the database, nothing written.
 * Separate reads could see a command half-way (a document attached to its file while the file read a moment earlier
 * still shows it missing).
 */
export async function snapshot<T>(pool: Pool, fn: (q: Q) => Promise<T>): Promise<T> {
  const client: PoolClient = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const out = await fn(client as unknown as Q);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
