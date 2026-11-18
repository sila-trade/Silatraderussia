import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { hashTypedData, keccak256, stringToHex, toHex, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

// SilaDocuments and SilaTitles as the server uses them (docs/adr/0022): a company's key signs the act off chain
// (EIP-712, the typed data the server builds), Sila's relayer sends it and pays for it, the recipient's inbox holds the
// token. The companies' keys never hold gas. And what each costs, in gas (research/24).

const DELIVERIES = {
  Deliveries: [{ name: "from", type: "address" }, { name: "deliveries", type: "Delivery[]" }, { name: "deadline", type: "uint64" }],
  Delivery: [{ name: "document", type: "bytes32" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "docType", type: "bytes16" }],
} as const;
const MOVE = {
  Move: [
    { name: "tokenId", type: "uint256" }, { name: "action", type: "bytes32" }, { name: "to", type: "address" },
    { name: "data", type: "bytes32" }, { name: "moves", type: "uint64" }, { name: "deadline", type: "uint64" },
  ],
} as const;
const ISSUE = {
  Issue: [{ name: "bl", type: "bytes32" }, { name: "carrier", type: "address" }, { name: "to", type: "address" }, { name: "digest", type: "bytes32" }, { name: "deadline", type: "uint64" }],
} as const;
const code = (t: string) => stringToHex(t, { size: 16 });

describe("SilaDocuments and SilaTitles, signed off chain and relayed", () => {
  it("deliver on the company's EIP-712 signature with gas paid by Sila, and carry an eBL from issue to surrender", async () => {
    const { viem } = await network.create();
    const [admin, relayer] = await viem.getWalletClients();
    const pub = await viem.getPublicClient();
    const docs = await viem.deployContract("SilaDocuments", [admin.account.address, admin.account.address, relayer.account.address]);
    const titles = await viem.deployContract("SilaTitles", [admin.account.address, docs.address, relayer.account.address, admin.account.address]);
    const company = () => ({ inbox: privateKeyToAccount(generatePrivateKey()).address, key: privateKeyToAccount(generatePrivateKey()) });
    const [supplier, importer, broker, forwarder, carrier] = [company(), company(), company(), company(), company()];
    const done = async (hash: Hex) => pub.waitForTransactionReceipt({ hash });
    for (const c of [supplier, importer, broker, forwarder, carrier]) {
      await done(await docs.write.register([c.inbox]));
      await done(await docs.write.approveKey([c.inbox, c.key.address]));
    }
    assert.equal(await pub.getBalance({ address: importer.key.address }), 0n, "the company's key holds no gas");
    const deadline = (await pub.getBlock()).timestamp + 3600n;
    const relayed = { account: relayer.account };

    // one document to one company: the supplier sends its invoice (it reaches the importer first)
    const docDomain = { name: "SilaDocuments", version: "1", chainId: await pub.getChainId(), verifyingContract: docs.address } as const;
    const doc = (n: number, t = "INV") => ({ document: keccak256(toHex(`DOC-SF-26-0412-${t}-${n}`)), digest: keccak256(toHex(`file ${t} ${n}`)), docType: code(t) });
    const act = async (from: typeof supplier, deliveries: { document: Hex; to: Hex; digest: Hex; docType: Hex }[]) => {
      const message = { from: from.inbox, deliveries, deadline };
      const sig = await from.key.signTypedData({ domain: docDomain, types: DELIVERIES, primaryType: "Deliveries", message });
      return { message, sig };
    };
    const one = await act(supplier, [{ ...doc(1), to: importer.inbox }]);
    assert.equal(await docs.read.deliveriesHash([one.message]), hashTypedData({ domain: docDomain, types: DELIVERIES, primaryType: "Deliveries", message: one.message }), "the server's typed data is the contract's");
    const r1 = await done(await docs.write.deliver([one.message, supplier.key.address, one.sig], relayed));
    const id = await docs.read.tokenIdOf([doc(1).document, supplier.inbox, importer.inbox]);
    assert.equal((await docs.read.ownerOf([id])).toLowerCase(), importer.inbox.toLowerCase(), "the importer's inbox holds it");
    assert.equal(await docs.read.digestOf([id]), doc(1).digest);

    // a release: the importer releases five documents to the broker and the forwarder, one signature for ten tokens
    const five = ["INV", "PL", "COO", "BL", "INSCERT"].map((t) => doc(2, t));
    const release = await act(importer, [broker, forwarder].flatMap((c) => five.map((d) => ({ ...d, to: c.inbox }))));
    const r10 = await done(await docs.write.deliver([release.message, importer.key.address, release.sig], relayed));
    assert.equal(await docs.read.balanceOf([broker.inbox]), 5n);
    // a round of what waited: forty acts of one document each, in one transaction
    const acts = await Promise.all(Array.from({ length: 40 }, (_, i) => act(supplier, [{ ...doc(100 + i), to: importer.inbox }])));
    const r40 = await done(await docs.write.deliverMany([acts.map((a) => a.message), acts.map(() => supplier.key.address), acts.map((a) => a.sig)], relayed));
    assert.equal(await docs.read.balanceOf([importer.inbox]), 41n);

    // an eBL: issued by the carrier to the supplier, possession to the importer, surrendered for delivery and accepted
    const titleDomain = { ...docDomain, name: "SilaTitles", verifyingContract: titles.address } as const;
    const bl = keccak256(toHex("eBL COSU6123456780"));
    const issueMsg = { bl, carrier: carrier.inbox, to: supplier.inbox, digest: keccak256(toHex("the bill")), deadline };
    const issueSig = await carrier.key.signTypedData({ domain: titleDomain, types: ISSUE, primaryType: "Issue", message: issueMsg });
    const rIssue = await done(await titles.write.issue([bl, carrier.inbox, supplier.inbox, issueMsg.digest, deadline, carrier.key.address, issueSig], relayed));
    const tokenId = await titles.read.tokenIdOf([bl]);
    const move = async (by: typeof supplier, action: string, to: Hex, moves: bigint) => {
      const message = { tokenId, action: keccak256(toHex(action)), to, data: `0x${"0".repeat(64)}` as Hex, moves, deadline };
      const sig = await by.key.signTypedData({ domain: titleDomain, types: MOVE, primaryType: "Move", message });
      return done(await titles.write.move([message, by.key.address, sig], relayed));
    };
    const zero = "0x0000000000000000000000000000000000000000" as Hex;
    const rMove = await move(supplier, "TRANSFER_POSSESSION", importer.inbox, 0n);
    const rReq = await move(importer, "REQUEST_SURRENDER_FOR_DELIVERY", zero, 1n);
    const rAcc = await move(carrier, "ACCEPT_SURRENDER_FOR_DELIVERY", zero, 2n);
    const [, holder] = await titles.read.titleOf([tokenId]);
    assert.equal(holder, zero, "burned on surrender");

    console.log(`gas: one delivery ${r1.gasUsed}; a release of 10 under one signature ${r10.gasUsed} (${r10.gasUsed / 10n} each); `
      + `40 acts in one transaction ${r40.gasUsed} (${r40.gasUsed / 40n} each); eBL issue ${rIssue.gasUsed}, transfer ${rMove.gasUsed}, `
      + `surrender ${rReq.gasUsed}, accept ${rAcc.gasUsed}`);
    assert.ok(r10.gasUsed / 10n < r40.gasUsed / 40n && r40.gasUsed / 40n < r1.gasUsed, "batching costs less per delivery");
  });
});
