import { eventHash } from "./hash";
import { verifyInclusion } from "./merkle";

// What the ledger records and how anyone checks it without trusting Sila (research/23 §8.4): an event names the rows a
// change left behind by their content hashes and the documents by their fingerprints; it links to the event before it
// on the same file; a batch's Merkle root covers it; the root is anchored on a public distributed ledger.

export const GENESIS = "0".repeat(64);

export type RowRef = { t: string; id: string; op: "insert" | "update" | "delete"; d?: string };
export type DocRef = { id: string; type: string; fp: string };
export type EventBody = {
  v: 1;
  /** `file:<shipment>` or `org:<company>`: the history this event belongs to */
  chain: string;
  /** its place in that history, from 1 */
  n: number;
  /** the hash of the event before it in the same history (GENESIS for the first) */
  prev: string;
  at: string;
  /** the command, or `import` for rows that were there before the ledger */
  cmd: string;
  /** who: the company, the person, how they came in, and the signature the act was signed with (auth/signing.ts) */
  /** `sandbox`: who was at the keys, when someone signed in elsewhere acted through a link in a sandbox; `key`: the API
   * key the person acted through */
  by: { org: string; person: string; via: "seat" | "link" | "system"; sig?: { id: string; digest: string; method: string }; sandbox?: string; key?: string };
  rows: RowRef[];
  docs: DocRef[];
};

export type Anchor = { chainId: number; contract: string; tx: string; block?: number; at?: string };
export type BatchRef = { n: number; root: string; prev: string; size: number; at: string; anchor?: Anchor | null };
export type ProofBundle = {
  v: 1;
  event: { hash: string; body: EventBody };
  inclusion: { index: number; size: number; path: string[] };
  batch: BatchRef;
};

export type Check = { key: "file" | "event" | "batch" | "anchor"; ok: boolean | null; detail: string };

/**
 * Every check a bundle allows offline. `file`: the SHA-256 of the file in hand, if there is one. The anchor needs a
 * chain to ask, so it comes back unanswered (null) here and is checked against an RPC by the caller.
 */
export function verifyBundle(b: ProofBundle, file?: string): Check[] {
  const out: Check[] = [];
  if (file) {
    const doc = b.event.body.docs.find((d) => d.fp === file);
    out.push({ key: "file", ok: !!doc, detail: doc ? `the event records this file as ${doc.type} ${doc.id}` : "the event doesn't record this file" });
  }
  const h = eventHash(b.event.body);
  out.push({ key: "event", ok: h === b.event.hash, detail: h === b.event.hash ? "the event's content gives its hash" : "the event's content doesn't give its hash" });
  const inc = b.inclusion.size === b.batch.size && verifyInclusion(b.event.hash, b.inclusion.index, b.inclusion.size, b.inclusion.path, b.batch.root);
  out.push({ key: "batch", ok: inc, detail: inc ? `the Merkle path leads to batch ${b.batch.n}'s root` : `the Merkle path doesn't lead to batch ${b.batch.n}'s root` });
  out.push({ key: "anchor", ok: null, detail: b.batch.anchor ? `anchored in transaction ${b.batch.anchor.tx} on chain ${b.batch.anchor.chainId}` : "not anchored yet" });
  return out;
}

/** A history checked link by link: each event's hash is its content's, follows the one before, in order. */
/** A history's events in order, each following the one before; `from`: where a page of it starts (after event `n`). */
export function verifyChain(events: { hash: string; body: EventBody }[], from: { n: number; prev: string } = { n: 0, prev: GENESIS }): { ok: boolean; at?: number; why?: string } {
  let prev = from.prev;
  for (let i = 0; i < events.length; i++) {
    const e = events[i], n = from.n + i + 1;
    if (e.body.n !== n) return { ok: false, at: n, why: "out of order" };
    if (e.body.prev !== prev) return { ok: false, at: n, why: "doesn't follow the event before it" };
    if (eventHash(e.body) !== e.hash) return { ok: false, at: n, why: "its content doesn't give its hash" };
    if (i > 0 && e.body.chain !== events[0].body.chain) return { ok: false, at: n, why: "belongs to another history" };
    prev = e.hash;
  }
  return { ok: true };
}
