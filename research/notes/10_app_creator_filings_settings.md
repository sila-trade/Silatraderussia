# 10 — Next.js sibling apps: Document Creator (create./docs.), Filings, Settings

Scope: static analysis of the public client bundles of `create.cargox.digital`, `docs.cargox.digital`, `filings.cargox.digital` and `settings.cargox.digital` (corpus snapshot 2026-09-30), plus a handful of public, unauthenticated GETs (index pages, CSS, response headers, `/api/v3/feature-flags/`). Every claim cites a file + line (or the literal string). Anything not directly visible in code is marked **(inferred)** with the reasoning.

---

## 0. Method, corpus notes and file aliases

### 0.1 Corpus fixes made during this analysis
* All page chunks whose file names contain `[...]` had **0-byte** `.pretty` copies (the beautifier choked on the bracket glob). I regenerated them in place from the raw `.js` with `js-beautify` via stdin (e.g. `filings/_next__static__chunks__pages__[country]__[authority]__[id]-7c36f564245e479f.js.pretty` is now 2 403 lines). Line numbers below refer to these regenerated files.
* Three `.pretty` files were **corrupted after a template literal** (js-beautify broke at `` `${…}` ``; symptom: lines consisting of `$ {`): `create/…123-e5d17d8da335760e.js.pretty` (from L610), `docs/…369-78aaf78f7efb734a.js.pretty` (from L2001), `filings/…998-1d70f57c9ec51192.js.pretty` (from L8921). I added `prettier` reformatted copies next to them with suffix **`.js.prettier`**; citations to those modules use the `.prettier` files.
* Lazy chunks: the webpack runtimes reference only Lingui `.po` locale chunks (create/docs/filings: 13 ids) and, for settings, additionally 25 Adyen Web locale packs (downloaded to scratch and checked: every one starts with `payButton:"…"` — pure translations; not added to corpus). So the corpus already contains all functional code.
* The **i18n catalogs** are embedded in each `index.html` `__NEXT_DATA__.props.messages` (Lingui compiled; hashed ids → text): create 654, docs 593, filings 4 548, settings 712 messages. I resolved `id:"XXXXXX"` references to their English text to read the code.

### 0.2 Aliases used in citations (all under `research/corpus/bundles/`)

| Alias | File |
|---|---|
| C_HTML | `create/index.html` (`__NEXT_DATA__`) |
| C_APP | `create/_next__static__chunks__pages___app-471508dce01fb56e.js.pretty` (126 048 lines) |
| C_123 | `create/_next__static__chunks__123-e5d17d8da335760e.js.prettier` (app shell + document list; 2 523 lines) |
| C_PG_* | `create/_next__static__chunks__pages__documents…` page stubs |
| D_APP | `docs/_next__static__chunks__pages___app-8cb1d9fc03d22ad8.js.pretty` |
| D_369 | `docs/_next__static__chunks__369-78aaf78f7efb734a.js.prettier` |
| F_APP | `filings/_next__static__chunks__pages___app-f77421c5105aabc8.js.pretty` |
| F_899 | `filings/_next__static__chunks__899-2f2184888663e268.js.pretty` (MPCI schema + code lists) |
| F_998 | `filings/_next__static__chunks__998-1d70f57c9ec51192.js.prettier` (MPCI UI, shell, signing) |
| F_786 | `filings/_next__static__chunks__786-957e09197e942ef6.js.pretty` (lists) |
| F_IDX / F_HOME / F_NEW / F_ID | `filings/…pages__index…`, `…pages__[country]__mpci__home…`, `…[authority]__new…`, `…[authority]__[id]…` |
| S_APP | `settings/_next__static__chunks__pages___app-c5804a82bb9dd731.js.pretty` |
| S_<page> | `settings/_next__static__chunks__pages__account__…` page chunks |
| M_APP | `documents-app/app.d1a54b45.js.pretty` (main Vue app, for cross-refs) |
| M_9629 | `documents-app/lazy-chunks/9629.1fa5bfbd.js.pretty` (settings-iframe host) |

---

## 1. Big picture (one screen)

* Four **Next.js 16 (pages router) + React 19** micro-frontends share one design system, one auth model and one backend (Django REST, same-origin `/api/...` proxied on every subdomain). Evidence: `x-powered-by: Next.js`; build manifests list only `pages/…` routes; API wrapper uses `BASE: ""` (C_APP L105945-105949) and live `/api/v3/feature-flags/` on `create.cargox.digital` answers with DRF-style headers (`allow: GET, HEAD, OPTIONS`, `vary: Cookie, Authorization, Accept-Language`, `content-language: en-gb`).
* The **main app `cargox.digital` (Vue 2)** remains the hub: login, envelopes, blockchain keys, company details. The Next apps redirect to `https://cargox.digital/login?to=/<app>-redirect<path>` when the session is missing (C_APP L76982 `document-creator-redirect`; F_APP L17487 `filings-redirect`; S_APP L27165 `settings-redirect`; D_APP L19761 `docs-redirect`), and the Vue router turns `/<app>-redirect/:path*` back into `window.location.href = <APP_URL>/<path>` (M_APP L3024-3035, L3727).
* **Settings is not a standalone site in practice**: the main app renders it inside an `<iframe id="settings-app-iframe">` for account routes flagged `meta.useSettingsIframeApp` and talks to it with `postMessage` (M_9629 L64-120; S_APP L3126-3190). CSP of settings: `frame-ancestors https://cargox.digital https://www.cargox.digital` (live header).
* App switcher (feature flag `enax689_envelopes_app_switcher`) offers **Envelopes** (`envelopesUrl`), **Document Creator** (only if the company has ≥1 structured-document template) and **Filings** (C_123 L50-80; F_998 L8257-8290).

| App | Title in `<title>` | appName (redirect) | Matomo site id | Sentry project (CSP report-uri) | Build id |
|---|---|---|---|---|---|
| create.cargox.digital | "CargoX Documents App" | `document-creator` | 5 | `/api/10/` | `p50-qv15AlnCquJNzYoMQ` |
| docs.cargox.digital | "CargoX Documents App" | `docs` / `documents` | 5 | `/api/10/` | `8Hkmd6l72pc4zFXmuly1N` |
| filings.cargox.digital | "CargoX Filings App" | `filings` | 9 | `/api/15/` | `s_f_BfKfRgIvLXPPkhON_` |
| settings.cargox.digital | "CargoX Settings App" | `settings` | 1 (same as main app) | `/api/18/` | `qUjwyhyW5uVw62siT54Ob` |

(Title/appConfig: each `index.html` `__NEXT_DATA__`; Sentry: live `content-security-policy … report-uri https://sentry-proxy.cargox.cc/api/<n>/security/…`.)

---

## 2. Document Creator — `create.cargox.digital`

### 2.1 What it is
A **structured electronic Bill of Lading (eBL) authoring + issuance app**. Users pick a *template* (DCSA 2.1.0, DCSA 3.0.0, BIMCO CONGENBILL 2016, or "PDF eBL" upload), fill a multi-step form, preview a client-rendered PDF, then **issue electronically** (blockchain-signed, optionally transferred to the shipper), **issue on paper**, **send draft to shipper for review**, **transfer** (possession / possession+title), **amend & transfer**, **attach to an envelope** (hand-off to the main app), duplicate, archive, download, print. Only eBL is implemented: the only document badge used is `abbreviation: "EBL"` with label id `Rk3V-r` = "Electronic Bill of Lading" (C_123 L1860-1866; C_APP L88815-88819). There are **no invoice / packing-list / certificate-of-origin templates** in this app (searching all section slugs gives only general/parties/transport(s)/equipment/consignment/charges — C_APP L82071-89435). Structured Excel invoices for Egypt ACI live in the main app (help articles 398411/398413), not here.

### 2.2 Routes (build manifest `create/_next__static__p50-qv15AlnCquJNzYoMQ___buildManifest.js.pretty`)

| Route | Component | Notes |
|---|---|---|
| `/` | — | redirects (live `307 → /documents`) |
| `/documents` | `Px({isArchive:false})` (C_123 L1884) | "All documents" list, layout `pG` |
| `/documents/archive` | `Px({isArchive:true})` | archived list |
| `/documents/search?searchText=` | `Px({})` (no isArchive) | search results; header search box pushes here (C_123 L1113) |
| `/documents/[id]` | SSR stub `__N_SSP` returning empty fragment (C_PG `…[id]-34a67d51….pretty` L11-20) | server redirect: live `307 /documents/<id> → /documents/<id>/general` |
| `/documents/[id]/[section]` | editor `c.cz` + `c.nt` when `section==="preview"` (C_PG `…[id]__[section]…` L18-40) | guarded by role `documents_app_document_manager`, fallback "You do not have the right permissions. Please contact your company's administrator." Title `"<doc title> — CargoX Documents App"` |
| `/documents/[id]/attach` | `Aj` → POST attach-to-envelope → `window.location.href = deeplink_url` (C_123 L2333-2371) | used from the row menu "Attach to envelope" (opens `/documents/<id>/attach` in same tab, C_123 L1320-1336) |

Section slugs per template (see §2.5): `general`, `parties`, `transports`/`transport`, `equipment`, `consignment`, `charges`, plus the virtual step `preview` ("Preview & Issue", C_APP L90226-90236).

Global access gate: the app root renders "You do not have access to this page." unless `GET /api/v3/structured-documents/templates/` returns ≥1 template (C_APP L74848-74880 hook `3224`, L76943-76952). Templates are cached 24 h (`gcTime/staleTime 24 hours`, C_APP L74855-74866).

### 2.3 Document list / archive / search (C_123 L1159-2522, module 7973)
* Data: `GET /api/v3/structured-documents/?limit&offset&archived_by__isnull=<!isArchive>&search_simple_query_string=<text>` (C_APP L122446-122494 module 8633 builds `archived_by__isnull` and `search_simple_query_string`). Pagination hook `WQ` with page sizes `w0` (first option used as threshold for showing pager) (C_123 L1893-1899, L2063-2065).
* Columns (TanStack Table `accessor`): **Name** (template icon + name + "source/amended" tooltip), **Status** (ARCHIVED badge / "IN ESCROW" warning badge + eBL status badge), **Last modified** (`"{formattedDate} by Me"` or `"… by {userDisplayName}"`), **Archived** (archive list only), **Actions** (C_123 L2066-2280).
* Row actions (hover): Duplicate, Download PDF, Archive, Transfer (only if `ebl_document.state==="ISSUED"` and no pending tx and `!was_transfered_to_consignor`), kebab menu with Transfer / Attach to envelope (only if no eBL or eBL `DRAFT` and SD status ≠ `issuing`) / Duplicate / Download / Archive (C_123 L2196-2279, L1286-1360). Archived rows: Download, Unarchive.
* Archive/unarchive are **optimistic** with an **Undo toast** (removes row from React-Query cache, restores on error/undo; Undo re-calls the opposite endpoint) — C_123 L1905-2040; messages "Document archived / This document was successfully moved to the archived folder.", "Document returned to All documents".
* Row click → preview modal (xlarge) with live PDF render left and metadata right: Document name, Document type badge (EBL, `blockchainSupport: full|none`), Created by, Last modified, Source/Amended document link (`ebl_document.amended_from_structured_document_id` / `source_of_structured_document_id`) — C_123 L1810-1883.
* "New" button: if 1 template → creates directly; if several → dropdown of template names (C_123 L2376-2471). Create payload: `POST /api/v3/structured-documents/ {name:"Untitled eBL document", content:{eblType:"to"}, template_version_id:<template.id>}` then navigate `/documents/<id>` (C_123 L2376-2408).
* Sidebar: New, **All documents** (`/documents`), **Archive** (`/documents/archive`), Help → `${envelopesUrl}/help` (C_123 L2472-2520).

### 2.4 Structured document model (as consumed by the client)
From `loadDocument` (C_APP L89680-89712), list columns and PDF preview:

| Field | Meaning |
|---|---|
| `id`, `name` (title, max 80 chars in header input, C_APP L88833) | |
| `content` | **JSON string** of the template-specific document (DCSA/BIMCO shape) — parsed with `JSON.parse(n.content)` |
| `status` | SD status: `draft`, `signed`, `issuing`, `issued` (badge mapping C_APP L32556-32592; `issuing` + eBL `SURRENDER_FOR_AMENDMENT_ACCEPTED` shows "VOIDING", else "PENDING ISSUANCE") |
| `latest_version.version`, `latest_version.pdf_uploaded` | |
| `schema_type` (`dcsa`, `bimco-congenbill-2016`, `pdf-ebl`), `schema_version` | fallback when template lacks `form_strategy_id` (C_APP L89627-89636) |
| `template {id, icon_id, schema_type, schema_version, form_strategy_id}` | |
| `original_pdf_name` | for PDF eBL |
| `ebl_document {state, is_in_escrow, pending_transaction_type, last_transaction_type, was_transfered_to_consignor, amended_from_structured_document_id, source_of_structured_document_id}` | |
| `created_by`, `updated_by`, `archived_by` `{id, first_name, last_name}`, `updated_at`, `archived_at` | |

**eBL states** (badge texts, C_APP L32459-32548): `DRAFT`, `ISSUED`, `ISSUED_TO_EXTERNAL_PLATFORM`, `ISSUED_ON_PAPER`, `SURRENDER_FOR_DELIVERY_REQUESTED` ("SURRENDER REQUESTED"), `SURRENDER_FOR_DELIVERY_ACCEPTED`, `AMENDMENT_REQUESTED`, `AMENDMENT_ACCEPTED`, `SWITCH_TO_PAPER_REQUESTED`, `SWITCHED_TO_PAPER`, `SURRENDER_FOR_TELEX_REQUESTED`, `SURRENDER_FOR_TELEX_ACCEPTED`, `SURRENDER_FOR_AMENDMENT_REQUESTED`, `SURRENDER_FOR_AMENDMENT_ACCEPTED`, `VOIDED`; plus flag `is_in_escrow` → "IN ESCROW" and "Cannot transfer while eBL document is in escrow." (C_APP L90036).

**Transaction types** (C_APP L90503-90603, L31855, L31922, L32165): `ISSUE_EBL`, `ISSUE_AND_TRANSFER_EBL`, `AMEND_AND_TRANSFER`, `TRANSFER_POSSESSION`, `TRANSFER_POSSESSION_AND_TITLE`, `REQUEST_SURRENDER_FOR_AMENDMENT` (last) / `ACCEPT_SURRENDER_FOR_AMENDMENT` (pending); pseudo state `ISSUED_ON_PAPER`.

**Editing lock** (C_APP L123304-123316): editable only while eBL state ∈ {`null`, `DRAFT`, `SURRENDER_FOR_AMENDMENT_ACCEPTED`} and no tx in progress; special case: last=`REQUEST_SURRENDER_FOR_AMENDMENT` & pending=`ACCEPT_SURRENDER_FOR_AMENDMENT` ⇒ editable (amendment flow). Locked banner: "Editing of this document is disabled because an EBL has been issued or is in the process of being issued." (C_APP L90247).

### 2.5 Templates = "form strategies" (C_APP L89576-89636)

| form_strategy_id | Sections (slug → component) | Strategy object (validity rules) | PDF rendering strategy |
|---|---|---|---|
| `dcsa-2.1.0-general` (default atom) | general (tQ L82917) → parties (tj L83400) → transport (L83981) → consignment (L84430) → charges (L84607) | `tM` L83499-83535 | `dcsa-2.1.0-default` |
| `dcsa-3.0.0-general` | general (t2 L85087) → parties (t5 L85597) → transport (L87243) → equipment (L87582) → consignment (L87940) → charges (L88382) | `t3` L85671-85708 | `dcsa-3.0.0-default` |
| `bimco-congenbill-2016-0.1.0-general` | general (tR L82067) → parties (tT L82384) → transports (L82469) → consignment (L82648) | `tO` L82425-82462 | `bimco-congenbill-2016-0.1.0-default` |
| `pdf-ebl-1.0.0-general` | general (rD L88917) → parties (rG L89433) | `rV` L89542-89574 | `pdf-ebl-1.0.0-default` |

Mapping rules: `form_strategy_id` wins; else `schema_type/schema_version`: `dcsa`+`3.0.0`, `dcsa`+`2.1.0`/empty, `bimco-congenbill-2016`+`0.1.0`/empty, `pdf-ebl`+`1.0.0`/empty; otherwise "Unsupported schema type and version combination" (C_APP L89627-89636). Enum validated with zod `k5n([...])` (L89618).

Each section object implements `{name, slug, mapToSection(doc), mapToDocument(doc, sectionValues), formComponent, getSchema()}`; the strategy object implements `getEblType, getConsigneeId, getShipperId, getIssueOnPaperValidity, getIssueElectronicallyValidity, getAttachToEnvelopeValidity, getPdfActionsValidity, canSendIntoReview`.

| Rule | BIMCO | DCSA 2.1 | DCSA 3.0 | PDF eBL |
|---|---|---|---|---|
| Issue on paper allowed when | `placeOfIssue` && `numberOfOriginalsWithoutCharges` ("Enter the place of issue and number of originals to issue on paper.") L82435-82443 | every party has `address.name` L83509-83516 | every party has `address.name` L85680-85687 | always L89552 |
| Issue electronically / attach to envelope | every party has a **platform company id** (`party.address.id`) → "Select all parties from the platform contacts to enable electronic issuing." | same | same | same L89555-89563 |
| PDF actions (download/print/review) | always | always | always | only if PDF uploaded ("Upload PDF to unlock this action") |
| Send into review | shipper (OS) has contact email | same | same | never |

### 2.6 Field lists per template

#### 2.6.1 Shared party block (all templates) — C_APP L77557-78008 (UI), L81398-81461 (schema e$), L81504-81717 (defaults/helpers)
Each entry of `documentParties[]`:

| Field | UI label | Validation |
|---|---|---|
| `partyFunction` | title of card | enum `W2` = OS, CN, SURRENDEREE, COW, COX, MS, N1, N2, NI, DDR, DDS, HE, SCO, BA, ENR (C_APP L110504) |
| `party.address` (contact picker) | "Contacts search" tab → company picker over **company contacts** + (flagged) **BDT external contacts**; or "Manual input" tab | picker maps `{name,id,street=address,postCode=postal_code,city,country=country_name}` (L77887-77896) |
| `party.address.name` | Company name * | min 1 "Enter party company name", trim, max 100 |
| `party.address.street` / `streetNumber` | Street / Street number | max 100 / 50 |
| `party.address.floor` | — | max 50 |
| `party.address.postCode` / `city` / `stateRegion` | Post code / City | 50 / 65 / 65 |
| `party.address.country` | Country * | min 1 "Enter country name", max 75 |
| `party.address.manualInput` | tab state | bool |
| `party.taxReference1` | Tax reference | max 20 |
| `party.partyName` | auto = company name (or contact name on save) | string |
| `party.partyContactDetails[0].name` | Person name * | min 1 "Enter party contact name", max 100 |
| `…phone` | Telephone | max 30 + libphonenumber validity "Please enter a valid phone number" (metadata embedded L78010ff) |
| `…email` | Email | email "Please enter a valid email", max 100 |
| (refine) | "Email or Telephone (at least one required)" | "You must enter either a phone number or email" |
| `isToBeNotified` | "Is to be notified" checkbox (notify-type parties get it on by default) | bool |
| `predefined` | non-removable predefined party | bool |
| `x-pdf-display[] {key,value}` | checkboxes choosing which address lines print on the PDF (Company name/Address/Post code/City/Country) — CargoX custom field (schema describe text C_APP L101667ff) | array |

Behaviour: the **issuer "MS" (Carrier / Document issuer)** is auto-inserted at index 0 from the logged-in user + own company (`/api/v3/companies/self/`) and cannot be edited via picker (C_APP L81620-81642, L77782-77805). Default parties: OS (Shipper) + CN (Consignee) predefined, N1 (Notify) optional (L81504-81552). eBL type changes auto-add/remove parties: `to order` / `to bearer` ⇒ remove empty N1; `to` ⇒ add N1; `to bearer` ⇒ remove CN (bearer eBL has no consignee) (L81574-81593). Party functions offered in "Add another party" exclude OS, MS, CN (if predefined) and, for `to bearer`, CN/COX/DDS (L81566-81572). BIMCO only offers N1 (L82410-82413). Warning on OS/CN manual input: "Bill of lading can only be issued on paper if the party info is entered manually." (L77565-77570). Surrenderee parties are stored separately under `x-surrenderees[]` with `documentPartiesIndex` (DCSA 2.1 L83406-83458; 3.0 L85601-85633). On save, the MS party becomes `issuingParty` (+ `partyContactDetails` for 3.0).

Party-function labels (C_APP L81952-81969; eX.ES L110506-110523): OS Shipper/Original shipper, CN Consignee, SURRENDEREE Surrenderee, COW Invoice payer on behalf of the consignor (shipper), COX Invoice payer on behalf of the consignee, MS Carrier/Document issuer, N1 Notify Party, N2 Second Notify Party, NI Other Notify Party, DDR Consignor's freight forwarder, DDS Consignee's freight forwarder, HE Carrier booking office (transportation office), SCO Service contract owner - Defined by DCSA, BA Booking Agency, ENR Envelope Receiver.

eBL type options (L81718-81734): value `to bearer` label "To order"(sic), `to order` label "To order of", `to` label "To" (straight consigned). Stored in DCSA docs as `x-eblType` and DCSA `isToOrder` (2.1: `isToOrder = eblType==="to order"` L82972; 3.0: `isToOrder = eblType!=="to"` L85157).

#### 2.6.2 BIMCO CONGENBILL 2016 (v0.1.0) — C_APP L82060-82911
* **General** (`tR`): eBL type* ; Bill of lading number* (`transportDocumentReference`, digits only, 1–20: "Enter a bill of lading number", "Bill of lading number too long (max 20 digits)", "Enter a valid bill of lading number (digits only)"); Place of issue (UN/LOCODE search, `{name,locode}` ↔ `{locationName, locationType:"UNLO", UNLocationCode}`); Number of originals (`numberOfOriginalsWithoutCharges`, int ≥0); "Freight payable as per charter party dated" (`dateOfVoyageCharterParty`, date); Freight advance amount (2 decimals) + currency (required if amount: "Please select currency"); Terms and conditions (read-only, max 20 000); **Signatures**: `signature.signingAs` ∈ MASTER/OWNER/AGENT/CHARTERER (required), if AGENT: `signingOnBehalf` ∈ MASTER/OWNER/CHARTERER*, `name`*, `agentName`* (L81949-82058, L82348-82381). Warning: "Place of issue and number of originals are required fields if the Bill of lading is being issued on paper."
* **Parties**: shared block, only N1 addable.
* **Transports** ("Transport plan"): Port of loading* / Port of discharge* (UN/LOCODE, "Select port of loading/discharge"), "Reference No." (`transports.carrierExportVoyageNumber`, 1–50)*, Vessel name* (≤35), **SCAC*** shown/required only if port of discharge locode starts with `US` (regex `^[A-Za-z]{2,4}$`, "Please enter valid SCAC code (2-4 letters)", stored uppercased) (L82497-82646, helper `f()` L77542-77544), Shipped on board date* (date).
* **Consignment**: repeatable items: Description of goods* (≤5 000), Is shipped on deck (bool) + Shipped on deck description (required if on deck), Weight (4 decimals) + unit KGM/LBR, Volume + unit MTQ/FTQ; either weight or volume required; unit required if value (L82682-82910).

#### 2.6.3 DCSA 2.1.0 — C_APP L82912-85086 (document root = DCSA 2.1 TransportDocument incl. `shippingInstruction`)
* **General** (`tQ`):

| Field (section) | Stored at | Label / rule |
|---|---|---|
| eblType | `x-eblType` | required |
| isShippedOnBoardType | `x-isShippedOnBoardType` + `shippingInstruction.isShippedOnBoardType` | "Is Shipped On Board Type"; toggling clears the other date |
| shippedOnBoardDate / receivedForShipmentDate | root | date (one of them) |
| carrierBookingReference | `shippingInstruction.carrierBookingReference` | 1–35* |
| shippingInstructionReference | `shippingInstruction.shippingInstructionReference` | 1–100* |
| transportDocumentReference | root | 1–20* ("Transport document reference") |
| declaredValue + declaredValueCurrency | root | number, currency ≤3 |
| placeOfIssue | root `{locationName, UNLocationCode}` | UN/LOCODE |
| carrierCodeListProvider | root | enum SMDG / NMFTA* |
| carrierCode | root | `^\S+$`, 1–4* |
| numberOfOriginalsWithCharges / numberOfCopiesWithCharges | `shippingInstruction.*` | int ≥1* |
| termsAndConditions | root | required ("Enter your terms and conditions") |
| references[] {type,value} | `shippingInstruction.references` | type ∈ FF, SI, PO, CR, AAO, ECR, CSI, BPR, BID, RUC, DUE, CER, AES (labels incl. "Registro Único del Contribuyente", "Declaração Única de Exportação", "Canadian Export Reporting System", "Automated Export System") (C_APP L101990-102040); value ≤100 |

* Also written automatically: `shippingInstruction.documentStatus="DRFT"` (default), `isElectronic=true`, `isToOrder`, `shippingInstructionCreatedDateTime/UpdatedDateTime`, `transportDocumentTypeCode:"BOL"` (L82943-82981).
* **Parties** (`tj`): shared block (DCSA party functions), stored in `shippingInstruction.documentParties` (+ `issuingParty`, `x-surrenderees`).
* **Transport**: Pre-carriage → Place of receipt; Main carriage → Vessel name* (≤35), Voyage number* (`carrierExportVoyageNumber` ≤50), Port of loading*, Planned departure date*, Port of discharge*, Planned arrival date*; On-carriage → Place of delivery; Transport handling → Receipt type at origin* & Delivery type at destination* (CY Container yard / SD Store door / CFS Container freight station), Cargo movement type at origin* & at destination* (FCL / LCL / BB Break bulk) (L84060-84276, enums L110490-110551). **Utilized transport equipment[]** (≥1): Container number* (`equipment.equipmentReference` 1–15), Container type* (`ISOEquipmentCode` 1–4, searchable list of ~60 ISO 6346 codes 20GP…L5GP, L81776-81838), Is shipper owned (then tare weight* + weight unit* KGM/LBR), Seals[] number* (1–15). Guard: "This container number is in use in one of the consignment items, so its editing is disabled." / "This equipment is in use in the consignment section, remove anyway?" (L83856-83948, L84377-84427). Saved as `transports:[{transportPlanStage:"MNC", transportPlanStageSequenceNumber:1, loadLocation, plannedDepartureDate, dischargeLocation, plannedArrivalDate}]` and `shipmentLocations:[{location, shipmentLocationTypeCode: PRE|POL|POD|PDE}]` (L84000-84034).
* **Consignment**: items[] → Description of goods*, HS Code* (≤10); cargo items[] → Equipment reference* (select from equipment; "NOTE: Add equipment on the transport step"), Number of packages* (int), Package code* (≤3), Weight* (>0) + unit, Volume* (>0) + unit (L83545-83735, L84549-84603). On save, weights/volumes are converted to **KGM/MTQ** and summed per consignment item and per container (`cargoGrossWeight`, `cargoGrossWeightUnit:"KGM"`) (L84437-84476; conversions `tC.fY` LBR→KGM, `tC.WS` FTQ→MTQ, module 5385 L102653-102701).
* **Charges**: Invoice payable at* (UN/LOCODE; the field is labelled "Place of issue" — label reuse, L84676); charge items[] → Charge type* (≤20), Payment term code* PRE/COL, Calculation basis* (≤50), Quantity*, Unit price*, Currency* (≤3); `currencyAmount = quantity × unitPrice` computed on save (L84618-84632, L84824-84862).

#### 2.6.4 DCSA 3.0.0 — C_APP L85087-88660 (root = DCSA 3.0 transport document; `transports` is an object)
* **General** (`t2`): eblType; isShippedOnBoardType; shippedOnBoardDate/receivedForShipmentDate; Shipping instructions reference* (`shippingInstructionsReference`, 1–100); Transport document reference* (1–20); Declared value + currency (`^[A-Z]{3}$`); Place of issue; Number of originals / copies (≥1, optional); Carrier code list provider* (SMDG/NMFTA); Carrier code* (≤4); Receipt type at origin*, Cargo movement type at origin*, Delivery type at destination*, Cargo movement type at destination* (moved here from transport in 3.0); Terms and conditions* (≤20 000); **Carrier clauses[]** (`carrierClause` ≤20 000 → saved as `carrierClauses: string[]`); **Customs references[]** {type ≤50, countryCode `^[A-Z]{2}$`, value ≤100}; **References[]** {type ≤3, value ≤100} (L85116-85595, L84864-85085). Auto: `documentStatus:"DRFT"`, `isElectronic`, `isToOrder`, `transportDocumentTypeCode:"BOL"`.
* **Parties** (`t5`): as above; root `documentParties`, `issuingParty`, `partyContactDetails`, `x-surrenderees`.
* **Transport**: Pre-carriage transportation mode (VESSEL/RAIL/TRUCK/BARGE) + Place of receipt (required if pre-carriage mode set: "Enter a place of receipt"); Vessel name* (≤35); Voyage number* (≤50); **Universal voyage reference*** (`universalExportVoyageReference`, regex `^\d{2}[0-9A-Z]{2}[NEWSR]$`, e.g. 1111N); Port of loading* + planned departure date*; Port of discharge* + planned arrival date*; On-carriage transportation mode + Place of delivery (required if mode); Onward inland routing (L87246-87578).
* **Equipment** (`utilizedTransportEquipments[]` ≥1): Container number* (≤11 here), Container type* (ISO code ≤4), Number of packages, Is shipper owned (+ Container weight/tare* + unit*), Is non-operating reefer (default true), **Active reefer settings** {temperatureSetpoint, temperatureUnit CEL/FAH, o2Setpoint, co2Setpoint, humiditySetpoint, airExchangeSetpoint, airExchangeUnit MQH/FQH, isVentilationOpen, isDrainholesOpen, isBulbMode, isColdTreatmentRequired, isControlledAtmosphereRequired}, **Seals[]** {number 1–15, source ≤5, type ≤5}, **References[]** {type ∈ FF/SI/SPO/CPO/CR/AAO/ECR/CSI/BPR/BID, value}, **Customs references[]** {type, countryCode (ISO country list), value} (L86776-87236, L87584-87936; enums module 4515 L96278-96315).
* **Consignment**: items[] → Description of goods* (≤5 000), Carrier booking reference* (1–35), HS codes[]* (each `^\d{6,10}$`, first required); cargo items[] → Container number* (select), Shipping marks (≤500, saved as array), Weight* (>0) + unit*, Volume + unit (unit required if volume), **Outer packaging** {Number of packages* (>0), Package code (`^[A-Z0-9]{2}$`, required unless dangerous goods), IMO packaging code (`^[A-Z0-9]{1,5}$`), Packaging description ≤100}, **Dangerous goods[]** {UN number (`^\d{4}$`) or NA number (`^\d{4}$`) — one required, Coded variant list (`^[0-3][0-9A-Z]{3}$`, "…format as supplied by Exis Technologies"), Proper shipping name* (≤250), Technical name (≤250), IMO class* (≤4), Subsidiary risk 1/2 (`^\d(\.\d)?$`), Packing group, flags isMarinePollutant / isLimitedQuantity / isExceptedQuantity / isSalvagePackings / isEmptyUncleanedResidue / isWaste / isHot / isCompetentAuthorityApprovalProvided (+ Competent authority approval ≤70 required if flagged), Segregation groups[] (1–2 chars), Gross weight {value, unit KGM/LBR}, Net weight {KGM/LBR}, Net explosive content {KGM/GRM}, Volume {MTQ/FTQ/LTR} (unit required when value), Inner packagings[] {quantity, material 1–100, description 1–100}} (UI L85710-86500; schema L88182-88377). Save computes per-item weight/volume totals (unit harmonisation to KGM/MTQ when mixed) and per-container `cargoGrossWeight` (L88001-88076).
* **Charges**: Invoice payable at; charge items[] → Charge name* (≤50), Payment term code (PRE/COL), Calculation basis* (≤50), Quantity*, Unit price*, Currency* (`^[A-Z]{3}$`); `currencyAmount` computed (L88385-88652).

#### 2.6.5 "PDF eBL" (v1.0.0) — C_APP L88655-89575
Upload an existing eBL PDF instead of structured data. **General**: eBL type*, **EBL document in PDF format*** ("Choose EBL PDF", accept `.pdf`, MIME must be `application/pdf` else "Invalid file type / Please upload a PDF file"; read with FileReader → base64 without prefix → `PATCH structured-documents/<id>/ {original_pdf:{name, content}}`; error "Problem uploading PDF / Failed to convert PDF to base64") (L88655-88767), Transport document reference* (≤20), Transport plan: Vessel name (≤35), Voyage number (≤50), Port of loading, Port of discharge (optional). Saved flag `isPdfUploaded`. **Parties**: reduced functions OS Original shipper, CN Consignee, MS Document issuer, N1/N2/NI (L89156-89167). No "Send to review" (hidden for this strategy, L90678).

### 2.7 Editor mechanics (C_APP L77500-77541, L89600-90440)
* One react-hook-form instance per section (`mode:"onTouched"`, zod resolver from `section.getSchema()`); the section's values are derived from the whole document via `mapToSection` and written back with `mapToDocument` into a jotai atom holding the full JSON (`u.sd`) (L77510-77541, L90115-90140, L123295-123303).
* **Autosave**: 1 s after the last edit, `PATCH /api/v3/structured-documents/<id>/ {content:<json>}`; header chip "Saving in progress ..." → "Document saved" (5 s) ; error toast "The document could not be saved" (L88677-88710, L89879-89913). Title rename saves `{name}` (L88795-88852).
* **Step status**: every section schema is `parse`d against the current document to mark steps `complete`/`error` (stepper with touched/completed sets, L89638-89662, L90170-90236). "Next step"/"Back" run section validation (`trigger`) before navigating (`/documents/<id>/<slug>`, shallow routing).
* Right-hand **live PDF preview** panel (states hidden / normal 40–50 vw / fullScreen), re-rendered on every sync; if the pdf-data contains `amendment_instructions`, a second tab "Amendment instructions" shows them (L89757-89878).
* Analytics events `category:"document-creation"` actions: `section-click`, `previous-step-click`, `next-step-click`, `title-rename`, `close-editor-click`, `issue-on-paper-click`, `issue-and-transfer-click`, `amend-and-transfer-click`, `transfer-click`, `download-click`, `print-click` (L89971-90669).

### 2.8 Issue / transfer / amend (blockchain signing) — C_APP L17900-18440, L31000-32654 (module 2281, bundles **ethers v6**)
Preview page buttons (C_APP L89917-90063): **Issue on paper** (enabled when strategy allows), **Issue electronically** ("smart-contract" icon; requires all parties from platform contacts), **Amend and transfer** (when amending; blocked while `ACCEPT_SURRENDER_FOR_AMENDMENT` pending: "Wait for the pending blockchain transaction to finish."), **Transfer** (issued, not in escrow, not yet transferred, not paper). Query `?show=transfer` opens the transfer dialog directly (from list).
Dialog = stepper `Pre-step → Review → Prepare your blockchain key → Sign & …` (L31541-31547, L32263-32444):
1. *Pre-step* (issue): **Document signee** select (users from `GET /api/v3/companies/<id>/users/signature-delegations/` — sign on behalf of another user), checkbox "Automatically transfer the document to the selected party after the signing is completed", **Transfer to** company picker (defaults to the shipper OS, includes external contacts) (L31609-31677).
2. *Review*: summary, "Documents to sign and issue", price line "You will pay: 0.00 𝕌" (units) (L31679-31727).
3. *Prepare your blockchain key*: list of the user's confirmed keys `GET /api/v3/companies/<c>/users/<u>/blockchain-key/list/` filtered to `transactionConfirmed && type ∈ {keystore, privatekey}` (L17995-18012). Key types known to the UI: unknown, oauth, password, verification_code, external, trezor, ledger, bcvault, metamask, keystore ("Blockchain key" JSON file + password), keystore_code, mnemonic, privatekey, cargox ("stored securely by CargoX") (L18259-18301). Keystore: "Choose blockchain key file and enter its password" (decrypt JSON keystore; errors "Wrong combination of blockchain key and password.", "You have unlocked a wrong blockchain key…"); Private key: paste (errors "Invalid private key", "This private key is not associated with your account.") (L31105-31369). Checkbox **userAgreement**: "I understand that once I sign this transaction, the transfer of documents is final and cannot be reverted." (L18210-18213).
4. *Sign*: 
   * Issue: `POST /api/v3/ebl/generate-signing-hash/?structured_document_id=<id> {ethereum_address, operation: ISSUE_EBL|ISSUE_AND_TRANSFER_EBL, transfer_to_id?}` → `{hash, …}` → `wallet.signMessage(hash)` (EIP-191 personal_sign) → `POST /api/v3/ebl/issue/?structured_document_id=<id> {...hashResponse, signature, operation, signed_for_id}` (L31844-31881).
   * Issue on paper: `POST /api/v3/ebl/issue-on-paper/?structured_document_id=<id> {signed_for_id}` — no signature (L31884-31903).
   * Amend & transfer: generate-signing-hash with `operation:"AMEND_AND_TRANSFER"` → sign → `POST /api/v3/ebl/amend/` (L31908-31937). Pre-check `GET /api/v3/structured-documents/<id>/requestor-party-changed-check/` → `{requestor_changed}`; if true: "The requestor party was changed during the amendment process. Are you sure you want to send it anyway?" and "By amending & transferring the eBL you will void the original and make updates on the new eBL that will be sent to the requestor." (L31760-31784).
   * Transfer: `POST /api/v3/ebl/generate-transfer-hash/ {ethereum_address, operation: to bearer ? TRANSFER_POSSESSION_AND_TITLE : TRANSFER_POSSESSION, transfer_to_id}` → sign → `POST /api/v3/ebl/transfer/ {..., signature, transfer_to_id}` (L32150-32181). UI text "You are about to transfer {possession | possession and title} of the document below".
5. Progress steps "Signing transaction" → "Issuing electronically …" → "Sending transactions to blockchain"; then the page **polls** the document every second (max 10) until `ebl_document.pending_transaction_type === null` (L32600-32630) and polls pdf-data until `pdf` is present (L95326-95348). Result page titles: "Document is issued electronically / issued and transferred / amended and transferred / transferred / issued on paper" (L90495-90605). Failures also arrive as notifications (types 15-22, §5.9).

### 2.9 PDF rendering (client-side) — C_APP L92546-95430 (module 4341), L96463-96678 (4654), L108069-108130 (6849), L112669-121233 (pdf-lib)
* Data: `GET /api/v3/ebl/pdf-data/?structured_document_id=<id>` mapped by `eI` (L95224-95300) to: `transportDocument` (the DCSA/BIMCO JSON), `carrierInfo {name, street, city, postCode, country}`, `endorsements[] {targetCompanyName, sourceCompanyName, createdAt, fullName}`, `issuedOnPaperInfo`/`issuedElectronicallyInfo {issuerCompanyName, issuedAt, issuedByName, signedByName}`, `requestSwitchToPaperInfo`, `switchedToPaperInfo`, `watermark` (`NO_WATERMARK`, `COPY`, others), `carrierLogo`, `showAdditionalFields`, `pdfRenderingStrategy`, `amendmentInstructions`, `pdf` (base64, PDF-eBL only), `documentHash`, `etherlinkScan`, `auditLogs[]` (action, actionDisplay, performer/company, blockchainRecordUrl, document{…type{blockchainSupport,color,name,shortName}}, recipient, timestamps).
* Renderer: **@react-pdf/renderer** (bundled with fontkit/yoga, module 2955; `i.TO` = PDFViewer iframe, `i.x8` = `pdf()` → `toBlob()`), font **Roboto**. One React-PDF document per strategy: `dcsa-2.1.0-default`, `dcsa-3.0.0-default`, `bimco-congenbill-2016-0.1.0-default`; `pdf-ebl-1.0.0-default` shows the uploaded PDF in an `<iframe src="blob…#toolbar=0">` ("PDF EBL not uploaded yet") (L95370-95428, L108105-108122). Unknown → "PDF document for strategy not implemented!".
* Layout strings (DCSA/BIMCO forms): "B/L No.", "Booking No./Carrier ref.", "Shipper", "Consignee", "Notify party", "Vessel", "Voyage No.", "Port of loading / planned departure date", "Port of discharge / planned arrival date", "Place of receipt", "Place of delivery", "Precarried by", "On carriage by", "Onward inland routing", "Receipt / Delivery type", "Origin / Delivery movement type", "Container number", "Container type", "Seal numbers", "Tare weight", "Is shipper owned", "Gross cargo weight/volume", "Quantity/Number & kind of packages/pieces/Other marks & numbers", "Shipper's description of goods", "Particulars declared by Shipper but not acknowledged by the Carrier", "Weight, measure, quality, quantity, condition, contents and value unknown.", "Charge type/name", "Calculation basis", "Unit price", "Prepaid", "Collect", "Payable at", "Totals", "Declared value / currency", "Number of originals / copies", "Place and date of issue", "Carrier clauses signature", "Signed for and on behalf of", "Export/Import/SVC References", "Additional fields", "non-negotiable unless consigned to order", "Carrier not responsible for failure to notify", "FOR CONDITIONS OF CARRIAGE SEE PAGE 2", BIMCO "Freight payable as per CHARTER PARTY dated", "FREIGHT ADVANCE Received on account of freight" (string inventory of L92546-95430).
* Stamps (module C_APP L105800-105860): endorsement chain lines "Endorsed to {target} by {source} on {date}", "Blank endorsement by …", "Signed by {fullName} from {company} on {date}"; electronic issuance notice "Issued electronically, not valid on paper" or "Issued electronically on the CargoX platform on …, requested to switch to paper by … and switched to paper by …"; paper issuance "Signed …" block. Watermark overlay unless `NO_WATERMARK` (or `COPY` when `hideCopyWatermark`).
* **pdf-lib** post-processing `ov(pdf, watermarkPdf?, appendixPdf?)` (C_APP L121200-121233): loads the rendered PDF, tiles a watermark page over every page, and can merge the last page with extra pages (appendix) into one tall page; `saveAsBase64({dataUri:true})`.
* Download: filename via helper (`WP(title, isDraft, "pdf", version)`), object URL + synthetic click; Print: hidden iframe `#cargox-printing-iframe` + `contentWindow.print()` (C_APP L96478-96677). Errors: "There was a problem fetching the document.", "There was a problem preparing the document for printing."

### 2.10 Other document actions
* **Send to review**: `POST /api/v3/structured-documents/<id>/send-to-review/` — emails the draft to the shipper (OS) contact ("The draft of the eBL was sent to the shipper for review."; requires OS email) (C_APP L96535-96627).
* **Duplicate**: `POST …/<id>/duplicate/` → navigate to new id (C_123 L1215-1245).
* **Archive / Unarchive**: `PATCH …/<id>/archive/` / `PATCH …/<id>/unarchive/`.
* **Not present** (checked by string search over C_APP): Incoterms fields (0 hits for "incoterm"), commercial invoice / packing list / certificate-of-origin templates, and supporting-document attachments inside a structured document. "Attach" in this app means *attaching the SD to an envelope*; the generic "Upload file / Choose file / File list is currently empty." strings come from the shared UI kit. (Incoterms appear only as helper texts of MPCI monetary-amount codes, F_899 L3351, L3663.)
* **Attach to envelope**: `POST …/<id>/attach-to-envelope/` → response `deeplink_url` (main app envelope composer with this SD attached) → full navigation (C_123 L2333-2371). **This is the hand-off into the main app's envelope (BDT) flow** (inferred: the deeplink lands in the Vue app which composes/sends an envelope containing the generated eBL PDF/record; the Next app itself never creates envelopes).

### 2.11 API endpoints used by create (Orval-style generated client, module 8620, C_APP L121589-122445)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v3/companies/{id}/` (`self`) | own company (logo, verified_bank, verified_dnb, security settings) |
| GET | `/api/v3/companies/{c}/users/{u}/` | user (roles, security_settings.idle_session_timeout) |
| GET | `/api/v3/companies/{c}/users/{u}/blockchain-key/list/` | signing keys |
| GET | `/api/v3/companies/{c}/users/signature-delegations/` | "sign on behalf" users |
| GET | `/api/v3/companies/{c}/contacts/list/` | company contacts (`company_tickers`) |
| GET | `/api/v3/external-contacts/bdt/` | external (other-platform) contacts, flags `enax1462_external_contacts` & `kbs_1614_bdt_external_contacts` |
| GET | `/api/v3/top-bar-notification/list/` | banner notifications |
| POST | `/api/v3/jwt-token/create/`, `/api/v3/jwt-token/blacklist/`, `/api/v3/jwt-token/refresh/` | auth (see §5.2) |
| POST | `/api/v3/tfa/request/email/{loginType}/`, `/api/v3/tfa/request/sms/{loginType}/` | 2FA code |
| GET/POST | `/api/v3/structured-documents/` | list / create |
| GET/PATCH | `/api/v3/structured-documents/{id}/` | load / autosave (`content`, `name`, `original_pdf`) |
| PATCH | `…/{id}/archive/`, `…/{id}/unarchive/` | |
| POST | `…/{id}/duplicate/`, `…/{id}/send-to-review/`, `…/{id}/attach-to-envelope/` | |
| GET | `…/{id}/requestor-party-changed-check/` | amendment guard |
| GET | `/api/v3/structured-documents/templates/` | templates |
| POST | `/api/v3/ebl/generate-signing-hash/`, `/api/v3/ebl/generate-transfer-hash/` | hashes to sign |
| POST | `/api/v3/ebl/issue/`, `/api/v3/ebl/issue-on-paper/`, `/api/v3/ebl/amend/`, `/api/v3/ebl/transfer/` | submit signed ops (query `structured_document_id`) |
| GET | `/api/v3/ebl/pdf-data/` | PDF data |
| GET | `/api/v3/feature-flags/` | flags (public) |
| GET | `/api/v3/media-files/{id}/image/` | template/company icons |
| GET | `/api/v3/location/unlocode/?search_simple_query_string=<q>*&limit=20&offset=0&locationFunction=<0-7,B>` | UN/LOCODE search (functions UNSPECIFIED 0, PORT 1, RAIL 2, ROAD 3, AIRPORT 4, POSTAL 5, MULTIMODAL 6, FIXED 7, BORDER_CROSSING B) (C_APP L81873-81913) |
| GET/POST | `/api/notifications/`, `/api/notifications/unread-count/`, `/api/notifications/{id}/seen/`, `/api/notifications/seen-all/` | bell |
| GET | `/api/subscriptions/plans/`, `/api/subscriptions/current-subscription/`, `/api/units/`, `/api/user/` | header widgets |
| WS | `wss://<host>/ws/stream` | realtime (§5.5) |

### 2.12 create. vs docs. — same codebase, older/legacy deployment
Evidence:
* Identical page map (both build manifests list `/documents`, `/documents/archive`, `/documents/search`, `/documents/[id]`, `/documents/[id]/attach`, `/documents/[id]/[section]`), identical title "CargoX Documents App", identical `appConfig` (envelopesUrl, filingsUrl, matomo site 5, cookie base) and same Sentry project `/api/10/` in both CSPs.
* Same four templates / section slugs (D_APP L8906-16266 slugs; L16411-16420 form strategies; L65575-65608 rendering strategies) and same eBL endpoints (`/api/v3/ebl/*` present in D_APP, e.g. L3723).
* **Differences = version drift**: docs is Next **16.2.6 / React 19.2.6** vs create **16.3.0 / 19.2.8** (version strings in `main-*.js` / `framework-*.js`); docs uses the older per-company notification API (`/api/v3/companies/{c}/users/{u}/notifications/list/`, `…/clear-all/`, `…/{id}/seen/`, `/api/v3/companies/{c}/units/`) while create uses `/api/notifications/*`, `/api/units/`, `/api/user/`, `/api/subscriptions/*` (diff of API path sets); docs lacks BDT external contacts; docs strings are partly hard-coded English (keystore labels at D_APP L76612-76615 vs i18n ids in create) → 593 vs 654 catalog entries; docs has an extra "Special T&C" footer link (D_369 L2373) and "Get full access"; docs env uses `documentsUrl: DOCUMENTS_CLIENT_URL` (D_APP L19748-19750) and app name "docs"/"documents", create uses `documentCreatorUrl: DOCUMENT_CREATOR_CLIENT_URL` and "document-creator".
* The current main app only routes `document-creator-redirect`, `filings-redirect`, `settings-redirect`, `documents-redirect` (M_APP L3024-3035, L3727) — there is **no `docs-redirect`**, and env.js points `VUE_APP_DOCUMENT_CREATOR_APP_URL` to `https://create.cargox.digital/`.
* Conclusion **(inferred)**: docs.cargox.digital is the **previous hostname/deployment of the same "Documents App"**, left running on an older build after the product was renamed "Document Creator" and moved to create.cargox.digital (not a separate tenant/white-label: same Matomo site, same Sentry project, same API).

---

## 3. Filings app — `filings.cargox.digital`

### 3.1 Country / authority model and routing
Routes (build manifest `filings/_next__static__s_f_BfKfRgIvLXPPkhON____buildManifest.js.pretty`):

| Route | Component | Notes |
|---|---|---|
| `/` | "Quick overview" dashboard (F_IDX module 4131 L240-603) | tabs per service |
| `/[country]/mpci/home` | MPCI onboarding/landing (F_HOME L8-437) | option "Always open this page on login" (localStorage key `open-mpci-homepage-on-login`, F_HOME L161-165) |
| `/[country]/[authority]` | `authority==="mpci"` → MPCI list (F_786 5166) else ADC list (F_786 7965) | query `state[]`, `searchText` |
| `/[country]/[authority]/search` | same components as above (search via header box → `?searchText=`) | "Search all filings" (F_998 L9312-9331) |
| `/[country]/[authority]/new` | ADC "request filing number" form (F_NEW L166-533) | only if company has `adc_crn`, else 404 view |
| `/[country]/[authority]/[id]` | `mpci` → MPCI filing editor (F_998 `vF`), else ADC filing detail (import vs export variant) (F_ID L2356-2395) | |
| `/404` | Not found | |

Route params parsed by F_APP L289-307: `country`, `authority` (lower-case path segments), `id`, `states` (from repeated `state` query), `searchText`.

Implemented **country/authority pairs**: `ae/mpci` (UAE NAIC Maritime Preload Cargo Information) and `ae/adc` (Abu Dhabi Customs import/export declarations). The navigation list comes from `GET /api/filings/available/` → `[{country:{code,name}, authorities:[{code,name}]}]` and is rendered as "Filing services" with flag + authority code (F_998 L9345-9470, L10130-10200). Flag icons exist only for `eg` and `ae` (F_APP L2476-2495: `case "eg"`, `case "ae"`, assets `ae.de290198….svg`, `eg.2039b887….svg`) → the app is built to host **Egypt** too, but no Egypt authority UI exists in this build (inferred: Egypt ACI filing is still done in the main app's envelope flow; the settings plan copy says "Usage of ACI Egypt, UAE MPCI, ADC, HMM eBL", S_…subscriptions-overview L58).

Company attributes that gate features: `adc_crn` (ADC Customer Registration Number; its first letter `C` ⇒ the company is an agent/broker that must pick importer/exporter from its registration codes, F_NEW L183), `filings_mpci_identifier` (MPCI ID), `country` (`AE` ⇒ UAE importer side of ADC) (F_IDX L550-580; F_998 L9661, L9836).

### 3.2 Dashboard, statistics and export (F_IDX)
* Tabs: **ADC Import** (always), **ADC Export** (if `adc_crn`), **MPCI** (if `filings_mpci_identifier`) (F_IDX L550-597).
* Per service: `GET /api/filings/statistics/?service=<adc_import|adc_export|mpci>` → `{previousDay, previousWeek, previousMonth: {all, completed, incomplete}, lastTwelveMonths:[{month, count}]}` rendered as three cards ("Yesterday", "Last week", "Last month": Total / Completed / Not completed) and a 12-month bar chart ("Completed filings in last 12 months", pure CSS bars, height = count/max×290 px) (F_IDX L250-293, L425-546).
* CSV export per card: `GET /api/filings/statistics/export/?service=&interval=<previous_day|previous_week|previous_month>` (`responseType: blob`) → file `<service>-<interval>-<ISO timestamp>.csv` (F_IDX L430-455; F_APP L18925-18931).
* Below: "Not completed filings" for ADC (`GET /api/filings/adc/filings/?declarationTypes=[…]&excludeStates=[COMPLETED]`; import types = TRANSIT_IN, TEMPORARY_IMPORT, IMPORT; export = RE_EXPORT, EXPORT, TRANSIT_OUT, RE_EXPORT_MAQASA) or "Latest active filings" for MPCI (`GET /api/filings/ae/mpci/filings/?excludeStates=[SUBMISSION_SUCCESSFUL]`) (F_IDX L299-420).

### 3.3 UAE MPCI (NAIC) — `/ae/mpci`
#### 3.3.1 Onboarding (`/ae/mpci/home`, F_HOME)
* Intro: "As of July 2025, the UAE Federal Authority for identity, citizenship, customs and ports security - National Advance Information Center (NAIC) made the Maritime Preload Cargo Information (MPCI) mandatory…"; value props: "NAIC certified service provider", "AI assistance for speed" (link to subscription plans), "API integration ready" ("Comming soon"). News item dated "Mar 11, 2025" linking `cargox.io/content-hub/cargox-first-certified-uae-mpci-provider` (F_HOME L199-431).
* "Start filing in 3 steps": (1) **Apply for UAE MPCI ID** → `https://naic.icp.gov.ae/portal/registration/landing` (F_899 L8293); (2) **Save your UAE MPCI ID** form: `identifier` (exactly 7 chars) + **Operator type** ∈ FREIGHT_FORWARDER "Freight forwarder", FREIGHT_FORWARDER_AGENT, NVOCC, SHIPPING_LINE, SHIPPING_AGENT (F_HOME L130-139; F_899 L185-195) → `POST /api/filings/ae/mpci/connect/ {identifier, operatorType}`; current value from `GET /api/filings/ae/mpci/connect/`; (3) **Submit filing** → `/ae/mpci/`. Help: `https://cargox.help/hc/en-us/articles/30862964078865-How-to-file-a-UAE-MPCI-filing` (F_899 L8294).

#### 3.3.2 List & statuses
* List `GET /api/filings/ae/mpci/filings/?searchString&limit&offset&inStates[]` (F_786 L264-355), re-fetched on websocket `mpci_message_recieved`.
* Sidebar filters (F_998 L9860-10060) = high-level states: All, Draft (DRAFTED), Submitted, Submission successful, Additional info needed, Pending sub-filing, Load, Load with warning, Do not load, Canceled, Expired (enum `_86`/`OO4`: DRAFTED, SUBMITTED, SUBMISSION_SUCCESSFUL, SUBMISSION_REJECTED, ADDITIONAL_INFO_NEEDED, PENDING_SUB_FILING, LOAD, LOAD_WITH_WARNING, DO_NOT_LOAD, CANCELED, EXPIRED — F_APP L17785-17810). "New" creates a filing (`POST /api/filings/ae/mpci/filings/`) and opens it (F_998 L9885-9895).
* Card badge uses the fine-grained message state (F_998 L215-310): FILING_CREATED "Draft"; *_SENT (SUB/CHG/RIJ/RIR/SPL/SWB/CXL) "Submitted"; SUB_REJECTED "Submission rejected"; SUB/SWB/CHG/RIJ/RIR/SPL_ACKNOWLEDGED "Submission successful"; ASSESSED_RFI "Additional information needed"; ASSESSED_PSF "Pending Sub-filing"; ASSESSED_ACT "Load"; ASSESSED_ACW "Load (i)"; ASSESSED_DNL "Do not load"; CXL_ACKNOWLEDGED "Canceled"; ASSESSED_EXP "Expired"; extra badge "Delegated filing". Card fields: Filing number, Filed by, Shipment type, Submitted on; name placeholder "Your MPCI filing name" / "Untitled MPCI filing"; delete with confirm (only in FILING_CREATED).
* Action/event vocabulary (F_899 L8285): CREATE_FILING, EDIT, DELETE_FILING, SEND_SUB, SEND_RIR, SEND_RIJ, SEND_CHG, SEND_CXL, SEND_SPL, SEND_SWB, REJECT_SUB, REJECT_UPDATE, ACKNOWLEDGE_SUB/RIR/RIJ/SPL/SWB/CXL/CHG, ASSESS_ACT, ASSESS_ACW, ASSESS_RFI, ASSESS_DNL, ASSESS_PSF, ASSESS_EXP. Audit-log texts (F_998 L620-672) e.g. "Filing {n} submitted.", "Additional information needed for filing {n}.", "Document assessment for filing {n} is held until all associated house B/Ls are submitted." (PSF), "Assessment … completed with warning." (ACW); each entry can link "View blockchain record" (F_998 L688-697).
* Shipment/processing types: 23 Import, 24 Transit, 28 Transshipment, 165 Freight Remaining On Board (mapping to IMPORT/TRANSIT/TRANS_SHIPMENT/FREIGHT_REMAINING_ON_BOARD, F_899 L8287-8292); only SHIPPING_LINE/SHIPPING_AGENT may choose 28/165 (F_899 L2574-2585).

#### 3.3.3 The MPCI filing form = UN/EDIFACT CUSCAR-style message modelled in zod
The form schema is built by `e9({isForeignFreightForwarder, operatorType, mpciIdentifier})` (F_899 L548-2530) — every field carries `.meta({description, meta:{elementName, tag, composite, segment, businessRules}})` naming the **EDIFACT segment group / segment / composite / data element** it maps to (BGM 1001/1225, DTM 2380, FTX 4451/4440, TDT 8028/3127/8213/8212/8453/8281/7041/7040, LOC 3227/3225/3224/3222, RFF 1153/1154, NAD 3035/3039/1131/3036/3042/3164/3207, GEI 7365/7364, EQD 8260/8155/8154/8169, TSR 7273/7085, MEA 6313/6314/6411, SEL 9308/9303/9302/4525, TMP 6245/6246, CNT 6066, MOA 5025/5004/6345, CPI 5237/4237, CTA 3413/3412, COM 3155/3148, GID 7224/7065/7064/7233, HAN 4079/4078, SGP 8260/7224, DGS 8351/8078/7124/7088/7106/8339, PCI 4233/7102, CST 7361). This strongly suggests CargoX converts the JSON to an EDIFACT CUSCAR (or NAIC's EDIFACT-derived JSON) on `POST …/convert/` (inferred from the `convert` endpoint + metadata).

Generated field table (162 schema nodes, extracted with a TypeScript-AST script over F_899; `…` = truncated):

| L (F_899) | Field path | zod type / constraints | EDIFACT segment · composite · tag | Element name | Description (CargoX meta) | Business rules (CargoX meta) |
|---|---|---|---|---|---|---|
| 556 | `beginningOfMessage.documentNameCode` | enum(r=[704,705,714,716], {…}) | 00020 BGM C002 1001 | Document name code | Define further consolidation based on operator type. |  |
| 568 | `beginningOfMessage.documentIdentification.messageFunction` | enum(A=[9,1], {…}) | 00020 BGM C106 1225 | Message function codes | Update or initial filing | Must be 1 if action is SEND_CXL, 9 otherwise |
| 582 | `billOfLadingIssueDate` | preprocess(…).nullish() | 00030 DTM C507 2380 | Date or time or period text | BL issue date |  |
| 599 | `delegatorIdentifier` | string().max(7).nullish() |  |  | MPCI identifier for delegator, required if filing is delegated. | Delegator identifier (delegatorIdentifier) should not be the same as your company mpci identifier |
| 605 | `shippingLineIdentifier` | string().min(7).max(7).nullish() |  |  | MPCI identfier for the shipping line, required if operator is shipping agent. | Field shippingLineIdentifier is mandatory in case if filer operator type is SHIPPING_AGENT. |
| 612 | `updateFiling.textSubjectCodeQualifier` | enum(F=[CHG,RIR,SPL,SWB,RIJ,CXL], {…}) | 00150 FTX 4451 | Text subject code qualifier | Update action |  |
| 622 | `updateFiling.freeText` | object(…).array(…).max(1) | 00150 FTX C108 4440 | Free text | Reason or notes for update |  |
| 646 | `voyageDetails` | nullish() | SG4 00160 |  | Vessel, ports, times. Required if operator type is shipping line or shipping agent. |  |
| 646 | `voyageDetails` | object(…) | SG4 |  | Details of the voyage calling at the first  UAE seaport. Required for shipping line-issued bills of lading (b… |  |
| 647 | `voyageDetails.transportInformation` | object(…).superRefine(fn) | SG4 00170 TDT |  | Transport information |  |
| 648 | `voyageDetails.transportInformation.meansOfTransportJourneyIdentifier` | string({…}).min(1).max(17) | SG4 00170 TDT 8028 | Means of transport journey identifier | Voyage number |  |
| 658 | `voyageDetails.transportInformation.carrierIdentifier` | string().min(1).max(3).nullish() | SG4 00170 TDT C040 3127 | Carrier identifier | Operating Shipping Line’s 3-character SMDG code. |  |
| 667 | `voyageDetails.transportInformation.carrierIdentifierToggle` | boolean().default(!1) |  |  | If set to true of carrierIdentifierFreeText will be used instead of carrierIdentifier. |  |
| 670 | `voyageDetails.transportInformation.carrierIdentifierFreeText` | nullish() | SG4 00170 TDT C040 3127 | Carrier identifier | Free text English description for referenced carrier identifier. Use only if SMDG code is not available for c… |  |
| 679 | `voyageDetails.transportInformation.transportMeansIdentificationNameIdentifier` | string({…}).min(7).max(7).refine(fn) | SG4 00170 TDT C222 8213 | Transport means identification name identifi… | Vessel’s 7-digit IMO number without the IMO prefix. | Should be vessel's 7-digit IMO number without the IMO prefix. |
| 699 | `voyageDetails.transportInformation.transportMeansIdentificationName` | string({…}).min(1, {…}).max(70) | SG4 00170 TDT C222 8212 | Transport means identification name | Vessel name |  |
| 712 | `voyageDetails.transportInformation.transportMeansNationalityCode` | enum(K=[AF,AX,AL,DZ,AS,AD,AO,AI,AQ,AG,AR,AM,AW,AU,AT,AZ,BS,BH,BD,BB,…… | SG4 00170 TDT C222 8453 | Transport means nationality code | Vessel flag using ISO 3166-1 two alpha country code. |  |
| 721 | `voyageDetails.transportInformation.transportMeansOwnershipIndicatorCode` | enum(z=[1,2,3]).nullish() | SG4 00170 TDT 8281 | Transport means ownership indicator code | Transport means ownership indicator code |  |
| 729 | `voyageDetails.transportInformation.powerTypeCode` | enum(Q=[1,2,3,4,5,6,7,8,9]).nullish() | SG4 00170 TDT C003 7041 | Power type code | Power type. |  |
| 738 | `voyageDetails.transportInformation.powerTypeDescription` | string().max(17).nullish() | SG4 00170 TDT C003 7040 | Power type code | Power type description. |  |
| 767 | `voyageDetails.departureAndArrivalPorts` | object(…) | SG4 00180 LOC |  | Seaports of departure and arrival. |  |
| 768 | `voyageDetails.departureAndArrivalPorts.portOfDeparture` | object(…) | SG4 00180 LOC C517 3225 | Location identifier | Vessel’s last foreign port of departure before arrival at the first UAE port. |  |
| 769 | `voyageDetails.departureAndArrivalPorts.portOfDeparture.locode` | eH().nullish() |  |  | United Nations Code for Trade and Transport Locations |  |
| 772 | `voyageDetails.departureAndArrivalPorts.portOfDeparture.name` | eH().nullish() |  |  | Country name. |  |
| 775 | `voyageDetails.departureAndArrivalPorts.portOfDeparture.country_code` | eH().nullish() |  |  | ISO 3166-1 Two character country code. |  |
| 789 | `voyageDetails.departureAndArrivalPorts.portOfArrival` | object(…) | SG4 00180 LOC C517 3225 | Location identifier | Vessel’s first UAE port of arrival. |  |
| 790 | `voyageDetails.departureAndArrivalPorts.portOfArrival.locode` | eH().nullish() |  |  | United Nations Code for Trade and Transport Locations |  |
| 793 | `voyageDetails.departureAndArrivalPorts.portOfArrival.name` | string().nullish() |  |  | Country name. |  |
| 796 | `voyageDetails.departureAndArrivalPorts.portOfArrival.country_code` | eH().nullish() |  |  | ISO 3166-1 Two character country code. |  |
| 816 | `voyageDetails.timeOfArrivalAndDepartures` | object(…).refine(fn).refine(fn) |  |  |  | The estimated (voyageDetails.timeOfArrivalAndDepartures.estimatedTimeOfDeparture) and actual time of departure (voyageDetails.timeOfArrivalAndDepartures.actualTimeOfDepa… |
| 817 | `voyageDetails.timeOfArrivalAndDepartures.estimatedTimeOfArrival` | preprocess(…) | SG4 00190 DTM C507 2380 | Date or time or period text | Vessel’s Estimated Time of Arrival (ETA) at the first UAE seaport. The estimated and actual time of departure… |  |
| 828 | `voyageDetails.timeOfArrivalAndDepartures.estimatedTimeOfDeparture` | preprocess(…).nullish() | SG4 00190 DTM C507 2380 | Date or time or period text | Vessel’s Estimated Time of Departure (ETD) at the last foreign port before arriving at the first UAE port. |  |
| 837 | `voyageDetails.timeOfArrivalAndDepartures.actualTimeOfDeparture` | preprocess(…).nullish() | SG4 00190 DTM C507 2380 | Date or time or period text | Actual Time of Departure (ATD) at the last foreign port before arriving at the first UAE port. |  |
| 878 | `shippedOnBoardDate` | preprocess(…).nullish() | 00030 DTM C507 2380 | Date or time or period text | On‑board date | Field shippedOnBoardDate must be set to a later date then the date of billOfLadingIssueDate. |
| 888 | `blIdentifiers` |  | SG1 00060 |  | Bill of Lading number and associated bill numbers. |  |
| 889 | `blIdentifiers.houseBLNumber` | min(1, {…}).max(70) | SG1 00070 RFF C506 1154 | Reference identifier | House bill of lading number |  |
| 900 | `blIdentifiers.originalBLNumber` | max(70).nullish() | SG1 00070 RFF C506 1154 | Reference identifier | Original bill of lading number. Reference the original bill of lading if the bill is issued for the split car… |  |
| 909 | `blIdentifiers.parentBLNumber` | max(70).nullish() | SG1 00070 RFF C506 1154 | Reference identifier | Parent bill of lading number. Either a house bill for consolidated cargo or a master bill for direct shipment… | In case if filer operator type is 'FREIGHT_FORWARDER', 'NVOCC' or 'FREIGHT_FORWARDER_AGENT' field blIdentifiers.parentBLNumber is mandatory - either field blIdentifiers.… |
| 919 | `blIdentifiers.mpciPartyId` | max(35).nullish() | SG2 00100 NAD C082 3039 | Party identifier | MPCI party id. This is MPCI ID of the party that issued the parent bill of lading (house or master). Required… | Mandatory in case if filer operator type is 'FREIGHT_FORWARDER', 'NVOCC' or 'FREIGHT_FORWARDER_AGENT' and (blIdentifiers.mpciPartyIdToggle -> false) |
| 929 | `blIdentifiers.mpciPartyIdToggle` | boolean().default(!1) |  |  | Toggles which value will be used, if set to true mpciPartyId will be used, otherwise mpciPartyIdText |  |
| 932 | `blIdentifiers.mpciPartyIdText` | max(256).nullish() | SG2 00100 NAD C082 3039 | Party identifier | MPCI party text if MPCI id cannot be provided. Required for NVOCC, Freight forwarders or Freight forwarder ag… | Mandatory in case if filer operator type is 'FREIGHT_FORWARDER', 'NVOCC' or 'FREIGHT_FORWARDER_AGENT' and (blIdentifiers.mpciPartyIdToggle -> true) |
| 942 | `blIdentifiers.dedicatedDeliveryServiceId` | max(35).nullish() | SG2 00100 NAD C082 3039 | Party identifier | Dedicated delivery service id. For consolidated shipments, this is the MPCI ID of the local UAE freight forwa… | When further consolidation is selected (beginningOfMessage.documentNameCode == '704' or '716') Dedicated delivery service id (blIdentifiers.dedicatedDeliveryServiceId) i… |
| 952 | `blIdentifiers.houseBLType` | literal("BM").default("BM") | SG1 00070 RFF C506 1153 | Reference code qualifier | House BL type |  |
| 961 | `blIdentifiers.parentBLType` | literal("BH").default("BH") | SG1 00070 RFF C506 1153 | Reference code qualifier | Parent BL type |  |
| 970 | `blIdentifiers.originalBLType` | literal("ACE").default("ACE") | SG1 00070 RFF C506 1153 | Reference code qualifier | Original BL type |  |
| 979 | `blIdentifiers.mpciPartyType` | literal("CA").default("CA") | SG2 00100 NAD 3035 | Party function code qualifier | Mpci party type |  |
| 987 | `blIdentifiers.dedicatedDeliveryServiceType` | literal("DDS").nullish() | SG2 00100 NAD 3035 | Party function code qualifier | Dedicated delivery service type | When further consolidation is selected (beginningOfMessage.documentNameCode == '704' or '716') party code 'DDS' (blIdentifiers.dedicatedDeliveryServiceType -> 'DDS') is … |
| 1002 | `placeOfBillIssue` | object(…).nullish() | 00040 LOC C517 3225 | Location identifier | Indicate place of bill issue. UN/LOCODE for referenced place or location, if no UN/LOCODE is available, use t… |  |
| 1003 | `placeOfBillIssue.locode` | eH().nullish() |  |  | United Nations Code for Trade and Transport Locations |  |
| 1006 | `placeOfBillIssue.name` | eH().nullish() |  |  | Country name. |  |
| 1009 | `placeOfBillIssue.country_code` | eH().nullish() |  |  | ISO 3166-1 Two character country code. |  |
| 1023 | `placeOfBillIssueFreeTextToggle` | boolean().default(!1) |  |  | If set to true of placeOfBillIssueFreeText will be used instead of placeOfBillIssue. |  |
| 1026 | `placeOfBillIssueFreeText` | max(256).nullish() | 00040 LOC C517 3224 | Location name | Free text English description for referenced place of bill issue. Use only if UN/locode is not available for … |  |
| 1035 | `placeOfFreightPayment` | object(…).nullish() | 00040 LOC C517 3225 | Location identifier | Indicate place of freight payment. UN/LOCODE for referenced place or location, if no UN/LOCODE is available, … |  |
| 1036 | `placeOfFreightPayment.locode` | eH().nullish() |  |  | United Nations Code for Trade and Transport Locations |  |
| 1039 | `placeOfFreightPayment.name` | eH().nullish() |  |  | Country name. |  |
| 1042 | `placeOfFreightPayment.country_code` | eH().nullish() |  |  | ISO 3166-1 Two character country code. |  |
| 1056 | `placeOfFreightPaymentFreeTextToggle` | boolean().default(!1) |  |  | If set to true of placeOfBillIssueFreeText will be used instead of placeOfFreightPayment |  |
| 1059 | `placeOfFreightPaymentFreeText` | max(256).nullish() | 00040 LOC C517 3224 | Location name | Free text English description for referenced place or location. Use only if UN/locode is not available for pl… |  |
| 1069 | `processingInformation.processingIndicatorDescriptionCode` | enum([NON,NEG], {…}) | 00200 GEI C012 7365 | Processing indicator description code | Negotiable or non-negotiable bill of lading. |  |
| 1081 | `containerInformation` | object(…).array(…).min(ed.min).max(ed.max).superRefine(fn).superRefin… | SG5 00210 |  |  |  |
| 1082 | `containerInformation[].equipmentIdentification` | object(…).refine(fn) | SG5 00220 EQD |  | Equipment details (identification) |  |
| 1083 | `containerInformation[].equipmentIdentification.equipmentIdentifier` | ej().min(1).max(17) | SG5 00220 EQD C237 8260 | Equipment identifier | Container number following BIC ISO 6346 standard. The same container number cannot be repeated across multipl… | Equipment identifier (containerInformation.[number].equipmentIdentification.equipmentIdentifier) must follow BIC ISO 6346 standard. |
| 1102 | `containerInformation[].equipmentSizeAndType` | object(…) | SG5 00220 EQD |  | Equipment details (size & type) |  |
| 1103 | `containerInformation[].equipmentSizeAndType.containerSizeAndType` | object(…) | SG5 00220 EQD C224 8155 | Equipment Size and Type Description Code | Container type and size following BIC ISO 6346 standard. containerWidth and containerHeight must follow speci… | Allowed containerWidth and containerHeight combinations - height: [allowedWidths] => {"1295":["2436"],"2438":["2436"],"2591":["2436","2438 < x <= 2500",">2500"],"2743":[… |
| 1104 | `containerInformation[].equipmentSizeAndType.containerSizeAndType.containerCode` | ej({…}).length(4, {…}) |  |  | 4 character container size and type code defined by ISO 6346 Amendment 3 |  |
| 1111 | `containerInformation[].equipmentSizeAndType.containerSizeAndType.containerType` | enum(W=[GP,VH,BU,SN,RE,RT,RS,HR,HI,UT,PL,PF,PC,PS,PT,KL,NH,NN,AS], {…… |  |  | DEPRECATED - Container type group code |  |
| 1116 | `containerInformation[].equipmentSizeAndType.containerSizeAndType.containerLength` | enum(L=[2991,6068,9125,12192,7150,7315,7430,7450,7820,8100,12500,131…… |  |  | DEPRECATED - First size code (container length) |  |
| 1121 | `containerInformation[].equipmentSizeAndType.containerSizeAndType.containerHeight` | enum(H=[2438,2591,2743,2895,>2895,1295,<1219], {…}).optional() |  |  | DEPRECATED - Second size (container height) |  |
| 1126 | `containerInformation[].equipmentSizeAndType.containerSizeAndType.containerWidth` | enum(j=[2436,2438 < x <= 2500,>2500], {…}).optional() |  |  | DEPRECATED - Second size (container width) |  |
| 1141 | `containerInformation[].equipmentSizeAndType.equipmentDescription` | ej().max(35).nullish() | SG5 00220 EQD C224 8154 | Equipment Size and type Description  |  |  |
| 1149 | `containerInformation[].equipmentSizeAndType.fullOrEmptyIndicatorCodes` | enum(d=[1,2,3,4,5,6,7,8,9,10,11,12,13], {…}) | SG5 00220 EQD 8169 | Full or empty indicator code | Full or empty indicator. |  |
| 1165 | `containerInformation[].transportServiceRequirements` | object(…).array(…).min(0).max(9) | SG5 00230 TSR |  | Transport Service requirements |  |
| 1166 | `containerInformation[].transportServiceRequirements[].serviceRequirementCode` | enum(f=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,…… | SG5 00230 TSR C233 7273 | Service requirement code | Service requirement. |  |
| 1178 | `containerInformation[].transportServiceRequirements[].natureOfCargo.cargoTypeClassificationCode` | enum(c=[1,2,3,4,9,13,19,20,21], {…}) | SG5 00230 TSR C703 7085 | Cargo type classification code  | Cargo type |  |
| 1196 | `containerInformation[].containerVerifiedGrossMass` | object(…) | SG5 00240 MEA |  | Container Verified Gross Mass (VGM). |  |
| 1197 | `containerInformation[].containerVerifiedGrossMass.measure` | number({…}).max(em.max).min(em.min, {…}) | SG5 00240 MEA C174 6314 | Measure |  |  |
| 1209 | `containerInformation[].containerVerifiedGrossMass.measurementUnitCode` | enum(m=[KGM,LBR], {…}) | SG5 00240 MEA C174 6411 | Measurement Unit Code | Measurement unit |  |
| 1226 | `containerInformation[].sealNumbers` | array(…).min(1).max(9) | SG5 00260 SEL |  | Seal numbers |  |
| 1227 | `containerInformation[].sealNumbers[].transportUnitSealIdentifier` | min(1, {…}).max(35) | SG5 00260 SEL 9308 | Transport unit seal identifier |  |  |
| 1236 | `containerInformation[].sealNumbers[].sealingPartyNameCode` | enum(R=[AA,AB,AC,CA,CU,SH,TO]).nullish() | SG5 00260 SEL C215 9303 | Sealing party name code | Sealing party type. |  |
| 1245 | `containerInformation[].sealNumbers[].sealingPartyName` | max(35).nullish() | SG5 00260 SEL C215 9302 | Sealing party name |  |  |
| 1253 | `containerInformation[].sealNumbers[].sealType` | enum(h=[1,2,3]).nullish() | SG5 00260 SEL 4525 | Seal type code | Seal type. |  |
| 1267 | `containerInformation[].temperatureSettings` | object(…).array(…).max(9).nullish() | SG5 00300 |  |  |  |
| 1268 | `containerInformation[].temperatureSettings[].temperatureTypeCodeQualifier` | enum(b=[1,2,3,4,5,6,7,8,9], {…}) | SG6 00310 TMP 6245 | Temperature type code qualifier | Temperature type |  |
| 1278 | `containerInformation[].temperatureSettings[].temperatureDegree` | number({…}).min(-999).max(999) | SG6 00310 TMP C239 6246 | Temperature degree |  |  |
| 1288 | `containerInformation[].temperatureSettings[].unitCode` | enum(g=[CEL,FAH], {…}) | SG6 00310 TMP C239 6411 | Measurement unit code |  |  |
| 1342 | `consignmentInformation` | object(…) | SG7 00340 |  |  |  |
| 1343 | `consignmentInformation.controlTotalQuantity` | number({…}).int({…}).min(ep.min).max(ep.max).nullish() | SG7 00360 CNT C270 6066 | Control total quantity | Number of house bills of lading under the parent bill of lading. Required for NVOCC, Freight forwarders or Fr… |  |
| 1356 | `consignmentInformation.consignmentDetails` | object(…) | SG8 00370 |  | Consignment details, each message will contain one consignment only. |  |
| 1357 | `consignmentInformation.consignmentDetails.monetaryAmount` | object(…).array(…).min(0).max(9) | SG8 00400 MOA |  |  |  |
| 1358 | `consignmentInformation.consignmentDetails.monetaryAmount[].typeCodeQualifier` | enum(w=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,…… | SG8 00400 MOA C516 5025 | Monetary amount type code qualifier  | Monetary amount type. |  |
| 1369 | `consignmentInformation.consignmentDetails.monetaryAmount[].amount` | number({…}).min(eh.min, {…}).max(eh.max) | SG8 00400 MOA C516 5004 | Monetary amount | Monetary amount. |  |
| 1382 | `consignmentInformation.consignmentDetails.monetaryAmount[].currencyIdentificationCode` | ej().min(3, {…}).max(3) | SG8 00400 MOA C516 6345 | Currency identification code | Currency, following the ISO 4217 three alpha code. |  |
| 1398 | `consignmentInformation.consignmentDetails.locationOfIdentification` | array(…).min(3).max(99) | SG8 00410 LOC |  |  |  |
| 1399 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationOfIdentificationQualifier` | enum(S=[7,9,12,13,88,96], {…}) | SG8 00410 LOC 3227 | Location function code qualifier | Location identifier | 'Port of loading' and 'Port of discharge' (consignmentInformation.consignmentDetails.locationOfIdentification[number].locationOfIdentificationQualifier -> '9' and '12') … |
| 1410 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifier` | object(…).nullish() | SG8 00410 LOC C517 3225 | Location identifier (unlocode) | Structured location | Always required, except when consignmentInformation.consignmentDetails.locationOfIdentification[number].locationOfIdentificationQualifier === '96' or (locationOfIdentifi… |
| 1411 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifier.locode` | eH().nullish() |  |  | United Nations Code for Trade and Transport Locations |  |
| 1414 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifier.name` | eH().nullish() |  |  | Country name. |  |
| 1417 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifier.country_code` | eH().nullish() |  |  | ISO 3166-1 Two character country code. |  |
| 1431 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifierCountry` | string().max(2).nullish() | SG8 00410 LOC C517 3225 | Location identifier (country code) | Location identifier (country code) | Required if (consignmentInformation.consignmentDetails.locationOfIdentification[number].locationIdentifierToggleCountryDropdown == true) |
| 1441 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationIdentifierToggleCountryDropdown` | boolean().default(!1) |  |  | If set to true locationIdentifierCountry will be used, else locationName. |  |
| 1444 | `consignmentInformation.consignmentDetails.locationOfIdentification[].locationName` | max(256).nullish() | SG8 00410 LOC C517 3224 | Location name | Free text to specify location if a corresponding code is not available and cannot be provided in data element… | Required if (consignmentInformation.consignmentDetails.locationOfIdentification[number].locationIdentifierToggleCountryDropdown == true) |
| 1454 | `consignmentInformation.consignmentDetails.locationOfIdentification[].firstRelatedLocationName` | max(70).nullish() | SG8 00410 LOC C519 3222 | Location name | Free text specifying the terminal and/or pier name/number. |  |
| 1487 | `consignmentInformation.consignmentDetails.processingInformation` | object(…) | SG8 00420 GEI |  |  |  |
| 1488 | `consignmentInformation.consignmentDetails.processingInformation.processingIndicatorDescriptionCode` | enum([23,24,28,165], {…}) | SG8 00420 GEI C012 7365 | Shipment type. Only shipping lines are requi… |  |  |
| 1498 | `consignmentInformation.consignmentDetails.processingInformation.additionalInformationInRelationToTheCargoMovementType` | ej().max(35).nullish() | SG8 00420 GEI C012 7364 | Processing indicator description | nullish text that can be provided by the filer in relation to the cargo movement type specified in processing… |  |
| 1512 | `consignmentInformation.consignmentDetails.chargePaymentInstructions` | object(…).array(…).min(0).max(9) | SG8 00440 CPI |  |  |  |
| 1513 | `consignmentInformation.consignmentDetails.chargePaymentInstructions[].chargeCategory` | enum(k=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22,23,24],… | SG8 00440 CPI C229 5237 | Charge category code | Charge category. |  |
| 1524 | `consignmentInformation.consignmentDetails.chargePaymentInstructions[].paymentArrangement` | enum(v=[A,B,C,P]).nullish() | SG8 00440 CPI 4237 | Payment arrangement code | Payment arrangement. |  |
| 1537 | `consignmentInformation.consignmentDetails.partiesInformation` |  | SG11 00530 |  |  |  |
| 1538 | `consignmentInformation.consignmentDetails.partiesInformation[].partyFunction` | enum(l=[CZ,CN,NI,N2,CG,DDR,DP,COX]) | SG11 00540 NAD 3035 | Party function code qualifier | Party function type. | Consignee party code (consignmentInformation.consignmentDetails.partiesInformation[number].partyFunction -> 'CN') is mandatory when bill of lading type is negotiable (pr… |
| 1548 | `consignmentInformation.consignmentDetails.partiesInformation[].consigneeResidency` | string().nullish() |  |  |  | Residency (consignmentInformation.consignmentDetails.partiesInformation[number].consigneeResidency) is mandatory when Code list identification code is set to Individual … |
| 1553 | `consignmentInformation.consignmentDetails.partiesInformation[].partyIdentifier` | max(35) | SG11 00540 NAD C082 3039 | Party identifier | Consignee ID or Shipper ID. | Party identifier (consignmentInformation.consignmentDetails.partiesInformation[number].partyIdentifier) is mandatory for Consignee or Endorsee (consignmentInformation.co… |
| 1563 | `consignmentInformation.consignmentDetails.partiesInformation[].codeListIdentificationCode` | enum(u=[1,2]).nullish() | SG11 00540 NAD C082 1131 | Code list identification code | Identification code. Required only for Consignee or Endorsee | Code list identification code (consignmentInformation.consignmentDetails.partiesInformation[number].codeListIdentificationCode -> '1' or '2') is mandatory for Consignee … |
| 1573 | `consignmentInformation.consignmentDetails.partiesInformation[].partyNames` | object(…).array(…).min(eb.min).max(eb.max) | SG11 00540 NAD C080 3036 | Name and address description | Name and address description | Party name (consignmentInformation.consignmentDetails.partiesInformation.[number].partyNames.[number].name) is mandatory, atleast one. |
| 1585 | `consignmentInformation.consignmentDetails.partiesInformation[].addresses` | object(…).array(…).min(1).max(4) | SG11 00540 NAD C059 3042 | Street and number or post office box identif… | Mandatory for Shipper (CZ) and Consignee (CN). | Address (consignmentInformation.consignmentDetails.partiesInformation.[number].addresses.[number].address) is mandatory for Shipper and Consignee (consignmentInformation… |
| 1597 | `consignmentInformation.consignmentDetails.partiesInformation[].city` | max(35).nullish() | SG11 00540 NAD 3164 | City name | Mandatory for Shipper (CZ) and Consignee (CN). | Address (consignmentInformation.consignmentDetails.partiesInformation.[number].city) is mandatory for Shipper and Consignee (consignmentInformation.consignmentDetails.pa… |
| 1606 | `consignmentInformation.consignmentDetails.partiesInformation[].country` | max(2).nullish() | SG11 00540 NAD 3207 | Country identifier | Use ISO 3166-1 two alpha country code. Mandatory for Shipper (CZ) and Consignee (CN). | Address (consignmentInformation.consignmentDetails.partiesInformation.[number].country) is mandatory for Shipper and Consignee (consignmentInformation.consignmentDetails… |
| 1615 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations` | object(…).array(…).min(e_.min).max(e_.max) | SG12 00570 |  |  |  |
| 1616 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].contactInformation` | object(…).refine(fn) | SG12 00580 CTA |  |  |  |
| 1617 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].contactInformation.contactIdentifier` | enum(T=[COM,IND], {…}) | SG12 00580 CTA C056 3413 | Contact identifier | Contact identifier type. |  |
| 1628 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].contactInformation.contactName` | ej().max(256).nullish() | SG12 00580 CTA C056 3412 | Contact name | Mandatory if contactIdentifier = IND. |  |
| 1645 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].communicationContact` | object(…).array(…).min(eT.min).max(eT.max) | SG12 00590 COM |  |  |  |
| 1646 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].communicationContact[].communicationMeans` | enum(_=[TE,EM,AO], {…}) | SG12 00590 COM C076 3155 | Communication means type code | Communication means type. |  |
| 1657 | `consignmentInformation.consignmentDetails.partiesInformation[].contactInformations[].communicationContact[].identifier` | min(1, {…}).max(512) | SG12 00590 COM C076 3148 | Communication address identifier | Telephone number, email or URL value. |  |
| 1683 | `consignmentInformation.consignmentDetails.forwardingAndExportReferences` | array(…).min(eC.min).max(eC.max) | SG13 00530 FTX |  |  |  |
| 1684 | `consignmentInformation.consignmentDetails.forwardingAndExportReferences[].references` | ej().min(eA, {…}).max(ev) | SG13 00620 FTX C108 4440 | Free text | Specifies Forwarding and Export References, if any. |  |
| 1700 | `consignmentInformation.consignmentDetails.goodsItemDetails` | object(…).array(…).min(ew.min).max(ew.max) | SG8 00630 |  |  |  |
| 1702 | `consignmentInformation.consignmentDetails.goodsItemDetails[].numberAndTypeOfPackages[].packageQuantity` | number({…}).int({…}).min(eL).max(eq) | SG14 00640 GID C213 7224 | Package quantity | Package quantity |  |
| 1715 | `consignmentInformation.consignmentDetails.goodsItemDetails[].numberAndTypeOfPackages[].packageTypeDescriptionCode` | enum(eY=[1A,1B,1D,1F,1G,1W,2C,3A,3H,43,44,4A,4B,4C,4D,4F,4G,4H,5H,5L,… | SG14 00640 GID C213 7065 | Package type description code | Following UNECE Recommendation 21. |  |
| 1726 | `consignmentInformation.consignmentDetails.goodsItemDetails[].numberAndTypeOfPackages[].typeOfPackages` | ej().max(35).nullish() | SG14 00640 GID C213 7064 | Type of packages | Following UNECE Recommendation 21. |  |
| 1735 | `consignmentInformation.consignmentDetails.goodsItemDetails[].numberAndTypeOfPackages[].packagingRelatedDescriptionCode` | enum(N=[1,2,3,4,5,6,7,8,9,10,31,32,33,34,35,36,37,38,39,40,41,42,43,…… | SG14 00640 GID C213 7233 | Packing related description code | Packing related description. |  |
| 1745 | `consignmentInformation.consignmentDetails.goodsItemDetails[].handlingInstructions` | object(…).array(…).min(eB.min).max(eB.max) | SG14 00660 HAN |  | Handling instructions |  |
| 1746 | `consignmentInformation.consignmentDetails.goodsItemDetails[].handlingInstructions[].descriptionCode` | enum(x=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,…… | SG14 00660 HAN C524 4079 | Handling instruction description code | Handling instruction description type. |  |
| 1755 | `consignmentInformation.consignmentDetails.goodsItemDetails[].handlingInstructions[].handlingInstructionDescription` | ej().max(512).nullish() | SG14 00660 HAN C524 4078 | Handling instruction description |  |  |
| 1769 | `consignmentInformation.consignmentDetails.goodsItemDetails[].freeText` | object(…).array(…).min(ek.min).max(ek.max) | SG14 00670 FTX |  | Goods item description and additional information. Required in case of non-consolidation bills (beginningOfMe… |  |
| 1770 | `consignmentInformation.consignmentDetails.goodsItemDetails[].freeText[].textSubjectCodeQualifier` | enum([AAA,AAI], {…}) | SG14 00670 FTX 4451 | Text subject code qualifier | Description type. The value “AAA” is mandatory for non-consolidation bills (beginningOfMessage.documentNameCo… | Goods item description (consignmentInformation.consignmentDetails.goodsItemDetails.[number].freeText.textSubjectCodeQualifier -> 'AAA') is mandatory when no futher conso… |
| 1781 | `consignmentInformation.consignmentDetails.goodsItemDetails[].freeText[].freeText` | min(1, {…}).max(2560) | SG14 00670 FTX C108 4440 | Free text |  | Goods item description free text (consignmentInformation.consignmentDetails.goodsItemDetails.[number].freeText.[number].freeText.freeText) is mandatory when no futher co… |
| 1798 | `consignmentInformation.consignmentDetails.goodsItemDetails[].measurements` | object(…).array(…).min(eN.min).max(eN.max).refine(fn) | SG14 00680 MEA |  | Gross weight, net weight, and volume of goods item. |  |
| 1799 | `consignmentInformation.consignmentDetails.goodsItemDetails[].measurements[].measuredAttributeCode` | enum(y=[AAB,AAA,ABJ], {…}) | SG14 00680 MEA C502  6313 | Measured attribute code | Measured attribute type. At least one segment must have the code “AAB” - gross weight. |  |
| 1810 | `consignmentInformation.consignmentDetails.goodsItemDetails[].measurements[].measurementUnitCode` | enum(p=[...m,MTQ], {…}) | SG14 00680 MEA C174 6411 | Measure unit code | Unit codes by UN/ECE Recommendation 20. |  |
| 1821 | `consignmentInformation.consignmentDetails.goodsItemDetails[].measurements[].measure` | number({…}).min(eP.min, {…}).max(eP.max) | SG14 00680 MEA C174 6314 | Measure | Measure. |  |
| 1842 | `consignmentInformation.consignmentDetails.goodsItemDetails[].splitGoodsPlacement` | object(…).array(…).min(eF.min).max(eF.max) | SG14 00700 SGP |  | Split goods placement. Association of this goods item to its Container number(s). |  |
| 1844 | `consignmentInformation.consignmentDetails.goodsItemDetails[].splitGoodsPlacement[].equipmentIdentification.equipmentIdentifier` | ej().min(1, {…}).max(17) | SG14 00700 SGP C237 8260 | Equipment Identifier | Container Number to follow BIC ISO 6346 standard. | Equipment identifier (consignmentInformation.consignmentDetails.goodsItemDetails.[number].splitGoodsPlacement.[number].equipmentIdentification.equipmentIdentifier) must … |
| 1856 | `consignmentInformation.consignmentDetails.goodsItemDetails[].splitGoodsPlacement[].equipmentIdentification.packageQuantity` | number({…}).int({…}).min(eL).max(eq).nullish() | SG14 00700 SGP 7224 | Package quantity |  |  |
| 1874 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods` | array(…).min(ex.min).max(ex.max) | SG17 00710 DGS |  | Dangerous goods. Required only in case cargo includes dangerous goods or hazardous material. If this segment … |  |
| 1875 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].hazardCode` | object(…).refine(fn).array(…).min(eI.min).max(eI.max) | SG14 00700 SGP |  | Split goods placement. Association of this goods item to its Container number(s). |  |
| 1876 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].hazardCode[].hazardIdentificationCode` | enum(P=[1,2,3,4,5,6,7,8,9], {…}) | SG17 00710 DGS C205 8351 | Package quantity | Hazard identification code using IMDG Class code. |  |
| 1887 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].hazardCode[].additionalHazardClassificationIdentifier` | max(2).nullish() | SG17 00710 DGS C205 8078 | Additional hazard classification identifier | Using IMDG Sub-class code. |  |
| 1920 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].undgInformation.identifier` | string({…}).min(4).max(4) | SG17 00710 DGS C234 7124 | United Nations Dangerous Goods (UNDG) identi… | UNDG code identifier. |  |
| 1931 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].undgInformation.flashpointDescription` | max(8).nullish() | SG17 00710 DGS C234 7088 | Dangerous goods flashpoint description |  |  |
| 1941 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].dangerousGoodsShipmentFlashpoint[].shipmentFlashpointDegree` | number({…}).min(-999).max(999) | SG17 00710 DGS C223 7106 | Shipment flashpoint degree |  |  |
| 1951 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].dangerousGoodsShipmentFlashpoint[].measurementUnitCode` | string({…}).max(8) | SG17 00710 DGS C223 6411 | Measurement unit code | Measurement unit type. |  |
| 1962 | `consignmentInformation.consignmentDetails.goodsItemDetails[].dangerousGoods[].dangerousGoodsShipmentFlashpoint[].packagingDangerLevelCode` | enum(I=[1,2,3,4]).nullish() | SG17 00710 DGS 8339 | Packaging danger level code | Packaging danger level. |  |
| 1977 | `consignmentInformation.consignmentDetails.goodsItemDetails[].packageIdentification` | object(…).array(…).min(eG.min).max(eG.max) | SG14 00720 PCI |  | Package identification. Marks & numbers. |  |
| 1978 | `consignmentInformation.consignmentDetails.goodsItemDetails[].packageIdentification[].markingInstructionCode` | enum(C=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,…… | SG14 00720 PCI 4233 | Marking instructions code | Marking instructions. |  |
| 1987 | `consignmentInformation.consignmentDetails.goodsItemDetails[].packageIdentification[].marksAndLabels[].shippingMarksDescription` | max(35) | SG14 00720 PCI C210 7102 | Shipping marks description |  | At least one Shipping mark ('consignmentInformation.consignmentDetails.goodsItemDetails.[number].packageIdentification.[number].marksAndLabels.[number].shippingMarksDesc… |
| 2006 | `consignmentInformation.consignmentDetails.goodsItemDetails[].customsStatusOfGoods.customsIdentityCodes.customsGoodsIdentifier[].value` | min(eD.min, {…}).max(eD.max).nullish() | SG14 00730 CST C246 7361 | Customs goods identifier | HS Code in minimum 6-digit format. |  |
| 2021 | `consignmentInformation.consignmentDetails.goodsItemDetails[].locationOfIdentification[].locationOfIdentificationQualifier` | enum(D=[27], {…}) | SG8 00410 LOC 3227 | Location function code qualifier |  |  |
| 2030 | `consignmentInformation.consignmentDetails.goodsItemDetails[].locationOfIdentification[].locationIdentifier` | string().min(2, {…}).max(2) | SG8 00410 LOC C517 3225 | Location identifier (country code) |  |  |
| 2040 | `consignmentInformation.consignmentDetails.goodsItemDetails[].locationOfIdentification[].locationName` | ej().max(256).nullish() | SG8 00410 LOC C517 3224 | Location name | Free text to specify location if a corresponding code is not available and cannot be provided in data element… |  |

Other schema facts (F_899):
* Text fields use `ej()` = trimmed string with regex `^[\s\w!&(),./;?@-]*$` → "Only English language is supported, please use English characters only." (L399-405). Dates are preprocessed to ISO datetime (`eU`, L406-412); `billOfLadingIssueDate` must be within the last year and not in the future (L582-593).
* Container number validated with **ISO 6346 check digit** (`ei`: 3 letters + `U`, 6 digits, check digit via letter values A=10…Z=38 weighted ×2^i; L215-259); container size/type code must be in the generated set of valid ISO 6346 codes (length codes × height/width table × type groups) (`er`, L260-270, tables L143-181).
* Cardinalities/limits constants (L271-397): containers 1–9 999; goods items 1–9 999; seals 1–9; parties names 1–4 (≤70 chars); addresses 1–4; contacts 0–9; comms 0–9; dangerous goods 0–99; HS code 6–18 chars; package qty 1–99 999 999; VGM ≥0.01, ≤18 digits; monetary amount ≥0.01, ≤35 chars; free text goods description ≤2 560; measurements 1–3 per goods item (must include AAB gross weight).
* Defaults: `houseBLType:"BM"`, `parentBLType:"BH"`, `originalBLType:"ACE"`, `mpciPartyType:"CA"`, goods location qualifier `27` (country of origin) (L413-546).
* Cross-field rules (superRefine/refine, L2066-2530), messages include: cancel (CXL) ⇔ message function `1`; shipping agent must select `shippingLineIdentifier`; shipped-on-board ≥ BL issue date; "Consignee must be present in non-negotiable bills"; HS code required when no further consolidation (705/714); operators FREIGHT_FORWARDER/FREIGHT_FORWARDER_AGENT/NVOCC must use document codes 714/716, SHIPPING_LINE/SHIPPING_AGENT 704/705; consolidation (704/716) ⇒ DDS party type + dedicated delivery service id required; forwarder bills (714/716) ⇒ `controlTotalQuantity` required; "Party code CZ is mandatory in all filings"; "Party code DDR is mandatory in case of forwarder bill filing."; "Party code CN should not be provided in case of blank endorsement."; TRN required when CN and code list 1; "Residency is required when type Individual is selected"; "Place and location code {x} cannot be repeated, except for code 13"; "Missing place of transshipment when processing indicator used is 28"; "Equipment identifier must match one of the containers numbers…"; "Party agents should not be repeated"; delegator ≠ own MPCI id.
* Party identifier guidance by type (F_998 L4706-4735): TRN "Provide the 15-digit TRN number issued by the UAE Federal Tax Authority"; Emirate ID "784197012345678" pattern; passport "country code + passport number (e.g., AUA12345678)". Code list identification code: 1 Establishments, 2 Individual (F_899 L8188-8198). Emirate (location qualifier) options: AZ Abu Dhabi, DU Dubai, SH Sharjah, UQ Umm Al Quwain, AJ Ajman, FU Al Fujairah, RK Ras Al Khaimah (F_899 L196-212).

MPCI code lists (label functions in F_899 L2539-8259; n = number of label/helper strings):

| Fn (lines) | EDIFACT element | Content (examples) |
|---|---|---|
| `ti` 2539-2565 | 7365 processing indicator | NEG/NON bill type; 23 Import, 24 Transit, 28 Transshipment, 165 FROB (+helper texts) |
| `tk` 7398-7427 | 1001 document name | 704/716 "Further consolidation is taking place", 705/714 "No further consolidation…" (+helpers) |
| `tF` 8245-8259 | 4451 update type | CHG operational changes/corrections, RIR additional info requested by NAIC, SPL split shipment, SWB switch BL, RIJ not providing requested info, CXL cancel |
| `ts` 2595-2640 | 7085 cargo type | 1 Documents, 2/3 low value (non-)dutiable, 4 High value, 9 Containerized, 13 Liquid, 19 Obnoxious, 20 Out of gauge, 21 Household goods |
| `tu` 2641-2702 | 8169 full/empty | 1…13 (e.g. 4 Empty, 5 Full, 7 Full mixed, 8 Full single, 13 Full load multiple bills) |
| `th` 2791-3064 | 7273 service requirement | ~66 codes (1 Carrier loads, 2 Full loads, 3 LCL, 4 Shipper loads, 7/8 transshipment (not) allowed …) |
| `tp` 2745-2790 | 6245 temperature type | 1 Storage, 2 Transport, 3 Cargo operating, 8 SADT … |
| `tm` / `tv` / `td` / `tR` | 6411 / 8339 / 4525 / 9303 | CEL/FAH; danger levels 1-4; seal type 1 Mechanical 2 Electronic 3 Air fresh vent; sealing party AA Consolidator, AB Unknown, AC Quarantine agency, CA Carrier, CU Customs, SH Shipper, TO Terminal operator |
| `tf` 3103-5308 | 5025 monetary amount type | ~550 codes (VAT…) |
| `tb` / `tg` | 5237 charge category / 4237 payment arrangement | 1 All charges, 2 Additional, 4 Basic freight…; A Payable elsewhere, B Third party, C Collect, P Prepaid |
| `t_`, `tT`, `tx`, `ty` | 3413 / 8281 / 7041 / 3155 | COM/IND; ownership 1-3; power 1 Diesel…9; TE phone, EM email, AO website |
| `tI` 5420-5529 | 4079 handling | 25 codes (Heat sensitive, Store in dry environment, Stacked, …) |
| `tC` 5530-7143 | 4451 text subject | ~600 codes (AAA Goods item description, AAI General information …; only AAA/AAI selectable in goods free text) |
| `tA` 7144-7165 | 6313 measured attribute | AAA Net weight, AAB Gross weight, ABJ Volume |
| `tw` / `tS` / `tN` | 4233 marking / 7233 packaging related / 7065 package type (UNECE Rec 21) | 147 / 201 / 402 strings (1A Drum steel …) |
| `tD`, `tP`, `tO`, `tE`, `tB`, `tM` | 8351/8078 IMDG class & subclass | 1 Explosives…9; subclasses 1A…6N |

Countries list for vessel flag (`K`, ISO 3166-1 alpha-2) at L182.

#### 3.3.4 MPCI editor UI (F_998 module 3235 L579-5955)
Sections (headings): **General** (Test submission toggle — only when flag `chic1564_show_test_submission_toggle`; Shipment type; Cargo movement type info; "Is there further consolidation?" (document name code); Bill issue date; Shipped on board date; Place of issue / free text toggle; Place of freight payment / free text toggle; Shipping line (for SHIPPING_AGENT, list `GET /api/filings/ae/mpci/shipping-lines/` → "{smdgCode} - {name}", value `identifier`); **Delegator identifier** (select from `GET /api/filings/ae/mpci/connected-delegations/` or free input "Provide the MPCI Party ID of the liable freight forwarder") — L2837-2915, L3082-3200), **Bill of ladings** (Type of bill of lading; House/Parent/Original BL numbers; "UAE FF or UAE sub co-loader MPCI ID"; number of house bills; MPCI ID of the party of parent bill / manual text toggle — L1431-1690), **Voyage details** (Transportation information: voyage number, carrier = select of the same shipping-lines list with value `smdgCode` ("{smdgCode} - {name}") or manual free text (F_998 L5086-5180), IMO number without prefix, vessel name, flag, ownership, power type/description; Departure and arrival ports; Time of arrival and departures ETA/ETD/ATD — L4980-5280), **Consignment details** (locations list: Port of Loading/Discharge/Transshipment, Place of Receipt/Delivery, Emirate with helper texts; Terminal or pier name; charge payment instructions; consignment value (monetary amounts) — L1779-2200), **Containers information** (container number, size/type code "4-char ISO 6346 code (e.g. 22GP, 42GP, 45G0)" + "BIC guidelines" link, description, full/empty, VGM, seals, temperature settings, transport service requirements — L2211-2610), **Goods items information** (packages, descriptions, handling instructions, measurements, package identification/marks, HS codes, country of origin, split goods placement "Only valid container numbers specified in the containers segment are available for selection.", dangerous goods with UNDG search, hazard codes, flashpoint — L3264-4401), **Parties information** (party function, consignee identifier available, type, residency, party identifier, names, street address, city, country, contacts & channels — L4459-4941), **Forwarding and export references**, **Additional documents** (attachments), **Update segment** ("Reason for submitting updated filing": Type of update + "Provide reason for update/cancel"; "You cannot edit form when canceling the filing.") (L5299-5411).
Repeatable sections enforce max counts ("Max limit of {maxInlineSections} entries reached.", L3605-3660).
* **UNDG search**: `GET /api/filings/ae/mpci/undg/?name=<q>&code=<q>&limit=10&offset=0` (min 3 chars) (F_998 L3455-3500).
* **AI BL parsing (BETA)**: "Upload your bill of lading PDF to auto-fill the MPCI form with AI" → `POST /api/filings/ae/mpci/filings/{id}/bill-of-lading/` (multipart `file`); one BL per filing; attachment `isBillOfLading` status CREATED→… FAILED toast with `errorMessage` (F_998 L2726-2810). Feature flag `chic1446_mpci_ai_bl_parsing` enabled for 27 companies (public flags). Filing JSON returns `aiWarnings` (list of field paths) → fields highlighted with "The AI is uncertain about this field value. Please double check it." until edited (F_APP L30566-30590; F_998 L5587-5591, L5883) + banner "AI can make mistakes. Please double-check all AI-filled values before submitting.". Notifications 34/35 `UAEMPCIBillOfLadingParsingSuccess/Failed`.
* **Attachments** ("Additional documents"): `POST …/{id}/attachments/` (multipart), `DELETE …/{id}/attachments/{attId}/`; statuses Created / Pending submission / Submitted / Sending (F_998 L1121-1320); websocket `mpci_attachment_message_recieved` updates a single attachment.
* **Save**: debounced `PATCH /api/filings/ae/mpci/filings/{id}/` of form values (+ "extra" form such as name) (F_998 L786-900).
* **Submit** (F_998 L5440-5500, L5630-5680): `PATCH …/{id}/action/ {action}` where action = `S[textSubjectCodeQualifier]` (SEND_CHG/RIR/SPL/SWB/RIJ/CXL) for updates, otherwise the server-proposed next action; then `POST …/{id}/convert/` → `{validationErrors?.issues}`; then dialog Review → Submit → `POST …/{id}/submit/`. Server error codes `INVALID_MPCI_DELEGATION`, `MPCI_VALIDATION_UNAVAILABLE` are shown on the delegator field (F_APP L17809-17812). **No blockchain signature for MPCI** (only 2 steps). Balance check: "You do not have balance to cover this filing (this filing costs {0} 𝕌, but you currently have {1} 𝕌 available)." + "Buy units" (F_998 L1374-1410); price `GET …/{id}/price/`; summary "Filings service fee" / "Total". Errors panels "Filing errors" and "Customs response errors".
* Pricing context (help `help/cargox.help__en__articles__712853-uae-mpci-payment-methods-pricing.md`): pay-per-filing USD 2.00 in units, or monthly add-on packages Standard ≤200 $159.95, Professional ≤300 $184.95, Premium unlimited $199.95, overage USD 2.00 (VAT excl.).

### 3.4 Abu Dhabi Customs (ADC) — `/ae/adc`
#### 3.4.1 Enums (F_APP L17711-17785)
* Declaration types: IMPORT, TEMPORARY_IMPORT, TRANSIT_IN, TRANSIT_OUT, EXPORT, RE_EXPORT, RE_EXPORT_MAQASA (labels "Import", "Temporary import", "Transit in", "Transit out", "Export", "Re-export", "Makasa") (F_998 L5-80). Import-side = TRANSIT_IN/IMPORT/TEMPORARY_IMPORT ("UAE Importer"), export-side = EXPORT/RE_EXPORT/TRANSIT_OUT/RE_EXPORT_MAQASA ("Exporter") (F_786 L509-513).
* Actor types: IMPORTER, EXPORTER, FOREIGN_EXPORTER.
* Workflow steps (categories): REQUEST_FILING, ASSIGN_ACTORS, UPLOAD_ACI_DOCUMENTS, UPLOAD_DOCUMENTS_AND_SUBMIT, PAYMENT, DOCUMENTS_RECEIVED.
* Events: ISSUE_FILING_NUMBER, ASSIGN_FOREIGN_EXPORTER, SUBMIT_ACI, SUBMIT, SUBMISSION_SUCCESS, REJECT, FAIL, APPROVE, START_PAYMENT, FAIL_PAYMENT, PAY, COMPLETE (texts F_ID L1235-1290, e.g. "Filing number {filingNumber} allocated", "Foreign exporter {companyName} assigned", "ACI documents submitted", "Waiting for approvals", "Filing approved", "Payment submitted/completed", "Filing completed"; each event "By {createdBy} on …" + "View record on blockchain").
* States: DRAFT, FILING_NUMBER_ISSUED, PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, WAITING_FOR_IMPORTER_ACTION, PENDING_SUBMISSION_RESPONSE, FAILED, REJECTED, SUBMISSION_ACCEPTED, PENDING_APPROVALS, PAYMENT_PENDING, PAYMENT_STARTED, PAYMENT_FAILED, COMPLETED. Display: Define exporter / ACI pending / Approvals pending (PENDING_SUBMISSION_RESPONSE, SUBMISSION_ACCEPTED, PENDING_APPROVALS) / Declaration pending (FILING_NUMBER_ISSUED, WAITING_FOR_IMPORTER_ACTION) / Failed / Rejected / Payment pending / Payment in progress / Payment failed / Completed; colour success for COMPLETED, danger for REJECTED, warning otherwise (F_786 L458-507). Deletable only in PENDING_FOREIGN_EXPORTER_SLCT, WAITING_FOR_FOREIGN_EXPORTER, FILING_NUMBER_ISSUED and if `canDeleteFiling` (F_786 L456; bulk delete `DELETE /api/filings/adc/filings/ {filingIds}`).
* Document states: CREATED, PENDING_SUBMISSION, SUBMITTED, FAILED. Special document type `CUSTOMS_DECLARATION_DETAILS` (F_ID L1801).

#### 3.4.2 Sidebars (F_998 L9515-9830)
* **Foreign exporter view** (company without `adc_crn` and not AE): All; *Action needed*: ACI pending (WAITING_FOR_FOREIGN_EXPORTER); *Active filings*: Declaration pending (FILING_NUMBER_ISSUED+WAITING_FOR_IMPORTER_ACTION), Approvals pending (PENDING_APPROVALS+SUBMISSION_ACCEPTED), Payment pending, Payment in progress, Payment failed; *Closed filings*: Completed, Rejected.
* **UAE company with CRN**: "New" button; All; *Action needed*: Define exporter, Declaration pending, Approvals pending, Payment pending, Payment failed; *Active filings*: ACI pending, Payment in progress; *Completed filings*: Completed, Rejected.

#### 3.4.3 Request filing number (`/ae/adc/new`, F_NEW L166-533)
Form (react-hook-form + zod discriminated union on `declarationType`):

| Field | Source / rule |
|---|---|
| Filing name* ("Your ADC filing name") | non-empty ("Name is required.") |
| Choose declaration type* | `GET /api/filings/adc/declaration-types/` → `{code, descEng, descArb}` (Arabic label when locale ar_EG) |
| Import job number* | only for RE_EXPORT_MAQASA (refine `I`) |
| Center Code* | `GET /api/filings/adc/center-codes/?declaration_type_code=` → `{centerCode, centerNameEn, centerNameAr}`; default value `"V"`; error "There is an issue with center codes. Please try again later." |
| Importer or Exporter* (label by side) | only for agent CRNs starting with `C`: `GET /api/filings/adc/customer-registration-codes/?declaration_type_code=&center_code=` → `{code, descEng, descArb}` shown "{descEng} - ({code})" |

Submit: `POST /api/filings/adc/request-filing/ {centerNameAr, centerNameEn, declarationType, declarationTypeTextAr, declarationTypeTextEn, requesterCode, requesterNameAr, requesterNameEn, centerCode, name, importJobNumber, state:<client uuid v4>}`; the result arrives asynchronously on websocket `adc_filing_number_response` `{state, filing_id, errors[]}` matched by `state`, then navigate to `/ae/adc/<filing_id>` (F_NEW L253-260, L400-427). Upcoming steps preview: import = Define exporter → Upload ACI documents → Upload customs declarations details → Payment of customs charges → Documents received; export = Upload customs declaration details → Payment → Documents received (F_NEW L436-500).

#### 3.4.4 Filing detail (F_ID module 8756)
Filing object fields used: `id, name, filingNumber, importJobNumber, declarationType, state, centerNameEn/Ar, exporterCompanyNameEn/Ar, importerCompanyNameEn/Ar, createdAt, submittedAt, completedAt, actors[{type, companyId, companyName, requiredDocuments, uploadedDocuments, allowedDocuments, canSubmitDocuments}], myRole, canDeleteFiling, numberOfMissingDocuments, eventLogs[{category, events[{type, createdBy, documentsInEvent, …}]}], uploadedDocuments[{id, type, name, isSubmitted, submittedAt}], receivedDocuments, numberOfDownloadableReceivedDocuments, unuploadableDocumentTypes` (F_ID L19-236, L980-1060, L1795-1805).
* Header: Filing number, Job number (Makasa), Exporter/Importer (copyable), Center code, Requested/Submitted/Completed on.
* **Filing progress** accordion (Collapse all / Expand all) with steps; import variant (`eI`, used when declaration type is import-side):
  1. Request filing number (done) → 2. **Define exporter** (state PENDING_FOREIGN_EXPORTER_SLCT): "Find exporter on CargoX" picker (company contacts) → `POST /api/filings/adc/filings/{id}/assign-foreign-exporter/ {companyId}`; or "Invite partner": `POST /api/filings/adc/invite-foreign-exporter-to-contacts/ {email}` → `{successful_invites, failed_invites}` ("Invitation sent. Partner must now accept the contact invitation. After this, it can be assigned to this filing.") (F_ID L1960-2110) → 3. **Upload ACI documents** (foreign exporter; "Waiting for the foreign exporter to submit ACI documents") → 4. **Upload customs declaration details** (importer; "Waiting for importer to upload customs declaration details") → 5. **Payment of customs charges** → 6. **Documents received** (download).
  Export variant (`ep`): Upload customs declaration details → Payment → Documents received.
* **Documents table**: per row document-type select ("Choose document type", `PATCH /api/filings/adc/filings/documents/{docId}/ {documentType}`; types from `GET /api/filings/adc/meta-data/` → `documents[{value,label,abbreviation,colorIndex}]`, excluding `unuploadableDocumentTypes`), Submitted badge + date, delete (`DELETE …/documents/{docId}/`), download (`GET …/documents/{docId}/download/`), "Download all documents" (`GET /api/filings/adc/filings/{id}/documents/download-all/` → `<name>_documents.zip`); "Required documents" checklist per actor; "Upload new" (`POST /api/filings/adc/filings/{id}/upload-document/`, `acceptFileTypes:"*/*"`) (F_ID L454-1100).
* **Submit filing** (signed): dialog Review → Prepare your blockchain key → Submit filing ("Sign & Submit"). Review shows sender, documents and fees from `GET …/{id}/price/` (`documentsFee`, `filingServiceFee` "Filings fee service", `total`, in 𝕌). Action: `POST …/{id}/prepare-submission/ {ethAddressForSigning}` → `{relayMessageHash}` → ethers `signMessage` → `POST …/{id}/submit/ {relayMessageHash, signature}`; per-document progress rows "Signing document … for <company>" (F_ID L1507-1760). Server errors surface via `errorDetails.errors`. Websocket `adc_submission_response`.
* **Approvals**: "Approval entities" (authority / status / comment) with "Each agency will need to review and approve your files, which may take several weeks." (F_ID L1112-1140, L1879-1886); "Waiting for ADC response" in PENDING_SUBMISSION_RESPONSE / SUBMISSION_ACCEPTED.
* **Payment of customs charges**: charges list `GET …/{id}/adc-charges/` → `charges[{descriptionEn, descriptionAr, amount}], total` in **AED**; "Payment type" fixed to "Facility (your ADC account)" (value 1); "Pay" → `PATCH …/{id}/start-payment/`; result via websocket `adc_payment_response` `{filing_id, errors}` (F_ID L1381-1500). Notification 39 `ADCPendingManualPayment` exists (manual payment path, inferred).
* Completed: download received documents; polling every 3 s while `numberOfDownloadableReceivedDocuments` > received (F_ID L1795-1800).

### 3.5 Filings API endpoints (module 5205, F_APP L17638-19302; export→URL mapping verified by script)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/filings/available/` | countries/authorities for the company |
| GET | `/api/filings/statistics/?service=` ; GET `/api/filings/statistics/export/?service&interval` (blob CSV) | dashboard |
| GET | `/api/filings/adc/declaration-types/` | |
| GET | `/api/filings/adc/center-codes/?declaration_type_code=` | |
| GET | `/api/filings/adc/customer-registration-codes/?declaration_type_code&center_code` | |
| GET | `/api/filings/adc/meta-data/` | document types |
| POST | `/api/filings/adc/request-filing/` | async via WS |
| GET / DELETE | `/api/filings/adc/filings/` (list: `searchString, limit, offset, inStates[], declarationTypes[], excludeStates[]`; delete: `{filingIds}`) | |
| GET | `/api/filings/adc/filings/{id}/` | |
| POST | `…/{id}/upload-document/`, `…/{id}/assign-foreign-exporter/`, `…/{id}/prepare-submission/`, `…/{id}/submit/` | |
| PATCH | `…/{id}/start-payment/` | |
| GET | `…/{id}/price/`, `…/{id}/adc-charges/`, `…/{id}/documents/download-all/` | |
| PATCH / DELETE | `/api/filings/adc/filings/documents/{docId}/`; GET `…/{docId}/download/` | |
| POST | `/api/filings/adc/invite-foreign-exporter-to-contacts/` | |
| GET / POST | `/api/filings/ae/mpci/connect/` | MPCI ID + operator type |
| GET | `/api/filings/ae/mpci/connected-delegations/`, `/api/filings/ae/mpci/shipping-lines/`, `/api/filings/ae/mpci/undg/` | |
| GET / POST | `/api/filings/ae/mpci/filings/` | list / create |
| GET / PATCH / DELETE | `/api/filings/ae/mpci/filings/{id}/` | |
| PATCH | `…/{id}/action/` ; POST `…/{id}/convert/`, `…/{id}/submit/`, `…/{id}/bill-of-lading/`, `…/{id}/attachments/`; DELETE `…/{id}/attachments/{attId}/`; GET `…/{id}/price/` | |
| + common | `/api/notifications/*`, `/api/units/`, `/api/user/`, `/api/subscriptions/plans/`, `/api/subscriptions/current-subscription/`, `/api/v3/companies/{id}/`, `/api/v3/companies/{id}/units/`, `/api/v3/companies/{c}/users/{u}/`, `…/blockchain-key/list/`, `…/contacts/list/`, `/api/v3/external-contacts/bdt/`, `/api/v3/location/unlocode/`, `/api/v3/structured-documents/templates/` (for app switcher), `/api/v3/feature-flags/`, `/api/v3/jwt-token/*`, `/api/v3/tfa/request/*`, `/api/v3/top-bar-notification/list/` (F_APP L37361-37745) | |

Realtime (F_998 L8161-8230): `adc_filing_number_response`, `adc_submission_response`, `adc_payment_response`, `mpci_message_recieved`, `mpci_attachment_message_recieved` (camelCase `contentType`, filtered by `attachmentId`), plus generic `notification`, `credits`, `company`, `top_bar_notification`, `single_logout`. Top-bar notification keys `filings_naic_mpci_submission_service_down`, `filings_naic_mpci_converter_service_down` are hidden in the documents app but shown in filings (C_123 L1086-1095).

### 3.6 Egypt ACI and other countries
No Egypt (`/eg/...`) authority module, form or endpoint exists in the filings bundles (searches for "nafeza", "ACID", "/eg/" return nothing beyond the flag icon and country-name lists). Egypt-related feature flags visible on the public flag endpoint (`external_api_nafeza_*`, `aci_envelope_transfers_enabled`, `chic_1726_ebl_aci_envelope_pair`, `ts_2909_nafeza_external_envelope_verification_enabled`) belong to the main app/back end. Notification type 41 `MoroccoCustomsVerificationExpiration` hints at a Morocco (PortNet) integration elsewhere (C_APP L107505-107550). "ACI" inside filings means the **ADC import "ACI documents"** uploaded by the foreign exporter.

---

## 4. Settings app — `settings.cargox.digital`

### 4.1 How it is used: iframe inside the main app
* Main-app routes with `meta.useSettingsIframeApp` (M_APP L3118-3140 company-network-landing, L3185-3205 company security / network / merge, L3325-3380 billing invoices & proforma — only when flag `dali2757_addons`, L3530-3560 personal details / preferences, L3605-3636 subscriptions & add-ons) render `<iframe id="settings-app-iframe" src={SETTINGS_APP_URL + route.path}>` (M_9629 L64-90).
* Protocol (`window.postMessage(…, "*")`):
  * main → settings: `{source:"envelopes-app", action:"route-change", payload:{path}}` (on Vue route update; waits up to 10 s for settings to echo), `{source:"cxo-envelopes-app", action:"iframe-visibility-toggled", data:{visible}}` (M_9629 L73-110).
  * settings → main (S_APP L3126-3190): `route-change {path, isExternalTrigger, forceIframeReload}` (on every Next `routeChangeComplete`, S_APP L27185-27205), `open-toast {…}`, `blur-host {isBlurred}` (modal overlay dims host), `click` (closes host dropdowns), `reload-window`, `personal-details-saved` (host refetches signed-in user, follows `?returnUrl`), `reload-to-home-page`.
* Stand-alone use still works (own header with Settings title) (inferred from shared shell code and CSP permitting top-level load).

### 4.2 Routes (build manifest `settings/_next__static__qUjwyhyW5uVw62siT54Ob___buildManifest.js.pretty`)

| Route | Purpose |
|---|---|
| `/` | spinner/redirect stub (S_…index L12-22) |
| `/account/company/billing/invoices` | invoices table |
| `/account/company/billing/proforma-invoices` | pro-forma (bank transfer) invoices |
| `/account/company/billing/payment/[payment-intent-id]` | pay a payment intent (Adyen) |
| `/account/company/billing/settle-overdue/[payment-intent-id]` | settle overdue (postpay/invoice) |
| `/account/company/merge` | duplicate-company merge review |
| `/account/company/network` (+`/join/[invite-id]`, `/landing`, `/landing/[invite-id]`) and `/company-network-landing[/invite-id]` | company network (HQ/child) |
| `/account/company/security` | company security settings |
| `/account/general/add-ons` (+`/edit-add-on/[id]?interval=`, `/payment/[payment-intent-id]`) | add-ons (MPCI prepaid packages) |
| `/account/general/finance-and-insurance` | placeholder: "Finance and Insurance — There are currently no institutions to display." (S_…finance-and-insurance L13-20) |
| `/account/general/subscriptions/subscriptions-overview` | plan comparison / choose plan |
| `/account/general/subscriptions/my-subscription` | current plan, users, billing |
| `/account/general/subscriptions/edit-subscription/[id]?interval=` | upgrade/downgrade flow |
| `/account/general/subscriptions/payment/[payment-intent-id]` | pay upgrade |
| `/account/general/subscriptions/settle-overdue` | pay overdue subscription |
| `/account/personal/details` | personal details |
| `/account/personal/preferences` | preferences |

Main-app-owned links used from settings: `${envelopesUrl}/account/company/buy-units/choose-amount`, `/account/company/details`, `/account/personal/details`, `…/purchase-user-licenses` (route helper `JZ.subscriptions()` / `JZ.billing()` / `J.addOns()`; strings in S_* files).

### 4.3 Billing: invoices & pro-forma (settings chunk `…3646-def397510eab2e2c.js.pretty`)
* Tabs "Invoices" / "Pro-forma invoices" ("View and manage all your invoices, including pending payments.") (L13-30).
* `GET /api/invoices/invoices/?limit&offset…`, `GET /api/invoices/proforma-invoices/…`, detail `…/{id}/`, PDF `…/{id}/download/?temporaryLoginToken=` (opened in new tab after polling `isDocumentReady`, see §4.11).
* Columns: Invoice number, Invoice issue date, Type, Payment deadline, Payment method, To pay (subtotal), Status, Action (Download; "Pay invoice" for credit-card invoices in UNPAID/OVERDUE); unpaid rows highlighted (L318-495).
* Invoice status: PAID "Completed", UNPAID, OVERDUE, CANCELLED, INVALID (L148-190; enum S_APP L4445-4451).
* **Invoice/payment types** (L672-707; enum S_APP L4381-4393): `credits` "Units purchase", `upgrade_subscription`, `recurring_subscription`, `overdue_subscription`, `overdue_user_licenses`, `store_card_on_file` (→ "Add-on" if `subscriptionMetaData.plan_type==="MPCI_PREPAID_FILINGS"` else "Subscription"), `settle_overdue_subscription` "Overdue payment", `subscription_user_licenses`, `integration_billing`, `settle_excess_volume_subscription` "Excess volume", `postpay` "PostPay".
* **Payment methods** (L712-731; S_APP L4452-4458): `bank_transfer`, `credit_card`, `paypal`, `manual_intervention`, `freight_pay` ("Freight Pay").
* **PostPay** billing block: Total / Paid / Net difference; per-service status ACTIVE "Enabled" / SUSPENDED "Suspended" / DISABLED; "PostPay disabled due to late payment. Contact us to re-enable." (L218-310). APIs `GET /api/billing/active-postpay/`, `POST /api/billing/create-postpay-payment-intent/`.
* Billing info: "Future credit card charges will be billed to the card ending in …", "Billing emails will be sent to …", "Manage billing contact" (→ main app company details) (L588-620).

### 4.4 Card payments (Adyen Web Drop-in) — settings chunk `…1132-e8bf70038b3625b9.js.pretty` L187-330, lib chunk `…0a5c932d…` (Adyen Web)
* `appConfig.adyen.clientKey` = `live_EPD22RGSBBDPDFLJSF47YWOGHEIHFNTN` (public client key in settings `index.html`), environment derived from key prefix (`live`/`test`) (L319).
* Drop-in created with `allowPaymentMethods:["scheme","alipay"]`, amount in minor units (currency exponent table for zero-decimal currencies UGX, VND, … XPF), `paymentMethodsResponse` from `GET /api/subscriptions/adyen-payment-methods/`, `locale` from UI (zh-Hans→zh-CN), `openFirstPaymentMethod:false`, stored cards removable only for users with `administrator_access` (L187-300).
* `onSubmit` → `POST /api/subscriptions/create-adyen-session/ {paymentIntentId, paymentMethod:{storedPaymentMethodId,encryptedSecurityCode} | {encryptedCardNumber, encryptedExpiryMonth, encryptedExpiryYear, encryptedSecurityCode}}`; 3-DS `onAdditionalDetails` → `POST /api/subscriptions/adyen-payment-details/ {paymentDetails}`; `handleAction` for returned actions; remove stored card → `POST /api/subscriptions/delete-stored-payment-method/ {token}`; status polling `GET /api/subscriptions/adyen-payment-intent/{id}/` (L262-330; S_APP L5077-5215).
* Stepper "Order details → Awaiting payment → Completion"; states "Your payment is being processed", "Payment completed", "Payment failed" ("Reason: {rejectReason}", "Retry payment"), "Payment for outstanding charges successful!"; order summary: Subscription plan / Price per user per month|year / Renewal date / Add-on type / Billing period; "Billed to" block (company name, full address, VAT identifier, billing emails) (1132 L1-170, L330-849).
* After Adyen redirect return (`redirectResult` on `/…/payment/…`), settings forces the host iframe to reload that path (S_APP L27185-27190).

### 4.5 Subscriptions (plans, entitlements)
* Plan types: `CORE` (the per-user platform subscription) and `MPCI_PREPAID_FILINGS` (add-on) (S_APP L4477-4480). Plan names: FREE, FREE_LEGACY, FREE_VIP, BASIC, STANDARD, PROFESSIONAL, PREMIUM (L4468-4476). Billing periods YEARLY/MONTHLY (L4464-4467); subscription payment methods CARD / CREDITS / PROFORMA (L4459-4463).
* Data: `GET /api/subscriptions/plans/` (plans by type: `{id, name, label, tier, isFree, minUsers, maxUsers, pricing:{MONTHLY|YEARLY:{price, currency, discountPercentage, volume, excessPrice}}, entitlements:{…}}` — shape inferred from usages in subscriptions-overview L13-560 and add-ons L60-230), `GET /api/subscriptions/current-subscription/` (`subscription.subscriptions[planType] = {activeSubscriptionPlan, activePeriod{pricing, usedVolume, endsAt}, upcomingSubscriptionPlan, upcomingPeriod, subscriptionHolderCompanyId}`, `trialEntitlements`, `outstandingPayments`).
* **Overview page** (S_…subscriptions-overview L1-1333): default interval atom YEARLY (L13); cards FREE_VIP/Basic ("basic access … no cost"; bullets "Basic functionalities", "Usage of ACI Egypt, UAE MPCI, ADC, HMM eBL", "Non-priority access to support"), **Standard** ("Up to {maxUsers} users"/"Unlimited users", "Enhanced user management", "Faster filing option", "Priority access to out support team"), **Professional** ("Approved IP addresses", "Approved domains", "Penetration test report", "ISO compliance report"); price "user/month", "annually/monthly invoiced", "Save {discountPercentage}% on yearly plan". CTA logic per card: Active / Choose / Upgrade now / Schedule (downgrade) / Scheduled / Change to yearly payment (L240-337). Comparison matrix "All features" grouped: Compatibility (Web application access); Security (Private-key secured transfer, Account recovery assurance + entitlements GRANULAR_PERMISSIONS, DEACTIVATE_USERS, IP_WHITELIST, ADVANCED_PASSWORD_STRENGTH_POLICY, IDLE_SESSION_TIMEOUT, APPROVED_DOMAINS, FORCE_LOGOUT, USERS_AUDIT_LOG); Units (BANK_TRANSFER_UNIT_PURCHASE, CREDIT_CARD_UNIT_PURCHASE); Functionality (ACI_FILINGS, AUTHENTICITY_VERIFICATION, TRANSFER_TITLE, DOCUMENT_TAGGING, DOCUMENT_CLASSIFICATION, ENVELOPE_TAGGING, CONTACT_MANAGEMENT, COMPLETE_AUDIT_LOG, GENERATE_PDF_AUDIT_LOG); Organizational (Maximum users "Up to N"/Unlimited, Minimum number of users, THIRD_PARTY_LOGIN); Delegations (DELEGATIONS_REPRESENT_COMPANY, DELEGATIONS_DELEGATE_TO_OTHER_COMPANY); Company network (flag `kbs_1201_enabled`: UNLIMITED_CHILD_COMPANIES, STATISTICS, USER_MANAGEMENT, CONTACTS_SHARING); Support (Document retention time "{n} years", support response "No guaranteed timeframe" / "Priority support queue" / "48 hours", PEN_TEST_REPORT, COMPLIANCE_REPORT) (L540-900).
* Full entitlement catalogue with titles/descriptions (settings chunk `…3763-b2ad0bb9960854ff.js.pretty` L300-441; enum S_APP L4399-4435): PRIVATE_KEY_SECURED_TRANSFER, ACCOUNT_RECOVERY_ASSISTANCE, GRANULAR_PERMISSIONS "Custom access control", DEACTIVATE_USERS, IP_WHITELIST, IDLE_SESSION_TIMEOUT, ADVANCED_PASSWORD_STRENGTH_POLICY "Force strong password", APPROVED_DOMAINS, CONTACT_MANAGEMENT, COMPLETE_AUDIT_LOG, GENERATE_PDF_AUDIT_LOG, BANK_TRANSFER_UNIT_PURCHASE, CREDIT_CARD_UNIT_PURCHASE, SECURE_NON_DLT_DOCUMENT_TRANSFER, ACI_FILINGS, AUTHENTICITY_VERIFICATION, TRANSFER_TITLE, DOCUMENT_TAGGING, ENVELOPE_TAGGING, THIRD_PARTY_LOGIN ("Microsoft 365 or Google Workspace"), CONNECT_3RD_PARTY_APPS, DELEGATIONS_REPRESENT_COMPANY, DELEGATIONS_DELEGATE_TO_OTHER_COMPANY, PEN_TEST_REPORT, COMPLIANCE_REPORT ("ISO 27001 and SOC II"), COMPANY_NETWORK_UNLIMITED_CHILD_COMPANIES, COMPANY_NETWORK_STATISTICS, COMPANY_NETWORK_USER_MANAGEMENT, COMPANY_NETWORK_CONTACTS_SHARING, FORCE_LOGOUT, USERS_AUDIT_LOG, NAIC_MPCI_FILING, NAIC_MPCI_ATTACHMENT, DOCUMENT_CLASSIFICATION ("…using AI analysis of uploaded content"), NAIC_MPCI_PREPAID_FILINGS. Entitlement check = union of `activeSubscriptionPlan.entitlements` over all plan types (add-ons S_…add-ons L1100-1120).
* **My subscription** (chunk `…9743…`): Current plan (renews on / scheduled downgrade / "Renewal unsuccessful" / "License payment unsuccessful" / HQ-managed "Renews {date} - HQ will assume|resume management"), "Change plan"; Users plan section: users in company "+{n} from network", "Users are paid for by HQ", unused licenses, "Manage users"; "Total price to pay per month"; Billing information & "Payments status" with "Pay now"/"View invoices"; outstanding-payment banners.
* **Edit subscription** (chunk `…8477…`): billing period radio (Monthly / Yearly "You save {x}%"), price table from `GET /api/subscriptions/price-breakdown/{subscriptionPlanId}/` (`pricing[interval]`, `currentNumberOfUsers`, `minimumNumberOfUsers` → "Upgrading requires a minimum of {n} licenses…"); upgrade → `POST /api/subscriptions/create-upgrade-payment-intent/` → payment page; downgrade → `POST /api/subscriptions/downgrade/ {interval, subscriptionId}` (effective at period end), cancel → `POST /api/subscriptions/cancel-downgrade/` ("I made a mistake, cancel downgrade"); summary rows Plan Type, Item price, Subtotal, Discount, Paid amount in this current billing period, Partial billing period adjustment (proration), Tax, Total "to pay on {date}", "Renews automatically every month|year" (L212-700).
* **Settle overdue**: `GET /api/subscriptions/overdue-price-breakdown/` → items; `POST /api/subscriptions/create-settle-payment-intent/` / `POST /api/subscriptions/settle-overdue/` → pay (S_…settle-overdue L1-314). Guards shown on actions: "You do not have permission to manage the subscription.", "Your company is currently using PostPay billing for this service.", "You cannot manage the subscription while you have outstanding payments.", "This action is only available while your payment method is set to card…" (S_…add-ons L1155-1180).
* `GET /api/subscriptions/number-of-users-breakdown/` (user-license purchase, main-app route `purchase-user-licenses`).
* Help pricing cross-ref: Basic free up to 10 users vs Standard (help `…398308-overview-of-subscription-plans-basic-vs-standard.md`), 10% yearly discount (`…398311-subscription-pricing.md`); renewal reminders 7 d (monthly) / 30 d (yearly).

### 4.6 Add-ons (S_…add-ons L1-1225; edit/payment page stubs)
* The only add-on type is **MPCI_PREPAID_FILINGS** ("UAE MPCI filing" → "Prepaid packages"). Tier cards (plans of that type except BASIC) show "Best for" (Small companies with low monthly volume / Medium … low to medium / Large … variable large monthly volume), "Filings per month" (`pricing.volume`, Unlimited when null), "Amount per filing after monthly volume breach" (`excessPrice`), monthly/yearly toggle, CTA Active/Upgrade/Downgrade/Scheduled/Reactivate add-on/Cancel add-on (L22-560).
* Usage widget "Filings counter": used vs volume, "Filings available until renewal:", "Exceeded by:", and excess banner "You have exceeded the number of filings included in your current billing period. The additional amount of {excessCharge} will be added to your next payment on {renewalDate}." (L60-240).
* Launch banner (client date check `new Date < new Date(2026, 9, 15)`): "UAE MPCI filing becomes mandatory on 1st October 2026", "CargoX will start charging for MPCI filing on 15th October." (L695-722).
* Header counter in all apps: "MPCI Filings" = `volume − usedVolume` with tooltip "Available number of filings in the current billing period" (C_123 L150-205).
* Prices are server data (not in bundle); help article gives Standard $159.95/200, Professional $184.95/300, Premium $199.95 unlimited, overage $2.00 per filing.

### 4.7 Company network (HQ ↔ child companies) — chunk `…905-0be33b305c995494.js.pretty`
* Overview: Headquarters tile (name, verified badge, VAT number, website, national registration number, Ethereum (ETH) address, phone), companies tree/table "Companies in the network", "Company invites" with status pending/joined/declined (enum S_APP L4440-4444).
* Invite child company ("Invite new child company"): **Invite by email** (`POST /api/company-network/invites/email/ {email}`) or **Choose from existing contacts** (`POST /api/company-network/invites/company/ {childCompanyId}`), with cost preview `GET /api/company-network/invites/costs/{id}/` → "Additional cost per month: … additional users"; blockers: outstanding payments, missing permission, unverified company ("Your company needs to be verified before you can invite child companies."), own company.
* Global network settings (`GET/PUT /api/company-network/settings/`): `manageUsers` ("Should child companies manage their users?"), `contactSharing` `share_all` | `no_sharing` ("Should child companies share their contacts with the whole network?"); gated by subscription.
* Join flow (`/account/company/network/join/[invite-id]`, landing pages): `GET /api/company-network/invites/incoming/{id}/`, accept `POST …/invites/{id}/accept/`, decline `…/decline/`; explanations "When your company joins the network, it will adopt the Headquarters plan…", higher-tier plan kept until expiry, lower-tier upgraded immediately; errors "Your company is already part of a different company network.", "Company network invite could not be found.". Other reads: `GET /api/company-network/`, `/me/`, `/invites/`, `/invites/incoming/`.

### 4.8 Company merge (S_…merge L1-726)
* `GET /api/company-merge/` → duplicate group (`duplicateGroupStatus` open/sealed, status `merge_in_progress` / `merged`, companies with Main vs Duplicate role: CargoX ID, address, VAT number, registration number, admins list, accept/reject state, `rejectReason`).
* Accept `PATCH /api/company-merge/accept/` (confirm "Merging company accounts is irreversible…"); Reject `PATCH /api/company-merge/reject/ {rejectReason, rejectMessage}` (S_…merge L459-470) with reasons `wrong_main_account`, `not_duplicate`, `need_more_info`, `inactive_email_duplicate`, `other` (free text ≤256) (L174-183, L462-540).
* Notices: verification status not retained; subscription/add-on inheritance rules (main company's configuration wins; duplicates' subscriptions not carried over); realtime `duplicate_group` websocket refresh (L557-566). Notifications 31-33 (CompanyMerge, …Stopped, …Merged).

### 4.9 Company security (S_…security L1-1962)

| Setting | UI | API |
|---|---|---|
| Approved IP addresses (entitlement IP_WHITELIST) | IPv4/IPv6 address or range "from – to" + description ≤50 ("Please enter a valid IP address.") | `POST /api/company-security/ip-addresses/`, `DELETE …/ip-addresses/{id}/` |
| Additional login security (radio) | NONE "No additional security required" / APPROVED_DOMAINS "Restrict login to approved domains only" / THIRD_PARTY_LOGIN "Integrate with third-party workspace for login" (each gated by entitlement) | `PATCH /api/company-security/additional-login-security/` |
| Approved domains (flag `kbs_1244_approved_domains`) | tag input of domains; warns about users with non-matching emails | `POST /api/company-security/approved-domains/ {domainName}`, `DELETE …/{id}/` |
| Third-party login | "Login with Google" / "Login with Microsoft" → `GET /api/external-auth/connect-workspace-url/?provider=` → `{loginUrl}` → `top.window.location.replace(loginUrl)`; connected state "{provider} workspace is enabled with domains …"; disconnect | `GET /api/external-auth/workspace-exists/`, `POST /api/external-auth/disconnect-workspace/` |
| Force strong password (ADVANCED_PASSWORD_STRENGTH_POLICY) | upper/lower/digit/special, min 12 chars; option "Force all users to change their password on the next login" | `PATCH /api/company-security/advanced-password-strength/` |
| Log out all users (FORCE_LOGOUT) | confirm dialog | `POST /api/company-security/force-logout/` |
| Idle session timeout (IDLE_SESSION_TIMEOUT) | Disabled or 5…120 min (step 5), stored in seconds | `PATCH /api/company-security/idle-session-timeout/ {seconds}` |

Read model `GET /api/company-security/` (shape inferred from usages: `securitySettings{additionalLoginSecurity, idleSessionTimeout, …}`, `ipWhitelist[]`, approved domains `items[]`, `nonMatchingUsers[]`) (L18-1180; timeout options L925-945).

### 4.10 Personal details & preferences
* **Details** (S_…personal__details L1-1956): logo upload (image only) `POST /api/users/update-logo/`; First name*, Last name*, Email (valid), Phone number ("Mobile number will be used to send verification code in case e-mail verification fails."; server validation `POST /api/phone-numbers/validate/`), Position / Title (`roleAtCompany`), Department / Branch select with add/delete (`GET /api/users/departments/`, `POST /api/users/add-department/ {departmentName}`, `DELETE /api/users/delete-department/`), save `POST /api/users/update-details/` (read `GET /api/users/get-details/`). **Email/phone change = 2-step verification**: send code to current email `POST /api/users/send-2fa-current-email/` (or current phone `…/send-2fa-current-phone/`), verify `POST /api/users/verify-2fa-current-email/ {email, tfaCode}`, then code to new email (resend `POST /api/users/resend-2fa-new-email/`), 6-digit codes, rate-limit "Too many requests…", fallback "Send code to mobile number", deliverability tips (whitelist @cargox.io / @cargox.digital). Notification preferences: `subscribeToPlatformNews`, `allowsBeingContactedByCargox` → `POST /api/users/update-notifications/`. Posts `personal-details-saved` to host.
* **Preferences** (S_…personal__preferences L1-568): Compact layout, Dark mode, "Skip transfer review step" (`quickSignAndTransfer`), Automatic document classification (`documentClassification`, admin only + entitlement DOCUMENT_CLASSIFICATION, badge "Subscription feature"), language select (en_GB English, ar_EG العربية, zh_Hans 中文, es_ES Español, pt_PT "Portugais", fr_FR Français, sl_SI Slovenščina, nl_NL Nederlands, ko_KR 한국어 — S_APP L35294-35304). Save writes cookie `cargox_interface` = JSON `{dark_mode, compact_layout, language}` merged with existing, `domain=.cargox.digital; Secure; SameSite=None` and `POST /api/users/update-preferences/` (read `GET /api/users/get-preferences/`), then asks host to `reload-window` (L40-90).

### 4.11 Settings API endpoints (module 15205, S_APP L4292-5741)
Company network: GET `/api/company-network/`, `/me/`, `/invites/`, `/invites/incoming/`, `/invites/incoming/{id}/`, `/invites/costs/{id}/`; POST `/invites/company/`, `/invites/email/`, `/invites/{id}/accept/`, `/invites/{id}/decline/`; GET/PUT `/settings/`.
Company security: GET `/api/company-security/`; POST/DELETE `ip-addresses/`; POST/DELETE `approved-domains/`; PATCH `additional-login-security/`, `advanced-password-strength/`, `idle-session-timeout/`; POST `force-logout/`.
Invoices: GET `/api/invoices/invoices/` (+`{id}/`, `{id}/download/`), `/api/invoices/proforma-invoices/` (+`{id}/`, `{id}/download/`).
Subscriptions: GET `plans/`, `adyen-payment-methods/`, `adyen-payment-intent/{id}/`, `price-breakdown/{id}/`, `overdue-price-breakdown/`, `number-of-users-breakdown/`, `current-subscription/`; POST `downgrade/`, `cancel-downgrade/`, `adyen-payment-details/`, `create-upgrade-payment-intent/`, `settle-overdue/`, `create-settle-payment-intent/`, `create-adyen-session/`, `delete-stored-payment-method/`.
External auth: GET `connect-workspace-url/`, `workspace-exists/`; POST `disconnect-workspace/`.
Users: GET `get-preferences/`, `get-details/`, `departments/`; POST `update-preferences/`, `send-2fa-current-email/`, `send-2fa-current-phone/`, `verify-2fa-current-email/`, `resend-2fa-new-email/`, `update-details/`, `update-logo/`, `update-notifications/`, `add-department/`; DELETE `delete-department/`; POST `/api/phone-numbers/validate/`.
Merge: GET `/api/company-merge/`; PATCH `accept/`, `reject/`. Billing: GET `/api/billing/active-postpay/`; POST `/api/billing/create-postpay-payment-intent/`.
Common v3 (S_APP L22214-22455): `/api/v3/companies/{id}/`, `/api/v3/companies/{id}/contacts/list/`, `/api/v3/companies/{c}/users/{u}/`, **`/api/v3/companies/{c}/users/{u}/get-temporary-login-token/`** — used to open invoice/pro-forma PDFs in a new tab: fetch `{token}` for self/self, then `window.open(<invoice download URL>?temporaryLoginToken=<token>)` because the JWT lives only in memory (settings chunk `…1132…` L775-800, `…3646…` L850-870), `/api/v3/external-contacts/bdt/`, `/api/v3/feature-flags/`, `/api/v3/jwt-token/create|blacklist|refresh/`, `/api/v3/tfa/request/email|sms/{loginType}/`.

---

## 5. Shared technology across the Next apps

### 5.1 Framework & libraries (with evidence)

| Concern | Library / version | Evidence |
|---|---|---|
| Framework | **Next.js 16.3.0** pages router, `_app.getInitialProps` (`appGip:true`), SSR per request, CSP nonces (docs: 16.2.6) | version string in `*/_next__static__chunks__main-*.js`; `__NEXT_DATA__` `appGip:true`; nonce attributes in index.html |
| UI runtime | **React 19.2.8** (docs 19.2.6) | `framework-*.js` |
| Styling | **Tailwind CSS v4.2.2**, fonts Roboto + Space Grotesk via `next/font` (`__variable_09454f __variable_6936ff`), CVA variants `(0,p.F)(base,{variants})`, `cx` class merge, custom tokens (`bg-page-color`, `add-bg-noise`, `text-neutral-light`, spacing `5xs…6xl`) | CSS header of `/_next/static/css/7c3fed0ed247cf04.css` (fetched); C_123 L362-370 |
| Design system | internal shared component package (buttons `$n`, inputs `A_`, number `oz`, select `pp`, currency `UG`, combobox `G3`, date, tabs `tU/JS`, modal `aF`, stepper `C1`, table `XI`, pagination `dK`, badge `JU`, alert `pu`, toast `QQ`, file input `np`, doc-type badge `XW/Gr`) identical in all apps (module 239 in create, 8087 in filings) — **(inferred)** a private npm workspace package | same export shapes & message ids in all bundles |
| Headless primitives | Radix UI (`RADIX:SYNC_STATE`, dropdown/popover), Headless UI (`headlessui-portal-root`, tabs), Floating UI | C_APP L15328-15376, L31673; module 461 |
| Server state | **TanStack Query v5** (`QueryCache/MutationCache` with `#private` fields, `useSuspenseQuery`), default `staleTime 1e4` in generated hooks | C_APP L76339-76800 (module 3833), L121656-121700 |
| API client | **Orval-style generated hooks** (`queryKey: ["/api/…", params]`, `{query, mutation}` options, `pathParams`) over a custom `fetch` mutator with `OpenAPI = {BASE:"", TOKEN, HEADERS}` and `ApiError{url,status,statusText,body,errorDetails}`; message = `body.detail` or status text; multipart when `Content-Type: multipart/form-data`; blobs for image/pdf/zip | C_APP L105932-106010 (module 6094), L121589-122445 |
| Client state | **jotai** atoms (+ `atomWithStorage` for `deletedTopBarNotifications`) | C_APP L123140-123170; C_123 L1060 |
| Forms / validation | **react-hook-form** + `@hookform/resolvers/zod` + **zod v4** (`.meta()`, `error:` option, `z.iso.datetime()`, `ZodISODateTime`) | C_APP L97071-98400, L13640-13793, L90711-91850; F_899 L548ff |
| Tables | TanStack Table (`createColumnHelper().accessor`) | C_APP L108134-109711; C_123 L2066 |
| i18n | **Lingui** (`@lingui/react` `Trans`/`i18n._`, compiled catalogs in `__NEXT_DATA__`, lazy `./<locale>.po` chunks: ar-EG, en-GB, es-ES, fr-FR, hr-HR, hu-HU, ko-KR, nl-NL, pseudo, pt-PT, sl-SI, sr-RS, zh-Hans); `<main dir="ltr">` (RTL ready for Arabic) | C_APP L76187-76338 (module 3807), L17334-17360; filings index.html `<main dir="ltr">` |
| Blockchain | **ethers v6.15.0** (Wallet from private key / encrypted JSON keystore, `signMessage`, MetaMask BrowserProvider class present) | C_APP L17818-32654; F_998 L6935-7029 |
| PDF | **@react-pdf/renderer** (+fontkit, yoga), **pdf-lib**, QR-code generator lib present | C_APP L35586-73604, L112669-121233, L96316-96335 |
| Phone | libphonenumber-js metadata | C_APP L78010ff |
| HTML | html-react-parser (notification titles, top-bar HTML) | create chunk 266 / C_123 L377 |
| WebSocket | react-use-websocket (`share:true`, infinite reconnect, backoff `min(1000·2^n, 30000)`) | C_APP L124960ff (module 9452), L75693-75764 |
| Cookies / JWT | js-cookie, `cookie.parse`, inline jwt-decode | C_APP L96211-96240, L75783-75830 |
| Payments | **Adyen Web** Drop-in (settings only) | settings chunk `0a5c932d…`, `…1132…` L187-330 |
| Misc | lodash (debounce), uuid v4, moment (filings date utils, inferred) | C_APP L76006-76070; F_NEW L83-101 |
| Analytics | **Matomo** (self-hosted via `https://matomo-proxy.cargox.digital`, cookies disabled, heartbeat), **ThumbmarkJS** browser fingerprint | C_APP L110624-110680 (module 7440), L123779-123830, L124461 |
| Error reporting | Sentry **CSP reporting only** (`report-uri https://sentry-proxy.cargox.cc/api/{10|15|18}/security/…`); no Sentry SDK found in bundles (inferred) | live response headers |
| Edge | Cloudflare (`server: cloudflare`, `cf-ray`), HSTS 30 d, `x-frame-options: DENY` on API | live headers |

### 5.2 Auth & session (identical code in all Next apps: C_APP L75765-76135; F_APP ~L8180-8540; S_APP ~L22680-22800)
* **Access token** (JWT) kept **only in memory** (jotai atom); decoded client-side for `exp`; before each API call `accessTokenGetter` refreshes if `Date.now() >= exp*1000` (single-flight) (C_APP L75830-75842).
* **Refresh**: `POST /api/v3/jwt-token/refresh/` with no body — relies on an HttpOnly refresh cookie shared on `.cargox.digital` (inferred: no token is read or sent by JS; only cookies can authenticate this call) → `{access}` (C_APP L75852-75866). On app start the provider tries refresh; failure ⇒ `onRefreshFail` ⇒ redirect to `https://cargox.digital/login?to=/<app>-redirect<path>` (C_APP L75947-75960, L76982).
* `authFetch`: on **403** it refreshes once and retries (C_APP L75962-75978).
* **Login (used by embedded re-auth dialogs)**: request 2FA code `POST /api/v3/tfa/request/{email|sms}/basic/` with `Authorization: Basic base64(email:password)`, then `POST /api/v3/jwt-token/create/ {verification_code}` with the same Basic header → `{access}` (C_APP L75872-75935).
* **Logout**: `POST /api/v3/jwt-token/blacklist/ {is_idle_session_logout}` then clear token (C_APP L75880-75900).
* **Idle timeout**: if user `security_settings.idle_session_timeout` is set, a debounced activity listener (mousemove/keydown/visibilitychange, 500 ms) writes cookie **`lastActivity=<epoch ms>`** on domain `.cargox.digital` (SameSite=Lax); a timer compares the shared cookie, so activity in any subdomain app keeps all apps alive; expiry ⇒ logout(`true`) (C_APP L76008-76090).
* **Single logout**: WebSocket message `content_type:"single_logout"` → redirect to login with `&isIdleSessionSignout` or `&isAllUsersLogout` (C_APP L76091-76125).
* Permissions: `user.roles` array; roles seen: `documents_app_document_manager` (create), `administrator_access` (settings: stored cards, doc classification) (C_123 L28-41; settings `…1132…` L280-287); main app also uses `USER_ROLE_ACCOUNTING_MANAGER` etc.

### 5.3 Cross-subdomain cookies (domain from `appConfig.cargoxInterfaceCookieBaseUrl = ".cargox.digital"`)

| Cookie | Written by | Content / use |
|---|---|---|
| `cargox_interface` | settings preferences (and main app) | JSON `{language, dark_mode, compact_layout}`; read server-side in `getInitialProps` of every app to choose locale (`language` `en_GB`→`en-GB`) and initial color scheme (C_APP L76835-76885; S_…preferences L40-70) |
| `lastActivity` | all apps | idle-session sync (above) |
| `sidebar-state` | shell | `expanded`/`collapsed`, read in `getInitialProps` for SSR layout (C_APP L35565, L77081-77090) |
| refresh-token cookie (name not visible) | backend | JWT refresh (inferred) |

LocalStorage: `notificationKey`, `open-mpci-homepage-on-login`, jotai `deletedTopBarNotifications`.

### 5.4 Runtime configuration
* `appConfig` is injected at request time from server env (C_APP L76966-76976): `ENVELOPES_CLIENT_URL` → `envelopesUrl`, `DOCUMENT_CREATOR_CLIENT_URL` → `documentCreatorUrl`, `FILINGS_CLIENT_URL` → `filingsUrl`, `MATOMO_URL`, `MATOMO_SITE_ID`, `DEPLOY_ENVIRONMENT`, `CARGOX_INTERFACE_COOKIE_BASE_URL`; settings adds `adyen.clientKey`; docs uses `DOCUMENTS_CLIENT_URL`/`documentsUrl`. Production values (index.html): envelopesUrl `https://cargox.digital`, filingsUrl `https://filings.cargox.digital`, documentCreatorUrl `https://create.cargox.digital`, matomo `https://matomo-proxy.cargox.digital`, deployEnvironment `production`.
* Non-production environments render a red badge: `local` "Local", `staging` "Staging", `review` "Review", `sandbox` "Sandbox" (C_123 L222-236). CSP allows `matomo-proxy.cargox.cc` / `.info` too → other environments on `cargox.cc` / `cargox.info` domains (inferred).
* CSP (create, live): `default-src 'none'; script-src 'self' 'nonce-…' 'strict-dynamic' https: 'wasm-unsafe-eval'; connect-src 'self' sentry-proxy.cargox.cc matomo-proxy.* data: fonts.gstatic.com; frame-src 'self' blob: data:` (blob iframes for PDF preview/print); settings additionally allows `*.adyen.com` for form-action/frame/img/connect.

### 5.5 Realtime channel
`wss://<same host>/ws/stream`, subprotocols `["access_token", <jwt>]`, shared socket, messages JSON `{content_type, data}`; consumers filter by `content_type`: `single_logout`, `credits` (updates header units = `(credits − reserved_credits)/1e5`), `notification`, `top_bar_notification`, `company`, `duplicate_group`, `adc_filing_number_response`, `adc_submission_response`, `adc_payment_response`, `mpci_message_recieved`, `mpci_attachment_message_recieved` (C_APP L75693-75764; C_123 L105-125, L1060-1095; F_998 L8161-8230; S_…merge L557-566).

### 5.6 Feature flags
* `GET /api/v3/feature-flags/` (public, no auth; same payload on every subdomain) → `[{name, is_enabled, rollout_percent, updated, id, enabled_user_ids[], enabled_company_ids[]}]`. Client evaluation (F_APP L19135-19167): unknown → fallback default; disabled → false; if `enabled_company_ids` non-empty → membership; else if `rollout_percent` set → `(last2digits(BigInt(companyUUIDhex)) + last2digits(BigInt(flagUUIDhex))) % 100 < rollout_percent`; else true. Gate component `<FeatureGate featureNames=[…]>`.
* Flag names used in these bundles: `enax689_envelopes_app_switcher`, `enax1462_external_contacts`, `kbs_1614_bdt_external_contacts`, `kbs_1201_enabled` (company network), `kbs_1244_approved_domains`, `enax663_bank_reverification`, `chic1564_show_test_submission_toggle` (MPCI test submission, inferred from name), `dali2757_addons` (main app billing via iframe).
* Full live list (58 flags on 2026-09-30; company ids omitted): aci_envelope_transfers_enabled ✔, automatic_transfer_of_trgo ✘, av_scanning ✔, av_scanning_block_encrypted_zips ✔, chic1310_enable_adc_import ✔, chic1446_mpci_ai_bl_parsing ✔(27 companies), chic1564_show_test_submission_toggle ✔(2), chic1789_enable_adc_all_declarations ✘, chic392_mock_adc_filings ✘, chic532_enable_ae_mpci_disaster_recovery_submission_api ✔, chic532_enable_sandbox_proxy ✘, chic_1726_ebl_aci_envelope_pair ✘, chic_2060_sid ✘, chic_2096_customs_verification ✘, ctr_rejection_testing ✘, dali2371_tradesun_precheck_documents ✔, dali2757_addons ✘, dali_2748_enable_aci_simulator ✘, dali_2809_improved_verifications ✔, dali_2822_llm_assisted_scoring_entity_resolution ✔, dali_2925_intercom_company_and_user_sync ✔, dali_2946_aci_refile ✔, dali_3214_bdt_legacy_send_sweep ✔, enable_ctr ✔, enable_dcsa ✔(1 company), enable_ebl_eg_notification ✘, enable_ebl_eg_validation ✘, enable_est_api ✘, enable_process_manager_for_dcsa_issue/pint/surr ✔, enax1172_transfer_title_and_possession_alt_flow ✘, enax1398_enable_customer_support_tool_webhook ✔, enax1462_external_contacts ✘(0 %), enax1466_enable_documents_list ✘, enax1690_data_processing_addendum ✔, enax663_bank_reverification ✘, enax689_envelopes_app_switcher ✔(20 companies), external_api_nafeza_acid_validation/attachment_validation/ebl_validation/sso_enabled ✔, external_api_nafeza_webhooks_enabled ✔, fido42_enable_structured_documents(_ui) ✔, fido595_enable_pdf_additional_fields ✘, kbs1422_inactive_companies_enabled ✔, kbs1422_verification_removal_enabled ✘, kbs_1201_enabled ✔, kbs_1238_enabled ✔, kbs_1244_approved_domains ✔, kbs_1614_bdt_external_contacts ✘, show_ebl_price_with_discounts_table ✔, ts2380_is_vat_required_for_all_countries ✘, ts2761_oauth_enabled ✔, ts318_disable_mts_acid_validation_response_caching ✔, ts474_save_dpa_to_jira ✔, ts_2909_nafeza_external_envelope_verification_enabled ✘. (Prefixes hint at internal teams: chic=customs/filings, dali, enax=envelopes, fido=documents, kbs=company/security, ts=trade services. `enable_process_manager_for_dcsa_pint` ⇒ DCSA **PINT** platform-interoperability transfers are live — cross-ref note 12.)

### 5.7 Analytics
Matomo per app (site ids 5 create/docs, 9 filings, 1 settings/main) with `disableCookies:true`, `setUserId(fingerprintHash)`, custom dimensions 1 `cargoxUserEmail`, 2 `fingerprintHash`, 3 `cargoxUserId` (C_APP L123786-123815); events `trackEvent(category, action, name, value)` (e.g. `document-creation/*`, `subscriptions/available-plans-tab-click`, `subscriptions/settle-overdue-pay-now-click`, `invoices/settle-overdue-pay-click`, `add-ons/upgrade-pay-now-click`). Fingerprint from ThumbmarkJS (logs to `https://logging.thumbmarkjs.com/v1/log`, C_APP L124461).

### 5.8 Common app shell (C_123 L42-1158; F_998 L8240-10222)
Header: sidebar toggle, home, CargoX logo + app name ("Document Creator"/"Filings"/"Settings"), environment badge, search box (documents/filings), **Units** balance ("Units" = credits/1e5, click → buy units in main app), **MPCI Filings** remaining counter (if add-on), **Subscription** chip → my subscription, **Notifications** bell (unread badge "99+", list with "Clear all" `POST /api/notifications/seen-all/`, "View all" → `${envelopesUrl}/account/notifications`, click marks seen and deep-links: `data.filingUrl` or structured document), Settings gear (red dot if company not `verified_bank && verified_dnb`), app switcher, user menu (Edit user details, Edit company details, Sign out, General T&C `https://cargox.io/terms-and-conditions/`, Privacy policy). Top bar banners from `/api/v3/top-bar-notification/list/` (`{key, type: info|warning|danger, content(HTML), is_permanent}`, dismiss stored). "Logged out" modal.

### 5.9 Notification types (C_APP L107505-107550; icon mapping C_123 L247-360)
0 Default, 1 Contact, 2 Credits, 3 EnvelopeReceived, 4 Invitation, 5 InvitationRejected, 6 BlockchainKey, 7 EnvelopeSent, 8 EnvelopeDeliveryFailed, 9 UserAddedBlockchainKey, 10 CompanyVerification, 11 CompanyVatNumberVerification, 12 DocumentDestroyed, 13 DelegationRepresentativeInvitation, 14 PayToCollectEnvelopeCreated, 15 DocumentIssueAndTransferSuccess, 16 DocumentIssueAndTransferFailure, 17 DocumentIssueOnPaperSuccess, 18 DocumentIssueOnPaperFailure, 19 DocumentAmendAndTransferSuccess, 20 DocumentAmendAndTransferFailure, 21 DocumentIssueSuccess, 22 DocumentIssueFailure, 23 AdcFilingApproved, 24 AdcFilingRejected, 25 AdcFilingCompleted, 26 Subscriptions, 27 UserDeactivated, 28 UserActivated, 29 UAEMPCIFilingUpdated, 30 CompanyNetworkInvite, 31 CompanyMerge, 32 CompanyMergeStopped, 33 CompanyMergeMerged, 34 UAEMPCIBillOfLadingParsingSuccess, 35 UAEMPCIBillOfLadingParsingFailed, 36 ADCForeignExporterAssigned, 37 ADCForeignExporterSubmittedDocuments, 38 ADCRequestForAdditionalInformationReceived, 39 ADCPendingManualPayment, 40 OCRReviewReady, 41 MoroccoCustomsVerificationExpiration. Notification JSON: `{id, created, titleLocalized (HTML), seen, notificationType, referenceId, data{companyName, relatedCompanyId, relatedCompanyLogoName, filingCountryCode, filingUrl, structuredDocumentId}}`.

---

## 6. Rebuild implications for a Kuwait platform (short, derived from the above)
* Split exactly like CargoX: a core "envelopes"/documents hub + separate micro-frontends for **document authoring** (DCSA 3.0 eBL JSON as canonical model + JSON-schema/zod-driven section forms + client-side PDF rendering), **filings** (country/authority routed modules; each authority = typed schema with EDIFACT-element metadata + async gateway responses over WebSocket), and **settings/billing** (entitlement-based plans, add-ons with volume/overage, card processor drop-in, PostPay).
* Keep document *content* as opaque JSON per template version (`form_strategy_id`, `schema_type/version`) so new templates (e.g. Kuwait customs forms, invoice/packing list) can be added without backend schema changes; keep issuance operations as **server-prepared hash → client wallet signature → server submits** (never ship private keys to the server).
* For Kuwait customs (KGAC) filings, the MPCI implementation is the best template: zod schema annotated with message-segment metadata, business-rule refinements, code lists with helper texts, AI pre-fill with per-field uncertainty flags, `convert` + `submit` + acknowledgement/assessment state machine.

---

## Open questions / gaps
1. **Backend contracts** are inferred from client usage only; response shapes for `/api/subscriptions/plans/`, `/api/filings/adc/filings/{id}/`, `/api/filings/ae/mpci/filings/{id}/` (e.g. `isFormEditable`, `isFormSubmitable`, next `action`) are partial — all return 401 without login.
2. **Actual plan/add-on prices and entitlement matrix per plan** come from the API; only help-center numbers are known (MPCI add-on $159.95/$184.95/$199.95; per-filing USD 2.00; Standard vs Basic features). Per-user subscription prices not visible.
3. What `POST /api/filings/ae/mpci/filings/{id}/convert/` produces (EDIFACT CUSCAR vs NAIC JSON) and how NAIC acknowledgements (ACK/assessment codes ACT/ACW/RFI/DNL/PSF/EXP) are received (webhook/polling) — only inferred from state names.
4. `etherlink_scan` / `document_hash` / `audit_logs` in eBL pdf-data are mapped but not rendered in the create bundle — probably consumed by another view (main app "document details"/verification). Which chain the eBL records live on (field name suggests **Etherlink**, a Tezos EVM L2) should be confirmed against notes 08/12.
5. The QR-code library bundled in create is not referenced by the PDF layouts we inspected; its use (verification QR on printed eBL?) is unconfirmed.
6. The refresh-token cookie name/flags are not visible client-side; SSO across subdomains is inferred from the parameterless refresh call and `.cargox.digital` cookie base.
7. ADC import flow details for the **foreign exporter's ACI document upload** (which document types are required per declaration type) come from `requiredDocuments`/`meta-data` at runtime — not enumerated in the bundle. "Facility (your ADC account)" is the only payment type in the UI; manual payment (notification 39) path unknown.
8. `docs.cargox.digital` — whether it is intentionally kept (e.g. for a partner/tenant or legacy links) cannot be proven from static assets; the main app no longer routes `docs-redirect`.
9. Egypt ACI in filings: flag icon and plan copy exist, but no module — timeline/plans unknown. Morocco customs notification (type 41) implies an integration not visible in these bundles.
10. `finance-and-insurance` is an empty placeholder ("There are currently no institutions to display."): no partners/offers are listed in any bundle.
11. The settings app's handling of `/account/company/network/landing` vs `/company-network-landing` (public, pre-login?) was not traced in full; both reuse chunk 905 components.
12. Pages rely on `getServerSideProps` only for `/documents/[id]` (redirect to `general`); other server-side guards (e.g. auth on SSR) are not observable.
