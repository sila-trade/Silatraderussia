import type { Pool } from "pg";
import { GENESIS, merkleRoot, rowDigest, verifyChain, type EventBody } from "@ledger/index";
import { COLLS } from "../core/rows";
import { openRow, sealedWithoutKey } from "../core/sealed";

// The ledger checked against itself and against the data: each history link by link, each batch's root from its
// leaves and its link to the batch before, and each row against the digest its latest event recorded. A row changed
// outside the rules (by hand in the database, say) shows up as a mismatch.

export type LedgerReport = {
  chains: number; events: number; batches: number; rows: number;
  problems: { kind: "chain" | "head" | "batch" | "row"; where: string; why: string }[];
};

export async function checkLedger(pool: Pool, opts: { chain?: string } = {}): Promise<LedgerReport> {
  // without the key their links are sealed under the rows read wrong, and a sound database would be reported changed
  if (await sealedWithoutKey(pool)) throw new Error("The ledger check needs the row key: install it with useRowSecret(APP_SECRET) first");
  const problems: LedgerReport["problems"] = [];
  const where = opts.chain ? "where chain = $1" : "";
  const params = opts.chain ? [opts.chain] : [];
  const evs = (await pool.query<{ chain: string; hash: string; body: EventBody; seq: string }>(`select chain, hash, body, seq from ledger_events ${where} order by chain, n`, params)).rows;
  const byChain = new Map<string, { hash: string; body: EventBody; seq: string }[]>();
  for (const e of evs) { const l = byChain.get(e.chain); if (l) l.push(e); else byChain.set(e.chain, [e]); }

  // every history, link by link, ending at its head
  const heads = new Map((await pool.query<{ chain: string; n: number; hash: string }>(`select chain, n, hash from ledger_heads ${where}`, params)).rows.map((h) => [h.chain, h]));
  for (const [chain, list] of byChain) {
    const r = verifyChain(list);
    if (!r.ok) problems.push({ kind: "chain", where: `${chain} #${r.at}`, why: r.why ?? "" });
    const h = heads.get(chain), last = list[list.length - 1];
    if (!h || h.n !== last.body.n || h.hash !== last.hash) problems.push({ kind: "head", where: chain, why: "the head doesn't point at the history's last event" });
  }

  // every row against what its latest event says it was left as: the latest across every history that touched it (a
  // row two histories record, such as an appointment the importer made and another company changed, by when)
  const latest = new Map<string, string | undefined>(), when = new Map<string, bigint>();
  for (const [chain, list] of byChain) for (const e of list) {
    if (!Array.isArray(e.body?.rows)) { problems.push({ kind: "chain", where: `${chain} ${e.hash.slice(0, 12)}`, why: "the event has no rows: not a ledger event" }); continue; }
    const seq = BigInt(e.seq);
    for (const r of e.body.rows) {
      const k = `${r.t}:${r.id}`;
      if ((when.get(k) ?? -1n) > seq) continue;
      when.set(k, seq);
      latest.set(k, r.op === "delete" ? undefined : r.d);
    }
  }
  let rows = 0;
  for (const coll of COLLS) {
    const ids = [...latest.keys()].filter((k) => k.startsWith(`${coll.table}:`)).map((k) => k.slice(coll.table.length + 1));
    if (!ids.length) continue;
    const found = new Map((await pool.query<{ id: string; data: unknown }>(`select id, data from ${coll.table} where id = any($1)`, [ids])).rows.map((r) => [r.id, openRow(coll.table, r.data)]));
    for (const id of ids) {
      rows++;
      const want = latest.get(`${coll.table}:${id}`), data = found.get(id);
      if (want === undefined && data !== undefined) problems.push({ kind: "row", where: `${coll.table}:${id}`, why: "deleted in the ledger, still in the data" });
      else if (want !== undefined && data === undefined) problems.push({ kind: "row", where: `${coll.table}:${id}`, why: "in the ledger, missing from the data" });
      else if (want !== undefined && rowDigest(data) !== want) problems.push({ kind: "row", where: `${coll.table}:${id}`, why: "changed since its last recorded event" });
    }
  }

  // every batch: its root from its leaves, and its link to the batch before
  let batches = 0;
  if (!opts.chain) {
    const bs = (await pool.query<{ n: number; root: string; prev: string; size: number }>("select n, root, prev, size from ledger_batches order by n")).rows;
    let prev = GENESIS;
    for (const b of bs) {
      batches++;
      const leaves = (await pool.query<{ hash: string }>("select hash from ledger_events where batch = $1 order by leaf", [b.n])).rows.map((r) => r.hash);
      if (leaves.length !== b.size || merkleRoot(leaves) !== b.root) problems.push({ kind: "batch", where: `batch ${b.n}`, why: "its leaves don't give its root" });
      if (b.prev !== prev) problems.push({ kind: "batch", where: `batch ${b.n}`, why: "doesn't follow the batch before it" });
      prev = b.root;
    }
  }
  return { chains: byChain.size, events: evs.length, batches, rows, problems };
}
