# 11 — Workflow audit: a real import, party by party

Written 2026-10-01. A new import (SF-26-0417, office furniture, sea, Shuwaikh) was opened in the prototype and followed through every workspace on a phone, step by step, against the real procedure: KGAC's import workflow and document list (note 14 §1.2–1.3), the trade.gov document practice (note 13 §6.3), the KPA delivery-order process (note 14 §2.3) and the duty-payment flow (note 14 §1.2). Each step was checked for two things: **does the platform cover it**, and **would a first-time user know what to do**. Items marked **(practice)** are common trade practice rather than a cited Kuwaiti rule.

---

## 1. The verdict in one paragraph

The platform covers the **document middle** of an import well: the checklist, requests, checks, the broker's declaration sheet, the customs pack and verification. It is weak at both ends and in between: **nothing before the order** (licence, restrictions, duty estimate), **nothing about the physical shipment** (booking, vessel, arrival notice, freight charges, inspection, exit pass, container return), and **no guidance anywhere**. Every screen shows *state* (what's checked, what's missing) and almost none says *what to do now and what happens next*. A first-time importer who opens a file lands on a list of nine documents, five grey "To be submitted" badges, and two "Remind" buttons, one of them for a delivery order that can't exist for another three weeks.

---

## 2. A real import, end to end

| # | Phase | Who | What really happens | In Sila today |
|---|---|---|---|---|
| A1 | Before ordering | Importer | Check the import licence is valid (MOCI) and covers the goods | Licence kept in company papers, expiry warning ✓ |
| A2 | | Importer, broker | Check whether the goods are restricted: KGAC configures OGA approvals per HS code (PAI/KUCAS, PAFN, MoH, PAAF, CITRA) | Checklist adds OGA documents by goods type ✓, but no explanation of **how or where** to obtain them, or lead times ✗ |
| A3 | | Broker | Classify the goods (12-digit GCC tariff) and estimate duty and landed cost | Importer must type 12-digit HS codes; no classification help, no estimate ✗ |
| A4 | | Importer | Appoint the broker: letter of representation and end-user letter | Electronic appointment ✓ |
| B1 | Ordering | Importer, exporter | Purchase order or pro-forma invoice; Incoterm; payment terms (advance T/T, cash against documents, letter of credit) | Incoterm ✓. PO and pro-forma exist in the library but the file doesn't start from them ✗. **No payment terms**, so the platform can't say who holds the original documents ✗ |
| C1 | Before shipping | Exporter | Commercial invoice (legalised by a chamber), packing list (stamped), certificate of origin (chamber, plus Kuwaiti embassy for non-GCC) | Requested and checked ✓. No help on **how** to legalise, no way to **create** the invoice or packing list in Sila from the order ✗ |
| C2 | | Exporter, importer | Conformity (KUCAS, digital since Dec 2024), health, halal or phyto certificates | In the checklist ✓; the importer gets no steps (apply at PAI, which test reports the exporter must supply) ✗ |
| C3 | | Exporter | Insurance certificate when the terms are CIF or CIP **(practice)** | Not in the checklist ✗ |
| D1 | Booking and loading | Forwarder, carrier | Booking confirmation; container stuffing; vessel, voyage, container numbers | No booking, vessel or voyage fields; container numbers only as a reference ✗ |
| D2 | | Carrier, forwarder | Bill of lading issued: **master BL by the carrier, house BL by the forwarder**; number of originals; on-board date; the Kuwaiti licence holder as consignee | BL is owed by the **exporter** even when a forwarder is on the file ✗; no house/master distinction ✗; eBL path ✓ |
| D3 | | Exporter | Shipping advice to the buyer: shipped, vessel, ETD/ETA, originals sent by courier or through the bank | Not modelled; ETA is typed once and never changes ✗ |
| E1 | In transit | Importer, bank | With cash against documents or an L/C, pay the bank to release the originals | Out of scope for now; not even shown as "originals with your bank" ✗ |
| E2 | | Customs | Pre-arrival review of the shared file | ✓ (strong) |
| F1 | Arrival | Shipping agent | Manifest in MicroClear within 36 h of entering port; **arrival notice** to the consignee | No arrival notice; the agent has no workspace ✗ |
| F2 | | Importer or broker | Pay freight and local charges; present the endorsed original BL and Civil ID copy; receive the **delivery order** | DO is shown as owed **by the broker** from day one, with a Submit button; no charges, no paper-OBL path ✗ (eBL surrender path ✓) |
| G1 | Declaration | Broker | Create the declaration in MicroClear, attach documents, add invoice items, calculate duty, submit → temporary number | Declaration sheet, filing package, recording the number ✓ (strong) |
| G2 | | Broker, importer | Payment request raised in MicroClear; importer approves and pays by KNET on KGAC eServices | A text reminder only; no request/approved/paid status ✗ |
| H1 | Audit and inspection | Customs | Audit → lane; physical inspection; OGA sampling and lab results; final declaration number | Final number and "released" recorded ✓; no lane, inspection appointment or OGA result ✗ |
| I1 | Release and collection | Broker, transporter | Exit gate pass; truck collection; port storage free time **(practice)** | "Released" only ✗ |
| I2 | | Importer | Return the empty container before detention charges start **(practice)** | ✗ |
| J1 | After | Importer, broker | Duty receipts, archive, amendments or refunds; broker invoices the client for fees | Record kept ✓; nothing on receipts, amendments or broker billing ✗ |

---

## 3. Coverage by party

| Party | Can you play it in the demo? | What works | What's missing |
|---|---|---|---|
| **Importer** | Yes | Files, checklist, requests, papers, broker appointment, messages, sharing with customs | Start from an order; payment terms; restrictions and duty estimate; what to do for its own documents (KUCAS); shipment tracking; arrival, charges, DO; duty payment status; container return |
| **Exporter / supplier** | Only as "See what Najd sees" | One request, upload, sign, checks, corrections | A workspace to log into in the demo; **creating** invoice and packing list in Sila; how-to for legalisation; shipping advice; sending originals |
| **Forwarder** | No | Submits AWB through a request | Workspace; booking; house BL vs master BL; arrival notice; local charges |
| **Shipping line / agent** | No | eBL issue and surrender (simulated); DO issued on surrender | Workspace; arrival notice; DO against a paper OBL and Civil ID; charges |
| **Broker** | Yes | Desk, client profiles, messages, declaration sheet, filing package, recording numbers | HS classification and duty estimate; OGA approvals tracker; payment-request status; lane and inspection; exit pass; **false urgency** (DOs counted as "owed" weeks early) |
| **Customs** | Yes | Pre-arrival queue, pack, questions, review, look-up and verify, brief, officers | Little; deliberately stays out of the decision |
| **Sila admin** | Yes | Verifications, review queue, rules, audit | — |

---

## 4. Why it feels hard to use

Found on the phone walk-through; each is a concrete screen.

1. **No "what now" anywhere.** The file opens on the checklist. Nothing says "Your supplier has been asked for 4 documents, due 6 Oct. You don't need to do anything yet." The broker's declaration page has a "Next step" panel; no other screen does.
2. **Everything looks equally urgent.** The checklist is one flat list with the same grey "To be submitted" badge for: things the user must do now, things another party owes, and things that can't happen until after arrival (BL, DO).
3. **Wrong prompts.** The importer is offered "Remind Al-Mirqab Brokerage (1)" for a delivery order due in 24 days. The broker sees "5 documents you owe" on the desk, mostly delivery orders weeks before the ship arrives, each with a Submit button.
4. **The new-shipment form asks for what the importer doesn't have yet** (the commercial invoice number, 12-digit HS codes, packages, gross weight: the supplier's invoice and packing list supply these) and not for what they do have (a PO or pro-forma, payment terms). It accepts an exporter in Saudi Arabia shipping from Jebel Ali without a question.
5. **Paperwork stages only.** The tracker reads Collecting → Ready to declare → Declared → Released. People think in the physical journey: ordered, shipped, arrived, cleared, collected.
6. **Internal words leak through:** "Baseline" (checklist layer, on the new-shipment preview), "Submission checklist", "pre-arrival lane", "sha256", "Awaiting next anchor batch", "Verify chain", "MDT-GULF-MIRQAB"; abbreviations "B/L", "DO", "Origin" in the home list.
7. **No first-run path.** A new company lands on an empty home with stats. Nothing says: verify your company, add your papers, appoint your broker, invite your first supplier.
8. **Requirements without instructions.** "Legalised by the chamber and the Kuwaiti embassy", "KUCAS certificate of conformity": true, but nothing says where, how, how long or what it costs.
9. **Phone layout:** the file's tab row hides "Messages" and later tabs; requirement text runs long under every row.

---

## 5. The rules for an intuitive flow

1. **Every file answers three questions at the top, for the person looking:** where is it, what do I do now, what happens next and who's on it.
2. **One primary action** per file per role, as a big button in that card. Everything else is secondary.
3. **Show only what can be done now.** Group the checklist into *Your turn*, *Waiting on others* and *Later*. Nothing is "owed" before it can exist.
4. **Start from what people have.** Open a file from a PO or pro-forma; the supplier's documents fill in invoice numbers, weights and HS codes; the broker confirms classification.
5. **Plain words, explained once, inline.** Each document has a one-line "how to get it" with where and roughly how long.
6. **Every action ends in a hand-off sentence:** "Sent to Al-Mirqab. They'll declare when the ship arrives on 25 Oct."
7. **The physical journey and the paperwork are one timeline.**

---

## 6. What to build, in order

**P1: make what exists usable (no new back-office functions)**

1. **Next-step card** at the top of every file, for every role, from a rule table (stage × role × what's open). Includes the hand-off sentence and the one button.
2. **Checklist regrouped** into Your turn / Waiting on others / Later; reminders only for items due within 7 days or overdue; delivery order not "owed" before arrival; desk counts only what's actionable.
3. **One journey tracker**: Ordered → Documents → Shipped → Arrived → Declared → Released → Collected, with the document state inside each step.
4. **Guided new shipment** in four short steps (supplier, goods, transport, broker), starting from an optional PO or pro-forma upload; invoice number, HS codes and weights optional and filled later from the supplier's documents.
5. **First-run setup** per role: importer (verify, papers, broker, first supplier), broker (licence, team, invite clients), exporter (verify, signatory). *Decided 2026-10-01: built later as a separate demo per user, from scratch. The current demo shows how the finished product works for internal understanding, so it starts with companies already set up.*
6. **Plain-language pass:** remove layer names and hashes from trader views (keep them in Details for those who look); every document gets "how to get it".
7. **Playable exporter, forwarder and shipping-agent personas**, so every party's workflow can be shown in a demo.

**P2: cover the real procedure**

8. Payment terms on the file (advance, cash against documents, L/C) and where the originals are.
9. Shipping advice and tracking: vessel or flight, voyage, containers, ETA changes, from the forwarder or carrier.
10. Arrival: the agent's arrival notice, local charges, DO against a paper OBL and Civil ID as well as eBL surrender; BL owed by the carrier or forwarder, house and master BL.
11. OGA approvals tracker per HS code (who issues it, where, lead time, status).
12. Broker tools: HS classification help and a clearly labelled duty estimate.
13. After filing: payment request status, audit lane, inspection appointment and OGA result, exit pass, port free time and container return dates.
14. Create documents in Sila: invoice and packing list from the order lines (exporter), house BL (forwarder).

**P3: later**

15. Banks: presenting documents under cash against documents or an L/C.
16. After clearance: duty receipts, amendments and refunds, broker billing.

---

## 7. Decisions, 2026-10-01 (after the second walk-through)

Workspaces belong to the companies that sign in (trading company, broker, customs, Sila). Suppliers, forwarders and shipping agents act through their request link and upload what their own systems issue; Sila reads and checks it. Sila does not generate their documents.

| Gap | Decision |
|---|---|
| Classification and duty | Integrate the public tariff: check each code read from the invoice, show its duty rate and the approvals it triggers, suggest a code where one is missing, estimate duty (labelled as an estimate). The broker confirms; MicroClear calculates. Demo: the real tariff lines for the demo goods. |
| Asking the supplier | One request with exactly the documents the goods, origin, transport and terms need: "Copy the request" and "E-mail it" give a ready message with what each document must show, the due date and the upload link. The supplier's link shows the same how-to per document. Documents come back only through the link. |
| Original documents | Track where the originals are: the supplier says how they were sent when it uploads the bill of lading (courier with tracking, through the bank, telex release or eBL); the guide tells the importer what that means for its payment terms; the importer marks them received. Banks later. |
| Approvals from other agencies | No connection for now (the same line as customs: their decision stays in their system). The certificate stays a checklist document with a status the importer or broker updates (applied, inspection booked, approved, rejected); what the goods must comply with sits in its sheet. Connecting the agencies belongs to the single-window stage. |
| Shipping | Vessel and voyage on the file; house and master bill of lading; the forwarder or agent updates the arrival date from its link. |
| Arrival | The shipping agent uploads its arrival notice (charges and free days) on its link; the broker pays outside Sila, marks it paid and hands in the original; the agent then gets its link for the delivery order. |
| After filing | Three lines the broker keeps current: duty (waiting for approval, paid), customs check (papers only, or inspection on a date), released; then collect by (end of free days) and return the empty container by. |
| First-run setup | A separate demo per user, built later. |
