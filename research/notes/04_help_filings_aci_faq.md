# 04 — Help center: Filings (Abu Dhabi ADC, UAE MPCI), Egypt ACI, FAQ (93), News and changelog

**Scope.** I read in full every article listed in `groups/help_3_filings_aci.txt` (29 articles) and `groups/help_4_faq_news_misc.txt` (122 articles plus the help-center home page). I also fetched live, on 2026-09-30, two FAQ articles that are missing from the corpus (852433, 852263). I then checked a few points against the `filings.cargox.digital` client bundle and a few `cargox.io` pages, to fill gaps the help center leaves (the MPCI data fields, the filing statuses) and to spot contradictions.

**Citation keys**
- `[h:NNNNNN]` = `research/corpus/help/cargox.help__en__articles__NNNNNN-*.md` (for example, `[h:398409]` is the "Egypt ACI pricing" article).
- `[h:home]` = `help/cargox.help__en.md`. `[hc:faq]`, `[hc:news]`, `[hc:filings]`, `[hc:aci]` = `help/cargox.help__en__collections__{927899-faq,968278-news,927891-filings,927894-egypt-aci}.md`.
- `[live:NNNNNN]` = the article fetched live from `https://cargox.help/en/articles/NNNNNN-…` on 2026-09-30. It is not in the corpus.
- `[b:filings/<chunk>:<line>]` = `research/corpus/bundles/filings/_next__static__chunks__<chunk>.js.pretty`, around that line.
- `[s:<slug>]` = `research/corpus/site/cargox.io__<slug>.md`.
- "(inferred)" marks my own deductions. Dates in parentheses after an article ID are the article's "last updated" stamp as the help center shows it.

---

## 0. Key takeaways (for the Kuwait build)

1. The help center has three "government filing" product lines:
   - **Egypt ACI**, built on *envelopes*: a special "Egypt ACI envelope" whose only possible recipient is NAFEZA.
   - **Abu Dhabi Customs (ADC) declaration filing**, in the separate **Filings** app. It covers import/export declarations and a 4-step state machine that ends in customs-duty payment from the trader's **ADC Facility account**.
   - **UAE MPCI**, also in the **Filings** app. It is pre-load maritime cargo security data for NAIC/ICP, an EDIFACT-style B/L data set with statuses such as *Load / Load with warning / Do not load*.
2. **Egypt ACI is the mature, revenue-proven model.** The Egyptian importer registers the shipment in NAFEZA and gets a 19-digit **ACID**. NAFEZA pushes an "ACI notification" into the exporter's CargoX inbox. The exporter, who must be **verified** (bank wire plus a Dun & Bradstreet 3rd-party check), composes an ACI envelope, uploads typed documents (BLC/AWBC, PL, INV as PDF and as structured Excel/XML, COO, and others), seals it, signs with a **blockchain key**, and transfers it to NAFEZA. The importer co-signs the documents in NAFEZA with an e-Token and files the import declaration (form 46) [h:398426].
3. **Egypt ACI fees are paid by the foreign exporter in prepaid units (1 𝕌 = US$1):** 160 𝕌 per ACID, plus 3 𝕌 per document capped at 15 𝕌 per ACID, so at most **175 𝕌**. There is also a one-time **15 𝕌** verification fee. Optional add-ons: **Document pre-check** at 15 𝕌 per envelope, and **AI auto document classification** (Standard subscription) [h:398409][h:398461][h:494320][h:398330].
4. **MPCI pricing:** **US$2.00 per filing**, or monthly add-ons: Standard 200 filings for $159.95, Professional 300 for $184.95, Premium unlimited for $199.95 (credit card only, VAT excluded). NAIC's mandatory date is **1 Oct 2026**. CargoX does not bill 1–14 Oct 2026 and starts billing on **15 Oct 2026** [h:712853][h:398397].
5. The help center is thin on MPCI data fields ("complete all required fields"). The Filings bundle has the full **zod schema**, with EDIFACT segment and tag references (BGM, DTM, RFF, NAD, TDT, LOC, EQD, SEL, TMP, GID, MEA, SGP, DGS, PCI, CST) and business rules. I summarise it in §2.4.7.

---

## 1. Help-center home page structure

The help center runs on Intercom at `https://cargox.help/en/`. Legacy links to `cargox.help/hc/en-us/articles/<zendesk-id>` and `intercom-help.eu/cargox/en/articles/<id>` still appear inside articles, which suggests a migration from Zendesk to Intercom around Sept 2025 (inferred: dozens of articles carry "September 2, 19, 22 or 29, 2025" stamps, and every news article is stamped 29–30 Sept 2025 whatever its headline date) [h:home][h:398404][h:422522].

**Header:** *Login* (→ `https://www.cargox.digital`), *Register* (→ `https://www.cargox.digital/create-an-account`), and a "Search for articles..." box [live home fetch]. The page data lists the locales `en`, `es`, `pt` (inferred to be the help-center languages). A live chat widget is available ("open a live chat on the left side of the Help Center") [h:719373].

**Collection tiles (8) and their article counts** [h:home]:

| # | Collection (URL id) | Tagline | Articles |
|---|---|---|---|
| 1 | Getting started (968166) | Helping you set up your account on the CargoX Platform. | 5 |
| 2 | Profile management (927871) | Manage your company and user profile, blockchain keys, company verification, delegations, company contacts, etc. | 40 |
| 3 | Using CargoX (927878) | More on pricing and billing, sending envelopes with documents, and other useful features. | 26 |
| 4 | Electronic bill of lading (eBL) (927883) | Everything about the eBL process. | 24 |
| 5 | Filings (927891) | Guides on UAE Abu Dhabi Declaration and Maritime Preload Cargo Information filings. | 7 |
| 6 | Egypt ACI (927894) | Everything about the ACI process for Egyptian customs. | 22 |
| 7 | FAQ (927899) | Frequently asked question about CargoX and our platform. | 93 |
| 8 | News (968278) | Latest news about CargoX. | 26 |

The counts add up to 243 articles. The corpus has 241, because 852433 and 852263 were published or updated on 30 Sept 2026 ("Updated today") and are missing from it [live:852433][live:852263].

**"Latest news" block on the home page** shows the six most recent news articles (26 Jun 2026 MPCI grace extension → 31 Jul 2025 MPCI go-live) [h:home].

**Footer** [live home fetch]:
- *Products*: Advance cargo information, UAE MPCI service, Electronic bill of lading, HMM eBL, BIMCO bill of lading, House bill of lading.
- *Features*: Transfer documents, Create documents, Manage workflows.
- *Resources*: News, Videos, In the media.
- *Company*: About CargoX, Documents and certificates, Contact us, Press kit.
- *Industries*: Governments, Transport & logistics, Trade finance, Other industries.
- *About our platform*: CargoX technology, Legal compliance and standards, API.

**Sub-collections**
- **Filings** [hc:filings]:
  - "Abu Dhabi Declaration Filing Service (ADC ACI)", 4 articles: 398388, 398390, 398389, 398391.
  - "UAE Maritime Pre-load Cargo Information (MPCI) Filing Service", 3 articles: 398397, 398398, 712853.
- **Egypt ACI** [hc:aci]:
  - About Egypt ACI (1): 418312.
  - ACI Air (9): 494832, 511133, 511134, 511135, 511136, 511137, 511138, 511141, 511143.
  - ACI envelopes (6): 398403, 398404, 398402, 398406, 398407, 398408.
  - Egypt ACI pricing (1): 398409.
  - ACI documents (5): 398410, 398411, 398413, 494320, 398330.
- **FAQ** [hc:faq], 9 sub-collections:

  | Sub-collection | Articles |
  |---|---|
  | FAQ – Egypt ACI | 24 |
  | FAQ – UAE MPCI | 16 |
  | FAQ – Digital FIATA BL (eFBL) | 16 |
  | FAQ – Pricing and billing | 13 |
  | FAQ – Company verification | 4 |
  | FAQ – Company and user management | 11 |
  | FAQ – Blockchain keys | 2 |
  | FAQ – Problems with the CargoX Platform | 2 |
  | FAQ – Need help from CargoX? | 5 |
  | **Total** | **93** |

- **News** [hc:news]: 26 dated entries from 1 Apr 2021 to 26 Jun 2026. The full timeline is in §5.

Standard article template: title → "last updated" stamp → "Table of contents" → numbered `# 1.` step headings separated by `* * *` → Intercom callouts labelled **Info / Note / Tip / Warning / Danger / Help / Success** → screenshots → "Did this answer your question?" with three emoji reactions.

---

## 2. Filings module (`filings.cargox.digital`)

### 2.1 What exists

| Filing | Authority | Where in CargoX | Who can use it | Status (2026-09-30) |
|---|---|---|---|---|
| **Abu Dhabi Customs Filing (ADC ACI)**: import/export declarations | Abu Dhabi Customs Authority (ADC) | Application switcher → **Filings** → **UAE** → **Abu Dhabi Customs Filing** | Companies **registered in the UAE** with a valid ADC **Customs Registration Number (CRN)** | Live since **2 Oct 2024** [h:422581][h:398388] |
| **UAE MPCI**: Maritime Pre-load Cargo Information | NAIC (National Advance Information Center), a department of ICP (Federal Authority for Identity, Citizenship, Customs & Port Security) | Application switcher → **Filings** → **UAE** → **Maritime Preload Cargo Information** | Holders of a NAIC-issued **MPCI (Party) ID**: shipping lines, shipping agents, freight forwarders, FF agents, NVOCCs | Live since **31 Jul 2025**; mandatory from **1 Oct 2026** [h:422580][h:398398][h:621738] |
| **Egypt ACI** (sea and air) | Egyptian Customs Authority (ECA) via NAFEZA (operated by MTS) | Not in the Filings app. It uses the **Envelopes** app with a special "Egypt ACI envelope" | Verified foreign exporters, or their verified delegated representatives | Sea mandatory since **1 Oct 2021**; air mandatory since **1 Jan 2026** [h:418312] |
| Uganda NTFP-E, "Export processing" | Uganda | Appears only in the cargox.io navigation ("Uganda NTFP-E"), with no help article | – | Not documented in the help center (gap) [s:content-hub__uganda-ta-cargox] |

The Filings app routes are `/[country]/[authority]`, `/[country]/[authority]/new`, `/[country]/[authority]/[id]`, `/[country]/[authority]/search`, and `/[country]/mpci/home` (the MPCI onboarding landing page) [b:filings/pages__[country]__*]. The app ships Arabic labels: ADC centre, exporter and importer names come in `…NameAr` / `…NameEn` pairs, and the locale `ar_EG` is supported [b:filings/786:25-31].

### 2.2 Common Filings UI (from "Get to know the ADC filing interface", 27 Feb 2026) [h:398389]

1. **Application switcher** (top right): switches between the *Envelopes* and *Filings* applications.
2. **Filing type dropdown**: ADC is preselected ("currently").
3. **New**: creates a filing.
4. **Action needed** folder: ongoing filings that need action.
5. **Active filings** folder: no action required.
6. **Closed filings** folder: rejected or completed.
7. **Filing list**: shows the selected folder.
8. **Filing entry**: filing info, uploaded documents, and either the *filing thread* (active filings: overview of relevant activities) or the **Audit log** button (completed filings: chronological events).
9. **Filing type**: import or export.
10. **Filing name**: an internal identifier the user enters.
11. **Status of ADC filing**.
12. **Filing details**: *Filing number, Importer, Exporter, Central [sic] Code, Requested on / Submitted on / Completed on* date.
13. **Account balance** in units (click for a detailed summary).
14. **Subscriptions**: plan, billing information, status, upgrade.
15. **Notifications** (bell icon with an unread count). Notifications are actionable: received envelopes, new contacts, blockchain keys, and so on.
16. **Settings** (gear):
    - *Personal*: personal details, blockchain keys, privacy and security, notifications, preferences.
    - *Company*: company details, company verification, platform users, contacts, delegations, rules and filters.
    - *Billing*: create pro-formas, invoices, tax settings (EU only), company statistics.
    - *General*: terms and conditions, finance, insurance, sign out.
17. **User and company details** avatar (initials by default).

### 2.3 Abu Dhabi Customs (ADC) declaration filing

**Background.** "CargoX, in collaboration with the Abu Dhabi Customs Authority (ADC), has implemented the Advance Cargo Information (ACI) system for import and export declarations in Abu Dhabi, UAE" [h:398388]. The news item of 2 Oct 2024 says: "CargoX has partnered with the Abu Dhabi Customs Authority to launch the ACI system for import and export declarations" [h:422581]. Related site news: "UAE implementing the next stage of the ACI system based on the CargoX Platform" (15 Apr 2024) and an MoU between CargoX, Abu Dhabi Customs and Shanghai E&P for a China–UAE digital trade corridor (3 Dec 2025) [s:content-hub__united-arab-emirates-implementing-the-next-stage-of-the-aci-system-based-on-the-c][s:content-hub__cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor].

**Eligibility.** The service is "exclusively available to companies registered within the United Arab Emirates, in compliance with local legislative requirements". A valid company **CRN** registered with ADC is required. Companies without one apply through the **Abu Dhabi TAMM** service ("IssuingImporterNumberRequest") [h:398388][h:398390].

#### 2.3.1 Onboarding (connect the CargoX account to ADC) [h:398390] (19 Sep 2025)

1. **Create a CargoX account** at `cargox.digital/create-an-account`, or log in.
2. **Connect to ADC**: gear (⚙) → **Company details** → scroll to the bottom → enter the **CRN** → **Connect account**. Only a **company administrator** may do this. There are three outcomes:
   - a. *CRN does not exist*: check the CRN shown in the Abu Dhabi Customs application, then use the **Try with different CRN number** button.
   - b. *CRN exists but the VAT number in ADC does not match the VAT number in CargoX*: fix the VAT number in one of the systems.
   - c. *CRN exists and the VAT numbers match*: the matching company is displayed. Click **Confirm connection**. The success message reads "Successfully connected with CRN number XXXXX."
3. **Buy units**: "pre-paid service", 1 𝕌 = $1, paid by bank wire or credit card.

The matching key is **CRN plus VAT number** between the ADC record and the CargoX company profile. This is a useful identity-binding pattern for Kuwait (for example, a KGAC importer code plus CR number) (inferred).

#### 2.3.2 Filing flow: 4 guided steps [h:398391] (27 Feb 2026)

**Step 1: Request filing number**
- Application switcher → **Filings** → **UAE** → **Abu Dhabi Customs Filing** → **New**.
- A **blockchain key** is needed. Users without one must create it first (a one-time action).
- Enter a custom **filing name** (internal identifier).
- Choose the **declaration type**. The bundle enum is `IMPORT`, `TEMPORARY_IMPORT`, `TRANSIT_IN`, `TRANSIT_OUT`, `EXPORT`, `RE_EXPORT`, `RE_EXPORT_MAQASA` [b:filings/_app:17716-17724]. For **RE EXPORT MAQASA** the form also asks for the **Import job number**.
- Choose the **Center code**. A **clearing agent** also chooses "the company you are filing on behalf of".
- Click **Next**, then wait until ADC allocates the **filing number**.

**Step 2: Upload documents and submit filing**
- **Upload new** → choose a document type per file. The mandatory type is **CDD (Customs Declaration Details)**. Optional types: **BLC** (Bill of Lading Copy), **INV** (Invoice), **COO** (Certificate of Origin), **PL** (Packing List), **OTH** (Other). Green checkmarks mark completeness.
- **Submit filing** → **Next**. The price to submit and the attached documents appear in the bottom-right corner (no amount is given in the help center).
- **Choose file** (blockchain key file) → key password → **Prepare your blockchain key** → tick the checkbox → **Sign & Submit**.
- Wait for the response from ADC. ADC processes the declaration and confirms an accepted submission by **email**. Then:
  - a. if other Abu Dhabi authorities must approve, the filing shows **pending approvals**;
  - b. if any authority rejects, the rejection reasons are shown and the user must **Upload new** corrected documents and repeat steps 1–10;
  - c. once all authorities approve, the filing is **pending payment of customs charges**.

**Step 3: Pay customs charges**
- The "only payment model is connected to the ADC **Facility account**". The funds are deducted from the facility account.
- In the filing entry's section *Payment of customs charges*, the payment type is **Facility** → **Pay**. On success the filing is marked **completed**.

**Step 4: Documents received**
- The filing appears under the **Completed filings** filter. Under **Received documentation**, **Download all documents** fetches the customs documents. They "can take up to a minute" to appear and the page autofills without a refresh.
- The **Audit log** shows all events chronologically.

#### 2.3.3 ADC data model and status machine (from the Filings bundle; not in the help center)

- **Actor types:** `IMPORTER`, `EXPORTER`, `FOREIGN_EXPORTER`. UI labels: "UAE Importer" or "Exporter" [b:filings/_app:17711-17715][b:filings/786:508].
- **Wizard steps:** `REQUEST_FILING` → `ASSIGN_ACTORS` → `UPLOAD_ACI_DOCUMENTS` → `UPLOAD_DOCUMENTS_AND_SUBMIT` → `PAYMENT` → `DOCUMENTS_RECEIVED` [b:filings/_app:17725-17732].
  - The help center describes only 4 steps. `ASSIGN_ACTORS` and `UPLOAD_ACI_DOCUMENTS` point to an import flow where a **foreign exporter** is assigned and uploads ACI documents, like Egypt ACI (inferred).
- **Events:** `ISSUE_FILING_NUMBER`, `ASSIGN_FOREIGN_EXPORTER`, `SUBMIT_ACI`, `SUBMIT`, `SUBMISSION_SUCCESS`, `REJECT`, `FAIL`, `APPROVE`, `START_PAYMENT`, `FAIL_PAYMENT`, `PAY`, `COMPLETE` [b:filings/_app:17733-17746].
- **Filing statuses and UI labels** [b:filings/_app:17747-17762][b:filings/786:478-505]:

  | Status | UI label |
  |---|---|
  | `DRAFT` | – |
  | `FILING_NUMBER_ISSUED` | "Declaration pending" |
  | `PENDING_FOREIGN_EXPORTER_SLCT` | "Define exporter" |
  | `WAITING_FOR_FOREIGN_EXPORTER` | "ACI pending" |
  | `WAITING_FOR_IMPORTER_ACTION` | "Declaration pending" |
  | `PENDING_SUBMISSION_RESPONSE` | "Approvals pending" |
  | `SUBMISSION_ACCEPTED` | "Approvals pending" |
  | `PENDING_APPROVALS` | "Approvals pending" |
  | `FAILED` | "Failed" |
  | `REJECTED` | "Rejected" (red) |
  | `PAYMENT_PENDING` | "Payment pending" |
  | `PAYMENT_STARTED` | "Payment in progress" |
  | `PAYMENT_FAILED` | "Payment failed" |
  | `COMPLETED` | "Completed" (green) |

- **Sub-document or sub-filing statuses:** `CREATED`, `PENDING_SUBMISSION`, `SUBMITTED`, `FAILED`. **Approval statuses** (other authorities): `PENDING`, `REJECTED`, `APPROVED` (inferred meaning) [b:filings/_app:17763-17768, 17814-17818].
- **Filing card fields:** `filingNumber`, `importJobNumber` (shown only for RE_EXPORT_MAQASA), `declarationType`, `centerNameAr/En`, `exporterCompanyNameAr/En`, `importerCompanyNameAr/En`, `actors[] {type, companyName, companyId}`, `createdAt`, `submittedAt`, `completedAt` [b:filings/786:25-120].

### 2.4 UAE MPCI (Maritime Pre-load Cargo Information)

#### 2.4.1 Regulatory background (FAQ – UAE MPCI)

- **NAIC** is "a department under the Federal Authority for Identity, Citizenship, Customs & Port Security (ICP), tasked with enhancing the security of inbound cargo entering the UAE via land, airports, and seaports" [h:621738].
- **MPCI** is "a data submission made through **certified service providers**, such as CargoX, which transmit shipment data to NAIC to obtain approval for **containerized cargo** transported through or into the UAE" [h:621739]. CargoX calls itself the "first certified service provider" (press release, 11 Mar 2025). Per that release, shipping lines may file directly with NAIC or through a certified provider, while **freight forwarders must file through certified service providers** [s:content-hub__cargox-first-certified-uae-mpci-provider].
- **Who is affected** [h:621742]:
  - Freight forwarders and NVOCCs: all containerised inbound shipments under a **House B/L** issued by the load-port forwarder and consigned to a UAE-based forwarder or NVOCC.
  - All shipping lines with UAE port calls.
  - In short, anyone carrying inbound containerised cargo destined for, transiting through, or transshipped via the UAE under a Master or House B/L must obtain **"Okay to Load"** in time.
- **Liability** [h:621743]:
  - Shipping lines, or their delegated shipping agents, file the B/L they issue.
  - Freight forwarders and NVOCCs file the B/L issued by their overseas counterpart.
  - Liability covers timely submission, completeness and data quality. NAIC issues penalties only for non-compliance.
  - The site adds that local forwarders may delegate filing to overseas partners, and shipping lines to overseas or local agents, but **liability stays with the local forwarder or the line** [s:content-hub__cargox-first-certified-uae-mpci-provider].
- **Shipment types in scope** [h:621746]:
  - All import containerised shipments, with shipment types *Import, Transit, Transshipment, FROB* (freight remaining on board).
  - Freight forwarders and NVOCCs file **Import and Transit**. Shipping lines file **Import, Transshipment and FROB**.
  - Excluded: inbound empty containers, break bulk, dry or liquid bulk, RoRo vehicles, outbound exports.
- **Forwarder structures** [h:621749]:
  - 1 MBL + 1 HBL (FCL): the HBL details must be filed.
  - 1 MBL + many HBLs (FCL groupage): each HBL is a separate filing.
  - 1 MBL + many HBLs (LCL in one full container): each HBL is a separate filing.
- **Cut-offs before loading at the last port before the UAE** [h:621748]:

  | Filer | B/L situation | Cut-off |
  |---|---|---|
  | Shipping line | B/L issued directly to the shipper (no forwarder consolidation) | ≥ **24 h** before loading |
  | Shipping line | Consolidated B/L | ≥ **6 h** before loading |
  | Freight forwarder / NVOCC | HBL naming the actual shipper and consignee | ≥ **24 h** before loading |
  | Freight forwarder / NVOCC | B/L consolidating several shipments (consignee is another forwarder) | ≥ **6 h** before loading |

- **Relation to EDI and customs filings** [h:621751]: MPCI is independent of the Dubai Trade EDI (Delivery Orders) and of customs declarations. Those happen *after arrival*. MPCI is a *pre-load security* filing that NAIC must review and approve before loading at the last non-UAE port.
- **Non-compliance** [h:621750][h:621753]: late, missing or incorrect filings are a "violation" and may be fined. "Some shipping lines may not load containers" without "Okay to Load". CargoX "can only confirm consequences communicated by NAIC".
- **Amendments** [h:621755]: every B/L update goes to NAIC through accredited channels: corrections, route changes, shipment splits, switch bills, and answers to NAIC's **RFI**. Updating core elements after loading may trigger reassessment and, rarely, a **DNL (Do Not Load)** referral, with authorities notified for action on arrival.
- **Timeline and grace periods:** see §5 and §6. The FAQ says MPCI was "introduced in June 2025 as an optional compliance requirement (grace period)" and becomes mandatory "effective on **1 October 2026** … for all inbound containerized cargo movements into the UAE, without exception" [h:621744].

#### 2.4.2 Registration with NAIC (MPCI Party ID) [h:621745]

1. The authorised user goes to the NAIC portal (`https://naic.icp.gov.ae/portal/registration/landing`), selects the **Operator Type** (for example Freight Forwarder/NVOCC; several may be selected, such as FF plus Shipping Agent), then clicks **Start Registration**.
2. Answer the pre-registration questions.
3. Fill in the registration form.
4. NAIC reviews the request, approves it, or asks for more information.
5. On approval, NAIC emails a unique **MPCI Party ID**. It identifies the company in each filing, "by the company (and CargoX)". The registration email address automatically gets admin rights to add and manage users.

The site adds: "You can share your MPCI ID with partners or set up delegation on your NAIC profile. If you choose to use an MPCI ID, you must grant user access to your CargoX account." Branches: when filing is delegated to branches, "each branch requires its own MPCI ID"; otherwise branches use the main company's ID, which limits visibility of which branch filed [s:uae-mpci-cargox-platform-filing].

#### 2.4.3 Onboarding in CargoX [h:398397] (updated 2026-09-30)

1. Create or log in to a CargoX account.
2. Application switcher → **Filings**. If the company has no MPCI ID, a **Get UAE MPCI ID** button links to the NAIC portal.
3. Enter the MPCI ID. It "is validated when entered". It can be edited later under ⚙ → **Company details**.
4. Select the **UAE MPCI Operator type** from a drop-down. The bundle values are `FREIGHT_FORWARDER`, `FREIGHT_FORWARDER_AGENT`, `NVOCC`, `SHIPPING_LINE`, `SHIPPING_AGENT`, shown as "Freight forwarder", "Freight forwarder agent", "NVOCC", "Shipping line", "Shipping agent" [b:filings/899:183-195].
5. **Save**. The message reads "Successfully saved UAE MPCI ID: XXXXX". Only a **company administrator** may connect.
6. **Start** → filing.

#### 2.4.4 Filing flow: "two steps" [h:398398] (updated 2026-09-30)

1. **Create**: Application switcher → **Filings** → **UAE** → **Maritime Preload Cargo Information** → **New**.
2. **Submit**:
   - Enter a custom filing name.
   - Complete all required fields under *Submit filing* (the help center does not list them; see §2.4.7).
   - Click the green **Submit filing** button, then **Submit**.
   - The filing gets the status **Submitted**. When CargoX receives confirmation from MPCI, the status becomes **Submission successful**.
   - Unlike ADC and Egypt ACI, the MPCI flow as documented does **not** mention blockchain-key signing (inferred from the absence of a signing step).

The site claims more: "After uploading your eBL data, our advanced AI system immediately analyses the document and **auto-populates all required fields** before submission", plus full API integration with a "JSON-based data structure" [s:uae-mpci-cargox-platform-filing]. The help center does not describe AI pre-fill.

#### 2.4.5 MPCI status model (the help center names only *Submitted* and *Submission successful*; the bundle names the rest)

Filing-state → label mapping [b:filings/998:292-355]:

| NAIC/CargoX state | UI label | Colour |
|---|---|---|
| `FILING_CREATED` | Draft | neutral |
| (any pending send state) | Submitted | warning |
| `SUB_REJECTED` | Submission rejected | danger |
| `SUB_ACKNOWLEDGED`, `SWB_/CHG_/RIJ_/RIR_/SPL_ACKNOWLEDGED` | Submission successful | warning |
| `ASSESSED_RFI` | Additional information needed | warning |
| `ASSESSED_PSF` | Pending Sub-filing | warning |
| `ASSESSED_ACT` | **Load** ("Okay to Load") | success |
| `ASSESSED_ACW` | **Load (i)**, i.e. load with warning | success |
| `ASSESSED_DNL` | **Do not load** | danger |
| `CXL_ACKNOWLEDGED` | Canceled | danger |
| `ASSESSED_EXP` | Expired | danger |

- Summary enum: `DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED` [b:filings/_app:17784-17796].
- Action and event list: `CREATE_FILING, EDIT, DELETE_FILING, SEND_SUB, SEND_RIR, SEND_RIJ, SEND_CHG, SEND_CXL, SEND_SPL, SEND_SWB, REJECT_SUB, REJECT_UPDATE, ACKNOWLEDGE_{SUB,RIR,RIJ,SPL,SWB,CXL,CHG}, ASSESS_{ACT,ACW,RFI,DNL,PSF,EXP}` [b:filings/899:8286].
- Validation error codes: `INVALID_MPCI_DELEGATION`, `MPCI_VALIDATION_UNAVAILABLE` [b:filings/_app:17810-17813].
- Billing products: `CORE`, `MPCI_PREPAID_FILINGS`. The latter maps to the monthly add-on packages (inferred) [b:filings/_app:17819-17822].

**Update and amendment types** (`updateFiling.textSubjectCodeQualifier`) [b:filings/899:142, labels via grep]:

| Code | Meaning |
|---|---|
| `CHG` | Update information due to operational changes or corrections |
| `RIR` | Providing additional information that was requested by NAIC |
| `RIJ` | Not providing additional information that was requested by NAIC. Free text is mandatory. |
| `SPL` | Update due to a split shipment against the subject bill. Free text must list B/L numbers separated by commas. |
| `SWB` | Update due to a switch bill of lading issuance |
| `CXL` | Cancel the submitted filing. `messageFunction` must be `1` for SEND_CXL and `9` otherwise. |

#### 2.4.6 Delegation in MPCI

- A filing may be **delegated**. The field `delegatorIdentifier` (max 7 characters) is "required if filing is delegated" and must differ from the filer's own MPCI identifier [b:filings/899:599-602, 2273-2279].
- A shipping **agent** must give `shippingLineIdentifier` (exactly 7 characters) [b:filings/899:604-609].
- FAQ "Why is my MPCI delegator identifier invalid?" [live:852263] (updated 2026-09-30): "CargoX validates the MPCI Party ID and its delegation configuration with NAIC." Check that:
  - the identifier is correct;
  - it belongs to the **liable freight forwarder**;
  - the delegation is **active and correctly configured in the NAIC portal**;
  - the correct party is authorised.
  If the error persists, contact NAIC support at **mpci.inquiries@icp.gov.ae** with the identifier and a screenshot.

#### 2.4.7 MPCI data fields (zod schema `e9({isForeignFreightForwarder, operatorType, mpciIdentifier})` in [b:filings/899:548-2300])

The structure is an EDIFACT-like B/L message. The segment references (BGM, DTM, RFF, NAD, TDT, LOC, GEI, EQD, TSR, MEA, SEL, TMP, CNT, MOA, CPI, CTA, COM, FTX, GID, HAN, SGP, DGS, PCI, CST) point to a CUSCAR/IFTMCS-style NAIC spec (inferred).

| Block | Key fields (constraints) | Business rules / notes |
|---|---|---|
| **beginningOfMessage** (BGM) | `documentNameCode` ∈ {704, 705, 714, 716}. For shipping lines and agents: **704** "Further consolidation is taking place" (consolidation through one or more forwarder B/Ls filed separately) and **705** "No further consolidation". For FF, NVOCC and FF agents: **714** "No further consolidation" (no co-loading) and **716** "Further consolidation" (this FF is the master co-loader; sub co-loaders file their own HBLs). `documentIdentification.messageFunction` ∈ {9 original, 1 cancel} [b:filings/899:98, 7399-7425] | 704/716 require `dedicatedDeliveryServiceType = DDS` and `dedicatedDeliveryServiceId`. 705/714 require goods description `AAA` with text |
| Dates (DTM) | `billOfLadingIssueDate` (between one year ago and today); `shippedOnBoardDate` (must be after the B/L issue date) | – |
| Flags | `testIndicator` (boolean); `delegatorIdentifier`; `shippingLineIdentifier` | see §2.4.6 |
| **updateFiling** (FTX) | `textSubjectCodeQualifier` ∈ {CHG, RIR, SPL, SWB, RIJ, CXL}; `freeText.value` (≤ 512) | see table above |
| **voyageDetails.transportInformation** (TDT) | `meansOfTransportJourneyIdentifier` = voyage number (1–17); `carrierIdentifier` = operating line's 3-character **SMDG** code, or `carrierIdentifierFreeText`; `transportMeansIdentificationNameIdentifier` = **7-digit IMO number** (check digit validated); `transportMeansIdentificationName` = vessel name; `transportMeansNationalityCode` (ISO 3166 flag); ownership indicator (1–3); `powerTypeCode` (1–9) plus description | – |
| **voyageDetails.departureAndArrivalPorts** (LOC) | `portOfDeparture`, `portOfArrival` {UN/LOCODE, name, country_code} | – |
| **voyageDetails.timeOfArrivalAndDepartures** (DTM) | `estimatedTimeOfArrival` at the first UAE seaport; `estimatedTimeOfDeparture` / `actualTimeOfDeparture` at the last foreign port | ETD and ATD must be before ETA |
| **blIdentifiers** (RFF/NAD) | `houseBLNumber` (type `BM`, mandatory); `parentBLNumber` (type `BH`: the house bill for consolidated cargo or the master bill for direct shipments); `originalBLNumber` (type `ACE`, for split cargo); `mpciPartyId` or `mpciPartyIdText` (party type `CA`): the MPCI ID of the party that issued the parent B/L; `dedicatedDeliveryServiceId` (`DDS`): the MPCI ID of the local UAE forwarder or sub co-loader issuing child HBLs | For FF, NVOCC and FF agent filers, **parentBLNumber** and the MPCI party (ID or text) are mandatory |
| Place of issue / freight payment (LOC) | UN/LOCODE or free text (≤ 256), each with a toggle | – |
| **processingInformation** (GEI) | `NEG` negotiable or `NON` non-negotiable B/L | – |
| **containerInformation** (EQD/TSR/MEA/SEL/TMP) | `equipmentIdentifier` = container number, **ISO 6346** check digit validated, unique; ISO size and type (length, height and width enums, some DEPRECATED, with an allowed-combination matrix); `fullOrEmptyIndicatorCodes`; `serviceRequirementCode`; `cargoTypeClassificationCode`; **VGM** `containerVerifiedGrossMass` {measure, KGM or LBR}; seals {`transportUnitSealIdentifier`, sealing party AA/AB/AC/CA/CU/SH/TO, seal type}; reefer `temperatureSettings` {type, degree, CEL or FAH} | – |
| **consignmentInformation** (CNT) | `controlTotalQuantity` = number of HBLs under the parent B/L (FF, NVOCC and FF agents) | – |
| consignmentDetails.monetaryAmount (MOA) | type, amount, ISO 4217 currency | – |
| consignmentDetails.locationOfIdentification (LOC) | qualifier ∈ {7, 9, 12, 13, 88, 96} (port of loading and port of discharge are required); UN/LOCODE, country or free-text name; terminal or pier (≤ 70) | – |
| consignmentDetails.processingInformation (GEI) | cargo movement type **23 Import** (final delivery in the UAE), **24 Transit** (discharged in the UAE, delivered outside), **28 Transshipment**, **165 FROB**, plus free text (≤ 35) [b:filings/899:2540-2560] | – |
| chargePaymentInstructions (CPI) | charge category; payment arrangement A/B/C/P | – |
| **partiesInformation** (NAD/CTA/COM) | `partyFunction` ∈ **CZ** shipper/consignor, **CN** consignee/endorsee, **NI** notify, **N2** 2nd notify, **CG** carrier's agent, **DDR** forwarding (shipper's) agent, **DP** delivery agent, **COX** payer on behalf of importer (for example the consignee's issuing bank); `partyIdentifier` (≤ 35) and code list (consignee/endorsee only); `consigneeIdentifierAvailable`, `consigneeResidency`; name; address, city and ISO country (mandatory for CZ and CN); contacts {COM/IND, name}, communication {TE/EM/AO, value} [b:filings/899:99-110] | A shipper (CZ) is mandatory |
| forwardingAndExportReferences (FTX) | free-text references | – |
| **goodsItemDetails** (GID/HAN/FTX/MEA/SGP/DGS/PCI/CST) | package quantity and UNECE Rec 21 package type; handling instructions; description `AAA` / `AAI`; measurements `AAB` gross weight (at least one mandatory), `AAA`, `ABJ`, in KGM/LBR/MTQ; **split goods placement** to container(s) with quantity; **dangerous goods** {IMDG class and sub-class, UNDG number, flashpoint and unit, packing group 1–4}; marks and numbers (at least one shipping mark); **HS code at least 6 digits**; goods location (qualifier 27) | – |

UAE emirate codes are also enumerated: AZ Abu Dhabi, DU Dubai, SH Sharjah, UQ Umm Al Quwain, AJ Ajman, FU Al Fujairah, RK Ras Al Khaimah [b:filings/899:196-212].

#### 2.4.8 MPCI pricing [h:712853] (updated 2026-09-29)

Prices are "indicative" and **VAT is not included**.

| Option | How it works | Price |
|---|---|---|
| **1. Pay-per-filing** | "Pay as you go" with **units**, bought upfront by bank transfer or credit card. **No subscription required.** | **USD 2.00 per filing** ("informative") |
| **2. Monthly add-on packages** | Prepaid at the start of a **30-day** period. Filings over the included volume are charged at the regular rate (USD 2.00). **Unused filings do not carry over.** **Credit card only.** Cancel at any time, but no later than 1 day before renewal; the package stays active until the paid 30 days end. | Standard: up to **200** filings, **$159.95**/month. Professional: up to **300**, **$184.95**. Premium: **unlimited**, **$199.95** |

- Billing grace: "MPCI filings submitted through the CargoX **Web Application** will be free of charge from 1 through 14 October 2026. CargoX billing will begin on 15 October 2026" [h:398397][h:398398]. The wording "Web Application" suggests API filings may not be covered (inferred).
- The FAQ [h:621754] (29 Jun 2026) says charges are "payable to certified service providers" and that CargoX "offers two pricing options based on your monthly volume. Please reach out to support@cargox.io for your quote". This predates the public price list; see §6.
- FAQ 852433 "How much does MPCI filing cost?" now only links to 712853 [live:852433].
- Effective price per filing (inferred): Standard ≈ $0.80, Professional ≈ $0.62, Premium ≤ $199.95/month regardless of volume.

### 2.5 Filings fees at a glance

| Item | Amount | Payer | Source |
|---|---|---|---|
| ADC filing (CargoX fee) | Shown on screen at submission; amount not published in the help center | UAE filer | [h:398391] |
| ADC customs charges | Paid to ADC from the trader's **Facility** account inside the filing | UAE filer | [h:398391] |
| MPCI per filing | $2.00 (units) | Filer (FF, NVOCC, line, agent) | [h:712853] |
| MPCI add-ons | $159.95 / $184.95 / $199.95 per 30 days | Filer | [h:712853] |
| MPCI free window | 1–14 Oct 2026 (web app) | – | [h:398397] |

---

## 3. Egypt ACI in depth

### 3.1 Regulatory background and CargoX's role

- **Legal basis:** Egypt's **Customs Law No. 207** introduced ACI "for all cargo inbound to Egypt starting on 1 July 2021". The process runs through the National Single Window for Foreign Trade, **NAFEZA**, built and operated by **MTS** (Misr Technology Services/Systems) under the Ministry of Finance mandate (NAFEZA set up in 2020). "CargoX is authorized as the **blockchain document transfer gateway service provider**" [s:content-hub__cargox-egypt-mts-nafeza-aci].
- **Mandatory status:**
  - ACI e-filing "has been mandatory for all sea freight exports to Egypt since **1 October 2021**, and as of **1 January 2026** … required for most air freight shipments" [h:418312].
  - "All Egyptian importers are required to use the NAFEZA platform … and **all foreign exporters are required to use the CargoX Platform to complete ACI filing over the blockchain**" [h:398415].
- **Sole channel:** the help center treats CargoX as the *only* exporter-side channel. "Only your supplier – the foreign exporter to Egypt – is required to use the CargoX Platform" [h:398426]. The Egypt ACI envelope's recipient "is always NAFEZA" [h:398439]. The help center does not say whether other blockchain gateways are licensed (gap). Usyncro is an *integration on top of* CargoX, not an alternative [h:398408].
- **CargoX's self-description:** "CargoX is a **third-party provider** for the ACI filing. All questions regarding ACI (pricing, etc.) should be addressed to NAFEZA and the Egyptian government" [h:398422]. "CargoX DOES NOT prescribe nor check the content or format of the documents. This is solely in the hands of Egyptian customs/NAFEZA" [h:398433][h:398413].
- **Verification is mandated by Egyptian customs:** "Egyptian customs require us to only allow ACI filing from verified exporters" [h:418312]. From **15 Feb 2022**, "Egyptian Customs Authority will stop issuing identification numbers (ACID) to companies that did not complete their verification process on the CargoX platform" [h:422531].
- **Purpose:** ACI "only affects the Egyptian customs process" and speeds up clearance. Sending a **B/L copy** does **not** release cargo, and the original B/L is not a required document. The "cash against documents" flow with physical originals is unchanged [h:398431]. Filing early gives the importer the benefit of "green line and immediate cargo release" [h:398420].
- **Official references cited:** nafeza.gov.eg, the "Advanced cargo information system carriers guide", the NAFEZA ACI guide PDF, and YouTube explainer videos [h:398414]. The official list of required documents is at `nafeza.gov.eg/en/pages/32` [h:398410]. The invoice template is at `nafeza.gov.eg/en/pages/27` [h:398411].

### 3.2 Parties and responsibilities

| Party | Registers where | Must be verified on CargoX? | Duties | Source |
|---|---|---|---|---|
| **Foreign exporter** (outside Egypt) | **CargoX only**. Not required to register on NAFEZA. | **Yes**: bank verification plus 3rd-party verification (15 𝕌) | Register, verify, share company details with the importer, receive the ACID, compose and send the ACI envelope with correct documents, and **pay all ACI fees**. Liable for "manifesting authentic and correct documents". Must upload documents *itself*, even a COO from a chamber of commerce (scan to PDF). | [h:398425][h:398409][h:398432] |
| **Egyptian importer** | **NAFEZA only**. Not required on CargoX. | n/a | One-time: submit credentials to the MTS administration to create a NAFEZA **Main Account**, activate it, create **Sub-Accounts** per staff member, register an **e-Delegation** for each brokerage house, and get an **E-token** per operator. Per shipment: fill in the **ACI Application Form** (needs the exporter's CargoX information), request the unique ID, and receive the **ACID by SMS**. After the exporter sends: review and **co-sign each document with the e-Token**, add information, and submit the **Import Declaration**. NAFEZA validates it and issues **form number 46**. | [h:398426] |
| **Foreign freight forwarder, sea** (origin station) | CargoX | **Yes** ("like exporters") | Per CargoX's information, sends no documents. It supplies the B/L to the exporter, and the exporter sends a B/L **copy** in its filing. New regulation effective **1 Nov 2021** (NAFEZA added responsibility for forwarders on 23 Sep 2021). | [h:398427][h:422524] |
| **Freight forwarder, air** | Not required | **No**, unless it acts as a delegated representative | May file on the exporter's behalf only when the exporter formally delegates | [h:398427][h:511136][h:511138] |
| **Egyptian forwarders / agents in Egypt** | NAFEZA only (a free CargoX account is optional) | – | – | [h:398427] |
| **Representative** (delegation) | CargoX; must be **verified** and in the principal's contacts | Yes | Files ACI "on behalf of" the principal. The filing still goes out under the principal's name. | [h:398406] |
| **Natural persons / personal shipments** | – | Cannot be verified | Must go through freight forwarders. NAFEZA has specific guidance. | [h:398438] |
| **Third parties paying** | – | – | **Not allowed**: no buying credits for another company, paying another company's invoice, or transferring credits. Payments must come from the exporter's **own bank account** (AML). Third-party payments are returned at the payer's expense. | [h:398430] |
| **Sanctioned or no-banking exporters** (Syria, Sudan; list not exclusive) | CargoX | Manual "special verified status" granted through an ECA decision | Solution presented by ECA on **13 Oct 2021**: register on CargoX → contact the importer with the CargoX ID and documents → the importer presents them to ECA (NAFEZA email ACI.CAMPAIGN@MTS-EGY.COM) → ECA approves and CargoX receives the list → fund the account from any source (credit card recommended) → a **15 𝕌** verification fee is deducted | [h:398436] |

The exporter must file directly. "Egyptian customs require that the exporter is the one to directly submit ACI documents", with **delegations** as the sanctioned exception [h:398429].

### 3.3 Exporter prerequisites and onboarding

Prerequisites listed in [h:398404]:
- a CargoX account;
- completed **company verification**;
- enough units for the ACI filing fee plus the document transfer fees;
- **ACI envelope permissions** (user permission).

Quick onboarding guide for ACI Air, which also applies to sea [h:494832] (9 Jun 2026):
1. **Register the company** at cargox.digital, and **create a blockchain key** (digital signature). The key is optional at this stage; it is needed only when signing.
2. **Buy units:** ⚙ → **Buy units** → choose the amount → pro-forma. The **first purchase must be by bank wire** because "bank verification is a part of the company verification process". The payee details are compared with the registered company details and must match. SEPA EUR takes up to 3 business days; SWIFT USD takes 5–7 business days.
3. **3rd-party verification:** ⚙ → **Company verification** → **Verify now**. Troubleshooting is in [h:398476].
4. **Receive the ACID** (§3.4).
5. **Submit the ACI filing** (§3.5).
6. A one-page PDF "Egypt-ACI-Air.pdf" reference guide is attached (Intercom attachment URL in the article).

Verification details from the FAQs:
- Verification costs **15 𝕌** [h:398425].
- Changing the **company name, address, national registration number or VAT number** resets verification. Re-verification is free but needs an official government document, in English or with a court-appointed translation [h:398477].
- On a first 3rd-party failure, fix the details and click **Verify now** again. On a second failure, send an official registry document (certificate of incorporation, business registration, licence or registry printout) as a PDF to support@cargox.io with the subject "Company verification for your-company-name" [h:398476].

### 3.4 ACID number

- **Definition:** "The ACID (advance cargo information declaration) number is generated by … NAFEZA, once the Egyptian importer registers the import shipment. It is a unique **19-digit** number." CargoX accepts an ACI filing only with a valid ACID, which lets customs match the documents to the shipment [h:398421].
- **Process** [h:398403] (5 Jan 2026):
  1. The exporter shares its company details from ⚙ → **Company details** → **Copy company details**. "The ACID number is issued with your national registration number or VAT number (which is optional)." The company must be verified (check at `cargox.digital/account/company/get-verified`). The **CargoX ID** is also on the Company details page [h:398479].
  2. The importer registers the shipment in NAFEZA. When the ACI request is "approved for shipping", the exporter gets an email plus an in-app notification, and an **envelope with an attachment containing the ACID and other details** arrives in the CargoX **Inbox**. This "ACI notification" was built "in collaboration with NAFEZA" and launched **17 Jan 2022** [h:422530].
  3. Compose and send the ACI envelope.
- **Deadline:** there is "no hard deadline or penalty for late filing", but "the ACID number must always be generated **before shipment departure**". File as soon as final documents exist. Sending a few hours before arrival forfeits the green-line benefit [h:398420].
- **"Contact person ID"** requested by importers is a NAFEZA field (the passport or ID card number of the person, sometimes a phone number). It is not CargoX data [h:398440].
- There is no need to "connect" with the Egyptian importer on CargoX [h:398439].

### 3.5 Composing and sending an Egypt ACI envelope [h:398404] (6 Feb 2026)

1. **Open the ACI notification** in the Inbox. Alternatively: green **Compose** → **Choose** next to *Egypt ACI envelope*, then enter the ACID manually.
2. Click the green **Compose ACI filing** button (**Download** shows all ACI details).
3. A blank ACI envelope opens with the **recipient preselected (NAFEZA, the only possible recipient)** and the **ACID prefilled**.
4. **Upload documents:** **Upload new** or **Choose from inbox**.
5. **Properties** for each document. With the Standard subscription, AI classification can skip this step.
6. Set the **Document type** (a dropdown with type-ahead filter) and any **additional mandatory fields**, which some types (B/Ls, certificates) have, marked "This field is required!". A **checklist** ticks off as required types are added (visual only). **Save**.
7. **Seal:**
   - An optional text **message visible only to NAFEZA** can be added.
   - The **price to transfer** shows in the bottom-right corner.
   - The orange **Seal** button is active only when all mandatory fields are filled.
   - A sealed envelope can be reverted with **Unseal** (grey), or discarded with **Delete draft**.
   - Several envelopes can be sealed at once, then transferred (bulk actions [h:422583]).
8. Click the green **Transfer** button. "Promotional units cannot be used for Egypt ACI filings" (outdated; see §6).
9. **Digitally sign** with the blockchain key. A green checkmark appears in the bottom-right toast, and the envelope moves to the **Sent** folder.

**Via delegation (representative)** [h:398407]: **Compose** → **Choose** *Egypt ACI envelope* → enter the **ACID** (the principal sends it to the representative) → **Send envelope on behalf of** → pick the principal → **Choose** → continue from step 4.

**Via Usyncro (Spanish companies only)** [h:398408] (22 Sep 2025):
- In Usyncro (`smec.myecustoms.com`) settings, connect to CargoX. This redirects to the CargoX login, then a pop-up asks to **Grant access** (OAuth-style consent, inferred).
- The blockchain key must still be set up in CargoX.
- ACI envelopes are then created in Usyncro's "Egypt ACI Filing" section.
- The same prerequisites apply (verified, units, permissions).
- Usyncro support: support@usyncro.com, soporte@usyncro.com, +34 653 63 48 48.

### 3.6 Required documents and formats [h:398410] (23 Feb 2026), [h:398418], [h:511135]

**Rules**
- **One document per file.** "It is prohibited to combine several documents into one file". Five invoices mean five uploads, a NAFEZA requirement.
- Limits: **5 MB per document**, **100 MB per envelope**.
- Only the listed types may be sent.

**Typical mandatory set**

| # | Document | Code | Format |
|---|---|---|---|
| 1 | Bill of Lading Copy (sea) / Air WayBill Copy (air) | BLC / AWBC | XLS/XLSX (no structure defined) or PDF. **Copy only, not the original.** |
| 2 | Packing list | PL | PDF |
| 3 | Commercial invoice | INV | PDF. Must include the **tax/VAT ID of both importer and exporter** and **match the data the importer entered in NAFEZA**. |
| 4 | Commercial invoice, structured | INV | **NAFEZA-specified Excel (XLS/XLSX) or XML** |
| 5 | Certificate of origin | COO | PDF |

**Full list of permitted document types (the "ID" column)**

| ID | Name |
|---|---|
| AWB [sic; AWBC elsewhere] | Air WayBill Copy |
| BLC | Bill of Lading Copy |
| MATS | Bill of materials |
| COA | Certificate of analysis |
| COF | Certificate of fumigation |
| CINS | Certificate of insurance |
| COI | Certificate of inspection |
| COO | Certificate of origin |
| DN | Delivery note |
| EUR1 | EUR.1 movement certificate |
| HAL | Halal certificate |
| COH | Health certificate |
| IMEI | International Mobile Equipment Identity (**XLSX only**) |
| INV | Invoice |
| MSDS | Material Safety Data Sheet |
| PL | Packing list |
| PSC | Phytosanitary certificate |
| PROI | Pro-forma invoice |
| COV | Veterinary certificate |

Format rule from the FAQ: "MTS/NAFEZA accepts only PDF formats for all documents. The exceptions are BLC, AWBC, INV and IMEI, which can also be in XLSX format" [h:398418].

### 3.7 Structured invoice: creation and NAFEZA validation

**Creation** [h:398411] (13 Jan 2026), with two options:
1. The NAFEZA **template** (download at nafeza.gov.eg/en/pages/27, plus an official YouTube explainer).
2. An external **Invoice RPA Converter Service** that converts a PDF invoice into the NAFEZA Excel format, at `portal.bizdocconvert.com`. Users sign in with their CargoX account (OAuth; the provider sees the CargoX company name and CargoX ID, not the password [h:422526]). It is not a CargoX service; support is at support-invoice@bizdocconvert.com. The news item of 25 Sep 2021 calls it "NAFEZA's official partner website".

**Real-time validation by NAFEZA inside CargoX** [h:398413] (22 Jun 2026); feature launched **23 Nov 2021** [h:422529]:
1. Upload the Excel file, set type **INV**, tick the offered checkbox, and click **Save**. Validation starts. The file may be at most **5 MB**.
2. The status shows "DOCUMENT VALIDATION IN PROGRESS (BY NAFEZA)". The result arrives after "a couple of seconds":
   - **"THE DOCUMENT WAS SUCCESSFULLY VALIDATED BY NAFEZA"**, possibly with a **warning** icon. Hovering shows the details. The user may continue "at your own discretion".
   - **"NAFEZA FAILED TO VALIDATE THE DOCUMENT (# ERRORS)"**. Hovering over "# ERRORS" lists them. To fix: **Remove** the file, correct the source, and re-upload.
3. The article recommends that the Excel invoice pass validation before sending [h:398404].
4. Since **26 Oct 2023** NAFEZA has applied stricter **line-item consistency** validation, and rejects the invoice on any failure [h:422535].
5. For content questions, contact NAFEZA at **e-invoice.ACI@MTS-EGY.com** [h:398413][h:398433].
6. The Excel or XML invoice is **not displayed to the importer** in NAFEZA; it only feeds data. If the importer cannot see other documents, the importer should email NAFEZA (ACI.CAMPAIGN@MTS-EGY.COM) with the ACID, the exporter's CargoX ID, and a screenshot of the exporter's **Sent** folder [h:398434].

### 3.8 Document pre-check: optional, third party, AI consistency review [h:494320] (10 Aug 2026); launched 18 Mar 2026 [h:612048]

- **Partner:** "CargoX has entered into a strategic partnership with a **third-party service provider**". The provider is not named (gap).
- **Scope:** at least one of **BLC, PL, INV, COO in PDF** must be uploaded. Only these four are checked.
  - Checks: key fields and references present (such as the **ACID**), consistency across documents, alignment of shipment details, and standard information for the shipment type.
  - It does **not** assess commercial accuracy.
- **Flow:**
  1. Compose the ACI envelope and follow steps 1–7.
  2. After **Seal**, click **Review documents**.
  3. Accept the **disclaimer** → **Continue**.
  4. **Continue and pay**: **15 units per envelope**.
  5. Processing takes about **3–5 minutes**. The window may be closed meanwhile.
  6. Results appear, and an email confirms completion.
  7. **Return to ACI envelope** → **Transfer** → sign.
- **Re-review:** one additional pre-check per envelope is **free** after changes.
- **Languages:** results in **English**, switchable to **Arabic or Chinese** through the platform language setting.
- **Disclaimer:** "for informational purposes only and does not guarantee customs clearance."
- Contact: support@cargox.io.

### 3.9 Automatic document classification (AI) [h:398330] (24 Apr 2026)

- It identifies and assigns document types in the Egypt ACI envelope within seconds. The label "Document has been automatically classified" appears next to each classified document.
- Required PDF types covered: **BLC, PL, INV, COO, AWBC**. Other recognised types: **EUR1, COA, CINS, MSDS, PSC, COH**. It also works in **Standard envelopes**.
- **45 days free** for all newly registered companies, then **Standard subscription only**. Wrong types can be corrected manually through **Properties**.
- Tied to the subscription launch on **1 Oct 2025** ("advanced AI features that enable faster ACI filing submissions") [h:520646].

### 3.10 Amendments and re-filing (no recall) [h:398402] (1 Jun 2026), [h:511137], [h:398424]

- "Once an ACI envelope has been submitted, it **cannot be recalled or cancelled**."
- To add missing documents or replace invalid ones, **re-file under the same ACID**. There are four ways to start:
  1. **Sent** folder → search by ACID → orange circular **Refile** icon.
  2. The **Refile** button inside the sent envelope.
  3. Open the ACI notification → **Compose ACI filing**.
  4. Create a new ACI envelope and enter the same ACID.
- The new envelope **displays all document types previously submitted** under that ACID. Then upload, set properties, **Seal**, **Transfer** and sign.
- **Fees on re-filing:**
  - the ACI filing fee is **not charged again** for the same ACID;
  - the document fee is still 3 𝕌 per document, but **never more than 15 𝕌 per ACID** in total;
  - worked example: "if you have already transferred five documents with the first envelope, any subsequent transfers under the same ACID number will be free of charge."

### 3.11 Delegations (principal and representative) [h:398406] (6 Mar 2026)

- **Principal** = the actual exporter. **Representative** = the company that sends the ACI envelope on the principal's behalf, still "under the principal's company name".
- **Cardinality:** one principal may have many representatives, and one representative may serve many principals. **No two-level representation** (no sub-delegation).
- **Prerequisites:**
  - the companies are **connected** (one sends a contact invitation, the other accepts);
  - the representative must be a **verified** company in the principal's contact list.
- **Flow:**
  1. The principal opens ⚙ → **Delegations** → **Invite representative**, picks a contact, and chooses the **payer** for ACI transfers: **Us** (principal) or **Representative**. Then **Invite representative**.
  2. While pending, the principal can **Change payee** or **Resend request**.
  3. The representative opens ⚙ → **Delegations** → **Accept** (the principal is notified) or **Reject** (the principal is notified).
  4. Afterwards the representative can **Terminate**, and the principal can **Revoke delegations** or **Change payee**.
- The representative's admin can grant **specific users** permission to create or submit ACI filings on behalf of the principal.
- Benefits listed: streamlined operations, time savings, use of expertise, flexibility, clear accountability.

### 3.12 ACI Air specifics

| Topic | Rule | Source |
|---|---|---|
| Timeline | Public pilot from **15 May 2022** (introducing the AWBC document type). Trial until **31 Dec 2025**. Mandatory from **1 Jan 2026** (announced by NAFEZA, CargoX news of 3 Sep 2025). | [h:422532][h:415392][h:520616] |
| Exceptions (no ACI needed) | single-parcel **express shipments up to 50 kg**; repatriation of deceased persons; return of smuggled antiquities; personal items over airline weight limits shipped separately by passengers; **direct transit** shipments | [h:511134] |
| Transport document | **AWBC** instead of BLC. The **ACID is mandatory on the AWB**, in the **Other Customs Information (OCI)** segment of the e-AWB (IATA standard). CargoX does **not** check the ACID inside the AWB. The exporter or its delegate is responsible. | [h:511136][h:511141][h:511143] |
| Other documents and fees | Same as sea: AWBC, PL, COO, INV as PDF plus structured INV. Same fees. | [h:511136][h:511135] |
| Forwarders | No registration or verification is needed, unless they act as delegated representatives | [h:511138][h:398427] |
| Timing | File "once all required documents are prepared" | [h:511141] |
| Cost | "160 units per ACID. Each document costs 3 units, up to a maximum of 15 units per envelope. … never exceeds 175 units." | [h:511133] |

### 3.13 Egypt ACI fees (all in units; 1 𝕌 = $1)

| Fee | Amount | Rule | Source |
|---|---|---|---|
| **ACI filing fee** | **160 𝕌** (sea and air) | Once per **ACID**. Amendments and resends under the same ACID are free of this fee. Paid by the **exporter**. | [h:398409] (1 Jul 2026) |
| **Document transfer fee** | **3 𝕌 per document**, capped at **15 𝕌 per ACID** | The cap applies across all envelopes for one ACID | [h:398409][h:398402] |
| **Maximum per ACID** | **175 𝕌** ("in most cases the full cost for each ACI SEA and ACI AIR filing is 175 units") | – | [h:398461][h:511133] |
| **Company verification** | **15 𝕌**, once | Deducted from the first bank-wire units, and also for manual (sanctions) verification | [h:398425][h:398436][h:398461] |
| **Document pre-check** | **15 𝕌 per envelope**, with 1 free re-check | Optional | [h:494320] |
| **Auto classification** | Standard subscription (45 days free) | Optional | [h:398330] |
| **Forwarding received documents** | Free | The original sender already paid the blockchain fee | [h:398409] |
| Promotional units | Not usable for ACI | Promotions ended 2022 | [h:398404][h:422537] |
| **Historical price** | **150 𝕌** per ACID from **14 Oct 2021**, plus $3 per document capped at $15, so at most **$165** | Superseded by 160/175 (the date of the rise is undocumented) | [h:422528] |

Worked example (inferred): a new exporter's first ACI costs about 15 (verification) + 160 + 15 (5 or more documents) = **190 𝕌**, plus an optional 15 𝕌 pre-check, plus bank charges (+$6 SWIFT service fee, intermediary fees). With a minimum wire of 15 𝕌, the buyer should over-purchase to cover bank deductions [h:398461][h:398463].

The **Buy units** slider shows, in real time, "an estimate of how many Egypt ACI filings or Smart BL transfers you can complete with the chosen amount" [h:398461].

### 3.14 Common errors and troubleshooting (ACI)

| Problem | Answer | Source |
|---|---|---|
| NAFEZA rejects the Excel invoice | Use the official template or the RPA converter. Double-check the data. Upload INV as both PDF and Excel/XML. Ask NAFEZA (e-invoice.ACI@MTS-EGY.com) or have the importer ask. Re-file. | [h:398433] |
| The importer does not see all documents | The Excel/XML invoice is never shown. For other documents, the importer contacts NAFEZA with the ACID, CargoX ID and Sent-folder screenshot. | [h:398434] |
| Need to edit or delete a sent envelope | Not possible. Re-file under the same ACID. | [h:511137][h:398424] |
| Verification fails (VAT, 3rd party) | See §4.5 | [h:398475][h:398476] |
| Exporter cannot pay internationally (war or sanctions) | Special ECA path (§3.2) | [h:398436] |
| Bank refuses USD payments abroad | CargoX signs a "light contract" (= the standard T&C) to justify the payment to the bank (email subject "Light contract") | [h:398472] |
| Personal shipments | Must go through a forwarder. Natural persons cannot be verified. | [h:398438] |
| The importer asks for a "Contact person ID" | A NAFEZA field (passport or ID number) | [h:398440] |
| A 3rd party wants to pay | Prohibited (AML). Returned at the payer's cost. | [h:398430] |
| Seal button disabled | Mandatory properties are missing | [h:398404] |
| Validation file too big | Maximum 5 MB | [h:398413] |

### 3.15 Support contacts (ACI)

| Topic | Contact |
|---|---|
| NAFEZA process and requirements | **ACI.CAMPAIGN@MTS-EGY.COM** [h:418312][h:398492] |
| Invoice validation | **e-invoice.ACI@MTS-EGY.com** [h:398413] |
| RPA converter | support-invoice@bizdocconvert.com [h:398411] |
| CargoX support | support@cargox.io or chat [h:398408] |
| Usyncro | see §3.5 |

---

## 4. FAQ digest: all 93 articles

Format: **ID (date)**, question, then the concrete answer.

### 4.1 FAQ – Egypt ACI (24)

| ID (date) | Question | Answer (concrete) |
|---|---|---|
| 398414 (21 Nov 2025) | What is ACI? | Links to "About Egypt ACI" plus official NAFEZA resources (website, carriers guide, ACI guide PDF, 2 YouTube videos). Start by setting up a company profile. |
| 398415 (30 Mar 2026) | Is ACI mandatory? | Sea since 1 Oct 2021. Air "all air freight" from 1 Jan 2026. Importers must use NAFEZA; **all foreign exporters must use CargoX**. Verified companies only. |
| 398416 (19 Sep 2025) | How do I submit an ACI filing? | Read the "foreign exporter" guide and the "compose and send" guide. |
| 398417 (19 Sep 2025) | Which documents are required? | See 398410. The official list is at nafeza.gov.eg/en/pages/32. |
| 398418 (20 Feb 2026) | Specific formats? | PDF only, except BLC, AWBC, INV, IMEI, which may be XLSX. |
| 398420 (10 Feb 2026) | Filing deadline? | No hard deadline or penalty. The ACID must exist before departure. For air, the ACID goes in the AWB OCI segment. Filing late loses the green-line benefit. |
| 398421 (22 Sep 2025) | What is the ACID? | A unique 19-digit number generated by NAFEZA on importer registration. It is required to file. |
| 398422 (19 Sep 2025) | How much does ACI cost? | See 398409. CargoX is a "third-party provider"; questions go to NAFEZA and the Egyptian government. |
| 398423 (5 Jan 2026) | Air vs sea? | Links to 511136 (differences: AWBC and OCI; forwarder verification). |
| 398424 (20 Feb 2026) | Re-filing documents | See 398402. It cannot be recalled or cancelled. |
| 398425 (23 Mar 2026) | Foreign exporter – what to do? | 1) Register on CargoX only (not NAFEZA). 2) Verify (**15 𝕌**). 3) Get the ACID through the importer. 4) Send the ACI envelope. Link to "How many units". |
| 398426 (19 Sep 2025) | Egyptian importer – what to do? | NAFEZA Main Account, Sub-Accounts, e-Delegation for brokers, e-Tokens. Per shipment: ACI Application Form → ACID by SMS → co-sign documents with the e-Token → Import Declaration → form 46. |
| 398427 (22 Jan 2026) | Freight forwarder? | Sea: foreign forwarders register and verify but send nothing (they give the B/L to the exporter); rule effective 1 Nov 2021; Egyptian agents use NAFEZA only. Air: no registration unless using delegations. |
| 398429 (19 Sep 2025) | Can a forwarder submit instead of the exporter? | Customs require the exporter to submit. Delegations are the workaround. |
| 398430 (19 Sep 2025) | Can a third party buy credits? | No (no buying, paying or transferring). AML; payments returned at the payer's expense. |
| 398431 (19 Sep 2025) | Does sending the B/L release cargo? | No. ACI affects customs only; the original B/L is not required; CAD is unchanged. |
| 398432 (4 Nov 2025) | Can the exporter upload a COO instead of the issuer? | Yes, it *must*. Scan the paper COO to PDF. The exporter is liable for authenticity. |
| 398433 (6 Oct 2025) | Why does NAFEZA reject my Excel invoice? | Template or converter; check the data; NAFEZA email; re-file. |
| 398434 (6 Oct 2025) | Importer cannot see documents | The Excel/XML invoice is never shown; otherwise the importer contacts NAFEZA with the ACID, CargoX ID and a screenshot. |
| 398435 (2 Sep 2025) | Convert a PDF invoice to Excel? | See the RPA service (398411). |
| 398436 (19 Sep 2025) | Exporter without international banking (war or sanctions)? | ECA solution of 13 Oct 2021 (Syria, Sudan, non-exclusive). Manual verified status. Fund by any source. 15 𝕌 fee. |
| 398438 (19 Sep 2025) | ACID for personal shipments? | Through forwarders. Natural persons cannot be verified. |
| 398439 (2 Sep 2025) | Must I connect to my importer? | No. The recipient is always NAFEZA. |
| 398440 (19 Sep 2025) | Where is the Contact person ID? | Not CargoX data. A NAFEZA field (passport, ID or phone). |

### 4.2 FAQ – UAE MPCI (16)

| ID (date) | Question | Answer |
|---|---|---|
| 621738 (26 Mar 2026) | Who is NAIC? | National Advance Information Center, part of ICP. Secures inbound cargo by land, air and sea. |
| 621739 (26 Mar 2026) | What is MPCI? | Maritime PreLoad Cargo Information: data transmitted by certified providers (such as CargoX) to NAIC for approval of **containerised** cargo into or through the UAE. |
| 621742 (26 Mar 2026) | Which companies are affected? | FFs and NVOCCs (HBLs consigned to UAE FFs or NVOCCs); all shipping lines with UAE calls. |
| 621743 (26 Mar 2026) | Who files and who is liable? | Lines or their delegated agents; FFs and NVOCCs for the B/L of the overseas counterpart. Liable for timeliness, completeness and quality. |
| 621744 (26 Jun 2026) | When to start? | Optional from June 2025 (grace); **mandatory 1 Oct 2026**; filing is already enabled on CargoX. |
| 852433 (30 Sep 2026, live) | How much does MPCI cost? | Links to 712853 ($2 per filing; add-ons $159.95 / $184.95 / $199.95). |
| 621745 (26 Mar 2026) | How to register on NAIC and get an MPCI Party ID? | Portal → Operator Type(s) → Start Registration → pre-questions → form → NAIC review → Party ID by email; the registration email becomes admin. |
| 621746 (26 Mar 2026) | Which shipments? | Import, Transit, Transshipment, FROB. FF/NVOCC file Import and Transit; lines file Import, Transshipment and FROB. Exclusions: empties, break bulk, bulk, RoRo, exports. |
| 621748 (26 Mar 2026) | Cut-off for "Okay to Load"? | 24 h (direct or actual-party B/L) or 6 h (consolidated) before loading at the last pre-UAE port. |
| 621749 (26 Mar 2026) | Should a forwarder file? | Yes: 1 MBL + 1 HBL FCL; 1 MBL + n HBL FCL groupage; LCL in a full container. Each HBL is a separate filing. |
| 621750 (26 Mar 2026) | What if I do not file after the grace period? | Violation, possible fines; lines may refuse to load. |
| 621751 (26 Mar 2026) | I already send EDI to Dubai Trade and file the Customs Bill | MPCI is independent: a pre-load security filing, while EDI and customs are post-arrival. |
| 621753 (26 Mar 2026) | Can a line load without NAIC approval? | CargoX only confirms what NAIC communicates; ask the line. |
| 621754 (29 Jun 2026) | Are there charges, and to whom? | Yes, payable to certified providers. "Two pricing options based on monthly volume"; ask support for a quote. |
| 621755 (26 Mar 2026) | Incorrect data – can it be edited? | Submit amendments (corrections, route changes, splits, switch bills, RFI responses). Post-load changes may trigger reassessment or DNL. |
| 852263 (30 Sep 2026, live) | Why is my MPCI delegator identifier invalid? | CargoX validates the Party ID and delegation with NAIC. Check the ID, the liable FF, the active NAIC delegation and the authorised party. Contact mpci.inquiries@icp.gov.ae. |

### 4.3 FAQ – Digital FIATA BL (eFBL) (16)

Almost every answer attributes limits to **FIATA's service rules** (FIATA contact: digital@fiata.org).

| ID (date) | Question | Answer |
|---|---|---|
| 398441 (2 Sep 2025) | Where to add the B/L number or other IDs? | At the start of the form, **up to 5 identifiers**: predefined types (country-based or internal ID) or a custom ID type. |
| 398442 (2 Sep 2025) | Consignee contact details? | Not supported by FIATA. |
| 398443 (19 Sep 2025) | Multiple notify parties? | FIATA supports only **one** notify party. Workaround: put the others in *Cargo description*. |
| 398444 (2 Sep 2025) | Sea Waybill? | Enter **0** under *Number of Original BLs* (approved by FIATA). |
| 398446 (19 Sep 2025) | Consignee "TO ORDER" without a country? | The field is already "Consigned to order of". Write "TO ORDER" in the Company field and choose country **"N/A"** (country is mandatory under FIATA rules). |
| 398447 (2 Sep 2025) | Why is Associated transport equipment only on page 2 under Marks and Numbers? | A FIATA limitation. |
| 398448 (2 Sep 2025) | No HS code label on the PDF? | Append "**HS**" to the number. A FIATA limitation. |
| 398449 (2 Sep 2025) | Copy or duplicate a document? | Yes (see 398374). |
| 398450 (19 Sep 2025) | APIs for drafting and issuing eFBLs? | Public API at developer.cargox.digital. Standard-envelope example in the Postman docs (`3_adding_file_and_sending.html#standard-envelope`). |
| 398452 (19 Sep 2025) | Separate ocean-freight and origin costs? | A *Freight costs* field only. Origin costs are not supported by FIATA. Use *Declared value* or *Cargo description*. |
| 398453 (19 Sep 2025) | T&C only on the last page, with no page number or ID? | Electronic, so T&C apply to the whole document. Paper had 3 originals × 2 pages. CargoX has asked FIATA to add page number and document ID. |
| 398454 (22 Sep 2025) | Change the logo on the eFBL? | The logo comes from the **FIATA database**; contact FIATA. |
| 398455 (22 Sep 2025) | Download the eFBL? | **Download with watermark** or **Download without watermark**. |
| 398456 (2 Sep 2025) | Add an identification number for retrieval? | The eFBL sits in a new envelope under **Draft**. Add an identifier in the envelope **Message**. |
| 398457 (10 Aug 2026) | Store an eFBL on CargoX? | Yes. Drafts are stored **for an unlimited time**. Sent envelopes can be **archived** (Archive section). |
| 398458 (22 Sep 2025) | Advantages vs courier? | Sending an eFBL costs **15 𝕌 ($15)** vs a courier's $50+. Minutes vs days or weeks. Can **amend** issued eFBLs. Invite stakeholders. **Joining is free**; pay per document (price list PDF at cargox.io/static/files/CargoX-Price-List.pdf). Free onboarding support from BD/Sales (sales-team@cargox.io). |

### 4.4 FAQ – Pricing and billing (13)

| ID (date) | Question | Answer |
|---|---|---|
| 398460 (19 Sep 2025) | How to buy units and get bank verification? | Bank wire against the pro-forma → units auto-credited plus an official invoice → **bank verified**. SEPA ≤ 3 business days; SWIFT 5–7. |
| 398461 (30 Jun 2026) | How many units should I buy? | ⚙ → Buy units: slider or typed amount; a live estimate of the number of ACI filings or "Smart BL transfers"; price in EUR (SEPA zone) or USD. **175 𝕌 per ACI** (sea or air) plus **15 𝕌 verification**. Use **SHA**; **+$6** fee on all SWIFT transfers to the new bank account (non-SEPA); intermediary fees apply; units = amount actually received; buy extra. |
| 398462 (2 Sep 2025) | CargoX bank details? | Each company is **assigned a bank account by location** (cheapest routing). Shown on the pro-forma. All accounts are listed on cargox.io/company (bank, SWIFT/BIC, IBAN) and in "Documents and certificates". |
| 398463 (19 Sep 2025) | Why fewer units than paid? | Units are credited on the USD actually received. Intermediary SWIFT fees, plus the **$6** SWIFT service fee. |
| 398464 (10 Aug 2026) | Where is my payment? | Auto-credit plus invoice on receipt; the first wire also gives bank verification (step 1 of company verification). **Do not send proof of payment.** After **8 days**, send the full SWIFT statement in English (USD) to support. |
| 398465 (19 Sep 2025) | Credit card or PayPal? | The first purchase must be by bank wire (verification mandated by Egyptian customs). Cards are allowed afterwards with a **4% fee** and a **25 𝕌 minimum**. **PayPal is not supported and not being considered.** |
| 398466 (2 Sep 2025) | Pro-forma in other currencies? | Automatic billing, no currency change. **EU companies may choose EUR or USD (+3% on EUR)**. Non-EU companies pay in USD only. |
| 398468 (10 Aug 2026) | Forgot the reference number? | Matched by payee name if it equals the registered company name. After **8 days**, send the SWIFT (USD) or SEPA (EUR) statement. |
| 398469 (7 Nov 2025) | Refund of units? | **Non-refundable** (GT&C). Units **expire only after 3 years of account inactivity**, with an email warning first. One login resets the clock. |
| 398470 (10 Aug 2026) | Invoice instead of pro-forma? | Pro-forma only (automated). Manual invoices are a **professional service** charged per the price list; request with the number of units and the CargoX-ID. |
| 398471 (19 Sep 2025) | Why VAT for an EU company? | E-services VAT is charged at the buyer's country rate. Verify the VAT number *before* purchase to get **reverse charge (Art. 44, Directive 2006/112/EC)**. Unpaid pro-formas are auto-deleted after **60 days**. Paid invoices cannot be amended. |
| 398472 (10 Aug 2026) | Bank will not pay USD abroad | A **"light contract"** (the existing T&C, no special terms): request it with the subject "Light contract"; print, sign, scan and return; CargoX countersigns. |
| 398474 (19 Sep 2025) | SHA vs OUR? | With SHA, the payer pays only a **$6** recipient-bank fee (CargoX has a special agreement with its bank) and funds arrive faster. With OUR, the payer bears the full recipient fee and banks may hold funds for days. |

### 4.5 FAQ – Company verification (4)

| ID (date) | Question | Answer |
|---|---|---|
| 398475 (10 Aug 2026) | VAT verification fails | 1) Retry (VIES is often down): ⚙ → **TAX settings** → **Verify now**. 2) Check VIES and match the VAT number exactly. 3) VIES shows no company details (for example **Germany, Spain**): send a **VAT certificate** (English or translated) as a PDF with the subject "VAT verification for …". 4) Not in VIES: ask the local tax authority. **VAT verification is optional**; it only affects invoice VAT, not ACI. Unverified EU companies can reclaim input VAT. |
| 398476 (10 Aug 2026) | 3rd-party verification fails | The provider's registry does not match. First fail: **Edit company details** → **Verify now**. Second fail: send an official government document (name, address, registration number, tax number), in English or with a court-appointed or notary translation, as a PDF with the subject "Company verification for …". |
| 398477 (10 Aug 2026) | Why did I lose verification? | Changing the **name, address, national registration number or VAT number** resets it. Re-verification: no new 15 𝕌 fee, but an official document is required. |
| 398478 (19 Sep 2025) | Multiple EU VAT numbers? | Several VAT numbers from other EU member states can be added to the profile (see 398298). |

### 4.6 FAQ – Company and user management (11)

| ID (date) | Question | Answer |
|---|---|---|
| 398479 (13 Nov 2025) | Where is my CargoX ID? | Auto-assigned; at ⚙ → **Company details**. Verify before sharing it with the Egyptian importer. |
| 398481 (19 Sep 2025) | Register a company several times? | **No**. One account per company, except **branch offices** (fill in the "Branch office" field). Use users and permissions instead. Duplicates: contact support (merge). |
| 398482 (19 Nov 2025) | How to structure several users? | Users see **all company documents**. **Basic: up to 10 users. Standard: unlimited**; each added user on Standard creates a **license** with a **prorated fee**. Permissions (Standard): **Administrator access** or **Limited access** (view received only; prepare and upload without sending; transfer). |
| 398483 (19 Sep 2025) | Share one user account or key? | **No.** One account and key per person, for traceability. Never share the key file or password, "not even with CargoX". |
| 398484 (10 Aug 2026) | Reject a company merge | Review details → **Reject** → give a reason (**visible to the other companies in the group**) → **Reject**. No merge happens. |
| 398485 (10 Aug 2026) | Delete a company account? | Not needed. Pay-per-use SaaS: "no hidden fees, no contracts, no licences" (but see Standard licences). Sign-up is free; only the uploader pays; receiving and forwarding are free, except the **pay to collect** option. Units expire after **3 years of inactivity** (multiple warnings). Duplicates are handled by **merge**. |
| 398487 (4 Dec 2025) | DUNS, EORI, LEI? | Optional but recommended. **DUNS**: 9-digit Dun & Bradstreet identifier. **EORI**: EU customs identifier. **LEI**: global legal entity identifier. |
| 424448 (1 Oct 2025) | Need a subscription? | **No.** All essential functions, **including Egypt ACI**, work on the **Basic (free)** plan. |
| 517507 (10 Aug 2026) | Upgrade without a credit card? | The default is a card. For **yearly subscriptions only**: 1) deduct units, or 2) bank wire against a manually issued pro-forma. Contact support with the option and number of **seats**. **Users cannot be added during a yearly term unless extra slots are reserved**, so reserve at least one. |
| 424450 (1 Oct 2025) | Stop everyone getting all emails? | Use **Rules and Filters** (bottom-left). |
| 527954 (22 Jan 2026) | Change email address? | ⚙ → Personal details → **Edit your details** → new email → **Verify your E-mail to save changes** → codes sent to **both old and new** addresses → **Save**. |

### 4.7 FAQ – Blockchain keys (2)

| ID (date) | Question | Answer |
|---|---|---|
| 398488 (19 Sep 2025) | Lost key or forgotten password? | CargoX **cannot access or restore private keys**; back them up. The default file name is `CargoX – Blockchain key – <First Last> – 0x<address>.json` (usually in Downloads or Desktop). The public address is under ⚙ → Blockchain keys. The alternative **key text is 521 characters**. The password is at least **8 characters** (letters, numbers and symbols suggested; should differ from the login password). |
| 398489 (10 Aug 2026) | Create a replacement key | Add a new key (back it up this time) → a **coworker with an active key and permissions approves** it. If you were the only key holder, email support **from the registered email** with the new key's public address (0x…), the company name and the CargoX ID; CargoX approves and emails a notification. |

### 4.8 FAQ – Problems with the platform (2)

| ID (date) | Question | Answer |
|---|---|---|
| 398490 (10 Aug 2026) | Error on the platform | Supported browsers: **Chrome, Firefox, Edge, Safari** (keep them updated); clear cookies. For "Unknown error": reopen the browser → **F12** → Console tab at about half width → reproduce → screenshot the console output → send it to support **as PDF**. |
| 398491 (10 Aug 2026) | No verification code | The sender is noreply@cargox.io; the subject is "[CargoX] Verification code: xxxxxx". Check spam → **Re-send verification code** → IT whitelists **@cargox.io** and **@cargox.digital** → resend again → **Send code to mobile number** (existing users only, format country code + number; new registrations must verify email first) → support. |

### 4.9 FAQ – Need help from CargoX? (5)

| ID (date) | Question | Answer |
|---|---|---|
| 398492 (19 Sep 2025) | How to get support? | ACI process questions go to NAFEZA (ACI.CAMPAIGN@MTS-EGY.COM) and its ACI user guide. CargoX support is described in 398267. |
| 398494 (24 Feb 2026) | API integration? | Yes: developer.cargox.digital; contact support@cargox.io. |
| 398495 (19 Sep 2025) | Change the T&C for us? | **GT&C and ST&C are non-negotiable.** They were "vetted and finally approved by the **international group of P&I clubs** of London", and CargoX is "one of few companies" with such approval. No side contracts: two sets of terms for one relationship "is not legally acceptable". GT&C at cargox.io/terms-and-conditions; ST&C are accepted on the platform at registration. |
| 398496 (19 Sep 2025) | Help with our procurement process? | CargoX is "not a supplier or vendor in the traditional sense" and does not take part. Due diligence documents are at cargox.io/company#documents. **Out-of-channel bank detail verification by automated call centre +386 1 82 82 006.** Vendor registration or manual paperwork is a **professional service** (price list). |
| 398497 (22 Sep 2025) | Sign or change the DPA? | ⚙ → **Privacy and Security** → **Sign DPA Agreement** (accepting the **SCC**). The PDF is personalised with the company name and address and a CargoX **CEO signature**. Enter the **DPO** name. A copy lands in the company **inbox**. Later: **Download PDF** or **Edit** (updates the DPO and profile changes). |

### 4.10 Related "units" articles in this group (Using CargoX collection)

| ID (date) | Title | Key facts |
|---|---|---|
| 398320 (19 Sep 2025) | Units (𝕌) and account balance | 𝕌 marks a payable action. **1 𝕌 = $1.** Self-service purchase. Balance at top right; a click opens the detailed summary and **Buy units**. |
| 398323 (30 Sep 2026) | Buy units with bank wire | Required for the **first** purchase (bank verification for Egypt ACI). ⚙ → Buy units → amount (**minimum 15 𝕌**; EU EUR/USD with +3% on EUR) → **Go to next step** → bank transfer + **billing email** + *Additional information* (PO number) → **Continue to review** → **Complete purchase** (EU: validate VAT first; **Slovenian companies always pay VAT**; SHA; **+$6 service fee on all SWIFT**) → pro-forma emailed and under ⚙ → Invoices → *Pro-forma invoices* → pay from **your own company account** with the pro-forma number as reference → units credited and invoice under *Invoices*. "Service tens of thousands of companies." |
| 398324 (13 Jul 2026) | Buy units with credit card | Only bank-verified companies, **and shippers that opted for eBLs and connected their CargoX account to a carrier portal**. **4% fee.** Flow: amount → card → billing email/info → **Redirect to payment portal** → card details → black **Pay** → invoice auto-issued and units credited. |
| 398327 (22 Sep 2025) | Buy units with Freight-Pay (PayCargo) | Bank-verified only. **USD only.** Flow: amount → PayCargo method → review → **View pro-forma invoice** → tick the checkbox (select CargoX as vendor, enter the pro-forma amount, put the payment reference in the description) → **Pay with Freight Pay** → create a PayCargo account and deposit funds → create and approve the transaction → units and invoice. PayCargo support: support@paycargo.com. |
| 398328 (10 Aug 2026) | Statistics – units spending report | ⚙ → Statistics. Reports: **Overall** (top-ups and spending), **Envelopes** (by envelope type and documents), **Documents** (transfers). Monthly selection, date range, filters, **department**. Email as **CSV or PDF**. Purchase and spending history. **At most 6 months per report**; longer periods through support. |

### 4.11 Thematic cross-index (all numbers and rules in one place)

- **Units and pricing:**
  - 1 𝕌 = $1 [398320].
  - ACI 160 + 3 per document (cap 15) = 175 [398409].
  - Verification 15 [398425].
  - Pre-check 15 [494320].
  - eFBL send 15 [398458].
  - MPCI $2 per filing; add-ons $159.95 / $184.95 / $199.95 [712853].
  - Historical ACI 150 (Oct 2021) [422528].
  - Promotional units (up to 15% bonus, 90-day expiry) ended 1 Feb 2022 and were removed 3 May 2022 [422537].
- **Payment rails and fees:**
  - Bank wire: minimum 15 𝕌 (earlier minimum $400 until 4 Nov 2021) [398323][422536].
  - Card: +4%, minimum 25 𝕌 [398465].
  - EUR: +3% (EU only) [398466].
  - SWIFT: +$6 service fee; SHA recommended; intermediary banks take $10–40, up to $60 [398474][422536].
  - PayCargo/Freight-Pay: USD only [398327].
  - PayPal: no [398465].
  - MPCI add-ons: card only [712853].
  - Yearly subscription by units or wire on request [517507].
- **Billing documents:**
  - Pro-forma only (automated). Unpaid pro-formas are deleted after 60 days. Paid invoices are immutable. Manual invoices are a paid professional service [398470][398471].
  - The billing email receives pro-formas and invoices [398323].
- **Refunds and expiry:** non-refundable; units expire after 3 years of inactivity [398469][398485].
- **Tax:** EU reverse charge requires VIES-verified VAT; Slovenian companies always pay VAT; certificates are needed for Germany and Spain [398471][398475][398323].
- **Subscriptions:**
  - Basic (free, default) and Standard, introduced 1 Oct 2025 [520646].
  - Egypt ACI works on Basic [424448].
  - Basic: 10 users; Standard: unlimited, per-user prorated licence [398482].
  - Standard unlocks permissions and AI classification (45-day trial) [398330].
  - Yearly seats must be reserved in advance [517507].
  - MPCI add-ons are a separate product [712853].
- **Verification and identity:**
  - Bank verification (first wire), then 3rd-party verification [494832].
  - Resets on name, address, registration or VAT change [398477].
  - Sanctions path [398436].
  - One account per company; branches allowed [398481].
  - Optional DUNS, EORI, LEI [398487].
  - CargoX ID [398479].
- **Legal:**
  - GT&C and ST&C are non-negotiable and "approved by the International Group of P&I Clubs" [398495].
  - DPA via SCC with a CEO-signed PDF [398497].
  - "Light contract" for banks [398472].
  - AML ban on 3rd-party payments [398430].
  - Units non-refundable under the GT&C [398469].
  - For eBL legal validity (MLETR/ETDA and similar), see the site notes; not covered in these groups.
- **Security and blockchain keys:**
  - Each user has their own key; never share it [398483].
  - Key = JSON file or 521-character text, password of at least 8 characters, public 0x address [398488].
  - Lost key: a new key is approved by a coworker or by CargoX after an email from the registered address [398489].
  - ACI transfers and ADC submissions are signed with the key [398404][398391].
  - Email 2FA-style verification codes, with an SMS fallback [398491].
  - Email change requires codes to old and new addresses [527954].
- **Technical:**
  - Supported browsers: Chrome, Firefox, Edge, Safari [398490].
  - Whitelist @cargox.io and @cargox.digital [398491].
  - ACI limits: 5 MB per document, 100 MB per envelope; Excel validation at most 5 MB [398410][398413].
  - Statistics limited to 6 months [398328].
- **Integrations:**
  - Public API at developer.cargox.digital [398494][398450].
  - Usyncro (Spain) [398408].
  - bizdocconvert RPA (OAuth with CargoX) [398411][422526].
  - PayCargo/Freight-Pay [398327].
  - Carrier portals (a card-payment eligibility condition) [398324].
  - FIATA eFBL (logo and rules from the FIATA database) [398454].
  - HMM eBL [422570].
  - NAFEZA real-time validation and notifications [398413][422530].
  - ADC CRN link [398390].
  - NAIC MPCI ID validation [398397].
  - Third-party pre-check provider [494320].
- **Support:**
  - support@cargox.io and in-app chat [398408].
  - sales-team@cargox.io [398458].
  - Automated bank-verification line +386 1 82 82 006 [398496].
  - NAFEZA: ACI.CAMPAIGN@MTS-EGY.COM, e-invoice.ACI@MTS-EGY.com [398492][398413].
  - NAIC: mpci.inquiries@icp.gov.ae [live:852263].
  - FIATA: digital@fiata.org [398442].
  - Usyncro: see §3.5.

---

## 5. News articles: platform changelog timeline

All from the News collection [hc:news]. The date is the headline date; body stamps are mostly 29 Sep 2025 (migration).

| Date | Headline | What changed | Source |
|---|---|---|---|
| **1 Apr 2021** | Start of ACI project pilot phase | All exporters to Egypt can use CargoX in the **open pilot** of ACI | [h:422522] |
| 10 Sep 2021 | New requirements for invoices | NAFEZA requires the INVOICE as **PDF plus a structured Excel** (or NAFEZA XML) | [h:422523] |
| 23 Sep 2021 | Changes to ACI requirements | NAFEZA puts additional responsibility on **freight forwarders** | [h:422524] |
| 25 Sep 2021 | Convert your PDF invoice into structured Excel | **bizdocconvert** portal (NAFEZA partner), with CargoX-credential login | [h:422526] |
| *1 Oct 2021* | (from articles) | ACI **mandatory for sea** freight | [h:418312] |
| 14 Oct 2021 | Change to the pricing of Egypt ACI filing | **150 𝕌 per ACID**, +$3 per document capped at $15 → at most $165 | [h:422528] |
| *13 Oct 2021* | (FAQ) | ECA solution for sanctioned or no-banking exporters | [h:398436] |
| *1 Nov 2021* | (FAQ) | New forwarder regulation in effect | [h:398427] |
| 4 Nov 2021 | Changes to bank wire transfers | Minimum wire purchase lowered from **$400 to $15**; intermediary fees of $10–40 (up to $60) | [h:422536] |
| 23 Nov 2021 | CargoX validates Excel invoices before submitting | **Real-time NAFEZA validation** when an Excel file is marked INV | [h:422529] |
| 17 Jan 2022 | ACI notifications | **ACID notification** envelope delivered into the exporter's Inbox (with NAFEZA) | [h:422530] |
| 1 Feb 2022 | Promotional units will be discontinued | End of volume discounts (up to 15% bonus units, 90-day expiry); removed **3 May 2022** | [h:422537] |
| 15 Feb 2022 | Verification process is required | ECA stops issuing ACIDs for exporters **not verified** on CargoX | [h:422531] |
| 15 May 2022 | Public pilot ACI for Air Freight begins | New **AWBC** document type replaces BLC for air | [h:422532] |
| 8 Sep 2022 | FIATA Electronic Bills of Lading | Standardised **FIATA eFBL** issuance, in partnership with FIATA | [h:422540] |
| 8 Sep 2022 | PayCargo and Freight-Pay enabled | New payment gateway for buying units | [h:422539] |
| 22 Feb 2023 | EU companies choose their currency | **EUR or USD** for EU companies (+3% on EUR) | [h:422545] |
| 26 Oct 2023 | Stricter validation of Egyptian-bound invoices | NAFEZA **line-item consistency** checks | [h:422535] |
| 8 Jul 2024 | HMM eBL available | Issue **HMM** (carrier) eBLs on CargoX; demo booking for large customers | [h:422570] |
| 2 Oct 2024 | Abu Dhabi Customs integration now live | **ADC ACI** import and export declarations | [h:422581] |
| 6 Nov 2024 | Introducing Bulk Actions | Bulk operations across **Standard, Egypt ACI and eBL** envelopes | [h:422583] |
| 23 Nov 2024 | New Bank Information | New banking partner and details, shown on the pro-forma | [h:422594] |
| 31 Jul 2025 | CargoX goes live with UAE's MPCI Program | **MPCI filing service** launched. (Body updated later: NAIC grace to 30 Sep 2026; CargoX grace "until further notice".) | [h:422580] |
| 3 Sep 2025 | ACI AIR mandatory phase announcement | Air mandatory from **1 Jan 2026**; trial to 31 Dec 2025 | [h:415392] |
| 1 Oct 2025 | CargoX launches subscription plans | **Basic (free, default)** and **Standard**; AI features | [h:520646] |
| 1 Jan 2026 | ACI air filing for Egypt becomes mandatory | – | [h:520616] |
| 16 Mar 2026 | MPCI grace extended until 30 Jun 2026 | – | [h:607850] |
| 18 Mar 2026 | Launch of Document pre-check | Optional pre-check of BL, PL, INV and COO; one free re-review | [h:612048] |
| 26 Jun 2026 | MPCI grace extended until 30 Sep 2026 | By NAIC; CargoX also extends its own grace "until further notice" | [h:719373] |
| *(article tips, 2026)* | MPCI mandatory 1 Oct 2026 | Free on the CargoX web app 1–14 Oct 2026; billing from 15 Oct 2026 | [h:398397] |

Undated feature milestones found in articles, not in News:
- AI **automatic document classification** with a 45-day trial (article 24 Apr 2026) [h:398330].
- MPCI **pricing and add-on packages** (article updated 29 Sep 2026) [h:712853].
- The **MPCI delegator identifier** FAQ (30 Sep 2026) [live:852263].
- The Egypt ACI fee rise **150 → 160 𝕌** (undated; present by 1 Jul 2026) [h:398409].
- Usyncro integration (article 22 Sep 2025) [h:398408].
- Delegations for ACI, introduced as "newly introduced" (date unknown) [h:398429].

Related cargox.io news milestones (not in the help center):
- 11 Mar 2025: first certified MPCI provider [s:content-hub__cargox-first-certified-uae-mpci-provider].
- 3 Dec 2025: China–UAE digital trade corridor MoU with ADC and Shanghai E&P [s:content-hub__cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor].
- 4 Jun 2026: adoption of the DCSA standard approved by IG P&I [s:content-hub__cargox-platform-adopts-new-dcsa-standard-recently-approved-by-ig-pandi-in-major-l].

---

## 6. Contradictions, inconsistencies and outdated content

| # | Topic | Conflict | Sources |
|---|---|---|---|
| 1 | ACI Air scope | "required for **most** air freight shipments" (with 5 exceptions) vs "required for **all** air freight shipments" | [h:418312][h:511134] vs [h:398415] |
| 2 | AWBC file format | "PDF or XLS/XLSX" and "XLS/XLSX … also PDF" vs "Submit **only** the Air Waybill Copy … (in **PDF** format)" | [h:511135][h:398410][h:398418] vs [h:511143] |
| 3 | AWB type code | The document-type table lists **AWB**; every other article and the AI classifier say **AWBC** | [h:398410] vs [h:511135][h:398330] |
| 4 | Forwarder role in ACI Air | "not required to register or complete verification … may submit … when delegated" vs delegations require a **verified** representative. 398427 reconciles this ("verification is required if they intend to use Delegations"). 398429 still says customs require the **exporter** to submit directly. | [h:511136][h:511138] vs [h:398406][h:398427][h:398429] |
| 5 | Egypt ACI price | 150 𝕌 plus a $15 cap = $165 (news of 14 Oct 2021) vs **160 𝕌 / 175 max** now. No news item announces the rise. | [h:422528] vs [h:398409][h:398461] |
| 6 | Document-fee cap wording | "maximum of 15 units **per envelope**" vs "never more than 15 units **per ACID number**" (the re-file example shows the cap is per ACID) | [h:511133] vs [h:511137][h:398402] |
| 7 | MPCI charges | FAQ: "two pricing options based on monthly volume … reach out … for your quote" vs a published list ($2 per filing; three add-ons) | [h:621754] vs [h:712853] |
| 8 | MPCI mandatory date and grace | Help center: optional from **June 2025**, mandatory **1 Oct 2026**; NAIC grace to 30 Jun 2026, then 30 Sep 2026; CargoX grace "until further notice", then billing from 15 Oct 2026. Site: "mandatory MPCI programme **from July 2025**", "With mandatory compliance from July 2025", "Until **31 March 2026** NAIC will not penalize", "grace period remains in place until further notice". Launch dates: news and site say **31 Jul 2025**; the FAQ says **June 2025**. | [h:621744][h:607850][h:719373][h:398397] vs [s:uae-mpci-cargox-platform-filing][h:422580] |
| 9 | Card eligibility | FAQ: bank-verified companies. Article: bank-verified companies **and** eBL shippers connected to a carrier portal. Minimum 25 𝕌 by card vs 15 𝕌 by wire. | [h:398465] vs [h:398324][h:398323] |
| 10 | Promotional units warning | "Promotional units cannot be used for Egypt ACI filings" is **outdated**: promotional units were abolished on 1 Feb 2022 and removed on 3 May 2022 | [h:398404] vs [h:422537] |
| 11 | Structured invoice formats | "NAFEZA-specified **XML or Excel**" vs the creation guide covering only Excel; the formats FAQ lists XLSX exceptions only (no XML) | [h:398410][h:398413][h:422523] vs [h:398411][h:398418] |
| 12 | ADC interface folders | The interface article's folders are *Action needed / Active / **Closed***; the filing article says "**Completed filings** filter" | [h:398389] vs [h:398391] |
| 13 | ADC steps | The help center has 4 steps. The bundle has 6 (`ASSIGN_ACTORS`, `UPLOAD_ACI_DOCUMENTS`, foreign-exporter statuses), apparently an undocumented foreign-exporter ACI leg. The "ACD" typo also appears. | [h:398391] vs [b:filings/_app:17725] |
| 14 | MPCI statuses | Only *Submitted* and *Submission successful* are documented; the bundle has 11 (including Load / Load (i) / Do not load / RFI / Pending sub-filing / Expired / Canceled) | [h:398398] vs [b:filings/998:292] |
| 15 | Unit expiry warnings | "you will receive **multiple** warnings" vs "you will receive **a** warning via email" | [h:398485] vs [h:398469] |
| 16 | "No licences" claim | "no contracts, no licences to pay" vs Standard plan per-user **licences** with prorated fees | [h:398485] vs [h:398482] |
| 17 | Pre-check news link | The news links to slug `494320-document-validation-prior-filing`; the article is titled "Document pre-check" (renamed) | [h:612048] vs [h:494320] |
| 18 | Stale links | Many articles still point to legacy Zendesk URLs (`cargox.help/hc/en-us/articles/…`) and `intercom-help.eu`. In 398408 the "Completed company verification" link is broken (`https://Completed%20company%20verification.`). News 422526 links to a web.archive.org copy of bizdocconvert. | [h:418312][h:398408][h:422526] |
| 19 | Home-page and corpus drift | The FAQ collection counts 93, but 2 of its articles (852433, 852263) are not in the corpus (added or updated on 30 Sep 2026) | [hc:faq] |
| 20 | Wire minimum | $400 minimum → $15 (Nov 2021); the current article says 15 𝕌 (consistent). The +$6 SWIFT fee is described as "to the new bank account" (since the Nov 2024 bank change). | [h:422536][h:398461][h:422594] |

---

## 7. Implications for a Kuwait platform (inferred)

- **Replicable "gateway" pattern.** CargoX is not the customs system. It is the *authorised document gateway* in front of a national single window: NAFEZA (Egypt), the ADC system (Abu Dhabi), NAIC (UAE). A Kuwait equivalent would sit in front of the KGAC customs system or the Kuwait single window (the specific integration targets are not in these sources).
- **Identity binding** is the core onboarding problem:
  - Egypt uses bank-wire payee matching plus a D&B registry check, and ECA whitelists sanctioned-country exporters.
  - ADC matches CRN plus VAT against the authority's record.
  - NAIC validates the MPCI ID and its delegation.
  - Plan for an equivalent (Kuwait CR number, importer code, civil ID for signatories).
- **Must-have mechanics seen here:**
  - an authority-originated "notification" envelope carrying the reference number (ACID);
  - a locked recipient;
  - typed documents with per-type mandatory fields;
  - one document per file;
  - real-time authority validation of structured invoices;
  - re-file under the same reference without recall, with idempotent fees;
  - delegation (principal/representative, payer choice, no sub-delegation);
  - audit logs and filing threads;
  - statuses mirrored from authority assessments (Load / DNL / RFI);
  - customs-duty payment through the authority's facility account;
  - Arabic labels;
  - a bulk seal and transfer.
- **Monetisation benchmarks:**
  - per-reference fees paid by the foreign party (Egypt: $160 plus up to $15);
  - micro-fees for high-volume security filings (MPCI: $2, or about $0.6–0.8 in bundles);
  - paid add-ons (pre-check $15, AI classification in the Standard subscription);
  - prepaid units with a wire-first rule for KYC.

---

## Open questions / gaps

1. **ADC pricing**: the CargoX fee per ADC declaration is only "shown in the bottom right corner". No amount is published in the help center.
2. **ADC foreign-exporter leg**: the bundle has `FOREIGN_EXPORTER`, `ASSIGN_FOREIGN_EXPORTER`, `WAITING_FOR_FOREIGN_EXPORTER` and `UPLOAD_ACI_DOCUMENTS`, but no help article explains how a foreign exporter takes part in an ADC import ACI, or what it costs.
3. **ADC data fields**: no help article lists the fields of the CDD, declaration types, centre codes, or which "other Abu Dhabi authorities" approve. There is no ADC status list (the bundle only).
4. **MPCI field-level guide**: the help center gives no field list, sample, or AI pre-fill guidance (site-only claim). Nothing on bulk or CSV upload, API filing specifics, or whether MPCI requires blockchain signing.
5. **MPCI delegation set-up**: how a delegation is configured in the NAIC portal, and how CargoX's own users or branches map to MPCI IDs. The help center says nothing beyond FAQ 852263; the site has a brief note.
6. **MPCI billing after 15 Oct 2026**: whether API filings are covered by the free window. The relation between "CargoX grace until further notice" and the 15 Oct billing start. Whether units bought by wire can pay for add-ons (no: card only), and whether add-ons need a Standard subscription.
7. **Egypt ACI fee history**: when and why the filing fee went from 150 to 160 𝕌.
8. **Exclusivity**: whether CargoX is legally the *sole* ACI gateway for Egypt, and the terms of the MTS/NAFEZA authorisation (contract length, revenue share). The help center implies exclusivity but never says so.
9. **Document pre-check provider**: the third-party partner is not named; nor are its data residency or retention.
10. **AI classification**: the model, accuracy, data handling, and the post-trial price of the Standard subscription are not in these articles (see the subscription notes in 03).
11. **NAFEZA response flow**: what exporters see in CargoX after transfer (acknowledgement, rejection or clearance statuses from NAFEZA). The help center only covers the "sent" confirmation and pre-submission Excel validation.
12. **Uganda NTFP-E** and other corridors appear on cargox.io but have no help-center coverage.
13. **Help-center languages**: the page data lists en/es/pt, but the corpus is English only. Unknown whether Arabic or Chinese help content exists (pre-check results support AR/ZH).
14. **Professional services price list** (`cargox.io/static/files/CargoX-Price-List.pdf`): referenced repeatedly for manual invoicing, vendor registration and eFBL fees, but not in the corpus.
15. **ACI envelope permissions**: the exact permission names for creating and submitting ACI (and on behalf of principals) are referenced (article 398296) but not in these groups.
