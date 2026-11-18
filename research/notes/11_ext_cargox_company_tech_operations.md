# 11 — CargoX from external sources: company, technology, integrations, operations, scale

Research date: **2026-09-30**. Scope: independent external research (registries, regulators, P&I clubs, DCSA, partner press releases, block explorers / public RPC nodes, npm/GitHub, certificate-transparency logs, DNS) on **how the CargoX system is built and operated**, for the purpose of designing a comparable platform for Kuwait. The local CargoX corpus (`research/corpus/…`) was used only for cross-reference; where a fact comes from the corpus it is marked "(corpus)".

Conventions: **(verified on-chain)** = I queried the chain myself (Polygon/Ethereum public RPC `*.publicnode.com`, `polygon.drpc.org`, and Blockscout API) on 2026-09-30. **(inferred)** = my interpretation, not stated by any source. **(claim)** = company marketing claim, not independently verified. Stale or conflicting items are flagged with ⚠.

---

## 0. Executive summary (what matters for a Kuwait build)

1. **CargoX is a hybrid system: a conventional centralized SaaS (web app + REST API + database + private IPFS cluster + EDI gateways) that notarizes document "tokens" on a public chain.** Every document sent through the platform becomes an ERC-721 NFT minted on **Polygon PoS** (since Sept 2020; Ethereum mainnet 2018 to 2020). The document itself is encrypted and stored off-chain (IPFS); only a token id (the document UUID), a 32-byte digest and addressing data go on-chain. (verified on-chain + CargoX/IPFS Foundation sources)
2. **Users never pay gas.** Users sign a hash with their "blockchain key" (secp256k1, same as Ethereum). CargoX backend packages this as a **meta-transaction**. An open network of third-party **relayers** (official MIT-licensed `cxo-relay` Node/Electron app, npm since 2022-09-06) picks it up and submits `relayCall(...)` to CargoX's **CXORelay** contract `0xe957a692…2B2E`. The contract checks the user signature and a CargoX-signed reward voucher, executes the call against the document NFT contract, then pays the relayer in **CXO** and **burns an equal CXO amount**. (verified on-chain + official relayer source code)
3. **CXO (ERC-20, 2018 ICO) is still used on-chain for every relayed transaction in 2026.** The customer pays CargoX in fiat. CargoX tops up the relay contract with CXO (one ≈31k CXO deposit seen on 2026-09-29). Per relayed call the relay pays ≈US$0.30 in CXO to the relayer and burns about the same. On 2026-09-29: **36,398 CXO burned + 31,920 CXO paid to 369 relayer reward wallets**, about US$10.9k/day at US$0.16/CXO. That day's Polygon gas cost was ≈US$0.01 per call. (verified on-chain)
4. **Two document contract families.** The "record of authenticity" contract `0xdC3a1D0D…` is mint-only: one NFT per recipient, no transfers, and it carries ~99% of volume. The "title/possession" (eBL) contract `0x768B67f1…`, deployed 2024-06-05, emits action-coded events whose codes are `keccak256("TRANSFER_POSSESSION")`, `keccak256("REQUEST_SURRENDER_FOR_DELIVERY")` and `keccak256("ACCEPT_SURRENDER_FOR_DELIVERY")`, and burns the token on accepted surrender. This matches the two tiers in CargoX's price list. (verified on-chain; mapping to price list inferred)
5. **Measured scale (Polygon, 2026-09-21 → 27):** **83,374 document NFTs minted in one week**. Weekdays run 16k–20k/day, Fri ≈8.8k, Sat/Sun ≈3.5–4k. The week was 60.6k in Sept 2025, 60.0k in Sept 2024, 53.9k in Sept 2023 and 53.6k in Sept 2022. That is ≈4.3 M documents/yr at the current run-rate (≈3.1 M/yr in 2024–25). The peak hour was 1,843 mints (07–08 UTC), the peak minute 69 and the peak block 22. The cumulative total is consistent with CargoX's "14 million documents / 180,000 companies" claim of Sept 2026. (verified on-chain; annualization inferred)
6. **Egypt is the volume engine.** CargoX is the authorized "blockchain document transfer gateway" of Egypt's NAFEZA single window (built and run by MTS) for ACI. Seaborne ACI has been mandatory since Oct 2021 and air-freight ACI since Jan 2026. Nafeza issues the 19-digit ACID. Carriers verify ACIDs via MTS's public `VerifyACIDsRequest` REST service and put ACIDs into CUSCAR D95B manifests (`RFF+AFM`). (MTS guide v1.5, 9 Apr 2021; GTAI 2025)
7. **UAE:** CargoX is one of several accredited Technology Service Providers for NAIC's **MPCI**. It went live 31 Jul 2025 and enforcement started 1 Apr 2026. The NAIC interface is **UN/EDIFACT CUSCAR in → CONTRL (validation) + CUSRES (assessment: AC/ACW/RFI/DNL/PSF/EXP)**. CargoX offers JSON/REST, EDIFACT and SFTP to its users and runs a dedicated `naic-edi` service. (NAIC MPCI Business Spec v1.0, 15 Mar 2025; CargoX; CT logs)
8. **Interoperability:** DCSA **PINT** is live in production. The first live cross-platform eBL was CargoX ↔ edoxOnline with HMM/Suzano on 15 May 2025. The IG P&I list now shows CargoX **ST&C v1 (10 Feb 2020) and v2 (May 2025) + DCSA Standard Annex for eBL Platform Interoperability v.2**. (IG P&I, DCSA)
9. **Operations footprint, inferred from DNS and CT logs:**
   - Hosting: AWS **eu-central-1 (Frankfurt)** behind Cloudflare, with Kubernetes-style ELB hostnames.
   - Tooling: self-hosted GitLab with per-branch review apps, HashiCorp Vault, a self-hosted IPFS Cluster (plus backup cluster), RabbitMQ, Redis, Postgres operator, Elasticsearch/Kibana, Prometheus/Grafana/Alertmanager, Sentry, Metabase, SonarQube, Deepfence, and Eramba (GRC).
   - Environments: separate DR/recovery staging environments.
   - Dedicated services per government integration: `naic-edi`, `adc`, `ghana-aci`, `pint`, `aci-simulator`/`acid-mock`.
10. **Company:** CargoX d.o.o., Ameriška ulica 2, Ljubljana. Reg. no. 8160309000, VAT SI32431503, registered 7 Mar 2018, share capital €7,500. AJPES classifies it as "non-financial company under foreign control", size class "large", with 50–99 employees.
    - People: founder Štefan Kukman; CEO **Bojan Čekrlić** since 12 Jan 2024 (ex-CTO 2019–21, then COO).
    - Certifications: ISO/IEC 27001:2022 cert **SIQ I-153**, valid 2023-12-29 → 2026-12-29. DGC MLETR "Digital Trust: Verified" (Mar 2025).

---

## 1. Company basics

### 1.1 Legal entity and registry data

| Item | Value | Source (date) |
|---|---|---|
| Legal name | CargoX, poslovne rešitve in svetovanje d.o.o. (short: CARGOX d.o.o.; English "CargoX, blockchain solutions Ltd.", marketed as "CargoX Ltd.") | bizi.si (AJPES data), fetched 2026-09-30; cargox.io/company |
| Address | Ameriška ulica 2, 1000 Ljubljana, Slovenia | bizi.si; SIQ certificate; LinkedIn |
| Registration no. (matična) | 8160309000 | bizi.si |
| VAT | SI32431503 (VAT-registered) | bizi.si |
| Registered | 7 Mar 2018, Okrožno sodišče Ljubljana | bizi.si |
| Legal form / capital | d.o.o. (LLC), share capital €7,500, "mixed capital", private ownership | bizi.si "Matično podjetje" |
| SKIS sector | S.11003 "Non-financial corporations under foreign control" ⇒ the controlling owner is non-Slovenian (inferred: likely the ICO-era "CargoX Holding LTD", which is the npm author of the relayer app; jurisdiction not found) | bizi.si; npm `cxo-relay` package.json |
| Founders listed | 15 founder/shareholder entries (names paywalled) | bizi.si key persons |
| Governance | 1 director (zastopnik); supervisory board of 6 (chair, deputy, 4 members) | bizi.si key persons |
| Size class | "Velike enote" (large entity under Slovenian ZGD-1 criteria) with 50–99 employees. Under ZGD-1 that implies revenue and assets above the large-company thresholds (inferred; financials paywalled) | bizi.si |
| Activity (SKD) | K62.200 IT consultancy & management of computer systems; also K62.100 programming, K63.100 hosting/data processing, K62.900, N70.200, J60.200/J60.390 | bizi.si |
| Bank accounts | NLB (opened 2024-10-30), UniCredit Slovenia (2024-11-04), LON d.d. (2020-07-24) + 1 foreign account; earlier Intesa Sanpaolo (2018-02-23 → 2020-07-27), OTP (closed 2021/2024) | bizi.si |
| Last registry change | 2026-03-25 (bank account change) | bizi.si |

⚠ **Revenue:** GetLatka reports "US$81.7 M revenue (2024), 63 employees, US$200 M Series F at US$1 B valuation". The funding data belongs to the unrelated **Brazilian CargoX** (freight marketplace), so the whole Latka record is conflated and **must not be used**. No audited revenue figure was found (AJPES annual reports are behind the bizi.si paywall). This is a gap.

### 1.2 Headcount
- AJPES/bizi.si size band: **50–99 employees** (2026).
- LinkedIn company page: "51–200 employees", **68 employees listed**, 9,146 followers (fetched 2026-09-30).
- Latka: 60 (Sept 2025) / 63 (Nov 2025). Plausible for headcount even though its revenue and funding data are conflated.

### 1.3 Origins, ICO and people timeline

| Date | Event | Source |
|---|---|---|
| 2017 | Founded by **Štefan Kukman** as a spin-off of the container-booking platform **45HC** | cargox.io/company; innovation.treasury-management.com |
| 16–17 Jan 2018 | CXO token (`CargoXToken`) and `CargoXCrowdsale` contracts deployed on Ethereum (blocks 4,920,532 / 4,920,694) | verified on-chain (Blockscout) |
| 23 Jan 2018 | ICO raised **US$7 M in ~7 min 40 s** | AJOT, Seatrade Maritime, 24ur.com (Jan 2018) |
| 21 Mar 2019 | CTO **Janez Kranjc** talk at Blockchain Day 2019 (Laško) on how users avoid paying gas (meta-transactions) | cargox.io content hub |
| 2019–2021 | **Bojan Čekrlić** CTO (ex-CTO FirstBlood, ex-Parsek). He led the ISO 27001 programme from 2021 | cargox.io (Jan 2024 press release) |
| 2020–2022 | Janez Kranjc titled "Blockchain Solution Architect" (IPFS blog, Aug 2022). He is an npm maintainer of `cxo-relay` (j.kranjc@cargox.io) together with **Anže Vavpetič** (a.vavpetic@cargox.io) | blog.ipfs.tech 2022-08-03; registry.npmjs.org/cxo-relay |
| 2021–2022 | Igor Jakomin (Ph.D.) Deputy CEO, ex-COO; Vjeran Ortynski Chief Business Development Officer | cioinfluence (Jun 2021); FreightWaves (Mar 2022) |
| 12 Jan 2024 | **Bojan Čekrlić becomes CEO** (he had been COO). Kukman becomes "Founder & Strategic Partnership Director". Stated 2024 focus: Uganda and Abu Dhabi | cargox.io content hub (12 Jan 2024) |
| 2025–2026 | **Peter Kern**, VP Commercial (Finastra and TradeSun releases); **Patrick Vlačič**, VP (DCSA Annex release Jun 2026; AI forum). Rok Kranjc represents the company at ITFA 2026 | Finastra PR 24 Feb 2026; GTR 25 Mar 2026; LinkedIn |

⚠ The current CTO is **not publicly named** in any source found (gap).

---

## 2. Technology: blockchains used over time (verified on-chain)

### 2.1 Timeline

| Period | Chain / mechanism | Evidence |
|---|---|---|
| Jan 2018 → | **Ethereum mainnet**: CXO ERC-20 (fixed supply 215,119,015.62 CXO) and crowdsale | `0xb6EE9668771a79be7967ee29a63D4184F8097143` (verified source: TokenMarket `CrowdsaleToken` framework, Solidity 0.4.18, mintable/upgradeable/releasable), `0x6267B5376c809445c9432bd9f14A3808b00eaE2C` `CargoXCrowdsale` |
| Jun 2018 | Prototype "CargoX SmartBL" (symbol CxBL) as an **ERC-20** (supply 24, 4 holders) | `0x13e16b3d642B855613e72e45DbFDF8E5604F2702`, created 2018-06-15 by `0xe14Ab2A5…91AF` |
| 25 Oct 2018 → 10 Jun 2020 | **"CargoX SmartBL" ERC-721** on Ethereum: 5,594 tokens, ~16.5k txs, all sent by one CargoX sender EOA `0xB00b7699…DBA8` (central relayer, inferred) | `0xFc249b4A5adA66c25392C10b8F40AD284b6F185d`, created 2018-10-25 (block 6,579,741); last activity 2020-06-10 |
| 4 Apr 2020 → 11 Nov 2020 | **"CargoX Document" (CXO-DOC) ERC-721** on Ethereum with a **relay hub** (`setRelayHub` called 2020-04-04 and 2020-05-27). Documents are moved via relayed `relayCall(address,address,bytes,uint256,bytes)` (selector `0x71458ee2`, a GSN-style meta-transaction pattern). 67 holders, 819 transfers | `0xdD8834Bf87a5762671aCB2a1E30f5aCed0B118f7` (creator `0x91fFFD30…EEf4B`) |
| 23 Sep 2020 → | **Matic/Polygon PoS**: "CargoX Document" ERC-721 plus a legacy relay hub (same `0x71458ee2` ABI), both deployed the same day by deployer `0xd9185019…6139`. Publicly announced **2 Nov 2020**. The Ethereum doc contract was last used 2020-11-11 | `0xdC3a1D0DB41D9CBc43abb61eE627d675f3730b2B` (block 4,847,773); legacy relay `0x621ee310c784ab3d093f4a60423243aecb4016d3`; CargoX content hub 2 Nov 2020 |
| 4 Sep 2022 → | **CXORelay v2 ("Document Minter")** with CXO reward and burn, open to third-party relayers. `relayCall(address from, address recipient, bytes encodedFunction, uint256 nonce, bytes signature, uint256 reward, address rewardRecipient, bytes rewardSignature)` (selector `0xa1305b17`), event `TransactionRelayed(address indexed from, uint256 indexed nonce, bytes32 indexed encodedFunctionHash)` | `0xe957a692C97566EfC85f995162Fa404091232B2E` (created 2022-09-04, block 32,659,126). Kleros Curate tag: "CargoX's official Document Minter contract on Polygon". OLI tag "CXORelay"; ABI from official `cxo-relay` source |
| 15 Jan 2024 | Third "CargoX Document" ERC-721 (10 holders, no transfers observed); test/specialised instance (inferred) | `0xb914209E50469D4895FB107216967d3F310999C6` |
| 5 Jun 2024 → | **"CargoX Document" ERC-721 for title documents (eBL)**, with possession-transfer / surrender events (see §3.4). Deployment timing matches the HMM eBL integration (announced 26 Jun 2024, live 8 Jul 2024) (inferred) | `0x768B67f19A0d8F5EEbDB41c2baE3652DE58117EF` (block 57,797,329), 482 holder addresses |
| 2025–2026 | Same Polygon set; DCSA PINT interoperability added off-chain (§5.5) | — |

Other notes:
- **CXO on Polygon** is the PoS-bridge child token (`UChildERC20Proxy`) `0xf2ae0038696774d65E67892c9D301C5f2CbbDa58`. It holds 118.1 M CXO on Polygon and has 1,666 holders.
- All Polygon CargoX contracts are **unverified** (no published source). CXO on Ethereum is the only verified CargoX contract (Blockscout verification timestamp 2019-04-19).
- ⚠ Many **impostor "CargoX/CXO" tokens** exist on both chains, e.g. a "CargoX voucher [cargox.rewardcenter.site]" phishing token on Polygon and multiple fake 215M-supply clones on Ethereum. Only the addresses above are genuine; genuineness is established by deployer linkage and relay usage.
- **No Ethereum anchoring was observed.** The CargoX Nov 2020 post says CargoX "records all signed document transactions in its database to eventually replay them on Ethereum in the future". No evidence of such replay was found: the Polygon deployer has nonce 2 on Ethereum. This design choice keeps the signed meta-transactions portable.

### 2.2 Token standards used
- **ERC-721** for every document token. The token id is the platform's **document UUID as a 128-bit integer**. Example: devdocs `document_token_id` `75c6e24c-1639-4ffa-9741-2662c85e9ac5` appears in calldata as `0x…75c6e24c16394ffa97412662c85e9ac5`. On-chain sample: token `140983323563458463261785882621807253186` = `0x6a106683f51745a8919ff7e4fa4d56c2` = UUID `6a106683-f517-45a8-919f-f7e4fa4d56c2`. (verified on-chain; corpus devdocs cross-check)
- **ERC-20 CXO** for relayer rewards and burn (Polygon bridged copy).
- CargoX marketing (Polygon blog 21 May 2021, cargox.io/technology) describes the pattern as "tokenized document hashes sent between companies using ERC721 NFT tokens, highly encrypted documents stored on IPFS".

---

## 3. What an on-chain document transaction looks like (verified on-chain)

### 3.1 Actors
- **User key** (the "blockchain key", a secp256k1 key). It is held as an encrypted keystore file, as "key text" + password, via MetaMask, or as a raw private key (help center, corpus). The platform bundle also has an OAuth key type (corpus). The user **signs a hash** (`web3.eth.personal.sign(relayed_transaction.hash)`); they do not send a transaction. (corpus devdocs `examples/curl`, `examples/signing`)
- **CargoX backend** builds the inner call (`encodedFunction`), the `relay_nonce` and a **reward voucher** (`reward`, `rewardRecipient`, `rewardSignature`) for a specific relayer. It publishes pending signed jobs on a relay endpoint (§4.3).
- **Relayer**: an independent operator running `cxo-relay`, with a hot wallet paying POL gas and a reward address holding CXO.
- **CXORelay contract** `0xe957…2B2E` verifies the signatures, calls the target, pays and burns CXO, and emits `TransactionRelayed`.
- **Target NFT contract**: `0xdC3a…0b2B` (authenticity documents) or `0x768B…17EF` (title/eBL documents).

### 3.2 Worked example (Polygon, 2026-09-30 15:28:14 UTC, block 94,717,969)
Tx `0x1b98465ed90d0631f701bdbd953ba43c08132f192563364a20ee9916838d4836`:
- `from` = relayer hot wallet `0xf8fa10D8Aba5c5fb06dBE0866136C0117c39Fdb3` (account nonce 36,505, so a busy relayer). `to` = CXORelay `0xe957…2B2E`.
- Method `relayCall` (`0xa1305b17`):
  - `from` = `0xfFE6c771dD8634ED5e8Bd895B983f23961058ecb` (signing user key)
  - `recipient` = `0xdC3a1D0D…0b2B` (target NFT contract)
  - `encodedFunction` = `0x3266df5b…` (228 bytes)
  - `nonce` = 1500 (the user's relay nonce)
  - `signature` = 65-byte ECDSA
  - `reward` = 3,750,539,140,001,375,197 wei = **3.7505 CXO**
  - `rewardRecipient` = `0x81c6785495a5ecDEe742cdC497840E0F37644dF6` (relayer reward wallet)
  - `rewardSignature` = 65-byte CargoX voucher signature
- Inner call `0x3266df5b(...)` has 7 words:
  - word 0 = NFT receiver `0x73a53F0C…E8C7`
  - word 1 = tokenId (UUID)
  - word 2 = a 32-byte field; in the devdocs example it looks like a Keccak-256 content digest (inferred)
  - word 3 = small integer (9 here, 18 in the devdocs example; plausibly a document-type code, inferred)
  - word 4 = small integer (0xa2; 0x20 in the example)
  - word 5 = an address that differs per document in the devdocs example (purpose unknown)
  - word 6 = 1
  - ⚠ The function name is not in 4byte/openchain and the contract is unverified, so the field semantics are partly inferred.
- **Events emitted**, in order:
  1. ERC-721 `Transfer(0x0 → 0x73a53F0C…, tokenId 0x6a106683…56c2)`, i.e. a **mint**.
  2. CXO `Transfer(relay → 0x81c67854…, 1.87527 CXO)` (relayer reward).
  3. CXO `Transfer(relay → 0x…dEaD, 1.87527 CXO)` (**burn**).
  4. `TransactionRelayed(from=0xfFE6…, nonce=1500, encodedFunctionHash=0x4e8f7431…81df)`.
  5. Polygon native `LogFeeTransfer`.
- **Cost**: gas used 277,299 of 360,000 limit at 298.9 gwei = **0.0829 POL ≈ US$0.0094** (POL US$0.1136). The CXO paid is 3.75 CXO ≈ **US$0.60** at US$0.16/CXO: US$0.30 to the relayer and US$0.30 burned.

### 3.3 Daily activity measured (Polygon, UTC days)

| Day | CXORelay `TransactionRelayed` events | Distinct signing keys | Doc NFT mints on `0xdC3a` | Tx carrying mints | Distinct NFT receivers | eBL-contract Transfer events (mints) |
|---|---|---|---|---|---|---|
| Mon 2026-09-21 | 18,652 | – | 18,433 | – | 2,694 | 166 (61) |
| Tue 2026-09-22 | 16,121 | – | 15,957 | 14,678 | 2,357 | 156 (21) |
| Wed 2026-09-23 | 16,750 | – | 16,490 | 14,706 | 2,337 | 163 (28) |
| Thu 2026-09-24 | 16,564 | – | 16,180 | 14,464 | 2,403 | 197 (31) |
| Fri 2026-09-25 | 8,841 | – | 8,794 | 7,967 | 1,150 | 40 (0) |
| Sat 2026-09-26 | 3,574 | – | 3,565 | 3,285 | 490 | 5 (2) |
| Sun 2026-09-27 | 3,969 | 575 | 3,955 | – | – | – |
| Mon 2026-09-28 | 19,940 | – | 19,721 | 17,560 | 2,814 | 202 (54) |
| Tue 2026-09-29 | 18,213 (16,235 txs) | 2,735 | 18,003 | – | – | 194 (71) |

Other observations from these counts:
- `0xdC3a1D0D` showed **no peer-to-peer transfers and no burns** on any sampled 2026 day: every event was a mint. Authenticity-type documents are minted directly to each recipient, and the "sending" is the mint.
- Since 2026, several mints can share one relayed tx (e.g. 16,490 mints in 14,706 txs). Up to 2025 it was one mint per tx, so batching is a recent change.
- **Fri/Sat dip.** Fridays are about half a weekday and weekends about a fifth. This matches the Egyptian (Fri/Sat) weekend pattern plus the global weekend (inferred: Egypt ACI dominates).
- **Intraday profile (2026-09-29, mints per UTC hour 00→23):** 213, 482, 582, 535, 375, 948, 1,477, **1,843**, 1,788, 1,772, 1,651, 1,432, 1,415, 1,118, 1,109, 470, 139, 141, 155, 97, 81, 112, 28, 40.
  - Peak minute: 69 mints (≈1.15/s). Peak single block (1.5 s): 22 mints.
  - About 85% of volume falls between 05:00 and 15:00 UTC.

### 3.4 Title-document (eBL) contract `0x768B67f1…` — lifecycle as seen on-chain (2026-09-29)
- 343 logs:
  - 194 ERC-721 `Transfer` events (71 mints, 97 holder→holder transfers, 26 burns)
  - 123 events with topic0 `0x0a9bb94c…b132` (the "action" event)
  - 26 events with topic0 `0xb713bafa…49e5` (emitted together with each burn)
- The **action event**'s topics are (actor, **actionCode**, tokenId) and its data is (0, recipient). I brute-forced the action codes as `keccak256` of CargoX's own eBL operation names found in the app bundle (corpus):
  - `0x537dacff…6303` = **keccak256("TRANSFER_POSSESSION")**: 61 that day
  - `0x1f278296…a5e4` = **keccak256("REQUEST_SURRENDER_FOR_DELIVERY")**: 36
  - `0xb9fc9daa…2d83` = **keccak256("ACCEPT_SURRENDER_FOR_DELIVERY")**: 26, each accompanied by a **burn** of the token and the `0xb713bafa` event
- Transaction shapes seen:
  - 92× (action + transfer): transfer of possession, or surrender request, which moves the token to the carrier
  - 63× (mint only): issuance
  - 22× (action + burn + surrender-accepted event)
  - several batched multi-document variants
- Interpretation (inferred): issuance = mint to the first holder (shipper). Transfer/endorsement = ERC-721 transfer tagged with an action code. Surrender = transfer back to the carrier. Carrier acceptance = burn. This mirrors the DCSA action codes (ISSUE, TRANSFER, SURRENDER_FOR_DELIVERY, SACC…), and CargoX's API exposes operations such as `TRANSFER_POSSESSION`, `REQUEST_SWITCH_TO_PAPER` and `REQUEST_SURRENDER_FOR_DELIVERY` (corpus `postman_CargoX_EBL_APIs`).
- Title-document volume is small, **~150–200 on-chain eBL events per weekday** (≈40–70 issuances/day), compared with ~16–20k authenticity-document mints.

### 3.5 Growth over time (full UTC days; `0xdC3a` mints)

| Sample | Mints/day | Weekly total (Mon–Sun) |
|---|---|---|
| Wed 2020-10-28 | 2 | – |
| Wed 2020-12-16 | 5 | – |
| Wed 2021-03-24 | 8 | – |
| Wed 2021-07-14 (Egypt ACI pilot period) | 396 | – |
| Wed 2021-09-29 (just before mandatory ACI on 1 Oct 2021) | 1,080 | – |
| Wed 2022-03-23 | 7,828 | – |
| Week 2022-09-26 | 9,709–10,495 on Mon–Thu | **53,629** |
| Wed 2023-03-29 | 9,513 | – |
| Week 2023-09-25 | 10,066–11,855 on Mon–Thu | **53,860** |
| Wed 2024-03-27 | 10,655 | – |
| Week 2024-09-23 | 10,468–11,668 on Mon–Thu | **59,984** |
| Wed 2025-03-26 | 9,965 | – |
| Week 2025-09-22 | 10,870–12,256 on Mon–Thu | **60,561** |
| Wed 2025-12-17 | 13,095 (13,095 txs; 13,239 relay events; 75 eBL-contract transfers) | – |
| Wed 2026-03-25 | 15,273 in 13,866 txs (first sampled day with multi-document batching) | – |
| Wed 2026-06-24 | 15,190 in 13,455 txs (15,458 relay events; 231 eBL-contract transfers) | – |
| Week 2026-09-21 | 15,957–18,433 on Mon–Thu | **83,374** |

Interpretation:
- There was a step up of about 40% between Sept 2025 and Sept 2026. It started in Q4 2025 (Wednesdays: 10.9k in Sep 2025 → 13.1k in Dec 2025 → 15.3k in Mar 2026 → 16.5k in Sep 2026). Inferred causes: the **Egypt air-cargo ACI** phased roll-out in late 2025, mandatory from Jan 2026, and **UAE MPCI** (live Jul 2025, enforced Apr 2026).
- Summing the yearly run-rates since Q4 2021 gives ≈14–15 M documents. That matches the Sept 2026 LinkedIn claim of "14 million electronic trade documents … 180,000 companies" (inferred reconciliation: **CargoX "documents" ≈ Polygon NFT mints**).
- The legacy relay (before Sept 2022) was used by a single sender EOA (e.g. `0xe0ec1382…b169`) with no CXO fee: CargoX was paying gas itself.

---

## 4. CXO token and the relayer network

### 4.1 CXO facts
- ERC-20, 18 decimals, total supply **215,119,015.62 CXO**. Built on the TokenMarket crowdsale framework (Solidity 0.4.18), with mint agent, release agent and upgrade agent roles. (verified source on Blockscout)
- Ethereum holders ≈3,849; Polygon holders ≈1,666. Price ≈US$0.16 and market cap ≈US$34 M on 2026-09-30. (Blockscout/CoinGecko feed)
- Whitepaper-era allocation, as reported by third parties: 40% crowdsale, 25% development, 15% founders/team, 10% advisers, 8% partnerships, 2% bug bounties. The same summaries report a whitepaper "70% burn rate". ⚠ The observed on-chain split is about 50/50 reward/burn. (yellow.com summary, 2026; tradingview posts)
- **Burned so far on Polygon:** `0x…dEaD` holds **24,153,941 CXO**, ≈11.2% of total supply (verified 2026-09-30). A TradingView community post quotes "total burn since ICO 27,336,940" (Aug 2026), which also counts earlier burns; not reconciled (⚠).

### 4.2 Is CXO still used for fees?
**Yes, on-chain, but not by customers directly.**
- Customers pay CargoX in fiat or credits, including via card/Adyen (`adyen-payments.cargox.digital` exists in CT logs from 2023-12). See the price list in §9.
- The CXORelay contract holds a float: **67,661 CXO** and **27,743 USDT0** on 2026-09-30. The USDT0 is unexplained; possibly a stablecoin reward option (inferred).
- The float is topped up by CargoX: on 2026-09-29 there was one inbound transfer of **30,976.59 CXO from `0x7a4c6900…9f88`** (a CargoX treasury, inferred).
- Every relayed call pays the relayer `reward/2` and burns about `reward/2`.
- 2026-09-29 totals: **burned 36,397.63 CXO; paid 31,919.76 CXO to 369 distinct reward wallets**. The burn exceeds the payout, consistent with the rule that relayers holding less than 250k CXO get a proportional reward, with the remainder presumably burned (inferred from the pool rules below).
- **Economic implication (inferred):** CargoX spends roughly US$10–11k/day (≈US$4 M/yr at current volume and price) buying and distributing CXO to decentralise transaction submission. Actual Polygon gas is only about US$0.01 per tx.

### 4.3 Official relayer software (`cargox-holding/cxo-relay`, MIT)
- GitHub `github.com/cargox-holding/cxo-relay`. The npm package `cxo-relay` was created **2022-09-06**. Versions: 0.0.10 → 0.0.20 (2024-07-23). Author "CargoX Holding LTD". Maintainers are `jkranjccxo` (Janez Kranjc) and `anzevcargox` (Anže Vavpetič).
- Stack: TypeScript, **ethers v5**, React 18 + Ink (CLI UI), Electron 19 desktop app, Vite, Jest, `node-cache`, SWR.
- CLI: `cxo-relay --key <mnemonic|pk> --relayUrl <url> --rpcUrl <url> --rewardAddr <0x…> [--gas] [--gascap] [--doffa] [--refresh 20]`.
- Protocol, from the source (`api.js`, `utils/process-signatures.js`, `utils/hooks.js`):
  1. Every `refresh` seconds (default 20 s) it does `GET {relayUrl}?rewardRecipient=<addr>` and receives a JSON list of pending signatures. Each has `id, from, recipient, encoded_function, nonce, signature, reward, reward_recipient, reward_signature, relay_address, times_shown`.
  2. It fetches `GET {relayUrl}/constants/` (including `cxo_address`) and a gas endpoint that returns `result.SafeGasPrice` (Polygonscan gas-oracle format).
  3. It sorts jobs by `times_shown`, skips jobs already shown to others unless `--doffa` ("documents free for all") is set, and calls `CXORelay.relayCall(...)` with EIP-1559 fees.
  4. It caches processed ids for 24 h.
- ⚠ The production `relayUrl` is not in the package; operators receive it separately (gap).
- Community tooling: `brightknightx/cxo-free-me` (Python/web3) unsticks relayer hot-wallet nonces on Polygon by sending a dummy `relayCall` with 500 gwei gas. It hard-codes CXORelay `0xe957…2B2E`.
- Economics as reported by third-party summaries of CargoX statements:
  - The relayer is "rewarded with **$0.30 in CXO**" per transaction.
  - To earn the **full 50% reward you must hold ≥250k CXO** in the reward wallet; otherwise the reward is proportional.
  - Solo relaying needs "~100,000 CXO" to cover fees; smaller holders should join a **relay pool** (e.g. "CargoX Relay Pool", cargox-pool.com).
  - A relayer test started ~4 Mar 2022; the programme launched ~Sept 2022 (Reddit r/CargoXio posts 2022-03-04 / 2022-09-04 / Nov 2022, via mirrors).
  - ⚠ These are secondary sources; the on-chain behaviour matches them.

---

## 5. Off-chain architecture (external evidence)

### 5.1 Storage and cryptography
- **IPFS**: documents are "hashed, encrypted, enveloped, and stored on IPFS and accessible from any IPFS node" (IPFS Foundation ecosystem blog, 3 Aug 2022, quoting Janez Kranjc).
- Certificate-transparency logs show CargoX runs **its own IPFS Cluster per environment**: `ipfs-api.*`, `ipfs-cluster-api.*`, `ipfs-gateway.*` for `live`, `staging`, `stage` and `sandbox` (certs from 2021-06/09), plus a **backup cluster** `backup-ipfs-{api,cluster-api,gateway}.live.cargox.cc` (from 2022-03-04). So the "IPFS" is a private, CargoX-operated cluster, not the public swarm (inferred).
- **Encryption algorithm: not publicly specified.** CargoX says "military-grade" / "state-of-the-art". Third-party summaries say AES-256 (unverified).
- Hashing: CargoX says Keccak-256 / SHA-3 is used so that each eBL can be represented as an ERC-721 token carrying a SHA-3 digest (corpus content hub).
- Signing: secp256k1 ECDSA over Keccak-256 (`personal_sign`). The devdocs show JavaScript, PHP (`kornrunner/secp256k1`, `kornrunner/keccak`), Go and C# examples (corpus).
- Webhook security: HMAC-SHA256 (corpus devdocs).
- Off-chain data: "Corporate digital identity data is stored off-chain in a proprietary CargoX database". No identifiable business information goes on-chain (GDPR rationale). Company verification uses a bank transfer plus Dun & Bradstreet D-U-N-S (cargox.io/technology).
- **Secrets / key custody**: HashiCorp **Vault** instances (`vault.live|prod|sandbox|staging.cargox.cc`, from Dec 2019) (CT logs). Probably also used for relay-voucher signing and system keys (inferred). User keys are self-custodied (downloaded keystore) or MetaMask.
- Delegation: users can "allow other users to sign EBLs in your name" (help center, corpus). Delegated signing is therefore implemented at platform level.

### 5.2 Hosting, network, e-mail (DNS, 2026-09-30)
- **Edge**: `cargox.digital` (the app and its sub-apps `create`, `filings`, `settings`, `docs`, `developer`, `help`) and `cargox.io` (website) resolve to **Cloudflare** (AS13335). DNS is on Cloudflare (`henry`/`molly.ns.cloudflare.com`).
- **Origin cloud**:
  - `sandbox.cargox.info` → `a1a4acf1…-1572038b8a211752.elb.eu-central-1.amazonaws.com` (18.158.217.70 etc.).
  - `matomo-proxy.cargox.digital` → `a7292e53…-f0d7cf618659b79b.elb.eu-central-1.amazonaws.com`.
  - Both are **AWS Frankfurt (eu-central-1)**. The ELB naming (`a<32hex>-<16hex>`) is what the Kubernetes AWS cloud-provider generates for `Service type=LoadBalancer`, so the clusters are Kubernetes, likely EKS (inferred). Production origin is hidden behind Cloudflare; it is probably in the same AWS region (inferred).
- **E-mail**:
  - `cargox.io` uses Google Workspace MX; the SPF also includes Microsoft 365, Mailchimp, Brevo/Sendinblue, HubSpot and a **Hetzner** server `88.99.168.217` (Nuremberg).
  - `cargox.digital` receives mail via **Amazon SES inbound (us-east-1)**. Transactional mail goes via SES (`trans.cargox.digital`) and automated mail via Brevo (`auto.cargox.digital`).
  - DMARC is `p=reject` with Postmark reporting.
- **Other SaaS** (TXT verifications): Twilio (SMS/2FA, inferred), Slack, Notion, Atlassian, LinkedIn, Google. Help desk is Intercom (help.cargox.digital / cargox.help). Analytics is self-hosted **Matomo**. Website CMS is DatoCMS (corpus).
- **Sandbox**: `sandbox.cargox.info` (public developer sandbox; "Log in with CargoX" OAuth example repo `drekembe/login-with-cargox-example`, Next.js 15, Feb 2025, which uses `CLIENT_ID`/`CLIENT_SECRET` against the sandbox). So CargoX acts as an **OAuth2 identity provider** for third-party apps.

### 5.3 Engineering / DevOps stack, inferred from certificate-transparency logs (crt.sh, 2026-09-30)
Hostnames prove that a TLS certificate was issued, not that the service is live today. Earliest-seen dates are in parentheses.
- **Source control / CI**:
  - Self-hosted **GitLab** `gitlab.cargox.cc` (2019-09), with GitLab container registry and MinIO; Nexus (`nexus.prod`, `nexus-docker.prod`, 2020-03); Docker registries (`docker.cargox.io`, `registry.cargox.cc`).
  - **906 per-branch review-app hostnames** between 2022-10-20 and 2023-06-16. Examples: `admin.review-feature-in-…`, `docs.review-…`, `envelopes-est.review-…`, `mailhog.review-…`. This is GitLab Review Apps on Kubernetes (inferred). Branch prefixes suggest JIRA/YouTrack-style ticket keys (`enax-…`, `infra-…`), and YouTrack is at `youtrack.cargox.io` (2018).
  - SonarQube (2022-07), Storybook (2023-05), Weblate i18n (2020-11).
- **Runtime / data**:
  - RabbitMQ (`rabbitmq.live|staging|sandbox…`, 2021).
  - **Celery Flower** (`flower.live|staging|sandbox`, 2021-10), which implies Python Celery workers (inferred).
  - Redis behind HAProxy (`redis-haproxy.margarita.live…`).
  - **Postgres operator** (`postgres-operator.live…`), i.e. PostgreSQL on Kubernetes, likely the Zalando operator (inferred).
  - Elasticsearch + Kibana (`elastic.margarita.*`, `kibana-data.*`, `es1/es2`).
  - MinIO (`minio.staging`), Longhorn block storage (`longhorn.stage`), Metabase BI (`metabase.live`).
  - "margarita" appears to be the codename of the core platform cluster/stack (inferred).
- **Observability / security**:
  - Prometheus, Alertmanager and Grafana (from 2020-04, per environment); self-hosted Sentry (2019-09) plus `sentry-gateway` per environment.
  - Deepfence (ThreatMapper, 2023-06); **Eramba** GRC (2023-03/04, ISO 27001 control management, inferred).
  - VPN (`vpn.live|staging|sandbox`, 2022), **NetBird** (2026-09), Fleet (osquery device management, 2022-12, inferred), yopass (secret sharing, 2021-10).
- **Blockchain infrastructure**:
  - Own Ethereum nodes in 2020: `mainnet.ethereum.cargox.cc`, `ropsten.`, `rinkeby.`, `kovan.openethereum.cargox.cc`; also `mainnet.cargox.info`, `testnet.cargox.info`.
  - A **`nonce-generator`** service (live/staging/sandbox, 2021-10) manages meta-transaction nonces.
  - A `ticker` service (2019) provides the CXO price, needed to convert US$0.30 into a CXO amount (inferred).
- **Domain micro-services** (all names from CT logs):
  - `pdf-generator(-2)`, `watermarker` (document copies/watermarks), `text-scraper` (text extraction/OCR, 2020)
  - `forex` (FX rates), `vat-rates`, `ip-country`, `icu`, `singleton`, `zbs`
  - `est` / `envelopes` / `envelopes-est` (envelope service; "est" meaning unknown)
  - `webhooks`, `carrier-portal` (2023-09), `demo`, `adyen-payments` (2023-12)
  - `1registry` (2022-10), `dcsa2` (2022-04)
  - `cebs` (2023-04: CEBS, the former TradeLens integrator partner)
- **Government / partner integration services**:
  - `acid-mock.staging` (2021-10) and `aci-simulator.sandbox|staging` (2022-02): a **Nafeza/ACID mock and simulator** for Egypt testing (inferred).
  - `naic.sandbox` (2024-06), `naic-edi.sandbox|staging` (2024-07), **`naic-edi.cargox.digital` (prod, 2025-07-24)**, `naic.cargox.info` (2025-07-25): the UAE MPCI EDIFACT gateway.
  - **`adc.cargox.digital` (prod, 2024-09-11)**, plus `adc.sandbox`, `adc.staging`, `adc-integration.staging`, `adc.pint.staging`, `adc.e2e.staging`: Abu Dhabi Customs integration.
  - `pint.staging`, `est.pint.staging`, `webhooks.pint.staging` (2024-12): DCSA PINT test environment.
  - `hmm.sandbox` (2024-01): HMM eBL integration.
  - **`ghana-aci.sandbox|staging`, `ghana-aci-api.*`, `ghana-aci-admin.staging` (2025-12 → 2026-09)**: an unannounced **Ghana ACI** project (inferred; no press found).
  - `private-proxy` / `public-proxy.cargox.digital` (2026-07): a new gateway layer (inferred).
- **Environments**:
  - `live`/`prod`, `sandbox`, `staging`, `stage`, `staging-qa`, `integrations`, `experimental`, `demo`, `qa`, `e2e`, `dpr`.
  - **DR environments** `drstaging` (2025-02), `stagingdrc` (2024-01) and `staging-recovery` (2026-05) point to disaster-recovery rehearsal.
- **Front-ends** (corpus cross-check): main app Vue 2 SPA (v1.288.0); create/docs/filings/settings apps on Next.js; website Nuxt 3 + DatoCMS + Algolia.

### 5.4 Uptime, incidents, support
- **Uptime claim: "99.99%"** over seven years (CargoX, DGC MLETR release, 26 Mar 2025) (claim). **No public status page** was found: no `status.*` host in CT logs, no Statuspage/Instatus.
- No public incident reports or outage news were found for CargoX or Nafeza-ACI (gap).
- UpGuard external rating: **B / 800 of 950** (24 Aug 2026). It flags missing X-Frame-Options/nosniff and CSP `unsafe-eval` on web properties.
- Support model: Intercom-based help center (`cargox.help`, ≈240 articles, corpus), e-mail `support@cargox.io`, a MPCI "AI assistant" (CargoX, Jul 2025), and a TradeSun AI document-validation agent for Egypt ACI filings (Mar 2026). No published SLA or support hours were found (gap).

### 5.5 DCSA PINT interoperability (technical)
- **2022-10-25**: CargoX ↔ edoxOnline PoC. A JSON "transfer block" carried the DCSA transport-document payload and signed eBL envelopes with SHA-256 checksums. Create → cross-platform transfer → surrender took 6 minutes (CargoX, 25 Oct 2022).
- **2025-05-15**: the **first live standards-based interoperable eBL**: CargoX ↔ edoxOnline, carrier **HMM**, shipper **Suzano**. It used the DCSA PINT API, the DCSA legal framework and a **Control Tracking Registry (CTR)**. Next announced: Enigio ↔ CargoX with HMM and a Fortune-500 shipper (DCSA press release, 15 May 2025).
- **2026-06-04**: CargoX, edoxOnline, TradeGo, WaveBL and eTEU adopt the **DCSA Standard Annex for eBL Platform Interoperability v.2**, each with IG P&I approval (DCSA, 4 Jun 2026).
- **PINT v3.0.0 API** (DCSA-OpenAPI GitHub):
  - Endpoints:
    - `POST /v3/receiver-validation` (optional)
    - `POST /v3/envelopes` (start transfer)
    - `PUT /v3/envelopes/{envelopeReference}/additional-documents/{documentChecksum}`
    - `PUT /v3/envelopes/{envelopeReference}/finish-transfer`
  - `EblEnvelope` = `transportDocument` + `envelopeManifestSignedContent` (JWS) + `envelopeTransferChain[]` (JWS entries).
  - Each chain entry holds `eblPlatform`, `transportDocumentChecksum` (SHA-256), `previousEnvelopeTransferChainEntrySignedContentChecksum` (hash-chained), optional `issuanceManifestSignedContent`, **`controlTrackingRegistry` URI**, and `transactions[]` (actionCode ISSUE / TRANSFER / ENDORSE / ENDORSE_TO_ORDER / BLANK_ENDORSE / SURRENDER_FOR_DELIVERY / SURRENDER_FOR_AMENDMENT / SACC / SREJ / SIGN, plus actor, recipient, `auditReference`).
  - For CargoX the `auditReference` would naturally be the Polygon tx hash (inferred).
- CargoX ran a dedicated `pint.staging` environment from Dec 2024 (CT logs).

---

## 6. Government and partner integrations

### 6.1 Egypt — NAFEZA / MTS / ACI (CargoX's core volume)

**Legal and institutional**
- Customs Law **No. 207 of 2020** (Nov 2020).
- Minister of Finance **Decree No. 38 of 2021** (1 Feb 2021): ACI via Nafeza. Pilot from **1 Apr 2021**; mandatory start set for 1 Jul 2021 and **moved to 1 Oct 2021** (Czech MFA Cairo notice; FreightWaves 2022 says "mandatory since October 1").
- **Misr Technology Services (MTS)** is commissioned by the government to implement ACI and run Nafeza. It is ~80% state-owned (FreightWaves, 7 Mar 2022).
- CargoX was authorized as the "blockchain document transfer gateway service provider". ⚠ The date differs between CargoX sources: its 7 Mar 2022 release says "March last year" (i.e. Mar 2021), while its Egypt page says 21 Apr 2021. By Mar 2022 CargoX had moved "more than 1,100,000 actual trade and finance documents for more than 75,000 customers" (CargoX/Nasdaq release, 7 Mar 2022).
- The agreement was extended long-term on **7 Mar 2022**; the duration was not disclosed. Named: MTS CEO & Chairman Capt. Ossama al Sharif; CargoX's Kukman and Ortynski.
- Air cargo ACI: repeatedly postponed from Oct 2022; **mandatory from January 2026** (GTAI, 4 Sep 2025; Enterprise AM, 27 Aug 2025).

**Division of labour and data flow**, from MTS "ACI Shipping Lines/Agents Guide" v1.5 (9 Apr 2021, sczone.eg) and AHK/IHK exporter guides:
1. The Egyptian importer (or broker) registers the shipment on **Nafeza**, signs with a personal **e-token**, and submits the ACI request with the proforma.
2. Egyptian authorities have **48 h** to accept or reject; after that the request is auto-accepted. On acceptance Nafeza issues the **ACID** (19 digits, e.g. `4988470982020120017`) and **e-mails importer and exporter**. ACIDs are valid for **3 months** if unused. One ACID = one shipper + one consignee + one purchase order; multiple B/Ls may reuse it.
3. The foreign exporter registers free on **CargoX** ("data automatically synchronizes with NAFEZA", AHK). It uploads the commercial invoice, packing list, certificate of origin, B/L, etc. (PDF/XML/ERP output) against the ACID, signs with its blockchain key, and CargoX transmits the filing to Nafeza for customs review. Each document is minted as a CargoX Document NFT to the counterpart addresses (§3, inferred link).
4. **Three mandatory ACI identifiers** on every document and manifest:
   - ACID
   - Egyptian importer 9-digit tax number
   - Exporter ID = ISO-3166 country + ID type (01 registry / 02 VAT) + number, e.g. `US-02-1208614364`
5. **Carrier side:** shipping lines must not load cargo for Egypt without a valid ACID.
   - MTS publishes the **public web service `VerifyACIDsRequest`** (REST, YAML/OpenAPI spec downloadable from nafeza.gov.eg). It verifies a *collection* of ACIDs per call, with caller `RequestID` and Nafeza `ResponseID`. Both sides must store responses for dispute resolution.
   - Manifests go to Customs via Nafeza as **EDIFACT CUSCAR D95B**, ECA XML, or direct data entry. Consignor goes in `NAD+CZ` (code list 52/167 VAT or 160 registrar), consignee in `NAD+CN` (52, EG), and the **ACID in `RFF+AFM`** after the consignee NAD. XML tags are `<ACID>`, `<ImporterTaxNumber>`, `<ExporterNumber>`.
6. On arrival, goods enter normal clearance in Nafeza.

**Scale indicators**
- Nafeza (Mar 2022): 32,000 importers, 20,000 exporters, 2,200 brokers, 300 shipping agencies, 74,000+ foreign exporters; **~12,000 daily transactions**; the ACI reduced customs documents from 18 to 6 (FreightWaves, 7 Mar 2022).
- Claimed effects: release time 29 → 9 days (later "< 6 days"); tax revenue +13%; compliance cost US$600+ → US$175 max (CargoX; claims).
- CargoX tested against its own Nafeza simulators (`acid-mock`, `aci-simulator`) from Oct 2021 / Feb 2022 (CT logs; inferred).
- MTS GM Gamal Kotb said CargoX gave MTS a "laboratory … a sandbox … with all the accounts" to learn blockchain before deciding. MTS "did not have sufficient in-house knowledge about blockchain" (CargoX interview, 19 May 2022).
- Awards: CargoX + MTS won the ELA 2023 "Project of the Year" (Dec 2023).

### 6.2 UAE — NAIC MPCI (maritime pre-load cargo information)
Legal basis:
- **Federal Decree-Law No. 22 of 2018** and **Resolution No. 15 of 2019** (NAIC and cargo-information filings across all modes).
- **Cabinet Resolution No. 23 of 2023**: B/Ls must be submitted to NAIC before loading at the last foreign port.
- NAIC is a department of the **Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)**. The earlier air-cargo PLACI programme was already live. (NAIC MPCI Business Specification v1.0, 15 Mar 2025)

Scope and timing:
- Applies to containerised import, transit and transshipment/FROB (FROB filed by carrier only).
- Excluded: exports, bulk/breakbulk/Ro-Ro, wooden vessels, empties and crew effects.
- Cut-offs: **24 h pre-load** for direct B/Ls and lowest-level house B/Ls; **6 h pre-load** for master B/Ls and master co-loader B/Ls.

Interface:
- Forwarders, agents and NVOCCs must file via **accredited Technology Service Providers**. Carriers may use a TSP or integrate directly.
- Messages follow UN/EDIFACT per the MPCI MIG:
  - **CUSCAR** in
  - **CONTRL** validation receipt (error-code list)
  - **CUSRES** assessment: Assessment Complete, with Warnings, Request for Information, Do Not Load, Pending Sub-Filing, or Filing Expiry. The Milaha advisory summarises these as ACT/DNL/RFI.
- Delegation and co-loading linking rules apply. A party ID ("MPCI ID") is issued via the NAIC portal.

Timeline:
- CargoX announced the MPCI stage on 15 Apr 2024 (trial Jan–Jun 2025, mandatory Jul 2025, as then planned).
- It launched filing **31 Jul 2025**, with JSON & EDI integrations, REST API, EDIFACT and SFTP (email planned), delegated filing and an AI assistant (CargoX).
- Grace period ran to **31 Mar 2026**; full enforcement from **1 Apr 2026** (Hapag-Lloyd/ONE/Milaha advisories).

Competition: other accredited TSPs include **ODeX, Descartes and Trade Tech**. The full list is on `naic.icp.gov.ae/portal/mpci/service-providers` (not reachable from here). CargoX was "first certified" per its own claim.

CargoX infrastructure: `naic` (sandbox 2024-06) and `naic-edi` (sandbox/staging 2024-07, prod `naic-edi.cargox.digital` 2025-07-24). CargoX therefore runs an EDIFACT gateway that maps its JSON/UI filings to CUSCAR and ingests CONTRL/CUSRES (inferred).

### 6.3 Abu Dhabi Customs — "Trade Chain" and the Shanghai corridor
- **17 Oct 2023 (GITEX):** Abu Dhabi Customs launched **"Trade Chain"**, a blockchain platform integrating with global trade blockchain systems, claiming up to 80% less clearance time/effort. It signed a **cooperation agreement with CargoX** (signed by Executive Director Support Services Fahad Ghareeb Al Shamsi; DG Rashed Lahej Al Mansoori quoted) on blockchain data transfer, the Advance Cargo Information system and pre-arrival clearance of maritime imports/exports (adcustoms.gov.ae / WAM, 17 Oct 2023).
- **11 Nov 2025 (CIIE Shanghai):** MoU between Abu Dhabi Customs, **Shanghai E&B International** and CargoX for a "Trusted Digital Trade Corridor" Shanghai ↔ Abu Dhabi (adcustoms.gov.ae).
- CargoX production host `adc.cargox.digital` exists from 2024-09-11, with multiple ADC staging and integration environments, including `adc.pint.staging` (CT logs).

### 6.4 Other government projects
- **Uganda**: the MoU (23 Aug 2023) between PACEID and the **Technology Associates–CargoX consortium** builds **TradeXchange / NTFP-E**, a national export trade-facilitation platform built on CargoX BDT (FreightWaves; Port Technology, 2023).
- **Ghana**: `ghana-aci` sandbox, staging, API and admin hosts appear from Dec 2025 to Sep 2026. This indicates an ACI project for Ghana in build (inferred; no public announcement found).
- **India**: Polygon blog (May 2021) says CargoX is "integrated into India's Port Community System" (claim; not verified).

### 6.5 Carriers
- **HMM**: partnership announced **26 Jun 2024**, live for all HMM customers globally from **8 Jul 2024**. eBLs are generated in HMM's digital service platform and transferred via CargoX (transfer, surrender, acceptance), and each eBL is recorded on the public ledger (HMM/CargoX press release via Kyodo/Cision). The 2024-06-05 eBL contract and the `hmm.sandbox` host (2024-01) line up with this (inferred). HMM is also the carrier in the first live PINT transaction (May 2025).
- **Evergreen**: customers request eBL issuance in ShipmentLink, receive it in CargoX, transfer it to the consignee and surrender for delivery. "Free eBL transfer until end of 2026", "transfer time < 1 minute" (cargox.io/evergreen-electronic-bill-of-lading, 2026). Evergreen is **multi-platform**: it also distributes eBLs via Bolero/WiseTech Galileo (CargoWise/INTTRA) and WaveBL.

### 6.6 Banks and trade-finance software
- **Finastra** (press release, London, **24 Feb 2026**): CargoX's eTD platform (65+ eTD types) is integrated with **Finastra Trade Innovation** through Finastra's open API/integration layer **Trade Innovation Nexus**, as a cloud solution with encryption, audit trails and fraud reduction. Quotes from Peter Kern (CargoX VP Commercial) and Anastasia McAlpine (Finastra). Boilerplate: "more than 150,000 businesses … over ten million documents".
- **TradeSun** (25–26 Mar 2026): TradeSun's **agentic-AI "Document Validation"** layer checks documents pre-departure inside CargoX. First release is for **Egypt ACI filings**, with bank presentations and other customs filings next. People: Peter Kern (CargoX) and Nigel Hook (TradeSun CEO) (GTR; BusinessWire).

### 6.7 Integrators and ecosystem
- **Youredi** (22 Jun 2021): managed API/EDI integration partner for onboarding companies' ERPs/TMS to CargoX (quote: Igor Jakomin, Deputy CEO) (CIO Influence).
- **CEBS** (former TradeLens integrator) partnership (21 Feb 2023, corpus). CT logs show `cebs.*` environments from Apr 2023.
- **FIATA eFBL**: CargoX was one of seven providers (with CargoWise, edoxOnline, AKANEA, IST, Nabu, uSyncro) connected to FIATA's eFBL API at launch (May 2022).
- **Usyncro** document-exchange collaboration (corpus).
- **DCSA member platforms** via PINT (edoxOnline, Enigio, WaveBL, TradeGo, eTEU).

---

## 7. Approvals, certifications and legal-trust framework

| Item | Detail | Source (date) |
|---|---|---|
| **IG P&I approval** | Approved **17 Feb 2020** (circulars e.g. UK P&I 3/20, London P&I 17 Feb 2020, Skuld, West). Covered from 20 Feb 2020 under Club Rules for approved paperless systems. Described as a "Blockchain Document Transaction System (BDTS)" with no central registry, able to revert to paper; the **third blockchain-based system** approved. Legal docs: **Special Terms and Conditions (ST&C) version 1, 10 Feb 2020** | UK P&I Circular 3/20 (Feb 2020) |
| **IG P&I current listing** | "CargoX — Special Terms and Conditions version 1, dated 10 February 2020, **and version 2 dated May 2025**; and **DCSA Standard Annex for eBL Platform Interoperability v.2**" | igpandi.org/article/ig-approved-electronic-bill-of-lading-systems (fetched 2026-09-30) |
| IG P&I process change | From **20 Feb 2025** systems are also "deemed approved" if (i) they only permit eBLs under a law giving them paper-equivalence (e.g. UK ETDA 2023 / MLETR laws) and (ii) reliability is shown by independent audit, regulatory declaration or standards adherence. CargoX remains on the reviewed list | NNPC/IG summary (2025); IG list |
| **ISO/IEC 27001:2022** | Certificate **SIQ Ljubljana No. I-153**, certification date **2023-12-29**, issue 01, **valid to 2026-12-29**. Scope (SL): "Planning, development and maintenance of own software and user support". IQNET/IAF marks. Publicly announced 16 Jan 2024; programme started 2021 under Čekrlić | Certificate PDF (datocms-assets) viewed 2026-09-30; cargox.io 16 Jan 2024 |
| **DGC MLETR** | Completed the ICC DSI / Digital Governance Council (Canada) MLETR Self-Assessment and received a "DIGITAL TRUST: VERIFIED" certificate (26 Mar 2025) | cargox.io (corpus) |
| GDPR | DPA (Data Processing Addendum) signable in-app; no personal or business data on-chain | help center (corpus); cargox.io/technology |
| Awards (context) | ELA 2023 Project of the Year (with MTS); GTR 2026 "Best fintech enabling digital trade" | CargoX / LinkedIn |

⚠ ISO 27001 recertification falls due **Dec 2026**; the renewal was not found yet.

---

## 8. Scale indicators and capacity planning

### 8.1 Company-claimed milestones (as published)

| Date | Companies / users | Documents | Source |
|---|---|---|---|
| Mar 2022 | "more than 75,000 customers" | "1,100,000+ documents" | Hellenic Shipping News / CargoX (Egypt extension) |
| May 2022 | 85,000 companies & agencies | – | CargoX–MTS interview (corpus) |
| Aug 2022 | 86,000 companies | "millions of documents every year" via Nafeza | IPFS blog 2022-08-03 |
| Feb 2023 | 104,000 companies | – | CEBS release (corpus) |
| Dec 2023 | – | 5.5 M | ELA award (corpus) |
| Jan 2024 | 117,000 businesses | > 6 M | CEO announcement |
| Apr 2024 | 120,000 | > 6 M | UAE MPCI stage post |
| Jul 2024 | 125,000 | > 7 M | HMM go-live (corpus) |
| Mar 2025 | 143,000 | 9.2 M; "99.99% uptime" | DGC MLETR (corpus) |
| May 2025 | 140,000 | 9 M | Interop release (corpus) |
| Feb 2026 | 150,000 | > 10 M | Finastra PR (PR Newswire) |
| Mar 2026 | 160,000 in 190+ countries | (website copy later says "over twelve million") ⚠ | TradeSun BusinessWire/GTR |
| Sep 2026 | **180,000+** | **14 M** | CargoX LinkedIn post (~early Sep 2026) |

⚠ Reconciling the claims:
- The company counts are not monotonic (143k in Mar 2025 vs 140k in May 2025).
- The "12 M in Mar 2026" figure conflicts with 10 M in Feb 2026. The on-chain run-rate (≈330k mints/month in 2026) supports ~11 M in Mar 2026 and ~13–14 M by Sep 2026.
- "Companies" probably counts every registered account, including one-off Egypt-ACI exporters (inferred).

### 8.2 Measured load profile (from §3), useful for sizing a Kuwait clone
- **Volume**: ≈83k document-token mints per week in Sept 2026 (≈4.3 M/yr). Weekday peaks are ~20k/day, with ~2,300–2,800 distinct receiving addresses per weekday (≈500 on Sundays).
- **Peaks**: 1,843/hour, 69/minute, 22 per 1.5-second block. Chain throughput is not a constraint: CargoX consumes <0.4% of Polygon's ~5 M tx/day.
- **Title documents (eBL)** are a tiny share: ~40–70 issuances and ~150–200 lifecycle events per weekday.
- **Per-document variable cost on-chain**: ~US$0.01 Polygon gas + ~US$0.60 CXO (relayer reward + burn, a CargoX business choice).
- **Seasonality**: weekday/weekend ratio ≈5:1; Friday is ~50% of a weekday. The working-day peak is 05:00–15:00 UTC.
- **Growth**: flat ~54–61k/week in 2022–2025, then +38% in 2026 when new mandates arrived (air ACI Egypt, UAE MPCI). **Regulatory mandates, not organic eBL adoption, drive volume** (inferred).
- Rough Kuwait sizing (inferred, for orientation only). Kuwait's inbound container trade is roughly an order of magnitude below Egypt's (Egypt ~6.5 M TEU/yr per CargoX). A Kuwaiti ACI-type mandate might generate low-hundreds-of-thousands to ~1 M documents/yr, i.e. peak ≈ tens of documents per minute. That is trivially within any L2/permissioned chain and a modest Kubernetes deployment.

---

## 9. Pricing footnote (brief)
- Published price list (cargox.io, fetched 2026-09-30, corpus copy):
  - **Title/ownership-transfer documents** (EBL, FIATA BL, promissory note, warehouse receipt): **US$15** first transfer, consecutive transfers free, up to 50 "hops", 10-year retention.
  - Bill of exchange and guarantee of origin: US$60.
  - AWB/eAWB, CMR, CIM and sea waybill: US$3 (2 hops).
  - **"Record of authenticity" documents** (certificates, invoices, booking docs, etc.): **US$3**.
- **Egypt ACI**, effective 1 Apr 2024 per AHK Egypt: base filing **US$160** + US$3 per document, capped at US$15 → **max US$175 per ACID**.
- **Evergreen eBL**: transfers free until end-2026.
- MPCI filing fees were not found publicly (gap; corpus shows "MPCI_PREPAID_FILINGS" in the app bundle).

---

## 10. Design lessons for a Kuwait platform (inferred from the evidence above)
1. **Split the architecture the way CargoX does.** Put document storage, identity/KYC, workflow and government EDI in a normal cloud stack (Kubernetes, Postgres, RabbitMQ/Celery-style workers, Vault, object/IPFS-like storage with a backup cluster). Use the chain only as a thin notarization/possession ledger: ERC-721 per document, UUID tokenId, digest, action-coded events, burn on surrender.
2. **Meta-transactions with user-held keys** are essential: customers never hold gas tokens. The relay layer could be a simple in-house relayer (as CargoX did in 2018–2022). A token-incentivised relayer network is optional and costly (~US$0.60/doc for CargoX).
3. **Keep signed meta-transactions in the database** so the ledger can be replayed or migrated (CargoX moved Ethereum → Polygon in Sept–Nov 2020 using the same user keys).
4. **The government integration must be EDI-native.** Egypt (CUSCAR D95B, `RFF+AFM`, REST verification service for carriers) and the UAE (CUSCAR/CONTRL/CUSRES with 24 h / 6 h cut-offs, accredited TSP model) both show that ports and customs speak UN/EDIFACT. A Kuwaiti design should provide both an ACID-style verification API for carriers and EDIFACT/JSON channels.
5. **Build simulators and mocks of the customs side from day one** (CargoX's `acid-mock` / `aci-simulator`), and keep separate DR environments.
6. **Plan for interoperability**: DCSA PINT v3 (JWS-signed envelope chain + CTR), the IG P&I listing (ST&C + DCSA Standard Annex v.2), MLETR/ETDA-type legal recognition, and ISO 27001 from the start.

---

## Open questions / gaps
1. **Encryption scheme** for IPFS payloads (algorithm, per-recipient key wrapping, where content keys live) is not disclosed publicly. The "AES-256" claim is only third-party.
2. **Exact ABI of the inner mint function** `0x3266df5b` and of the eBL events `0x0a9bb94c…` / `0xb713bafa…`: the contracts are unverified. The meaning of the words carrying 9/18, 0x20/0xa2, the per-document address and the constant 1 is unknown.
3. Whether the Nov 2020 promise to **replay Polygon transactions on Ethereum** was ever executed; no evidence found.
4. **Production relay endpoint URL**, the number of truly independent relayer operators (369 reward wallets/day seen, but ownership is unknown), and how CargoX sources the ≈31k CXO/day (market buy vs treasury).
5. Why the relay contract holds **27.7k USDT0**.
6. **Controlling owner** ("foreign control"; likely CargoX Holding LTD; jurisdiction unknown), the 15 founders' identities and shares, and **revenue/profit** (AJPES annual reports are paywalled; the GetLatka figures are conflated with Brazilian CargoX and unusable).
7. **Current CTO**, engineering headcount and stack from job ads (no postings found). The stack here comes from CT logs and bundles, not HR sources.
8. Production **hosting region of the origin** (behind Cloudflare); presumed AWS eu-central-1 like sandbox.
9. **SLA, support hours, status page, incident history**: none public. The 99.99% uptime is a claim.
10. Full **NAIC MPCI TSP list** and CargoX's MPCI pricing (portal not reachable); the NAIC MIG and error-code list (reference docs 1–3) were not obtained.
11. Text of the **IG P&I circular for ST&C v2 (May 2025)** and the approval date of the DCSA Annex for CargoX (only the IG list entry was found).
12. **Ghana ACI** project status (seen only in CT logs); status of the Uganda TradeXchange; India PCS integration (single 2021 claim).
13. **Patents**: a Google Patents query (assignee "CargoX"; inventors Kukman/Kranjc) returned no CargoX patents before the service rate-limited further queries. Treat as "none found, not exhaustively checked".
14. Nafeza `VerifyACIDRequest.zip` YAML (the nafeza.gov.eg link now returns HTML; not obtained).
15. ISO 27001 certificate renewal (current certificate expires 2026-12-29).

## Sources
Primary / regulator / registry:
- International Group of P&I Clubs, "IG approved electronic bill of lading systems" — https://igpandi.org/article/ig-approved-electronic-bill-of-lading-systems (fetched 2026-09-30)
- UK P&I Club Circular 3/20 "Electronic (Paperless) Trading – Approval of CargoX" (Feb 2020) — https://www.ukpandi.com/fileadmin/uploads/ukpandi/Documents/imports/13108/circulars/39191-uk_circular_3-20b.pdf
- London P&I, 17 Feb 2020 — https://www.londonpandi.com/insights-resources/electronic-paperless-trading-approval-of-cargox-5579/ ; Skuld — https://www.skuld.com/topics/cargo/e-trading/electronic-paperless-trading-approval-of-cargox/
- NNPC summary of the IG approval process effective 20 Feb 2025 — https://nnpc-marine.com/electronic-bills-of-lading-international-group-approval-process-effective-2025/
- bizi.si (AJPES data) CARGOX d.o.o. — https://www.bizi.si/CARGOX-D-O-O/ and /maticno-podjetje/ and /kljucne-osebe/ (fetched 2026-09-30)
- SIQ ISO/IEC 27001:2022 certificate I-153 (PDF) — https://www.datocms-assets.com/91419/1705318795-cargox-iso-iec-27001-2022-certificate.pdf
- MTS "Advanced Cargo Information System – Shipping Lines/Agents Q&A" v1.5 (9 Apr 2021) — https://sczone.eg/uplibrary/Attachments-1/ACI-Shipping-Lines-Guide-V1.5.pdf
- NAIC "MPCI Business Specification Document" v1.0 (15 Mar 2025), via Milaha — https://milaha.com/sites/default/files/2025-08/UAE%20MPCI%20Business%20Specification%20Document.pdf
- Milaha customer advisory CA 250701C (1 Jul 2025) — https://milaha.com/sites/default/files/2025-07/Customer%20Advisory.pdf
- Abu Dhabi Customs, "launches a digital platform supported by blockchain technology" (17 Oct 2023) — https://adcustoms.gov.ae/Media-Centre/News/Abu-Dhabi-Customs-launches-a-digital-platform-supported-by-blockchain-technology ; WAM — https://wam.ae/en/details/1395303210665
- Abu Dhabi Customs, "MoU to develop a Trusted Digital Trade Corridor Connecting Shanghai and Abu Dhabi" (11 Nov 2025) — https://www.adcustoms.gov.ae/Media-Centre/News/MoU-to-develop-a-Trusted-Digital-Trade-Corridor-Connecting-Shanghai-and-Abu-Dhabi
- AHK Egypt, "Advanced Cargo Information System (ACI) – Decision No. 38/2021" — https://aegypten.ahk.de/en/services/aci-cargox-informations/advanced-cargo-information-system-aci-decision-n.-38-2021
- GTAI, "Ägypten: Vorabregistrierung von Luftfracht ab 2026" (4 Sep 2025) — https://www.gtai.de/de/trade/aegypten/zoll/aegypten-vorabregistrierung-von-luftfracht-ab-2026-900750
- PwC, Egypt MoF Decree 38/2021 — https://pwc.com/m1/en/services/tax/me-tax-legal-news/2021/egypt-minister-of-finance-decree-no38-2021.html ; Czech MFA Cairo (ACI mandatory date moved to 1 Oct 2021) — https://mzv.gov.cz/cairo/cz/obchod_a_ekonomika/archiv/egypt_povinna_registrace_v_systemu_aci.html
- DCSA press release, first interoperable eBL (15 May 2025) — https://dcsa.org/newsroom/ebl-interoperability-milestone
- DCSA, five platforms adopt Standard Annex v.2 (4 Jun 2026) — https://dcsa.org/newsroom/five-ebl-platforms-adopt-dcsa-interoperability-annex
- DCSA PINT v3.0.0 OpenAPI — https://raw.githubusercontent.com/dcsaorg/DCSA-OpenAPI/master/pint/v3/EBL_PINT_v3.0.0.yaml

On-chain (queried 2026-09-30; Blockscout API + public RPC):
- CXO ERC-20 (Ethereum) — https://eth.blockscout.com/address/0xb6EE9668771a79be7967ee29a63D4184F8097143 ; Crowdsale 0x6267B5376c809445c9432bd9f14A3808b00eaE2C
- CargoX SmartBL ERC-721 (Ethereum) — https://eth.blockscout.com/address/0xFc249b4A5adA66c25392C10b8F40AD284b6F185d ; ERC-20 prototype 0x13e16b3d642B855613e72e45DbFDF8E5604F2702 ; CargoX Document (Ethereum) 0xdD8834Bf87a5762671aCB2a1E30f5aCed0B118f7
- Polygon: CargoX Document — https://polygon.blockscout.com/address/0xdC3a1D0DB41D9CBc43abb61eE627d675f3730b2B ; eBL contract 0x768B67f19A0d8F5EEbDB41c2baE3652DE58117EF ; 0xb914209E50469D4895FB107216967d3F310999C6 ; CXORelay/Document Minter — https://polygon.blockscout.com/address/0xe957a692C97566EfC85f995162Fa404091232B2E ; legacy relay 0x621ee310c784ab3d093f4a60423243aecb4016d3 ; CXO (PoS) 0xf2ae0038696774d65E67892c9D301C5f2CbbDa58 ; deployer 0xd9185019419E301569d41855083B057170706139
- Sample tx — https://polygon.blockscout.com/tx/0x1b98465ed90d0631f701bdbd953ba43c08132f192563364a20ee9916838d4836
- Blockscout metadata (Kleros/OLI tags) — https://metadata.services.blockscout.com/api/v1/metadata?addresses=0xe957a692C97566EfC85f995162Fa404091232B2E&chainId=137
- Kleros Curate tag — https://scout-app.kleros.io/single-tags/0xb060b9cb93a99c981190bdc4ac82a5bc7bbd51f8c8a726a5f7277e1336a4cd51

Code / infrastructure:
- `cargox-holding/cxo-relay` (GitHub README, package.json) — https://github.com/cargox-holding/cxo-relay ; npm registry — https://registry.npmjs.org/cxo-relay (versions 2022-09-06 → 2024-07-23)
- `brightknightx/cxo-free-me` — https://github.com/brightknightx/cxo-free-me
- `drekembe/login-with-cargox-example` (Feb 2025) — https://github.com/drekembe/login-with-cargox-example
- Certificate-transparency logs — https://crt.sh/?q=%25.cargox.cc , %25.cargox.info , %25.cargox.digital , %25.cargox.io (queried 2026-09-30)
- DNS via Cloudflare DoH (A/MX/TXT/NS/CAA for cargox.io, cargox.digital, sandbox.cargox.info) and ipinfo.io (queried 2026-09-30)
- UpGuard CargoX rating (24 Aug 2026) — https://www.upguard.com/security-report/cargox

Company / partner press and trade press:
- CargoX, Matic Network announcement (2 Nov 2020) — https://cargox.io/content-hub/cargox-utilizes-matic-network-efficient-real-time-blockchain-document-transactions-bdt
- Polygon blog, "#BuiltonEthereum #PoweredbyPolygon" (21 May 2021) — https://polygon.technology/blog/cargox-announces-the-platform-for-blockchain-document-transfer-bdt-builtonethereum-and-poweredbypolygon
- IPFS blog, "CargoX's IPFS-based NFT solution…" (3 Aug 2022) — https://blog.ipfs.tech/2022-08/03-ecosystem-highlight-cargox/
- CargoX technology page — https://cargox.io/technology
- CargoX, Janez Kranjc at Blockchain Day 2019 (21 Mar 2019) — https://cargox.io/content-hub/janez-kranjc-cto-cargox-smart-contracts-blockchain-day-2019
- CargoX, Bojan Čekrlić named CEO (12 Jan 2024) — https://cargox.io/content-hub/cargox-names-bojan-cekrlic-as-new-ceo-stefan-kukman-to-remain-in-a-strategic-posi
- CargoX, ISO/IEC 27001:2022 (16 Jan 2024) — https://cargox.io/content-hub/cargox-achieves-iso-iec-27001-2022-certification
- CargoX, Egypt/MTS/Nafeza — https://cargox.io/content-hub/cargox-egypt-mts-nafeza-aci
- FreightWaves, "CargoX extends agreement with Egypt…" (7 Mar 2022) — https://www.freightwaves.com/news/cargox-extends-agreement-with-egypt-on-transfer-of-global-trade-documentation
- CargoX, UAE next stage of ACI (15 Apr 2024) — https://cargox.io/content-hub/united-arab-emirates-implementing-the-next-stage-of-the-aci-system-based-on-the-c
- CargoX, goes live with UAE MPCI (31 Jul 2025) — https://cargox.io/content-hub/cargox-goes-live-with-uae-mpci-program
- Hapag-Lloyd MPCI updates (Jun 2025, Feb 2026) — https://www.hapag-lloyd.com/en/services-information/news/2026/02/here-s-an-update-about-the-uae-s-maritime-preload-cargo-informat.html
- ODeX / Descartes / Trade Tech MPCI TSP pages — https://odexglobal.com/MPCI-FILING ; https://www.descartes.com/solutions/customs-and-regulatory-compliance/security-filings/uae-maritime-placi-mpci ; https://www.maritimegateway.com/trade-tech-named-official-service-provider-for-uaes-maritime-pre-load-cargo-information-mpci-program
- CargoX, first cross-platform eBL PoC with edoxOnline (25 Oct 2022) — https://cargox.io/content-hub/worlds-first-transaction-between-different-ebl-platforms-successfully-executed
- CargoX, "Interoperable eBL enters production" (15 May 2025) — https://cargox.io/content-hub/interoperable-ebl-enters-production-a-milestone-for-the-industry
- CargoX, DCSA Annex adoption (4 Jun 2026) — https://cargox.io/content-hub/cargox-platform-adopts-new-dcsa-standard-recently-approved-by-ig-pandi-in-major-l
- HMM–CargoX (26 Jun 2024) — https://kyodonewsprwire.jp/release/202406262757 ; https://cargox.io/content-hub/hmm-and-cargox-partner-to-introduce-electronic-bl
- Evergreen eBL on CargoX — https://cargox.io/evergreen-electronic-bill-of-lading
- Finastra–CargoX (24 Feb 2026) — https://www.finastra.com/press-media/finastra-teams-cargox-further-adoption-digital-source-electronic-trade-documentation ; mirror https://treasury-management.com/news/finastra-teams-up-with-cargox-to-further-adoption-of-digital-at-source-electronic-trade-documentation
- TradeSun–CargoX (25–26 Mar 2026) — https://www.gtreview.com/news/digital-trade/cargox-automates-document-checking-with-tradesun-ai-tool/ ; https://www.businesswire.com/news/home/20260326828649/en/
- Youredi–CargoX (22 Jun 2021) — https://cioinfluence.com/itechnology-series-news/youredi-becomes-a-key-integration-partner-for-the-cargox-platform/
- Uganda TA–CargoX consortium (Aug–Oct 2023) — https://freightwaves.com/news/cargox-consortium-leads-development-of-ugandas-trade-facilitation-platform ; https://www.porttechnology.org/news/uganda-ta-cargox-partner-to-develop-blockchain-trade-facilitation/
- ICO: Seatrade Maritime "CargoX raises $7m from ICO" (Jan 2018) — https://www.seatrade-maritime.com/cargo/cargox-raises-7m-from-ico-for-block-chain-bill-of-lading-platform ; AJOT — https://ajot.com/news/cargox-raises-usd-7-million-in-7-minutes-for-blockchain-based-bill-of-lading-platform
- LinkedIn company page (fetched 2026-09-30) — https://si.linkedin.com/company/cargox-io
- Secondary (use with care): yellow.com CXO profile (2026) — https://yellow.com/asset/cxo ; GetLatka (conflated, not used for figures) — https://getlatka.com/companies/cargox.io ; TradingView CXO posts — https://www.tradingview.com/ideas/cargox ; Reddit r/CargoXio mirrors (2022) — https://lr.sudovanilla.org/r/CargoXio/comments/t6t16g/relayer_test_is_starting
