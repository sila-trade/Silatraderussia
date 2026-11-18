# CargoX study → Kuwait platform

Research date: 2026-09-30. Subject: CargoX (cargox.io / cargox.digital), studied so we can build a similar platform for Kuwait.

## Read in this order

| # | Document | What it answers |
|---|---|---|
| 01 | [CargoX functional spec](01_CARGOX_FUNCTIONAL_SPEC.md) | Every module CargoX has and how each one works: onboarding/KYB, login, keys, roles, contacts, documents and envelopes, eBL, bank API, Egypt/UAE filings, AI, notifications, billing mechanics, API, white-label |
| 02 | [How CargoX is built](02_CARGOX_ARCHITECTURE.md) | Reconstructed architecture: front-ends, Django backend, data stores, the Polygon NFT + meta-transaction relay layer, integrations, infrastructure. What to copy and what to avoid. |
| 03 | [Target architecture for Kuwait](03_TARGET_ARCHITECTURE_KUWAIT.md) | Our design: the title-registry decision, modules, data model, signing (passkeys + PACI Mobile ID), core flows, Kuwait integrations, security, hosting, stack |
| 04 | [Build roadmap](04_ROADMAP.md) | Phases 0–4, epics and features, team, timeline, CargoX parity checklist, risks, KPIs, decisions needed |
| 05 | [North star](05_NORTH_STAR.md) | **Our main goal:** become Kuwait's consolidated trade and customs platform by the ~2030 MicroClear decision. The easy-to-swallow start (free Broker Desk), the stages, money, stakeholders, principles |
| 06 | [Customs product](06_CUSTOMS_PRODUCT.md) | The Kuwait Pre-Arrival Programme run on Sila: customs' problems, how it works, value for every party in the chain, deal shape, product names |
| 07 | [Platform](07_PLATFORM.md) | The platform's structure, users, customs roles and workflows |
| 08 | [CargoX parity](08_CARGOX_PARITY.md) | What CargoX does, where Sila stands, what we build and what we leave |
| 09 | [Financial potential](09_FINANCIAL_POTENTIAL.md) | The money model for Kuwait: scenarios, gates and funding |
| 10 | [Customs additions](10_CUSTOMS_ADDITIONS.md) | What to add once we have a relationship with customs, against CargoX's government offering, and in what order |
| 11 | [Workflow audit](11_WORKFLOW_AUDIT.md) | A real import followed party by party against the procedure |
| 12 | [Workflow audit 2](12_WORKFLOW_AUDIT_2.md) | Every party, every function, after arrival-to-collection |
| 13 | [eBL in Sila](13_EBL_IN_SILA.md) | Issuing bills of lading in Sila, against CargoX's eBL |
| 14 | [Workflow audit 3](14_WORKFLOW_AUDIT_3.md) | The demo, seat by seat |
| 15 | [Tariff checks](15_TARIFF_CHECKS.md) | What goods are checked against: Kuwait's tariff, agencies, prohibitions, origin |
| 16 | [Trade finance](16_TRADE_FINANCE.md) | Banks on a Kuwaiti import and the bank's link |
| 17 | [MVP and stages](17_MVP_AND_STAGES.md) | Readiness, the MVP, later stages and the customs connection |
| 18 | [Government value](18_GOVERNMENT_VALUE.md) | What customs gets from CargoX and from Sila, side by side; duty at stake, origin, the export declaration and the WCO dataset |
| 19 | [UI/UX audit](19_UX_AUDIT.md) | Every screen, every seat, desktop and phone, English and Arabic: what was wrong, what changed, what's left to decide |
| 20 | [Agencies and exporter checks](20_AGENCIES_AND_EXPORTERS.md) | The agency desk (PAFN, PAI) with measures, outcomes and the supplier's record; continuous verification of foreign exporters; the decisions on references, integration, shipping agents and filing |
| 21 | [AI scope](21_AI_SCOPE.md) | AI only reads uploads into fields; every check is a rule; only the sender confirms what Sila was unsure of |
| 22 | [Functional spec and backend readiness](22_FUNCTIONAL_SPEC.md) | Everything Sila does, consolidated: who uses it, what it holds, every action with who may take it, the rules, what the prototype simulates, and how to build the back end |
| 23 | [Build plan](23_BUILD_PLAN.md) | How the shell becomes a working product: gates, decisions, milestones and every step (server, documents, reading, checks, evidence and smart contracts, signatures, title, monitoring, production in Kuwait, docs), each with its "done when" |
| 24 | [The chain, as CargoX has it](24_CHAIN_PARITY.md) | What CargoX puts on chain, what Sila now does the same way, what each delivery and eBL move costs on Polygon and Base (measured), and the ways to pay nothing |

## Summary in eight points

1. **CargoX is one engine with specialisations on top.** Documents go into an "envelope", which is sealed, signed with the user's key and delivered to a connected company's inbox. eBLs, customs filings and bank flows are all variations on this engine.
2. **Under the "blockchain" label it is a centralised Django SaaS.** It runs on AWS Frankfurt behind Cloudflare. Each document is recorded as an NFT on Polygon; users sign hashes and CargoX relays them without users paying fees. Files are encrypted in a private IPFS cluster, and identity, pricing and workflow are all off-chain.
3. **Their scale came from Egypt's customs mandate, not from eBL demand.** Advance Cargo Information through NAFEZA has been compulsory since Oct 2021, and it produces about 99% of the roughly 16–20k documents a day. UAE MPCI and Abu Dhabi Customs are the next government products.
4. **The eBL is a complete DCSA 3.0 implementation:** 15 states, title tracked separately from possession, endorsements, surrender/amend/switch-to-paper, carrier APIs and PINT interoperability with other platforms. Real volume is still small: about 50 eBL issuances a day.
5. **Legal validity rests on a contractual rulebook** (English law, P&I-club approved) plus functional equivalence under the UN model law (MLETR) and the UK Electronic Trade Documents Act. It does not come from the blockchain itself.
6. **Kuwait: DL 148/2025 now lets electronic records and registers meet writing requirements**, but Kuwait has no model-law regime yet. Negotiable eBLs therefore need the rulebook approach until the law changes. Law 20/2014 gives PACI Mobile ID's protected signature full legal weight, and NCSC rules push hosting into Kuwait.
7. **Recommended design:** a sovereign registry-first platform. Every change is a signed command recorded in a hash-chained evidence ledger, which is periodically anchored to a public chain with a time-stamp. There are no per-document tokens and no token economics. It is DCSA/PINT-native, supports Arabic and English, and filings are built as plug-ins.
8. **Main goal and order (05):** become Kuwait's consolidated trade and customs platform by the ~2030 MicroClear decision, growing inward from the edges nobody owns:
   1. **documents:** a free, email-native **Broker Desk** for every mode and origin; nobody else changes behaviour, and brokers still file in MicroClear;
   2. **data:** a customs pre-arrival screening and verification pilot fed by broker-shared packs;
   3. **flow:** the port community system Kuwait lacks (delivery orders, release, gate appointments), eBL interoperability, banks, corridor plug-ins;
   4. **core:** the national trade single window at the 2030 decision.

## Evidence base

- `notes/`: detailed research notes (01–13), each with citations.
  - 01–06: site, legal, help centre, blog.
  - 07: API and data model, with 07b as the full schema dump.
  - 08–10: app code analysis.
  - 11: CargoX's technology and operations from external sources, including on-chain.
  - 12: eBL legal and standards landscape and competitors.
  - 13: Kuwait legal and regulatory environment.
  - 14: Kuwait integration landscape: customs (KGAC/MicroClear), ports, PACI Mobile ID, MOCI/KCCI, payments, banks, carriers, hosting and time-stamping. Its findings are folded into 03 §6.3, §8–9 and the 04 roadmap.
  - The planned adversarial verification passes were stopped before any finished, so every note is a single research pass. Some facts in notes 07 and 11 were checked directly: signature test vectors, on-chain transactions and live endpoints. Treat other numbers as indicative.
- `corpus/`: the downloaded public sources: site pages, help articles, developer docs, OpenAPI spec and price list. The client JS bundles are kept out of git.
