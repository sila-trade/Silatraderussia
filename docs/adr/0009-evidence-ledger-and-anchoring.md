# 0009 · An evidence ledger in PostgreSQL, batched into Merkle trees, with only roots anchored on a public chain

**Context.** Sila's records must be checkable by anyone without trusting Sila, while the data stays in Kuwait (NCSC
framework) and the legal register is the database (DL 148/2025 gives effect to electronic registers, not tokens). One
token per document on a public chain costs gas per document, puts a footprint abroad and still depends on the
operator's keys (research/03 §2, research/23 §8).

**Superseded in part** by 0022 (6 October 2026): each delivery of a document and each eBL's title now go on the
same chain as tokens, the way CargoX records them; the ledger and its anchors stay as they are.

**Decision.**
- Every command writes, in its own transaction, one event per history it touches: a file's (`file:<id>`) or a
  company's (`org:<id>`). The event is RFC 8785 canonical JSON naming each changed row by a tagged SHA-256 of its
  content and each document by its fingerprint, and it links to the history's previous event. Histories are
  independent, so files never wait on each other. Events and batches are append-only (database triggers).
- Every few minutes the waiting events go into a batch: an RFC 6962 Merkle tree whose root links to the previous
  batch's root. Proof bundles (event, Merkle path, batch, anchor) are public by file hash; a file's history is for its
  parties; an integrity check compares every row with the digest its last event recorded.
- Each root is anchored by `SilaAnchor` (contracts/), which holds roots only, refuses a batch out of order or with the
  wrong previous root, reads like OpenAttestation's DocumentStore, uses OpenZeppelin AccessControl and has no upgrade
  path. The anchoring service sends one transaction per batch, recovers from lost receipts from the contract's own
  state, and signs through a replaceable account (a development key; an HSM in production).
- The shared ledger code (`web/src/lib/ledger`) imports nothing: the server installs Node's SHA-256, the public
  verifier an audited library, so both check proofs with the same code.
- Title on chain, where a corridor asks for it, uses TradeTrust's published contracts unmodified (pinned package
  version), never a contract of our own.
- Contracts are tested with Hardhat 3 (Foundry-style Solidity unit, fuzz and invariant tests on EDR) and Slither in CI.
  Foundry's own binaries can't be fetched in this build environment; the tests use only the standard cheatcodes, so
  Foundry can run them with a remapping for OpenZeppelin.

**Costs.** One write more per command (the event and its head), and a lock per history it extends. The chain, the
network fees and the anchoring key's custody become operational duties (runbooks, gate G4: external audit before
mainnet). Which public chain is a decision still open (research/23 §5); the code takes any EVM chain by configuration.
