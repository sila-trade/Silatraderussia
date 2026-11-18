// A local chain ready for the anchoring service and the deliveries on chain (docs/adr/0022): a fresh anchoring key funded
// by the node's first (unlocked) account, SilaAnchor deployed with that key as its anchorer, and SilaDocuments and
// SilaTitles with it as their registrar and relayer, with a fresh seed for the companies' keys. Writes the server's settings as KEY=value lines to the file
// named (a CI env file, say), never to the log. Local nodes only: the key is made here and thrown away.
//   node scripts/local-anchor.mjs http://127.0.0.1:8545 anchor.env
import fs from "node:fs";
import { createPublicClient, createWalletClient, http, parseEther } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const [rpc = "http://127.0.0.1:8545", out = "anchor.env"] = process.argv.slice(2);
const call = async (method, params = []) => (await (await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()).result;
const chainId = Number(await call("eth_chainId"));
if (chainId !== 31337) throw new Error(`refusing chain ${chainId}: this script is for a local node`);
const [deployer] = await call("eth_accounts");
const chain = { id: chainId, name: "local", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [rpc] } } };
const pub = createPublicClient({ chain, transport: http(rpc) });
const wallet = createWalletClient({ account: deployer, chain, transport: http(rpc) });
const key = generatePrivateKey(), anchorer = privateKeyToAccount(key);
await pub.waitForTransactionReceipt({ hash: await wallet.sendTransaction({ to: anchorer.address, value: parseEther("10") }) });
const deploy = async (name, args) => {
  const a = JSON.parse(fs.readFileSync(new URL(`../artifacts/contracts/${name}.sol/${name}.json`, import.meta.url), "utf8"));
  return (await pub.waitForTransactionReceipt({ hash: await wallet.deployContract({ abi: a.abi, bytecode: a.bytecode, args }) })).contractAddress;
};
const contract = await deploy("SilaAnchor", ["Sila evidence ledger (local)", deployer, anchorer.address]);
const documents = await deploy("SilaDocuments", [deployer, anchorer.address, anchorer.address]);
const titles = await deploy("SilaTitles", [deployer, documents, anchorer.address, anchorer.address]);
fs.writeFileSync(out, [`ANCHOR_RPC_URL=${rpc}`, `ANCHOR_CHAIN_ID=${chainId}`, `ANCHOR_CONTRACT=${contract}`, `ANCHOR_KEY=${key}`, "ANCHOR_CONFIRMATIONS=1", `ANCHOR_PUBLIC_RPC_URL=${rpc}`,
  `CHAIN_DOCUMENTS=${documents}`, `CHAIN_TITLES=${titles}`, `CHAIN_KEY_SEED=${generatePrivateKey()}`, ""].join("\n"), { mode: 0o600, flag: "a" });
console.log(`SilaAnchor ${contract}, SilaDocuments ${documents}, SilaTitles ${titles} on chain ${chainId}, anchorer and relayer ${anchorer.address}`);
