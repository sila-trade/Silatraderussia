import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Pool } from "pg";
import { createWalletClient, http, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { chainRound, recordRound, recordsFrom, seedFrom, type Chain, type Records } from "../src/chain/chain";
import { SILA_DOCUMENTS_ABI } from "../src/chain/abi";
import { loadConfig } from "../src/config";
import { clients } from "../src/ledger/anchor";
import { freshDb } from "./db";

// The chain as a plug-in (docs/adr/0022): with no chain connected, every delivery and title move is recorded as the
// act it will be, and nothing is sent; once a chain is connected, the whole backlog goes on chain, in order, signed as it
// would have been. Recording runs everywhere; publishing when ANCHOR_TEST_RPC points at a local node.

const RPC = process.env.ANCHOR_TEST_RPC;
const art = (name: string) => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../contracts/artifacts/contracts/${name}.sol/${name}.json`), "utf8"));

describe("the chain as a plug-in", () => {
  let pool: Pool, close: () => Promise<void>;
  const records: Records = { seed: seedFrom("a long random secret for this test only, not hex at all"), files: 500 };
  beforeAll(async () => {
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
  }, 60_000);
  afterAll(async () => { await close?.(); });

  it("takes any long secret as the seed, or 32 bytes in hex, and records nothing without one", () => {
    expect(seedFrom(`0x${"ab".repeat(32)}`)).toEqual(Buffer.from("ab".repeat(32), "hex"));
    expect(seedFrom("x".repeat(40))).toHaveLength(32);
    const base = loadConfig();
    expect(recordsFrom({ ...base, CHAIN_KEY_SEED: undefined })).toBeNull();
    expect(recordsFrom({ ...base, CHAIN_KEY_SEED: "y".repeat(40) })).not.toBeNull();
  });

  it("records every delivery and title move with no chain, and sends nothing", async () => {
    let r = await recordRound(pool, records);
    while (r && r.queued) r = await recordRound(pool, records);
    const acts = (await pool.query<{ kind: string; state: string; n: number }>("select kind, state, count(*)::int as n from chain_acts group by kind, state")).rows;
    expect(acts.filter((a) => a.state !== "pending")).toEqual([]);
    expect(acts.find((a) => a.kind === "delivery")!.n).toBeGreaterThan(20);
    expect(acts.find((a) => a.kind === "title")!.n).toBeGreaterThan(0);
    expect((await pool.query("select 1 from chain_acts where tx is not null")).rowCount).toBe(0);
    expect((await pool.query<{ n: number }>("select count(*)::int as n from chain_tokens")).rows[0].n).toBeGreaterThan(100);
    // a second round with nothing new on the files records nothing more
    expect(await recordRound(pool, records)).toEqual({ queued: 0 });
  });

  it.skipIf(!RPC)("publishes the whole backlog once a chain is connected", async () => {
    const rpc = async <T>(method: string) => ((await (await fetch(RPC!, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }) })).json()) as { result: T }).result;
    const chainId = Number(await rpc<string>("eth_chainId"));
    const [deployer] = await rpc<Hex[]>("eth_accounts");
    const relayer = privateKeyToAccount(generatePrivateKey());
    const a = { rpcUrl: RPC!, chainId, contract: "0x0000000000000000000000000000000000000000" as Hex, signer: relayer, confirmations: 1 };
    const { pub } = clients(a);
    const wallet = createWalletClient({ account: deployer, chain: pub.chain, transport: http(RPC!) });
    await pub.waitForTransactionReceipt({ hash: await wallet.sendTransaction({ to: relayer.address, value: 10n ** 20n }) });
    const deploy = async (name: string, args: unknown[]) =>
      (await pub.waitForTransactionReceipt({ hash: await wallet.deployContract({ abi: art(name).abi, bytecode: art(name).bytecode, args }) })).contractAddress! as Address;
    const documents = await deploy("SilaDocuments", [deployer, relayer.address, relayer.address]);
    const titles = await deploy("SilaTitles", [deployer, documents, relayer.address, relayer.address]);
    const ch: Chain = { ...records, a, documents, titles, perTx: 60 };
    const backlog = (await pool.query<{ n: number }>("select count(*)::int as n from chain_acts")).rows[0].n;
    let r = await chainRound(pool, ch);
    while (r && r.sent) r = await chainRound(pool, ch);
    // everything recorded before is on chain now, nothing queued twice
    expect((await pool.query<{ state: string; n: number }>("select state, count(*)::int as n from chain_acts group by state")).rows).toEqual([{ state: "done", n: backlog }]);
    const delivered = await pub.getContractEvents({ address: documents, abi: SILA_DOCUMENTS_ABI, eventName: "Delivered", fromBlock: 0n });
    expect(delivered.length).toBe((await pool.query<{ n: number }>("select count(*)::int as n from chain_tokens")).rows[0].n);
  }, 300_000);
});
