# 01 — CargoX: complete functional specification (what it does and how each part works)

Reconstructed on 2026-09-30 from CargoX's public site, help centre, developer docs, public OpenAPI spec and the public client code of their web apps. Detailed evidence is in `research/notes/01–13`; each section below names the notes it comes from. "(inferred)" marks reasoning rather than observed fact.

---

## 0. The one idea behind everything

CargoX is **one engine, the "Blockchain Document Transfer" (BDT), with specialisations on top**.

```
create/upload document ─▶ put it in an ENVELOPE ─▶ SEAL ─▶ see price ─▶ SIGN with the user's blockchain key
        ─▶ CargoX relays the signed action to a public chain (Polygon) ─▶ recipient's INBOX receives it
```

eBLs, customs filings (Egypt ACI, Abu Dhabi, UAE MPCI), bank presentation and trade corridors are all variations on this: a special document type, a special fixed recipient (e.g. the customs inbox), or extra state on the document (e.g. the eBL state machine). [notes 01, 07, 08]

**Core object model** [07 §5.2, 08 §0]

| Object | What it is |
|---|---|
| **Company** | The legal entity, which goes through KYB. One account per company. |
| **Inbox** | The company's mailbox for sending and receiving, with its own on-chain address. A company can have several inboxes. |
| **User** | A person in a company, with roles and one or more blockchain keys. |
| **Contact** | A private, accepted connection between two inboxes. Documents can only be exchanged with contacts; there is no global directory. |
| **Envelope** | An email-like container: recipient, message, attachments. The sender keeps an *outgoing* envelope and the recipient gets a separate *incoming* one. |
| **Attachment** | One line item in an envelope, pointing to a document token. |
| **Document token** | The on-chain instance of a document. Its UUID is the NFT token id. It has one owner and a hop count. |
| **Document** | The file plus business metadata (number, tags, notify parties, release agent). |
| **Document type** | Configuration that drives behaviour: blockchain class, hop limit, retention, price, required fields, release-agent rules, allowed actions. |
| **eBL document** | An extension of a document token for bills of lading: structured data, parties, a *title* holder and a *possession* holder, and 15 states. |

---

## 1. Onboarding and company identity (KYB) [03, 04, 09 §3]

**Registration wizard.** Create company → create first user → email verification code → complete registration. Adding a blockchain key at this point is optional. Registration is free and self-service. Users invited by an admin activate their accounts from an email link. For carrier-portal users (HMM), the form arrives pre-filled from the carrier.

**Company verification (KYB), which is required before filing and for trust:**

1. **Bank verification.** The first unit purchase must be a bank wire *from the company's own account*. The payer details are matched to the company, and third-party payments are refused (AML). Bank verification is repeated every 12 months.
2. **Third-party verification.** An automatic Dun & Bradstreet match on name, address, registration number and VAT returns a result in seconds. After two failures, the company must upload official registry documents, which staff review.
3. **Optional checks.** EU VAT is checked in VIES, which decides reverse-charge invoicing and lets extra VAT ids be passed to customs. There are also carrier verification (HMM, Yang Ming), Morocco customs verification, and country connectors (UAE Abu Dhabi Customs CRN, UAE MPCI id, TradeGo DCSA party code, Egypt NAFEZA SSO).
4. **State machine.** `queued → pending_review → verified | not_verified`, plus a yearly `re_verified`.
5. **Change control.** Changing the name, address, registration number or VAT **voids verification**. Every change is a *change request* (`new → pending_review → approved | rejected`) reviewed by CargoX staff.
6. **Special regimes.** Syria and Sudan exporters get a special status through Egypt's ECA. Egypt refuses ACIDs to unverified exporters.

**Duplicate companies.** Duplicates are detected automatically and staff open a merge group (`open → sealed → merge_in_progress → merged`). Each company's admin accepts or rejects, with a reason for rejection. The most-verified company survives with the consolidated data.

**Data processing agreement.** The DPA is signed in the app: the admin fills in the SCC details and DPO name, and receives a CEO-signed PDF in their inbox.

---

## 2. Authentication and sessions [07 §2, 08 §0.5, 09 §4]

| Method | How it works |
|---|---|
| Email + password | HTTP Basic to `/jwt-token/create/`, then a **mandatory emailed code** once per browser session. Pressing resend twice unlocks an SMS fallback (Twilio). Produces a JWT access token plus a refresh token. |
| Blockchain-key login | The server issues a random challenge. The client signs `keccak256(challenge)` with `personal_sign` and presents `address:signature`. |
| Workspace SSO | Google or Microsoft OAuth, which a Standard-plan company can make mandatory for all users. Home-realm discovery works from the email domain. |
| Government SSO | "Sign in with NAFEZA" in the Egypt white-label. |
| "Login with CargoX" | CargoX acts as an OAuth2/OIDC identity provider for third-party apps (authorization-code flow with a consent screen). |
| Seamless login | A single-use signed token lets an integrator embed the CargoX UI in an iframe without a login screen. |
| Temporary login token | A short-lived token appended to file-download URLs that open in a new tab. |

**Session controls.**
- Idle timeout of 5–120 minutes, set company-wide and tracked through a shared `lastActivity` cookie across subdomains.
- Force-logout of all users, pushed to clients over the WebSocket.
- Automatic sign-out when a user is disabled.
- Login-attempt logs.

---

## 3. Blockchain keys: the user's digital signature [03, 07 §7, 08 §0.4]

- **What a key is.** A secp256k1 key pair, as used by Ethereum. The key's address identifies the signer. Viewing documents needs no key; **every title-affecting or critical action must be signed.**
- **Key types in the UI.**
  - A keystore JSON file plus password (at least 8 characters).
  - "Key text", which is the same keystore compressed to a 521-character string.
  - MetaMask or any injected wallet.
  - A raw private key.
  - Trezor, Ledger, BC Vault and mnemonic exist only as legacy values in the code.
  - A `cargox` type means a key stored by CargoX for system or automatic signing.
- **Generation.** Keys are created in the browser (`Wallet.createRandom()` then encrypted to a V3 keystore), and the user downloads them. **Only the address is sent to the server.**
- **Approval.** A company's first key is approved automatically. Every later key must be approved by a user who has an active key and the *Blockchain key management* permission. That user signs an approval hash, and the approval is recorded on-chain. A key can be disabled the same way, and disabling is reversible.
- **Loss.** CargoX says it cannot recover keys. In practice, a co-worker approves a new key, or CargoX support approves it when the company has no other key-holder. "Concierge account recovery" is sold as a service. **So control really rests on CargoX's off-chain register of which key belongs to which company (inferred).**
- **Delegated signing.** A user can let named colleagues "sign eBLs in my name" (signature delegations).
- **Session unlock.** A key stays unlocked for the browser session.

---

## 4. Company administration and security [03, 09 §3–4]

**Users and permissions.** There are 13 roles in 7 groups:

| Group | Roles |
|---|---|
| Standard envelope | create/seal, transfer |
| ACI | create, transfer |
| Company | administrator, blockchain key management, legal representative, manage finance, manage network |
| Contacts | connect |
| Rules | workflow rules |
| Delegation | create/transfer delegated ACI |
| Document | manage documents |

- Creating or sealing is a separate right from transferring (maker/checker).
- Users without send rights can still see and download everything.
- On the free plan, every user gets every role, including admin.
- Two roles are recorded on-chain and can't be changed while a key transaction is pending.
- Departments group users.

**Audit log.** Covers company, user and security events, exportable as CSV or PDF. On the free plan only the last 14 days are visible.

**Security settings (paid plan):**
- IP allow-list (single IPs or ranges; admins exempt);
- approved email domains, *or* enforced Google/Microsoft SSO (the two are mutually exclusive);
- strong password policy (12+ characters with upper, lower, digit and special);
- idle timeout;
- log out all users;
- deactivate or activate users.

**Tax settings.** VAT numbers, extra VAT ids and VIES status.

---

## 5. Contacts, networks and delegations [03, 09 §3.7–3.10]

- **Contacts.**
  - You invite by email or by company, and the receiver verifies and then clicks Connect or Reject. States are `pending → accepted | accepted-via-another-user | rejected`, and `reestablish` reconnects a broken link.
  - Private notes on a contact are visible only inside your company.
  - **External contacts** are parties on other eBL platforms, identified by DCSA party codes.
- **Company network (HQ → child companies, one level deep).**
  - The HQ manages child users, approves their keys and sees their statistics and logins, but cannot open their folders.
  - Children inherit the HQ's plan and the HQ pays.
  - Contact sharing can be `share_all` or `no_sharing`.
  - Invites have costs.
- **Delegations (ACI filing on behalf of someone).**
  - A principal (exporter) invites a verified representative (e.g. a forwarder) and chooses who pays.
  - States: `pending → active | rejected`, then `revoked | terminated`. A payer change goes through its own request.
  - Sub-delegation is not allowed. There is an active-from/until window.

---

## 6. Documents and envelopes: the BDT core [01, 03, 07 §6.1–6.2, 08]

### 6.1 Three blockchain classes, set by document type

| Class | Behaviour | Examples |
|---|---|---|
| **full**: transfer of ownership on-chain | One holder at a time. After sending, the sender has only a view copy. There is a hop limit (e.g. 50 for an eBL, 2 for waybills). The document ends when released/accomplished or destroyed. Full transfer history is kept on-chain. | eBL, FIATA BL, bill of exchange, promissory note, warehouse receipt, sea/air/rail/road waybills, guarantee of origin (11 types) |
| **partial**: record of authenticity | Created on-chain once, can go to many parties, and every party sees when it is finalised. No transfer history. | Invoice, certificate of origin, packing list, LC, ~52 types |
| **none**: off-chain | Stored and sent, but can't be finalised or destroyed on-chain. It can later be "recorded on blockchain" for a fee. | Free document types |

Each document type also carries:
- whether a business id is required, with its label;
- release-agent (accomplisher) rules and the wording of the release wizard;
- the allowed actions;
- tag suggestions;
- retention (10 years);
- colour and category;
- the issue price.

The catalogue is served from the server, not hard-coded in the app.

### 6.2 Envelope workflow

1. **Compose.** Choose the recipient from contacts and write a message.
2. **Add documents.** Upload one file per document: at most 5 MB each and 100 MB per envelope, virus-scanned, encrypted ZIPs blocked. Or attach a structured document from the Document Creator.
3. **Properties.** For each document: type, mandatory fields (such as the document number), tags, notify-party emails, and the release agent.
4. **Seal.** This freezes the content.
5. **Price.** The transfer price is shown with three options: *I pay*, *pay-to-collect* (the recipient pays on acceptance) or *defer*.
6. **Sign.** The server returns one hash per on-chain document. The user unlocks their key and signs each hash, after ticking "I understand the transfer is final".
7. **Relay.** CargoX submits the signed actions to the chain and pays the fees. The envelope shows pending transactions until they are confirmed.
8. **Deliver.** The recipient's incoming envelope is created and both sides get notifications, WebSocket updates and webhooks. If a blockchain transaction fails, the documents come back and nothing is charged.

**Envelope states.** State is derived from flags rather than stored: Draft → Sealed → Hashes issued → Relaying → Sent → Delivered or Failed → Opened → Archived. Pay-to-collect adds Waiting, Accepted and Rejected.

**Folders.** Inbox, Drafts, Sent, Archive, Incoming (pay-to-collect waiting) and Returned.

**Document actions:**
- **forward** a received document (with new envelope links);
- **return** to the sender;
- **reject** a pay-to-collect envelope, with a message;
- **release/accomplish**, done by the designated release agent, which ends a full-class document;
- **destroy/rescind**, issuer only and only while the issuer holds it, with a "NULL AND VOID" proof;
- **archive/unarchive** (not allowed while an active title document is inside);
- **amend**, which means return → issuer destroys → reissue with the same number;
- bulk actions.

**Outputs:**
- watermarked "COPY" PDFs;
- a downloadable audit log PDF with block-explorer links and QR codes;
- thumbnails;
- full-text and tag search (Elasticsearch);
- the Egypt Excel invoice, which is validated but never shown to the importer.

---

## 7. Electronic bill of lading (eBL) [01, 03, 07 §6.3, 10 §2]

### 7.1 Ways an eBL comes into existence

1. **From a carrier's system.** The carrier (HMM, Yang Ming, Evergreen pilot) calls the DCSA 3.0 *issuance request* API. CargoX creates the eBL and issues it to the named shipper's CargoX company.
2. **Document Creator.** A forwarder or carrier fills in a structured form and issues it electronically or on paper.
3. **PDF eBL.** Upload a PDF and wrap it as an eBL.
4. **FIATA eFBL.** Forwarders enable it with their FIATA ID. FIATA validation adds the FBL number and a QR code.

### 7.2 Document Creator, the structured eBL editor

- **Templates** ("form strategies"):
  - DCSA 2.1: general → parties → transport → consignment → charges;
  - DCSA 3.0: general → parties → transport → equipment → consignment → charges;
  - BIMCO CONGENBILL 2016: general → parties → transports → consignment;
  - PDF-eBL: general → parties.
- **Parties:** shipper, consignee, notify parties, issuer, surrenderee, endorsee and others (15 DCSA party functions). Each is picked from platform contacts or entered by hand. **Electronic issue needs every party to be a platform company.**
- **Editing:** a step validator, **autosave** one second after each edit, a live PDF preview, UN/LOCODE search for places, send-to-review (emails the draft to the shipper), duplicate, archive.
- **Editing lock:** the document can be edited only in DRAFT or after a surrender-for-amendment has been accepted.
- **PDF rendering (client-side):** DCSA/BIMCO layouts with carrier logo, endorsement stamps ("Endorsed to X by Y on date", "Blank endorsement by…"), the notice "Issued electronically, not valid on paper", and COPY watermarks.

### 7.3 The eBL state machine (15 states)

`DRAFT → ISSUED | ISSUED_TO_EXTERNAL_PLATFORM | ISSUED_ON_PAPER`. From ISSUED:

| Request (holder) | Accepted (carrier) | Rejected → back to ISSUED |
|---|---|---|
| Surrender for delivery | `SURRENDER_FOR_DELIVERY_ACCEPTED`: final; the token is burned on-chain | yes |
| Surrender for telex release | `SURRENDER_FOR_TELEX_ACCEPTED`: final | yes |
| Surrender for amendment (reasons: switch to paper, change of destination, switch BL) | Accepted → the original is **VOIDED** → the amended eBL is issued as a new version | yes |
| Amendment | `AMENDMENT_ACCEPTED` → *amend and transfer* | yes |
| Switch to paper | `SWITCHED_TO_PAPER`: final | yes |

- **Title vs possession.** They are tracked separately. The operations are *transfer possession*, *transfer title*, or *transfer possession and title* (bearer).
- **Endorsement.** Types are TO (straight), TO_ORDER and TO_BEARER, in NAMED or BLANK form. Operations are *endorse* and *sign endorsement*.
- **Other operations:**
  - *send as a copy* (view-only, with a copy id);
  - *escrow*, which blocks transfer while active;
  - a limit of one eBL per envelope;
  - an **ACI pairing** that links an eBL to an Egypt ACID.
- **Carrier specifics.** HMM amendments deep-link to HMM's own portal. The carrier answers surrender requests through the DCSA *surrender response* API with a signed header.

### 7.4 Interoperability with other eBL platforms

- **DCSA PINT 3.0** envelopes carry a hash-chained, JWS-signed transfer chain, and a Control Tracking Registry is the final say on which platform controls the eBL.
- A "platform connection" binds a company to an external platform code.
- External title providers in the data model: `CARGOX`, `TRADE_TRUST`, `DCSA_EXTERNAL_PLATFORM`, `EST` (Egypt Smart Trade), `FINASTRA`.
- History:
  - first cross-platform eBL with edoxOnline in October 2022;
  - first live DCSA-standard eBL on 15 May 2025 (HMM, Suzano, edoxOnline);
  - adoption of the DCSA Standard Annex v2 in June 2026.

---

## 8. Banks: the "BDT" API for trade finance [07 §1.9, 05/06]

- Banks and on-premises integrators get a separate API.
  - A bank account is created from an invitation code, with an IP allow-list.
  - The bank registers companies, each with an **on-chain inbox**. The bank keeps the company's key, or uses system or auto-signing.
- **Cases.** A case groups everything sent to a bank for one deal, and can be mapped to the bank's own reference.
- **Envelopes in a case** carry DCSA-style actor and recipient parties and an optional eBL action: TRANSFER, SURRENDER_FOR_DELIVERY, SURRENDER_FOR_AMENDMENT, ENDORSE (a null recipient means blank endorsement) or SEND_AS_A_COPY.
- **Transactions.** On-chain operations return a transaction id. If the backend needs signatures it asks for `/process/`. Transaction states are `UNSIGNED → PENDING → SUCCESSFUL | FAILED`, with a `blockchain_finished` webhook.
- **Idempotency.** Every create call accepts an idempotency key.
- **Proven flows:**
  - Contour e-LC with EBRD/QNB ALAHLI;
  - China Systems, where accepting a digital bill of exchange triggers eBL transfer and payment;
  - an Arab Bank eFBL proof of concept;
  - a Finastra Trade Innovation integration (Feb 2026);
  - a stablecoin delivery-versus-payment prototype (2023).

---

## 9. Government filings [01, 04, 10 §3, 11 §6]

### 9.1 Egypt ACI (Advance Cargo Information via NAFEZA): the volume engine

- **Legal basis and parties.** Customs Law 207. NAFEZA is Egypt's single window, run by MTS. **Sea shipments have been mandatory since 1 Oct 2021 and air since 1 Jan 2026.**
- **Flow:**
  1. The Egyptian importer registers the shipment in NAFEZA and receives a 19-digit **ACID**.
  2. The verified foreign exporter receives an "ACI notification" envelope, or composes an **ACI envelope** themselves. It is addressed to the fixed MTS-NAFEZA inbox and carries the ACID.
  3. Documents: one file per document, typed from a list of 19 types. The usual set is a BL or AWB copy, a packing list, the invoice as PDF plus the NAFEZA Excel/XML template, and a certificate of origin.
  4. The Excel invoice is **validated live against NAFEZA** before sending.
  5. Seal, transfer and sign with the blockchain key.
  6. The importer co-signs in NAFEZA with an e-Token and files the declaration.
- **Rules:**
  - The sender always pays (no pay-to-collect).
  - A resend under the same ACID has no new filing fee.
  - Sent filings cannot be recalled.
  - Delegation to a representative is supported.
  - An optional AI pre-check (TradeSun) runs before sending.
  - The ACID is validated against NAFEZA's API.
  - Integrators such as Usyncro can file from their own systems once "grant access" is given.

### 9.2 Abu Dhabi Customs (ADC) declarations

- **Who can use it:** only UAE companies with an ADC customs registration number (CRN) that matches their VAT record. Only an admin can connect the company.
- **Flow:**
  1. Request a filing number: declaration type, centre code, and the import job number for MAQASA re-exports. Clearing agents pick their client.
  2. Upload the mandatory customs declaration document plus supporting BL, invoice, CoO, packing list and other files, and sign with the blockchain key.
  3. Pay customs charges from the ADC facility account.
  4. Download the customs documents and the audit log.
- **Declaration types (7):** IMPORT, TEMPORARY_IMPORT, TRANSIT_IN, TRANSIT_OUT, EXPORT, RE_EXPORT, RE_EXPORT_MAQASA.
- **States (14):** DRAFT → FILING_NUMBER_ISSUED → pending foreign exporter → waiting for foreign exporter → waiting for importer → pending submission → accepted → pending approvals → payment pending → payment started → COMPLETED. Failure branches are FAILED, REJECTED and PAYMENT_FAILED. There is a hidden *foreign exporter* actor who uploads ACI documents.

### 9.3 UAE MPCI (Maritime Pre-load Cargo Information, NAIC under ICP)

- CargoX was the first certified provider (Mar 2025). It went live on 31 Jul 2025, with enforcement in 2026.
- **Who files what:**
  - forwarders and NVOCCs file house BLs for Import and Transit;
  - shipping lines file Import, Transshipment and FROB (freight remaining on board).
- **Deadlines:** 24 hours before loading at the last foreign port for a direct BL, 6 hours for a consolidated one.
- **Data (an EDIFACT-style BL):** vessel IMO number, carrier code, ISO 6346 container numbers, VGM, seals, reefer settings, parties, goods with UNECE package codes, HS codes (at least 6 digits) and dangerous goods.
- **Integration:** CargoX sends UN/EDIFACT **CUSCAR** to NAIC and receives **CONTRL** (validation) and **CUSRES** (assessment).
- **Outcomes:** ACT (load), ACW (load with warning), DNL (do not load), RFI (more information needed), PSF (pending sub-filing), EXP (expired).
- **Amendments:** CHG, CXL, SPL, SWB, RIR, RIJ.
- **Intake channels:** web form, JSON/REST, EDIFACT and SFTP, plus **AI BL parsing** that auto-fills the form.
- **Onboarding:** the user enters their NAIC MPCI party id and operator type. There is a NAIC-side delegation id.

### 9.4 Generic "ACI for governments" and digital trade corridors

- **Two model deployments:** either the verified foreign exporter supplies the documents, or the domestic importer does. The regulator configures:
  - the trusted source;
  - who pays;
  - document formats (PDF, JSON, XML or data records);
  - stand-alone use or REST integration into a single window;
  - parallel review by several agencies, with requests for information;
  - bidirectional corridors.
- **Corridors.** CargoX pitches itself as a "neutral data-exchange layer" between customs authorities: the two authorities compare data without integrating directly, which preserves sovereignty. Example: the Abu Dhabi Customs ↔ Shanghai MoU (Dec 2025).
- **Other deployments:** Abu Dhabi Customs "TradeChain"; Uganda (MoU, 2023); an **unannounced Ghana ACI** project seen in their infrastructure hostnames (2025–26); an India port-community integration (2020).
- **White-label for governments:** `est` (Egypt Smart Trade: NAFEZA SSO, "eBL envelope" naming) and `demo` (a generic "customs authority" mode with ACI allowed everywhere). An `is_authority` flag hides commercial menus for customs accounts.

---

## 10. AI and document checks [04, 05, 09]

- **Document pre-check** by TradeSun, an agentic-AI validator: OCR review states `PENDING → REVIEW_READY → COMPLETED | REJECTED`, plus FAILED (retryable) and EXPIRED. It is charged per envelope with one free re-check. CargoX staff can override the result.
- **Document classification** using Google's Gemma model, on the paid plan.
- **MPCI AI assistant** and AI BL parsing into the filing form.
- **Other checks.** Third-party validation objects exist for NAFEZA and TradeTrust, with states Pending, Valid, Valid-with-warnings, Invalid, Bad request, Service unavailable, Timeout and Bad response.
- **Other document services** seen in their hostnames: a text scraper and a watermarker.

---

## 11. Notifications and automation [07 §3, 08 §1.4, 09 §5]

- **Notification centre.** 42 notification types, unread counts and deep links, pushed live over a WebSocket (`wss://…/ws/stream/`, about 30 message types such as envelope, eBL document, credits, OCR review and single logout).
- **Email preferences** per user, and a banner for top-bar announcements.
- **Rules & filters (workflow automation):**
  - a rule is *event + an AND/OR condition tree + actions*;
  - 10 UI events (15 in the API);
  - actions: email a list (up to 10 addresses), email all users, or **POST a webhook** with custom and secret headers.
  - The same model is exposed in the public API. Examples are the eBL `ebl_update` webhook and BDT's `envelope_received` and `blockchain_finished`.
- **Statistics:** overall, documents and envelopes by date range, exportable. Reports cover at most 6 months.

---

## 12. Money mechanics [07, 09 §2] (numbers kept to a minimum on purpose)

- **Units ledger.** 1 unit = 1 USD, stored in millicents.
  - Balances: regular, promotional (free, expire, used only for blockchain transfers), pooled, reserved (held by pending transactions) and pending (issued but not yet registered on-chain).
  - Every movement has a transaction type: issue, pay-to-collect issue, transfer, verification, professional services, subscription upgrade and others.
  - Not enough units gives an HTTP 407 error.
- **Charging rule.** A document is charged once in its lifetime, at its first transfer. Forward, return, release and destroy are free. ACI adds a per-envelope fee. eBL prices come from a monthly volume-tier table.
- **Buying units:** a pro-forma invoice paid by bank wire, a card (Adyen), or PayCargo. There are volume bonuses.
- **Subscriptions** (per-user licences, launched 2025):
  - plans FREE/BASIC and STANDARD, plus hidden FREE_VIP, FREE_LEGACY, PROFESSIONAL and PREMIUM;
  - flat or per-user charging, monthly or yearly;
  - **35 entitlement keys** unlock features such as granular permissions, security settings, full audit log and AI classification;
  - add-ons, e.g. MPCI prepaid filing packs;
  - **postpay** configured per service by staff.
- **Affiliate and referral programme:** commission on units spent by referred users. An integrator can also top up its clients' balances.

---

## 13. Developer platform and API [07 §1–4]

- **Five API surfaces on one backend:**
  1. the legacy platform REST API (everything the UI does);
  2. the public **v3 integrations API**: 52 operations covering companies, contacts, envelopes (standard and ACI), signing and issuing, remote signing, rules, registration tokens, DCSA and ADC;
  3. the **integrators API** for eBL v1, ADC, MPCI and organisation lookup;
  4. the **BDT API** for banks;
  5. OAuth and JWT endpoints.
- **Third-party access by per-company consent.** The integrator creates a *registration app-token*. The company registers or logs in and ticks permissions: view or edit company details, list, add or edit users, and authenticate as users. After that the integrator acts for the company with client-credentials tokens.
- **Three signing custody models:**
  1. the integrator holds the user's key and signs the hashes itself;
  2. **remote signing**: a short-lived token bound to one signer and one envelope, with the user signing on a page hosted by CargoX;
  3. a platform system user or auto-sign (BDT).
- **Other developer features:**
  - seamless-login iframe embedding and white-label reskinning;
  - automatic creation of OAuth clients for on-premises software (HMAC);
  - a sandbox (`app.sandbox.cargox.cc`);
  - three Postman collections;
  - a Docker image that signs locally for tests;
  - code examples in C#, Go, JavaScript and PHP.

---

## 14. Platform-wide features

- **Internationalisation:** 12 locales, 9 of them selectable. **Arabic is fully translated and switches the layout to right-to-left.** Chinese, Spanish, Portuguese, French, Korean and others are also available.
- **Tenancy and white-label:** a strategy header is sent on every request.
- **Back office ("adminx"):**
  - subscription and licence management;
  - charging units;
  - postpay setup;
  - review of verifications, change requests and merges;
  - OCR overrides;
  - QA tools (force, renew, retry, suspend).
- **Feature flags:** 58 server-side flags with percentage rollout and per-user or per-company targeting, plus 16 client flags.
- **Terms versioning:** the app shows upcoming terms before they take effect, requires acceptance at login, and the eBL rulebook (Special T&C) must be accepted before using eBLs.
- **Support:** an Intercom help centre (about 240 articles, live chat, AI) and email.

---

## 15. Legal-functional features that make eBLs "work" [02, 12]

This is not code, but it is part of the product.
- A **multi-party contractual rulebook** (Special T&C 2.0, English law). CargoX acts as agent for the carrier's attornment and for novating the carriage contract to each new holder.
- **Functional equivalence** with the UN model law (MLETR) and the UK Electronic Trade Documents Act (ETDA): singularity, exclusive control, integrity, identification.
- **Fallbacks:** switch to paper, and "accomplished" status on delivery.
- **Third-party attestations:**
  - International Group of P&I Clubs approval (Feb 2020; v2 May 2025, plus the DCSA Annex v2);
  - ISO 27001:2022;
  - a DGC/ICC DSI MLETR verification statement;
  - penetration tests.
- **Liability:** capped under the rulebook. Disputes go to arbitration in Slovenia.
