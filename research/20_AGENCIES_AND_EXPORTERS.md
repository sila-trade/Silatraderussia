# 20 · Agencies and exporter checks

Written 3 October 2026. It follows 18 §6: what was built, and what was decided about the rest.

**Superseded in part (12 October 2026):** the PAFN article numbers below follow an English translation that numbers them
differently from the authentic Arabic, and the plan is no longer "the inspector judges". `25_REGULATORY_CORPUS.md` has
the corrected articles (samples Art. 34, visual inspection alone Art. 35, path Art. 32, hold Art. 49, shelf life Art. 17)
and how each rule now cites the corpus.

## 1. The agency desk

Kuwait's customs single window (MicroClear, Cabinet Resolution 73/2015) routes a declaration to 18 agencies, but only once the broker files, usually after the goods arrive. The agencies get the declaration and scans, with no notice before arrival and no way to check a certificate is genuine. What follows is how PAFN and PAI actually work, from their own rules, and what Sila gives each step.

### PAFN: imported food (Ministerial Resolution 6/2023, in force 1 Sep 2023)

| Step in the regulation | What the inspector does | What Sila gives before arrival |
|---|---|---|
| Documents (Art. 15, 18–27) | Customs declaration, certificate of origin, delivery permit, importer's licence, health certificate, packing list with each item's batch, net weight and expiry, halal certificates for meat and animal-origin ingredients, temperature records for chilled and frozen goods | The documents in the file, checked against these articles: batches and expiry on the packing list; the health certificate covers the batches and can be verified (reference or QR); issued after production and before shipping; halal where needed |
| Seizure grounds (Art. 54) | A missing packing list, a health certificate that doesn't match the goods or can't be verified, certificates dated wrongly, a missing halal certificate | Each ground shows as a problem with "Ask for a correction": the exporter or broker gets it on their checklist and the correction arrives before the ship |
| Path by risk (Art. 1, 6, 32) | High risk by type (meat, poultry, fish, dairy and their products); high whatever the food when imported for the first time (6.1) or its records show repeated non-compliance (6.2); medium (fresh or chilled/frozen fruit and vegetables, chocolate); low (dry, shelf-stable food). The inspector sets the path by the risk and PAFN's own lists (Art. 32) | Each line's risk with the article; the plan from a fixed rule table, first rule that applies (see below) |
| Inspection (Art. 29–31) and samples (Art. 34–39) | Visual inspection always; then samples to the lab (Art. 37), unless the inspector judges a visual inspection enough by risk (Art. 35) | The plan confirmed in one press where the rules set it; both choices one press each where they leave it to the inspector |
| Shelf life (Art. 16, 31.8) | Validity dates checked against the technical regulations | Days of shelf life left on arrival, from the packing list, flagged when short |
| Temporary release (Art. 46, 49, 56) | Goods may wait in the importer's licensed warehouse under an undertaking not to sell or move them | The importer sends the request through the file (warehouse, licence, signed undertaking). PAFN decides in its own system; the decision is recorded on the file with PAFN's reference |
| Outcomes (Art. 40–42, 47, 50) | Release, re-export within 30 days, destruction, re-test within 15 days | Stays in PAFN's own system |

### PAI: KUCAS goods (Kuwait Conformity Assurance Scheme guidelines)

| Step | What PAI does | What Sila gives before arrival |
|---|---|---|
| Route | Exporting-country route: an approved body (SGS, Bureau Veritas, Intertek, TÜV) inspects before shipment and issues a technical inspection report; PAI gives a clearance approval on it. Otherwise the local route: inspection and testing at the port | Which route the file is on, and whether the report is from an approved body |
| The report | One report per consignment, covering its models and quantities, inspected before shipping, backed by a technical evaluation valid 2 years (3 for CB reports); tyres and vehicles with a GCC conformity certificate need no evaluation | Each of these checked; a report reused from another consignment is caught (the demo tiles reuse the earlier shipment's report) |
| Class | Process products (batch-made: chemicals, paints, cement, steel, ceramics) are sampled often; non-process products (appliances, lamps, tyres) seldom | The class per line and a suggested plan: clearance on documents, inspection at the port, or inspection and samples |
| Temporary clearance | When testing takes more than 4 days, goods go to the importer's warehouse under an undertaking | The same warehouse request as PAFN, decided in PAI's system and recorded with its reference |
| Outcomes | Certificate of conformity, clearance approval, re-export order (2 weeks) | Stays in PAI's own system |

### The screens

- **Overview:** arriving files with their document problems, what's still to plan, bookings, warehouse requests to answer, open questions.
- **File:** document check (with the article each rule comes from), plan on arrival with Sila's suggestion, the warehouse request and the decision recorded from the agency's system, certificates, goods with risk or class, questions, history and access log.
- **Importer and broker:** an Agencies card on the file shows each agency's plan, the day expected and its checks, and the importer's warehouse request with the agency's decision and reference; the approval on the checklist shows the plan.

Rules the audits added:
- Sila decides nothing for an agency. The warehouse release is decided in the agency's own system and recorded on the file with its reference; the plan and its day are a heads-up, the appointment is made in the agency's system.
- Once the agency's own approval is issued (food release, certificate of conformity), the file shows **Released**: no suggestion, nothing to plan, no sign-off left. A file is "to plan" only while the approval is still open.
- Customs no longer gets "approval not in yet" on a file whose agency has booked its inspection or sampling: the approval follows that booking, after arrival.
- A suggestion says why in the regulation's terms: "High risk: first import by Al-Dhow Foodstuff (dried red chillies)"; "Low risk: dry, shelf-stable food, brought in before by Al-Dhow Foodstuff".
- Generated certificate numbers are unique per file (the same health certificate number appeared on two files before).

The demo's agency story: PAI booked the tyres' inspection and cleared their documents (GCC conformity certificate, no technical evaluation needed); the tiles reuse an inspection report from an earlier shipment; the LED lamps and steel have no report yet (local procedure at the port). PAFN planned samples of the turmeric and chillies (a first import, so high risk), and agreed Al-Dhow's warehouse can hold them while the lab works; its release follows the declaration, which waits for the licensed broker's approval; the dates and molasses (low risk, the molasses short-dated) are still to plan.

In the demo: PAFN (Dana Al-Shatti, head) and PAI (Sara Al-Qattan, head) from the workspace chooser.

### Measures and outcomes (built)

- **Precautionary measures (PAFN, Art. 57–58):** PAFN keeps its measures in force on Sila, each with its own reference: a product (HS 4 or 6), from a country, one company or anywhere, either suspended or sampled on every consignment for a named hazard. Every file a measure covers shows it: a check on PAFN's document check, the suggested plan ("PAFN-PM-26-014: every consignment of dried chillies and peppers from India is sampled for aflatoxins"), the importer's and broker's Agencies card, and the file's history. A suspension also gives customs a signal. Measures are added and lifted under Agency › Measures; the decision itself is PAFN's, made in its own system.
- **Outcomes:** once the goods have arrived, the agency records the outcome decided in its own system with its reference: released, re-test (15 days), re-export (30 days for PAFN, 2 weeks for PAI) or destruction, with the reason for a refusal. The importer and broker see it on the file.
- **Record of failures (Art. 6.2):** a refusal goes on the supplier's record and the agency sees it on the file. More than one refusal on record makes its food high risk ("repeated non-compliance"); one alone does not.
- **The plan, as rules (PAFN, first that applies):** a suspension measure: not admitted; a sampling measure: samples (Art. 57–58); first import by this importer on record: samples (6.1); repeated non-compliance: samples (6.2); high-risk food by type: samples (Art. 1, 37); any other food: samples unless the inspector judges a visual inspection enough (Art. 35, 37). **PAI:** List 2 goods without a valid G-mark: inspection; a report that fails a check: inspection and samples; no report or one still to check: local route, inspection; a report in order: clearance on it, the inspector may sample (process products often). Shown on the plan step under "How the plan is set".

In the demo: Mumbai Spice Exports had chillies refused for aflatoxins in July, after which PAFN put Indian chillies under testing (the turmeric and chillies file shows both); poultry from Poland is suspended for avian influenza; the turmeric and chillies' warehouse agreement is recorded with PAFN's reference.

Sources: PAFN Ministerial Resolution 6/2023 on imported food (English translation, published by the Julius Kühn-Institut); PAI, KUCAS guidelines (Bureau Veritas Verigates copy, 2008); Kuwait Times on PAFN's port inspections and lab.

## 2. Continuous exporter verification

Every foreign exporter carries four checks, each with where it was made:

| Check | Made against |
|---|---|
| Company registry | The national registry: China's enterprise credit register, India's MCA with the DGFT exporter code, Türkiye's MERSIS, Germany's Handelsregister, and so on |
| Signatory | Registry extract, board resolution or power of attorney |
| Bank account | Bank letter, or a test transfer the exporter confirms |
| Chamber of commerce | Certificate of origin numbers confirmed with the issuing chamber |

Monitoring runs all the time, not yearly:
- **Sanctions:** screened every morning at 06:00 against the UN, Kuwait, US and EU lists.
- **Registry:** watched daily for changes in name, address, directors or status.
- **Changes in Sila:** a new signer holds that check until Sila makes it again. The exporter's bank account is its own to change from its request link, with no hold, no warning to buyers and no alert (commit e3033cb).
- **Patterns:** the same invoice number at different prices across files goes to Sila's reviewers.

Sila's reviewers work the alerts on Admin › Monitoring: clear (the check stands again) or suspend the company. Customs and the agencies see the exporter card on every file, and an on-hold exporter raises a signal.

**Correction made.** The value-per-kilo signal now compares only with files shared at the same post (one trader's prices are not used against another's without a consent basis, 10 §6).

## 3. Decided

| Topic | Decision |
|---|---|
| **Reference before customs' own** | The Sila file number is the pre-arrival reference. Customs gives no number before sea or air arrival (only land, Instruction 24/2026). Customs can already look a file up by it; later numbers (manifest, declaration) attach to the same file. If KGAC issues a pre-arrival number, Sila adopts it |
| **MicroClear integration** | Sila covers the weeks before the declaration; MicroClear the declaration, duty, inspection and release. The link is only the handoff: data in instead of retyping, outcomes back. Not a priority until KGAC agrees a pilot |
| **Shipping agents' cargo lists** | Parked until the pilot. Agents start as suppliers do: answering requests (arrival notice, delivery order) by link. Container positions come from the lines' own tracking and AIS, not from agents |
| **Corridors** | Parked: they pay off only when both ends and most of the trade run through the platform |
| **AI reading of uploads** | Agreed: invoice, packing list, transport document, certificate of origin and regulated-goods certificates; every field linked to where it was read; uncertain fields confirmed by the uploader; then the same checks. Runs in Kuwait in production |

## 4. Filing declarations

CargoX holds no brokerage licence. In Abu Dhabi the law lets a company file its own declaration, so companies (or their clearing agents) file through CargoX, the channel Abu Dhabi Customs approved. In Egypt CargoX carries only the exporter's documents; the importer or broker files in NAFEZA.

For Kuwait, the first question for KGAC is whether a company may file its own declaration (06 §4b: unconfirmed).
- **If yes:** importers file through Sila, brokers become optional. The Abu Dhabi route.
- **If no:** Sila needs its own licensed brokerage. Proposed in two steps: brokers stay free now, with the importer owning the file and free to switch broker; once filing is near automatic (or the channel exists), Sila's own brokerage takes clean, verified files at a low fixed fee. This changes the "partners over enemies" principle and waits for a decision.
