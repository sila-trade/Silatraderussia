# 05 — North star: Kuwait's consolidated trade and customs platform

Decided 2026-09-30. This is Sila's main goal, commercially and otherwise. Every product, partnership and hiring decision is tested against it. Documents 03 (architecture) and 04 (roadmap) serve this goal; where they differ, this document wins.

> **Update (2026-09-30):** customs deals are attainable, so stage 2 runs alongside stage 1 as the **Kuwait Pre-Arrival Programme, run on Sila**. The product, its value for the whole chain and the deal shape are in [`06_CUSTOMS_PRODUCT.md`](06_CUSTOMS_PRODUCT.md).

---

## 1. The goal

**By the time Kuwait decides what replaces or renews its customs system (the MicroClear build-operate-transfer contract with GCS runs to about Feb 2030), Sila is the obvious platform to consolidate Kuwait's trade flows onto: the national trade single window, with customs processing inside it or directly behind it.**

We get there by starting at the edges nobody owns and growing inward: **documents → data → flow → core.**

### Why this is the prize
- Kuwait's customs system has run for 25 years as one private concession: GCS (Agility, now Makhazen) built MicroClear, earns from it, and exported it to other countries (notes 13, 14). The concession model is proven in Kuwait itself.
- The contract ends in roughly three to four years. KGAC must renew, replace or modernise.
- The layers around customs are empty:
  - **KPA has no port community system**: no shared platform for shipping agents, terminals, forwarders, trucking and customs (note 14 §2).
  - There is **no pre-arrival rule for sea imports**, and land pre-clearance only started in May 2026.
  - There is **no national document-verification layer**, and no Kuwaiti time-stamping or certification provider.
  - Cross-border data links (GCC customs link, the Saudi–Kuwait land link) are being built now.
- The 2026 Hormuz crisis showed the cost of a rigid trade system: routes moved overland within weeks. A resilient, corridor-agnostic platform is a national interest, not just a product.

### What success means
- **Commercially:** a long-term concession or public-private partnership with per-transaction revenue, a Kuwaiti-owned national platform, and a model we can export to other states. The same path GCS took, a generation later.
- **For Kuwait:** faster clearance, fewer trucks and containers stuck on paperwork, protected duty revenue (fake certificates of origin, undervaluation, duplicate invoices caught early), trade data kept and controlled in Kuwait, and one front door for every trader and agency.
- **For the company:** we build government-grade from day one: security to NCSC's national controls and ISO 27001, Kuwait hosting, Arabic-first, neutral governance and open standards. A platform a state can trust with its trade.

---

## 2. The start must be easy to swallow

Two lessons from 2026-09-30:
1. **Don't lean on one corridor.** The Saudi land lane matters during the Hormuz disruption, but the start must cover all modes (sea, air, land) and all origins (China, India, UAE, Saudi Arabia, Türkiye, Europe…). Corridors become plug-ins later.
2. **Don't ask companies to pay or to stop using email on day one.** CargoX only grew because Egypt made it mandatory. Without a mandate, any start that needs exporters and importers to sign up, pay and change habits is too big an ask.

### The start: Sila Broker Desk, free for customs brokers

Every declaration in Kuwait, in every mode, passes through a licensed customs broker (note 14 §1.3). Brokers are the one group that touches all the documents, feels the pain of re-keying and rejections every day, and decides which tools a shipment runs through. Win them and the documents follow, **without anyone else changing anything.**

How it works:
- **Documents flow through Sila** (updated 2026-10-01, see 07). Each shipment gets a file with Kuwait's submission checklist. Importers, exporters and forwarders submit their documents into it inside Sila; a supplier who isn't a member yet gets a request link by e-mail and submits in Sila. E-mail only carries notifications and links, never documents, and there is no WhatsApp channel.
- **Sila reads everything.** It classifies attachments (invoice, packing list, certificate of origin, B/L, air waybill, road consignment note, delivery order, permits) and extracts the fields with AI, in Arabic, English and other languages, with human review when confidence is low.
- **Sila builds the shipment file.** It groups documents by B/L, air waybill, road note and invoice numbers, and shows what's missing (for example a food-authority permit for certain HS codes).
- **Sila checks before customs does.** Weights and packages match across documents; HS codes are valid for the GCC tariff; values are plausible; duplicate invoices, sanctioned parties and unknown issuers get flagged.
- **The broker gets a copy-ready declaration sheet** laid out in MicroClear field order, so entry takes minutes and has no typos. The broker still files in MicroClear as today. No scraping or automation against government portals without KGAC's consent (04 §E14).
- **Every file leaves an evidence pack.** Documents are fingerprinted and time-stamped, the broker signs with PACI Mobile ID, and anyone can verify them later on the public verify page.
- **Extras brokers value:** a searchable archive for record-keeping duties, status tracking, and an optional link so the importer can see where the shipment stands.

Why it's easy to swallow:
- **Brokers** get hours back and fewer rejections, free.
- **Importers and exporters** do nothing new and pay nothing.
- **Customs** gets cleaner declarations without changing any system.
- **We** get the documents of Kuwait's imports flowing through Sila, which is the foundation for every later stage.

### The customs track in stage 1: "Sila for Customs", free and zero-integration

CargoX's customs functions (authority accounts that receive filings, the government-branded "Egypt Smart Trade" tenant, direct declarations into Abu Dhabi Customs, pre-load data to the UAE's national advance information centre, NAFEZA validating documents inside CargoX) all came with a government agreement (notes 04, 09). We can't wait for one, so stage 1 gives customs value with **no contract, no IT change and no cost**:

1. **Verify a document.** Every Sila-prepared document carries a reference and fingerprint (Sila prints no QR). Any officer enters it, or drops the file, on Sila's verify page and sees whether it's genuine and unaltered, who signed (Mobile ID), when, and whether the issuer is verified.
2. **Check report inside the declaration.** The broker uploads a one-page Sila check summary with the documents (MicroClear already takes uploads): weights and packages, HS codes, values, sanctions. Officers see our checks without us touching their system.
3. **Free customs accounts.** Officers look up any Sila-prepared shipment by declaration or B/L number and see the verified pack. Posts can opt in to heads-up notices of tomorrow's arrivals for shipments the trader agreed to share.
4. **Monthly integrity brief** for KGAC's risk unit (aggregate, anonymised): discrepancy rates by lane and product, suspicious issuers, duplicate invoices, typical values by HS code.
5. **Offered as crisis support** during the Hormuz disruption, to clear rerouted land traffic faster. Goodwill without a tender.

The result: officers using Sila, a relationship with the risk unit, and evidence in customs' own words. That is what becomes the stage-2 pilot.

---

## 3. The stages

| Stage | What we offer | Who adopts | What we ask of government | Gate to the next stage |
|---|---|---|---|---|
| **0. Foundations** (months 0–3) | Company set-up, Kuwait hosting, security baseline, 5–10 brokerages as design partners | Design-partner brokers | Nothing | Broker Desk MVP in daily use at design partners |
| **1. Documents: Broker Desk + Sila for Customs** (months 3–12) | Shipment files with the submission checklist, documents submitted through Sila, AI reading, shipment files, cross-checks, copy-ready declarations, evidence packs, electronic delivery orders with willing shipping agents. For customs: scan-to-verify QR, check report inside the declaration, free customs accounts with shipment look-up and opt-in heads-up notices, monthly integrity brief | Brokers first; shipping agents; importers passively; customs officers and the risk unit | Nothing (free accounts; no contract, no IT change) | A meaningful share of Kuwait's monthly declarations prepared in Sila; measured drop in rejections and preparation time; officers actively verifying; the risk unit asks for a pilot |
| **2. Data: pre-arrival desk** (months 9–24) | With the trader's consent, brokers share pre-arrival packs with customs. Customs gets a pre-arrival screening and verification desk (our government workspace) for all modes: see shipments before arrival, screen risk, request information, plan inspections. Other agencies (food authority and others) see their shipments. Issuers join: MOCI certificates of origin and KCCI legalisations verified at the source. | KGAC risk unit, other agencies, issuers | A memorandum of understanding and a pilot. **We give customs data; the decision stays in MicroClear.** Incentive for traders: faster, green-lane release on pilot lanes | Signed pilot; published release-time improvement; customs asks for more lanes |
| **3. Flow: port community system** (months 18–36) | What KPA lacks: delivery orders, container release, terminal status, gate appointments, trucking. Payments via licensed providers. eBLs received from any carrier platform (DCSA/PINT), bank presentation. Corridor plug-ins: Saudi (ZATCA), UAE, GCC customs link, Iraq. A sanctioned direct data channel with MicroClear/GCS | KPA, terminals, carriers, shipping agents, banks, forwarders (CargoWise connector) | KPA partnership or designation; data-exchange agreement with KGAC/GCS | Sila is how Kuwait's trade community exchanges documents and status |
| **4. Core: consolidation** (the ~2030 decision) | The national trade single window: one front door for all trade and all agencies, with the declaration, risk, duty and release engine inside it (built by us, or a partner's engine behind our window) | Government | A long-term concession or public-private partnership (the model GCS has) | — |

---

## 4. How we make money along the way

Revenue must never be the thing that blocks adoption. It follows value:
1. **Stage 1:** free for brokers. Later, premium seats and features for large brokerages.
2. **Stage 2:** a small per-shipment fee once the Desk is where shipments are prepared, charged the way brokers already charge their clients (inside the broker fee), never forced on exporters abroad. Verification services for banks and insurers (duplicate-financing and document-fraud checks).
3. **Stage 3:** transaction fees for delivery orders, release and payments, and platform fees from port and terminal participants.
4. **Stage 4:** a per-transaction concession, like GCS's.

---

## 5. How we treat the people who could stop us

- **GCS / Makhazen (runs MicroClear, Shuaiba terminal):** the strongest incumbent. Treat as a potential partner, integrator or acquirer, not only a rival. Never threaten their system before we're asked to. Stages 1–2 make MicroClear's inputs better.
- **KGAC:** the customer for stages 2 and 4. Win them with results on their own priorities: release time, duty protection, fraud, resilience.
- **KPA and terminal operators (GCS at Shuaiba, Alghanim/CyberLogitec at Shuwaikh, AD Ports MoU):** the customers for stage 3.
- **Brokers:** our first users and our distribution. Protect their role; never cut them out.
- **MOCI, KCCI, PACI:** issuers and identity. Connect early; they make "genuine" provable.
- **Banks:** verification and document presentation; later, trade finance.
- **CargoX and other document platforms:** interoperate (DCSA/PINT); compete on being the Kuwaiti national layer, not on price.

---

## 6. Principles for every decision

1. **Give value before asking for change.** No step may require a party to change behaviour or pay before they've seen value.
2. **Complement the incumbent systems until we're asked to replace them.**
3. **Every flow leaves verified data behind.** The trusted picture of Kuwait's trade is the moat.
4. **Government-grade from day one:** security, residency, audit, Arabic.
5. **Mode- and origin-agnostic.** Corridors are plug-ins, never the strategy.
6. **Partners over enemies.**

---

## 7. Risks to the goal

| Risk | Mitigation |
|---|---|
| Incumbent resistance (GCS/Makhazen) and relationship-driven procurement | Partner-first stance; results on public KPIs; local shareholders and advisers; stay complementary until invited |
| Brokers worry about client confidentiality | Data stays in Kuwait; per-client consent; brokers own their files; nothing is shared with customs without the trader's consent |
| AI reading errors | Human review on low confidence; checks are advisory; the broker always decides |
| No customs pilot | Stage 1 stands on its own value; publish anonymised results on rejections and delays to make the case |
| The 2030 timeline is tight | Stages overlap; stage 3 (port community system) is valuable even if the customs core is renewed with GCS, and makes us the natural partner either way |
| Political or regional shocks | Kuwait hosting across two sites; corridor-agnostic design; emergency relocation run-book (NCSC Circular 1/2026) |

---

## 8. What changes in the product now

1. **Next module to build: Sila Broker Desk**, a fourth workspace. It covers shipment files with the submission checklist, documents submitted through Sila (07), AI extraction, shipment files, cross-checks, the copy-ready declaration sheet and evidence packs.
2. **The government workspace follows the stages.** Stage 1: the free customs account (scan to verify, shipment look-up, heads-up notices, integrity brief). Stage 2: the pre-arrival screening and verification desk, whose decisions record the MicroClear declaration reference, so it's clear the legal decision is made in MicroClear.
3. **The company workspace stays** for importers and exporters who want more: envelopes, eBLs, pre-clearance status.
4. **Port community system modules** (delivery orders, release, gate appointments) come after the pilot.
