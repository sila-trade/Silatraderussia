# 05 — CargoX content hub, part 1 (group hub-A): history, partners, technology, business model and positioning

Research date: 2026-09-30.

**Scope.** This file covers all 104 files listed in `groups/hubA.txt`, which are cargox.io content-hub pages: blog posts, press releases, newsletters, video pages and a few SEO explainers. Coverage was as follows:
- **Read in full (97 articles):** every press release, partnership announcement, monthly review, event report, government/customs article and CargoX-authored opinion piece.
- **Skimmed for CargoX-specific facts (7 files):**
  - the generic parts of the academic article [A038], i.e. the bill-of-lading history in §1;
  - the Canada ACI eManifest guide [A041];
  - the single-window explainer [A082], whose method sections were read;
  - the Grow My Tree CSR page [A074];
  - the eBL software landing page [A069];
  - the two "Meet the Ladings" video teasers [A036, A080], which are one line each.

**Why.** We are building a comparable platform for Kuwait. This note pulls out everything the hub articles say about how CargoX was built, sold, certified and adopted by governments.

**Citation convention.** `[Axxx]` is the article number in the appendix (§11), which follows the order of `groups/hubA.txt`. The file for each article is `research/corpus/site/cargox.io__content-hub__<slug>.md` and its URL is `https://cargox.io/content-hub/<slug>`. Where a fact comes from outside hub-A, the path is given in full. **(inferred)** marks my own inference, and **[CONTRADICTION]** and **[OUTDATED]** flag source problems.

**Dating method.** Most press releases carry a dateline (for example "(Ljubljana, Slovenia - 7 March 2022)"), and that is the date used. Undated posts are dated from one of three things, each marked (inferred):
- their own content;
- the "Related content" cards on other pages, which show dates for the newest items;
- the Unix timestamp in the DatoCMS image URL.

Image timestamps near `1680450000–1684930000` (2 Apr – 24 May 2023) come from the **CMS migration** and are not publication dates. Later timestamps do match publication; for example A042's image `1774351484` = 2026-03-24, the same day as its dateline.

---

## 0. Executive summary: the ten things that matter most for a Kuwait build

1. **Government mandates, not marketing, drove scale.**
   - Before Egypt (2018–2020), traction was small. The production platform was "closing in rapidly to 1,000 smart bills of lading" in April 2019 [A012], and India was the "largest project to date" in 2020 [A015].
   - Once Egypt made ACI filing mandatory through the NAFEZA single window (trial March 2021, live/mandatory 1 Oct 2021), CargoX's customer count climbed as follows:

     | Date | Customers | Documents | Source |
     |---|---|---|---|
     | Mar 2022 | >75,000 | >1.1M | [A002] |
     | Jun 2022 | >100,000 | >1.5M | [A090] |
     | Mar 2026 | 160,000+ | >12M | [A042] |
     | Current landing page (2026) | 180k+ companies, 230k+ users | 14M+ | [A069] |

   - *(inferred)* Most registered companies are foreign exporters and forwarders who had to register so they could ship to Egypt.
2. **The Egypt model is a PPP with a contracted "gateway".**
   - Misr Technology Services (MTS) is a public-private partnership, 80% owned by the Egyptian government [A002] / majority-owned by the Finance Ministry [A040]. It builds and runs NAFEZA under a 20-year contract [A005].
   - MTS "authorized CargoX as its blockchain document transfer gateway service provider". The date is given as "March last year" = March 2021 [A002], or "since January 2021" [A090].
   - The legal basis is Egyptian Customs Law No. 207, which mandates ACI [A037].
   - The agreement was later extended to a longer-term deal, "a five…" (DESC truncated, probably five-year), and to air cargo and 30 points of entry [A002, A090].
3. **The pattern was repeated in the UAE and extended to customs-to-customs corridors.**
   - UAE MPCI (Maritime Preload Cargo Information): announced 15 Apr 2024; trials Jan–Jun 2025; service launched 31 Jul 2025; grace period until 31 Mar 2026 [A039, A094].
   - ACI for Abu Dhabi Customs [A101].
   - An MoU for an Abu Dhabi Customs ↔ Shanghai Single Window digital trade corridor [A027, A101].
   - Uganda: an MoU with the "TA-CargoX consortium" [A037].
4. **IG P&I approval was the key certification for the eBL business.**
   - CargoX was approved on **11 Feb 2020** [A038]. It was the first public-blockchain (Ethereum) eBL provider approved [A096, A039], after a process of about 18 months [A096].
   - CargoX's own authors call IG P&I approval "the only existing standardisation for a paperless system of the BL" [A038].
5. **Legal theory.** CargoX relies on contractual freedom through its rulebook/T&Cs where no statute exists [A069, A038], and on **UNCITRAL MLETR** where it has been adopted: "the legal framework in which CargoX relies upon" [A031]. It also points to the UK ETDA 2023 [A037].
6. **Technology as stated in the articles:**
   - **Blockchain.** Public Ethereum from 2018; by Feb 2021 also Matic Network/Polygon [A045]; later described as "public Layer 2 Ethereum… Proof of Stake" [A066].
   - **Documents as tokens.** Each eBL is an **ERC-721 NFT carrying a SHA-3 hash** of the document [A038].
   - **Encryption.** Content is encrypted and stored in "decentralized file storage" [A098]. CargoX says only the parties involved can see content and identities [A098, A085, A069].
   - **Keys.** Private keys authorize transfers, and hardware wallets (Trezor, Ledger Nano S) are optional [A098, A057].
7. **Integration-first go-to-market (GTM).**
   - "100% of all platform's functions are provided through API calls" [A001].
   - Channel partners include freight-forwarder networks, TMS/ERP vendors (CDM, Actual/DBA, Usyncro, Timber Exchange, CEBS, Youredi), port community systems (Portall/India) and trade-finance networks (Contour, China Systems, Finastra in hub-B).
   - UAE MPCI supports JSON/EDI, REST/EDIFACT/SFTP, an AI assistant, and email filing (planned) [A094].
8. **Pricing signals:**
   - The first eBL cost **$15**, about 15% of the courier cost; the company claims up to 85% savings [A028].
   - Registration is free, with a "quota of free documents" [A043]; there are "no onboarding fee" [A077] and "no licensing fees, no up-front costs" [A098].
   - Usage is paid in **credits / credit packs** [A015].
   - Transfers can be "pay to collect", where the recipient pays [A015]. For delegated ACI filing, the principal chooses who pays [A092].
   - Egypt compliance cost fell from >USD 600 to ≤USD 165 [A002, A092]. That is the trader's total compliance cost, not CargoX's fee (inferred).
9. **Positioning.**
   - "Neutral, public" blockchain versus carrier-controlled or private DLT platforms (TradeLens) [A051, A071, A089].
   - Interoperability: DCSA PoC, DCSA Standard Annex v2 (June 2026), TradeTrust (2025), Usyncro, the Arab Bank/FIATA PoC and a SWIFT PoC [A055, A078, A067, A084].
   - A digital-trade-corridor "neutral data exchange layer" for customs-to-customs exchange without direct integration, preserving data sovereignty [A027].
10. **Token/ICO origins.** CargoX began as a crypto-funded startup. Its sources refer to a "CargoX Whitepaper", a "Technology Bluepaper", "just being an ICO", "CargoX tokens being purchased… daily volume ~USD 100k on 31 July 2018" and planned Dai settlement with MakerDAO [A048, A097, A034, A103]. The hub never names the token ticker or the ICO amount (gap).

---

## 1. Dated timeline of CargoX history (from hub-A)

### 1.1 Pre-launch and token era (2017 – mid 2018)

| Date | Event | Details / metrics | Source |
|---|---|---|---|
| 2017–early 2018 (inferred) | Fundraising / token sale | Kukman: "One second we were raising funds for CargoX, and the next we were already presenting the Smart B/L…". Token holders are called "the community". The company promised a "CargoX Whitepaper" | [A103], [A048] |
| Early 2018 (undated; before Q2 2018; inferred) | **MakerDAO partnership** | Dai stablecoin to be used "as a means of settlement for Bill of Lading transactions", followed by escrow with locked-up Dai. MakerDAO to "help develop and audit the CargoX smart contracts". The press release says CargoX "will shortly publish its Smart B/L exchange protocol", run the first pilot shipment in Q2 2018 and release "the full-featured Smart B/L dApp later in Q2 2018". A "second stage of CargoX, a settlement system for global trade", would work like an L/C | [A034] |
| 11–13 Apr 2018 | **First live demo**: 6th International Logistics Congress, Portorož (SI) | Kukman demoed the full Smart B/L round-trip, freight forwarder → exporter → importer → release agent, "within minutes", in front of 250 people | [A047], [A064] |
| 12 Apr 2018 | **Beta / MVP opened to partners** | Demos ran at the same time in Portorož and Paris (French TLF; FIATA representatives present). The product was at "minimum viable product (MVP) stage", with production release targeted for end of Q2 2018 and Smart L/C "later in the year". First named partner: **Milšped Group** (Serbia) | [A064] |
| 19 Apr 2018 | University of Maribor, Faculty of Logistics (Celje) | Igor Jakomin (then CBDO) presented | [A024] |
| late Apr 2018 | Future Day, BTC City Ljubljana | EU Transport Commissioner Violeta Bulc visited the booth | [A060] |
| 3 May 2018 | Exclusive presentation at EC DG MOVE, Brussels | Jakomin met the department headed by Violeta Bulc | [A060] |
| 16–18 May 2018 | transport logistic China, Shanghai | Jakomin (CBDO). Kukman's China trip covered Hong Kong and Shunde/Foshan | [A025], [A103], [A048] |
| 31 May 2018 | EurTradeNet Annual 2018, Belgrade | Audience: the ETN alliance of customs-related service providers, with Eastern European customs guests | [A059] |
| May 2018 | Monthly review | "Final development stage"; partners testing. Published the "CargoX Business Overview and Technology Bluepaper, as promised in our CargoX Whitepaper" (the public version is redacted). Kukman: "differentiate ourselves from just being an ICO" | [A048] |
| ~May 2018 | Kukman blog "China, see you on the blockchain!" | States CargoX will stop announcing partnerships to protect business secrets. **[CONTRADICTION]** Many partnerships were announced from July 2018 onwards | [A103] |

### 1.2 First blockchain BL, launch, early partnerships (Jul 2018 – 2019)

| Date | Event | Details / metrics | Source |
|---|---|---|---|
| Jul 2018 | Joined **BiTA** (Blockchain in Transport Alliance) | Link only; the article is in hub-B | [A097] |
| 23 Jul 2018 | **Fracht AG** partnership (Basel) | Swiss, family-owned, >100 offices, >1,200 employees. CEO Ruedi Reisdorf: "the best start-up to bring blockchain to shipping" | [A007], [A097] |
| Jul 2018 | **OceanX** network strategic partnership | Smart B/L available to all OceanX NVOCC members | [A097] |
| **27 Jul 2018** | **First blockchain Smart B/L issued** for a real shipment | Shanghai → Koper on the *Ever Safety* (299.99 × 42.8 m, built 2007). One 20' TEU, 24.8 cbm of garments, 3,752 kg. Exporter: Hangzhou Doko Garments; importer: Metro d.d. (MANA stores); "shipped by one of the world's largest freight forwarders" | [A028], [A097] |
| 31 Jul 2018 | Token trading spike | "dramatic influence on the amount of CargoX tokens being purchased – daily volume of approximately USD 100k on 31 July" | [A097] |
| 19 Aug 2018 (arrival) / 23 Aug 2018 (PR) | **First Smart B/L completed** | Container released at the Port of Koper. **Cost $15, about 15% of the courier cost.** "Concluding our development and testing phase"; customer trials from Sept 2018. Kukman: BL costs cut by "up to 85%" | [A028], [A013] |
| 29 Aug 2018 | **Actual Group** (Koper; member of DBA Group) | PORT-Line port IT; runs the whole IT of the Port of Koper since 2004 | [A087] |
| 30 Aug 2018 | **DBA Group** (Italy, listed) via DBA Lab | Italy / Southern Europe integration | [A003] |
| 31 Aug 2018 | **Europacific** (Slovenian NVOCC / co-loader) | Plans to connect its own IT to CargoX | [A004] |
| 27 Sep 2018 | **Globalink & Global Value Network** (>200 forwarders) | | [A088] |
| 2–3 Oct 2018 | Smart Ports & Supply Chain Technologies, Rotterdam | Jakomin (now COO): "production-ready product" | [A095] |
| 11 Oct 2018 | **Berlin representative office** | Project Manager Francisco Montenegro. Planned offices in China, USA and India | [A009] |
| Oct 2018 | **Sprint International Express** partnership; FreightCamp (Pangea & Connecta networks, 400 members) | | [A014] |
| 29 Oct 2018 | JOC Logistics Technology, Las Vegas | Patrick Vlačič (legal advisor, former Slovenian transport minister) with BDP International. Platform "fully developed, tested, and deployed into the production environment" | [A053] |
| 13 Nov 2018 | FT/RSG Intelligent Business Awards 2018: shortlisted | Supply Chain Management category | [A070] |
| 13–15 Nov 2018 | TOC Americas, Panama | Vjeran Ortynski | [A051] |
| Nov 2018 | **IRU World Congress startup competition winner** (Muscat, Oman) | Chosen from 77 startups | [A057], [A050] |
| **14 Nov 2018** | **"First In The World": CargoX platform opens for business** | "Deployed to the Ethereum Network and the internet in its final form" [A050]. Built on BDTS. Document types: master BL, house BL, telex and express release, switch BL, sea waybill, custom attachments. L/C and escrow workflows. Hardware ledgers. Invitation system | [A057], [A050] |
| 15 Nov 2018 | NY Supply Chain Meetup (9th) | Jakomin (COO) | [A052] |
| 16–17 Nov 2018 | CryptoFinance, Oslo | Bojan Čekrlić (then *Product Manager*) | [A091] |
| 21 Nov 2018 | **#DataccioConnect Blockchain Innovation Award**, Dubai | Presented by Khamis Juma Buamin | [A063] |
| Nov 2018 | OceanX Network platform launch, Dubai | Link only | [A050] |
| 3 Dec 2018 | **ConsolFreight** (Miami) | eForwarder white-label; 600 members | [A044] |
| 10 Dec 2018 | **Global Cargo Alliance** (Dubai) | | [A018] |
| 29 Jan 2019 | **RoadLaunch / FactR** partnership (Hyperledger Fabric + IoT) | | [A019] |
| 7 Mar 2019 | **dexFreight** (Florida) | Ownership transfer "from 10 days to only 20 seconds" | [A017] |
| 10 Mar 2019 | SXSW Pitch 2019 finalist (Transportation & Delivery) | | [A062] |
| 20 Mar 2019 | Blockchain in Energetics conference, Ljubljana | Jaka Mele (CDO). Use case: certificates of origin in electricity trading | [A089] |
| 27 Mar 2019 | **COO Igor Jakomin departs** | **[CONTRADICTION/CHANGE]** He reappears as *Deputy CEO* in 2022–2023 [A040, A037, A005] | [A030] |
| Apr 2019 | Monthly review | "production platform is closing in rapidly to 1,000 smart bills of lading issued and transferred"; awaiting P&I club confirmation | [A012] |
| 16 Apr 2019 | **CDM Software Solutions** (US Customs-certified vendor; CDM Web Freight) | Integration into the Shipment Flow module | [A102], [A012] |
| May 2019 | **G2 Ocean** and **Manuchar NV** pilots concluded | | [A049] |
| 25–26 May 2019 | CLC Projects 15th Global Conference, Prague | | [A020] |
| 26 Aug 2019 | TLME Excellence Awards 2019: nominated twice | | [A020] (file also contains the TLME article) |
| 17 Sep 2019 | **RoadLaunch integration live** | "first publicly available integrated product… merges public and private blockchains" | [A079] |
| 24–26 Sep 2019 | Supply Chain & Logistics Summit, Antwerp (Peter Kern, *COO*); Home Delivery Asia, Singapore | | [A008] |
| 7–9 Oct 2019 | EC Digital Transport Days, Helsinki | Čekrlić (now *CTO*) | [A006] |
| 17 Oct 2019 | Moving Slovenia 3.0 | Jaka Mele (CDO) | [A071] |
| 11 Nov 2019 (award night) | **TLME 2019: won** "Most Innovative Solution 2019" and "Blockchain Innovation of the Year 2019" | Beat TradeLens, Panalpina pharma, Digital Silk Road | [A100] |
| 20–21 Nov 2019 | Sustainable Ocean Summit, Paris | | [A022] |

### 1.3 IG P&I approval, COVID, India, trade finance (2020 – 2021)

| Date | Event | Details / metrics | Source |
|---|---|---|---|
| 23 Jan 2020 | NYC Supply Chain Meetup #18 at IBM Garage | Alongside TradeLens | [A099] |
| **11 Feb 2020** | **IG P&I approval** | "after a year and half since starting the process". Earlier approvals: Bolero Feb 2010, essDOCS 2013, e-title 2015, edoxOnline 11 Jun 2019, WAVE 23 Dec 2019. CargoX is "the first public blockchain (Ethereum) Bill of Lading provider approved" | [A038], [A096] |
| Feb 2020 | "New generation of the CargoX platform" in final polishing, being tested by partners | Free blockchain BL transfer for companies trading with China "for a limited time" (COVID) | [A096] |
| ~Mar 2020 (inferred) | COVID work-from-home campaign | "Has no onboarding fee!" | [A077] |
| 11 Jun 2020 | **India: Portall Infosystems (PCS 1x) integrates CargoX BDT** | PCS runs in 19 ports with 16,000+ corporate stakeholders. CargoX is sold through the **P-CaSo** marketplace | [A073] |
| Jun 2020 | Joined **INATBA** | | [A015] |
| 24 Jun 2020 | Forward Together / Tech Cargo live eBL (India) | | [A065] |
| Jun 2020 | Abrao Group (India) first live eBL. India "part of the official document transfer channels". India's finance minister tweeted about the project | | [A015] |
| Jun 2020 | **Platform release notes: ">100 improvements"** | Pay-to-collect, RETURNED tab, Etherscan QR in audit logs, credit packs, SHA-1 hashes in tokens, and more (see §4.1) | [A015] |
| Jul–Sep 2020 | Vlačič & Čekrlić publish the academic paper in *Il Diritto Marittimo* | ERC-721 + SHA-3 model | [A038] |
| 14 Sep 2020 | Pitch Your Startup, Luxembourg: semi-finalist (Supply Chain) | "built atop the public neutral Ethereum blockchain" | [A021] |
| 28 Oct 2020 | **Contour** (Singapore trade-finance network on R3 Corda) partnership | | [A104] |
| Feb 2021 | Listed in the TFG/WTO/ICC "Blockchain & DLT in trade" publication | CargoX says it uses **Ethereum and Matic Network (now Polygon)**, not Quorum | [A045] |
| Jan / Mar 2021 | **MTS authorizes CargoX as NAFEZA gateway.** BDT "TRIAL" for sea cargo starts March 2021 | **[CONTRADICTION]** The authorization is dated "since January 2021" [A090] but "in March last year" [A002] | [A090], [A002] |
| 10 Mar 2021 | Selected for the FIATA e-FIATA BL (eFBL) proof of concept | "one of six eBL solution providers holding IG P&I approval" | [A086] |
| Jun 2021 | **Youredi** integration partnership (iPaaS; "Youredi Rapids eBOL connectivity") | | [A001] |
| ~Sep–Oct 2021 (inferred) | Arab Bank (Switzerland) + FIATA + CargoX + eDoxOnline eFBL cross-platform PoC | eFBL as an NFT moved wallet-to-wallet, triggering payment | [A084] |
| **1 Oct 2021** | **Egypt ACI via NAFEZA/CargoX becomes mandatory in Egyptian ports ("LIVE")** | | [A002], [A090] |
| 7 Oct 2021 | **Timber Exchange / Centersource** (Sweden) | ACID compliance for timber exports to Egypt | [A083] |
| 21 Oct 2021 | **China Systems** (Eximbills) | Digital Collections with Receivables Financing | [A054] |

### 1.4 Egypt scale-up, standards, memberships (2022 – 2023)

| Date | Event | Details / metrics | Source |
|---|---|---|---|
| early 2022 | WCO News 97 article "Blockchain document transfer" (referenced) | | [A040] |
| 24 Feb 2022 | **EBRD + QNB ALAHLI + Contour**: three test LC transfers using CargoX eBLs | | [A026] |
| **7 Mar 2022** | **Egypt extends the agreement long term**; air cargo; 30 sites | >1.1M documents, >75,000 customers. NAFEZA: 32k importers, 20k exporters, 2.2k brokers, 300 agents/forwarders, 74k foreign exporters, 12,000 transactions/day | [A002] |
| 12 May 2022 | Joined **ICC** | | [A010] |
| ~May 2022 (image filename "may-18"; inferred) | **Delegations** feature for Egypt ACI | | [A092] |
| 19 May 2022 | **FIATA eFBL live**: CargoX is one of 7 providers signed | Others: AKANEA, CargoWise, eDox Online, IST Networks, Nabu, uSyncro. >85,000 companies. IG P&I "only one of 7 digital platforms" | [A093] |
| 8 Jun 2022 | **Egypt ACI Air** | >1.5M documents, >100,000 customers. NAFEZA >90,000 companies | [A090] |
| 2022 | "first ever exchange of an electronic bill of lading between two platforms" (hub-B: *worlds-first-transaction-between-different-ebl-platforms*) | | [A067] |
| 1 Sep 2022 | Market report (survey of 400 executives) | | [A035] |
| Oct 2022 | Slovenian Logistics Association's Logistics Project Award | | [A005] |
| 2022 (Issue 3) | WCO News 99: "Egypt adopts innovative trade document exchange system" | ~4.5M import transactions in year 1; release time 3–9 days (was 16–29); revenue +13% | [A040] |
| 21 Feb 2023 | **CEBS Worldwide** (former TradeLens integrator) | >104,000 companies | [A016] |
| 29 Mar 2023 | 10,000 trees with GROW MY TREE (Tanzania) | | [A072], [A074] |
| 19–25 May 2023 | TLME Inspiration Awards 2023: shortlisted twice | | [A061] |
| 2023 | Took part in the **SWIFT** proof-of-concept trial | | [A067] |
| 12 Sep 2023 | Joined **ITFA** | >110,000 companies, >5M documents | [A011] |
| 20 Sep 2023 | UK ETDA 2023 in force. CargoX article: CargoX "played a pivotal role in shaping UK law" (unverified claim) | | [A037] |
| 2023 (inferred) | **Uganda**: government MoU with the "TA-CargoX consortium" | Article in hub-B: `uganda-ta-cargox` | [A037] |
| 12 Dec 2023 | **ELA Award 2023 "Project of the Year"** (NAFEZA + CargoX) | 116k businesses, >5.5M documents. "Upcoming customs systems of Uganda and Abu Dhabi" | [A005] |

### 1.5 UAE, interoperability, AI (2024 – 2026)

| Date | Event | Details / metrics | Source |
|---|---|---|---|
| ~Apr 2024 (image timestamp 2024-04-02; inferred) | **Usyncro interoperability** | Egypt ACI filing through Usyncro; eBL phase planned. **Bojan Čekrlić now CEO** | [A067] |
| 15 Apr 2024 | **UAE announces MPCI on the CargoX Platform** (NAIC) | 120,000 businesses, >6M documents. Trials Jan–Jun 2025, mandatory by Jul 2025 | [A039] |
| 17 Jun 2024 | Joined **BIMCO** | >125,000 companies, >7M documents | [A046] |
| 2024 | Canada ACI eManifest SEO guide. Mentions "advanced KYC checks" | | [A041] |
| Jan–Feb 2025 | "Meet the Ladings" video series (S1E2 28 Jan; S1E3/E4 11 Feb 2025) | | [A036], [A080] |
| ~13 Mar 2025 | **FIATA multimodal eFBL pilot** (Turkmenistan → Romania by road, rail and sea) during UNCITRAL WG VI's 45th session | >135,000 companies, >8M documents | [A058] |
| 25 Mar 2025 | **TradeTrust** (Singapore IMDA) framework adopted | 135,000+ users | [A078] |
| May 2025 | First live standards-based interoperable eBL transaction (DCSA). Article in hub-B | | [A055] |
| 1 Jul 2025 | BrainChain quiz (video; hub-B) | | related-content cards |
| **31 Jul 2025** | **UAE MPCI filing service live on CargoX**; programme live, grace period to 31 Mar 2026. "First certified service provider" (article in hub-B) | | [A094] |
| 17 Dec 2025 | Gold sponsor of the 2026 WCO Technology Conference | Showcases the Abu Dhabi–Shanghai DTC, Abu Dhabi ACI, UAE MPCI and Egypt ACI | [A101] |
| 4 Feb 2026 | "Facilitating truly global digital trade corridors" | MoU with Abu Dhabi Customs and Shanghai E&P International | [A027] |
| 24 Feb 2026 | Finastra partnership (hub-B) | | related-content cards |
| 4 Mar 2026 | Stablecoins / tokenised trade op-ed (hub-B) | | related-content cards |
| **24 Mar 2026** | **TradeSun Document Validation** (agentic AI), first for Egypt ACI | 160,000+ companies in >190 countries; >12M documents | [A042] |
| 7 May 2026 | APEC SOM2 Shanghai, digital trade corridors (hub-B) | | related-content cards |
| **4 Jun 2026** | **Adopts DCSA Standard Annex for eBL Platform Interoperability v.2** (approved by IG P&I) | >160,000 companies, 190 countries, 12M documents, 65+ document types | [A055] |
| 2026 (current landing page) | eBL software page | 14M+ documents, 180k+ companies, 230k+ users | [A069] |

### 1.6 Growth metrics as published (all self-reported)

| Date | Companies / users | Documents | Other | Source |
|---|---|---|---|---|
| Apr 2019 | n/a | ~1,000 Smart BLs | | [A012] |
| Mar 2022 | >75,000 customers | >1,100,000 | NAFEZA 12,000 transactions/day | [A002] |
| May 2022 | >85,000 companies and agencies | | | [A093] |
| Jun 2022 | >100,000 customers; NAFEZA >90,000 | >1,500,000 | | [A090] |
| 2022 (WCO) | "almost 100,000"; NAFEZA >95,000 | ~4.5M import transactions (NAFEZA, year 1) | | [A040] |
| Feb–Mar 2023 | >104,000 | | | [A016], [A072] |
| Sep 2023 | >110,000 | >5M | | [A011] |
| Dec 2023 | 116,000 | >5.5M | +13% government revenue in year 1 | [A005] |
| Apr 2024 | 120,000 | >6M | | [A039], [A067] |
| Jun 2024 | >125,000 | >7M | | [A046] |
| Mar 2025 | >135,000 | >8M | | [A058], [A078] |
| Mar 2026 | 160,000+ in >190 countries | >12M | | [A042] |
| Jun 2026 | >160,000 in 190 countries | 12M | 65+ document types | [A055] |
| 2026 landing page | 180k+ companies, 230k+ users | 14M+ | | [A069] |

**Notes on the metrics.**
- The "documents" count mixes eBLs with Egypt ACI filings and any other uploaded documents. The hub never separates eBL volume from ACI volume (gap).
- The drop in growth rate after 2023 matches Egypt reaching saturation, with the UAE added in 2025 (inferred).

### 1.7 People and titles over time (useful for dating and for contradictions)

| Person | Titles as they appear (date) | Sources |
|---|---|---|
| Stefan Kukman | Founder & CEO (2018 → 2023); "founder" (2024+) | [A057], [A016], [A072] |
| Bojan Čekrlić | Product Manager (Nov 2018) → CTO (2019–2020) → **CEO** (~2024) | [A091], [A006], [A032], [A038], [A067] |
| Igor Jakomin, Ph.D. | CBDO (Apr–May 2018) → COO (Oct 2018) → departed 27 Mar 2019 → **Deputy CEO** (2022–Dec 2023) | [A024], [A048], [A095], [A030], [A040], [A037], [A005] |
| Vjeran Ortynski | "senior fellow and advisor" (Apr 2018) → Chief Business Development Officer (Nov 2018–2022) → VP Business Development (Dec 2025) | [A064], [A051], [A031], [A033], [A101] |
| Peter Kern | COO (Sep 2019; digital-twins blog) → VP of Commercial (Sep 2023; Dec 2025) / VP of Sales (Mar 2025) | [A008], [A076], [A011], [A058], [A101] |
| Patrick Vlačič, Ph.D. | Maritime legal expert / legal advisor; former Slovenian Minister of Transport (2018–2020) → VP (Dec 2025) | [A053], [A038], [A101] |
| Jaka Mele | Chief Digital Officer (2019) | [A089], [A071], [A098] |
| Simon Ručigaj | Digitalization advisor & communication manager / Communications Officer (2020–2021) | [A001], [A043], [A056], [A085], [A099] |
| Francisco Montenegro | Project Manager, Berlin (2018–2019) | [A009], [A019], [A044], [A102] |
| Miha Lenič | Project Manager (Dec 2025) | [A101] |

---

## 2. Registry of partners, customers, governments and bodies

**Column meanings.** "Type" is the relationship class. "Date" is the first mention in hub-A. "What" is what the party does with CargoX, according to the article.

### 2.1 Governments, customs, PPPs and public programmes

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| **Misr Technology Services (MTS)** | Public-private partnership, 80% owned by the Egyptian government [A002] / majority-owned by the Finance Ministry [A040] | Egypt | Built and operates the **NAFEZA** national single window under a 20-year contract [A005]. **Authorized CargoX as its "blockchain document transfer gateway service provider"** for NAFEZA's ACI. Extended the deal long term in March 2022 (DESC: "into a five…"). Co-winner of the ELA Award | Jan/Mar 2021 → 2022 → 2023 | [A002], [A005], [A040], [A090] |
| Egyptian Customs Authority / Government of Egypt | Customs authority | Egypt | Receives ACI filings sent through CargoX BDT. ACI mandated by **Customs Law #207**; trial Mar 2021, mandatory 1 Oct 2021; air cargo added 2022 | 2021 | [A037], [A090], [A068], [A092] |
| NAFEZA (National Single Window for Foreign Trade) | National single window | Egypt | Integrates CargoX BDT for ACI. 26 government bodies integrated, 6 documents digitized, 11 eliminated, 30 sites | 2021 | [A002], [A040], [A092] |
| Captain Ossama al-Sharif / Gamal Kotb | MTS Chairman & CEO / MTS General Manager | Egypt | Spokespeople. Kotb co-wrote the WCO News article with Jakomin | 2022 | [A002], [A040], [A090] |
| **UAE National Advance Information Center (NAIC)**, under the **Federal Authority for Identity, Citizenship, Customs & Ports Security (ICP)** | Federal agency | UAE | MPCI programme: BL data must be filed before loading at the last foreign port. CargoX is a filing service and "first certified service provider" (hub-B). CargoX and NAIC built an account-linking mechanism between UAE and CargoX accounts | Apr 2024 → live 31 Jul 2025 | [A039], [A094] |
| **Abu Dhabi Customs** | Emirate customs | UAE | ACI for Abu Dhabi Customs. MoU for the Abu Dhabi Customs ↔ Shanghai Single Window digital trade corridor | 2023 ("upcoming") → 2025 | [A005], [A027], [A101] |
| Shanghai E&P International (Shanghai Single Window) | Single-window operator | China | Party to the DTC MoU with Abu Dhabi Customs and CargoX | ~2025 | [A027], [A101] |
| **Government of Uganda** | Government | Uganda | MoU with the "TA-CargoX consortium" for a trade-facilitation platform for Ugandan exporters. Described as an "upcoming customs system" | 2023 | [A037], [A005], [A039] |
| Government of India: Ministry/Department of Shipping, Department of Commerce, Ministry of Finance | Government | India | April 2020 advisory to accept electronic trade documents. Evaluated eBL, e-delivery orders, CoO and L/C. CargoX became "part of the official document transfer channels" through the PCS | Apr–Jun 2020 | [A073], [A015], [A038] |
| Indian Ports Association (IPA) & Federation of Indian Logistics Associations (FILA) | Port body / trade body | India | Pushed digitalization. IPA co-promoted PCS 1x | 2020 | [A073], [A033] |
| Portall Infosystems (promoted by JM Baxi Group) | PCS builder / operator | India | Integrated CargoX BDT into Port Community System 1x and its P-CaSo marketplace (19 ports, 16,000+ stakeholders) | 11 Jun 2020 | [A073] |
| European Commission DG MOVE (Commissioner Violeta Bulc) | EU executive | EU | Presentations (2018); Digital Transport Days (2019); DTLF | 2018–2019 | [A060], [A006] |
| UNCITRAL Working Group VI | UN legal body | intl | Multimodal eFBL pilot run during its 45th session as a case study for the draft Convention on Negotiable Cargo Documents | ~Mar 2025 | [A058] |
| World Customs Organization (WCO) | Intergovernmental | intl | Published CargoX/MTS articles (WCO News 97 & 99). CargoX was gold sponsor of the 2026 Technology Conference (booth G7) | 2022, 2025–26 | [A040], [A101] |
| Panama (Jorge Barakat, maritime affairs minister & AMP manager) | Government (event host) | Panama | Invited delegates to TOC Americas, where CargoX presented | Nov 2018 | [A051] |
| EBRD | Multilateral development bank | intl / Egypt | Ran LC digitalization trials with QNB ALAHLI on Contour + CargoX | Feb 2022 | [A026] |

### 2.2 Carriers, shipping companies and shipping-side pilot users

| Name | Type | Country | What | Date | Source |
|---|---|---|---|---|---|
| G2 Ocean | Carrier: open-hatch/breakbulk, ~130 vessels | Norway | Pilot concluded May 2019. Simulated Indian shipments from real historic BLs (2020). Testimonial from Leif Arne Strømmen (VP Innovation). "partnered with our platform" | 2019–2020 | [A049], [A073], [A033], [A069] |
| Evergreen (vessel *Ever Safety*; operator inferred from the "Ever" naming) | Carrier (vessel only) | Taiwan | The vessel carried the first Smart B/L shipment. The article does not name the carrier; the cargo "was shipped by one of the world's largest freight forwarders" (unnamed) | Jul–Aug 2018 | [A028] |
| Caspian Container Company (CCC) | Multimodal operator (sea, rail, land; 12 countries) | Switzerland / Caspian region | Carrier in the multimodal eFBL pilot (2,000 t fertiliser, Turkmenistan → Romania) | ~Mar 2025 | [A058] |
| OceanX Network | NVOCC network | Dubai | Smart B/L offered to all OceanX NVOCC members | Jul 2018 | [A097], [A057] |
| BDP International | Global forwarder / NVOCC (5,000+ staff, 133 countries) | US | Andrew McLoone on stage with CargoX at JOC 2018 | Oct 2018 | [A053] |

Note: DCSA member carriers (MSC, Maersk, CMA CGM, Hapag-Lloyd, ONE, Evergreen, Yang Ming, HMM, ZIM) are listed only as DCSA context [A033]. The hub-A articles do **not** describe carrier-issued eBL deals such as HMM or Evergreen. Those are on the site product pages (`site/cargox.io__hmm-electronic-bill-of-lading-cargox-platform.md`, `site/cargox.io__evergreen-electronic-bill-of-lading.md`), outside this group.

### 2.3 Freight forwarders, networks, NVOCCs, traders and pilot customers

| Name | Type | Country | What | Date | Source |
|---|---|---|---|---|---|
| Milšped Group | Logistics group | Serbia | First announced partner. Beta tester | Apr 2018 | [A064], [A057] |
| Fracht AG | Forwarder | Switzerland | Right to offer Smart B/L to its customers. Testimonial | 23 Jul 2018 | [A007], [A097], [A069] |
| Europacific | NVOCC / co-loader (Port of Koper) | Slovenia | Connects its own IT; sends OBLs and SWBs via CargoX | 31 Aug 2018 | [A004] |
| Globalink & Global Value Network | Forwarder networks (>200 members) | US (Oceanside) | Access for network members | 27 Sep 2018 | [A088] |
| Sprint International Express | Consolidator | (not stated) | Partnership | Oct 2018 | [A014] |
| Pangea Logistics Network & Connecta Airfreight Network | Forwarder networks (400 members) | — | FreightCamp presentation (channel) | Oct 2018 | [A014] |
| Ocean X, Freightalia, TPG Logistics | Networks / regional logistics | — | Named as "implementing" | Nov 2018 | [A057] |
| ConsolFreight | Consolidation platform (600 members; partner networks X2 Elite, Global Link, Security Cargo Network) | US (Miami) | Smart B/L added to its toolset | 3 Dec 2018 | [A044] |
| Global Cargo Alliance (GCA) | Forwarder network | UAE (Dubai) | Members to use CargoX for Smart B/Ls and certificates of origin | 10 Dec 2018 | [A018] |
| CLC Projects Network | Project-forwarder network (160 members, 120 countries) | — | Conference channel | May 2019 | [A020] |
| Manuchar NV | Trading / distribution | Belgium | Pilot concluded | May 2019 | [A049] |
| Metro d.d. (MANA stores) | Importer | Slovenia | Consignee of the first Smart B/L | 2018 | [A028] |
| Hangzhou Doko Garments Co. | Exporter | China | Shipper of the first Smart B/L | 2018 | [A028] |
| Forward Together | Forwarder network (launched 2020) | Ireland (Dublin) | Pilot, then offered to members. Founder Alejandro Gutierrez | 24 Jun 2020 | [A065], [A073] |
| Tech Cargo | Forwarder | India | Release agent in the pilot | Jun 2020 | [A065] |
| Globus Transitions ("Global Transitions" in [A073]) | Forwarder | India | Issuer of the Smart BL in the pilot. **[CONTRADICTION]** name spelling | Jun 2020 | [A065], [A073] |
| DeeEs Engineers India Projects → Parsteel Shelving Co. / Atlas Mega Steel | Shipper → consignee | India → (US?) | Live eBL shipment | Jun 2020 | [A065] |
| Abrao Group | Logistics | India | First live blockchain eBL | Jun 2020 | [A015] |
| FIATA member forwarder (unnamed) | Forwarder | — | Issued the multimodal eFBL | 2025 | [A058] |

### 2.4 Technology, software and integration partners

| Name | Type | Country | What | Date | Source |
|---|---|---|---|---|---|
| MakerDAO | DeFi / stablecoin (Dai) | global | "main technology partner" [A057]. Dai settlement and escrow plan; smart-contract audit | early 2018 | [A034], [A057] |
| Actual Group / Actual I.T. (member of DBA Group) | Port / logistics IT (PORT-Line, GASO-Line, BUSINESS-Line SAP) | Slovenia | Integrates Smart B/L into port / ERP systems. Runs Port of Koper IT | 29 Aug 2018 | [A087], [A069] |
| DBA Group / DBA Lab | IT consultancy (listed) | Italy | Integrates blockchain into port community / customs one-stop-shop tools | 30 Aug 2018 | [A003] |
| RoadLaunch / FactR | IoT freight platform on Hyperledger Fabric (IBM partner); FactR / Stellar payments | Canada (Paris, ON) | IoT/ERP feeds; hybrid public-private integration went live Sep 2019 | Jan & Sep 2019 | [A019], [A079] |
| dexFreight | Blockchain freight platform | US | Integrates Smart B/L; joint marketing; tokenized-debt financing idea | Mar 2019 | [A017] |
| CDM Software Solutions (CDM Web Freight) | Freight / NVOCC software; US Customs-certified; 673 customers, 20,910 users | US (Woodlands, TX) | Smart B/L in the Shipment Flow module | 16 Apr 2019 | [A102] |
| Youredi | Integration iPaaS | Finland (inferred) | Managed integrations for SMEs | Jun 2021 | [A001] |
| Centersource Technologies / Timber Exchange | Supply-chain automation for forestry | Sweden | ACID compliance, Egypt customs submissions, Arabic UI for Egyptian importers | 7 Oct 2021 | [A083] |
| China Systems (Eximbills) | Trade-finance software | China (Nanjing) | eBL ownership transfer triggered by acceptance of a digital Bill of Exchange (receivables financing). Also integrated with Enigio trace:original | 21 Oct 2021 | [A054] |
| CEBS Worldwide | Integrator (former TradeLens integrator) | (US/India, inferred) | Migrates TradeLens customers to CargoX | 21 Feb 2023 | [A016] |
| Usyncro | Multimodal SaaS (blockchain + AI) | Spain | Egypt ACI filing interoperability (ACID); planned eBL creation → transfer; Spanish Tax Agency module | ~Apr 2024 | [A067], [A093] |
| TradeTrust (IMDA) | Interoperability framework / network | Singapore | CargoX connects to the TradeTrust-supported public chain for cross-platform transfers | Mar 2025 | [A078] |
| TradeSun | Agentic-AI verification | (not stated) | "Document Validation" before filing (Egypt ACI first) | 24 Mar 2026 | [A042] |
| eDoxOnline (Global Share) | eBL provider (competitor) | — | Counterpart platform in the Arab Bank eFBL PoC | ~2021 | [A084], [A093] |

### 2.5 Banks and trade-finance networks

| Name | Type | Country | What | Date | Source |
|---|---|---|---|---|---|
| Contour | Trade-finance network (R3 Corda) | Singapore | Partnership: CargoX eBLs synced with Contour LC transactions | 28 Oct 2020 | [A104] |
| QNB ALAHLI | Commercial bank | Egypt | Issuing bank in three test LC transfers | 24 Feb 2022 | [A026] |
| EBRD | Development bank | intl | Sponsor of the trials | Feb 2022 | [A026] |
| Arab Bank Switzerland | Bank | Switzerland | Intermediary in the cross-platform eFBL PoC | ~2021 | [A084] |
| SWIFT | Financial messaging | intl | CargoX took part in a SWIFT PoC in 2023; standards collaborator | 2023 | [A067], [A039] |
| Finastra | Banking software | UK | Partnership, Feb 2026 (article in hub-B) | 24 Feb 2026 | related-content cards |

### 2.6 Memberships, standards bodies and certifiers

| Body | Relationship | Date | Source |
|---|---|---|---|
| **IG P&I (International Group of P&I Clubs)** | Approved system (11 Feb 2020). Later "approved" the DCSA Annex v2 standard that CargoX adopted | 2020, 2026 | [A038], [A096], [A055] |
| BiTA | Member | Jul 2018 | [A097] |
| INATBA | Member | 2020 | [A015] |
| ICC (and ICC UK) | Member (12 May 2022). ICC UK republished Jakomin's ETDA article | 2022–2023 | [A010], [A037] |
| ITFA | Member | 12 Sep 2023 | [A011] |
| BIMCO | Member | 17 Jun 2024 | [A046] |
| FIATA | eFBL provider (one of 7 at launch). PoC participant 2021. Multimodal pilot 2025 | 2021–2025 | [A086], [A093], [A058] |
| DCSA | eBL interoperability PoC participant (with ExxonMobil; hub-B). Adopted Standard Annex v2 | ~2022–2026 | [A069], [A055] |
| FIT Alliance, DTLF, WCO, UN/CEFACT, G7, UNCITRAL | "contributes to" / "established relationships" | 2023+ | [A016], [A069] |
| European Logistics Association / Slovenian Logistics Association | Award givers | 2022–2023 | [A005] |
| German-Arab Chamber of Commerce | Ran 6 webinars (>300 participants) on NAFEZA/ACI for exporters | 2021–2022 | [A040] |
| GROW MY TREE (Impact HERO) | CSR partner: 10,000 trees in Tanzania | Mar 2023 | [A072], [A074] |

### 2.7 Awards, competitions and recognitions

| Date | Award / recognition | Result | Source |
|---|---|---|---|
| Nov 2018 | IRU World Congress Startup Competition (Muscat) | **Winner** from 77 entrants | [A057], [A050] |
| 13–14 Nov 2018 | FT/RSG Intelligent Business Awards (Supply Chain Management) | Shortlisted | [A070] |
| 21 Nov 2018 | #DataccioConnect Blockchain Innovation Award (Dubai) | **Winner** | [A063] |
| 10 Mar 2019 | SXSW Pitch 2019 (Transportation & Delivery) | Finalist (5 of more than 800) | [A062] |
| 11 Nov 2019 | TLME Excellence Awards 2019 | **Won** Most Innovative Solution + Blockchain Innovation of the Year | [A020], [A100] |
| 15 Sep 2020 | Pitch Your Startup (Luxembourg), Supply Chain | Semi-finalist | [A021] |
| Feb 2021 | TFG / WTO / ICC "periodic table of DLT projects" | Listed | [A045] |
| Oct 2022 | Slovenian Logistics Association, Logistics Project Award | **Winner** | [A005] |
| May 2023 | TLME Inspiration Awards 2023 | Shortlisted ×2 | [A061] |
| 12 Dec 2023 | ELA Award 2023, Project of the Year (with MTS) | **Winner** | [A005] |

---

## 3. Technology evolution (as stated in the articles)

### 3.1 Product naming

| Period | Name used | Source |
|---|---|---|
| Early 2018 | "Smart B/L™" (trademarked); "Smart B/L exchange protocol"; "Smart B/L dApp"; "suite of supply-chain-related smart contracts" | [A034], [A064] |
| Late 2018 – 2019 | **BDTS**, "Blockchain Document Transaction System" (also misspelled "BTDS" [A089]). The "CargoX platform" is "based on BDTS", and "Smart B/L" is its "first solution" | [A057], [A053], [A062], [A102] |
| 2020 onward | **"CargoX Platform for Blockchain Document Transfer (BDT)"** | [A015], [A073], [A021] |
| 2023–2024 variants | "Platform for Digital Trade Document Transfer" [A072]; "Platform for Blockchain **Data** Transfer (BDT)" [A039], [A067], [A041]; "electronic trade documents (eTD/ETD)" [A058], [A067] | |
| 2026 | "fastest-growing secure data transfer provider"; "blockchain-based trade document platform" | [A055], [A042] |

*(inferred)* Over time the positioning moved away from "blockchain" and towards "secure data transfer" and "electronic trade documents".

### 3.2 Blockchain(s)

| Period | Claim | Source |
|---|---|---|
| 2018 | Smart B/L issued and transferred "on the Ethereum blockchain network". The platform was "deployed to the Ethereum Network… in its final form" (Nov 2018) | [A007], [A003], [A050] |
| 2019 | "The Ethereum Network (on which the CargoX Smart B/L™ is built)… CargoX chose it — while always maintaining options open to switch to any other network if it proves necessary." Ethereum testnets were used for testing | [A075] |
| 2019 | Hybrid with RoadLaunch: records kept "on multiple blockchains simultaneously". Ethereum for BL ownership; Hyperledger Fabric (RoadLaunch); Stellar (FactR payments) | [A079], [A019] |
| 2020 | Academic paper: "CargoX is using the public Ethereum blockchain". Private or consortium chains are "not suitable for the international transfer of documents of title" | [A038] |
| Feb 2021 | "Some graphics state CargoX uses Quorum — **we use Ethereum… and also Matic Network, recently renamed to Polygon**" (a hub-B article covers the Matic adoption: `cargox-utilizes-matic-network-efficient-real-time-blockchain-document-transactions-bdt`) | [A045] |
| 2021–2022 | Boilerplate: "Unbreakable, neutral, public Ethereum blockchain"; "built on the neutral Ethereum public blockchain for transaction and ownership validation" | [A002], [A054], [A104], [A090] |
| ~2024 (inferred) | Carbon study: "**We use the public Layer 2 Ethereum blockchain**", Proof of Stake. Measured 23 mg CO2e per transfer on L2 vs 150 g on Ethereum mainnet (as given) | [A066] |
| 2025 | Connects to "a public blockchain network supported by TradeTrust" for cross-platform transfers | [A078] |

*(inferred)* The "Layer 2" is Polygon PoS, given the Matic statement in [A045]. Strictly, Polygon PoS is a sidechain / commit chain, and the hub never names the chain in the 2024 study (gap).

### 3.3 Token model for documents and smart contracts

From the 2020 paper by CargoX's CTO and legal advisor [A038]:
- Each eBL is an **ERC-721 non-fungible token**. The token "includes a SHA-3 hash of the uploaded (binary stream) document". The text says Ethereum "relies on 256-bit Keccak/SGA-3 [sic]".
  - I checked the paper's sample hash: `889a81c2…c46c92d338` for the title string is **NIST SHA3-256**, not Ethereum's Keccak-256 (verified locally with Python `hashlib.sha3_256`).
- **Mint.** "The user calls a method on the smart contract, including the checksum code of the document. The smart contract… deposits the token… into the user's wallet and thus an eBL is born."
- **Transfer.** "The current holder… executes a method on the smart contract — using his/her private key — and deposits the document in another wallet."
- **Finalize or rescind.** A token "can be made inactive/finalized", either because the workflow completed or because it must be rescinded (a replacement BL, or conversion to paper). The contract "should check whether conditions match (for example only the issuer may rescind the token or whether the token has already been finalized)".
- The properties claimed follow from this design: a unique representation of the document; public, known ownership history; easy transfer; the document cannot be lost; it cannot be stolen in transit.
- **[CONTRADICTION]** The June 2020 release notes say "All tokens on the blockchain now include **SHA-1** hashes from individual documents to make it easier to verify their authenticity offline" [A015], whereas the paper says SHA-3 [A038]. They may be different fields, or the release note may be wrong (inferred).
- The Arab Bank / FIATA PoC also describes the eFBL as "an NFT… transferred from the eWallet of the seller to the eWallet of the buyer, triggering the payment automatically" [A084].
- Smart contracts are maintained centrally: "maintenance is provided by CargoX for all users at once" [A075]. MakerDAO was to "help develop and audit the CargoX smart contracts" [A034].

### 3.4 Company token, ICO and crypto settlement

| Claim | Source |
|---|---|
| "CargoX Whitepaper" and a promised "CargoX Business Overview and Technology Bluepaper" (the public version redacts business details) | [A048] |
| "differentiate ourselves from just being an ICO" | [A048] |
| "CargoX tokens being purchased — we hit a daily volume of approximately USD 100k on 31 July [2018]" | [A097] |
| Raising funds before April 2018 | [A103] |
| "settlement with crypto tokens will be provided in the future"; Dai for BL settlement and escrow | [A034] |
| The crypto community was "traditionally the marketing driver for blockchain projects"; CargoX met "investors, supporters" | [A091] |
| *(inferred)* By 2020 the token and ICO no longer appear in hub-A; payments are in platform **credits** | [A015] |

**Gap:** the token name/ticker, how the token is used on the platform (paying fees?), the ICO amount and date, and whether the credits are token-based are **not** stated in hub-A.

### 3.5 Storage, encryption, keys and identity

| Topic | Claim | Source |
|---|---|---|
| Document storage | "All documents are stored on a **decentralized file storage system in an encrypted form** to prevent peeking by anyone else except the parties involved." "No central storage… that could be targeted by hackers" | [A098] (Jaka Mele, ~2018–2019) |
| Storage (other wording) | "All document archives will be readily available in the **encrypted cloud storage**" | [A003], [A087] (2018) |
| Storage (overstated wording) | "The system stores documents and data securely encrypted on a public globally accessible blockchain network" | [A057] |
| Archive retention | "Our decentralized and encrypted digital archive ensures availability of your documents for the last **10 years**; the public blockchain stores the transactional history forever" | [A098] |
| Encryption | "military-grade encryption… to secure the confidential content of both documents and owner identities" [A033]. "All the original document contents are encrypted with military-grade cryptography and protected by private encryption keys" [A085]. "highly encrypted document tokenization" [A076] | |
| Confidentiality of metadata | "the transaction is visible on a public blockchain — but the sender, recipient, and content of the transfer are kept cryptographically confidential" [A085]. "Users' identities are not visible to unauthorized persons… only visible to those sharing the same B/L and after the users allow their identity to be recognized" [A098]. "no external party can access the document content or transfer detail" [A069]. "audit trail of events is only available to the participants involved" [A002] | |
| Keys / wallets | "only the holder of the private key can initiate the transfer of a document of title" [A038]. "users confirm all user authorizations and transaction verifications with extremely secure **hardware ledgers**" [A057]. Choose "hardware wallets… such as **Trezor or Ledger Nano S**" and a corporate security policy [A098]. "learn the basics about using blockchain ledger wallets" [A057] | |
| Login | "You can log in with your **blockchain key, or your username**, and you can always change your blockchain key for another one" [A056]. "Blockchain key authorizations are now much faster" (2020) [A015] | |
| Signatures | "verifiable electronic signatures for the non-manipulable electronic endorsement of bills of lading" [A076]. The document within the platform "is electronically signed" [A085] | |
| Identity / KYC | ACI filing requires "company verification" [A068]. Delegation needs verified accounts on both sides that are connected in contact lists [A092]. "advanced know-your-customer (KYC) checks" [A041]. "largest base of registered and verified customers" [A055]. "180k+ companies registered & validated" [A069] | |
| Audit / proof | Audit logs in PDF and HTML with a QR code to the **Etherscan** proof [A015]. Timestamps and a hash checksum for every action [A098]. Option to record any document on the blockchain [A015] | |
| Infrastructure claims | "no single point of risk… thousands of servers" [A056]. "censorship- and hack-resistant" [A077]. "no software updates are needed"; no VPN needed; browser-based [A098] | |

*(inferred)* The "decentralized file storage" is IPFS or a similar system. **IPFS is never named in hub-A** (gap). The different 2018 wordings (cloud vs decentralized vs "on the blockchain") suggest the marketing language was loose.

### 3.6 Integration surface

- "**100% of all platform's functions are provided through API calls**." Developer docs at `developer.cargox.digital` cover integration scenarios, authN/authZ, the API v3 reference, adding files from external sources, seamless user login, **webhooks**, auto-creating third-party client apps, examples and definitions [A001].
- The eBL can be sent "as convenient **PDFs or structured electronic data**", with ERP integration via API [A069].
- **UAE MPCI:** web UI; integrations "based on JSON and EDI", API integration "through REST, EDIFACT, or SFTP"; an **AI assistant**; filing via **email** planned; compliant filing "including when filing is delegated" [A094]. Earlier plan: a web app plus API endpoints for TMS/ERP, and "a connection mechanism for linking economic operators with both UAE and CargoX accounts" [A039].
- Integration partners are listed in §2.4. Youredi is the managed-integration option for SMEs [A001].
- Interoperability work:
  - RoadLaunch (2019) [A079];
  - Arab Bank eFBL cross-platform PoC (~2021) [A084];
  - "first ever exchange of an eBL between two platforms" (2022) and a SWIFT PoC (2023) [A067];
  - DCSA interop PoC [A069];
  - Usyncro [A067];
  - TradeTrust (2025) [A078];
  - DCSA live interoperable eBL transaction (May 2025) and **DCSA Standard Annex v.2** (Jun 2026) [A055].

### 3.7 AI (2025–2026)

- UAE MPCI "AI assistant to streamline and speed up the filing process" [A094].
- TradeSun "agentic AI verification layer": document checks, sanctions/AML and anomaly detection before filing. "Single click validation". Egypt ACI first, then planned for bank document presentations and other customs submissions. Landing URL `cargox.io/document-validation` [A042].

---

## 4. Product capability catalogue (every feature, screen, status and field named in hub-A)

### 4.1 Core document transfer ("envelope" model)

| Capability | Detail | Source |
|---|---|---|
| Email-like UX | "You upload the document, you select the recipients, **designate the release agent**, and off it goes". See when a document arrives, and see "documents… arriving your way before they are delivered" | [A056] |
| Envelope | "the envelope contains multiple documents of different types"; "no size limits" | [A085] |
| Company-centric accounts | "you are always represented as a company, not as an individual" | [A056] |
| Roles / access levels | "designate levels of access to message creation and sending"; multi-user workflows; team members "specialized for different tasks"; "managed team collaboration" | [A056], [A057], [A069] |
| Notifications & filters | Notifications pop-down; filters | [A056] |
| Business networking | Invite partners by email; connections are private ("only you two know it") | [A056], [A057] |
| Search | Tags and partial tags; search entries persist across tabs (2020) | [A015] |
| Pay to collect | "Send a document as 'pay to collect' (where the envelope's recipient pays for transfer). The recipient may **reject** the envelope with an optional message. This envelope is then returned to the sender" | [A015] |
| **RETURNED** tab | Holds returned documents (e.g. "when the blockchain transaction fails") and rejected ones ("when the recipient rejects payment upon collection"). The tab is visible only when not empty | [A015] |
| Blockchain recording option | "Users can pick whether the document gets recorded on the blockchain or not" (proof of sending or authenticity for any document) | [A015] |
| Transaction tracking | "Lookup… for blockchain transactions that are still in progress, with **ETA estimates**" | [A015] |
| Audit logs | PDF & HTML, with a QR code to the Etherscan proof | [A015] |
| Document copies | "custom text based on the document type". Destroyed documents show "**NULL AND VOID**" on the copy | [A015] |
| Amend / resend | "Documentation can be amended or resent if necessary, all within minutes" | [A057] |
| Endorsement | "Flexible endorsement types are available" | [A057] |
| Surrender / accomplishment / release | Buyer surrenders the eBL to the carrier or release agent for cargo release [A026], [A058], [A065]. IG P&I requires clausing, accomplishment, rejection and conversion to paper [A038] | |
| Finalize / rescind / convert to paper | Smart-contract finalization; conversion to paper is required by IG P&I | [A038] |
| Archive | Digital storage "included in service"; 10-year archive | [A069], [A098] |
| Credits | Credit purchase, **credit packs**, credit history itemization | [A015] |
| Affiliates | "Affiliate managers can now access data about their affiliates through the new and improved **affiliate dashboard**" | [A015] |
| UI | Browser-based ("most modern browsers"); account creation "takes 7 minutes"; errors highlighted | [A098], [A015] |

### 4.2 Document types named

- **2018 launch:** master BL, house BL, telex release, express release, switch BL, sea waybill, "other types of documents and custom attachments", certificate of origin ("transferred or exported"), L/C and escrow workflows (the bank joins the platform) [A057].
- **2020:** bills of lading, letters of credit, letters of indemnity, certificates of origin and other certificates, contracts, "anything else" [A056], [A077].
- **Boilerplate 2022:** "More than **65 document types** (eBL, eLC, Certificates, Contracts, Invoices)" [A002], [A090]; "65+ document types" (2026) [A055].
- **eBL landing page:** Carrier/Master BL, Sea Waybill, House BL, **FIATA eFBL**, **BIMCO eBL**; container / dry bulk / liquid bulk; negotiable and non-negotiable [A069].
- Filings: Egypt ACI (sea 2021, air 2022), UAE MPCI (2025), Abu Dhabi ACI [A090], [A094], [A101].

### 4.3 Egypt ACI filing features

| Feature | Detail | Source |
|---|---|---|
| ACI envelope | "compose and send a new **Egypt ACI digital envelope**, upload documents from your computer, set their properties, and… transfer them to Egypt Customs using BDT" | [A068] |
| Prerequisites | A CargoX account (free at cargox.digital) and completed **company verification** | [A068] |
| ACID | NAFEZA generates the **ACID number**, which is applied to trade documents (Usyncro flow) | [A067], [A083] |
| Pre-lodgement | Shippers "pre-lodge shipment documents and data electronically… prior to shipment arrival"; compliance checked before loading | [A090], [A040] |
| **Delegations** | A principal (foreign exporter or Egyptian importer) invites a verified, connected company as its **representative** (forwarder or agent). The representative files on the principal's behalf, and the principal can still add documents. The principal decides **who pays** (principal or representative); accounting reports are available to both. Many-to-many relations are allowed. A representative can appoint its own representative (**level 2**), but that company does not become the principal's representative, because representation "only runs one level deep". Either party can set up or end a relationship "in minutes". Help link: help.cargox.digital/en/egypt-aci/delegations/ | [A092] |
| Document Validation (2026) | TradeSun AI checks documents before the ACI filing | [A042] |
| Benefits claimed | Procedural steps reduced to 4; release time 29 → <9 days; compliance cost US$600 (min) → US$165 (max); 26 agencies integrated; shipments from anonymous exporters/importers prevented; national data warehouse; 6 documents digitized, 11 eliminated; WCO/TFA compliance | [A092], [A002] |

### 4.4 UAE MPCI features

- **Who files:** shipping lines, forwarders and NVOCCs.
- **What:** BL data sent to the NAIC before loading at the last foreign port of departure.
- **Channels:** web UI; JSON/EDI integrations; REST/EDIFACT/SFTP API; AI assistant; email filing planned; delegated filing supported.
- **Accounts:** UAE and CargoX accounts are linked.

Sources: [A039], [A094]. Further detail is in hub-B (`cargox-first-certified-uae-mpci-provider`) and on the site page (`site/cargox.io__uae-mpci-cargox-platform-filing.md`).

### 4.5 Trade finance flows described

- **Contour e-LC with a CargoX eBL, 6 steps** [A026]:
  1. The applicant opens an e-LC on Contour and nominates CargoX as the document source.
  2. The e-LC runs among the buyer, issuing bank, nominated bank and seller.
  3. The carrier issues the eBL to the seller, who presents it to the confirming bank via CargoX.
  4. The nominated bank verifies and forwards via Contour and CargoX.
  5. The issuing bank verifies, sets the payment date in Contour and transfers the eBL to the buyer.
  6. The buyer surrenders the eBL to the carrier for release.
- **China Systems:** the buyer's acceptance of a digital Bill of Exchange automatically triggers transfer of eBL ownership to the buyer and the remitting bank's payment to the supplier. Aligned with ITFA DNI/dDOC and MLETR [A054].
- **Arab Bank eFBL PoC:** NFT wallet-to-wallet transfer triggers payment; the bank acts as intermediary [A084].
- **MakerDAO (2018 plan):** Dai settlement and escrow [A034]. **dexFreight:** eBL factored or sold "as a tokenized debt instrument" [A017].
- eUCP incorporates eBLs into electronic presentation [A069].

### 4.6 Other feature and pilot claims

- Digital twin mode: the paper BL still travels while the eBL runs in parallel for evaluation. Alternatively the eBL "can be designated as the sole original document of title" [A076].
- Multimodal FIATA eFBL covering road, rail and sea in one document [A058].
- Cargo information and automation (location, temperature) is listed as an eBL advantage [A069]. How it is implemented is not stated (gap).

---

## 5. Business model and go-to-market

### 5.1 Pricing and fees stated in hub-A

| Item | Statement | Date | Source |
|---|---|---|---|
| First Smart B/L cost | "At **$15**, the cost of such a safe electronic Bill of Lading was… approximately 15% of the estimated usual price for a paper document to be transferred through courier services" | Aug 2018 | [A028] |
| Savings claim | "reduce their Bill of Lading issuing and processing costs by **up to 85%**" | Aug 2018 | [A028] |
| Up-front | "no investment necessary, **no licensing fees, and no up-front costs**"; "we provide all the necessary management of the CargoX infrastructure"; "free registration… open to anyone" | ~2018–19 | [A098] |
| Onboarding | "**Has no onboarding fee!**" | ~Mar 2020 | [A077] |
| Free tier | "sign up for a free account (with a **quota of free documents to send**)" plus a free demo | ~2020 | [A043] |
| Credits | "Credit purchasing on the platform has been simplified, and **credit packs** have been introduced"; "Credit history now includes itemization for how the credits were spent" | Jun 2020 | [A015] |
| Who pays | "**pay to collect**", where the recipient pays for the transfer and may reject | Jun 2020 | [A015] |
| ACI filing fees | In delegations, "the principal [can] designate whether the ACI filing services will be paid by the principal itself, or by the representative company", with "full accounting reports" | ~2022 | [A092] |
| Promotions | Free blockchain BL transfer for companies trading with China "for a limited time" (COVID) | Feb 2020 | [A096] |
| Egypt trader cost | "Compliance costs for shippers have also been slashed from more than USD$600 to USD$165, or less". This is a system-level trader saving, **not** CargoX's price list (inferred) | 2022 | [A002], [A035], [A090], [A092] |
| Industry context | CargoX's paper notes that the BIMCO eBL clause (2014) makes the charterer pay; that is easy "if an electronic trading provider charges per issued BL" and "almost impossible if there is a subscription fee that the shipowner pays". This argues for **per-document pricing** (inferred) | 2020 | [A038] |

**Gap:** hub-A publishes no actual price per eBL, per ACI filing or per MPCI filing, and no credit-pack price. Actual pricing is in the help centre, outside hub-A: `help/cargox.help__en__articles__398322-price-list.md`, `…398321-cargox-pricing-policy.md`, `…398311-subscription-pricing.md`, `…398372-ebl-pricing.md`, `…398409-egypt-aci-pricing.md`, `…422528-14-october-2021-change-to-the-pricing-of-egypt-aci-filing.md`, `…511133-what-is-the-cost-of-aci-air-filling.md` and `…712853-uae-mpci-payment-methods-pricing.md`. Those files also mention "units" and "subscription plans" as payment concepts.

### 5.2 Sales channels (as evidenced)

1. **Government mandate / single-window gateway.** This is the dominant driver: Egypt NAFEZA, UAE MPCI/NAIC, Abu Dhabi Customs ACI, Uganda, and the India PCS [A002], [A039], [A094], [A101], [A037], [A073].
2. **Forwarder networks** (members get access): OceanX, Globalink/GVN, GCA, ConsolFreight, Forward Together, Pangea/Connecta, CLC Projects [A097], [A088], [A018], [A044], [A065], [A014], [A020].
3. **Software embedding** in TMS, ERP, port and PCS software: Actual (PORT-Line), DBA, CDM Web Freight, dexFreight, RoadLaunch, Timber Exchange, Usyncro, CEBS, Portall P-CaSo marketplace [§2.4].
4. **Integrators / iPaaS:** Youredi [A001].
5. **Trade-finance networks and banks:** Contour, China Systems, QNB ALAHLI/EBRD, Arab Bank, SWIFT, Finastra (hub-B) [§2.5]. Bank-hosted presentations were also used, e.g. "the event was organized by our bank" in the horror story [A029].
6. **Standards bodies** used as distribution: FIATA eFBL (freight forwarders issue eFBLs on CargoX), BIMCO, DCSA, ICC, ITFA [A093], [A046].
7. **Regional offices / representatives:** Berlin (2018), with China, USA and India announced [A009]. An "affiliate" programme with an affiliate dashboard [A015].
8. **Events, awards and PR.** Around 30 conferences in 2018–2019 appear in hub-A. The monthly newsletter ran on Mailchimp (list-manage links). Media round-ups; video series ("Meet the Ladings", BrainChain quiz); SEO explainers (ACI eManifest, single window, telex vs waybill).
9. **Self-serve.** Free registration at cargox.digital, company verification, invitations to partners ("all process participants need to register… an invitation system is in place") [A057], [A068].

### 5.3 Target customers and markets

- **Segments:** freight forwarders, NVOCCs (the early core), exporters/importers, SMEs, carriers, release agents, banks and "governmental entities" [A057], [A009], [A011], [A005].
  - About CargoX (2023): "exporters, importers, shippers, freight forwarders, air/sea carriers, ports & customs authorities and financial institutions" [A005].
  - Industries: "supply chain, finance, manufacturing, trading, energy, and services" [A016], [A046]. Energy use case: electricity certificates of origin [A089].
- **Geography, in the order it appears in hub-A:**
  1. Slovenia/Adriatic (Koper; home base in Ljubljana);
  2. Hong Kong (early datelines "Hong Kong / Koper"; inferred holding or registration link — hub-A shows no detail);
  3. EU (Italy, Balkans, Germany);
  4. China (exporters);
  5. US (networks and software);
  6. Middle East (Dubai networks, 2018 awards);
  7. India (2020);
  8. **Egypt (2021+)**;
  9. **UAE (2024+)**;
  10. Uganda;
  11. China–UAE corridor (2025–26).
- **Adoption barrier CargoX identified:** all four core parties (shipping line, exporter, importer, release agent) must register before an eBL can flow [A033]. Government mandates solve this cold-start problem for filings (inferred).

### 5.4 Government-led adoption: the Egypt ACI playbook (reconstructed)

| Element | Egypt facts | Source |
|---|---|---|
| Legal mandate | ACI declarations mandated through **Egyptian Customs Law #207** | [A037] |
| Operator | MTS, a PPP (80% government) on a 20-year contract, builds and runs NAFEZA | [A002], [A005] |
| Private gateway | CargoX appointed "authorized blockchain document transfer gateway service provider". It connects the "international trade community" to NAFEZA | [A090], [A037] |
| Phasing | Decision in 2019 → trial Mar 2021 (sea) → mandatory 1 Oct 2021 → extended in Mar 2022 → air cargo (trial) Jun 2022 → 30 entry points | [A040], [A090], [A002] |
| Scope of data | Shipment documents and data pre-lodged before loading; ACID number | [A090], [A067] |
| Standards | WCO Single Window Compendium, SAFE Framework, Revised Kyoto Convention, WCO Data Model | [A040] |
| Change management | Training 2019–2022: 2,670 customs staff, 1,577 other government staff, 1,322 MTS staff, ~17,000 traders. Six webinars by the German-Arab Chamber (>300 participants). Local and foreign chambers relayed information | [A040] |
| Ecosystem | Third-party filing tools (Timber Exchange, Usyncro, TradeSun validation); delegations for forwarders | [A083], [A067], [A042], [A092] |
| Outcomes claimed | Release 29 → 9 days (WCO: 16–29 → 3–9 days); compliance cost >$600 → ≤$165; revenue +13%; ~4.5M transactions in year 1; 12,000 transactions/day; no document loss | [A002], [A040] |
| Next ideas | Trade-finance information exchange between monetary authorities and financial institutions | [A040] |

**Kuwait implication (inferred).**
- The Egypt model is replicable: a statutory ACI or pre-arrival mandate, a government-majority operator that owns the single window, and a licensed private "gateway" for foreign traders who have no local credentials.
- The gateway earns per-filing fees from foreign exporters and forwarders (inferred from the delegation "who pays" feature and from credits).
- A Kuwait build should provide, from day one:
  - delegation and representative models;
  - KYC / company verification;
  - multi-channel intake (UI, API, EDI, SFTP, email);
  - pre-filing validation;
  - an ACID-like shipment identifier.

### 5.5 Other business-model notes

- **Neutrality.** CargoX sells itself as a neutral, independent provider, arguing that "no shipping line wants to be dependent on its market competitor" [A038], [A051].
- **TradeLens exit as an opportunity:** CEBS migration offer (Feb 2023) [A016].
- **Sustainability as marketing:** tree planting; carbon study showing a paper BL at 975.54 g CO2e vs an L2 eBL at 35.17 g [A066], [A072].
- **Partner confidentiality policy** (2018): "decided not to announce partnerships and supporting companies anymore" [A103]. This was reversed in practice.

---

## 6. Industry and regulatory positioning (what CargoX argues)

| Theme | CargoX position | Source |
|---|---|---|
| **Public vs private blockchain** | Only public chains give decentralization, transparency and traceability; "private… are not suitable for the international transfer of documents of title". "Only public blockchain technology will bring all the benefits and help them avoid wall-gardened private DLT systems". Hybrid public+private (RoadLaunch) is acceptable. Carbon: PoS L2 is greener than "private blockchain based on Bitcoin using PoW" (an odd framing of competitors) | [A038], [A071], [A089], [A079], [A066] |
| **Neutral vs carrier platforms** | Positioned against "large, closed blockchain platforms provided by the shippers" (TradeLens), then offered migration when TradeLens closed | [A051], [A016] |
| **IG P&I approval** | "the only existing standardisation for a paperless system of the BL"; lists the approval criteria (endorsement, e-signature validity, sue/be sued, conventions apply, clausing, accomplishment, rejection, liability and insurance, exclusion of the Contracts (Rights of Third Parties) Act 1999, conversion to paper) | [A038] |
| **Legal basis for eBL** | Freedom of contract: "all parties… may agree to accept the electronic bill of lading as a valid document… Even if the laws… do not yet specifically establish electronic BL" [A069]. Contractual autonomy plus MLETR / Rotterdam Rules for B2G [A038]. "UNCITRAL MLETR is actually the legal framework in which CargoX relies upon" [A031] | |
| **MLETR adoption tracking** | 2021 adopters: Bahrain, Belize, Kiribati, Papua New Guinea, Paraguay, Singapore, UAE + ADGM. The UK ETDB was expected in 1H 2023. Germany/Japan (G7), USA (UCC), China, EU (eIDAS), France (Paris Europlace), Thailand. ICC goal: 100 countries | [A081] |
| **UK ETDA 2023** | In force 20 Sep 2023, replacing a 141-year-old paper requirement; £1bn by 2033; CargoX claims it "played a pivotal role in shaping UK law" | [A037] |
| **UNCITRAL negotiable cargo documents** | CargoX ran the multimodal eFBL pilot as a WG VI case study. The convention was expected to be approved July 2025 and adopted by the UNGA in late 2025 | [A058] |
| **Interoperability** | Three levels: technical (how), semantic (what) and legal (why). Legal and organizational interoperability are "the hardest nut to crack". Standards bodies UN/CEFACT, ISO, ANSI, NIST, DCSA and W3C should avoid technology lock-in [A032]. Later steps: DCSA PoC, TradeTrust, DCSA Annex v2. "CargoX and the other providers could have kept their users within their own networks. Instead, they have chosen to let them connect" [A055] | [A032], [A078], [A055] |
| **DCSA / FIT Alliance** | DCSA members named; DCSA estimate "1.2% of the 45 million B/Ls issued in 2021 were electronic"; FIT Alliance survey figures (28% eBL + paper, 5% fully eBL, 58% planning, 22% within 6–24 months; 71% see interoperability as a barrier). "All bills of lading will be electronic by 2030" (DCSA commitment, inferred) | [A033], [A066], [A069], [A055] |
| **FIATA eFBL** | Among 7 launch providers; eFBL through the FIATA API with "certified information on member companies". The issuer chooses paper or PDF | [A093] |
| **BIMCO** | Member (2024); "tools for creating and transferring BIMCO and other standardised eBLs" [A046]. **[OUTDATED]** The landing page still says CargoX "will support… as soon as the standard becomes publicly available" [A069] | |
| **ICC / ITFA / trade finance** | ICC COVID memo (2020) urging governments to void paper requirements; UCP600 / eUCP; ITFA DNI | [A031], [A038], [A069], [A054] |
| **Customs and single windows** | UNNExT 5-stage model; WCO Data Model; "implementing modern single-window systems with public blockchain… CargoX has a market-leading solution" | [A082] |
| **Digital trade corridors** | The three barriers are customs-system interoperability, trust/sovereignty/data quality, and slow technology adoption. CargoX proposes itself as a "**neutral data exchange layer**" so each customs authority "receives only what they need… while maintaining data sovereignty", without direct C2C integration. Future: "**digital trade blocs**", reusable legal, identity, data-exchange and audit components. Regional examples: ASEAN DEFA, IMEC, Western Balkans Customs Integration, Baltic–Black Sea DTC, UK DTCs | [A027], [A101] |
| **COVID framing** | Contactless, distributed teamwork; India's April 2020 advisory; Brazil customs accepting eBLs | [A031], [A032], [A073], [A077] |
| **Survey on adoption barriers** | 400 executives: lack of knowledge; incompatibility between platforms (45%); cybersecurity; 27% legislative / regulatory | [A035] |

---

## 7. Contradictions, inconsistencies and outdated statements

| # | Issue | Sources |
|---|---|---|
| 1 | NAFEZA gateway authorization date: "since **January 2021**" vs "**March** last year [2021]" | [A090] vs [A002] |
| 2 | Hash algorithm: tokens include **SHA-1** hashes vs eBL token has a **SHA-3** hash (the sample in the paper is SHA3-256, not Keccak) | [A015] vs [A038] |
| 3 | Storage: "decentralized file storage system" vs "encrypted cloud storage" vs "stored… on a public… blockchain network" | [A098], [A003]/[A087], [A057] |
| 4 | Blockchain: Ethereum mainnet (2018–2022 boilerplate) vs "Ethereum… and also Matic/Polygon" (2021) vs "public Layer 2 Ethereum" (carbon study). The boilerplate "public Ethereum" persists in 2022 PRs after the Polygon move | [A002], [A090], [A045], [A066] |
| 5 | Igor Jakomin "departing" as COO (Mar 2019), but Deputy CEO in 2022–2023 (rehired; inferred) | [A030] vs [A040], [A037], [A005] |
| 6 | Peter Kern: COO (2019–2021) vs VP of Commercial (2023, 2025) vs VP of Sales (Mar 2025) | [A008], [A076], [A011], [A058], [A101] |
| 7 | Count of IG P&I-approved systems: "six" (2020, 2021) vs "only one of 7" (May 2022) vs "one of the first public blockchain-based eBL providers" (2025) vs "first public blockchain-based eBL provider" (2024). The number simply grew over time; "first public blockchain" competes with WAVE (Dec 2019), which [A038] calls "the first to be fully decentralised" | [A096], [A086], [A093], [A078], [A039], [A038] |
| 8 | MTS expansion: "Misr Technology **Services**" vs "Misr Technology **Systems**" | [A002] vs [A037] |
| 9 | NAFEZA user counts in the same period differ: >75k customers (Mar 2022) vs NAFEZA >90k (Jun 2022) vs >95k (WCO 2022) vs CargoX >100k (Jun 2022) | [A002], [A090], [A040] |
| 10 | Release-time claim: 29 → 9 days (PRs) vs WCO "3 to 9 days… 16 to 29 days before" | [A002] vs [A040] |
| 11 | Pilot issuer name: "Globus Transitions" vs "Global Transitions" | [A065] vs [A073] |
| 12 | BIMCO eBL: "offers robust tools for creating BIMCO eBL" (2024) vs landing page "will support… as soon as the standard becomes publicly available" **[OUTDATED]** | [A046] vs [A069] |
| 13 | Partnership disclosure: "decided not to announce partnerships… anymore" (2018) vs many announcements afterwards | [A103] |
| 14 | MLETR 2021 list: "seven states" but seven countries plus ADGM are listed | [A081] |
| 15 | [A081] claims "approximately 80 percent of countries adhere to the Anglo-Saxon legal system". This is factually dubious: common-law jurisdictions are a minority | [A081] |
| 16 | "BDT" expansion drifts from "Blockchain **Document** Transfer" to "Blockchain **Data** Transfer" (2024) | [A039], [A067], [A041] |
| 17 | Copy-paste error: the DBA Group PR mentions "users of the Actual Group software" | [A003] |
| 18 | Duplicated or merged content in the corpus: [A008] holds two articles (Antwerp and Singapore); [A020] holds the TLME 2019 nomination plus CLC Prague; [A061] repeats itself | corpus artefacts |
| 19 | ACI naming: the Canada "Advance **Commercial** Information" guide sits next to Egypt's "Advance **Cargo** Information" (SEO conflation) | [A041] |
| 20 | UAE MPCI dates: "trials Jan–Jun 2025, mandatory by July 2025" (2024 PR) vs "live from 31 July [2025]… grace period until 31 March 2026" | [A039] vs [A094] |
| 21 | Contradictory legal status in the UAE: the Clyde & Co 2018 study cited in [A038] says "a negotiable eBL is not recognised by UAE law", while [A081] lists the UAE among 2021 MLETR adopters (explained by the change in law; the 2020 paper is outdated) | [A038], [A081] |

---

## 8. Takeaways for the Kuwait platform (inferred from hub-A)

1. Build the **government filing gateway** (ACI / pre-arrival, as in Egypt and UAE MPCI) first. That is what creates the network of registered, KYC-verified foreign counterparties. eBL and trade finance can then be layered on top.
2. Delegation (principal ↔ representative, one level deep, with a choice of who pays), company verification, credits/prepaid packs, pay-to-collect and returned/rejected states are proven features worth copying.
3. Multi-channel intake is table stakes for customs filings: UI, REST, EDIFACT, SFTP, JSON/EDI, email and an AI assistant (UAE MPCI).
4. For the eBL business, secure **IG P&I approval** and support the **DCSA Annex v2** interoperability standard. Also support FIATA eFBL, BIMCO eBL and TradeTrust. Kuwait's legal basis for electronic transferable records has to be checked separately (not covered in hub-A).
5. CargoX's differentiators are a public-chain audit trail with private content and NFT-based title. A Kuwait build can choose its chain but should keep hash anchoring, a unique holder, surrender/finalize/rescind, and conversion to paper.
6. Corridor play: CargoX is positioning itself as the neutral customs-to-customs layer for the UAE and China. A Kuwait platform should plan interoperability with UAE/Abu Dhabi, Egypt and GCC single windows (inferred).

---

## 9. Pointers to related articles outside hub-A (not read here; mostly hub-B)

hub-A articles link to the following. They should be covered in `groups/hubB.txt` / notes part 2.

| Topic | Slug (site/cargox.io__content-hub__<slug>.md) | Referenced from |
|---|---|---|
| IG P&I approval PR (Feb 2020) | `cargox-becomes-first-public-blockchain-ethereum-bill-lading-provider-approved-international-group-pi-clubs` | [A073], [A096] |
| Matic/Polygon adoption | `cargox-utilizes-matic-network-efficient-real-time-blockchain-document-transactions-bdt` | [A045] (inferred link) |
| CEO change | `cargox-names-bojan-cekrlic-as-new-ceo-stefan-kukman-to-remain-in-a-strategic-posi` | [A067] (Čekrlić is CEO) |
| First inter-platform eBL transaction (2022) | `worlds-first-transaction-between-different-ebl-platforms-successfully-executed` | [A067], [A072] |
| DCSA interop PoC with ExxonMobil | `dcsa-begins-final-phase-ebl-platform-interoperability-proof-concept-support-ocean-carriers-exxonmobil-and-ebl-platform-providers` | [A069] |
| First live interoperable eBL (May 2025) | `interoperable-ebl-enters-production-a-milestone-for-the-industry` | [A055] |
| Abu Dhabi Customs – Shanghai E&P DTC MoU | `cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor` | [A027], [A101] |
| First certified UAE MPCI provider | `cargox-first-certified-uae-mpci-provider` | [A094] |
| Uganda TA-CargoX | `uganda-ta-cargox` | (hub-B; context for [A037]) |
| Finastra partnership (Feb 2026) | `finastra-teams-up-with-cargox-to-further-adoption-of-digital-at-source-electronic` | related-content cards |
| Stablecoins / tokenised trade (Mar 2026) | `stablecoins-tokenised-trade-and-why-banks-cannot-afford-to-sit-this-one-out` | related-content cards |
| APEC SOM2 Shanghai (May 2026) | `the-potential-of-digital-trade-corridors-at-apec-china` | related-content cards |
| BiTA, OceanX, Milšped, Sprint, G2 Ocean, first-BL PRs | `cargox-producer-smart-bl-joins-bita`, `cargox-and-oceanx-network-partner-set-new-standards-excellence-shipping-trade`, `blockchain-startup-cargox-signs-major-partnership-european-logistics-giant-milsped`, `cargox-partners-sprint-international-express-consolidated-shipping-company`, `g2ocean-blockchain-push-paper-bill-lading-retirement`, `first-ever-blockchain-based-bl-was-issued-route-china-us-first-lady-melania-trumps-home-country-slovenia` | [A097], [A064], [A014], [A049] |

## 10. Method notes

- All 104 files were opened. 97 were read in full; the skimmed ones are listed at the top.
- Publication dates were **not** in the corpus markdown headers. Dates come from datelines, from "Related content" cards (which show dates for the newest items only), and from DatoCMS image-URL timestamps (inferred; migration-era timestamps ignored).
- I did not fetch the live site. Some undated items remain approximate.
- The sample SHA3-256 check (§3.3) was done locally with Python `hashlib`.

---

## 11. Appendix: every article in group hub-A

Order follows `groups/hubA.txt`. The date is the dateline where one exists; otherwise it is marked "undated" or "(inferred)". The corpus file is `research/corpus/site/cargox.io__content-hub__<slug>.md`.

| # | Title | URL | Date | One-line gist |
|---|---|---|---|---|
| A001 | API, the magic glue of business innovation | https://cargox.io/content-hub/api-magic-glue-business-innovation | undated (post-Jun 2021) | Simon Ručigaj explainer on UI vs API. "100% of all platform's functions are provided through API calls"; lists developer-docs contents (API v3, webhooks, seamless login); Youredi integration partner since Jun 2021. |
| A002 | Blockchain blockbuster - Egyptian government extends ground-breaking customs project with CargoX | https://cargox.io/content-hub/blockchain-blockbuster-egyptian-government-cargox | 7 Mar 2022 | Egypt/MTS extends the NAFEZA gateway deal long term; air cargo and 30 sites; >1.1M docs, >75k customers; NAFEZA user counts; 29→9 days; $600→$165; 26 agencies; 6 docs digitized, 11 eliminated. |
| A003 | CargoX and DBA Group partner to serve customers in Italy and Balkans | https://cargox.io/content-hub/cargox-and-dba-group-partner-serve-customers-italy-and-balkans | 30 Aug 2018 | Partnership with DBA Group / DBA Lab (Italy) to bring Smart B/L to Italian and Balkan port and logistics systems; Ethereum; encrypted cloud archives. |
| A004 | CargoX and Europacific partner to innovate in logistics processing | https://cargox.io/content-hub/cargox-and-europacific-partner-innovate-logistics-processing | 31 Aug 2018 | Partnership with Slovenian NVOCC/co-loader Europacific, which will connect its IT and send OBLs/SWBs via CargoX. |
| A005 | CargoX and MTS win the 2023 ELA Award – Project of the year | https://cargox.io/content-hub/cargox-and-mts-win-the-2023-ela-award-project-of-the-year | 12 Dec 2023 | NAFEZA + CargoX win ELA Award 2023 (Project of the Year); 116k businesses, >5.5M docs, +13% government revenue; Uganda and Abu Dhabi upcoming; Jakomin as Deputy CEO. |
| A006 | CargoX at the EC-organized Digital Transport Days | https://cargox.io/content-hub/cargox-ec-organized-digital-transport-days | 7–9 Oct 2019 | CTO Bojan Čekrlić at the EC DG MOVE Digital Transport Days (Helsinki); argues for public blockchain and interoperability. |
| A007 | CargoX and Fracht AG partner to reshape global trade with blockchain | https://cargox.io/content-hub/cargox-frachtag-partner-to-reshape-global-trade-with-blockchain | 23 Jul 2018 | Partnership with Swiss forwarder Fracht AG (>100 offices) to offer Smart B/L to its customers; "world's first blockchain Smart B/L". |
| A008 | CargoX at Home Delivery Summit Asia 2019 | https://cargox.io/content-hub/cargox-home-delivery-summit-asia-2019 | 24–26 Sep 2019 | Two event reports: Supply Chain & Logistics Summit Antwerp (Peter Kern, COO) and Home Delivery Summit Asia, Singapore (Kukman, Ortynski). |
| A009 | CargoX ist ein Berliner | https://cargox.io/content-hub/cargox-ist-ein-berliner | 11 Oct 2018 | Berlin representative office opened (Francisco Montenegro); China/USA/India offices planned; BDTS. |
| A010 | CargoX joins International Chamber of Commerce | https://cargox.io/content-hub/cargox-joins-icc | 12 May 2022 | CargoX joins the International Chamber of Commerce; background on ICC and its C4DTI. |
| A011 | CargoX joins the International Trade and Forfaiting Association (ITFA) | https://cargox.io/content-hub/cargox-joins-the-international-trade-and-forfaiting-association-itfa | 12 Sep 2023 | CargoX joins ITFA; >110k companies, >5M docs; IG P&I approved; NAFEZA gateway. |
| A012 | CargoX Monthly Review - April 2019 | https://cargox.io/content-hub/cargox-monthly-review-april-2019 | Apr/May 2019 | Monthly review: nearly 1,000 Smart BLs on production; waiting for P&I confirmation; CDM Software Solutions partnership. |
| A013 | CargoX Monthly Review - August 2018 | https://cargox.io/content-hub/cargox-monthly-review-august-2018 | Aug 2018 | Monthly review: first Smart B/L trial (Ever Safety, Shanghai→Koper) completed; media round-up; DBA, Actual and Europacific partnerships. |
| A014 | CargoX Monthly Review - October | https://cargox.io/content-hub/cargox-monthly-review-october | Oct/Nov 2018 | Monthly review: Rotterdam Smart Ports, Berlin office, Sprint International Express, FreightCamp, JOC Las Vegas; go-live coming. |
| A015 | CargoX Monthly Review - 2020 June | https://cargox.io/content-hub/cargox-newsletter-2020-july | Jun/Jul 2020 | Newsletter: >100 platform improvements (pay-to-collect, RETURNED tab, Etherscan QR, credit packs, SHA-1 hashes, affiliate dashboard…); INATBA; India/Portall "largest project". |
| A016 | CargoX partners with a former TradeLens integrator | https://cargox.io/content-hub/cargox-partners-cebs-former-tradelens-integrator | 21 Feb 2023 | Partnership with CEBS Worldwide (former TradeLens integrator) to migrate TradeLens users; >104k companies; relationships with ICC, DCSA, FIATA, BIMCO, DTLF, INATBA, WCO. |
| A017 | CargoX partners with dexFreight to provide Smart B/L™ and cost-effective logistics operations | https://cargox.io/content-hub/cargox-partners-dexfreight-provide-smart-bills-lading-and-cost-effective-logistics-operations | 7 Mar 2019 | Partnership with dexFreight (US blockchain freight platform) to integrate Smart B/L; transfer "10 days → 20 seconds". |
| A018 | CargoX partners with Global Cargo Alliance | https://cargox.io/content-hub/cargox-partners-global-cargo-alliance | 10 Dec 2018 | Partnership with Global Cargo Alliance (Dubai forwarder network) for Smart BLs and certificates of origin. |
| A019 | CargoX partners with IoT intelligent logistics platform RoadLaunch | https://cargox.io/content-hub/cargox-partners-iot-intelligent-logistics-platform-roadlaunch | 29 Jan 2019 | Partnership with RoadLaunch/FactR (IoT, Hyperledger Fabric) to feed ownership events into CargoX's Ethereum-based BDTS. |
| A020 | CargoX presented at the CLC Projects 15th Global Conference | https://cargox.io/content-hub/cargox-presented-clc-projects-15th-global-conference | 26 Aug 2019 + 25–26 May 2019 | Merged file: TLME Excellence Awards 2019 double nomination (vote call) and CLC Projects 15th Global Conference, Prague (Ortynski). |
| A021 | CargoX competes among 12 supply chain semi-finalists at Pitch Your Startup | https://cargox.io/content-hub/cargox-pysu-2020 | 14 Sep 2020 | Semi-finalist at Pitch Your Startup, Luxembourg (Supply Chain); "built atop the public neutral Ethereum blockchain"; helping the Government of India. |
| A022 | CargoX showcased at the Sustainable Ocean Summit global Blue Economy Business Conference | https://cargox.io/content-hub/cargox-showcased-sustainable-ocean-summit-global-blue-economy-business-conference | 20–21 Nov 2019 | Showcased at the World Ocean Council Sustainable Ocean Summit, Paris (Ortynski on the blue-economy blockchain panel). |
| A023 | CargoX - Smart B/L™ Presentation | https://cargox.io/content-hub/cargox-smart-bl-presentation | undated (video, ~2018) | Smart B/L presentation video page; one paragraph describing Smart B/L. |
| A024 | The CargoX Smart B/L solution is showcased at the Faculty of Logistics of the University of Maribor to celebrate European Supply Chain Day 2018 | https://cargox.io/content-hub/cargox-smart-bl-solution-showcased-faculty-logistics-university-maribor-celebrate-european-supply-chain-day-2018 | 19 Apr 2018 | Igor Jakomin (CBDO) presents Smart B/L at the University of Maribor Faculty of Logistics on European Supply Chain Day. |
| A025 | CargoX at transport logistic China 2018, the leading trade fair for logistics, mobility, IT, and supply chain management | https://cargox.io/content-hub/cargox-transport-logistic-china-leading-trade-fair-logistics-mobility-it-and-supply-chain-management | 18 May 2018 | CargoX at transport logistic China 2018, Shanghai (Jakomin, CBDO). |
| A026 | EBRD and QNB ALAHLI accelerate trade finance digitalisation with a trial of Contour digital trade finance network with integrated CargoX Platform | https://cargox.io/content-hub/ebrd-and-qnb-alahli-contour-cargox-platform | 24 Feb 2022 | EBRD and QNB ALAHLI run three LC test transfers on Contour with CargoX eBLs; 6-step e-LC + eBL flow described. |
| A027 | Facilitating truly global digital trade corridors | https://cargox.io/content-hub/facilitating-truly-global-digital-trade-corridors | 4 Feb 2026 | Thought piece on global digital trade corridors: three barriers; CargoX as "neutral data exchange layer"; Abu Dhabi Customs–Shanghai Single Window DTC MoU; "digital trade blocs". |
| A028 | A day to remember: The first ever blockchain-based CargoX Smart B/L™ has successfully completed its historic mission during a trial shipment from China to Europe | https://cargox.io/content-hub/first-ever-blockchain-based-cargox-smart-bl-has-successfully-completed-its-historic-mission | 23 Aug 2018 | First blockchain Smart B/L completed (Shanghai→Koper, Ever Safety; Metro d.d. / Hangzhou Doko); $15 cost ≈15% of courier; up to 85% savings. |
| A029 | Horror story: It is SO expensive to lose a bill of lading (B/L)! | https://cargox.io/content-hub/horror-story-it-so-expensive-lose-bill-lading-bl | undated (~2019) | "Horror story" of a lost paper BL at a Slovenian importer (deposit of 200% on top of cargo value, 3-week delay); advice; pitch for Smart B/L. |
| A030 | Igor Jakomin, COO, departing from CargoX for new challenges | https://cargox.io/content-hub/igor-jakomin-coo-departing-cargox-new-challenges | 27 Mar 2019 | COO Igor Jakomin leaves CargoX; bio (ex-deputy transport minister, Samer, University of Ljubljana). |
| A031 | The importance of blockchain document transfer in the new business reality | https://cargox.io/content-hub/importance-blockchain-document-transfer-new-business-reality | ~2020 (COVID) | Ortynski on the post-COVID digital shift: WEF, IG P&I (accepted BDT 2019–2020), ICC memo; "MLETR… the legal framework in which CargoX relies upon". |
| A032 | Interoperability: The challenges of connecting heterogeneous systems | https://cargox.io/content-hub/interoperability-challenges-connecting-heterogeneous-systems | ~2020 | CTO Čekrlić essay on interoperability types (technical, semantic, legal) and frameworks (EIF, UN/CEFACT, IDEAS); India/Brazil COVID moves. |
| A033 | The long road to electronic bill of lading adoption | https://cargox.io/content-hub/long-road-electronic-bill-lading-adoption | ~Oct 2020 (image ts 2020-10-01) | Ortynski on slow eBL adoption: military-grade encryption; IG P&I approvals; G2 Ocean and Fracht; the 4 parties that must register; DCSA members; India PCS. |
| A034 | MakerDAO and CargoX partner to revolutionise logistics, supply chains and shipping | https://cargox.io/content-hub/makerdao-and-cargox-partner-revolutionise-logistics-supply-chains-and-shipping | early 2018 (inferred) | MakerDAO partnership: Dai settlement and escrow for BL transactions; MakerDAO to audit CargoX smart contracts; Smart B/L dApp due Q2 2018. |
| A035 | Market report: Industry blindspots blocking adoption of digital trade documents transfer | https://cargox.io/content-hub/market-report-industry-blindspots-blocking-adoption-digital-trade-documents-transfer | 1 Sep 2022 | Market report from a survey of 400 executives: barriers are knowledge, interoperability and cybersecurity; percentages given; Egypt savings repeated. |
| A036 | [S1E4] Meet the Ladings - When a thief twists the game | https://cargox.io/content-hub/meet-the-ladings-episode4 | 11 Feb 2025 | "Meet the Ladings" S1E4 video teaser (marketing series). |
| A037 | The UK Electronic Trade Documents Act 2023 – A milestone in embracing digital trade and sustainability | https://cargox.io/content-hub/the-uk-electronic-trade-documents-act-2023-a-milestone-in-embracing-digital-trade | ~Sep–Oct 2023 | Jakomin (Deputy CEO) on the UK Electronic Trade Documents Act 2023 (in force 20 Sep 2023); Egypt Customs Law #207; Uganda TA-CargoX MoU. |
| A038 | The Time is Now: Widespread Adoption of the Electronic Bill of Lading | https://cargox.io/content-hub/time-is-now-widespread-adoption-electronic-bill-lading-ebl | Jul–Sep 2020 (journal) | Reprint of Vlačič & Čekrlić, Il Diritto Marittimo: BL history, eBL providers, ERC-721 + SHA-3 token design, legal challenges, IG P&I approval list and criteria (CargoX 11 Feb 2020). |
| A039 | United Arab Emirates implementing the next stage of the ACI system based on the CargoX Platform | https://cargox.io/content-hub/united-arab-emirates-implementing-the-next-stage-of-the-aci-system-based-on-the-c | 15 Apr 2024 | UAE to implement MPCI (part of ACI) on the CargoX Platform: NVOCC/forwarder pre-loading filings; web + API; NAIC account linking; trials Jan–Jun 2025. |
| A040 | WCO news: Egypt adopts innovative trade document exchange system | https://cargox.io/content-hub/wco-news-egypt-adopts-innovative-trade-document-exchange-system | 2022 (WCO News 99) | Reprint by MTS GM Gamal Kotb and Jakomin: NAFEZA design, WCO compliance, outcomes (4.5M transactions, 3–9 days release, +13% revenue), training numbers, lessons learned. |
| A041 | ACI eManifest for Canadian imports (2024 Detailed Guide) | https://cargox.io/content-hub/aci-emanifest-for-canadian-imports-2024-detailed-guide | 2024 | SEO guide to Canada's ACI eManifest; the closing section pitches CargoX ACI solutions with KYC and mentions Egypt, Uganda and Abu Dhabi. |
| A042 | CargoX and TradeSun drive secure trade efficiency with launch of automated Document Validation prior filing | https://cargox.io/content-hub/cargox-and-tradesun-drive-secure-trade-efficiency-with-launch-of-automated-docume | 24 Mar 2026 | Launch of TradeSun agentic-AI Document Validation before filing (Egypt ACI first); 160k+ companies in >190 countries; >12M docs. |
| A043 | When to use a bill of lading, sea waybill, express release, telex, or a smart B/L? | https://cargox.io/content-hub/cargox-billoflading-telex-waybill-smartbl | undated (~2020) | Ručigaj explainer on BL vs sea waybill vs express/telex release vs smart BL; IG P&I recently approved CargoX, WaveBL and edoxOnline; free account with a document quota. |
| A044 | CargoX enters into partnership with ConsolFreight, an advanced collaborative cargo consolidation platform | https://cargox.io/content-hub/cargox-enters-partnership-consolfreight-advanced-collaborative-cargo-consolidation-platform | 3 Dec 2018 | Partnership with ConsolFreight (Miami consolidation platform, eForwarder white-label) adding Smart B/L to its toolset. |
| A045 | CargoX included in Trade Finance Global (TFG), World Trade Organization (WTO) and International Chamber of Commerce (ICC) publication Blockchain & DLT in trade: Where do we stand? | https://cargox.io/content-hub/cargox-included-trade-finance-global-tfg-world-trade-organization-wto-and-international-chamber-commerce-icc-publication-blockchain-dlt-trade-where-do-we-stand | Feb 2021 | CargoX listed in the TFG/WTO/ICC "Blockchain & DLT in trade" report; clarifies it uses Ethereum and Matic/Polygon, not Quorum. |
| A046 | CargoX joins BIMCO to advance eBL adoption | https://cargox.io/content-hub/cargox-joins-bimco-to-advance-ebl-adoption | 17 Jun 2024 | CargoX joins BIMCO; >125k companies, >7M docs; tools for BIMCO and other standard eBLs. |
| A047 | CargoX - Live Presentation at the 6th International Logistics Congress 2018 | https://cargox.io/content-hub/cargox-live-presentation-6th-international-logistics-congress-2018 | 11–13 Apr 2018 | Video of the first live Smart B/L demo at the 6th International Logistics Congress, Portorož (forwarder→exporter→importer→release agent). |
| A048 | CargoX Monthly Review - May 2018 | https://cargox.io/content-hub/cargox-monthly-review-may-2018 | May 2018 | Monthly review: final development stage; EurTradeNet, TLC China, EC DG MOVE; Technology Bluepaper; "not just an ICO". |
| A049 | CargoX Monthly Review - May 2019 | https://cargox.io/content-hub/cargox-monthly-review-may-2019 | May 2019 | Monthly review: G2 Ocean and Manuchar pilots concluded; CLC Projects conference. |
| A050 | CargoX Monthly Review - November | https://cargox.io/content-hub/cargox-monthly-review-november | Nov 2018 | Monthly review: platform live on Ethereum; IRU startup win; FT/RSG shortlist; Dataccio award; NY meetup, TOC Americas, OceanX, CryptoFinance. |
| A051 | The CargoX neutral platform presented at the TOC Americas conference to digitalization aware audience | https://cargox.io/content-hub/cargox-neutral-platform-presented-toc-americas-conference-digitalization-aware-audience | 13–15 Nov 2018 | Ortynski presents the neutral platform at TOC Americas, Panama; neutral/open vs closed carrier platforms. |
| A052 | CargoX at the NY Supply Chain Meetup - The world is a supply chain | https://cargox.io/content-hub/cargox-ny-supply-chain-meetup-world-supply-chain | 15 Nov 2018 | Jakomin (COO) presents at the 9th New York Supply Chain Meetup; BDTS. |
| A053 | The CargoX open platform showcased with full functionality at JOC Logistics Technology conference in Las Vegas | https://cargox.io/content-hub/cargox-open-platform-showcased-full-functionality-joc-logistics-technology-conference-las-vegas | 29 Oct 2018 | Vlačič (legal advisor) demos the production platform at JOC Logistics Technology, Las Vegas, with BDP International. |
| A054 | CargoX partners with China Systems to enable digital ‘instant liquidity’ model for Global Trade | https://cargox.io/content-hub/cargox-partners-china-systems-enable-digital-instant-liquidity-model-global-trade | 21 Oct 2021 | China Systems integrates CargoX eBL transfer into its Trade/SCF platform (Digital Collections with Receivables Financing via a digital Bill of Exchange). |
| A055 | CargoX platform adopts new DCSA standard recently approved by IG P&I in major leap forward for shipping digitalisation with eBL interoperability | https://cargox.io/content-hub/cargox-platform-adopts-new-dcsa-standard-recently-approved-by-ig-pandi-in-major-l | 4 Jun 2026 | CargoX adopts DCSA Standard Annex for eBL Platform Interoperability v.2 (approved by IG P&I); May 2025 interop transaction; 160k companies, 12M docs, 65+ doc types. |
| A056 | The CargoX Platform for BDT makes entry into the world of corporate blockchain simple and user-friendly | https://cargox.io/content-hub/cargox-platform-bdt-makes-entry-world-corporate-blockchain-simple-and-user-friendly | undated (~2020) | Ručigaj on UX: email-like envelopes, e-banking-style tokens, business networking (invites), easy cryptography (login with key or username). |
| A057 | First In The World: CargoX’s Blockchain Platform Is Open for Business | https://cargox.io/content-hub/cargox-platform-live | 14 Nov 2018 | Platform go-live PR: first open, neutral blockchain platform; BDTS; supported document types; L/C and escrow; hardware ledgers; partner list; IRU and FT recognition. |
| A058 | CargoX enables breakthrough FIATA multimodal eFBL pilot under draft UN convention on negotiable cargo documents | https://cargox.io/content-hub/cargox-powers-a-breakthrough-in-multimodal-transport-documentation-the-fiata-efbl | ~13 Mar 2025 | FIATA multimodal eFBL pilot (Turkmenistan→Romania by road, rail and sea, Caspian Container Co.) at UNCITRAL WG VI's 45th session; >135k companies, >8M docs. |
| A059 | CargoX presented at the EurTradeNet Annual 2018 | https://cargox.io/content-hub/cargox-presented-eurtradenet-annual-2018 | 31 May 2018 | Jakomin presents Smart B/L at EurTradeNet Annual 2018 in Belgrade (customs service providers). |
| A060 | CargoX presented exclusively at the European Commission’s Mobility and Transport department | https://cargox.io/content-hub/cargox-presented-exclusively-ec-mobility-and-transport-department | 4 May 2018 | Exclusive presentation at the EC Mobility & Transport department (Violeta Bulc); BTC City Future Day visit. |
| A061 | CargoX shortlisted TWICE for Most Inspiring awards at the prestigious Transport & Logistics Middle East Inspiration Awards 2023 | https://cargox.io/content-hub/cargox-shortlisted-twice-most-inspiring-awards-prestigious-transport-logistics-middle-east-inspiration-awards-2023 | 19 May 2023 | Shortlisted twice at the TLME Inspiration Awards 2023 (digitalization solution; technology company); vote call. |
| A062 | CargoX was a finalist at the future-forging SXSW Pitch 2019 | https://cargox.io/content-hub/cargox-was-finalist-future-forging-sxsw-pitch-2019 | 10 Mar 2019 | Finalist at SXSW Pitch 2019 (Transportation & Delivery) with BDTS / Smart B/L. |
| A063 | CargoX wins the #DataccioConnect Blockchain Innovation Award in Dubai | https://cargox.io/content-hub/cargox-wins-dataccioconnect-blockchain-innovation-award-dubai | 21 Nov 2018 | Wins #DataccioConnect Blockchain Innovation Award in Dubai; Ortynski on the blockchain panel. |
| A064 | CargoX’s blockchain-logistics platform goes live before audiences across Europe | https://cargox.io/content-hub/cargoxs-blockchain-logistics-platform-goes-live-audiences-across-europe | 12 Apr 2018 | Beta/MVP opened with simultaneous demos in Portorož and Paris (TLF, FIATA present); Milšped first partner; production targeted end Q2 2018. |
| A065 | CargoX's digital bill of lading allows Forward Together and Tech Cargo to ship with no need for physical documents | https://cargox.io/content-hub/cargoxs-digital-bill-lading-allows-forward-together-and-tech-cargo-ship-no-need-physical-documents | 24 Jun 2020 | Forward Together and Tech Cargo pilot a live India shipment with a CargoX eBL (Globus Transitions issuer; Tech Cargo release agent). |
| A066 | CASE STUDY: How to reduce carbon footprint in sea freight | https://cargox.io/content-hub/case-study-how-to-reduce-carbon-footprint-in-sea-freight | undated (~2024, inferred) | Carbon case study: paper BL 975.54 g CO2e vs public Layer 2 Ethereum eBL 35.17 g; per-transfer comparison table; CargoX uses PoS L2. |
| A067 | Collaborative commerce: streamlining electronic trade document exchange in logistics between Usyncro and CargoX | https://cargox.io/content-hub/collaborative-commerce-streamlining-electronic-trade-document-exchange-in-logisti | ~Apr 2024 (inferred) | Usyncro–CargoX interoperability for Egypt ACI (ACID) with an eBL phase planned; Čekrlić as CEO; 2022 cross-platform eBL, 2023 SWIFT PoC. |
| A068 | Egyptian ACI filing via the CargoX Platform | https://cargox.io/content-hub/egyptian-aci-filing-cargox-platform | undated (video, ~2021–22) | Demo video of Egypt ACI filing: compose an ACI envelope, upload, set properties, send to Egypt Customs; requires a verified account. |
| A069 | Electronic Bill of Lading Sofware (eBL) - CargoX Platform | https://cargox.io/content-hub/electronic-bill-lading-ebl | current (2026) | eBL software landing page: features, metrics (14M+ docs, 180k+ companies, 230k+ users), BL types, FIATA/BIMCO sections, legal basis, testimonials. |
| A070 | Financial Times/RSG shortlists Cargox at 2018 Intelligent Business Awards | https://cargox.io/content-hub/financial-timesrsg-shortlists-cargox-2018-intelligent-business-awards | 13 Nov 2018 | Shortlisted at the FT/RSG Intelligent Business Awards 2018 (Supply Chain Management). |
| A071 | The Future of Logistics meets CargoX Smart BL™ | https://cargox.io/content-hub/future-logistics-meets-cargox-smart-bl | 17 Oct 2019 | CDO Jaka Mele showcases Smart B/L at Moving Slovenia 3.0 (Brdo); public vs "wall-gardened" private DLT. |
| A072 | Going paperless - CargoX to plant 10,000 trees as electronic trade documentation takes root | https://cargox.io/content-hub/going-paperless-cargox-plant-10000-trees-electronic-trade-documentation-takes-root | 29 Mar 2023 | CargoX to plant 10,000 trees with GROW MY TREE in Tanzania; paper-use statistics; >104k companies. |
| A073 | Portall and CargoX join forces to help the Government of India digitalize the bill of lading processing and move all trade documents to electronic means of transfer | https://cargox.io/content-hub/government-india-drives-digitalization-bill-lading-and-trade-documents-portall-and-cargox | 11 Jun 2020 | India: Portall Infosystems integrates CargoX BDT into PCS 1x / P-CaSo (19 ports, 16k+ stakeholders); government COVID push; G2 Ocean simulations. |
| A074 | CargoX will plant 10,000 trees in Africa | https://cargox.io/content-hub/grow-my-tree-10k-trees-cargox-africa | ~Jul 2023 (inferred) | Longer CSR page on the 10k trees in Tanzania with GROW MY TREE / Impact HERO; methodology and certificates. |
| A075 | Hey, CIO, do you know how thoroughly your dApp can be tested? | https://cargox.io/content-hub/hey-cio-do-you-know-how-thoroughly-your-dapp-can-be-tested | undated (~2019) | Advice to CIOs on testing dApps; Smart B/L built on Ethereum; CargoX maintains smart contracts for all users; open to switching networks. |
| A076 | How can digital twins help you test electronic bills of lading? | https://cargox.io/content-hub/how-can-digital-twins-help-you-test-electronic-bills-lading | undated (~2020–21) | Peter Kern (COO) on using an eBL as a "digital twin" of a paper BL (and L/C docs) for trials; e-signature endorsement; features list. |
| A077 | How to handle original documents efficiently even when your team is working from home | https://cargox.io/content-hub/how-handle-original-documents-efficiently-even-when-your-team-working-home | ~Mar 2020 (inferred) | COVID work-from-home pitch: BDT for original documents; recently IG P&I approved; "no onboarding fee". |
| A078 | How interoperability accelerates ocean logistics’ digital transformation | https://cargox.io/content-hub/how-interoperability-accelerates-ocean-logistics-digital-transformation | 25 Mar 2025 | Adoption of the TradeTrust (Singapore IMDA) framework for cross-platform eBL transfer; 135k+ users; standards rationale. |
| A079 | It’s not a zero-sum game: CargoX and RoadLaunch merge the worlds of public and private blockchains | https://cargox.io/content-hub/its-not-zero-sum-game-cargox-and-roadlaunch-merge-worlds-public-and-private-blockchains | 17 Sep 2019 | CargoX–RoadLaunch integration goes live: first product combining public (Ethereum) and private (Hyperledger) chains; FactR/Stellar payments. |
| A080 | [S1E3] Meet the Ladings - Serious cut | https://cargox.io/content-hub/meet-the-ladings-episode3 | 11 Feb 2025 | "Meet the Ladings" S1E3 video teaser. |
| A081 | MLETR opening the door for electronic trade documents | https://cargox.io/content-hub/mletr-opening-door-electronic-trade-documents | ~mid-2022 (before 17–20 Oct 2022 ICC event) | Status report on MLETR adoption worldwide (2021 adopters, UK ETDB, G7, EU, France, Thailand, ICC 100-country goal). |
| A082 | What is a single-window system and how does it help business and governments? | https://cargox.io/content-hub/single-window-system | undated (~2022) | Explainer on national single-window systems (UNNExT stages, examples, Korea savings, Slovenia simulation); ends by pitching public-blockchain single windows. |
| A083 | Timber Exchange partners with CargoX to facilitate ACI filing for the forestry industry | https://cargox.io/content-hub/timber-exchange-partners-cargox-facilitate-aci-filing-forestry-industry | 7 Oct 2021 | Timber Exchange / Centersource (Sweden) partners with CargoX for Egypt ACID/ACI compliance for timber exporters. |
| A084 | Arab Bank and FIATA, CargoX, eDoxOnline testing transfer of electronic FIATA BL #eFBL | https://cargox.io/content-hub/arab-bank-fiata-efbl | ~2021 (inferred) | Arab Bank, FIATA, CargoX and eDoxOnline PoC transferring an eFBL (as an NFT) between two platforms with the bank as intermediary. |
| A085 | Why blockchain document transfer differs from emailing a PDF | https://cargox.io/content-hub/bdt-vs-email-pdf | ~Jun 2020 | Ručigaj: why BDT beats emailing a PDF (ownership, single original, audit trail, encryption, confidential metadata, no size limit). |
| A086 | CargoX among companies selected for e-FIATA Bill of Lading proof of concept | https://cargox.io/content-hub/cargox-among-companies-selected-e-fiata-bill-lading-proof-concept | 10 Mar 2021 | CargoX selected for FIATA's e-FIATA BL proof of concept; "one of six" IG P&I-approved providers. |
| A087 | CargoX and Actual Group partners in the PORT-Line solutions for port logistics operations | https://cargox.io/content-hub/cargox-and-actual-group-partners-port-line-solutions-port-logistics-operations | 29 Aug 2018 | Partnership with Actual Group (PORT-Line; Port of Koper IT) to integrate Smart B/L into port and ERP systems. |
| A088 | CargoX and the Globalink and Global Value Network partner to bring the Smart B/L™ solution to hundreds of forwarders around the world | https://cargox.io/content-hub/cargox-and-globalink-and-global-value-network-partner-bring-smart-bl-solution-hundreds-forwarders-around-world | 27 Sep 2018 | Partnership with the Globalink and Global Value Networks (>200 forwarders). |
| A089 | CargoX Blockchain Document Transaction System presented at the Blockchain and new technologies in energetics conference | https://cargox.io/content-hub/cargox-blockchain-document-transaction-system-presented-blockchain-and-new-technologies-energetics-conference | 20 Mar 2019 | CDO Jaka Mele presents BDTS at the Blockchain in Energetics conference (certificates of origin for electricity). |
| A090 | CargoX blockchain technology takes flight in Egypt with ACI Air | https://cargox.io/content-hub/cargox-blockchain-technology-takes-flight-egypt-aci-air | 8 Jun 2022 | Egypt ACI extended to air cargo; MTS gateway since Jan 2021; trial Mar 2021, live Oct 2021; >1.5M docs, >100k customers. |
| A091 | CargoX at the CryptoFinance conference | https://cargox.io/content-hub/cargox-cryptofinance-conference | 17 Nov 2018 | Bojan Čekrlić (Product Manager) at the CryptoFinance conference, Oslo. |
| A092 | How delegating makes filing Egypt ACI easier for principals through representative companies | https://cargox.io/content-hub/cargox-delegating | ~May 2022 (inferred) | Launch of Delegations for Egypt ACI: principal/representative model, who-pays option, one-level-deep representation; Egypt benefits. |
| A093 | CargoX starts issuing standardized paperless FIATA Bills of Lading | https://cargox.io/content-hub/cargox-fiata-ebl | 19 May 2022 | CargoX among the first 7 providers to issue standardized FIATA eFBLs; >85k companies; "one of 7" IG P&I platforms. |
| A094 | UAE MPCI filing is now available on the CargoX platform | https://cargox.io/content-hub/cargox-goes-live-with-uae-mpci-program | 31 Jul 2025 | UAE MPCI filing service live: filing BL data to NAIC; JSON/EDI, REST/EDIFACT/SFTP; AI assistant; grace period to 31 Mar 2026. |
| A095 | CargoX leading blockchain provider at the Smart Ports & Supply Chain Technologies conference | https://cargox.io/content-hub/cargox-leading-blockchain-provider-smart-ports-supply-chain-technologies-conference | 2–3 Oct 2018 | COO Jakomin at Smart Ports & Supply Chain Technologies, Rotterdam: "production-ready" Smart B/L. |
| A096 | CargoX Monthly Review - 2020 February | https://cargox.io/content-hub/cargox-monthly-review-2020-february | Feb 2020 | Monthly review: IG P&I approval (first public-blockchain/Ethereum eBL); new-generation platform in testing; free BL transfers for China traders. |
| A097 | CargoX Monthly Review - July 2018 | https://cargox.io/content-hub/cargox-monthly-review-july-2018 | 2 Aug 2018 | Monthly review: joined BiTA; Fracht AG and OceanX partnerships; first Smart BL issued 27 Jul 2018; token daily volume ~USD 100k. |
| A098 | CargoX Smart Bill of Lading - the simplest implementation ever, with undeniable corporate benefits! | https://cargox.io/content-hub/cargox-smart-bill-lading-simplest-implementation-ever-undeniable-corporate-benefits | undated (~2018–19) | Jaka Mele (CDO): Smart B/L needs no investment; hardware wallets optional; encrypted decentralized storage; 10-year archive; 7-minute signup. |
| A099 | CargoX Smart B/L platform presented at the NYC Supply Chain Meetup #18 along Tradelens and other projects at the IBM Garage | https://cargox.io/content-hub/cargox-smart-bl-platform-presented-nyc-supply-chain-meetup-18-along-tradelens-and-other-projects-ibm-garage | 23 Jan 2020 | Simon Ručigaj presents at NYC Supply Chain Meetup #18 (IBM Garage) alongside TradeLens. |
| A100 | CargoX TLME awards | https://cargox.io/content-hub/cargox-tlme-awards | Nov 2019 | One-line page: CargoX won TLME 2019 Most Innovative Solution and Blockchain Innovation of the Year. |
| A101 | CargoX to showcase customs-to-customs platform breakthroughs at 2026 WCO Technology Conference & Exhibition | https://cargox.io/content-hub/cargox-to-showcase-customs-to-customs-platform-at-2026-wco | 17 Dec 2025 | CargoX to be gold sponsor at the 2026 WCO Technology Conference, showcasing Abu Dhabi–Shanghai DTC, Abu Dhabi ACI, UAE MPCI and Egypt ACI; team named. |
| A102 | CDM Software Solution announces strategic alliance with CargoX | https://cargox.io/content-hub/cdm-software-solution-announces-strategic-alliance-cargox | 16 Apr 2019 | CDM Software Solutions (US Customs-certified; CDM Web Freight) integrates Smart B/L into its Shipment Flow module. |
| A103 | China, see you on the blockchain! | https://cargox.io/content-hub/china-see-you-blockchain | ~May 2018 (inferred) | CEO Kukman's China trip blog (Hong Kong, Shunde/Foshan); fundraising mention; decision to stop announcing partnerships. |
| A104 | Contour partners with CargoX to transform bills of lading | https://cargox.io/content-hub/contour-partners-cargox-transform-bills-lading | 28 Oct 2020 | Contour (Singapore, R3 Corda trade-finance network) partners with CargoX for eBLs in trade-finance transactions. |

---

## Open questions / gaps

**Company, token and funding**
1. **Founding facts.** hub-A gives no founding date, legal entity, registration country or shareholders. Early datelines say "Hong Kong / Koper" and "Hong Kong, Ljubljana", but the Hong Kong entity's role is never explained. See `02_company_legal_trust.md`.
2. **Token and ICO.** The token name/ticker, sale dates and amount raised are missing. So are the token's role on the platform (fees? staking?), what happened to it after 2019, and whether platform "credits" relate to the token. hub-A only mentions a "CargoX Whitepaper", a "Technology Bluepaper", "just being an ICO" and "CargoX tokens" daily volume (USD 100k on 31 Jul 2018).
3. **Funding after the ICO.** There is no VC round, grant or revenue figure in hub-A. The IRU win "will give CargoX access to new venture capitalists", but no outcome is reported.

**Pricing and commercial terms**
4. **Actual prices.** hub-A has no price list for eBL transfers, credit packs, ACI filings (sea or air), MPCI filings, subscriptions or enterprise/API plans. The only figure is the $15 first BL. Price lists exist in the help centre (see §5.1 pointer).
5. **Egypt commercial terms.** Unknown: how CargoX is paid (per filing by foreign exporters? revenue share with MTS?), the exact length of the extension ("five…" truncated in the DESC), any exclusivity, and SLAs. The same unknowns apply to UAE/NAIC, Abu Dhabi Customs and Uganda (what "TA" stands for in the "TA-CargoX consortium" is also unknown).

**Technology**
6. **Chain details.** Which "public Layer 2" is used (Polygon PoS assumed), since when, whether any Ethereum-mainnet anchoring remains, the smart-contract addresses, and whether the contracts were audited (MakerDAO's audit was only promised).
7. **Storage and encryption specifics.** Is the "decentralized file storage" IPFS, Swarm or S3? Unknown: cipher suites, key management (who holds the content-encryption keys; recovery if a user loses a blockchain key), and whether custodial or server-side keys replaced hardware wallets for mainstream users.
8. **Hash algorithm.** SHA-1 (2020 release notes) or SHA-3/Keccak (2020 paper) in the on-chain token, and whether both are stored.
9. **Data residency / sovereignty.** For Egypt and UAE filings: where the data is hosted and whether customs data leaves the country. The DTC article claims sovereignty is kept but gives no architecture.
10. **Interoperability mechanics.** How transfers to other platforms work (DCSA API? TradeTrust token bridge?), and whether an eBL can leave CargoX and come back. "Cargo information & automation (location, temperature)" is claimed without explanation.
11. **AI assistant (MPCI) and TradeSun validation.** Rules, data used, accuracy and liability are not described.

**Legal and certification**
12. **IG P&I approval scope and status**, e.g. re-approval under the DCSA Annex v2, and the rulebook/T&Cs version that underpins the eBLs (see `02_company_legal_trust.md`).
13. **The UK ETDA "pivotal role" claim and Egypt Customs Law 207 details** (article numbers, ACI obligations, penalties) are not substantiated in hub-A.

**Metrics and operations**
14. **Volume breakdown.** "12M/14M documents" and "160k/180k companies" are never split into eBL vs ACI vs MPCI vs other, and there is no active-user or revenue metric. Only NAFEZA gives daily transactions (12,000/day in 2022).
15. **Carrier adoption.** hub-A never shows which ocean carriers issue eBLs natively on CargoX. HMM and Evergreen appear only on site product pages outside this group.
16. **Team size, offices and support model** (beyond the Berlin rep office of 2018 and the planned China/USA/India offices). Whether those offices ever opened is unknown.

**Dating**
17. **Undated articles.** Exact publication dates are missing for A001, A023, A029, A031–A034, A043, A056, A066–A068, A074–A077, A081–A085, A092, A098 and A103.

