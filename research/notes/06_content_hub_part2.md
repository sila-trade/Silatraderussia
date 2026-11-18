# 06 — CargoX content hub, part 2 (group hub-B): history, partners, technology, business model and positioning

Scope: the 108 content-hub pages listed in `research/corpus/groups/hubB.txt` (news releases, blogs, explainers, demo/video pages, one landing page). Companion to `05_content_hub_part1.md` (hub-A). Everything below is what CargoX says about itself in these pages (self-reported marketing), unless marked otherwise.

**How to read the citations.** Each article has an ID `B001`–`B108` (chronological by CMS publication date). The full list with title, URL and gist is in Appendix A. The corpus file for an ID is `research/corpus/site/cargox.io__content-hub__<slug>.md`, where `<slug>` is the URL slug in Appendix A. Two long slugs are truncated in the file name (B032, B053; see Appendix B).

**Method notes (important for anyone reusing this file)**
- **Dates.** The corpus markdown has no publication dates. I fetched every live page on 2026-09-30 and took the CMS byline date ("by CargoX, <Month D, YYYY>"). 106 of 108 pages had one. B055 now 301-redirects to `/content-hub/single-window-system` (CMS date 7 Jul 2021 read there). B108 redirects to the `/electronic-bill-of-lading-software` landing page, which has no date. Where the article text has its own dateline I use that for events. The CMS date is often 1–6 days off the dateline, and for B001 (5 Dec 2017) it is earlier than any dated event.
- **Encoding.** The corpus files are double-encoded (UTF-8 read as cp1252, e.g. `Ä`). I read repaired copies. Names such as Čekrlić, Vlačič, Štefan and Strømmen are restored.
- **Corpus defect found.** `in-conversation-cargox-mts` (B062) holds the wrong body in the corpus: the 19 May 2022 FIATA paperless-FBL launch release. The live page is the real MTS interview (5 Apr 2022). I read the live page and summarise both (section 2.1 and 1.4).
- Generic SEO explainers (B080, B082–B084, B087–B090) were skimmed for CargoX-specific statements only.

---

## 0. Executive summary: what hub-B adds that matters for a Kuwait build

1. **Government-gateway playbook.** The company's value comes from being named the mandatory gateway by a customs or single-window operator. Egypt did this through MTS/NAFEZA: authorised March/April 2021, ACI mandatory for sea cargo 1 Oct 2021, air cargo from 1 Jan 2026. The template was then reused for the UAE MPCI program (first certified provider, Mar 2025), Abu Dhabi Customs "TradeChain" and a China–UAE corridor MoU (Dec 2025), and Uganda TradeXchange (MoU Aug 2023) [B050, B069, B061, B062, B103, B099, B104, B078].
2. **Claimed Egypt outcomes:**
   - cargo release time cut from 29 days to under 9 days;
   - shipper compliance cost cut from more than USD 600 to USD 165 or less;
   - 26 (later ">35") agencies integrated;
   - 6 documents digitised and 11 eliminated;
   - 75,000 to 95,000+ verified foreign exporters;
   - more than 95% of import declarations go through CargoX+NAFEZA;
   - 12,000 transactions a day [B061, B062, B069, B078].
3. **Exporter-pays, KYC-first model.** Foreign exporters open a free account, pay a USD 15 "validation" fee from a bank account (this also verifies name and address), pass a second KYC check against a commercial data provider, and then file ACI "envelopes" tagged with the importer's ACID. Filing can be delegated to forwarders or brokers [B063, B103]. Hub-B presents ACI-type filing fees (USD 15–40 in the US, Canada, Japan and Brazil) as a new revenue stream for governments [B058].
4. **Technology as stated:**
   - Ethereum public chain;
   - each document is an ERC-721 NFT carrying the document hash;
   - encrypted files stored on IPFS;
   - per-user private keys, optionally on hardware wallets;
   - CargoX pays the gas.
   - Document transactions moved to the Matic (Polygon) sidechain in Nov 2020, "#poweredbyPolygon" from May 2021.

   KYC data and the mapping of keys to companies are kept off-chain. CargoX servers proxy IPFS access. The API mirrors the UI [B029, B044, B046, B051, B056, B063, B075].
5. **Legal wrapper.** A contractual "club" rulebook, the **Special Terms & Conditions (ST&C)**, governed by English law. It covers novation on transfer, e-signature equivalence and a switch-to-paper clause. It was approved by the IG P&I on 20 Feb 2020 as the first public-blockchain provider. Later layers: ETDA 2023/MLETR mapping (Aug 2024), a DGC "DIGITAL TRUST: VERIFIED" MLETR self-assessment certificate (Mar 2025), and ISO/IEC 27001:2022 (Jan 2024) [B036, B046, B094, B100, B086].
6. **Interoperability.** Steps in order:
   - DCSA PoC phase 2 (Jul 2022);
   - first cross-platform eBL with edoxOnline (25 Oct 2022, a DCSA "transfer block" JSON with a signed eblEnvelope chain and SHA-256 hashes);
   - Enigio/Lloyds switching of originals under the ETDA (Sep 2023; award Apr 2024);
   - first production DCSA-standard interop (PINT API + multilateral legal framework + Control Tracking Registry) with HMM/Suzano/EdoxOnline (15 May 2025) [B064, B070, B076, B091, B101].
7. **Channels:**
   - forwarder networks and software partners (OceanX, Freightalia, Globalink/GVN, Pangea/Connecta, CocoonFMS, Youredi);
   - carriers (G2 Ocean pilot 2019, HMM live 8 Jul 2024);
   - bank/trade-finance platforms (CryptoBLK Atlas Elite 2020, Surecomp RIVO 2023, Finastra Trade Innovation 2026, STANDAGE stablecoin DvP 2023);
   - above all, governments [B013, B016, B017, B020, B045, B054, B027, B092, B043, B081, B105, B079].
8. **Growth claims** (self-reported): 75k companies (Apr 2022), 115k/5.3M documents (Oct 2023), 125k/7M (Jul 2024), 143k/9.2M (Mar 2025), 150k/10M in 190 countries (Dec 2025), 160k/12M (Mar 2026), and "180k+ companies, 230k+ users, 14M+ documents" on the current eBL landing page [B062, B077, B093, B100, B104, B106, B108].
9. **Funding.** A public ICO raised US$7 million in early 2018. CargoX also got a share of a USD 100,000 equity prize at the IRU startup competition (Nov 2018). No later rounds are mentioned in hub-B [B003, B021].
10. **Watch-outs:**
    - Founding date is inconsistent (2017, "January 2018", "March 2018").
    - Titles and roles churn; in Mar 2026 Čekrlić is bylined "VP (Technology)" while the company page lists Kukman as CEO.
    - Metrics are sometimes inconsistent within one article.
    - One corpus file has the wrong body.

   See section 7.

---

## 1. Dated timeline of CargoX history (from hub-B)

Dates are event dates from article datelines. Where only the CMS date exists it is marked "(CMS)".

### 1.1 Pre-launch and token (ICO) era: late 2017 to mid 2018

| Date | Event | Source |
|---|---|---|
| 5 Dec 2017 (CMS) | Earliest hub page, "CargoX – Presentation": "CargoX will transform from paper to blockchain one of the most important documents in logistics – Bill of Lading". It is only a lead form, which suggests pre-ICO marketing (inferred). | B001 |
| 2017 / Jan 2018 / Mar 2018 | Founding. The CEO-change release says "Štefan Kukman founded CargoX in 2017". BiTA (Jul 2018) says "Founded in January 2018". STANDAGE (Oct 2023) says "Founded: March 2018". Ortynski (Feb 2020) says "established in 2018". The 2018 blog says "we only got started in Q1 2018". | B085, B012, B079, B037, B015 |
| early 2018 | "After raising US$7 million through a public initial coin offering earlier this year, CargoX is now finalizing development of the MVP." (The token itself is not named in hub-B. The name CXO comes from outside knowledge; verify.) | B003 |
| 16 Mar 2018 (CMS) | First public "supporters": Samer & Co. Shipping S.p.A. (Italy), Costella d.o.o. (Slovenian mineral-water exporter to the Middle East). Recognised by the Slovenian Ministry of Infrastructure as "one of the most promising blockchain solution providers for the logistics sector". "No-strings-attached cooperation" offered. | B002 |
| 9 Apr 2018 | Partnership with **Milsped Group** (Serbia, 1,800 employees) to jointly test and evaluate Smart B/L. | B003 |
| 11–13 Apr 2018 | Live on-stage Smart B/L demo at the 6th International Logistics Congress, Portorož (250 attendees): forwarder → exporter → importer → release agent within minutes. "Production release ... before the end of Q2 2018". | B004 |
| 20 Apr 2018 (CMS) | New supporters: TPG Logistics (SI), Metro/Mana (SI retailer), Matrix (Abu Dhabi forwarder), Global Trade Solution (Cape Town). "Dozens of applications every week". CEO "traveling to China". | B005 |
| 25 Apr 2018 (CMS) | Patrick Vlačič, PhD (ex-Minister of Transport of Slovenia 2008–2012) joins as legal advisor. | B006 |
| 9 May 2018 | Igor Jakomin (CBDO) presents at ALICE Collaborative Innovation Days, Barcelona. | B007 |
| 14–20 May 2018 | Jakomin at Transport Logistic China 2018, Shanghai ("dozens of meetings"). | B008 |
| Jun 2018 | London negotiation trip (LOI + NDA with an unnamed "serious company"). | B010 |
| 14 Jun 2018 | Scholarship fund; first recipient institution: Faculty of Logistics, University of Maribor. A second fund at the Faculty of Maritime Studies and Transport (ICTS 2018). | B009, B011 |
| Jun 2018 | Smart B/L enters "final stage of development ... stabilization phase", with partners testing. Presented to Eastern European customs at EurTradeNet Annual 2018. | B011 |
| 13 Jul 2018 | Joins BiTA (Blockchain in Transport Alliance). Smart B/L "production-ready". Building an LC equivalent "together with insurance companies and banks" and a Switch B/L. Ecosystem vision "accept payment in USD or cryptocurrency equally". | B012 |
| 27 Jul 2018 | Strategic partnership with the **OceanX** NVOCC network (founded in Switzerland). | B013 |

### 1.2 First blockchain B/L, go-live and early partners: Jul 2018 to 2019

| Date | Event | Source |
|---|---|---|
| **27 Jul 2018 (Fri)** | **First "official" Smart B/L issued** for a real shipment: 1 × 20′ container (1 TEU), 24.8 cbm of garments, 3,752 kg, loaded at Shanghai, discharged at Koper (Slovenia), arriving August. Later called "the first commercial blockchain Bill of Lading in history". | B014, B062 (FIATA text), B051 |
| 8 Sep 2018 (CMS) | Blog: the product is the "Smart B/L dApp". CargoX handles "securing the smart contract protocol, covering Ethereum Gas costs". | B015 |
| Sep 2018 | Partnerships with **Globalink** and **Global Value Network** (200+ independent forwarders) and **Freightalia** (300+ forwarders). "Go-live is approaching". Berlin office "within days". | B016, B017 |
| 13 Oct 2018 (CMS) | Berlin office (Enklave co-working), managed by Francisco Montenegro. | B018 |
| 17–19 Oct 2018 | FreightCamp Berlin (Pangea + Connecta networks, 400+ participants). | B020 |
| 18 Oct 2018 | **Sprint International Express** (Bermuda) partnership. The platform is now named "CargoX blockchain document transaction system (BDTS)". | B019 |
| 8 Nov 2018 | **Wins IRU World Congress Startup Competition** (Muscat), shared USD 100,000 equity prize with Zeleros Hyperloop. | B021 |
| 14 Nov 2018 | Shortlisted at the FT/RSG Intelligent Business Awards (Supply Chain Management category). | B022 |
| Nov 2018 | **#DataccioConnect Blockchain Innovation Award**, Dubai (mentioned in B026, B024). | B026 |
| 26–29 Nov 2018 | OceanX Network launch, Ritz-Carlton Dubai; CargoX is a "top tier partner". | B023 |
| 15 Jan 2019 | SXSW Pitch 2019 finalist (Transportation & Delivery; 5 finalists from 800+ applicants; event 9–10 Mar 2019). | B024 |
| 21 Mar 2019 | CTO Janez Kranjc at Blockchain Day 2019 (Laško) on smart contracts and gas abstraction. | B025 |
| 29 Mar 2019 | CBDO Ortynski presents at #DataccioConnect Colombo. | B026 |
| 5 Apr – 26 May 2019 | **G2 Ocean + Manuchar pilot**: 5 Smart B/Ls, Xingang → Callao (9,504 nm). The importer received the B/Ls "after a couple of minutes". | B027 |
| 26 Aug 2019 | Nominated in two TLME 2019 categories (voting campaign). | B028 |
| 12 Sep 2019 (CMS) | "How to start" guide: no subscription, no initial fees, hardware keys about USD 70. | B029 |
| 24–26 Sep 2019 | COO Peter Kern speaks at Supply Chain & Logistics Summit, Antwerp. | B030 |
| 22 Oct 2019 | Named in the **FreightTech 100** for 2020 (FreightWaves). Ortynski also claims a 2019 listing. | B031, B037 |
| 11–12 Nov 2019 | **TLME 2019: Most Innovative Solution (Sea Freight) + Blockchain Innovation of the Year**, against TradeLens and others. | B032 |
| 28 Nov 2019 | Observer at the EU **DTLF** (DG MOVE expert group). | B033 |
| 12 Dec 2019 | **TRANS AURIGA** (Germany) offers "TA smartB/L" powered by CargoX. | B034 |

### 1.3 IG P&I approval, COVID, Matic/Polygon, Egypt: 2020 to 2021

| Date | Event | Source |
|---|---|---|
| 7 Feb 2020 | COVID offer: **free** blockchain B/L transfer for China trade until 15 Mar 2020. | B035 |
| Feb 2020 | "Just closed the development cycle of our **3rd-generation platform**", which adds Letter of Credit functionality and opens the platform to all industries. | B037 |
| **20 Feb 2020** | **IG P&I approval**: "first and only approved provider to use the neutral, public blockchain Ethereum". The other approved systems named are ESS, Bolero, e-title™, GlobalShare, Wave. | B036 |
| 19 Mar 2020 | Op-ed on COVID courier disruption for documents of title. | B038 |
| **Spring 2020** | **India**: Portall Infosystems integrates CargoX BDT into the Indian Port Community System (PCS; P-CaSo marketplace; "PCS-1x of the Indian Ports Association"). | B051, B061 |
| 28 May 2020 | Joins **INATBA**. | B039 |
| 18 Aug 2020 (CMS) | Three document classes (full, record-only, off-chain); "close to a hundred" document types. | B041 |
| 26 Aug 2020 (CMS) | Collect-on-delivery feature: the recipient pays the sending fee from credits. | B042 |
| 12 Oct 2020 | **CryptoBLK** (Hong Kong) Atlas Elite (Corda) integration. | B043 |
| **2 Nov 2020** | **Connects to the Matic Network** sidechain for document transactions. | B044 |
| 10 Nov 2020 | **CocoonFMS** (UK) integrates BDT into CocoonTMP. | B045 |
| Nov 2020 | Egypt Customs Law #207 enacted (context for ACI). | B050 |
| 11 Nov 2020 (CMS) | Legal explainer: ERC-721, IPFS, ST&C clauses. | B046 |
| 15 Dec 2020 | Listed in the **2021 Global Cleantech 100**. | B049 |
| Mar 2021 / **21 Apr 2021** | **MTS authorises CargoX as blockchain document transfer gateway** for Egypt ACI in NAFEZA ("March 2021" per B069; release dated 21 Apr 2021). ACI announced as mandatory from 1 Jul 2021. | B050, B069 |
| 21 May 2021 | "#builtonEthereum #poweredbyPolygon" (Matic rebranded to Polygon). 60+ document types. | B051 |
| 24 May 2021 | Igor Jakomin rejoins as **deputy CEO**. | B052 |
| 31 May 2021 | Shortlisted for two TLME "Heroes of the Pandemic" awards (12 Jun 2021). | B053 |
| 22 Jun 2021 | **Youredi** becomes the key integration partner. | B054 |
| Sep 2021 | "CargoX Platform for BDT bluepaper" PDF published (`/static/files/CargoX-Bluepaper-September-2021.pdf`; not in corpus). | B056 |
| **1 Oct 2021** | **Mandatory use of ACI via NAFEZA/CargoX starts in Egyptian ports.** The earlier announced date was 1 Jul 2021; see section 7. | B061, B069 |
| 13 Oct 2021 | **FreightTech 100 for the third time**. | B057 |
| 2021 | Selected PoC provider for the e-FIATA Bill of Lading (2021). Contributor to the WEF Blockchain Toolkit. | B050 (boilerplate) |

### 1.4 Egypt at scale, FIATA, DCSA interop, awards: 2022 to 2023

| Date | Event | Source |
|---|---|---|
| 14 Feb 2022 | Shortlisted for TLME Innovation Awards 2022 (Most Innovative Company – Technology). | B060 |
| 22 Mar 2022 (CMS) | Egypt results published (29 → <9 days; USD 600 → 165; 26 agencies; 75,000+ exporters; 1.1M+ documents). | B061 |
| **5 Apr 2022** | MTS interview (live page): "Egyptian Government has recently extended the ground-breaking customs project with CargoX". Also: 19 ports covering more than 95% of imports; "by June 2022 ... the whole of Egypt". | B062 (live) |
| Apr 2022 | WCO News 97 article (Ortynski + Kranjc) describing the customs ACI model. | B063 |
| May 2022 | DCSA eBL interoperability PoC **phase 1** completed (7 carriers, ExxonMobil, CargoX, edoxOnline, essDOCS, WAVE BL). | B064 |
| **19 May 2022** | **FIATA paperless FBL (eFBL) launch**: CargoX is among 7 software providers signed (AKANEA, CargoWise, CargoX, eDox Online, IST Networks, Nabu, uSyncro) and launched on the same day. The platform serves "more than 85.000 companies and agencies", is "one of 7" IG P&I-approved platforms, and is Egypt's gateway. (Text found in the corpus body of B062.) | B062 (corpus body) |
| 12 Jul 2022 | DCSA PoC **phase 2** starts (DCSA eBL Interoperability Standards 1.0 – Beta 1). | B064 |
| 6 Sep 2022 (CMS) | FIATA eB/L demo page. | B066 |
| 28 Sep 2022 (CMS) | "State of Electronic Trade Document Transfer 2022" survey (400+ respondents). | B068 |
| 11 Oct 2022 | **2021 Logistics Project Award** (Slovenian Logistics Association) for NAFEZA+CargoX, which becomes an ELA 2023 nominee. | B069 |
| **25 Oct 2022, 21:17–21:23** | **First transaction between different eBL platforms** (CargoX ↔ edoxOnline). | B070 |
| 17 Jan 2023 (CMS) | Demo videos for negotiable master eB/L and house eB/L. | B071, B072 |
| **4 Apr 2023** | ICC UK **C4DTI Award**: Best Crossborder Trade Software System/Technology Solutions Provider of the Year (co-winner with edoxOnline). | B073 |
| 25 May 2023 | **TLME 2023 Most Inspiring Solutions in Digitalization Award**. | B074 |
| **23 Aug 2023** | **Uganda**: PACEID MoU with the **TA-CargoX consortium** for the **TradeXchange** national trade facilitation platform (release CMS 24 Oct 2023). | B078 |
| 26 Sep 2023 | **Enigio + CargoX + Lloyds Bank (ICC UK C4DTI)**: switching of originals (a FIATA eBL) between platforms proven. | B076 |
| 10 Oct 2023 | **WCO Technology Conference 2023**, Hanoi (gold sponsor, booth #30). | B077 |
| 30 Oct 2023 | **STANDAGE** (Tokyo) partnership: stablecoin + eBL "simultaneous exchange of payment and goods". Prototype planned for 2023, practical use for 2024. | B079 |
| 29 Nov 2023 (CMS) | **Surecomp RIVO** partnership. | B081 |
| **12 Dec 2023** | **ELA Award 2023 (European Logistics Association)** for the Egyptian single window NAFEZA with the CargoX Platform. | B085 |

### 1.5 CEO change, HMM, UAE MPCI, production interop, corridors: 2024 to 2026

| Date | Event | Source |
|---|---|---|
| **12 Jan 2024** | **COO Bojan Čekrlić becomes CEO**. Founder Štefan Kukman becomes "Strategic Partnership Director and Founder". 2024 focus: "new markets like Uganda and Abu Dhabi". | B085 |
| **16 Jan 2024** | **ISO/IEC 27001:2022** certification audit passed. The initiative was launched in 2021. | B086 |
| **18 Apr 2024** | ICC C4DTI Award: **Best Use of Interoperable Digital Trade Technology in the Banking Sector** (with Lloyds Bank and Enigio). | B091 |
| 5 Jun 2024 | France adopts MLETR-based law (context). | B094 |
| **25 Jun 2024** | **HMM partnership** announced. **8 Jul 2024**: HMM eBL live for all HMM customers globally. | B092, B093 |
| Aug 2024 | MLETR/ETDA compliance positioning. 10,000 trees planted with Grow My Tree / Impact Hero. | B094 |
| **12–14 Nov 2024** | **WCO Technology Conference, Rio**: Platinum Sponsor, CEO keynote, a further 10,000 trees planted. | B095, B096 |
| Jan–Feb 2025 | "Meet the Ladings" video series (S1E1 23 Jan, S1E2 28 Jan; S1E3/E4 11 Feb 2025 are outside hub-B). | B097, B098 |
| **11 Mar 2025** | **First certified service provider for the UAE MPCI Program** (NAIC/ICP). NAIC portal registration opens March 2025; launch planned for late June 2025. | B099 |
| **26 Mar 2025** | **DGC "DIGITAL TRUST: VERIFIED"** certificate (ICC DSI/DGC MLETR self-assessment). | B100 |
| **15 May 2025** | **First live standards-based interoperable eBL in production** (CargoX ↔ EdoxOnline, carrier HMM, shipper Suzano). Enigio + CargoX + HMM + a Fortune 500 shipper planned for Q2 2025. | B101 |
| 1 Jul 2025 | "BrainChain Quiz" video. | B102 |
| **9 Sep 2025** (CMS) | Announcement: **Egypt ACI mandatory for air shipments from 1 Jan 2026**. | B103 |
| **(Nov) 3 Dec 2025** | **MoU with Abu Dhabi Customs and Shanghai E&P International** for a China–UAE digital trade corridor, signed at CIIE 2025 during the China–UAE Economic and Trade Cooperation Promotion Conference. The release is dated 3 Dec 2025; CIIE is held in November (inferred). | B104 |
| **24 Feb 2026** | **Finastra** Trade Innovation partnership. | B105 |
| 4 Mar 2026 | Stablecoin/tokenised-trade op-ed by Čekrlić, now bylined "Vice President (Technology)". | B106 |
| **15 May 2026** | Ortynski on the APEC SOM2 China Shanghai 2026 panel on digital trade corridors. | B107 |
| Titles only (linked from hub-B pages, outside this group) | 24 Mar 2026 "CargoX and TradeSun ... automated Document Validation prior filing". 4 Jun 2026 "CargoX platform adopts new DCSA standard recently approved by IG P&I". Also "CargoX goes live with UAE's MPCI Program" and "United Arab Emirates implementing the next stage of the ACI system based on the CargoX Platform". | related-content lists in B078 etc.; hub-A |

### 1.6 Growth metrics as published (all self-reported)

| As of (article date) | Companies / organisations | Documents | Other | Source |
|---|---|---|---|---|
| Sep 2018 | access to "several hundred customers at once" via Globalink/GVN (200+) and Freightalia (300+) | – | – | B017 |
| Apr 2022 | "ecosystem of more than 75,000 companies" (Egypt exporters, all KYC-verified) | – | – | B062 (live) |
| Mar 2022 | 75,000+ foreign exporters for Egypt | 1.1M+ Egypt import documents | – | B061 |
| May 2022 | "more than 85.000 companies and agencies" | – | – | B062 (corpus body) |
| Oct 2022 | NAFEZA: 32,000 importers, 20,000 exporters, 2,200 brokers, 300 agencies/forwarders, 95,000+ foreign exporters | 12,000 transactions/day (NAFEZA) | – | B069 |
| Aug 2023 (Uganda MoU) | 115,000+ | 5.3M+ | "without noticeable downtimes" | B078 |
| Sep 2023 | "more than 104,000 companies trust" and "more than 114,000 registered companies" (same article) | 5.2M+ | – | B076 |
| Oct 2023 | 115,000+ | 5.3M | – | B077 |
| Nov 2023 | 117,000 "on a daily basis" | 5.5M+ | – | B081 |
| Jan 2024 | 117 thousand | 6M+ | – | B085, B086 |
| Jun–Jul 2024 | 125,000 | 7M | – | B092, B093 |
| Aug 2024 | 125,000 | 7M; the same article also says "6 million documents" | – | B094 |
| Mar 2025 | 143,000+ | 9.2M+ | 99.99% uptime over 7 years | B100 |
| May 2025 | 140,000+ | 9M+ | – | B101 |
| Dec 2025 | 150,000+ in 190 countries | 10M | "largest base of registered and verified customers" | B104 |
| Feb 2026 | 150,000+ | 10M+ | 65+ eTD types | B105 |
| Mar 2026 | 160,000+ registered, "banks already onboarded" | 12M+ | – | B106 |
| undated landing page (live Sep 2026) | 180k+ "registered & validated" | 14M+ | 230k+ users | B108 |

Document-type counts: "close to a hundred" (Aug 2020, B041); "more than 60" (May 2021, B051; demos 2023 B071/B072); "over 65 eTD types" (Feb 2026, B105).

### 1.7 People and titles over time (for dating and to spot contradictions)

| Person | Titles as stated (date → title) | Background given | Sources |
|---|---|---|---|
| Štefan (Stefan) Kukman | 2018–Jan 2024: founder & CEO. From 12 Jan 2024: "Strategic Partnership Director and Founder". Nov 2024: "Founder". The company page (outside hub-B) currently lists him as CEO. | "10+ years of experience in logistics" | B003, B012, B085, B095, `site/cargox.io__company.md` |
| Bojan Čekrlić | Nov 2020: CTO, "who has led the development of the CargoX Platform since early 2018". Nov 2020: CTO (co-author of the legal explainer). Apr 2023: COO (accepted the C4DTI award). 12 Jan 2024: CEO (previously "CTO of CargoX between 2019 and 2021", then COO "for the past year"). Jun 2024–May 2025: CEO in the HMM, WCO Rio, MPCI and interop releases. **4 Mar 2026: bylined "Vice President (Technology)"**. | Ex-CTO of FirstBlood (blockchain gaming), Parsek; University of Ljubljana School of Economics and Business. Led the ISO 27001 effort from 2021. | B044, B046, B073, B085, B086, B099, B101, B106 |
| Igor Jakomin, PhD | May 2018: CBDO / "Chief Business Developer Officer". Oct–Nov 2018: COO ("2018 and 2019"). Dec 2021: "Chief Strategist and Member of the Board". May 2021–Oct 2023: deputy CEO. | Ex-UPS country and regional manager (SI, HR, BA). Managing Director of Samer Group subsidiaries. Supervisory boards of Port of Koper and BTC Terminal. State Secretary, Slovenian Ministry of Transport (3 years). Academic. | B007, B020, B021, B052, B058, B078 |
| Vjeran Ortynski | 2019–Apr 2022: CBDO. May–Oct 2023: VP Business Development. May 2026: "vice president of business development". | Ex-cargo-partner, DHL, Kuehne+Nagel, Milšped. | B026, B032, B037, B062, B074, B077, B107 |
| Peter Kern | Sep 2019: COO. Sep 2022: Chief Business Officer. Dec 2022: CCO. Sep 2023–Nov 2024: VP Commercial. | – | B030, B068, B070, B076, B091, B096 |
| Janez Kranjc, PhD | Mar 2019: CTO and chief software development architect. Apr 2022: Chief Blockchain Officer. Aug 2023: "blockchain captain since the beginning". | PhD in machine learning/AI (2017). | B025, B063, B075 |
| Patrick Vlačič, PhD | Apr 2018: legal advisor. Nov 2020: co-author of the legal explainer. Nov 2024: VP Corporate. | Minister of Transportation of Slovenia 2008–2012. Ex-CEO Aerodrom Portorož. Associate professor at the University of Ljubljana. | B006, B046, B095 |
| Others | Simon Ručigaj (digitalisation advisor/communication manager, 2020–21). Francisco Montenegro (Project Manager, Berlin, 2018). Marko Filipović (BD assistant, 2018). "Josh Turner" (byline on B107; probably PR, inferred). | – | B041, B042, B048, B056, B018, B015, B107 |

---

## 2. Registry of partners, customers, governments and bodies

Legend for "Type": GOV = government/customs/PPP; CAR = carrier/shipping line; FWD = forwarder/network/NVOCC; CUS = shipper/trader/pilot user; TECH = software/integration; FIN = bank/fintech/trade finance; STD = standards body/association/certifier; AWD = award.

### 2.1 Governments, customs, PPPs and public programmes

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| **Misr Technology Services (MTS)**: NAFEZA National Single Window for Foreign Trade | GOV (PPP, "majority-owned by the Egyptian government"; 20-year contract; set up NAFEZA in 2020 under a Ministry of Finance mandate) | Egypt | Authorised CargoX as the **blockchain document transfer gateway service provider** for Advance Cargo Information (ACI). CargoX carries ACI envelopes, B/Ls and other originals from foreign exporters into NAFEZA. MTS extended the project (Apr 2022). | Mar/21 Apr 2021; extended Apr 2022; air from 1 Jan 2026 | B050, B061, B062, B069, B103 |
| Egyptian Customs Authority / Ministry of Finance | GOV | Egypt | Customs Law #207 (Nov 2020). ACI mandatory (sea 1 Oct 2021 in practice; air 1 Jan 2026). Consumer of the ACI envelopes. | 2020–2026 | B050, B103 |
| Egyptian government bodies ("26" in Mar 2022; ">35 government agencies and organisations" in Apr 2022) | GOV | Egypt | Integrated with NAFEZA cargo clearance. | 2022 | B061, B062 |
| **UAE National Advance Information Center (NAIC)**, under the Federal Authority for Identity, Citizenship, Customs and Ports Security (ICP) | GOV | UAE | CargoX is the **first certified service provider** for the **Maritime Preload Cargo Information (MPCI)** program, filing eBL data before loading. | 11 Mar 2025 (launch late Jun 2025) | B099 |
| **Abu Dhabi Customs** (General Administration of Customs – Abu Dhabi) | GOV | UAE (Abu Dhabi) | "Already using [CargoX] technology as part of its **TradeChain** platform". MoU partner in the China–UAE digital trade corridor. The HMM/CEO releases list "Abu Dhabi" as a government customer and 2024 target market. | Dec 2025 (TradeChain earlier; date not given) | B104, B085, B092 |
| "Government of the United Arab Emirates" | GOV | UAE | Listed among governments CargoX "works with" (Jun 2024). | 2024 | B092 |
| **Shanghai E&P International Inc.** (Easipass; state-owned; est. 2001 by Shanghai Municipal Government; operates Shanghai e-port) | GOV-owned enterprise | China | MoU partner for the China–UAE digital trade corridor. | 3 Dec 2025 | B104 |
| **Uganda: Presidential Advisory Committee on Exports and Industrial Development (PACEID)**, chair Odrek Rwabwogo | GOV | Uganda | MoU with the **TA-CargoX consortium** to build **TradeXchange**, a national trade facilitation platform on CargoX BDT (farmers, producers, traders, government; accreditation, quality, traceability). | 23 Aug 2023 | B078 |
| Government of India, via Portall Infosystems' Port Community System (PCS / PCS-1x of the Indian Ports Association) | GOV (via integrator) | India | Portall integrated CargoX BDT into the PCS for shipping companies to digitise B/L processing. | Spring 2020 | B051, B061 |
| COMESA | GOV (regional bloc) | Africa | PACEID says CargoX "already do work in COMESA". Nothing else specified. | 2023 | B078 |
| EU DG MOVE: Digital Transport and Logistics Forum (DTLF) | GOV (EC expert group) | EU | CargoX is an observer member (no voting rights). | 28 Nov 2019 | B033 |
| Slovenian Ministry of Infrastructure | GOV | Slovenia | Recognition as a promising blockchain provider. | Mar 2018 | B002 |
| Eastern European customs (EurTradeNet Annual 2018) | GOV (audience) | EE | Demo audience. | Jun 2018 | B011 |
| World Customs Organization (WCO) | STD/IGO | global | CargoX was gold sponsor (Hanoi 2023) and Platinum Sponsor (Rio 2024); WCO News published CargoX's article (1/2022). | 2022–2024 | B063, B077, B096 |
| APEC SOM2 China Shanghai 2026 (e-Port Public-Private Dialogue) | IGO event | China | Panel participation. | 15 May 2026 | B107 |

### 2.2 Carriers, shipping companies and shipping-side pilot users

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| **HMM** (ex-Hyundai Merchant Marine; Korea's largest, world's 8th-largest carrier) | CAR | Korea | eBL feature inside the HMM digital service platform: customers generate eBLs in HMM's system and transfer them on CargoX. Live for all customers from 8 Jul 2024. Carrier in the first production DCSA interop (May 2025). Contacts: Kurt (Wonjun) Jang, SVP Container Operation Office; John Kim, Senior Manager Digital. | 25 Jun 2024; 8 Jul 2024; 15 May 2025 | B092, B093, B101 |
| **G2 Ocean** (JV of Gearbulk and Grieg Star; 130 vessels) | CAR | Norway | Pilot of 5 Smart B/Ls, China → Peru; plan to "scale this up and offer it as a value-added service". Contacts: Rune Birkeland (CEO), Leif Arne Strømmen (VP Innovation). | Apr–May 2019 | B027, B108 (testimonial) |
| A shipping line in the first cross-platform eBL (unnamed) | CAR | – | Created the eBL on CargoX; the eBL was surrendered back on CargoX. | 25 Oct 2022 | B070 |
| DCSA member carriers (MSC, Maersk, CMA CGM, Hapag-Lloyd, ONE, Evergreen, Yang Ming, HMM, ZIM; PIL added by 2025) | CAR (via DCSA) | global | Funded the interop PoC; CargoX participated. | 2022–2025 | B064, B101 |

### 2.3 Forwarders, networks, NVOCCs, traders and pilot customers

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| Milsped Group | FWD (1,800 staff) | Serbia | Joint testing and evaluation of Smart B/L; supplies process insight. Contact: Milos Mihailovic. | 9 Apr 2018 | B003 |
| Samer & Co. Shipping S.p.A. | FWD/agency | Italy | "First supporter". | Mar 2018 | B002 |
| Costella d.o.o. | CUS (exporter) | Slovenia | Supporter/potential customer. | Mar 2018 | B002 |
| TPG Logistics | FWD | Slovenia | Supporter (>EUR 30m revenue). | Apr 2018 | B005 |
| Metro (Mana stores) | CUS (importer, hundreds of TEU from India/China) | Slovenia | Supporter. | Apr 2018 | B005 |
| Matrix | FWD | UAE (Abu Dhabi) | Supporter. | Apr 2018 | B005 |
| Global Trade Solution | TECH/FWD | South Africa | Supporter. | Apr 2018 | B005 |
| OceanX Network | FWD network (NVOCCs; founded in Switzerland; director Ruben Huber) | CH / global | Smart B/L to members; launch event Dubai. | 27 Jul 2018; Nov 2018 | B013, B023 |
| Globalink; Global Value Network | FWD networks (200+ independent forwarders) | global | Partnership giving access to members. | Sep 2018 | B017 |
| Pangea Logistics Network; Connecta Airfreight Network | FWD networks (400 offices, 95+ countries; IATA agents) | global | FreightCamp showcase. | Oct 2018 | B020 |
| Sprint International Express | FWD/courier (founded 1998; CEO Denise Richardson) | Bermuda | Offers Smart B/L to its customers. | 18 Oct 2018 | B019 |
| TRANS AURIGA | FWD (micro-logistics; Timo Wittmann, Tobias Pisall) | Germany | Offers "TA smartB/L" to customers; "only a handful of" European LSPs offer this. | 12 Dec 2019 | B034 |
| Manuchar NV | CUS (trading & distribution; COO Bart Troubleyn) | Belgium | Pilot with G2 Ocean. | Apr–May 2019 | B027 |
| Fracht AG (CEO Ruedi Reisdorf) | FWD | Switzerland | Testimonial ("cost and time savings are just incredible"). | undated | B108 |
| Actual Group (Gregor Veselko, PhD) | FWD/logistics | Slovenia (inferred) | Testimonial ("together we are stronger"). | undated | B108 |
| dexFreight | TECH | – | Called a "CargoX partner" in passing. | Oct 2019 | B031 |
| Suzano | CUS (world's largest eucalyptus pulp producer; Targe Bock, COO Suzano Europe) | Brazil | Shipper in the first production interoperable eBL. | 15 May 2025 | B101 |
| ExxonMobil | CUS (BCO) | USA | Supported the DCSA interop PoC. | 2022 | B064 |
| Egyptian importers, exporters, brokers and agencies | CUS | Egypt/global | NAFEZA users (counts in 1.6). | 2021– | B069 |
| FIATA members | FWD | global | Issue FIATA eFBLs on CargoX. | 19 May 2022 | B062 (corpus body), B066, B108 |

### 2.4 Technology, software and integration partners

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| Freightalia (CEO David Aguyé) | TECH (freight quoting/rate management, white label) | UK | Offers Smart B/L inside its platform to 300+ forwarders. | 25 Sep 2018 | B016 |
| CryptoBLK (CEO Dr Duncan Wong): Atlas Elite | TECH/FIN (DLT; Atlas Elite on Corda) | Hong Kong | Integration so users transfer documents across multiple blockchains from one "single-window application". | 12 Oct 2020 | B043 |
| Matic Network / Polygon (co-founder Sandeep Nailwal) | TECH (Ethereum L2/sidechain) | India | Chain used for CargoX document transactions. | 2 Nov 2020; 21 May 2021 | B044, B051 |
| CocoonFMS: CocoonTMP (James Blackman) | TECH (TMS/portal) | UK | Integrates BDT for uploading and transferring documents. | 10 Nov 2020 | B045 |
| Portall Infosystems | TECH (PCS builder) | India | Integrated BDT into the Indian PCS. | 2020 | B051 |
| Youredi (CEO Jaakko Elovaara) | TECH (managed iPaaS, API/EDI) | Finland/USA | Integration and onboarding for large logistics companies and governments. | 22 Jun 2021 | B054 |
| Technology Associates (TA; chairman Girisch Nair; 300 staff, 6 East/Central African offices) | TECH (systems integrator) | Uganda/E. Africa | Consortium partner (TA-CargoX) for Uganda TradeXchange; previously built Uganda tax/customs and ID systems. | 23 Aug 2023 | B078 |
| edoxOnline / EdoxOnline (Global Share S.A., Buenos Aires; CEO Alejandro Pernías) | TECH (peer eBL platform) | Argentina | Interop counterpart (PoC 2022, first cross-platform eBL 2022, production 2025); C4DTI 2023 co-winner. | 2022–2025 | B064, B070, B073, B101 |
| Enigio (trace:original; CEO Patrik Zekkar) | TECH (peer; "hybrid blockchain") | Sweden | Switching of originals under the ETDA; award 2024; planned HMM transaction. | 26 Sep 2023; 18 Apr 2024; 2025 | B076, B091, B101 |
| essDOCS; WAVE BL | TECH (peers) | – | Co-participants in the DCSA PoC. | 2022 | B064 |
| FIATA eFBL API; other signatories AKANEA, CargoWise (WiseTech), eDox Online, IST Networks, Nabu, uSyncro | TECH (peers/partners) | – | FIATA's core digital FBL "open through an API service". CargoX is one of 7 providers. | 18–19 May 2022 | B062 (corpus body) |
| ImpactHero / Grow My Tree | ESG partner | – | 10,000 trees (2024) + 10,000 more (Nov 2024). | 2024 | B094, B096 |

### 2.5 Banks and trade-finance networks

| Name | Type | Country | What they do with CargoX | Date | Source |
|---|---|---|---|---|---|
| **Lloyds Bank** (Gwynne Master, MD Lending & Working Capital; Jon Boran; Rogier van Lammeren) | FIN | UK | Set the interoperability task through ICC UK C4DTI; reviewed the PoC. Co-awardee 2024. | Sep 2023; Apr 2024 | B076, B091 |
| **STANDAGE** (CEO Akinori Adachi; Digitrad service; capital JPY 686.85m) | FIN/TECH (stablecoin trade settlement; bases in 4 African countries starting with Nigeria) | Japan | Integration for stablecoin payment + eBL delivery DvP; prototype 2023, practical use 2024. | 30 Oct 2023 | B079, B106 |
| **Surecomp** (RIVO™; Enno-Burghard Weitzel) | FIN software | Israel/global (inferred) | CargoX joins the RIVO digital trade-finance hub. | 29 Nov 2023 | B081 |
| **Finastra** (Trade Innovation; Trade Innovation Nexus open API; backed by Vista Equity) | FIN software (7,000+ customers, 40 of the top 50 banks) | UK/global | CargoX eTD platform integrated with Trade Innovation for "digital-at-source" eTDs. | 24 Feb 2026 | B105 |
| SWIFT | FIN/STD | global | "Proof-of-concept trials" with CargoX (no details). FIT Alliance member. | by Aug 2024 | B094, B085 |
| Banks (unnamed) | FIN | – | "Banks already onboarded" (Mar 2026). Earlier "developing an equivalent to the Letter of Credit" with banks and insurers (2018). | 2018, 2026 | B012, B106 |
| Titles only, outside hub-B: EBRD + QNB ALAHLI trial of the Contour network with integrated CargoX; "Contour partners with CargoX"; "Arab Bank and FIATA, CargoX, eDoxOnline testing transfer of eFBL" | FIN | Egypt/Jordan (inferred) | See hub-A notes. | – | prev/next links on B062 and others |

### 2.6 Memberships, standards bodies and certifiers

| Body | Relationship | Date | Source |
|---|---|---|---|
| International Group of P&I Clubs (IG P&I; 13 clubs, ~90% of ocean-going tonnage) | Approved CargoX as an eBL system. Clubs listed: American Club, Britannia, Gard, Japan P&I, London P&I, North of England, Shipowners' Club, Skuld, Standard Club, Steamship Mutual, Swedish Club, UK P&I, West of England. | 20 Feb 2020 | B036, B059 |
| Japan P&I Club | CargoX is "one of nine" eBL platforms it recognises. | as of Oct 2023 | B079 |
| BiTA (Blockchain in Transport Alliance) | Member. | 13 Jul 2018 | B012 |
| INATBA | Member. | 28 May 2020 | B039 |
| DTLF (EC DG MOVE) | Observer. | 28 Nov 2019 | B033 |
| DCSA | PoC participant; implements DCSA eBL, PINT and CTR. | 2022–2025 | B064, B070, B101 |
| FIATA | eFBL provider; e-FIATA BL PoC provider (2021). | 2021–2022 | B050, B062 (corpus body) |
| ICC / ICC UK C4DTI / ICC DSI | Awards (2023, 2024). C4DTI working group (Lloyds). DSI/DGC MLETR self-assessment. "CargoX joins International Chamber of Commerce" is a separate article (title only). | 2023–2025 | B073, B076, B091, B100 |
| Digital Governance Council (DGC, Canada) | Issued "DIGITAL TRUST: VERIFIED" certificate. The tool is at github.com/dgc-cgn/CAS-Digital-Trade-Documentation. | 26 Mar 2025 | B100 |
| ISO/IEC 27001:2022 certification body (unnamed in hub-B) | ISMS certification audit passed. | 16 Jan 2024 | B086 |
| WEF | "Contributor to the World Economic Forum Blockchain Toolkit". | by 2021 | B050, B061 |
| Collaborates/contributes (lists) | "DCSA, DTLF, FIATA, IPPC ePhyto, WEF" (2021). "DCSA and FIATA, SWIFT, BIMCO, ICC and UNCITRAL" (2024). "UNCITRAL, FIT Alliance, DCSA, ICC, FIATA, BIMCO, ITFA, G7, UN/CEFACT" (landing). Uganda boilerplate adds "ITFA, UN/CEFACT, WCO, IRU, WEF, DTLF-EU and IGP&I". | – | B051, B092, B108, B078 |

### 2.7 Awards, competitions and recognitions (hub-B)

| Date | Award / recognition | Result | Source |
|---|---|---|---|
| Nov 2018 | IRU World Congress Startup Competition (Muscat) | Winner (with Zeleros), share of USD 100k equity | B021 |
| Nov 2018 | #DataccioConnect Blockchain Innovation Award (Dubai) | Winner | B026, B024 |
| 14 Nov 2018 | FT/RSG Intelligent Business Awards | Shortlisted | B022 |
| Jan–Mar 2019 | SXSW Pitch 2019 | Finalist (Transportation & Delivery) | B024 |
| 2019 | FreightTech 100 (2019 list) | Listed (claimed) | B037 |
| 22 Oct 2019 | FreightTech 100 (2020 list) | Listed | B031 |
| 11–12 Nov 2019 | TLME Excellence Awards | Most Innovative Solution 2019 (Sea Freight) + Blockchain Innovation of the Year 2019 | B032 |
| 15 Dec 2020 | Global Cleantech 100 (2021 list) | Listed | B049 |
| Jun 2021 | TLME Heroes of the Pandemic | Shortlisted in 2 categories (result not in hub-B) | B053 |
| 13 Oct 2021 | FreightTech 100 (3rd time) | Listed | B057 |
| Mar 2022 | TLME Innovation Awards 2022 | Shortlisted (result not in hub-B) | B060 |
| Oct 2022 | 2021 Logistics Project Award (Slovenian Logistics Association) | Winner (NAFEZA+CargoX) | B069 |
| 4 Apr 2023 | ICC UK C4DTI: Best Crossborder Trade Software System/Tech Solutions Provider | Co-winner with edoxOnline | B073 |
| 25 May 2023 | TLME 2023 Most Inspiring Solutions in Digitalization | Winner | B074 |
| 12 Dec 2023 | ELA Award 2023 (Project of the Year) | Winner, "NAFEZA with the CargoX Platform" | B085 |
| 18 Apr 2024 | ICC C4DTI: Best Use of Interoperable Digital Trade Technology in the Banking Sector | Co-winner with Lloyds and Enigio | B091 |

### 2.8 Competitors and peers named in hub-B

TradeLens (Maersk/IBM; its "demise" is discussed in B075), Traxens (CMA CGM), Boxbay (DP World), Maqta Gateway / SilSal (Abu Dhabi Ports), the Panalpina/Kosmos pharma blockchain, the Digital Silk Road (DCCI/DFF), Further Network (B032). Also Bolero, essDOCS/ESS, e-title (later R3), GlobalShare/edoxOnline, WAVE BL (B036, B059, B064), Enigio (B076), and the FIATA eFBL providers AKANEA, CargoWise, IST Networks, Nabu, uSyncro (B062 corpus body).

---
## 3. Technology evolution (as stated in hub-B articles)

### 3.1 Product naming

| Period | Name used | Source |
|---|---|---|
| 2017–2019 | "Smart Bill of Lading" / **CargoX Smart B/L™**; "Smart B/L dApp" | B001, B004, B012, B015 |
| Oct 2018–Nov 2019 | Underlying tech: **CargoX Blockchain Document Transaction System (BDTS)** | B019, B026, B027, B033 |
| 2020 onward | **CargoX Platform for Blockchain Document Transfer (BDT)**. The Matic release says Smart B/L was "later significantly upgraded into" BDT. | B039, B044 |
| Jan 2024 | "CargoX Platform for Blockchain **Data** Transfer (BDT)"; CargoX Ltd. called "independent supplier of the CargoX Platform for Blockchain Data Transfer" | B085, B086 |
| 2023–2026 | "electronic trade document (eTD) platform", "blockchain-secured document transfer", "secure data transfer provider", "blockchain data transfer provider" | B105, B104, B107 |
| Platform generations | MVP about 3 months after conception (2018). "3rd-generation platform" completed Feb 2020 (adds LC and other trade flows; all industries). | B037 |

### 3.2 Blockchain(s)

| Date | Statement | Source |
|---|---|---|
| 2018 | "decentralized platform based on the Ethereum network". Smart B/L "on the Ethereum blockchain network". Documents "encrypted and securely stored on the blockchain, accessible only with the B/L parties' private keys" (a simplification that later articles correct: files are on IPFS). | B003, B012, B013 |
| 2018 | CargoX covers "Ethereum Gas costs" and "secures the smart contract protocol". | B015 |
| Mar 2019 | Kranjc: every smart-contract call needs a fee from the caller. Several techniques exist to spare users from gas; "the one used at CargoX" is described in the talk but not in the article. This implies relayed/meta-transactions or a platform-paid gas model (inferred). | B025 |
| Sep 2019 | "open, neutral public blockchain technology (Ethereum Network) for providing user authentication and transaction processing"; the network "stores encrypted data and documents in the Ethereum Network blockchain and an IPFS". | B029 |
| Feb 2020 | Only IG P&I-approved system on a public chain. Uses "the network's advanced cryptographic features for original document creation, document ownership transfer, audit trail provisions, privacy, business confidentiality assurance, and document and transaction immutability". "No need for a central server or registry". | B036 |
| **2 Nov 2020** | **Matic Network** (then called "Layer 2" and "sidechain") used "for immediate document transaction validation, while preserving all the original Ethereum Layer 1 network functionalities". Reason: Ethereum mainnet fees fluctuate ("internal prices of document of title ... transactions fluctuate"), and Ethereum 2.0 timing did not fit the roadmap. Details: same Ethereum keys work on Matic; "switch back and forth between the two Ethereum networks if needed"; Matic↔mainnet bridge "not yet" used; "CargoX does record all signed document transactions in its database to eventually replay them on Ethereum in the future". | B044 |
| May 2021 | "#builtonEthereum #poweredbyPolygon". Kukman: "we soon switched to the Matic network Tier 2 sidechain for its ubiquitous scalability, high transaction throughput, reasonable transaction costs ... interoperability". | B051 |
| Apr 2022 | Ethereum chosen because it supports programmable smart contracts, has enough nodes for security, keeps fees low, and supports "Layer-2 scaling solutions". Scalability via "multiple compatible public blockchains ('sidechains' and 'rollups') and load balancing", with tokens moved between chains "via a bridge contract". | B063 |
| 2023 | Enigio interop is described as "public blockchain, CargoX, and Enigio's hybrid blockchain". | B076 |
| Oct 2023 | "STANDAGE and CargoX both utilise the Ethereum blockchain". | B079 |
| Aug 2023 | Kranjc: hybrid on-chain/off-chain. "Private blockchain systems are a bit of an oxymoron". Accepts public-chain drawbacks ("no control over network stability"). | B075 |
| Mar 2026 | Multi-rail world (Ethereum, Polygon, Solana, Avalanche, Ripple named). Public chains are "neutral, globally checkable, reusable". Sensitive data kept off-chain or encrypted; "only anchor what truly needs to be shared". | B106 |

Not stated in hub-B: contract addresses, which Polygon network (PoS mainnet or other) is used today, whether mainnet replay ever happened, or any audit reports (see gaps).

### 3.3 Token model for documents, smart contracts and the company token

- **Document = non-fungible token.** "The CargoX Platform uses ERC-721 type tokens to exchange the title of electronic bills of lading directly between users. CargoX acts merely as the transaction facilitator". Users sign with private keys "through the user interface ..., through the API calls ..., or by interacting with the blockchain directly". "At no point in time can CargoX take over ownership of the title". ERC-20 is contrasted as the fungible type [B046]. "Tokenized document hashes are sent between companies/users as needed using the ERC721 NFT tokens" [B051].
- **Rules in code.** "A document of title can only have its title transferred if it is currently in possession by the owner and the title holder ... even CargoX cannot break these rules once they are deployed". External smart-contract audits are recommended [B075].
- **Finalisation.** When a document is "released, accomplished, or destroyed, etc." the workflow stops and the document cannot be transferred again. The full transfer history stays on chain [B041].
- **Escrow / DvP.** "Workflows can be adapted, and escrow services can be implemented" [B051]. The DvP pattern: an eBL is placed in an escrow smart contract, payment (stablecoin/CBDC/tokenised deposit) is locked, and IoT or port events trigger the swap. "This is already available today" (with STANDAGE given as the concrete example) [B106, B079].
- **Company token/ICO.** Hub-B only says "raising US$7 million through a public initial coin offering earlier this year" (Apr 2018) and gives the 2018 ecosystem vision of accepting "USD or cryptocurrency equally" [B003, B012]. Nothing in hub-B about the token's later role; the platform bills in "credits" (B042).

### 3.4 Storage, hashing, encryption and archive

- **IPFS.** Documents are uploaded (UI or API), "stored in the InterPlanetary File System, which is encrypted, and also decentralized". "Each document is referenced with a hash". A document is "valid" only once stored and "signed by an issuer"; before that it is a draft [B056]. The hash is "a cryptographic SHA fingerprint" [B046]. The file never moves on transfer; only the ownership credentials change [B056].
- **Encryption.** "military-grade" [B046, B081], "heavily encrypted and hashed" [B044]. "All non-public metadata is encrypted too" [B056]. Only parties in the document's process can see its content [B046]. No algorithms or key-management scheme are named in hub-B.
- **On-chain vs off-chain split.** On-chain: document registration and ownership tracking, read and written via CargoX smart contracts. Off-chain: KYC and user data, and "the pairing of customers and their public keys". CargoX servers act "as a proxy for accessing IPFS". The API also gives simplified on-chain access "without the need for hosting or accessing a full Ethereum node" [B056]. GDPR is easier because "no private information needs to be written to the blockchain" [B075].
- **Retention.** "All the documents ... have a life expectancy of 10 years (or as defined in any local legislation of the owner of the document), and thereafter they might be removed from the platform" [B056].
- **Copies.** Any party in the workflow (shipper, exporter, importer, release agent, others) can export a printable PDF, "clearly marked as 'COPY'" [B056].

### 3.5 Keys, identity and access

- Every user has "a unique private blockchain-based electronic wallet (or 'key')" [B029]. Keys can be created free, or companies can buy "hardware cryptographic keys (approx. 70 USD)" [B029]. "Each user receives their private key, or they can use hardware wallets" [B051].
- "Teams can be dispersed, and multi-level access is built into the platform" [B051]. "Collaboration of distributed teams with multiple users at multiple levels" [B058]. "Managed team collaboration features", "powerful search", "advanced workflows" [B108].
- Identity: "robust and exhaustive identity check". Exporter verification uses a USD 15 bank-transfer "validation" fee plus a check by "a highly reputable company that provides commercial data" [B063]. Egypt exporters "have gone through the KYC process" [B062 live]. KYC is required before ACI filing [B103].
- On-chain visibility: block explorers show holders' public addresses; users connected on CargoX can see which company holds the title [B046].

### 3.6 Interoperability technology

- **DCSA PoC (2022).** The tests used "DCSA eBL Interoperability Standards 1.0 – Beta 1" across the full B/L lifecycle "using data that mirrors a live shipment" [B064].
- **First cross-platform transfer (25 Oct 2022).** Control (possession and title) moves by sending a **"transfer block"**, a single JSON structure made of:
  1. B/L data per the DCSA transport-document spec;
  2. the complete endorsement chain as signed **eblEnvelopes**.

  Each link contains the eblEnvelope signature (made with the sending platform's private key), the **SHA-256** hash of the eblEnvelope, and the eblEnvelope itself, so the receiver can verify receipt [B070]. Sequence: 21:17 eBL created by the carrier on CargoX; 21:18 transferred to the shipper on edoxOnline; 21:23 to the consignee on edoxOnline; 21:23 surrendered to the carrier on CargoX (6 minutes) [B070].
- **Production interop (May 2025)** uses three components:
  - **PINT API** (Platform Interoperability);
  - a **multilateral legal framework** for providers, with standardised user terms;
  - a **Control Tracking Registry (CTR)**, "a secure log tracking which platform controls each eBL".

  All aligned with the new DCSA eBL data standards (Bill of Lading 3). CargoX is "one of the first eBL solution providers to implement DCSA's interoperability components and the Control Tracking Registry" (DCSA quote) [B101].
- **Enigio (Sep 2023).** "Switch electronic trade document originals" between two providers "without breaking the chain of trust" [B076].
- **CryptoBLK (Oct 2020).** Multi-chain use (Ethereum + Corda) from one application [B043].
- **Interoperability levels.** "Technical, Semantic, Legal, and Organisational" (2026) [B106].

### 3.7 Security, reliability and compliance claims

- ISO/IEC 27001:2022 audit passed (Jan 2024). It covers development, IP, business development, customers, partners, HR, contracts, subcontractors and more [B086].
- "99.99% uptime" over seven years (Mar 2025) [B100]; "without noticeable downtimes or operation failures" (2023) [B078].
- DGC MLETR verification: the platform "conforms to the general provisions" of MLETR and "provides functional equivalence to certain provisions", with operational and security controls for "general reliability" [B100].
- "Decentralized encrypted storage is 100% resilient against hackers" (CocoonFMS release, a marketing claim) [B045].
- CargoX "is insured for liability in the event of disputes regarding the validity of the digital bill of lading" [B046].

### 3.8 Data direction (documents → structured data) and new tech

- 2022: customs then required invoices "in both PDF and XLS (Excel) format. The next step is to obtain structured data in XML or similar format" [B063].
- 2023: "electronic documents are going to be replaced by signed and trustworthy trade data transferred through blockchain" [B077].
- HMM (2024): PDF eBLs first; "structured data eBLs based on the forthcoming DCSA eBL standard to be available soon" [B092]. Landing page: send eBLs "as convenient PDFs or structured electronic data" [B108].
- IoT and AI are listed as ACI platform enhancements [B058]. AI for audits, data entry and reconciliation is discussed [B075, B106].

---

## 4. Product capability catalogue (every feature, screen, status and field named in hub-B)

### 4.1 Core model: envelopes, folders, documents

| Capability | Detail | Source |
|---|---|---|
| Envelope | Documents are grouped into envelopes that the sender "seals" and transfers. The envelope carries an optional message to the recipient, and the cost of transfer can be reviewed before sending. Documents can be tracked individually, independently of envelopes. | B071, B072 |
| Folders / views | **Inbox, Drafts, Sent, Archive**. The **Archive** button moves finished documents or envelopes to the Archive view. It is not a formal archiving module. | B056 |
| Draft vs valid | A document is a draft until stored on IPFS and signed by the issuer. | B056 |
| Authentication step | "Authenticate credentials to confirm the transfer" (sign with key). | B071 |
| Audit log | Review who created the document and who approved each transfer and when; download the audit log as PDF. Logs are "accessible at all times". | B071, B072, B093 |
| Delivery verification | "Verify document delivery". | B071, B072 |
| Copies | Export printable PDF marked "COPY". | B056 |
| Retention | 10 years (or local law). | B056 |
| Collect on delivery | Sender requires the recipient to pay the sending fee; the recipient confirms payment from account credits or declines, and on declining cannot take possession. Works for "many of the document types". | B042 |
| Registration | Company account "free of charge and takes just a few minutes". | B066, B063 |
| Integration | Everything in the UI is "also accessible to enterprises through the API". The API can be used for "direct integration into existing systems". | B054, B046 |
| Search/team | "Powerful search and managed team collaboration features ... advanced workflows". | B108 |

### 4.2 Document classes and types (Aug 2020 taxonomy)

| Class | Behaviour | Types named | Source |
|---|---|---|---|
| **Full blockchain support (ownership transfer)** | Proof of authenticity and proof of transfer on chain. After transfer the sender sees only a copy. Once finalised (released/accomplished/destroyed) it can no longer be transferred. Full history on chain. | Smart B/L eBL (**master, house, negotiable**), **bills of exchange**, **guarantees of origin**, **air waybills**, **rail waybills**, **road waybills**, **sea waybills**, **telex release** documents | B041 |
| **Record of authenticity (partial)** | Registered on chain; no ownership transfer recorded; can go to multiple parties; all see when finalised; no transfer history on chain. | bills of materials, advanced remittance notifications, booking confirmations/requests, buyer reconciliation of request for payment, cargo damage reports, certificates of analysis, fumigation, inspection, insurance, origin, claims notifications, configure-to-order, container arrival notices, contracts, cover letters, dangerous goods requests, debit/credit advice, delivery notes, delivery orders, demand letters, export declarations, health certificates, import declarations, insurance policies, invoices, **letters of credit**, letters of indemnity, letters of intent, NDAs, notes, orders, order responses, packing lists, phytosanitary certificates, pro-forma invoices, requests for payment, settlements, shipping instructions, survey reports, verify-copy documents, veterinary certificates, warranties | B041 |
| **No blockchain support (off-chain)** | No chain record; cannot be finalised, recanted or destroyed. | advanced remittance notifications, booking confirmations/requests, buyer reconciliations, configure-to-order, container arrival notices, cover letters, dangerous goods requests, debit/credit advice, delivery notes, export/import declarations, invoices, invoices – metered goods, letters of intent, notes, orders, order responses, packing lists, pro-forma invoices, requests for payment, settlements, shipping instructions, verify copies, warranties | B041 |
| User choice | Some types can be either registered on chain or sent off-chain; "the price is different". | – | B041 |

Other lists: the COVID offer covered Master B/L, House B/L, **Switch B/L**, telex and express releases [B035]. The landing page supports "ALL TYPES of BL": Carrier/Master BL, SeaWay Bill, House BL, FIATA eFBL, BIMCO eBL; container, dry bulk and liquid bulk; negotiable and non-negotiable [B108]. The Polygon release names the "financial Letter of Credit, contracts, certificates" among 60+ types [B051].

### 4.3 eBL lifecycle actions and roles

- **Actions (HMM go-live list):** issue/request, request amendment, transfer, endorse, request switch to paper, surrender, and document acceptance. "You can always switch your electronic B/L to a paper B/L" [B093]. The partnership release lists "transfer, surrender, and document acceptance" [B092].
- **2019 pilot capabilities:** create B/Ls, attach accompanying documents, transfer "similar to a banking transaction", "amended or annulled if needed" [B027].
- **Roles in flows:** carrier / shipping line; shipper / exporter; freight forwarder (NVOCC); consignee / importer; bank (possession transferred to the bank in the negotiable MBL demo); release agent at the port of destination [B004, B013, B071, B072].
- **Negotiable master eB/L demo (shipper view):** sign in → receive MBL from carrier "with accompanying documentation and information about the release agent at the port of destination" → transfer eB/L possession to the bank → add document from the shipper's system → select among 60+ document types → upload invoice → add certificate of origin from the Chamber of Commerce → optional message → seal and transfer the envelope → review documents → review cost of transfer → authenticate credentials → transfer → verify delivery → track documents independently of envelopes → review creator and approvals → review and download the audit log (PDF) [B071].
- **House eB/L demo:** as NVOCC: sign in → upload shipping instructions and draft HBL from the shipper → transfer possession to an existing or new shipper → review → digitally seal → transfer through blockchain → verify delivery → audit log. As shipper: receive HBL possession → transfer title to consignee → add documents (60+ types) → upload invoice → add e-certificate of origin → message → seal and transfer → surrender HBL to NVOCC → **request cargo release** [B072].
- **FIATA eFBL:** onboard to the FIATA eFBL system, then register the company on CargoX. eFBLs can be transferred through CargoX "or sent independently" [B108, B066]. FIATA's core digital FBL is "open through an API service" to eBL providers "using certified information on member companies". The issuer chooses paper or PDF [B062 corpus body].
- **BIMCO eBL** (dry/liquid bulk; the paper forms CONGENBILL and CONLINEBILL are mentioned): "will support ... as soon as the standard becomes publicly available" [B108].

### 4.4 Egypt ACI via NAFEZA: flow, fields and rules

- **Legal basis and dates:** Customs Law #207 (Nov 2020). Mandatory ACI announced for 1 Jul 2021, in force in ports from 1 Oct 2021. Air cargo mandatory from 1 Jan 2026 [B050, B069, B061, B103].
- **ACID:** the importer registers the shipment in NAFEZA and obtains the Advanced Cargo Information Declaration number (ACID). "The ACID shall be stipulated on all shipping documents sent through the CargoX Platform, as well as the identification numbers of the parties to the bill of lading." Without it, "the goods will not be cleared and will be returned without discharge at the Egyptian ports" [B050].
- **6-step customs model (WCO article):**
  1. Exporter registers on the BDT platform (free) and is assigned a blockchain key; pays the USD 15 validation fee from a bank account (verifies name and address); a second KYC check by a commercial data provider; receives credentials.
  2. The importer registers on the customs single window and reports upcoming shipments (HS codes; exporter VAT number, tax number, platform ID number).
  3. The customs system calls the BDT platform to verify that the exporter is registered, then runs an initial risk analysis. If not flagged, it extracts the exporter data and issues an **ACID**.
  4. The ACID goes to importer and exporter by registered e-mail and on the platform.
  5. The exporter uploads a copy of the B/L, the invoice (PDF + XLS), packing list, certificate of origin and other documents; they are encrypted, stored and tokenised. The exporter puts them in a **digital ACI envelope bearing the ACID** and signs and transfers it to the customs system, before loading or during transport.
  6. The importer is notified and **co-signs**; clearance can begin.

  Delegation to forwarders or brokers is possible. "Fees ... are fixed" [B063].
- **Air ACI step list (2025):**
  1. Register or log in.
  2. Complete company verification (KYC) "to gain access to ACI filing features".
  3. Obtain the ACID from the Egyptian importer (via NAFEZA).
  4. Exporter creates and sends the ACI envelope with all required shipping documents to Egyptian Customs [B103].
- **Customs benefits claimed:** stop relying on importer declarations and trace each document to its issuer; entry of shipments from anonymous exporters prevented; national data warehouse for the ministries of finance, trade & industry, transport and the cabinet; green/yellow/red lanes enabled [B050, B061, B058].

### 4.5 UAE MPCI (as described in B099)

- Legal basis Federal Law #52 of 2022; operated by NAIC under ICP. All containerised maritime cargo bound for the UAE (import, transshipment, transit, FROB) must be filed **before loading at the last foreign port**.
- Responsibilities:
  - carriers file the carrier (master) B/L, directly with NAIC or through certified providers;
  - forwarders/NVOCCs must file the **House eBL through certified service providers**;
  - delegation is allowed (local forwarder to overseas partner; shipping line to overseas or local agent), but liability stays with the local forwarder or the line.
- **NAIC response status codes:** **ACT** (Accepted), **DNL** (Do Not Load), **RFI** (Request for Information).
- Registration on the NAIC portal from March 2025, mandatory for forwarders before launch (late June 2025).
- CargoX channels: a **web application for SMEs** without integrated systems, plus **API integration** for ERP/TMS users. Handles delegated filing.

### 4.6 Integration and embedding patterns seen in hub-B

- **Inside a carrier's portal:** HMM customers generate eBLs in HMM's system, and they are transferred on CargoX [B092].
- **Inside forwarder/TMS software:** Freightalia (quoting), CocoonTMP (TMS portal) and TRANS AURIGA white-label "TA smartB/L" [B016, B045, B034].
- **Inside trade-finance platforms:** CryptoBLK Atlas Elite, Surecomp RIVO, Finastra Trade Innovation through the Trade Innovation Nexus API [B043, B081, B105].
- **Inside government single windows and PCS:** NAFEZA (Egypt), India PCS (Portall), Abu Dhabi TradeChain, Uganda TradeXchange [B050, B051, B104, B078].
- **Integrator partner:** Youredi, for large logistics companies and government organisations [B054].
- **Sandbox:** MTS got "a laboratory, a testing environment – a sandbox ... with all the accounts" plus work sessions before deciding [B062 live].

---

## 5. Business model and go-to-market

### 5.1 Pricing, fees and cost claims stated in hub-B

| Claim | Date | Source |
|---|---|---|
| "No subscription required, no initial fees". Network transfer, transaction and storage costs "are handled by CargoX". API integration "at a reasonable price" later. | Sep 2019 | B029 |
| Hardware cryptographic keys about USD 70 (optional; keys can be created free). | Sep 2019 | B029 |
| CargoX covers Ethereum gas for users. | 2018; 2019 | B015, B025 |
| Transaction prices used to "fluctuate depending on the utilization of the Ethereum Mainnet"; this drove the move to Matic. | Nov 2020 | B044 |
| On-chain registration costs more than off-chain sending ("the price is different"). | Aug 2020 | B041 |
| Recipients pay with "credits in their account" (collect on delivery), so the model is prepaid credits (inferred). | Aug 2020 | B042 |
| Free transfers for China trade until 15 Mar 2020 (COVID). | Feb 2020 | B035 |
| "Up to 90% of the document transfer cost" saved vs courier. | Feb 2020; Jul 2024 | B037, B093 |
| HMM launch: "Register today to receive **two FREE eBL transfers** worldwide". "Volume savings apply." | Jul 2024 | B093 |
| Egypt/customs model: exporter account free; **USD 15 validation fee** (paid by bank transfer, doubles as identity check); transfer fees "fixed and ... much more economical" than courier. | Apr 2022 | B063 |
| ACI-style filing fees elsewhere: USD 15–40 (average about USD 25) per filing in the US, Canada, Japan and Brazil, "paid by the exporter directly into the importing country's government budget", so ACI gives governments "a new revenue stream". This is general context, not CargoX's own price. | Dec 2021 | B058 |
| Egypt compliance cost for shippers: from more than USD 600 to USD 165 or less. | 2022–2023 | B061, B069, B078 |
| Minimal investment by government: "requires minimal investment on the part of the government". | Dec 2021 | B058 |

Cross-check (outside hub-B): the current price list `research/corpus/pdf/CargoX-Price-List.txt` prices in credits ("𝕌"). Examples: bill of exchange 60.00 first transfer with free consecutive transfers; EBL/FIATA BL 15.00; AWB/waybills 3.00; 10-year retention; hop limits. This matches the "credits" and "10 years" statements above. Pricing detail belongs to the site/price-list notes.

### 5.2 Sales channels (as evidenced)

1. **Governments as mandating channel.** One authorisation (Egypt) forced tens of thousands of foreign exporters to register and pass KYC: 75k by 2022, 95k+ by Oct 2022, and the "largest base of registered and verified customers" later [B062, B069, B104]. The same approach was then used in the UAE (MPCI "certified service provider") [B099].
2. **Forwarder networks and alliances** (2018): OceanX, Globalink/GVN, Pangea/Connecta, BiTA [B013, B017, B020, B012].
3. **Software embedding / white label**: Freightalia, CocoonFMS, TRANS AURIGA, Youredi [B016, B045, B034, B054].
4. **Carriers**: G2 Ocean pilot, HMM integration [B027, B092].
5. **Trade-finance platforms and banks**: CryptoBLK, Surecomp, Finastra, STANDAGE, Lloyds [B043, B081, B105, B079, B076].
6. **Standards bodies and interop as a marketing channel**: DCSA, FIATA, ICC, IG P&I [B064, B062, B073, B036].
7. **Events, sponsorships, awards and PR.** Heavy use: roughly 30 of 108 hub-B pages are awards, votes or event notices. WCO gold (2023) and Platinum (2024) sponsorships; TLME voting campaigns; SXSW; IRU [section 2.7].
8. **Content marketing and SEO**: Incoterms, BL-type and trade-finance explainers (2023–2024), video series (2025), newsletters, "book a demo", "contact sales" [B080–B090, B097, B098, B102, B108].
9. **Free onboarding plus "supporters" programme** (2018), a partner application page `cargox.io/partners` [B002].
10. **Local consortia with systems integrators**: TA-CargoX in Uganda [B078].

### 5.3 Target customers and markets

- Segments named: forwarders/NVOCCs (first target: "all the world's freight forwarders") [B037]; shippers, exporters and importers; carriers; banks and trade finance; customs, ports and governments; plus "manufacturing, trading, energy, services" industries [B037, B039, B078].
- Geographies emphasised: Slovenia/Balkans (2018 base); China (Shanghai trips, first B/L route) [B008, B014]; Germany (Berlin office) [B018]; Middle East (Dubai events, TLME, Abu Dhabi) [B023, B032, B074]; Egypt [B050]; India [B051]; Uganda/East Africa and COMESA [B078]; Korea (HMM) [B092]; Japan (STANDAGE) [B079]; UAE–China corridor [B104]; APEC [B107]. "Branching out into exciting new territories" (2024) [B085].
- Stated 2024 focus: "expanding its use in new markets like Uganda and Abu Dhabi" [B085].

### 5.4 Government-led adoption: the Egypt playbook reconstructed (and how it was reused)

| Step | Egypt evidence | Reuse elsewhere |
|---|---|---|
| 1. A national single-window operator with a legal mandate | MTS, a PPP "majority-owned by the Egyptian government", 20-year contract; NAFEZA set up in 2020 under a Ministry of Finance mandate [B050, B069] | Uganda PACEID + TA; Abu Dhabi Customs TradeChain; UAE NAIC [B078, B104, B099] |
| 2. A law making advance data mandatory | Customs Law #207 (Nov 2020); ACI mandatory 2021 [B050] | UAE Federal Law #52/2022 (MPCI) [B099] |
| 3. Sandbox and co-design | CargoX gave MTS a sandbox and work sessions; MTS says "We tried a similar approach with other companies as well, but CargoX stood out by far" [B062 live] | – |
| 4. Neutral foreign-exporter gateway | "Connect NAFEZA with the world"; exporters abroad see Egypt "through the CargoX Platform" [B062 live] | UAE: forwarders must file through certified providers [B099] |
| 5. KYC every foreign exporter | 75,000 verified; "the Government of Egypt knows every single exporter to Egypt" [B062 live]; USD 15 validation fee [B063] | – |
| 6. ACID-linked document envelope, with importer co-sign | [B063, B050] | MPCI statuses ACT/DNL/RFI [B099] |
| 7. Phased roll-out | Sea ports (19 ports, >95% of imports) → all Egypt by June 2022 → 30 sites incl. airports, dry ports, border posts, free zones, bonded warehouses → air mandatory Jan 2026 [B062 live, B069, B103] | MPCI: registration Mar 2025 → launch Jun 2025 [B099] |
| 8. Publish outcomes, win awards, replicate | 29 → <9 days; USD 600 → 165; ELA 2023; "can be replicated in Europe" [B069, B085] | Uganda release cites Egypt outcomes [B078]; MTS roadmap "reach for other countries in the region" [B062 live] |
| 9. Extend to trade finance | MTS: banks to use the same data for trade finance, risk assessment and profiling [B062 live] | Finastra, Surecomp, STANDAGE [B105, B081, B079] |
| 10. Corridors | – | China–UAE corridor (customs-to-customs data layer) [B104, B107] |

### 5.5 Funding and corporate facts in hub-B

- US$7M public ICO (early 2018) [B003]; BiTA: "successfully raised significant capital" [B012].
- IRU competition: USD 100,000 equity investment shared with Zeleros (Road Ventures SA) [B021].
- 2018 claim: "in great shape in terms of funding, ideas, our team, and business model" [B008].
- Legal entity in forms: CARGOX d.o.o., Ameriška ulica 2, 1000 Ljubljana [B002, B108]. The company page adds registration and banking details (outside hub-B).
- Founding team: "over 100 years of experience in the logistics, banking, programming, IT and blockchain industries" [B070]. "CargoX is not a competitor to logistics companies" [B070].

---

## 6. Industry and regulatory positioning (what CargoX argues)

| Theme | CargoX's argument / facts cited | Source |
|---|---|---|
| **Legality via freedom of contract** | B/Ls are private documents and parties may agree any format. Before MLETR-type laws, validity comes from "sets of rules or general terms and conditions" (the ST&C). "It is legal to use it everywhere". | B046, B108, B061 |
| **Special Terms & Conditions (ST&C)** | Clauses quoted: (a) each Subsequent User "becomes a party to the Smart B/L by novation"; (b) the e-signature has "precisely the same force and effect as a manuscript or printed signature"; (c) the Smart B/L has "precisely the same status and attributes as a paper bill of lading"; (d) switch to paper: on the holder's request the Originating User must "accept the return of the Smart B/L, destroy it, and issue a paper bill of lading", replicating the wording and attaching a printout of the electronic endorsement record. ST&C are governed by **English law**. | B046, B094, B036 |
| **IG P&I approval as the trust anchor** | Approval, with switch-to-paper as one IG requirement. Club history: electronic trading was excluded from cover until 20 Feb 2010. List of approved providers over time. | B036, B046, B059 |
| **MLETR** | UNCITRAL 2017 model law. Adopters cited: Singapore, ADGM, Belize, Kiribati (2022); Bahrain, Belize, Kiribati, PNG, Paraguay, Singapore, UAE, UK, France (5 Jun 2024) (2024). DGC verification 2025. | B061, B094, B100 |
| **UK ETDA 2023** | The CargoX Platform "satisfies the ETDA requirements" to: (1) identify a document distinct from copies; (2) protect against unauthorised alteration; (3) ensure only one person can exercise possession (exclusive control); (4) let the possessor demonstrate control; (5) make a transfer deprive the previous controller. Blockchain "prevents double spending". | B094 |
| **UNCITRAL Convention on Negotiable Cargo Documents (NCD)** | Named as a legal framework banks will validate against (2026). | B106 |
| **ICC** | URDTT v1.0; ICC+WTO Standards Toolkit ("fewer than 1% of trade documents are fully digitized ... 36 documents and 240 copies" per transaction); ICC 2018 "Legal Status of eB/Ls" (club systems work best until MLETR). | B061, B046 |
| **eUCP** | eBLs are "incorporated into the documentary payment process" under eUCP. The platform follows "UNCITRAL and eUPC600 [sic] rules". | B108, B051 |
| **DCSA** | eDocumentation roadmap; eBL, PINT and CTR; members' commitment to **100% eBL by 2030** (announced Feb 2023 per B079); end-2021 eBL share below 1.2%; 45M BLs a year. | B067, B064, B101, B105, B079, B096 |
| **FIT Alliance** (DCSA, BIMCO, FIATA, ICC, SWIFT) | Common standards and legislation. Survey: 28% use eBL alongside paper, 5% fully eBL, 58% of paper-only users plan to adopt, 22% within 6–24 months. | B061, B067, B108 |
| **McKinsey** | eBL could save USD 6.5bn in direct costs and enable USD 40bn in trade. | B070 |
| **ITFA DNI** | Digitising bills of exchange and promissory notes. | B061 |
| **WCO SAFE / ACI** | SAFE Framework 2005; ACI Implementation Guidance 2018; WCO Data Model; about 70 countries request ACI (IATA); EU ICS2; US STOP Act; first ACIS in East Africa (1995, EU-funded). | B058, B061 |
| **Single windows** | UNECE/UN/CEFACT Rec. 33; UNNExT 5-stage model (paperless customs → other agencies → port community → national logistics platform → regional exchange); examples Korea uTradeHub (about USD 3bn/yr savings), US ACE (2015), HK, Singapore TradeNet, SaudiEDI; interoperability via the WCO Data Model; public blockchain as "the next major challenge". | B055 |
| **Digital trade corridors** | "Customs-to-customs data exchange layers". Corridors combine public and private participants. Hubs (MLETR + digital customs + regulated stablecoins/CBDC + DCSA/ICC standards) will win. | B104, B107, B106 |
| **Public vs private chains** | Neutrality, no vendor lock-in or hidden fees (2020); private chains an "oxymoron" / "inefficient database" (2023); TradeLens demise reframed the debate. | B037, B075, B106 |
| **Interoperability** | "Walled gardens" must end, "similar to telephone networks and email". Survey: 45% cite interoperability issues. | B094, B068, B070 |
| **Tokenised trade / DeFi** | Money leg (stablecoins, CBDCs, tokenised deposits; MiCA, DORA; ECB digital euro; UAE, India and Saudi pilots; Swift CBDC sandbox; Swift ledger ambition by 2050) + document/data leg (CargoX). Banks remain "suppliers of trust". | B106, B094 |
| **Sustainability** | Paper reduction; trees planted; 10,000 trees = 83M sheets; Cleantech 100. | B094, B096, B049 |
| **Customs revenue and fraud** | "Eliminate document-based fraud, potentially increasing tax revenue collection". | B096, B077 |
| **G7 Digital Trade Principles; WEF "Redesigning Trust" toolkit** | Cited as alignment. | B061 |

---

## 7. Contradictions, anomalies and outdated items

| # | Issue | Details | Sources |
|---|---|---|---|
| 1 | **Founding date** | "founded CargoX in 2017" vs "Founded in January 2018" vs "Founded: March 2018" vs "established in 2018" / "started in Q1 2018". A hub page is CMS-dated 5 Dec 2017. Likely: project/ICO in late 2017, company incorporated early 2018 (inferred). | B085, B012, B079, B037, B015, B001 |
| 2 | **Egypt go-live date** | Announced as mandatory from 1 Jul 2021 (Apr 2021 release). Later articles say mandatory use started 1 Oct 2021. The authorisation is dated "March 2021" (B069) vs the release of 21 Apr 2021. | B050, B061, B069 |
| 3 | **Egypt air timeline** | "Extending to airfreight in the coming months" (Oct 2022) vs mandatory for air only from 1 Jan 2026 (Sep 2025): a gap of about three years. | B069, B103 |
| 4 | **Egypt agency counts** | "All the government bodies (26)" (Mar 2022) vs "more than 35 government agencies" (Apr 2022 interview). | B061, B062 live |
| 5 | **Exporter counts** | 75,000 (Mar/Apr 2022) vs 95,000+ foreign exporters (Oct 2022). Plausible growth, but different bases. | B061, B062, B069 |
| 6 | **Company metrics inside one release** | Sep 2023: "More than 104,000 companies trust" and "more than 114,000 registered companies" in the same boilerplate. Aug 2024: 7 million documents and "6 million documents" in the same article. Mar 2025: 143,000/9.2M, but May 2025: 140,000/9M (lower). | B076, B094, B100, B101 |
| 7 | **CEO / titles** | Čekrlić: "led development since early 2018" as CTO (2020) vs "CTO between 2019 and 2021" (2024). COO in Apr 2023, CEO from Jan 2024, but bylined "Vice President (Technology)" on 4 Mar 2026. The company page lists Kukman as CEO. This may mean Kukman returned as CEO around 2025–26 (inferred, not stated) or that a page is stale. Jakomin was "Chief Strategist and Member of the Board" (Dec 2021) while deputy CEO. Kranjc was CTO in Mar 2019 while Čekrlić claims CTO from 2019. | B044, B085, B073, B106, B058, B025, `site/cargox.io__company.md` |
| 8 | **Number of IG P&I-approved / recognised platforms** | Feb 2020: CargoX plus 5 (ESS, Bolero, e-title, GlobalShare, Wave). Jan 2022 explainer: 3 early + 3 in 2019–2020 + TradeLens 2021. Jul 2022: "four of six IGP&I-approved". May 2022: "only one of 7". Oct 2023: "one of nine" recognised by Japan P&I Club. The counts move over time. | B036, B059, B064, B062 corpus, B079 |
| 9 | **"Stored on the blockchain"** | 2018–2019 copy says documents are "encrypted and securely stored on the blockchain" / "stores encrypted data and documents in the Ethereum Network blockchain and an IPFS". Later technical articles say only hashes/tokens are on chain and files are on IPFS. | B012, B029, B056, B046 |
| 10 | **Chain naming** | Matic is called "Layer 2" and "sidechain" (2020), "Tier 2 sidechain" (2021). "Layer-2 scaling solutions" (2022). Loose terminology. Which network is used today is not stated. | B044, B051, B063 |
| 11 | **Timezone typo** | Interop "concluded ... at 21:23 CST" vs the step list in CET. | B070 |
| 12 | **ISO typo** | "launched the implementation of the ISO 27001:2002 standard" (should read 27001:2022 or 27001:2013). | B085 |
| 13 | **"Without a decentralized registry"** | The legality article says the platform registers the document "with a neutral, public blockchain, without a decentralized registry" (garbled; probably "without a centralized registry"). | B046 |
| 14 | **MLETR naming error** | The single-window article calls MLETR "UNCITRAL Model Law for Electronic Transactions" and says Singapore was "only the second country". | B055 |
| 15 | **Corpus body mismatch** | The corpus file for B062 has the FIATA eFBL release (19 May 2022) instead of the MTS interview. The live page is correct. The FIATA release itself is probably a separate hub page not in hub-B (inferred). | B062 |
| 16 | **Stray text** | The negotiable-MBL demo page opens with "This year the awards judging process is based on a 50% online voting count..." (copy-paste residue). | B071 |
| 17 | **Redirects** | B055 → `/content-hub/single-window-system`; B108 → `/electronic-bill-of-lading-software`. The original B108 article ("Companies flock to electronic bills of lading sparked by spike in users") has been replaced by a landing page. | live check |
| 18 | **Outdated statements** | "CargoX will support BIMCO eBL ... as soon as the standard becomes publicly available" (landing page). Other outdated items: "production release ... before end of Q2 2018"; STANDAGE "practical implementation in 2024" (no follow-up in hub-B); HMM "structured data eBLs ... available soon" (2024); ICS "phased-out by 2024"; Egypt "by June 2022 ... whole of Egypt". | B108, B004, B079, B092, B058, B062 |
| 19 | **UAE customer naming** | "Works with the governments of Egypt, United Arab Emirates, Uganda and Abu Dhabi" treats Abu Dhabi (an emirate) separately from the UAE, which suggests two distinct programmes (federal MPCI/ACI; Abu Dhabi Customs TradeChain) (inferred). | B092 |
| 20 | **Uganda status** | MoU only (2023). Hub-B has no go-live evidence for TradeXchange. | B078, B085 |
| 21 | **Validation-fee vs "free"** | "Creating an account is quick and free of charge" and the "USD 15 validation fee" appear together. So free registration, but paid verification for filing (Egypt model). | B063 |
| 22 | **"KYC data provider on 75,000 companies"** | The WCO article describes the second verifier as providing "commercial data on more than 75,000 companies worldwide". That is implausibly small for a commercial-data firm; probably an error (e.g. for 75 million), or a confusion with the Egypt exporter count (inferred). | B063 |

---

## 8. Implications for a Kuwait platform (inferred from hub-B; not CargoX statements)

1. **The anchor customer is a government mandate, not a shipper.** Replicate the MTS model: a Kuwaiti single-window or customs operator (e.g. the customs single window / KGAC) mandates pre-arrival data with an ACID-like reference, and the platform becomes the certified gateway for foreign exporters and forwarders. MPCI shows the certified-provider variant.
2. **KYC of foreign counterparties is the product.** CargoX's moat in Egypt is "the Government knows every single exporter". Build a strong exporter-verification flow (bank-transfer micro-fee plus a commercial-registry check) and expose verification to customs via API (step 3 of the WCO model).
3. **The ACI envelope data model to copy:** ACID + parties' IDs + B/L copy + invoice (PDF + structured) + packing list + CoO + other agency documents, signed by the exporter and co-signed by the importer. Plan for structured data from day one.
4. **Status vocabulary.** The MPCI's ACT/DNL/RFI is a good minimal response model for pre-loading risk assessment. Egypt's green/yellow/red lanes are the post-arrival equivalent.
5. **Legal track.** Until Kuwait has MLETR-style law, use a contractual rulebook (ST&C-style: novation, e-signature equivalence, switch to paper, English-law option) and seek IG P&I approval if eBL title transfer is in scope. Also track the UAE and Bahrain MLETR adoption, since both appear in CargoX's MLETR adopter list.
6. **Interoperability.** Implement DCSA eBL 3.x + PINT + CTR early. CargoX gets marketing value from being "first" at each interop milestone. GCC corridor potential (UAE, Saudi Arabia) is the "digital trade corridor" pitch (B104, B107).
7. **Chain choice.** CargoX's history (Ethereum mainnet fee volatility → Matic/Polygon; ERC-721 per document; IPFS + off-chain KYC) shows two things. Fees must be abstracted from users, which CargoX does by paying gas and charging credits. Personal data must stay off-chain.
8. **Embed, don't only sell.** Carrier portals (HMM), TMS, trade-finance hubs (Finastra, Surecomp) and integrators (Youredi) are the scaling channels after the government anchor.

---

## Appendix A: every hub-B article (108), chronological by CMS publication date

CMS date = byline date on the live page (fetched 2026-09-30); 'n/a' = page redirects to a landing page. URL = https://cargox.io/content-hub/<slug>.

| ID | CMS date | Title | URL (https://cargox.io/content-hub/...) | One-line gist |
|---|---|---|---|---|
| B001 | 2017-12-05 | CargoX - Presentation | `cargox-will-transform-paper-blockchain-one-most-important-documents-logistics-bill-lading` | Earliest hub item (CMS 5 Dec 2017, ICO era): one-line pitch 'CargoX will transform from paper to blockchain ... the Bill of Lading' plus a lead-capture form; no other content. |
| B002 | 2018-03-16 | Strong customer interest reaffirms the need for the CargoX Smart B/L | `strong-customer-interest-reaffirms-need-cargox-smart-bl` | First batch of 'supporters/potential customers': Samer & Co. Shipping (IT), Costella d.o.o. (SI mineral-water exporter), recognition by the Slovenian Ministry of Infrastructure; 'no-strings-attached cooperation' offer; partner sign-up form. |
| B003 | 2018-04-09 | Blockchain startup CargoX signs a major partnership with European logistics giant Milsped | `blockchain-startup-cargox-signs-major-partnership-european-logistics-giant-milsped` | Milsped Group (Serbia) partnership to test/evaluate Smart B/L; states CargoX raised US$7 million in a public ICO earlier in 2018 and is finalising the MVP; Kukman '10+ years in logistics'. |
| B004 | 2018-04-17 | See how CargoX writes history with the world’s first and only working public-blockchain based Smart B/L solution | `smartbl-live-demo` | Live on-stage demo at 6th International Logistics Congress, Portoroz (11-13 Apr 2018, 250 attendees): forwarder -> exporter -> importer -> release agent round trip in minutes; pilots open, production release promised before end of Q2 2018. |
| B005 | 2018-04-20 | New, fast-growing companies supporting us all around the globe! | `new-fast-growing-companies-supporting-us-all-around-globe` | New supporters: TPG Logistics (SI, >EUR 30m revenue), Metro/Mana stores (SI), Matrix (Abu Dhabi freight forwarder, 38 yrs), Global Trade Solution (Cape Town); 'dozens of applications every week'; CEO travelling to China. |
| B006 | 2018-04-25 | Patrick Vlačič, heavy-weight legal expert and ex-minister of transportation joins CargoX | `patrick-vlacic-legal-expert-joins-cargox` | Patrick Vlacic, PhD (maritime/transport/insurance lawyer, Slovenian Minister of Transport 2008-2012, ex-CEO Aerodrom Portoroz) joins as legal advisor. |
| B007 | 2018-05-11 | CargoX at the Collaborative Innovation Days - blockchain applications and cases in logistics for a 30% improvement of end-to-end logistics performance by 2030 | `cargox-collaborative-innovation-days-blockchain-applications-and-cases-logistics-30-improvement-end-end-logistics-performance-2030` | Igor Jakomin (then CBDO) presents Smart B/L at ALICE Collaborative Innovation Days, Barcelona, May 2018 (EU logistics technology platform; 30% end-to-end performance goal by 2030). |
| B008 | 2018-05-26 | It is all about timing! | `it-is-all-about-timing` | Jakomin travel blog from Transport Logistic China 2018 (Shanghai, May 14-20): dozens of meetings; startup-success 'timing' argument (Bill Gross TED talk); no product facts. |
| B009 | 2018-06-14 | CargoX is setting up a scholarship fund for students of logistics who are keen on blockchain | `cargox-setting-scholarship-fund-students-logistics-who-are-keen-blockchain` | Scholarship fund for logistics students keen on blockchain; first recipient institution Faculty of Logistics, University of Maribor (Celje); 2nd-cycle students funded for full cycle. |
| B010 | 2018-06-16 | London: Keep calm and use the blockchain | `keep-calm-and-use-blockchain` | Vlacic travel blog: two-day London meeting marathon with Kukman and Jakomin (LOI + NDA process with an unnamed counterparty); no product facts. |
| B011 | 2018-07-05 | CargoX Monthly Review - June 2018 | `cargox-monthly-review-june-2018` | June 2018 review: Smart B/L in final development/stabilisation, partners testing; scholarship at Faculty of Maritime Studies and Transport (ICTS 2018); presented at EurTradeNet Annual 2018 to Eastern European customs; awaiting first test shipment. |
| B012 | 2018-07-13 | CargoX, the producer of Smart B/L, joins BiTA | `cargox-producer-smart-bl-joins-bita` | Joins Blockchain in Transport Alliance (BiTA); Smart B/L 'production-ready'; developing LC equivalent with insurers/banks and Switch B/L; vision of an ecosystem accepting USD or cryptocurrency; 'Founded in January 2018'. |
| B013 | 2018-07-27 | CargoX and the OceanX network partner-up to set new standards of excellence in the shipping trade | `cargox-and-oceanx-network-partner-set-new-standards-excellence-shipping-trade` | Strategic partnership with OceanX (Swiss-founded NVOCC/sea-freight specialist network) to bring Smart B/L to members; Ethereum-based issuance/transfer issuer -> shipper -> consignee -> release agent. |
| B014 | 2018-07-30 | First ever blockchain based Smart B/L was issued on a route from China to US First Lady Melania Trump’s home country of Slovenia | `first-ever-blockchain-based-bl-was-issued-route-china-us-first-lady-melania-trumps-home-country-slovenia` | First official Smart B/L issued Fri 27 Jul 2018: 1 x 20' (1 TEU) container, 24.8 cbm garments, 3,752 kg, Shanghai -> Koper (Slovenia), arriving August. |
| B015 | 2018-09-08 | The tide is rising for logistics to pull ahead | `tide-rising-logistics-pull-ahead` | Blog by Marko Filipovic (BD assistant) on job-displacement objections; product called 'Smart B/L dApp'; CargoX 'secures the smart contract protocol, covers Ethereum Gas costs'; 'we only got started in Q1 2018'. |
| B016 | 2018-09-25 | CargoX teams with Freightalia to offer the Smart B/L™ to more than 300 customers in their freight quoting and rate management system | `cargox-teams-freightalia-offer-smart-bl-more-300-customers-their-freight-quoting-and-rate-management-system` | Freightalia (automatic freight quoting/rate management, v2.2, 300+ forwarders, 650+ stations, 60K monthly users) partnership to offer Smart B/L to its customers. |
| B017 | 2018-10-04 | CargoX Monthly Review - September | `cargox-monthly-review-september` | Sept 2018 review: go-live approaching; partnerships with Globalink and Global Value Network (200+ independent forwarders) and Freightalia; first international office in Berlin 'within days'. |
| B018 | 2018-10-13 | ‘Ich bin ein Berliner!’ | `ich-bin-ein-berliner` | Berlin office announcement by project manager Francisco Montenegro (Enklave co-working); cites KLU survey: 37% of German logistics firms looking at blockchain, 20% already on it. |
| B019 | 2018-10-18 | CargoX partners with Sprint International Express consolidated shipping company | `cargox-partners-sprint-international-express-consolidated-shipping-company` | Sprint International Express (Bermuda; courier/3PL/customs clearance) to offer Smart B/L based on the CargoX Blockchain Document Transaction System (BDTS) to its customers. |
| B020 | 2018-10-23 | CargoX Smart B/L™ showcased at FreightCamp freight forwarders conference, organised by the Pangea Logistics Network and Connecta Airfreight Network | `cargox-smart-bl-showcased-freightcamp-freight-forwarders-conference-organised-pangea-logistics-network-and-connecta-airfreight-network` | Smart B/L showcased by COO Igor Jakomin at FreightCamp Berlin (7th Pangea + 3rd Connecta network meeting, 400+ participants, 17-19 Oct 2018). |
| B021 | 2018-11-08 | CargoX wins the IRU World Congress Startup competition among 77 competitors | `cargox-wins-iru-world-congress-startup-competition-among-77-competitors` | Wins IRU World Congress Startup Competition (Muscat, 8 Nov 2018) among 77; shares USD 100,000 equity-investment prize (Road Ventures SA) with Zeleros Hyperloop; pitched by COO Jakomin. |
| B022 | 2018-11-15 | Financial Times/RSG shortlisted Cargox at 2018 Intelligent Business Awards | `financial-timesrsg-shortlisted-cargox-2018-intelligent-business-awards` | Shortlisted (did not win) in Supply Chain Management category of FT/RSG 2018 Intelligent Business Awards, San Francisco, 14 Nov 2018. |
| B023 | 2018-11-29 | CargoX presented at the OceanX Network platform launch | `cargox-presented-oceanx-network-platform-launch` | Jakomin presents at OceanX Network launch, Ritz-Carlton Dubai, 26-29 Nov 2018; CargoX 'top tier partner' of OceanX. |
| B024 | 2019-01-15 | CargoX selected as a finalist for SXSW Pitch 2019 | `cargox-selected-finalist-sxsw-pitch-2019` | One of 5 finalists (Transportation & Delivery) at SXSW Pitch 2019 among 800+ applicants; also recaps IRU win, DataccioConnect award, FT/RSG shortlist. |
| B025 | 2019-03-28 | Janez Kranjc, CTO of CargoX, on smart contracts at the Blockchain Day 2019 | `janez-kranjc-cto-cargox-smart-contracts-blockchain-day-2019` | CTO Janez Kranjc talks at Blockchain Day 2019 (Lasko, 21 Mar 2019) on smart-contract security and techniques to spare users from paying gas (technique used at CargoX not detailed). |
| B026 | 2019-03-29 | CargoX Smart B/L™ presented to maritime executives at #DataccioConnect Colombo | `cargox-presented-dataccioconnect-colombo` | CBDO Vjeran Ortynski presents Smart B/L (built on BDTS) at #DataccioConnect Colombo (29 Mar 2019); notes Dataccio Blockchain Innovation Award won in Dubai Nov 2018. |
| B027 | 2019-05-30 | G2Ocean: Blockchain to push paper Bill of Lading into retirement | `g2ocean-blockchain-push-paper-bill-lading-retirement` | G2 Ocean (Gearbulk/Grieg Star JV) + Manuchar pilot: 5 Smart B/Ls, Xingang (CN) -> Callao (PE), departed 5 Apr 2019, arrived 26 May 2019 (9,504 nm); importer received B/Ls in minutes; amend/annul supported. |
| B028 | 2019-08-27 | Vote TWICE for CargoX to become Most Innovative Solution 2019 and/or Blockchain Innovation of the Year 2019 in T&L Middle East Excellence Awards | `vote-twice-cargox-become-most-innovative-solution-2019-andor-blockchain-innovation-year-2019-tl-middle-east-excellence-awards` | Vote campaign for TLME 2019 Excellence Awards (two categories vs TradeLens, Traxens/CMA CGM, DP World Boxbay, Panalpina/Kosmos, Digital Silk Road); OTP-based voting steps. |
| B029 | 2019-09-12 | How to start using CargoX Smart B/L™ in your company quickly and efficiently? | `how-start-using-cargox-smart-bl-your-company-quickly-and-efficiently` | How to start: 1-hour presentation, savings calculation, short training, free key or hardware crypto key (~USD 70); no subscription/initial fees; CargoX bears network/transaction/storage costs; data on Ethereum + IPFS; API later. |
| B030 | 2019-09-26 | CargoX at Supply Chain & Logistics Summit and Expo | `cargox-supply-chain-logistics-summit-and-expo` | COO Peter Kern speaks at 21st Supply Chain & Logistics Summit & Expo, Antwerp (24-26 Sep 2019; 450 attendees). |
| B031 | 2019-10-23 | CargoX among the hot 2020 FreightTech 100 | `cargox-among-hot-2020-freighttech-100` | Named in FreightWaves 2020 FreightTech 100 (announced 22 Oct 2019) among 1,200 nominations; mentions 'CargoX partner dexFreight'. |
| B032 | 2019-11-12 | CargoX impressively voted the Most Innovative Solution 2019 and best Blockchain Innovation of the Year 2019 by a panel of global audiences and experts, against TradeLens, Panalpina Pharma blockchain, and the Digital Silk Road initiative | `cargox-impressively-voted-worlds-most-innovative-solution-2019-and-best-blockchain-innovation-year-2019-panel-global-audiences-and-experts-competition-tradelens-panalpina-pharma-blockchain-and-digital-silk-road-initiativ` | Wins TLME 2019 Most Innovative Solution (Sea Freight) and Blockchain Innovation of the Year (Dubai, 11-12 Nov 2019) against TradeLens, Traxens, Boxbay, Maqta/SilSal, Panalpina/Kosmos, Digital Silk Road, Further Network. |
| B033 | 2019-11-28 | CargoX becomes an observer of the Digital Transport and Logistics Forum, an initiative forum to the Directorate-General of the European Commission for Mobility and Transport | `cargox-becomes-observer-digital-transport-and-logistics-forum-initiative-forum-directorate-general-european-commission-mobility-and-transport` | Becomes observer member of the EU Digital Transport and Logistics Forum (DTLF, DG MOVE expert group; observers have no voting rights), Nov 2019. |
| B034 | 2019-12-12 | German logistics expert TRANS AURIGA offers CargoX Smart B/L™ services to its customers | `german-logistics-expert-trans-auriga-offers-cargox-smart-bl-services-its-customers` | TRANS AURIGA (Stuttgart micro-logistics firm; 96 countries; 40,657 containers) offers 'TA smartB/L' powered by CargoX to its customers. |
| B035 | 2020-02-07 | CargoX is helping exporters and logistics companies during the coronavirus crisis with FREE OF CHARGE blockchain Bill of Lading transfer for companies shipping to/from China | `cargox-helping-exporters-and-shippers-during-coronavirus-crisis-free-charge-blockchain-bill-lading-transfer-companies-shipping-china` | COVID-19 response: free-of-charge blockchain transfer of Master/House/Switch B/L, telex/express releases for shipments to/from China until 15 Mar 2020; onboarding within hours. |
| B036 | 2020-02-20 | CargoX becomes the first public blockchain (Ethereum) Bill of Lading provider approved by the International Group of P&I Clubs | `cargox-becomes-first-public-blockchain-ethereum-bill-lading-provider-approved-international-group-pi-clubs` | IG P&I approval (20 Feb 2020): first/only approved provider on a public blockchain (Ethereum), joining ESS, Bolero, e-title, GlobalShare, Wave; legal framework = Special Terms & Conditions; revert-to-paper possible; list of 13 clubs. |
| B037 | 2020-03-03 | Interview: Vjeran Ortynski, CargoX | `interview-vjeran-ortynski-cargox` | Feb 2020 interview with CBDO Ortynski (Supply Chain Adria): 'established in 2018', MVP 3 months after conception, live same year; 3rd-generation platform with LC functionality; up to 90% cost saving; IG P&I approval just received. |
| B038 | 2020-03-19 | How to adapt your supply chain workflows to digitalize efficiently? Learn from the best: Li & Fung, masters of transformation | `how-adapt-your-supply-chain-workflows-digitalize-efficiently-learn-best-li-fung-masters-transformation` | Ortynski op-ed on COVID disruption of courier delivery of documents of title and lessons from Li & Fung's digital transformation (Spencer Fung interview); soft pitch for BDT. |
| B039 | 2020-06-01 | CargoX joins the International Association of Trusted Blockchain Applications | `cargox-joins-international-association-trusted-blockchain-applications` | Joins INATBA (International Association of Trusted Blockchain Applications), Brussels, May 2020; platform 'built atop the open, neutral Ethereum public blockchain'. |
| B040 | 2020-06-26 | CargoX Platform for Blockchain Document Transfer (BDT) demo | `cargox-bdt-demo` | Short BDT demo page: creation, transfer, reception, processing, archiving of confidential original documents secured by public Ethereum. |
| B041 | 2020-08-18 | Transfer or register the most important digital documents on blockchain with the CargoX Platform for Blockchain Document Transfer (BDT) | `cargox-document-types-blockchain-support` | Document classes: (1) full blockchain title transfer (Smart B/L master/house/negotiable, bill of exchange, guarantee of origin, AWB, rail/road/sea waybills, telex release); (2) blockchain record of authenticity (long list); (3) off-chain; price differs; ~100 document types. |
| B042 | 2020-08-26 | Send original documents on blockchain with collect on delivery | `send-original-documents-blockchain-collect-delivery` | Collect-on-delivery: sender can require recipient to pay the sending fee (from credits in their account) before possession is accepted; recipient may decline. |
| B043 | 2020-10-12 | CryptoBLK and CargoX establish strategic partnership to  advance global trade and supply chains | `cryptoblk-and-cargox-establish-strategic-partnership-advance-global-trade-and-supply-chains` | CryptoBLK (Hong Kong) partnership integrating Atlas Elite (open-account trade finance on Corda) with CargoX BDT: users transfer documents across multiple blockchains from one single-window app. |
| B044 | 2020-11-02 | CargoX utilizes the Matic Network for efficient real-time Blockchain Document Transactions (BDT) | `cargox-utilizes-matic-network-efficient-real-time-blockchain-document-transactions-bdt` | Move of document transactions to Matic Network sidechain (2 Nov 2020) because Ethereum mainnet fees fluctuated; docs stay encrypted on IPFS; same keys; can switch back; transactions logged in DB to replay on Ethereum later; bridge not used. |
| B045 | 2020-11-10 | New partnership between CocoonFMS & CargoX brings costs savings and document security to supply chain management | `new-partnership-between-cocoonfms-cargox-brings-costs-savings-and-document-security-supply-chain-management` | CocoonFMS (UK) integrates CargoX BDT into CocoonTMP (Transport Management Portal) for 3PLs/forwarders to upload/transfer documents securely. |
| B046 | 2020-11-11 | The legality of an electronic bill of lading | `legality-electronic-bill-lading` | Legal/technical explainer by Vlacic and Cekrlic (CTO): IPFS storage, SHA fingerprint, ERC-721 token per document, users sign with private keys (UI/API/direct), CargoX never holds title; ST&C novation and switch-to-paper clauses quoted; CargoX liability-insured. |
| B047 | 2020-11-25 | Paper vs. electronic B/L | `paper-vs-electronic` | Video page 'Paper vs electronic B/L' (one-paragraph description only). |
| B048 | 2020-12-09 | The most important logistics project in history needs the best transparency | `cold-chain-covid19-vaccination-cargox` | COVID-19 vaccine cold-chain op-ed (Simon Rucigaj): positions CargoX as blockchain document-flow layer for an 'ecosystem control tower'; four assurances (genuine, verified issuer, no duplicates, structured data). |
| B049 | 2020-12-23 | CargoX listed as a Cleantech 100 company | `cargox-listed-cleantech-100-company` | Named to Cleantech Group's 2021 Global Cleantech 100 (announced 15 Dec 2020). |
| B050 | 2021-04-21 | Misr Technology Services “MTS”, the operator of the national single window for Egyptian trade across borders platform, has authorized CargoX as the blockchain document transfer gateway for the Advance Cargo Information System | `cargox-egypt-mts-nafeza-aci` | MTS (NAFEZA operator) authorises CargoX as blockchain document transfer gateway for Egypt ACI; Customs Law 207 (Nov 2020); ACI mandatory from 1 Jul 2021; ACID must appear on all docs, else cargo returned; WCO SAFE-compliant envelopes; 'Ethereum technology'. |
| B051 | 2021-05-21 | CargoX Platform for Blockchain Document Transfer is #builtonEthereum #poweredbyPolygon | `cargox-platform-blockchain-document-transfer-builtonethereum-poweredbypolygon` | #builtonEthereum #poweredbyPolygon (21 May 2021): tokenised document hashes as ERC-721 NFTs on Polygon, encrypted docs on IPFS, 60+ doc types incl. LC, escrow, per-user private key or hardware wallet, multi-level access; Egypt ACI and India PCS (Portall) cases. |
| B052 | 2021-05-24 | Igor Jakomin, Ph.D., rejoins CargoX as deputy CEO | `igor-jakomin-phd-rejoins-cargox-deputy-ceo` | Igor Jakomin rejoins as deputy CEO (24 May 2021); had been COO in 2018-2019; ex-UPS country manager, ex-State Secretary, Slovenian Ministry of Transport. |
| B053 | 2021-05-31 | Vote TWICE! CargoX nominated for two strong Heroes of the pandemic awards at Transport & Logistics Middle East, among IBM, Accenture, TradeLens, Infosys, Amazon, and other leading logistics and supply chain companies | `vote-twice-cargox-nominated-two-strong-heroes-pandemic-awards-transport-logistics-middle-east-among-ibm-accenture-tradelens-infosys-amazon-and-other-leading-logistics-and-supply-chain-companies` | Vote campaign: shortlisted for TLME Heroes of the Pandemic Awards 2021 (Most Ingenious Performer - Maritime Logistics; Hero of the Pandemic - Technology), 12 Jun 2021. |
| B054 | 2021-06-22 | Youredi becomes a key integration partner for the CargoX Platform | `youredi-integrator-cargox` | Youredi (Helsinki/NYC iPaaS) becomes key integration partner for onboarding large logistics companies and governments via API/EDI; platform offers verifiable e-signature, e-endorsement, title transfer; all UI functions also via API. |
| B055 | 2021-07-07 | What is a single-window system and how does it help business and governments? | `eu-customs-single-window` | Single-window explainer (URL now redirects to /content-hub/single-window-system): UNECE benefits, UNNExT 5-stage model, Korea uTradeHub savings, Slovenia simulation; CargoX pitches public-blockchain single windows. |
| B056 | 2021-09-22 | Document repositories, archives, and the InterPlanetary File System … and blockchain! | `document-repositories-archives-and-interplanetary-file-system-and-blockchain` | Storage deep-dive: documents encrypted on IPFS, hash registered on chain, token ties content to owner; Inbox/Drafts/Sent/Archive folders; 10-year life expectancy; exported PDFs marked 'COPY'; on-chain vs off-chain (KYC, key pairing) split; links Sept 2021 bluepaper. |
| B057 | 2021-10-13 | CargoX awarded FreightTech 100 among global leading innovators and disruptors for the third time | `cargox-awarded-freighttech-100-among-global-leading-innovators-and-disruptors` | FreightTech 100 for the third time (13 Oct 2021), alongside Amazon Freight, DHL, FedEx, Flexport, Tesla, Uber Freight, Waymo etc. |
| B058 | 2021-12-06 | What is Advance Cargo Information (ACI) and how does it benefit companies and customs agencies? | `what-advance-cargo-information-aci-and-how-does-it-benefit-companies-and-customs-agencies` | ACI explainer by Igor Jakomin ('Chief Strategist and Member of the Board'): WCO SAFE 2018 ACI guidance, green/yellow/red lanes, exporter-paid filing fees USD 15-40 (avg ~25) in US/CA/JP/BR, ~70 countries require ACI; CargoX ACI benefits list. |
| B059 | 2022-01-26 | What are the P&I clubs and what role do they play in the adoption of electronic Bill of Lading #eBL | `what-are-pi-clubs` | IG P&I explainer: 13 clubs, >90% of tonnage; first approved platforms Bolero, essDOCS, e-Title (later R3); 2019-2020 approvals of edoxOnline, Wave, CargoX; TradeLens in 2021. |
| B060 | 2022-02-14 | VOTE for CargoX at the Transport & Logistics Middle East Innovation Awards 2022, among leading global logistics and tech companies | `vote-cargox-tlme2022` | Vote campaign for TLME Innovation Awards 2022 (22 Mar 2022), category Most Innovative Company - Technology (vs DHL, Gaussin, DP World, IQ Robotics, AD Ports). |
| B061 | 2022-03-22 | International groups and frameworks for fast-tracking global trade document digitization | `international-groups-and-frameworks-document-digitization` | Standards/frameworks overview (MLETR, URDTT, DCSA, ITFA DNI, UN/CEFACT, WCO SAFE, WEF, G7, FIT Alliance); Egypt results: mandatory since 1 Oct 2021, 29 -> <9 days, USD 600 -> 165, 26 agencies, 6 docs digitised/11 eliminated, 75,000+ exporters, 1.1M+ documents; India PCS-1x. |
| B062 | 2022-04-05 | In conversation: Vjeran Ortynski and Gamal Kotb, GM, MTS, about the CargoX and NAFEZA integration benefits | `in-conversation-cargox-mts` | Interview Ortynski x Gamal Kotb (MTS GM), 5 Apr 2022. CORPUS FILE HOLDS WRONG BODY (the 19 May 2022 FIATA eFBL launch text); live page: 75,000 verified exporters, >35 agencies, >95% of import declarations via CargoX+NAFEZA, 19 ports, all Egypt by June 2022, regional and trade-finance roadmap, CargoX sandbox. |
| B063 | 2022-04-26 | Blockchain document transfer: understanding the technology and its uses | `blockchain-document-transfer-understanding-technology-and-its-uses` | WCO News 97 (1/2022) reprint by Ortynski and Kranjc ('Chief Blockchain Officer'): 6-step customs ACI model (free account, USD 15 validation fee, KYC via data provider, ACID, ACI envelope, importer co-sign), delegation, Ethereum + Layer-2 rationale, hash/signature/audit log, next step XML. |
| B064 | 2022-07-12 | DCSA begins final phase of eBL platform interoperability proof of concept with support from ocean carriers, ExxonMobil and eBL platform providers | `dcsa-begins-final-phase-ebl-platform-interoperability-proof-concept-support-ocean-carriers-exxonmobil-and-ebl-platform-providers` | DCSA phase-two eBL interoperability PoC (12 Jul 2022) with CargoX, edoxOnline, essDOCS, WAVE BL, ExxonMobil and carriers; phase one done May 2022 (4 of 6 IGP&I-approved providers); <1.2% of BLs electronic at end-2021. |
| B065 | 2022-07-20 | Document management system vs. document transfer system | `document-management-system-vs-document-transfer-system` | Explainer: document management system (internal, copies) vs document transfer platform (immutable possession transfer between organisations; only owner with blockchain key can transfer). |
| B066 | 2022-09-06 | FIATA eB/L - demo | `efiata-bl-demo-video` | FIATA eB/L demo page: prerequisite registration on both FIATA and CargoX; CargoX company account free and quick; create paperless FIATA BLs once interoperability achieved. |
| B067 | 2022-09-15 | DCSA eDocumentation standardization initiative overview and achievements | `dcsa-edocumentation-standardisation-initiative-overview-and-achievements` | DCSA eDocumentation overview: roadmap elements and released standards (eBL, cyber security, booking, IoT, JIT port call, load list/bay plan, vessel schedules, T&T); interoperability PoC; FIT Alliance. |
| B068 | 2022-09-28 | State of Electronic Trade Document Transfer 2022 | `state-electronic-trade-document-transfer-2022` | Webinar/survey 'State of Electronic Trade Document Transfer 2022': 400+ professionals; 45% interoperability issues, 43% wait to know what they sign up for, 32% no integrated platform, 27% legal, 33% lack of guidance; panel incl. WTO, China Systems, UN/CEFACT, Peter Kern (CBO). |
| B069 | 2022-10-11 | CargoX wins 2021 Logistics Project award with nomination for European ELA Awards 2023 | `cargox-wins-2021-logistics-project-award` | 2021 Logistics Project Award (Slovenian Logistics Association) for NAFEZA+CargoX, nomination to ELA Award 2023; MTS authorisation March 2021, mandatory in ports 1 Oct 2021; NAFEZA user counts, 12,000 transactions/day, extension to air and 30 sites. |
| B070 | 2022-12-14 | World’s first transaction between different eBL platforms successfully executed | `worlds-first-transaction-between-different-ebl-platforms-successfully-executed` | First cross-platform eBL transaction CargoX <-> edoxOnline on 25 Oct 2022 (6 minutes: carrier issue on CargoX, shipper/consignee on edoxOnline, surrender back on CargoX); DCSA 'transfer block' JSON with signed eblEnvelopes + SHA-256. |
| B071 | 2023-01-17 | Negotiable Electronic Master Bill of Lading - demo | `negotiable-embl-demo` | Negotiable master eB/L demo video (shipper view): receive MBL from carrier, transfer possession to bank, add docs from 60+ types, seal envelope, review cost, authenticate, track docs, audit log PDF. (Opening line is a stray TLME-voting sentence.) |
| B072 | 2023-01-17 | Electronic House Bill of Lading - demo | `ehbl-demo` | House eB/L demo video: NVOCC uploads SI and draft HBL, transfers to shipper, seals; shipper transfers title to consignee, adds invoice/e-CoO, surrenders HBL to NVOCC, requests cargo release. |
| B073 | 2023-04-06 | CargoX awarded Best Crossborder Trade Software System/Technology Solutions Provider of the Year at the ICC C4DTI Awards in London | `cargox-awarded-best-crossborder-trade-software-system-technology-solutions-provid` | Co-winner (with edoxOnline) of Best Crossborder Trade Software System/Technology Solutions Provider of the Year, inaugural ICC UK C4DTI Digital Trade Awards, London, 4 Apr 2023; accepted by COO Bojan Cekrlic. |
| B074 | 2023-05-31 | CargoX awarded Most Inspiring Solutions in Digitalization Award at prestigious TLME 2023 in Dubai | `cargox-tlme-award` | Most Inspiring Solutions in Digitalization Award at TLME 2023 (Dubai, 25 May 2023), accepted by Ortynski (VP Business Development); API integration with business and single-window systems stressed. |
| B075 | 2023-08-24 | Riding the blockchain wave with CargoX's blockchain captain Janez Kranjc | `interview-blockchain-janez-kranjc` | Interview with Janez Kranjc: hybrid on-/off-chain design (GDPR), documents as tokens with smart-contract-enforced title rules CargoX itself cannot break, external audits, AI; private blockchains 'an oxymoron' post-TradeLens. |
| B076 | 2023-09-26 | CargoX and Enigio partner with Lloyds Bank and ICC C4DTI for blockchain interoperability in electronic trade documents | `cargox-and-enigio-partner-with-lloyds-bank-and-icc-c4dti-for-blockchain-interoper` | Enigio (trace:original, hybrid blockchain) + CargoX prove switching of originals (a FIATA eBL) between platforms for Lloyds Bank under ICC UK C4DTI / ETDA framing (26 Sep 2023); metrics 104,000 / 114,000 companies, 5.2M+ docs. |
| B077 | 2023-10-10 | CargoX presented at the WCO Tech Conference 2023 | `cargox-showcases-real-life-implementation-of-blockchain-cargox-platform-for-effic` | WCO Technology Conference 2023, Hanoi (10 Oct 2023): gold sponsor, booth #30; Ortynski on panel 'Enhancing Trust in Data Quality: How Blockchain Can Support Customs Operations'; 115,000 companies, 5.3M docs. |
| B078 | 2023-10-24 | The Republic of Uganda partners with TA-CargoX consortium to develop a trade facilitation platform with blockchain for exports | `uganda-ta-cargox` | Uganda PACEID MoU (23 Aug 2023) with Technology Associates + CargoX consortium (TA-CargoX) to build TradeXchange national trade facilitation platform on CargoX BDT; export target USD 6bn/doubling by 2026; Egypt results cited. |
| B079 | 2023-10-30 | STANDAGE partners with eBL issuer CargoX to achieve world's first simultaneous exchange of "Payment" and "Goods" | `standage-partners-with-ebl-issuer-cargox` | STANDAGE (Tokyo) + CargoX to integrate stablecoin trade-settlement with CargoX eBL for simultaneous exchange of payment and goods (DvP); prototype 2023, practical use 2024; CargoX one of 9 Japan P&I Club-recognised eBL platforms; 'Founded: March 2018'. |
| B080 | 2023-11-13 | Trade Finance: Blockchain, Smart Contracts and Their Role | `trade-finance-blockchain-smart-contracts` | SEO explainer on trade finance, blockchain and smart contracts (LC, BL, collateral); only generic CargoX claims. |
| B081 | 2023-11-29 | Surecomp further expands electronic trade document connection with CargoX partnership | `surecomp-further-expands-electronic-trade-document-connection-with-cargox-partner` | Surecomp adds CargoX to its RIVO trade-finance hub (CMS 29 Nov 2023): 117,000 businesses daily, 5.5M+ documents since 2018, 'military-grade encryption'. |
| B082 | 2023-12-20 | Bill of lading vs. packing slip: key differences and roles in shipping and logistics | `bill-of-lading-vs-packing-slip-key-differences-and-roles-in-shipping-and-logistic` | SEO explainer: bill of lading vs packing slip; no CargoX-specific facts. |
| B083 | 2023-12-20 | Master bill of lading vs house bill of lading | `master-bill-of-lading-vs-house-bill-of-lading` | SEO explainer: master vs house bill of lading; no CargoX-specific facts. |
| B084 | 2023-12-20 | Bill of lading: meaning, types, example, and purpose | `bill-of-lading-meaning-types-example-and-purpose` | SEO explainer: bill of lading meaning/types/example with sample BL fields; generic eBL benefits. |
| B085 | 2024-01-12 | CargoX names Bojan Čekrlić as new CEO, Štefan Kukman to remain in a strategic position | `cargox-names-bojan-cekrlic-as-new-ceo-stefan-kukman-to-remain-in-a-strategic-posi` | Leadership change (12 Jan 2024): COO Bojan Cekrlic succeeds founder Stefan Kukman as CEO; Kukman becomes Strategic Partnership Director and Founder; 'founded CargoX in 2017'; NAFEZA+CargoX won ELA Award 12 Dec 2023; 117k users, 6M+ docs. |
| B086 | 2024-01-16 | CargoX achieves ISO/IEC 27001:2022 Certification | `cargox-achieves-iso-iec-27001-2022-certification` | Passed ISO/IEC 27001:2022 certification audit (16 Jan 2024); initiative launched 2021 under then-CTO Cekrlic. |
| B087 | 2024-03-14 | DDP vs DAP Incoterms: The key differences | `ddp-vs-dap-incoterms-the-key-differences` | SEO explainer: DDP vs DAP Incoterms; generic blockchain benefits. |
| B088 | 2024-03-19 | Bill of exchange: understanding the basics (types and uses) | `bill-of-exchange-understanding-the-basics-types-and-uses` | SEO explainer: bills of exchange; claims BDT digitises BoE with smart-contract automated execution at maturity (aspirational). |
| B089 | 2024-03-23 | FCA vs FOB (2024): Which one is better? | `fca-vs-fob-2024-which-one-is-better` | SEO explainer: FCA vs FOB; no CargoX facts. |
| B090 | 2024-04-12 | CIF Incoterms: Your guide to cost, insurance, and freight (2024) | `cif-incoterms-your-guide-to-cost-insurance-and-freight-2024` | SEO explainer: CIF Incoterms; generic blockchain/smart-contract contingency claims naming CargoX BDT. |
| B091 | 2024-04-24 | Lloyds Bank, CargoX, and Enigio awarded Best Use of Interoperable Digital Trade Technology in the Banking Sector at the ICC C4DTI Awards in London | `lloyds-bank-cargox-and-enigio-awarded-best-use-of-interoperable-digital-trade-tec` | Lloyds Bank, CargoX and Enigio win Best Use of Interoperable Digital Trade Technology in the Banking Sector, ICC C4DTI Awards, London (18 Apr 2024); accepted by Peter Kern (VP Commercial). |
| B092 | 2024-06-25 | HMM and CargoX partner to introduce integrated solution for global electronic BL service to HMM customers | `hmm-and-cargox-partner-to-introduce-electronic-bl` | HMM (Korea, 8th-largest carrier) partnership (25 Jun 2024): eBL generated in HMM digital service and transferred on CargoX; lifecycle transfer/surrender/acceptance; PDF first, DCSA structured data later; live for all HMM customers 8 Jul 2024. |
| B093 | 2024-07-08 | HMM eBL available on CargoX Platform – TODAY | `hmm-ebl-available-on-cargox-platform-today` | HMM eBL go-live notice (8 Jul 2024): lifecycle issue/request, request amendment, transfer, endorse, request switch to paper, surrender, accept; up to 90% saving; two free eBL transfers on registration; 125,000 companies, 7M docs. |
| B094 | 2024-08-13 | Ensuring compliance with MLETR and ETDA to enhance digital trust in global trade | `ensuring-compliance-with-mletr-and-etda` | MLETR/ETDA compliance article: ST&C governed by English law; the five ETDA 'reliable system' criteria mapped to blockchain; MLETR adopters list incl. UAE, Bahrain, France (5 Jun 2024); SWIFT PoCs; DeFi; 10,000 trees with Grow My Tree/Impact Hero. |
| B095 | 2024-11-06 | CargoX at WCO Technology Conference & Exhibition in Rio | `cargox-wco2024` | Short notice: Platinum Sponsor at WCO Technology Conference, Rio (Nov 2024); leadership line-up (Kukman Founder, Cekrlic CEO, Vlacic VP Corporate, Kern VP Commercial); booth D. |
| B096 | 2024-11-12 | CargoX joins the WCO Technology Conference & Exhibition in Rio as a Platinum Sponsor, with a full leadership team and major sustainability initiative | `cargox-wco-tech-2024` | Full WCO Rio 2024 release (12 Nov 2024): CEO keynote on blockchain for customs risk/fraud; Vlacic session; additional 10,000 trees with ImpactHero (= 83M sheets); DCSA members issue 45M BLs a year. |
| B097 | 2025-01-23 | [S1E1] Meet the Ladings - Empire at Crossroads | `meet-the-ladings-episode1` | Video series 'Meet the Ladings' S1E1 (old-school businessman meets technology); marketing only. |
| B098 | 2025-01-28 | [S1E2] Meet the Ladings - Challenge accepted! | `meet-the-ladings-episode2` | Video series 'Meet the Ladings' S1E2 (race between old-school freight and technology); marketing only. |
| B099 | 2025-03-11 | CargoX pioneers as first certified service provider for UAE's MPCI Program | `cargox-first-certified-uae-mpci-provider` | First certified service provider for UAE MPCI (11 Mar 2025): Federal Law 52/2022, NAIC under ICP; carriers file MBL, forwarders/NVOCCs file HBL via certified providers; statuses ACT/DNL/RFI; web app for SMEs + API for ERP/TMS; launch late June 2025. |
| B100 | 2025-03-20 | CargoX successfully completes DGC MLETR assessment for Electronic Transferable Records Management System | `cargox-successfully-completes-dgc-mletr-assessment-for-electronic-transferable-re` | DGC 'DIGITAL TRUST: VERIFIED' certificate after ICC DSI/DGC MLETR self-assessment (26 Mar 2025); 143,000+ companies, 9.2M+ documents, 99.99% uptime over 7 years. |
| B101 | 2025-05-15 | Interoperable eBL Enters Production: A Milestone for the Industry | `interoperable-ebl-enters-production-a-milestone-for-the-industry` | First live standards-based interoperable eBL in production (15 May 2025): CargoX <-> EdoxOnline with carrier HMM and shipper Suzano using DCSA PINT API, multilateral legal framework and Control Tracking Registry; Enigio+CargoX+HMM+Fortune 500 shipper next. |
| B102 | 2025-07-01 | BrainChain Quiz - The quiz show nobody prepared for | `brainchain-quiz-cargox` | Video 'BrainChain Quiz' comedy about blockchain ignorance; marketing only. |
| B103 | 2025-09-09 | Important announcement: Mandatory ACI implementation for air shipments to Egypt | `mandatory-aci-implementation-for-air-shipments-to-egypt` | Egypt ACI for air shipments mandatory from 1 Jan 2026; foreign exporters must register + KYC on CargoX; 4-step filing (register, KYC, obtain ACID from importer via NAFEZA, submit ACI envelope). |
| B104 | 2025-12-03 | CargoX, Abu Dhabi Customs and Shanghai E&P International sign MoU to develop digital trade corridor between China and UAE | `cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor` | MoU CargoX + Abu Dhabi Customs + Shanghai E&P International (Easipass, state-owned e-port operator) for a China-UAE digital trade corridor, signed at CIIE 2025 (dated 3 Dec 2025); Abu Dhabi Customs already uses CargoX in its TradeChain platform; 150,000 companies, 190 countries, 10M docs. |
| B105 | 2026-02-23 | Finastra Teams up with CargoX to Further Adoption of Digital-at-Source Electronic Trade Documentation | `finastra-teams-up-with-cargox-to-further-adoption-of-digital-at-source-electronic` | Finastra partnership (24 Feb 2026): CargoX integrated with Finastra Trade Innovation via Trade Innovation Nexus open API; 65+ eTD types; 150,000 businesses, 10M+ documents. |
| B106 | 2026-03-04 | Stablecoins, tokenised trade, and why banks cannot afford to sit this one out | `stablecoins-tokenised-trade-and-why-banks-cannot-afford-to-sit-this-one-out` | Op-ed by Bojan Cekrlic, 'Vice President (Technology)' (4 Mar 2026): stablecoins/CBDCs = money leg, CargoX = document/data leg; DvP escrow; 4 interoperability levels; 160,000 companies, 12M+ documents, banks onboarded; hubs thesis. |
| B107 | 2026-05-07 | CargoX to highlight the potential of digital trade corridors at APEC SOM2 China Shanghai 2026 | `the-potential-of-digital-trade-corridors-at-apec-china` | Ortynski (VP business development) on APEC SOM2 China Shanghai 2026 panel (15 May 2026) on digital trade corridors as customs-to-customs data exchange layers. |
| B108 | n/a | Electronic Bill of Lading Sofware (eBL) - CargoX Platform | `companies-flock-electronic-bills-lading-sparked-spike-users-cargox-platform` | URL now 301-redirects to /electronic-bill-of-lading-software; corpus holds that landing page (CMS date n/a): 14M+ documents, 180k+ companies, 230k+ users, all BL types (MBL, SWB, HBL, FIATA eFBL, BIMCO eBL), freedom-of-contract legality, testimonials. |

## Appendix B: corpus file names that differ from the URL slug

| ID | Corpus file (`research/corpus/site/cargox.io__content-hub__<stem>.md`) |
|---|---|
| B032 | `cargox-impressively-voted-worlds-most-innovative-solution-2019-and-best-blockchain-innovation-year-2019-panel-global-audiences-and-experts-competition-trade` |
| B053 | `vote-twice-cargox-nominated-two-strong-heroes-pandemic-awards-transport-logistics-middle-east-among-ibm-accenture-tradelens-infosys-amazon-and-other-leading` |

Other hub titles seen only as "Previous/Next/Related" links on hub-B live pages (not in hub-B; many are in hub-A). Examples: "CargoX goes live with UAE's MPCI Program"; "United Arab Emirates implementing the next stage of the ACI system based on the CargoX Platform"; "CargoX blockchain technology takes flight in Egypt with ACI Air"; "Blockchain blockbuster – Egyptian government extends ground-breaking customs project with CargoX"; "CargoX joins International Chamber of Commerce"; "EBRD and QNB ALAHLI accelerate trade finance digitalisation with a trial of Contour ... with integrated CargoX Platform"; "Contour partners with CargoX to transform bills of lading"; "Arab Bank and FIATA, CargoX, eDoxOnline testing transfer of electronic FIATA BL #eFBL"; "CargoX enables breakthrough FIATA multimodal eFBL pilot under draft UN convention on negotiable cargo documents"; "CargoX and TradeSun drive secure trade efficiency with launch of automated Document Validation prior filing" (24 Mar 2026); "CargoX platform adopts new DCSA standard recently approved by IG P&I ..." (4 Jun 2026); "Facilitating truly global digital trade corridors" (4 Feb 2026); "Timber Exchange partners with CargoX to facilitate ACI filing"; "How delegating makes filing Egypt ACI easier for principals through representative companies"; "MakerDAO and CargoX partner ..."; "CargoX joins BIMCO"; "CargoX joins ITFA"; "CargoX and Fracht AG partner ..."; "CargoX and DBA Group partner ..."; "CDM Software Solution ... alliance with CargoX"; "CargoX partners with RoadLaunch"; "Usyncro and CargoX"; "Environmental impact of digitalisation in shipping documentation ...".

---

## Open questions / gaps

**History and corporate**
1. The true founding/incorporation date (2017 vs Jan 2018 vs Mar 2018) and the ICO specifics: token name, supply, price, date, jurisdiction, the token's post-ICO role (e.g. whether platform "credits" relate to the token), and whether the token was ever used for fees. Hub-B only states "US$7 million through a public initial coin offering".
2. Funding after 2018 (VC rounds, revenue, profitability, headcount). Nothing in hub-B beyond the IRU USD 100k prize share.
3. Who is CEO in 2026? Čekrlić became CEO on 12 Jan 2024 but is bylined "Vice President (Technology)" on 4 Mar 2026, and the company page lists Kukman as CEO. No hub-B article announces a change back.
4. The ownership structure and whether any government or MTS holds equity or revenue-share in the gateway arrangement.

**Government programmes**
5. The commercial terms of the Egypt gateway. Who pays CargoX: the exporter per ACI envelope, MTS, or both? What is the fee per filing, and is any revenue shared with MTS or the Egyptian treasury? Hub-B gives only the USD 15 validation fee and "fixed" transfer fees.
6. The Egypt contract term, SLA, data residency (where are NAFEZA-bound documents stored?), and whether CargoX runs a dedicated node/instance for Egypt.
7. Uganda TradeXchange: status after the Aug 2023 MoU (contract, go-live, scope). Not in hub-B.
8. Abu Dhabi Customs "TradeChain": when CargoX was integrated and what documents flow through it. UAE "next stage of the ACI system" and "MPCI go-live": details are only in other groups.
9. The China–UAE corridor: data scope, legal basis, which documents cross and whether it is live. It is an MoU only.
10. India PCS integration: the actual usage and whether it is still active (only 2020–2022 mentions).

**Technology**
11. The current chain(s) in production: Polygon PoS vs Ethereum mainnet vs other. Whether the promised "replay on Ethereum" ever happened. Smart-contract addresses. Audit reports. Upgradeability. Key custody model (do most users hold their own keys, or does CargoX custody them in HSMs?). Hub-B mentions private keys and hardware wallets but not recovery or custody.
12. Encryption algorithms, key exchange for envelope recipients, and how IPFS pinning and retention are guaranteed (who pins, and what happens after 10 years).
13. The gas-abstraction technique Kranjc described (meta-transactions? a relayer?). The article does not detail it.
14. The DCSA eBL 3.x / PINT / CTR implementation details beyond the press level: the CTR operator, and the legal agreement's name and signatories.
15. The structured-data formats actually supported for ACI and eBL (DCSA JSON, UN/CEFACT XML, WCO Data Model mapping), and when the "structured data eBL" for HMM went live.

**Product and commercial**
16. Complete pricing (per document type, per hop, credits-to-currency rate, volume discounts, enterprise/API pricing). Hub-B only gives fragments; see the price-list notes.
17. The "ACEM" acronym in the HMM release boilerplate ("customs document processing (ACI, ACEM, …)"). It is not defined anywhere in hub-B.
18. Results of the STANDAGE DvP prototype (planned 2023/2024), the SWIFT PoCs and the Finastra integration: no follow-up articles in hub-B.
19. Actual transaction volumes by corridor or country, active (not just registered) users, and the share of eBL vs ACI documents in the "14M+ documents".
20. Outcomes of the TLME 2021 and 2022 nominations (shortlist only in hub-B).
21. Identity of the "highly reputable company that provides commercial data" used for the second KYC step (and whether the "75,000 companies" figure is a typo).
