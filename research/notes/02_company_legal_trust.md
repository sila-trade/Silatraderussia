# 02 — CargoX: company, legal framework, terms, privacy, security and trust

Research date: 2026-09-30. Scope: every file in `groups/site_3_company_legal.txt`, all 14 read in full: company, legal-compliance-and-standards, terms-and-conditions, privacy-policy, standard-contractual-clauses, general-security-policy, list-of-subprocessors, bug-bounty, press-kit, cargox-in-the-media, news, contact-us, contact-sales and page-not-found.

The group pages were not enough on their own, so I also read:
- the platform's **Special Terms & Conditions 2.0** for eBLs, which govern the document of title and are not published on cargox.io;
- the PDFs and certificates linked from `/documents-and-certificates`;
- the IG P&I list of approved systems;
- public Slovenian registry extracts and the **audited annual reports** for FY2022, FY2023 and FY2024, as filed with AJPES;
- a few directly relevant content-hub and help articles.

Every non-obvious claim carries a source tag. **(inferred)** marks my own inference.

Why this file exists: we are building a comparable platform for Kuwait. It records how CargoX is set up as a company, how it argues that its eBLs are legally valid, and what its contracts, privacy and security set-up look like, so that we can copy, improve or avoid each part.

---

## 0. Source key

Paths are relative to `/home/user/CargoX/research/corpus/` unless they start with `scratch/`. `scratch/` = `/tmp/claude-0/-home-user-CargoX/a988bc70-5995-5730-88fe-3e0400997532/scratchpad/`, which holds downloaded public PDFs and HTML that are not in the corpus.

| Tag | Source |
|---|---|
| [company] | `site/cargox.io__company.md` (https://cargox.io/company) |
| [legal-std] | `site/cargox.io__legal-compliance-and-standards.md` |
| [gtc] | `site/cargox.io__terms-and-conditions.md`: General Terms & Conditions **4.0**, effective 6 July 2025, "© CargoX (May 2025)" |
| [stc] | `extra_legal/cargox_special_terms_2.0.txt`: Special T&C for eBL **2.0**, dated "May, 2025". Served by `GET https://cargox.digital/api/v3/terms-and-conditions/list/` (id `6e21da76-2651-4e88-97ec-24a43d00bab9`, created 2025-07-30T21:46:42Z) |
| [pp] | `site/cargox.io__privacy-policy.md`: Privacy Policy **2.0**, effective 19 Feb 2024 |
| [scc] | `site/cargox.io__standard-contractual-clauses.md` |
| [gsp] | `site/cargox.io__general-security-policy.md` |
| [subp] | `site/cargox.io__list-of-subprocessors.md` |
| [bb] | `site/cargox.io__bug-bounty.md` |
| [press] | `site/cargox.io__press-kit.md`, plus `extra_legal/style_guide_2024-01.txt` and `scratch/legal/logos.zip` |
| [media] | `site/cargox.io__cargox-in-the-media.md`, plus `scratch/nuxt_cargox-in-the-media.json` |
| [news] | `site/cargox.io__news.md`, plus `scratch/nuxt_news.json` |
| [contact] | `site/cargox.io__contact-us.md` and `site/cargox.io__contact-sales.md` (identical) |
| [docs-certs] | `site/cargox.io__documents-and-certificates.md` (belongs to another group; read here because it hosts the certificates) |
| [tech] | `site/cargox.io__technology.md` |
| [coc] | `extra_legal/code_of_conduct_v1.0.txt` (Code of Conduct V1.0, © 2025) |
| [sust] | `extra_legal/sustainability_policy_2025-04-09.txt` |
| [golix] | `extra_legal/security_assessment_certificate_2025_golix.txt` |
| [iso] | `extra_legal/iso27001_certificate_p1.png` and `iso27001_iqnet_p2.png` |
| [dgc] | `extra_legal/dgc_mletr_verification_statement_2025.png` |
| [ajpes] | `scratch/legal/1765198718-ajpes-eprs.txt`: AJPES ePRS basic record, printed 8 Dec 2025 |
| [srg] | `scratch/legal/1766063407-srg-...txt`: Slovenian Business Register regular extract, 16 Dec 2025. **It contains private home addresses, which are deliberately not reproduced here.** |
| [vendor] | `scratch/legal/...cargox-vendor-master-1.txt`: vendor master record, 8 Dec 2025 |
| [co-details] | `scratch/legal/...cargox-company-details-2.txt`: company details PDF, 8 Dec 2025 |
| [india-pe] | `scratch/legal/1784875980-cargox-india-no-pe-declaration.txt`: 24 Jul 2026 |
| [ar22] / [ar23] / [ar24] | `scratch/ar_1888.txt` / `ar_1887.txt` / `ar_1886.txt`: audited annual reports ("Letno poročilo", in Slovenian) for FY2022, FY2023 and FY2024 |
| [cw] | `scratch/cw2.html`, `cw_osebe.html`, `cw_financni-podatki.html`: CompanyWall summary of AJPES data, including FY2025 |
| [bizi] | `scratch/b_maticno-podjetje.html`: Bizi.si / TSmedia record |
| [ig-list] | `scratch/ext/ig_list.html`: igpandi.org "IG approved electronic bill of lading systems" |
| [hub-ig2020] | `site/cargox.io__content-hub__cargox-becomes-first-public-blockchain-ethereum-bill-lading-provider-approved-international-group-pi-clubs.md` |
| [hub-dcsa2026] | `site/cargox.io__content-hub__cargox-platform-adopts-new-dcsa-standard-recently-approved-by-ig-pandi-in-major-l.md` |
| [hub-ceo2024] | `site/cargox.io__content-hub__cargox-names-bojan-cekrlic-as-new-ceo-stefan-kukman-to-remain-in-a-strategic-posi.md` |
| [hub-iso] | `site/cargox.io__content-hub__cargox-achieves-iso-iec-27001-2022-certification.md` |
| [hub-mletr-etda] | `site/cargox.io__content-hub__ensuring-compliance-with-mletr-and-etda.md` |
| [hub-jakomin] | `site/cargox.io__content-hub__igor-jakomin-phd-rejoins-cargox-deputy-ceo.md` |
| [hub-vlacic] | `site/cargox.io__content-hub__patrick-vlacic-legal-expert-joins-cargox.md` |
| [help-legal] | `help/cargox.help__en__articles__398377-is-the-ebl-legally-recognized.md` |
| [help-lostkey] | `help/cargox.help__en__articles__398489-creating-a-new-blockchain-key-to-replace-a-lost-one.md` |
| [help-timeout] | `help/cargox.help__en__articles__398317-idle-session-timeout.md` |
| [pricelist] | `pdf/CargoX-Price-List.txt` |
| [live-csp] | the Content-Security-Policy and runtime config embedded in `scratch/live_cargox-in-the-media.html` (the live cargox.io HTML) |

Email addresses on cargox.io are Cloudflare-obfuscated. I decoded them for this file: `support@cargox.io` (privacy policy contact, GT&C contact, help-centre key activation), `dpo@cargox.io` (Data Protection Officer), `pr@cargox.io` (media enquiries in [hub-dcsa2026]). `legal@cargox.io` and `security@cargox.io` appear in clear text in [stc]. `info@cargox.io` appears in [ajpes] and [co-details].

---

## 1. Company profile

### 1.1 Legal entity

| Field | Value | Source |
|---|---|---|
| Full legal name (SI) | CARGOX, poslovne rešitve in svetovanje d.o.o. | [company], [srg] |
| Short name | CARGOX d.o.o. (styled "CargoX d.o.o.") | [company], [srg] |
| English name | CargoX, blockchain solutions Ltd. / CargoX Ltd. | [company], [srg] |
| Legal form | Limited liability company (d.o.o.) | [company], [ajpes] |
| Registered office / HQ | Ameriška ulica 2, 1000 Ljubljana, Slovenia (EU). This is the BTC City tower, leased from March 2022. | [company], [ar22] |
| Registration no. (matična št.) | 8160309000 | [company], [srg] |
| VAT / tax no. | SI 32431503; VAT-registered since 03.09.2018 | [company], [cw] |
| D-U-N-S | 50-741-1951 | [company] |
| LEI | 984500AEE6IQ6C8D8B20 | [company] |
| Court registration date | 07.03.2018 (registering authority: Okrožno sodišče Ljubljana) | [srg], [bizi] |
| Share capital | EUR 7,500.00 | [srg], [ar24] |
| Origin of capital | Mixed. Countries of origin: Croatia, Slovenia, Switzerland, USA | [ajpes] |
| Institutional sector | S.11003, non-financial corporation **under foreign control** | [ajpes], [bizi] |
| Size class (Slovenian Companies Act) | "Large" (velika družba) from FY2023; "medium" in FY2022 | [ar23], [ar22], [bizi] |
| Main activity (SKD) | 62.200 Computer consultancy and facilities management (registry). The annual reports say "computer programming". | [ajpes], [ar24] |
| Other registered activities | 60.200, 60.390, 62.100, 62.900, 63.100 (hosting/data processing), 70.200 | [ajpes] |
| Phone | +386 1 82 82 006 | [company] |
| General e-mail | info@cargox.io | [ajpes], [co-details] |
| Bank accounts (published) | UniCredit Banka Slovenija d.d., IBAN SI56 2900 0005 4017 411, BIC BACXSI22. NLB d.d., IBAN SI56 0292 3026 6189 092, BIC LJBASI2X. | [company], [vendor] |
| Other accounts (registry) | LON d.d., Kranj (SI56 6000 0000 0988 307, opened 24.07.2020). Foreign account at Revolut Bank UAB, Lithuania. Earlier OTP and Intesa accounts are closed; the bank moved from OTP to NLB/UniCredit in 2024. | [ajpes], [bizi], [ar24] |
| Vendor terms | Currency EUR or USD; **payment terms 7 days** | [vendor] |
| Supervisory body type | Supervisory Board (nadzorni svet), in place from 02.04.2025 | [srg], [cw] |

**Subsidiaries and related parties.** All from [ar23] and [ar24]:

| Entity | Jurisdiction | Relationship | Facts |
|---|---|---|---|
| CargoX Holdings Company B.V. | Amsterdam, NL (Kabelweg 57) | 100% owned by CargoX d.o.o. | Registered 26 Apr 2022; share capital EUR 20,000; activity 70102 "Holdings (non-financial)"; director Štefan Kukman; **dormant** ("v mirovanju") in 2024. |
| CargoX Opco Ltd | Paphos, Cyprus (Ellados 12), HE 428816 | 100% owned by the B.V. | Registered 10 Dec 2021; 1,000 shares × EUR 1; stated purpose "Handling operations of CargoX group"; director Kukman; dormant. |
| SK Eight | Cyprus | 100% owned by founder Štefan Kukman | **Owns the "CargoX" trademark** and licenses it to CargoX d.o.o. for a monthly fee. In 2024 the AR's cost line "Stroški plačilnega prometa – Egipt + SK Eight" (payment-processing costs, Egypt + SK Eight) was EUR 58.18M. |
| Fracht AG | Switzerland | 100% owned by Rudolf Hans Peter Reisdorf, the 40% shareholder of CargoX | Reisdorf advises the director unpaid under a cooperation agreement. No balances with CargoX. Fracht AG is also listed as a media/outlet on [media]. |

(inferred) The NL/Cyprus holding and operating shells were set up in 2021–22, probably in preparation for international structuring or fundraising, but they were dormant at FY2024. The group's IP (the brand) sits outside the operating company, with the founder.

### 1.2 Ownership (public commercial register)

Fifteen natural-person shareholders. The founder is entered 06.03.2018; everyone else from 03.07.2019, except Ručigaj (02.09.2020). Source: [srg] and [cw]. Addresses are omitted.

| Shareholder | Stake | Known role |
|---|---|---|
| Rudolf Hans Peter Reisdorf (CH) | **40.00%** | Owner of Fracht AG; unpaid adviser to the director |
| Štefan Kukman | 17.20% | Founder; CEO 2018–2023; director again from 25.11.2025 |
| Janez Kranjc | 6.00% | Early CTO (2018–19); Supervisory Board chairman from 05.06.2025 |
| Primož Mavsar | 6.00% | Supervisory Board deputy chairman |
| Otmar Zorn | 5.00% | — |
| Jaka Mele | 3.60% | Chief Digital Officer (per blog quotes) |
| Bojan Čekrlić | 3.00% | CTO 2019–21, COO 2021–23, CEO/director 01.01.2024–30.11.2025 |
| Boštjan Lotrič | 3.00% | — |
| Igor Dragar | 3.00% | — |
| Patrick Vlačič | 3.00% | Legal adviser; former Slovenian Minister of Transport (2008–12); Supervisory Board 02.04.–24.11.2025 |
| Simon Ručigaj (US) | 3.00% | — |
| David Nikolić | 1.80% | — |
| Marko Filipović (HR) | 1.80% | — |
| Peter Kern (HR) | 1.80% | COO / VP Commercial / CCO / Chief Business Officer in various press items; Supervisory Board member |
| Vjeran Ortynski (HR) | 1.80% | Chief Business Development Officer; Supervisory Board member |

(inferred) The 2019 entry of 13 new shareholders at small EUR nominal stakes is a founder-team and angel cap-table restructuring after the 2018 start-up phase. [ar24] also mentions a short-term "loan from natural persons for CXO inventory". CXO is the company's legacy ERC-20 token from 2018 (inferred).

### 1.3 Leadership and people

**Statutory representatives and board** (registry history; source [cw] and [srg]):

| Person | Position | From | To |
|---|---|---|---|
| Štefan Kukman | Director (direktor) | 06.03.2018 | 31.12.2023 |
| Igor Jakomin | Procurator (prokurist); publicly "Deputy CEO" | 12.09.2023 | 31.03.2024 (salary Jan–Oct 2024 per [ar24]) |
| Bojan Čekrlić | Director (CEO) | 01.01.2024 | 30.11.2025 |
| Štefan Kukman | Procurator ("Strategic Partnership Director and Founder") | 01.01.2024 | 02.04.2025 |
| Štefan Kukman | Supervisory Board member | 02.04.2025 | 05.06.2025 |
| Štefan Kukman | **Director again**, sole ("separate") representation, no restrictions | **25.11.2025** | active |
| Janez Kranjc | Supervisory Board member → **Chairman** | 02.04.2025 / 05.06.2025 | active |
| Primož Mavsar | Supervisory Board **Deputy Chairman** | 02.04.2025 | active |
| Peter Kern | Supervisory Board member | 02.04.2025 | active |
| Vjeran Ortynski | Supervisory Board member | 02.04.2025 | active |
| Patrick Vlačič | Supervisory Board member | 02.04.2025 | 24.11.2025 |
| Katalin Kocsondi Petovar | Supervisory Board member (she is also the vendor/finance contact in [vendor]) | 22.01.2026 | active |
| Christoph Geymayer | Supervisory Board member | 22.01.2026 | active |

The memorandum of association was amended by a resolution of 02.10.2025, entered 12.11.2025 [srg].

**Executive titles seen in public materials.** Blog, press releases and AR:

| Person | Titles (chronological, as quoted) | Source |
|---|---|---|
| Štefan Kukman | "founder and CEO" (2018–2023); "Strategic Partnership Director and Founder" (2024); signs as "CEO" on documents dated 8.12.2025 and 24.7.2026 | [hub-ceo2024], [vendor], [co-details], [india-pe] |
| Bojan Čekrlić | CTO (2019–2021; led development roadmap; launched ISO 27001 effort), COO (2021/2023), CEO (Jan 2024–Nov 2025). Previously CTO of FirstBlood (blockchain gaming) and CTO at Parsek; graduate of the University of Ljubljana School of Economics and Business. | [hub-ceo2024], [hub-iso], [ar24] |
| Igor Jakomin, PhD | COO 2018–19 (helped set up the company); rejoined 24 May 2021 as Deputy CEO. Ex-UPS country/regional manager, Samer Group MD, Supervisory Board member of Port of Koper, ex-State Secretary at the Ministry of Transport. | [hub-jakomin] |
| Janez Kranjc, PhD | CTO and "chief software development architect" (2018–19 talks) | grep of content-hub quotes |
| Peter Kern | COO → VP Commercial → CCO → "Chief Business Officer" | content-hub quotes |
| Vjeran Ortynski | Chief Business Development Officer | content-hub quotes |
| Jaka Mele | Chief Digital Officer | content-hub quotes |
| Patrick Vlačič, PhD | Legal adviser (maritime, transport, insurance law); practising lawyer; associate professor at the University of Ljubljana; Minister of Transportation 2008–2012; ex-CEO of Aerodrom Portorož. Named in the Code of Conduct as the reporting contact for anti-corruption violations. Presented at the WCO Tech Conference (Rio, Nov 2024). | [hub-vlacic], [coc], [ar24] |
| Francisco Montenegro | Project Manager | content-hub quote |

**Workforce** [ar23], [ar24], [cw]:

| Metric | 2023 | 2024 | 2025 |
|---|---|---|---|
| Employees at 31 Dec | 51 (headline graphic says 37 "regular"; internal inconsistency) | 53 (36 M / 17 F; 68/32%) | — |
| Average employees | 45.78 | 51.06 | 51.66 |
| External / occasional collaborators | 13 | 14 | — |
| Students at year end | 7 | 11 (14 over the year; plus 4 scholarship holders) | — |
| Hires / turnover | 17 hires (13 new roles), 9% turnover | 4 hires, 4% turnover | — |
| Average age | — | 36.5 | — |
| Education mix (2024) | — | 36% CS/IT/EE/mechanical engineering; 21% logistics/economics/business; **8% law**; 2% PhD, 11% MSc | — |

Organisational notes from [ar24]:
- In 2024 Marketing, Sales and Business Development were merged into a single **Commercial department**.
- The project office and development teams were reorganised, and an ERP system was introduced.
- There is an internal "CargoX Academy" for training.
- Monthly all-hands meetings; hybrid and flexible work; open-plan office.

### 1.4 Offices and locations

- **Only one office is evidenced:** the Ljubljana HQ at Ameriška ulica 2 (BTC City tower, leased since March 2022) [company], [ar22]. No foreign offices, branches or representative offices are stated on any group page. A targeted search of `site/` found none either.
- Dormant legal entities exist in the Netherlands and Cyprus (§1.1).
- (inferred) Market presence in Egypt, the UAE (Abu Dhabi, Dubai), India and Uganda runs through partners and government integrators: MTS (Egypt/NAFEZA), Portall Infosystems (India PCS1x), the TA-CargoX consortium (Uganda), Abu Dhabi Customs, and NAIC (UAE MPCI). It does not run through local subsidiaries.
- [india-pe] (24 Jul 2026) formally certifies that CargoX has **no permanent establishment in India** and that its Indian income is "FEES FOR DIGITAL COURIER SERVICE" under the GT&C and ST&C. CargoX classifies its own service, for tax purposes, as a *digital courier service*.

### 1.5 Founding and history milestones

| Date | Milestone | Source |
|---|---|---|
| 2017 | Štefan Kukman founds CargoX (pre-incorporation) | [hub-ceo2024] ("founded CargoX in 2017") |
| 06–07 Mar 2018 | Company registered in Ljubljana (founder entered 06.03, court entry 07.03.2018) | [srg], [cw] |
| Apr 2018 | First live demo of a **Smart B/L™** on the public Ethereum blockchain, on stage at the International Logistics Congress, Portorož | [company] |
| Jul 2018 | First commercial Smart B/L issued and completed, Shanghai (PRC) → Koper (Slovenia); cargo released | [company] |
| 2018 | IRU World Congress Startup Competition winner (among 77); DataccioConnect Blockchain Innovation Award (Dubai); FT/RSG Intelligent Business Awards shortlist | [company] badges; content-hub filenames |
| 03 Jul 2019 | 13 new shareholders entered (cap-table restructuring) | [srg] |
| 2019 | SXSW Pitch finalist; FreightTech 100; TLME Excellence 2019 | [company] |
| 10 Feb 2020 | ST&C **version 1** dated (the version the IG approved) | [ig-list] |
| 20 Feb 2020 | **IG P&I approval.** Billed as "the first and only approved provider to use the neutral, public blockchain Ethereum". Approved alongside ESS (essDOCS), Bolero, e-title, GlobalShare and Wave. | [hub-ig2020], [company], [legal-std] |
| 2020 | FreightTech 100 again | [company] |
| (undated) | India Port Community System **PCS1x** integration via Portall Infosystems, under the Ministry of Shipping initiative | [company] |
| 2021 | Egypt: CargoX authorised as the blockchain document-transfer gateway for the **NAFEZA** single window (built by MTS for the Government of Egypt). Electronic ACI filing mandatory for sea-freight exports to Egypt from 1 Oct 2021. | [company]; help grep |
| 24 May 2021 | Igor Jakomin rejoins as Deputy CEO | [hub-jakomin] |
| 2021 | ISO 27001 programme launched under CTO Čekrlić | [hub-iso] |
| 10 Dec 2021 | CargoX Opco Ltd (Cyprus) registered | [ar24] |
| Feb 2022 | Letter-of-credit pilot on the Contour network with the EBRD and QNB ALAHLI (Egypt): three test transfers | [ar22] |
| Mar 2022 | **Contract with the Government of Egypt extended** (via MTS): official provider of blockchain document transfer for import/export customs and tax procedures. New office in the BTC City tower. ISO 27001:2013 process started. | [ar22] |
| 26 Apr 2022 | CargoX Holdings Company B.V. registered | [ar24] |
| May 2022 | Joined **ICC**; began issuing **FIATA eFBL** (among the first in the world) | [ar22], [legal-std] |
| Jul 2022 | Key partner in the first **DCSA** interoperability testing, with edoxOnline, essDOCS and WaveBL | [ar22], [legal-std] |
| Sep 2022 | FIATA eBL interoperability test for **Arab Bank**, CargoX → edoxOnline; full platform rebuild started | [ar22] |
| Oct 2022 | "Logistics Project of the Year 2021" award (Slovenian Logistics Association). First document exchanged in a CargoX↔edoxOnline cross-platform eBL interoperability test. | [ar22] |
| Feb 2023 | Partnership with **CEBS Worldwide** (former TradeLens integrator), which migrated TradeLens users to CargoX | [ar23] |
| Mar 2023 | 10,000 trees planted (Impact Hero / Grow My Tree) | [ar23] |
| Apr 2023 | ICC C4DTI Digital Trade Award, "Best Crossborder Trade Software System/Technology Solutions Provider of the Year", with Lloyds Bank and Enigio. ISO/IEC 27001:2022 process started. | [ar23] |
| May 2023 | TLME "Most Inspiring Solutions in Digitalization" (Dubai); "Family-friendly enterprise" basic certificate | [ar23] |
| Jun–Aug 2023 | Joined **ITFA**; rebuild of the eBL transfer tool started; new cargox.io website (Jul 2023); MoU with PACEID Uganda for TradeXchange (Aug 2023) | [ar23] |
| Sep 2023 | CargoX + Enigio + Lloyds Bank + ICC C4DTI prove cross-ledger switching of original electronic trade documents; SIBOS 2023 panel | [ar23] |
| Oct 2023 | WCO conference; **TA-CargoX consortium** for Uganda's TradeXchange; **STANDAGE (Japan)** DvP demo combining document-of-title transfer with stablecoin payment; DCSA workshop (interop spec); **agreement with Abu Dhabi Customs** for export e-filing | [ar23] |
| Nov 2023 | Surecomp partnership; member of the **ISO/TC 154** expert group | [ar23] |
| 12 Dec 2023 | **ELA Award 2023, Project of the Year** (with MTS, for the NAFEZA integration) | [hub-ceo2024], [ar23] |
| 22–29 Dec 2023 | ISO/IEC 27001:2022 certification audit passed (22 Dec); certificate issued 29 Dec | [ar23], [iso] |
| 1/12 Jan 2024 | Čekrlić becomes CEO; Kukman becomes Strategic Partnership Director | [hub-ceo2024], [cw] |
| Apr 2024 | UAE MPCI system announced on the CargoX platform; ICC C4DTI 2024 award, "best use of interoperable digital trade technology in banking" (with Enigio and Lloyds) | [ar24] |
| Jun–Jul 2024 | Joined **BIMCO**; integrated **HMM** eBL solution; HMM customers start issuing eBLs via CargoX (Jul) | [ar24] |
| Nov 2024 | Platinum sponsor, **WCO Technology Conference** (Rio de Janeiro); Čekrlić keynote | [ar24] |
| 11 Feb 2025 | **DGC / ICC DSI MLETR Verification Statement** DGC-VV-2025-03 | [dgc] |
| 2 Apr 2025 | Supervisory Board established | [srg], [cw] |
| May 2025 | ST&C **2.0**; CargoX part of the first live, standards-based interoperable eBL transaction on DCSA standards | [stc], [hub-dcsa2026] |
| 6 Jul 2025 | GT&C 4.0 effective | [gtc] |
| 11 Jul 2025 | GO-LIX penetration test completed; security assessment certificate issued | [golix] |
| 31 Jul 2025 | Goes live with the UAE MPCI programme | help article title (`422580-31-july-2025-cargox-goes-live-with-uae-s-mpci-program`) |
| 25 Nov 2025 | Kukman re-appointed director; Čekrlić's directorship ends 30.11.2025 | [srg], [cw] |
| Feb–Mar 2026 | Finastra partnership (Feb 24); TradeSun automated Document Validation (Mar 24) | related-content links in hub pages |
| May 2026 | APEC SOM2 Shanghai (digital trade corridors) | related-content links |
| 4 Jun 2026 | Adopts the **DCSA Standard Annex for eBL Platform Interoperability v.2** (IG-approved) | [hub-dcsa2026], [ig-list] |
| 1 Oct 2026 | UAE MPCI mandatory; CargoX MPCI free 1–14 Oct 2026; billing from 15 Oct 2026 | help grep (MPCI news articles) |

### 1.6 Mission, vision, values

- **Tagline:** "Building Digital Trust" (meta description on most pages). Company page hero: "Empowering the world by building digital trust" [company].
- **Mission** (AR, Slovenian): "Opolnomočenje sveta s krepitvijo digitalnega zaupanja" (Empowering the world by strengthening digital trust). "We are an independent provider of a public solution for exchanging electronic documents and data" [ar24].
- **Vision:** "Leading the way to a connected digital future built on trust" [company], [ar24].
- **Core values:** professionalism, efficiency, innovation, trust, team spirit [company], [ar23]. The Code of Conduct lists a different set: compliance with regulations, accountability, fairness, respecting others and otherness, integrity, reliability [coc].
- **Strategy:** B2B (the leading provider of BL transfer for shipping and logistics) plus B2G (a trusted partner for secure document transfer into a country). The FY2022 report puts **G2B first**: government institutions, then NVOCCs, carriers and forwarders. Strategic bets are **digital identity of companies and individuals**, and the claim of the **largest verified-company base among competitors** [ar22], [ar24].
- **Self-description:** "blockchain-based document and business data transfer solutions for logistics, trade, trade finance, manufacturing, energy, and service sectors… corporate entities, government bodies, and regulatory agencies" [company]. The platform is "the CargoX Platform for Blockchain Document Transfer (BDT)… an electronic trade document tokenization, blockchain transfer, and document possession validation platform" [company]. The press boilerplate expands BDT as **"Blockchain Data Transfer"** [hub-ceo2024], [hub-iso]. The naming is inconsistent.

### 1.7 Business model and financials

**How money is made** [ar22], [ar23], [ar24]:
- Two core products: (1) the **electronic bill of lading** and (2) **digitalised customs filing**, mainly **ACI (Advance Cargo Information)**. There are also smaller services.
- **Pay-as-you-go.** The platform sells **units** that customers spend on individual services. **1 unit = 1 USD** ([ar22]; [pricelist] "1 𝕌 = 1 USD").
- **Prepayment only** ("Družba posluje le na podlagi predplačil"), so credit risk is minimal [ar24].
- "The main source of revenue is the sale of units, which are mostly consumed for customs processing in international trade in the government sector" [ar23], [ar24]. In practice this is Egypt ACI (inferred; confirmed by the cost structure below).
- Under contract, CargoX **owes a commission to Egypt** (Ministry of Finance), triggered by "certain actions on the platform". It is the company's largest cost: "costs of collecting money for the ACI process for the Ministry of Finance of Egypt… the commission represents the largest share of costs" [ar24]. The cost line "Payment-transaction costs – Egypt + SK Eight" was **EUR 53.61M in 2023 and EUR 58.18M in 2024, about 81% of sales** [ar24]. In FY2022, "90% [of costs] represent the commission of the Ministry of Finance of Egypt" [ar22].
- Pricing: "sales prices of electronic bills of lading among competitors are almost identical and have been similar for several years". There are relatively few competitors [ar24].
- Market sizing used internally: about 50M B/Ls per year worldwide. Electronic share estimated at 0.5–5% (2022), ~3.8% (2023) and 5–6% (2024). A 2022 sanity model: 5% share × USD 10 average per BL ≈ USD 25M per year [ar22], [ar23], [ar24].
- Crypto inventory: the balance sheet carries inventory of **CXO, USDT and MATIC tokens**, EUR 549,864 at 31.12.2024. The P&L carries a cost of goods "CXO+USDT+MATIC" of EUR 1.87M (2024) and EUR 1.49M (2023) [ar24]. (inferred) These tokens pay for on-chain operations (MATIC gas on Polygon, relayer) and possibly legacy CXO-denominated obligations.
- Egypt ACI claims [ar22]: compliance cost per shipment fell from USD 600+ to USD 165 or less; cargo release time fell from 26 days to 9 (sometimes 3); duty collection rose 13% immediately after launch.

**Financial table** (EUR). Sources: [ar22]/[ar23]/[ar24] for net sales and profit; [cw] for totals and FY2025. AJPES annual-report data.

| FY | Net sales | Total revenues | Net profit | EBITDA | Equity | Assets | Avg staff |
|---|---|---|---|---|---|---|---|
| 2022 | 67,367,661 | — | — | — | — | — | — |
| 2023 | 65,688,631 | 69,675,455 | 3,197,066 | 4,499,426 | 4,807,718 | 34,933,848 | 45.78 |
| 2024 | 71,885,377 (domestic only 143,912) | 75,074,775 | 1,931,120 | 4,265,232 | 3,738,838 | 38,257,101 | 51.06 |
| 2025 | operating revenue 80,917,947 | 87,210,440 | 9,158,921 (pre-tax 11,447,259) | 8,608,527 | 9,902,453 | 44,313,936 | 51.66 |

More detail:
- 2024: operating cash flow +8.96M; CIT 22% (19% in 2023); audit fee EUR 10,800.
- The 2024 profit was retained "to open markets in 2025" [ar24].
- Auditor's opinion: unqualified ("mnenje brez pridržkov") for 2023, 2024 and 2025 [cw].
- CompanyWall credit rating for 2026: AA+ [cw].
- The AR also discloses management remuneration and dividends. It is deliberately not reproduced here; dividends were paid in 2024.

**Platform scale metrics.** Company-reported, often inconsistent:

| As of | Registered companies | Registered users | Documents | Countries | Source |
|---|---|---|---|---|---|
| 31.12.2022 | ~100,000 | — | ~3M transferred in 2022; "more than 50 document types" | — | [ar22] |
| 31.12.2023 | 117,958 | 154,953 | >2.5M in 2023 (headline) / "as many in 2023 as all previous years combined, about six million" (director letter) | 202 | [ar23] |
| Jan 2024 | "117 thousand businesses" | — | ">6 million documents" (cumulative) | — | [hub-ceo2024], [hub-iso] |
| mid-2024 | ">125,000 companies" | — | ">7 million" | — | [hub-mletr-etda] |
| 31.12.2024 | 139,490 | 188,922 | >3,000,000 in 2024 | 202 | [ar24] |
| Jun 2026 | ">160,000 companies" | — | "12 million trade documents since launch in 2018"; "65+ document types" | **190** | [hub-dcsa2026] |

Registered companies by country, 2024 [ar24]: China 32%, Türkiye 10%, Italy 8%, India 7%, UAE 6%, Germany 6%, **Egypt 5%**, USA 4%, UK 3%, Spain 3%, Hong Kong 2%, France 2%, South Korea 2%, Netherlands 2%, then 1% each for Taiwan, Saudi Arabia, Belgium, Poland, Switzerland, Greece and Japan. (inferred) The user base is dominated by **foreign exporters to Egypt** who are forced onto the platform by the ACI mandate. Registered companies are a government-mandate metric, not voluntary eBL adoption.

### 1.8 Awards

The company page shows these badges [company]:

| Award | Year | Notes / extra source |
|---|---|---|
| ELA Award, Project of the Year | 2023 (12 Dec 2023) | With MTS, for the NAFEZA integration [hub-ceo2024], [ar23] |
| ICC C4DTI Digital Trade Awards | 2024 | "Best use of interoperable digital trade technology in banking", with Lloyds Bank and Enigio [ar24] |
| ICC C4DTI Digital Trade Awards | 2023 | "Best Crossborder Trade Software System/Technology Solutions Provider of the Year", with Lloyds Bank and Enigio [ar23] |
| FreightTech 100 (FreightWaves) | 2022 | "Innovation and Disruption" |
| FreightTech 100 | 2020 and 2019 | — |
| TLME Awards | Excellence 2019 + Inspiration 2023 | 2023 = "Most Inspiring Solutions in Digitalization" [ar23] |
| Financial Times nominee | 2018 (FT/RSG Intelligent Business Awards shortlist) | content-hub filenames |
| IRU Startup Competition winner | 2018 | "among 77 competitors" (content-hub filename) |
| DataccioConnect Blockchain Innovation Award | 2018 | Dubai |
| SXSW Pitch finalist | 2019 | — |

Not badged on the company page: "Logistics Project of the Year 2021" from the Slovenian Logistics Association (Oct 2022) [ar22], and a "Cleantech 100" listing (content-hub filename `cargox-listed-cleantech-100-company`; year not verified).

### 1.9 Certifications, attestations and approvals

| Item | Issuer | Identifier / dates | Scope / claim | Source |
|---|---|---|---|---|
| **ISO/IEC 27001:2022** | SIQ Ljubljana (IQNet member; IAF MLA) | Cert. **I-153** (IQNet reg. **SI-I-153**); issued and first issued **2023-12-29**; **expires 2026-12-29**; issue 01 | "Design, development, maintenance of self-developed software and customer support" (SI: "Načrtovanje, razvoj in vzdrževanje lastne programske opreme in podpora uporabnikom") | [iso], [docs-certs], [hub-iso] |
| **Security Assessment Certificate** | GO-LIX d.o.o. (Šempeter pri Gorici, SI) | ref. **2025-25055-1.0**; pentest ended **11 Jul 2025** | Application "CARGOX DIGITAL". OWASP Top-10 web pentest, assessment of the hosting infrastructure, tested as guest and as registered user. Provided "on the request of the client". | [golix] |
| **MLETR Verification Statement** | Digital Governance Council (DGC, Ottawa) with ICC DSI | **DGC-VV-2025-03**, issued **2025-02-11**, signed by Keith Jansa (CEO, DGC) | See §2.3. Explicitly "does not constitute an endorsement"; an "interim acknowledgement only" until the DGC programme is accredited. | [dgc], [docs-certs] |
| **IG P&I approval** | International Group of P&I Clubs | Approved Feb 2020. The current approved-terms entry covers ST&C v1 (10 Feb 2020), ST&C v2 (May 2025) and the DCSA Standard Annex for eBL Platform Interoperability v.2. | P&I cover for eBLs issued on the system | [ig-list], [hub-ig2020] |
| Family-friendly enterprise (basic) | Ekvilib Institute | since May 2023 | HR/work-life policy | [ar23], [ar24], [sust] |
| UAE MPCI "first certified provider" | UAE NAIC | 2025 | Covered in note 01 | content-hub filename `cargox-first-certified-uae-mpci-provider` |
| Egypt NAFEZA authorised gateway | Government of Egypt / MTS | from 2021; contract extended Mar 2022 | Blockchain document-transfer gateway for the single window | [company], [ar22] |

**Not held or not claimed** (a search of the group pages and all of `site/` found nothing):
- **SOC 2**: only "reasonable endeavours… ISO 27001 or SOC 2" in [stc]. No SOC 2 report is published.
- **PCI-DSS**: the security policy says CargoX is "committed to following… standards (such as ISO/IEC 27001:2022, ESG, PCI-DSS and similar)" [gsp]. There is no certification; card data goes through Adyen and Stripe.
- **eIDAS**: no claim. The only mention is a blog noting the EU may extend eIDAS to trade documents. CargoX's "electronic signature" is its own blockchain-key digital signature, not an eIDAS QES.
- ISO 9001, ISO 22301 and CSA STAR: not mentioned.

**Company documents offered for procurement/KYC** at `/documents-and-certificates`, with filter tabs "Company details / Certificates / Banking / Trade / Country specific" [docs-certs]:
- AJPES company basic information
- Bank-details confirmations (NLB, UniCredit; dated 4-2-2026)
- SRG trade-licence extract
- VAT number confirmation (Ministry of Finance, 28-1-2026)
- Company details
- ISO/IEC 27001:2022 certificate
- Security assessment certificate 2025
- Vendor master
- Code of Conduct
- **W-8BEN-E** (US)
- **India Form 37BC**, **India Form No. 41**, **India No-PE certificate FY2026/27**, **India tax residency certificate** (16-1-2026)
- ICC DSI/DGC MLETR statement
- Sustainability policy

(inferred) India-specific tax paperwork suggests significant Indian-payer revenue, probably Indian exporters paying for Egypt ACI and UAE filings. That fits India's 7% share of registered companies.

### 1.10 Memberships and standards-body participation

- **ICC**: full member since May 2022 [ar22].
- **ITFA**: joined Jun/Aug 2023 [ar23]; participates in the Digital Negotiable Instruments (DNI) initiative [legal-std].
- **BIMCO**: member since Jun 2024 [ar24].
- **DCSA**: supports the eDocumentation standards, took part in the PoC with edoxOnline and in interop workshops, and adopted the Standard Annex v.2 [legal-std], [ar22], [hub-dcsa2026].
- **FIATA**: eFBL partner [legal-std].
- **DTLF** (EU Commission DG MOVE): observer [legal-std].
- **ISO/TC 154**: expert group member since Nov 2023 [ar23].
- **AmCham Slovenia** (2024; Young Professionals programme; Sustainability commission) [ar24].
- **WEF**: contributor to the "Redesigning Trust: Blockchain Deployment Toolkit" [legal-std].
- Also BiTA (Blockchain in Transport Alliance) and INATBA, per content-hub filenames `cargox-producer-smart-bl-joins-bita` and `cargox-joins-international-association-trusted-blockchain-applications`.
- The AR says CargoX is a member of **12 associations** [ar23], [ar24].
- It lists the FIT Alliance (BIMCO, DCSA, FIATA, ICC, SWIFT) as a reference framework and follows BIMCO's "25 by 25 Pledge" and FIT's "100% eBL by 2030" [ar24].
- Sponsorships include WCO Tech Conference 2024 (platinum), ITFA 2024 Cyprus, and BAFT MENA Bank-to-Bank Forum (gold) [ar24].

### 1.11 ESG, ethics and HR policies

- **Sustainability policy** (dated 2025-04-09, signed by "Bojan Čekrlić, CEO CargoX") [sust]:
  - Commitments: environmental (paperless, e-waste, local suppliers); governance ("As ISO/IEC 27001:2022 certificate holders…", Code of Conduct, **Whistleblower management and protection policy**); social (diversity, fair pay, family-friendly certificate, annual tree planting, donations); and sustainable innovation.
  - An **ESG team** meets at least quarterly and tracks OKRs and KPIs.
  - The policy is aligned with the UN SDGs.
- **Carbon.** In 2024 the company footprint was 128,354.5 kg CO₂e (Scope 1: 3%, Scope 2: 19%, Scope 3: 78%, mostly business travel and commuting). 20,000 trees were planted in 2023–24, estimated to absorb ≥240,000 kg CO₂e per year, so net negative. CargoX says an eBL on cargox.digital has a 95% lower footprint than paper. It uses Polygon, citing Polygon's 2022 "Green Manifesto" [ar24].
- **Code of Conduct V1.0** [coc], 15 sections:
  - Introduction, Core values, Ethical decision-making, Compliance, Sustainability, Human rights.
  - Employee rights (no child, slave or forced labour; no undeclared work).
  - Discrimination and harassment; Health, safety and environment.
  - **Corruption and money laundering** (zero tolerance; no facilitation payments; AML compliance).
  - Confidentiality, IT security and IP; Bookkeeping; Conflict of interest.
  - Privacy (GDPR).
  - Reporting (violations go to a superior or to the legal adviser).
- The 2024 AR reports no harassment complaints. It also records a small payment to the Slovenian disability fund (JŠRIPS) for missing the disability-employment quota [ar24].

---

## 2. Legal and compliance framework

### 2.1 Claims on the "Legal compliance and standards" page

The page's framing: "We are in the frontlines with leading global industry bodies… It is our goal for the CargoX Platform to be compliant with new and emerging industry standards, and fully interoperable with other electronic trade document platforms. We collaborate with, or closely follow the work of the following institutions" [legal-std].

| Body / instrument | Exact claim | Strength (my rating) | Evidence / cross-check |
|---|---|---|---|
| International Group of P&I Clubs | "received the prestigious approval from the IGP&I in 2020 to become the first approved provider of neutral, public blockchain eBLs" | **Hard**: third-party approval | [ig-list] confirms the listing, the ST&C v1/v2 and DCSA Annex v2 |
| World Customs Organization | "provides WCO with all its expertise… closely follows updates to the WCO SAFE framework" | Soft ("follows") | Participates in WCO conferences; published in WCO News [ar22] |
| DCSA | "actively supports the eDocumentation initiatives and standards for eBL… participated in proof-of-concept testing for interoperability with edoxOnline" | Medium | Adopted the DCSA Standard Annex v.2 (Jun 2026) [hub-dcsa2026]; interop tests from 2022 [ar22] |
| FIATA eFBL | "already offers the creation and transmission of standardised, paperless FIATA bills of lading. FIATA has drafted the eFBL standard in May 2022." | Medium: product exists | FIATA eFBL issuing from May 2022 [ar22] |
| BIMCO BL | "**finalizing the development** of the feature that will make it possible to create BIMCO-standardised eBLs" | Soft | **Possibly outdated.** A dedicated product page `/bimco-bill-of-lading` exists (note 01), and CargoX joined BIMCO in Jun 2024 |
| ICC | "adheres to the ICC & World Trade Organization Standards toolkit for Cross-border Paperless Trade, as well as the Uniform Rules for Digital Trade Transactions (URDTT)" | Self-declared | ICC member since 2022. The ST&C refers to the "ICC self-assessment questionnaire" |
| ITFA | "participating in the ITFA Digital Negotiable Instruments Initiative (DNI)" (bills of exchange, promissory notes) | Participation | Price list has EXC (bill of exchange) and PN (promissory note) types [pricelist] |
| DTLF | "status of observer" | Participation | — |
| World Economic Forum | "contributed to the Redesigning Trust: Blockchain Deployment Toolkit" | Participation | — |
| G7 | "guided by the G7 Trade Ministers' Principles for Digital Trade (22 Oct 2021)" | Self-declared | — |
| UNCITRAL | "guided by the provisions of the Model Law on Electronic Transferable Records (MLETR)" | Medium: DGC-verified self-assessment | [dgc] |
| UN/CEFACT | "guided by the multimodal transport reference data model UN/CEFACT" | Self-declared | The AR notes that DCSA, BIMCO and FIATA are aligned to the UN/CEFACT MMT RDM [ar24] |

More claims found elsewhere:
- **UK Electronic Trade Documents Act 2023 (ETDA)**: "CargoX exercises reasonable endeavors to meet the reliability criteria set out in [MLETR] and the [ETDA] 2023" [stc]. "The CargoX Platform fully aligns with both MLETR and ETDA" [hub-mletr-etda].
- **English law** governs the ST&C, described as "the default rule book for issuing, exclusive control, possession, and transfer of electronic records, including documents of title" [hub-mletr-etda].
- The help centre adds the **UNCITRAL Model Law on Electronic Commerce** and the **Rotterdam Rules** as supporting instruments: "the eBL is legally recognized by the International Group of P&I Clubs (IGP&I), and CargoX is one of the few eBL providers to receive their approval" [help-legal]. The Rotterdam Rules are not in force, so this is a weak citation (my note).
- **GDPR** and **Slovenian law**: the data-protection basis in [gtc] §14, [pp] and [gsp].
- **ISO/IEC 27001:2022**: certified [iso].
- **EU sanctions law**: [gtc] §3.5–3.7.
- **EU consumer law**: 14-day withdrawal right, waived for digital services [gtc] §2.5.
- **DSM Copyright Directive 2019/790**: CargoX says it is **not** an "online content-sharing service provider" [gtc] §6.9.
- **EU Payment/VAT**: VIES validation (subprocessor list).
- MLETR adopters named in [hub-mletr-etda] (mid-2024): Bahrain, Belize, Kiribati, Papua New Guinea, Paraguay, Singapore, UAE, UK, and France (5 Jun 2024).

### 2.2 How CargoX justifies the legal validity of its eBLs

CargoX runs **four layers at once**: a contractual rulebook, statutory functional equivalence, technical controls and third-party attestation. It **always keeps a switch-to-paper fallback**. Below is the full mechanism reconstructed from [stc], [tech], [dgc], [ig-list], [hub-ig2020] and [hub-mletr-etda].

**A. Contractual "closed-system" rulebook (the main pillar, and what IG P&I approves)**
1. **Multi-party contract.** Every Originating User and every Subsequent User must "check the box accepting these ST&C's". The ST&C then "constitute an agreement between Users, and between each User and CargoX acting on its own behalf and on behalf of all other Users" [stc, Agreement].
2. **Attornment by agency.** "The carrier… irrevocably appoints CargoX as his/her agent for the purpose of acknowledging that the carrier holds the goods to the order of the shipper or of any transferee of the eBL" [stc, Right to Create…]. Transfer of the eBL is the carrier's acknowledgment that it now holds the goods to the transferee's order, which transfers **constructive possession of the goods**.
3. **Novation by agency.** Each User "irrevocably appoints CargoX as its agent for the sole and limited purpose of effecting the novations". Each Subsequent User, on accepting the ST&C and becoming transferee, "becomes a party to the eBL by novation" to the contract of carriage [stc, Novation].
   - If a transferee **refuses** novation, the carrier stops holding the goods to its order, and constructive possession stays with the preceding transferee or the shipper.
   - A **bank pledgee** does not become a party by novation "unless such Subsequent User takes steps to make a claim under the eBL".
4. **Equivalence by agreement (estoppel).**
   - Users agree that "the Electronic signature on the eBL shall have precisely the same force and affect as a manuscript or printed signature". They agree the eBL "shall have precisely the same status and attributes as a paper bill of lading… transfer of title and… rights and liabilities operate in precisely the same manner". "All Users undertake not to deny these effects."
   - Users "may sue and/or be sued in precisely the same manner as if the eBL were a paper bill of lading".
   - Third parties "transacting on the basis of the eBL" are "deemed to accept the ST&C's", but get **no third-party rights** (the Contracts (Rights of Third Parties) Act 1999 is excluded).
5. **Extinction of rights on transfer.** A User's rights are extinguished once it transfers the eBL. The shipper may remain liable; the liability of other Users ends on transfer. If the shipper is also the charterer, the charterparty (not the eBL) evidences the contract of carriage until a third party takes possession.
6. **Governing law: English law**, even if the BL chooses another law [stc].

**B. Statutory functional equivalence (MLETR / ETDA)**
- Definitions follow MLETR. "Electronic record" includes "electronic transferable records where the requirements of article 10 of [MLETR] are met" (Art. 10 = singularity/integrity/control). "Exclusive control" and "Possession" are defined as the ability to use, transfer or dispose of, "as the equivalent of possession of a paper bill of lading" [stc, Definitions].
- **Singularity:** "Only one User may have Possession/Exclusive control of eBL or any other Electronic Record… at any one time" (stated twice). "The eBL once created/uploaded exists in **one original only**", with no sets of three originals. "No contemporaneous paper bill of lading will be issued" [stc].
- **Reliable method** (MLETR Art. 11–12): "CargoX exercises reasonable endeavors that a reliable method is used to (a) establish Exclusive control… and (b) to identify the person as the person in control" [stc].
- **Endorsement:** "where, under the applicable law… it is possible to transfer… by virtue of endorsement, this shall be a reliable method of transfer" [stc].
- **Non-discrimination principle** (MLETR Art. 7): "An eBL or an Electronic Record shall not be denied legal effect, validity or enforceability on the sole ground it was issued or used electronically" [stc].
- **"Reliability and Compliance with Security Standards" clause** [stc]. This is in effect the Art. 12 reliability argument:
  - reasonable endeavours to meet MLETR and ETDA reliability criteria;
  - ISO 27001 or SOC 2;
  - "state-of-the-art encryption";
  - compliance with the "ICC self-assessment questionnaire";
  - regular reviews and ISO-control updates.
- The ETDA checklist CargoX claims to satisfy [hub-mletr-etda]:
  1. identify a specific document, distinguishable from copies;
  2. protect against unauthorised alteration;
  3. no more than one person able to exercise possession at a time;
  4. the possessor can demonstrate possession;
  5. a transfer deprives the previous possessor.

**C. Technical implementation of "exclusive control"** [tech]
- Each document is **tokenised as a non-fungible ERC-721 token** ("the non-fungible CargoX ERC721 token"). "The tokens are used to transfer possession and control". Signing, transfer and control use **private blockchain keys**.
- The smart-contract suite is deployed on **public Ethereum and Polygon**.
- Documents are **encrypted and stored on IPFS**. The hash of the content is compared with the storage address to verify authenticity: "Any change in the content of the document would result in its invalidation."
- **On-chain:** registration of the original and ownership tracking. **Off-chain:** KYC data, "pairing of customers and their public keys" in a proprietary database. "No identifiable business information is stored on the blockchain" (the GDPR argument).
- The audit trail runs on the public chain: "Recorded information is anonymized and can only be deciphered by the parties involved and through the CargoX Platform."
- Price-list taxonomy of document classes [pricelist]:
  - (i) "Documents with transfer of ownership on blockchain": EBL, FIATABL, EXC, PN, WR, GOO, HAWB/MAWB, CIM, CMR, SWB, with a **hop limit** (e.g., EBL 50 hops, HAWB 2).
  - (ii) "Documents with a record of authenticity": no ownership transfer.
  - (iii) "Documents without blockchain support".
  - Only class (i) carries document-of-title semantics.

**D. Third-party attestation**
- **IG P&I** (Feb 2020; terms re-approved for ST&C v2 and the DCSA Annex v2) [ig-list]. Commercially this is the key signal to carriers: P&I cover applies to eBLs issued on the system as if they were paper. Until 2010, club rules excluded all paperless systems [hub-ig2020].
- **DGC Verification Statement DGC-VV-2025-03** (11 Feb 2025) [dgc]. CargoX completed the **ICC DSI/DGC MLETR Self-Assessment Tool** (github.com/dgc-cgn/CAS-Digital-Trade-Documentation) for its "Electronic Transferable Records Management System". DGC confirms "sufficient evidence" that:
  1. the solution indicates conformity with MLETR **Arts. 1–7** (general provisions);
  2. it indicates **functional equivalence under Arts. 8–11**: writing, signature, transferable documents or instruments, control;
  3. it fulfils the **Art. 12 general reliability standard** for Arts. 9, 10, 11, 13, 16, 17, 18, and additionally Art. 15;
  4. it has (a) operational and security controls and (b) technical procedures for creating, maintaining and transferring records that comply with current standards.
  - **Caveat in the document:** "does not constitute an endorsement… shall be relied on as an interim acknowledgement only" until the DGC programme is accredited.

**E. Fallbacks and lifecycle rules that preserve document-of-title function** [stc]
- **Switch to Paper.** At any time before delivery, at the request of the then holder, the Originating User "commits… to accept the return of the eBL, destroy it and issue a paper bill of lading". The paper BL must:
  - replicate the wording and T&Cs exactly;
  - state the eBL issue date and the switch date;
  - attach a printout of the electronic record of Subsequent Users (except for bearer or blank-endorsed BLs);
  - carry a conversion statement that the old form ceases to have effect and all rights continue in the new form. This mirrors MLETR Art. 18 on change of medium.
  - CargoX takes no responsibility for the validity of the switch.
- **Jurisdictions that don't recognise eBLs:** the Originating User **may** switch to paper, and **must** do so at the request of any Subsequent User for any process relating to the contract of carriage.
- **Accomplishment.** On presentation against delivery, the Originating User (if carrier) or the carrier/nominee marks the eBL **"accomplished"**. No further transfer is then possible. The carrier may demand proof of identity (passport or other documents).
- **Remarks / claused BL.** A carrier-originator may clause the eBL (marks, number, quantity, weight, apparent order and condition) with the same effect as on paper. A carrier who is a Subsequent User may ask for remarks and, if refused, call for Switch to Paper.
- **Terms of the eBL:** the terms selected by the Originating User, plus terms incorporated by reference (e.g., a charterparty), plus compulsorily applicable conventions or national law (e.g., Hague-Visby), applying "as a matter of law or hereby as a matter of contract".
- **Licence revocation safety net:** if CargoX revokes a User's licence, affected eBLs "may still be processed through to Switch to Paper or to Accomplishment".

**F. What CargoX explicitly does *not* guarantee** [stc]
- It does not check the issuer's right to issue BLs where a jurisdiction requires permits.
- It has no responsibility for compliance with the law applicable to the eBL, "including any requirements for ensuring that the BL qualifies as a valid eBL". It "does not purport to give legal advice relating to English Law".
- It is not responsible for eBL content or meta-data ("CargoX cannot change a created/uploaded eBL… the only one to be held accountable for the content of eBL is the issuer").
- It does not verify the identity or standing of counterparties. Nonetheless, the platform offers company verification (bank transfer plus D&B), see §6.

### 2.3 Key custody: the stated rule and actual practice

- **ST&C rule:** "CargoX has no access nor means of access to any User's private key. The User is the sole custodian of the key… CargoX cannot recover or replace User's private key nor retrieve or transfer the eBL if User lose access to this key… CargoX is therefore not liable in any circumstances whatsoever for any loss or theft of the private key" [stc, Compliance].
- **GT&C rule:** "Any user ID, blockchain key, private key, password… is confidential" [gtc] §5.1.
- **Operational reality** [help-lostkey]:
  - A user who loses a key file or password **creates a new blockchain key**, and a **co-worker** with an active key and the right permissions **approves** it.
  - If the user is the only key-holder in the company, **CargoX support will activate the new key**. The user emails support@cargox.io from the registered email with the new public address (0x…), the company name and the CargoX ID.
  - The price list sells a "**CargoX Concierge account recovery service** (includes the double verification of requesting party)" for 50 𝕌 [pricelist].
- (inferred) Possession is therefore anchored to the **company identity** in CargoX's off-chain key registry, not strictly to one private key. CargoX acts as the **key-registry administrator** that can bind a new key to an account. That contradicts the absolute wording of the ST&C ("cannot… retrieve or transfer the eBL"). It is also a real trust assumption for MLETR "reliable method" analysis: CargoX, not the user alone, is the root of control.

### 2.4 Governing law and dispute forum (layered)

| Instrument | Governing law | Forum |
|---|---|---|
| GT&C 4.0 | **Republic of Slovenia**, excluding choice-of-law rules (§17.1) | **Arbitration**, Ljubljana Arbitration Centre at the Chamber of Commerce and Industry of Slovenia; **3 arbitrators**; seat Ljubljana; **English** language (§17.2). If arbitration cannot proceed, the Slovenian courts have exclusive jurisdiction (§17.3). |
| ST&C 2.0 (eBL) | **English law**, even if the BL provides otherwise | Disputes between User and CargoX: arbitration in Slovenia under the rules of the Chamber of Commerce of Slovenia; fallback Slovenian courts. The Contracts (Rights of Third Parties) Act 1999 is excluded. |
| The eBL itself (contract of carriage) | Whatever the Originating User's terms say, plus mandatory conventions | Not governed by CargoX |
| Privacy / data | GDPR plus Slovenian law; complaints to the Slovenian Information Commissioner | [gtc] §14, [bb] |

Precedence: the ST&C prevail over the GT&C [gtc] §1.3. CargoX's GT&C/ST&C prevail over the customer's own terms [gtc] §1.9. The SCCs prevail over related agreements [scc] Cl. 4.

---

## 3. General Terms & Conditions 4.0: clause-by-clause digest

Source [gtc]; effective 6 July 2025. The header reads "General terms and conditions 4.0"; the markdown shows "4.01." because the version number and the first heading "1." were concatenated.

| § | Area | Content |
|---|---|---|
| 1.1 | **Parties** | Services are offered by CargoX d.o.o. (CARGOX, poslovne rešitve in svetovanje d.o.o.) / CargoX Ltd., reg. no. 8160309000, Slovenia/EU. |
| 1.2–1.5 | Entire agreement | GT&C + legal notices/disclaimers in the Services + ST&C (where applicable) = the entire agreement. Using the Services means acceptance "as may be amended". Do not use if you disagree. |
| 1.3 | ST&C scope | The ST&C apply to eBLs and **mutatis mutandis to the transfer of any electronic records**. ST&C prevail on inconsistency. |
| 1.6 | **Definition of Services** | cargox.io, **cargox.digital**, **cargox.info**, the developer portal developer.cargox.digital, the help pages cargox.help, **the smart contract(s)**, **sandbox/testing/demo environments**, **subscriptions**. |
| 1.7 | Capacity | No minors (under 18) and no one lacking contractual capacity. |
| 1.8–1.9 | Precedence | Supersedes prior agreements. **CargoX's GT&C/ST&C prevail over the user's own T&Cs.** |
| 2 | **Subscription Agreement** | Applies only if the Subscription Service is chosen. The signer warrants authority to bind the entity. |
| 2.2 | Defined UI terms | **Administrator** (full rights: plans, billing, roles); **Buy Subscription page**; **My paid features** (section of Plan overview); **Plan overview page** (plan type, user count, billing); **Plan downgrade / upgrade**; **Prorated amount**; **Renewal date**; **Subscription fee**; **Subscription licence** (per individual user); **Subscription period**; **Subscription plan** (uniform for all users in a company); **Subscription Service**. |
| 2.3–2.4 | Term/renewal | **Auto-renews** for the same duration. Upgrade or downgrade any time from Plan overview. The period can be changed (per §§2.15–2.20). |
| 2.5 | Consumer withdrawal | EU consumers have a 14-day withdrawal right, **waived** by requesting immediate start of a digital service. B2B has no withdrawal right. |
| 2.6–2.8 | Licences | Only **Administrators** can change the plan. All licences share one plan. **1 licence = 1 user.** Users cannot exceed licences. Removing a user does **not** free the licence until the period ends; the leftover licence can be reused. |
| 2.9 | Adding users | Billed instantly at the prorated amount. On payment failure, monthly plans roll the charge into the next bill; yearly plans must pay within **15 days**. |
| 2.10 | Deactivate vs delete | **Deactivate** suspends access but keeps the licence and data. **Delete** permanently ends the licence and data; the licence becomes "unused" and reusable in the same period, otherwise it lapses and the next period bills only active users. |
| 2.11–2.12 | **Company Network** (HQ/child) | All companies in the network have the **same package**. The **HQ pays for all subsidiary users**. A joining child keeps its own plan until its period ends, then inherits HQ's plan. HQ admins may add, modify, deactivate or remove child users. CargoX is not responsible for intra-network actions or disputes. The child is bound by the HQ's Subscription Agreement with no direct contract. HQ is responsible for data-protection compliance when accessing child data. |
| 2.13–2.14 | Notifications | Notices of plan changes, renewals and failed payments "via usual communication methods". Plans may change, with notice before effect. |
| 2.15–2.16 | Up/downgrade mechanics | **Upgrade is instant and starts a new period.** **Downgrade takes effect at period end** and must be scheduled **≥1 day before the Renewal date**. Higher-tier features are then disabled. |
| 2.17–2.18 | Suspension / discontinuation | Immediate suspension or termination per "Article 14". **Cross-reference error:** suspension is §15; §14 is personal data. CargoX may stop the Subscription Service on **15 days' notice**, affecting renewal only. |
| 2.19 | Customer termination | Any time; at period end the company **drops to the FREE plan**. |
| 2.20 | Feature changes | CargoX may modify features, with advance notice of material deprecation, and "will not materially decrease the overall functionality" during the period. |
| 2.21–2.24 | Payment | Fees as shown on Plan overview. Invoice to the billing email. Auto-charge of the stored payment method. On decline, notice, then **restriction to the free plan**. "CargoX permission to try to settle the outstanding debt by any means necessary, e.g. by using another payment method". |
| 2.25–2.26 | Price changes / refunds | Fees may change for any valid reason on **30 days' written notice**. **Paid subscription fees are non-refundable.** |
| 3.1–3.2 | **Restrictions** | Prohibited: unlawful publishing or commercialisation of Services material; harmful use; **data mining, harvesting or extraction**; use in advertising; circumventing protections; cracking or brute force; **robots, spiders, scrapers** "not in line with these GT&C"; malware uploads. Permitted only with CargoX's written authorisation. |
| 3.3–3.4 | Restricted areas | Some areas are restricted. CargoX may restrict access at any time at its discretion. |
| 3.5–3.7 | **Sanctions** | No business with Sanctioned Countries: **Crimea/Sevastopol, Cuba, Donetsk, Iran, Kherson, Luhansk, North Korea, Syria, Zaporizhzhia**. Sanctioned Persons are defined broadly (domicile, beneficial owners, 50% ownership/control, government officials, designated lists of the UN, EU, US and others). The user gives six undertakings (a–f) and must notify CargoX of sanctions-relevant circumstances. CargoX may terminate or refuse. (Russia and Belarus are not listed as countries; they are covered only via designated persons. My note.) |
| 4 | **IP** | CargoX owns or has a legal basis for all IP in the Services. Users get a limited licence to **view**. (The brand is actually owned by SK Eight, Cyprus; see §1.1.) |
| 5 | **User credentials / identity** | Keys, passwords and IDs are confidential (5.1). **Identity verification of legal and natural persons, with periodic re-verification** (5.2). One account per natural person; no renting, selling or transferring credentials (5.3). No impersonation, false personas or multiple entities (5.4). |
| 6 | **Uploaded content** | Includes documents, pictures, audio and video (6.1). Shared per user-defined rules (6.2). **Belongs to the user**; CargoX may not rent, sell, modify or publicly display it without agreement (6.3). The user warrants the legal right to upload personal data (6.4). No CargoX warranty on content legality or validity (6.5). **No filtering except basic automated security checks (virus scanning, syntax and validity checking)** (6.6). **Licence to CargoX:** non-exclusive, royalty-free, transferable, **sub-licensable**, worldwide; to collect, store, transfer, translate and display; ends on deletion; data may move to "appropriate servers, jurisdictions" (6.7). **Automated processing incl. indexers, data mining, statistical analysis, ML and AI**, to offer and improve services (search, **auto-apply document types**) (6.8). Not an OCSSP under Directive 2019/790 (6.9). |
| 7 | **Usage data** | Anonymised or pseudonymised usage data carries an internal licence (7.1–7.2). **Secure usage data** carries an internal licence and may be shared with third parties for analysis, "when contractually obligated", and with law enforcement (7.3). **Aggregated data** (e.g., transaction counts, document types, top countries) (7.4). A very broad licence to **"use, distribute, share, rent, barter, trade, sell, loan, lease…"** aggregated data **and anonymised meta-data about uploaded content** (7.5). |
| 8 | **Warranties / liability** | No representations or warranties (8.1). The user is ultimately responsible for their security (8.2). **"As is"**; exclusion of **all** direct, indirect, incidental, special, punitive and consequential damages "to the fullest extent permitted under applicable contract law" (8.3). If unenforceable, the maximum permitted limitation applies (8.4). The ST&C force majeure clause applies mutatis mutandis (8.5). **The GT&C set no monetary cap**; the only cap is in the ST&C (see §4). |
| 9 | **Third-party services** | Document verification, compliance checks and identity validation (9.1). Where CargoX selects the provider, it owes only **culpa in eligendo** (care in selection), not liability for performance (9.2). Services activated by users carry no CargoX responsibility; the user must review "findings or decisions" (9.3). Where CargoX is **legally or factually obligated** to use a provider (e.g., a government system such as Nafeza), there is no liability (9.4). (inferred) Clause 9 was added for AI classification (Gemma), TradeSun validation and government validation services. |
| 10 | Indemnity | The user fully indemnifies CargoX for breach or misuse. |
| 11 | Severability | Void provisions are struck out. |
| 12 | Assignment | CargoX may assign or subcontract **without notification**; the user may not. |
| 13 | **Payment services / units** | Fees come from the price list shown after registration, in **fiat or units** (13.1). Units can be bought in several fiat currencies, at CargoX's discretion (13.2). **Unit-priced services are prepaid**; any shortfall must be paid immediately (13.3). **Units are non-refundable and non-transferable**; no volume obligation (13.4). Invoices and pro-formas by email and in the web UI (13.5). **Promotional units** at CargoX's discretion (13.6). Units are usable only for specified services and time frames (13.7). Payment options use sub-processors, who may charge fees shown before confirmation (13.8). **Exchange fee** for non-price-list currencies (13.9). **Units expire after 3 years of account inactivity**, without obligatory notice; CargoX may also "revoke the verification" (13.10). |
| 14 | **Personal data** | GDPR plus Slovenian law (14.1). **Non-EEA business customer: customer = controller, CargoX = processor**, under SCC 2021/914 **Module 4 (processor → controller)** (14.2). **EEA business customer: customer = controller, CargoX = processor**, under the Art. 28(7) SCCs, Decision 2021/915 (14.3). **CargoX = controller** for login and account data (14.4). Subprocessors per the list (14.5). The newest Commission SCC version always applies (14.6). The Privacy Policy applies (14.7). |
| 15 | **Suspension / termination** | CargoX may limit, suspend or terminate access **and/or the agreement** to: prevent material errors or harm, or limit CargoX's liability; stop unauthorised access, including attempts to access other users' data, IP infringement or illegal use; stop use contrary to the Services' purpose; or on any GT&C breach (15.1). The sanction is at CargoX's sole discretion (15.2). No notice period or cure right is stated. |
| 16 | **Amendments** | May change at any time. Amended GT&C/ST&C take effect **30 days after publication** unless otherwise specified. |
| 17 | **Law / disputes** | See §2.4: Slovenian law; LAC arbitration (3 arbitrators, Ljubljana, English); fallback Slovenian courts. |
| 18 | Disclaimers | No legal advice or attorney-client relationship. Third-party links are not endorsed. No liability for unavailability "beyond CargoX's reasonable control". **No SLA or uptime commitment anywhere in the GT&C.** |
| — | Contact | support@cargox.io ("If you need to contact us concerning these GT&C"). |

**Blockchain-specific items in the GT&C:** the smart contracts are part of the "Services" (1.6); a "blockchain key, private key" is a confidential credential (5.1); and units may expire, after which CargoX may "revoke the verification or execute any other actions needed to ensure the reliability and consistency of data" (13.10). There is no language on gas fees, forks, chain outages or smart-contract bugs. Those are covered only indirectly by the ST&C force majeure clause, which lists "technological errors or glitches in the technology employed" and "network failures".

---

## 4. Special Terms & Conditions 2.0 (eBL): digest

Source [stc]. The text refers to clause numbers (7, 7.2, 8, 9, 14.2, 15), but the published text is **unnumbered**, so the cross-references cannot be resolved exactly. Section headings in order:

| Section | Key content |
|---|---|
| **Definitions** | **CargoX**: provides services "to create, possess/exclusively control, and transfer Electronic records, including… documents of title, as well as track the originals… using decentralized technologies… for a Fee". **eBL**: created/uploaded by the Originating User with its chosen T&Cs; "issued, signed and existing in electronic form only… unless and until it is switched to paper". Electronic transmission = "**taking possession**". Any screen or printed representation "is merely a copy". **Exclusive control**, **Endorsement**, **Electronic record** (MLETR Art. 10), **Electronic signature** ("the digital signature on the eBL at the time of creation/uploading using the CargoX Services"), **Fee(s)**, **Originating User** (shipper or carrier who ticked the box and created the eBL), **Possession**, **Services**, **ST&C**, **Subsequent User** (shipper, holder, endorsee, pledgee and/or consignee, or the carrier, who accepted the ST&C), **Third Party Sources**, **User Supplied Data** (meta-data the originator may attach, visible to Subsequent Users), **User(s)**. |
| **Agreement** | GT&C + ST&C apply to the exclusion of any other terms. Box-ticking by every user; multi-party agreement with CargoX as agent. CargoX takes no responsibility for obligations between Users. |
| **The CargoX Licence** | Limited, non-exclusive, **revocable at any time without reason**. Affected eBLs can still proceed to Switch to Paper or Accomplishment. |
| **Limitations on Use** | No use contrary to purpose. **No decompiling, reverse engineering, renting, sublicensing or derivative works.** |
| **Registration** | Registration is required. Users must give accurate data; **CargoX is not obliged to verify it**. "The eBL may only be transferred between **connected and registered companies**." Users must verify counterparties themselves. |
| **Fees** | In consideration of the agreed fees, the Originating User may create/upload and Subsequent Users may receive, hold, **pledge** and transfer. |
| **Right to Create BL & Transfer of Possession** | CargoX does not check issuer licensing. No responsibility for validity under the applicable law. **No contemporaneous paper BL.** No responsibility for content or meta-data. **Carrier appoints CargoX as agent to attorn.** Constructive possession passes by transfer. Rules on refusal of novation. **One holder at a time.** Reasonable endeavours on a reliable method of control and identification. |
| **Novation of the Contract of Carriage** | CargoX is agent for novation. The eBL gets the same force as paper and the same signature effect. Users undertake not to deny. Third parties are likewise bound. **Pledgee banks are not novated unless they claim.** |
| **eBL content, rights and liabilities, signature and status** | Same status as paper. Users can sue and be sued. Switch to paper where a jurisdiction doesn't recognise eBLs (mandatory on request). Rights are extinguished on transfer (the shipper may remain liable). Charterparty rule. **"CargoX cannot change a created/uploaded eBL"**; the issuer alone is accountable for content. Electronic signature accepted as valid. |
| **Switch to Paper** | See §2.2E. |
| **Creation of eBL** | One original only (no set of three). |
| **Terms of the eBL** | The Originating User's terms + incorporated terms + mandatory law. Clausing and remarks rules. |
| **Accomplishment** | Marked "accomplished" on delivery; no further transfer; the carrier may require ID. |
| **Reliability and Compliance with Security Standards** | MLETR + **ETDA 2023** reliability criteria; ISO 27001 **or SOC 2**; state-of-the-art encryption; ICC self-assessment questionnaire; regular reviews. |
| **Liability for Errors, Malfunction and Corrections** | No liability for causes beyond reasonable control. **No warranty** of error-free, virus-free or always-accessible service, or of accurate information. CargoX **accepts liability** for loss, damage or delay "directly caused by failure of the CargoX Services for a reason(s) **within** the reasonable control of CargoX", up to the cap. |
| **Limitation of liability** | **EUR 1,000,000 per User per year** and **EUR 5,000,000 overall per year**, including interest and costs. CargoX will insure this liability with insurers in the **EU, EEA, UK, UAE, Switzerland, USA or Canada**. (This cap and insurance commitment is typical of what the IG requires of approved providers; inferred.) |
| **Force Majeure** | Very broad list, including **pandemics, cyber attacks, government actions, regulatory changes, power outages, network failures, "technological errors or glitches in the technology employed"**. Reasonable notice and mitigation. **After 48 hours CargoX may suspend or terminate the affected services without liability or compensation.** Accrued payment obligations survive. The clause survives termination. |
| **Compliance** | "CargoX warrants that it holds any necessary licence(s)". It may investigate and report to law enforcement or regulators, disclosing profiles, emails, usage history, posted materials, IPs and traffic. **Centralised log storage** of system logs and user access and interaction, for fraud and unlawful-activity monitoring. **Private-key custody rule** (see §2.3). |
| **Governing Law and Jurisdiction** | English law; Slovenian arbitration (Chamber of Commerce of Slovenia rules); fallback Slovenian courts. Third parties are deemed to accept the ST&C but have no rights; the C(RoTP)A 1999 is excluded. |
| **Non-Discrimination Principle** | MLETR Art. 7 mirror. |
| **Changes to These ST&C's** | Revisions are posted on the websites. Amendments do **not** prejudice transactions commenced before notification, and govern transactions commenced afterwards. (The GT&C says ST&C amendments take effect 30 days after publication. The two provisions differ: "from the date and time of publication" versus a 30-day lag.) |
| **Severability; Entire agreement** | ST&C + GT&C + website disclaimers = the entire agreement. |
| **Unauthorized Use** | Report immediately to **security@cargox.io**. |
| **Questions** | **legal@cargox.io**. |

**Document-of-title rules at a glance:**

| Rule | Value |
|---|---|
| Originals | 1 |
| Holders at a time | 1 |
| Parallel paper | Prohibited |
| Transfer effect | Attornment plus novation, via CargoX as agent |
| Pledge | Supported; no novation unless the pledgee claims |
| Terminal states | "Switch to Paper" (destroy + reissue paper) and "Accomplished" (delivery) |
| Transfer restrictions | Only between connected, registered companies; price list caps EBL at **50 hops** |

---

## 5. Fees, units and payment terms (T&C view)

The detailed price list is analysed in note 01. The terms-relevant points:
- **Currency:** units (𝕌); **1 𝕌 = 1 USD** [pricelist], [ar22]. Units are bought in fiat, in a currency set at CargoX's discretion, with an exchange fee for other currencies [gtc] §13.2, §13.9.
- **Payment rails** (subprocessors): **Adyen, Stripe and PayCargo** [subp]. PayCargo is a logistics-industry payment platform in the US. Rail fees are shown before confirmation [gtc] §13.8.
- **Prepaid, non-refundable, non-transferable**; promotional units; expiry after 3 years of inactivity [gtc] §13. Subscription fees are also non-refundable [gtc] §2.26.
- **Examples** from [pricelist]:
  - EBL, first transfer: **15 𝕌**; consecutive transfers FREE; 50 hops; 10-year retention.
  - FIATA BL: 15 𝕌.
  - Bill of exchange (EXC) and guarantee of origin (GOO): 60 𝕌.
  - Air, rail and road waybills: 3 𝕌.
  - Record-of-authenticity documents: 3 𝕌.
  - Off-chain documents: free.
  - **Egypt ACI envelope: 160 𝕌** (promotional units not allowed); standard envelope free.
  - Professional services: 500 𝕌/h.
  - **Concierge account recovery: 50 𝕌.**
  - **Company verification via 3rd party: 15 𝕌.**
  - **Yearly re-verification: 10 𝕌.**
  - Manual document preparation: 100 𝕌/document.
  - Environmental fee for paper documents: 100 𝕌/document.
  - Consultation call: 250 𝕌/h.
  - **Reactivation of an account disabled for late payment: 500 𝕌.**
- Plans: a FREE plan plus paid per-user Subscription plans with monthly or yearly periods [gtc] §2. Plan names and prices are not in the group pages; they sit behind the Buy Subscription page after login.
- Vendor payment terms: 7 days; EUR or USD [vendor].
- Tax framing: "fees for digital courier service" [india-pe].

---

## 6. Privacy Policy 2.0 and SCCs

### 6.1 Privacy Policy 2.0 (effective 19 Feb 2024) [pp]

- **Scope and incorporation.** Covers all CargoX services "as defined in General Terms and Conditions". Terms are shared with the GT&C (cargox.io), the ST&C (cargox.digital) and the SCCs (cargox.digital, though actually published on cargox.io).
- **Definitions:**
  - anonymisation; controller; data management; processor/service providers; data subject/user; natural person; personal data; SCC;
  - **Usage data**: anonymised or pseudonymised; "cannot be linked back to any specific individual";
  - **Secure usage data**: security data that "may include personally identifiable information, such as email addresses used for login, IP number";
  - **GDPR** defined wrongly as "Directive 95/46/EC". The GDPR is Regulation (EU) 2016/679, which *repealed* 95/46/EC. This is a drafting error.
- **Roles (§2.1).** CargoX "may be a Data controller or a Data processor" depending on the service. The detailed split is in [gtc] §14: controller for login and account data; processor for customer content and data. Enquiries go to support@cargox.io.

**Data categories:**

| Category | Items | Purpose / notes |
|---|---|---|
| Personal data | (Business) email; first and last name; **title/position**; phone; cookies and usage data; IP address | Contact and identification. Supplied by the user or **by the company administrator**. |
| Notification use | Email | "notify you of system events, e.g. when receiving a document". |
| **Intra-company visibility** | Name, title, personal data | "Other users of the platform from the same company will have access to your personal data and this access **cannot be revoked**". Name and title shown to company users and in **document audit logs**. |
| Security | IP addresses, phone numbers | "to show the **log of logins** and send **confirmation codes**" (SMS via Twilio). |
| Uploaded content | Documents etc. | Governed by the GT&C (see §3 §6). |
| Usage data | Partial or hashed IP, browser type and version, pages, timestamps, time on page, **unique device identifiers**, diagnostics; from server logs | Service improvement. Opt out by refusing non-essential cookies. |
| Secure usage data | Login username, IP, timestamp, service used, **filenames** | Security and auditing. |

- **Purposes:** provide and maintain the service; notify of changes; interactive features; support; analytics and improvement; monitoring; technical issues; **marketing of similar goods** unless opted out (soft opt-in). "CargoX may not rent, barter, trade, sell, loan or lease your individual information" (contrast the broad aggregated-data licence in [gtc] §7.5).
- **Legal bases (EEA):** consent; contract; legal obligation or public interest; legitimate interests. The contact form uses **consent, Art. 6(1)(a)**, for direct marketing, stored until withdrawal [contact]. Bug bounty uses **contract, Art. 6(1)(b)** [bb].

**Retention (§4):**

| Data | Retention |
|---|---|
| Business-relationship personal data | **5 years** after the relationship ends, or until obligations are settled, whichever is later |
| As controller, after account closure or deletion request | Deleted within **30 days** |
| As processor, after controller instruction | Deleted within **30 days** |
| Backups | Up to **180 days** |
| Invoices, agreements, business documents | Up to **10 years** after closure (legal requirement) |
| Uploaded content (active account) | Guaranteed available for **10 years from creation** |
| Uploaded content after account closure | Deleted after **30 days**, unless legally required or **shared with another party that still has an account**. "The retention plan follows the lifecycle of the document and not the lifecycle of the uploader." |
| Business content for agreements and tax | 10 years; other business content 5 years |
| Usage data | 1 year |
| Secure usage data | 1 year. Audit logs (login, documents) may be kept longer and follow the lifecycle of the related entity. |
| Aggregated data | Indefinitely |
| Bug-bounty participant data | 5 years; tax data 10 years [bb] |
| Marketing contact-form data | Until consent is withdrawn [contact] |

- **Transfers (§5):** data is transferred to and processed in **EU countries**. For non-EU users the policy says "based on local regulations… your personal data might be stored in your country of residence". This is a hook for data localisation such as Egypt or the UAE (inferred). Consent to the policy is treated as agreement to transfer. Chapter V GDPR is referenced for service-provider transfers (§8).
- **Disclosure (§6):** M&A (with notice before the data becomes subject to a different policy); law enforcement; legal requirements (defend rights, prevent wrongdoing, protect safety, protect against liability).
- **Do Not Track:** **not supported** (§7).
- **Rights (§8):** access, update or delete (self-service in app settings, or via the company administrator, or via support); rectification; objection; restriction; portability; withdrawal of consent; complaint to a DPA. Identity verification may be requested.
- **Service providers (§9):** "defined in Standard Contractual Clauses, which are an integral part of this Privacy Policy". In practice they are listed on the separate subprocessors page.
- **Children:** no one under 18.
- **Changes:** at least **30 days' notice** before a new policy takes effect.
- **Contacts:** support@cargox.io; **DPO: dpo@cargox.io**. The policy calls this role the "Data Processing Officer".

### 6.2 Standard Contractual Clauses page [scc]

- **Which SCCs.** The published text is the **Commission Implementing Decision (EU) 2021/915 controller–processor clauses (Art. 28(7) GDPR)**:
  - Section I: Cl. 1 Purpose and scope; 2 Invariability; 3 Interpretation; 4 Hierarchy; 5 **Docking clause**.
  - Section II: Cl. 6 Description of processing (→ Annex II); 7 Obligations (7.1 instructions; 7.2 purpose limitation; 7.3 duration; 7.4 security (→ Annex III); 7.5 sensitive data; 7.6 documentation and compliance, **including audits and on-premises inspections**; 7.7 sub-processors; 7.8 international transfers); 8 assistance to the controller (DPIA, prior consultation, accuracy, Art. 32); 9 breach notification (9.1 controller-side breach; 9.2 processor-side breach, notice "without undue delay").
  - Section III: Cl. 10 non-compliance and termination (suspension; controller termination if compliance is not restored **within one month**; processor termination if the controller insists on unlawful instructions; delete or return data at the controller's choice, with certification).
- **Sub-processor regime:** general authorisation from an **agreed list**. **7 days' advance written notice** of additions or replacements, with a right to object. Flow-down contracts. Copies of sub-processor agreements available on request (redactable). The processor remains fully liable. Third-party-beneficiary clause for processor insolvency.
- **Transfers:** by documented instruction only. Processor–sub-processor transfers may use the Art. 46(2) SCCs (2021/914).
- **Gaps and contradictions:**
  1. **Annexes I–IV are referenced but not published** on the page: list of parties, description of processing (data categories, purposes, duration), TOMs, and the sub-processor list. [pp] and [gtc] §13.8 say subprocessors are "in" the SCCs, but they live on the separate `/list-of-subprocessors` page.
  2. [gtc] §14.2 puts **non-EEA customers** under **2021/914 Module 4 (processor→controller)**, which is **not published** anywhere on the site.
  3. The page lacks the 2021/915 Clause 7.3 "duration" annex detail, so retention must be inferred from [pp].
  4. There is no date or version on the SCC page.

---

## 7. Security: every control described

### 7.1 General Security Policy [gsp] (undated page)

**Standards basis.**
- "fully committed to following international best practices and security standards (such as ISO/IEC 27001:2022, ESG, PCI-DSS and similar)".
- "CargoX information security is compliant with ISO/IEC 27001:2022".
- The ISMS (Slovenian: **SUVI**) incorporates the ISO 27001:2022 requirements.
- Legal basis: Slovenian law, ISO 27001:2022, GDPR, and best practices that do not conflict with legislation.

**Governance and organisational controls:**

| Control | Description |
|---|---|
| Policy approval | The General Security Policy and all related policies (standards, procedures, plans) are approved by management and the **CEO** and apply company-wide. |
| Policy review | Reviewed periodically "and when larger shifts in industry trends are detected". |
| **Security Forum** | A body created by management that is "responsible for the management and maintenance of the ISMS". |
| Asset concept | All managed information is treated as "**Information Wealth**", to be kept safe, secure, reliable and available "in line with access control permissions". |
| Data-role coverage | Applies whether CargoX acts as "GDPR processor", "GDPR controller" or other. |
| Management commitment | The CEO, with department heads, covers financial, human, material/infrastructure and information resources and the working environment. Management verifies ISMS effectiveness through **risk assessment, internal audits and management reviews**, provides resources, and complies with local and international law. |
| **Annual review** | "At least once a year, management reviews the performance of the ISMS through an internal audit." |
| Risk management | Proactive identification, assessment and mitigation. Per [ar24], risks are managed per "ISO 30001" and ISO/IEC 27001:2022, assessed from IT, legal and business angles, per project and company-wide, and logged in a **risk-management system**. "ISO 30001" is probably a typo for ISO 31000 (inferred). |
| Goals | (1) Security culture; (2) continuous improvement; (3) ISO 27001 and regulatory compliance; (4) risk management; (5) **incident response readiness**. "Defined, measured, benchmarked and executed inside internal processes." |
| Purpose list (12) | Legal alignment (GDPR); **uninterrupted availability, business continuity and disaster recovery**; reporting channels; swift incident response; improved security; awareness of employees, contractors, partners and clients; assigned security roles; legal and contractual compliance; adaptability; protecting the good name; client trust; risk reduction. |

**People controls:**

| Control | Description |
|---|---|
| Pre-start awareness | Workers (employees and subcontractors) are made aware of all controls, policies and procedures **before starting work**. |
| **Mandatory security training** | Required for all Workers, with **regular** follow-up training. |
| **NDA** | All Workers sign an NDA "or a similar document". |
| **DPA for data access** | Workers who need personal data sign a **Data Processing Agreement**. |
| Shared responsibility | "Security is not a one-person or a department job". All Workers execute the policies. Clients and partners are also "responsible for establishing, maintaining and implementing proper security precautions". |

**Incident controls:**

| Control | Description |
|---|---|
| Mandatory reporting | All Workers must report (a) security events and incidents, (b) deficiencies or suspected deficiencies and threats, and (c) software or hardware malfunctions, following internal SOPs. |
| Investigation | Each report is treated separately, by persons designated by management. **Access rights, competencies or authorisations may be withdrawn** from Workers, partners or clients during an investigation. |
| Sanctions | Action per law and policy; external contractors per their contract. |

Not described in [gsp]: no specific technical controls such as encryption algorithms, MFA, logging, key management, network segmentation, vulnerability management cadence, RPO/RTO, data-centre details or HR screening. The page is an organisational policy statement only.

### 7.2 Security controls evidenced elsewhere

| Control | Evidence |
|---|---|
| ISO/IEC 27001:2022 certificate SI-I-153, valid to 2026-12-29 | [iso] |
| External **pentest** (OWASP Top 10, infrastructure, guest plus authenticated), 11 Jul 2025 | [golix] |
| **Bug bounty** programme (max EUR 1,500) | [bb], §9 below |
| Encryption of documents at rest on **IPFS**; hash-based integrity; on-chain immutability | [tech] |
| **Blockchain-key digital signatures**; key approval by co-workers; admin permissions | [tech], [help-lostkey] |
| **SMS confirmation codes** (Twilio) and **login log** with IP | [pp], [subp] |
| **2FA** (the out-of-scope list mentions "enabling 2FA") | [bb] |
| **Idle session timeout**, set company-wide by Administrators at 5–120 minutes or Disabled, under ⚙ **Company Security**; changes are logged in the **Platform users audit log** | [help-timeout] |
| Document **audit log** showing user names and titles | [pp] |
| **Centralised log storage** of system logs, access history and interaction, for fraud monitoring | [stc] |
| Basic automated **virus scanning** and syntax/validity checks on uploads | [gtc] §6.6 |
| Company **identity verification** (bank transfer + Dun & Bradstreet D-U-N-S) and yearly re-verification | [tech], [gtc] §5.2, [pricelist] |
| Sanctions screening obligations | [gtc] §3.5–3.7 |
| **Cloudflare** WAF/CDN/DNS and abuse prevention | [subp] |
| reCAPTCHA v2 on web forms (site key in runtime config) | [live-csp] |
| Self-hosted **Sentry** (sentry.cargox.cc) and a Matomo analytics proxy (matomo-proxy.cargox.cc) | [live-csp] (inferred self-hosted from the cargox.cc domains) |
| Security contact for unauthorised use: security@cargox.io | [stc] |
| External cybersecurity experts engaged; access control; regular revisions | [ar24] |
| Whistleblower system (reports and protection policy) | [sust], [ar24] |

---

## 8. Subprocessors: full table and what it reveals

### 8.1 The table as published [subp]

"A subprocessor is a third-party engaged by CargoX, to process customer personal data."

| Scope | Vendor | Location | Stated purpose |
|---|---|---|---|
| **Platform** (https://cargox.digital) | **AWS** | EU | Hosting and storage systems provider |
| Platform | **Cloudflare** | Global | Content delivery, web security, abuse prevention and DNS |
| Platform | **Nafeza** | Egypt | Egypt ACI documents validation service |
| Platform | **VIES** | EU | Validation of European VAT numbers for transaction compliance |
| Platform | **Twilio** | EU | Communication platform for SMS services |
| Platform | **Google Gmail** | EU | Email communication |
| Platform | **Brevo** | EU | Digital marketing platform for email marketing |
| Platform | **HubSpot** | EU | Marketing, sales and customer service platform |
| Platform | **Adyen** | Global | Payment processing for online transactions |
| Platform | **PayCargo** | US | Payment processing platform for the logistics and cargo industry |
| Platform | **Stripe** | Global | Payment processing for online transactions |
| Platform | **Google (Gemma)** | Global | "Temporary processing of uploaded documents for AI-based document classification within the CargoX platform" |
| Platform | **TradeSun** | USA | "Document validation services, including automated analysis of trade documents for compliance, consistency, and discrepancy detection" |
| **Website** (https://cargox.io) | AWS | EU | Hosting and storage |
| Website | Brevo | EU | Email marketing |
| Website | HubSpot | EU | Marketing, sales, customer service |
| **Customer Care Services** | **Intercom AI** | Global | Customer service platform and support ticketing |
| Customer Care | **CEBS** | Global | Customer support (CEBS Worldwide, the former TradeLens integrator and partner since Feb 2023 [ar23]) |
| Customer Care | **D&B Hoovers** | US | Business intelligence platform |

### 8.2 What it reveals about infrastructure and stack (mostly inferred)

- **Cloud:** single-cloud **AWS in the EU**, fronted by **Cloudflare**, for both the app and the marketing site. The AR confirms document transfer runs "entirely in the cloud" and lists "AWS cloud services" and "Google Workspace" in its Scope 3 inventory [ar24]. No multi-region or non-EU hosting is disclosed, although [pp] hints that local storage may apply for some jurisdictions.
- **Email:** transactional and notification email goes through **Google Workspace/Gmail**, which is unusual (no SES, SendGrid or Postmark). Marketing email uses Brevo. HubSpot is the CRM.
- **SMS/OTP:** Twilio (EU region).
- **Payments:** three acquirers. **Adyen** and **Stripe** handle cards and APMs globally. **PayCargo** handles freight-industry payments, most likely for US and forwarder customers, and possibly the "pay-to-collect" envelope flows (inferred). **VIES** validates EU VAT for reverse charge.
- **Government integration counted as a subprocessor:** **Nafeza** (Egypt) validates ACI documents. The UAE **NAIC** for MPCI is **not listed**, although MPCI went live in Jul 2025 and is mandatory from 1 Oct 2026. This may be an omission or it may be treated differently (flag).
- **AI:** "**Google (Gemma)**, Global": uploaded documents are processed temporarily for **AI document classification**. [gtc] §6.8 authorises ML/AI to "automatically apply document types". (inferred) Gemma is an open-weights model, so "Google" as the processor implies it is hosted on Google Cloud (Vertex AI) rather than self-hosted on AWS. Otherwise Google would not need to be a subprocessor.
- **Document validation:** **TradeSun** (US) runs automated compliance, consistency and discrepancy checks. It launched as "automated Document Validation prior filing" on 24 Mar 2026 (related-content title). This is a US transfer of trade documents.
- **Support stack:** **Intercom** (help centre at cargox.help / intercom-help.eu, with "Intercom AI", i.e. the Fin bot). Older help links in the corpus use Zendesk-style `/hc/en-us/articles/...` URLs, and the live CSP still allows `static.zdassets.com` and `wss://zopim.com`. That points to a migration **Zendesk → Intercom** (inferred). **CEBS** acts as outsourced support. **D&B Hoovers** backs company verification and D-U-N-S checks [tech].
- **Not on the list but observed** ([live-csp] and corpus INDEX; these are potential disclosure gaps):
  - **DatoCMS** (headless CMS for cargox.io);
  - **Algolia** (site search);
  - **Wistia** (video);
  - **Google Tag Manager** GTM-T3NXVLZR;
  - LinkedIn Insight (px.ads.linkedin.com, oribi) and **Facebook** pixel/connect;
  - **Google reCAPTCHA**;
  - Matomo analytics (proxied at matomo-proxy.cargox.cc);
  - **Sentry** (sentry.cargox.cc);
  - Spline (INDEX);
  - Zendesk/Zopim remnants;
  - own APIs website-api.cargox.io and website-api.staging.cargox.cc; staging site cargoxio.staging.cargox.cc.
  - Most of these process website visitor data (IP, cookies). Only AWS, Brevo and HubSpot are listed for the website.
- **Also not listed:** **public blockchains** (Ethereum, Polygon), **IPFS** pinning or gateway providers, blockchain RPC node providers, and any **KYC/identity** vendor other than D&B.
- **Banking:** UniCredit and NLB (SI), LON d.d., Revolut Bank UAB (LT) [ajpes]. These are payment processors in effect but are not listed, which is normal.
- **Change-notice obligation:** 7 days under the SCCs [scc] Cl. 7.7. The page has no version date, so a change history cannot be tracked (gap).

---

## 9. Bug bounty programme [bb]

**Framing.** Participation is voluntary, through the form at the bottom of `/bug-bounty`, and is governed by the "Program terms" plus the GT&C. "All decisions on scope, eligibility, and rewards are final."

**Rules of engagement:**
- **Out-of-scope reports:** "WE WILL NOT RESPOND TO YOUR SUBMISSION".
- **Responsible disclosure:** no public disclosure before CargoX is notified and has had time to fix. Otherwise the researcher is disqualified and **liable for damages**.
- **Customer data:** access only the minimum needed for a PoC. Excessive access or download means disqualification and liability. The researcher must comply with data-protection laws and **sign a Data Processing Addendum** if personal data was accessed.
- **Duplicates:** the first valid report wins.
- **Reporting requirements:** detailed reproduction steps. The page mentions "Reporting instructions" but none are rendered.
- **Severity:** set at the sole discretion of CargoX's security team, based on exploitability, impact and likelihood of real-world abuse. (The heading reads "Severity assessment Revision trail", which looks like a CMS artefact.)
- **Threats or extortion:** disqualification, termination, legal action and criminal prosecution.
- **Safe harbour:** no legal action against good-faith researchers who follow the terms.
- **Scope changes:** at any time, communicated on the page.

**Rewards:**
- **Maximum payout EUR 1,500.00.** Eligibility and amount are at CargoX's discretion; non-negotiable; **no appeal**.
- Paid **by bank transfer only**. Requires valid ID (passport or ID). Taxes are the participant's responsibility. **No payments to countries sanctioned by Slovenia or the EU.**
- Terms are set in a **Security Researcher Agreement**.

**Eligibility (all required):**
1. Submitted via the form.
2. Original, not previously reported, not public.
3. Clear documentation.
4. Complies with the rules of engagement.
5. In scope.
6. **Not a CargoX employee or contractor now or within 2 years**, and no collaboration with one.
7. **18+**, or parental permission where the researcher is a minor locally.
8. Complies with laws; no disruption of other people's data.

**Flow:**
- Out of scope → no response.
- Incomplete → no response.
- Complete and in scope → follow-up for details, then **proof of ID and payment information**, then **sign the Security Researcher Agreement** before payment.

**Data processing:** by CargoX d.o.o. under **Art. 6(1)(b) GDPR** (to award the prize). Retention **5 years; tax data 10 years**. Rights of access, rectification, restriction and portability via support@cargox.io. Complaints go to the **Information Commissioner of the Republic of Slovenia**.

**Explicitly out of scope** (33 items):
1. Self-XSS
2. Verbose messages, files or directory listings without sensitive info
3. CORS misconfiguration on non-sensitive endpoints
4. Missing cookie flags
5. Missing security headers
6. Low- or no-impact CSRF
7. Autocomplete attribute on forms
8. Reverse tab-nabbing
9. Bypassing or absence of rate limits
10. Best-practice violations (password complexity, expiry, reuse)
11. Clickjacking on pages without sensitive actions (e.g. /contact-us)
12. CSV injection
13. Host header injection
14. Sessions not invalidated (logout, enabling 2FA)
15. Hyperlink injection or takeovers
16. Mixed content
17. Cross-domain referrer leakage
18. Email spoofing, SPF, DMARC and DKIM
19. Content injection
20. Username or email enumeration
21. Email bombing
22. HTTP request smuggling without proven impact
23. Homograph attacks
24. XMLRPC enabled
25. Banner grabbing or version disclosure
26. Open ports without a PoC
27. Weak SSL/TLS configuration and scan reports
28. Image metadata not stripped
29. **Disclosed API keys without proven impact**
30. Same-site scripting
31. Arbitrary file upload without proof the file exists
32. **DDoS**
33. Iframe embedding of pages with no sensitive content

**In scope:** **not defined positively.** No asset list (domains, apps, APIs, smart contracts) is given. Everything not excluded is implicitly in scope. This is a gap, and it matters for smart contracts and cargox.digital.

**Legal add-ons:**
- **NDA provision:** vulnerabilities, technical details and non-public data are confidential **indefinitely**. The usual exceptions apply (public, lawfully obtained, legally compelled with prompt notice). Remedies include disqualification, forfeiture, injunctive relief and damages.
- **IP assignment:** on payment, all rights in the reports, findings and solutions transfer to CargoX, which gets exclusive, worldwide, perpetual ownership. The researcher keeps no rights, cooperates on paperwork, and the payment is "full and final compensation".
- **Violations** can lead to revocation of report eligibility, denial of rewards, temporary or permanent bans, removal from engagements and damages.
- CargoX may terminate or modify the programme **without prior notice**; continued participation means acceptance.

---

## 10. Press kit and style guide [press]

- **Page:** "Graphic design elements and basic information. Use only in accordance with the style guide."
- **Downloads:**
  - `/static/files/CargoX-Logos.zip`: 16 files dated 2023-06-22. Folders: *Primary Logo*, *Logo for dark backgrounds*, *White logo*, *Black logo*; each in PDF, PNG and SVG.
  - Style guide PDF: `datocms-assets.com/91419/1727341553-cargox-style-guide.pdf`, "Style Guide January 2024".
- **Style guide contents** (`extra_legal/style_guide_2024-01.txt`):
  - **Logo:** use the exact form. The bottom of the "g" is outside the main area when centring. Safe zone X with X/2 margins. Two main colour variants; the **white** variant is for backgrounds too close to the green; the **black** variant is for B&W print only.
  - **Allowed:** use the most visible variant; resize while readable.
  - **Rotation:** first "You can rotate logo in any direction", then listed under don'ts as allowed "only if it is really needed". The guide contradicts itself.
  - **Don'ts:** low contrast, distorted ratio, recolouring, effects (shadow, glow), removing parts, deforming.
  - **Typography:** **Space Grotesk** for headings (Light, Regular, Medium, SemiBold, Bold) and **Roboto** for text, pictograms, icons and buttons (Thin, Light, Regular, Medium, Bold, Black).
  - **Colours:**
    - **Primary blue #243F8D** (RGB 36/63/142; CMYK 100/90/9/1; Pantone 7687 C)
    - **Secondary green #2BA64A** (RGB 43/166/74; CMYK 80/8/100/0; Pantone 7739 C)
    - Orange #FFAA00; Red #CC1E24; Dark blue-gray for text #292E3D; Blue-gray #677398; Light blue-gray #B0B6C9; Very light blue-gray #F2F4F7
  - **Business cards:** 85×55 mm, 350 g matte paper, sharp edges. Space Grotesk Bold 14 pt for the name; Roboto 8/10 pt.
  - Letterhead page (no details extracted).
- **Boilerplate facts to use.** The press releases' "About CargoX" paragraph changes over time:
  - 2024: "one of the leading providers of blockchain-based electronic trade document solutions… used by 117 thousand businesses… more than 6 million documents".
  - 2026: "the fastest-growing secure data transfer provider in the world, with the largest base of registered and verified customers… 65+ document types… More than 160,000 companies in 190 countries have processed 12 million trade documents… since it launched in 2018".
- **Media enquiries:** pr@cargox.io [hub-dcsa2026].

---

## 11. Media coverage and news [media], [news]

**News page:** "Latest news about our partnerships, products, awards, and milestones". Filter chips are "All categories / Press release / Blog", with "Show more" pagination [news]. The Nuxt payload shows the content categories used in DatoCMS: **Featured, UAE MPCI, Blog, Video, Press release, From the media**, with 40 items per page [scratch/nuxt_news.json]. Article cards load client-side, so the corpus page has no list. The content hub (`site/*content-hub*`, about 200 articles) is the actual news archive; it is covered by the hubA/hubB notes.

**"In the media" page:** "While we are not motivated by recognition, we are pleased when our efforts to make the world better. Here is what the press is saying about CargoX." It has a select filter of **outlets**. The article cards (titles, dates, links) are loaded client-side and were **not captured** (gap). The complete outlet list as published, 180 entries including the duplicates the site itself shows:

Abu Dhabi Customs · Agencia EFE · Ahram Online · Air Cargo World · AJOT · American Journal of Transportation · American Shipper · AOL · Apace Digital Cargo · APA OTS · Arabian Business · Arabian Industry · Asociación Peruana de Agentes Maritimos · Associação dos Transitários de Portugal · Associated Press · AZ Central · Benzinga · Bharat Express News · Breakbulk · British International Freight Association · Buffalo News · Bunkerworld · Business Insider · Business Insider Africa · Business Wire · BuzzKNAM · Cargo Connect · CargoNow · Cbonds · Chatsworth communications · China Today · Cision · CMS WiRE · Cobak · Container News · Cyprus Shipping News · Daily News Egypt · DC Velocity · Digital Container Shipping Association (DCSA) · Digital Ship · Disruptor Daily · EBN · EconoTimes · EDB Bahrain · EIN Presswire · Entrepreneur · Europe World News · EU Startups · E&W Express for Int'l Shipping · Fast Company South Africa · Fathom world · Financial Times · Finanznachrichten · Finastra · Finextra · FintechLaunches · FinTech Magazine · Flows · Forbes · Fracht AG · FreightWaves · Fresh Plaza · GlobalShare · Global Trade Review · Gulf Tech News · Haulage News · Heavy Lift & Project Forwarding International · Hellenic Shipping News Worldwide · Hindu Business Line · IBS Intelligence · Ince · Indian Transport & Logistics News · Infomarine · Informa Connect · International Business Times (×2) · International trade magazine / International Trade Magazine · International Transport Journal · Investors Hangout · IRU – International Road Transport Union · J M Baxi Group Newsletter · JOC · Kalkine Media (×2) · KNect365 Maritime · LARA on the Block · Las Vegas Sun · Ledger Insights · Link Magazine · Lloyd's List · Lloyd's Loading List · Longbridge · Marine Insight · Marine Link · Maritime Gateway · Maritime Logistics Professional · MarketWatch · McKinsey · Medium · MENAFN · Mfame · Milwaukee Journal Sentinel · Nasdaq · NewsColony · NewsDirect · Opportime · Outlook India · Pittsburgh Post-Gazette · PortNews · Port Technology · Port Trucker · Port Wings Maritime Exim · Post Online · PressBee · PR Newswire · PR Times · Revista Cargo · Safety4Sea · Safety Detectives · Sea News · Seatrade Maritime News · Sea Wanderer · SHD Logistics · Shipping and Freight Resource · Ship.sh · silicon canals · Smart Maritime Network · SOHU · Splash 247 · SpringerLink · Star Tribune · Startup Alpe Adria · Supply Chain · Supply Chain Adria · Supply Chain Brain · Supply Chain Digital Magazine · Supply Chain Dive · Supply Chain Informs · Supply Chain Magazine · Supply Chain Management Review · Supply Chain Movement · Talk Fintech · TechBullion / Tech Bullion · Tech Company News · Tech Gistics · The Economic Times · The Fintech Times · The Globe and Mail · The LoadStar · The Maritime Executive · The Maritime Standard · The Paypers · The Times · The Worldwide Supply Chain Federation · TMI innovation lab · Trade Finance Global · Trade Treasury Payments · trans.iNFO · Transport & Logistics Middle East · Turkish Maritime · TXF · UBC Television Uganda · UK P&I · Unlock · VAT Update · wallstreet:online · WCO news · we are tech .africa · Week in Ethereum News · Weekly voice · WorldCargo News · World Maritime News · World News · Worldwide Ship Media · WRAL · Xinde Marine News · Yahoo! Finance · Zawya.

Observations:
- Several "outlets" are partners or customers, not media: Abu Dhabi Customs, DCSA, Finastra, Fracht AG, GlobalShare, UK P&I, WCO news, J M Baxi Group, McKinsey, SpringerLink.
- Many US local newspapers (Buffalo News, Star Tribune, Las Vegas Sun, WRAL and others) indicate **wire syndication** (Business Wire, PR Newswire, EIN Presswire), not editorial coverage.
- Tier-1 names (Financial Times, Forbes, Lloyd's List, JOC, The LoadStar) are present, but the article titles are not visible.

---

## 12. Contact pages [contact]

- `/contact-us` and `/contact-sales` render **identical** content: "Contact us – Let's get in touch".
- "For partnership opportunities, please contact the appropriate team. **Support requests or issues related to the CargoX Platform (ACI Egypt) submitted through this form will not be processed.** To submit a support ticket, please visit the CargoX Help Center (cargox.help)." (inferred) Egypt ACI support volume is large enough that CargoX has to deflect it from sales.
- The form's fields are not captured; it is a client-side component.
- **Consent notice:** processing by CARGOX d.o.o., Ameriška ulica 2, 1000 Ljubljana, under **Art. 6(1)(a) GDPR (consent)**, for **direct marketing**; stored until withdrawal via the unsubscribe link; see the Privacy Policy.
- `/page-not-found`: "404 Page not found. Sorry, the requested page was not found." It returns HTTP **200** (soft 404), a minor SEO issue.

---

## 13. Contradictions, inconsistencies and outdated items

1. **Who is CEO.** [company] and [co-details] say **Štefan Kukman**. The Jan 2024 press release and the FY2023/FY2024 ARs say **Bojan Čekrlić**, and the Sustainability Policy of Apr 2025 is signed by Čekrlić. **Resolution** from the registry: Čekrlić was director 01.01.2024–30.11.2025, and Kukman was re-appointed director on **25.11.2025**. So the company page is *currently correct again*, and the 2024–25 blog and policy materials are *historically* correct. No public announcement of the 2025 change was found in the corpus (gap).
2. **Founding year:** "Since CargoX was founded in 2018" [company] versus "Kukman founded CargoX in 2017" [hub-ceo2024]. Incorporation was 7 Mar 2018; 2017 is the pre-company start.
3. **Name of BDT:** "Blockchain Document Transfer" [company], [legal-std] versus "Blockchain Data Transfer" in press boilerplates.
4. **Country count:** 202 countries [ar23], [ar24] versus 190 countries [hub-dcsa2026].
5. **Document counts:** >2.5M (2023 headline) versus "about six million" (2023 director letter; probably cumulative); 12M cumulative by Jun 2026.
6. **Headcount 2023:** "37 regular employees" (AR headline graphic) versus 51 at 31.12.2023 (AR body text).
7. **ISO standard typos:** "ISO 27001:2002" [hub-ceo2024] should be 27001:2013/2022; "ISO 30001" [ar24] is probably ISO 31000.
8. **GDPR definition** in [pp]: "Directive 95/46/EC (General Data Protection Regulation)" is wrong; it should be Regulation (EU) 2016/679.
9. **GT&C cross-references:** §2.17 and §2.18 point to "Article 14" for suspension and termination, but that is §15. §14 is personal data (inferred to be left over from an older numbering).
10. **ST&C internal references** (clauses 7, 7.2, 8, 9, 14.2, 15) do not resolve because the published text is unnumbered.
11. **Amendment timing:** the GT&C say amended GT&C/ST&C take effect 30 days after publication (§16.2). The ST&C say amendments are part of the ST&C "from the date and time of publication".
12. **Where the subprocessors live:** [pp] §9 and [gtc] §13.8 say they are in the SCCs, but the SCC page has no annexes and the list is a separate page.
13. **SCC module mismatch:** the GT&C invoke 2021/914 Module 4 for non-EEA customers, but only the 2021/915 text is published.
14. **Private-key custody:** [stc] says CargoX cannot recover or replace keys or retrieve eBLs. The help centre and price list show CargoX can **activate a replacement key** for sole key-holders and sells "account recovery" (see §2.3).
15. **BIMCO:** [legal-std] says CargoX is "finalizing the development" of BIMCO eBL. That is likely outdated: a BIMCO eBL product page exists and CargoX joined BIMCO in Jun 2024.
16. **IG P&I wording:** "first approved provider of neutral, public blockchain eBLs" [legal-std] versus "first and only" in 2020 [hub-ig2020] versus "one of the few eBL providers" [help-legal]. The IG list now includes many providers.
17. **Legal citations in help:** the Rotterdam Rules (not in force) and the UNCITRAL Model Law on E-Commerce are cited as supporting eBL validity [help-legal], while the site elsewhere relies on MLETR and ETDA. The help article is weaker and dated 19 Sep 2025.
18. **Style guide:** logo rotation is both allowed and discouraged.
19. **Data minimisation versus licence breadth:** [pp] says CargoX will not sell individual information, but [gtc] §7.5 grants CargoX a right to *sell, rent or trade* aggregated data **and anonymised meta-data about uploaded content**.
20. **Subprocessor completeness:** the website trackers (GTM, Facebook, LinkedIn, Wistia, Algolia, DatoCMS, reCAPTCHA, Matomo, Sentry) and UAE NAIC are absent from the list.
21. **Security policy page** is undated and unversioned. The GT&C are "4.0" but the footer says "© CargoX (May 2025)" with an effective date of 6 July 2025.
22. **Egypt ACI prominence versus eBL marketing:** the site leads with eBL and trade finance, but the ARs show that revenue is overwhelmingly Egypt ACI customs filings, with about 81% of sales passed through as Egyptian commission and payment costs.

---

## 14. Implications for a Kuwait platform (analyst notes; inferred)

- **Revenue engine:** CargoX's economics come from a **government-mandated filing** (Egypt ACI), with a **per-filing fee shared with the Ministry of Finance**. In 2024 about €58M out of €72M sales was paid out as commission and payment costs; net profit was €1.9M in 2024 and €9.2M in 2025. A Kuwait B2G concession should model the revenue share, a collection model on prepaid units, FX exposure (USD units, EUR books), and foreign-exporter registration at scale (China, Türkiye, India).
- **Legal pack to replicate:**
  1. GT&C (platform, commercial);
  2. a separate **eBL rulebook** (ST&C) under **English law** with attornment and novation by agency, a single-original rule, switch-to-paper, accomplishment, a pledgee carve-out, and a liability cap plus insurance;
  3. SCCs/DPA;
  4. a subprocessor list;
  5. a bug bounty;
  6. ISO 27001 plus a third-party pentest;
  7. an **IG P&I approval** application (the 10 IG requirements);
  8. the **DGC/ICC DSI MLETR self-assessment**;
  9. adoption of the **DCSA Interoperability Standard Annex v2**.
  - Kuwait-specific: decide the governing law for the rulebook (English law for marketability versus Kuwaiti law), confirm whether Kuwait has MLETR-based legislation, and settle data-residency rules. CargoX's EU-hosting default would likely have to change.
- **Improve on CargoX:** publish the Annexes and SCC module actually used; an SLA and uptime commitment; a positive bug-bounty scope including smart contracts; a precise key-recovery and governance model that matches the terms; a complete subprocessor list including trackers and government systems; and versioned, dated policies.

---

## Open questions / gaps

1. **Article-level media coverage** (titles, dates, URLs): not captured. The media page loads articles client-side. A direct CMS query was not permitted in this session, so only the outlet list is available.
2. **News page items:** loaded client-side as well. The content hub covers most of them, but the mapping of which items are "Press release" versus "From the media" is unknown.
3. **2025 leadership change:** no public statement explaining why Kukman returned as director on 25 Nov 2025, or Čekrlić's current role. Current C-level titles (CTO, COO, CCO) are unknown. The company page has no team or leadership section.
4. **FY2025 annual report** detail (revenue split, Egypt commission, UAE MPCI economics): only CompanyWall aggregates were seen; the full AR was not read.
5. **Subscription plans:** names, prices and features behind the "Buy Subscription page". FREE plan limits.
6. **SCC Annexes I–IV**, the TOMs annex, and the actual Module 4 (2021/914) text for non-EEA customers are not published.
7. **Egypt contract terms:** duration, exclusivity, commission rate per ACI filing, and the role of **SK Eight** in "payment-transaction costs – Egypt + SK Eight".
8. **Insurance:** the insurer and policy limits behind the ST&C commitment (€1M per user / €5M aggregate). Whether the IG requires this.
9. **IG P&I approval dossier:** which of the "10 IG requirements" CargoX meets and how (e.g., escrow or continuity of records if CargoX fails). There is no public **business-continuity or run-off provision** for eBLs if CargoX ceases operating.
10. **No SLA, uptime, RPO/RTO or DR** details anywhere, despite the "business continuity and disaster recovery" goal in [gsp].
11. **Key management:** how the key registry and the "company identity ↔ key" binding work legally, and who can re-assign control. This bears directly on MLETR "reliable method" and "exclusive control" (see §2.3).
12. **Bug bounty:** no in-scope asset list, no severity matrix or reward tiers below the €1,500 cap, no hall of fame.
13. **Offices:** are there any foreign offices or local legal entities (Egypt, UAE, India, Uganda)? None is evidenced; the Cyprus and NL entities are dormant.
14. **Data localisation:** which jurisdictions trigger "stored in your country of residence" ([pp] §5), and whether Egypt ACI or UAE MPCI data is hosted locally.
15. **Whether the UAE NAIC and other government systems count as subprocessors**, and why only Nafeza is listed.
16. **Certificate renewal:** ISO 27001 expires 2026-12-29; the surveillance audit status for 2024 and 2025 is not published.
17. **DGC verification status:** whether the DGC programme has since been accredited, making the statement formal rather than interim.
18. **Soft 404 and site hygiene** are minor. More importantly, there is no page version history for the GT&C (v1–v3) or Privacy Policy v1, so the evolution of the terms cannot be traced from public sources.
19. **Contact form fields and routing** (sales versus partnership versus media): not captured.
20. The **legality-of-eBL** content-hub article and the MLETR and ETDA explainers beyond [hub-mletr-etda] were not read in this pass. Their legal arguments may add nuance, such as jurisdiction-specific recognition.
