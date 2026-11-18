# 10: What to add once we have a relationship with customs

Written 2026-10-01. The question: **assuming some relationship with Kuwait Customs (KGAC), what do we need to add, and what can we add in the next 6–12 months, to make Sila better, closer to what CargoX gives governments, and of much more value to customs and government?**

It builds on the CargoX study (01, 02, 08; notes 01–12), the customs product (06), the platform (07), the financial model (09), the Kuwait notes (13, 14) and a review of the customs workspace in the prototype (`web/src`). Every code reference below was checked by hand.

**Relationship levels** used throughout:
- **L1, pilot letter or MoU.** One post and one lane. Named officers have Sila accounts. Traders share by consent. No change to MicroClear, no cost to KGAC.
- **L2, data agreement.** Sila sends structured pre-arrival data to KGAC, and KGAC (through GCS) sends back declaration numbers, status and release times. MicroClear's decision logic is untouched.
- **L3, formal recognition.** A KGAC instruction recognises Sila: a pre-arrival filing for sea and air, an accredited channel with a fast lane, or electronic delivery orders accepted for release.

"This stage" means L1 now, moving towards L2 within twelve months. L3 is prepared for, not built.

---

## 1. The answer in brief

**What CargoX has with governments that we lack is not features. It is four things that each came with a signed agreement:**
1. a formal instrument with the authority;
2. a reference number the authority recognises (Egypt's ACID, Abu Dhabi's filing number);
3. a verified foreign sender, independently checked;
4. data delivered in the authority's own format, with decisions coming back.

We should match all four, in Kuwait's way, over the next twelve months.

**Where we are already ahead of CargoX** is the officer side: a customs workspace with roles and posts, free checks on every document that customs can see, questions on the record, and public verification. CargoX gives authorities a company flag and three buttons (07 §2). We should turn that lead into something KGAC can measure.

**Add, in this order:**

| # | Addition | Serves | Level | When |
|---|---|---|---|---|
| 1 | **Pilot charter for one lane**, with an agreement record in the product that governs every claim we make about KGAC | Aligned | L1 | Months 0–2 |
| 2 | **Kuwait production hosting and KGAC-controlled officer accounts** (the prototype has no backend) | Better | L1 | Months 0–6 |
| 3 | **A verifiable check report** attached to the declaration, with real fingerprints and phone scan-to-verify | More value | None to build, L1 to rely on | Months 3–6 |
| 4 | **A Sila reference keyed to KGAC's own identifiers**, plus the broker licence | Aligned | L1 | Months 1–4 |
| 5 | **A lane that KGAC configures**: its post, its checklist, its notice window, and a daily arrivals list | More value | L1 | Months 1–6 |
| 6 | **Evidence KGAC owns**: a baseline measured before go-live, an outcome record per file, monthly KPIs and an integrity brief on live data | More value | L1 | Months 1–8 |
| 7 | **Revenue and integrity checks**: the 12-digit GCC tariff, reused and near-duplicate invoices, customs value totals, sanctions screening | More value | None | Months 4–9 |
| 8 | **Independent verification of foreign exporters** | Aligned | None | Months 3–9 |
| 9 | **A structured pre-arrival dataset in the WCO Data Model**, a channel simulator and a data annex ready to sign | Aligned, more value | Built before L2 | Months 3–12 |

**Start three long-lead tracks now**: PACI Mobile ID signing, an ISO 27001 programme with an NBCC gap map, and a partner conversation with GCS/Makhazen, which runs MicroClear and every machine channel into it.

**Fix four things this week** (§7): our product and public site promise things KGAC has not agreed to, including a "green line in MicroClear".

**Why this matters.** It lines Sila up with what KGAC told the WCO Council in June 2026 it wants: "pre-clearance, automation of customs procedures, enhanced risk management and smart targeting, and expansion of information-sharing" (note 14 §1.1 [I12]). The evidence it produces is what moves L1 to L2, and is the only honest case for L3.

---

## 2. CargoX and Sila, side by side, for governments

| Capability | CargoX | Sila today | Gap and addition |
|---|---|---|---|
| **Formal instrument** | Authorised gateway for Egypt's NAFEZA (2021). Cooperation agreement with Abu Dhabi Customs (2023, live Oct 2024). Terms undisclosed (note 04 §2.3, §3.1; note 11 §6) | None | Pilot charter (A1) |
| **Legal basis for volume** | Egypt's Customs Law 207 makes advance cargo information compulsory, and CargoX is the exporters' channel (note 04 §3.1) | Voluntary sharing with the importer's consent | Earned with evidence (A6), then L3 |
| **Sandbox for the authority** | A "laboratory with all the accounts" given to MTS before Egypt decided; a customs demo tenant (note 11 §6.1) | The public prototype | Training tenant (A2) |
| **Reference the authority recognises** | NAFEZA issues a 19-digit ACID before shipment; ADC allocates a filing number; re-filing under the same reference, no recall (note 04 §2.3.2, §3.4, §3.10) | A Sila file ID, plus the B/L, AWB, CMR, DO and declaration numbers the broker types | KGAC-keyed reference (A4), KGAC-issued at L3 |
| **Authority defines the documents** | Egypt's permitted document types; ADC's checklist per party (note 04 §3.6) | Sila's checklist from published rules, labelled indicative | KGAC-approved lane checklist (A5); KGAC's restriction table (B1) |
| **Verified foreign sender** | Bank-wire payee match plus a Dun & Bradstreet check; yearly re-verification; Egypt refuses ACIDs to unverified exporters since Feb 2022 (note 04 §3.2–3.3) | Kuwaiti company papers verified; foreign suppliers vouched for by the Kuwaiti buyer (08 §2.3) | Exporter KYB (A8) |
| **Validation against the authority's rules** | NAFEZA validates the structured invoice live, line by line (note 04 §3.7) | Six checks on Sila's own data; HS codes checked for format only (`lib/sila/engine.ts`) | Tariff, value and duplicate checks (A7); restriction table (B1) |
| **Structured data to the authority** | Structured invoice to NAFEZA; a 162-node CUSCAR message to the UAE's NAIC over EDIFACT (note 10 §3.3) | None: the broker re-keys from the declaration sheet | WCO Data Model dataset and simulator (B2) |
| **Decisions mirrored back** | ADC approvals, rejections and payment; NAIC load / do-not-load / RFI (note 04 §2.3.3; note 10 §3.3) | An outcome the broker types as free text | Outcome record (A6), then the feed (B3) |
| **Officer workspace** | An `is_authority` company flag and three actions; no officer roles or posts (07 §2) | Officer and head roles, posts, a pre-arrival queue, look-up, questions that become checklist items, a signed review, an access log | **Ahead.** Make it real (A2, A5) |
| **Checks customs can see** | A paid AI pre-check (US$15) returned to the filer only (note 04 §3.8) | Free checks on every document, visible on the shared file | **Ahead.** Extend (A7) |
| **Verification** | Audit-log PDFs with block-explorer QR codes; no public verify page (02 §4) | Public verify by number; the scan is simulated and fingerprints are not content hashes (`lib/sila/store.ts:156`) | **Ahead in design.** Make it real (A3) |
| **Analytics for the authority** | Filing statistics with CSV export (note 10 §3.2) | An integrity brief that mixes seeded numbers with live counts (`app/customs/brief/page.tsx:13, 34`) | Brief on live data (A6) |
| **Other agencies** | ADC routes filings to approving authorities, set from the government side (note 04 §2.3.2) | Agencies appear only as checklist items | Restriction table (B1); one agency read-only (A10) |
| **Declaration front end** | In Abu Dhabi, CargoX files the declaration and duty is paid from the trader's ADC account (note 04 §2.3.2) | A copy-ready sheet the licensed broker keys into MicroClear | L3, the Abu Dhabi template (C4) |
| **Pre-load security filing, corridors** | Certified UAE MPCI provider; an Abu Dhabi–Shanghai corridor MoU (note 04 §2.4; note 11 §6.3) | None | Not now (§6) |
| **Security and hosting** | ISO 27001:2022 (issued Dec 2023, so due for renewal by Dec 2026); AWS Frankfurt (note 02; 02 §6) | Browser storage only; Kuwait hosting described, not built | Kuwait production tier, dossier, ISO 27001 programme (P1, P2) |
| **Money for the state** | Collects Egypt's ACI fee (about US$175 per shipment, paid by the exporter) (note 04 §3.13) | None | Not now (§6) |

**Reading the table.** CargoX wins on the government agreement and on everything that rides on it: the reference, the verified sender, the machine channel and the money. Sila wins on what an officer does all day. Our twelve months should close the first gap without losing the second.

---

## 3. What the relationship realistically unlocks

| | L1: pilot letter or MoU | L2: data agreement | L3: formal recognition |
|---|---|---|---|
| **KGAC gives** | Written consent, which Law 20/2014 Art. 4 requires before any government body deals electronically (note 13 §2.4). Named officers, one lane, KPI definitions, monthly lane totals, approval of the lane's checklist | A data-sharing annex with a technical schedule; classification of its own data under NCSC Decision 1/2025 | A customs instruction, as with 50/2003 Art. 17 (electronic attachments) and 24/2026 (land pre-clearance) |
| **Who else must agree** | Nobody strictly. Brief GCS/Makhazen early as a partner | GCS/Makhazen, which runs MicroClear and its integration channels. NCSC. Any agency whose data flows | KPA for release documents; the Council of Ministers for a designated register; each agency for e-permits |
| **What Sila must have** | Kuwait hosting before officers see real data; access logs and need-to-know access (Executive Regulations Arts 3–4) | A CITRA-licensed host, the security dossier and a tested adapter | Published L1 and L2 results, an open accreditation standard, protected signatures |
| **Precedent** | KGAC signed the UAE–Kuwait Virtual Trade Corridor MoU with Maqta (AD Ports) in Apr 2022 (note 12 §5.5) | Express couriers already file through "direct automated system linkage", and shipping agents exchange data through GCS's channels (note 14 §1.3–1.4) | Egypt's ACI mandate; Abu Dhabi's declaration channel |
| **Realistic by Oct 2027** | Yes | The agreement and the simulator, yes; go-live probably after month 12 | No. Prepare the evidence |

**What a post can and cannot promise at L1.** The lane colour comes out of MicroClear's selectivity, and risk management sits within GCS's contract scope (note 13 §6.2 [K39]). A post can commit to priority handling it delivers itself: shared files reviewed first, questions asked before arrival, documents audited earlier. A true MicroClear fast lane is an L2 request made together with GCS. 09's Gate 1 ("a signed KGAC pilot that commits a fast lane") should be read that way.

**The competition for the same slot.** Maqta's corridor MoU already covers "pre-arrival data sharing, cross-validation, pre-clearance, fast lanes for perishables" for UAE–Kuwait trade (note 12 §5.5). The GCC customs link (live Jan 2026) and the Saudi–Kuwait pre-arrival link (due end-2026) carry GCC-origin data for free (note 14 §1.5). Our case to KGAC is the trade those links do not cover: non-GCC origin, every mode, with verified documents rather than declarations alone.

---

## 4. The additions

Each entry says what it is, why customs cares, how it relates to CargoX, and what it needs. Effort: **S** weeks, **M** one to three months, **L** three to six months, **XL** six months or more with outside parties.

### 4.1 Now: L1, no integration

**A1. Pilot charter and agreement record.** *Aligned.* L1 · S · 2 months.
- A ready-to-sign letter for one post and one lane, drafted with Kuwaiti counsel. It covers:
  - the named officers, need-to-know access and access logging;
  - trader consent, and the foreign exporter's own terms in the request-link flow;
  - KPI definitions and a baseline that KGAC measures;
  - a coverage target;
  - KGAC's right to audit, data kept in Kuwait, data returned and deleted on exit, and a breach-notification window;
  - non-exclusivity, an open accreditation standard and publicity terms;
  - no fee and no IT change, so no tender is triggered (Law 49/2016).
- In the product, a per-post agreement record (signatory, scope, officers, dates, the exact incentive wording) controls every claim Sila shows about KGAC.
- *Customs value:* a pilot KGAC can sign in weeks, with no tender, no GCS change and legal cover for its officers.
- *CargoX:* every CargoX government flow rests on a signed instrument (note 04 §3.1; note 11 §6). Ours is explicit and under Kuwaiti law.
- *Needs:* a KGAC signatory (the DG or the Deputy for Ports, unconfirmed), counsel, design-partner brokers on the lane.

**A2. Training tenant.** *Better.* L1 · S · 1–2 months.
- A separate KGAC tenant with sample files for the chosen post and an Arabic officer guide.
- *Customs value:* officers learn the workspace before production exists, and KGAC IT can inspect it. Because it holds no real trader data, it is the only lawful way officers can use Sila before Kuwait hosting is live.
- *CargoX:* the MTS "laboratory" and the customs demo tenant (note 11 §6.1).

**A3. Verifiable check report.** *More value; beyond CargoX.* No relationship to build, L1 to rely on · M · 3–6 months.
- Real SHA-256 fingerprints of the stored files. Today they hash the name, size and ID (`lib/sila/store.ts:156`).
- The check report (`CHECKREP`, defined in `lib/sila/library.ts:231` but never created) becomes a registered document:
  - rendered Arabic-first as PDF/A;
  - sealed and time-stamped by two RFC 3161 services;
  - printed with a real QR code to Sila Verify.
- Brokers attach it to the declaration through the electronic-attachment route that Instruction 50/2003 Art. 17 already requires.
- Officers scan it with a phone, using a web app with no install. The hash-chained ledger is anchored daily (today `anchored` is always false, `lib/sila/engine.ts:285`).
- *Customs value:* an auditor in the MicroClear inbox or an inspector at the yard confirms in seconds that the pack is what the verified sender submitted, unaltered, and what the checks found. It answers the core problem: officers cannot verify scans (06 §2).
- *Limits:* foreign time-stamps persuade, but carry no legal presumption without a licensed Kuwaiti provider, and none exists (note 14 §9). Never call it court-proof.

**A4. A Sila reference keyed to KGAC identifiers.** *Aligned.* L1 · S · 3 months.
- One reference printed on the declaration sheet and the check report.
- Pre-arrival keys: B/L, AWB or CMR; container and plate; invoice; the importer's CR and import licence; on land, the Instruction 24/2026 pre-clearance number.
- Matching keys, which exist only after arrival: the MRN, the DO and the temporary and final declaration numbers.
- Add the broker licence as a company paper (today `PAPER_TYPES` holds only CR, IL and SIG, `lib/sila/catalog.ts:11`), checked against the licensed-broker list on eServices.
- Add vessel IMO number and voyage, seal numbers, and check-digit validation for IMO and container numbers.
- Shared versions stay immutable and later ones supersede, as CargoX re-files under the same ACID with no recall.
- *Customs value:* one look-up takes an officer from any declaration, B/L, container or plate to the pack the trader stands behind.
- *CargoX:* ACID and ADC filing numbers. Ours stays a "reference", not a "filing", until KGAC recognises it (C1).

**A5. A lane KGAC configures, with a daily arrivals list.** *More value.* L1 · S, then M · 2–6 months.
- Posts become configuration, replacing the hard-coded pilot flag on Shuwaikh (`lib/sila/catalog.ts:62`). Each post records its pilot status, notice window, checklist version, KPIs and dates.
- The head approves the lane's checklist with a signed action, so the lane is KGAC's, not Sila's (07 §5.2).
- Choose the lane in months 0–2 after mapping both candidates:
  - land at Nuwaiseeb, where Instruction 24/2026 already exists, but it matters whether Saudi first-entry clearance already supplies the data;
  - air at the airport, which needs the DGCA's role and the release-note issuer mapped.
- If land is chosen, add the pre-clearance number to look-up, its 30-day expiry, a "cleared at a GCC first point of entry" field and the driver.
- A per-post, per-officer arrivals list (tomorrow's and this week's shared arrivals, open problems, unanswered questions), in the app and as a shift-start e-mail carrying counts and a link only.
- With KGAC's agreement, offer the same list to GCS for planning at its inspection yards (note 14 §1.1).
- *Customs value:* the post plans examinations a day ahead. KGAC owns the rules for its lane.

**A6. Evidence KGAC owns.** *More value; beyond CargoX.* L1 · M · 4–8 months, baseline in months 1–3.
- A baseline on the chosen lane measured by KGAC before go-live, plus a comparison set from the same brokers' unshared declarations.
- A structured, audited outcome record per file, holding only what brokers legitimately see:
  - MRN and declaration numbers;
  - arrival, lodged, audited and released times;
  - the status shown, and the duty paid.
- Per-file inspection findings come later through the L2 feed. Typed into a private host, they would bring enforcement data under CITRA and NCSC rules early.
- Monthly lane totals from KGAC as the denominator.
- The integrity brief rebuilt on live data. First remove the seeded constants (`app/customs/brief/page.tsx:13, 34`). Then show problems by check, HS chapter and origin; invoice gaps; duplicates; unverified issuers; screening results; days of notice.
- Minimum cell sizes, issuers named only with consent. Delivered monthly as a sealed PDF and CSV to the risk unit.
- *Customs value:* KGAC judges the pilot in its own numbers and decides on L2 from evidence it trusts. Without this, the pilot cannot make its own case.
- *CargoX:* statistics and CSV only; its Egypt results (release time from 29 to 6 days) are marketing claims under a mandate (07 §8.1).

**A7. Revenue and integrity checks.** *More value; beyond CargoX.* None · M · 4–9 months.
- **Tariff.** HS codes validated against the 12-digit GCC tariff in force since 1 Jan 2025 (note 13 §6.1), not just their format. Also check that the codes fit the goods described.
- **Reused invoices.** Matching beyond exact numbers:
  - the same supplier, amount and date window;
  - near-identical lines;
  - one invoice on several files or for several importers.

  The result shows that a match exists, never the other trader's file.
- **Customs value totals.** Freight, insurance and currency taken from their documents, built up to CIF by Incoterm, with a related-party flag. Totals now; line by line at L2 (B4). KGAC confirms its valuation basis and exchange-rate source.
- **Sanctions screening.**
  - Exporter, consignee, notify party, forwarder, carrier and vessel are screened against the UN consolidated list and Kuwait's designations (Law 106/2013 as amended by DL 76/2025), with human review of Arabic transliteration.
  - Confirmed matches follow a protocol written by counsel. Art. 33 bis fines violations at KD 10,000–500,000 each (note 13 §7.3), so Sila stops serving a confirmed designated party and escalates to the KGAC contact named in the charter.
- *Customs value:* undervaluation, dual invoicing and duplicate-financing signals, and consistent screening while Kuwait is in FATF enhanced follow-up. These feed MicroClear's price valuation; they do not compete with it. Every output stays advisory.

**A8. Independent verification of foreign exporters.** *Aligned.* None · M · 6 months; contract the provider now.
- A KYB provider:
  - a registry extract and a Dun & Bradstreet-type match;
  - bank-account ownership by micro-deposit or bank letter (we charge exporters nothing, so CargoX's first-payment check has nothing to rely on);
  - yearly re-verification, and change control that voids verification when the name, address or registration number changes.
- The check report then states "independently verified exporter" as a fact. An exporter history for officers comes later, under the exporter's own consent.
- *Customs value:* documents from a verified foreign source, the property that makes CargoX valuable to Egypt's customs.
- *Risk:* a verified identity does not make a document true, and officers must be told so.

**A9. PACI Mobile ID signing.** *Better.* PACI's permission, not KGAC's · M · 9 months or more. Apply now.
- Start with the broker's approval and the importer's signatory, linked to the KCCI signature-authentication record already modelled as company paper SIG.
- *Customs value:* signatures in the form KGAC is most likely to prescribe if it recognises submissions (Law 20/2014 Arts 18–19, 27), and an answer to the "valid signature authentication" item on KGAC's document list (note 14 §1.3).

**A10. Stretch, months 9–12.**

| Item | What | Customs value |
|---|---|---|
| Origin and certificate checks | Legalisation present on the CoO; line origin agrees with the CoO; certificate and permit numbers valid at arrival; the DO valid; verification at the issuer where one agrees (MOCI's licence barcode, KUCAS certificates with PAI) | False origin and expired permits caught before filing |
| One partner agency, read-only | PAFN or PAI sees shared files carrying its HS codes and asks questions in the file. Approval stays in MicroClear's agency login. Needs the agency's own Art. 4 consent | Regulated shipments seen before the declaration exists, as KPA coordinated with MOH, PAFN, PAI and EPA during the 2026 crisis (note 14 §0.1) |
| Risk-analyst role | Read-only across posts, with an audited "share with a named analyst" action; no case management | Leads the risk unit loads into MicroClear's selectivity itself |

### 4.2 With a data agreement: L2

**B1. KGAC's restriction table.** *Aligned.* Asked for at L1; L2 if GCS must extract it · S once received.
- MicroClear configures, for each HS code, the approving agency and the permit required (note 13 §6.2 [K45]).
- With that table, the checklist's agency layer and the "restricted goods" flags follow KGAC's own rules, not our reading of published rules. Until then the mapping stays labelled indicative.

**B2. WCO Data Model dataset, simulator and technical schedule.** *Aligned, more value.* Built before L2 · L · 9–12 months.
- One JSON mapping of the shared file to WCO Data Model 4.3, which added JSON tags in Jul 2026 (note 12 §2.6). It carries 12-digit HS codes, document references and fingerprints.
- The return messages Sila accepts: declaration numbers, status, lane, inspection result and release.
- A simulator of the KGAC channel; signed payloads and receipts.
- EDIFACT or SFTP variants only when GCS names its format, since KGAC publishes none (note 14 §1.4).
- *Customs value:* advance data in an international standard that MicroClear, a successor system after the 2030 contract end, or the GCC platform can all reuse (note 14 §1.6). L2 becomes configuration rather than a project, and GCS can cost it against a precise specification.
- *CargoX:* its EDIFACT gateway to the UAE's NAIC (CUSCAR out, CUSRES back) and its ACI simulator (note 10 §3.3; 02 §3).

**B3. Data-sharing annex and read-only feed.** *Aligned, more value.* L2 · M for us; others set the pace · probably after month 12.
- Open the conversation with KGAC and GCS together in months 1–2. The annex has two legs:
  - **(a) KGAC to Sila:** declarations matching shared files (by B/L, AWB, CMR or declaration number), with status, lane, inspection outcome and release time, plus monthly totals. First as a daily file, then as an API.
  - **(b) Sila to KGAC:** the B2 dataset, including a daily pre-arrival file for the post's risk desk.
- *Customs value:* outcomes and KPIs come from KGAC's own data, inspection findings arrive under KGAC's classification, and nothing in MicroClear's decision logic changes.
- *Risk:* GCS may refuse, delay or price the channel out of reach. Its relationship with KGAC has been litigated (09 §6.1).

**B4. Line-level value reconciliation.** L2 · M · after B3.
- Declared lines compared with the exporter-signed invoice lines per HS code, building a register of gaps by heading, origin and supplier.
- *Customs value:* an undervaluation signal at the line where duty is assessed.

### 4.3 With formal recognition: L3, prepare only

| Item | What it would be | Who decides | What the 12 months prepare |
|---|---|---|---|
| **C1. Recognised pre-arrival filing, sea and air** | The Sila reference becomes a filing with agreed states and amendment codes, or KGAC issues its own number, as NAFEZA issues the ACID | KGAC, by an instruction extending 24/2026 | A4, A6 |
| **C2. Lane requirement and accreditation** | Egypt's route without exclusivity: an open standard any channel can meet | KGAC; the GCC Customs Union for region-wide duties | The KPI record; draft accreditation criteria |
| **C3. Agency e-permits** | Permits issued as electronic records (Law 20/2014 Arts 26–27) | Each agency | A10 |
| **C4. Declarations through Sila** | The Abu Dhabi template: Sila creates the declaration from verified data and sends it through a granted channel, as couriers already do (06 §4b) | KGAC and GCS | B2, B3 |
| **C5. e-DOs for release; a designated register** | Delivery orders or eBL surrender accepted without the paper original; a register under DL 148/2025 Art. 3 | KPA; the Council of Ministers | A separate stage-3 track with willing shipping agents (note 14 §2.4) |

---

## 5. Prerequisites to start now

These gate everything that puts real officers or real data on Sila.

| # | Prerequisite | What it involves | Gates |
|---|---|---|---|
| **P1** | Kuwait production tier (XL) | Production at a CITRA-licensed Kuwaiti provider (LEAN, Ooredoo or Huawei; note 14 §8.2), disaster recovery at a second Kuwaiti site. Per-tenant keys in an HSM, immutable audit logs, passkey MFA, signed webhooks, published availability targets. AI document reading for customs-shared files runs in Kuwait. No hyperscaler region to wait for (note 14 §8.1) | A3, A5, A6, all of L2 |
| **P2** | Security dossier | An NBCC gap map (Decision 2/2026, compliance due about Oct 2027), an independent penetration test, an ISO 27001 programme with its stage-1 audit inside 12 months, incident response, a vendor-onboarding kit. Under Decision 1/2025 KGAC classifies its own data; Sila supplies inputs and asks, through KGAC, whether it is itself a "designated" entity (note 13 §5.1) | KGAC IT approval, L2 |
| **P3** | Legal instruments | The charter, trader and exporter consent terms, the sanctions protocol, a draft data annex, an opinion on whether Law 20/2014 Art. 10's storage licence applies (note 13 §2.4) | A1, A7, A8, B3 |
| **P4** | Long-lead contracts | PACI permission and SDK; two RFC 3161 time-stamp services and an organisation-seal certificate; a KYB provider; sanctions list feeds; a machine-readable GCC tariff | A3, A7–A9 |
| **P5** | A real offer to GCS/Makhazen | The arrivals list for its yards and K9 deployment, and signals for the risk scope it holds. Also a named contact at ICS/Agility Global, which owns the MicroClear software | B1, B3 |
| **P6** | People | A security lead; an Arabic-speaking government-relations lead who owns the KGAC and GCS conversations; Kuwaiti counsel; a KYB review function | Everything |

---

## 6. What we will not copy from CargoX, and why

| Not now | Why |
|---|---|
| Per-filing fees on exporters (Egypt's US$175) | Egypt's fee works only under the Law 207 mandate. Charging before value exists contradicts 05 §6, and any paid service to KGAC means a tender (Law 49/2016). The caveat: 09 finds Kuwait repays its investment only with a sole-channel mandate or high core fees, so the twelve months must build the evidence for an open, per-lane requirement. Whether to seek sole accreditation is a later, explicit decision |
| Collecting duty or fees for the state | Duty is paid by KNET against the broker's payment request (note 14 §1.2). Collecting it brings CBK licensing and a tender |
| Filing declarations into MicroClear | Only licensed brokers may declare, and there is no channel without a GCS grant (note 14 §1.6). This is the L3 Abu Dhabi template (C4) |
| Lanes or risk scores that decide | The decision belongs to KGAC in MicroClear; risk management sits in GCS's scope. Sorting the review queue by flags is fine |
| Blockchain tokens per document | CargoX pays about US$4M a year for it, and users sign a server hash blind (02 §4). Time-stamps plus daily anchoring prove integrity and time |
| A paid pre-check | Free checks that customs can see are our advantage. CargoX's paid pre-check never reaches customs |
| Pre-load security filing (MPCI) and corridors | Kuwait has no pre-load rule. The GCC and Saudi links already carry GCC data, and Maqta holds the UAE–Kuwait corridor MoU. Even CargoX's corridor is an MoU |
| Scraping or automating MicroClear's portals | Unauthorised and fragile; Law 63/2015 aggravates penalties for offences against government systems. The first incident would end the relationship |
| Cross-trader price benchmarks or trusted-trader scores | The consent basis for using one trader's data against another's is open (07 §12 q4), and no live national AEO with real benefits is evidenced. Voluntary selection makes Sila users look compliant by construction. The data is kept for later |
| Processing customs-shared data abroad | Needs NCSC's prior approval under Decision 1/2025 |

---

## 7. Fix this week: claims ahead of the relationship

A customs director would spot these first. All four were checked in the code.

**Status, 1 Oct 2026: all four fixed.** The "green line" is gone from the shipment file and from the new-shipment form;
the head's role reads "the post's numbers, the integrity brief and each officer's activity"; the public customs page no
longer promises permits before arrival or certificates verified at the issuer, and its check report is now the
broker's filing package (`/broker/package/`, page 1); the integrity brief counts only the files shared with the post,
week by week, with no sample history.

| Where | What it says | Fix |
|---|---|---|
| The trader's shipment file (`components/sila/file-view.tsx:87`) | After review: "Prioritised in MicroClear (green line)" | Remove until a signed agreement commits it; say "Reviewed before arrival" only |
| The customs officers page (`app/customs/officers/page.tsx`) | The head "adds officers and controls access" | Keep only once A5 exists; until then describe it as planned |
| The public customs page (`app/solutions/government/page.tsx`) | "Sila Verify and check reports" available today on every declaration; agencies "issue permits before arrival"; certificates of origin from MOCI and KCCI "verified where they are issued" | Check reports are A3, not live. Permits are an L3 step. MOCI certifies Kuwaiti exports, and no KCCI electronic CoO was found (note 13 §6.5), so drop that line |
| The integrity brief (`app/customs/brief/page.tsx:13, 34`) | Seeded weekly history and base counts mixed with live counts | Show live counts only before any KGAC demonstration |

---

## 8. Twelve months, and how to tell customs is getting value

| Quarter | Do | Milestone |
|---|---|---|
| **Q4 2026** (months 0–3) | Fix §7. Map both lanes and choose. Table the charter. Training tenant for named officers. Meet GCS as a partner and open the L2 conversation. Sign hosting, time-stamp, KYB and sanctions-list contracts; apply to PACI. Broker licence, transport fields and the KGAC-keyed reference. KGAC starts its baseline | Charter signed, lane chosen, baseline running |
| **Q1 2027** (months 3–6) | Production in two Kuwaiti sites and a penetration test. Officer accounts with MFA, post assignment and access-log export; the arrivals list. The sealed check report, real fingerprints and phone scanning. Lane configuration with the head-approved checklist. Sanctions screening in review mode. Start the WCO mapping; ask for the restriction table | Real officers on real files on the lane, hosted in Kuwait |
| **Q2 2027** (months 6–9) | Outcome record and the first monthly KPI report. The integrity brief on live data, monthly to the risk unit. Tariff, duplicate and value checks. Exporter KYB. Simulator tests; the technical schedule tabled with KGAC and GCS | First KPI report KGAC can check against its own baseline |
| **Q3 2027** (months 9–12) | Six-month review with KGAC: L2 annex, a second lane, the coverage target. ISO 27001 stage-1 audit; close NBCC gaps. PACI signing if permitted. Stretch items | L2 annex signed or scheduled |

**Metrics**, each published with its method and a note on selection bias, and evaluated by KGAC:

| Metric | Definition |
|---|---|
| Coverage | Share of the lane's declarations with a shared Sila file, against the charter's target (Sila files ÷ KGAC's monthly totals) |
| Days of notice | Median days from first share to arrival |
| Reviewed before arrival | Share of shared files an officer reviewed before the goods arrived |
| Problems caught before filing | Per 100 files, and the share corrected before the declaration |
| Questions resolved before arrival | Count, share and median time to answer |
| Release time | Lodged to released and arrival to released, against KGAC's baseline and against the same brokers' unshared declarations |
| Verification in use | Officer verifications per week; share of the lane's declarations with a check report attached (KGAC sample); mismatches found |
| Examination hit rate | Files Sila flagged against files it did not (KGAC aggregates at L1, per file at L2) |
| Valuation | Invoice gaps recorded, and the duty difference KGAC attributes to them |
| Officer adoption | Weekly active officers ÷ named officers |

---

## 9. Questions to settle with KGAC

1. Who signs a pilot letter, and who issues instructions? What is the risk unit called?
2. Land or air for the first lane? On land, does the GCC link already deliver data on goods cleared at a Saudi first point of entry? Will Instruction 24/2026 extend to sea or air?
3. What priority handling can the post commit to, and does a MicroClear fast lane need a selectivity change through GCS?
4. Will KGAC measure a baseline, and supply monthly lane totals and outcome aggregates?
5. Does officer use of trader-shared data on a private platform bring NCSC classification, or "designated entity" status for Sila?
6. May traders see "viewed by customs"? What consent basis does KGAC want for aggregate briefs? Is enrolment by broker acceptable?
7. Can officer workstations and phones open Sila Verify and scan QR codes?
8. What valuation basis and exchange-rate source does KGAC use?
9. Will KGAC share its per-HS restriction table, and must GCS extract it?
10. Who receives confirmed sanctions matches, and what is the route to the FIU?
11. Should GCS sit at the table from the start? What is the status of the Maqta corridor MoU, and will there be one accredited channel or several?
12. What may Sila and KGAC say publicly about the pilot?
