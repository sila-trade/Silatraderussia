import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Pool } from "pg";
import { createWalletClient, http, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { BATCH_ANCHORED, checkOnChain, httpRpc, SELECTORS, SILA_ANCHOR_ABI, verifyBundle, type ProofBundle, type Rpc } from "@ledger/index";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { execute, parseArgs, type Caller } from "../src/core/execute";
import { anchorPending, clients, lastAnchored, LOCK, type Anchoring } from "../src/ledger/anchor";
import { buildBatch, proofsForFile } from "../src/ledger/batch";
import { checkLedger } from "../src/ledger/check";
import { freshDb } from "./db";

// The ledger anchored on a real chain: a local node (`npx hardhat node` in contracts/) with SilaAnchor deployed from
// its compiled artifact. Runs when ANCHOR_TEST_RPC is set (CI's contracts job starts the node); skipped otherwise.

const RPC = process.env.ANCHOR_TEST_RPC;
// the local node's first account (unlocked, funded only on a local node) deploys over JSON-RPC; the anchoring key is
// new for each run, funded by the deployer
const rpc = async <T>(method: string, params: unknown[] = []) =>
  ((await (await fetch(RPC!, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()) as { result: T }).result;

describe.skipIf(!RPC)("anchoring on a chain", () => {
  let pool: Pool, close: () => Promise<void>, a: Anchoring;
  // a real change, so a new batch has real events in it
  const seat: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
  let k = 0;
  const change = async () => { await execute(pool, seat, "sendMessage", parseArgs("sendMessage", ["tpartner", { en: `note ${k}` }], seat).args, `anchor-${k++}`); };
  beforeAll(async () => {
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
    const art = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../contracts/artifacts/contracts/SilaAnchor.sol/SilaAnchor.json"), "utf8"));
    const chainId = Number(await rpc<string>("eth_chainId"));
    const [deployer] = await rpc<Hex[]>("eth_accounts");
    const signer = privateKeyToAccount(generatePrivateKey());
    const { pub } = clients({ rpcUrl: RPC!, chainId, contract: "0x0000000000000000000000000000000000000000", signer, confirmations: 1 });
    const wallet = createWalletClient({ account: deployer, chain: pub.chain, transport: http(RPC!) });
    await pub.waitForTransactionReceipt({ hash: await wallet.sendTransaction({ to: signer.address, value: 10n ** 19n }) });
    const tx = await wallet.deployContract({ abi: art.abi, bytecode: art.bytecode, args: ["Sila evidence ledger (test)", deployer, signer.address] });
    const contract = (await pub.waitForTransactionReceipt({ hash: tx })).contractAddress!;
    a = { rpcUrl: RPC!, chainId, contract, signer, confirmations: 1 };
  });
  afterAll(async () => { await close?.(); });

  it("anchors the batch's root, and the file's proof carries the anchor the chain confirms", async () => {
    const b = await buildBatch(pool);
    expect(await anchorPending(pool, a)).toBe(1);
    const row = (await pool.query("select state, anchor from ledger_batches where n = 1")).rows[0];
    expect(row.state).toBe("anchored");
    expect(row.anchor).toMatchObject({ chainId: a.chainId, contract: a.contract, tx: expect.stringMatching(/^0x[0-9a-f]{64}$/), block: expect.any(Number) });
    const { pub } = clients(a);
    expect(await pub.readContract({ address: a.contract, abi: SILA_ANCHOR_ABI, functionName: "isIssued", args: [`0x${b!.root}`] })).toBe(true);
    // a document from the scenario: its proof bundle leads to the anchored root
    const fp = (await pool.query<{ fp: string }>("select unnest(fps) as fp from ledger_events limit 1")).rows[0].fp;
    const [p] = (await proofsForFile(pool, fp)) as ProofBundle[];
    expect(p.batch.anchor?.tx).toBe(row.anchor.tx);
    expect(verifyBundle(p, fp).slice(0, 3).every((c) => c.ok)).toBe(true);
    // the chain, asked directly (not through Sila), confirms the root and the transaction
    const sila = [{ chainId: a.chainId, contract: a.contract }];
    const onChain = await checkOnChain(p, httpRpc(RPC!), sila);
    expect(onChain).toMatchObject({ ok: true, block: row.anchor.block, at: expect.any(String) });
    const forged = structuredClone(p); forged.batch.root = "ab".repeat(32);
    expect(await checkOnChain(forged, httpRpc(RPC!), sila)).toMatchObject({ ok: false, why: "noRoot" });
    const elsewhere = structuredClone(p); elsewhere.batch.anchor!.chainId = 1;
    expect(await checkOnChain(elsewhere, httpRpc(RPC!), sila)).toMatchObject({ ok: false, why: "notSila" });
    expect(await anchorPending(pool, a)).toBe(0);
  });

  it("finds a batch anchored before a restart lost its receipt, instead of anchoring it twice", async () => {
    await change();
    const b2 = await buildBatch(pool);
    // the transaction went out, then the process stopped before recording it
    const { wallet, pub } = clients(a);
    const b1 = (await pool.query<{ root: string }>("select root from ledger_batches where n = 1")).rows[0];
    const tx = await wallet.writeContract({ address: a.contract, abi: SILA_ANCHOR_ABI, functionName: "anchor", args: [2n, `0x${b2!.root}`, `0x${b1.root}`, 1n, 1n, b2!.size] });
    await pub.waitForTransactionReceipt({ hash: tx });
    expect(await anchorPending(pool, a)).toBe(1);
    const row = (await pool.query("select state, anchor from ledger_batches where n = 2")).rows[0];
    expect([row.state, row.anchor.tx]).toEqual(["anchored", tx]);
    expect((await checkLedger(pool)).problems.filter((x) => x.kind === "batch")).toEqual([]);
  });

  it("waits for a round already sending from the key, and says what the chain holds after it", async () => {
    // (release run 330, 10 November: an "anchor now" asked while the minute's round held the key reported nothing)
    await change();
    const b = await buildBatch(pool);
    const other = await pool.connect();
    await other.query("select pg_advisory_lock($1)", [LOCK]);
    expect(await anchorPending(pool, a)).toBe(0);
    setTimeout(() => void other.query("select pg_advisory_unlock($1)", [LOCK]).then(() => other.release()), 600);
    expect(await anchorPending(pool, a, undefined, 20, 10_000)).toBe(1);
    expect(await lastAnchored(pool)).toBe(b!.n);
  });

  it("refuses to go on when the chain holds a different root for a batch", async () => {
    // the next batch is anchored by hand with another root: the ledger's own can't be anchored, and it says so
    await change();
    const b3 = await buildBatch(pool);
    const prev = (await pool.query<{ root: string }>("select root from ledger_batches where n = $1", [b3!.n - 1])).rows[0];
    const { wallet, pub } = clients(a);
    await pub.waitForTransactionReceipt({ hash: await wallet.writeContract({ address: a.contract, abi: SILA_ANCHOR_ABI, functionName: "anchor", args: [BigInt(b3!.n), `0x${"ab".repeat(32)}`, `0x${prev.root}`, 1n, 1n, 1] }) });
    await expect(anchorPending(pool, a)).rejects.toThrow(new RegExp(`batch ${b3!.n}: the contract holds`));
    expect((await pool.query("select state from ledger_batches where n = $1", [b3!.n])).rows[0].state).not.toBe("anchored");
  });
});

describe("a proof's anchor, Sila's only in Sila's contract (QA SEC-22)", () => {
  it("a contract of the same shape someone else deployed confirms nothing, whatever its node answers", async () => {
    // a made-up event in a batch of one's own, anchored in one's own contract, and a node that says yes to all of it
    const contract = "0x00000000000000000000000000000000000000ee", root = "ab".repeat(32);
    const p = { batch: { n: 7, root, anchor: { chainId: 137, contract, tx: `0x${"cd".repeat(32)}`, block: 1 } } } as unknown as ProofBundle;
    const yes: Rpc = async (method, params) => ({
      eth_chainId: "0x89",
      eth_call: String((params[0] as { data?: string } | undefined)?.data).startsWith(SELECTORS.isRevoked) ? "0x0" : "0x1",
      eth_getTransactionReceipt: { status: "0x1", blockNumber: "0x1", logs: [{ address: contract, topics: [BATCH_ANCHORED, "0x7", `0x${root}`] }] },
      eth_getBlockByNumber: { timestamp: "0x1" },
    } as Record<string, unknown>)[method];
    expect(await checkOnChain(p, yes)).toMatchObject({ ok: false, why: "notSila", detail: expect.stringMatching(/isn't Sila's/) });
    // (the same answers, for a contract pinned as Sila's: confirmed)
    expect(await checkOnChain(p, yes, [{ chainId: 137, contract }])).toMatchObject({ ok: true, block: 1 });
  });
});
