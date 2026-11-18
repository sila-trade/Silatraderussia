import { emptyRoot, hex, leafHash, nodeHash, unhex } from "./hash";

// The Merkle tree of a batch of events, as Certificate Transparency defines it (RFC 6962 §2.1, RFC 9162 §2.1): no
// duplicated leaves for odd sizes, so every tree size has one root and one proof per leaf. A leaf's data is an event
// hash (32 bytes).

/** The largest power of two smaller than n (n > 1). */
const split = (n: number) => { let k = 1; while (k << 1 < n) k <<= 1; return k; };

function mth(leaves: Uint8Array[], lo: number, hi: number): Uint8Array {
  const n = hi - lo;
  if (n === 0) return emptyRoot();
  if (n === 1) return leaves[lo];
  const k = split(n);
  return nodeHash(mth(leaves, lo, lo + k), mth(leaves, lo + k, hi));
}

/** The tree's root over event hashes (hex), in order. */
export function merkleRoot(eventHashes: string[]): string {
  return hex(mth(eventHashes.map((h) => leafHash(unhex(h))), 0, eventHashes.length));
}

/** The audit path for leaf m (RFC 6962 PATH(m, D[n])), from the leaf upwards, as hex. */
export function inclusionPath(eventHashes: string[], m: number): string[] {
  if (m < 0 || m >= eventHashes.length) throw new RangeError("leaf index outside the tree");
  const leaves = eventHashes.map((h) => leafHash(unhex(h)));
  const out: Uint8Array[] = [];
  const walk = (lo: number, hi: number, i: number) => {
    const n = hi - lo;
    if (n <= 1) return;
    const k = split(n);
    if (i < k) { walk(lo, lo + k, i); out.push(mth(leaves, lo + k, hi)); }
    else { walk(lo + k, hi, i - k); out.push(mth(leaves, lo, lo + k)); }
  };
  walk(0, leaves.length, m);
  return out.map(hex);
}

/** RFC 9162 §2.1.3.2: does this path take this event hash, at this index in a tree of this size, to this root? */
export function verifyInclusion(eventHash: string, index: number, size: number, path: string[], root: string): boolean {
  if (index < 0 || index >= size) return false;
  let fn = index, sn = size - 1;
  let r = leafHash(unhex(eventHash));
  for (const p of path) {
    if (sn === 0) return false;
    const ph = unhex(p);
    if (fn % 2 === 1 || fn === sn) {
      r = nodeHash(ph, r);
      if (fn % 2 === 0) while (fn % 2 === 0 && fn !== 0) { fn >>= 1; sn >>= 1; }
    } else r = nodeHash(r, ph);
    fn >>= 1; sn >>= 1;
  }
  return sn === 0 && hex(r) === root;
}
