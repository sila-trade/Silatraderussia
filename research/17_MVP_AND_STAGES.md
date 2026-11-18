# 17 · Readiness, the MVP and the stages after it

Written 2 October 2026; the consolidated function list and the back end's starting point are now in 22. Where Sila stands, what the MVP is, what each later stage adds, and how we get a connection to customs like CargoX's. It consolidates 04 (roadmap), 05 (north star), 06 (customs product), 08 (CargoX parity), 10 (customs additions), 13 (eBL), 15 (tariff checks) and 16 (trade finance).

## 1. Readiness in one table

There are three kinds of readiness, and they are far apart.

| | Where it stands |
|---|---|
| **The shell** (every function as a working demo) | Most of stage 1 and parts of stages 2–3 work end to end, in English and Arabic, on phone and desktop, for importers, brokers, customs, Sila's admin, and suppliers, forwarders, shipping agents and banks through their links. |
| **The product** (the back end behind the shell) | Not started. The shell keeps everything in the browser: no server, database, file storage, real document reading, real signatures, e-mail, Kuwait hosting or security certification. |
| **The institutions** (the agreements that make it count) | None signed: no pilot letter with KGAC, no talks with GCS/Makhazen (which runs MicroClear and every machine channel into it), no design-partner brokers, no shipping agent or bank. |

The shell is close to complete for the MVP. The product and the agreements are where the work is.

## 2. The MVP: stage 1, Documents

The MVP is the broker's desk and the free customs tools (05 §2). It needs nothing from government: no contract, no IT change.

| Function | Shell |
|---|---|
| Shipment files with Kuwait's checklist (baseline plus mode, origin, goods and terms layers), all modes | Built |
| Every document sent through Sila: requests by link, uploads, signing, versions, corrections, reminders | Built |
| Cross-checks on every document (weights, packages, codes, arithmetic, consignee, reused invoice, senders) | Built |
| Kuwait's 12-digit tariff: codes, duty, the agencies that release each line, prohibitions, PAI conformity | Built; the data finishes downloading today |
| Approvals from other agencies, tracked (applied, inspection, certificate) | Built |
| Copy-ready declaration sheet in MicroClear field order, and the filing package with the check report | Built (no QR is printed on it; see the owner's QR decision, 18 Oct 2026) |
| Broker's desk, clients, team roles (licensed broker approves), messages with clients | Built |
| Importer's guide through the import, next step, deadlines, company papers kept once | Built |
| Arrival notice and delivery order from the shipping agent through its link; collection and container return | Built |
| eBL issued and transferred in Sila; paper and sea waybill; public verification | Built (title under English law until Kuwait's law is confirmed, 13, 16 §4) |
| The importer's bank through its link: examine, discrepancies, release; documents downloadable | Built |
| Sila for Customs: shared files, review before arrival, signals, questions, look-up and verify, integrity brief, posts, officers, access log, rule sign-off by the head of post | Built |
| Sila's admin: organisations, verification of companies (KYB), monitoring alerts, uncertain reads (read-only), rules | Built |
| Agencies (PAFN, PAI): heads-up desk, document checks, plan, warehouse decision and outcome recorded with their reference, precautionary measures | Built (20) |
| Sanctions screening and registry watch of foreign suppliers, daily (20 §2) | Built; Kuwaiti parties and denied-party lists not yet |
| Exports from Kuwait (export declaration, re-export, transit) | **Missing**: the shell is import-only |
| Document creation (invoice, packing list, certificate of origin drafted in Sila) | **Missing**: to research (agreed) |
| Pricing and billing (free for brokers; who pays and when) | **Missing**: not decided |

## 3. The stages after it

| Stage | What it adds | In the shell | What it needs from others |
|---|---|---|---|
| **2. Data: pre-arrival desk** | Structured pre-arrival data to KGAC, KGAC's reference and status back; a lane KGAC configures; other agencies (PAFN, PAI) reading their shipments; issuers verifying at source (MOCI origin, KCCI) | Customs desk built. **The data channel to KGAC is missing** (§4). Agencies and issuers missing. | A pilot letter (L1), then a data agreement with KGAC and GCS (L2) |
| **3. Flow: port community** | Delivery orders with every shipping agent, terminal status, gate appointments, payments, eBLs from carrier platforms (DCSA, PINT), bank presentation under eUCP, corridors (Saudi, UAE, GCC link), a CargoWise connector, a public API | Delivery orders, collection, bank link built. Terminal, gates, payments, corridors, API missing. | KPA, terminals, carriers, banks; a data-exchange agreement with KGAC/GCS |
| **4. Core: the single window** | One front door for all trade and all agencies, with declaration, risk, duty and release inside it | Not started (by design) | The ~2030 decision on the MicroClear contract |

## 4. The customs connection

### What CargoX has

CargoX's link to customs is an agreement in each country, and the software follows it:

- **Egypt:** the authorised gateway to NAFEZA, the single window. Customs Law 207 makes advance cargo information compulsory (sea since 2021, air since 2026). The importer gets a 19-digit ACID from NAFEZA, and the foreign exporter sends the documents through CargoX to NAFEZA's inbox. The invoice is validated live against NAFEZA before sending (01 §9.1).
- **Abu Dhabi:** a cooperation agreement (2023, live 2024). CargoX files the customs declaration itself and pays the charges from the trader's customs account, with ADC's decisions coming back in 14 states (01 §9.2).
- **UAE federal:** certified provider of pre-load cargo information to NAIC, by EDIFACT messages (CUSCAR out; CONTRL and CUSRES back) (01 §9.3).

In each case: a formal instrument, a reference number the authority issues, a verified sender, and data in the authority's own format with decisions coming back (10 §1).

### Why Sila doesn't have one yet

MicroClear has no public API. GCS runs it, and every machine channel into it, under a contract to about February 2030. Express couriers already file through a direct link and shipping agents exchange data through GCS's channels, so the technology exists; what's missing is the permission (06 §5; 10 §3). Scraping or automating MicroClear's portals is ruled out: it's unauthorised, and Law 63/2015 aggravates penalties for offences against government systems.

### How we get there

| Level | What it is | What changes in Sila | Realistic |
|---|---|---|---|
| **L1: pilot letter** | One post, one lane, named officers on Sila, traders share by consent | Officers work in Sila; the broker still keys the declaration in MicroClear | Within months |
| **L2: data agreement** (with KGAC and GCS) | Sila sends a structured pre-arrival dataset (WCO Data Model); KGAC returns its reference, declaration numbers, status and release | The file fills itself from KGAC: no more numbers typed by the broker; customs decisions and requests arrive in the file | The agreement and a simulator within 12 months; live after |
| **L3: recognition** | A KGAC instruction: pre-arrival filing through Sila, or a declaration channel as in Abu Dhabi | Sila files, as CargoX does in Abu Dhabi | Prepare the evidence; not before the 2030 decision is in view |

### What to build now

The connection can be in the shell today, as the demo of L2, so it can be shown to KGAC and GCS:

1. **One adapter, with a simulator behind it.** Sending a shared file produces the pre-arrival dataset in the WCO Data Model; the simulator plays KGAC: it acknowledges, returns a reference, and later the declaration number, duty, the customs check and release. The real channel replaces the simulator behind the same interface.
2. **The file fills itself.** Declaration numbers, duty, the customs check and release come from the channel, marked as coming from KGAC, instead of being typed by the broker.
3. **Customs requests from MicroClear arrive in the file** as questions and checklist items, as officers' questions do today.
4. **Off by default, per post.** A switch in the post's settings, labelled as the pilot channel, so nothing in the product or on the public site claims a connection KGAC hasn't agreed to (10 §7).

In parallel, outside the code: the data annex ready to sign, the dataset specification, and the conversation with GCS/Makhazen as a partner.

## 5. What's missing, in order

1. **The KGAC connection demo** (§4): the biggest gap against CargoX.
2. **Screening of Kuwaiti parties and denied-party lists**: foreign suppliers are screened daily already; KGAC and the banks expect every party covered.
3. **Exports from Kuwait**: half of the trade, and needed for corridors.
4. **The back end for the MVP**: accounts, database, file storage, document reading, signatures (PACI Mobile ID), e-mail, Kuwait hosting, security programme (ISO 27001).
5. **Document creation**, after its research note.
6. **Issuers' verification** (MOCI, KCCI). The agencies' desk is built in the shell (20).
7. **Pricing and billing**, once decided.
