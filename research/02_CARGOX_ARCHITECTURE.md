# 02 — How CargoX is built: the architecture reconstructed from public evidence

Sources:
- the public client code of cargox.digital and its sibling apps (notes 08, 09, 10);
- the public OpenAPI spec and developer docs (note 07);
- on-chain analysis of their Polygon contracts, certificate-transparency logs and DNS (note 11).

"Verified" means it was checked directly (on-chain data, a live endpoint or a signature test vector). "(inferred)" means reasoning from strong fingerprints.

---

## 1. The big picture

**CargoX is a conventional centralised SaaS that also records ("notarises") document tokens on a public blockchain.** The database, files, identity, pricing and workflow are all off-chain and run by CargoX. The chain holds one NFT per document, plus action events for title documents, which gives a public, tamper-evident audit trail.

```mermaid
flowchart TB
  subgraph Clients
    SPA[cargox.digital<br/>Vue 2 SPA — envelopes, keys, account]
    CR[create.cargox.digital<br/>Next.js — Document Creator / eBL editor]
    FI[filings.cargox.digital<br/>Next.js — ADC & MPCI filings]
    SE[settings.cargox.digital<br/>Next.js — billing, security, network<br/>embedded as iframe]
    INT[Integrators / carriers / banks<br/>REST + OAuth2]
    KEY[User keys in browser<br/>keystore JSON · MetaMask · raw key]
  end
  subgraph Edge
    CF[Cloudflare — DNS, CDN, WAF]
  end
  subgraph AWS["AWS eu-central-1 (Frankfurt), Kubernetes (EKS, inferred)"]
    API[Django + DRF / django-ninja<br/>5 API surfaces, OAuth2/OIDC IdP]
    WS[WebSocket stream /ws/stream/]
    CEL[Celery workers via RabbitMQ]
    PG[(PostgreSQL — operator-managed)]
    RD[(Redis)]
    ES[(Elasticsearch / Kibana)]
    IPFS[(Private IPFS Cluster + backup cluster<br/>encrypted documents) + disk]
    VAULT[HashiCorp Vault]
    SVC[Micro-services: pdf-generator, watermarker, text-scraper,<br/>forex, vat-rates, webhooks, nonce-generator, ticker, adyen-payments]
    GW[Government / partner gateways:<br/>ACI-NAFEZA, naic-edi (UAE MPCI EDIFACT), adc,<br/>pint (DCSA), carrier-portal, ghana-aci]
    REL[Relay job endpoint + reward-voucher signer]
  end
  subgraph Polygon["Polygon PoS (chain 137)"]
    RC[CXORelay 0xe957…2B2E<br/>meta-tx verifier, pays & burns CXO]
    NFT1[CargoX Document ERC-721 0xdC3a…<br/>authenticity docs, mint-only]
    NFT2[CargoX Document ERC-721 0x768B…<br/>title docs / eBL actions, burn on surrender]
    CXO[CXO ERC-20 (bridged)]
  end
  RELAYERS[Independent relayers<br/>open-source cxo-relay app]
  EXT[NAFEZA · NAIC · ADC · HMM/YM/Evergreen · edoxOnline & PINT peers · TradeSun · D&B · VIES · Adyen/Stripe/PayCargo · Twilio · SES/Brevo · Intercom]

  SPA & CR & FI & SE --> CF --> API
  SPA -. live updates .-> WS
  INT --> CF
  KEY -- sign hash --> SPA
  API --> PG & RD & ES & IPFS & VAULT
  API --> CEL --> SVC & GW
  GW <--> EXT
  API --> REL
  RELAYERS -- poll jobs --> REL
  RELAYERS -- relayCall --> RC --> NFT1 & NFT2
  RC --> CXO
```

---

## 2. Front-ends [08, 10]

| App | Tech | Role |
|---|---|---|
| `cargox.digital` | **Vue 2.7 + Vuex 3 + Vuex-ORM + vue-router**, axios; a newer layer of **orval-generated TanStack Query** clients (449 operations) built from the backend's OpenAPI; vue-gettext i18n; ethers for signing | The hub: login, envelopes, keys, contacts, company, notifications. It redirects to the sibling apps. |
| `create.cargox.digital` | **Next.js 16 (pages router) + React 19**, react-hook-form + zod, jotai, **@react-pdf/renderer + pdf-lib** (PDFs rendered in the browser), ethers v6 | The structured eBL editor, with issue, transfer and amend |
| `filings.cargox.digital` | Next.js 16 | The country/authority filing framework (`/[country]/[authority]/…`): UAE MPCI and ADC, with the Egypt flag already prepared |
| `settings.cargox.digital` | Next.js 16 | Billing, subscriptions, add-ons, network, security. **Rendered inside an iframe in the main app and linked to it with `postMessage`**. |
| `docs.cargox.digital` | Next.js 16 | An older deployment of the Document Creator that is still running |
| `cargox.io` | Nuxt 3 + DatoCMS + Algolia + HubSpot + Matomo + Wistia | Marketing site |
| `cargox.help` | Intercom | Help centre |

**Shared mechanics:**
- **Cross-app login.** A session cookie scoped to `.cargox.digital`. Each Next app sends the user to `cargox.digital/login?to=/<app>-redirect/<path>` when there is no session.
- **Idle timeout** is shared through a `lastActivity` cookie.
- **App switcher** between Envelopes, Document Creator and Filings.
- **Bootstrap.** At startup the main app reads `/api/env-vars/` (chain id, OAuth client, Sentry, feature flags) and `/api/v3/collections/list/`. The collections call returns the reference data: countries, **document-type catalogue**, ACI document types, credit packages, specialised envelopes, eBL pricing table, verification settings, promotions and more.
- **Realtime.** A WebSocket authenticated with the JWT sent as a subprotocol. Messages look like `{content_type, event_type, data}` across about 30 content types. Clients reconnect after 2 s and check for a new deployed version.
- **Every request** carries the white-label strategy (`Cargox-Whitelabel-Strategy`) and `Accept-Language` headers.

**Takeaway:** five front-ends grew by accretion. **For our build, one app is simpler** (see 03).

---

## 3. Backend [07 §1.11, 09 §1, 11 §5.3]

- **Framework (strong fingerprints).** Python **Django** with:
  - **Django REST Framework** and drf-spectacular for the older v3 API;
  - **django-ninja** for newer per-domain services (`/api/subscriptions`, `/api/billing`, `/api/company-network`, `/api/filings`, `/api/integrators`, `/api/bdt` …);
  - **django-oauth-toolkit** for OAuth2/OIDC;
  - Django signing for seamless-login tokens.
- **Async work.** **Celery** workers (Flower dashboards seen) on **RabbitMQ**, and **Redis** behind HAProxy.
- **Data.** **PostgreSQL** run by a Kubernetes operator (Zalando-style, inferred) and **Elasticsearch** for search and tag suggestions. MinIO and Longhorn appear in staging.
- **Size of the API.** About 476 internal operations against 52 public ones. The internal API is roughly nine times the public one.
- **API conventions.** URL versioning (`/api/v3/`), DRF limit/offset pagination, `{detail}` error bodies, custom status codes (407 "Not enough credits.", 5xx custom). There are five overlapping API surfaces, which is historical debt.
- **Secrets.** HashiCorp Vault, very probably also holding the relay-voucher signing key and system keys (inferred).
- **Named micro-services** (from hostnames):

  | Group | Services |
  |---|---|
  | Documents | `pdf-generator`, `watermarker`, `text-scraper` |
  | Reference data | `forex`, `vat-rates`, `ip-country` |
  | Platform | `webhooks`, `envelopes`/`envelopes-est` |
  | Blockchain | `nonce-generator`, `ticker` (CXO price) |
  | Payments and carriers | `adyen-payments`, `carrier-portal` |
  | Registries and eBL | `1registry`, `dcsa2`, `pint` |
  | Government gateways | `naic-edi`, `adc`, `ghana-aci`, `aci-simulator`, `acid-mock` |

### 3.1 Domain modules (logical view)

| Module | Responsibilities |
|---|---|
| Identity & access | companies, users, roles/permissions, departments, JWT/2FA, SSO, OAuth2 IdP, third-party consents, security policies |
| KYB | bank, D&B and VIES verification, change requests, re-verification, merges |
| Keys | key registry (address ↔ user ↔ company), approve/disable over the chain, signature delegations |
| Contacts | inbox-to-inbox connections, external (DCSA) contacts, company network |
| Documents | upload, antivirus, storage (IPFS/disk), thumbnails, watermarking, document-type catalogue, search |
| Envelopes (BDT) | drafts, seal, price, sign, relay, delivery, folders, forward/return/release/destroy, audit log |
| eBL | structured documents, templates, the eBL state machine, carrier DCSA ISS/SUR endpoints, PINT, escrow, copies |
| Filings | Egypt ACI (envelope specialisation plus NAFEZA validation), ADC, MPCI (EDIFACT), statistics |
| Validation / AI | NAFEZA and TradeTrust validators, TradeSun pre-check, classification, MPCI BL parsing |
| Billing | units ledger, price catalogue, pro-formas and invoices, Adyen/Stripe/PayCargo, subscriptions and entitlements, add-ons, postpay, affiliates |
| Notifications | in-app notifications, email and SMS, WebSocket fan-out, rules & webhooks |
| Blockchain | hash builder, nonce manager, relay queue, reward vouchers, transaction watcher, block-explorer links |
| Back office | adminx, feature flags, white-label config, top-bar and popup notices |

---

## 4. The blockchain layer in detail [07 §7, 11 §2–4] (mostly verified)

### 4.1 History
1. **2018:** Ethereum mainnet. The CXO ERC-20 token ICO raised about US$7M. The "SmartBL" ERC-721 token followed, with a central relayer paying gas.
2. **Apr 2020:** a "CargoX Document" ERC-721 contract with a GSN-style relay hub.
3. **Sep 2020 (announced Nov 2020):** moved to **Polygon PoS** because mainnet fees were unstable.
4. **Sep 2022:** **CXORelay v2**, opened to third-party relayers who are paid in CXO.
5. **Jun 2024:** a separate **title-document (eBL) ERC-721** contract, deployed in time for the HMM go-live.
6. **Never observed:** the promised "replay on Ethereum".
7. **Source code:** none of the Polygon contracts are verified or published.

### 4.2 What goes on-chain vs off-chain

| On-chain (Polygon) | Off-chain (CargoX) |
|---|---|
| One ERC-721 **per document per recipient**. The token id = the document UUID as a 128-bit integer. The mint call carries the receiver address, token id, a 32-byte digest (content hash, inferred), a type code and flags. | The document file, encrypted on a **private IPFS cluster** or on disk. The cipher is unpublished; third parties say AES-256 (unverified). |
| Title documents: ERC-721 transfers tagged with **action events** (`keccak256("TRANSFER_POSSESSION")`, `…REQUEST_SURRENDER_FOR_DELIVERY`, `…ACCEPT_SURRENDER_FOR_DELIVERY`). **The token is burned when a surrender is accepted.** | All business metadata, DCSA eBL JSON, parties, state machine, prices |
| Inbox registration and user-key approve/disable (relayed transactions) | Company identity, KYB, the address ↔ company mapping. **No personal data on-chain.** |
| A relay event per call; CXO reward and burn | Envelopes, messages, contacts, rules, notifications, invoices, filings, audit log (with links to on-chain records) |

**Measured load, one week in Sep 2026:**
- About **83k document NFTs a week**: 16–20k per weekday, about 4k on weekend days.
- Peaks of about 1.8k per hour and 69 per minute.
- About 99% are authenticity documents (Egypt ACI dominates).
- Title-document (eBL) activity is small: about 150–200 on-chain events per weekday.
- Multi-document batching started in 2026.

### 4.3 The signing protocol (gasless meta-transactions)

```mermaid
sequenceDiagram
  autonumber
  participant U as User browser (key)
  participant API as CargoX API
  participant Q as Relay job queue
  participant R as Relayer (3rd party, cxo-relay)
  participant RC as CXORelay contract
  participant T as Document NFT contract
  U->>API: ready-for-signing / generate_*_hash / signing-data
  API->>API: build inner call (encodedFunction), take next relay_nonce for signer, compute 32-byte hash
  API-->>U: {hash, relay_nonce, recipient, relayed_for, transaction_data}
  U->>U: signature = personal_sign(hash) (EIP-191, secp256k1)
  U->>API: submit signature
  API->>API: ecrecover == relayed_for (inferred), charge units, sign reward voucher
  API->>Q: publish job {from, recipient, encoded_function, nonce, signature, reward, rewardRecipient, rewardSignature}
  R->>Q: poll every ~20 s (?rewardRecipient=)
  R->>RC: relayCall(from, recipient, encodedFunction, nonce, signature, reward, rewardRecipient, rewardSignature)
  RC->>RC: verify user sig + nonce + CargoX voucher
  RC->>T: execute call as `from` (mint / transfer / burn + action event)
  RC->>R: pay reward/2 in CXO, burn ≈reward/2
  API->>API: watcher sees tx → status Success/Failure → deliver envelope, WS + webhook
```

**Properties to note:**
- Users never hold gas tokens and never talk to a node. The **client signs a server-provided digest "blind"**: the hash could not be reproduced from the visible fields, and it is not EIP-712.
- **Cost.** Polygon gas is about US$0.01 per call. The CXO reward and burn cost about US$0.60 per call, roughly **US$10k a day (≈US$4M a year)** at current volume. That cost exists to decentralise transaction submission and support the token; it isn't needed for functionality.
- A `nonce-generator` service manages per-signer nonces. A `ticker` service converts USD rewards into CXO.

### 4.4 Other cryptography
- **Login.** `personal_sign(keccak256(challenge))`. This was checked against their published test vector.
- **ADC submission.** The user signs a per-filing server challenge.
- **DCSA.** The carrier's surrender response is signed via the `X-Signature` header. PINT uses JWS and a SHA-256 hash chain.
- **Webhooks.** There is no documented body signature: authentication relies on custom secret headers. Their docs elsewhere mention HMAC, so this is a gap.

---

## 5. Integrations [07, 10, 11 §6]

| Counterpart | Protocol / pattern |
|---|---|
| **Egypt NAFEZA (MTS)** | A fixed "MTS-NAFEZA" recipient inbox. ACIDs are validated through the NAFEZA API, and the Excel invoice is validated live. ACI notifications arrive from NAFEZA. NAFEZA SSO in the `est` white-label. Mock and simulator services for testing. |
| **UAE NAIC (MPCI)** | A dedicated `naic-edi` gateway: UN/EDIFACT **CUSCAR** out, **CONTRL/CUSRES** back. Users can file by web form, REST/JSON, EDIFACT or SFTP. |
| **Abu Dhabi Customs** | `adc` service: filing-number request, document submission, payment status, download of customs documents |
| **Carriers (HMM, YM, Evergreen)** | DCSA **EBL_ISS 3.0** issuance requests *into* CargoX (`PUT /dcsa/v3/ebl-issuance-requests/`). Surrender responses via `POST …/ebl-surrender-responses/` with `X-Signature`. Carrier verification of shippers. Amendments deep-link to the carrier portal. |
| **Other eBL platforms** | DCSA **PINT 3.0** plus a Control Tracking Registry. Platform connections. A provider enum covering TradeTrust, EST, Finastra, TradeGo. |
| **Banks** | BDT API (cases, on-chain inboxes, idempotent transactions). Integrations with Finastra, Contour, China Systems and Surecomp. |
| **KYB** | Dun & Bradstreet, EU VIES, bank-wire matching |
| **Payments** | Adyen (cards, stored cards, sessions), Stripe, PayCargo, SEPA/SWIFT via pro-forma invoices |
| **Messaging** | Twilio SMS, Amazon SES (transactional), Brevo (automated), Gmail, Intercom |
| **AI** | TradeSun (document validation), Google Gemma (classification) |
| **Ecosystem** | Usyncro, Youredi, CargoWise-style integrators; TMS/port-community systems (e.g. Portall in India) |

---

## 6. Infrastructure and operations [11 §5]

- **Hosting.** AWS **Frankfurt (eu-central-1)**. Load-balancer names match the Kubernetes AWS provider, so the platform runs on Kubernetes, very likely EKS (inferred). Cloudflare sits in front for DNS, CDN and WAF.
- **Environments.** live/prod, sandbox (public for developers), staging, stage, QA, e2e, demo, experimental, **DR staging and recovery rehearsal environments**, and **per-branch review apps** (906 hostnames between Oct 2022 and Jun 2023).
- **Tooling:**

  | Area | Tools |
  |---|---|
  | Source and CI | self-hosted GitLab (CI plus registry), Nexus, SonarQube, Storybook, Weblate (translations), YouTrack |
  | Observability | Prometheus, Alertmanager, Grafana, self-hosted Sentry, Kibana, Metabase |
  | Security and GRC | Deepfence, Eramba (ISO 27001 controls), Fleet (osquery), VPN/NetBird, yopass |

- **Blockchain infrastructure.** Their own Ethereum nodes (2020 era) and testnets.
- **Security posture:**
  - ISO/IEC 27001:2022 (valid to 2026-12-29);
  - annual pen test (OWASP, infrastructure, authenticated and anonymous);
  - antivirus on uploads;
  - bug bounty (maximum €1,500);
  - an UpGuard B rating (some missing security headers, CSP `unsafe-eval`);
  - no public status page, SLA or RPO/RTO.
- **Team size.** About 53 employees run all of this, including sales and support.

---

## 7. Strengths to copy and weaknesses to avoid

| Copy | Avoid / improve |
|---|---|
| **One engine** (envelope + document type + signature) generalised to eBL, customs and banks | **Five overlapping API surfaces** and **five front-ends**. Start with one versioned API and one web app. |
| **Document-type configuration** drives behaviour (blockchain class, hop limit, release agent, price, retention) | **Blind signing** of an opaque server hash. Use typed, human-readable signing payloads (EIP-712 or JWS) and show the user what they are signing. |
| **Private inbox-to-inbox connections** (no spam, no directory) | A **token-economics relay layer** (CXO rewards and burn, about US$4M a year) with no functional benefit for a national platform |
| Separate **title vs possession** and full **DCSA 3.0 + PINT** support | **Key recovery that contradicts the legal terms.** Design recovery openly, with policy and dual control. |
| **Envelope specialisations** for government corridors (fixed recipient, live validation, filing state machines) | **Unsigned webhooks** and undocumented retries. Sign bodies (HMAC), use event ids and retry with back-off. |
| **Consent-based integrator access** + remote signing + seamless login | **Hosting outside the region**, which won't satisfy Kuwait's classification rules for government data |
| **Arabic RTL and white-label strategies** ready for government deployments | **Unverified contracts** and an undisclosed encryption scheme. Publish and audit them. |
| **DR rehearsal environments**, feature flags with percentage rollout, review apps | No status page, SLA or RPO/RTO |
