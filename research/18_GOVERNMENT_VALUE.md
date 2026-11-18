# 18 · What customs gets: CargoX and Sila side by side

Written 2 October 2026. The question: what does each platform actually give a customs authority, and how far can Sila's offer grow? It updates 08 §2.3, 10 §1–2 and 17 §4 with CargoX's current public material.

## 1. The short answer

CargoX's value to a government is not its software. It is a **mandated channel**: the law makes every importer's foreign supplier send the documents through it, the single window issues the reference it files against, and the data and decisions flow both ways. The officer-facing product is thin.

Sila's value today is the reverse: a **deep officer product on a voluntary channel**. The checks, signals and tools are better than CargoX's, but they cover only the files traders choose to share at a pilot post, and nothing goes into or comes back from MicroClear.

Value to customs is coverage × integration × depth. CargoX has the first two; Sila has the third.

## 2. What CargoX gives governments

| | What it is | Source |
|---|---|---|
| **A legal mandate behind it** | Egypt, Customs Law 207: advance cargo information compulsory for sea since 1 Oct 2021, air since 1 Jan 2026. Authorised by MTS (NAFEZA's operator) in March 2021; a long-term extension announced in March 2022 | 01 §9.1; CargoX, Mar 2022 |
| **The authority's reference** | NAFEZA issues a 19-digit ACID to importer and exporter; documents are filed against it; unverified exporters are refused an ACID | 01 §9.1; 10 §1 |
| **Documents from the source** | The foreign exporter signs and sends invoice, packing list, B/L or AWB and certificate of origin before departure (48 h before vessel arrival; 8 h before aircraft departure) | AEB 2024 |
| **Validation against the single window** | The invoice template is validated live against NAFEZA before sending | 01 §9.1 |
| **Declarations and payments** | Abu Dhabi: CargoX files the declaration itself and pays charges from the trader's customs account, with ADC's decisions back in 14 states | 01 §9.2 |
| **Manifest data in the authority's format** | UAE federal (NAIC): certified pre-load cargo information provider, EDIFACT CUSCAR out, CONTRL and CUSRES back, outcomes load / do not load / RFI | 01 §9.3 |
| **Pre-load B/L filing for shipping lines and forwarders** | UAE MPCI: B/L data to NAIC before loading at the last foreign port (24 h, or 6 h for consolidations), with load / do not load / RFI back. CargoX was the first certified provider, live 31 Jul 2025; AI reads the B/L and fills the filing; one fee per filing. The grace period was extended to 30 Sep 2026 | CargoX MPCI page; CargoX news, Jun 2026 |
| **AI validation before filing** | Document Validation with TradeSun (launched 24–25 Mar 2026): an AI agent checks the filing's documents for errors and inconsistencies before departure. Egypt ACI only for now; bank presentations and other customs filings planned. Results go to the filer; nothing says customs sees them | Business Wire, Mar 2026; GTR, Mar 2026 |
| **Customs-to-customs corridors** | Abu Dhabi Customs ↔ Shanghai (MoU 3 Dec 2025): export and import data compared across borders without a bilateral integration, each authority sees only what its mandate needs; shown at the 2026 WCO Technology Conference | CargoX corridor page |
| **Authority-side features** | Receipt and trace of documents to origin, archive with history, configurable workflows, several agencies working in parallel, REST API into the single window, multilingual UI, white-label with government SSO | CargoX governments page; 01 §9.4 |
| **Revenue without a budget** | Filing fees assigned to the exporter or the importer, so the authority pays nothing. In Egypt the exporter pays about USD 165 per shipment (USD 150 per shipment plus USD 3 per document, capped at USD 15; USD 15 one-time verification) | CargoX ACI page; AEB 2024 |
| **Claimed results (Egypt)** | Release time 29 → 6 days; compliance cost USD 600+ → about USD 165; tax revenue +13% "immediately"; 26 government bodies and 30 ports connected; 14M+ documents | CargoX governments page |

**Read the Egypt numbers carefully.** They are the results of the whole NAFEZA programme (the single window, the ACI law, 26 agencies joined up), published by CargoX. CargoX is the exporter's document leg of it. The agreement and the mandate did most of the work.

**What CargoX does not give the officer** (07 §2; 10 §2): an authority account is a flag that hides commercial menus, plus three actions (issue, reject, accomplish). No officer and head roles, no posts, no pre-arrival queue with signals, no cross-file analysis, no questions that turn into the trader's checklist items, no integrity reporting.

## 3. Side by side

| What customs needs | CargoX | Sila today | Sila at L2 (data agreement) |
|---|---|---|---|
| **Coverage** | Every sea and air import into Egypt, by law | Files traders share at a pilot post | Every file on Sila, shared by default under the agreement |
| **Reference** | Authority-issued ACID | Sila file ID plus the numbers the broker types | KGAC's reference returned into the file |
| **Data into the risk engine** | Into NAFEZA; EDIFACT into NAIC | None: the officer reads in Sila | Pre-arrival dataset (WCO Data Model) into MicroClear's risk engine |
| **Decisions back** | ACID, load/do-not-load, ADC's 14 states | Typed by the broker | Declaration number, duty, lane and release back from KGAC |
| **Source documents** | Exporter-signed, before departure | Exporter-signed when the exporter uses Sila; the rest uploaded by the importer or broker | Same, with exporter verification (KYB) required |
| **Checks on content** | Invoice template validation; AI validation before filing (TradeSun, Egypt ACI), returned to the filer | Weights, packages, codes, arithmetic, consignee, reused invoices, senders, Kuwait's tariff (codes, duty, agencies, prohibitions, PAI) | Same, plus every declared value checked against the signed invoice automatically |
| **Officer tools** | Three actions | Pre-arrival queue, signals, review, questions, look-up and verify by number, integrity brief, posts, officers, access log, rule sign-off | Same, fed by KGAC's own status |
| **Other agencies** | Parallel review by several agencies | Approvals tracked as checklist items (applied, inspection, certificate) | PAI, PAFN, PAAF read their own shipments |
| **Across borders** | Corridors (Abu Dhabi ↔ Shanghai) | None | Stage 3 |
| **Money for the state** | Fees on traders; undervaluation harder against a source invoice | None (free) | The valuation check is the money lever (§4) |

## 4. How far Sila's value can go

| | What it adds for customs | Value | Needs |
|---|---|---|---|
| **Now, no agreement** | 1. **Duty-free origin claims checked:** GCC and GAFTA exemptions flagged when the certificate isn't verified with the issuing chamber.<br>2. **Value benchmarks** by tariff code and origin from exporter-signed invoices across all files, replacing the single-file value-per-kilo signal.<br>3. **Relationship view:** one exporter shipping to many importers, reused invoices, new senders on regulated goods.<br>4. **Post-clearance audit pack:** each file's tamper-evident history for KGAC's audit unit. | Things no one in Kuwait can see today, across traders. Still advisory, still a sample | Nothing from government |
| **L1: pilot letter, one post** | Brokers on the lane share by default; the post handles reviewed files first; a measured baseline (release time, queries per declaration, documents rejected at the counter) | Moderate, local, measurable: the evidence for L2 | A KGAC letter. Months |
| **L2: data agreement with KGAC and GCS** | Pre-arrival data into MicroClear's risk engine; values, duty and outcomes back; agencies before arrival; the valuation check on every declaration | The real step: targeting before arrival, undervaluation caught against the source invoice, approvals ready on landing | Agreement, Kuwait hosting, security certification. 12–24 months |
| **L3: recognition** | A KGAC instruction: pre-arrival filing through an accredited channel for sea and air (as 24/2026 already does on land), or a declaration channel as in Abu Dhabi | National coverage: where Sila matches CargoX, with the deeper officer product on top | The ~2030 MicroClear decision |

**Where the money is.** Duty is charged on value, so undervaluation against a verified exporter invoice is the main revenue loss a document platform can close; Egypt's +13% claim is that lever at national scale. False origin claims are the second: GCC and GAFTA goods enter duty free only with a genuine certificate. Both need L2 to act on every declaration; items 1 and 2 above show them on Sila's own files first.

**Where Sila can beat CargoX.** Kuwait has no sea or air advance-cargo rule yet (the sea manifest is due 36 hours after arrival, 06 §1). The GCC customs link and the Saudi pre-arrival link carry GCC-origin data (10 §2). The gap is non-GCC trade, every mode, with verified documents, and an officer product built for it. CargoX would arrive with a document pipe; Sila arrives with the pipe, the checks and the desk.

## 5. Recommendation

1. Present today's offer honestly as a free pre-arrival window on verified documents, and sell L1 on numbers measured at the post.
2. Build next, in order: the L2 demo (the simulated KGAC connection, off by default per post, 17 §4), value benchmarks, origin-claim checks. They show customs integration and money, not visibility.
3. Do not copy the fee model now. CargoX's fees work because the law makes the channel compulsory; Sila's principle is value before payment (05).

## 6. What CargoX has and Sila doesn't, and what to build

| CargoX has | Sila | Build |
|---|---|---|
| A law that makes the channel compulsory (Egypt ACI, UAE MPCI) | Voluntary sharing | Not buildable: earned with L1 evidence, then L3 |
| An authority-issued reference (ACID) | Sila file number | A reference keyed to KGAC's identifiers now (10 A4); KGAC-issued at L3 |
| Structured data into the authority's system (NAFEZA; EDIFACT to NAIC) | Nothing leaves Sila | The WCO Data Model dataset, visible and downloadable per file (10 B2) |
| Decisions back (ACID, load / do not load / RFI, ADC approvals) | The broker types outcomes | The simulated KGAC connection, off by default per post: lane, duty, release back into the file |
| Pre-load B/L data from shipping lines and forwarders (MPCI) | Agents act on single files only | **The agent's cargo list before arrival:** every Kuwait B/L on the vessel, matched to Sila files where one exists. Coverage per ship, not per importer, with no mandate |
| Several agencies working in parallel | Approvals are checklist items | **An agency desk** (PAI for KUCAS, PAFN for food): regulated shipments before arrival, questions, inspection booked; approval stays in the agency's system |
| Exporter KYB with bank checks and third-party assessment | Kuwaiti companies verified by a person; foreign exporters vouched for by the buyer | Verification levels customs can see (registry, bank account, chamber) (10 A8) |
| AI that reads and validates documents before filing | Checks run on documents made in Sila; uploads are not read | Data read from uploaded scans, each field linked to where it was read, so the checks cover uploads too |
| Customs-to-customs corridor (Abu Dhabi ↔ Shanghai) | None | **Origin data without an MoU:** the exporter's export declaration compared with the invoice, plus the exporting country's published unit values for the HS code |
| Declaration filing and payment (Abu Dhabi) | The broker files in MicroClear | Not now (10 §6) |
| ISO 27001, production hosting | Browser storage; Kuwait hosting described | P1, P2 (10 §5) |
| Fees that fund the channel | Free | Not now (10 §6) |

**What Sila has and CargoX doesn't:** officer and head roles by post; a pre-arrival queue with signals; questions that become the broker's checklist items; scan-to-verify; the integrity brief; free checks that customs sees; all modes and origins, Arabic-first.

**Build order.** Depth is done; the next builds should add money, coverage and integration, in that order.
1. **Duty at stake.** Every signal priced in dinars (a low value per kilo, a doubtful origin claim), totalled on the overview and in the integrity brief. Turns signals into revenue, the argument behind Egypt's +13%.
2. **Origin claims.** GCC and GAFTA exemptions flagged when the certificate is not verified with the issuing chamber, with the exempted duty shown.
3. **The agent's cargo list** (above). The first feature that gives customs files nobody chose to share.
4. **The simulated KGAC connection** with the WCO dataset.
5. Then the agency desk, export-declaration comparison, exporter verification levels, reading uploads.

**One correction.** The value-per-kilo signal compares a file with every file on Sila, including files never shared with customs. It should compare only files shared with that post, or published statistics (10 §6: one trader's data is not used against another's without a consent basis).

## 7. Duty at stake (built)

Each invoice line is compared with Kuwait's own imports of the same product (HS 6) from the same country, as Kuwait reports them to UN Comtrade (imports, CIF value, 2023 and 2024). Per kilo always, and per item or square metre where Kuwait reports a count or an area; the lower year is the benchmark and the measure kinder to the trader is the one used, so size and mix don't raise false flags.

- **Under 70%** of the benchmark: "worth a check"; **under half**: "look closely".
- **Duty at stake:** the gap to the benchmark, times the quantity, times the line's duty rate (nothing for GCC or Arab-origin goods).
- **Where customs sees it:** the overview (total across arriving files), "Look at first", the file's signals and its goods tab (each line against the benchmark, with the source), and the monthly integrity brief.
- **What it isn't:** a customs value. The transaction value stays the basis (WTO Valuation Agreement); the benchmark only points an officer at a file. Traders don't see it.
- **In the demo:** the second tiles shipment, already flagged for reusing an earlier invoice, is at 57% of Kuwait's average for Spanish porcelain tiles. Its export declaration (below) now prices the same line, so the stake comes from that instead: about KWD 277. The tyres pass at 89% per kilo (per tyre they would be 50%; the kinder measure is used).

Alongside it, a rule every party sees: **the documents match what the file declares** (each line's code and quantity on the invoice, packing list and certificate of origin). Customs keeps its manual comparison of the MicroClear declared value against the exporter's signed invoice.

## 8. Origin (built)

One check on every file, **origin agrees and is certified**, that every party sees:

- **Agreement:** each line's country on the file, the invoice and the certificate of origin. The documents that differ from the file go back to their sender ("Germany on the file and the invoice, Austria on the certificate of origin").
- **Duty-free origin:** goods of a GCC state enter free under the customs union, and of an Arab state under GAFTA, each with its own certificate. The claim stands when the certificate is of that form, was issued in that country, and names a producer registered there to make goods, whose chamber Sila has confirmed. Otherwise the certificate goes back, and customs gets a "look closely" signal with the duty the claim waives as the duty at stake.
- **Free zones:** a free zone is outside the customs territory, and goods that come out of one count as foreign goods, even when made there from local materials (GCC Common Customs Law, issued in Kuwait by Law 10/2003: Art. 1(32), 15, 85 and 88). So a duty-free GCC claim fails when the producer is in a free zone or the goods are shipped by a company in one. When a free-zone company only sells goods made by a factory outside the zone, the claim is "worth a check": the goods must ship straight from the factory. Saudi Arabia applies the same line explicitly (Ministerial Decision 3852 of 2021: free-zone goods get no GCC preference, and invoicing or shipping through a free zone doesn't qualify). Exporters carry their free zone, from their licence.
- **Route:** goods shipped from a third country show it ("Türkiye on the file, the invoice and the certificate (Izmir Chamber of Commerce); shipped from the United Arab Emirates").
- **Boycott:** goods of Israeli origin fail (Law 21 of 1964).
- **Exporters** carry whether their registration is to make goods or to trade them; customs and the agencies see it on the exporter card.
- **In the demo:** office desks from a distributor in the Jebel Ali Free Zone, on a GCC certificate that names the distributor as the producer. The claim fails twice over (a trading licence, and a free zone): about KWD 1,087 of duty at stake. Saudi dates made by their exporter pass as duty-free; Turkish fridges shipped from Jebel Ali pass.

## 9. Export declaration against the invoice (built)

The exporting country's export declaration states the goods and the value declared on leaving (usually free on board, so lower than an invoice that includes freight). When a file has one, a check compares it with the invoice product by product (HS 6): the same quantities, and an invoice no lower than 95% of the export value. Below that, the invoice goes back and customs sees the gap with the duty at stake; where the export declaration prices a line, it replaces the UN Comtrade benchmark for that line's stake (direct evidence over a statistic).

Customs can **ask the exporter** for it from the file's goods tab; the question lands on the exporter's checklist, and the answer is checked when it arrives. Exporters can also add it themselves.

In the demo: the second tiles shipment's export declaration from Spain states EUR 60,480 (EUR 8.40 a square metre, the earlier shipment's price); its invoice says EUR 43,920, 27% less. The earlier tiles and the tyres agree with theirs.

## 10. Declaration data on the WCO Data Model (built)

Each file downloads as a goods declaration for import laid out on the WCO Data Model classes (Declaration, GoodsShipment, Consignment, GovernmentAgencyGoodsItem, Commodity, Origin, AdditionalDocument), with UN/EDIFACT document codes, UN/ECE transport mode codes and UN/LOCODEs for the posts, plus Sila's evidence (each document's fingerprint, the checks). From the broker's declaration sheet and the customs file. It is what a customs system would take in instead of the broker retyping the file; nothing is filed by it. KGAC's own office and procedure codes replace the placeholders once a pilot gives them.

## Sources

- CargoX, ACI for governments: https://cargox.io/governments
- CargoX, Advance Cargo Information: https://cargox.io/advance-cargo-information
- CargoX, Digital Trade Corridor: https://cargox.io/digital-trade-corridor
- CargoX, Abu Dhabi Customs and Shanghai E&P corridor: https://cargox.io/content-hub/cargox-abu-dhabi-customs-and-shanghai-ep-digital-trade-corridor
- CargoX, 2026 WCO Technology Conference: https://cargox.io/content-hub/cargox-to-showcase-customs-to-customs-platform-at-2026-wco
- CargoX, Egyptian government extends the project: https://cargox.io/content-hub/blockchain-blockbuster-egyptian-government-cargox
- AEB, Reporting requirements: CargoX in Egypt: https://www.aeb.com/en/magazine/articles/egypt-cargox-aci-seafreight-airfreight.php
- Abu Dhabi Customs, Shanghai corridor MoU: https://www.adcustoms.gov.ae/Media-Centre/News/MoU-to-develop-a-Trusted-Digital-Trade-Corridor-Connecting-Shanghai-and-Abu-Dhabi
- CargoX, UAE MPCI filing service: https://cargox.io/uae-mpci-cargox-platform-filing
- CargoX and TradeSun, Document Validation (Business Wire, Mar 2026): https://www.businesswire.com/news/home/20260326828649/en/CargoX-and-TradeSun-Drive-Secure-Trade-Efficiency-With-Launch-of-Automated-Document-Validation-Prior-Filing
- GTR, CargoX automates document checking with TradeSun AI tool: https://www.gtreview.com/news/digital-trade/cargox-automates-document-checking-with-tradesun-ai-tool/
- Kuwait Law No. 10/2003 issuing the GCC Common Customs Law (English text): https://bwcimplementation.org/sites/default/files/resource/Kuwait_GCCCustoms.pdf (free zones: Art. 1(32), 15, 77–88)
- EY, Saudi Arabia clarifies GCC origin of goods (Ministerial Decision 3852, 2021): https://globaltaxnews.ey.com/news/2021-5753-saudi-arabia-clarifies-gcc-origin-of-goods
- Gowling WLG (Mondaq, Sep 2021), Supply of goods to Saudi Arabia and GCC preferential treatment: https://www.mondaq.com/saudiarabia/international-trade-investment/1113724/qa-supply-of-goods-to-saudi-arabia-and-gcc-preferential-tax-treatment
- UN Comtrade (comtradeapi.un.org, public preview): Kuwait (reporter 414), imports by HS 6 and partner, 2023 and 2024, CIF value, net weight and supplementary quantity. Used for the duty-at-stake benchmarks (web/src/lib/sila/valuation.ts).
