# 14. External research: the Kuwait integration landscape (systems we must integrate with or host on)

- **Prepared:** 2026-09-30.
- **Scope:** the concrete systems a Kuwaiti CargoX-class platform would connect to or run on, and how the integration would work technically: customs (KGAC), ports (KPA and terminals), PACI Mobile ID, MOCI and KCCI, payments, banks, carriers and forwarders, hosting, and time-stamping/PKI.
- **Builds on:** `13_ext_kuwait_legal_regulatory.md` (laws, regulators; cited here as [K*]) and `12_ext_ebl_legal_standards_competitors.md` (global eBL platforms and DCSA). Facts already established there are not repeated unless this note adds something new.
- **Purpose:** resolve the **[verify]** items in `03_TARGET_ARCHITECTURE_KUWAIT.md` §8–9.

**Conventions**
- `[In]` is a source tag for this note; the list is at the end, with dates. `[Kn]` refers to note 13's source list.
- **(inferred)** marks my analysis, not something a source says.
- **UNVERIFIED** means only a secondary, low-reliability or search-summary source was found.
- **CONFLICT** means sources disagree.

**How the research was done**
- The live KGAC sites (`customs.gov.kw`, `kgac.gov.kw`, `cs.kgac.gov.kw`, `gtap.gcskw.com`) reset the connection from this environment throughout, as they did for note 13. **I worked around this by retrieving archived copies from the Internet Archive (Wayback CDX API)**. That gave primary KGAC documents: the e-services user guide, the import workflow diagram, the browser guideline for the customs system, the site navigation as of Feb 2026, and the Arabic text of the GCC Common Customs Law.
- The WTO TFA database led to KGAC's own **single-window notification (PDF created 2 Jun 2025)**.
- These sites were read live: KPA, MOCI, CBK registers, CITRA's cloud-permission list, the PACI Mobile ID site, Google Cloud and Microsoft region lists, PSP developer portals, and a Commercial Bank of Kuwait KNET merchant agreement.
- `e.gov.kw`, `kuwaitchamber.org.kw` (Sucuri challenge), `knet.com.kw` (Cloudflare), `msc.com` and `icsinspections.com` returned 403. Facts from those organisations come from other sources.

---

## 0. Executive summary

1. **KGAC's customs system in 2026 is still MicroClear, run by GCS under the Feb 2005 25-year BOT (to about Feb 2030).** [I1][I2][I3]
   - GCS (Global Clearinghouse Systems) stayed with the Kuwait-listed parent (Agility KSCP, **renamed "Makhazen" in Nov 2025**) when Agility's international businesses were spun off. The MicroClear software brand (ICS) sits in Agility Global PLC [I15].
   - KGAC's own **June 2025 WTO single-window notification** describes MicroClear as the platform for eDeclarations, digital documents, duties, audit and inspection at all ports. It says MicroClear routes declarations to **18 integrated government agencies** under **Cabinet Resolution 73/2015**, and provides "electronic data exchange with all shipping agents and ports authorities through one single interface and multiple integration channels" [I9].
2. **No public API, developer portal or message specification exists for KGAC.** [I4][I6][I7][I9]
   - Traders reach the system through web portals:
     - `cs.kgac.gov.kw`, the core customs system. As late as 2022 it required **Internet Explorer 9–11, or Edge in IE mode** [I6].
     - `eservices.kgac.gov.kw` for broker and organisation services, KNET duty payment and appointments [I4][I9].
     - An OGA release login.
   - System-to-system channels do exist, but they are closed:
     - shipping agents and ports exchange data electronically [I9];
     - express couriers have had "direct automated linkage" since at least 2018 [I10].
   - Formats are not published. EDIFACT or XML is likely (inferred).
3. **Roles in the import flow are fixed** (KGAC's import workflow [I5]).
   - The carrier's **shipping agent (CSA) files the manifest (MRN), the bill of lading and the delivery order (DO)** in the customs system.
   - A **licensed customs broker** (Kuwaiti national, examined, bank guarantee) creates the declaration against the BL and DO, attaches documents, calculates duty and pays.
   - KGAC auditors approve, inspection follows, and the system generates the exit gate pass [I5][I8].
   - Supporting documents must be **uploaded electronically**: Customs Instruction 50/2003 Art. 17, amended in July 2018 [I10].
   - **A platform can therefore only reach KGAC through a broker or agent, or through a new B2G channel that KGAC grants** (inferred).
4. **The sea-manifest deadline is 36 hours after the ship enters port, not "63".** The Arabic text of GCC Common Customs Law Art. 30(e) reads "خلال ست وثلاثين ساعة من دخول السفينة إلى الميناء" [I11]. This resolves a gap in note 13. It is a post-arrival deadline. There is **still no statutory advance-manifest rule for sea imports into Kuwait** (inferred), although Maersk freezes Kuwait BL data 96 hours before arrival [I47].
5. **Pre-arrival exists only for land imports** (Customs Instruction 24/2026, May 2026 [K41][K42]).
   - It works inside MicroClear. Importers or their representatives file before the goods arrive, and the declaration lapses after 30 days.
   - The GCC customs link (live 2 Jan 2026) runs over the Gulf network. The GCC Customs Union Authority contracted **Malomatia** (Qatar) in July 2025 for a central data-exchange platform [I13].
   - A **Saudi–Kuwait pre-arrival data link for Al-Khafji and Al-Ruqai** is due by end-2026 [I14].
6. **Context that changes priorities: the 2026 Gulf shipping crisis.**
   - After US/Israeli strikes on Iran, the IRGC closed the Strait of Hormuz on **28 Feb 2026**, and all major lines suspended Gulf transits [I59].
   - In Sep 2026 traffic is still a trickle: about 7 vessels a day [I59].
   - Maersk's Kuwait page says its Shuwaikh and Shuaiba calls are "served by US flagged vessels only" [I47].
   - Mubarak Al-Kabeer port was hit in March 2026 [I22].
   - Kuwait's imports are therefore running heavily **overland via Saudi Arabia**. This is why the **land pre-clearance** and the **Saudi–Kuwait link** matter most right now (inferred).
7. **KPA has no live port community system and no transactional e-services.** [I18][I23]
   - Its site offers vessel and container tracking, tariffs, and a list of 14 **KPA-approved shipping agents**. The release chain is: shipping agent (fees, then DO) → broker → customs → collection [I18].
   - Terminals:
     - **Shuaiba Container Terminal is operated by GCS** (since 2016, re-awarded Dec 2023) [I2][I17].
     - **Shuwaikh is getting CyberLogitec's OPUS Terminal M** TOS (4 Sep 2026) through Alghanim Specialities [I19].
     - AD Ports signed an MoU on Shuaiba container operations (15 Dec 2025) [I21].
     - Mubarak Al-Kabeer phase 1 (2.7m TEU) is under CCCC EPC (Dec 2025) [I22].
   - KPA's FY2026-27 plan includes an e-signature platform, ECM and data centres [I23].
8. **PACI Mobile ID ("Hawyti"/KMID) is integrated through PACI's written permission and SDK. No public documentation, fee schedule or signature-format specification exists.** [I24][I25]
   - Signing works as remote signing: PACI signs the document hash after the user approves, and verification is through PACI APIs [I25].
   - **Residents can sign in 2026, but only after enrolling at a self-service kiosk.** In-app activation (since 9 Jul 2026) is for citizens only [I26][I27].
   - 7,659 users had activated in-app by 16 Jul 2026 [I27]. Banks are integrating fast: Weyay Bank in Jul 2026 [I28], and a CBK mandate for exchange companies in Apr 2026 [I29].
   - PACI's national PKI is an **in-country VeriSign National PKI platform (2009)** [I30]. **No Kuwaiti root is in Microsoft's or Mozilla's trust store** [I58], so PACI signatures will not validate "out of the box" in PDF readers (inferred).
9. **MOCI has no KYB API.** [I33][I34]
   - All services are login-only portals (`ereg`, `eco`, `e-kbc`, `aml`, …). The smart-licence barcode is the only machine-verifiable artefact [K20]. UBO data is not public [K23].
   - A commercial KYB aggregator claims live company, shareholder and UBO data **from the KCCI registry** through an OAuth2 API [I34].
   - **KCCI's signatory register** covers authorised signatories, e-authenticated with Mobile ID since 2021 [I32]. It is the practical way to link a signer to a company.
10. **Payments** (CBK registers read on 2026-09-30 [I36]):
    - **Large e-payment service providers:** Tap, Hesabe, UPayments.
    - **Large e-money provider:** MyFatoorah, now listed as a large e-money provider rather than an e-payment provider.
    - **KNET** is the registered e-payment system operator.
    - KNET online is **redirect-only and KWD-only** [I38].
    - Direct KNET goes through a bank merchant agreement with **next-day settlement** [I37].
11. **Banks** [I40]–[I46]:
    - **No Kuwaiti bank has a public corporate/trade API, eUCP presentation service or eBL acceptance** that I could find.
    - Digital trade exists only as bank portals: Burgan "TBS Online" LC/LG issue and amend (21 Oct 2025) [I41]; KFH QR verification of LCs and LGs (28 Sep 2025) [I42]. NBK holds about 30% of Kuwaiti trade finance [I40].
    - Rails: SWIFT (CBPR+ ISO 20022 for payments; MT7xx for trade); the KASSIP RTGS has run on ISO 20022 since 2021 [I45].
    - CBK Open Banking is **still at the draft stage** (Jun 2025) [I44].
12. **Carriers calling Kuwait** are, per KPA's tracking list: APL, Arkas, CMA CGM, COSCO, Evergreen, Hamburg Süd, Hapag-Lloyd, HMM, Maersk, MSC, ONE, OOCL, Safmarine, Sealand, Sinokor, Turkon, Wan Hai, Yang Ming and ZIM [I18].
    - Every DCSA member except PIL is on the list, and their eBL platforms are known from note 12.
    - At the Kuwait end:
      - the DO is released against the **endorsed original BL or seaway bill plus a Civil ID copy**;
      - telex release costs KD 10 per BL (Maersk) [I47].
    - Forwarders: DSV (which took over Agility's forwarding) runs on **CargoWise**, with its in-house "Tango" system rolling out from 2027 [I49].
13. **Hosting: no hyperscaler region is live in Kuwait on 2026-09-30.**
    - Google's region list shows only Doha, Dammam and Tel Aviv in the Middle East [I50]. The Azure regions list has no Kuwait region [I51].
    - Google signed a CITRA land lease on 18 Dec 2024 [I52]. Microsoft only announced its region, in Mar 2025 [K36].
    - CITRA lists **"official permission"** for AWS (including **Outposts**), Microsoft (including **Azure Stack HCI**), Google Cloud, Salesforce and Palo Alto Prisma [I53], plus Oracle SaaS [I54].
    - **CITRA-licensed local cloud service providers found:** LEAN Services (Apr 2022), Ooredoo (May 2022) and Huawei Cloud (Jul 2022) [I55].
    - NCSC's emergency Circular 1/2026 allows "approved cloud providers under framework agreements (e.g. Google Cloud, Microsoft)" [I57].
14. **Time-stamping and seals:** no licensed Kuwaiti certification or time-stamping provider, and no organisation-seal certificate product, was found. **PACI is the only operating national PKI** [I30][I31]. This confirms the §8 [verify] in 03 as a gap. The fallback should be a foreign qualified RFC 3161 time-stamping authority plus public anchoring (inferred).

---

## 0.1 Context: the 2026 Gulf shipping disruption and what it does to the product

| Date | Event | Source |
|---|---|---|
| 28 Feb 2026 | IRGC declares a full blockade of the Strait of Hormuz after US and Israeli strikes on Iran. Maersk diverts its ME11/MECL services. Hapag-Lloyd suspends Hormuz transits. MSC suspends Middle East bookings. CMA CGM tells its Gulf vessels to shelter. | [I59] (container-news, 28 Feb 2026) |
| Mar 2026 | Mubarak Al-Kabeer port project sustains "material damage" in a drone and cruise-missile attack | [I22] |
| Mar–May 2026 | KGAC activates emergency plans, "including the rerouting of shipments", and round-the-clock field teams. KPA coordinates with customs, MOH, PAFN, PAI and EPA to speed clearance. | [I12] (Kuwait Times, Apr–May 2026) |
| 13 May 2026 | **Customs Instruction 24/2026:** electronic pre-clearance for **land** imports | [K41] |
| 19 Jun 2026 | Despite a US–Iran ceasefire, lines have not resumed transits. About 51 box ships (300k TEU) are stuck in the Gulf. Hapag-Lloyd expects at least 3 months to normalise. | [I59] (FreshPlaza, 19 Jun 2026) |
| 1 Aug 2026 | Saudi–Kuwait agreement on a land customs data link (Al-Khafji, Al-Ruqai), with pre-arrival processing; no completion date given (the year-end date in the article is the railway's) | [I14] |
| 7–8 Sep 2026 | About 7 commodity vessels a day through Hormuz, against about 150 before the conflict | [I59] (Prothom Alo, 8 Sep 2026) |
| 29–30 Sep 2026 | Maersk Kuwait import page: container-yard (CY) acceptance at Shuwaikh and Shuaiba; "Both ports are served by US flagged vessels only". Advisory "Maersk Operations through Strait of Hormuz", 29 Sep 2026. | [I47] |

**Implications (inferred)**
- For the launch horizon, much of Kuwait's containerised import traffic arrives **by truck from Saudi ports** (Dammam, Jeddah) through Nuwaiseeb/Al-Khafji and Salmi/Al-Ruqai.
- Such goods may already have been **cleared at the GCC first point of entry** under the GCC Unified Guide [I7], in which case they move to Kuwait as intra-GCC traffic.
- For the product this means:
  - (a) the pre-arrival wedge should start with **land pre-clearance document packs**, not a sea ACI;
  - (b) a **Saudi ZATCA plug-in** becomes relevant early (ZATCA's advance manifest has been mandatory since Oct 2025 [K66]);
  - (c) eBLs for Kuwait cargo will often end at a Saudi port, followed by a road leg. That argues for **multimodal/through transport documents and electronic delivery orders**, not port-to-port eBLs alone.

---

## 1. Kuwait General Administration of Customs (KGAC)

### 1.1 Operator, system and contract

| Item | Finding | Source |
|---|---|---|
| Authority | General Administration of Customs (الإدارة العامة للجمارك). DG **Yousef Al-Nuwaif** (Jan 2026). Deputy for Ports, Search and Customs Investigation **Saleh Al-Omar**. | [I12] |
| System | **Kuwait Customs System = MicroClear®** (brand of ICS, Agility). Modules implemented: Cargo (manifest), Declaration, Inspection, Exit Gate, RILO, **Maqasa GCC** (GCC duty clearing), Direct Duty Transfer, Passenger Receipt, Bonded Warehouse, Vehicle Registration, Free Zone, Revenue Collection, Price Valuation, **Broker Registration**, statistics. Over 90% of declarations are electronic; 99.9% uptime claimed; Oracle Financials back office. | [I1] |
| Operator | **Global Clearinghouse Systems (GCS)** under a **25-year BOT signed 9 Feb 2005** ("six major reform programs"). That puts the end at about **Feb 2030** (inferred). GCS also runs customs inspection yards at Shuaiba (about 180 containers a day), Shuwaikh (about 600 a day), Nuwaiseeb (about 350 trucks a day) and Sulaibiya, as well as the K9 unit. | [I2][I3] |
| Corporate owner in 2026 | Agility Public Warehousing Co KSCP (Boursa Kuwait) kept its Kuwait businesses, **GCS included**, and its international businesses went to Agility Global PLC (ADX). The Q2 2025 results describe GCS as one of those retained businesses (search summary; UNVERIFIED wording). **Agility KSCP rebranded as "Makhazen" on 8 Nov 2025.** Makhazen held 25% of Agility Global after the Jul 2025 distribution. Agility Global's business list still includes **"MicroClear by ICS"**. Net effect: **the operator (GCS/Makhazen) and the software house (ICS/Agility Global) are now different listed groups** (inferred). | [I15] |
| Support desk | "MicroClear support team", **mcsupport@agilitylogistics.com**, tel. 24981423 (in the 2018 guide, archived 2025) | [I4] |
| Relationship risk | A Court of Appeal ruled for KGAC against GCS in Sep 2022, on a separate "supporting services" contract (search summary; UNVERIFIED). Agility published further "legal cases" disclosures in Jun, Jul and Nov 2025; their content was not read. | [I16] |
| Stated agenda (Jun 2026) | At WCO Council sessions 147–148, KGAC described its reform agenda as "pre-clearance system, automation of customs procedures, enhanced risk management and smart targeting, and expansion of information-sharing" | [I12] (Times Kuwait, 28 Jun 2026) |

### 1.2 Portals and e-services (as listed on KGAC's site, archived 7 Feb 2026 [I7])

| Portal | What it does | Who uses it | Interface |
|---|---|---|---|
| `https://cs.kgac.gov.kw` (نظام الجمرك الآلي) | The MicroClear customs system: manifests, BL/DO, declarations, duty, audit, inspection, exit gate | Shipping agents (CSA), brokers, KGAC staff, OGAs | **Web portal. A 2022 guideline shows it needs IE 11 or Edge "IE mode"**, configured by registry or group policy; its browser check page lists only IE 9/10/11 [I6] |
| `https://eservices.kgac.gov.kw` | "Kuwait Customs eServices": **Broker Services, Organization Services** [I7 archive 2020]. User registration with Civil ID, mobile and e-mail. Company attachment with CR number, Civil ID, **authorised signatory**, commercial licence type and number, **import licence** (permanent/temporary) and industrial licence, then document upload. Request tracking. **KNET payment of duties and deposits against payment requests the broker raises** on a specific declaration. Broker licence applications (TFA Art. 10.6.2). E-appointments. Cash self-declaration. | Importers and exporters (organisations), brokers | Web portal (a single-page app, inferred from its `#/pages/…` routes). Registration ends with printing the form and visiting the project team at Shuwaikh (2018) [I4] |
| `kgac.gov.kw/Oga/Login` | "Releases by government agencies" (إفراجات الجهات الحكومية) | OGAs | Web portal |
| `https://alsoorservices.kgac.gov.kw` | "Electronic correspondence service" (خدمة التراسل الإلكتروني) | Not determined | Web portal |
| `masdr.kgac.gov.kw`, "Sharek" app (`com.sharek.gcs`) | Public communication and feedback apps (GCS-built) | Public | Apps |
| `gtap.gcskw.com` | GCS "Self-Service Technologies" online payment of GCS/port bills | Traders | Web (unreachable here) [I2] |

**Duty payment flow (2018 guide [I4]).**
1. The broker raises an e-payment request in the customs system against a **temporary declaration number and delivery order**. Categories: duty, unloading fees, storage (أرضيات), fines, deposits, certificates, printed forms.
2. The importer approves or rejects it on eServices and pays by **KNET debit card** (full amount only).
3. The system notifies the broker's in-system inbox.

A platform could reproduce the "payment request" pattern but cannot take over the payment itself (inferred).

### 1.3 Import process and roles

**KGAC "High Level work flow for IMPORT process" [I5]**

| Lane | Steps |
|---|---|
| **CSA** (shipping agent, وكيل الشحن) | **MRN**: issues the manifest (بيان الحمولة) → **BOL** → **DO** (إذن التسليم) |
| **Broker** (المخلص) | Create new import declaration → attach required documents → add invoice and invoice items → calculate duty → add payment details → submit. System gives a **temporary declaration number**. |
| **Customs auditor** | Declaration received in inbox → review → approve or reject. If approved: "Audited and in Red" or equivalent status; **declaration number generated**. |
| **Inspection** | Inspection → approve or reject. System creates the **exit gate** and **exit passes** by number of vehicles. |

**Rules and practice that constrain the design**

| Rule / practice | Content | Source |
|---|---|---|
| Brokers only | "Customs procedures are carried out through the customs broker, the intermediary between the trader and KGAC". General broker licence: **Kuwaiti national**, passes KGAC exam, not a government employee, fixed address, KGAC-approved seal, **bank guarantee**. Licences are applied for through eServices, and the licensed-broker list is visible to registered consignees. | [I8][I9] |
| Documents required (KGAC FAQ) | Manifest (for land and small vessels); detailed certified original invoices with HS codes, quantities and weights; certificate of origin; commercial registration; proof of duty payment; **valid signature authentication (اعتماد توقيع)**; legal-address declaration; OGA certificates | [I8] |
| **Paperless attachments** | Customs Instruction **50/2003 Art. 17 amended (Jul 2018)**: all declarations are automated. Supporting documents are **electronically archived in the automated system**. Paper is not accepted 60 days after publication. **Express mail companies and immediate-settlement declarations use "direct automated system linkage"**. | [I10] |
| Sea manifest timing (law) | GCC CCL **Art. 30(d)–(e)**: the master submits the manifest, stores manifest, passenger list, list of goods to discharge, BLs and any required documents "**within 36 hours of the ship entering port**, excluding official holidays". **This resolves note 13's "sixty-three hours" as a mistranslation.** | [I11] (Arabic text hosted by KGAC, archived 2009) |
| Sea manifest timing (practice) | Maersk Kuwait: no BL/seaway-bill amendments within **96 h of arrival** without destination approval. For switch BLs or foreign consignees, the Kuwaiti cargo receiver must be updated 96 h before discharge. Amendments after manifest filing cost KD 10. The DO needs the **endorsed OBL or seaway bill plus a Civil ID copy**. An old DO must be returned "if bayan not prepared". | [I47] |
| Pre-clearance (land) | Instruction 24/2026. Importer or representative files "through the automated system" before arrival. Auto-cancelled if the goods do not arrive within 30 days. | [K41][K42] |
| Other agencies inside the flow | Restrictions and prohibitions are configured per HS code, with the approving agency, in the customs system; OGA approval is mandatory before release | [K45] |
| Other digital documents | PAI/KUCAS **Certificates of Conformity have been digital since Dec 2024** (no longer on security paper) (secondary) | [I35] |

### 1.4 Machine interfaces: what exists, what is published

| Question | Answer | Confidence |
|---|---|---|
| Public API / developer portal / sandbox | **None found** | High. Nothing on the KGAC site map [I7]; the TFA notifications only point to portals [I9] |
| B2G channels that exist | (a) **Shipping agents and ports authorities**: "electronic data exchange … through one single interface and multiple integration channels" [I9]. (b) **Express couriers**: "direct automated system linkage" (2018) [I10]. (c) **OGAs**: the single-window routing engine. (d) **GCC**: "data and process integration with both KSA customs and GCC Information Center" [I9]. (e) **Banks and KNET** for payments; the Central Statistical Bureau and **KCCI** for data sharing [I9]. | High that they exist; formats unknown |
| Message formats | **Not published.** GCS markets MicroClear/e-Container Terminal as "interfacing to third-party systems using UN/EDIFACT standards" [I2]. CUSCAR/CUSDEC/CUSRES-style EDIFACT or XML is plausible (inferred). | Low |
| Third-party "KGAC JSON API" claims | An Odoo add-on (ERP Heritage, Australia) says it posts to a "documented General Administration of Customs JSON envelope" with a bearer key. **It ships in mock mode, and "live sandbox round trips are not yet verified against the real regulator"** [I60]. Treat it as **not evidence** of a KGAC API. | High |
| Broker/agent software market | No CargoWise Kuwait customs module was found. The WiseTech customs product lists do not include Kuwait (search) [I49]. Brokers appear to key directly into MicroClear (inferred). | Medium |
| Web-portal technology | Legacy ASP.NET plus IE-mode dependency (2022) [I6]. **Screen-scraping or RPA would be fragile and unauthorised** (inferred). | High for 2022; 2026 state unknown |

### 1.5 Single window, GCC link and corridors

- **KGAC's single-window model** (WTO Art. 10.4.3 notification, PDF dated 2 Jun 2025 [I9]):
  - Customs is the **lead agency**. Traders, transporters and logistics providers submit once, through MicroClear.
  - Built under **Cabinet Resolution 73/2015** on integration with government agencies.
  - The 18 integrated agencies are: MOCI, MOH, PAFN, EPA, PAAF, PAI, KPC, **KPA**, Ministry of Information, MOI, Fire Force, CITRA, MOFA, **PACI**, KDIPA, **CBK**, DGCA and the Central Statistical Bureau.
  - The operating model diagram shows OGAs (Municipality, EPA, MOH), banks (CBK, **KNET**), discharge, the trade community (importers, **brokers, shipping agents**) and data sharing (CSB, **Chamber of Commerce**).
  - **The brand "Mubaasher" does not appear in KGAC's own notification.** It appears only in an aggregator [K45-alt]. It is still UNVERIFIED.
- **GCC customs link:**
  - Phase 1 live 2 Jan 2026 over the "Gulf network". It exchanges declaration data and supporting documents [I12][K44].
  - The **GCC Customs Union Authority signed Malomatia (16 Jul 2025)** to build a "unified central platform" for real-time exchange among GCC customs [I13].
  - KGAC's site links the GCC "unified guide for customs procedures at first points of entry", the GCC AEO programme and the advance-rulings guide [I7].
- **Saudi–Kuwait land link** (Al-Khafji, Al-Ruqai): pre-arrival data "directly from the exporting country", "standardised data models"; no completion date given. The "on track for completion by year-end, 3 of 5 milestones" in the same article is the railway project's [I14].
- **Other bilateral work:** a Customs–PAI e-payment link for industrial exemptions (26 Aug 2026) [I12]; a KGAC delegation visited UAE ICP/customs (28–31 Jul 2026) (search).

### 1.6 What this means for the platform (inferred)

1. **There is no plug-in point today.** A filing adapter cannot "submit to KGAC" without a new, KGAC-granted channel. The only lawful submitters are **brokers** (declarations) and **shipping agents** (manifest, BL, DO).
2. **The realistic phase-1 product is broker assistance.**
   - The platform collects, validates and signs the document set from the foreign exporter or forwarder: invoice, packing list, CoO, BL/AWB/CMR, OGA certificates, KUCAS CoC.
   - It does this before arrival, keyed on identifiers KGAC already uses: **MRN, BL number, DO number, importer's CR number and import-licence number, broker licence number, temporary and final declaration numbers**.
   - The broker then uploads to MicroClear. Instruction 50/2003 Art. 17 already requires electronic attachments.
3. **A B2G channel is a commercial negotiation with KGAC and GCS/Makhazen**, not a technical integration.
   - GCS already runs the "multiple integration channels" for shipping agents and express couriers.
   - Timing matters: the BOT ends around 2030, so a successor system or tender is likely to be scoped from about 2027–2029 (inferred). Our data model should be **WCO Data Model–aligned** so it can target MicroClear, a successor system, or the GCC platform.
4. **Security and classification:** any B2G channel will bring NCSC data classification (Decision 1/2025) and possibly NBCC designation into scope ([K31][K33]).

---

## 2. Kuwait Ports Authority (KPA) and terminals

### 2.1 Ports (KPA statistics for 2024, read 2026-09-30 [I18])

| Port | Role | Key 2024 figures | Agencies on site |
|---|---|---|---|
| **Shuwaikh** | Main commercial port near Kuwait City (21 berths) | **613,093 TEU**; 3.23m t general cargo; 177,394 cars; 1,419 vessels | MOH, MOI, EPA, MOCI, PAAF, MoC, PAI, **Customs**, Municipality, MoInfo, MEW |
| **Shuaiba** | Industrial port, Ahmadi (20 berths) | **282,870 TEU**; 23.7m t general cargo; 2.7m t clinker; 2,908 vessels | Similar |
| **Doha** | Small and traditional vessels, GCC/regional trade (9 berths) | 878 vessels; 749k head of livestock | Similar |
| **Mubarak Al-Kabeer** (Bubiyan) | Under construction. Phase 1: 1,200 m container quay, **2.7m TEU**; later more than 8m TEU. CCCC US$4bn EPC (Dec 2025); Egis PMC (Jan 2026); "implementation phase" (Jul 2026); war damage Mar 2026. | – | – [I22] |

### 2.2 Terminal operators and systems

| Terminal | Operator | TOS / systems | Source |
|---|---|---|---|
| **Shuaiba Container Terminal (SACT)** | **GCS** (Agility/Makhazen): operating since 2016, extended 2021, **new maintenance and operations contract Dec 2023**. Over 2.97m TEU and 2,500 vessels to date. | GCS markets "CTOS Terminal" and "Smart Track" apps and an "e-Container Terminal" product with **UN/EDIFACT third-party interfaces** and a web portal for agent requests. It is not confirmed that SACT runs it. KGL PI installed **Navis SPARCS/Express/WebAccess** at Shuaiba in 2005, when KGL operated the terminal. | [I2][I17][I20] |
| **Shuwaikh container terminal** | **Not confirmed.** Alghanim Specialities is leading a "port digitalisation initiative". | **CyberLogitec OPUS Terminal M** (cloud TOS) agreement announced 4 Sep 2026; no go-live date | [I19] |
| Shuaiba (future) | AD Ports Group MoU (15 Dec 2025): feasibility for developing and operating container operations | – | [I21] |
| Empty container depots | Maersk uses "CTS control depot" at Shuwaikh and at Shuaiba for empty release | – | [I47] |

### 2.3 KPA e-services, delivery order and release

- **KPA web services** [I18]:
  - vessel search, vessel board (arrivals and sailings), **container tracking** filtered by line, tariffs and fees (Ministerial Decisions of 1985 and later), tenders and quotations;
  - a "Sign Up/Login" (apparently for procurement);
  - an official KPA app.
  - **No shipping-agent, DO or gate-pass e-service is exposed.**
- **"Shipping Agent Process"** (KPA's public guidance [I18]):
  1. **Contact the shipping agent** and pay its fees.
  2. **Receive the Delivery Order (D/O)** and attach it.
  3. **Customs clearance**, yourself or through a certified broker.
  4. An authorised officer receives the goods.
  5. Receive goods.
  - Exempted consignments need OGA certificates. The owner (or the broker) must accept the terms before arrival.
- **KPA-approved shipping agents** (14, as listed on 2026-09-30) [I18]:
  - Livestock Transport & Trading
  - Sharaf Shipping
  - Agam Group
  - **Maersk**
  - Al Rashed International Shipping
  - Alghanim Group of Shipping & Transport
  - Gulf Rocks
  - **MSC Kuwait**
  - Transcontinental Shipping Services
  - Alkazemi Group
  - Alghanim Barwil
  - **GAC Kuwait**
  - Al Sawan
  - Kuwait Transcontinental Shipping (KTS)
- **Port community system:**
  - announced in 2020 (a "window" linking KPA, KGAC, MOI, lines and cargo owners, plus a "Port Gateway") [K52];
  - **not live as far as found**;
  - the FY2026-27 tender plan covers ECM and e-archiving, **an electronic signature platform**, primary and backup data centres, and DWDM between ports [I23].

### 2.4 What this means for the platform (inferred)

- **KPA is not an integration target for phase 1–2.** The release document that matters is the **carrier agent's DO**, which also lives in MicroClear (CSA lane, [I5]).
- An **electronic DO** is a natural "possession-only" document type on the platform:
  - issued by the agent after eBL surrender, or after an OBL plus Civil ID check;
  - addressed to the consignee or broker;
  - bound to the Civil ID or authorised person through PACI.
- Its **legal effect for release still depends on the agent keying it into MicroClear**, until KGAC or KPA accept platform-issued DOs.
- **Later integration points:**
  - SACT (GCS) and the Shuwaikh TOS (CyberLogitec) through standard terminal EDIFACT (CODECO/COARRI/COPRAR);
  - the KPA PCS or e-signature platform, if and when tendered.
- **Check the FY2026-27 KPA e-signature tender:** a platform that already integrates PACI Mobile ID could bid, or be required as the counterparty.

---

## 3. PACI Kuwait Mobile ID ("Hawyti" / "My Identity" / KMID)

Note 13 §4.2 covers the functions, verification levels, kiosk locations and the published service-provider list. New findings:

### 3.1 Integration model

| Aspect | Finding | Source |
|---|---|---|
| Operator | Public Authority for Civil Information (PACI); support `MIDSupport@PACI.gov.kw` | [I24] |
| Onboarding | **Written permission from PACI → PACI SDK → build test and production infrastructure to PACI's API servers** | [I25] (vendor) |
| Authentication patterns | (1) Scan the user's in-app QR, a "secure hash" verified by PACI; (2) the user scans a QR generated through PACI; (3) **push notification triggered by the Civil ID number**. The user approves or rejects; on success PACI returns civil data to the service provider. | [I25] |
| Signing pattern | The service provider sends the document (vendor: "encrypted using your organization's Private Key issued and signed by PACI") → PACI verifies it and pushes it to the app → the user reviews and taps to sign → "**the document's hash is … signed using PACI's Private Key**", verifiable via PACI APIs. This is **remote/server-side signing by PACI**, with a PACI-issued organisation key for request authentication. | [I25] |
| Assurance needed | "Medium" (self-registration, NFC) for login. **"Qualified" (kiosk, or the Jul 2026 in-app activation for citizens) for signing** | [I24][K16] |
| Public documentation, fees, SLA | **None published.** No developer portal, fee schedule or SLA found. The PACI site shows only an end-user FAQ and a (2021) provider list. | [I24] |
| Signature format and certificates | **Not published.** No CPS or certificate policy, and no statement of PAdES/CAdES/XAdES output. | Gap |
| Other routes in active use | Banks (Weyay: "KMID" digital signature for loan documents, 29 Jul 2026 [I28]; ABK agreement); **CBK mandate (Apr 2026) that exchange companies authenticate every online remittance through the app, requiring "direct electronic integration with PACI"** [I29]; MOJ e-notarisation and powers of attorney, company formation and MOCI licensing, and remote banking contracts (3 Aug 2026) [I26]. | |

### 3.2 Who can sign in 2026

| User group | Can sign? | How | Source |
|---|---|---|---|
| Kuwaiti citizens | **Yes** | In-app activation since 9 Jul 2026 (Civil ID, passport, app), or kiosk. **7,659 in-app activations by 16 Jul 2026.** | [K16][I27] |
| **Residents (expatriates)** | **Yes, but kiosk only** | "Residents can activate it through self-service machines located at various sites" (MOJ–PACI, 3 Aug 2026). In-app activation "later phases". | [I26] |
| Non-residents (foreign exporters and forwarders) | **No** | Mobile ID needs a Kuwaiti Civil ID | [I24] |
| Organisations (legal persons) | **No product found** | No organisation or e-seal certificates offered to the private sector. The only organisation key found is the service provider's request-signing key. | Gap |

### 3.3 National PKI and certificate chain

- **2009:** PACI selected the **VeriSign National PKI platform** and Certificate Lifecycle Platform, delivered by Diyar United Company under Mohamed Abdul Mohsen Al-Kharafi & Sons (MAK). It is **in-premise, with all CAs and data "kept in-country"**, and the CA hierarchy and policies were implemented for the national ID card [I30].
- Civil ID JavaCards carry multiple certificates and biometrics, issued with **Intercede MyID** CMS [I30].
- **2018:** PACI said its "public-key infrastructure and electronic-signature certificates" were live. Banks used them for **salary-file exchange and file encryption**. Certificates were issued free at PACI HQ [I31].
- **Trust stores:** the Microsoft and Mozilla root lists (CCADB, read 2026-09-30) contain **no Kuwaiti root**. By contrast, the **Saudi National Root CA** (NCDC/SDAIA) is in Microsoft's list [I58].
- Adobe AATL membership could not be checked (403).
- The Executive Regulations' "Root CA manager" and "competent authority" are still not identified (note 13 gap).

### 3.4 What this means for the platform (inferred)

1. **Design PACI signing as an asynchronous remote-signing adapter**: request → push → approve → PACI-signed result.
   - Store PACI's response and verification result **as opaque evidence** attached to the ledger event.
   - Separately seal the resulting PDF with our own organisation seal.
   - **Do not promise PAdES-embedded user signatures** until PACI confirms its output format and certificate chain.
2. Even if PACI returns CMS/X.509 material, **PDF readers will not trust it by default**, because no Kuwaiti root is in the public trust stores. The public verification portal must do the validation, calling the PACI verification API or holding PACI's chain.
3. **Signer coverage is partial.** Mobile ID covers only people with a Civil ID: Kuwaiti staff (easy) and expatriate staff (kiosk step). Keep passkeys plus KYB for everyone else, and label signatures by assurance level (protected vs simple).
4. **Phase 0 action:** apply for PACI service-provider status (test environment, organisation key, commercial terms). Ask PACI directly about organisation or seal certificates, a time-stamping service, and bulk or automated signing.

---

## 4. MOCI, KCCI and other document issuers (KYB, registries, certificates of origin, legalisation)

### 4.1 MOCI digital services (read 2026-09-30 [I33])

| Portal | Purpose | Interface |
|---|---|---|
| `ereg.moci.gov.kw` | Commercial registry e-services: trade-name registration, **CR certificate and extract** (moving online), mortgages, **general and temporary import licences (online)**, chemical import licences, **commercial-agency registration and extracts** | Login portal |
| `e-kbc.moci.gov.kw` | Company formation (Kuwait Business Center) | Login portal |
| `sole.`, `inc.`, `stock.moci.gov.kw` | Sole proprietorships, partnerships, joint-stock companies | Login portals |
| `aml.moci.gov.kw` | AML/CFT department (DNFBPs, goAML, UBO guidance) | Login portal |
| **`eco.moci.gov.kw`** | **Certificate-of-origin services** for national products: issue, amend, cancel, copies, invoice stamping; 5–10 minutes | Login portal [K49] |
| `wafeq.moci.gov.kw` | Aligning licence activities with the international activity classification (ISIC) | Login portal |
| `wasel.moci.gov.kw` | "System for addressing the general registry" (نظام مخاطبة السجل العام). Probably an inter-agency channel. | Login portal (inferred G2G) |
| `info.moci.gov.kw` | Right-to-information requests | Login portal |

- **No public or partner API was found for CR, licence or UBO data.**
- Machine-verifiable options are:
  - the **smart-licence barcode or QR** (agencies were instructed in Nov 2025 to verify by barcode) [K20];
  - bank-grade KYB through commercial aggregators.

### 4.2 KYB data routes

| Route | Data | Mechanics | Notes |
|---|---|---|---|
| MOCI smart-licence barcode or QR | Licence validity, activities, holder | Scan and look up (format not published) | Verify with MOCI whether the barcode resolves to a public page or a signed payload (gap) |
| **Know Your Customer Ltd** (aggregator) | Name, type, status, **registration number**, address, registration date, capital, activity, expiry; **controlling parties, shareholders, beneficial owners**; registry extract | **OAuth2 client-credentials REST API**; claims live retrieval "**from the Kuwait Chamber of Commerce & Industry**"; availability 97% over 30 days, about 15 s median (measured 16 Sep 2026) | Vendor claim [I34]. Check KCCI's consent, licensing and data-protection basis before relying on it (inferred). |
| KGAC organisation registration | CR number, Civil ID, authorised signatory, commercial and import licences | Only visible to KGAC and the registered company | Useful as evidence the company supplies itself (inferred) |
| MOCI UBO regime | Mandatory UBO filings (MD 4/2023; Res. 37/2026) | **Not public** | Collect a self-declaration aligned with MOCI fields [K21] |

### 4.3 KCCI: signature authentication and legalisation

- **"Signature Authentication"** [K50][I32]: certifies member companies' authorised signatures on documents submitted to official and civil bodies.
  - Fees KD 2 (signature authentication) and KD 5 (commercial-agency authentication). Online or in person (search summary of e.gov.kw).
- **Since Oct 2021** KCCI offers "**authorisation to sign on behalf of an enterprise electronically**". **Both the owner and the delegate sign with Hawyti (PACI) digital signatures** [I32]. This makes KCCI's register the authoritative source for **which natural persons may sign for which company** (inferred).
- KGAC's document list requires a "valid signature authentication" (اعتماد توقيع ساري المفعول) [I8]. That is this KCCI service (inferred).
- KCCI shares data with KGAC's single window [I9].
- **No KCCI electronic certificate of origin** was found (note 13 gap remains).
- Import-side legalisation (foreign chamber → Kuwaiti embassy → MOFA on arrival) is described only on paper, and **no MOFA e-legalisation service was found** [I35][K46].

### 4.4 What this means for the platform (inferred)

- **KYB module:**
  1. MOCI licence barcode or QR scan plus document upload;
  2. commercial KYB API (KCCI-sourced) for company, shareholder and UBO data;
  3. **KCCI authorised-signatory evidence** (upload of the KCCI signature certificate, or a future KCCI integration) to bind Mobile ID signers to companies;
  4. a UBO declaration in MOCI format.
- **CoO:** treat a MOCI e-CoO as an **inbound government-issued document** (PDF plus reference, verified by MOCI reference where possible). An `eco.moci.gov.kw` integration is a Phase 3+ government partnership, not an MVP adapter.

---

## 5. Payments: KNET and CBK-registered providers

### 5.1 CBK registers (read on 2026-09-30 [I36])

| Register | Entity | Category |
|---|---|---|
| **e-Payment Services Providers (EPSP)** | Payzah Payments Systems | Small |
| | **Tap Payments e-Payment Service Provider (KSCC)** | **Large** |
| | Casheer for Electronic Payment & Settlement Systems | Small |
| | Ecom Payments for Electronic Services | Small |
| | **Upayments for Electronic Payment and Settlement Systems** | **Large** |
| | Tahseeel Dot Com for Electronic Payments | Small |
| | **Hesabe for Electric Payment & Settlement Systems** | **Large** |
| | K-lick Pay for Electronic Payment and Settlement Systems | Small |
| | SADAD for Electronic Payment and Settlement Systems | Small |
| **e-Money Services Providers (EMSP)** | Automated Services Network Company (Enet) | Large |
| | Bede Fintech | Small |
| | My Rateb | Small |
| | AZ e-Wallet | Small |
| | Deema Al Kuwait | Large |
| | Taly | Large |
| | **MyFatoorah for Electronic Payment Services K.S.C.C.** | **Large e-money** |
| | Quick Payment International | Small |
| **e-Payment Systems Operators (EPSO)** | **The Shared Electronic Banking Services Co. (KNET)** | Operator |

- **CONFLICT (minor):** CBK's Apr 2024 press release registered MyFatoorah as an EPSP [K56]. The current register lists it under EMSP (large e-money) (inferred: re-categorised or upgraded).
- Payment orchestrators and gateways not on the registers (for example Ottu, PayTabs, Checkout.com) would need a registered PSP or bank behind them.

### 5.2 Integration options for a SaaS collecting its own fees

| Option | How it works | Settlement | Pros / cons |
|---|---|---|---|
| **A. Registered PSP** (Tap, Hesabe, UPayments; MyFatoorah) | Merchant account with the PSP; REST APIs, hosted checkout, webhooks, payment links and invoices. **Public developer docs:** `developers.tap.company`, `docs.myfatoorah.com` (webhook signatures, idempotency, recurring, suppliers and split payments), `developer.hesabe.com`, `developers.upayments.com`. | Tap: 2–3 business days (secondary) | Fast onboarding; KNET, cards, Apple Pay and GCC schemes (Tap covers mada, Benefit, OmanNet, NAPS/QPay, STC Pay) [I38]. Card fees of about 2–2.75% are quoted (secondary [I39]). |
| **B. Direct KNET through a Kuwaiti bank** (for example Commercial Bank of Kuwait's "Knet Hosted Payment Gateway Agreement 2026") | Merchant agreement with an acquiring bank; account at that bank; fees per the bank's service form | **Collected amounts credited the following day** | Lower fees at scale. Terms include: no surcharging of cardholders; merchant site must show contact, delivery and refund policies; 1-year auto-renewing term; Apple Pay annex [I37]. |
| **C. Bank transfer / invoice** | Corporate customers pay invoices by transfer (WAMD, KASSIP) | Bank | Standard for B2B. No PSP licence is needed if we only collect our own fees (note 13 §7.1). |

**KNET constraints**
- **Redirect-only**: the customer must enter card details on KNET's page.
- **KWD-only** (Tap docs [I38]).
- It is a debit scheme, so no recurring or merchant-initiated debit is documented for KNET (inferred from Tap and MyFatoorah docs listing recurring for cards, Apple Pay and mada, not KNET).
- Tap also exposes "KFAST" (saved KNET cards).

**Recommendation (inferred)**
- Start with one **Large EPSP** (Tap, Hesabe or UPayments) behind an internal payment abstraction.
- Use KNET for one-off unit purchases, and cards or invoice-plus-transfer for subscriptions.
- Add direct bank KNET once volume justifies it.
- Never hold customer funds (note 13 §7).

---

## 6. Banks and trade finance

| Bank | Digital trade finance found | Corporate API / H2H | eUCP / eBL / DLT | Source |
|---|---|---|---|---|
| **NBK** | About **30% of Kuwait trade finance**; 22,000+ transactions (KD 4.2bn); RMB trade suite. **96% of corporate transactions electronic; 97% of corporate clients on its digital platform**; "API connectivity" investment. First Kuwaiti SWIFT gpi bank (ACI). | **Virtual IBANs with secure APIs, BIN sponsorship** for licensed e-wallet and digital businesses (24 Nov 2025) (search summary). No public trade API. | None found | [I40][I43] |
| **KFH** | **QR-code verification on every LC/LG and transfer document** (28 Sep 2025). Online submission and tracking of LC/LG requests. SMS alerts for trade finance (2023). "Open banking capabilities" (per Brankas). | None public | 2018 Ripple cross-border pilot (payments, not trade) | [I42][I44] |
| **Burgan** | **"TBS Online": issue and amend LCs and LGs fully online** (21 Oct 2025) | None public | None found | [I41] |
| **Gulf Bank** | LC/LG products; "Corporate Online Banking" division | None public | None found | search |
| **ABK** | Full trade product list; online banking | None public | None found | search |
| **Commercial Bank of Kuwait** | KNET gateway merchant agreements (payments) | – | None found | [I37] |
| **Boubyan** | Omnichannel corporate onboarding and financing (Euromoney 2026) | None public | None found | [I40] |
| **Warba** | Retail digital finance | – | None found | search |

**Infrastructure and regulation**

| Item | Status | Source |
|---|---|---|
| SWIFT cross-border payments | CBPR+ (ISO 20022) mandatory from Nov 2025. Kuwaiti banks use translator and payments-hub platforms (ProgressSoft, "major Kuwaiti banks" live). KFH upgraded to ISO 20022 (2023). | [I46] |
| SWIFT trade messages | MT7xx (LC, guarantee) are still the interbank channel. No Kuwaiti bank MT798 corporate-to-bank service was found (inferred / gap). | – |
| RTGS | **KASSIP** relaunched **11 Jul 2021** on ISO 20022 (secondary) | [I45] |
| Open Banking | **Draft framework (4 Jun 2025)**, four-week consultation. It explicitly cites faster **loan and letter-of-guarantee** transactions. Technical specifications are on a login-only Confluence space (`kuwaitobframework.atlassian.net`). Phased roll-out "after sufficient testing". **No final framework found by Sep 2026.** | [I44] |
| eUCP / eBL acceptance | **No Kuwaiti bank eUCP presentation or eBL acceptance** found (note 12 recorded that only about 21% of banks worldwide use eBLs) | Gap |

**What this means for the platform (inferred)**
- Phase 3 bank integration cannot rely on bank APIs. Start with:
  - (a) a **bank inbox**: the bank is a platform participant that receives presentation envelopes and signs endorsements in the web UI;
  - (b) exported presentation packs (sealed PDF plus JSON manifest) that the bank's trade operations can take into their LC system.
- **Pilot candidates:**
  - NBK (market share and API agenda);
  - KFH (already verifies documents by QR, so it will appreciate verifiable documents);
  - Burgan (online LC/LG).
- Track CBK Open Banking for a later LG use case.

---

## 7. Carriers, shipping agents and forwarders

### 7.1 Carriers calling Kuwait and their eBL routes

- **Carriers on KPA's container-tracking filter (2026-09-30)** [I18]: APL, Arkas, CMA CGM, COSCO, Evergreen, Hamburg Süd, Hapag-Lloyd, Hyundai (HMM), Maersk, MSC, ONE, OOCL, Safmarine, Sealand, Sinokor, Turkon, Wan Hai, Yang Ming, ZIM.
- **eBL routes per carrier** (from note 12 [S*] unless stated):

| Carrier | DCSA member | eBL platform(s) known | Relevance to Kuwait |
|---|---|---|---|
| MSC | Yes | **WaveBL** (global since Apr 2021) | MSC Kuwait is a KPA-approved agent; MSC's Kuwait eBL page returned 403 (not confirmed) |
| Maersk (with Sealand and Safmarine brands) | Yes | Not confirmed which platform in 2026 (gap). Maersk offers online BL surrender ("electronic cargo release"). | Kuwait import: DO against endorsed OBL or seaway bill plus Civil ID; telex release KD 10 per BL; switch BL KD 32; 96-hour amendment freeze [I47] |
| CMA CGM (with APL) | Yes | Not confirmed (gap) | – |
| Hapag-Lloyd | Yes | WaveBL, IQAX | – |
| ONE | Yes | WaveBL, IQAX/GSBN, TradeGo (DCSA pilot) | – |
| Evergreen | Yes | **Bolero** (Galileo, 2 Sep 2026), CargoX | – |
| HMM | Yes | **CargoX** (first DCSA 3.0 implementation, Mar 2025) | – |
| Yang Ming, ZIM | Yes | ZIM: WaveBL | – |
| COSCO / OOCL | No (GSBN) | **IQAX eBL / GSBN** | – |
| Wan Hai, Sinokor, Turkon, Arkas | No | Not researched | – |

- **Status in 2026:** because of the Hormuz closure, direct liner calls at Kuwait are sharply reduced (Maersk: US-flag vessels only) [I47][I59].
- **Implication (inferred):** Kuwaiti consignees' eBLs will often name Saudi or other discharge ports, with onward transport to Kuwait.

### 7.2 Forwarders and logistics firms

| Firm | Role in Kuwait | Systems | Source |
|---|---|---|---|
| **DSV** (acquired Agility's Global Integrated Logistics in 2021) | Largest global forwarder. Took over Agility's forwarding network in Kuwait (inferred). | **CargoWise** (global Air & Sea standard since 2008–13). Contract with WiseTech to Sep 2028. About 25% of Air & Sea volume already on in-house **"Tango"**, with broader roll-out from 2027. | [I49] |
| **Agility Global** (Shipa Freight) / **Makhazen** (GCS, logistics parks) | Digital freight (Shipa) and **customs and port operations (GCS)** | Shipa online platform; MicroClear (ICS) | [I2][I15] |
| **KGL Logistics** (Boursa-listed, est. 2000) | Forwarding, customs clearance, land freight, warehousing; operations in Qatar and UAE | Not found; KGL group also sells IT solutions (search) | search |
| **GAC Kuwait**, Alghanim (Shipping & Transport; Barwil), Al-Rashed, Alkazemi, Sharaf, Agam, KTS, Transcontinental | **KPA-approved shipping agents** (issue DOs; CSA lane in MicroClear) | Not found | [I18] |
| Express couriers (DHL, Aramex, FedEx) | Express clearance | **Direct automated linkage with the customs system** (2018 instruction) | [I10] |

**What this means for the platform (inferred)**
- A **CargoWise connector** (eAdaptor XML, or the newer CargoWise APIs) is worth building early. It covers DSV and many mid-size GCC forwarders' shipment and document data.
- The **shipping agents** are the second integration target, for e-DO, arrival notices and release, because they already sit in MicroClear's CSA lane.
- For eBLs, **DCSA PINT** reaches the carriers' platforms (WaveBL, IQAX, CargoX, Bolero). Direct carrier EBL_ISS integrations are secondary.

---

## 8. Hosting and data residency

### 8.1 Hyperscaler regions (status on 2026-09-30)

| Provider | Kuwait region? | Nearest regions | Kuwait status | Source |
|---|---|---|---|---|
| **Google Cloud** | **No** (not in the region/zone list) | `me-central1` Doha, `me-central2` Dammam, `me-west1` Tel Aviv | Region announced 24 Jan 2023. **CITRA–Google land-lease contract for data centres signed 18 Dec 2024.** Framework agreement with the government; NCSC workshop. CITRA permission for Google Cloud services. | [I50][I52][K35] |
| **Microsoft Azure** | **No** (not in the Azure regions list, ms.date 23 Sep 2025; no launch news to Sep 2026) | Qatar Central (Doha), UAE North and Central, Israel Central | "AI-ready" region agreed with CAIT and CITRA on 6 Mar 2025, no timeline. **CITRA permission covers Azure, M365 and Azure Stack HCI.** | [I51][K36][I53] |
| **AWS** | **No** | Bahrain (`me-south-1`), UAE (`me-central-1`) (general knowledge) | Office in Kuwait. **CITRA permission list includes AWS services and AWS Outposts.** | [I53] |
| **Oracle** | No | Jeddah, Riyadh, Abu Dhabi, Dubai (general knowledge) | CITRA permission for SaaS (Jul 2024), and OCI/NetSuite listed | [I54] |
| **Huawei Cloud** | Licensed to offer cloud services in Kuwait (Jul 2022); regions in Dubai and Riyadh (secondary) | – | Licence (secondary) | [I55] |

### 8.2 CITRA licensing and in-country providers

| Provider | CITRA status | Offer | Source |
|---|---|---|---|
| **LEAN Services** | **First CSP licence (Apr 2022)** | Kuwaiti private cloud, virtual data centres, DRaaS/BaaS | [I55] (secondary) |
| **Ooredoo Kuwait** | **First telecom CSP licence (May 2022)** | Ooredoo Business cloud and data centres | [I55] (secondary) |
| **Zain Kuwait / ZainTECH** | Licence **not confirmed** | Managed IaaS and DRaaS in **Zain Tier III data centres in Kuwait** | search (Kuwait Times, ZainTECH–NIC) |
| **stc Kuwait**, **Gulfnet**, Qualitynet | **Not confirmed** | Data centres and hosting | – |
| AWS, Microsoft, Google, Salesforce, Palo Alto (Prisma), Oracle | On CITRA's page "**Companies that have the official permission to be a cloud computing provider**" (lists permission numbers and services) | Foreign-hosted services, plus on-premises extensions (AWS Outposts, Azure Stack HCI) | [I53][I54] |

- **Rules** (CITRA Cloud Computing Regulatory Framework, Resolution 112, note 13 [K34]):
  - annual operating licence for cloud providers;
  - Kuwait-hosted providers must own or operate the data centre locally;
  - public-sector subscribers, and **private subscribers hosting government data**, must use licensed or permitted providers.

### 8.3 NCSC approvals for business and government data

- **NCSC Decision 1/2025** (national data classification, 19 Oct 2025):
  - "concerned entities" (government, public institutions, **private organisations under NCSC oversight**, designated entities) must classify data;
  - they need **NCSC approval before processing or transferring sensitive data abroad** [K33].
- **External Circular 1/2026** (commentary dated 7 May 2026) [I57]:
  - as a temporary exception, entities that have not finished approval may use **"approved cloud providers under framework agreements (e.g. Google Cloud, Microsoft)"**;
  - they notify NCSC on **Form 7**;
  - NCSC decides within **24 hours**;
  - the full classification must be completed within **4 months**.
- **NBCC** (Decision 2/2026) has a cloud-security appendix, with compliance due by about Oct 2027 [K31].

### 8.4 Hosting options for the platform (inferred)

| Option | Residency | Fit | Risks |
|---|---|---|---|
| **H1. Primary in a Kuwaiti data centre of a CITRA-licensed CSP** (Ooredoo, LEAN; Zain once its licence is confirmed): IaaS or colocation, running our own Kubernetes, PostgreSQL and object storage | In Kuwait | **Best match to NCSC, CITRA and the "sovereign by default" principle**. Required for government-data tenants. | We run more of the stack ourselves. Managed services are thinner. Physical risk (the 2026 strikes). |
| **H2. Hyperscaler on-premises extension in a Kuwaiti DC** (AWS Outposts, Azure Stack HCI or Azure Local, Google Distributed Cloud; the first two are on CITRA's permission list) | In Kuwait, managed by the hyperscaler | Keeps hyperscaler tooling | Cost, minimum sizes, a dependency on the home region's control plane |
| **H3. GCC hyperscaler region** (Doha or Dammam) for DR or non-sensitive workloads | Outside Kuwait | Resilience against in-country incidents | Needs NCSC approval for sensitive or government data (Form 7 track only as an emergency). Qatar and Saudi regions face the same regional risk. |
| **H4. Wait for a Google or Azure Kuwait region** | In Kuwait | Ideal once it exists | **No date.** Do not plan on it for 2027. |

**Recommendation:**
- **H1 for production**, with **DR at a second Kuwaiti site**.
- Optionally, **encrypted backups in a GCC region**, but only after NCSC classification sign-off.
- Keep everything portable (Kubernetes, S3 API, PostgreSQL), so the platform can move to a Kuwaiti hyperscaler region when one opens.

---

## 9. Time-stamping and PKI providers

| Candidate | Can issue RFC 3161 time-stamps? | Organisation-seal certificates? | Kuwaiti statutory status | Source |
|---|---|---|---|---|
| **PACI** (national PKI; VeriSign-based in-country CAs) | Not published | Not offered to private companies as far as found. Only a service-provider request-signing key (Mobile ID) and 2018-era "e-signature certificates" for bank file exchange. | De facto national e-authentication infrastructure (Law 20/2014 Art. 23) | [I25][I30][I31][K1] |
| Licensed private CSP or TSP in Kuwait | **None found** | **None found** | Licensing by an undesignated "competent authority" (note 13 §2.6) | Gap |
| Foreign qualified TSA (EU eIDAS QTSP, for example DigiCert, GlobalSign, Sectigo; or UAE/Saudi providers) | Yes | Yes (qualified e-seals under eIDAS) | Not accredited in Kuwait. Accreditation route: Executive Regulations Arts 21–23, which need an agreement between regulators. The Saudi National Root CA is at least in the Microsoft trust store [I58]. | [K6][I58] |
| eMudhra (vendor active in Kuwait marketing) | Sells CA/TSA software (emCA) | Yes (as a product) | Not a licensed Kuwaiti CSP (not found) | [K18] |

**What this means (inferred)**
- The 03 design stands: batch anchoring plus RFC 3161.
- Use **two independent foreign TSAs**, at least one EU-qualified, plus the public-chain anchor, so that time evidence survives one provider failing.
- **Do not operate our own public TSA or CA for users.** Unlicensed certification services are an offence under Art. 37(B) (note 13).
- An internal organisation seal (HSM) for platform attestations is fine, as a platform signature rather than a "protected signature".
- Put two questions to PACI in Phase 0: a **PACI TSA service**, and **PACI organisation or e-seal certificates**.

---

## Architecture implications

Concrete changes and confirmations for `03_TARGET_ARCHITECTURE_KUWAIT.md` §8–9 (all inferred from the findings above).

### A. §8 integration table: proposed replacement rows

| Adapter | Resolved facts | Change to 03 |
|---|---|---|
| **KGAC customs** | MicroClear (ICS) run by **GCS (Makhazen)** under the BOT to about Feb 2030. **Portal-only for third parties.** Closed B2G channels exist for shipping agents, ports, express couriers and the GCC. Declarations only by **licensed Kuwaiti brokers**; manifest, BL and DO by **shipping agents**. Attachments electronic since 2018. Land pre-clearance (Instr. 24/2026) inside MicroClear. Sea manifest due 36 h after entry (GCC CCL Art. 30(e)). No advance sea manifest. | Split the adapter into three stages: **(1) "Broker pack" (MVP).** A signed, validated pre-declaration package keyed on **MRN / BL no. / DO no. / importer CR and import-licence no. / broker licence no.**, pushed to the broker's inbox with a download and print view for manual entry or upload into MicroClear. No KGAC dependency. **(2) Shipping-agent link.** e-DO and arrival data exchanged with agents, who key them into MicroClear. **(3) B2G channel.** Negotiated with KGAC and GCS. The canonical model is aligned to the **WCO Data Model**; transports are EDIFACT (CUSDEC/CUSRES/CUSCAR), XML/REST or SFTP behind one interface. Replace the 03 §6.3 "pre-arrival ID scheme to be agreed" with "reuse KGAC identifiers; add our own filing UUID". **Remove any idea of RPA against `cs.kgac.gov.kw`.** |
| **GCC / Saudi** (new row) | GCC link live Jan 2026 (Malomatia central platform). Saudi–Kuwait land link due end-2026. Hormuz disruption pushes Kuwait imports overland via Saudi first points of entry. | Add a **ZATCA (Saudi) filings plug-in** to the roadmap before or alongside Kuwait sea pre-arrival. Model **intra-GCC movement** and **first-point-of-entry clearance** in the filing model. |
| **PACI Mobile ID** | Written permission and SDK. QR / push authentication. **Remote signing by PACI over a document hash**, verified through PACI APIs. No public docs or fees. Residents sign only after kiosk enrolment. No organisation seals. No Kuwaiti root in public trust stores. | Keep, but define the signing credential as `PACI_REMOTE`, **storing PACI's signed response and verification result as opaque evidence**. Do not promise PAdES user signatures. Show assurance level in the UI. Onboarding step: "activate e-signature at a kiosk" for resident staff. Public verification must validate through PACI or our own chain store, not rely on PDF-reader trust. **Phase 0:** apply for service-provider status and ask about seals and TSA. |
| **MOCI** | Login-only portals; **no API**. Smart-licence barcode verification. UBO not public. e-CoO on `eco.moci.gov.kw`. | KYB = licence barcode or QR + uploaded CR extract + **commercial KYB API (KCCI-sourced)** + UBO self-declaration. The e-CoO is an inbound document type with a MOCI reference, not an integration. |
| **KCCI** | Signature authentication (KD 2) with **Mobile ID-based electronic delegation since 2021**. Data shared with KGAC's single window. | **Add "authorised signatory" evidence from KCCI** to the KYB model (`SIGNATORY_AUTHORITY` linked to `SIGNING_CREDENTIAL`). Pursue a KCCI data partnership later. Drop the "digital legalisation stamp" idea until KCCI offers one. |
| **Payments** | CBK registers verified: **Tap, Hesabe, UPayments (Large EPSP); MyFatoorah (Large EMSP); KNET (EPSO)**. KNET redirect-only, KWD-only. Bank KNET settles T+1. | Name the providers in 03. Add a `PaymentProvider` abstraction. KNET for one-off unit purchases; cards or invoice-plus-transfer for subscriptions. |
| **Banks** | No public trade APIs. Bank portals for LC/LG (Burgan, KFH). MT7xx interbank. CBPR+ for payments. Open Banking still draft. No eUCP or eBL acceptance found. | Phase 3 starts with **banks as platform participants (inbox and UI)** plus sealed presentation packs. Name NBK, KFH and Burgan as pilots. Remove "SWIFT MT7xx via bank gateway" from the MVP scope. |
| **Carriers** | All DCSA members except PIL, plus COSCO/OOCL, serve Kuwait, but direct calls are reduced in 2026. DO against endorsed OBL or seaway bill plus Civil ID. | Keep DCSA EBL_ISS/SUR, but **put PINT (WaveBL, IQAX, CargoX, Bolero) ahead of direct carrier APIs**. Add **e-DO as a first-class document type** (possession-only, addressed to a consignee or broker, bound to a Civil ID or authorised person). |
| **Forwarders** (new row) | DSV on CargoWise (to 2028+, moving to Tango). No CargoWise Kuwait customs module. | Add a **CargoWise eAdaptor connector** in Phase 2. |
| **Ports (KPA)** | No PCS. No DO or gate e-services. SACT run by GCS; Shuwaikh getting a CyberLogitec TOS (Sep 2026). KPA e-signature platform tender planned for FY2026-27. | Keep as a later phase. Later targets are terminal EDIFACT (CODECO/COARRI) through GCS and CyberLogitec. Watch the KPA e-signature tender. |
| **Anchoring and TSA** | No licensed Kuwaiti TSA or CSP found. PACI offers no TSA as far as found. | Use **two independent RFC 3161 TSAs** (at least one eIDAS-qualified) plus the public anchor. Add PACI TSA if it becomes available. Keep the key-ceremony and time-sync evidence needed by Executive Regulations Art. 2(4). |

### B. §9 hosting and compliance: proposed edits

- Replace "Google announced one in 2023 and Microsoft/Azure with CAIT in 2025 [verify general availability]" with this:
  - **As of 2026-09-30, no hyperscaler region is generally available in Kuwait.** Google has a CITRA land lease (Dec 2024); Azure's region is only announced (Mar 2025).
  - Primary hosting: **a Kuwaiti data centre of a CITRA-licensed cloud provider** (Ooredoo or LEAN confirmed; Zain to be confirmed), or a hyperscaler on-premises extension permitted by CITRA (AWS Outposts, Azure Stack HCI).
  - DR at a second Kuwaiti site.
  - Cross-border backup only after NCSC classification approval.
- Add **CITRA licence or permission of the chosen cloud provider** as a hard procurement criterion. It is required when a tenant hosts government data (KGAC, KPA, OGA).
- Add the **NCSC workflow**:
  - classify data under Decision 1/2025;
  - prepare the Form 7 route for emergency relocation (Circular 1/2026);
  - map NBCC controls, including the cloud appendix, before any KGAC B2G channel.
- Add **physical-risk resilience**: the 2026 strikes are a live risk. Two in-country availability zones or sites, run-books for an emergency move under Form 7, and immutable off-site backups.
- In the security controls, note that **PACI signature validation needs PACI's chain** (not in public trust stores). Pin PACI roots and intermediates in our verification service once obtained.

### C. Other sections of 03 affected

- **§6.3 pre-arrival flow.**
  - Change step 1 ("register expected shipment … pre-arrival ID") to "**importer or broker creates a filing request referencing BL / MRN / expected DO**".
  - Change step 5 ("submit structured data + documents (API/EDI)") to "**deliver the pack to the licensed broker, who submits in MicroClear**". The direct API/EDI step is future work under a KGAC agreement.
  - Add a **land (truck/CMR) variant** for Instruction 24/2026.
- **§5.1 signers table.**
  - PACI: "citizens (in-app since Jul 2026) **and residents (kiosk enrolment)**; non-residents not eligible".
  - Add KCCI authorised-signatory evidence as the company-binding source.
- **§1 design principle 5 (standards).** Add the **WCO Data Model** as the canonical customs model, and UN/EDIFACT **CODECO/COARRI** for terminal events later.

---

## Open questions / gaps

1. **KGAC B2G channel.** What formats and transports the "multiple integration channels" for shipping agents and express couriers use (EDIFACT, XML, web services, MQ), what KGAC requires to grant one (MoU, security audit, NCSC classification) and what GCS charges. **This can only be answered by meeting KGAC and GCS/Makhazen.**
2. **BOT end and successor.** Exact BOT expiry and renewal or extension terms. Whether KGAC or CAPT has planned a successor customs or single-window tender. The content of Agility's 2025 legal-case disclosures involving GCS.
3. **Current `cs.kgac.gov.kw` technology.** Is it still IE-mode dependent in 2026? Is there a newer broker front end?
4. **Sea pre-arrival.** Is any KGAC circular planned to extend Instruction 24/2026 to sea or air, or to require advance manifests? The full text of Instruction 24/2026 (only press reports were read).
5. **"Mubaasher Single Window".** The name is still unverified. KGAC's own notification calls it the "Kuwait Customs Single Window".
6. **PACI.** Service-provider onboarding criteria, fees and SLA. Signature output format (CMS/PKCS#7, raw signature, JWS?) and certificate chain. Whether signatures are per-user X.509 certificates or a PACI key. Whether PACI plans organisation or e-seal certificates and a TSA. When in-app activation reaches residents. Whether the remote-signing model meets Law 20/2014 Art. 19 "exclusive control" (legal question, note 13).
7. **Adobe AATL / EUTL.** Whether any PACI root is on Adobe's AATL (not checked; 403).
8. **MOCI smart licence.** What the barcode or QR encodes (URL vs signed payload), and whether MOCI offers a data service or API to licensed KYB providers. The legal basis for KCCI data resale by KYB aggregators.
9. **KCCI.** Online signature-authentication workflow details. Whether KCCI could expose signatory data through an API. Whether KCCI issues e-CoOs for re-exports.
10. **KPA.** Who operates the Shuwaikh container terminal in 2026 (Alghanim Specialities' exact role). The SACT TOS in use. The scope and timing of the KPA e-signature platform tender. Any PCS procurement.
11. **Carriers.** Maersk's and CMA CGM's current eBL platforms. Whether MSC or other lines issue eBLs **to Kuwaiti consignees**, and how Kuwaiti agents release DOs against an eBL surrender. Whether KGAC accepts an eBL or e-DO reference instead of the paper OBL.
12. **Banks.** Whether any Kuwaiti bank supports MT798, eUCP 2.0 presentation or eBL acceptance. The status of the CBK Open Banking framework (final version or not).
13. **Cloud licences.** The CITRA licence status of Zain, stc and Gulfnet. Whether Google's or Microsoft's Kuwait region has a public target date. Which configurations NCSC treats as "approved under framework agreements".
14. **GCC first point of entry.** How Kuwait-bound goods cleared at a Saudi port are handled by KGAC in 2026 (declaration type, data received through the GCC link), and therefore where a pre-arrival product for Kuwait-bound cargo actually files.
15. **Sources that could not be reached**: `e.gov.kw` service cards, `kuwaitchamber.org.kw`, `knet.com.kw`, `msc.com` Kuwait pages, the ICS/MicroClear technical pages and the live KGAC portals.

---

## Sources

Dates are publication or last-update dates where known. "Accessed" means read on 2026-09-30. "Archived" gives the Internet Archive capture used.

- **[I1]** ICS (Agility), "Kuwait General Administration of Customs Project" (accessed via fetch 2026-09-30). https://icsinspections.com/projects/kuwait-general-administration-of-customs-project/
- **[I2]** Global Clearinghouse Systems (GCS) website, pages: home, e-government solutions, customs operation management, port management activity, clients (© 2023; accessed 2026-09-30). https://gcskw.com/ ; https://gcskw.com/e-government-solutions/ ; https://gcskw.com/custom-operation-management/ ; https://gcskw.com/port-management-activity/
- **[I3]** GCS, "You think of ports? We have solutions", 16th Trans Middle East 2019 conference presentation (2019): BOT signed 9 Feb 2005, 25 years. https://transportevents.com/presentations/kuwait2019/agility-gcs.pdf
- **[I4]** KGAC, *بوابة الخدمات الإلكترونية للجمارك – الدليل الاسترشادي* ("Kuwait Customs eServices – Quick Reference V2.1"), version 2, dated 24 Apr 2018 (archived 2025-04-04). https://web.archive.org/web/20250404234059/https://www.kgac.gov.kw/Content/Files/Kuwait%20Customs%20eServices%20-%20Quick%20Reference%20V2.1-Arabic%20(002).pdf
- **[I5]** KGAC, "High Level work flow for IMPORT process" (PDF; archived 2022-06-03). https://web.archive.org/web/20220603064659/https://www.customs.gov.kw/Content/Files/HighLevelWorkFlow.pdf
- **[I6]** KGAC/customs-system team, "Guidelines for Customs System in MS Edge" (2022; archived 2022-06-19) and `cs.kgac.gov.kw/Browsers.aspx` "MicroClear – supported browsers IE9/10/11" (archived 2022-01-07). https://web.archive.org/web/20220619051916/https://cs.kgac.gov.kw/downloads/CSinEdgeGuideline.pdf ; https://web.archive.org/web/20220107000101/https://cs.kgac.gov.kw/Browsers.aspx
- **[I7]** KGAC website navigation and portal links (archived 2026-02-07 capture of `kgac.gov.kw/PdfViewer?FileName=Unified Guide for Customs Procedures at FPoE.en.ar.pdf`), including cs.kgac, eservices.kgac, alsoorservices.kgac, Oga/Login, GCC AEO and the FPoE guide. https://web.archive.org/web/20260207093811/https://www.kgac.gov.kw/PdfViewer?FileName=Unified%20Guide%20for%20Customs%20Procedures%20at%20FPoE.en.ar.pdf ; eServices home "Broker Services / Organization Services" (archived 2020-05-19) https://web.archive.org/web/20200519080849/https://eservices.kgac.gov.kw/
- **[I8]** KGAC, "الأسئلة الشائعة" (FAQ): broker requirement, broker licence conditions, required import documents (archived 2019-07-20). https://web.archive.org/web/20190720230031/https://www.customs.gov.kw/CustomsProcedures/FAQ
- **[I9]** WTO TFA Database, Kuwait: Art. 10.4.3 "Operation of the single window". Links to KGAC notification PDF "Kuwait Customs Single Window" (author metadata a KGAC official; created 2 Jun 2025). Art. 10.6.2 "Use of customs brokers" (accessed 2026-09-30). https://tfadatabase.org/en/members/kuwait/article-10-4-3 ; PDF https://cdnm.heyzine.com/files/uploaded/v3/8a9aab2b5f1e64bcace243343234e3735f2b845d.pdf ; https://tfadatabase.org/en/members/kuwait/article-10-6-2
- **[I10]** Al-Jarida, «الجمارك»: لا مستندات ورقية بمعاملات التخليص بعد 60 يوماً… (amendment of Art. 17 of Customs Instruction 50/2003; express-mail "direct automated linkage") (29 Jul 2018). https://www.aljarida.com/articles/1532796929573643300
- **[I11]** GCC Common Customs Law, Arabic text with explanatory memorandum (Oct 2001), hosted by Kuwait Customs (PDF created 19 Apr 2009; archived 2009-12-21). Art. 30(e): 36 hours. https://web.archive.org/web/20091221134756/http://www.customs.gov.kw:80/arabic/Files/Law/Ar_Law.pdf
- **[I12]** Kuwait Times / KUNA and Times Kuwait KGAC news:
  - "Kuwait launches GCC customs link amid inspections" (3 Jan 2026) https://kuwaittimes.com/article/37994/kuwait/other-news/kuwait-launches-gcc-customs-link-amid-inspections/
  - "KPA eases cargo flow, reviews steps to speed up customs clearance" (19 Apr 2026) https://kuwaittimes.com/article/42536/kuwait/other-news/kpa-eases-cargo-flow-reviews-steps-to-speed-up-customs-clearance/
  - "Customs steps up measures to ensure smooth flow of goods" (c. May 2026, date inferred from article ID) https://kuwaittimes.com/article/43575/kuwait/other-news/customs-steps-up-measures-to-ensure-smooth-flow-of-goods/
  - "Kuwait Customs charts new course for smarter, faster border clearance" (28 Jun 2026) https://timeskuwait.com/kuwait-customs-charts-new-course-for-smarter-faster-border-clearance/
  - "Customs and Industry Authority discuss e-payment system" (26 Aug 2026) https://kuwaittimes.com/article/48776/kuwait/other-news/customs-and-industry-authority-discuss-e-payment-system/
- **[I13]** QNA, "GCC Customs Union Authority, Malomatia sign contract to develop unified platform for exchange of customs data" (16 Jul 2025). https://qna.org.qa/en/News-Area/News/2025-7/16/gcc-customs-union-authority-malomatia-sign-contract-to-develop-unified-platform-for-exchange-of-customs-data
- **[I14]** TradeArabia, "Saudi Arabia, Kuwait in deal to accelerate customs, rail integration" (1 Aug 2026). https://tradearabia.com/News/466041/Saudi-Arabia-Kuwait-in-deal-to-accelerate-customs-rail-integration
- **[I15]** Agility and Makhazen:
  - Container News, "Agility rebrands as Makhazen" (8 Nov 2025) https://container-news.com/agility-rebrands-as-makhazen/
  - Agility KSCP Q2 2025 results (retained Kuwait businesses including GCS; 25% stake in Agility Global; via search summary, page 404 on fetch) https://www.agility.com/en/investor-relations-news/agility-reports-kd-8-7-million-net-profit-from-continuing-operations-in-q2-2025-196-increase-from-same-period-last-year/
  - Agility Global home and business list including "MicroClear by ICS" (accessed 2026-09-30) https://www.agility.com/en/
- **[I16]** Agility investor news on GCS/KGAC litigation (Sep 2022 Court of Appeal decision; via search summary, UNVERIFIED) and "Disclosure related to legal cases" notices (29 Jun, 22 Jul, 2 Nov 2025; not read). https://www.agility.com/en/investor-relations-news/notice-of-decisions-rendered-in-two-claims-no-224-2007-1245-2007-administrative-7-in-favor-of-one-of-the-affiliated-companies-global-clearing-house-systems/
- **[I17]** EnterpriseAM, "GCS awarded contract for Shuaiba Container Terminal" (26 Dec 2023). https://enterpriseam.com/logistics/?p=75781
- **[I18]** Kuwait Ports Authority website (accessed 2026-09-30):
  - ports pages (2024 statistics) https://www.kpa.gov.kw/en/shuwaikh-port/ , https://www.kpa.gov.kw/en/shuaiba-port/ , https://www.kpa.gov.kw/en/doha-port/
  - "Shipping Agent Process" (approved agents) https://www.kpa.gov.kw/en/services/shipping-agent-process/
  - "Container Tracking" https://www.kpa.gov.kw/en/services/containers-search/
  - tariffs https://www.kpa.gov.kw/en/services/tariffs-fees/
- **[I19]** Container News, "CyberLogitec to deploy terminal operating system at Kuwait's Shuwaikh Port" (4 Sep 2026). https://container-news.com/cyberlogitec-to-deploy-terminal-operating-system-at-kuwaits-shuwaikh-port/ ; AJOT (same) https://www.ajot.com/news/cyberlogitec-signs-opus-terminal-m-agreement-for-kuwaits-shuwaikh-port
- **[I20]** OGN News, "KGL instals Navis system" (Apr 2005). https://ognnews.com/Article/16343/KGL_instals_Navis_system
- **[I21]** AD Ports Group, "AD Ports Group and Kuwait Ports Authority sign MoU" (15 Dec 2025). https://www.adportsgroup.com/en/news-and-media/2025/12/15/ad-ports-group-and-kuwait-ports-authority-sign-mou
- **[I22]** Hellenic Shipping News, "Kuwait's Mubarak Al-Kabeer Port enters implementation phase, says Chinese Ambassador" (Jul 2026; CCCC EPC Dec 2025, Egis Jan 2026, damage Mar 2026). https://www.hellenicshippingnews.com/?p=1139479
- **[I23]** Hellenic Shipping News (citing Al-Rai), "Kuwait Ports Authority unveils tender programme for FY2026-27" (24 Jun 2026) [= K51]. https://www.hellenicshippingnews.com/?p=1138479
- **[I24]** PACI Kuwait Mobile ID site: FAQ and Service Providers (site © 2021; accessed 2026-09-30) [= K14]. https://hawyti.paci.gov.kw/English/Faq.aspx ; https://hawyti.paci.gov.kw/English/ServiceProviders.aspx
- **[I25]** Sharper Software, "Mobile ID (Hawyti) Integration" (vendor; undated; accessed 2026-09-30) [= K15]. https://www.sharpersoftware.com/data/mobile-id
- **[I26]** Kuwait Times / KUNA, "Call to activate e-sign for govt, bank services" (3 Aug 2026). https://kuwaittimes.com/article/47586/kuwait/other-news/call-to-activate-e-sign-for-govt-bank-services/
- **[I27]** Al-Rai, «التوقيع الإلكتروني عبر هويتي يشهد إقبالاً متزايداً» (7,659 in-app activations) (16 Jul 2026). https://www.alraimedia.com/article/1772954/
- **[I28]** Kuwait Times, "Weyay Bank enables digital signature via 'KMID' App for Digital Loan Application" (29 Jul 2026). https://kuwaittimes.com/article/47282/business/weyay-bank-enables-digital-signature-via-kmid-app-for-digital-loan-application/
- **[I29]** Mobile ID World, "Kuwait Makes My Identity Mobile App Mandatory for Online Remittance Authentication" (23 Apr 2026). https://mobileidworld.com/kuwait-makes-my-identity-mobile-app-mandatory-for-online-remittance-authentication/
- **[I30]** Global Security Mag, "VeriSign Partners With Diyar United and MAK to Provide National PKI Program for Kuwait Government" (7 Oct 2009). https://www.globalsecuritymag.fr/VeriSign-Partners-With-Diyar,20091007,13106.html ; Intercede, "PACI Kuwait National ID case study" (undated). https://www.intercede.com/case-studies/kuwait-piv/
- **[I31]** Al-Jarida / KUNA, «المعلومات المدنية: نظام التبادل باستخدام التوقيع الالكتروني حقق نجاحات كبيرة» (PACI PKI and e-signature certificates; bank file exchange) (18 Apr 2018). https://www.aljarida.com/articles/1524062553209813000
- **[I32]** Al-Jarida, «غرفة تجارة وصناعة الكويت: حزمة خدمات إلكترونية بالتنسيق مع المعلومات المدنية» (KCCI e-services; electronic delegation of signing via Hawyti) (3 Oct 2021). https://www.aljarida.com/articles/1633194254112214500/
- **[I33]** MOCI, e-services index and service pages (accessed 2026-09-30). https://www.moci.gov.kw/e-service ; https://www.moci.gov.kw/en/e-service/electronic-services-managing-commercial-registry/ ; https://www.moci.gov.kw/en/e-service/online-portal-certificate-origin-services/
- **[I34]** Know Your Customer Ltd, "Kuwait Company Registry and Company Data API" (registry availability measured 16 Sep 2026; accessed 2026-09-30). https://knowyourcustomer.com/developers/coverage/kuwait/
- **[I35]** Middle East Briefing (Dezan Shira), "Customs Tariffs, Import-Export Taxes and Exemptions in Kuwait: A Complete Guide" (26 Aug 2025): KUCAS CoC digital since Dec 2024; brokers. https://www.middleeastbriefing.com/news/kuwait-customs-tariffs-import-export-taxes-exemptions/
- **[I36]** Central Bank of Kuwait, registers of e-Payment Services Providers, e-Money Services Providers and e-Payment Services Operators (accessed 2026-09-30). https://cbk.gov.kw/en/supervision/regulated-entities/e-payment-of-funds-companies/epayment-services-providers ; https://www.cbk.gov.kw/en/supervision/regulated-entities/e-payment-of-funds-companies/emoney-services-providers ; https://www.cbk.gov.kw/en/supervision/regulated-entities/e-payment-of-funds-companies/epayment-services-operators ; CBK press releases 7 Apr 2024 and 24 Nov 2024 [= K56]
- **[I37]** Commercial Bank of Kuwait, "Knet Hosted Payment Gateway Agreement 2026" (PDF; 2026). https://www.cbk.com/media/46b11ab0-4388-47ca-90a4-c7e3f1d36546/12D3dg/Knet%20Hosted%20Payment%20Gateway%20Agreement%202026.pdf
- **[I38]** PSP developer documentation (accessed 2026-09-30):
  - Tap "KNET" (redirect-only, KWD-only) https://developers.tap.company/docs/knet
  - MyFatoorah docs https://docs.myfatoorah.com/docs/get-started
  - Hesabe https://developer.hesabe.com/
  - UPayments https://developers.upayments.com/reference/overview
- **[I39]** paymentproviders.io, Kuwait PSP comparisons (fees 2.0–2.75% Tap, from 2.5% MyFatoorah; settlement 2–3 days) (secondary; undated). https://paymentproviders.io/country/kw
- **[I40]** Euromoney, "Kuwait's best transaction bank 2025: NBK" (2025) https://www.euromoney.com/article/zivic6edu348wcc4s4g0c00/corporate-banking/kuwaits-best-transaction-bank-2025-nbk/ ; "Awards for Excellence national winners 2026: Kuwait" (2026) https://www.euromoney.com/article/34xivtkv2lmogg84gwwo4wogw/awards-for-excellence-national-winners-2026-kuwait/
- **[I41]** Kuwait Times, "Burgan Bank advances corporate banking with digital trade milestone" (21 Oct 2025). https://kuwaittimes.com/article/34748/business/burgan-bank-advances-corporate-banking-with-digital-trade-milestone/
- **[I42]** KFH, "KFH Adds QR Code to Trade Finance Transactions and Letters of Guarantee" (28 Sep 2025). https://www.kfh.com/en/home/Personal/news/2025/KFH-Adds-QR-Code-to-Trade-Finance-Transactions-and-Letters-of-Guarantee.html
- **[I43]** MEA Tech Watch, "NBK Launches New Fintech Services…" (VIBAN APIs, BIN sponsorship) (24 Nov 2025; via search summary, 403 on fetch). https://meatechwatch.com/2025/11/24/nbk-launches-new-fintech-services-to-accelerate-kuwaits-digital-economy-and-boost-financial-inclusion/ ; ACI Worldwide, "NBK first in Kuwait to implement SWIFT gpi" (undated) https://www.aciworldwide.com/press-release/aci-worldwide-propels-national-bank-of-kuwait-to-become-countrys-first-bank-to-implement-swift-gpi
- **[I44]** CBK, "CBK issues draft Open Banking Regulatory Framework" (4 Jun 2025) https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2025/06/202506040800-cbk-issues-draft-open-banking-regulatory-framework ; Brankas, "Kuwait's Open Banking Framework: What CBK's Rules Mean for Banks in 2026" (20 Aug 2026) https://blog.brankas.com/posts/2026-08-18_kuwaits-open-banking-framework-what-cbks-rules-mean-for-banks-in-2026/ ; Kuwait OB framework Confluence (login-only) https://kuwaitobframework.atlassian.net/
- **[I45]** The Payments Space (secondary), KASSIP relaunched 11 Jul 2021 with ISO 20022 (via search summary). https://thepaymentsspace.com/real-time-gross-settlement--rtgs-/settlement
- **[I46]** ProgressSoft, "Major Kuwaiti banks go live with ProgressSoft's Payments Hub" (undated) https://www.progressoft.com/news/major-kuwaiti-banks-go-live-with-progresssofts-payments-hub ; KFH, "KFH Upgrades its SWIFT System" (2023) https://www.kfh.com/en/home/Personal/news/2023/KFH-Upgrades-its-SWIFT-System.html
- **[I47]** Maersk, "Kuwait – Import" and "Kuwait – Export" local information pages (DO requirements, 96-hour amendment cut-off, telex release KD 10, "served by US flagged vessels only"; accessed 2026-09-30) and advisory list ("Maersk Operations through Strait of Hormuz", 29 Sep 2026). https://www.maersk.com/local-information/west-central-asia/kuwait/import ; https://www.maersk.com/local-information/west-central-asia/kuwait/export
- **[I48]** MSC, "MSC Introduces New Electronic Bill of Lading … Using WAVE BL's Platform" (Apr 2021) [= note 12 S83].
- **[I49]** WiseTech Global, "DSV continues global implementation with CargoWise" (undated) https://wisetechglobal.com/news/dsv-continues-global-implementation-with-cargowise/ ; TI Insight, "DSV drifts, CargoWise pushes back" (2026) https://ti-insight.com/briefs/dsv-drifts-cargowise-pushes-back/ ; The Loadstar on the WiseTech–DSV contract to Sep 2028 and Tango (2026, via search summary)
- **[I50]** Google Cloud, "Regions and zones" (accessed 2026-09-30): me-central1 Doha, me-central2 Dammam, me-west1 Tel Aviv; no Kuwait. https://cloud.google.com/compute/docs/regions-zones
- **[I51]** Microsoft Learn, "Azure regions list" (ms.date 2025-09-23; accessed 2026-09-30): no Kuwait region. https://learn.microsoft.com/en-us/azure/reliability/regions-list
- **[I52]** Kuwait Times, "CITRA, Google ink land lease deal" (18 Dec 2024). https://kuwaittimes.com/article/22489/kuwait/other-news/citra-google-ink-land-lease-deal/
- **[I53]** CITRA, "Companies that have the official permission to be a cloud computing provider" (accessed 2026-09-30). https://citra.gov.kw/sites/En/Pages/CategoriesParagraphs/AuthorizedCompaniesByCloudComputingServiceProviders.aspx
- **[I54]** Oracle, "Official permission granted by CITRA, Kuwait – Oracle Cloud Applications" (Jul 2024). https://www.oracle.com/ae/corporate/official-permission-granted-by-citra-blog/
- **[I55]** Search summaries (secondary): LEAN Services first CSP licence (Apr 2022); Ooredoo first telecom CSP licence (May 2022; Zawya press release, 400 on fetch); Huawei Cloud licence (Jul 2022). https://www.zawya.com/en/press-release/companies-news/ooredoo-first-telecom-in-kuwait-to-obtain-cloud-service-provider-license-from-citra-vo1f31gg ; https://zee5.com/articles/kuwait-grants-huawei-permission-to-offer-cloud-services
- **[I56]** Kuwait Times, "NIC partners with ZainTECH …" (ZainTECH Tier III data centres in Kuwait; date not captured). https://kuwaittimes.com/article/30636/business/nic-partners-with-zaintech-marks-a-major-milestone-in-digital-transformation-journey/
- **[I57]** ASAR Legal, "Emergency data transfers from Kuwait: NCSC introduces temporary measures" (7 May 2026) [= K32]. https://www.asarlegal.com/emergency-data-transfers-from-kuwait
- **[I58]** CCADB, Microsoft "Included CA Certificate Report" and Mozilla "Included CA Certificate Report" CSVs (accessed 2026-09-30): no Kuwaiti root; "Saudi National Root CA" present in Microsoft's list. https://ccadb.my.salesforce-sites.com/microsoft/IncludedCACertificateReportForMSFTCSV ; https://ccadb.my.salesforce-sites.com/mozilla/IncludedCACertificateReportCSVFormat
- **[I59]** Hormuz crisis:
  - Container News, "Iran closes Strait of Hormuz, carriers abandon the region" (28 Feb 2026) https://container-news.com/iran-closes-strait-of-hormuz-carriers-abandon-the-region/
  - FreshPlaza, "Shipping lines await clearer conditions in Strait of Hormuz" (19 Jun 2026) https://www.freshplaza.com/article/9848995/shipping-lines-await-clearer-conditions-in-strait-of-hormuz/
  - Prothom Alo (Reuters-based), Hormuz traffic (8 Sep 2026) https://en.prothomalo.com/amp/story/international/middle-east/nqr5bt9ios
- **[I60]** Odoo Apps, "Logistics Kuwait Customs" (`eh_log_l10n_kw_customs`, ERP Heritage; mock-mode adapter; accessed 2026-09-30). **Not evidence of a KGAC API.** https://apps.odoo.com/apps/modules/18.0/eh_log_l10n_kw_customs
- **[I61]** Kuwait Times, "Customs new app improves control checkpoints" (9 Oct 2017; GCS technology support). https://kuwaittimes.com/customs-new-app-improves-control-checkpoints
- **[I62]** eMudhra, "How PKI Powers Secure Digital Services & E-Governance in Kuwait" (16 Feb 2026) [= K18]. https://emudhra.com/en/blog/pki-kuwait-digital-trust-e-governance
