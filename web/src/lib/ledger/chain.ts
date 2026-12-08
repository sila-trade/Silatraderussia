import type { ProofBundle } from "./proof";

// What the chain itself says about a bundle's batch, asked through whichever JSON-RPC endpoint the verifier chooses
// (a public node, their own): the contract holds the root and hasn't revoked it, and the anchoring transaction's own
// event names this batch and this root. Nothing here goes through Sila.

export type Rpc = (method: string, params: unknown[]) => Promise<unknown>;
/** Why the chain didn't confirm a proof: the verify page says it in the reader's language (verify-words.ts), the open
 * verifier prints the detail. */
export type ChainWhy = "unanchored" | "notSila" | "otherChain" | "noRoot" | "revoked" | "noTx" | "blockDiffers" | "unasked";
/** (node: the chain the asked node serves, where it isn't the anchor's) */
export type ChainCheck = { ok: boolean | null; detail: string; why?: ChainWhy; node?: number; block?: number; at?: string };

/** SilaAnchor's selectors and event topic (checked against the compiled contract in a test). */
export const SELECTORS = { isIssued: "0x163aa631", isRevoked: "0x4294857f", documentIssued: "0x33358d2d", batchRoot: "0x623263e9" } as const;
export const BATCH_ANCHORED = "0xf4fbe1d4c8daa98ffc883c563908e9371e79af7e03be11f52c7f627e72511998";

type Receipt = { status?: string; blockNumber?: string; logs?: { address: string; topics: string[] }[] } | null;

/** JSON-RPC over fetch, for the browser and Node alike. */
export function httpRpc(url: string, fetcher: typeof fetch = fetch): Rpc {
  let id = 0;
  return async (method, params) => {
    const res = await fetcher(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) });
    const j = (await res.json()) as { result?: unknown; error?: { message?: string } };
    if (j.error) throw new Error(j.error.message ?? "RPC error");
    return j.result;
  };
}

/** Anchor contracts written "chainId:contract", several with commas: a build's NEXT_PUBLIC_SILA_ANCHORS, the open verifier's --anchor. */
export const pinsOf = (v?: string): { chainId: number; contract: string }[] => (v ?? "").split(",").map((x) => x.trim().split(":"))
  .filter(([c, a]) => /^\d+$/.test(c ?? "") && /^0x[0-9a-fA-F]{40}$/.test(a ?? "")).map(([c, a]) => ({ chainId: Number(c), contract: a! }));
/**
 * Sila's anchor contracts, by chain: written into the build (NEXT_PUBLIC_SILA_ANCHORS), never read from a bundle or
 * asked of Sila's server, so a contract of the same shape someone else deployed confirms nothing (QA SEC-22). None until
 * anchoring goes live: an anchored proof is then never confirmed, rather than confirmed by anyone's contract. (A test
 * build pins its local chain's contract: CI's live run, so the proof is checked to the chain in the browser.)
 */
export const SILA_ANCHORS: readonly { chainId: number; contract: string }[] = pinsOf(process.env.NEXT_PUBLIC_SILA_ANCHORS);

export async function checkOnChain(b: ProofBundle, rpc: Rpc, pinned = SILA_ANCHORS): Promise<ChainCheck> {
  const a = b.batch.anchor;
  if (!a) return { ok: null, why: "unanchored", detail: "the batch isn't anchored yet" };
  if (!pinned.some((p) => p.chainId === a.chainId && p.contract.toLowerCase() === a.contract.toLowerCase())) return { ok: false, why: "notSila", detail: `the anchor's contract ${a.contract} on chain ${a.chainId} isn't Sila's` };
  try {
    const chainId = parseInt(String(await rpc("eth_chainId", [])), 16);
    if (chainId !== a.chainId) return { ok: false, why: "otherChain", node: chainId, detail: `the node serves chain ${chainId}; the anchor is on chain ${a.chainId}` };
    const call = async (sel: string) => String(await rpc("eth_call", [{ to: a.contract, data: sel + b.batch.root }, "latest"]));
    const issuedIn = BigInt(await call(SELECTORS.documentIssued));
    if (issuedIn === BigInt(0)) return { ok: false, why: "noRoot", detail: "the contract doesn't hold this batch's root" };
    if (BigInt(await call(SELECTORS.isRevoked)) !== BigInt(0)) return { ok: false, why: "revoked", detail: "the contract holds this root, but it has been revoked" };
    const r = (await rpc("eth_getTransactionReceipt", [a.tx])) as Receipt;
    const log = r?.logs?.find((l) => l.address.toLowerCase() === a.contract.toLowerCase() && l.topics[0] === BATCH_ANCHORED
      && BigInt(l.topics[1]) === BigInt(b.batch.n) && l.topics[2]?.toLowerCase() === `0x${b.batch.root}`);
    if (!r || r.status !== "0x1" || !log) return { ok: false, why: "noTx", detail: "the anchoring transaction doesn't record this batch and root" };
    const block = Number(BigInt(r.blockNumber ?? "0x0"));
    const blk = (await rpc("eth_getBlockByNumber", [r.blockNumber, false])) as { timestamp?: string } | null;
    const at = blk?.timestamp ? new Date(Number(BigInt(blk.timestamp)) * 1000).toISOString() : undefined;
    if (BigInt(block) !== issuedIn) return { ok: false, why: "blockDiffers", detail: "the contract and the transaction disagree on the block" };
    return { ok: true, detail: `anchored in block ${block} on chain ${chainId}`, block, at };
  } catch (e) {
    return { ok: null, why: "unasked", detail: `the chain couldn't be asked: ${(e as Error).message}` };
  }
}
