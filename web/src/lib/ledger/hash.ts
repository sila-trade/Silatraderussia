import { canonical } from "./canonical";

// Every hash in the ledger is SHA-256 with a domain tag in front, so a value of one kind can never pass for another:
// an event, a row's content, a Merkle leaf or a Merkle node (RFC 6962's 0x00 and 0x01 prefixes for the tree).
// The SHA-256 itself comes from where the code runs (Node's crypto on the server, an audited library in the
// browser's verifier), as the rules take their clock and identifiers: this module imports nothing.

type Sha256 = (data: Uint8Array) => Uint8Array;
let impl: Sha256 | null = null;
/** Install SHA-256 (once, where the code starts). */
export function installSha256(f: Sha256) { impl = f; }
export function sha256(data: Uint8Array): Uint8Array {
  if (!impl) throw new Error("ledger: no SHA-256 installed (installSha256)");
  return impl(data);
}

export const EVENT_TAG = "sila/ledger/event/v1\n";
export const ROW_TAG = "sila/ledger/row/v1\n";

export const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export function unhex(h: string): Uint8Array {
  if (h.length % 2 || /[^0-9a-f]/i.test(h)) throw new TypeError("ledger: not hex");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}
export const isHex32 = (h: string) => /^[0-9a-f]{64}$/.test(h);
const utf8 = (s: string) => new TextEncoder().encode(s);
function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
}

/** The hash of a JSON value under a tag: SHA-256(tag ‖ canonical JSON). */
export function tagged(tag: string, v: unknown): string {
  return hex(sha256(utf8(tag + canonical(v))));
}
/** An event's hash: what its history links to and what goes into the Merkle tree. */
export const eventHash = (body: unknown) => tagged(EVENT_TAG, body);
/** A row's content hash: an event commits to the state each row was left in. */
export const rowDigest = (row: unknown) => tagged(ROW_TAG, row);

/** RFC 6962 leaf hash: SHA-256(0x00 ‖ data). */
export const leafHash = (data: Uint8Array) => sha256(concat(new Uint8Array([0]), data));
/** RFC 6962 interior node: SHA-256(0x01 ‖ left ‖ right). */
export const nodeHash = (l: Uint8Array, r: Uint8Array) => sha256(concat(new Uint8Array([1]), l, r));
export const emptyRoot = () => sha256(new Uint8Array(0));
