# 09 — Financial potential inside Kuwait

Written 2026-10-01. It answers one question: **what Sila can earn inside Kuwait, at what cost and with how much money, from the first free Broker Desk (2027) to the core decision and beyond.** It takes CargoX's prices and economics as the anchor (01 §9, §14; notes 02, 04, 09, 10, 11), Kuwait's volumes and incumbents as the market (notes 13, 14), and the north star (05) and customs product (06) as the plan.

**Revised for the business plan (15 Oct 2026).** Sila works with documents and technology, not port services, so the plan's figures (`plan.py`, the deck's "Modelled revenue") drop electronic delivery orders, air cargo release, gate appointments, port-community subscriptions and the eBL fee (the eBL is a function of the file, not a product), and leave customs' own desk fee with the other government contracts, unpriced. They follow the owner's steps: the mandate and Sila declaring itself both from 2027 (5% of all declarations in 2027, rising to half by 2032, at today's lowest broker fees, KD 30 by sea and KD 15 otherwise; §2.3). The customs system is a separate product: Sila builds it and runs it beside MicroClear until customs accepts it, and at the 2030 decision the state contracts Sila for it, keeping the national fees. It counts as Sila's profit on running it, KD 5m a year from 2031 (the owner's figure), with fixed payments such as the build left out; the other government contracts are not in these figures. The filing fee rises through the mandate's first year (2027) and is charged in full from 2028, and Sila's declarations are filed automatically from the checked sheet. Everyone in Kuwait uses Sila free, for quick adoption, so the platform fees (§3: company plans, premium seats, bank checks, exception fees) are left out. On those terms the plan reaches about KD 17.9m in 2035 and KD 108.8m over 2027–35 (the same steps three years later: KD 17.9m and KD 60.7m), against KD 10.5m and KD 48.9m before. The tables below are the original model and still include the port lines.

This is the final version of a model that went through three independent critiques. Appendix B lists every critique and what changed. The changes are large: the first draft showed KD 15m of revenue and a profitable company by 2034. That draft assumed a government award in its base case, mandate-level adoption on a voluntary product, CPI-indexed public fees, and two calculation errors. This version removes all of those.

**Conventions**
- KD 1 = USD 3.25 (the CBK rate is about 3.26–3.27). Headline figures show USD in brackets, converted from unrounded values.
- Figures are nominal and pre-tax unless stated. Wages grow 3% a year. Sila's own list prices (company plans, seats, subscriptions, bank checks) rise 2% a year from 2032. Fees that need KGAC or KPA approval, and all state-set fees, stay flat in nominal terms.
- "Peak funding" is the lowest point of cumulative cash through 2035 for every scenario, so the three are comparable. Where a scenario is still burning in 2035, the text says so.
- NPVs are to the end of 2026, over 2027–2050. A terminal value applies only to positive platform EBITDA; none of the three scenarios has any, so none carries a terminal value.
- Confidence: **H** primary source; **M** secondary source or a derivation from H inputs; **L** projection or a single weak source. "Estimate" means my own derivation, with the working shown.
- R1–R4 are the four research reports behind this note (CargoX price book, Kuwait market size, concession comparables, cost base). Where a figure carries weight, I cite the primary source they used.
- The model is in `research/models/kuwait-financials/` (`m2.py` engine; `rep.py`, `gen.py`, `sens2.py`, `conc.py`, `extra2.py` tables). Its cost engine is R4's `costmodel.py`, extended to run year by year to 2050.

---

## 1. The brief

**In one paragraph.** On the assumptions that survived three critiques, **Kuwait alone does not make Sila profitable.** The documents, data and flow layers are worth about **KD 1.4m ($4.5m) a year to Sila by 2035 on voluntary terms (Base)**. They are worth about **KD 7.1m ($23.1m) if KGAC, KPA and the core decision all go Sila's way (Aggressive)**. A government-grade operation costs KD 1.9–7.0m a year. On its own, Kuwait reaches a lasting profit only in the Aggressive case with a leaner team. It repays the money it needs only with a **sole-channel pre-arrival mandate** (the Egypt pattern) or **core fees well above Gulf norms**. Kuwait is the reference site and the strategic prize; on its own it is not the business case.

### Headline numbers

| | Conservative | Base | Aggressive |
|---|---|---|---|
| What has to happen | No KGAC or KPA decision. Free Desk, company plans, voluntary delivery orders. The 2029 gate is missed and the team is cut to 20 in 2031 | KGAC signs a pilot (2028) and opens a paid fast lane on pilot lanes (2030). One terminal partner and willing shipping agents. No core role | KGAC accredits Sila as the pre-arrival channel (2029). KPA designates Sila's port community system (2029). Sila wins the single-window front-end role (award 2031, live 2034) at 45% of a KD 8 fee |
| Revenue 2027 / 2028 / 2029 / 2030 / 2031, KD m | 0.00 / 0.02 / 0.03 / 0.06 / 0.11 | 0.00 / 0.03 / 0.08 / 0.22 / 0.59 | 0.00 / 0.07 / 0.22 / 0.80 / 1.87 |
| Revenue 2035, steady state (2040 in brackets) | KD 0.27m ($0.9m) (0.30) | KD 1.39m ($4.5m) (1.53) | KD 7.10m ($23.1m) (8.16) |
| EBITDA 2031 / 2035 | −1.78 / −1.60 | −2.59 / −1.97 | −2.57 / +0.10 (1% margin) |
| Total cost 2035 | KD 1.87m | KD 3.36m | KD 7.00m |
| Headcount 2031 / 2035 | 20 / 20 | 42 / 44 | 56 / 60, plus 29 running the window |
| Peak funding to 2035 | KD 14.4m ($46.6m); still burning KD 1.6m a year | KD 19.4m ($63.2m); still burning KD 2.0m a year | KD 28.9m ($93.9m); roughly flat until the window term ends in 2043 |
| EBITDA break-even | Never | Never | About zero over 2035–43; never sustainably positive |
| NPV at 25% (at 12%), KD m | −6.2 (−13.1) | −8.3 (−17.5) | −10.5 (−17.9) |
| Value at 2035 | KD 0.3–0.5m | KD 1.4–2.8m ($4.5–9.0m) | KD 11.5–15.5m ($37.5–50.2m) |
| Value ÷ peak funding | 0.02–0.04× | 0.07–0.14× | 0.40–0.53× |

Probability-weighted, with Conservative 45%, Base 35% and Aggressive 20% (§4.4): **2035 revenue KD 2.0m ($6.6m), EBITDA −KD 1.4m, NPV at 25% −KD 7.8m, peak funding KD 19.0m.**

### Where the money comes from (2035, KD m)

| Stage | Conservative | Base | Aggressive |
|---|---:|---:|---:|
| 1. Documents: company plans, premium broker seats, exception fees | 0.15 | 0.39 | 0.65 |
| 2. Data: importer fast-lane fee, bank checks, KGAC analytics fee | 0.02 | 0.38 | 1.62 |
| 3. Flow: delivery orders, air release, appointments, eBL, subscriptions | 0.10 | 0.61 | 1.65 |
| 4. Core: share of single-window fees | 0 | 0 | 3.19 |
| Share of revenue that needs a government decision | 0% | 24% | 85% |

### Why the numbers are small
1. **Kuwait is a smaller filing market than Egypt, without Egypt's mandate.** Like for like by sea, about 195k Kuwaiti import files against about 425k paid Egypt filings for CargoX (sea only until air was added in January 2026), in line with imports of USD 38bn against USD 95bn (UN Comtrade, 2024). Kuwait's 490k counts sea, air and land. CargoX keeps KD 9.5–10.8 per mandated filing. Sila earns about KD 2.4 per paying file on a voluntary fast lane.
2. **Every pool is small at prices Kuwait will accept.** At Sila's prices and 100% capture, stages 1–3 are worth KD 5.9m a year. The whole core fee pool at KD 6 per declaration is KD 5.3m. GCS's KD 70–78m comes mostly from inspection yards, handling and port work, which Sila does not do.
3. **Government-grade has a cost floor.** Kuwait hosting on two sites, a SOC, ISO and NCSC compliance, insurance, go-to-market and port integrations cost KD 1.0–2.3m a year (2035) before anyone is paid.

### What would make Kuwait profitable (each tested on the Aggressive case)
- **A sole-channel mandate at KD 10 per file** (CargoX's take in Egypt): EBITDA KD 3.5m in 2035; NPV at 12% about zero; value at 2035 of 1.3–1.9× the KD 16.2m of funding it needs.
- **A platform team held at 45 instead of 60:** EBITDA KD 0.8m in 2035.
- **Better core terms:** at least KD 4.5 per declaration to Sila, for example 45% of a KD 10 fee.
- **Everything at once** (mandate, lean team, better terms, report 2's high volumes): revenue KD 15.6m ($50.7m) and EBITDA KD 9.2m in 2035. This is a ceiling, not a forecast.

### Three things that must be true for the Aggressive case
1. **KGAC accredits Sila's pre-arrival pack as the route to a fast lane by 2029.** Then 88% of shipment files are in Sila by 2035, and 78% of eligible import files pay KD 4.
2. **KPA or the terminals designate Sila's port community system in 2029.** Then 85% of sea delivery orders (KD 4) and 75% of gate appointments run through Sila by 2035.
3. **Sila wins the single-window front-end role at the core decision**, at 45% of a KD 8 fee, while the platform team stays at 60 or fewer.

### Three biggest risks
1. **No fast lane.** KGAC builds pre-arrival inside MicroClear and the free government links (Saudi–Kuwait, the GCC platform), or with Maqta. Sila stays in Conservative or Base: no break-even, burning KD 1.6–2.0m a year.
2. **Cost ahead of revenue.** Team size and fixed overheads move the result more than any price. A team 20% larger costs KD 2.5–3.6m of NPV.
3. **The core goes elsewhere or on poor terms.** GCS gets an extension, or a rival consortium wins (ICS/Agility Global, Elm/Tabadul, Maqta, Webb Fontaine, CrimsonLogic). Or the fee settles at the Gulf norm: at 40% of KD 6, the window role loses KD 7.8–9.5m of NPV.

The unpublished declaration count is the largest unknown. Report 2's low and high counts move the Aggressive NPV at 12% from −KD 24.6m to −KD 9.1m.

### Recommendation

**Pricing**
- Keep the Broker Desk and Sila for Customs free.
- Earn first from company plans (KD 600 a year) and premium broker seats. Publish a KWD exception price list.
- Charge the importer fast-lane fee only on lanes where release is measurably faster: KD 3, rising to KD 4 once Sila is accredited. The broker collects it and keeps 20%.
- Charge KD 3 for an electronic delivery order, collected through the shipping agent.
- Sell appointments only with a terminal partner, which keeps 40% of the fee.
- Charge nothing to exporters abroad, assume no KGAC money before 2031, and add no payment surcharges (KNET forbids them).

**Sequencing**
- **Gate 1 (end-2028).** Spend no more than KD 3–4m with 34–38 people. Proceed only with a signed KGAC pilot that commits a fast lane, and a written path to accreditation. 06 §5 already plans to "consider a requirement later".
- **Gate 2 (2029).** Build the port community system only after KPA or a terminal designates Sila.
- **Core.** Bid for the window, not the engine, and only if Sila's take is at least KD 4.5 per declaration and a sponsor shares the KD 8.5m build. Do not bid as prime operator at Gulf fees: the prime breaks even only at KD 14–24 per declaration.
- **Before raising beyond seed,** get KGAC's declaration counts, and plan a second market on the same platform from 2030 (§9).

**Funding.** Kuwait alone cannot carry venture pricing: even Aggressive is worth 0.4–0.5× its peak funding in 2035. Raise a seed of KD 2–3m ($6.5–10m) to reach Gate 1. Fund anything beyond it as strategic or national infrastructure, through a Kuwaiti group, a bank or a sovereign investor, or on the back of a regional plan.

---

## 2. Kuwait market: volumes and addressable pools

### 2.1 The trade picture

| Fact | Value | Source | Conf. |
|---|---|---|---|
| Imports, 2024 | KD 11.69bn ($38.0bn) | CSB via [Al-Rai, 18 Mar 2025](https://www.alraimedia.com/article/1721254) | H |
| Imports, 2025 | ≈ KD 13.0bn (estimate: KD 11.86bn Jan–Nov plus about KD 1.15bn for Dec) | CSB via [Times Kuwait](https://timeskuwait.com/kuwait-trade-surplus-falls-28-8-percent-to-7-8-billion-dinars-in-11-months/) | M |
| Imports, Q1 2026 | −12.3% year on year after Hormuz closed (28 Feb 2026) | CSB via [International Finance](https://internationalfinance.com/trading/kuwaits-q1-2026-trade-exchange-falls-to-7-2-billion-dinars-says-government-data/) | H |
| Hormuz in Sep 2026 | About 7 vessels a day, against about 150 before the war | note 14 §0.1 | H |
| Container throughput, 2024 | 895,963 TEU (Shuwaikh 613k, Shuaiba 283k) | [KPA](https://www.kpa.gov.kw/en/shuwaikh-port); note 14 §2.1 | H |
| Air cargo imports, 2024 | 189.5k t | CSB via [Al-Rai](https://www.alraimedia.com/article/1745069) | H |
| Units GCS inspects | About 1m imported trucks and TEUs a year; 150k exported (2019) | [GCS 2019 deck](https://www.transportevents.com/presentations/kuwait2019/agility-gcs.pdf) | M |
| National declaration count | **Not published** by KGAC, GCS or CSB | R2 row 13 | — |
| Express and immediate-settlement declarations | Filed by "direct automated system linkage", not by brokers | Instruction 50/2003 Art. 17 (2018), note 14 §1.3 | H |
| GCC and Saudi pre-arrival data | GCC customs link live 2 Jan 2026; Saudi–Kuwait land link due end-2026; GCC central platform contracted to Malomatia (Jul 2025) | note 14 §1.5 | H |
| Shipping agents approved by KPA | 14 (including Maersk and MSC) | note 14 §2.3 | H |
| Licensed brokers, active importers | Not published. Estimates: 300–800 broker offices; 2.5k–20k active import licences | R2 §3 item 7, row 35 | L |

### 2.2 Volumes used in the model (normal year, thousands)

| Volume | Conservative (report 2 low) | Base and Aggressive (report 2 base) | Source or derivation | Conf. |
|---|---:|---:|---|---|
| Import declarations: sea / air / land | 155 / 140 / 130 | 215 / 250 / 190 | R2 §2, triangulated from TEU, air tonnage and truck counts | L |
| Export, re-export and transit declarations | 70 | 115 | R2 §2 | L |
| Share of formal air filed through brokers | 55% | 55% | Estimate. Couriers and immediate settlement use direct linkage (note 14 §1.3); critic 2's 50–60% until KGAC gives a split | L |
| Brokered import shipment files ((sea + 55% of air + land) × 90% with a full document set) | 326 | 488 | Derived | L |
| Import files eligible for a paid fast lane (excludes GCC-origin land, about 30% of land, whose data reaches KGAC free) | 291 | 437 | Derived; note 14 §1.5 | L |
| Export files (free) | 65 | 105 | R2 §2 | L |
| Declarations a national window would charge (brokered imports + exports) | 432 | 657.5 | Derived | L |
| Sea delivery orders | 155 | 215 | R2 §2 | L |
| Gate and truck appointments | 400 | 550 | R3 §5.2 | L |
| Bank and insurer document sets | 60 | 75 | R3 §5.2: NBK has 22k transactions at a 30% share ([NBK](https://www.nbk.com/dam/jcr:0509ded8-19f6-4725-9f49-b56ac0c0dc61/NBKFeesStructure.pdf); note 14 §6) | L |
| Sea bills of lading | 170 | 220 | R3 §4 | L |
| Agency permits | 150 | 250 | R3 §5.2 | L |
| Non-broker participant firms | 800 | 1,500 | R3 §5.2 | L |
| Active importers (company-plan base) | 2,000 | 3,000 | Estimate from MOCI licence issuance (R2 row 35) | L |
| Broker offices | 300 | 500 | R2 §3 item 7 | L |

**Volume index** (normal year 2024–25 = 1.00):
- Conservative: 0.80 (2027), 0.90 (2028), 0.95 (2029), then +1.5% a year.
- Base: 0.85, 0.95, then +2.0% a year.
- Aggressive: 0.90, 1.00, then +3.0% a year.

The 2027 dip reflects Hormuz (R2 §2 crisis adjustment). Base growth is below the IMF's pre-crisis non-oil anchor of about 3%, and Aggressive equals it ([IMF PR 26/061](https://www.imf.org/en/news/articles/2026/02/23/pr-26061-kuwait-imf-executive-board-concludes-2025-article-iv-consultation), H). Mubarak Al-Kabeer port adds no throughput before about 2030 (note 14 §2.1), and some Kuwait-bound cargo may now be cleared at Saudi first points of entry (note 14 open question 14). All counts are estimates. **KGAC's declaration count is the single largest gap in the model.**

### 2.3 Where the money sits today, and what Sila can reach

| Pool | KD m a year | Who earns it | Source | Conf. |
|---|---:|---|---|---|
| Customs brokers' fees | 13–44 | 300–800 broker offices | Estimate: 215k sea declarations × KD 30–100, plus 442k air, land and export × KD 15–50 (R2 row 48) | L |
| GCS (Global Clearing House Systems) revenue | 70.0 (2024), 77.7 (2025) | GCS/Makhazen | MRC + GCH combined revenue (KD 89.0m, 98.8m) less MRC net sales (KD 19.1m, 21.1m): [Makhazen AR 2025](https://makhazen.com/wp-content/uploads/2026/05/Makhazen-Annual-Report-2025-English.pdf) note 3; MarketScreener (R3 §1). GCS describes itself as "customs operations and digitization services, as well as stevedoring and port services" (AR p.23) | M |
| of which trader-paid handling fees | ≈ 10 (2015) | GCS; KGAC takes 5% | KGAC expected about KD 0.5m a year from its 5% ([Kuwait Times, 7 Dec 2015](https://kuwaittimes.com/customs-collects-5-handling-gees/)) | M |
| Shipping agents' delivery-order fees | ≈ 8.8 | 14 agents | KD 40 per DO × about 220k ([RCL 2023](https://www.rclgroup.com/pdf/Surcharge/LocSurcharge-KW-Imp-20231208.pdf); [Emirates Line](https://www.emiratesline.com/our-offices/kuwait/)) | H tariff, L pool |
| Manifest automation charge | ≈ 2.9 | Agents (recipient unknown) | KD 13 per DO × about 220k (same sources) | H tariff, L pool |
| Demurrage and detention | Not sized | Carriers | 5 free days, then KD 10–20 per box per day, rising to KD 40–80 after day 21 ([Maersk](https://www.maersk.com/local-information/west-central-asia/kuwait/import)) | H |
| **Sila stages 1–3 at Sila's Base prices, 100% capture** | **5.9** | — | §3 prices × §2.2 volumes: fast-lane fee 1.31, company plans 1.80, premium seats 0.54, delivery orders 0.65, appointments 0.55 (gross), subscriptions 0.38, air release 0.21, bank 0.15, KGAC fee 0.15, eBL 0.11, exceptions 0.05 | Estimate |
| **Core fee pool at KD 6 per declaration** | **5.3** | Shared: state, engine operator, window operator | 657.5k × KD 6, 250k permits × KD 2, 220k manifests × KD 4 | Estimate |
| For scale: what CargoX keeps from Egypt | ≈ 4.6 (2024) | CargoX | About $15m on about 425k filings, from audited accounts (notes 02 §1.7; R1 §3) | M |

**Reading.** The large Kuwaiti pools belong to people who do physical or licensed work: brokers, shipping agents and GCS's yards and port operations. The purely digital pools that Sila can price are about **KD 11m a year in total** (KD 5.9m for stages 1–3 plus a KD 5.3m core fee pool shared with others). Sila's Aggressive case reaches KD 7.1m of it.

---

## 3. Pricing: Sila's price list against the CargoX anchor

Prices are nominal. Approved fees stay flat; Sila's own list prices rise 2% a year from 2032.

| Stream (stage) | Payer | Sila price: Cons / Base / Aggr | CargoX anchor | Kuwait or Gulf anchor | Decision needed | Starts (C / B / A) |
|---|---|---|---|---|---|---|
| Broker Desk, every core flow (1) | Broker | Free | Basic plan free for up to 10 users, every flow including Egypt ACI (help 398308; R1 §1E) (H) | — | None | 2027 |
| Sila for Customs: verify, look-up, integrity brief (1) | KGAC | Free | — | — | None | 2027 |
| Exporter verification (1) | Exporter abroad | Free (05 §4; 06 §4) | USD 15, then USD 10 a year (price list; R1 §1F) (H) | — | None | 2027 |
| Premium broker seats: SSO, multi-branch, API, bulk export (1) | Large brokerage | KD 10 / 15 / 15 per seat-month × 6 seats, on 10% / 15% / 20% of Desk offices | Standard plan is per user; price not public (R1 §1E) | — | None | 2028 |
| Company plan: importer or forwarder workspace, history, analytics (1) | Company | KD 600 a year | Same | — | None | 2028 |
| Exception fees: manual handling, paper (1) | Requester | KD 30 per document, on 0.3% of files | USD 100 per manual document = KD 30.8 (R1 §1F) (H) | — | None | 2028 |
| **Importer fast-lane file fee (2)** | Importer, collected by the broker, who keeps 20% | — / **KD 3** / **KD 4** | 7 documents × USD 3 = KD 6.5; Egypt ACI USD 175 = KD 54, mandated, mostly state revenue; UAE MPCI USD 0.6–2 with competing providers (R1 §1A, §1C) (H) | One day of demurrage after free time: KD 10–20 per box ([Maersk](https://www.maersk.com/local-information/west-central-asia/kuwait/import)) (H); DHL clearance processing KD 4 ([DHL](https://mydhl.express.dhl/kw/ar/ship/customs-services.html)) (H) | KGAC pilot with a fast lane (B); accreditation (A) | — / 2030 / 2029 |
| Bank and insurer verification (2) | Bank | KD 1.5 / 2 / 3 per set | No published bank price (R1 §6.10) | NBK discrepancy fee KD 30 (H); Komgo verifies free ([Komgo](https://komgo.io/info/verification)); KFH QR-verifies its own LCs (note 14 §6) | A bank design partner; CBK outsourcing approval (note 13 §7.1) | 2031 / 2030 / 2029 |
| KGAC desk and analytics fee (2) | KGAC | 0 / KD 0.15m / KD 0.3m a year | — | KenTrade budget about KD 2.3m (R3 §2) | Tender under Public Tenders Law 49/2016 (note 13 §8.3) | — / 2031 / 2031 |
| Electronic delivery order, sea (3) | Consignee, collected through the agent | KD 3 / 3 / 4 | — | Dubai digital DO AED 100 = KD 8.4, mandated ([ISS](https://iss-globalforwarding.com/ddo-charges-trade/)); FASAH about KD 0.7 (R3); agents charge KD 40 per DO today | Willing agents (C, B); KPA designation (A) | 2031 / 2030 / 2030 |
| Air cargo release (3) | Ground handler or forwarder | — / KD 1.5 / 1.5 | — | ATLP air pick-up appointment AED 27 = KD 2.3 ([ATLP](https://www.atlp.ae/en/services-landing/air-services/cargo-pick-import)) (H) | Ground handler (B); designation (A) | — / 2031 / 2030 |
| Gate or truck appointment (3) | Trucker or forwarder; terminal keeps 40% | — / KD 1 / KD 1 | — | ATLP KD 2.3; Portbase about KD 0.13 ([Portbase](https://www.portbase.com/jaarberichten/jaarbericht-2024/)) | A terminal partner (B); designation (A) | — / 2031 / 2030 |
| eBL receipt and surrender (3) | Consignee | KD 0.5 | USD 15 at first transfer; free until end-2026 (R1 §1A–1B) (H) | Carrier platforms are free to receivers (note 12 §3) | None | 2029 |
| Participant subscription (3) | Agents, forwarders, truckers | KD 250 a year | — | Kenya USD 50 a year; Portbase €249.50 connection (R3) | None | 2031 / 2030 / 2029 |
| Payment convenience | — | **Removed** | Card +4% (R1 §1G) | KNET merchant terms forbid surcharging (note 14 §5.2) (H) | — | — |
| Window role in the national single window (4) | Declarant, through the national fee | — / option: 40% of KD 6 / **45% of KD 8** per declaration and of KD 2 per permit | Egypt: CargoX keeps about 19% of a state-set ticket (R1 §2) | Bahrain BHD 8 = KD 6.5 ([Bahrain](https://www.bahrain.bh/wps/portal/en/BNP/ServicesCatalogue/GSX-UI-PServiceDetails?psID=1318)); Kenya USD 10 = KD 3.1 ([KenTrade](https://www.kentrade.go.ke/wp-content/uploads/2020/01/what-you-should-know-about-new-tariifs.pdf)); Saudi 0.15% of CIF, KD 1.2–41 ([Arab News](https://www.arabnews.com/node/2570542/amp)) | Core award | — / — / 2034 |

**Why payers would accept these prices.** Each price sits below the cost it removes, and none is forced on anyone before they see the gain (05 §6).
- **Importers.** The fast-lane fee (KD 3–4) is less than one day of demurrage on one 20' box (KD 10). One container released 10 days late costs KD 320 (R2 §2). The fee applies only on lanes where release is measurably faster (06 §5). The broker collects it and keeps 20%, so brokers gain from it instead of absorbing it (critiques 1 and 2).
- **Shipping agents.** A KD 3–4 electronic DO is small next to the KD 40 the agent already charges per DO. The consignee pays it through the agent.
- **Banks.** KD 2–3 per checked set is a fraction of one KD 30 discrepancy fee.
- **The core.** A KD 8 national fee sits between Bahrain (KD 6.5) and Saudi Arabia's capped ad valorem fee. It should replace part of today's KD 13 manifest-automation charge rather than add to it, so traders pay about the same in total.

**What one sea import shipment pays in Aggressive, 2035:**

| Item | KD |
|---|---:|
| Fast-lane file fee | 4 |
| Electronic DO | 4 |
| Gate appointment | 1 |
| National single-window fee (Sila keeps KD 3.6 of it) | 8 |
| **Total through Sila** | **17** |

That compares with KD 40 + 13 + 2 in agent DO, manifest and port-automation charges today, plus the broker's fee.

---

## 4. Scenarios: share ramps and revenue build

### 4.1 Scenario definitions

| Driver | Conservative | Base | Aggressive |
|---|---|---|---|
| Government decisions | None | KGAC pilot signed 2028 (unpaid MoU); paid fast lane on pilot lanes from 2030; a small KGAC analytics fee from 2031 | KGAC accredits Sila as the first pre-arrival channel (2029); KPA designates Sila's port community system (2029); core: the window role (award 2031, live 2034, 10-year term) |
| Volumes | Report 2 low | Report 2 base | Report 2 base, faster growth |
| Shipment files in Sila, 2031 / 2035 | 16% / 28% | 25% / 45% | 55% / 88% |
| Eligible import files paying the fast-lane fee, 2031 / 2035 | 0 / 0 | 18% / 35% | 50% / 78% |
| Flow | Voluntary e-DOs only | Willing agents, one terminal partner | Designated port community system |
| Platform team (year-end) 2027 / 2029 / 2031 / 2035 | 22 / 34 / 20 / 20 | 28 / 38 / 42 / 44 | 30 / 46 / 56 / 60 |
| Non-people costs | R4 low; go-to-market ×0.6; port integration ×0.3 | R4 base, with hosting and go-to-market at R4 low and port integration at R4 low | R4 base |
| Probability (§4.4) | 45% | 35% | 20% |

**The hire-to-revenue gate.** No scenario grows past 50 people before a paid fast lane is signed.
- Conservative misses the gate at end-2029. Its team is frozen in 2030 and cut to a 20-person core in 2031.
- Base meets the gate in 2030 but holds about 44 people, because its revenue never justifies more.
- Aggressive meets the gate in 2029 and grows to 60 for the port community system. The window team is separate.

### 4.2 Share ramps (% of the relevant market)

| Metric | Scenario | 2027 | 2028 | 2029 | 2030 | 2031 | 2035 |
|---|---|---:|---:|---:|---:|---:|---:|
| Shipment files prepared in Sila (imports and exports) | C | 2 | 6 | 10 | 13 | 16 | 28 |
| | B | 3 | 9 | 15 | 20 | 25 | 45 |
| | A | 4 | 14 | 28 | 42 | 55 | 88 |
| Eligible Sila import files paying the fast-lane fee | C | 0 | 0 | 0 | 0 | 0 | 0 |
| | B | 0 | 0 | 0 | 10 | 18 | 35 |
| | A | 0 | 0 | 10 | 30 | 50 | 78 |
| Broker offices on the Desk | C / B / A | 3 / 5 / 6 | 10 / 15 / 20 | 16 / 25 / 38 | 20 / 32 / 52 | 24 / 38 / 64 | 40 / 60 / 86 |
| Importers on a company plan | C / B / A | 0 / 0 / 0 | 1 / 1 / 2 | 2 / 3 / 5 | 4 / 6 / 9 | 6 / 9 / 13 | 10 / 16 / 25 |
| Bank and insurer sets checked | C / B / A | 0 | 0 | 0 / 0 / 5 | 0 / 5 / 12 | 5 / 12 / 20 | 20 / 30 / 45 |
| Sea delivery orders in Sila | C / B / A | 0 | 0 | 0 | 0 / 5 / 25 | 3 / 15 / 50 | 15 / 45 / 85 |
| Air releases | C / B / A | 0 | 0 | 0 | 0 / 0 / 10 | 0 / 5 / 30 | 0 / 25 / 65 |
| Gate and truck appointments | C / B / A | 0 | 0 | 0 | 0 / 0 / 10 | 0 / 5 / 30 | 0 / 30 / 75 |
| eBL share of Kuwait-bound bills of lading | C, B / A | 2 / 2 | 3 / 4 | 5 / 6 | 7 / 9 | 9 / 12 | 20 / 25 |
| Sila's share of those eBLs (as receiving node) | C / B / A | 0 | 5 / 10 / 10 | 10 / 15 / 20 | 15 / 20 / 25 | 18 / 25 / 30 | 20 / 30 / 40 |
| Non-broker firms subscribed | C / B / A | 0 | 0 | 0 / 0 / 5 | 0 / 5 / 15 | 2 / 10 / 30 | 10 / 30 / 65 |
| Declarations through the window | A | 0 | 0 | 0 | 0 | 0 | 100 (2034: 60) |

Basis:
- **Base file shares** follow critic 1's no-mandate range: 20–25% in 2031 and 40–45% in 2035. The 2028 and 2029 values (9% and 15%) are below critic 2's caps of 10% and 25%. Large forwarders integrate through their own systems: DSV runs CargoWise and moves to its in-house Tango from 2027 (note 14 §7.2). Reaching them needs a CargoWise connector, which is stage 2 work.
- **Base paying shares** stay within both critics' 25–40%.
- **Aggressive shares** need accreditation and designation; they are the reason the case has a 20% weight.
- **eBL shares** follow critic 2: 15–25% of bills electronic by 2035 and Sila at most 40% of them. No Kuwaiti bank accepts eBLs, and Maritime Commercial Law Arts 176–178 do not yet make a negotiable eBL safe (notes 13 §0, 14 §6).

### 4.3 Revenue build by stream and year

Units × price. The tables are generated from unrounded values, so subtotals add up.

#### Conservative

| Units | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Volume index | 0.800 | 0.900 | 0.950 | 0.964 | 0.979 | 1.008 | 1.039 | 1.119 |
| Shipment files in Sila (k) | 6 | 21 | 37 | 49 | 61 | 87 | 114 | 122 |
| Bank and insurer sets checked (k) | 0 | 0 | 0 | 0 | 2.9 | 7.3 | 12.5 | 13.4 |
| Electronic delivery orders (k) | 0 | 0 | 0 | 0 | 4.6 | 12.5 | 24.2 | 26.0 |
| Company plans (number) | 0 | 20 | 40 | 80 | 120 | 160 | 200 | 200 |

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| S1 premium broker seats | 0 | 2 | 3 | 4 | 5 | 7 | 9 | 10 |
| S1 company plans | 0 | 12 | 24 | 48 | 72 | 100 | 130 | 143 |
| S1 exception fees | 0 | 2 | 3 | 4 | 6 | 8 | 11 | 13 |
| S2 bank and insurer verification | 0 | 0 | 0 | 0 | 4 | 11 | 20 | 24 |
| S3 electronic delivery orders, sea | 0 | 0 | 0 | 0 | 14 | 38 | 72 | 78 |
| S3 eBL receipt and surrender | 0 | 0 | 0 | 1 | 1 | 2 | 4 | 5 |
| S3 participant subscriptions | 0 | 0 | 0 | 0 | 4 | 12 | 22 | 24 |
| **Total revenue** | **0** | **16** | **31** | **58** | **106** | **179** | **268** | **297** |
| of which needs a government decision | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

#### Base

| Units | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Volume index | 0.850 | 0.950 | 0.969 | 0.988 | 1.008 | 1.049 | 1.091 | 1.205 |
| Shipment files in Sila (k) | 15 | 51 | 86 | 117 | 150 | 218 | 291 | 322 |
| Paid fast-lane files (k) | 0 | 0 | 0 | 8.6 | 19.8 | 44.9 | 75.1 | 82.9 |
| Bank and insurer sets checked (k) | 0 | 0 | 0 | 3.7 | 9.1 | 17.3 | 24.6 | 27.1 |
| Electronic delivery orders (k) | 0 | 0 | 0 | 10.6 | 32.5 | 67.7 | 105.6 | 116.6 |
| Air releases (k) | 0 | 0 | 0 | 0 | 6.9 | 21.6 | 37.5 | 41.4 |
| Gate and truck appointments (k) | 0 | 0 | 0 | 0 | 27.7 | 103.8 | 180.1 | 198.8 |
| eBLs received (k) | 0 | 0 | 1.6 | 3.0 | 5.0 | 9.7 | 14.4 | 15.9 |
| Company plans (number) | 0 | 30 | 90 | 180 | 270 | 390 | 480 | 480 |
| Subscribed participant firms (number) | 0 | 0 | 0 | 75 | 150 | 300 | 450 | 450 |

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| S1 premium broker seats | 0 | 12 | 20 | 26 | 31 | 42 | 53 | 58 |
| S1 company plans | 0 | 18 | 54 | 108 | 162 | 243 | 312 | 344 |
| S1 exception fees | 0 | 5 | 8 | 11 | 13 | 20 | 28 | 35 |
| S2 importer fast-lane file fee (net of the broker's 20%) | 0 | 0 | 0 | 21 | 48 | 108 | 180 | 199 |
| S2 bank and insurer verification | 0 | 0 | 0 | 7 | 18 | 36 | 53 | 65 |
| S2 KGAC desk and analytics fee | 0 | 0 | 0 | 0 | 150 | 150 | 150 | 150 |
| S3 electronic delivery orders, sea | 0 | 0 | 0 | 32 | 98 | 203 | 317 | 350 |
| S3 air cargo release | 0 | 0 | 0 | 0 | 10 | 32 | 56 | 62 |
| S3 gate and truck appointments (net of the terminal's 40%) | 0 | 0 | 0 | 0 | 17 | 62 | 108 | 119 |
| S3 eBL receipt and surrender | 0 | 0 | 1 | 2 | 2 | 5 | 8 | 10 |
| S3 participant subscriptions | 0 | 0 | 0 | 19 | 38 | 78 | 122 | 134 |
| **Total revenue** | **0** | **35** | **83** | **225** | **587** | **981** | **1,387** | **1,526** |
| of which needs a government decision | 0 | 0 | 0 | 21 | 198 | 258 | 330 | 349 |

Worked check, 2035 fast-lane fee: 436.9k eligible files × 1.091 volume index × 45% in Sila × 35% paying × KD 3 × 0.8 (net of the broker's share) = KD 180k.

#### Aggressive

| Units | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Volume index | 0.900 | 1.000 | 1.030 | 1.061 | 1.093 | 1.159 | 1.230 | 1.426 |
| Shipment files in Sila (k) | 21 | 83 | 171 | 264 | 357 | 516 | 642 | 744 |
| Paid fast-lane files (k) | 0 | 0 | 12.6 | 58.4 | 131.3 | 258.3 | 368.9 | 427.6 |
| Bank and insurer sets checked (k) | 0 | 0 | 3.9 | 9.5 | 16.4 | 28.7 | 41.5 | 48.1 |
| Electronic delivery orders (k) | 0 | 0 | 0 | 57.0 | 117.5 | 186.9 | 224.8 | 260.6 |
| Air releases (k) | 0 | 0 | 0 | 14.6 | 45.1 | 87.7 | 109.9 | 127.4 |
| Gate and truck appointments (k) | 0 | 0 | 0 | 58.3 | 180.3 | 369.8 | 507.3 | 588.1 |
| eBLs received (k) | 0 | 0 | 2.7 | 5.3 | 8.7 | 18.4 | 27.1 | 31.4 |
| Declarations through the window (k) | 0 | 0 | 0 | 0 | 0 | 0 | 808.6 | 937.4 |
| Company plans (number) | 0 | 60 | 150 | 270 | 390 | 570 | 750 | 750 |
| Subscribed participant firms (number) | 0 | 0 | 75 | 225 | 450 | 825 | 975 | 975 |

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| S1 premium broker seats | 0 | 22 | 41 | 56 | 69 | 88 | 101 | 111 |
| S1 company plans | 0 | 36 | 90 | 162 | 234 | 356 | 487 | 538 |
| S1 exception fees | 0 | 7 | 15 | 24 | 32 | 48 | 63 | 80 |
| S2 importer fast-lane file fee (net of the broker's 20%) | 0 | 0 | 40 | 187 | 420 | 827 | 1,180 | 1,368 |
| S2 bank and insurer verification | 0 | 0 | 12 | 29 | 49 | 90 | 135 | 173 |
| S2 KGAC desk and analytics fee | 0 | 0 | 0 | 0 | 300 | 300 | 300 | 300 |
| S3 electronic delivery orders, sea | 0 | 0 | 0 | 228 | 470 | 748 | 899 | 1,042 |
| S3 air cargo release | 0 | 0 | 0 | 22 | 68 | 132 | 165 | 191 |
| S3 gate and truck appointments (net of the terminal's 40%) | 0 | 0 | 0 | 35 | 108 | 222 | 304 | 353 |
| S3 eBL receipt and surrender | 0 | 0 | 1 | 3 | 4 | 10 | 15 | 19 |
| S3 participant subscriptions | 0 | 0 | 19 | 56 | 112 | 215 | 264 | 291 |
| S4 window role: share of declaration fees | 0 | 0 | 0 | 0 | 0 | 0 | 2,911 | 3,375 |
| S4 window role: share of permit fees | 0 | 0 | 0 | 0 | 0 | 0 | 277 | 321 |
| **Total revenue** | **0** | **65** | **218** | **801** | **1,867** | **3,033** | **7,100** | **8,162** |
| of which needs a government decision | 0 | 0 | 40 | 472 | 1,366 | 2,228 | 6,037 | 6,950 |

Worked check, 2035 window: 657.5k declarations × 1.230 × KD 8 × 45% = KD 2,911k.

### 4.4 Dependence on decisions, the revenue floor and probability weights

**Tags.** Every line is tagged by what it needs:
- **No decision:** company plans, seats, exception fees, eBL, subscriptions.
- **A commercial partner:** a bank; willing shipping agents; one terminal (Base and Conservative flow lines).
- **A government decision:** the KGAC fast lane or accreditation, a KGAC contract, KPA designation (Aggressive flow lines), or the core award.

| KD m | 2031: no decision / partner / government | 2035: no decision / partner / government | Government share, 2035 |
|---|---|---|---:|
| Conservative | 0.09 / 0.02 / 0 | 0.18 / 0.09 / 0 | 0% |
| Base | 0.25 / 0.14 / 0.20 | 0.52 / 0.53 / 0.33 | 24% |
| Aggressive | 0.45 / 0.05 / 1.37 | 0.93 / 0.13 / 6.04 | 85% |

**The floor that needs no government decision is about KD 0.4m in 2031 and KD 1.05m in 2035** (Base, no-decision plus partner lines).

**Scenario probabilities** (estimates, L):
- P(KGAC signs a pilot with a paid fast lane by 2030) ≈ 55%, within critic 1's 40–60%. So Conservative ≈ 45%.
- P(KPA or terminal designation, together with the window role, given the pilot) ≈ 35%, within critic 1's 30–40% for designation. So Aggressive ≈ 0.55 × 0.35 ≈ 20%.
- Base takes the remaining 35%.

The weights imply P(window role) ≈ 20% from Aggressive plus 35% × 25% from the Base option (§6.4), about 29% in all. That is inside critic 2's 25–40% for a front-end role in the winning consortium.

---

## 5. Costs, headcount, EBITDA and cash

### 5.1 Cost assumptions

| Item | Value | Source | Conf. |
|---|---|---|---|
| Cost engine | R4's function-by-function model (salaries, PIFSS, end-of-service, permits, per-head, office, hosting, SOC, HSMs, PACI, TSA, data, ISO, pen tests, NCSC, insurance, legal, go-to-market, port integration), run every year to 2050 from year-end headcount | R4 `costmodel.py` | M |
| Headcount mix | R4's function mix for each year (2031 mix after) applied to each scenario's total | R4 §2.1 | M |
| Salaries | R4 blended monthly pay (engineering KD 1,750, operations KD 1,000, government relations KD 3,500 …); Aggressive ×1.05 | Paylab; CSB via AGBI (R4 §2.2) | M–L |
| Kuwaiti retention premium | +12% on the Kuwaiti share of pay; +8 percentage points of attrition on the Kuwaiti share | Estimate (critic 2) | L |
| End-of-service accrual | 4.8% of pay to 2031; 6.5% after, as tenure passes five years | Law 6/2010 Art. 51 (R4 §2.3); 6.5% is an estimate | M |
| AI document reading | USD 0.40 per file | R4 §3.2 | M |
| Stage-4 bid | Base KD 1.0m (2029–31), Aggressive KD 1.2m: Sila's share of a consortium bid with advisers | Estimate (critic 1 asked KD 1.5–3m for a prime bid) | L |
| Window role | Capex KD 8.5m (45/45/10% over three years); running cost KD 1.8m a year in 2031 money, +3% a year; performance bond KD 2m, 75% cash-backed (KD 1.5m), posted at award and released after the term; about 29 operations staff | Estimate. Running cost: 30 FTE × KD 36k + KD 0.4m hosting and security + KD 0.3m agency-integration upkeep. Comparable: KenTrade's single-window budget of about KD 2.3m (R3 §2) | L |
| Receivables | 150 days on KGAC fees; 120 days on the window share paid by the consortium | Estimate (critics 1 and 2) | L |
| Taxes | Zakat 1% and KFAS 1% on profit; the draft 15% Business Profits Tax after an assumed KDIPA holiday to 2036; losses carried forward. No scenario pays tax, because none makes a cumulative profit | note 13 §8.1; [Middle East Briefing](https://www.middleeastbriefing.com/news/kuwait-proposes-15-cit-in-2025-amid-phased-tax-reform) | M |

### 5.2 Cost lines, EBITDA and cash by scenario (KD thousand)

#### Conservative

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| People | 528 | 905 | 1,105 | 1,167 | 964 | 797 | 845 | 977 |
| Office | 26 | 45 | 55 | 59 | 47 | 37 | 39 | 45 |
| Kuwait hosting, SOC, HSMs | 92 | 123 | 195 | 279 | 375 | 398 | 422 | 489 |
| Trust and data services (incl. AI) | 25 | 33 | 47 | 63 | 80 | 87 | 95 | 109 |
| Compliance, insurance, corporate | 82 | 98 | 129 | 177 | 177 | 188 | 199 | 231 |
| Go-to-market (incl. field operations) | 76 | 121 | 164 | 191 | 196 | 208 | 221 | 256 |
| Port integrations and stage-4 bid | 0 | 15 | 180 | 275 | 45 | 48 | 51 | 59 |
| **Total cost** | **829** | **1,339** | **1,874** | **2,211** | **1,883** | **1,762** | **1,871** | **2,166** |
| **EBITDA** | **−829** | **−1,323** | **−1,843** | **−2,153** | **−1,777** | **−1,583** | **−1,603** | **−1,869** |
| Cumulative cash (from Q4 2026) | −909 | −2,232 | −4,075 | −6,228 | −8,006 | −11,159 | −14,353 | −23,149 |
| Headcount (year-end) | 22 | 30 | 34 | 34 | 20 | 20 | 20 | 20 |

#### Base

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| People | 673 | 1,063 | 1,241 | 1,348 | 1,440 | 1,604 | 1,721 | 2,034 |
| Office | 33 | 54 | 62 | 67 | 71 | 80 | 86 | 101 |
| Kuwait hosting, SOC, HSMs | 130 | 150 | 234 | 330 | 438 | 465 | 493 | 571 |
| Trust and data services (incl. AI) | 47 | 52 | 75 | 98 | 123 | 138 | 154 | 177 |
| Compliance, insurance, corporate | 125 | 170 | 226 | 325 | 322 | 342 | 363 | 421 |
| Go-to-market (incl. field operations) | 124 | 199 | 268 | 313 | 328 | 348 | 369 | 428 |
| Port integrations and stage-4 bid | 0 | 50 | 500 | 650 | 450 | 159 | 169 | 196 |
| **Total cost** | **1,131** | **1,739** | **2,607** | **3,131** | **3,172** | **3,136** | **3,355** | **3,928** |
| **EBITDA** | **−1,131** | **−1,704** | **−2,524** | **−2,907** | **−2,586** | **−2,155** | **−1,968** | **−2,402** |
| Free cash flow (after the KGAC receivable lag) | −1,131 | −1,704 | −2,524 | −2,907 | −2,647 | −2,155 | −1,968 | −2,402 |
| Cumulative cash (from Q4 2026) | −1,231 | −2,935 | −5,459 | −8,366 | −11,013 | −15,421 | −19,447 | −30,543 |
| Headcount (year-end) | 28 | 34 | 38 | 40 | 42 | 44 | 44 | 45 |

#### Aggressive

| KD thousand | 2027 | 2028 | 2029 | 2030 | 2031 | 2033 | 2035 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| People | 800 | 1,276 | 1,557 | 1,791 | 2,007 | 2,363 | 2,533 | 3,109 |
| Office | 36 | 59 | 73 | 85 | 93 | 108 | 117 | 141 |
| Kuwait hosting, SOC, HSMs | 166 | 210 | 354 | 498 | 642 | 681 | 723 | 838 |
| Trust and data services (incl. AI) | 53 | 65 | 98 | 133 | 169 | 196 | 220 | 255 |
| Compliance, insurance, corporate | 125 | 170 | 226 | 325 | 322 | 342 | 363 | 421 |
| Go-to-market (incl. field operations) | 214 | 363 | 488 | 572 | 602 | 639 | 678 | 785 |
| Port integrations and stage-4 bid | 0 | 100 | 800 | 1,000 | 600 | 318 | 338 | 391 |
| **Platform cost (stages 1–3)** | **1,394** | **2,244** | **3,596** | **4,403** | **4,436** | **4,647** | **4,970** | **5,940** |
| Window-role running cost | 0 | 0 | 0 | 0 | 0 | 0 | 2,026 | 2,349 |
| **EBITDA** | **−1,394** | **−2,179** | **−3,378** | **−3,601** | **−2,569** | **−1,614** | **104** | **−127** |
| Window capex and bond cash | 0 | 0 | 0 | 0 | −1,500 | −3,825 | 0 | 0 |
| Free cash flow (after receivable lags) | −1,394 | −2,179 | −3,378 | −3,601 | −4,192 | −5,439 | −334 | −162 |
| Cumulative cash (from Q4 2026) | −1,514 | −3,692 | −7,070 | −10,672 | −14,864 | −26,078 | −28,890 | −29,276 |
| Platform headcount (year-end) | 30 | 38 | 46 | 52 | 56 | 60 | 60 | 63 |
| Window build and operations staff | 0 | 0 | 0 | 0 | 0 | 35 | 29 | 29 |

Window capex in 2032 (not shown) is KD 3.825m; in 2034 it is KD 0.85m.

### 5.3 P&L and cash, 2027–2040 (KD m)

| KD m | 2027 | 2028 | 2029 | 2030 | 2031 | 2032 | 2033 | 2034 | 2035 | 2036 | 2037 | 2038 | 2039 | 2040 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **C** revenue | 0.00 | 0.02 | 0.03 | 0.06 | 0.11 | 0.14 | 0.18 | 0.23 | 0.27 | 0.27 | 0.28 | 0.29 | 0.29 | 0.30 |
| C EBITDA | −0.83 | −1.32 | −1.84 | −2.15 | −1.78 | −1.57 | −1.58 | −1.59 | −1.60 | −1.65 | −1.70 | −1.76 | −1.81 | −1.87 |
| C cumulative cash | −0.9 | −2.2 | −4.1 | −6.2 | −8.0 | −9.6 | −11.2 | −12.7 | −14.4 | −16.0 | −17.7 | −19.5 | −21.3 | −23.1 |
| **B** revenue | 0.00 | 0.03 | 0.08 | 0.22 | 0.59 | 0.77 | 0.98 | 1.20 | 1.39 | 1.41 | 1.44 | 1.47 | 1.50 | 1.53 |
| B EBITDA | −1.13 | −1.70 | −2.52 | −2.91 | −2.59 | −2.25 | −2.16 | −2.06 | −1.97 | −2.04 | −2.12 | −2.22 | −2.32 | −2.40 |
| B cumulative cash | −1.2 | −2.9 | −5.5 | −8.4 | −11.0 | −13.3 | −15.4 | −17.5 | −19.4 | −21.5 | −23.6 | −25.8 | −28.1 | −30.5 |
| **A** revenue | 0.00 | 0.07 | 0.22 | 0.80 | 1.87 | 2.49 | 3.03 | 5.38 | 7.10 | 7.30 | 7.51 | 7.72 | 7.94 | 8.16 |
| A EBITDA | −1.39 | −2.18 | −3.38 | −3.60 | −2.57 | −1.95 | −1.61 | −1.02 | 0.10 | 0.05 | 0.00 | −0.05 | −0.09 | −0.13 |
| A window capex and bond | 0.00 | 0.00 | 0.00 | 0.00 | −1.50 | −3.83 | −3.83 | −0.85 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| A cumulative cash | −1.5 | −3.7 | −7.1 | −10.7 | −14.9 | −20.6 | −26.1 | −28.6 | −28.9 | −28.9 | −28.9 | −29.0 | −29.1 | −29.3 |

Cumulative cash includes stage 0 in Q4 2026: KD 0.08m, 0.10m and 0.12m (R4 §6).

**After 2040.**
- Conservative and Base keep burning, by KD 1.9m and 2.4m a year in 2040, rising with wages.
- Aggressive drifts from +KD 0.10m (2035) to −KD 0.25m (2043): its fees are flat while costs grow 3% a year.
- Aggressive's window term ends in 2043. EBITDA then falls to −KD 1.8m and the KD 1.5m of bond cash comes back in 2044.
- No line runs past its contract term. In the first draft, the core earned past its term (critiques 1–3).

### 5.4 Coverage and unit economics

| | Conservative | Base | Aggressive |
|---|---:|---:|---:|
| Platform revenue ÷ platform cost, 2031 / 2035 | 6% / 14% | 18% / 41% | 42% / 79% |
| Platform cost per shipment file, 2031 / 2035 | KD 30.8 / 16.5 | KD 21.2 / 11.5 | KD 12.4 / 7.7 |
| Platform revenue per shipment file, 2031 / 2035 | KD 1.73 / 2.36 | KD 3.92 / 4.76 | KD 5.24 / 6.09 |
| For comparison: CargoX keeps per mandated Egypt filing | KD 9.5–10.8 (USD 31–35; R1 §2) | | |

### 5.5 Funding

**Gate funding (cumulative cash need).**

| End of | Conservative | Base | Aggressive |
|---|---:|---:|---:|
| 2028 (Gate 1: KGAC pilot and paid fast lane) | KD 2.2m | KD 2.9m | KD 3.7m |
| 2029 (Gate 2: designation; bid ready) | KD 4.1m | KD 5.5m | KD 7.1m |
| 2031 | KD 8.0m | KD 11.0m | KD 14.9m |
| 2035 | KD 14.4m | KD 19.4m | KD 28.9m |

**Aggressive split.** Of the KD 28.9m, KD 18.8m is operating cash losses to 2035 (including stage 0 and receivable lags) and KD 10.0m is the window build (KD 8.5m) and bond cash (KD 1.5m). Over 2031–35 the cumulative need rises by KD 18.2m: KD 10.0m for the window and KD 8.2m of operating losses.

**An illustrative Aggressive raise.** This is a plan, not a forecast. Each round sells 20–25%, an estimate of typical terms.

| Round | Raise | Post-money implied | Founders after |
|---|---:|---:|---:|
| Seed (Q4 2026) | KD 2.0m | KD 10m | 80% |
| Series A (2028) | KD 6.0m | KD 27m | 62% |
| Series B (2030) | KD 10.0m | KD 40m | 47% |
| Series C or strategic (2032) | KD 13.0m | KD 52m | 35% |

- In total, KD 31m ($101m) is raised. Investors hold 8.8%, 12.4%, 18.8% and 25.0%.
- **The B and C rounds cannot be priced on Kuwait alone.** Their post-money values (KD 40–52m) are 2.6–4.5× the Aggressive value at 2035 (KD 11.5–15.5m). Equity per share is not shown, because no share count exists. On these numbers, founders' equity is worth little after investor preferences.
- **The way to fund Kuwait** is a small seed to Gate 1. After that, a strategic or national-infrastructure investor, or a regional plan that values the platform across markets (§9).
- **If Sila took the prime role (§6.4),** a PPP project company with a sponsor holding 75% would carry most of the core capex. Sila's share would be KD 8.6m.

The depth of Kuwait's and the GCC's venture market is unverified: the research web-search budget ran out before it could be checked. This is an open gap.

---

## 6. The concession: what the core stage is worth

### 6.1 Kuwait's precedent: GCS and MicroClear

| Fact | Value | Source | Conf. |
|---|---|---|---|
| Contract | BOT signed 9 Feb 2005 for 25 years, so it ends about Feb 2030 (inferred). At the end the system transfers to KGAC | note 14 §1.1; R3 §1 | H (inferred end date) |
| Who owns what | GCS (operator) sits with Makhazen; ICS (MicroClear software) sits with Agility Global. They are separately listed since 2025 | note 14 §1.1 [I15] | M |
| GCS revenue | About KD 70m (2024) and KD 78m (2025). This bundles inspection yards, handling, K9, training contracts and Shuaiba stevedoring. The pure customs-IT slice is not disclosed | §2.3; Makhazen AR 2025 note 3, p.23 | M |
| Trader-paid handling fees | About KD 10m a year in 2015 (KGAC's 5% share ≈ KD 0.5m), roughly KD 13 per declaration today (estimate) | Kuwait Times 2015 | M / L |
| Guarantees and disputes | KD 30.65m of guarantees. KGAC encashed KD 10.1m in 2007. KD 64.5m Court of Cassation award to GCS (2022), still a receivable with an audit qualification. KD 12.4m "project development fund" ruling against GCS under appeal | Makhazen AR 2025 notes 15, 16, 26; R3 §1 | H |
| Single window today | KGAC already reports a single window inside MicroClear, with 18 integrated agencies (Cabinet Resolution 73/2015) | note 14 §1.5 | H |

**Reading.**
- The default at the end of the BOT is a state-owned MicroClear with an operations-and-maintenance contract. That could come through a GCS bridging extension, which the unpaid award and the guarantees make likely.
- A clean new trader-fee concession by Feb 2030 is unlikely. No successor tender exists, and Public Tenders Law 49/2016 or PPP Law 116/2014 procedures take years.
- **The model therefore assumes no core award in the Base**, an award in 2031 in Aggressive, and an award no earlier than 2032 for the Base option and the prime role.

### 6.2 Comparables

| System | Fee | Revenue | Source | Conf. |
|---|---|---|---|---|
| Bahrain OFOQ | BHD 8 per declaration (KD 6.5) | — | Bahrain service catalogue | H |
| Saudi FASAH (Tabadul/Elm) | ZATCA 0.15% of CIF, KD 1.2–41; operator on revenue share, bears all costs, keeps the IP | SAR 272.6m (2020) = 0.053% of imports; gross margin about 25%. The same ratio would give about KD 6.2m in Kuwait | [Elm prospectus](https://cma.gov.sa/en/Market/Prospectuses/Documents/elm_en.pdf); Arab News | H |
| Kenya KenTrade | USD 10 per consignment reference (KD 3.1); permits USD 5–10 | Budget about KD 2.3m | KenTrade | H / M |
| Singapore TradeNet | S$3.19 per permit (KD 0.76) | — | Singapore Customs | H |
| Ghana UNIPASS | 0.75% of FOB; GCNet and West Blue replaced in 2020 | — | IMANI (R3 S18) | M |
| Côte d'Ivoire GUCE | State bought out Webb Fontaine (2023) | — | KOACI (R3 S25) | M |
| Egypt NAFEZA + CargoX | USD 160–175 per ACID, set by NAFEZA; CargoX keeps about USD 31–35 | CargoX net sales €71.9m (2024), about 81% passed through | notes 02 §1.7, 04 §3.13 | H / M |

Gulf fees are flat or capped, and ad valorem African schemes drew controversy (R3 §3). An ad valorem fee is also exposed under WTO TFA Art. 6.2 and GATT Art. VIII, which require fees to approximate the cost of the service (critic 2). **The model uses flat fees only.**

### 6.3 Three structures

1. **Window role (W).** Sila builds and runs the national single-window front end: trader portal, agency permits, document and pre-arrival layer. It sits inside the winning consortium. GCS/ICS or a successor keep the declaration, risk and duty engine. Sila's share of the national fee is 40% (state 15%, engine 45%). Aggressive uses 45%. Capex KD 8.5m; running cost KD 1.8m a year in 2031 money; KD 1.5m bond cash; 10-year term.
2. **PPP prime with a minority stake (P).** Under PPP Law 116/2014, a project costing more than KD 60m goes to a joint-stock company with a 50% IPO to Kuwaitis ([Al Tamimi](https://tamimi.com/law-update-articles/public-private-partnership-projects-in-kuwait), H). Here capex plus 10 years of running cost comes to about KD 105m. Sila holds 25% of the project company and runs operations under a contract at cost plus 12%.
   - Fees: KD 6 per declaration, KD 2 per permit, KD 4 per manifest (part of today's KD 13).
   - Deductions: state 15%, development levy 2%, engine royalty 10%.
   - Costs: capex KD 27m, running cost KD 7m standalone less 12.5% overlap, bond KD 10m with 75% cash.
   - Timing: award 2032, live 2035, 10-year term.
3. **100% prime.** The same project, owned entirely by Sila.

### 6.4 What each structure is worth (NPV at 10%, at award, KD m)

**Window role.** Contribution is Sila's fee share less running cost, in the first full year.

| Terms (fee × Sila's share = KD per declaration) | Base volumes: contribution / NPV, 10-yr term (15-yr) | Aggressive volumes: contribution / NPV, 10-yr term (15-yr) |
|---|---|---|
| KD 6 × 40% = 2.4 (Gulf norm) | −0.11 / −9.5 (−10.2) | 0.16 / −7.8 (−7.7) |
| KD 8 × 45% = 3.6 (Aggressive case) | 0.80 / −4.9 (−4.2) | 1.16 / −2.6 (−0.8) |
| KD 10 × 40% = 4.0 | 1.06 / −3.6 (−2.5) | 1.45 / −1.0 (+1.2) |
| KD 10 × 45% = 4.5 | 1.46 / −1.6 (+0.1) | 1.89 / +1.3 (+4.2) |
| KD 12 × 40% = 4.8 | 1.65 / −0.6 (+1.3) | 2.10 / +2.4 (+5.7) |

Base volumes assume award 2032 and go-live 2035; Aggressive volumes assume award 2031 and go-live 2034. **Break-even: Sila needs about KD 4.2–4.5 per declaration over a 10-year term.** At a KD 6 fee, that is a 67–78% share; at KD 8, 52–56%; at 40%, a KD 10.6–12.4 fee.

**PPP prime and 100% prime (Base volumes; flat fees).**

| Declaration fee | Project fees, 2037 | Project running cost, 2037 | Project NPV | Sila (25% stake + operations margin) NPV | 100% prime NPV |
|---|---:|---:|---:|---:|---:|
| KD 6 | 6.05 | 7.31 | −49.0 | −7.7 | −44.5 |
| KD 8 | 7.54 | 7.31 | −43.6 | −6.3 | −39.0 |
| KD 10 | 9.03 | 7.31 | −38.2 | −5.0 | −33.6 |
| KD 12 | 10.52 | 7.31 | −32.8 | −3.6 | −28.2 |
| KD 15 | 12.76 | 7.31 | −24.7 | −1.6 | −20.1 |
| KD 20 | 16.50 | 7.31 | −11.1 | +1.8 | −6.5 |

Break-even fees:
- Project: KD 24.1 (KD 22.1 over a 15-year term; KD 19.6 with a KD 5m running cost).
- Sila's 25% position: KD 17.3.
- 100% prime: KD 22.4.
- On the first draft's lighter costs (running cost KD 5m, capex KD 19.2m, KD 1m bond, 15 years) the project still needs KD 14.2.
- At Aggressive volumes the project needs KD 20.2, and Sila's position KD 14.5.

**Reading.**
- A digital core in Kuwait does not pay at Gulf fee norms in any structure. GCS's model works because physical handling pays for it.
- The window role is the right shape for Sila. It reuses Sila's platform, needs a third of the capital, and breaks even at about KD 4.5 per declaration.
- The prime role should be declined unless the fee schedule is Saudi-like, and a KD 20+ flat fee is politically and legally implausible in Kuwait.

**Probabilities (estimates, L).** Window role ≈ 29% (§4.4; critic 2: 25–40%). Prime ≈ 5–10% (critic 1: 10–15% for any award; critic 2: 5–15% for prime). In the Base, adding the window option changes expected values as follows.

| P(window role) in the Base | Expected 2035 revenue | Expected 2035 EBITDA | Expected NPV at 25% | Expected NPV at 12% |
|---|---:|---:|---:|---:|
| 0% (Base) | 1.39 | −1.97 | −8.3 | −17.5 |
| 10% | 1.50 | −2.01 | −8.5 | −18.0 |
| 15% | 1.56 | −2.04 | −8.7 | −18.2 |
| 25% | 1.68 | −2.08 | −8.9 | −18.7 |
| 40% | 1.85 | −2.15 | −9.2 | −19.4 |

At KD 6 × 40% the option lowers value at every probability. Revenue in 2035 is only 60% of a year, and peak funding rises by KD 10.8m.

### 6.5 Terms Sila should require before bidding
- **The role:** the window and pre-arrival layer, not the engine.
- **The take:** at least KD 4.5 per declaration to Sila, for example 45% of a KD 10 flat fee. The fee should be published and should replace part of today's manifest and handling charges, so traders pay about the same.
- **The term:** at least 10 years, with a review every five years and clear compensation on termination (Ghana and Côte d'Ivoire are the warnings, R3 §3).
- **Sila's IP:** retained by Sila, as in the FASAH precedent.
- **Capital:** no more than KD 8.5m of Sila capex, ideally half carried by the consortium sponsor. Bond cash no more than KD 2m.
- **No hidden payments:** no "project manager fees" beyond the state share (the GCS–KGAC litigation, R3 §1).

---

## 7. Valuation

### 7.1 Comparables (trailing multiples, 30 Sep–1 Oct 2026)

| Company | Relevance | EV/Sales | EV/EBITDA | Source | Conf. |
|---|---|---:|---:|---|---|
| Elm (Tadawul 7203) | Saudi govtech; owns Tabadul (FASAH). Implied EBITDA margin 24% (4.1 ÷ 16.8; the reported FY2025 margin is 23.4%, a different period) | 4.1× | 16.8× | [stockanalysis](https://stockanalysis.com/quote/tadawul/7203/statistics/) | M |
| Descartes (DSGX) | Logistics network and customs filings | 8.5× | 19.8× | [stockanalysis](https://stockanalysis.com/stocks/dsgx/statistics/) | M |
| WiseTech (ASX WTC) | CargoWise | 6.7× | 16.1× | [stockanalysis](https://stockanalysis.com/quote/asx/WTC/statistics/) | M |
| Tradelink (0536.HK) | Licensed provider of Hong Kong's government e-trade services; single jurisdiction; the closest analogue | 1.7× | 5.0× | [stockanalysis](https://stockanalysis.com/quote/hkg/0536/statistics/) | M |
| AD Ports Group | Port concessions plus Maqta digital | 2.4× | 9.6× | [stockanalysis](https://stockanalysis.com/quote/adx/ADPORTS/statistics/) | M |
| Kale Logistics (private) | Cargo community platforms; about 11× revenue at its 2022 round | — | — | [Entrackr](https://entrackr.com/2023/09/inflexor-backed-kale-logistics-raises-30-mn-in-series-b) | L |

**Multiples applied.**
- **Platform (stages 1–3), when EBITDA is positive: 6–10×.** That brackets Tradelink (5.0×) and AD Ports (9.6×). It is a 40–70% discount to Elm, WiseTech and Descartes (16–20×) for size, single-country exposure and illiquidity.
- **Platform while loss-making: 1–2× revenue** (critic 2).
- **Concession earnings: never a multiple.** They are valued as a DCF over the remaining term at 10%, because a fixed-term contract is not perpetual software income (critics 1 and 2).

### 7.2 Value at 2035 and the return on funding

| | Platform | Window role (DCF of 2036–44 cash flows at 10%) | Value at 2035 | Peak funding to 2035 | Value ÷ funding | IRR to a 2035 exit |
|---|---|---:|---:|---:|---:|---:|
| Conservative | 1–2× revenue of KD 0.27m | — | KD 0.3–0.5m ($0.9–1.7m) | KD 14.4m | 0.02–0.04× | not defined: no year has a positive cash flow |
| Base | 1–2× revenue of KD 1.39m | — | KD 1.4–2.8m ($4.5–9.0m) | KD 19.4m | 0.07–0.14× | not defined to −72% |
| Aggressive | 1–2× platform revenue of KD 3.91m (platform EBITDA −KD 1.06m) | KD 7.6m | KD 11.5–15.5m ($37.5–50.2m) | KD 28.9m | 0.40–0.53× | −24% to −16% |
| Aggressive + sole-channel mandate at KD 10 | 6–10× platform EBITDA of KD 2.35m | KD 7.6m | KD 21.8–31.2m ($70.7–101.3m) | KD 16.2m | 1.3–1.9× | 9% to 16% |
| Ceiling (mandate KD 10, high volumes, 55% window share, team of 45) | 6–10× platform EBITDA of KD 5.62m | — | KD 56–79m ($182–255m) | KD 9.1m | > 6× | — |

### 7.3 DCF (free cash flow 2027–2050, to end-2026)

| | NPV at 25% (pre-award venture rate) | NPV at 12% | Post-tax NPV at 12% |
|---|---:|---:|---:|
| Conservative | −6.2 | −13.1 | −13.1 (no tax payable) |
| Base | −8.3 | −17.5 | −17.5 |
| Aggressive | −10.5 | −17.9 | −17.9 |
| Ceiling | +2.4 | +23.0 | +19.5 |

**Reading.**
- At the 25% rate that suits a pre-award company, every scenario is negative.
- The order at 25% (Conservative least negative) is not an error. Conservative spends the least early, and Aggressive spends KD 10m on the window in 2031–34 before any return.
- On Kuwait alone, no scenario returns the capital it needs. Only the ceiling, which needs a sole-channel mandate, clears 12% and roughly breaks even at 25%.

---

## 8. Sensitivities and risks

### 8.1 Base sensitivities (KD m)

| Case | Revenue 2035 | EBITDA 2035 | Peak funding to 2035 | Break-even | NPV at 25% | NPV at 12% |
|---|---:|---:|---:|---|---:|---:|
| **Base** | 1.39 | −1.97 | 19.4 | none | −8.3 | −17.5 |
| Team 20% smaller / larger | 1.39 | −1.60 / −2.32 | 17.0 / 22.0 | none | −7.3 / −9.4 | −15.1 / −20.0 |
| All non-people lines at R4 low | 1.39 | −1.70 | 17.6 | none | −7.6 | −15.6 |
| Fast-lane fee KD 2 / KD 4 | 1.33 / 1.45 | −2.03 / −1.91 | 19.6 / 19.3 | none | −8.4 / −8.3 | −17.7 / −17.2 |
| Paying share ×0.7 / ×1.4 | 1.33 / 1.46 | −2.02 / −1.90 | 19.6 / 19.2 | none | −8.4 / −8.2 | −17.7 / −17.2 |
| All adoption shares ×0.8 / ×1.2 | 1.14 / 1.63 | −2.21 / −1.73 | 20.3 / 18.6 | none | −8.7 / −8.0 | −18.5 / −16.4 |
| Volumes: report 2 low / high | 1.16 / 1.70 | −2.18 / −1.67 | 20.1 / 18.5 | none | −8.6 / −8.0 | −18.4 / −16.2 |
| No universe cut (all formal air; GCC land eligible) | 1.50 | −1.86 | 19.1 | none | −8.2 | −17.0 |
| Approved fees indexed 2.5% a year from 2032 | 1.46 | −1.90 | 19.3 | none | −8.2 | −16.9 |
| All prices flat | 1.34 | −2.01 | 19.5 | none | −8.4 | −17.8 |
| No KGAC fee | 1.24 | −2.12 | 20.1 | none | −8.6 | −18.1 |
| Company plan KD 1,200 | 1.70 | −1.66 | 18.1 | none | −7.8 | −16.0 |
| + window role at KD 6 × 40% (award 2032) | 2.55 | −2.42 | 30.3 | none | −10.5 | −22.3 |
| + window role at KD 10 × 40% | 3.24 | −1.74 | 29.8 | none | −9.9 | −19.8 |
| + licensed brokerage, 7% of declarations by 2035 at KD 30 (06 §4b) | 2.90 | −1.66 | 18.0 | none | −7.9 | −16.7 |

**No lever turns the Base positive.**
- Non-people costs alone (KD 1.5m in 2035) exceed Base revenue (KD 1.39m). Even a team of zero would not break even.
- The fast-lane fee that would close the 2035 gap is KD 36 per file.
- The brokerage option makes money (a 31-person licensed brokerage earns KD 0.31m on KD 1.51m of revenue in 2035), but little. It also turns the brokers who distribute the Desk into competitors.

### 8.2 Aggressive sensitivities (KD m)

| Case | Revenue 2035 | EBITDA 2035 | Peak funding to 2035 | Break-even | NPV at 25% | NPV at 12% | Window NPV at 10% |
|---|---:|---:|---:|---|---:|---:|---:|
| **Aggressive** | 7.10 | 0.10 | 28.9 | none | −10.5 | −17.9 | −2.6 |
| Platform team capped at 45 | 7.10 | 0.78 | 25.5 | 2035 | −9.0 | −13.8 | −2.6 |
| Team 20% larger | 7.10 | −0.42 | 32.4 | none | −11.9 | −21.5 | −2.6 |
| All non-people lines at R4 low | 7.10 | 1.10 | 22.6 | 2035 | −7.7 | −11.2 | −2.6 |
| Fast-lane fee KD 3 / KD 6.5 (CargoX's USD 3 × 7 documents) | 6.80 / 7.84 | −0.19 / 0.84 | 30.0 / 26.6 | none / 2035 | −10.9 / −9.5 | −19.3 / −14.5 | −2.6 |
| All adoption shares ×0.8 | 6.38 | −0.60 | 31.7 | none | −11.5 | −21.3 | −2.6 |
| Volumes: report 2 low / high | 5.14 / 9.67 | −1.83 / 2.64 | 33.5 / 24.8 | none / 2034 | −12.4 / −7.9 | −24.6 / −9.1 | −8.4 / +4.9 |
| Approved fees indexed 2.5% a year from 2032 | 7.70 | 0.70 | 28.2 | 2035 | −9.6 | −13.9 | +0.7 |
| Without the window role | 3.91 | −1.06 | 19.3 | none | −8.7 | −15.8 | — |
| Window at Gulf norm: KD 6 × 40% | 6.10 | −0.90 | 30.2 | none | −11.1 | −20.4 | −7.8 |
| Window share 55% | 7.81 | 0.81 | 28.3 | 2035 | −10.0 | −16.1 | +1.2 |
| Window term 15 years | 7.10 | 0.10 | 28.9 | none | −10.4 | −17.2 | −0.8 |
| Window capex KD 5m / KD 12m | 7.10 | 0.10 | 25.4 / 32.4 | none | −9.7 / −11.3 | −16.3 / −19.6 | +0.4 / −5.6 |
| Window running cost +30% | 7.10 | −0.50 | 30.0 | none | −10.9 | −19.5 | −5.8 |
| Window a year later (award 2032, live 2035) | 5.82 | −0.77 | 29.6 | none | −10.1 | −17.6 | −2.4 |
| Window bond KD 5m in cash | 7.10 | 0.10 | 32.4 | none | −11.5 | −19.4 | −5.1 |
| Sole-channel mandate from 2031: KD 5 per file | 8.22 | 1.22 | 23.5 | 2034 | −8.4 | −11.8 | −2.6 |
| Sole-channel mandate from 2031: KD 10 per file | 10.52 | 3.52 | 16.2 | 2031 | −4.8 | −0.2 | −2.6 |
| Mandate with competing channels: KD 1 per file (UAE MPCI pattern) | 6.38 | −0.62 | 31.1 | none | −11.3 | −21.0 | −2.6 |

**What moves the Aggressive NPV at 12% most**, ranked by range:
1. **A sole-channel mandate: +KD 17.7m.** At KD 10 per file, close to CargoX's Egypt take. With competing channels the same mandate is worth −KD 3.1m, because exclusivity sets the price (R1 §4).
2. **The true declaration count: KD 15.5m** (report 2 low against high). Fix it by asking KGAC or CSB, or by sampling MicroClear numbering through design-partner brokers (R2 §3).
3. **Team size: KD 7.7m** (45 against 72 people).
4. **Non-people overheads: KD 6.7m** (R4 low against base). Hosting, SOC, compliance and go-to-market are the fixed price of being government-grade.
5. **Fast-lane price: KD 4.7m** (KD 3 against KD 6.5).
6. **Window terms: KD 4.3m** (KD 6 × 40% against KD 8 × 55%). Window capex: KD 3.3m.

**The window role at the Aggressive terms lowers NPV by KD 2.1m.** It adds KD 3.2m of revenue and makes 2035 EBITDA positive, but its build and bond add KD 9.6m of peak funding.

### 8.3 Competitors and the lines they attack

| Competitor | What it already has | Lines it attacks | How the model reflects it |
|---|---|---|---|
| AD Ports / Maqta Gateway (ATLP) | UAE–Kuwait Virtual Trade Corridor MoU with KGAC (4 Apr 2022): pre-arrival data, cross-validation, pre-clearance, fast lanes. KPA MoU on Shuaiba (Dec 2025) | S2 fast lane and KGAC fee; S3 port community system | KGAC fee halved to KD 0.15m (Base); paying share ≤ 35%; no KPA fee; designation only in Aggressive (note 12 §5.5; note 14 §2.2) |
| GCS/Makhazen and ICS/Agility Global | MicroClear, e-Container Terminal, Smart Track, gtap payments; the incumbent at the 2030 decision | S3 appointments and payments; S4 | Appointments only through a terminal, 40% to it; payments line removed; window share ≤ 45%; no award before 2031 (note 14 §1.1–1.2, §2.2) |
| Elm/Tabadul and the Saudi–Kuwait link; GCC platform (Malomatia) | Government-to-government pre-arrival data, free to KGAC | S2 on GCC-origin land | GCC-origin land (30% of land) excluded from the fee base (note 14 §1.5) |
| Dubai Customs | Risk-engine integration with Kuwait Customs since 2017 (stale) | S2 analytics | Covered by the KGAC fee haircut (note 12 §5.5, L) |
| CyberLogitec (OPUS at Shuwaikh, via Alghanim, Sep 2026) | Terminal operating system | S3 appointments | Terminal keeps 40%; Base 30% share by 2035 (note 14 §2.2) |
| Carrier eBL platforms (WaveBL, IQAX, ICE CargoDocs, Bolero; CargoX free to end-2026) | Carriers choose the issuing platform | S3 eBL | Sila only as receiving node, KD 0.5, ≤ 30–40% (note 12 §3) |
| CargoX | An Egypt-style ACI pitch to KGAC: the exporter pays, the state keeps most | S2 | Sila keeps exporters free; the counter-offer is importer-side fees plus Kuwait hosting (R1 §6.4) |
| Webb Fontaine, CrimsonLogic, Korea's UNIPASS | National single windows and engines (Bahrain, Oman, Ghana) | S4 | P(window role) about 29% with several bidders; prime 5–10% |
| DSV/CargoWise and large forwarders | Their own systems; DSV moves to in-house Tango from 2027 | S1–S2 adoption | Base file share ≤ 9% in 2028; a CargoWise connector is stage 2 work (note 14 §7.2) |
| Komgo; KFH's own QR verification | Free document verification | S2 bank checks | KD 2 per set, ≤ 30% (Base) (note 14 §6) |

### 8.4 Risks

| Risk | Effect in the model | Mitigation |
|---|---|---|
| No KGAC fast lane, or KGAC builds pre-arrival inside MicroClear and the free government links | Conservative: KD 14.4m spent by 2035 for KD 0.27m of revenue | Gate 1: stop or pivot at end-2028 with KD 2–4m spent |
| Cost base ahead of revenue | +20% team: −KD 2.5m (Base) to −KD 3.6m (Aggressive) of NPV at 12% | Hire-to-revenue gates; a lean team of about 45; R4-low overheads where government-grade allows |
| Declaration count far below base | Aggressive NPV at 12% −KD 24.6m at report 2's low count | Get KGAC or CSB counts before Gate 2 |
| Core goes to an extension or rival, or at Gulf fees | Window at KD 6 × 40%: −KD 7.8 to −9.5m | Bid only on the §6.5 terms; partner with the incumbent where possible (05 §5) |
| Competing accredited channels (MPCI pattern) | A mandate at KD 1 per file is worse than no mandate | Seek sole accreditation for an initial period; compete on verified data and Kuwait hosting (06 §4a) |
| Brokers resist the fee | Paying share falls | Brokers keep 20% of the fee; the declaration stays theirs (06 §4a) |
| Slow government payment | 150-day receivable already modelled; the unpaid KD 64.5m GCS award shows worse is possible | No KGAC money in the plan before 2031; the Base KGAC fee is only KD 0.15m a year |
| Public fee politics | A new per-import charge falls on merchants during a crisis; ad valorem fees are open to WTO challenge | Flat, published fees that replace existing charges |
| Hormuz and regional shocks | Volume index 0.80–0.90 in 2027 | Mode-agnostic product; two Kuwaiti hosting sites |
| Taxes | None payable in C, B or A. The ceiling pays KD 3.5m less NPV at 12% after Zakat, KFAS and a 15% BPT from 2037 | KDIPA licence for a holiday of up to 10 years (note 13 §8.1) |
| Payments and stored value | No revenue line depends on them | Use a licensed provider; no surcharges (KNET) |

---

## 9. Beyond Kuwait (short)

Kuwait alone tops out at about KD 7m of revenue in the Aggressive case, KD 15m at the ceiling.
- **Where value comes from.** The value case rests on the platform serving several markets. It runs on one codebase, and each new market adds revenue for a fraction of the fixed cost.
- **Precedent.** GCS exported MicroClear to nine countries ([MicroClear](https://themicroclear.com/about-us/)).
- **What travels.** In the GCC the cores are taken: OFOQ, Bayan, Al Nadeeb, FASAH, Dubai Trade, ATLP (R3 §2). What travels is the document, verification, pre-arrival and port-community layer. Iraq through Abdali is the obvious next market. Others are corridor partners on the routes Kuwait's imports already use.
- **What a second market might add.** Stage 1–3 revenue of the same order as Kuwait's Base to Aggressive (KD 1.4–3.9m a year), for perhaps 30–40% of Kuwait's platform cost (KD 1.2–2.0m). On Aggressive-like terms that is about KD 2m of EBITDA per market; on Base-like terms, about break-even. This is an estimate and is not modelled.
- **Implication.** Kuwait's fixed government-grade costs are paid once. Every extra market lowers the cost per file towards CargoX's level.

---

## Appendix A. Assumptions, sources and confidence

| # | Assumption | Value | Source | Conf. |
|---|---|---|---|---|
| A1 | Exchange rate | KD 1 = USD 3.25 | Task convention; CBK about 3.26–3.27 (R2 header) | H |
| A2 | Price indexation | Approved and state fees flat; Sila list prices +2% a year from 2032; approved-fee indexation only as upside | Law 79/1995 froze public fees until the 19 Jan 2025 decree ([Kuwait Times](https://beta.kuwaittimes.com/article/23631/)); KPA tariff from 1985 (note 14 §2.3); Kuwait CPI 2.39% (Jul 2025, [CBK](https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2025/09/202509171500-cbk-cuts-discount-rate-by-25-basis-points-to-375)) | M |
| A3 | Wage inflation | 3% a year | R4 §7 A16 | M |
| A4 | Volume index | C 0.80 / 0.90 / 0.95 then +1.5%; B 0.85 / 0.95 then +2%; A 0.90 / 1.00 then +3% | R2 §2 crisis adjustment; IMF PR 26/061; note 14 §0.1, §2.1 | L |
| A5 | Volumes | §2.2 | R2 §2; R3 §4–5 | L |
| A6 | Brokered share of formal air | 55% | Note 14 §1.3; critic 2 | L |
| A7 | GCC-origin land outside the fee base | 30% of land | Note 14 §1.5; critic 1 | L |
| A8 | File and paying shares | §4.2 | Critics 1 and 2 (Base); scenario definition (Aggressive) | L |
| A9 | Fast-lane fee | B KD 3, A KD 4; broker keeps 20% | Demurrage (Maersk, H); critic ranges KD 2–3; estimate | L |
| A10 | Company plan | KD 600 a year | CargoX Standard per user, price not public (R1 §1E); estimate | L |
| A11 | Delivery orders, appointments | KD 3–4; KD 1 with 40% to the terminal | R3 §5.1; critics | L |
| A12 | KGAC fee | B KD 0.15m, A KD 0.3m a year from 2031; 150-day receivable | Critics 1 and 2; Public Tenders Law 49/2016 (note 13 §8.3) | L |
| A13 | Payments line | Zero | KNET terms (note 14 §5.2) | H |
| A14 | Headcount | §4.1; gate at 50 | R4 §2.1 mix; CargoX 46–52 staff (R1 §2) | M–L |
| A15 | Non-people costs | R4 lines by scenario (§4.1) | R4 §1–4 | M |
| A16 | Window role | 40–45% of KD 6–8; capex KD 8.5m; running cost KD 1.8m; KD 1.5m bond cash; 10 years; award 2031 (A) or 2032 (option) | Critic 2 (40–50% to incumbents); critic 1 (timing); KenTrade budget (R3); estimate | L |
| A17 | PPP prime | §6.3 | PPP Law 116/2014 (Al Tamimi, H); R4 §5.3; critics 1 and 2 | L |
| A18 | Discount rates | 25% before award (venture); 12% company; 10% contracted concession cash flows | Kuwait USD bonds 5.1–5.5% (Aug 2026, Markaz); CBK discount rate 3.50% ([CBK](https://www.cbk.gov.kw/en/cbk-news/announcements-and-press-releases/press-releases/2025/12/202512101500-cbk-cuts-the-discount-rate-by-25-basis-points-to-350)); estimate | L |
| A19 | Valuation multiples | Platform 6–10× EBITDA, or 1–2× revenue when loss-making; concession by DCF | §7.1 | M |
| A20 | Scenario probabilities | 45 / 35 / 20 | §4.4 | L |
| A21 | Taxes | Zakat 1% + KFAS 1%; 15% draft BPT after 2036 | note 13 §8.1; Middle East Briefing | M |
| A22 | CargoX economics | Keeps USD 31–35 (KD 9.5–10.8) per Egypt filing; about KD 4.6m a year; about 50 staff | Audited annual reports (notes 02 §1.7; R1 §2–3, §5) | M |
| A23 | GCS revenue | KD 70–78m (GCH entity, bundled); handling fees about KD 10m (2015) | Makhazen AR 2025 note 3; Kuwait Times 2015 | M |

**Gaps that would move the numbers most:**
1. KGAC declaration counts by mode, split into brokered, courier and GCC transit.
2. Whether KGAC would make pre-arrival packs a requirement after the pilot, and whether through one channel or several.
3. Willingness to pay for the fast lane and company plans: design-partner interviews.
4. The broker register (eServices) and its concentration after DL 78/2026.
5. Kuwaiti hosting quotes (R4 §8).
6. Venture and strategic funding depth in Kuwait and the GCC (unchecked).
7. GCS's split of revenue between IT, handling and the terminal.

---

## Appendix B. Critiques: accepted and rejected

Critic 1 (investor), critic 2 (Kuwait insider), critic 3 (arithmetic). "Moot" means the rebuild removed the item the critique applied to.

| # | Critique | Decision | What changed |
|---|---|---|---|
| 1.1 | The Base assumed a core award | Accepted | The Base has no core. The core is valued as options (§6) with P = 10, 15, 25 and 40% rows |
| 1.2 | Revenue rested on government decisions | Accepted | Every line tagged; floor published (§4.4); government-dependent share shown (Base 24%, Aggressive 85% in 2035) |
| 1.3 | Mandate-level adoption on a voluntary product; universe too wide | Accepted, one part adjusted | Base file share 25% / 45%; paying share 18% / 35% at KD 3 from 2030; brokered air 55%. GCC-origin land is cut from the fee base only: brokers still prepare those files, so they stay in the free Desk's universe |
| 1.4 | Wrong discount rate and multiples in the headline | Accepted | NPV at 25% leads; value ÷ funding and IRR shown; concession by DCF; multiples only on platform EBITDA |
| 1.5 | Core earned after its term; terminal value capitalised an expired concession | Accepted | All window lines stop at the term end; bond released; terminal value only on positive platform EBITDA (none) |
| 1.6 | Capital-light route rested on GCS taking 30% | Accepted | Sila's share 40–45%, grid 25–55%; fee and route not stacked into a "recommended deal" |
| 1.7 | Core costs understated | Accepted, one part adjusted | Prime: running cost KD 7m (bottom of the critic's KD 7–9m, because R4's KD 6m base was benchmarked on Pakistan and Portbase), 12.5% overlap, capex KD 27m, bond KD 10m with 75% cash. Bid KD 1.0–1.2m, as Sila's share of a consortium bid rather than a prime bid |
| 1.8 | Core timeline not credible | Accepted | Award 2031 (A) or 2032 (Base option, prime); live 2034 or 2035 |
| 1.9 | Competitors missing | Accepted | §8.3 table and haircuts |
| 1.10 | Port community system assumed by default | Accepted | Base: willing agents and one terminal, no KPA fee; designation only in Aggressive (20% weight) |
| 1.11 | Team built ahead of revenue | Accepted | Gate at 50; Base 42–44; Conservative cut to 20 |
| 1.12 | Fees charged before the fast lane | Accepted | Base fee from 2030; Aggressive from 2029, after a 2028 accredited lane |
| 1.13 | Government money too early | Accepted | No KGAC money before 2031; KD 0.15m (B) or KD 0.3m (A) with a 150-day lag; S4 KGAC fee dropped |
| 1.14 | Sticky fees; indexation hid the squeeze | Accepted, one part adjusted | State and approved fees flat; indexation only as upside. Sila's own list prices keep +2% from 2032, because they are commercial SaaS prices, not public fees |
| 1.15 | Funding plan untested | Accepted, one part rejected | Rounds and ownership shown (§5.5); a sponsor holds 75% of any prime. Rejected: equity value per share, because no share count exists |
| 1.16 | Doing Business 2020 discontinued | Accepted | Dropped as an anchor; demurrage used |
| 1.17 | Exporter verification should be free | Accepted | Free |
| 1.18 | eBL issuer share | Accepted | Receiving node only, KD 0.5, ≤ 30–40% |
| 1.19 | Bank verification too dear | Accepted | KD 2 (B) from 2030, ≤ 30% |
| 1.20 | Taxes and working capital missing | Accepted | Tax function and receivable lags; no tax payable in C, B or A |
| 2.1 | The fee comes out of the broker's margin | Accepted | Broker keeps 20%; paying share ≤ 35% (B); company plans the main S1 line |
| 2.2 | GCS benchmark wrong | Accepted, one point rejected | Per-declaration comparisons and the "tenth of GCS" framing dropped; handling-fee anchor (≈ KD 10m) added. Rejected: that KD 70–78m is Makhazen's "Logistics services" line. R3 derived it from the MRC + GCH note (note 3), and the line merely has a similar size. It still bundles physical work, which this note now says |
| 2.3 | No clean award by 2030 | Accepted | As 1.8; P(prime) 5–10% |
| 2.4 | No CPI indexation of public fees | Accepted | As 1.14 |
| 2.5 | Terminal value and post-term revenue | Accepted | As 1.5 |
| 2.6 | KGAC will not pay soon | Accepted, one part adjusted | As 1.13. The receivable lag is 150 days rather than 12–24 months, because the critic's haircut is already taken in the amount (half of KD 0.3m) |
| 2.7 | Bond far too small | Accepted | Prime KD 10m, 75% cash; window KD 2m back-to-back, 75% cash; 2% development levy on prime fees |
| 2.8 | Flow shares too high; KPA will not pay | Accepted | Base e-DO 45%, appointments 30% via a terminal, air 25% (2035); KPA fee zero |
| 2.9 | Volume growth too high | Accepted | Base 0.85 / 0.95 then +2%; Aggressive capped at 3% |
| 2.10 | Express couriers bypass brokers | Accepted | Brokered air 55% |
| 2.11 | Ad valorem fee and break-even fees | Accepted | Flat fees only; break-even fees shown (§6.4) |
| 2.12 | GCS and ICS will want 40–50% | Accepted | Sila 40–45% |
| 2.13 | Broker adoption slower | Accepted | Base file share 9% (2028), 15% (2029) |
| 2.14 | Sila's PPP stake 15–30% plus an O&M contract | Accepted | 25% stake plus operations at cost +12% |
| 2.15 | Kuwaitisation costs | Accepted | +12% retention premium and +8 points of attrition on Kuwaiti pay; end-of-service step-up; team caps |
| 2.16 | Payment surcharges forbidden | Accepted | Line removed |
| 2.17 | Bank checks later and cheaper | Accepted | As 1.19 |
| 2.18 | Levies missing | Accepted | Zakat and KFAS included; NLST noted as relevant only to a listed PPP company |
| 2.19 | eBL share too high | Accepted | As 1.18 |
| 3.1 | The text said the concession "halves" peak funding | Accepted | Now: the window adds KD 9.6–10.8m of peak funding (§6.4, §8.2) |
| 3.2 | Conservative peak was a 2035 value | Accepted | All peaks shown to 2035, with ongoing burn stated |
| 3.3 | Aggressive 16th concession year | Accepted | Fixed (as 1.5) |
| 3.4 | Post-2031 people cost used average, not year-end, headcount | Accepted | The engine now costs every year from year-end headcount |
| 3.5 | USD rounding | Accepted | USD from unrounded KD |
| 3.6 | CargoX take quoted inconsistently | Accepted | KD 9.5–10.8 (USD 31–35) throughout |
| 3.7 | Coverage basis mixed | Accepted | Platform revenue ÷ platform cost |
| 3.8 | Overlap percentage misstated | Moot | Window running cost is incremental; prime overlap stated as 12.5% |
| 3.9 | Collateral posted a year late and never returned | Accepted | Posted in the award year; released after the term |
| 3.10 | Exporter ratio 0.33, not 0.25 | Moot | Verification is free |
| 3.11 | NPV at 25% breaks the scenario order | Accepted | Explained in §7.3 |
| 3.12 | Elm margin and the size of the discount | Accepted | Implied 24%; discount 40–70% against 6–10× |
| 3.13 | Deltas quoted from unrounded values | Accepted | Ranges in §8.2 match the table |
| 3.14 | Combined rows summed from rounded parts | Accepted | Tables generated from unrounded values |
| 3.15 | Desk-fee indexation inconsistent | Moot | No indexation of approved fees |
| 3.16 | Delay case ran past the horizon | Accepted | Horizon extended to 2050 |
| 3.17 | "H2 2031" against a 25% factor | Moot | Timing restated |
| 3.18 | Funding milestone wording | Accepted | §5.5 splits capex and operating losses |
| 3.19 | Probability-table heading | Accepted | §6.4 heading states 2035 values and NPV to 2026 |
