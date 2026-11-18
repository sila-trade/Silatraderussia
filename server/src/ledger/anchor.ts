import type { Pool, PoolClient } from "pg";
import { createPublicClient, createWalletClient, defineChain, http, parseGwei, type Hex, type LocalAccount } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { SILA_ANCHOR_ABI } from "@ledger/index";
import type { Config } from "../config";

// Anchoring (research/23 §8.1, step 7.4): each built batch's root goes on chain through SilaAnchor, strictly in order
// (the contract refuses anything else). A batch whose receipt was lost is found again from the contract's own state
// and its event, so a restart never anchors twice and never skips. One instance anchors at a time.

/** One instance sends from the anchoring key at a time: anchoring and the chain worker (chain/chain.ts) share it. */
export const LOCK = 7_317_003;
const ZERO = `0x${"0".repeat(64)}` as Hex;

export type Anchoring = { rpcUrl: string; chainId: number; contract: Hex; signer: LocalAccount; confirmations: number; maxFeeGwei?: number };

/** The anchoring settings, or null when anchoring is off. The signer is a local key here; an HSM-backed account
 * (viem's custom account over PKCS#11 or a cloud KMS) plugs in behind the same LocalAccount interface. */
export function anchoringFrom(c: Config): Anchoring | null {
  if (!c.ANCHOR_RPC_URL || !c.ANCHOR_CHAIN_ID || !c.ANCHOR_CONTRACT || !c.ANCHOR_KEY) return null;
  return { rpcUrl: c.ANCHOR_RPC_URL, chainId: c.ANCHOR_CHAIN_ID, contract: c.ANCHOR_CONTRACT as Hex, signer: privateKeyToAccount(c.ANCHOR_KEY as Hex), confirmations: c.ANCHOR_CONFIRMATIONS, maxFeeGwei: c.ANCHOR_MAX_FEE_GWEI };
}

type Log = { info: (o: object, m: string) => void; warn: (o: object, m: string) => void };
type BatchRow = { n: number; root: string; prev: string; size: number; first_seq: string; last_seq: string; state: string };

export function clients(a: Anchoring) {
  const chain = defineChain({ id: a.chainId, name: `chain-${a.chainId}`, nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [a.rpcUrl] } } });
  return {
    pub: createPublicClient({ chain, transport: http(a.rpcUrl) }),
    wallet: createWalletClient({ account: a.signer, chain, transport: http(a.rpcUrl) }),
  };
}

/**
 * Anchor every batch that isn't yet, in order; returns how many were anchored (or found anchored) this round. `wait`:
 * how long to wait, in ms, for the round already sending from the key (the minute's round, or the chain worker that
 * shares it) instead of leaving at once: an "anchor now" asked during one reported nothing anchored, though that round
 * anchored the batch a moment later (release run 330, 10 November).
 */
export async function anchorPending(pool: Pool, a: Anchoring, log?: Log, max = 20, wait = 0): Promise<number> {
  const lock: PoolClient = await pool.connect();
  try {
    const until = Date.now() + wait;
    while (!(await lock.query<{ ok: boolean }>("select pg_try_advisory_lock($1) as ok", [LOCK])).rows[0].ok) {
      if (Date.now() >= until) return 0;
      await new Promise((r) => setTimeout(r, 250));
    }
    try { return await round(pool, a, log, max); }
    finally { await lock.query("select pg_advisory_unlock($1)", [LOCK]); }
  } finally { lock.release(); }
}

/** The last batch whose root is on the chain (0 before the first): what holds, whichever round anchored it. */
export async function lastAnchored(pool: Pool): Promise<number> {
  return Number((await pool.query<{ n: number | null }>("select max(n) as n from ledger_batches where state = 'anchored'")).rows[0].n ?? 0);
}

async function round(pool: Pool, a: Anchoring, log: Log | undefined, max: number): Promise<number> {
  const { pub, wallet } = clients(a);
  const address = a.contract;
  const todo = (await pool.query<BatchRow>("select n, root, prev, size, first_seq, last_seq, state from ledger_batches where state <> 'anchored' order by n limit $1", [max])).rows;
  if (!todo.length) return 0;
  let onChain = Number(await pub.readContract({ address, abi: SILA_ANCHOR_ABI, functionName: "lastBatch" }));
  let done = 0;
  for (const b of todo) {
    const root = `0x${b.root}` as Hex;
    if (b.n <= onChain) {
      // anchored before (the receipt was lost in a restart): the contract must hold this very root
      const held = await pub.readContract({ address, abi: SILA_ANCHOR_ABI, functionName: "batchRoot", args: [BigInt(b.n)] });
      if (held.toLowerCase() !== root) throw new Error(`batch ${b.n}: the contract holds ${held}, the ledger ${root}`);
      const [ev] = await pub.getContractEvents({ address, abi: SILA_ANCHOR_ABI, eventName: "BatchAnchored", args: { batch: BigInt(b.n) }, fromBlock: 0n, strict: true });
      await recordAnchored(pool, a, b.n, ev?.transactionHash ?? ZERO, ev?.blockNumber ?? 0n, pub);
      done++;
      continue;
    }
    if (b.n !== onChain + 1) break; // an earlier batch isn't on chain yet: the next round starts from it
    if (a.maxFeeGwei !== undefined) {
      const fees = await pub.estimateFeesPerGas();
      if ((fees.maxFeePerGas ?? 0n) > parseGwei(String(a.maxFeeGwei))) { log?.warn({ batch: b.n, maxFeePerGas: String(fees.maxFeePerGas) }, "anchoring waits: gas above the cap"); break; }
    }
    const tx = await wallet.writeContract({
      address, abi: SILA_ANCHOR_ABI, functionName: "anchor",
      args: [BigInt(b.n), root, `0x${b.prev}` as Hex, BigInt(b.first_seq), BigInt(b.last_seq), b.size],
    });
    await pool.query("update ledger_batches set state = 'sent', anchor = $2 where n = $1", [b.n, { chainId: a.chainId, contract: address, tx }]);
    const receipt = await pub.waitForTransactionReceipt({ hash: tx, confirmations: a.confirmations });
    if (receipt.status !== "success") {
      await pool.query("update ledger_batches set state = 'failed' where n = $1", [b.n]);
      throw new Error(`batch ${b.n}: the anchoring transaction ${tx} reverted`);
    }
    await recordAnchored(pool, a, b.n, tx, receipt.blockNumber, pub);
    log?.info({ batch: b.n, tx, block: Number(receipt.blockNumber) }, "ledger batch anchored");
    onChain = b.n;
    done++;
  }
  const balance = await pub.getBalance({ address: a.signer.address });
  if (balance < parseGwei("1000000")) log?.warn({ address: a.signer.address, wei: String(balance) }, "the anchoring account is running low");
  return done;
}

async function recordAnchored(pool: Pool, a: Anchoring, n: number, tx: Hex, block: bigint, pub: ReturnType<typeof clients>["pub"]) {
  const at = block ? new Date(Number((await pub.getBlock({ blockNumber: block })).timestamp) * 1000).toISOString() : undefined;
  await pool.query("update ledger_batches set state = 'anchored', anchor = $2, anchored_at = now() where n = $1",
    [n, { chainId: a.chainId, contract: a.contract, tx, block: Number(block), ...(at ? { at } : {}) }]);
}
