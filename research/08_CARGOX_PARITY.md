# 08 — Parity with CargoX: what they do, where we stand, what we build, what we leave

Written 2026-10-01, after a fresh pass over cargox.io (live, 1 Oct 2026) and the full research corpus: note 01 (every product and solution page), the price-list catalogue (01 §9), the eBL state machine (01 §7), filings (notes 04, 10), the company and trust pages (note 02), the Kuwait legal notes (13) and the integration landscape (14). The question it answers: **is Sila up to par with CargoX on concept, and if not, what do we do about each gap?**

Decision labels used below:
- **Now**: in the platform and on the public site today.
- **Stage 2 / 3 / 4**: the north-star stages (05): 2 data, 3 flow, 4 core.
- **Not doing**: a deliberate choice, with the reason.
- **Beyond**: something Sila does that CargoX doesn't.

---

## 1. The short answer

**On concept, Sila is narrower than CargoX in six places and deeper in six others.**

CargoX is a **global document-transfer network**: any verified company sends any of 63 typed documents to any other, title documents (eBLs) move with control on a public ledger, and the same engine is configured into government filing gateways (Egypt ACI, UAE MPCI, Abu Dhabi), a bank API and customs-to-customs corridors (01 §1, §4–§11).

Sila is a **Kuwaiti shipment file**: every import gets Kuwait's checklist, every party submits into one file, every document is checked on arrival, the broker gets the declaration sheet and customs sees the file before arrival (07).

Where CargoX is ahead, and must not stay ahead:
1. **Document breadth.** 63 typed documents in three handling classes (01 §9.1). We had 25, all tied to the checklist, and no way to move a document outside it.
2. **Electronic bills of lading.** Carrier-issued eBLs, title and possession tracked separately, endorsement, surrender for delivery, telex, amendment, switch to paper, interoperability with other eBL platforms under DCSA, IG P&I approval (01 §6–§7). We had none.
3. **Document creation.** Structured eBLs to DCSA 3.0, BIMCO and FIATA templates, house B/L templates (01 §5.1, §6.3). We read documents; we don't author them.
4. **Trade finance.** eLCs (UCP 600/eUCP), bills of exchange, promissory notes, eBL as collateral, escrow, a bank API (01 §10.2; 01 spec §8).
5. **Multi-country government gateways and corridors.** Egypt, UAE, Abu Dhabi, Uganda, Abu Dhabi–Shanghai (01 §11).
6. **Network and attestations.** 180k+ companies (self-reported), ISO 27001, IG P&I approval, an MLETR statement of assurance, 12 UI languages (01 §3, §13).

Where Sila is ahead, and should say so loudly:
1. **The shipment file and Kuwait's checklist.** CargoX has no shipment object (07 §2).
2. **Free checks on every document.** CargoX checks nothing unless you pay for a pre-check (note 04 §3.1).
3. **The broker's declaration sheet.** Declaration data built from checked documents, in MicroClear order.
4. **A customs workspace with roles**, a pre-arrival lane and a monthly integrity brief. CargoX gives authorities three buttons (07 §2).
5. **Public verification** by QR, number or file. CargoX has an audit log, not a public verify page.
6. **Sovereignty.** Arabic-first, hosted in Kuwait, no public blockchain, Kuwaiti identifiers (CR, import licence, broker licence, KCCI signatory, PACI Mobile ID).

**Verdict.** To be "not less than CargoX", Sila must match points 1–3 in concept now (breadth, eBL, creation) and show 4–5 as the plan. Point 6 is earned over time, not claimed. This note says how.

---

## 2. Capability by capability

### 2.1 Core document engine

| CargoX capability (source) | Sila today | Decision |
|---|---|---|
| Send any typed document to any verified company (envelopes; 01 §4.2, spec §6.2) | Documents only into a checklist slot | **Now:** "Add a document" to any shipment file, any type from the library, signed and fingerprinted like the rest. Sila keeps the file as the container instead of envelopes: every document still belongs to a shipment |
| 63 document types in three blockchain classes (01 §9.1) | 25 types | **Now:** the library in §3, ~80 types in three Sila classes (title / read and checked / signed record) |
| Structured or unstructured documents (PDF, JSON, XML) (01 §9.3) | PDF/photo read by Sila | **Now** for upload and read. **Stage 2:** structured intake by API (JSON, DCSA, UN/EDIFACT) |
| Forward, return/reject, rescind/destroy, archive (01 §4.4 #14–16) | Return for correction (broker); new versions supersede | **Now:** keep. Rescind = withdraw a version (issuer, while unused). **Not doing:** "history deletion" for switch B/Ls; it contradicts an audit-first platform |
| Tags, folders, full-text search (01 §4.4 #9–10) | Search by file, number, company | **Stage 2:** full-text search across a company's files |
| Co-authoring, change tracking, in-platform messaging (01 §4.4 #6–7) | Questions inside the file (customs ↔ broker) | **Stage 2:** comments on any document, for every party on the file |
| Archive 10 years (01 §4.2) | Every version kept | **Now:** state 10-year retention in the trust page |
| Maker/checker, supervisors seal (01 §4.4 #4–5) | Clerk prepares, licensed broker signs | **Now** (brokers); **Stage 2** for trading companies (preparer/signatory already in the role model, 07 §3) |
| Per-user blockchain keys, gasless relay, ERC-721 tokens, IPFS (01 §4.3) | Signatures by passkey or PACI Mobile ID; hash-chained file ledger anchored on chain; a token per document per recipient and per eBL, signed by the company's key and relayed (ADR 0022) | **Done (6 October 2026):** the same tokens, inboxes, keys and gasless relay as CargoX, with readable EIP-712 signatures and no CXO; files stay in Sila, in Kuwait (research/24) |
| REST API, webhooks, OAuth client creation, affiliate model (01 §4.3, §12) | None | **Stage 2:** public API and webhooks (create shipment, submit document, read checklist, events). The site's API page says what is coming |
| 12 UI languages (01 §4.1) | Arabic and English | **Not doing** more for now. Kuwait's trade speaks Arabic and English; exporters get English |

### 2.2 Electronic bills of lading

| CargoX capability | Sila today | Decision |
|---|---|---|
| Carrier-issued master eBL via the carrier portal (HMM, Evergreen pilot) (01 §6.2) | None | **Now (concept):** an eBL arrives in the shipment file from the carrier's platform; the importer sees who holds title. **Stage 3:** live carrier connection (DCSA EBL_ISS) |
| House eBL (NVOCC templates) (01 §6.3) | None | **Stage 3** with forwarders |
| FIATA eFBL, BIMCO eBL (01 §6.4–6.5) | None | Library lists them as title documents; **Stage 3** for creation |
| Title and possession, endorse (to order, blank), transfer (01 §7.2) | None | **Now (concept):** title holder, endorsement chain, transfer to the next holder |
| Surrender for delivery / telex / amendment, switch to paper, void (01 §7.2) | None | **Now (concept):** surrender for delivery and switch to paper. Telex and amendment **Stage 3** |
| Interoperability: DCSA PINT 3.0, Control Tracking Registry, Standard Annex v2 (spec §7.4; note 12 §0.4) | None | **Stage 3:** join PINT so an eBL issued on any approved platform can move into Sila and back |
| IG P&I approval (01 §3; note 12 §0.3) | None | **Stage 3:** deemed approval needs (a) a governing law that recognises the eBL and (b) independent audit. Not claimable until then |

**Why eBL belongs in Sila's story now, not only at stage 3.** Kuwait's release chain is: the shipping agent issues the delivery order against the endorsed original B/L or sea waybill (note 14 §12). That is exactly where an eBL ends: surrender for delivery → delivery order. Sila already has the delivery order on the checklist. So the eBL is not a separate product for Sila; it is **the transport document of the shipment file, with title**. Legally (note 13 §3.2, §10): non-negotiable eBLs, sea waybills and electronic delivery orders are usable now under Law 20/2014 as amended by DL 148/2025; negotiable eBLs work under a rulebook with English law/ETDA and a switch-to-paper fallback; a Kuwaiti-law eBL needs a decree-law or a designated register under new Art. 3. Sila should offer itself as that register.

**Update (2 Oct 2026): Sila issues bills of lading itself** (research/13): the forwarder or the shipping line drafts it in Sila from the file, the shipper checks it, and it is issued as an eBL, a sea waybill or paper; the eBL is transferred, surrendered or amended in Sila. The phasing below is kept for the record; PINT and P&I approval remain production work.

**Phasing.** Now: show the eBL in the file with its title chain and surrender (the light post). Stage 2: read-only eBL status from the platform where it lives (holder, surrendered or not), keyed by B/L number. Stage 3: Sila as a PINT-connected eBL platform with control, rulebook and P&I approval.

### 2.3 Government and customs

| CargoX capability | Sila today | Decision |
|---|---|---|
| ACI gateway: importer gets a filing number, exporter files documents, customs approves/denies (Egypt; 01 §11.3) | Importer opens the file; exporter submits; customs sees the shared file before arrival; decision stays in MicroClear | **Now**, and deeper: checklist, checks, questions, review, green line. **Stage 2:** a KGAC pre-arrival mandate turns sharing into a filing |
| Pre-loading manifest filings (UAE MPCI; 01 §11.4) | None | **Not doing** as a product; Kuwait has no such mandate. If KGAC adopts one, it is a configuration of the shared file |
| Parallel multi-agency work, RFIs, amendments (01 §11.2) | Customs questions become checklist items for whoever owes them | **Now** for customs. **Stage 3:** other agencies (PAFN, PAAF, MOH, PAI, CITRA) see their own items |
| Registry of verified companies (bank + D&B) (01 §11.6) | KYB on CR, import licence, broker licence, KCCI signatory; foreign suppliers vouched by the Kuwaiti party | **Now.** **Stage 2:** an independent KYB provider for foreign suppliers |
| Digital trade corridors, customs-to-customs (01 §11.5) | None | **Stage 3:** GCC customs link, UAE–Kuwait, Saudi land link (note 12 §0.9) |
| Single window extension (01 §11.1) | The north star | **Stage 4** |
| Fees charged to traders, set by customs (01 §11.6) | Free for brokers and customs | **Not doing** per-filing fees now (05: value before payment) |

### 2.4 Finance and other industries

| CargoX capability | Decision |
|---|---|
| eLC issuance and presentation (UCP 600/eUCP) (01 §10.2) | **Stage 3.** Library lists the LC and its presentation documents. Banks join the file as a party: present the documents for an LC from the file |
| Bills of exchange, promissory notes (title class) | **Stage 3**, as title documents in the register |
| eBL as collateral; escrow (01 §10.2) | **Stage 3** (endorse to the bank; release back on payment) |
| Warehouse receipts (title class) | **Stage 3** with terminals and bonded warehouses |
| Guarantees of origin (energy) | **Not doing**: an energy-market instrument, not a trade-file document |
| Healthcare, travel, entertainment documents (01 §10.3) | **Not doing**: off-mission |

### 2.5 Trust, legal and company

| CargoX | Decision |
|---|---|
| ISO/IEC 27001:2022, security assessment, MLETR statement, IG P&I (01 §13) | **Stage 2–3** targets: ISO 27001, an independent security assessment, Kuwait-hosted infrastructure. The site states what we do (hosting, audit, signatures) and never claims a certificate we don't hold |
| Vendor-onboarding kit (company documents for procurement) (01 §13) | **Stage 2**, with a company page |
| Rulebook, freedom of contract, English law/ETDA for eBLs (01 §6.1, §6.3) | **Stage 3** rulebook; the legal stance is described on the eBL page now |
| Prepaid units, per-document fees (01 §14) | **Not doing**. Free for brokers and customs; paid features later (05) |
| Comedy videos, press kit, media | **Not doing** now |

---

## 3. The document library (the decision behind each type)

**Method.** Start from CargoX's full price-list catalogue (63 codes, 01 §9.1), add the types named only on their site (telex release, veterinary certificate, warranty, Mate's receipt, charter party, B/L copy; 01 §9.2), then add what Kuwait's clearance actually uses (note 13 §6.3–6.5; the RULES in the platform). Drop what doesn't belong in a shipment file. Each type gets one of three Sila handling classes:

- **Title document.** One holder at a time; endorse, transfer, surrender. Kept in Sila's register of control.
- **Read and checked.** Sila reads the data and cross-checks it against the rest of the file and Kuwait's rules.
- **Signed record.** Signed by a verified company, fingerprinted, versioned, verifiable by anyone.

### 3.1 Transport and title (CargoX: EBL, FIATABL, MAWB, HAWB, SWB, CIM, CMR, WR, AWBC, telex, BLC)
| Type | Class | Kuwait use |
|---|---|---|
| Bill of lading (paper, scanned original) | Read and checked | Checklist item for sea; the import-licence holder must be named (13 §6.3) |
| Electronic bill of lading (master, DCSA) | Title | Surrender for delivery → delivery order |
| House bill of lading / house eBL | Title | Forwarder-issued |
| FIATA multimodal bill of lading (FBL / eFBL) | Title | Through transport via Saudi ports (14 §116) |
| BIMCO bill of lading (bulk, CONGENBILL) | Title | Bulk cargo |
| Sea waybill | Read and checked | Non-negotiable; usable now under DL 148/2025 |
| Telex release | Signed record | Carrier's release instead of originals |
| Master air waybill / eAWB | Read and checked | Checklist item for air |
| House air waybill | Read and checked | Forwarder consolidations |
| Road consignment note (CMR / eCMR) | Read and checked | Checklist item for land |
| Rail consignment note (CIM / SMGS) | Signed record | Future GCC rail |
| Cargo manifest | Signed record | Filed by the shipping agent in MicroClear |
| Arrival notice | Signed record | Shipping agent → consignee |
| Delivery order | Read and checked | Checklist item; issued by the shipping agent against the B/L |
| Warehouse receipt | Title | Bonded warehouses, stage 3 |
| Booking request, booking confirmation, shipping instructions | Signed record | Exporter ↔ carrier/forwarder |
| Verified gross mass (VGM) | Signed record | SOLAS |
| Dangerous goods declaration | Signed record | IMDG/IATA cargo |
| Mate's receipt, letter of indemnity | Signed record | Bulk; delivery without original B/L |
| Delivery note, cargo damage report, survey report | Signed record | Receipt and claims |

### 3.2 Commercial (CargoX: INV, INVMG, PROI, PL, PO, ORD, ORSP, CON, MATS, OCFG)
| Type | Class | Kuwait use |
|---|---|---|
| Commercial invoice | Read and checked | Checklist; 12-digit HS, arithmetic, duplicate check |
| Pro-forma invoice | Signed record | Before shipping; LC applications |
| Packing list | Read and checked | Checklist; weights and packages |
| Weight certificate | Signed record | Bulk and regulated goods |
| Purchase order, order response | Signed record | Matching to the invoice |
| Sales contract | Signed record | Disputes, LC terms |
| Bill of materials | Signed record | Industrial imports (PAI licences) |
| *Not carried over:* invoice for metered goods, configure-to-order | — | Utility and ERP documents, not trade files |

### 3.3 Origin (CargoX: COO, EUR1)
| Type | Class | Kuwait use |
|---|---|---|
| Certificate of origin (chamber, legalised) | Read and checked | Checklist for non-GCC origin; embassy legalisation |
| GCC certificate of origin | Read and checked | Duty-free GCC origin (Customs Union) |
| Arab (GAFTA) certificate of origin | Signed record | Arab free-trade preferences |
| *Not carried over:* EUR.1 | — | EU preferential origin; no Kuwait use |

### 3.4 Certificates, permits and approvals (CargoX: COH, PSC, HAL, COA, COF, COI, MSDS, SDUI, vet)
| Type | Class | Kuwait use |
|---|---|---|
| Health certificate | Signed record | Food (PAFN) |
| Phytosanitary certificate | Signed record | Plants (PAAF) |
| Veterinary certificate | Signed record | Meat and live animals (PAAF) |
| Halal certificate | Signed record | Meat and poultry (PAFN halal guide) |
| Food release (PAFN) | Signed record | Kuwait agency release |
| Agriculture permit (PAAF) | Signed record | Kuwait agency permit |
| Medical clearance (Ministry of Health) | Signed record | Kuwait agency clearance |
| Certificate of conformity (KUCAS, PAI) | Signed record | Electrical goods, tyres, toys, building materials |
| Type approval (CITRA) | Signed record | Radio equipment |
| Chemical import licence | Signed record | Regulated chemicals |
| Safety data sheet (SDS/MSDS) | Signed record | Chemicals and dangerous goods |
| Certificate of analysis | Signed record | Food, chemicals, fuels |
| Fumigation certificate | Signed record | Wood packaging (ISPM 15) and grains |
| Inspection certificate (pre-shipment) | Signed record | Buyer- or authority-ordered inspection |
| Statement on dual-use items | Signed record | Export-control goods |
| Certificate of free sale | Signed record | Food, cosmetics, medical devices |

### 3.5 Finance and insurance (CargoX: LC, EXC, PN, CINS, INSU, CLM, REM, PYRQ, REC, STL, DCA)
| Type | Class | Kuwait use |
|---|---|---|
| Letter of credit | Signed record | Stage 3 with banks |
| Bill of exchange | Title | Stage 3 |
| Promissory note | Title | Stage 3 |
| Bank guarantee | Signed record | Stage 3 |
| Insurance certificate, insurance policy | Signed record | CIF/CIP shipments |
| Claims notification | Signed record | Damage and loss |
| Request for payment, advance remittance notice, settlement, debit/credit advice | Signed record | Open-account payment records |
| *Not carried over:* buyer reconciliation of request for payment | — | Bank-internal step |

### 3.6 Company papers (Kuwait; no CargoX equivalent beyond KYB uploads)
| Type | Class | Kuwait use |
|---|---|---|
| Commercial registration (MOCI) | Read and checked | KYB and every file |
| Import licence (MOCI) | Read and checked | Licence holder must match the consignee |
| Signature authentication (KCCI) | Signed record | Authorised signatory |
| Broker appointment (letter of representation and end-user letter) | Signed record | Replaces the paper letter (13 §6.3) |
| Chamber membership (KCCI) | Signed record | Company standing |
| Foreign trade-registry extract | Signed record | Foreign supplier KYB |

### 3.7 Customs and port (Kuwait; CargoX: IMPD, EXPD, CDD)
| Type | Class | Kuwait use |
|---|---|---|
| Customs declaration (MicroClear, temporary and final numbers) | Signed record | Recorded by the broker |
| Sila check report | Signed record | Attached to the declaration |
| Land pre-clearance reference | Read and checked | Instruction 24/2026 |
| Customs release | Signed record | Recorded by the broker |
| Duty payment receipt (KGAC eServices) | Signed record | Importer |
| Export declaration | Signed record | Kuwaiti exports, later |
| TIR carnet, ATA carnet | Signed record | Land transit; temporary admission |
| Gate pass (KPA) | Signed record | Stage 3, port community |

### 3.8 General (CargoX: NOTE, CVR, VC, OTHR, NDA, DPA, LOI, DEM, warranty, charter party)
Kept as signed records: cover letter, note, verified copy, warranty, charter party, letter of intent, other. **Not carried over:** NDA, data-processing addendum, letter of demand: legal documents between companies, not trade-file documents.

**Count.** CargoX's price list has 63 codes, plus about 6 types named only on its site. Sila's library has **85 types**. 60 of them cover CargoX's types; four CargoX pairs are the same document and become one (order into purchase order, dangerous-goods request into the declaration, air waybill copy into the air waybill, import declaration and customs declaration details into the customs declaration). 25 are added for Kuwait (company papers, Kuwait's agencies, GCC and Arab origin, customs and port records, verified gross mass, weight certificate, bank guarantee). 8 of CargoX's are deliberately left out: guarantee of origin, invoice for metered goods, configure-to-order, EUR.1, buyer reconciliation, NDA, data-processing addendum, letter of demand. By handling: 7 title documents, 13 read and checked, 65 signed records. "As many as CargoX" is the wrong target; **every document a Kuwaiti shipment file can meet** is the right one.

---

## 4. What the public site must show (information architecture)

CargoX's site (01 §2) is organised by **solutions** (ACI, export processing, corridors, eBL, trade finance), **platform** (technology, legal, API), **resources** and **company**, with **industries** in the footer. Sila's site mirrors that depth, organised by who the client is:

| Menu | Pages |
|---|---|
| **Platform** | Shipment files and the checklist · Document checks · Electronic bills of lading · Document library · Verify a document · Security and hosting · API and integrations |
| **Solutions** | Importers · Exporters and suppliers · Customs brokers · Kuwait Customs and government · Forwarders and shipping agents · Banks and trade finance |
| **Company** | Roadmap · About · Contact |

Rules for the site: client language only; never claim an approval, certificate or integration we don't hold; things that are coming say when. The same design rules as the app (CLAUDE.md).

---

## 5. What this changes in the plan

1. **Now (this release):** the document library (85 types) in the platform and on the site; "Add a document" to any file; eBLs in the file with title chain, transfer and surrender for delivery; the public site with the pages in §4.
2. **Roadmap update:** read-only eBL status (holder, surrendered) moves from stage 3 to **stage 2**, because Kuwait's delivery order depends on it. Full eBL platform (control, PINT, rulebook, P&I) stays stage 3.
3. **Open questions:** whether KGAC and the shipping agents accept an electronic delivery order and an eBL surrender for release today (13 open question 872); which body would be designated as an electronic register under new Art. 3 of Law 20/2014.
