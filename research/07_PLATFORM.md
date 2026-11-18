# 07 — The platform: structure, workflows and functions

Written 2026-10-01. This replaces the "email- and WhatsApp-native" intake in 04, 05 §2 and 06. Sources: the CargoX study (01, 02, notes 03–10), the Kuwait notes (13, 14), the north star (05) and the customs product (06). Facts carry their source; anything inferred is marked **(inferred)**.

---

## 1. The idea in one paragraph

Every Kuwaiti import becomes a **shipment file** in Sila. The file opens with **Kuwait's submission checklist** for that shipment: every document customs needs, who must submit it, and by when. The importer, the foreign exporter, the forwarder and the broker **send their documents into the file through Sila**. They don't use email attachments or WhatsApp; email only carries notifications and links back into Sila. Each document is checked the moment it lands. The broker gets a declaration sheet ready to key into MicroClear, and customs can open the verified pack behind any declaration. Every step leaves signed, fingerprinted data behind. That data is what grows Sila from documents to data to flow to the national single window (05).

---

## 2. The baseline: what CargoX does, and where we go further

CargoX works like **an email system only verified companies can use**:
- **Envelopes:** a company puts typed files into an envelope, seals it, signs it and delivers it to another company's inbox (01 §6.2).
- **Notifications:** e-mail carries notifications only, never documents. Sila sends nothing over WhatsApp (02 §5); a sender may pass a request or invitation link on themselves, copied or in a WhatsApp message from their own phone, and the documents still come back only through the link.
- **Customs flows** are the same envelope sent to a locked government inbox (Egypt ACI, 01 §9.1), or a filing object with named parties (Abu Dhabi, 01 §9.2).

| CargoX has | Sila keeps it | Sila adds, for Kuwait |
|---|---|---|
| Verified companies only (KYB), one account per company, users invited by an admin (note 03 §2) | Yes | KYB on Kuwaiti identifiers: commercial registration, import licence, broker licence, signatory authentication (note 14 §1.2–1.3) |
| Sending documents between companies: compose, add typed documents, seal, sign, deliver; sent items never change (01 §6.2; note 04 §3.10) | Yes, as the engine under everything | **Shipment file:** documents always belong to a shipment. CargoX has no shipment object (research note: "No shipment file for traders") |
| Fixed government recipient (NAFEZA inbox) keyed by a reference number (note 04 §3.5) | Yes | **"Share with Kuwait Customs"**, keyed by BL/AWB/CMR and the MicroClear declaration number |
| ADC filing: named parties, required and allowed documents per party, a progress bar (note 10 §3.4.4) | Yes | **Submission checklist** for every shipment, built from Kuwait's document rules, with an owner and a deadline per item |
| Clearing agent picks its client; delegation limited to ACI (note 10 §3.4.3; note 09 §3.7) | Yes | **Client mandate** (importer appoints broker) replaces the paper letter of representation (note 13 §6.3) |
| Maker/checker: "create/seal" separate from "transfer" (note 03 §4.2) | Yes | Broker staff prepare; the licensed broker approves |
| Authority account: one flag hiding commercial menus, three buttons (Issue ACI, Reject, Accomplish) (bundle; note 09 §3.1) | Yes, as the customs workspace | **Customs roles** (officer, head); CargoX has none |
| Invite a non-member by e-mail; they must register first (note 03 §4.5) | Yes | **Request link:** a secure link to that one request in Sila, so a supplier can submit before registering, then finish a pre-filled sign-up |
| Checks are paid extras; "CargoX does not prescribe nor check the content" (note 04 §3.1) | No | **Free checks on every document**, the core broker value |
| A free-text message on each envelope, and an Intercom chat with CargoX support (01 §6.2, §14); no conversation between companies | The message on a sent document, yes | **Messages between parties:** a conversation between two organisations (broker and client, broker and forwarder, importer and supplier), each message tied to a file and optionally one document, kept on the record. Replaces the WhatsApp side channel; documents never travel in it |
| Audit log with block-explorer links; no public verify page (02 §4; note 03 §5.13) | Audit log, yes | **Public Sila Verify:** enter a number or drop a file, then see the issuer, signer, time and whether it changed |
| Declaration details uploaded as a file (note 04 §2.3.2) | No | **Declaration data built from the checked documents**, in MicroClear field order |
| Units, pay-to-collect, eBL, banks, blockchain keys (01 §7–8, §12) | Not in the MVP | eBL and banks belong to stage 3 (05 §3). Passkeys, and Mobile ID for Kuwaiti signatories (03 §5) |

**In one line:** CargoX moves documents between companies. Sila moves them **into one shipment file with Kuwait's checklist, checks them, and turns them into the declaration and the customs pack.**

---

## 3. Four user types

| # | Workspace | Who | Their job in Sila |
|---|---|---|---|
| 1 | **Trading company** | Kuwaiti importers; foreign exporters and suppliers; forwarders acting for either side | Open shipments, submit their documents to the checklist, keep company papers, appoint a broker, see status |
| 2 | **Broker** | Licensed Kuwaiti customs brokerages: the licensed broker and their staff | Run client files to "ready to declare", key the declaration into MicroClear from Sila's sheet, share the pack with customs, answer customs queries |
| 3 | **Customs** | Kuwait General Administration of Customs (KGAC), with two roles: officer and head (§4) | Look up and verify the pack behind any declaration, see shared shipments before arrival, query the broker, read the integrity brief |
| 4 | **Sila admin** | Our operations team | Verify companies and brokers, maintain Kuwait's document rules, review uncertain document reads, onboard customs, watch adoption and health |

Plus one public page, **Sila Verify**: anyone can check a document by number or file, with no account.

**Why forwarders and suppliers sit under "Trading company":** they do the same things (submit documents to a file, keep company papers), so one workspace type covers them. The company's profile (importer, exporter or forwarder) only changes what's emphasised. Shipping agents, terminals and banks are out until stage 3 (05 §3).

### Roles inside each organisation (small, free; CargoX has 13, note 09 §3.6.2)
| Workspace | Roles |
|---|---|
| Trading company | Admin · Preparer (uploads, fills) · Signatory (signs and sends; the KCCI-authenticated signatory for Kuwaiti companies) · Viewer |
| Broker | Admin · Clerk (prepares files, requests documents) · Licensed broker (approves declaration data, shares with customs) · Viewer |
| Customs | Officer · Head (§4) |
| Sila admin | Reviewer (KYB and reads) · Rules editor · Support · Super-admin |

Rules copied from CargoX: you can only grant roles you hold, and adding a user needs a declaration of authorisation (note 09 §3.6.2).

---

## 4. Inside customs: two roles

The work customs actually distributes (auditing a declaration, inspecting goods) is assigned **in MicroClear**, where each declaration lands in an auditor's inbox (note 14 §1.3 [I5]). Sila doesn't duplicate that. So in stage 1 customs needs only two roles: the people who use the documents, and the people who run the post. We confirm the Arabic titles with KGAC.

| Role | Who | Opens Sila to | How often | Sees | Can do |
|---|---|---|---|---|---|
| **Officer** (موظف جمركي) | Declaration auditors, inspectors and gate officers at a post (note 14 §1.3 [I5]) | Look up the documents behind a declaration, BL/AWB/CMR, container or plate number; compare the exporter's invoice with the declared values; scan a document's QR at inspection (phone); **review shared files before arrival** on the pilot lane | Many times a shift | Shipments shared with customs at their post; any QR-verified document | View and download; mark a file reviewed before arrival; **ask the broker a question** inside Sila; note the MicroClear outcome |
| **Head** (رئيس المركز) | The head of a post; at headquarters, leadership | The pilot lane's numbers (or the nation's, at headquarters) and the monthly integrity brief; add officers and control access | Weekly | Their post's (or all) shared shipments and statistics; the access log | Add and remove officers; set the post's arrival notices; export the access log |

**Why no supervisor or risk analyst now:** a supervisor would have nothing to assign in Sila, and an analyst's extras (national search, watchlists) have nothing to act on until shipments are screened before arrival. **The risk analyst joins in stage 2** with the pre-arrival programme, when risk staff review shared files before the goods land. Partner agencies (food, health, standards) can join then too, seeing only the HS codes that concern them.

Rules for every role:
- **Customs sees only what traders share.** A shipment becomes visible when the broker shares it with customs, with the importer's consent given in the mandate. Verifying a document by its number needs no sharing, but only shows that one document.
- **Need to know.** Officers see their own post; every view is logged and visible to the trader (Exec. Regs Arts 3–4, note 13 §2.4). Whether traders see "viewed by customs" is KGAC's call (open question).
- **No legal decision in Sila.** No role approves, assesses duty, assigns a legal lane or releases goods. Those stay in MicroClear. Sila records the MicroClear reference and outcome (05; 06 §3).
- **Informational until KGAC says otherwise.** A government body must consent to dealing electronically (Law 20/2014 Art. 4). Formal acceptance of Sila packs needs a KGAC instruction (note 13 §2.4, §2.7). This is the stage-2 ask.


---

## 5. The shipment file and the submission checklist

### 5.1 The shipment file
One file = one import consignment. It is keyed on the numbers Kuwait already uses: BL/AWB/CMR, invoice number, importer CR and import licence, and later the DO and the MicroClear declaration number (note 14 §1.4).

| Part | What it holds |
|---|---|
| Header | Route and mode (sea, air, land), origin, arrival post, ETA, goods summary |
| Parties | Importer, exporter, forwarder (optional), broker. Each party sees the file once invited |
| **Checklist** | Every document required for this shipment (§5.2), with owner, deadline and state |
| Documents | Everything submitted, each with version, sender, time, fingerprint and signature |
| Checks | Sila's automatic checks across the documents (§5.3) |
| Declaration | The data for MicroClear, the declaration numbers and the outcome as the broker records them |
| Customs | Shared or not; queries and answers; officer views (logged) |
| Timeline | Every event, hash-chained (the existing ledger component) |

**Stages of a file:** Collecting documents → Problems to fix → Ready to declare → Declared → Released → Closed. The stage is computed from the checklist, checks and declaration, never set by hand (as CargoX computes envelope state from flags, 01 §6.2).

### 5.2 The submission checklist: a baseline plus layers
When a file opens, Sila builds its checklist from **Kuwait's document rules**, a catalogue kept in the Sila admin workspace. Kuwait already works this way: the customs system holds the restrictions for each HS code, together with the agency that must approve (WTO notification, note 13 §6.2 [K45]). The checklist is built in four layers, and each item shows the layer it came from.

| Layer | When | Documents (usual owner, deadline) | Source |
|---|---|---|---|
| **Baseline** | Every import | Commercial invoice: detailed, with 12-digit HS codes, quantities and weights, legalised (exporter, before shipping) · Packing list (exporter, before shipping) · Import licence, commercial registration, signature authentication (importer, from company papers, automatic) · Broker appointment: letter of representation and end-user letter (importer, signed once) | note 13 §6.3 [K46]; note 14 §1.2–1.3 |
| **Origin** | Non-GCC / GCC | Legalised certificate of origin / GCC certificate of origin (exporter, before shipping) | note 13 §6.2–6.3 |
| **Transport** | Sea | Bill of lading naming the Kuwaiti licence holder (exporter or forwarder, before arrival) · Delivery order (broker, before declaration) | note 13 §6.3; note 14 §1.3 [I5] |
| | Air | Air waybill (forwarder, before arrival) · Delivery order (broker, before declaration) | note 13 §6.1 |
| | Land | Road consignment note (exporter, before arrival) · Pre-clearance reference (broker, before arrival; Instruction 24/2026) | note 13 §6.1–6.2 |
| **Goods type** (from the HS codes) | Food and drink | PAFN food release (broker) · Health certificate (exporter) | note 13 §6.4 |
| | Meat and poultry | As food, plus a halal certificate (exporter) | PAFN halal guide [K64] |
| | Plants, seeds, live animals | Phytosanitary or veterinary certificate (exporter) · PAAF permit (broker) | note 13 §6.4 |
| | Medicines and medical devices | Ministry of Health clearance (broker) | note 13 §6.4 |
| | Electrical goods, tyres, toys, building materials | KUCAS certificate of conformity (importer); digital since Dec 2024 | note 14 §1.3 [I35] |
| | Radio and telecom equipment | CITRA type approval (importer) | note 13 §6.4 |
| | Chemicals | MOCI chemical import licence (importer) · Safety data sheet (exporter) | note 14 §4.1 |

The agency documents are **checklist items, not agency workspaces**. The HS-to-goods mapping is indicative; KGAC's own per-HS configuration is the authority, and in the pilot KGAC approves the rules for its lane. This build covers **imports**. Export, re-export and transit get their own baselines later (for example, the MOCI certificate of Kuwaiti origin for exports).

**States of an item:** To be submitted → Submitted → Checked → Accepted by the broker; or Needs correction (back to the owner with the reason). An item is **overdue** when its deadline passes, measured against the ETA and the declaration date. Items from company papers fill themselves, and turn red when the paper expires (import licences last one year, note 13 §6.3).

**Whose checklist is it?** Both sides'. The **rules are customs' rules**: every item comes from what KGAC requires, as in CargoX's Abu Dhabi filing (required documents per party, set by the authority, note 10 §3.4.4) and Egypt's 19 customs-defined document types (01 §9.1). Sila keeps the catalogue; in the pilot, **KGAC approves the checklist for its lane**. Traders and the broker **fill** it. Customs **reads** it (how complete each file is before arrival) and can **add to it**: an officer's question becomes a checklist item assigned to the right party, tracked and overdue-flagged like any other.

**Flagging:** every missing or overdue item shows on the owner's home screen and in a daily e-mail digest, with a link straight to the upload slot. Nobody chases: the checklist does.

### 5.3 Checks on arrival of each document (free, built in)
A short list that is reliable from day one. Each check shows the lines it compares and is advice only:
1. Weights and package counts agree across the invoice, packing list and transport document.
2. HS codes are valid 12-digit GCC codes (note 13 §6.1 [K47]).
3. Invoice arithmetic adds up.
4. The Kuwaiti licence holder is named as consignee on the transport document, and the licence hasn't expired (note 13 §6.3 [K46]).
5. The same invoice number hasn't appeared on another file.
6. The issuer is a verified company, and the document is signed and unaltered.

Uncertain reads go to people in the Sila admin review queue before the result is shown.

### 5.4 How documents move (all inside Sila)
| From → to | What | How |
|---|---|---|
| Importer → exporter | The checklist items the exporter owes | **Request** inside the file. A non-member gets a request link by e-mail and submits in Sila |
| Exporter / forwarder → file | Invoice, packing list, CoO, BL copy | Upload into the checklist slot, then sign and send. Fingerprinted, time-stamped |
| Importer → broker | Mandate; company papers | Appointment, signed once; papers shared from the vault for every file |
| Broker → any party | "Needs correction", or a missing item | Request inside the file (reason attached) |
| Broker → customs | The verified pack and check report | **Share with Kuwait Customs** (with the importer's consent), keyed to the declaration number. The check report is also attached in MicroClear as today (Instruction 50/2003 Art. 17, note 14 §1.3 [I10]) |
| Customs → broker → owner | Query, then answer with documents | Query thread in the file; the broker forwards it to whoever owes the document |
| Broker → importer | Declaration status, MicroClear payment request reminder | Status in the file ("approve the duty payment on KGAC eServices", note 14 §1.2 [I4]) |
| Any party ↔ any party on the file | Questions, instructions, follow-ups | **Messages** between the two organisations, each tied to its file (and a document when it is about one). Private to the pair; visible to the whole team on each side; never edited or deleted. A team inbox (Messages), a Messages tab in each file, and the conversation on the broker's client profile |

E-mail carries **only** notifications and links. Every document lives in Sila from the moment it's submitted, and the talk about it lives next to it: a message can point to a document but never carries one.

---

## 6. Each party's workflow and screens

### 6.1 Trading company: importer
**Workflow.** Register an expected shipment (supplier, mode, port, ETA, goods) → Sila builds the checklist → request the exporter's documents and appoint the broker → watch the checklist fill → fix anything flagged → see "declared", then "released", plus any payment step to approve on KGAC eServices.

**Screens.**
1. **Home:** "What you owe" (checklist items assigned to you, overdue first) · shipments in progress with their checklist progress · papers about to expire.
2. **Shipments:** list by stage, with search by BL, invoice or supplier.
3. **Shipment file:** checklist (upload into your slots), documents, checks, parties, timeline, customs status.
4. **New shipment:** a short form, then the generated checklist, then invite the exporter and broker.
5. **Documents:** everything you sent and received (CargoX's inbox, filtered by shipment).
6. **Company papers:** CR, import licence, signature authentication and others, with expiry dates; shared automatically with your broker's files.
7. **Partners:** suppliers, forwarders and your broker (mandates: active, pending, ended).
8. **Company & team:** profile, verification status, users and roles.

### 6.2 Trading company: foreign exporter or forwarder
**Workflow.** Receive a request (in Sila, or by a request link on first contact) → see exactly what Kuwait needs, before shipping → upload each document into its slot → get instant check results and fix problems before shipping → sign and send → done; the file shows when the goods clear.

**Screens:** the same workspace, opening on **Requests** (what each Kuwaiti buyer needs from you), plus Shipments, Documents, Company papers (invoice templates, chamber certificates) and Team. One verification covers every Kuwaiti buyer.

### 6.3 Broker
**Workflow.** A client appoints the broker (mandate) → files arrive on the desk, or the broker opens one for a client → Sila requests the missing items and checks everything → the file turns **Ready to declare** → a clerk prepares the declaration sheet and the licensed broker approves it → the broker keys it into MicroClear and records the temporary declaration number → the broker shares the pack with customs → the broker records the audit outcome and release → the file closes.

**Screens.**
1. **Desk:** every client file in columns: Collecting · Problems · Ready to declare · Declared · Released. Each card shows the checklist progress and ETA.
2. **File:** the shared file plus broker tools: request or return documents, accept items, the **declaration sheet**, record numbers and outcomes, share with customs, answer customs queries.
3. **Declaration sheet:** MicroClear entry order (header, parties, transport, items with 12-digit HS codes, values, weights, origin), a copy button per field, HS codes pre-filled from this client's history, and the check report PDF with QR to attach.
4. **Clients:** each importer's mandate, papers (valid or expiring), usual suppliers and HS history.
5. **Customs queries:** open queries from officers across all files.
6. **Team:** licensed broker(s) and clerks; which clients each clerk handles.

### 6.4 Customs
**Workflow (officer).** *Before arrival (pilot lane):* shared files due at the post appear in the officer's queue → the officer reviews the exporter's documents and Sila's checks → asks the broker anything unclear → marks the file reviewed (KGAC prioritises it in MicroClear). *At declaration:* the officer types the declaration number, or scans the QR on the attached check report → sees the verified pack and the exporter's invoice values next to it → compares them with what was declared in MicroClear → records the MicroClear outcome as a note. *At inspection:* the inspector scans a document QR on the phone and compares it with the goods.

**Screens (by role).**
1. **Home:** officer: look-up and scan, shared shipments due at my post, my open questions. Head: the post's numbers, the latest integrity brief, officers.
2. **Look-up / scan:** one search box (declaration, BL/AWB/CMR, container, plate, document number) and a camera scan on phones.
3. **Pack:** the verified pack (read-only), checks, provenance, broker, MicroClear reference, query thread, view log.
4. **Before arrival:** shared files due at the post in the next days, with completeness and checks; review and mark reviewed (pilot lane).
5. **Questions:** the questions sent to brokers, their answers and age.
6. **Integrity brief** (head): discrepancies caught, duplicate invoices, unverified issuers, share of declarations with a Sila pack, as aggregates.
7. **Officers & access** (head).

### 6.5 Sila admin
**Workflow.** Verify each new company (CR via MOCI, import licence) and brokerage (broker licence against KGAC's list, note 14 §1.3 [I8][I9]) → onboard the customs organisation and its first head → maintain the document rules → clear uncertain reads → watch adoption and health.

**Screens.**
1. **Overview:** verification queue, review queue, adoption (files per day, share of files ready before arrival, documents submitted directly by exporters), health.
2. **Verifications:** company and broker KYB cases; change requests (CargoX's pattern, 01 §1).
3. **Organisations:** every company, brokerage and the customs organisation.
4. **Document rules:** the checklist catalogue by mode, origin and HS code.
5. **Review queue:** document reads the system is unsure about.
6. **Audit log.**

---

## 7. Why each user comes back (stickiness)

| User | Comes back because | What they build up (cost of leaving) | How they pull in others |
|---|---|---|---|
| **Importer** | Every shipment's status and "what's missing" in one place; nothing to chase | Company papers entered once and reused on every file and with every broker; shipment history | Requests to suppliers; appointing a broker |
| **Exporter / forwarder** | One way to send to Kuwait; problems caught before shipping, not at the border | Verified once for every Kuwaiti buyer; past documents to reuse | Their Kuwaiti buyers already see their documents verified |
| **Broker** | Files that complete themselves; the declaration sheet; fewer rejections and amendments (KD 10 each after manifest filing, note 14 §1.3 [I47]) | Client papers, HS history per client and product, a searchable archive for record-keeping | Mandates bring clients in; clients bring their suppliers |
| **Customs officer** | The pre-arrival queue for the lane; the fastest way to see the exporter's real, checked documents behind a declaration | — (value grows with coverage) | Questions pull answers back through Sila |
| **Customs head** | The brief: numbers Kuwait doesn't have today | Months of verified history | Asks brokers to share more → more files on Sila |

The core habit: **the checklist.** Each party opens Sila because the checklist tells them what they owe and confirms when it's done.

---

## 8. Value for government: evaluated against the baseline

### 8.1 What CargoX gives governments, and whether Kuwait needs it
| CargoX government function | What it gives the authority | Kuwait's gap | Sila's version | When |
|---|---|---|---|---|
| **Egypt ACI:** the verified exporter sends the invoice and documents to customs before shipping; the invoice is validated live (01 §9.1) | Advance, source-verified data; documents nobody in between can swap. CargoX claims +13% tax revenue, release time from 29 days to under 6, and less document fraud (CargoX's Egypt ACI page, `corpus/site/cargox.io__advance-cargo-information-egypt.md`; marketing figures for a **mandatory** programme) | Sea and air data arrives only after arrival: the sea manifest is due 36 h after entering port (note 14 §1.3 [I11]). Invoices arrive as scans uploaded by the broker, so a swapped, lower invoice is hard to spot (06 §2) | **Exporter-sourced documents:** the invoice and CoO are signed by the verified exporter in Sila before shipping. Shared files are visible to the post days before arrival | **Now** (pilot lane, §8.2) |
| **"Green line"** for early filers: immediate release when the ACI arrives in time (CargoX Egypt ACI page) | A reason for traders to file early | No incentive to send anything before arrival | **Pre-arrival lane:** KGAC agrees to prioritise files reviewed before arrival; the decision stays in MicroClear | **Now** (pilot lane) |
| **Authority account** receiving filings (01 §9.4) | An inbox | Officers get unverifiable scans (06 §1) | The customs workspace: look-up, verified packs, checks, pre-arrival review, questions to brokers | Now |
| **Abu Dhabi declaration front end** (01 §9.2) | Clean declaration data from the source | Brokers re-key into MicroClear; no public API (note 14 §1.4) | Declaration data built from checked documents; copy-ready now; a direct channel once agreed (couriers already have one, note 14 §1.3 [I10]) | Sheet now; channel later |
| **UAE pre-load data** (01 §9.3) | Security screening before loading | No Kuwaiti rule | Not now | — |
| **Corridors:** neutral exchange between authorities (01 §9.4) | Data sharing without direct integration | Saudi–Kuwait pre-arrival link due by end-2026; GCC link live (note 14 §1.5) | A corridor plug-in | Stage 3 |
| **Government-branded tenant** (EST) | National ownership | 2030 decision on MicroClear (05) | Kuwait-hosted, Arabic-first; government branding is a deal term | Stage 4 |

### 8.2 The government play, from launch
CargoX's government value came from one mechanism, the documents come **from the verified exporter, before shipping, straight to customs**, plus a reason to file early (the green line). Egypt made it mandatory, so volume came on day one. Kuwait has no mandate, so we start with **one pilot lane**, run with KGAC from launch, and earn the mandate.

| What customs gets | How it works in Sila | What customs can measure |
|---|---|---|
| **Revenue protection** | The exporter's signed invoice is in Sila before shipping. The officer sees its values next to the declaration and compares them with what was declared in MicroClear. A gap is the classic undervaluation signal (dual invoicing). A swapped or altered document fails the QR scan | Invoice gaps found; duty recovered |
| **Advance data for sea and air** | Shared files exist from before shipping; the post sees them days before arrival, instead of 36 h after (note 14 §1.3 [I11]) | Days of notice before arrival; share of the lane's shipments with a file |
| **Pre-arrival review** | Officers on the pilot lane review shared files before the goods land and ask questions early; KGAC prioritises reviewed files in MicroClear (the green line). The legal decision stays in MicroClear | Release time, pilot vs other lanes; questions answered before arrival |
| **Fewer bad declarations** | Documents are checked before the broker files: weights, HS codes, consignee, duplicates | Problems caught before filing per 100 files; returns per declaration |
| **Integrity numbers from week one** | The head's brief for the lane: problems caught, invoice gaps, duplicate invoices, unverified issuers | Monthly trend |
| **International commitments** | Pre-arrival processing (WTO TFA Art. 7.1); advance electronic information (WCO SAFE) (06 §2) | Reported progress |

**The pilot lane.** The land border (Nuwaiseeb) is the strongest first lane:
- pre-clearance already exists there by law (Instruction 24/2026, note 13 §6.2 [K41]);
- it carries the crisis traffic (about 350 trucks a day at the GCS yard, note 14 §1.1);
- trucks from Saudi ports are known days ahead.

Air at the airport is the alternative, with short cycles that are easy to measure (06 §5). Volume comes from the design-partner brokers who work that lane, and from their importers.

**What KGAC gives:** a pilot agreement (its consent to deal electronically, Law 20/2014 Art. 4), named officers at the post, and the green-line commitment. No IT change and no cost.

### 8.3 Honest assessment
- **The mechanism works from the first shared file; its weight grows with coverage.** A post seeing 5% of its declarations with files saves little; at 30–50% of a lane it changes how the post works (inferred). That is why we concentrate on one lane instead of spreading thin.
- **Voluntary programmes attract honest traders.** Those who swap invoices will stay out. The green line is the pull now; a requirement for the lane (Egypt's route) is the fix later, and the pilot's numbers are the case for it.
- **Marketing figures are not forecasts.** Egypt's +13% came under a mandate; a voluntary Kuwaiti lane will show less until it becomes a requirement.

## 9. The path to the goal (05)

| Stage | The platform adds | Gate to the next stage |
|---|---|---|
| **1. Documents + customs pilot** (this build) | Shipment files, checklist, checks, declaration sheet; trading company, broker, customs and admin workspaces; Verify; **one pre-arrival pilot lane with KGAC** (§8.2) | Pilot numbers good enough for KGAC to make files a requirement on the lane |
| **2. Data** | The programme goes national: a requirement per lane (Egypt's route), more lanes and modes, a **risk analyst role** screening before arrival, an agency role, valuation benchmarks, a data channel with KGAC/GCS | KGAC instruction recognising Sila files; national coverage |
| **3. Flow** | Electronic delivery orders (shipping agents join as trading companies with a logistics role), terminal and gate data, eBL, banks, Saudi/GCC corridor plug-ins | Agents and terminals live; the port community gap filled (05) |
| **4. Core** | Declarations filed through Sila under the deal (the Abu Dhabi pattern); national single window | The ~2030 MicroClear decision |

---

## 10. MVP scope (what we build now)

**In:**
- the four workspaces and their roles;
- shipment files;
- the submission checklist from document rules;
- requests, including the request link;
- upload, sign and send into checklist slots;
- the six checks;
- the declaration sheet with the check report;
- client mandates;
- company papers;
- share with customs;
- customs (officer and head): look-up and scan, pack view with the exporter's invoice values, pre-arrival review for the pilot lane, questions to brokers, integrity brief, officers and access;
- admin verification, rules, review queue, organisations, audit;
- public Verify;
- notifications (in-app and e-mail links only).

**Out:**
- WhatsApp, and e-mail as a document channel;
- agency workspaces;
- legal decisions inside Sila (the green line is KGAC prioritising reviewed files in MicroClear);
- duty calculation and payment (MicroClear and KNET);
- eBL, banks, billing, units, KNET;
- shipping-agent delivery orders (stage 3);
- valuation benchmarks against other traders' data (stage 2, needs consent);
- scraping MicroClear.

---

## 11. Demo storyline (one shipment, all four workspaces)

The demo uses a sea shipment because that is where Kuwait's advance-data gap is largest; the mechanism is the same on whichever lane KGAC picks for the pilot.

1. **Trading company (importer):** Gulf Horizon Trading registers LED lamps from Ningbo by sea to Shuwaikh. Sila builds the checklist: the baseline, plus sea transport, non-GCC origin and electrical goods (which adds the KUCAS conformity certificate) and the importer appoints Al-Mirqab Customs Brokerage and requests the supplier's documents.
2. **Trading company (exporter):** Ningbo Everbright opens the request and uploads the invoice, packing list and certificate of origin. Two checks fail: the weights don't agree with the packing list, and an HS code has 10 digits instead of 12. The exporter fixes both **before shipping**.
3. **Broker:** the forwarder's BL copy arrives, then the delivery order. The file moves to **Ready to declare**. The clerk opens the declaration sheet, pre-filled; the licensed broker approves it, keys it into MicroClear, records the declaration number, and shares the pack with customs.
4. **Customs (officer, pilot post):** three days before arrival the file appears in the pre-arrival queue; the officer reviews it, asks the broker one question about the CoO (the answer comes back with the document, inside Sila) and marks it reviewed. At declaration, the officer types the number and sees the exporter's invoice values next to the pack.
5. **Customs (head):** the post's numbers show how many declarations came with a Sila pack and what was caught before filing; the brief shows a duplicate invoice caught on another file this month.
6. **Sila admin:** the new supplier's verification is approved; the document rules show where the 8 checklist items came from.
7. **Verify:** anyone enters the check report's reference on Sila's verify page and sees it's genuine.

---

## 12. Open questions (to settle with KGAC, brokers and agents)
1. Can importers self-file? KPA and KGAC disagree (06 §4b).
2. Do broker staff have their own MicroClear users, and what may they do?
3. Official Arabic job titles for the four customs roles; the risk unit's name.
4. May traders see that customs viewed their file? What consent basis do aggregate briefs need (Law 20/2014 Art. 32)?
5. Airport: who issues the delivery or release note; how the air cargo centre is organised.
6. Land: who submits the land manifest; Abdali and Salmi set-up.

---

## 13. What changes in the repo
- **CLAUDE.md, 04, 05 §2, 06:** replace "email- and WhatsApp-native" intake with "documents flow through Sila; e-mail only for notifications and request links".
- **Prototype (`web/`):** rebuild around four workspaces and the shipment file (audit: research notes, 2026-10-01). Keep the design system, the signing drawer, the hash-chained ledger, the document paper viewer, Verify and the check panels. Delete envelopes as folders, eBL, billing, units, banks, agency permits and decisions inside Sila.
