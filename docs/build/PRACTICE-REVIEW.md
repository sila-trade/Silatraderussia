# Practice review: what Sila decides on its own

16 October 2026. Every period, threshold and rule in the platform that rests on Sila's own judgement rather than on a
law, a trade rule (UCP 600, URC 522, Incoterms, ISBP) or the practice researched in `docs/build/TRADE-FLOWS.md`. Each
item gives what Sila does now, what the standard is in practice with its source, and a proposal. The owner's decisions
of 16 October are in the next section; the items below keep what Sila did before them.

## Decisions, 16 October 2026

| Item | Decision | What Sila does now |
|---|---|---|
| A1 | Fix | The credit is due by the day the proforma states for opening it ("Credit to be opened by, if it says", read by Autofill), else by the day the goods are due to ship. The proforma has no due date. `creditLeadDays` and `proformaLeadDays` are gone |
| A2 | Keep | 2 days before arrival by sea and air, 1 by road |
| A3 | Explained | No change |
| A4 | Fix | No expected day for an agency's release. (No rule was due "before release" any more; the fallback is removed with its period) |
| A5 | Fix | The officer may give a day to answer by when asking for documents; without one, the request has no due date |
| A6 | Fix | A transport document can be sent whenever the carrier issues it; its own date moves the file's departure |
| A7 | Open | Proposal in the reply: the appointment per shipment, as GCC Common Customs Law Art. 111 has it |
| A8 | Fix | No notice until a post's head sets one; until then officers hear of new files in their daily e-mail. New databases no longer carry the demo's notice days (5, 3, 2, 2) |
| A9 | Open | Verification asked only when an eBL passes through the supplier (already so); the 14-day period, open |
| A10 | Explained | No change yet |
| A11 | Keep | The certificate of origin due by the shipping date |
| B1 | Fix | One level: under half of Kuwait's import price, the level of the EU's published method; ~~the head of a post may set its own (10% to 90%)~~ (replaced 23 October by ADR 0029: one level at every post, targeting set centrally) |
| B2 | Fix | The per-kilo comparison with other shipments at the post is removed |
| B3 | Explained | No change |
| B4 | Open | Proposal in the reply: rounding to the whole kilogram, as DOCDEX 241 and UCP 600 Art. 14(d) |
| B5 | Explained | No change |
| B6 | Fix | Every signal states the fixed rule that gave it its level, under its line on the customs file |
| B7 | Fix | No score. Two words match when they are the same word or the same name in another spelling (the transliteration skeleton); no near spellings. A person: every word of the shorter name, the longer at most half as long again. A company: every distinctive word of the shorter name, and no other on the longer, or one other where two or more matched. Each match carries the words that matched, how, and those left over, and the reviewer sees them |

## Decisions, 18 October 2026

| Item | Decision | What Sila does now |
|---|---|---|
| A3 | Fix | No day of Sila's for the declaration's documents: no law sets one (GCC Common Customs Law). They fall due by the end of the free time the shipment's delivery order states (read by Autofill as "Free time ends"); until the delivery order is in, they have no due date. `declarationAfterArrivalDays` is gone |
| A7 | Fix | The appointment is signed for each shipment (GCC Common Customs Law Arts. 110–111): the file's appointment item holds that shipment's signed appointment, named for it. The brokerage stays the importer's broker until either ends it, with no period of Sila's. An importer opening a file with its broker signs as the file opens; a file given to a broker later, or opened by the broker for its client, waits for the importer's signature. `appointmentDays` is gone |
| A8 | Fix | Nothing about a file is e-mailed to customs or an agency. Notices about files sit on the post's or the authority's desk in Sila, with no e-mail and no daily digest; only what is for one person is e-mailed (the answer to an officer's question, the head's monthly brief, new rules for the head to sign; a post with no head named has these on its desk) |
| A9 | Fix | No period. A supplier is asked for verification only when an eBL passes through it (no new file takes one); it shows as not verified until it answers, and Sila's reviewers get no lapse notice. No other supplier is asked to verify: Kuwait's import rules don't require it, and Sila files nothing with customs itself (the broker files in MicroClear). `kybDays` is gone |
| A10 | Fix | A supplier's refused consignments count over its whole record on Sila, as Resolution 6/2023 Art. 6 sets no period: two refusals by the authority make its food high risk. `refusalLookbackDays` is gone |
| B3 | Fix | The export declaration and the invoice are compared on the same basis: in one currency (in two, only the goods and quantities are compared), each value on its Incoterms rule (the declaration's, else FOB, as an export value is FOB-type: UN IMTS 2010). On rules with the same costs in them the values agree to rounding; a price on a rule that includes more can't be lower, and one that includes less can't be higher. Quantities in the same unit agree to rounding. A difference flags: the invoice goes back to its sender, and the licensed broker may approve without it |
| B4 | Fix | Weights agree when they differ by under a kilogram (DOCDEX 241, UCP 600 Art. 14(d)); packages exactly. A difference flags: the documents go back to their senders, and the licensed broker may approve without them; the approval records that it went past the difference |
| B5 | Keep | 7 days, for now |
| Checks | Fix (revised the same day) | Missing documents and plain errors hold the licensed broker's approval; every other difference flags. Held until put right: a required document the declaration is made from not in, or not sent to the broker; the invoice's sums; a document used on another file; a consignee that isn't the import licence's holder (or a licence lapsing before arrival); a code not in Kuwait's tariff or prohibited goods; a barred origin. Flags, which the broker may approve past: the weights, the export declaration, the origin agreeing between documents, a reading its sender hasn't confirmed, a document the importer chose to add. A document a person sent back still holds it. Preparing the declaration is never held. What the approval went past goes on the file, and customs reads it where the file stands |
| B7 | Open | Checked against the tools in use: OFAC's Sanctions List Search, OpenSanctions' yente (open source, the screening API many fintechs self-host), and the commercial lists (LSEG World-Check, Dow Jones, LexisNexis Bridger). Sila's matcher is its own. Proposal: screen through yente on OpenSanctions data (a commercial data licence) or a provider, and registries through GLEIF (free), OpenCorporates or Dun & Bradstreet; each needs the owner's approval of its cost. Owner's direction: OpenSanctions per query (its hosted API, billed per query), nothing bought yet; Dun & Bradstreet later, listed under "Not connected yet" on the admin's monitoring page |

Found by reading every period in `web/src/lib/sila/periods.ts`, every document rule in `catalog.ts` (who owes it and
by when), every numeric threshold in the checks (`engine.ts`, `signals.ts`, `valuation.ts`, `server/src/screening`)
and the research's own list of what it could not confirm (TRADE-FLOWS §10).

## Fixed today

**Paid in advance (commit 8eb546b).** Sila had set the payment a week before shipping and the proforma three days
before that, copied from its own letter-of-credit defaults. Now the sale sets the days: the proforma has no due date
(the seller issues it on accepting the order), and the payment is due by the validity the proforma states, if it
states one (TRADE-FLOWS S3: a proforma states its validity; P1: the buyer pays before production or shipment).
Without a stated validity the payment has no due date and never shows as overdue.

## A. Dates Sila sets

### A1. Letter of credit: due 7 days before shipping, the proforma 3 days before that

- **Sila now:** `creditLeadDays` 7 and `proformaLeadDays` 3 (periods.ts), never earlier than the day after the file opens.
- **Practice:** the sale contract states when the credit must be opened. Where it is silent, English case law has the
  credit available by the start of the shipment period (*Pavia & Co v Thurmann-Nielsen*, CA 1952), and some judgments a
  reasonable time before it (*Kolmar v Traxpo*, 2010). No rule fixes a number of days. The proforma has no deadline of
  its own: the seller issues it on accepting the order (TRADE-FLOWS S3).
  Sources: [Pavia summary](https://swarb.co.uk/pavia-and-co-spa-v-thurmann-nielsen-ca-1952/),
  [Kolmar v Traxpo, ICC case summary](https://library.iccwbo.org/content/tfb/legalcases/LC2011_72.htm).
- **Proposal:** the credit is due by the date the contract or proforma states for opening it (a field on the proforma,
  "Credit to be opened by, if it says"); with none, by the day the goods are due to ship. No due date for the proforma.

### A2. Documents "before arrival": 2 days before by sea and air, 1 day by road

- **Sila now:** `beforeArrivalDays` (engine.ts `dueAt`), for every document due "before arrival" (the transport
  documents and a collection's draft).
- **Practice:** no Kuwaiti rule asks for documents before arrival. The sea manifest is due 36 hours after the ship
  enters port (GCC Common Customs Law Art. 30(e)); the broker files after the delivery order (TRADE-FLOWS S13–S14); by
  land the declaration may be filed before the truck arrives (Instruction 24/2026). Where other countries set advance
  deadlines they are before loading, not before arrival: Egypt's ACI 24 hours before loading for a direct bill (6 for a
  consolidated one, research/01), the WCO SAFE Framework 24 hours before loading for maritime containers.
  Sources: [WCO SAFE 24-hour rule, Japan Customs](https://www.customs.go.jp/english/summary/advance5/material04.pdf).
- **Proposal:** due by the arrival date itself, or by the customs post's notice period where its head has set one
  (see A8). No Sila lead of its own.

### A3. The declaration: due 1 day after arrival

- **Sila now:** `declarationAfterArrivalDays` 1.
- **Practice:** the GCC Common Customs Law sets no period for lodging the declaration (none in the corpus). What costs
  the importer is the carrier's free time, stated on its arrival notice or delivery order (Maersk Kuwait 5 days, RCL 8
  days for dry boxes), and goods left uncleared go to auction after the customs storage period (reported as 90 days).
  Sources: [RCL Kuwait import detention and demurrage, May 2026](https://www-imedia.rclgroup.com/CorpWEB/PDF/Surcharge/DND/DND-Kuwait-20260518-Import.pdf),
  [Arab Times on the 90-day storage period](https://www.pressreader.com/kuwait/arab-times/20200130/281608127412370).
- **Proposal:** no Sila due date for the declaration. The file shows the free time the carrier's arrival notice or
  delivery order states (`freeUntil`, already a field), as the day that starts costing money.

### A4. An agency's release: expected 3 days after arrival

- **Sila now:** `releaseAfterArrivalDays` 3, for PAFN's food release and PAI's conformity certificate.
- **Practice:** PAFN Resolution 6/2023 sets no period for results. It sets 30 days to re-export a refused consignment
  (Art. 41–42), 15 days to ask for a re-test (Art. 47), up to 15 days of temporary release for non-safety requirements
  and 48 hours to move the goods (Art. 56). The release comes when the agency decides, in its own system.
- **Proposal:** no expected date. The file shows the dates the agency itself booked (inspection, sampling) and its
  decision when recorded.

### A5. What customs or an agency asks for: due 2 days after it asks

- **Sila now:** `questionAnswerDays` 2.
- **Practice:** the authority that asks sets the period: up to 90 days for an original invoice against an undertaking
  (GCC Common Customs Law Art. 27(1)); 15 days under PAFN's temporary release (Art. 56).
- **Proposal:** the officer may give a date with the question; without one, the item has no due date.

### A6. A transport document: accepted from 1 day before departure

- **Sila now:** `transportDocBeforeDepartureDays` 1 (engine.ts `availableFrom`).
- **Practice:** the carrier issues its document when it has the goods: a bill of lading on loading (its on-board date
  is the shipment date, UCP 600 Art. 20(a)(ii)) or on receipt for a received-for-shipment bill, an air waybill on
  acceptance, a road consignment note on taking over. The day is the carrier's, not a count from the planned
  departure.
- **Proposal:** no gate by date. The document is accepted when issued; its own date (on-board date) moves the file's
  departure date, as it already does.

### A7. A broker's appointment: 12 months by default

- **Sila now:** `appointmentDays` 365, shown to the importer as the appointment's period.
- **Practice:** in Kuwait the importer gives its broker an Arabic letter of representation on its letterhead, signed
  by its authorised signatory and stamped (forwarders' Kuwait guides). No published validity: how KGAC records it is
  unconfirmed (TRADE-FLOWS §10.4).
  Source: [FIDI Kuwait import guide](https://asiantigersgroup.com/wp-content/uploads/2025/07/import/KUWAIT%20Import%20%E2%80%93%20FIDI%20Customs%20Guide.pdf).
- **Proposal:** the importer states the period when appointing (one shipment, or until a date it picks); no default.
  Confirm KGAC's practice with a broker.

### A8. A customs post's notice: 3 days before arrival unless the post sets its own

- **Sila now:** `postNoticeDays` 3: when officers are e-mailed at once, the daily e-mail's "arriving in the next 3 days".
  The "less notice than the post asks for" signal already shows only where a post has set its own.
- **Practice:** no rule. Pre-arrival processing (WTO Trade Facilitation Agreement Art. 7.1) sets no period; each
  administration sets its own.
- **Proposal:** no default. The head of each post sets the notice; until then, officers are e-mailed in the daily
  e-mail only.

### A9. A foreign supplier's verification: 14 days to give what Sila asks

- **Sila now:** `kybDays` 14.
- **Practice:** none in trade; this is Sila's own onboarding policy. Banks set their own periods for customer due
  diligence.
- **Proposal:** your call as product policy; or no period, with the supplier's status simply shown as unverified until
  it answers.

### A10. A supplier's refused consignments: counted over 365 days, cited to PAFN Resolution 6/2023 Art. 6(2)

- **Sila now:** `refusalLookbackDays` 365, with that citation.
- **Practice:** Art. 6 makes high-risk "foods whose analytical record shows repeated non-conformity"; it sets no period.
  The citation is wrong.
- **Proposal:** count the supplier's whole record on Sila (no window), and correct the citation to say the article
  sets no period.

### A11. The certificate of origin: due by the shipping date

- **Sila now:** O-COO, O-COO-GCC and O-COO-ARAB are due `before_shipping`.
- **Practice:** a chamber issues the certificate on the exporter's invoice around shipment, and preferential regimes
  allow it after shipment, marked "issued retroactively" (ASEAN: up to 12 months after shipment). Kuwait needs it for
  the declaration (TRADE-FLOWS S14).
  Source: [ASEAN rules on issuing certificates of origin](https://asean.org/wp-content/uploads/2021/08/Rule-2-Issuance-of-CO.pdf).
- **Proposal:** due with the other documents before arrival (A2), not by the shipping date.

## B. Thresholds in the checks

### B1. Value against Kuwait's own imports: under 70% "worth a check", under 50% "look closely"

- **Sila now:** `WORTH_A_CHECK` 0.7 and `LOOK_CLOSELY` 0.5 (valuation.ts), against UN Comtrade unit values for the same
  HS 6 and country; the lower of two years and the measure kinder to the trader. All Sila's choices
  (research/18 §7 records them, without a source).
- **Practice:** the WCO's guidelines on valuation databases: a risk tool only, never a value; a gap alone is not a
  reliable sign of risk; each administration sets its own use. The EU's published method (OLAF, textiles and footwear
  from China) flags declarations under half of a cleaned average price, a level the WCO describes as deliberately
  conservative.
  Sources: [WCO guidelines on valuation databases](https://www.wcoomd.org/en/topics/valuation/instruments-and-tools/guidelines.aspx?p=1),
  [WCO News on OLAF's lowest acceptable price](https://mag.wcoomd.org/?p=2300).
- **Proposal:** one level, the published one: under 50% of the benchmark. Drop the 70% level. The head of each post may
  set its own level in the rules it signs.

### B2. Value per kilo against other shipments at the post: under half the median of at least 2

- **Sila now:** signals.ts, at least two other shipments of the same HS 6 at the post.
- **Practice:** OLAF's averages come from all declarations over years, cleaned of outliers; two shipments are no
  sample. No standard supports this.
- **Proposal:** remove this signal; B1 covers value against published statistics.

### B3. Export declaration against the invoice: invoice under 95% of the export value; quantities apart by over 0.5%

- **Sila now:** engine.ts `exportGaps`.
- **Practice:** no published tolerance; the export declaration and the invoice describe the same sale, and differences
  come from the Incoterm (FOB on export, the invoice's own terms) and the exchange rate.
- **Proposal:** compare on the same basis (the export value against the invoice's FOB value at the declaration's
  rate) and flag any difference beyond rounding; or the post sets the tolerance.

### B4. Weights on the invoice, packing list and transport document: 0.5% apart; packages exactly equal

- **Sila now:** engine.ts `sameWeights`.
- **Practice:** documents' data need not be identical but must not conflict (UCP 600 Art. 14(d)); an ICC DOCDEX
  decision accepted 1,627.7 kg against 1,627.0 kg as rounding. Customs compares against the manifest and asks the
  carrier to justify a shortage (GCC Common Customs Law Art. 34). No percentage tolerance in either.
  Source: [DOCDEX 241](https://library.iccwbo.org/content/tfb/docdex/241.htm).
- **Proposal:** weights agree when they differ only by rounding to the whole kilogram; any other difference is flagged.

### B5. An approval still missing within 7 days of arrival: a signal to customs

- **Sila now:** signals.ts, `days <= 7`.
- **Practice:** none.
- **Proposal:** within the post's notice period (A8); with none set, no signal.

### B6. Signal levels and order (high, medium, low)

- **Sila now:** Sila grades each signal and lists the highest first.
- **Practice:** customs grades risk in its own system (MicroClear's lanes); no standard for a pre-arrival list.
- **Proposal:** keep the order as a presentation choice, but show the rule behind each signal instead of a level; or
  the post sets the levels in its signed rules.

### B7. Sanctions name matching: Jaro-Winkler 0.93 or more on long names, token overlap 0.8 or more

- **Sila now:** server/src/screening/match.ts; every possible match goes to Sila's reviewer, never decided by the
  score.
- **Practice:** no regulator prescribes a score. The EBA's guidelines on restrictive measures (in force end of 2025)
  expect firms to calibrate fuzzy matching to a documented risk appetite and show it catches transliterations; OFSI
  fined a bank in November 2025 for a missed transliterated name.
  Source: [AML Analytics on screening calibration](https://aml-analytics.com/2026/05/19/sanctions-screening-threshold-calibration-meeting-regulatory-expectations-with-evidence/).
- **Proposal:** keep the scores, write down the calibration (what they catch and miss, tested on Arabic and Chinese
  transliterations of listed names), and review them yearly.

## C. Rules resting on practice not yet confirmed (TRADE-FLOWS §10)

| # | What Sila does | Unconfirmed point | Proposal |
|---|---|---|---|
| C1 | When the buyer didn't insure, nothing is added for insurance in the customs value (value.ts) | How KGAC values insurance when none is shown (§10.2). The WTO Valuation Agreement Art. 8.2 leaves it to each member | Confirm with KGAC or a broker before changing |
| C2 | The certificate of origin form asks "Stamped and legalised"; the invoice's note says "legalised by a chamber of commerce" | Whether KGAC still requires embassy legalisation of the invoice and CO in 2026 (§10.1) | Confirm |
| C3 | Only a licensed broker files the declaration | Whether a company may file its own (§10.3): the GCC Common Customs Law Art. 110 allows owners with an authorisation; KGAC says through a licensed broker | Confirm |

## D. Product settings no trade practice governs

These never appear as a party's obligation; they set when Sila reminds, lists or e-mails. Listed so every number is
in front of you.

| Setting | Value | Where |
|---|---|---|
| Reminders: documents due within | 2 days, at most once every 20 hours | periods.ts `reminderWindowDays`, `reminderGapHours` |
| A reminder offered for documents due within | 7 days | `remindWithinDays` |
| "Due soon" on a desk | 14 days | `dueSoonDays` |
| A company paper shown as expiring | 60 days before | `paperExpiryWarnDays` |
| A file's first requests "went out today" | 12 hours | `freshFileHours` |
| The day's round (briefs, reminders, daily e-mail) | 07:00 Kuwait time | `dailyRoundHour` |
| Sanctions and registry screening | every day, 06:00 Kuwait time | kyb.ts |
| A bank's exchange link | 30 days, renewed for 30 at each presentation; as long as the credit for its issuing bank | `bankSpaceDays`. To check: under a collection against acceptance with a long usance, whether the link stays open until maturity |
| The integrity brief | monthly, per post | brief.ts |

## Checked and grounded

For completeness, what was checked and rests on a rule or researched practice: presentation within 21 days of shipment
(UCP 600 Art. 14(c)); 5 banking days to examine (Art. 14(b)); insurance at 110% where a credit doesn't say (Art.
28(f)(ii)); the invoice and packing list before shipping (export clearance needs them: Incoterms 2020 A7, TRADE-FLOWS
S7); health certificates before shipping, dated after production (PAFN Resolution 6/2023); an agriculture import licence
before the goods leave (GCC agricultural quarantine law Art. 15: no entry without it, the phytosanitary conditions met
before departure); the delivery order on arrival (TRADE-FLOWS S13); the supplier asked for its shipping documents only
once the credit is in or the advance payment received (P4.9, P1.3); the order of a collection (URC 522, P3).

## Decided 20 Oct

| Question | Decision | Basis |
|---|---|---|
| C1 / notional insurance | Sila adds the premium the buyer's insurance document states, and nothing where there is none; the sheet says "None on the file". A figure customs adds is its decision in MicroClear | GCC Common Customs Law, implementing rules on value (insurance until arrival); WTO Valuation Agreement Art. 8.3 (additions only on objective and quantifiable data). No Kuwaiti or GCC flat rate is published |
| MOH cosmetics | Every agency-29 line (medicines, devices, health and cosmetic products) is asked, per shipment: the invoice naming the maker (a flag until it does), the finished product's certificate of analysis for each batch (supplier), and the agent's release request letter (importer, `G-RELREQ`). Registration stays in MOH's own register, not asked per shipment | MOH Decision 211/2022 Arts. 1, 3, 4 (corpus) |
| Certificate of analysis batches | One certificate per batch: each batch on the packing list has one naming it, and none names a batch not shipped (`analysis-batches`). One document may carry several batches' certificates. Either is a plain error, as for a health certificate of other batches: the certificate goes back to its sender and the declaration waits for the batches' own | MOH Decision 211/2022 Art. 3(2); PAFN's analysis of the batch |
| MT103 against the proforma | The seller's confirmation that the money reached its account stays the gate; the MT103 holds nothing. Its amount and currency are checked against what the proforma asks before shipment (the deposit, where it states one), and its account against the proforma's (`transfer`): a flag for the two parties, never a hold | Practice: a seller ships on funds received; a changed beneficiary account is the mark of payment fraud |
| PAAF plant quarantine | Every plant consignment is asked PAAF's import permit and the exporting country's phytosanitary certificate, and is inspected at entry. Where PAAF lifted either for the goods, the importer records PAAF's decision with its reference (`recordExemption`); the document is no longer asked | GCC Agricultural Quarantine Law (Kuwait Law 19/2009) Arts. 15(1)–(3), 17, 18 |
| Trading posts | Every customs office that clears trade files is a post: Shuwaikh, Shuaiba and Doha ports, Kuwait International Airport's air cargo, and the Nuwaiseeb, Salmi and Abdali land borders. Doha Port (the dalprodukt and small-craft port, UN/LOCODE KWDOH) was the one missing. Express courier and postal parcels aren't posts of their own: they clear at the airport through the couriers' and the post's channels, on a courier waybill or the UPU's CN 22/CN 23 declaration rather than a bill of lading or an air waybill. They come in as their own kind of file when Sila carries parcels, not as posts | KGAC's customs offices; UPU Convention (CN 22/CN 23) |
| Open files when a rule changes | A new or changed rule reaches a running file where nothing has happened yet on the step it changes: a requirement added is asked unless the declaration is approved; one dropped leaves the file only while nothing was sent for it; one changed applies while its document isn't in. The file's history records each change, whoever owes an added document is asked for it on its request, and the importer and its broker are told (`applyRules`, for rules added, turned on or off, or published with a release; the same at every post, ADR 0029) | Decided 20 Oct; the hosted files were cleared, so it governs the next change |
