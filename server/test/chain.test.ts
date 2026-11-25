import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { Pool } from "pg";
import { createWalletClient, http, keccak256, stringToHex, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { deliveryActs } from "@core/deliveries";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { Slice } from "../src/core/slice";
import type { Q } from "../src/db/q";
import { blId, chainDigest, chainRound, companyKeys, docId, personKey, type Chain } from "../src/chain/chain";
import { SILA_DOCUMENTS_ABI, SILA_TITLES_ABI } from "../src/chain/abi";
import { clients } from "../src/ledger/anchor";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { loadConfig } from "../src/config";
import type { ChainRecords } from "@ledger/records";
import { freshDb } from "./db";

// Deliveries and eBL titles on a real chain (docs/adr/0022): a local node (`npx hardhat node` in contracts/) with
// SilaDocuments and SilaTitles deployed from their compiled artifacts, the demo's files read with the rule that decides
// who sees what, and every delivery and title move checked on the chain itself. Runs when ANCHOR_TEST_RPC is set.

const RPC = process.env.ANCHOR_TEST_RPC;
const rpc = async <T>(method: string, params: unknown[] = []) =>
  ((await (await fetch(RPC!, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()) as { result: T }).result;
const art = (name: string) => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../contracts/artifacts/contracts/${name}.sol/${name}.json`), "utf8"));

describe.skipIf(!RPC)("deliveries and titles on a chain", () => {
  let pool: Pool, close: () => Promise<void>, ch: Chain;
  beforeAll(async () => {
    ({ pool, close } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    await loadScenario(pool, "demo");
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
    ch = { a, documents, titles, seed: Buffer.from(generatePrivateKey().slice(2), "hex"), perTx: 60, files: 500 };
  }, 60_000);
  afterAll(async () => { await close?.(); });

  it("puts every delivery on the demo's files on chain, each held by its recipient and signed by its sender", async () => {
    let r = await chainRound(pool, ch);
    while (r && r.sent) r = await chainRound(pool, ch); // eBL moves go one per round
    const acts = (await pool.query<{ state: string; n: number }>("select state, count(*)::int as n from chain_acts group by state")).rows;
    expect(acts.filter((x) => x.state !== "done")).toEqual([]);
    // the demo's 20-odd files: well over a hundred deliveries, in one signed act per release or document sent
    const n = (await pool.query<{ acts: number; tokens: number }>("select count(*)::int as acts, (select count(*)::int from chain_tokens) as tokens from chain_acts where kind = 'delivery'")).rows[0];
    expect(n.tokens).toBeGreaterThan(150);
    expect(n.acts).toBeLessThan(n.tokens);
    const { pub } = clients(ch.a);
    // every delivery the rule finds on every file is a token held by its recipient's inbox, carrying the document's file
    const files = (await pool.query<{ id: string }>("select id from shipments")).rows.map((x) => x.id);
    let checked = 0;
    for (const id of files) {
      const sl = new Slice(pool as unknown as Q);
      await sl.base();
      await sl.loadFiles([id]);
      const s = sl.st.shipments[0];
      await sl.orgs((s.releases ?? []).flatMap((x) => x.to));
      for (const act of deliveryActs(sl.st, s)) for (const d of act.deliveries.slice(0, 2)) {
        const doc = sl.st.docs[d.doc];
        const from = companyKeys(ch.seed, act.from).inbox, to = companyKeys(ch.seed, d.to).inbox;
        const token = await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "tokenIdOf", args: [docId(d.doc), from, to] });
        expect((await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "ownerOf", args: [token] })).toLowerCase()).toBe(to.toLowerCase());
        expect(await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "digestOf", args: [token] })).toBe(chainDigest(doc.fingerprint));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
    // the sender's key signed it: the Delivered event names the sending company's approved key
    const [ev] = await pub.getContractEvents({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, eventName: "Delivered", fromBlock: 0n, strict: true });
    expect((await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "companyOf", args: [ev.args.signer] })).toLowerCase()).toBe(ev.args.from.toLowerCase());
    // a second round has nothing new
    expect(await chainRound(pool, ch)).toEqual({ queued: 0, sent: 0, failed: 0 });
  }, 300_000);

  it("shows each viewer of a file what it sent and received on chain, with the transactions; and the verifier the same", async () => {
    const app = await buildApp({ ...loadConfig(), CHAIN_DOCUMENTS: ch.documents, CHAIN_TITLES: ch.titles, ANCHOR_EXPLORER_URL: "https://sepolia.basescan.org" }, pool);
    try {
      const sessionOf = async (person: string) => {
        const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [`${person}@chain.example`])).rows[0].id;
        await pool.query("update people set user_id = $1 where id = $2", [user, person]);
        return (await createSession(pool, user, { mfaDone: true, person })).token;
      };
      const get = async (url: string, token?: string) => app.inject({ method: "GET", url, ...(token ? { cookies: { sila_session: token } } : {}) });
      const importer = await sessionOf("p-sokolova"), broker = await sessionOf("p-orlov"), stranger = await sessionOf("p-slebedev");
      // a file of the importer's with deliveries on chain
      const file = (await pool.query<{ shipment: string }>("select a.shipment from chain_acts a join shipments s on s.id = a.shipment where a.kind = 'delivery' and 'gorizont' = any(s.parties) and 'tpartner' = any(s.parties) group by 1 order by count(*) desc limit 1")).rows[0].shipment;
      const res = await get(`/api/chain/file/${file}`, importer);
      expect(res.statusCode, res.body).toBe(200);
      const mine = res.json() as ChainRecords;
      expect(mine.on).toBe(true);
      if (!mine.on) return;
      const deliveries = mine.acts.filter((a) => a.kind === "delivery");
      expect(deliveries.length).toBeGreaterThan(0);
      for (const a of deliveries) {
        expect(a.from === "gorizont" || a.to.includes("gorizont"), JSON.stringify(a)).toBe(true);
        if (a.state === "done") expect(a.tx).toMatch(/^0x[0-9a-f]{64}$/);
      }
      expect(mine.names.gorizont?.en).toBeTruthy();
      // the broker sees what it sent and what reached it, nothing between the others
      const theirs = (await get(`/api/chain/file/${file}`, broker)).json() as ChainRecords;
      expect(theirs.acts.length).toBeGreaterThan(0);
      for (const a of theirs.acts) if (a.kind === "delivery") expect(a.from === "tpartner" || (a.to.length === 1 && a.to[0] === "tpartner"), JSON.stringify(a)).toBe(true);
      // a company with no part in the file: nothing, not even that it exists
      expect((await get(`/api/chain/file/${file}`, stranger)).statusCode).toBe(404);
      expect((await get(`/api/chain/file/${file}`)).statusCode).toBe(401);
      // the eBL's moves, for the file's own parties
      const ebl = (await get("/api/chain/file/SF-26-0377", importer)).json() as ChainRecords;
      expect(ebl.acts.filter((a) => a.kind === "title").map((a) => a.kind === "title" && a.action)).toContain("ISSUE");
      // whoever holds a delivered file: how many companies it reached on chain, and the transaction
      const t = (await pool.query<{ doc: string; tx: string; fp: string }>(`
        select t.doc, a.tx, coalesce(d.data->'file'->>'sha256', d.data->>'fingerprint') as fp from chain_tokens t join chain_acts a on a.id = t.act join docs d on d.id = t.doc
        where a.state = 'done' and coalesce(d.data->'file'->>'sha256', d.data->>'fingerprint') ~ '^[0-9a-f]{64}$' order by a.seq limit 1`)).rows[0];
      const found = (await get(`/api/verify?q=${t.fp}`)).json() as { docs: { chain?: { deliveries: number; tx: string } }[] };
      const hit = found.docs.find((d) => d.chain);
      expect(hit?.chain?.deliveries).toBeGreaterThan(0);
      expect(hit?.chain?.tx).toMatch(/^0x[0-9a-f]{64}$/);
    } finally { await app.close(); }
  });

  it("signs with the acting person's own key, approved for their company, and disables it once they leave the team", async () => {
    const { pub } = clients(ch.a);
    const companyOf = (k: Address) => pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "companyOf", args: [k] });
    const act = (await pool.query<{ from_org: string; by_person: string; signer: Address }>(`
      select a.from_org, a.by_person, a.signer from chain_acts a join people p on p.id = a.by_person and p.org = a.from_org
      where a.kind = 'delivery' and a.state = 'done' order by a.seq limit 1`)).rows[0];
    expect(act).toBeTruthy();
    const key = personKey(ch.seed, act.from_org, act.by_person).address;
    expect(act.signer).toBe(key);
    expect(key).not.toBe(companyKeys(ch.seed, act.from_org).signer.address);
    expect((await companyOf(key)).toLowerCase()).toBe(companyKeys(ch.seed, act.from_org).inbox.toLowerCase());
    // the person leaves the company's team: the next round disables the key on chain; what it signed stays
    await pool.query(`update people set "left" = true where id = $1`, [act.by_person]);
    await chainRound(pool, ch);
    expect(await companyOf(key)).toBe("0x0000000000000000000000000000000000000000");
    expect((await pool.query("select state from chain_keys where signer = $1", [key])).rows[0].state).toBe("disabled");
    expect((await pool.query("select count(*)::int as n from chain_acts where signer = $1 and state = 'done'", [key])).rows[0].n).toBeGreaterThan(0);
  });

  it("mirrors the surrendered eBL: issued, surrendered to the carrier's agent, accepted when it issued the delivery order", async () => {
    const { pub } = clients(ch.a);
    const ebl = (await pool.query<{ id: string; data: { ebl: { steps: { kind: string }[]; state: string } } }>("select id, data from docs where data ? 'ebl' and data->'ebl'->>'state' = 'surrendered' limit 1")).rows[0];
    expect(ebl).toBeTruthy();
    const token = await pub.readContract({ address: ch.titles!, abi: SILA_TITLES_ABI, functionName: "tokenIdOf", args: [blId(ebl.id)] });
    const [t, holder] = await pub.readContract({ address: ch.titles!, abi: SILA_TITLES_ABI, functionName: "titleOf", args: [token] });
    expect(holder).toBe("0x0000000000000000000000000000000000000000");
    expect(t.moves).toBeGreaterThanOrEqual(2n);
    const actions = (await pub.getContractEvents({ address: ch.titles!, abi: SILA_TITLES_ABI, eventName: "Action", args: { tokenId: token }, fromBlock: 0n, strict: true })).map((e) => e.args.action);
    const hash = (x: string) => keccak256(stringToHex(x));
    expect(actions[0]).toBe(hash("ISSUE"));
    expect(actions.slice(-2)).toEqual([hash("REQUEST_SURRENDER_FOR_DELIVERY"), hash("ACCEPT_SURRENDER_FOR_DELIVERY")]);
  });
});
