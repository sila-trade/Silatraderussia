# 01 — CargoX (cargox.io): complete product & solution catalogue

Research date: 2026-09-30. Scope: every product, solution and feature page on cargox.io (groups `site_1_products.txt` and `site_2_gov_filings.txt`, 22 pages, all read in full). I cross-checked them against the live pages' Nuxt/DatoCMS payloads (`https://cargox.io/<page>/_payload.json`), which exposed tab and accordion content that the markdown corpus had dropped. Where the site was silent or vague, I added targeted evidence from the public price-list PDF, the help centre, the OpenAPI spec, the developer docs and the platform JS bundle. Every item says where it came from.

Why this exists: we are building a comparable platform for Kuwait. So this file records what exists and how CargoX presents it: roles, flows, fees, statuses, enums and numbers. It is not a marketing summary.

---

## 0. Source key (citation tags used throughout)

Paths are relative to `/home/user/CargoX/research/corpus/`.

| Tag | Source |
|---|---|
| [home] | `site/cargox.io.md` (https://cargox.io/) |
| [ebl] | `site/cargox.io__electronic-bill-of-lading-software.md` |
| [transfer] | `site/cargox.io__transfer-documents.md` |
| [create] | `site/cargox.io__create-documents.md` |
| [workflows] | `site/cargox.io__manage-workflows.md` |
| [docs-certs] | `site/cargox.io__documents-and-certificates.md` |
| [hbl] | `site/cargox.io__electronic-house-bill-of-lading.md` |
| [fiata] | `site/cargox.io__fiata-bill-of-lading.md` |
| [bimco] | `site/cargox.io__bimco-bill-of-lading.md` |
| [evergreen] | `site/cargox.io__evergreen-electronic-bill-of-lading.md` |
| [hmm] | `site/cargox.io__hmm-electronic-bill-of-lading-cargox-platform.md` |
| [api-page] | `site/cargox.io__api.md` |
| [tech] | `site/cargox.io__technology.md` |
| [tf] | `site/cargox.io__trade-finance.md` |
| [tl] | `site/cargox.io__transport-and-logistics.md` |
| [other] | `site/cargox.io__other-industries.md` |
| [videos] | `site/cargox.io__videos.md` |
| [gov] | `site/cargox.io__governments.md` |
| [aci] | `site/cargox.io__advance-cargo-information.md` |
| [egypt] | `site/cargox.io__advance-cargo-information-egypt.md` |
| [mpci] | `site/cargox.io__uae-mpci-cargox-platform-filing.md` |
| [dtc] | `site/cargox.io__digital-trade-corridor.md` |
| [live:X] | Live payload `https://cargox.io/X/_payload.json`, fetched 2026-09-30. Holds tab and accordion content missing from the corpus markdown. |
| [pricelist] | `https://cargox.io/static/files/CargoX-Price-List.pdf` (6 pages, fetched 2026-09-30, linked from help article 398322). Not in corpus. |
| [doctypes-blog] | `site/cargox.io__content-hub__cargox-document-types-blockchain-support.md` |
| [h:NNNNNN] | `help/cargox.help__en__articles__NNNNNN-*.md` |
| [n:slug] | `site/cargox.io__content-hub__<slug>.md` (news/blog) |
| [openapi] | `api/openapi_integrations.json` |
| [dev-ebl] | `devdocs/developer.cargox.digital__ebl.md` |
| [bundle] | `bundles/documents-app/app.d1a54b45.js.pretty` (cargox.digital Vue app v1.288.0) |

Encoding note: the corpus markdown renders CargoX's currency glyph "𝕌" (mathematical double-struck U) as mojibake "ð". Every "units (ð)" on [egypt] means **units (𝕌)**, and 1 𝕌 = 1 USD [h:398320][pricelist].

---

## 1. Executive summary (for the Kuwait team)

1. **One core engine, many front-ends.** Everything runs on one "CargoX Platform for Blockchain Document Transfer (BDT)" [home][api-page]. Users create or upload documents, put them in **envelopes**, **seal** them (sign with a per-user blockchain private key), and **transfer** them to a connected company. Transfers register on public Ethereum/Polygon. Title documents are tokenised as ERC-721 NFTs, and files are encrypted on IPFS [tech]. The eBL, filings, trade finance and government "products" are specialisations of this model: envelope types (`standard`, `acid`, `acid_number_request` [openapi]), per-document blockchain classes, and a UI or API.
2. **Three document classes drive both product behaviour and pricing** [doctypes-blog][pricelist]:
   - (a) *transfer of ownership on blockchain*: eBL, FIATA BL, waybills, bill of exchange, promissory note, warehouse receipt, guarantee of origin;
   - (b) *record of authenticity only*: about 52 types such as invoice, CoO, LC and packing list;
   - (c) *off-chain*: no blockchain record, free.
3. **eBL lifecycle.** The UI and API show a full DCSA-style state machine: DRAFT, ISSUED, surrender for delivery/telex/amendment (requested or accepted), switch to paper, VOIDED. Endorsement types are TO, TO_ORDER and TO_BEARER, and possession and title are tracked separately [openapi][bundle][dev-ebl]. The marketing pages expose only a small part of this (issue, transfer, surrender, return, destroy, switch BL, amend).
4. **Carrier programmes (HMM, Evergreen)** are the eBL growth channel:
   - the carrier's own portal issues the eBL into CargoX;
   - the shipper transfers it to the consignee;
   - the consignee surrenders it for delivery.
   Transfers are free until the end of 2026 [hmm][evergreen].
5. **Government/customs offering is the strategic core.** Egypt's NAFEZA uses CargoX as the "blockchain document transfer gateway" for mandatory Advance Cargo Information (ACI): sea from 1 Oct 2021, air from 1 Jan 2026 [egypt][n:blockchain-blockbuster-egyptian-government-cargox]. The foreign exporter pays per filing: 160 𝕌 per ACID plus 3 𝕌 per document, capped at 15 𝕌 [egypt][h:398409]. In the UAE, CargoX is the first NAIC-certified MPCI filing provider (live 31 Jul 2025) [mpci][n:cargox-goes-live-with-uae-mpci-program]. A "digital trade corridor" MoU links Abu Dhabi Customs and Shanghai E&P (3 Dec 2025) [dtc]. Uganda (TradeXchange/NTFP-E) is at MoU stage [aci][n:uganda-ta-cargox].
6. **Business model = pay-per-use prepaid "units" (1 𝕌 = $1).** Registration is free [h:398321]. Headline prices [pricelist]:
   - eBL: 15 𝕌 first transfer, then free (temporarily free until end-2026);
   - waybills: 3 𝕌;
   - bill of exchange / guarantee of origin: 60 𝕌;
   - authenticity-only documents: 3 𝕌;
   - Egypt ACI envelope: 160 𝕌;
   - company verification: 15 𝕌;
   - UAE MPCI: about USD 2 per filing, or monthly bundles of $159.95–$199.95 [h:712853].
   Free and Standard per-user subscription plans also exist [h:398321].
7. **Headline claims** (site, Sep 2026): 180k+ companies, 230k+ users, 14M+ documents, 190+ countries, 26+ government entities, 30 air and sea ports [home][ebl][gov]. CargoX's own press releases give lower figures (160k and 12M in June 2026), so treat the site numbers as rounded up (§3).

---

## 2. Site information architecture (how the offer is packaged)

### 2.1 Top navigation (live menu, [live:videos], `allMenus`)

| Top menu | Items (→ target) |
|---|---|
| **Solutions** | **Advance Cargo Information** → UAE MPCI, ACI Egypt · **Export processing** → Abu Dhabi Customs (`/advance-cargo-information#abudhabicustoms`), Uganda NTFP-E (`/advance-cargo-information#uganda`) · **Digital Trade Corridor** · **Electronic bill of lading** → **Master eBL** (→ Evergreen eBL, HMM eBL), House eBL, BIMCO eBL, FIATA eBL · **Trade Finance** |
| **About Platform** | CargoX technology · Legal compliance and standards · API |
| **Resources** | News (`/news?category=Press+release`) · Videos · In the media · Help center (cargox.help) |
| **Company** | About CargoX · Documents and certificates · Contact us · Press kit |

The menu also shows a "Featured news" panel (live, Sep 2026):
- "CargoX platform adopts new DCSA standard recently approved by IG P&I…" (June 04, 2026)
- "CargoX, Abu Dhabi Customs and Shanghai E&P International sign MoU…" (Dec 03, 2025)
- "CargoX goes live with UAE's MPCI Program" (Jul 31, 2025)
- "United Arab Emirates implementing the next stage of the ACI system based on the CargoX Platform" (Apr 15, 2024)

### 2.2 Footer taxonomy (live)

- **Products:** Advance cargo information · Advance cargo information Egypt · UAE MPCI service · Electronic bill of lading · Evergreen Electronic bill of lading · HMM Electronic bill of lading · BIMCO bill of lading · House bill of lading
- **Features:** Transfer documents · Create documents · Manage workflows
- **Industries:** Governments · Transport & logistics · Trade finance · Other industries
- **About our platform:** CargoX technology · Legal compliance and standards · API
- **Resources / Company:** News, Videos, In the media, Help center, About CargoX, Documents and certificates, Contact us, Press kit, Bug bounty
- **Legal:** General terms and conditions · Privacy · General Security Policy · Cookie Settings
- **Badges:** two labels, "Observer at" and "Approved by", followed by four logos. Their alt texts are "CWR logo", "Digital transport logo" (probably DTLF), "IGP logo" (IG P&I) and "Digital Trust Verified logo" (probably the ICC DSI/DGC MLETR statement). Which logo sits under which label is *inferred* from the HTML order: probably CWR and DTLF under "Observer at", IGP and Digital Trust under "Approved by".

### 2.3 Header CTAs (live `allMenuCtas`)

- Default header: "Help Center" (cargox.help), "Log in" (https://cargox.digital/login), **"Register"** (primary, https://cargox.digital/create-an-account).
- HMM page variant: "HMM eBL Guide" (help category) and "Login to HMM eBL" (hmm21.com).
- UAE MPCI page variant: "Apply for UAE MPCI ID" (naic.icp.gov.ae portal), Log in, Register.
- Site-wide promo banner (active Sep 2026): **"Want to test the Evergreen eBL transfer? Limited spots are available." → Contact us today**.

### 2.4 Home page "Explore our solutions" cards [home][live:index]

UAE MPCI Service · Egypt ACI · Evergreen eBL (misspelled "Evergeen eBL" on page) · HMM eBL · BIMCO eBL. The home page also has three industry cards, whose descriptions exist only in the payload:
- **Government**: "Governments can use the CargoX Platform as a trusted, secure and confidential global digital channel for receiving documents and filings. The platform can be connected through an API or extended into a single window for national trade facilitation."
- **Transport & Logistics**: "Exporters, shipping and logistics companies can remove paper processing bottlenecks… transferring electronic bills of lading and other documents quickly, securely and cost-effectively."
- **Trade finance**: "Trade finance service providers can use trusted blockchain technology to receive applications, process documents, and trigger payments in international trade."

### 2.5 Page freshness (DatoCMS `article:modified_time`, live)

| Updated in 2026 | Updated in 2025 or earlier |
|---|---|
| Home (2026-09-08) | UAE MPCI (2026-06-17) |
| eBL software (2026-09-09) | Digital Trade Corridor (2026-05-15) |
| ACI (2026-09-08) | BIMCO (2026-01-20) |
| ACI Egypt (2026-09-08) | House BL (2025-09-09) |
| Trade finance (2026-09-08) | FIATA (2025-08-01) |
| Evergreen (2026-09-08) | API (2025-07-15) |
| HMM (2026-09-03) | Governments / Transfer / Create / Manage / T&L / Other industries (all 2025-05-14) |
| | Videos (2025-01-23) |
| | Technology (2024-12-13) |
| | Documents & certificates (2024-01-22 page record; the PDFs inside are 2026) |

---

## 3. Headline statistics & claims (with contradictions)

| Metric | Value on cargox.io (Sep 2026) | Where | Conflicting / historical figures |
|---|---|---|---|
| Companies | "more than 180.000", "180k+", "180k+ companies registered & validated on platform", "180k+ global companies connected" | [home][ebl][hbl][fiata][bimco][evergreen][hmm][tf][aci][mpci][gov] | HMM page `<meta description>`: "Join over **125,000** companies" [hmm] (stale). DCSA PR 4 Jun 2026: "more than **160,000** companies in 190 countries… **12 million** documents" [n:cargox-platform-adopts-new-dcsa-standard…]. Abu Dhabi/Shanghai PR 3 Dec 2025: 150,000 companies / 10 million documents. UAE PR Apr 2024: 120,000. Uganda PR Aug 2023: 115,000 / 5.3M. Egypt PR Mar 2022: 75,000 customers / 1.1M docs; Jun 2022: 100,000 / 1.5M. |
| Users | "230k+ users registered on platform" | [ebl] | — |
| Documents | "More than 14 million trade documents processed", "14M+" | [home][ebl][aci][egypt][gov] | 12M (Jun 2026 PR); see above |
| Countries | "190+ countries" | [home][hbl][aci] | — |
| Government entities | "26+ government entities connected" | [gov] | Egypt alone: "integrating 26 government bodies associated with cargo clearance" [n:blockchain-blockbuster…]. The "26+" figure is probably the Egyptian number (*inferred*). |
| Ports | "30 air and sea ports included" | [gov] | Egypt: "30 sites including airports, seaports, dry ports, border posts, free zones, and bonded warehouses" [n:blockchain-blockbuster…]. Again Egypt-derived (*inferred*). |
| Document types | "over 65 document types", "65+" | [home][tech][tf][tl] | "close to a hundred different types" [doctypes-blog]; "select from 60+ document types" [n:ehbl-demo][n:negotiable-embl-demo]; price list enumerates **63 distinct codes** [pricelist] |
| First blockchain eBL | "CARGOX WAS THE FIRST IN THE WORLD TO TRANSFER AN ELECTRONIC BILL OF LADING ON BLOCKCHAIN. China/Europe – 23 August 2018" | [home] | — |
| Interop firsts | 2022: "first electronic bill of lading between two platforms as part of a DCSA proof-of-concept test". A FIATA electronic waybill transmitted "between the Arab Bank, CargoX and edoxOnline" | [transfer][ebl] | May 2025: "first live, standards-based interoperable eBL transaction" using DCSA standards; June 2026: adopted "DCSA Standard Annex for eBL Platform Interoperability v.2" approved by IG P&I [n:cargox-platform-adopts-new-dcsa-standard…] |
| Transfer speed | "Transfer time < 1 minute", "in seconds", "Time in transit: Instant" vs paper "5-10 days" | [evergreen][hmm][ebl] | — |
| Security | "100% secure", "100% hacker-resilient*" (the asterisk is never explained), "Military-grade encryption", "unhackable blockchain" | [hmm][tf][tl][other][transfer][create] | — |
| Egypt impact | Compliance cost "from over US$ 600 to about US$ 165" [gov][workflows] **vs** "$600+ to $175 max" [aci][egypt]. Release time "29 to 6 days" [gov][workflows], "29 days to under 6 days (for importers)" [aci][egypt]. Tax revenue **+13% immediately** [gov][aci][egypt] | — | 2022 PRs said 29 → **9** days; Uganda PR 2023 says "under 9 days… under 165 USD". The $165 → $175 change matches the ACI fee rising from 150 to 160 𝕌 (150 + 15 = 165 in Oct 2021 [h:422528]; 160 + 15 = 175 now [h:511133]). |
| eBL adoption (third-party) | FIT Alliance survey: 28% already use eBL alongside paper; 5% fully eBL; 58% of paper-only users plan to use eBL; 22% within 6-24 months. "All bills of lading will be electronic by 2030" (DCSA commitment) | [ebl] | — |
| Approvals | "IGP&I approved"; "Authorised by governmental agencies as the blockchain document transfer gateway"; ISO/IEC 27001:2022; ICC DSI/DGC Statement of Assurance for MLETR compliance; "Security assessment certificate 2025" | [ebl][docs-certs] | — |

---

## 4. The core platform — Blockchain Document Transfer (BDT)

### 4.1 Positioning statements
- "CargoX Platform for Blockchain Document Transfer (BDT) – the world's largest and fastest-growing solution for the creation and exchange of electronic trade documents" [home].
- "Send documents in a snap – as simple as email, as safe as a bank transfer" [transfer].
- "A digital document repository with a single point of entry, allowing you to track the origin and possession of each document with certainty" [transfer].
- "Companies and authorities appreciate the user-friendliness… and the minimum initial costs" [transfer].
- Access channels: **web app** (browser, "in multiple languages" [gov]) and **REST API** ("All available functions can be integrated into corporate or government information systems (ERP)") [home][api-page][tl][other]. The UI locale enum has 12 values: `ar_EG, en_GB, es_ES, hr_HR, hu_HU, nl_NL, sl_SI, sr_RS, zh_Hans, pt_PT, fr_FR, ko_KR` [openapi `LocaleEnum`]. Arabic (Egypt) is supported.

### 4.2 Object model as described on the site (+ inferred mapping)
| Concept | Site description | Source |
|---|---|---|
| **Document** | Structured (JSON, XML, "pure data") or unstructured (PDF, DOC, XLS…). Created in-platform, uploaded, or generated via API | [create][home][tl] |
| **Envelope** | Container for transfer. "Add custom attachments to an envelope (invoices, receipts, warranties, certificates or similar)". "Any transfer envelope can contain any attachment… You can also add or remove them" | [transfer][live:trade-finance] |
| **Seal** | Supervisors or managers "lock and seal documents"; "supervisors are empowered to validate all seals on documents and envelopes to be transmitted"; "seal a draft" (API example) | [create][live:trade-finance][api-page] |
| **Transfer** | Blockchain transaction moving possession to a recipient from "your business contact list" | [transfer] |
| **Contacts / connection** | You transfer to connected business contacts; API examples "fetch contacts, invite companies" | [transfer][api-page] |
| **Company registry / KYB** | "Registry of companies… Company profiles are verified by international banks and Dun & Bradstreet"; two-step verification: "bank transfer, and then through Dun & Bradstreet with a DUNB" (sic, D-U-N-S) "…makes it possible for them to send and receive government-related documents, such as the ACI/ACEM" | [workflows][tech][aci][egypt] |
| **Blockchain key** | "All critical actions need to be signed by the user's private key" (PKI) | [api-page][tech] |
| **Audit trail** | "Each individual document has its own audit trail"; audit log downloadable as PDF (demo videos) | [transfer][n:negotiable-embl-demo] |
| **Archive** | "digitally archived for the duration specified in the compliance regulations, usually up to 10 years" (price list retention = 10 years for all types) | [create][pricelist] |
| **Tags / folders / search** | "Information tags and folders", "Full-text search and tagging… bill of lading metadata" | [create][other] |
| **Messaging** | "In-platform messaging… request reviews and lock document content" | [create] |
| **Filing** | Government workflows where an agency "process[es] incoming filings and request[s] additional information"; companies "file and monitor the progress and outcomes, and supplement additional documents" | [workflows] |

### 4.3 Technology claims ([tech], [api-page])
- **On-chain vs off-chain split.**
  - On-chain: "registering an original document with blockchain and tracking the document's ownership… we do not want anyone besides the current owner of the document to have rights to change it (not even CargoX)".
  - Off-chain: "all user data for mandatory customer identification and verification… KYC… This is also where the pairing of customers and their public keys is securely stored."
- **Blockchain.** "public, neutral Ethereum blockchain network for tokenizing digital assets". The smart contracts are "a suite of smart contracts deployed on the public Ethereum and **Polygon** networks".
- **Tokenisation.** "Electronic trade documents are tokenized using the non-fungible **CargoX ERC721 token**… used to transfer possession and control… Signing, transfer and control are performed with the help of private blockchain keys."
- **Storage.** "All original documents are encrypted and stored on a decentralised **IPFS**… Encrypted documents are only available to the parties involved." Authenticity check: "deriving a hash from its contents and comparing it to the storage system address". The API spec also has `StorageTypeEnum: ipfs | disk` [openapi], so some storage is not on IPFS.
- **Privacy.** "GDPR compliant. No identifiable business information is stored on the blockchain. Corporate digital identity data is stored off-chain in a proprietary CargoX database." "Recorded information is anonymized and can only be deciphered by the parties involved."
- **API coverage.** The [api-page] table of contents lists:
  - Introduction and integration scenarios: uploading documents, third-party API access, authentication and login, envelope creation, "the affiliate model";
  - Authorisation (access token);
  - API availability and versioning, endpoints, Postman collection;
  - Adding files from external sources (direct upload or hosted-file reference);
  - Seamless user login;
  - Webhooks (events and actions);
  - Automatic 3rd-party client app creation (hash creation, OAuth credentials status);
  - Examples: fetch contacts, invite companies, list envelopes, sign messages in C#, Go, JavaScript and PHP, seal a draft, transfer an envelope, upload documents.
  - Developer docs are at https://developer.cargox.digital/. See the devdocs/API notes for detail.
- **Trust framing.** "Maintaining trust without a central authority… was next to impossible – until the emergence of blockchain."

### 4.4 Consolidated feature inventory (all product pages)

| # | Feature (site name) | What the site says | Sources |
|---|---|---|---|
| 1 | Document creation tools | "simple standardised forms to create structured or unstructured bills of lading, letters of credit, certificates… FIATA eFBL, BIMCO eBL, DCSA-compliant electronic bills of lading are supported" | [create] |
| 2 | Upload existing documents | PDF, DOC, JSON, XML and attachments; "attach them to envelopes and transfer possession" | [create] |
| 3 | Structured docs via API | "generate documents using data from your systems via the REST API" | [create] |
| 4 | Team collaboration | "controlled collaboration processes with clearly defined rules and authority. Business partners can be invited to collaborate and approve documents, and managers can lock and seal documents" | [create] |
| 5 | Managed team collaboration | "teams can be hierarchical or lateral, and supervisors are empowered to validate all seals" | [live:trade-finance][live:transport-and-logistics][other] |
| 6 | Co-authoring / change tracking | "Collaborate on trade document creation with change tracking"; "request approvals for the completion of documents" | [create][other] |
| 7 | In-platform messaging | "communicate with collaborators on specific documents and to request reviews and lock document content" | [create][other] |
| 8 | Digital archive | archived "usually up to 10 years" | [create] |
| 9 | Tags and folders | label documents and information fields; folders | [create][other] |
| 10 | Search and audit | "Search all your documents, contacts and information"; full-text search over BL metadata | [create][other] |
| 11 | Instant transactions | delivered in seconds | [transfer] |
| 12 | All BL types | "master, house, switch, FIATA, BIMCO, standardised, negotiable or non-negotiable bills of lading, telex releases, waybills… sea, air, road, rail" | [transfer] |
| 13 | Military-grade encryption | confidentiality | [transfer] |
| 14 | **Return or rescind documents** | "Documents can be returned to the sender (refused) or destroyed when in possession. The action is recorded on the blockchain." | [transfer] |
| 15 | Returning documents to the sender | "Documents may be returned to the sender (rejected)." | [live:transport-and-logistics] |
| 16 | **Destroy (rescind) the document** | "Issuers may destroy documents, but only if those documents are in their possession. The destruction of documents is recorded on the blockchain." | [live:transport-and-logistics] |
| 17 | **Switch bill of lading support** | "Switch bills of lading can be transmitted an unlimited number of times. **History can be deleted to prevent parties from seeing previous owners.**" | [live:transport-and-logistics] |
| 18 | Custom attachments | any attachment per envelope; add or remove | [transfer][live:trade-finance] |
| 19 | Paperless workflow | "completely paperless and touchless… remote workflow processing and supervised team collaboration" | [transfer] |
| 20 | Audit trail per document | "only for the participants involved" | [transfer] |
| 21 | Comprehensive document creation & repository | "Manage documents, check progress and edit details… before they are sent" | [other][live:trade-finance] |
| 22 | All filings in one place | agencies "track workloads and eliminate bottlenecks" | [workflows] |
| 23 | Registry of companies | bank + D&B-verified profiles | [workflows] |
| 24 | Authenticity proof | of document **and** sender/recipient "at any time" | [workflows] |
| 25 | Custom workflows | "Government agencies… can create workflows based on the legal requirements of a particular country" | [workflows] |
| 26 | Customs pre-processing | "By receiving advance cargo pre-arrival information… pre-clear shipments in advance" | [workflows] |
| 27 | Escrow service | "automated, efficient, and trustworthy escrow service between business partners" (bundle has `ESCROW_INITIATED/RESOLVED/CANCELLED` transaction types and `escrow_status` on eBLs [bundle]) | [tf] |
| 28 | eLC issuance | "fully compliant with… UCP 600 and eUCP"; LCs created on-platform or "parameters shared onto the CargoX Platform" | [tf] |
| 29 | eBL as collateral | "Electronic bills of lading can be taken as collateral and released instantly" | [tf] |
| 30 | AI data extraction (MPCI) | "After uploading your eBL data, our advanced AI system immediately analyses the document and auto-populates all required fields" | [mpci] |
| 31 | Automated validation (MPCI) | "Advanced automated validation mechanisms that verify data completeness and accuracy before submission" | [mpci] |
| 32 | Delegations | exporter invites a verified company (forwarder, agent, specialist) to file on its behalf | [egypt] |
| 33 | Invoice converter (RPA, 3rd-party) | PDF invoice → NAFEZA Excel | [egypt] |
| 34 | Web + API | everywhere | all |
| 35 | Custom HBL templates | "design and issue HBLs according to their brand and regulatory requirements" | [hbl] |
| 36 | Workflow automation (HBL) | "automating key steps such as data input, transfer of ownership, and document tracking" | [hbl] |
| 37 | Automated data extraction & compliance checks (FIATA/BIMCO) | "automates data extraction, validation, and compliance checks for the eFBL" | [fiata][bimco] |
| 38 | Copy printing/download | "Copy of bill of lading can be printed or downloaded" | [evergreen][hmm] |
| 39 | Bidirectional customs corridors | when both countries use CargoX | [aci] |
| 40 | Filing fee allocation | to exporter or importer | [aci] |
| 41 | Newsletter / HubSpot forms | lead capture | all |

Other capabilities are referenced but outside the site pages (help/app): Document pre-check (15 𝕌), document validation with TradeSun (Mar 2026 PR), pay-to-collect envelopes, forward documents for free, statistics and spending report [h:398321][h:398409][live:index news].

---

## 5. Feature pages (the three "platform functionalities")

### 5.1 Create documents — `/create-documents` [create]
- **Headline:** "Improve efficiency with electronic trade document creation". "Effortlessly create or upload, modify, oversee, store, and transmit… Create **structured electronic bills of lading** (JSON, XML), or **upload PDF** documents, then securely register them on the blockchain. Transfer possession to your intended recipient."
- **Three bullets:** Support for all existing document formats (PDF, DOC…) · Creation of structured documents with data input (JSON, XML…) · Management and organisation of documents in the repository.
- **Sections:**
  - (1) Create or upload structured or unstructured documents (upload, create in-platform, or via REST API);
  - (2) Collaborate on trade document creation with change tracking (team members, business associates, oversight and approval "when transmitting title documents");
  - (3) Search, audit, and archive documents anytime (labelling, locating, arranging, auditing, inspecting).
- **Toolkit:** Document creation tools · Upload existing documents · Team collaboration · In-platform messaging · Digital archive · Information tags and folders · Search and audit (details in §4.4).
- **"ELECTRONIC BL CENTRAL":** "you can already create a FIATA electronic bill of lading, or a BIMCO electronic bill of lading… We are constantly expanding the eBL options."
- **CTAs:** Register (cargox.digital/create-an-account), Contact us, "Create any eBL" → eBL software page.
- **Targets:** document issuers (carriers, NVOCCs, shippers, banks). No roles are named explicitly.

### 5.2 Transfer documents — `/transfer-documents` [transfer]
- **Headline:** "No delays, no hassles. Transfer your documents with peace of mind." eBLs "that used to take weeks to arrive can now be delivered in just a few seconds".
- **Bullets:** All types of bills of lading supported · Audit trail of events only for the participants involved · Web access or API integration.
- **3-step workflow:**
  1. **Choose your documents**: existing or newly generated, structured or unstructured.
  2. **Send through a fast & secure channel**: "Select your recipients from your business contact list and transfer… in seconds."
  3. **Track & audit anytime**: "Each individual document has its own audit trail, so you always know when it was delivered."
- **Feature grid:** Instant transactions · All types of BL supported · Military grade encryption · **Return or rescind documents** · Custom attachments · Paperless workflow.
- **Standards block:** DCSA/FIATA interoperability trials (2022 platform-to-platform eBL; FIATA e-waybill Arab Bank ↔ CargoX ↔ edoxOnline). The API has `SendToPlatformEnum: CARX | EDOX` [openapi], i.e. a live interop path to edoxOnline (*inferred*).
- **CTAs:** Register, Contact us, press releases ("Press release eBL", "Press release eFBL").

### 5.3 Manage workflows — `/manage-workflows` [workflows]
- **Headline:** "Simplify your complex document workflows". "can be integrated into complex multi-agency governmental filing workflows… Experience fully customizable and optimized workflows."
- **Bullets:** Flexible workflows and integration options · Integration with authorities and registers · Optimised processing for businesses and authorities.
- **Sections:**
  - (1) *Engage complex filing processes*: "multi-agency filing processes can be easily set up for government customers… integrated into ERP systems or extended into single-window systems".
  - (2) *Strengthen and monitor filing processing activity*: "Government agencies can process incoming filings and request additional information. Companies can file and monitor the progress and outcomes, and supplement additional documents".
  - (3) *Substantially improve time & cost efficiency*: no couriering "bundles of paper documents… to obtain export, import or other permits".
- **Feature grid:** All filings in one place · Registry of companies · Authenticity · Custom workflows · Web access or API integration · Customs pre-processing.
- **Highlight:** Egypt NAFEZA ($600 → ~$165; 29 → 6 days, "and still falling").
- **CTAs:** Register, Contact us, Read more (Egypt case study).

---

## 6. Electronic bill of lading products

### 6.1 eBL software (umbrella) — `/electronic-bill-of-lading-software` [ebl]
- **Title/desc:** "Electronic Bill of Lading Software (eBL)… Support for DCSA, FIATA, and other standards. Book a free demo." (The title misspells it "Sofware".)
- **Pitch:** "seamless creation, transfer, processing, and management of digital bills of lading. Choose to send them as convenient PDFs or structured electronic data. Integrate into your ERP system through the API."
- **Paper vs electronic table:**

  | Aspect | Paper BL | eBL |
  |---|---|---|
  | Change of ownership | by sending original BL | instant transfer |
  | Time in transit | 5-10 days | instant |
  | Can be stolen | yes | no |
  | Can be lost | yes | no |
  | Archiving | expensive paper storage | included (digital storage) |
  | Cargo information & automation (location, temperature…) | no | yes |

  The last row is a claim with no feature behind it anywhere on the site.
- **Pain points listed:** Delay · Conflict (multiple parties demanding the same cargo) · Tampering and misuse · Exposure to fraud · High administrative costs · Misdelivery · Security · Speed of the transfer · Transparency.
- **"Clear advantage in the market":** supports **ALL TYPES** of BL · 14M+ documents · 180k+ companies registered & validated · 230k+ users · IGP&I approved · "Authorised by governmental agencies as the blockchain document transfer gateway".
- **eUCP note:** "Under the eUCP rules… electronic bills of lading are incorporated into the documentary payment process and the electronic presentation of documents."
- **Legal stance ("It is legal to use it everywhere"):** freedom of contract. Parties "may agree to accept the electronic bill of lading as a valid document… Even if the laws in the countries do not yet specifically establish electronic BL". Until laws exist, "rules or general terms and conditions" govern validity.
- **"Use the power of blockchain":** "neutral, public blockchain… unchangeable record of transfers with an audit trail… irreversible timestamps… no external party can access the document content or transfer detail."
- **Major benefits:** possession and control transfer · rapid transfer prevents damage and demurrage · lower costs of sending, processing and archiving · cannot be lost, stolen or tampered · immutable transfer records · rapid auditing · "Validation of the owner prevents misdeliveries".
- **Supported BL types:** Carrier/Master BL · SeaWay Bill · House BL · FIATA eFBL · BIMCO eBL · all modalities (container, dry bulk, liquid bulk) · negotiable and non-negotiable.
- **FIATA sub-block:** FIATA members "can register on the CargoX Platform to issue and transfer FIATA eFBLs. The eFBLs can be transferred through the CargoX Platform, or sent independently". Two steps:
  1. Onboard to the FIATA eFBL system (fiata.org/digital-bill-of-lading/).
  2. Register your company on CargoX.
- **BIMCO sub-block (stale):** "CargoX **will support**… as soon as the standard becomes publicly available." This contradicts [bimco] and [create], which say it is supported now.
- **Standardisation work:** participated in DCSA eBL platform interoperability testing and FIATA eFBL transfer testing. "We contribute to the efforts of UNCITRAL, FIT Alliance, DCSA, ICC, FIATA, BIMCO, ITFA, G7, UN/CEFACT."
- **Testimonials:** Leif Arne Strommen (G2 Ocean), Ruedi Reisdorf (Fracht AG), Gregor Veselko (Actual Group). See §15.
- **CTAs:** "Contact sales" (×3), Onboard (FIATA), Register (help link), Read more (FIATA, BIMCO), newsletter.

### 6.2 Master eBL — carrier programmes

Both pages share one template: hero → free-until-2026 promo → 5-step flow → benefits → comparison → legal → testimonials.

| Item | **HMM** `/hmm-electronic-bill-of-lading-cargox-platform` [hmm] | **Evergreen** `/evergreen-electronic-bill-of-lading` [evergreen] |
|---|---|---|
| Positioning | "Your HMM carrier now provides and encourages the use of the electronic bill of lading (eBL) service, available through the CargoX Platform" | "Evergreen, one of the world's leading container carriers, now enables its customers to manage electronic bills of lading through the CargoX Platform" |
| Promo | **Free eBL transfer until the end of 2026** · Transfer time **< 1 minute** · "100% secure" | Same |
| Primary CTA | "Login to HMM eBL" → https://www.hmm21.com/e-service/auth/login.do | "Login to Evergreen ShipmentLink" → https://www.shipmentlink.com/tam1/jsp/TAM1_Login.jsp |
| Status caveat | — | "*IMPORTANT: The official 5 steps onboarding process will be available in the coming days. Join the testing phase here (contact-us)." Site promo banner: "Want to test the Evergreen eBL transfer? Limited spots are available." So Evergreen is still in **pilot/testing** as of Sep 2026 |
| Step 1 Login | Login to the HMM portal | Login to the Evergreen ShipmentLink |
| Step 2 Issue eBL | "Request an eBL to be issued electronically" | same |
| Step 3 Receive eBL | "Receive issued document in the CargoX Platform" | same |
| Step 4 Transfer | "Transfer the eBL to consignee" | same |
| Step 5 Surrender | "The consignee surrenders the eBL to take delivery of the cargo" | same |
| Note | "Copy of bill of lading can be printed or downloaded" | same |
| Detailed instructions | help collection 927883 "Electronic bill of lading (eBL)" | same |
| Video | Wistia `5eouwdhkj8` "HMM electronic bill of lading and CargoX presentation" (2:21) [live:hmm…] | none |
| Ledger claim | "Each eBL issued by HMM is recorded on the public ledger when transferred to the CargoX Platform" | same, for Evergreen |
| Benefits | Cost savings · Enhanced security and tracking · Environmental · Global accessibility · Social · Governance · User-friendly (24/7, any device, attach additional docs) · Improved efficiency · Risk mitigation and dispute resolution | same |
| Legal | Freedom-of-contract text plus: "if the governing law of the bill of lading is that of a country that has enacted legislation based on the MLETR (e.g., Singapore, the UK, or France), the validity… is additionally subject to mandatory national regulations" | same |
| Testimonial | Kurt (Wonjun) Jang, SVP HMM Container Operation Office; Ruedi Reisdorf | Ruedi Reisdorf |
| Page title | "Log in for HMM electronic bill of lading" (SEO: "Register for HMM…") | "Log in for Evergreen electronic bill of lading" (SEO: "Register for Evergreen…") |

**Integration model (inferred from the steps, the help and the API).**
- The carrier's own booking/documentation portal is the issuer front-end. The shipper links its carrier-portal account to its CargoX account. The carrier (as ISSUER) issues the eBL, which arrives in the shipper's CargoX inbox. Every later action happens on CargoX.
- Help confirms that "Users from companies who have connected their accounts on a carrier portal and the CargoX Platform" see eBL pricing and gated eBL help articles [h:398372][h:821253].
- The API's `is_externally_created_ebl`, `ISSUE_EXTERNAL_PLATFORM`, `dcsa_issu_received` and `dcsa_surr_received` events point to DCSA-standard issuance and surrender messaging between carrier systems and CargoX [bundle][openapi].

**Onboarding by role** (help, Evergreen; supplements the site) [h:821253][h:821252][h:821254]:
- **Shipper:** request connection / register; add the consignee as a contact (invite; the consignee accepts).
- **Consignee:** receive the invite; register if not yet on CargoX; accept.
- **Freight forwarder:** invite its destination office/agent; the destination office invites the consignee.

### 6.3 House BL — `/electronic-house-bill-of-lading` [hbl]
- **Target:** NVOCCs and freight forwarders. "HBL is… issued by a freight forwarder or NVOCC to the shipper as a receipt of goods and a contract of carriage. It serves as a document of title."
- **Why digital:** eliminate fraud, delays and loss. "enabling them to issue HBLs directly to shippers or consignees, receive real-time document status updates, and seamlessly communicate with existing logistics and ERP systems through API integrations."
- **Benefit tiles:** Streamlining operations · Enhanced security (immutable, access limited to authorised parties, audit trail) · Cost savings (courier, printing, admin; less demurrage and detention) · Transparency · Reliability · Sustainability.
- **Product offering:**
  1. **Custom HBL templates** (brand and regulatory requirements).
  2. **Workflow automation** (data input, transfer of ownership, tracking).
  3. **Seamless API integration**.
- **"Three regimes" legal model** (useful for Kuwait legal design):
  1. General terms of carriage, "governed by law specified in BL's governing law clause".
  2. "Electronic features of the BL with the CargoX Platform being subject to **English law and the Electronic Trade Documents Act (ETDA 2023)**".
  3. Customs clearance, "governed by local regulations, which typically use copies of the BL".
- **Demo video workflow** [n:ehbl-demo]:
  - The **NVOCC** signs in → uploads shipping instructions and the draft house B/L from the shipper → transfers possession to an existing or new shipper → reviews, digitally seals and transfers through blockchain → verifies delivery → reviews and downloads the audit log (who created and approved).
  - The **shipper** receives possession → transfers title to the consignee → adds documents from its own system ("select from 60+ document types"), uploads an invoice, adds an electronic certificate of origin from the Chamber of Commerce, writes a message, seals and transfers the envelope → **surrenders the eHBL to the NVOCC** → requests cargo release.
- **CTAs:** "Get started" → contact-us; Contact us; newsletter.

### 6.4 FIATA eFBL — `/fiata-bill-of-lading` [fiata]
- **What:** "FIATA Multimodal Negotiable Bill of Lading in electronic format (eFBL)… Fully compliant with FIATA's standards… enables FIATA members to issue, manage, and transfer the eFBL electronically."
- **Benefits:**
  - Efficient workflow: "Authorized FIATA members can generate eFBLs on CargoX, embedding all necessary shipment details and terms. CargoX also automates data extraction, validation, and compliance checks".
  - Multimodal logistics: sea, air, road and rail under one document.
  - Document of title: forwarders act as "principal carriers or agents"; negotiable.
  - Cost savings · Sustainability (ESG) · Transparency and reliability.
- **Why CargoX:** Blockchain security · Centralized digital management (FIATA eFBL in the same environment as other eBLs) · Seamless integration (APIs).
- **Compliance:** aligns with UNCITRAL MLETR and UK ETDA 2023. Complies with the "United Nations Convention on International Multimodal Transport of Goods (where applicable)". "Recognized by banks, making it acceptable for documentary credit transactions". "Widely recognized and trusted by customs authorities, financial institutions, and carriers."
- **Prerequisites (demo):** registration on both FIATA and CargoX. "Creating your company account on the CargoX Platform is free of charge and takes just a few minutes." "After the interoperability between the two platforms is achieved, you can start creating paperless Fiata BLs" [n:efiata-bl-demo-video].
- **Price:** FIATABL 15 𝕌 first transfer, then free; 50 hops [pricelist].

### 6.5 BIMCO eBL — `/bimco-bill-of-lading` [bimco]
- **What:** BIMCO standard-form bills of lading (CONGENBILL named; CONLINEBILL mentioned on [ebl]). "By offering digitalization for the entire suite of charter-party and shipping documents, CargoX positions itself as a market leader."
- **Advantages:** Efficiency (automated data extraction and verification) · Risk management ("Digital LOIs and Mate's Receipts reduce risks of fraud") · Cost savings · Transparency · Reliability · Sustainability.
- **"How CargoX manages multiple document types":** "All documents, including **Mate's Receipts, LOIs, and Charter Party Agreements**, are secured on the CargoX blockchain". Centralized digital management · Seamless integration.
- **Compliance:** MLETR, ETDA 2023; "standard BIMCO templates like CONGENBILL"; "clarity on the carrier's and shipper's liabilities".
- **Target:** dry and liquid bulk (tramp, charter-party trades) [ebl].
- **Gap:** Mate's Receipt and Charter Party do not appear in the price list, so how they are handled (as "Other" or "Contract"?) is unclear [pricelist].

### 6.6 Other BL variants referenced
- **Seaway bill / sea waybill (SWB):** transfer-of-ownership class, 3 𝕌, 2 hops [pricelist].
- **Telex release:** listed as supported [transfer] and as "full support" [doctypes-blog]. There is no TLX code in the price list, but the eBL state machine has "surrender for telex" [openapi][bundle], which suggests telex release is now handled as an eBL surrender action rather than a separate document type (*inferred*).
- **Switch BL:** "can be transmitted an unlimited number of times. History can be deleted to prevent parties from seeing previous owners" [live:transport-and-logistics]. This contradicts the "unlimited" claim, because the price list caps EBL at 50 hops [pricelist].
- **Negotiable master eBL demo** [n:negotiable-embl-demo]. The **shipper**:
  1. receives the master B/L from the carrier with documentation and "information about the release agent at the port of destination";
  2. **transfers eB/L possession to the bank**;
  3. adds documents (60+ types), an invoice and a CoO from the Chamber of Commerce, plus a message;
  4. seals and transfers the envelope, after reviewing the documents and "the cost of transfer";
  5. authenticates credentials to confirm; verifies delivery;
  6. "Track individual documents independently of envelopes"; reviews creator, approver and time; downloads the audit log as a PDF.

---

## 7. eBL lifecycle (site statements + platform enumerations)

### 7.1 What the marketing site says
| Stage | Site wording | Source |
|---|---|---|
| Create/issue | create structured eBL (JSON/XML) or upload PDF, "securely register them on the blockchain" | [create] |
| Issue by carrier | "Request an eBL to be issued electronically" → "Receive issued document in the CargoX Platform" | [hmm][evergreen] |
| Transfer | "Transfer possession to your intended recipient"; "transfer of possession of an eBL to a new owner is clearly documented, giving them the legal right to claim ownership" | [create][tl] |
| Collateral/finance | eBL "taken as collateral and released instantly" | [tf] |
| Return/refuse | "returned to the sender (refused)" / "(rejected)" | [transfer][live:transport-and-logistics] |
| Destroy/rescind | "destroyed when in possession… recorded on the blockchain"; "Issuers may destroy documents, but only if those documents are in their possession" | [transfer][live:transport-and-logistics] |
| Amend | only negatively ("Tampering and misuse: Amending a bill of lading after the document has been signed"). Amendment is not described as a feature on the product pages | [ebl] |
| Switch | Switch BLs supported; history can be deleted | [live:transport-and-logistics] |
| Surrender | "The consignee surrenders the eBL to take delivery of the cargo"; eHBL surrendered to the NVOCC, then "Request cargo release" | [hmm][evergreen][n:ehbl-demo] |
| Finalise | "When the document is finalized (released, accomplished, or destroyed, etc.), the workflow stops and the document cannot be transferred anymore" | [doctypes-blog][pricelist] |
| Print/copy | "Copy of bill of lading can be printed or downloaded" | [hmm][evergreen] |
| To paper | Not on the site pages. Help: "Request switch to paper" costs extra on top of the eBL fee [h:398372]; price list: "Environmental fee for issuing physical documents on paper 100 𝕌/document" [pricelist] | help |

### 7.2 What the platform actually implements (API/UI enums)

**eBL states** (`EblStateEnum`, [openapi]):
```
DRAFT, ISSUED, ISSUED_TO_EXTERNAL_PLATFORM, ISSUED_ON_PAPER,
SURRENDER_FOR_DELIVERY_REQUESTED, SURRENDER_FOR_DELIVERY_ACCEPTED,
SURRENDER_FOR_TELEX_REQUESTED, SURRENDER_FOR_TELEX_ACCEPTED,
SWITCH_TO_PAPER_REQUESTED, SWITCHED_TO_PAPER,
AMENDMENT_REQUESTED, AMENDMENT_ACCEPTED,
SURRENDER_FOR_AMENDMENT_REQUESTED, SURRENDER_FOR_AMENDMENT_ACCEPTED,
VOIDED
```

**User-facing eBL actions** (UI labels, [bundle] `getEblActionText`, around line 6890):
- Issue eBL · Issue and transfer eBL
- Request / Accept / Reject surrender for delivery
- Request / Accept / Reject surrender for telex
- Request / Accept / Reject amendment · Request / Accept / Reject surrender for amendment · Amend and transfer
- Endorse · Sign endorsement
- Request switch to paper · "Accept and switch to paper" · Reject switch to paper
- Transfer possession · Transfer title · Transfer possession and title
- Issue on paper · Sign · Void · Draft · Send as a copy

**Blockchain transaction types** (`DocumentTokenTransactionType`, [bundle] around line 36438). These add the following to the actions above:
- generic document ops: ISSUE, TRANSFER, ACCOMPLISH, RESCIND;
- ISSUE_EXTERNAL_PLATFORM, SURRENDER_EXTERNAL_PLATFORM, TRANSFER_EXTERNAL_PLATFORM (cross-platform interop);
- ESCROW_INITIATED / ESCROW_RESOLVED / ESCROW_CANCELLED.

**Endorsement types:** `TO` (straight), `TO_ORDER`, `TO_BEARER` [openapi `EndorsementTypeEnum`].

**Generic document audit actions:** `upload, create_on_blockchain, transfer, reject, accomplish, destroy` [openapi `AuditLogDtoActionEnum`].

**Who may do what** (UI permission logic, [bundle] lines about 6730-6830):
- **Possession ≠ title.** Each eBL has separate `possession` and `title` holders.
- **Surrender for delivery:**
  - TO_BEARER: allowed to whoever holds both possession and title;
  - otherwise: only the consignee (or on-behalf-of-consignee) holding possession and title who is not the consignor.
- **Endorse:** whoever holds possession and title, when `can_be_endorsed`.
- **Sign endorsement:** the possession holder of a TO_ORDER eBL with no named consignee (blank endorsement → names the next party; *inferred*).
- **Request surrender for amendment / request switch to paper:** only in state ISSUED, by the consignor or consignee holding possession.
- **Request surrender for telex:** the consignor holding possession (not for externally created eBLs).
- **Accept/reject** of pending requests: the party holding possession (the carrier/SURRENDEREE).
- **For `TO` (straight) eBLs:** "Endorse" and plain "Transfer possession" are removed from the available actions.
- **"Send as a copy":** always available except after switch to paper.

**API flow for an action** [dev-ebl]: `POST /api/integrators/ebl/v1/signing-data/` (operation, eblId, ethAddress[, recipientInbox]) → the client signs the returned hash with its private key (ethers `signMessage`) → `POST …/submit-signed-data/`. Example: after REQUEST_SURRENDER_FOR_DELIVERY the state becomes `SURRENDER_FOR_DELIVERY_REQUESTED` and "the SURRENDEREE party will get the possession". Relayed (meta-transaction) signing is used (`relayNonce`, `relayedFor`), so users do not need ETH.

**Pricing rule** [h:398372]: "The eBL transfer fee is a one-time charge per document… payable by either party in possession… If the eBL fee has not been paid by any party, it must be settled by the last party initiating a definitive action, such as requesting surrender for amendment, switching to paper, or requesting surrender for delivery." Volume discounts reset monthly.

---

## 8. Participant roles in a transaction

| Role | What the site says they do | Platform role mapping |
|---|---|---|
| **Carrier / shipping line (ocean)** | Issues the Master/Carrier BL; HMM and Evergreen issue eBLs via their portals into CargoX [hmm][evergreen]. MPCI: files the Master BL 24h or 6h before loading [mpci]. Receives the surrender | `ISSUER`, `SURRENDEREE` [openapi `EblPartyTypeEnum`] |
| **Shipping agent** | MPCI: files on behalf of a shipping line using both its own and the line's MPCI Party ID [mpci] | delegate |
| **Freight forwarder / NVOCC** | Issues House BL to shipper/consignee; custom HBL templates; receives the HBL surrender [hbl][n:ehbl-demo]. FIATA members issue eFBL [fiata]. Egypt sea ACI: must register and verify but only provides the BL to the exporter; can act as delegate [egypt]. UAE MPCI: files HBL; mandatory channel via certified providers such as CargoX [mpci][n:cargox-first-certified-uae-mpci-provider] | `ISSUER` (HBL), delegate |
| **Shipper / consignor / exporter** | Requests eBL issuance from the carrier; receives the eBL; transfers it to the consignee or bank; attaches invoices and CoO [hmm][n:negotiable-embl-demo]. Egypt: **the foreign exporter files ACI and pays fees** [egypt] | `CONSIGNOR`, `ON_BEHALF_OF_SHIPPER` |
| **Consignee / importer** | Receives the eBL and surrenders it "to take delivery of the cargo" [hmm]. Egypt: the importer registers the shipment on NAFEZA to obtain the ACID and gives it to the exporter; pays duties; receives "green line and immediate cargo release" [egypt][aci] | `CONSIGNEE`, `ON_BEHALF_OF_CONSIGNEE` |
| **Notify party** | Not mentioned on marketing pages | `NOTIFY` [openapi] |
| **Signatory** | Not mentioned | `SIGNATORY` [openapi] |
| **Release agent** | "Information about the release agent at the port of destination" arrives with the master B/L; the 2018 Smart B/L demo transferred "from the freight forwarder to the exporter, further to the importer and finally to the release agent at the port of destination" [n:negotiable-embl-demo][n:cargox-live-presentation-6th-international-logistics-congress-2018] | — |
| **Bank / trade finance provider** | Receives eBL possession (collateral); issues and receives eLCs (UCP 600/eUCP); "receive applications, process documents, and trigger payments"; escrow [tf][n:negotiable-embl-demo]. Also verifies company identity (bank-transfer step of KYB) [tech] | holder/endorsee |
| **Insurer** | Only document types: certificate of insurance, insurance policy, claims notification [pricelist]. IG P&I clubs approve the platform [ebl] | — |
| **Customs / government agency** | Receives ACI filings, approves or denies, requests info or amendments, works in parallel with other agencies [aci][workflows]. NAIC returns Load / Do Not Load / RFI [mpci] | predefined ACI envelope recipient [h:398321] |
| **Single-window operator** | MTS (Misr Technology Services) runs NAFEZA and "partnered contractually with CargoX" [transfer][aci] | integrator |
| **Chamber of Commerce** | Issues the electronic certificate of origin attached by the shipper [n:ehbl-demo] | — |
| **Delegate / representative** | Exporter "can use the delegations feature to invite another registered and verified company—such as a freight forwarder, agent, or specialist—to act as their representative for ACI filings" [egypt] | delegation (payee change statuses pending/accepted/rejected/canceled [openapi `DelegationPayeeChangeStatusEnum`]) |
| **Company admin / supervisor** | "supervisors are empowered to validate all seals"; managers "lock and seal documents"; a coworker "with proper permissions and an active blockchain key can approve your newly added blockchain key" [live:trade-finance][create][egypt] | company RBAC |
| **CargoX (operator)** | Neutral platform. States it cannot change on-chain ownership ("not even CargoX") [tech]; "does not prescribe or check the content or format of the documents" for NAFEZA [egypt]; "does not verify or validate" the ACID in the AWB [egypt] | — |

---

## 9. Document types — the complete list

### 9.1 Canonical list with codes, class, hops, retention and price [pricelist]
The price list's own column names are "Number of hops", "Retention period", "First transfer price" and "Consecutive transfer price". Consecutive transfers are **FREE** for every type.

**A. Documents with transfer of ownership on blockchain** (11). Tracked fully on chain. "Once sent, the document is not in your possession anymore and can only be viewed as a copy… When document is finalised… cannot be transferred anymore. Complete history of the transfer is available on the blockchain."

| Code | Document type | Suitable for | Hops | Retention | First transfer |
|---|---|---|---|---|---|
| EXC | Bill of exchange | General, Logistics / Other | No limit | 10 years | 60.00 𝕌 |
| EBL | Electronic Bill of Lading ("Smart B/L" badge) | Logistics / Maritime | 50 | 10 years | 15.00 𝕌 |
| FIATABL | FIATA Bill of Lading | Logistics / Maritime | 50 | 10 years | 15.00 𝕌 |
| GOO | Guarantee of origin | Energy | No limit | 10 years | 60.00 𝕌 |
| HAWB | House Air waybill | Logistics / Air | 2 | 10 years | 3.00 𝕌 |
| MAWB | Master Air waybill / eAWB | Logistics / Air | 2 | 10 years | 3.00 𝕌 |
| PN | Promissory note | Finance | 50 | 10 years | 15.00 𝕌 |
| CIM | Rail waybill / eCIM | Logistics / Rail | 2 | 10 years | 3.00 𝕌 |
| CMR | Road waybill / eCMR | Logistics / Road | 2 | 10 years | 3.00 𝕌 |
| SWB | Sea waybill | Logistics / Maritime | 2 | 10 years | 3.00 𝕌 |
| WR | Warehouse receipt | Logistics | 50 | 10 years | 15.00 𝕌 |

**B. Documents with a record of authenticity** (52). Proof of authenticity on chain, no ownership transfer, "May be sent to multiple parties. All parties can see when the document is finalised". All have no hop limit, 10-year retention and cost **3.00 𝕌** (then free):

| Code | Name | Suitable for |
|---|---|---|
| REM | Advance remittance notification | Finance |
| AWBC | Air WayBill Copy | Logistics / Air |
| MATS | Bill of materials | General |
| BKCF | Booking confirmation | Logistics / Other |
| BKRQ | Booking request | Logistics / Other |
| REC | Buyer reconciliation of request for payment | Finance |
| DMG | Cargo damage report | Logistics / Other |
| COA | Certificate of analysis | Logistics / Certificates |
| COF | Certificate of fumigation | Logistics / Certificates |
| COI | Certificate of inspection | Logistics / Certificates |
| CINS | Certificate of insurance | Logistics / Certificates, Insurance |
| COO | Certificate of origin | Logistics / Certificates |
| CLM | Claims Notification | Finance |
| OCFG | Configure to order | Order |
| CAN | Container arrival notice | Logistics / Other |
| CON | Contract | Legal |
| CVR | Cover letter | Other |
| CDD | Customs declaration details | Logistics / Certificates |
| DGD | Dangerous Goods Declaration | Other |
| DGR | Dangerous goods request | Logistics / Other |
| DPA | Data Processing Addendum | Legal |
| DCA | Debit credit advice | Finance |
| DN | Delivery note | Logistics / Other |
| DORD | Delivery order | Logistics / Other |
| EUR1 | EUR.1 movement certificate | Logistics / Certificates |
| EXPD | Export declaration | Logistics / Other |
| HAL | Halal certificate | Logistics / Certificates |
| COH | Health certificate | Logistics / Certificates |
| IMPD | Import declaration | Logistics / Other |
| INSU | Insurance policy | Insurance |
| INV | Invoice | Finance |
| INVMG | Invoice – Metered goods | Finance |
| LC | Letter of Credit | Finance |
| DEM | Letter of demand | Legal |
| IDM | Letter of Indemnity | Finance, Logistics / Other, Legal |
| LOI | Letter of Intent | Legal |
| MSDS | Material Safety Data Sheet | Logistics / Maritime |
| NDA | Non-disclosure agreement | Legal |
| NOTE | Note | Other |
| ORD | Order | Order |
| ORSP | Order response | Order |
| OTHR | Other | General, Logistics / Other |
| PL | Packing list | Logistics / Other |
| PSC | Phytosanitary certificate | Logistics / Certificates |
| PROI | Pro-forma invoice | Logistics / Other |
| PO | Purchase Order | Other |
| PYRQ | Request for payment | Finance |
| STL | Settlement | Finance |
| SHPI | Shipping instructions | Logistics / Other |
| SDUI | Statement on Dual-Use Item | General |
| SRPT | Survey report | Logistics / Other |
| VC | Verify copy | Logistics / Other |

**C. Documents without blockchain support** (off-chain, **FREE**/FREE). "No blockchain record is created… They cannot be finalised, recanted or destroyed." Same codes, so the user chooses on-chain or off-chain per document [doctypes-blog]:
REM, AWBC, BKCF, BKRQ, REC, OCFG, CAN, CVR, DGD, DGR, DPA, DCA, DN, EXPD, IMPD, INV, INVMG, LOI, MSDS, NOTE, ORD, ORSP, OTHR, PL, PROI, PO, PYRQ, STL, SHPI, VC (30 codes).

The price list PDF looks like a clipped web page: the last row on page 5 is cut off ("Logistics / Oth…"). Items after "Verify copy" alphabetically (e.g. *Veterinary certificate*, *Warranty*, both listed in [doctypes-blog]) may be missing. Count the list as at least 63.

### 9.2 Types named on the site/blog but not in the price list
- **Telex release** (listed as "full support" in [doctypes-blog]; "telex releases" in [transfer]). See §6.6.
- **Veterinary certificate**, **warranty**: [doctypes-blog]. Probably clipped from the PDF.
- **Mate's Receipt, Charter Party Agreement, LOI (letter of indemnity)**: [bimco]. LOI maps to IDM.
- **Letters of credit (eLC)**: [tf][create] (price list: LC = authenticity class only; **not** a title transfer).
- **Advance cargo information manifests**, **ACI/ACEM**: [tl][tech].
- **Certificates of origin, phytosanitary certificates, warehouse receipts, contracts**: [tl].
- **Egypt ACI document codes**: BLC (Bill of Lading Copy), AWBC, PL, INV (PDF), INV (structured NAFEZA Excel), COO. "Additional documents may be required" [egypt]. BLC is not in the price list (*gap*).
- **Healthcare, travel and entertainment documents** ("Services"), **proofs of origin** (energy) [other].

### 9.3 Formats
PDF, DOC [create]; JSON, XML [create][tl][aci]; XLS/XLSX (NAFEZA invoice, BLC) [egypt]; "digital records" / "data records" [aci]. DCSA-compliant structured eBL [create]; the create app embeds a DCSA eBL schema (seal source enums CAR/SHI/PHY/VET/CUS seen in `bundles/create/...pages___app...js.pretty` line 101962).

---

## 10. Industry pages

### 10.1 Transport & logistics — `/transport-and-logistics` [tl][live:transport-and-logistics]
- **Hero:** "Maximize your shipping and supply chain potential… confidential transmission of original electronic trade documents… on blockchain." Bullets: All major BL types supported · Save time & money, avoid delays and demurrage · Reduce risk of tampering.
- **Sections:**
  - "All bill of lading types": carrier/master BL, seaway bill, house BL, FIATA eFBL, BIMCO eBL; container, dry bulk and liquid bulk; negotiable or non-negotiable.
  - "All modalities available": air, road, rail, sea.
  - "Eliminate paper for good": unstructured or structured, "sealed with blockchain".
  - "Seal your documents with blockchain": sign, time-stamp, transfer ownership.
  - "More than 65+ document types".
- **Features, Strategic tab:** Secure · Neutral · Open (never private blockchains) · **Minimum investment** ("No software installation or expensive integration required. You can start using it in just a few minutes") · Fast · Cost-effective · Contactless.
- **Features, Functional tab (live only):** Managed team collaboration · Document co-authoring · In-platform messaging · Comprehensive document creation & repository · Full-text search and tagging · **Returning the documents to the sender** · **Destroy (rescind) the document** · **Switch bill of lading support**.
- **Audience:** "shippers, shipping line operators, freight forwarders, exporters, importers, agents and more".
- **CTAs:** Contact sales; Read more (eBL); Supported documents (blog); API; VIEW ALL (legal).

### 10.2 Trade finance — `/trade-finance` [tf][live:trade-finance]
- **Hero:** "Make global trade effortless with electronic trade documents… It complies with **eUPC600** standards" (typo for UCP 600/eUCP). Bullets: Easy integration with ERP (API) · Neutral blockchain (Ethereum) · Standards compliant and interoperable.
- **Section "Blockchain-based trust and adaptable workflows":** "receive applications, process documents, and trigger payments… Electronic bills of lading can be taken as collateral and released instantly." "65+ document types"; structured or unstructured; "More than 180.000 companies".
- **Escrow service:** "The most reliable and resilient tool for providing automated, efficient, and trustworthy escrow service between business partners."
- **UCP600 and eUCP presentation:** "Letters of credit (eLC) issuance and presentation are fully compliant with the ICC-issued eRules".
- **Flexible document creation:** LCs created on CargoX or "created with other tools and their parameters shared onto the CargoX Platform".
- **Strategic tab:** same 7 as T&L.
- **Functional tab (live):** Managed team collaboration · Co-authoring of documents · In-platform messaging · Comprehensive document creation & repository · Full-text search and tagging · **Custom attachments**.
- **Audience:** "trade finance institutions, shippers, carriers, manufacturers, ports, governmental entities and service companies".
- **CTAs:** "Contact trade finance team", Contact us.
- **News context (not on page):** Finastra partnership (Feb 2026, integration with Finastra Trade Innovation); "Stablecoins, tokenised trade…" blog (Mar 2026) [live:index].

### 10.3 Other industries — `/other-industries` [other]

| Industry | What CargoX offers |
|---|---|
| **Manufacturing** | "trusted document and information backbone to implement predictive analytics, inbound material preview, workload planning, document consolidation, and secure document exchange" |
| **Trading** | "escrow servicing capabilities, document tokenisation & trade, advanced trade finance document workflows, analytics and audit" |
| **Finance** | "digitalise paper-based documents of title processing workflows, introduce new financial products, advanced authorisation methods, trustworthy analytics and compliance" |
| **Energy** | "support proofs of origin as well as the workflows of energy trading systems" (maps to the GOO document type) |
| **Services** | "Immutability for healthcare, travel and entertainment documents… with a detailed audit trail" |

- **Capabilities:** Secure · Neutral · Open · Fast · Cost-effective · Managed team collaboration (hierarchies; "supervisors are empowered to confirm all seals") · Co-authoring · In-platform messaging · Comprehensive document creation & repository · Full-text search and tagging.
- **Taglines:** "As easy as email, e-banking or document processing"; "Document, data and identity secured with blockchain".
- **Logos:** WEF, ITFA, IGP, ICC, BIMCO, FIATA, WCO, DCSA, DTLF.
- **CTA:** Contact sales.

---

## 11. Government & customs offering

### 11.1 Governments — `/governments` [gov][live:governments]
- **Hero:** "Streamline international trade. Integrate the CargoX Platform in your **single window**… Enable advance cargo information filings and other customs & control processes, based on blockchain documents and data transfer." Bullets: Streamline the flow of documents and data · Establish a single window for all government entities and economic operators · Leverage the fastest growing global trade ecosystem.
- **Case study:** Egypt NAFEZA ($600 → ~$165; 29 → 6 days; tax revenue +13% "immediately").
- **Facts:** 14M+ documents · **26+ government entities connected** · **30 air and sea ports included** · 180k+ companies.
- **"A highly secure trade document highway"**, tabbed "SHOW BENEFITS FOR" (tab content live only):

| Agencies | Government entities | National economy | Economic operators |
|---|---|---|---|
| Improved productivity: "Advanced workload planning and teamwork" | Better trade intelligence: "draw on the common pool of information and reduce trade risk" | Improved governance: "**No subscription required.** Paperless processing." | Faster processing: avoid delays, misdelivery, demurrage |
| Managed collaboration: "Better ways to manage teams and processing" | Enhanced compliance: "cost of compliance is reduced, the level of compliance is maximized" | Reduced corruption: "Unhackable audit trails… proof of authenticity of documents and senders" | Transparent process: "No more waiting for additional explanations and motions" |
| Enhanced professionalism: transparency and adherence to procedures | Increased revenue: "reduce tax fraud and increase revenue" | Improved efficiency: "data is entered only once and reused" | Less administration: "Radically reduce document filing and processing requirements" |
| Better data quality: "not re-entered manually… single point of entry" | Improved efficiency: same | Lower fraud rate: "Reduced tax, import, and processing fraud" | Lower costs: compliance and non-compliance costs lowered |

- **Technology block, "Advanced collaboration":** "single point of entry, automation, security and tamper-resistance… complex workflow environment, with multiple sequential or parallel process participants".
- **API block, "Integration is easy":** web UI "in multiple languages" or REST API.
- **Platform feature sets:** "provides customs authorities and other government entities with information about the exporter, importer, shipper, forwarder and the cargo itself **before** the cargo is exported or imported. The authorities no longer have to rely on the companies' declarations at the time of loading and unloading. Instead, each document can be received and easily traced back to its origin. All certificates and the corresponding supporting documents (bills of lading, invoices, certificates of origin, contracts, etc.) can be transmitted in real time."
- **CTAs:** Contact sales; READ MORE; Learn more (technology, api); VIEW ALL (legal).

### 11.2 Advance Cargo Information (generic) — `/advance-cargo-information` [aci]
- **Hero:** "Enhancing the efficiency and security of international trade. CargoX ACI filling solution… combating fraud, accurately identifying high-risk cargo, and drastically reducing clearance times." Bullets: Early threat detection and timely interventions · Pre-arrival verification of import documents · 14M+ documents.
- **Positioning:** "Elevate existing customs single window… supports REST API connections… CargoX Platform is **not a standalone system** but a flexible solution that can be easily integrated into existing infrastructure." A later section contradicts this, offering "stand-alone solution or… integrate".
- **Case studies (anchors):**
  1. **Egypt**: +13% tax revenue, 29 → under 6 days, $600+ → $175 max, optimised document flows, reduced fraud.
  2. **Uganda NTFP-E** (National Trade Facilitation Platform for Export): "blockchain-based collaboration platform… among farmers, producers, traders, and government entities". Benefits: trade efficiency, compliance with global standards, reduced time and costs. The news source calls it "TradeXchange"; MoU with PACEID signed 23 Aug 2023 by the Technology Associates + CargoX consortium [n:uganda-ta-cargox].
  3. **UAE NAIC** (MPCI): "CargoX has been invited as the first service provider for the Freight Forwarders submission channel"; NVOCCs and forwarders submit before loading; benefits: higher border security, improved trade flows.
  4. **Abu Dhabi Customs**: "framework for implementing blockchain projects… clear shipments before arrival". Benefits: use of the ACI System; blockchain data transfer for importers and exporters through Abu Dhabi maritime ports; facilitation of maritime flows; simplified declaration process; enhanced security and efficiency; reduced admin; improved fraud detection. The news says Abu Dhabi Customs uses CargoX technology "as part of its **TradeChain** platform" [n:cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor]. The API has webhook event `adc_filing_update` [openapi `EventEnum`], probably Abu Dhabi Customs filings (*inferred*).
- **"How CargoX API platform improves supply chain efficiency — Paperless. Instant. Automated." Customs features:**
  - **Pre-arrival risk assessment**: "review and verify cargo information before departure"
  - **Fraud prevention**: immutable audit logs for authorities
  - **Fully paperless process environment**
  - **Optimised revenue collection**
  - **Authentic documentation**: "Receive tamper-proof cargo documents directly from verifiable foreign exporters… essential supervision points"
  - **Parallel agency collaboration**: "multiple agencies to work simultaneously on document sets, providing feedback and requesting amendments in parallel workflows"
  - **Seamless single-window integration**
  - **Know Your Business (KYB)**: two-step (bank check + D&B)
  - **Transparency**
- **Compliance framework:** WCO ACI ("record of information needed to identify high-risk cargo prior to loading and/or arrival"; **WCO SAFE Framework**; **WCO Data Model**). Interoperability: UNCITRAL MLETR and UK ETDA. This "facilitates" global conformity, a predictable business environment, bilateral and multilateral partnerships, "Establishing secure digital trade corridors", and streamlined processes.
- **Typical implementations:**
  - **#1 Foreign exporter provides documents through trusted channel:**
    1. The importer requests an ACI filing number.
    2. The **exporter** submits documents (PDF, JSON, XML, digital records, or a mix) via CargoX.
    3. Customs approves or denies.
    4. The importer pays duties.
    5. The cargo is released.
  - **#2 Domestic importer provides documents:**
    1. The importer requests the ACI filing number.
    2. The **importer** submits the documents.
    3. The authority approves or denies.
    4. The importer pays the customs charges.
    5. The cargo is cleared.
- **Customisation possibilities:**
  - Workflow and integration: the complete import filing workflow is customised to the customs process.
  - **Trusted document source selection**: foreign exporter, domestic importer, or both.
  - **Document types**: unstructured PDF, structured JSON/XML, or data records, "securely signed and verified through blockchain".
  - **Filing fee allocation**: "Filing fees can be assigned to either the foreign exporter or the domestic importer. These fees may be set by customs authorities or financial regulators."
  - **Integration flexibility**: stand-alone or via REST API.
  - **Bidirectional customs corridors**: "When both countries utilise the CargoX Platform, establish bidirectional customs corridors."
- **Close:** "A strong ecosystem awaits… start receiving electronic trade documents for customs processing instantly" (180k+ companies, 14m+ documents, 190+ countries).
- **Testimonials:** Captain Ossama al-Sharif (MTS), Leif Arne Strommen, Kurt Jang, Ruedi Reisdorf.
- **CTAs:** Contact sales, Read more, Learn more (MPCI), CONTACT US ("rapid CargoX Platform ACI implementation").

### 11.3 Egypt ACI — `/advance-cargo-information-egypt` [egypt]
The corpus file repeats blocks; the unique content is below.

**Regulatory timeline:**
- **1 Oct 2021**: electronic ACI mandatory for all sea freight exporters to Egypt.
- **Air ACI**: "already available", "mandatory on 1 January 2026".
- History [n:cargox-blockchain-technology-takes-flight-egypt-aci-air][n:blockchain-blockbuster…]: MTS authorised CargoX as gateway in Jan/March 2021; sea trial March 2021; live October 2021; air trial announced 8 Jun 2022; agreement converted to a long-term (five-year, per the page description) deal in Mar 2022.

**Filing flow, "Filing ACI is an easy 4 step process":**
1. **Login to CargoX**: register or log in at cargox.digital.
2. **Verify your company**: complete verification. "ACI filling on the CargoX Platform is **only available to fully verified companies**, as required by Egyptian customs/NAFEZA."
3. **Acquire ACID number**: "Share company details with your importer."
4. **Send ACI filing**: "Compose and submit ACI envelope for air or sea freight shipment."

The ACID is described as a "valid ACID number that allows customs to match the ACI documents belonging to the right incoming shipment".

Detail from help:
- The ACID (Advance Cargo Information Declaration) is a **unique 19-digit number** generated by NAFEZA when the Egyptian importer registers the shipment [h:398421].
- The exporter shares company details via "Copy company details" (national registration number or VAT). Once approved, the exporter receives an **ACI notification envelope** with the ACID in its CargoX inbox (API envelope specialisation `acid_number_request` / `acid`; webhook `aci_filing_notification_received`, `ACI_ISSUED`, `aci_state_changed` [openapi]) [h:398403].
- Full exporter quick start [h:398268]:
  1. register;
  2. create blockchain key (optional at first);
  3. add users and connect companies;
  4. buy units (pro-forma → bank wire; SEPA up to 3 business days, SWIFT 5–7);
  5. third-party verification;
  6. receive ACID;
  7. submit.

**Fees (site FAQ):**
- "The ACI costs include an ACI filing fee and a document transfer fee."
- Sea: **160 𝕌 per ACID number**.
- Air: **80 𝕌 per ACID; reduced rate 1 Jan 2026 – 30 Jun 2026**. This promo has **expired**. Help (1 Jul 2026) now says 160 𝕌 for maritime **or** air [h:398409][h:511133].
- Filing fee "charged once per ACID number and does not apply again if the filing is amended or resent."
- Document transfer fee: **3 𝕌 per document, max 15 𝕌 per ACID**.
- Maximum total today: **175 𝕌** [h:511133].
- Historical: 150 𝕌 from 14 Oct 2021 (so the old max was 165) [h:422528].
- Payer: "ACI fees are paid by the exporter" [h:398409]. The ACI envelope has "no collect-payment option" [h:398321].
- Optional **Document pre-check**: 15 𝕌 per envelope, one free re-check (launched 18 Mar 2026) [h:398321].

**Required documents** ("Most ACI filings require"):

| # | Document | Format | Notes |
|---|---|---|---|
| 1a | Bill of Lading Copy (**BLC**) (sea) | PDF or XLS/XLSX | — |
| 1b | Air Waybill Copy (**AWBC**) (air) | PDF | "Submit only the Air Waybill Copy… in PDF" |
| 2 | Packing list (**PL**) | PDF | — |
| 3 | Commercial invoice (**INV**) | PDF | "must match the data entered in NAFEZA by the importer" |
| 4 | Commercial invoice (**INV**) | structured Excel, NAFEZA template (XLS/XLSX) | — |
| 5 | Certificate of origin (**COO**) | PDF | — |

"Additional documents may be required depending on the shipment or cargo type" (help 7534464566161 / 398410).

**FAQ answers (all):**
- *NAFEZA invoice errors*: use the official Excel template or the RPA converter. Otherwise contact NAFEZA support (email obfuscated). "This is solely in the hands of Egyptian customs, and CargoX does not prescribe or check the content or format of the documents."
- *Edit/delete a sent envelope*: "no option to recall or delete". Instead, compose a new Egypt ACI envelope with the **same ACID**, upload corrected documents, seal and transfer. No new filing fee; doc fees still apply (3 𝕌 each, max 15 per ACID).
- *Blockchain key password*: cannot be changed. Add a new key. A coworker with permissions and an active key approves it. If you are the sole key holder, email support from the registered email with company name, **CargoX ID** and **public address** of the new key.
- *Freight forwarder role*:
  - Sea: foreign forwarders "must register on the CargoX Platform and complete company verification. They do not need to submit documents… Their only responsibility is to provide the BL to… the exporters."
  - Air: forwarders "are not required to register or complete verification" but may file if delegated.
- *Deadline*:
  - Sea: "no hard deadline or penalty for late filing", but a filing sent only hours before arrival loses the benefit ("**green line and immediate cargo release**").
  - Air: the ACID "is mandatory on the Air Waybill (AWB) and must be entered in the **Other Customs Information (OCI)** segment of the electronic AWB, in compliance with IATA standards". CargoX "does not verify or validate this information within the AWB."
- *Air vs sea differences*: (a) transport document BLC vs AWBC; (b) forwarder verification (not required for air); (c) fee (80 vs 160; now both 160).
- *Invoice conversion*: "third-party Invoice Converter RPA service":
  1. upload a **digitally generated** PDF (not scanned);
  2. the RPA extracts and maps the data to the NAFEZA Excel;
  3. review and upload into the ACI envelope. "CargoX does not operate or verify the converted content."
- *Air exemptions*: single-parcel express ≤ 50 kg · repatriation of deceased · return of smuggled antiquities · personal items over airline limits shipped separately · direct transit.

**Benefits grid:**
- "Affordable pricing: Our **pay-as-you-go** model is clear and transparent"
- Swift and efficient
- Pre-arrival risk assessment
- Transparent, safe and secure
- Sustainable, fully paperless
- KYB

**Other page elements:**
- Video: Wistia `2lxh0abvle` "Send ACI envelope" (2:35), section title "How to submit Egypt ACI filing ?" [live:advance-cargo-information-egypt].
- The lower half of the page repeats the generic ACI case studies (Uganda, UAE, Abu Dhabi).
- CTAs: get started (cargox.digital), learn more (help), CONTACT US.

**NAFEZA scale (news, 2022)** [n:blockchain-blockbuster…]:
- 32,000 importers, 20,000 exporters, 2,200 brokers, 300 shipping agencies and forwarders, 74,000+ foreign exporters;
- 12,000 transactions a day;
- 26 government bodies integrated; 6 trade documents digitised; 11 documents eliminated.
- MTS is 80% owned by the Egyptian government (PPP).

**Integration partner:** "Egypt ACI via **uSyncro** (Spanish companies only)" help article exists (398408), so third-party front-ends can file into the ACI channel (*inferred*). `ThirdPartyEnum: NAFEZA, TRADETRUST` [openapi].

### 11.4 UAE MPCI — `/uae-mpci-cargox-platform-filing` [mpci]
**What MPCI is:**
- "UAE MPCI (Maritime **Pre-Cargo**/Preload Cargo Information) is an **Advance Cargo Manifest** system that requires shipping lines, freight forwarders, and NVOCCs to submit the filing **before loading** at the port of origin."
- Legal basis: **Federal Law #52 of 2022**.
- Scope: "all containerised cargo, including both FCL and LCL shipments, whether destined for import, transit, or transshipment" (the news adds FROB) [n:cargox-first-certified-uae-mpci-provider].
- Authority: **National Advance Information Center (NAIC)** under the Federal Authority for Identity, Citizenship, Customs and Port Security (**ICP**).
- NAIC is "a separate authority at the UAE federal level. MPCI filing is independent of any Emirate customs authority" (not linked to Dubai Trade).

**Timeline:**

| Date | Event | Source |
|---|---|---|
| Apr 2024 | Announced | [n:united-arab-emirates-implementing…] |
| Jan–Jun 2025 | Trials planned | [n:united-arab-emirates-implementing…] |
| 11 Mar 2025 | CargoX named first certified provider; NAIC registration opens March 2025 | [n:cargox-first-certified-uae-mpci-provider] |
| "from July 2025" | "mandatory" per page; live 31 Jul 2025 | [mpci][n:cargox-goes-live-with-uae-mpci-program] |
| Until 31 Mar 2026 | Grace period: NAIC does not penalise missing filings | [mpci] FAQ |
| Now | Same page FAQ: "Mandatory filing is not yet required, as the grace period remains in place **until further notice**" | [mpci] |

The last two rows contradict each other.

**5-step flow:**
1. **Apply for a UAE MPCI ID** on the NAIC portal (https://naic.icp.gov.ae/portal/registration/landing).
2. **Login to CargoX**.
3. **Enter your UAE MPCI ID** "in the company details section on the CargoX Platform".
4. **Submit filing**: "Start by filing the bill of lading data and submit the filing."
5. **Receive assessment response immediately**: "NAIC returns the real-time assessment response with **load, do not load, or RFI**". The news gives status codes **ACT** (Accepted), **DNL** (Do Not Load), **RFI** (Request for Information).

Tagline: "Faster filing with automated data extraction · Easy-to-use platform · Minimal training requirement."

**Why file on CargoX:**
- **Error-free filing with AI**: "After uploading your eBL data, our advanced AI system immediately analyses the document and auto-populates all required fields".
- **Easy to use**: "NAIC-compliant, off-the-shelf application that can be up and running in just minutes… Available 24/7".
- **Transparent costs**: "One filing fee per filing declaration… Pay only for what you spend with multiple payment options to top up your balance account".
- **Enhanced security and tracking**: "all your filings are recorded on the public ledger".
- **Global accessibility**.
- **Full API integration**.

"Partner with CargoX" block: "As NAIC's certified provider… sophisticated web-based interface… minimal training… robust API connectivity… real-time NAIC response management". Features listed:
- 24/7 availability
- "Best in class customer care… across different time zones"
- automated validation
- encryption plus blockchain
- "Full transaction documentation… complete audit trail"

Also: "Easy adoption and rapid deployment: Full developer documentation, API specification and **JSON-based data structure**"; "No integration or extensive training: high QoE solution… perfect for SMEs"; "Transparent and predictable pricing: pay-as-you-go."

**Channels (news):** web app for SMEs; API for ERP/TMS. "integrations based on JSON and EDI, and offering API integration through **REST, EDIFACT, or SFTP**… an AI assistant… Future plans include support for filing via **email**" [n:cargox-goes-live-with-uae-mpci-program].

**FAQ (all):**
- *One registration per company per country?* The filing company registers on NAIC for a unique MPCI ID. You can share the ID with partners or set up delegation on the NAIC profile; "If you choose to use an MPCI ID, you must grant user access to your CargoX account." Advice: one ID per legal entity; offices in different countries register separately.
- *When in effect?* Registration opened March 2025; "grace period remains in place until further notice".
- *Who files?* "shipping lines or their delegated shipping agents, as well as freight forwarders and NVOCCs". Each files the BL it issues; forwarders file "the Bill of Lading issued by their overseas counterpart".
- *Forwarder that is also a shipping agent?* Register once. As forwarder, provide your own **MPCI Party ID**; as agent for a line, provide your own ID plus the line's ID.
- *Branches?* If you delegate filing to origin agents or branches, each needs its own ID. Otherwise branches use the main company's ID, which reduces visibility.
- *House BL filer?* "The local UAE freight forwarder or their agent… may delegate filing to an overseas partner" (liability stays local per the news).
- *Linked with customs / Dubai Trade?* No.
- *Master-BL-only shipments?* Shipping lines or NVOCCs file the MBL; if no HBL, forwarders need not file.
- *Shipping line deadlines:* BL issued directly to the shipper (no consolidation): **24 h before loading** at the last loading port before the UAE. Consolidated: **6 h before loading**.
- *Forwarder/NVOCC deadlines:* HBL with the actual consignee and shipper: **24 h**. Consolidating multiple shipments (consignee is another forwarder): **6 h**.
- *Loaded without approval (Import/Transshipment/FROB)?* No penalty until 31 Mar 2026; afterwards penalties per MPCI legislation and NAIC policy.

**Other page elements:**
- Webinar/demo lead form (HubSpot form `e259d50e-…`): "Get introduced to the upcoming UAE MPCI legislation… live step-by-step demonstration… from a web app for SMEs to API integration for large enterprises."
- Video: Wistia `hkzwvpwzmd` "How to submit your UAE MPCI filing (e)" (2:30), titled "VIDEO: How to submit UAE MPCI filing with ease?" [live:uae-mpci…].
- Testimonial: HE Mubarak AlGhafli, NAIC Executive Director.
- CTAs: Apply for UAE MPCI ID (×3), Log in to submit a filing (cargox.digital, /login), Contact us.

**Pricing (help, not on page):**
- Option 1, pay-per-filing: **USD 2.00 per filing** (units, no subscription).
- Option 2, monthly add-on packages (credit card only, 30-day, no carry-over):

  | Package | Filings included | Price per month |
  |---|---|---|
  | Standard | up to 200 | $159.95 |
  | Professional | up to 300 | $184.95 |
  | Premium | unlimited | $199.95 |

  Overage is $2.00 per filing. VAT is excluded; prices are "indicative" [h:712853].
- "Charges are payable to certified service providers" [h:621754].

### 11.5 Digital Trade Corridor — `/digital-trade-corridor` [dtc]
- **Tagline:** "A neutral data exchange layer for customs authorities."
- **Claim:** "removes the need for complex bilateral technical integrations while still supporting customs-to-customs data comparison and early risk assessment."
- **Definition:** "Digital trade corridors serve as customs-to-customs data exchange layers." Claim: "CARGOX IS THE ONLY PUBLIC BLOCKCHAIN-POWERED DIGITAL TRADE CORRIDOR ENABLER."
- **Benefits:** Faster and more predictable trade · Lower costs, less bureaucracy (no duplicate submissions or manual reconciliation) · Improved data quality (source-based digital data) · Stronger customs control and risk management · **Customs-to-Customs (C2C) visibility** ("Comparison of export and import data across borders without direct system integration") · **Preservation of national sovereignty** ("Each authority retains full control over decisions and receives only the data required for its legal mandate").
- **How CargoX enables it:**
  - (1) *Trusted data exchange*: each authority shares and receives only what it requires; no bilateral integrations.
  - (2) *Bridge between customs authorities*: "We work with customs authorities and technology providers".
  - (3) *Delivering efficient customs*: earlier and better data → risk targeting, faster clearance.
  - (4) *Supporting adoption of enabling technologies*: "blockchain and AI… **connecting without integrating** approach means that customs authorities benefit from these enabling technologies without having to deploy them directly."
- **Use case, Abu Dhabi ↔ Shanghai:**
  - Partners: Abu Dhabi Customs and **Shanghai E&P International** (state-owned operator of Shanghai e-port / easipass, founded 2001).
  - MoU signed 3 Dec 2025 at CIIE 2025 (China–UAE Economic and Trade Cooperation Promotion Conference).
  - "Rather than both customs authorities having to rely on the data provided by importers and exporters via customs declarations, they can share that information via CargoX, without needing to integrate their own systems."
- **Model summary (inferred):** each customs authority connects once to CargoX. The exporter-side data (from the origin e-port or single window) and import-side data are both routed through CargoX, which gives each authority only its mandated subset. That enables export-vs-import declaration matching (C2C) without point-to-point integration.
- **Quote:** Vjeran Ortynski, VP Business Development (WCO Technology Conference & Exhibition). CargoX is to showcase a "customs-to-customs platform at 2026 WCO" [n:cargox-to-showcase-customs-to-customs-platform-at-2026-wco] and appears on the APEC SOM2 Shanghai 2026 DTC panel [live:index].
- **CTA:** CONTACT US ("rapid CargoX Platform ACI implementation").

### 11.6 What governments get (consolidated)
| Capability | Evidence |
|---|---|
| Single-window integration or extension; stand-alone option | [gov][aci][workflows] |
| Pre-arrival / pre-loading data (ACI, MPCI) for risk assessment | [aci][mpci][workflows] |
| Documents direct from verified foreign exporters (KYB: bank + D&B) | [aci][tech] |
| Parallel multi-agency processing, RFIs and amendment requests | [aci][workflows] |
| Custom workflows per national law | [workflows] |
| Choice of trusted source (exporter, importer, both) | [aci] |
| Choice of payer (exporter or importer); fee set by customs or regulator | [aci] |
| Immutable audit logs visible to authorities | [aci][egypt] |
| Revenue uplift (+13% Egypt), release time and cost reduction | [gov][aci] |
| Corridors and C2C data comparison without bilateral integration | [dtc][aci] |
| Registry of verified companies worldwide (180k+) | [workflows][gov] |
| "No subscription required" for the national economy side | [live:governments] |
| Multilingual UI (incl. Arabic) | [gov][openapi LocaleEnum] |

Commercial model for governments, as far as the site shows: fees are charged to traders, not the state. Egypt's exporter pays 160 𝕌 + doc fees, and "fees may be set by customs authorities". The government contract terms (PPP with MTS, revenue share?) are not disclosed (*gap*).

---

## 12. API & Technology pages

Covered in §4.3. Additional points:
- [api-page] hero: "Future-proof your business by integrating blockchain for document transfer… comprehensive REST API interfaces." "100% REST API" (desc). CTA: API documentation → developer.cargox.digital.
- "Integration scenarios" mentions **"the affiliate model"** (a reseller/integrator model; see devdocs notes) and **"Automatic 3rd party client app creation"** (partner platforms create OAuth clients for their customers programmatically).
- "Seamless user login": SSO-like handoff from a partner app into CargoX.
- [tech] "GOVERNMENT-PROOF — A verified global business directory." "TRACEABILITY AND AUDIT LOG" · "STANDARDS" → legal-compliance page.

---

## 13. Documents & certificates (vendor-onboarding kit) — `/documents-and-certificates` [docs-certs]
The corporate entity is **CargoX Ltd** (CARGOX d.o.o., Ameriška ulica 2, 1000 Ljubljana, Slovenia, EU; per the GDPR footer on every page). Its self-description: "blockchain document transfer solutions for logistics, trade, finance, manufacturing, energy, services, and especially governmental and regulatory customers."

Downloadable PDFs, filterable by All / Company details / Certificates / Banking / Trade / Country specific:
- AJPES Company Basic Information (Slovenian Business Register)
- Bank details: NLB; Bank details: UniCredit (dated 4-2-2026)
- Trade Licence SRG (register extract, Dec 2025)
- VAT Number Confirmation (Ministry of Finance, 28-1-2026)
- Company Details · Vendor Master · Code of Conduct · Sustainability policy
- **ISO/IEC 27001:2022** ISMS certificate
- **Security assessment certificate 2025**
- W8-BEN-E (US)
- India: 37BC · Form No. 41 · No Permanent Establishment certificate (FY 2026/2027) · Tax Residency Certificate (16-1-2026)
- **ICC DSI / Digital Governance Council (DGC) Statement of Assurance for MLETR Compliance**

Payload text for the last item: "verifies that digital trade solution complies with the UNCITRAL MLETR… DGC developed Statement of Assurance in collaboration with ICC's Digital Standards Initiative (DSI)."

Block text: "It is our goal for the CargoX Platform to be compliant with new and emerging industry standards, and fully interoperable with other electronic trade document platforms."

Relevance: CargoX invests in self-service procurement paperwork. The pricing policy explicitly relies on this kit so that customers can register CargoX as a vendor "without our involvement" [h:398321].

---

## 14. Pricing, fees, units, free tiers, onboarding time

### 14.1 On cargox.io itself
| Item | Statement | Source |
|---|---|---|
| Model | "pay-as-you-go model is clear and transparent, ensuring certainty without hidden costs" | [egypt][mpci] |
| MPCI | "One filing fee per filing declaration, no hidden costs. Pay only for what you spend with multiple payment options to top up your balance account" | [mpci] |
| Egypt ACI | 160 𝕌 per ACID (sea); 80 𝕌 air (1 Jan–30 Jun 2026); 3 𝕌 per document, max 15 per ACID; no refiling fee on resend | [egypt] |
| eBL (carrier programmes) | "Free eBL transfer until the end of 2026" | [hmm][evergreen] |
| Entry cost | "minimum initial costs for participating" | [transfer] |
| Minimum investment | "No software installation or expensive integration required. You can start using it in just a few minutes." | [tf][tl] |
| Government | "No subscription required" (National economy tab) | [live:governments] |
| Registration | "sign up on the platform (for free!)… or contact our advisors for a free demo" | [doctypes-blog] |
| Account creation | "free of charge and takes just a few minutes" | [n:efiata-bl-demo-video] |
| Onboarding time | eBL "5 easy steps… only take a few minutes"; MPCI "It only takes a few minutes", "up and running in just minutes"; minimal training | [hmm][evergreen][mpci] |
| Verification | required for Egypt ACI and gov documents; no price on site | [egypt][tech] |
| Choice on/off chain | "we let the user decide… and the price is different… Blockchain validation incurs costs" | [doctypes-blog] |

### 14.2 From the price list PDF and help (supplementary)
- **Unit:** 𝕌. **1 𝕌 = 1 USD**, bought in advance (pre-paid) by bank wire (pro-forma invoice) or credit card. PayCargo/Freight Pay are also available (help articles 398327, 422539) [h:398320][h:398372].
- **Charging moment:** "Your balance is charged at the moment of the envelope transfer… compose, seal, and unseal the envelope, and/or upload the document are not charged" [h:398321].
- **Who pays:** the issuer/uploader, or "the first recipient (collect payment)". "CargoX never double-charges… All the other parties… can forward, return or finalize… free of charge" [h:398321]. Forwarding received documents is free [h:398409].
- **Per-document prices:** see §9.1 (EBL/FIATABL/PN/WR 15 𝕌; EXC/GOO 60 𝕌; waybills 3 𝕌; authenticity-class docs 3 𝕌; off-chain free).
- **Envelopes:** Standard envelope FREE; **Egypt ACI envelope 160.00 𝕌** (subsequent FREE). "You cannot use promotional units for this service."
- **eBL:** volume discounts, counter resets monthly; carrier-linked customers see the real price list in-app. Free issuance and transfer until end-2026. Switch to paper costs extra [h:398372][h:398378].
- **Professional services** [pricelist]:

  | Service | Price |
  |---|---|
  | Assistance with internal processes / document preparation | 500 𝕌/hour |
  | Concierge account recovery (double verification) | 50 𝕌 |
  | Company verification (3rd-party provider) | 15 𝕌 |
  | Yearly company reverification | 10 𝕌 |
  | Manual preparation of documents (invoice instead of pro-forma, custom vendor documents) | 100 𝕌/document |
  | Manual processing of documents | 100 𝕌/document |
  | Environmental fee for issuing physical documents on paper (shipping excluded) | 100 𝕌/document |
  | Consultation call | 250 𝕌/hour |
  | Reactivation of an account disabled for late payment | 500 𝕌 |

- **Subscriptions:** Free and Standard plans, billed **per user**, monthly or yearly (10% off yearly). Standard adds "priority support, security controls, and enhanced user management". The Free plan allows **up to 10 users** per company [h:398321][h:398268].
- **Document pre-check (Egypt ACI):** 15 𝕌 per envelope plus one free re-check [h:398321].
- **UAE MPCI:** $2 per filing or $159.95 / $184.95 / $199.95 monthly packages [h:712853].
- **Inactivity:** units are deleted after 3 years of inactivity plus a 30-day grace period with reminders [h:398302].
- **History:** promotional volume-discount units (up to +15%) discontinued 1 Feb 2022 [h:422537]. Egypt ACI filing fee was 150 𝕌 (Oct 2021) and is now 160 𝕌.

---

## 15. Testimonials, named customers & partners

### 15.1 Testimonials used on product pages
| Person | Role | Quote (gist) | Pages |
|---|---|---|---|
| **Leif Arne Strommen** | Ex VP Innovation, **G2 Ocean** | "API for easy integration… or through a ready-made web user interface… finally we have all the documents archived and document transactions visible in one place" | [ebl][transfer][create][workflows][tl][other][gov][aci] |
| **Ruedi Reisdorf** | CEO, **Fracht AG** | "blockchain is best used where… transactions of ownership take place. For us the CargoX **Smart BL** is easy to use and even easier to implement… cost and time savings are just incredible" | most pages |
| **Gregor Veselko, Ph.D.** | President of Management Board, **Actual Group** | "product is based on modern technology… Together we are stronger in the market" | [ebl][tl] |
| **Captain Ossama al-Sharif** | CEO and Chairman, **MTS, Egypt** | MTS implemented the national single window… "partnering contractually with CargoX" | [transfer][create][workflows][tf][aci] |
| **Kurt (Wonjun) Jang** | SVP, **HMM** Container Operation Office | "launch of our electronic bill of lading service in partnership with CargoX" | [create][workflows][hbl][bimco][hmm][aci] |
| **HE Mubarak AlGhafli** | Executive Director, **NAIC** (UAE) | "The MPCI system gives us the ability to improve security while safeguarding efficient trade. Its platform's interoperability allows us to connect with parties of all sizes" | [mpci] |
| **Vjeran Ortynski** | VP Business Development, CargoX | digital transformation of customs; WCO Technology Conference showcase | [dtc] |

### 15.2 Named customers, governments & partners (on these pages)
- **Carriers:** HMM (Korea; eighth-largest container carrier per the PR), Evergreen Line (pilot).
- **Shipowner:** G2 Ocean. **Forwarders:** Fracht AG, Actual Group.
- **Governments:**
  - Egypt: MTS/NAFEZA, Egyptian Customs Authority, Ministry of Finance.
  - UAE: NAIC/ICP; Abu Dhabi Customs (TradeChain).
  - Uganda: PACEID, with Technology Associates as consortium partner.
  - China: Shanghai E&P International (state-owned).
- **Banks and interop:** Arab Bank (FIATA e-waybill test), edoxOnline (platform-to-platform), DCSA PoC (with ExxonMobil and carriers per the press-release slug).
- **Standards bodies** (logo walls): IG P&I (IGP), DCSA, FIATA, ICC, ITFA, BIMCO, WCO, DTLF, WEF. Contributions named: UNCITRAL, FIT Alliance, DCSA, ICC, FIATA, BIMCO, ITFA, G7, UN/CEFACT [ebl].
- **Third-party services:** Dun & Bradstreet (KYB), an unnamed third-party RPA invoice converter, TradeSun (Document Validation, Mar 2026), Finastra (Feb 2026).
- **Leadership names** (useful context): Stefan Kukman (founder, CEO in 2018–2022 PRs); **Bojan Čekrlić (CEO, 2025 PR)**; Igor Jakomin (Deputy CEO/CBDO); Vjeran Ortynski (VP BD).

---

## 16. Videos page — `/videos` [videos][live:videos]

- **Page text:** "A repository of CargoX promotional videos, concept videos, and historic videos of early product development." It uses a DatoCMS `section_article_list` filtered to category **"Video"** (id 90388300), 21 per page, "Show more". The list is **rendered client-side**, so neither the corpus nor the SSR payload contains it.
- **Reconstruction method:** content-hub posts whose "Related content" block links other Video posts (BrainChain, Meet the Ladings), plus posts titled demo/presentation. The list is therefore *inferred* and may be incomplete.
- **Why incomplete:** I did not query the CMS/Algolia API with the site's embedded client token. That call was blocked in this session, and the user can enable it if they need the exact list.

| # | Title (post) | Date (if known) | What it covers |
|---|---|---|---|
| 1 | **BrainChain Quiz – The quiz show nobody prepared for** | 1 Jul 2025 | Comedy sketch: "Hans and Claude step into the hot seat on BrainChain—armed with confidence and absolutely no idea what blockchain is." Brand awareness |
| 2 | **[S1E1] Meet the Ladings – Empire at Crossroads** | Jan 2025 | Scripted series: "old-school businessman meets cutting-edge technology"; entertainment plus business lessons on eBL |
| 3 | **[S1E2] Meet the Ladings – Challenge accepted!** | 28 Jan 2025 | "race between old-school freight transport and cutting-edge technology, with a father and son" |
| 4 | **[S1E3] Meet the Ladings – Serious cut** | 11 Feb 2025 | William von Lading gets lost; son Ethan "devises an intervention" |
| 5 | **[S1E4] Meet the Ladings – When a thief twists the game** | 11 Feb 2025 | Finale: father trusts son; old and new ways coexist; fraud/theft twist (paper BL risk) |
| 6 | **CargoX Platform for Blockchain Document Transfer (BDT) demo** | — | General BDT demo: create, transfer, receive, process, archive original documents on Ethereum |
| 7 | **Negotiable Electronic Master Bill of Lading – demo** | — | Shipper receives MBL from carrier → transfers to bank; attachments; sealing; cost review; audit log PDF (full steps in §6.6) |
| 8 | **Electronic House Bill of Lading – demo** | — | NVOCC issues HBL → shipper → consignee; surrender to NVOCC; cargo release (full steps in §6.3) |
| 9 | **FIATA eB/L – demo** | — | Prerequisites: register on FIATA and CargoX (free, minutes); create eFBL once interop is achieved |
| 10 | **Egyptian ACI filing via the CargoX Platform** | — | "compose and send a new Egypt ACI digital envelope, upload documents… set their properties… transfer them to Egypt Customs"; requires account and verification |
| 11 | **Paper vs. electronic B/L** | — | Explainer on delays, losses and damage vs blockchain eBL (linked "Watch video" from home) |
| 12 | **CargoX – Smart B/L™ Presentation** | 2018 era | Concept video: "Smart B/L documents based on blockchain… state and transfer cargo ownership rights" |
| 13 | **CargoX – Presentation** ("CargoX will transform from paper to blockchain… Bill of Lading") | 2017–18 era | Early concept pitch; page gated by a "Share contact" lead form |
| 14 | **CargoX – Live Presentation at the 6th International Logistics Congress 2018** | 11–13 Apr 2018, Portorož | Stefan Kukman's live demo in front of 250 people: Smart B/L created → forwarder → exporter → importer → release agent, "complete global round-trip done within minutes" |

**Product-page embeds (Wistia; titles and durations from the public oEmbed):**

| Page | Wistia ID | Title | Length |
|---|---|---|---|
| HMM | `5eouwdhkj8` | "HMM electronic bill of lading and CargoX presentation" | 141 s |
| UAE MPCI | `hkzwvpwzmd` | "How to submit your UAE MPCI filing (e)" | 150 s |
| Egypt ACI | `2lxh0abvle` | "Send ACI envelope" | 155 s |

Related posts likely in other categories: "See how CargoX writes history…" (smartbl-live-demo, same 2018 event); the "State of Electronic Trade Document Transfer 2022" webinar (400+ professionals surveyed).

---

## 17. CTA catalogue (conversion design)
| Page | CTAs |
|---|---|
| Home | Explore solutions cards; Watch video; Read more (technology, T&L); API documentation; READ MORE (first eBL 2018); newsletter; header Register/Log in/Help |
| eBL software | Contact sales ×3; FIATA "Onboard"; "Register"; Read more FIATA/BIMCO; newsletter. Meta: "Book a free demo" |
| Transfer / Create / Manage | Register; Contact us; cross-links between the three |
| House BL / FIATA / BIMCO | "Get started" → contact-us; Contact us; newsletter |
| HMM | Login to HMM eBL ×2; SEE DETAILED INSTRUCTIONS; video; Contact us; newsletter |
| Evergreen | Login to Evergreen ShipmentLink ×2; "Join the testing phase" (contact-us); promo banner |
| API | API documentation |
| Technology | Contact us; API DOCUMENTATION; Read more (legal) |
| Trade finance | Contact trade finance team; Contact us |
| T&L / Other industries | Contact sales |
| Governments | Contact sales; READ MORE; Learn more ×2; VIEW ALL |
| ACI | Contact sales; Read more; Learn more (MPCI); CONTACT US |
| Egypt ACI | get started (cargox.digital); learn more (help); 4 step links; CONTACT US |
| UAE MPCI | Learn more (#steps); Apply for UAE MPCI ID ×3; Log in to submit a filing ×2; webinar form; Contact us |
| DTC | Read more; Read more (PR); CONTACT US |

---

## 18. Contradictions, stale content and errors

1. **Egypt compliance cost:** "$600 → about $165" [gov][workflows] vs "$600+ → $175 max" [aci][egypt]. The difference follows the fee change from 150 to 160 𝕌.
2. **Egypt release time:** 29 → 6 days (site) vs 29 → 9 days (2022 PRs, 2023 Uganda PR).
3. **Egypt air ACI fee:** the site FAQ says 80 𝕌 until 30 Jun 2026. Help (Jul 2026) says 160 𝕌 for air. **The site FAQ is stale.** The hero still speaks of air ACI becoming mandatory "on 1 January 2026" in the future tense.
4. **Company counts:** 180k (site) vs 160k (Jun 2026 PR) vs 125k (HMM meta description). **Document counts:** 14M (site) vs 12M (Jun 2026 PR).
5. **Document-type count:** 65+ vs "close to a hundred" vs 60+ vs 63 codes in the price list.
6. **BIMCO:** "will support… as soon as the standard becomes publicly available" [ebl] vs "you can already create… a BIMCO electronic bill of lading" [create][bimco].
7. **Switch BL "unlimited" transfers** [live:transport-and-logistics] vs the EBL 50-hop limit [pricelist].
8. **Telex release** is listed as a supported document [transfer][doctypes-blog] but has no price-list entry (it is now an eBL surrender action).
9. **UAE MPCI:** "mandatory… from July 2025" and "Until 31 March 2026 NAIC will not penalize" vs "grace period remains in place until further notice" (same page). The page title calls MPCI "Maritime Preload Cargo Information", the body once says "Maritime **Pre-Cargo** Information".
10. **ACI positioning:** "not a standalone system" vs "Use the CargoX Platform as a stand-alone solution" (same page).
11. **Evergreen:** marketed as available, but "official 5 steps onboarding process will be available in the coming days… Join the testing phase". Still a pilot.
12. **Legal basis:** [hbl] says the CargoX Platform's electronic features are "subject to English law and ETDA 2023"; eBL pages rely on "freedom of contract", "legal to use everywhere".
13. **Broken or outdated help links:** [egypt] links old Zendesk URLs (`cargox.help/hc/en-us/articles/…`). The help centre is now on Intercom (`cargox.help/en/articles/…`). One link carries `utm_source=chatgpt.com`.
14. **Typos:** "Evergeen eBL" (home), "Sofware" (eBL title), "CargoX Platfform" (HBL), "COMPLIANCE FRAMEROWK" (ACI), "eUPC600" (trade finance), "DUNB" (tech), "corriodor" (DTC), "ACI filling" (throughout).
15. **"26+ government entities" and "30 air and sea ports"** [gov] are presented as platform-wide but match Egypt-only figures from 2022.
16. **Unexplained asterisk** on "100% hacker-resilient*".
17. **"Cargo information & automation (location, temperature…)"** is claimed as an eBL advantage with no corresponding feature.

---

## 19. Implications for the Kuwait build (inference, not source claims)

- **Replicate the envelope/document/seal/transfer core first.** Every product (eBL, ACI filing, MPCI-style pre-loading manifest, corridor) is a configuration of it. The key configuration axes are: document classes (title-transfer / authenticity / off-chain), envelope specialisations (standard / customs filing / filing-number request), a predefined government recipient, and payer rules.
- **A Kuwait customs ACI product** can copy the Egypt flow:
  - the importer obtains a filing number from Kuwait's single window/customs;
  - the verified foreign exporter files a document set (BL/AWB copy, invoice PDF plus structured invoice, packing list, CoO) against that number;
  - the fee is paid by the exporter;
  - "green line" clearance is the incentive.
  Both of CargoX's "typical implementations" (exporter-sourced vs importer-sourced) and the fee-payer choice are configurable options to offer the regulator.
- **Trust layer.** CargoX's moat is a **global verified-company registry** (bank micro-payment plus D&B, 15 𝕌) and a per-user signing key. A Kuwait platform needs an equivalent KYB, possibly tied to Kuwait MOCI commercial registration for domestic parties and a D&B-like check for foreign ones.
- **Commercial template.** Prepaid units (1 unit = 1 USD/KWD), per-document pricing by class, per-filing government fees, per-user subscriptions, and professional-service fees.
- **Legal template.** Use CargoX's "three regimes" framing. The relevant laws are MLETR-based law where available, plus a rulebook or terms of use for freedom-of-contract validity. Whether Kuwait's e-transactions law recognises transferable records is an open question.
- **Corridor play.** CargoX already works with Abu Dhabi Customs and the UAE NAIC in the GCC. A Kuwait platform could position as an interoperable corridor peer (DCSA interop standard, C2C data exchange) rather than a competitor.

---

## Open questions / gaps

1. **Exact video list** on `/videos`. It is client-side rendered from DatoCMS/Algolia; my list in §16 is reconstructed from the corpus. The exact list would need a CMS/Algolia query or a headless browser (the direct query was blocked in this session).
2. **Government commercial model:** how CargoX is paid by or through governments (MTS/NAFEZA PPP revenue share? licence? per-filing split?). Who sets the 160 𝕌 ACI fee, and does any part go to Egyptian customs? The site says only that fees "may be set by customs authorities or financial regulators".
3. **Egypt technical integration:** how CargoX hands filings to NAFEZA (API, message format, WCO data model mapping). What the "ACI notification" and "ACI state" lifecycle statuses are, and how customs approve, deny or request amendments inside CargoX.
4. **Abu Dhabi Customs / TradeChain:** what the live integration does (the `adc_filing_update` webhook suggests Abu Dhabi filings exist), its volumes, and whether it is production or pilot.
5. **Digital trade corridor mechanics:** data schema, which party submits (e-port vs traders), how C2C comparison works, and status (MoU only, Dec 2025).
6. **Uganda NTFP-E/TradeXchange:** implementation status after the 2023 MoU. The site still says "will leverage".
7. **Current eBL price** after the free period (volume-discount tiers are visible only to carrier-linked users). Is the 15 𝕌 price-list figure still valid? What does "switch to paper" cost exactly?
8. **Subscription plan prices** (Free vs Standard per-user price). These are visible only inside the app (`cargox.digital/account/general/subscriptions/...`).
9. **Price list completeness:** the PDF appears clipped at page bottoms, so veterinary certificate, warranty and others may be missing. There is no BLC (Bill of Lading Copy) entry although Egypt ACI uses it. Mate's Receipt and Charter Party are not listed.
10. **Telex release, switch BL and "history deletion"** mechanics (how history is hidden while blockchain records stay immutable).
11. **Amendment flow detail:** which parties approve amendments, and how an amended eBL is re-issued (AMEND_AND_TRANSFER). The site pages do not describe it.
12. **Escrow service:** how it works, who acts as escrow agent, and pricing. The site has only one sentence.
13. **eLC:** whether letters of credit are ever title-transfer documents (the price list puts LC in the authenticity class only) and how UCP 600/eUCP presentation is implemented.
14. **"Cargo information & automation (location, temperature)"**: is there any IoT or tracking feature?
15. **AI features:** the model or vendor behind the MPCI auto-population; whether the AI extraction also applies to Egypt ACI (Document pre-check, TradeSun Document Validation).
16. **MPCI grace period:** actual enforcement status after 31 Mar 2026 (the page contradicts itself).
17. **Evergreen go-live date** and the scope of the pilot.
18. **Statistics methodology:** what counts as a "company" (registered vs verified) and a "document"; the breakdown of the 14M between Egypt ACI and eBL.
19. **CWR logo** in the footer "Observer at" block: which organisation this is.
20. **Legal jurisdiction per product:** English law/ETDA for platform features [hbl]; whether that applies to government filings, and how CargoX handles countries without MLETR (relevant for Kuwait).
21. **Data residency:** where off-chain data and IPFS nodes are hosted. There is no statement on the pages (important for Kuwait/GCC data-localisation rules).
