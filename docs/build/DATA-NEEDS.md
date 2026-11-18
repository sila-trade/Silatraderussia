# Data Sila needs from outside

What the platform reads from outside today, what it should read instead, and what it needs next: who to ask, what it
gives, what it costs, and where it stands. Kept current as each source is asked for, bought or connected. The admin
page lists the pending connections from `web/src/lib/sila/connections.ts`; this file is the full list behind it.

Status: **in use**, **in use, not official** (works, but not from the body that owns the data), **to ask** (an
agreement or a letter, usually free), **to buy** (a subscription or per-query price), **later** (a later stage).

## 1. Official customs data

| Data | Today | Official source | How to get it | Cost | Status |
|---|---|---|---|---|---|
| Kuwait's integrated tariff (12 digits, 13,412 lines, in force since 1 January 2025): duty, unit, restrictions | Read from hscode-kw.com, a commercial site that names no publisher (`server/scripts/refresh-tariff.ts`) | The General Administration of Customs (KGAC). Its harmonized system lookup on e.gov.kw searches line by line; no downloadable file was found | Ask KGAC for the tariff as a file (Excel or CSV) with duty rate, unit and the restriction and prohibition columns, and to be told of each change | Free: the tariff is public information | in use, not official; to ask |
| Check on the current file until KGAC's arrives | none | The GCC integrated tariff: the first 8 digits are common to the six states. Dubai Customs publishes it (Customs Notice 10/2025, HSCodeMaster) | Compare the first 8 digits and descriptions of every line with the GCC file; compare a sample of full lines with KGAC's lookup by hand; record the result in the admin status | Free | to do |
| Declared values accepted by customs (for valuation, section 2) | none | KGAC, from MicroClear | Ask for monthly aggregates only (section 2, tier 1) | Free, under the pilot agreement | to ask |
| Customs announcements and decisions | Read weekly from customs.gov.kw (`server/src/regulation/sources.ts`), changes reviewed before publishing | KGAC | in use | Free | in use |
| Licensed brokers, importer codes, each declaration's status in MicroClear | Entered by the parties; after filing, recorded by choice (ADR 0028) | KGAC e-services | An agreement with customs | Free | to ask |

**Recommended path:** one letter to KGAC asking for three things: (1) the tariff file and its updates; (2) the monthly
declared-value aggregates; (3) read access to licensed brokers and importer codes. In return Sila gives customs the
pre-arrival screening and the monthly integrity brief at no cost. Until the file arrives, the GCC cross-check runs on
the current tariff and its result is shown in the admin status, so the tariff's quality is measured, not assumed.

## 2. Valuation: a credible solution

**The rule stays as it is:** a reference price is a pointer for review, never a value. It never sets, replaces or
floors the declared value. The importer can explain a low price, and customs decides in MicroClear. This follows the
WTO Customs Valuation Agreement (transaction value, Art. 1; no minimum values, Art. 7; Decision 6.1 on asking the
importer) and the WCO Guidelines on a national valuation database as a risk assessment tool. A declared unit value
under half the reference is flagged for a close look (`LOOK_CLOSELY = 0.5` in `web/src/lib/sila/valuation.ts`, the
level of the EU's published method).

**What changes: the reference comes from the most credible source available, and each flag names its source.** The
sources in order of credibility:

| Tier | Source | What it gives | How to get it | Cost | Status |
|---|---|---|---|---|---|
| 1 | KGAC's accepted declared values | Median and range of unit value per 12-digit line, origin and unit, with the count of declarations, per month. No importer names. This is what a national valuation database is built from | Ask KGAC under the customs pilot (north star stage 2, "Data") | Free | to ask |
| 2 | Central Statistical Bureau, foreign trade statistics | Kuwait's imports by HS line and country of origin, CIF value and quantity, compiled from customs returns: official Kuwaiti unit values | Ask the CSB for the detailed file (line × country × value × kg), monthly or yearly | Free | to ask |
| 3 | UN Comtrade | Unit values per HS6 and origin as Kuwait reports them, the origin country's exports to Kuwait (mirror), and all countries (world fallback) | Today without a key, with tight call limits. A free key from comtradeplus.un.org lifts them. Premium (bulk and batch downloads) was USD 2,000 a year for an individual and USD 12,000 for a company in 2022's price list (confirm with subscriptions@un.org) | Free key; premium optional | in use (no key) |
| 4 | Commodity prices | For listed commodities (rice, sugar, edible oils, steel, fuels): the World Bank's monthly commodity prices and FAO's food price series | Public files | Free | later |
| 5 | The file itself | The proforma, the credit amount, the insured value and the freight against the invoice: the checks Sila already runs on every file | in use | none | in use |

**Refresh:** the national table every month; a line and origin not seen before is looked up when a file opens with it
(the case-specific pair), so a file never waits for the monthly run.

**What the owner does:**
1. Register at comtradeplus.un.org and generate the API key (free). I set it on the server.
2. Approve the KGAC letter (section 1) and a short letter to the CSB.

## 3. KYC and AML

| Source | What it gives | Use in Sila | Cost | Status |
|---|---|---|---|---|
| OpenSanctions | Sanctions from many more lists and spellings than the public lists Sila reads; politically exposed persons with relatives and close associates; companies a listed party owns or controls | One query per name when a party registers or changes: the company, who signs for it, and the account holder on its invoices. Daily rescreening stays on the official lists below, which are free | EUR 0.10 per match query, down to EUR 0.03 in prepaid bundles; entity lookups are free. Business use needs OpenSanctions' data licence: ask them for a quote | to buy |
| Dun & Bradstreet (D-U-N-S) | A foreign supplier matched to one company record by name, address, registration and tax number; its corporate family, owners and payment record | Supplier verification where no registry can be read (section 5) | By quote from D&B's Middle East office (dnbsame.com). No public price | later; on the admin verification page as "to be added" |

Official lists Sila already screens daily, free: the UN Security Council consolidated list, OFAC's SDN list, the US
Consolidated Screening List, the EU's financial sanctions list and the UK sanctions list. Kuwait's national terrorism
list is in section 5.

## 4. In use today

| Data | Source | Official | Note |
|---|---|---|---|
| Sanctions | UN, US (OFAC and the Consolidated Screening List), EU, UK | yes | Daily |
| Exchange rates | The Central Bank of Kuwait's daily table | yes, through a mirror | Read from frankfurter.dev (provider CBKKW). Read it from the CBK directly once it gives a stable file |
| Legal entity identifiers | GLEIF | yes | Registry watch on every LEI |
| EU VAT numbers | The European Commission's VIES | yes | |
| Politically exposed persons | Wikidata | no | Community data. OpenSanctions replaces it |
| Domain age of a supplier's e-mail | RDAP | yes | |
| Valuation references | UN Comtrade | yes | No key yet (section 2) |
| Tariff | hscode-kw.com | no | Section 1 |
| Regulation changes | customs.gov.kw, the Kuwait Ports Authority, PAFN | yes | Weekly; changes reviewed before they are published |

## 5. Needed next, from what the platform does

| Data | What it gives | Where Sila uses it | Who to ask | Cost | Status |
|---|---|---|---|---|---|
| Commercial registry (Ministry of Commerce and Industry) | A Kuwaiti company's registration, activities, partners and signatories, confirmed at the source | Registration of importers and brokers | The ministry: a data agreement | Free or by agreement | to ask |
| Kuwait Mobile ID (PACI) | The signer's identity by civil ID, and signing with it | Every signature on a binding act | PACI, or a provider already connected | By agreement | to ask |
| Kuwait's national terrorism list | Names Kuwait lists under UN Security Council Resolution 1373 | Daily screening | The Ministry of Foreign Affairs committee: the list in a stable published form | Free | to ask; entered from circulars until then |
| Chamber of Commerce and Industry (KCCI) | Membership and authenticated signatures | Exports: certificates of origin, attested documents | KCCI | By agreement | later |
| Approved conformity bodies and laboratories | Which inspection bodies, certificates and laboratories PAI and PAFN accept, including the halal bodies accredited by the GCC Accreditation Center | The agency plan on each file | PAI and PAFN | Free | to ask |
| Agency outcomes | PAFN's and PAI's release decisions with their references | Recorded on the file today by choice | PAFN, PAI | Free | later |
| Phytosanitary certificates (IPPC ePhyto Hub) | Certificates exchanged between plant protection bodies, verified at the source | Plant goods; PAFN | PAFN joins the hub; Sila reads what PAFN allows | Free | later |
| Company registries abroad | A foreign supplier's registration looked up in its own country (Saudi Arabia's Wathq, Qatar's Ministry of Commerce and Industry, the UK's Companies House) | Supplier verification | Each registry, or a provider covering them (D&B, section 3) | Subscription | later |
| Account ownership | That the account on a supplier's invoice is the supplier's own | Invoices and payment terms | The banks, or a payment network's account check (SWIFT Payment Pre-validation) | By agreement | later |
| Vessel and container events | Sailings, arrivals, container moves | Dates move by themselves; the arrival notice | The carriers' DCSA Track and Trace, or a vessel-position subscription | Free from carriers; subscription for positions | later |
| Port data | Vessel arrivals and berths at Kuwait's ports | Arrival, delivery orders, gate appointments (north star stage 3, "Flow") | The Kuwait Ports Authority | By agreement | later |
| eBL platforms | Title received from or passed to another eBL platform (DCSA PINT) | eBLs not issued in Sila | Each platform's onboarding | Free to connect | in use (built); each platform onboarded on request |
| A sealing certificate | A qualified certificate to seal Sila's records and declaration sheets (PAdES) | Proof the record came from Sila unchanged | A certification authority recognised in Kuwait | Yearly fee | to buy |

## 6. Asks, in order

1. **UN Comtrade key** (owner: register; free). Lifts the call limits on valuation references now.
2. **KGAC letter**: the tariff file, the monthly declared-value aggregates, brokers and importer codes.
3. **CSB letter**: the detailed foreign trade file.
4. **OpenSanctions**: a licence quote, then per-query screening at registration.
5. **Ministry of Commerce and Industry, PACI, the terrorism list committee**: when the pilot opens those doors.
6. **D&B**: a quote from the Middle East office, when foreign supplier volume warrants it.
