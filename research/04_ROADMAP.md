# 04 — Build roadmap: from zero to a CargoX-class platform for Kuwait

This roadmap builds the architecture in `03_TARGET_ARCHITECTURE_KUWAIT.md`, reaching feature parity with the CargoX functions listed in `01_CARGOX_FUNCTIONAL_SPEC.md`.

> **North star (2026-09-30):** Sila's main goal is to become Kuwait's consolidated trade and customs platform by the ~2030 MicroClear decision, starting with a free, email-native **Broker Desk** for all modes and origins. See [`05_NORTH_STAR.md`](05_NORTH_STAR.md). Where this roadmap differs, 05 wins.

Durations and team sizes are **planning estimates** for discussion, not commitments. Government-dependent milestones (KGAC, PACI) are gated by those authorities, so they are shown as dependencies rather than fixed dates.

---

## 0. The strategic lesson that shapes the order

CargoX had issued only about 1,000 eBLs before Egypt made Advance Cargo Information mandatory. After the mandate it grew to about 160–180k companies, and most of its revenue comes from those filings (notes 02, 05, 11).

**Adoption followed a government filing requirement, not eBL demand.**

So the roadmap:
1. builds the **document-transfer core** that every product depends on;
2. puts a **government filing module** (Kuwait Customs pre-arrival) on it as the adoption wedge;
3. adds **eBL title transfer** with DCSA interoperability, which carriers and banks increasingly expect;
4. expands into **trade finance, corridors and ecosystem**.

Tracks 2 and 3 can run in parallel once the core exists.

---

## 1. Phases at a glance

```mermaid
gantt
  title Indicative timeline (months from kickoff)
  dateFormat  X
  axisFormat  M%s
  section Phase 0 — Foundations
  Legal entity, rulebook, stakeholder MoUs      :p0a, 0, 3
  Architecture spikes & security baseline       :p0b, 0, 2
  Integration discovery (KGAC, PACI, MOCI, PSP) :p0c, 0, 3
  section Phase 1 — Core platform (MVP)
  Identity, KYB, companies, contacts            :p1a, 2, 4
  Documents, envelopes, signing, ledger         :p1b, 3, 5
  Billing (units), notifications, admin         :p1c, 4, 4
  Public API v1 + sandbox                       :p1d, 5, 3
  Private beta with anchor customers            :milestone, m1, 8, 0
  section Phase 2 — Government wedge
  Filings engine + broker pack (land first)     :p2a, 6, 4
  Saudi ZATCA plug-in + CargoWise connector     :p2c, 8, 4
  KGAC/GCS direct channel pilot (gated)         :p2b, 11, 3
  section Phase 3 — eBL & interoperability
  Document Creator (DCSA 3.0, BIMCO)            :p3a, 8, 4
  eBL state machine, endorsements, surrender    :p3b, 9, 4
  DCSA ISS/SUR carrier APIs + PINT + CTR        :p3c, 11, 4
  IG P&I deemed-approval audit                  :p3d, 13, 3
  section Phase 4 — Scale & ecosystem
  Bank module (presentation, eUCP, pledges)     :p4a, 14, 5
  GCC corridors (UAE/Saudi), white-label tenants:p4b, 15, 6
  AI validation, mobile signing, analytics      :p4c, 14, 6
```

| Phase | Months (indicative) | Outcome | Exit criteria |
|---|---|---|---|
| 0. Foundations | 0–3 | Company, legal wrapper, design validated, integration paths known | Rulebook v1 drafted; agreements in principle with KGAC, PACI and MOCI (or a fallback plan for each); architecture decision record signed off; security baseline |
| 1. Core platform (MVP) | 2–8 | Companies can register, pass KYB, connect, and exchange signed, verifiable documents | 5–10 anchor companies live; external pen test passed; RPO/RTO tested |
| 2. Government wedge | 6–13 | Signed pre-clearance "broker packs" for Kuwait imports (land first), a Saudi corridor plug-in, and a KGAC direct-channel pilot | Broker packs used by 3+ licensed brokers on at least one land lane; exporter onboarding proven; KGAC/GCS channel agreed in principle |
| 3. eBL + interoperability | 8–16 | Carrier-issued and platform-created eBLs, transferable, and interoperable with other platforms | One live carrier integration; one live PINT transfer; IG P&I listing application filed |
| 4. Scale & ecosystem | 14–24 | Banks, corridors, white-label government tenants, AI | Two banks live; one GCC corridor pilot; ISO 27001 certified |

---

## 2. Phase 0 — Foundations (months 0–3)

**Business and legal**
- Set up the operating company: a WLL with a KDIPA licence if we want up to 100% foreign ownership, MOCI activity licence, and check whether DL 10/2026 digital-commerce registration applies. See note 13 §8.
- Draft **Platform Terms and an eBL Rulebook**:
  - a multi-party contract;
  - selectable governing law for eBLs (English/ETDA as the default; Bahrain, ADGM or Singapore as options);
  - Kuwaiti law for the platform itself, with an arbitration seat to be decided;
  - a switch-to-paper fallback;
  - key-custody and recovery rules;
  - liability caps and insurance.
- Pre-negotiate the **DCSA Standard Annex v2** / multilateral interoperability agreement (MSPIA) accession, and plan the independent reliability audit for **IG P&I deemed approval**.
- Stakeholder programme:
  - **KGAC and GCS (Makhazen)**, which operates MicroClear until about 2030: pilot scope and terms for a direct government channel (none exists publicly today);
  - **licensed customs brokers and shipping agents**: the MVP route into MicroClear;
  - **PACI**: apply for Mobile ID service-provider status; ask about fees, signature format, organisation seals and time-stamping;
  - **KCCI**: authorised-signatory data (Mobile ID-based delegation);
  - **MOCI**: registry access (no API today; use licence barcodes plus a commercial KYB data provider meanwhile);
  - a **CBK-registered payment provider**;
  - 2–3 anchor forwarders or importers, one carrier, one bank.
- Policy track: support an MLETR-style decree-law and amendments to Maritime Commercial Law Arts 176–178. Position the platform as a candidate **designated electronic register / Control Tracking Registry** under DL 148/2025.

**Technical**
- Write the architecture decision records:
  - the registry + hash-chained ledger + anchoring model;
  - the signing model (passkeys, Mobile ID, API keys, organisation seal);
  - hosting choice and data classification with NCSC;
  - tech stack.
- Spikes:
  - WebAuthn signing of canonical JSON;
  - Mobile ID sandbox;
  - an HSM-backed JWS seal;
  - Merkle anchoring plus an RFC 3161 time-stamp;
  - server-side Arabic/English PDF rendering;
  - DCSA 3.0 schema validation;
  - EDIFACT parsing.
- Security baseline: a threat model, the ISO 27001 ISMS scope, National Basic Cybersecurity Controls (NBCC) gap analysis, SDLC controls (SAST, dependency scanning, secret scanning) and logging.
- Platform scaffolding:
  - repository, CI/CD, infrastructure as code;
  - dev, staging, sandbox and production environments;
  - a DR environment from day one;
  - feature flags;
  - an i18n pipeline (Arabic and English).

---

## 3. Phase 1 — Core platform MVP (months 2–8)

Each epic lists the features to build, with the matching CargoX functional-spec section in brackets.

### E1. Identity & access [spec §2, §4]
- Registration wizard (company → user → email verification).
- Login with password + MFA using passkeys (TOTP and SMS as fallbacks).
- OIDC session and JWT with refresh.
- Company SSO (Microsoft/Google) as a paid-plan feature.
- RBAC with the CargoX role set:
  - envelope create/seal vs transfer;
  - company admin, key/credential management, legal representative;
  - finance, network, contacts, rules, documents.
- Maker/checker policies.
- Security settings: IP allow-list, approved domains, password policy, idle timeout, force logout.
- Audit log with CSV and PDF export.
- Session revocation pushed over WebSocket.

### E2. KYB & company registry [spec §1]
- Automatic check against MOCI commercial registration where access is available; otherwise document upload and staff review.
- UBO capture. LEI/DUNS optional. Bank-account verification by a micro-payment or wire from the company's own account, as CargoX does.
- Verification state machine (`queued → pending_review → verified | not_verified`) and yearly re-verification.
- **Change requests** that void verification when core fields change.
- Duplicate detection and merge.
- Foreign-company KYB: D&B or an equivalent provider, with a document fallback.

### E3. Signing credentials [spec §3]
- Passkey enrolment, and approval by a key-management admin (itself a signed ledger event).
- Suspend and revoke. Dual-control recovery.
- Signature delegations ("sign on my behalf").
- A **human-readable signing screen** that shows exactly the fields being signed.
- API signing keys for integrators, and remote signing (a short-lived token bound to one signer and one envelope).

### E4. Contacts & network [spec §5]
- Invitations by email or by company.
- Connection states: pending, accepted, rejected, re-established.
- Private notes. No global directory.
- Company network (HQ → children, with HQ paying) can wait until Phase 4.

### E5. Documents [spec §6.1, §6.2]
- Upload pipeline: size and type limits, antivirus, block encrypted archives, SHA-256, per-document encryption, object storage.
- Thumbnails; search with tags and full text.
- **Document-type catalogue as configuration**:
  - class `full | partial | none`;
  - hop limit, retention, required business id;
  - release-agent rules, allowed actions, price, category, colour.
- Initial catalogue: invoice, packing list, certificate of origin (including MOCI e-certificates), BL copy, AWB copy, CMR (road) consignment note, sea waybill, **electronic delivery order** (possession only, addressed to a consignee or broker and bound to a Civil ID or authorised person), warehouse receipt, plus free "other".
- Watermarked copies. Deterministic, sealed PDFs of audit logs.

### E6. Envelopes / transfer engine [spec §6.2]
- Compose → properties → seal → price (I pay / pay-to-collect / defer) → sign (maker/checker) → deliver.
- Folders: Inbox, Drafts, Sent, Archive, Incoming, Returned.
- Actions: forward, return, reject (pay-to-collect), **release/accomplish** by the release agent, **destroy/rescind** by the issuer, archive, bulk actions.
- Envelope and document state machines exactly as in spec §6.2 and note 07 §6.1–6.2.

### E7. Title & control registry + evidence ledger [architecture 03 §2, §4, §7]
- A `TITLE_RECORD` for full-class documents, updated only through signed commands, with version checks and a hop limit.
- Append-only, hash-chained `LEDGER_EVENT`.
- Merkle batching every N minutes, an RFC 3161 time-stamp, and an optional public-chain anchor.
- Inclusion proofs.
- **Verification portal**: public (upload a file or scan a QR code) and authenticated (full chain of custody).

### E8. Billing [spec §12]
- A double-entry units ledger with regular, promotional and reserved balances.
- A price per document type; charged once, at first transfer.
- Pro-forma invoices and bank transfer; KNET and cards through a CBK-registered payment provider.
- Invoices (with VAT/tax logic as Kuwait requires **[verify]**).
- Subscriptions and entitlements (free vs paid tier) can start simple and grow in Phase 4.

### E9. Notifications & automation [spec §11]
- In-app notification centre over WebSocket; email and SMS; per-user preferences.
- Rules & filters: event → AND/OR conditions → actions (email a list, email all, webhook).
- **Signed webhooks** (HMAC-SHA256, event id, timestamp, retries, delivery log).

### E10. Public API v1 + developer experience [spec §13]
- One versioned REST API with an OpenAPI spec.
- OAuth2 client-credentials, plus authorization-code for "Login with <platform>".
- **Registration app-tokens with per-company consent** (view/edit company, list/add/edit users, act as users).
- Idempotency keys; cursor pagination; standard error codes (402 for insufficient units, not 407).
- Sandbox with test companies, Postman collection, SDKs (TypeScript, Python, C#), a developer portal.

### E11. Back office
- Verification and change-request review; merges; support impersonation (read-only, audited).
- Manual unit adjustments with dual approval.
- Tenant and white-label configuration; feature flags; announcement banners.

### E12. Web app shell
- One Next.js app: Arabic/English RTL, accessibility (WCAG 2.1 AA), responsive layout, onboarding tours, help-centre integration.

**Team for Phase 1 (indicative, about 14–16 people):**
- 1 product lead and 1 product designer (Arabic/English UX);
- 1 tech lead/architect;
- 4 backend, 3 frontend;
- 1 security/DevOps, 1 SRE;
- 2 QA/automation;
- 1 integration engineer (starts adapters early);
- part-time legal counsel and a compliance officer.

---

## 4. Phase 2 — Government wedge: pre-clearance for Kuwait Customs (months 6–13)

What changed after the Kuwait integration research (note 14) and the north-star decision (05):
- KGAC has **no public API**, and only licensed Kuwaiti brokers can file declarations, in every mode.
- Pre-clearance exists **only for land imports**, and imports shifted overland through Saudi Arabia after the Strait of Hormuz disruption (28 Feb 2026). **This is one lane, not the strategy.**
- Asking exporters and importers to sign up and pay before they see value is too big an ask.

So the wedge is the **Sila Broker Desk** (05 §2): free for brokers, with documents flowing through Sila (07; no WhatsApp), covering sea, air and land imports from every origin. Nobody else changes behaviour. The broker still files in MicroClear. Pre-arrival sharing with customs follows as a pilot (05 stage 2), and corridor plug-ins (Saudi, UAE, GCC link, Iraq) come after.

### E13. Filings engine [spec §9]
- A country/authority plug-in framework (`/kw/kgac/...`, later `/ae/...`, `/sa/...`) with:
  - a filing state machine;
  - a statistics dashboard with CSV export;
  - search.
- Envelope *specialisation* for filings: a fixed authority recipient inbox, required document set, live validation hooks, "sender pays" rules, and no recall after sending (Egypt ACI pattern).

### E14. Kuwait Customs adapter, in three stages (architecture 03 §6.3)
1. **Broker Desk (MVP, 05 §2).** Documents are submitted into the shipment file through Sila (07); Sila classifies and reads them, groups them into a shipment file keyed on KGAC's existing identifiers (manifest number, BL/AWB/CMR, delivery order number, importer commercial registration and import licence, broker licence), runs cross-checks, and produces a copy-ready declaration sheet in MicroClear field order plus a signed evidence pack with a verification link. All modes from the start.
2. **Shipping-agent link.** Electronic delivery orders and arrival data exchanged with the 14 approved shipping agents, who key them into MicroClear.
3. **Direct government channel**, negotiated with KGAC and GCS: EDIFACT (CUSDEC/CUSRES), XML/REST or SFTP behind one adapter interface, built and tested against a **simulator** first, as CargoX did for Egypt.
- No screen-scraping or RPA against KGAC portals.

### E14b. Corridor and forwarder connectors
- **Saudi ZATCA plug-in** for cargo entering through Saudi ports and the Saudi–Kuwait land pre-arrival link (due end-2026).
- **CargoWise eAdaptor connector.** DSV, which took over Agility's forwarding business, runs CargoWise.

### E15. Exporter onboarding at scale
- Self-service foreign-company onboarding in multiple languages (Arabic, English, Chinese, Hindi, Turkish; match Kuwait's top trading partners).
- Foreign KYB (D&B-type check + bank verification), and the **delegation** model (exporter → forwarder representative, choice of payer, no sub-delegation).
- An "ACI notification" style inbound invite for exporters who are not yet on the platform.

### E16. Structured data & AI validation
- Structured invoice template (Excel/XML/JSON) validated live.
- HS-code checks; cross-document consistency between invoice, packing list and BL.
- AI extraction and pre-check (hosted in Kuwait or on an approved provider), with a human-review workflow for low-confidence results.

### E17. Authority tenant
- `is_authority` accounts for KGAC and other government agencies: review queues, RFIs, parallel review by several agencies, audit and reporting. No commercial menus.

**Dependencies.** KGAC agreement and technical access; a legal instrument or circular making pre-arrival filing required or incentivised (e.g. green-lane clearance); fee model agreed with the authority.

---

## 5. Phase 3 — eBL title transfer and interoperability (months 8–16)

### E18. Document Creator [spec §7.2]
- Structured editor with templates DCSA 3.0 (general → parties → transport → equipment → consignment → charges), BIMCO CONGENBILL 2016 and PDF-eBL.
- Party pickers from contacts. UN/LOCODE search. Autosave and step validation.
- Live preview. Send-to-review to the shipper. Duplicate and archive.
- Editing lock rules; attach to envelope.
- Arabic/English rendering where required.

### E19. eBL state machine [spec §7.3]
- The 15 states: issue electronically or on paper; transfer possession, title, or both.
- Endorsement TO / TO_ORDER / TO_BEARER in named or blank form; sign endorsement.
- Surrender for delivery, telex release and amendment; amendment request → amend and transfer (versioning, voiding).
- Switch to paper; send as a copy; escrow.
- Pairing with filings (as CargoX pairs eBLs with ACI).

### E20. Carrier integration
- DCSA **EBL_ISS 3.0** issuance endpoint (JWS-verified IssuanceManifest) and responses.
- **EBL_SUR** surrender requests and responses.
- Carrier verification of shippers; carrier-portal deep links.
- Every DCSA member except PIL, plus COSCO/OOCL, serves Kuwait (note 14 §7). Reach them first through other eBL platforms over PINT (E21), then add direct issuance for the carrier with the most Kuwait volume once it offers DCSA 3.0 APIs.

### E21. Interoperability
- **DCSA PINT 3.0**: receiver validation, envelopes, additional documents, finish transfer, signed responses, `BENV` handling.
- **Control Tracking Registry** client. Register our 4-letter DCSA platform code.
- External contacts on other platforms (party codes: LEI, DUNS, DID, national registration number).

### E22. P&I and certification
- Independent reliability audit against IG P&I deemed-approval criteria and the France-style reliability certification (note 12 §2.1, §4.1).
- Adopt the DCSA Standard Annex v2. File for the IG list.

---

## 6. Phase 4 — Scale and ecosystem (months 14–24)

- **E23. Bank module** (CargoX "BDT" equivalent) [spec §8]:
  - bank tenant, "cases" per transaction, presentation under eUCP 2.1;
  - pledge and holder roles; release against payment;
  - anti-double-financing check against the title registry / CTR;
  - SWIFT and ISO 20022 connectivity through bank gateways;
  - integration with bank trade platforms (e.g. Finastra-type).
- **E24. GCC corridors:**
  - a UAE corridor (MPCI-style pre-load filing for Kuwait-bound cargo, or data exchange with Abu Dhabi and Dubai);
  - a Saudi corridor (ZATCA advance manifest and BL endorsement e-service);
  - the "neutral data-exchange layer" between customs authorities, as CargoX pitches.
- **E25. White-label and government tenants.** Themed deployments for authorities and partners, as CargoX does with `est`/`demo`.
- **E26. Company network & subscriptions:**
  - HQ → child companies, with HQ paying;
  - full entitlement map (security features, granular roles, full audit log, AI);
  - add-ons; postpay for large accounts; an affiliate/partner programme for forwarders and software vendors.
- **E27. Mobile signing companion.** Push approvals with Mobile ID hand-off, and verification by QR scan.
- **E28. Analytics.** Trade-flow statistics for authorities (aggregated, privacy-preserving) and operational dashboards for companies.
- **E29. Additional document types.** Bills of exchange, promissory notes and warehouse receipts as title documents (subject to the Kuwaiti legal position after DL 148/2025); certificates of origin with MOCI; phytosanitary and other agency certificates.

---

## 7. CargoX feature-parity checklist

| CargoX capability (spec §) | Our phase |
|---|---|
| Registration, KYB, change requests, merges (§1) | 1 (merges: 4) |
| Password/MFA/SSO/OIDC IdP, seamless login (§2) | 1 (seamless login: 4) |
| Blockchain keys → **passkeys, Mobile ID, API keys**, approval, delegation (§3) | 1 (Mobile ID: 1–2, gated) |
| Roles, security settings, audit log (§4) | 1 |
| Contacts (§5) | 1; company network and delegations: 2 and 4 |
| Document classes, catalogue, envelopes, release/destroy, folders (§6) | 1 |
| eBL creator, state machine, carriers, PINT (§7) | 3 |
| Bank API / cases (§8) | 4 |
| Government filings (ACI-style, ADC-style, MPCI-style) (§9) | 2 (Kuwait), 4 (GCC corridors) |
| AI pre-check, classification, BL parsing (§10) | 2 |
| Notifications, rules, webhooks, statistics (§11) | 1 |
| Units, subscriptions, add-ons, postpay, affiliates (§12) | 1 basic → 4 full |
| Public API, consents, remote signing, sandbox (§13) | 1 |
| Arabic RTL, white-label, back office, feature flags (§14) | 1 (white-label: 4) |
| Rulebook, P&I approval, ISO 27001 (§15) | 0 → 3 → 4 |

---

## 8. Key risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| No government mandate or incentive for pre-arrival filing | Slow adoption; this is the CargoX lesson | Co-design with KGAC; start with incentives (green lane, faster release); pilot one lane; publish KPIs such as release time |
| Kuwaiti law doesn't recognise negotiable eBLs | eBLs limited to contractual/English-law regime | Rulebook with selectable law + switch-to-paper; DCSA Annex v2; policy track for an MLETR decree-law |
| PACI Mobile ID: permission needed; residents must enrol at a kiosk; non-residents excluded; PACI root not publicly trusted | Weaker signatures for some staff and all foreign parties | Passkeys as the universal base; Mobile ID where available, stored as PACI-verified evidence; KCCI signatory data links people to companies |
| KGAC has no public API; only licensed brokers file declarations (note 14) | No direct integration at launch | Broker-pack route needs no KGAC dependency; negotiate a direct channel with KGAC and GCS in parallel; simulator first |
| Regional disruption: Strait of Hormuz closed since 28 Feb 2026, Kuwait served mainly overland via Saudi Arabia | Sea lanes thin; physical risk to data centres | Land and Saudi-corridor first; two in-country hosting sites; emergency relocation run-book under NCSC Circular 1/2026 |
| Data classification: government data abroad | Can't host outside Kuwait | Hosting in Kuwait from day one; hashes only for any public anchoring |
| Competitors (CargoX already in the GCC, IQAX, WaveBL, ICE, Bolero) | Price pressure (CargoX: free eBLs until end of 2026) | Win on the local government integration, Arabic UX, sovereignty and interoperability, not on eBL price |
| Key loss / recovery disputes | Legal and operational exposure | Dual-control recovery written into the rulebook; HSM custody option for enterprises; insurance |
| Being seen as a single-owner "digital island" (TradeLens lesson) | Low network uptake | Neutral governance, open standards (DCSA, PINT), a published API, a public verification portal |

---

## 9. KPIs to track from the first release

- **Adoption:** verified companies (Kuwaiti vs foreign); monthly active companies; share of shipments on lanes with pre-arrival filing.
- **Throughput:** documents transferred per day; eBLs issued and surrendered; filings submitted and accepted; median time to KYB approval.
- **Outcomes:** customs release-time reduction on pilot lanes (Egypt reported 29 → about 9 days); document courier cost avoided.
- **Reliability:** uptime, p95 latency, webhook delivery success, anchoring lag, DR test results.
- **Trust:** ISO 27001 status, IG P&I listing, pen-test findings closed, verification-portal checks.

---

## 10. Decisions needed from you

1. **Legal home and governance.** A private company, a public-private partnership with a government entity (Egypt's model: NAFEZA is run by MTS, 80% government-owned), or a private operator licensed or designated by KGAC or MOCI.
2. **Launch wedge.** Decided 2026-09-30: the free, email-native **Broker Desk** for all modes and origins (05 §2). Corridor plug-ins, including Saudi, come later.
3. **Public anchoring.** On (recommended for trust and verifiability) or off (government-only tenants).
4. **Hosting.** No hyperscaler region is live in Kuwait yet. Choose between CITRA-licensed local clouds (Ooredoo, LEAN Services, Huawei Cloud) or a hyperscaler on-premises extension (AWS Outposts, Azure Stack HCI).
5. **Build vs partner for components.** KYB provider, payment provider, AI document extraction, TSA/HSM.
