import { network } from "hardhat";

// Deploy SilaAnchor, SilaDocuments and SilaTitles to the network Hardhat is pointed at (`--network localhost` for a local
// node; a testnet once a funded deployer is configured). ADMIN is the admin (a Safe multisig beyond development),
// ANCHORER the anchoring service's address, which also registers companies and relays deliveries (docs/adr/0022). The
// addresses it prints go into the server's ANCHOR_CONTRACT, CHAIN_DOCUMENTS and CHAIN_TITLES and are recorded in the
// ledger docs.

const { viem } = await network.create();
const [deployer] = await viem.getWalletClients();
const admin = (process.env.ADMIN ?? deployer.account.address) as `0x${string}`;
const anchorer = (process.env.ANCHORER ?? "0x0000000000000000000000000000000000000000") as `0x${string}`;
const name = process.env.NAME ?? "Sila evidence ledger";
const anchor = await viem.deployContract("SilaAnchor", [name, admin, anchorer]);
const documents = await viem.deployContract("SilaDocuments", [admin, anchorer, anchorer]);
const titles = await viem.deployContract("SilaTitles", [admin, documents.address, anchorer, anchorer]);
const pub = await viem.getPublicClient();
console.log(JSON.stringify({ chainId: await pub.getChainId(), contract: anchor.address, documents: documents.address, titles: titles.address, admin, anchorer, name }, null, 2));
