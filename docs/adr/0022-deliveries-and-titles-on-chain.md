# 0022: Every delivery of a document, and every eBL's title, on a public chain as CargoX records them

Date: 6 October 2026. Status: accepted. Supersedes in part 0009 (per-document tokens rejected) and research/23 §8.3.

## Context

ADR 0009 put Sila's evidence on chain as Merkle roots only: one transaction per batch, whatever the number of
documents. It proves no record changed, but the chain itself shows nothing a trade party recognises: no token per
document, no holder, no transfer. CargoX records each document transfer as an ERC-721 token minted to the recipient
company's inbox on Polygon, and each eBL's title as a token that moves with possession and is burned on surrender
(research/02 §4). The owner asked for the same, at minimal and ideally zero cost. The investigation, with measured gas
and the cost of each chain, is research/24.

## Decision

- **Two contracts, beside SilaAnchor** (`contracts/`, Solidity 0.8.28, OpenZeppelin 5.6, not upgradeable):
  - `SilaDocuments`: a token per document per recipient, held by the recipient company's inbox address, carrying the
    file's digest (SHA-256("sila:chain:doc:v1" || SHA-256(file)), never the file's own SHA-256, which is the key to its
    details on Sila's verifier; whoever holds the file can still work it out); Sila's document type code in ASCII; the
    sender's key in the event. Tokens never move. The sender
    can revoke one (it stays on record, marked). It also registers companies' inboxes and approves or disables their
    keys, as CargoX does.
  - `SilaTitles`: a token per eBL (per stay on Sila), held by the company that holds the bill, moved only on that
    company's signature, each move tagged with its action (CargoX's `TRANSFER_POSSESSION`,
    `REQUEST_SURRENDER_FOR_DELIVERY`, `ACCEPT_SURRENDER_FOR_DELIVERY`, and amendment, rejection, switch to paper and
    moves to and from other platforms), burned when surrender for delivery is accepted.
- **Gasless for companies, as CargoX.** Each act is signed by a key of the sending company and submitted by Sila's
  relayer, which pays. Unlike CargoX, which has users sign a hash they can't read, companies sign EIP-712 typed data,
  one signature per act as the person signed it in Sila (a release of five documents to two companies is one
  signature, ten tokens). A key can be a smart account (ERC-1271), so a person's passkey can sign on chain later
  without a contract change. No CXO-style token: the relayer pays gas only, which is what makes it cheap.
- **What goes on chain comes from one rule.** `deliveryActs` (`web/src/lib/sila/deliveries.ts`) reads a file with the
  rule that decides who sees what (ADR 0014): a release delivers its documents from the releasing company; a document
  that reaches a company by the rules of its step (the importer, an eBL's holders, the broker for the importer's
  papers) comes from the company that sent it into Sila. `titleMoves` turns an eBL's steps in Sila's register into the
  moves that record them; a surrender to the carrier's agent is accepted when that agent issues the delivery order.
- **The worker** (`server/src/chain/chain.ts`) runs every `CHAIN_INTERVAL_SECONDS` under the anchoring key's lock:
  files that changed are read, new deliveries and title steps are queued (`chain_acts`, `chain_tokens`), the companies
  on them are registered, each act is signed, tried alone (a refused act waits with the contract's reason and holds
  nothing else back), and sent up to 60 deliveries a transaction. A receipt lost in a restart is found on chain, never
  sent twice. eBL moves go one per bill per round, in order.
- **Keys, per person as on CargoX.** Each person signs with their own key, approved on chain for their company the
  first time it signs (`chain_keys`) and disabled on chain once they leave the company's team (or move to another);
  what they signed stays. An act no person took (Sila acting on a company's behalf), or one queued before its person
  left, is signed by the company's own key. eBL steps record the person who took them, so title moves are signed the
  same way. Keys are derived from `CHAIN_KEY_SEED` (development, testnet); production holds them in the HSM behind the
  same `LocalAccount` interface as the anchoring key. Inboxes are separate from keys, so a company can bring its own
  key, or a passkey account, and keep its inbox.
- **Seen in the product.** A file's history lists, for each viewer, the deliveries it sent or received and the moves of
  the file's eBLs, one line each with its transaction (`GET /api/chain/file/:id`); Sila Verify tells whoever holds a
  file how many companies it reached on chain, and the transaction.
- **Sila's register stays the legal record** (DL 148/2025). The chain shows every delivery and every title move, in
  order, signed, to anyone, as CargoX's does; Sila's register decides.
- **No names, no files on chain.** Companies are addresses; which company holds which is Sila's record. What the chain
  does show, as CargoX's does: which inbox sent how many documents of which type to which, and when.
- **Recorded now, published when a chain is plugged in** (6 October, the owner: deploy as CargoX does, later; build
  the system now). With `CHAIN_KEY_SEED` alone (any long secret; Render generates it), every delivery and title move is
  recorded as the act it will be on chain, with the companies' inboxes, the tokens and the acting person worked out,
  and nothing is sent. Plugging in is configuration: `CHAIN_NETWORK` (`polygon`, as CargoX; `base`; their test
  networks), a funded relayer key (`ANCHOR_KEY`) and the contracts (`npm run deploy:polygon` in `contracts/`). The
  network brings its chain id, public node and explorer. The worker then registers the companies, approves the keys of
  the people still on their teams, and sends the backlog in order, as it would have been sent; acts of people who left
  meanwhile are signed by their company's key. Sila's admin home shows what is recorded and, once connected, what is
  on chain and the relayer's balance. Held by `server/test/chain-records.test.ts`.

## Costs

- Measured (contracts/test/documents.ts): 64,000 gas per delivery when an act carries several, about 67,000 when acts of
  one document each share a transaction, 120,000 for a lone one; an eBL costs 145,000 to issue and 57,000 to 110,000
  per move. At 6 October 2026 prices that is about $0.0017 a delivery on Polygon PoS and $0.001 on Base, against the
  $0.60 a call CargoX pays in CXO. Kuwait's whole brokered import volume (490,000 files, about 25 deliveries each) would
  cost about $13,000 to $21,000 a year (research/24).
- The relayer's balance, the companies' keys and the contracts' admin are operational duties (runbook, HSM, a Safe for
  the admin role), and both contracts go through the external audit before mainnet (gate G4).
- The public site's security page says only fingerprints reach the chain. With deliveries on, the chain also carries
  document type codes and who-sent-to-whom between pseudonymous inboxes; the page changes with the owner's agreement
  when deliveries are switched on.
