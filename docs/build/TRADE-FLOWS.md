# Trade flows: an import into Russia, step by step

The real-world order of an import into Russia, by sea, air and road, under each payment term. Sila follows it step for
step: no step earlier than its precondition, no document to a party that does not receive it in practice. Where a rule
or practice could not be confirmed it says **unconfirmed**; the full list is in §10.

Sila holds this order as data in `web/src/lib/sila/workflow/` (what must happen before what, by the choices the file
was opened with), and checks every walk of every configuration against it; the chronology each configuration follows
is the reviewed table `docs/build/WORKFLOW-TABLE.md`. The step numbers (S1–S21, P1–P4) are the ones the workflow layer
and the act table cite.

Sources are cited in brackets and listed in §9. The law is cited as Sila's library holds it, from the official sources
(`web/public/law/`): ТК ЕАЭС is the EAEU Customs Code, КТМ РФ the Merchant Shipping Code.

**Parties.** Importer (buyer, consignee or endorsee; a Russian company or individual entrepreneur, the declarant);
customs representative (the authorised signatory, in the FCS register); supplier (seller, shipper, LC beneficiary,
collection principal); buyer's bank (LC issuing bank; collecting and presenting bank under a collection; the
importer's currency control agent); seller's bank (advising, confirming or nominated bank under an LC; remitting bank
under a collection); carrier (line, NVOCC, airline, road or rail carrier) and its agent at the Russian port or airport;
customs (FCS, its posts); the controlling bodies (Rosselkhoznadzor for veterinary and plant quarantine control,
Rospotrebnadzor for sanitary control); the unified registers of conformity documents (Rosaccreditation) and the
labelling system (Честный ЗНАК).

---

## 1. Standing prerequisites (before any shipment)

| Party | Must already hold | Rule |
|---|---|---|
| Importer | State registration as a Russian company or individual entrepreneur. Release for home use is declared by an EAEU person that is party to the deal with the foreign seller | 129-ФЗ; ТК ЕАЭС ст. 83 |
| Importer | A qualified electronic signature for its documents with customs, and access to the participant's personal account on the FCS site (as a condition, **unconfirmed**) | 63-ФЗ; 289-ФЗ ст. 282 |
| Importer | An account with an authorised bank, its currency control agent. A contract over the threshold Instruction 181-I sets is put on record at the bank before the first payment under it or the goods' import (3 million roubles for an import contract, **unconfirmed** against the instruction's current wording) | 173-ФЗ ст. 19, 23; Bank of Russia Instruction 181-I |
| Importer (veterinary goods) | Registration in FGIS Mercury; Rosselkhoznadzor's permit to import where the goods need one | Decision 317, приложение 2; Minselkhoz Order 862 |
| Importer (labelled goods) | Registration in the labelling system; the identification codes ordered and applied before the goods enter, for the groups whose rules say so | ПП 515/2019 and the group's own decree (ПП 860, 1956, …) |
| Importer (regulated goods) | The certificate or declaration of conformity in the unified register, issued to an applicant registered in the EAEU (as a rule the importer or the maker's authorised representative) | Decision 130/2021, приложение 1, п. 2, 4 |
| Importer (LC) | A credit line or cash cover at its bank | The bank's own terms |
| Customs representative | Inclusion in the FCS register of customs representatives: civil liability insurance, security for the performance of its duties, no customs payments overdue | ТК ЕАЭС ст. 401, 402, 405; 289-ФЗ ст. 346, 348 |

---

## 2. The spine of an import (any payment term)

Steps S1–S21 run in this order, except that after S14 the controlling bodies (S15) and payments, document checks and
inspection (S16–S17) run side by side; S18 needs all of them. In Russia the declaration may be filed before the goods
arrive (ТК ЕАЭС ст. 114), so S14 can come before S12 and S13. Payment-term steps (P1–P4, §4) slot in where marked.
"Never to" lists the parties that must not receive what the step produces.

### 2.1 The deal

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S1 | Importer | Its registration (§1); the goods' 10-digit ТН ВЭД ЕАЭС code, with the measures the code bears (bans and restrictions, technical regulations, veterinary, plant quarantine and sanitary control, labelling) | Asks for a quote | Enquiry → supplier; quotation → importer | Banks, carrier, customs, controlling bodies | Commercial; ТН ВЭД ЕАЭС (Decision 80/2021) |
| S2 | Importer, supplier | Quotation | Agree the foreign trade contract with its specification: goods, price, **Incoterm 2020 and named place**, **payment term**, **transport document form** (order B/L, straight B/L, sea waybill, eBL, AWB, CMR, SMGS), the documents the seller must deliver (invoice, packing list, certificates), the delivery and payment dates | Contract → supplier; the contract's details → the importer's bank (currency control) | Carrier | ГК РФ ст. 454–491, 506–524; Incoterms 2020; 173-ФЗ ст. 19 (the importer must see the goods imported against what it paid, or the money returned). A credit is separate from the contract (UCP 600 Art. 4(a)); the agreed order changes only as both parties agree. The contract and its specification go to customs with the declaration (S14) |
| S3 | Supplier | Accepted order or contract | Issues the proforma invoice: seller and buyer, goods, quantity, unit and total price, currency, Incoterm and named place, payment term, estimated shipment date, validity, and the seller's bank account (transfer) or beneficiary details (LC). What Sila asks of it: only what is done on it before shipment: number, date, lines (description, quantity, price), currency, Incoterm; paid in advance, also the seller's bank, SWIFT and account and the amount asked before shipment; under a credit, the seller's bank, SWIFT and account | Proforma → importer; importer → its bank with an LC application or a transfer order | Customs and controlling bodies (it is no declaration document; customs may ask for it in a value check, §8), carrier, advising bank (UCP 600 Art. 4(b)) | Commercial; the code, origin, packing and weights are the commercial invoice's (S6) |
| S4 | By payment term | Proforma | **Advance**: P1 (pay before production or shipment). **Open account**: nothing before shipment (P2). **Collection**: agree the collecting bank (P3). **LC**: P4.1–P4.8 must be complete before the supplier ships | See §4 | | |

### 2.2 At origin

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S5 | Seller under C and D terms; buyer or its forwarder under EXW, FCA, FAS, FOB | Incoterm; under an LC the credit's latest shipment date, ports, partial shipment and transhipment terms | Books carriage | Booking confirmation → shipper and forwarder | Customs, controlling bodies, banks | Incoterms 2020 A4/B4 |
| S6 | Supplier; its chamber; the exporting country's veterinary and plant protection services | Goods produced | Makes the commercial invoice and the packing list; obtains the certificate of origin where the importer claims a tariff preference (form A, СТ-1 from a CIS country, the certificate a free trade agreement sets); the exporting country's veterinary certificate (on the form agreed with the EAEU) for goods under veterinary control; its phytosanitary certificate for quarantine products of high phytosanitary risk; applies the labelling codes the importer ordered. The conformity document is the EAEU's, obtained by the applicant registered in the EAEU, not by the supplier abroad | Documents held by the supplier until S11 | Customs and the controlling bodies receive nothing from the supplier directly; they get the documents through the importer and its customs representative | ТК ЕАЭС ст. 28–29 (origin declared; a certificate for a preference, ст. 314), 108; Decision 60/2018 (Rules of origin for the preferences); Decision 607 (veterinary certificates); Decision 318 (plant quarantine); Decision 130/2021 |
| S6a | Supplier's forwarder at origin, as the supplier's agent | The supplier's request for its documents, handed over | Sends the supplier's shipping documents for it, as the supplier gives them over; they stay the supplier's (issued and signed by it). The supplier may take the request back | Documents → importer | | Common practice (the shipper's forwarder handles its export documents) |
| S7 | Seller (buyer under EXW) | Invoice, packing list, any export licence | Export clearance in the origin country | Export clearance → carrier at loading | Not a Russian import document | Incoterms 2020 A7/B7 |
| S8 | Shipper, carrier | Export clearance; shipping instructions (consignee and notify per payment term, §5); verified gross mass for containers | Loads; the carrier sends customs the preliminary information on the goods before they arrive | Loading record; preliminary information → customs | | SOLAS VI/2 (VGM); ТК ЕАЭС ст. 11; Decision 56/2018 (road), 62/2018 (air) |
| S9 | Carrier (or NVOCC issuing its own bill) | Goods loaded (or received); shipping instructions | Sends the draft, then issues the transport document in the form the contract (and credit) calls for | B/L full set, sea waybill, eBL, AWB, CMR or SMGS waybill → shipper | Customs and controlling bodies (they get the data from the carrier's preliminary information and arrival documents, and a copy from the declarant) | КТМ РФ ст. 142–148; Montreal Convention Art. 4–11; CMR Art. 4–9; SMGS; UCP 600 Art. 19–25 |
| S9a | Owners or charterers (the master or their agent) | Bulk loaded on a chartered vessel (grain, cement, steel); the charter party | Issue a charter party bill of lading, stating it is subject to the charter party and its date; no containers. The seller's weight certificate (draft survey or weighbridge) gives the weight in place of a packing list | Charter party B/L full set → shipper | | КТМ РФ ст. 115, 119, 120 (the charter and the bill under it); UCP 600 Art. 22 (the banks don't examine the charter party) |
| S9b | Forwarder (multimodal transport operator) | Goods taken in charge at origin for carriage by sea to a port abroad and on by truck to the EAEU border or a customs office inland; by sea to an EAEU port (Saint Petersburg, Novorossiysk, Vladivostok) and on by rail to a station inland, the file is opened as a sea file, on the line's bill of lading, and declared at the station (the owner, 22 December 2026) | Issues one multimodal bill of lading covering both legs by road (FIATA FBL, usually), a document of title: its originals go to the importer by courier or through the banks, not with the goods. By sea and on by rail, the forwarder files the transit declaration at the port, and the goods travel inland under customs transit | Multimodal B/L full set → shipper | | UCP 600 Art. 19; ТК ЕАЭС ст. 142–152 (customs transit) |
| S10 | Insurer, for the party the Incoterm names (§3) | Value, voyage | Cover from the moment risk passes | Insurance policy or certificate → seller (CIF, CIP) or buyer (other terms) | Carrier, controlling bodies. Customs gets the insurance as a figure in the customs value (Decision 160/2018) | Incoterms 2020 A5/B5; under an LC dated no later than shipment, cover notes refused (UCP 600 Art. 28(c), (e)) |
| S11 | By payment term | Transport document and the documents of S6, S10 | Documents travel: P1/P2 seller → buyer direct; P3 seller → remitting bank → collecting bank → buyer on payment or acceptance; P4 seller → nominated bank → issuing bank → buyer on payment | See §4 | Customs and controlling bodies | URC 522; UCP 600 |

### 2.3 Arrival and delivery order

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S12 | Carrier (or its agent) | Vessel, flight, truck or train arriving | Notifies customs of the arrival and presents the transport and commercial documents it holds; the goods go to temporary storage unless they were declared before arrival; sends the arrival notice to the notify party | Arrival documents → customs; arrival notice → importer (and the bank where it is the notify party) | Controlling bodies (they act at the checkpoint, S15) | ТК ЕАЭС ст. 88–89 (arrival), 98 (temporary storage); Montreal Convention Art. 13(2) (air: notice on arrival) |
| S13 | Carrier's agent at the port or airport | **Sea, order B/L:** one original endorsed to the importer (or in blank) by the last holder; **straight B/L:** an original, handed in by the consignee it names; **sea waybill:** the named consignee's identity; **eBL:** its surrender to the carrier; **telex release:** the origin office's surrender; all sea: the line's local charges and any freight collect paid, a power of attorney for whoever collects; **air:** no delivery order: the consignee named on the AWB (or the consignee bank's release) takes the goods at the airport's temporary storage warehouse on paying the charges due (Montreal Convention art. 13); **road, rail:** no delivery order (S13 does not occur) | Issues the delivery order (the release of the goods to the consignee) | Delivery order → importer, which hands it to whoever clears and collects the goods (its customs representative as a rule) | Supplier, banks | КТМ РФ ст. 147 (the goods delivered on the first original handed in, the others void), 158 (to whom the goods are delivered), 160 (the charges, and the carrier's lien) |

### 2.4 Customs and the controlling bodies

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S14 | Customs representative | Its contract with the importer; the contract and its specification; the commercial invoice; the transport document; the packing list; the certificate of origin for a preference; the conformity document's number in the register; the permits and licences the code needs; the customs value declaration | Fills in the goods declaration (ДТ) and files it electronically in the customs system, signed with its electronic signature; may file it before the goods arrive (preliminary declaration): the release is refused if the goods aren't in the customs control zone within 30 days of its registration | **The declaration's registration number** → importer | Banks, supplier, carrier. Bank papers are never attached (§8) | ТК ЕАЭС ст. 104, 105, 108, 111, 114, 401, 405; 289-ФЗ ст. 95–101; Decision 257 (the declaration's form and how it is filled in); Decision 160/2018 (the customs value declaration) |
| S15 | Rosselkhoznadzor, Rospotrebnadzor (and any other body the code names) | The goods at the checkpoint; the declaration filed | Veterinary and plant quarantine control at the checkpoint and at the destination; sanitary control against the state registration certificate; the conformity document checked in the unified register by customs; permits and licences checked by their reference in the declaration | The body's decision in its own system → customs and the importer | Banks, supplier | Decision 317, 318, 299; Decision 130/2021; EAEU Treaty, приложение 7 (non-tariff measures) and Decision 30 |
| S16 | Declarant or its customs representative | The registered declaration | The customs duties, taxes (import VAT, excise) and the customs fee are paid from the payer's advance payments on its single personal account with customs | Payment, recorded against the declaration | | ТК ЕАЭС ст. 46; 289-ФЗ ст. 28, 35; ПП 1637/2024 (customs fees) |
| S17 | Customs | Registered declaration with its documents; payment | Checks the declaration and its documents, selects goods for inspection by risk management; inspects in the presence of the declarant or its representative where it chooses to | Check results; inspection report where one is made | | ТК ЕАЭС ст. 310, 322, 324–325, 378 |
| S18 | Customs | The checks done; every body's decision; payment | Releases the goods (within 4 hours of the declaration's registration, as a rule) | Release, recorded in the customs system → declarant, the temporary storage warehouse | | ТК ЕАЭС ст. 118–119 |

### 2.5 Out of the port

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S19 | Customs representative or transporter | Customs' release; the line's release (S13); the terminal's and warehouse's charges paid | Takes the goods out of the temporary storage warehouse or terminal | Gate-out record | | ТК ЕАЭС ст. 98–102 (temporary storage); the terminal's tariff |
| S20 | Importer | Goods released | Puts them into circulation: veterinary goods' accompanying documents in FGIS Mercury; labelled goods entered into circulation in the labelling system | Records in Mercury and in the labelling system | | Minselkhoz Order 862; ПП 515/2019 and the group's decree |
| S21 | Importer's transporter | Unloaded container | Returns the empty to the terminal or depot the line names, within free time | Return receipt | | The line's tariff (demurrage and detention) |

---

## 3. Incoterms 2020: who does what

| Term | Books main carriage | Export clearance | Insurance | Import clearance (Russia) | Risk passes |
|---|---|---|---|---|---|
| EXW | Buyer | Buyer | No obligation; buyer insures its own risk | Buyer | At seller's premises |
| FCA | Buyer | Seller | No obligation; buyer insures its own risk | Buyer | On delivery to buyer's carrier. Buyer may instruct the carrier to issue an on-board B/L to the seller (A6/B6), for an LC |
| FAS, FOB | Buyer | Seller | No obligation; buyer insures its own risk | Buyer | Alongside / on board at the port of shipment |
| CFR, CPT | Seller | Seller | No obligation; buyer insures its own risk | Buyer | On board (CFR) / handed to the first carrier (CPT) |
| CIF | Seller | Seller | **Seller**: minimum Institute Cargo Clauses (C), at least 110% of contract value, buyer able to claim | Buyer | On board |
| CIP | Seller | Seller | **Seller**: Institute Cargo Clauses (A), at least 110% | Buyer | Handed to the first carrier |
| DAP, DPU | Seller | Seller | No obligation; seller insures its own risk to destination | Buyer | At destination |
| DDP | Seller | Seller | No obligation; seller insures its own risk | Seller in name: release for home use is declared by an EAEU person party to the deal (ТК ЕАЭС ст. 83), so a foreign seller needs a Russian importer of record (inferred) | At destination, cleared |

Under an LC on FOB, FCA, CFR or CPT the applicant insures its own risk and the credit says so; under CIF or CIP the
credit calls for the policy or certificate, as the contract sets it (ICC (A) or (C), CIF value plus 10%; UCP 600
Art. 28(f)(ii)).

---

## 4. Payment terms, each in order

Every payment to or from a foreign party goes through the importer's authorised bank, its currency control agent: the
bank checks the payment against the contract (and the contract's record, over the threshold) and asks for the
supporting documents Instruction 181-I names (173-ФЗ ст. 23).

### P1. Advance payment (transfer before production or shipment)

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P1.1 | Importer | Proforma with the seller's bank account; the account checked as the seller's | Instructs its bank to transfer, with the contract's details | Payment order → buyer's bank | Customs, controlling bodies | 173-ФЗ ст. 19, 23; Instruction 181-I |
| P1.2 | Buyer's bank | Payment order; the contract's record where it needs one | Currency control, AML and sanctions checks; sends the transfer (MT103 / ISO 20022) | Transfer → seller's bank → seller; payment advice → importer | Customs, controlling bodies | 115-ФЗ (AML); 173-ФЗ |
| P1.2a | Importer | The transfer sent | Tells the seller it has paid, in Sila: its bank's transfer confirmation (MT103), or its own word with the day where it has no copy to send. Sila asks for no figure | Word → supplier | | |
| P1.3 | Supplier | Funds received | Produces and ships (S5–S10). The importer must see the goods imported by the contract's date, or the advance returned | | | 173-ФЗ ст. 19 |
| P1.4 | Supplier | Transport document | Sends the documents **direct to the importer**: original B/L by courier (to order, endorsed to the buyer or in blank, or consigned to the buyer), or a sea waybill, telex release or eBL transfer; invoice, packing list, certificates | Documents → importer | Banks (not involved) | |
| P1.5 | Importer | Documents | S13 delivery order onwards | | | |

### P2. Open account

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P2.1 | Supplier | Contract with credit days | Ships (S5–S10) | | | |
| P2.2 | Supplier | Transport document (usually a sea waybill or telex release, since the buyer must clear before paying) | Sends the documents direct to the importer | Documents → importer | Banks | |
| P2.3 | Importer | Documents | S13 onwards | | | |
| P2.4 | Importer | Due date | Pays by transfer as P1.1–P1.2 | Transfer → seller | Customs, controlling bodies | |

### P3. Documentary collection (URC 522): D/P or D/A

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P3.1 | Importer, supplier | Contract on D/P (documents against payment) or D/A (against acceptance of a usance draft); the collecting bank named (usually the buyer's bank) | | | | URC 522 Art. 3 (principal = seller; remitting bank; collecting bank; presenting bank; drawee = buyer) |
| P3.2 | Supplier | Booking | Ships; the B/L is made **to the shipper's order** and endorsed in blank (or to the collecting bank's order only with that bank's prior agreement). AWB or CMR: consigned to the buyer (then the goods are released without payment), or to the collecting bank only with its prior agreement | B/L → shipper | | URC 522 Art. 10(a): goods are not consigned to or to the order of a bank without its prior agreement |
| P3.3 | Supplier (principal) | Transport document, invoice, packing list, certificates, the draft | Hands the documents with a **collection instruction** to its bank (remitting bank): documents listed, D/P or D/A, amount, charges, protest, what to do if unpaid | Documents + instruction → remitting bank | Customs, controlling bodies, customs representative | Art. 4(a)(1), 4(b); Art. 7(b): no D/P/D/A statement means D/P |
| P3.4 | Remitting bank | Documents and instruction | Sends them by courier to the collecting bank | → collecting bank | | Art. 4, 5(d) |
| P3.5 | Collecting bank | Documents received | Checks only that they **appear as listed**; reports any missing; **does not examine them** for compliance | | | Art. 12(a), 12(c) |
| P3.6 | Presenting bank | Documents | Presents to the drawee: sight → for payment without delay; usance → for acceptance without delay | Notice of presentation → importer | | Art. 5(a), 6 |
| P3.7 | Importer (drawee) | Presentation; its own view of the documents (no bank examination) | D/P: pays. D/A: accepts the draft (pays at maturity) | Payment / accepted draft → presenting bank | | Art. 7, 22 |
| P3.8 | Presenting bank | Payment (D/P) or acceptance (D/A) | Releases the documents to the importer, endorsing the B/L if it was endorsed to the bank | Original B/L and documents → importer | Never before payment (D/P) or acceptance (D/A) | Art. 7(c) |
| P3.9 | Collecting bank | Payment or acceptance | Advises fate and remits proceeds without delay; at maturity of a D/A, collects and remits | Advice → remitting bank → supplier | | Art. 16(a), 26(c)(1)–(2) |
| P3.10 | Importer | Original B/L | S13 delivery order onwards | | | |
| P3.x | If unpaid | | Presenting bank advises non-payment or non-acceptance; protests only if instructed; returns the documents if no instructions within 60 days; has no duty to act on the goods | Advice → remitting bank | | Art. 24, 26(c)(3), 10(b) |

There is no examination, refusal, discrepancy or waiver under a collection. The banks give no undertaking to pay.

### P4. Letter of credit (UCP 600, ISBP 821)

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P4.1 | Supplier | Contract on LC terms | Issues the proforma (S3) | Proforma → importer | | |
| P4.2 | Importer (applicant) | Proforma; credit line or cover | Applies to its bank: beneficiary and its bank, amount and tolerance, Incoterm, available with / by (sight, deferred, acceptance, negotiation), expiry date and place, latest shipment date, presentation period, partial shipment and transhipment, the documents required and their wording (B/L "to the order of [issuing bank]" notify applicant, or "to order of shipper, endorsed in blank, notify applicant and bank"; AWB and road or rail waybill "consigned to [issuing bank]"), goods description, insurance (by beneficiary under CIF/CIP, or by the applicant), confirmation, charges | LC application + proforma → buyer's bank | Beneficiary (it sees only the credit), customs representative, carrier, customs, controlling bodies | The issuing bank's application form; UCP 600 Art. 4(b) (the bank discourages making the proforma part of the credit) |
| P4.3 | Issuing bank | Application | Credit decision (line or cover), KYC, AML and sanctions screening of the parties, banks, vessel, ports and goods; decides whether to issue | Decision → applicant | | 115-ФЗ |
| P4.4 | Issuing bank | Approval | Issues the irrevocable credit by SWIFT MT700 to the advising bank (and asks a bank to confirm, if the application says so) | MT700 → advising (confirming) bank; copy → applicant | Beneficiary direct (it goes through the advising bank), carrier, customs representative, customs, controlling bodies | UCP 600 Art. 7(b) (bound from issue), 8, 11 |
| P4.5 | Applicant | Its copy of the credit | Checks it against its application; reports differences within the bank's deadline | Notice → issuing bank | | The bank's terms |
| P4.6 | Advising bank | MT700 | Checks the credit's apparent authenticity; advises it to the beneficiary without any undertaking (unless it confirms) | Advice of credit → supplier | | Art. 9(a), (b), (f) |
| P4.7 | Supplier (beneficiary) | Advised credit; contract | Checks the credit against the contract and what it can deliver (dates, documents, issuers, wording). If anything is unworkable, asks the **applicant** to amend | Request → importer | | |
| P4.8 | Applicant → issuing bank → advising bank → beneficiary | Amendment request | Applicant applies; issuing bank issues MT707 through the same advising bank; beneficiary accepts or rejects (no partial acceptance; silence is not acceptance, a complying presentation is) | Amendment → beneficiary; acceptance/rejection → advising bank → issuing bank | Customs, controlling bodies, customs representative | Art. 9(d), 10(a), (c), (e), (f) |
| P4.9 | Supplier | A credit it can comply with | Ships by the latest shipment date (S5–S10); obtains every document the credit calls for, worded as it requires | Documents | | Art. 14(d) (data must not conflict), 18 (invoice by the beneficiary, in the applicant's name, goods as in the credit), 20–25, 28 |
| P4.9a | Supplier | A credit that allows partial shipments (field 43P; unstated, they are allowed) | Ships in parts, each presented as its own drawing under the same credit: no new proforma and no new application. Each invoice draws on the credit's amount, and all of them together stay within it and its tolerance | Documents, one set per shipment | | Art. 30(a), 31(a)–(b) |
| P4.10 | Supplier | All documents; at least one original of each, the full set of B/L originals (air, road and rail: the consignor's original) | Presents to the nominated bank (or the issuing bank) **within 21 calendar days after shipment** (or the period the credit sets) **and on or before expiry** | Presentation → nominated bank | | Art. 6(d), (e), 14(c), 17(a), 20(a)(iv), 23(a)(v), 24(b)(i) |
| P4.11 | Nominated bank | Presentation | Examines (max 5 banking days). If confirming, or if it agrees to act, honours or negotiates a complying presentation; in every case forwards the documents to the issuing bank. A nominated bank that does not act has no obligation | Documents → issuing bank (with any refusal notice); payment → supplier if it honoured | | Art. 12(a), (c), 14(a)–(b), 15(c) |
| P4.12 | Issuing bank | Documents | Examines on the documents alone, max **5 banking days** after presentation. The applicant does not examine; it may only be asked to waive (P4.14) | | Customs, controlling bodies, customs representative | Art. 14(a)–(b); ISBP 821 |
| P4.13a | Issuing bank | Complying presentation | Must honour (pay at sight, incur deferred payment, or accept the draft drawn on it) and reimburse a nominated bank that honoured or negotiated | Payment → presenter; reimbursement → nominated bank (direct or through a reimbursing bank) | | Art. 7(a), (c), 13, 15(a) |
| P4.13b | Issuing bank | Discrepant presentation | May refuse; may, in its sole judgement, ask the applicant for a waiver (the 5 days do not stop). Gives one notice by the close of the fifth banking day: refusing, each discrepancy, and whether it holds the documents pending instructions, holds them until the applicant's waiver is received and accepted, returns them, or acts on prior instructions | Refusal notice (MT734) → presenter; waiver request → applicant | Customs, controlling bodies, customs representative | Art. 16(a)–(d); missing the notice precludes refusal, 16(f) |
| P4.14 | Applicant | Waiver request and the discrepancies | Waives or declines. A waiver binds nobody until the issuing bank decides to accept it | Waiver → issuing bank | | Art. 16(b), (c)(iii)(b) |
| P4.15 | Applicant | Issuing bank's notice that documents are in | Pays (sight: account debited against the cover or the line) or, under a usance credit, the bank releases against the applicant's obligation to pay it at maturity (import loan or trust receipt, by bank agreement). The applicant never accepts a draft under a credit: a credit must not be available by a draft drawn on the applicant | Payment / undertaking → issuing bank | | Art. 6(c); the bank's own terms |
| P4.16 | Issuing bank | Payment or undertaking | Releases the documents: **endorses the B/L** made to its order over to the applicant (or hands over the blank-endorsed set); for an AWB or road or rail waybill consigned to it, issues its **release** to the carrier's agent | Original documents → applicant; endorsement or release → carrier's agent via the applicant | Customs, controlling bodies, customs representative (they never see the bank's release) | КТМ РФ ст. 146, 148 (an order bill passes by endorsement); the bank's terms (the documents and goods are its security until paid) |
| P4.17 | Importer | Endorsed original B/L / bank release | S13 delivery order onwards | | | |
| P4.x | Importer, issuing bank | Goods arrived before the documents | A bank-countersigned shipping guarantee (indemnity to the carrier) lets the agent issue the delivery order without the original; the importer accepts the documents whatever their discrepancies. Russian banks' offer **unconfirmed** | Shipping guarantee → carrier's agent | Customs, controlling bodies | Common bank practice |

---

## 5. How the transport document changes the end of the flow

| Form | Title | Consignee on the document | What the importer needs for delivery | Under an LC | Under a collection | Rule |
|---|---|---|---|---|---|---|
| Paper B/L to order | Document of title; passes by endorsement | "To order", "to order of shipper" or "to order of [bank]"; notify the importer | One original endorsed through to the importer, handed in to the agent with its charges paid | Issuing bank endorses to the applicant after payment (P4.16) | Presenting bank releases the blank-endorsed set after payment or acceptance (P3.8) | КТМ РФ ст. 146–148, 158; UCP 600 Art. 20 |
| Straight B/L | Names the consignee; passes only as a claim is assigned | The importer by name | An original, handed in by the named consignee | Rarely used: the bank loses control unless it is the consignee | Pointless unless consigned to the collecting bank with its consent | КТМ РФ ст. 146, 148, 158 |
| Sea waybill | Not a document of title; no original needed for delivery | Named consignee | Identity as the named consignee, charges paid | Only safe for the bank if it is the consignee; examined under Art. 21 | Seller loses control; goods released without payment unless the collecting bank is the consignee by agreement | КТМ РФ ст. 143; UCP 600 Art. 21; URC 522 Art. 10(a) |
| Telex release (B/L surrendered at origin) | Originals surrendered at load port | As on the B/L | The agent's record of the origin surrender, charges paid | Not usable while a bank needs the originals | Same | The line's practice |
| eBL | Title held and transferred on the eBL platform; its validity rests on the platform's rulebook; its effect as a document of title under Russian law **unconfirmed** | As on the record | Holder surrenders the eBL to the carrier on the platform; agent issues the delivery order | Transfers of control: beneficiary → nominated bank → issuing bank → applicant after payment | Shipper → remitting bank → collecting bank → buyer after payment or acceptance | eUCP 2.1, eURC 1.1; DCSA surrender; research/26 |
| Air waybill | Not a document of title, marked not negotiable | Named consignee; under a credit often the issuing bank, notify the applicant | Consignee's identity; if the bank is consignee, its release; the consignee copy travels with the goods | The shipper's original is presented (Art. 23); the bank releases the goods to the applicant after payment | Goods go to the named consignee; a bank as consignee only with its consent | Montreal Convention Art. 13; UCP 600 Art. 23 |
| Road CMR consignment note | Not a document of title | Named consignee; under a credit often the issuing bank | No delivery order: the goods are declared at the customs office the carrier brings them to; the consignee receives against the consignee copy; the bank's release where it is consignee | Consignor's original presented (Art. 24) | As air | CMR Art. 1, 13 (Russia is a party) |
| Rail SMGS waybill | Not a document of title | Named consignee | As road: delivered to the consignee at the destination station once released | Consignor's copy presented (Art. 24) | As air | SMGS (Russia is a party) |

---

## 6. The controlling bodies and the declaration

The code names the measures; the declaration states the documents that meet them (their numbers and dates, ТК ЕАЭС
ст. 108), and customs releases restricted goods only once they are met. The controlling bodies never receive the
proforma, the insurance, the original B/L or any bank document.

### Veterinary control (Rosselkhoznadzor; Decision 317, Law 4979-1)

| # | Actor | Has in hand first | Action | Produces | Rule |
|---|---|---|---|---|---|
| F1 | Importer | Before the contract is performed | Obtains Rosselkhoznadzor's permit to import where the goods need one (in FGIS Argus), naming the exporting establishment | Permit | Decision 317, приложение 2 |
| F2 | Supplier, the exporting country's veterinary service | Goods produced at an establishment admitted to the EAEU | Issues the veterinary certificate on the agreed form, which travels with the goods | Veterinary certificate | Decision 607; Decision 317, приложение 4 (the single veterinary requirements) |
| F3 | Rosselkhoznadzor (customs at the checkpoint, where it acts for it, **unconfirmed** per checkpoint) | The goods at the checkpoint; the certificate; the permit | Checks the documents and the goods; samples where the requirements or the risk say so; may move them to the destination under control | Decision at the checkpoint; samples | Decision 317, приложение 2 |
| F4 | Rosselkhoznadzor | Results | Admits the goods (the accompanying document in FGIS Mercury) or refuses them: returned, or destroyed | Admission / refusal → importer, customs | Decision 317; Minselkhoz Order 862 |

Plant quarantine follows the same pattern (Decision 318, приложение 2 and 3; Decision 157/2016; 206-ФЗ): the exporting
country's phytosanitary certificate for quarantine products of high phytosanitary risk, control at the checkpoint and
at the destination. Sanitary control (Decision 299, приложение 4) checks the state registration certificate for the goods
that need one.

### Conformity (the technical regulations; Decision 130/2021)

| # | Actor | Has in hand first | Action | Produces | Rule |
|---|---|---|---|---|---|
| I1 | Applicant registered in the EAEU (the importer or the maker's representative) | The goods' technical regulation; test reports | Obtains the certificate of conformity from an accredited body, or registers its declaration of conformity | Conformity document in the unified register | Decision 130/2021, приложение 1, п. 2, 4; Decision 44/2018 (the schemes) |
| I2 | Customs representative | The document's number | States it in the declaration | Declaration | Decision 130/2021, приложение 1, п. 4 |
| I3 | Customs | The declaration | Checks the document in the unified register: in force on the day the declaration is registered | Check result | Decision 130/2021, приложение 1, п. 9 |
| I4 | Customs | A document missing or not in force | Does not release the goods for home use | Refusal → declarant | Decision 130/2021, приложение 1, п. 5 |

Licences and permits (Minpromtorg, FSTEC, FSB notifications and the others the EAEU's single list names, Decision 30)
are stated in the declaration by their reference; the issuing body records them in its own system.

---

## 7. Document routing matrix

"Buyer's bank" = LC issuing bank, or collecting/presenting bank under a collection, and the importer's currency
control agent. "Seller's bank" = advising, confirming or nominated bank under an LC, or remitting bank under a
collection. "Never" is a hard rule; "No" means it has no use for it in practice.

| Document | Importer | Customs representative | Supplier | Buyer's bank | Seller's bank | Carrier and its agent | Customs | Controlling bodies |
|---|---|---|---|---|---|---|---|---|
| Proforma invoice | Receives (S3) | No | Issues | With the LC application or the transfer | No (not part of the credit, UCP Art. 4(b)) | Never | Not with the declaration; on request in a value check (§8) | Never |
| Contract and its specification | Signs, holds | Copy, to declare from | Signs | Its details for currency control; the record over the threshold | No | Never | With the declaration (ТК ЕАЭС ст. 108) | Never |
| LC application | Signs, keeps a copy | Never | Never | Receives (P4.2) | Never | Never | Never | Never |
| Letter of credit and amendments | Copy from its bank (P4.4) | Never | Receives through the advising bank (P4.6, P4.8) | Issues | Advises, confirms, acts on it | Never (only the consignee, notify and LC number in the shipping instructions) | Never | Never |
| Commercial invoice | Original by the payment path (S11) | Copy, to declare from | Issues | Original (LC, collection) | Original (LC, collection) | No | With the declaration (ст. 108) | Copy where the body asks |
| Packing list | Original by the payment path | Copy | Issues | If the credit calls for it or the collection lists it | Same | No | With the declaration where it gives the packages and weights (**unconfirmed** as always asked) | Where the body asks |
| Certificate of origin | Original by the payment path | Copy, to declare from | Obtains from its chamber | If called for | Same | No | For a tariff preference; else only if customs asks to confirm the declared origin (ст. 28–29, 314) | No |
| Veterinary and phytosanitary certificates | Originals by the payment path, or with the goods | Copy | Obtains at origin | Only if the credit calls for them | Same | With the goods | Their details in the declaration | **Originals** at the checkpoint |
| Conformity document | Obtains it (registered applicant) | Its number, to declare | No | Only if the credit calls for an inspection certificate | Same | No | Checked in the register (Decision 130/2021) | No |
| Insurance certificate | By the payment path (CIF, CIP) or from its own insurer | The amount, for the customs value | Obtains under CIF, CIP | Presented (CIF, CIP) or the applicant's cover noted (other terms) | Presents it (CIF, CIP) | Never | Its amount in the customs value declaration | Never |
| B/L (paper, order) | Endorsed original by the payment path | Copy | Receives the full set | Holds originals until paid (LC, collection) | Passes originals on (LC, collection) | Issues; agent takes one endorsed original back | Copy with the declaration; data from the arrival documents | Never |
| Sea waybill | Copy; is the named consignee | Copy | Receives | Copy, if the credit calls for it | Same | Issues; delivers to the named consignee | Copy | Never |
| eBL | Holder last; surrenders it | View only | Holder first | Holder while it examines or presents (LC, collection) | Holder in passage (LC, collection) | Issues; receives the surrender | Copy | Never |
| Air waybill | Consignee copy with the goods | Copy | Shipper's original | Presented original; often the consignee | Presents it | Issues; delivers to the consignee or on the bank's release | Copy; data | Never |
| CMR / SMGS waybill | Consignee copy with the goods | Copy | Consignor's original | Presented original; often the consignee | Presents it | Issues; delivers | Copy; the carrier's arrival documents | Never |
| Arrival notice | Receives (notify party) | Forwarded by the importer | No | Only when named notify party | No | Agent issues | No | No |
| Delivery order | Receives (S13) | Given it to collect the goods | Never | Never | Never | Agent issues it | No: the declaration is filed without it (ст. 114) | No |
| The customs representative's contract | Signs | Holds | Never | Never | Never | No | Stated in the declaration | No |
| Registration, permits, licences | Holds | Their references, to declare | Never (needs only the buyer's name for the B/L) | KYC; currency control | Never | No | Their references in the declaration | The body that issued them records them |
| Goods declaration | Copy | Files it | Never | Never | Never | No | Receives it | Through customs' system |
| A body's decision | Receives | Receives | Never | Never | Never | No | Receives | Issues |

---

## 8. What never goes to customs or the controlling bodies

**Never to a controlling body, without exception:** the LC application, the credit and its amendments, the advice of
the credit, refusal and discrepancy notices, waivers, the draft (bill of exchange), the collection instruction,
acceptances, payment and reimbursement messages, shipping guarantees and indemnities, trust receipts and facility
papers, transfer orders and payment advices, the insurance policy, the proforma and the contract.

**Never to customs as part of the declaration:** every bank paper in the list above, and the proforma. The declaration
is made from the contract and its specification, the invoice, the transport document, the packing list, the
certificate of origin where a preference is claimed, the conformity documents and the permits (S14, ТК ЕАЭС ст. 108);
the insurance enters the customs value as a figure. The one exception is a value check: when customs doubts the
declared value it may ask the declarant for further documents showing the price actually paid, payment documents
among them (WTO Valuation Decision 6.1; ТК ЕАЭС ст. 313, 325). The importer chooses what to give; Sila never sends a
bank document to customs by default.

The bank's own release (endorsement or release letter) goes only to the carrier's agent, inside the delivery order
step.

---

## 9. Sources

The law as Sila's library holds it, each text from its official source (`web/public/law/`, the source in each file):

- ТК ЕАЭС, the EAEU Customs Code (`eaeu-customs-code`); the EAEU Treaty (`eaeu-treaty`), приложение 7 and 9.
- 289-ФЗ on customs regulation in Russia (`ru-fz-289-2018`); 173-ФЗ on currency regulation and control
  (`ru-fz-173-2003`); 115-ФЗ (`ru-fz-115-2001`); 129-ФЗ (`ru-fz-129-2001`); 63-ФЗ (`ru-fz-63-2011`); the Civil Code
  (`ru-gk-1`, `ru-gk-2`); the Merchant Shipping Code (`ru-ktm`); Law 4979-1 on veterinary medicine; 206-ФЗ on plant
  quarantine.
- The Commission's decisions: 257 (the declaration's form), 160/2018 (the customs value declaration), 30/2015
  (non-tariff measures), 130/2021 (importing goods under conformity assessment), 44/2018 (the schemes), 299 (sanitary
  measures), 317 (veterinary measures), 318 (plant quarantine), 607 (veterinary certificates), 157/2016 (quarantine
  requirements), 60/2018 (the rules of origin for the preferences), 56/2018 and 62/2018 (preliminary information by road and air; rail's 57/2018 and sea's 51/2018 aren't held yet: `PRACTICE.md` §3),
  80/2021 (ТН ВЭД ЕАЭС).
- Government Decrees 1637/2024 (customs fees) and 515/2019 (labelling); Minselkhoz Order 862.
- Bank of Russia Instruction 181-I (held by its official link: cbr.ru).
- ICC, UCP 600 and URC 522 (ICC Digital Library); ISBP 821; Incoterms 2020 (Pub. 723E), A4/B4, A5/B5, A6/B6, A7/B7,
  checked against secondary summaries only.
- Montreal Convention 1999; CMR (UNECE); SMGS (OSJD).
- WTO Valuation Committee, Decision 6.1: https://www.wto.org/ENGLISH/docs_e/legal_e/42-dval1.pdf

---

## 10. Could not confirm

How the trade works today, dated, and the expected walk of each audit row: `PRACTICE.md`.

**Settled** means a source answers it; **narrowed** means a source answers part of it; **open** means no published
source says it, and a customs representative or the body has to.

| # | Point | Status | What the sources say |
|---|---|---|---|
| 1 | The currency control threshold for putting an import contract on record | Settled | 3 million roubles at the rate on the contract's day, by the first payment or, with no amount, by the ДТ that reaches it (181-И пп. 5.7.1, 5.7.4; `PRACTICE.md` §2). |
| 2 | Which documents the declarant attaches to the electronic declaration and which it keeps to give on request | Narrowed | In general the ДТ is filed without its documents (ТК ЕАЭС ст. 109 п. 7); those customs asks for are placed once in the declarant's electronic archive (ЭАДД) and cited by number (Приказ Минфина № 150н п. 2); which a post asks for isn't published (`PRACTICE.md` §2). |
| 3 | The delivery order at Russian ports: its name and what each line's agent asks for | Settled (practice) | The line's or its agent's electronic release order (релиз-ордер) to the terminal, after the local charges are paid; a terminal may ask for the nomination by ИНН (`PRACTICE.md` §4, Sea). |
| 4 | Shipping guarantees at Russian banks | Open | No bank publishes its form or terms. |
| 5 | The eBL as a document of title under Russian law | Open | КТМ РФ speaks of the bill on paper; electronic documents have legal effect under 63-ФЗ and ГК РФ ст. 160, but nothing gives an electronic bill the paper bill's title. |
| 6 | Which checkpoints have customs make the veterinary and plant quarantine documentary check for Rosselkhoznadzor | Open | It differs by checkpoint; no list is held. |
| 7 | Automatic registration and release | Narrowed | FTS 2025: registration automatic for 86 % of import declarations, release for 22 %; which ones is customs' risk system (`PRACTICE.md` §3). |
| 8 | The packing list as a declaration document | Open | Practice differs by post. |
| 9 | The telex release fee | Settled | It is charged where the bill is surrendered, at origin: on an import it is the origin office's fee, nothing Sila records. |
| 10 | Incoterms 2020 | Open | ICC sells the publication; checked against summaries only. |
