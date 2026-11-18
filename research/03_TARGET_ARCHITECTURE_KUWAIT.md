# 03 — Target architecture: a CargoX-class platform for Kuwait

This is a design proposal, built on:
- CargoX's reconstructed architecture (02) and functional spec (01);
- Kuwait's legal and regulatory environment (note 13);
- the eBL standards and competitor landscape (note 12).

Everything here is a recommendation, not a CargoX fact. The Kuwait integration and hosting facts in §6.3, §8 and §9 come from note 14. What still needs direct engagement with authorities and vendors is listed in its "Open questions / gaps" section.

---

## 1. Design principles

1. **Keep CargoX's proven functional model; drop its historical baggage.**
   - Keep: the envelope/inbox/document-type engine, title vs possession, DCSA 3.0 + PINT, envelope specialisations for customs, consent-based API access.
   - Drop: five API surfaces, five front-ends, token economics, blind signing.
2. **Legal validity first.** Kuwait has not adopted the UN model law on electronic transferable records (MLETR), but **Decree-Law 148/2025** removed the exclusions in Law 20/2014 and gives electronic registers legal effect. The design must therefore:
   - (a) produce evidence that satisfies Law 20/2014: protected signatures, time-stamps, and the record metadata required by the Executive Regulations (Art. 2(4));
   - (b) work under a contractual rulebook, with English law (ETDA) or another MLETR-type law selectable for eBLs;
   - (c) be ready to become a **designated electronic register / Control Tracking Registry** once Kuwait legislates.
3. **Sovereign by default.** All personal and business data stays in Kuwait, or in an NCSC-approved cloud. Only hashes, with no personal data, may leave, and only if we choose public anchoring.
4. **One platform, many tenants.** The commercial platform, government "authority" tenants and white-label deployments all run on the same codebase, as CargoX does with `cargox`/`est`/`demo`.
5. **Standards-native.** DCSA eBL 3.0 (ISS, SUR, PINT), ISO 5909 data, UN/EDIFACT for customs, UN/LOCODE, ISO 6346, and DCSA party codes (LEI/DUNS, plus a Kuwaiti commercial registration number) for identifying companies.
6. **Arabic-first, bilingual.** Arabic RTL and English everywhere: UI, PDFs, notifications and API error messages.

---

## 2. The key decision: how title and control are recorded

| Criterion | **A. Registry-first + hash-chained ledger + batch anchoring** (recommended) | B. One token per document on a public chain (CargoX / TradeTrust model) | C. Permissioned DLT hosted in Kuwait (e.g. Hyperledger Besu or Fabric with nodes at KGAC, KPA and banks) |
|---|---|---|---|
| Legal fit in Kuwait | **Best.** DL 148/2025 gives *electronic registers* legal effect. Control is a single authoritative record, as in Bolero and ICE. | Relies on the contractual rulebook anyway. A public-chain token adds no statutory recognition in Kuwait. | Same as A, plus consortium governance |
| Data residency (NCSC framework) | **Nothing leaves Kuwait.** Optional anchoring publishes only Merkle roots. | Per-document on-chain footprint on a foreign public network | Stays in Kuwait |
| Exclusive control and singularity | Enforced by the registry (a single holder row, serialised signed commands) and provable through the signed hash chain | Enforced by token ownership, but in practice depends on the operator's key registry (CargoX's recovery practice shows this) | Enforced by ledger state and consensus |
| Cost | Very low: one anchor transaction per batch, e.g. every 10 minutes | Per-document gas plus relayer infrastructure (CargoX spends about US$4M a year on CXO rewards) | Operating many nodes plus governance overhead |
| Interoperability | **DCSA PINT + CTR** fits naturally, since PINT is itself a JWS hash chain. TradeTrust can be added later through an adapter. | Native for TradeTrust; PINT needs a bridge | PINT bridge; consortium politics |
| Perceived neutrality and "blockchain" trust | Public anchoring gives third-party verifiability without the operator holding keys to history | High | Medium: TradeLens, Contour and Marco Polo failed on governance, not technology |
| Time to market | **Fastest** | Medium | Slowest |

**Decision:** build **A**.
- An authoritative title/control registry in PostgreSQL.
- Every state change is a **signed command**.
- Every document has its own **append-only, hash-chained event log**.
- **Merkle-batch anchoring** every N minutes to a public chain, plus an RFC 3161 time-stamp from a licensed time-stamping authority. Polygon PoS or an Ethereum L2 are candidates for the chain; this is configurable and can be turned off for government-only tenants.
- The design keeps two options open:
  - **option B**: a TradeTrust-compatible token adapter for corridors that ask for it;
  - **option C**: government nodes can run *verifier/replica* services that read the event log, which gives most of what a consortium offers without consortium governance.

---

## 3. Logical architecture

```mermaid
flowchart TB
  subgraph Channels
    WEB[Web app — Next.js, AR/EN RTL<br/>envelopes · eBL editor · filings · admin]
    MOB[Mobile signing companion<br/>(later phase; PACI Mobile ID hand-off)]
    API[Public REST API v1 + webhooks<br/>OAuth2 client-credentials / auth-code]
    EDI[EDI/SFTP gateway<br/>EDIFACT CUSCAR/CUSRES, XML]
  end
  subgraph Core["Core platform (modular monolith, Kubernetes, in-Kuwait)"]
    IAM[Identity & Access<br/>OIDC, MFA, SSO, consents, RBAC]
    KYB[KYB & Registry<br/>MOCI licence, UBO, LEI/DUNS]
    SIG[Signing service<br/>passkeys · PACI Mobile ID · API keys · org seal (HSM)]
    DOC[Documents<br/>upload, AV, render, hash, encrypt, search]
    ENV[Envelopes / BDT engine<br/>drafts → seal → price → sign → deliver]
    TIT[Title & Control Registry<br/>holder/possessor, state machines, eBL]
    LED[Evidence ledger<br/>hash-chained events, Merkle batches, TSA]
    FIL[Filings engine<br/>country/authority plug-ins]
    BIL[Billing<br/>units ledger, subscriptions, invoices]
    NOT[Notifications & rules<br/>in-app, email, SMS, WebSocket, webhooks]
    ADM[Back office<br/>verification review, support, flags, tenants]
  end
  subgraph Data
    PG[(PostgreSQL — primary + replicas)]
    OBJ[(Object storage — encrypted per document)]
    SRCH[(OpenSearch)]
    MQ[(Message broker + outbox)]
    HSM[(HSM / KMS — data keys, org seal, anchor keys)]
  end
  subgraph Adapters["Integration adapters (each isolated, retryable, mock-able)"]
    AKG[KGAC customs<br/>pre-arrival / declarations]
    APA[PACI Kuwait Mobile ID]
    AMO[MOCI registry · e-CoO]
    ABK[Banks — SWIFT MT7xx / ISO 20022 / API]
    APY[CBK-registered PSP — KNET, cards]
    ACR[Carriers — DCSA EBL_ISS / SUR]
    APT[Other eBL platforms — DCSA PINT + CTR]
    AAI[AI document extraction/validation]
    AAN[Anchoring — public chain + RFC 3161 TSA]
  end
  WEB & MOB & API & EDI --> IAM
  IAM --> ENV & TIT & FIL & BIL & KYB & ADM
  ENV --> DOC & SIG & TIT & LED & BIL & NOT
  TIT --> LED & SIG
  FIL --> ENV & AKG
  SIG --> APA & HSM
  KYB --> AMO
  BIL --> APY
  TIT --> ACR & APT
  ENV --> ABK
  DOC --> AAI & OBJ & SRCH
  LED --> AAN
  Core --> PG & MQ & HSM
```

**Why a modular monolith.** CargoX's split into many micro-services and five apps came from growth; about 53 people now run it. A single deployable made of strictly separated modules can be split later along the adapter boundaries. The adapters should be separate workers from the start, because each external system has its own availability and security zone.

---

## 4. Domain and data model (adapted from CargoX)

```mermaid
erDiagram
  TENANT ||--o{ COMPANY : hosts
  COMPANY ||--o{ INBOX : owns
  COMPANY ||--o{ USER : employs
  COMPANY ||--o{ VERIFICATION : "KYB checks (MOCI, bank, LEI, DUNS)"
  COMPANY ||--o{ CONSENT : "3rd-party app grants"
  USER ||--o{ SIGNING_CREDENTIAL : "passkey | Mobile ID | API key | HSM seal"
  USER }o--o{ ROLE : "RBAC (maker/checker)"
  INBOX ||--o{ CONTACT : "private connections"
  INBOX ||--o{ ENVELOPE : "outgoing / incoming pair"
  ENVELOPE ||--o{ ATTACHMENT : contains
  ATTACHMENT }o--|| DOCUMENT_INSTANCE : "transferable instance"
  DOCUMENT_INSTANCE ||--|| DOCUMENT : "file + metadata + sha256"
  DOCUMENT }o--|| DOCUMENT_TYPE : "class full|partial|none, hops, retention, release rules"
  DOCUMENT_INSTANCE ||--o| TITLE_RECORD : "holder, possessor, state, version (full class)"
  TITLE_RECORD ||--o| EBL : "DCSA 3.0 transport document, parties, endorsement"
  DOCUMENT_INSTANCE ||--o{ LEDGER_EVENT : "hash-chained, signed"
  LEDGER_EVENT }o--|| ANCHOR_BATCH : "Merkle root, tx hash, TSA token"
  ENVELOPE }o--o| FILING : "specialisation (e.g. KGAC pre-arrival)"
  FILING ||--o{ FILING_EVENT : "authority responses"
  COMPANY ||--|| UNIT_ACCOUNT : "balances"
  UNIT_ACCOUNT ||--o{ UNIT_TXN : "double-entry"
  COMPANY ||--o{ RULE : "event → conditions → actions"
  RULE ||--o{ WEBHOOK_DELIVERY : "signed, retried"
```

What changes relative to CargoX:
- **`DOCUMENT_INSTANCE`** replaces the "document token". It is the transferable instance, identified by a UUID. It may optionally map to a token id on a chain.
- **`TITLE_RECORD`** is the authoritative registry row for full-class documents: `holder_inbox_id`, `possessor_inbox_id`, `state`, `version`, `hop_count`. It is updated only by the registry command handler, inside a serialisable transaction guarded by optimistic version checks.
- **`LEDGER_EVENT`** holds `{event_id, instance_id, seq, type, actor_user, actor_company, payload_canonical_json, payload_sha256, prev_event_hash, signature(s), signer_credential_id, tsa_token?, created_at}`. Rows are append-only, enforced by DB permissions and triggers, and hash-chained per instance.
- **`ANCHOR_BATCH`** holds `{batch_id, merkle_root, event_range, chain, tx_hash, block_time, tsa_token}`. Any event can be proven with a Merkle inclusion proof.
- **Record metadata required by the Executive Regulations (Art. 2(4))** is kept for every record: creator, sender, recipient, reference, time created, sent and received, and the history of resends, amendments and cancellations.
- **Billing** uses a proper double-entry ledger in place of CargoX's balance fields.

---

## 5. Signing and identity

### 5.1 Who signs, and with what

| Signer | Credential | Legal / evidential weight | Use |
|---|---|---|---|
| Kuwaiti citizens (in-app activation since 9 Jul 2026) and residents (after kiosk enrolment); non-residents cannot use it | **PACI Kuwait Mobile ID remote signature**: PACI signs the document hash after the user approves in the app, and verification goes through PACI's APIs. Stored as opaque PACI evidence (`PACI_REMOTE`), not as a PDF-embedded signature, because PACI's root is not in public trust stores. Needs PACI's written permission and SDK; fees and format not public (note 14 §3). | "Protected electronic signature" under Law 20/2014 (Arts 18–19): full weight of a handwritten signature | Issue, endorse, surrender, filing submission, legal-representative acts |
| Any user, including foreign parties | **WebAuthn passkey** (P-256, device-bound, phishing-resistant), with the signature over canonical JSON bound to the user | Simple electronic signature, plus the rulebook and KYB-linked identity | Everyday transfers, approvals |
| Integrator systems | Per-company API signing key (ES256 JWS). Private keys are held by the integrator, or in our HSM under the "remote signing" model. | Contract plus consent | Machine-to-machine issuance and transfers |
| The platform itself | **Organisation seal in an HSM** | Platform attestation | DCSA JWS (PINT, ISS/SUR responses), anchoring transactions, PDF sealing |

### 5.2 What gets signed

- Canonical JSON (RFC 8785) of the command, for example `{action: TRANSFER_POSSESSION, instance, from_inbox, to_inbox, title_version, document_sha256, nonce, expires_at}`.
- The UI shows a **human-readable rendering of exactly those fields** before signing. This fixes CargoX's blind signing.
- **Two-person rule (maker/checker)**, configurable per document type and company: one user prepares and seals, and a second user with the transfer right signs.
- **Key and credential lifecycle:**
  - enrol, then approval by a company key-management admin (itself a signed ledger event);
  - suspend and revoke;
  - **recovery through a documented dual-control procedure**: two company admins, or a company admin plus platform staff, with the legal representative's Mobile ID. The rulebook states this openly, rather than contradicting it as CargoX's terms do.

---

## 6. Core flows

### 6.1 Transfer of a title document (the BDT core)

```mermaid
sequenceDiagram
  autonumber
  participant M as Maker (sender co.)
  participant C as Checker/signer (sender co.)
  participant P as Platform (Envelopes + Registry + Ledger)
  participant R as Recipient co.
  M->>P: create draft envelope, upload docs (AV scan, sha256, encrypt, store)
  M->>P: set properties (type, doc no., release agent) → seal
  P-->>C: signing request (human-readable summary + price)
  C->>P: sign canonical command (passkey / Mobile ID)
  P->>P: verify signature & rights; registry tx: holder := recipient inbox (version+1)
  P->>P: append LEDGER_EVENT (prev hash), charge units (double-entry)
  P-->>R: incoming envelope (WS push, email, webhook signed HMAC)
  P->>P: every N min: Merkle-batch events → RFC 3161 TSA + optional public-chain anchor
  R->>P: verify page: file hash ✓, event chain ✓, anchor proof ✓
```

### 6.2 Carrier-issued eBL, from issuance to surrender (DCSA 3.0)

```mermaid
sequenceDiagram
  autonumber
  participant CA as Carrier system
  participant P as Platform
  participant SH as Shipper
  participant BK as Bank (optional)
  participant CN as Consignee
  CA->>P: PUT /dcsa/v3/ebl-issuance-requests (IssuanceManifest JWS)
  P->>P: validate schema + JWS, create EBL + TITLE_RECORD (ISSUED, holder=shipper)
  P-->>CA: issuance response (JWS, org seal)
  SH->>P: endorse to order of bank / transfer possession (signed)
  P-->>BK: incoming eBL (bank API / portal)
  BK->>P: endorse / transfer to consignee on payment (signed)
  CN->>P: request surrender for delivery (signed) → possession to carrier
  P->>CA: DCSA surrender request
  CA->>P: surrender response SURR|SREJ (JWS)
  P->>P: SURR → state SURRENDER_FOR_DELIVERY_ACCEPTED, record final (ledger + anchor)
```

When the counterparty is on another platform, the same actions travel as **PINT 3.0 envelopes**: `receiver-validation` → `envelopes` → `additional-documents` → `finish-transfer`. The transfer is recorded in the chosen **CTR**, and the receiving platform returns a signed `EnvelopeTransferFinishedResponse`.

### 6.3 Pre-clearance filing for Kuwait Customs (the government wedge)

**Reality check (note 14 §1):**
- KGAC's system, MicroClear, has **no public API**. Third parties use web portals; machine channels exist only for shipping agents, ports, couriers and the GCC.
- Only a **licensed Kuwaiti broker** can file a declaration.
- Pre-clearance exists **only for land imports** (Instruction 24/2026).
- In 2026 imports shifted overland through Saudi Arabia because of the Strait of Hormuz disruption.

So the wedge is a **signed, validated "broker pack"** that the broker submits into MicroClear, delivered in three stages:
1. the broker pack;
2. a link with shipping agents for delivery orders and arrival data;
3. a direct government channel, negotiated with KGAC and its system operator GCS.

The land variant (truck/CMR) comes first.

```mermaid
sequenceDiagram
  autonumber
  participant IM as Kuwaiti importer / broker
  participant P as Platform
  participant EX as Foreign exporter / forwarder
  participant BR as Licensed Kuwaiti broker
  participant KG as KGAC (MicroClear)
  IM->>P: create filing request referencing BL / CMR / MRN / expected DO, importer CR + import licence
  P-->>EX: "Documents requested" envelope (invite if not on platform; KYB required)
  EX->>P: invoice (PDF + structured), packing list, CoO, BL/CMR copy — signed
  P->>P: validate (schema, HS codes, totals; AI cross-check), price, seal the pack (ledger event)
  P-->>BR: broker pack in inbox (structured data + documents + verification link)
  BR->>KG: declaration + uploads in MicroClear (stage 1: manual/upload; stage 3: direct channel)
  KG-->>BR: release / inspection / query
  BR->>P: status update or RFI → P routes to exporter as a signed request
```

- **Identifiers.** Filings reuse KGAC's existing identifiers (manifest number, BL/CMR, delivery order number, commercial registration, import licence, broker licence) plus our own filing UUID. We don't invent a new identifier scheme.
- **Data model.** The canonical customs model follows the **WCO Data Model**. Transports sit behind one interface: EDIFACT CUSDEC/CUSRES/CUSCAR, XML/REST or SFTP.
- **No screen-scraping or RPA against KGAC portals.**
- **Plug-ins.** The filings engine is written as **country/authority plug-ins**, like CargoX's `/[country]/[authority]` framework. A **Saudi ZATCA plug-in** comes early, because Kuwait-bound cargo now often enters through Saudi ports and the Saudi–Kuwait land pre-arrival link is due by the end of 2026. UAE comes later.

---

## 7. Documents, storage and evidence

- **Upload pipeline:** size and type checks → antivirus → reject encrypted archives → SHA-256 → per-document AES-256-GCM data key wrapped by the KMS/HSM → object storage in Kuwait → thumbnails → text extraction for search (OpenSearch) → optional AI classification and extraction.
- **No IPFS.** CargoX runs a *private* IPFS cluster, which adds operational cost and gives no trust benefit over object storage. Integrity comes from the hashes in the ledger.
- **PDF rendering on the server**, deterministically: fixed fonts including Arabic and a pinned renderer version. The rendered file is hashed and sealed (PAdES with the organisation seal), so a visual copy can be verified. Copies get a watermark. Law 20/2014 Art. 13 requires that documents can always be downloaded, printed and exported.
- **Verification portal:**
  - public: upload a file or scan a QR code to see whether it matches a registered document, its current status (valid, surrendered, voided) and the anchor proof;
  - authenticated: the full chain of custody.
- **Retention:** 10 years minimum, configurable per document type. Legal holds. Crypto-shredding (destroying the data key) for erasure where the law allows.

---

## 8. Integrations for Kuwait (adapters)

Updated from note 14 (Kuwait integration landscape, sources dated to 30 Sep 2026).

| Adapter | Purpose | Findings and design |
|---|---|---|
| **KGAC customs** | Pre-clearance packs, status, queries | MicroClear, operated by GCS (now part of "Makhazen") under a build-operate-transfer contract to about Feb 2030. **Portal-only for third parties**; closed machine channels exist for shipping agents, ports, couriers and the GCC. Declarations are filed only by licensed brokers; manifests, BLs and delivery orders by shipping agents. The sea manifest is due 36 h *after* the ship enters port, and there is no advance sea manifest. Land pre-clearance under Instr. 24/2026. **Three stages:** broker pack (MVP) → shipping-agent link → negotiated direct government channel (see §6.3). |
| **GCC / Saudi ZATCA** | Corridor filings | GCC customs link live since Jan 2026 (central platform built by Malomatia). Saudi–Kuwait land pre-arrival link due end-2026. Hormuz disruption pushes Kuwait imports overland through Saudi entry points. **Early plug-in.** |
| **PACI Kuwait Mobile ID** | Authentication and protected signatures | Needs PACI's written permission and SDK. QR/push login. Remote signing of a document hash, verified through PACI's APIs. Residents must enrol at a kiosk; no organisation seals. Store PACI's signed response as opaque evidence and pin PACI's root certificates in our verification service. |
| **MOCI** | KYB | Login-only portals, **no API**. Smart-licence barcode is machine-checkable. The e-certificate of origin (`eco.moci.gov.kw`) is an *inbound document type*, not an integration. KYB = licence barcode + uploaded commercial registration extract + a commercial KYB data provider (KCCI-sourced) + UBO self-declaration. |
| **KCCI** | Who may sign for a company | Signature-authentication register, with Mobile ID-based delegation since 2021. Add **authorised-signatory evidence** to KYB (`SIGNATORY_AUTHORITY` linked to the signing credential). No digital legalisation stamp exists yet. |
| **Payments** | Units and subscriptions | Central Bank registers checked: **Tap, Hesabe, UPayments** (large e-payment providers), **MyFatoorah** (large e-money provider), **KNET** (payment-system operator). KNET online is redirect-only and KWD-only. Use a `PaymentProvider` abstraction: KNET for one-off purchases, cards or invoice-plus-transfer for subscriptions. We never hold customer funds. |
| **Banks** | Presentation, pledges, trade finance | No public trade APIs; LC and guarantee work runs on bank portals (Burgan, KFH); no eUCP or eBL acceptance found. Banks start as **platform participants** (inbox and UI) receiving sealed presentation packs. NBK, KFH and Burgan are the pilot candidates. SWIFT/ISO 20022 connectivity comes later. |
| **Carriers** | eBL issuance and surrender; delivery orders | Every DCSA member except PIL, plus COSCO/OOCL, serves Kuwait, though direct calls are reduced in 2026. **Reach carriers first through other eBL platforms via DCSA PINT** (WaveBL, IQAX, CargoX, Bolero), then direct EBL_ISS/SUR. Add the **electronic delivery order** as a first-class document type (possession only, addressed to a consignee or broker, bound to a Civil ID or authorised person). |
| **Other eBL platforms** | Interoperability | DCSA PINT 3.0 + CTR + **Standard Annex v2** (the legal bridge that works in jurisdictions without enabling law) |
| **Forwarders** | Data in and out of forwarders' own systems | DSV, which took over Agility's forwarding business, runs CargoWise. Build a **CargoWise eAdaptor connector** in Phase 2. |
| **Ports (KPA)** | Delivery orders, release, gate | No port community system and no delivery-order or gate e-services. Shuaiba terminal run by GCS; Shuwaikh getting a CyberLogitec terminal system (Sep 2026). KPA plans an e-signature platform tender in FY2026-27. Later phase: terminal EDIFACT (CODECO/COARRI). |
| **AI** | OCR, extraction, cross-document consistency checks | Host in Kuwait or use an NCSC-approved provider. No customer data used for training without consent. |
| **Anchoring and time-stamping** | Public-chain anchor + RFC 3161 time-stamps | **No licensed Kuwaiti time-stamping or certification provider exists.** Use two independent RFC 3161 time-stamp services (at least one eIDAS-qualified) plus the public anchor, and ask PACI whether it can offer time-stamps and seals. |

---

## 9. Security, compliance and hosting

- **Hosting.**
  - **As of 30 Sep 2026 no hyperscaler region is live in Kuwait.** Google has a land lease (Dec 2024); Azure's region is only announced (Mar 2025).
  - Primary hosting: the Kuwaiti data centre of a **CITRA-licensed cloud provider** (confirmed: Ooredoo, LEAN Services, Huawei Cloud; Zain, stc and Gulfnet unconfirmed), or a hyperscaler on-premises extension CITRA permits (AWS Outposts, Azure Stack HCI). The provider's CITRA licence is a hard procurement requirement.
  - The NCSC's Circular 1/2026 allows approved clouds (Google, Microsoft) through a 24-hour approval for emergency relocation. Prepare that run-book.
  - Backups outside Kuwait only after NCSC data-classification approval.
  - **Physical-risk resilience:** the 2026 regional strikes are a live risk, so plan two in-country sites and immutable off-site backups.
  - Multi-zone Kubernetes with managed PostgreSQL (synchronous replica plus point-in-time recovery).
  - A DR site in a second location, with DR rehearsals like CargoX's.
- **Frameworks:**
  - **NCSC National Data Classification Framework (Decision 1/2025)**: classify data and get approval before sensitive data is transferred abroad;
  - **National Basic Cybersecurity Controls (Decision 2/2026**, 18-month window);
  - Law 20/2014 privacy provisions (Arts 32–37);
  - CITRA cloud registration if we host government data;
  - **ISO 27001** from the first year;
  - an independent reliability audit for **IG P&I "deemed approved"** status.
- **Controls:**
  - SSO/OIDC; MFA for everyone (passkeys); RBAC with maker/checker;
  - IP allow-lists and approved domains (as CargoX offers);
  - idle timeout; session revocation over WebSocket;
  - an HSM for keys; secrets in Vault;
  - WAF/CDN; rate limits; audit logs shipped to immutable storage;
  - signed and replay-protected webhooks (HMAC-SHA256, event id, timestamp, retries with back-off, delivery log);
  - SAST/DAST, dependency scanning, yearly pen test and a bug bounty;
  - **audited and published** smart contracts, if any are used.
- **Non-functional targets (proposed):**
  - availability 99.9% at launch, 99.95% by the end of the first year; RPO ≤ 5 minutes; RTO ≤ 1 hour;
  - sizing: CargoX peaks at about 1.2 document operations per second across all its customers, so a Kuwait launch sized for **10 operations/s sustained and 100/s burst** has two orders of magnitude of headroom;
  - p95 API latency under 300 ms, excluding external adapters.

---

## 10. Recommended technology stack

| Layer | Choice | Rationale |
|---|---|---|
| Backend | **Python 3.12 + Django 5 + django-ninja** (OpenAPI-first), Celery workers | The same family CargoX uses successfully. Strong admin/back-office tooling. Mature cryptography and EDIFACT libraries. Fast for a small team. |
| Workflows | Transactional outbox + Celery for most work; **Temporal** for long-running customs and bank workflows (timeouts, RFIs, retries) | Filings and surrenders run for days with external callbacks |
| Data | PostgreSQL 16, Redis, OpenSearch, S3-compatible object storage | Proven by CargoX (Postgres, Redis, Elasticsearch) |
| Front-end | **Next.js + React**, TypeScript, one app with modules (envelopes, creator, filings, settings, admin), i18n with RTL, a design system, server-side PDF | Avoids CargoX's five-app sprawl |
| API | One versioned public REST API (`/v1`), OpenAPI spec published, generated SDKs, sandbox, webhooks, idempotency keys on every POST | CargoX's five surfaces are an anti-pattern |
| Crypto | WebAuthn (P-256), JOSE/JWS (ES256), RFC 8785 canonical JSON, RFC 3161 TSA, PAdES, HSM (PKCS#11) | Standards-based signatures, and matches DCSA's JWS |
| Chain (optional) | An anchoring client for Polygon PoS or an Ethereum L2 (one transaction per batch); TradeTrust adapter later if a corridor requires it | Cheap public verifiability without per-document tokens |
| Infra | Kubernetes, Terraform, GitOps (Argo CD), GitLab or GitHub CI, Vault, Prometheus/Grafana/Loki/Tempo, Sentry | Mirrors CargoX's mature operations stack |

---

## 11. What we deliberately do better than CargoX

1. **Sovereign hosting and data classification compliance** from day one. Their hosting is in Frankfurt.
2. **Human-readable, typed signing, with national e-signature (Mobile ID)** where available. Theirs is blind `personal_sign` over opaque hashes.
3. **Transparent key recovery** under dual control, written into the rulebook.
4. **No token economics.** Batch anchoring costs dollars a day instead of about US$10k a day.
5. **One API, one app, signed webhooks, published service levels, a public status page.**
6. **Deterministic, sealed PDFs and a public verification portal.**
7. **Built for government plug-ins**, with the Kuwait customs pre-arrival flow and GCC corridors as first-class modules.
