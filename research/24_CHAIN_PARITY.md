# 24 — The chain, as CargoX has it, at the lowest cost

Written 6 October 2026. The decision is ADR 0022; the contracts are `contracts/contracts/SilaDocuments.sol` and
`SilaTitles.sol`, the worker `server/src/chain/chain.ts`.

## 1. What CargoX puts on chain (research/02 §4)

- **Documents:** one ERC-721 token per document per recipient on Polygon PoS, minted to the recipient company's inbox
  address. The mint carries a digest, a type code and flags. About 83,000 a week (September 2026).
- **Title documents (eBLs):** a separate ERC-721 contract. The token moves with possession; each move carries an action
  (`TRANSFER_POSSESSION`, `REQUEST_SURRENDER_FOR_DELIVERY`, `ACCEPT_SURRENDER_FOR_DELIVERY`). It is burned when surrender
  is accepted.
- **Companies and keys:** each company's inbox is registered on chain; each user's key is approved for it, or disabled.
- **Gasless:** users sign a hash in the browser (`personal_sign`, not EIP-712: they can't see what they sign); CargoX's
  relay contract runs the call and pays independent relayers in its CXO token. Gas is about $0.01 a call; the CXO reward
  and burn about $0.60, roughly $4m a year.
- **Not published:** none of the contracts' source is verified.

## 2. What Sila had

Merkle roots of the evidence ledger, anchored by `SilaAnchor` (ADR 0009): every event provable, one transaction per
batch, but nothing on chain a trade party would recognise as its document or its bill. TradeTrust's title contracts were
pinned and tested, never wired in, and need each holder to send its own transactions (and so hold gas).

## 3. What Sila has now

| CargoX | Sila |
|---|---|
| A token per document per recipient, held by the recipient's inbox | The same (`SilaDocuments`). The token carries the file's SHA-256 and Sila's type code (`INV`, `BL`), readable on any explorer |
| Title tokens that move with possession, tagged with the action, burned on surrender | The same (`SilaTitles`), with DCSA's actions: transfer of possession, surrender for delivery (to the carrier or its agent at the port) and for amendment, accept, reject, amend, switch to paper, to and from other platforms |
| Inboxes registered, keys approved and disabled | The same: each person's own key, approved for their company when it first signs and disabled on chain when they leave the team. A key can also be a smart account (ERC-1271), so a person's passkey can sign on chain later |
| Transactions shown in the platform | The file's history lists each delivery and title move with its transaction; Verify shows them to whoever holds the file |
| Gasless: the user signs, the relayer pays | The same; the company signs EIP-712 typed data it can read, one signature per act (a release of five documents to two companies: one signature, ten tokens) |
| CXO reward and burn, about $0.60 a call | None: the relayer pays gas only |
| Unpublished contracts | Published, tested (unit, fuzz, signatures from viem), checked against the server's ABI, external audit before mainnet |
| Documents reach the chain when sent | Each delivery reaches the chain from the same rule that decides who sees what (ADR 0014): 262 tokens for the demo's files, in 69 signed acts |

Sila keeps its evidence ledger and its anchors as well: the chain shows each delivery and each title move; the ledger
proves every other event.

## 4. What it costs

Gas measured on the contracts (`contracts/test/documents.ts`); prices read from the networks on 6 October 2026
(Polygon PoS 241 gwei, POL $0.109; Base 0.006 gwei, ETH $2,703).

| | Gas | Polygon PoS | Base |
|---|---|---|---|
| A delivery, in an act of several (a release) | 64,081 | $0.0017 | $0.0010 |
| A delivery, acts of one document sharing a transaction | 66,723 | $0.0018 | $0.0011 |
| A lone delivery in its own transaction | 119,660 | $0.0031 | $0.0019 |
| An eBL from issue to surrender (issue, transfer, surrender, accept) | 401,640 | $0.011 | $0.0065 |
| A company registered with its key (once) | about 95,000 | $0.0025 | $0.0015 |

Base adds a small fee for the data it posts to Ethereum, a fraction of a tenth of a cent a delivery with blobs.

| Volume a year | Deliveries | Polygon PoS | Base |
|---|---|---|---|
| Design partners (500 files) | 12,500 | $21 | $13 |
| Early adoption (5,000 files) | 125,000 | $210 | $130 |
| Kuwait's brokered imports, all of them (490,000 files, research/09) | 12.25m | $20,600 | $12,700 |
| CargoX's volume (83,000 documents a week) | 4.3m | $7,200 | $4,500 |

What makes the difference with CargoX is the CXO reward, not the chain: the same work at gas only costs about 1/350 of
what CargoX pays.

## 5. The ways to pay nothing

1. **A test network, now.** Polygon Amoy or Base Sepolia: the same contracts, the same worker, test tokens from a
   faucet. Right for the hosted sandbox. Not evidence for real trade: test networks are reset or retired (Polygon
   retired Mumbai in 2024).
2. **Sponsored gas on Base.** Coinbase's developer platform pays gas for transactions sent through its paymaster: $600
   of credits on sign-up, and up to $15,000 more on application. At $0.001 a delivery that is 600,000 deliveries (about
   24,000 files), and up to 15 million (a year of Kuwait's whole volume). It sponsors ERC-4337 user operations, so the
   relayer becomes a smart account sending through Coinbase's bundler: a change in how the worker sends, not in the
   contracts (the smart account takes the relayer and registrar roles).
3. **Not a way:** a private chain of Sila's own. It costs nothing in gas, but nobody outside Sila can check it, which
   is the point of putting it on chain; and a rollup of Sila's own costs thousands of dollars a month to run.

## 6. Recommendation

- **Now:** run the sandbox on a test network (free), so every delivery and eBL move in the workflow simulation shows on
  a public explorer.
- **Mainnet:** Base, with Coinbase's credits, pays nothing for the first years and is the cheapest after them. Polygon
  PoS is CargoX's own chain, if being on the same network matters more than the cost; it is about 1.6 times Base's.
  Either takes the same contracts and configuration.
- **Before mainnet:** the external audit of the three contracts (gate G4), the companies' keys and the relayer in the
  HSM, the admin role behind a Safe, and the security page's sentence on what reaches the chain.

## 7. Decisions for the owner

| Decision | Options | Recommendation |
|---|---|---|
| Test network for the sandbox | Base Sepolia, Polygon Amoy | Base Sepolia (it becomes Base) |
| Mainnet | Base (cheapest, credits), Polygon PoS (CargoX's) | Base |
| Coinbase developer account for the credits | Sign up (an outside party) or pay gas from day one | Sign up; then the worker sends through the paymaster |
| What the public security page says reaches the chain | Change it when deliveries go on, or keep type codes off chain | Change it: type codes are what makes a token readable, as CargoX's are |

## 7. Plugging it in

The owner's decision (6 October): deploy as CargoX does, on Polygon PoS, later; build the system now so that it plugs
in. So the two halves are separate:

- **Recording, now.** Every delivery and eBL title move is recorded as it happens, as the act it will be on chain: the
  sending and receiving companies' inboxes, the token, the document's fingerprint and type, the person who acted. It
  needs only the key seed, which Render generates. Nothing is sent and nothing costs anything.
- **Publishing, when plugged in.** Three settings: `CHAIN_NETWORK=polygon` (the chain id, public node and explorer come
  with it), a relayer key holding a little POL, and the contracts' addresses from `npm run deploy:polygon`. On the next
  round the companies are registered, the keys of the people still on their teams approved, and the backlog sent in
  order, at the costs in §4. Polygon Amoy (`polygon-amoy`) is the same, on the test network.

