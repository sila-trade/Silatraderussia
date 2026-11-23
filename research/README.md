# Research: CargoX, the platform's design, and the Russian market

Research date: 2026-09-30 onward. Subject: CargoX (cargox.io / cargox.digital), studied so we could build a similar
platform, and the decisions Sila took against it; the Russian market is in `notes/15_ext_russia_market.md`.

## Read in this order

| # | Document | What it answers |
|---|---|---|
| 01 | [CargoX functional spec](01_CARGOX_FUNCTIONAL_SPEC.md) | Every module CargoX has and how each one works: onboarding/KYB, login, keys, roles, contacts, documents and envelopes, eBL, bank API, Egypt/UAE filings, AI, notifications, billing mechanics, API, white-label |
| 02 | [How CargoX is built](02_CARGOX_ARCHITECTURE.md) | Reconstructed architecture: front-ends, Django backend, data stores, the Polygon NFT + meta-transaction relay layer, integrations, infrastructure. What to copy and what to avoid. |
| 13 | [eBL in Sila](13_EBL_IN_SILA.md) | Issuing bills of lading in Sila, against CargoX's eBL |
| 21 | [AI scope](21_AI_SCOPE.md) | AI only reads uploads into fields; every check is a rule; only the sender confirms what Sila was unsure of |
| 22 | [Functional spec](22_FUNCTIONAL_SPEC.md) | Everything Sila does, consolidated: who uses it, what it holds, every action with who may take it, the rules |
| 24 | [The chain, as CargoX has it](24_CHAIN_PARITY.md) | What CargoX puts on chain, what Sila does the same way, what each delivery and eBL move costs on Polygon and Base (measured), and the ways to pay nothing |
| 27 | [Sila's decisions against CargoX](27_DECISIONS_VS_CARGOX.md) | Where the value to customs comes from, decision by decision |

The architecture as built is in `docs/architecture/ARCHITECTURE.md` and the decisions in `docs/adr/`; the order of an
import into Russia, step by step, is `docs/build/TRADE-FLOWS.md`.

## Summary in six points

1. **CargoX is one engine with specialisations on top.** Documents go into an "envelope", which is sealed, signed with the user's key and delivered to a connected company's inbox. eBLs, customs filings and bank flows are all variations on this engine.
2. **Under the "blockchain" label it is a centralised Django SaaS.** It runs on AWS Frankfurt behind Cloudflare. Each document is recorded as an NFT on Polygon; users sign hashes and CargoX relays them without users paying fees. Files are encrypted in a private IPFS cluster, and identity, pricing and workflow are all off-chain.
3. **Their scale came from Egypt's customs mandate, not from eBL demand.** Advance Cargo Information through NAFEZA has been compulsory since Oct 2021, and it produces about 99% of the roughly 16–20k documents a day. UAE MPCI and Abu Dhabi Customs are the next government products.
4. **The eBL is a complete DCSA 3.0 implementation:** 15 states, title tracked separately from possession, endorsements, surrender/amend/switch-to-paper, carrier APIs and PINT interoperability with other platforms. Real volume is still small: about 50 eBL issuances a day.
5. **Legal validity rests on a contractual rulebook** (English law, P&I-club approved) plus functional equivalence under the UN model law (MLETR) and the UK Electronic Trade Documents Act. It does not come from the blockchain itself.
6. **Sila's design:** a registry-first platform hosted in the country it serves. Every change is a signed command recorded in a hash-chained evidence ledger, periodically anchored to a public chain with a time-stamp. There are no per-document tokens and no token economics. It is DCSA/PINT-native, and filings are built as plug-ins.

## Evidence base

- `notes/`: detailed research notes, each with citations.
  - 01–06: CargoX's site, legal, help centre, blog.
  - 07: API and data model, with 07b as the full schema dump.
  - 08–10: app code analysis.
  - 11: CargoX's technology and operations from external sources, including on-chain.
  - 12: eBL legal and standards landscape and competitors.
  - 15: the Russian market.
  - Every note is a single research pass. Some facts in notes 07 and 11 were checked directly: signature test vectors, on-chain transactions and live endpoints. Treat other numbers as indicative.
- `corpus/`: the downloaded public sources: site pages, help articles, developer docs, OpenAPI spec and price list. The client JS bundles are kept out of git.
- `models/russia-financials/`: the business plan's revenue model.
