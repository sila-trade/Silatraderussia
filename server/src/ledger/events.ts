import { eventHash, GENESIS, rowDigest, type DocRef, type EventBody, type RowRef } from "@ledger/index";
import type { Q } from "../db/q";
import type { Change } from "../core/persist";

// Every change the rules make is written as an event in the history it belongs to, in the same transaction as the
// change (research/23 §8, docs/adr/0009). An event names each row it left behind by a hash of the row's content and each
// document by its fingerprint, and links to the event before it in the same history. Histories are per file and per
// company, so files never wait on each other.

export type By = EventBody["by"];

/** The history a changed row belongs to: its file's, or a company's. */
export function chainOf(ch: Change, actorOrg: string): string {
  const r = (ch.row ?? ch.was) as Record<string, unknown> | undefined;
  if (ch.table === "shipments") return `file:${ch.id}`;
  if (r && typeof r.shipment === "string" && r.shipment) return `file:${r.shipment}`;
  if (ch.table === "orgs") return `org:${ch.id}`;
  if (r && typeof r.org === "string" && r.org) return `org:${r.org}`;
  return `org:${actorOrg}`;
}

const docRef = (ch: Change): DocRef | undefined => {
  if (ch.table !== "docs" || !ch.row) return undefined;
  const d = ch.row as { id: string; type: string; fingerprint?: string; file?: { sha256?: string } };
  const fp = d.file?.sha256 ?? d.fingerprint;
  return fp ? { id: d.id, type: d.type, fp } : undefined;
};

/** Append one event per history the changes touch; returns their hashes. */
export async function appendEvents(q: Q, x: { at: string; cmd: string; by: By; changes: Change[] }): Promise<string[]> {
  const groups = new Map<string, Change[]>();
  for (const ch of x.changes) {
    const c = chainOf(ch, x.by.org);
    const g = groups.get(c);
    if (g) g.push(ch); else groups.set(c, [ch]);
  }
  const chains = [...groups.keys()].sort();
  if (!chains.length) return [];
  // the heads this command extends, created if new and locked in one order (two commands never wait on each other in a circle)
  await q.query("insert into ledger_heads (chain, n, hash) select c, 0, $2 from unnest($1::text[]) c on conflict (chain) do nothing", [chains, GENESIS]);
  const heads = new Map((await q.query<{ chain: string; n: number; hash: string }>("select chain, n, hash from ledger_heads where chain = any($1) order by chain for update", [chains])).rows.map((h) => [h.chain, h]));
  const out: string[] = [];
  for (const chain of chains) {
    const head = heads.get(chain)!;
    const changes = groups.get(chain)!.slice().sort((a, b) => (a.table + a.id < b.table + b.id ? -1 : 1));
    const rows: RowRef[] = changes.map((ch) => ({ t: ch.table, id: ch.id, op: ch.op, ...(ch.row !== undefined ? { d: rowDigest(ch.row) } : {}) }));
    const docs = changes.map(docRef).filter((d): d is DocRef => !!d);
    const body: EventBody = { v: 1, chain, n: head.n + 1, prev: head.hash, at: x.at, cmd: x.cmd, by: x.by, rows, docs };
    const hash = eventHash(body);
    await q.query("insert into ledger_events (hash, chain, n, prev, at, cmd, body, fps) values ($1, $2, $3, $4, $5, $6, $7, $8)",
      [hash, chain, body.n, body.prev, x.at, x.cmd, body, [...new Set(docs.map((d) => d.fp))]]);
    await q.query("update ledger_heads set n = $2, hash = $3 where chain = $1", [chain, body.n, hash]);
    out.push(hash);
  }
  return out;
}
