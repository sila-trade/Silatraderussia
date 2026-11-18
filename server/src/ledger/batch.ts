import type { Pool } from "pg";
import { GENESIS, inclusionPath, merkleRoot, type BatchRef, type EventBody, type ProofBundle } from "@ledger/index";
import { tx } from "../db/q";

// Batches: every few minutes, the events not in a batch yet go into a Merkle tree (RFC 6962). The root, linked to the
// root before it, is what gets anchored on a public chain: one transaction for any number of documents, and no data
// leaves the country, only the root.

const LOCK = 7_317_001; // one batch builder at a time, across every instance

type BatchRow = { n: number; root: string; prev: string; size: number; built_at: string; anchor: BatchRef["anchor"] | null };
const ref = (b: BatchRow): BatchRef => ({ n: b.n, root: b.root, prev: b.prev, size: b.size, at: new Date(b.built_at).toISOString(), anchor: b.anchor ?? null });

/** Put the waiting events into the next batch, up to `max`; none waiting, no batch. */
export async function buildBatch(pool: Pool, max = 50_000): Promise<BatchRef | null> {
  return tx(pool, async (q) => {
    await q.query("select pg_advisory_xact_lock($1)", [LOCK]);
    const ev = await q.query<{ seq: string; hash: string }>("select seq, hash from ledger_events where batch is null order by seq limit $1", [max]);
    if (!ev.rows.length) return null;
    const last = (await q.query<{ n: number; root: string }>("select n, root from ledger_batches order by n desc limit 1")).rows[0];
    const n = (last?.n ?? 0) + 1, prev = last?.root ?? GENESIS;
    const hashes = ev.rows.map((r) => r.hash);
    const root = merkleRoot(hashes);
    const seqs = ev.rows.map((r) => Number(r.seq));
    const b = (await q.query<BatchRow>("insert into ledger_batches (n, root, prev, size, first_seq, last_seq) values ($1, $2, $3, $4, $5, $6) returning n, root, prev, size, built_at, anchor",
      [n, root, prev, hashes.length, seqs[0], seqs[seqs.length - 1]])).rows[0];
    await q.query("update ledger_events e set batch = $1, leaf = v.leaf from (select unnest($2::bigint[]) as seq, generate_subscripts($2::bigint[], 1) - 1 as leaf) v where e.seq = v.seq",
      [n, seqs]);
    return ref(b);
  });
}

type EventRow = { hash: string; body: EventBody; batch: number | null; leaf: number | null };

/** The proof bundle for an event, or the event alone while it waits for its batch. */
export async function bundleFor(pool: Pool, e: EventRow): Promise<ProofBundle | { pending: true; event: { hash: string; body: EventBody } }> {
  if (e.batch === null || e.leaf === null) return { pending: true, event: { hash: e.hash, body: e.body } };
  const b = (await pool.query<BatchRow>("select n, root, prev, size, built_at, anchor from ledger_batches where n = $1", [e.batch])).rows[0];
  const leaves = (await pool.query<{ hash: string }>("select hash from ledger_events where batch = $1 order by leaf", [e.batch])).rows.map((r) => r.hash);
  return { v: 1, event: { hash: e.hash, body: e.body }, inclusion: { index: e.leaf, size: leaves.length, path: inclusionPath(leaves, e.leaf) }, batch: ref(b) };
}

/** Every event that records a file with this SHA-256 (a document submitted, renewed, or reused on another file). */
export async function proofsForFile(pool: Pool, sha256: string) {
  const rows = (await pool.query<EventRow>("select hash, body, batch, leaf from ledger_events where fps @> array[$1]::text[] order by seq limit 20", [sha256])).rows;
  return Promise.all(rows.map((r) => bundleFor(pool, r)));
}

export async function proofForEvent(pool: Pool, hash: string) {
  const r = (await pool.query<EventRow>("select hash, body, batch, leaf from ledger_events where hash = $1", [hash])).rows[0];
  return r ? bundleFor(pool, r) : null;
}

export async function listBatches(pool: Pool, before?: number, limit = 50): Promise<BatchRef[]> {
  const rows = (await pool.query<BatchRow>(`select n, root, prev, size, built_at, anchor from ledger_batches ${before ? "where n < $2" : ""} order by n desc limit $1`, before ? [limit, before] : [limit])).rows;
  return rows.map(ref);
}
