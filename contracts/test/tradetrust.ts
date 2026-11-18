import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { keccak256, toHex, type Abi, type Hex } from "viem";

// TradeTrust's title contracts, deployed unmodified from the pinned published package (research/23 §8.2): the eBL's
// life on chain for a corridor that asks for it, step for step with Sila's eBL — issued to the shipper, endorsed to
// the buyer, surrendered to the carrier, accepted and shredded. Nobody else can move it.

const art = (name: string) => JSON.parse(readFileSync(new URL(`../node_modules/@tradetrust-tt/token-registry/dist/artifacts/${name}.sol/${name}.json`, import.meta.url), "utf8")) as { abi: Abi; bytecode: Hex };
const FACTORY = art("TitleEscrowFactory"), TOKEN = art("TradeTrustToken"), ESCROW = art("TitleEscrow");

describe("TradeTrust title contracts (published 5.5.2, unmodified)", () => {
  it("carry an eBL from issue to surrender, with no one else able to move it", async () => {
    const { viem } = await network.create();
    const [carrier, shipper, buyer, stranger] = await viem.getWalletClients();
    const pub = await viem.getPublicClient();
    const deployed = async (hash: Hex) => (await pub.waitForTransactionReceipt({ hash })).contractAddress!;
    const factory = await deployed(await carrier.deployContract({ abi: FACTORY.abi, bytecode: FACTORY.bytecode }));
    const registry = await deployed(await carrier.deployContract({ abi: TOKEN.abi, bytecode: TOKEN.bytecode, args: ["Carrier eBL registry", "EBL", factory] }));
    const read = (address: Hex, abi: Abi, functionName: string, args: unknown[] = []) => pub.readContract({ address, abi, functionName, args });
    const write = async (who: typeof carrier, address: Hex, abi: Abi, functionName: string, args: unknown[]) =>
      pub.waitForTransactionReceipt({ hash: await who.writeContract({ address, abi, functionName, args }) });

    // the token's id: the eBL's hash in Sila's ledger
    const tokenId = BigInt(keccak256(toHex("eBL COSU6123456780 · SF-26-0412")));
    await write(carrier, registry, TOKEN.abi, "mint", [shipper.account.address, shipper.account.address, tokenId, "0x"]);
    const escrow = (await read(factory, FACTORY.abi, "getEscrowAddress", [registry, tokenId])) as Hex;
    assert.equal(((await read(registry, TOKEN.abi, "ownerOf", [tokenId])) as string).toLowerCase(), escrow.toLowerCase(), "the escrow holds the token");
    assert.equal(((await read(escrow, ESCROW.abi, "holder")) as string).toLowerCase(), shipper.account.address.toLowerCase(), "issued to the shipper");

    // a stranger can't move it
    await assert.rejects(stranger.writeContract({ address: escrow, abi: ESCROW.abi, functionName: "transferHolder", args: [stranger.account.address, "0x"] }));

    // the shipper, owner and holder, endorses it to the buyer
    await write(shipper, escrow, ESCROW.abi, "transferOwners", [buyer.account.address, buyer.account.address, "0x"]);
    assert.equal(((await read(escrow, ESCROW.abi, "beneficiary")) as string).toLowerCase(), buyer.account.address.toLowerCase(), "the buyer owns it");
    assert.equal(((await read(escrow, ESCROW.abi, "holder")) as string).toLowerCase(), buyer.account.address.toLowerCase(), "and holds it");
    await assert.rejects(shipper.writeContract({ address: escrow, abi: ESCROW.abi, functionName: "transferHolder", args: [shipper.account.address, "0x"] }), "the shipper can't take it back");

    // the buyer surrenders it to the carrier for delivery; the carrier accepts and it's shredded
    await write(buyer, escrow, ESCROW.abi, "returnToIssuer", ["0x"]);
    assert.equal(((await read(registry, TOKEN.abi, "ownerOf", [tokenId])) as string).toLowerCase(), registry.toLowerCase(), "back with the carrier's registry");
    await assert.rejects(stranger.writeContract({ address: registry, abi: TOKEN.abi, functionName: "burn", args: [tokenId, "0x"] }), "only the carrier accepts");
    await write(carrier, registry, TOKEN.abi, "burn", [tokenId, "0x"]);
    assert.equal(await read(escrow, ESCROW.abi, "active"), false, "the escrow is closed");
  });
});
