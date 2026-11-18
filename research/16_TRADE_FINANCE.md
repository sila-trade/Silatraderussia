# 16 · Banks on a Kuwaiti import, and the bank's link in Sila

How banks take part when an importer pays by letter of credit or cash against documents, where Kuwait's banks and law stand on digital documents, and what the bank does in Sila. Decision (October 2026): the bank works from a **request link** to the shipment file, like the supplier, the forwarder and the shipping agent. It has no workspace of its own.

## 1. Why it matters

- Imports paid by letter of credit or against documents go through the banks, and the importer can't collect the goods until the bank releases the documents. NBK alone handled more than 22,000 trade finance transactions worth KD 4.2 billion in its 2024 review period, over 30% of Kuwait's trade finance business ([Euromoney, 2025](https://www.euromoney.com/article/zivic6edu348wcc4s4g0c00/corporate-banking/kuwaits-best-transaction-bank-2025-nbk/)).
- Documents fail the bank's check far more often than not: ICC estimates 60–70% of presentations under letters of credit are refused on first presentation, mostly for inconsistencies between documents ([ICC briefing on discrepancy rates](https://library.iccwbo.org//content//tfb//BRIEFINGS//20220627_TA_Briefing_No3_reducing_discrepancy_rates.pdf); [Trade Finance Global](https://www.tradefinanceglobal.com/letters-of-credit/presentation-of-documents/)). Each refusal costs fees and days, while the goods wait at the port.
- Sila already checks the same inconsistencies (weights, packages, codes, invoice arithmetic, consignee, a reused invoice) as each document arrives, before anything reaches a bank.

## 2. How it runs today

**Cash against documents (URC 522).**
1. The supplier ships and hands the originals (bill of lading, invoice, certificate of origin) to its bank.
2. That bank couriers them to the importer's bank in Kuwait.
3. The importer pays, or accepts a bill of exchange, and the bank releases the originals.
4. With the original bill of lading the importer gets the delivery order.

**Letter of credit (UCP 600).**
1. The importer's bank issues the credit, listing the documents and terms (latest shipment date, expiry, description of goods).
2. The supplier ships and presents the documents to its bank.
3. The issuing bank examines them against the credit within five banking days. Discrepancies mean a refusal, or a waiver from the importer.
4. If compliant, the bank pays and releases the documents to the importer.

In both cases the paper travels by courier, and the goods can't be collected until the originals reach the importer.

## 3. Where Kuwait's banks are

- **Online issuance, paper presentation.** Burgan Bank's TBS Online issues and amends letters of credit and guarantees entirely online ([Al Bawaba, 2025](https://www.albawaba.com/business/pr/burgan-bank-advances-corporate-banking-1615053)). KFH puts a QR code on its credits and guarantees so beneficiaries can check them ([KFH, 2025](https://www.kfh.com/en/home/Personal/news/2025/KFH-Adds-QR-Code-to-Trade-Finance-Transactions-and-Letters-of-Guarantee.html)). Boubyan is building a corporate platform for invoices and payments ([Euromoney](https://www.euromoney.com/article/2add0ip7g4m3soecbak8w/sponsored-content/boubyan-bank-plans-corporate-banking-expansion)).
- **No electronic presentation yet.** No Kuwaiti bank publicly accepts documents under eUCP or an eBL from a platform, and none publishes a trade API (research/03).
- **The rules allow it.** eUCP 2.1 supplements UCP 600 for electronic records, aligned with MLETR; eURC 1.0 does the same for collections ([ICC](https://iccwbo.org/news-publications/news/icc-banking-commission-releases-new-erules-use-electronic-documents/)). A credit or collection that says so can be presented electronically, in whole or in part.
- **CargoX's precedent.** Egypt's QNB ALAHLI and the EBRD tested letters of credit presented through CargoX on the Contour network ([CargoX](https://cargox.io/content-hub/ebrd-and-qnb-alahli-contour-cargox-platform)). It was a test, not a production service.

## 4. The law

- Law 20/2014 on electronic transactions excluded negotiable instruments and documents another law requires in writing. The Maritime Law requires the bill of lading to be written, so it fell outside ([Kuwait University journal](https://journals.ku.edu.kw/jol/index.php/jol/article/download/3039/2869)).
- **Decree-Law 148/2025** (in force 2 November 2025) broadened Law 20/2014: electronic records and signatures have the same effect as paper, and electronic registers kept by competent authorities are proof of rights ([Legal500](https://www.legal500.com/developments/thought-leadership/kuwait-enacts-decree-law-no-148-of-2025-amending-the-electronic-transactions-law/); [GLA & Company](https://www.glaco.com/blog/kuwait-enacts-decree-law-no-148-of-2025-amending-the-electronic-transactions-law/)). The published commentaries don't say whether the exclusions for negotiable instruments and the bill of lading were lifted. **To confirm with Kuwaiti counsel**: if they were, research/13's choice of English law for title-carrying eBLs could change to Kuwaiti law.
- Kuwait has not adopted MLETR; Bahrain and ADGM have.

## 5. The bank in Sila: a link to the file

When the importer chooses cash against documents or a letter of credit, the file names the importer's bank, and the bank gets a link to that file, sent by Sila when the documents are ready for it. Nothing to install and no account to open: the link is the bank's access, as for the supplier.

**On the link the bank can:**
1. **See the documents** the credit or collection calls for, each signed by its sender, with Sila's checks against the others.
2. **Check them against the terms.** The importer or the broker enters the credit's terms when opening the file (documents required, latest shipment date, expiry, amount, description); the link shows each one against what the documents say, and flags what disagrees.
3. **Under a letter of credit, record its examination** (UCP 600 Art. 14, 16): the documents comply, or the discrepancies, which go to the importer to waive or to the supplier to fix. A waiver goes back to the bank, which decides whether to accept it.
   **Under a collection there is no examination** (URC 522 Art. 12): the bank checks that the listed documents are there and presents them for payment. Sila's checks show for reference; the importer decides whether to pay.
4. **Record payment and release the documents** to the importer. With paper originals, the file then shows them on their way; with an eBL (later), the bank holds title until it is paid and endorses it to the importer.

**What the others see:** the importer's payment step shows "With your bank: checked, waiting for payment" and then "Released"; the broker sees when the importer can collect; the supplier sees when its bank has been paid.

**What it doesn't do:** issue credits (that stays in the bank's own system), move money, or replace the bank's examination. Sila prepares the documents and the comparison, and records the outcome.

### 5.1 A document set for any bank, on request

Most banks will not open a link at first, and the seller presents to its own bank, not to the importer's. So any of the seller, the importer or its broker can make a **document set for the bank** from a file paid by letter of credit or collection, whenever they need one:

- **What goes in:** the documents the credit or collection calls for, picked to begin with, plus any other the bank asks for (packing, weight, inspection, health and origin certificates, insurance, the draft). Each at its current version; the set keeps that version even if the document is corrected later. Customs, port and company papers are never offered.
- **The schedule (page 1):** the credit or collection and the bank (or a bank outside the file, named with its reference), applicant and beneficiary (drawee and drawer), amount, latest shipment and expiry, the goods, who made the set and when; Sila's pre-check against the terms; the documents with number, date, issuer and fingerprint. Then each document, a page each, as one PDF.
- **The pre-check** is fixed rules on the case and the confirmed fields: every document called for is in the set; the invoice within the credit (or the collection's amount); the transport document dated by the latest shipment date; made before the expiry; within 21 days of shipment (UCP 600 Art. 14 c, unless the credit sets another period); the buyer on the transport document; the documents agree. It is stored with the set as it stood. The bank's examination is its own; the schedule says so.
- **Copies and title:** a paper bill in the set is a copy, and the schedule says to present the originals where the credit calls for them; an eBL's title passes only by transfer in Sila.
- **Verifiable:** the set has a reference (BDS-…). Anyone can enter it at sila.kw/verify and see the documents in it, their senders, and whether a newer version has since replaced any of them.
- **Who sees a set:** the company that made it, and the importer and its broker. The seller sees only its own.
- **The guide:** once every document the credit calls for is in, the seller's next step is to make the set and present it to its bank.

## 6. In the shell

- The payment step on files paid by letter of credit (SF-26-0415) or cash against documents (SF-26-0405) names the bank and opens its link.
- A bank link page: the file, the documents, the terms against what the documents say, and the actions for its rules: for a credit, comply / discrepancies / accept the importer's waiver / paid and released; for a collection, paid and released.
- The tyres (SF-26-0415) are paid by letter of credit; the steel (SF-26-0405) by documentary collection.
- A document set for the bank from the file's documents tab (the importer, the broker, the seller) or the supplier's request link; the seller's guide offers it once the credit's documents are in.
- Notices for the importer and the broker at each step; history entries on the file.
- The eBL held by the bank as security is shown as coming later (research/13, stage 3).

## 7. Open questions

- Which bank to approach first. NBK carries the most trade finance; Burgan and KFH are furthest along online.
- Whether banks will record payment in Sila, or only read the file.
- Counsel's view on Decree-Law 148/2025 for the bill of lading.
