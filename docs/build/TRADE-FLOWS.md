# Trade flows: an import into Kuwait, step by step

Written 13 October 2026. The real-world order of an import into Kuwait, by sea, air and road, under each payment
term. Sila follows it step for step: no step earlier than its precondition, no document to a party that does not
receive it in practice. Where a rule or practice could not be confirmed it says **unconfirmed**; the full list is in §10.

Sila holds this order as data in `web/src/lib/sila/workflow/` (what must happen before what, by the choices the file
was opened with), and checks every walk of every configuration against it; the chronology each configuration follows
is the reviewed table `docs/build/WORKFLOW-TABLE.md`.

Sources are cited in brackets and listed in §9. Articles of the law corpus (`web/public/law/`) are cited by their
Arabic numbering, which is the authentic text.

**Parties.** Importer (buyer, consignee or endorsee, Kuwaiti licence holder); broker (licensed customs broker);
supplier (seller, shipper, LC beneficiary, collection principal); buyer's bank (LC issuing bank; collecting and
presenting bank under a collection); seller's bank (advising, confirming or nominated bank under an LC; remitting bank
under a collection); carrier (line, NVOCC, airline, trucker) and its Kuwait agent (ship agent, airline handling agent);
KGAC (customs, MicroClear); PAFN (imported food); PAI (KUCAS regulated products).

---

## 1. Standing prerequisites (before any shipment)

| Party | Must already hold | Rule |
|---|---|---|
| Importer | Commercial registration, KCCI membership, MOCI general import licence (one year). Art. 1 limits importing for trade to Kuwaiti individuals, companies whose partners are all Kuwaiti, and joint-stock companies and WLLs with at least 51% Kuwaiti capital (later amendments **unconfirmed**) | Import Law 43/1964 Art. 1–2 |
| Importer | Registration as an organisation on Kuwait Customs eServices (CR, Civil ID, authorised signatory, commercial and import licences); its consignee code in MicroClear | KGAC eServices guide [K1] |
| Importer | Valid signature authentication (اعتماد توقيع) | KGAC FAQ (note 14 [I8]); PAFN arrival list item 10 |
| Importer (food) | PAFN importer file number; health licence of its warehouse (or lease of a licensed one); product registration where PAFN requires it | PAFN arrival list 5, 8; Res. 6/2023 Art. 29(3) |
| Importer (KUCAS goods) | Entity registered on PAI's portal | PAI imported-conformity page [P2] |
| Importer (LC) | A trade facility or cash margin at its bank | Kuwaiti LC forms: margin % field (Gulf Bank, Burgan) [B1, B2] |
| Broker | KGAC broker licence (KGAC: Kuwaiti national, exam, bank guarantee; CCL Art. 109 allows GCC citizens) | GCC CCL Art. 108–110, 113; KGAC FAQ (note 14 [I8]) |
| Kuwait ship agent | Kuwaiti, entered in the Ministry of Communications' register, bank deposit or guarantee | Maritime Law Art. 139 |

---

## 2. The spine of an import (any payment term)

Steps S1–S21 run in this order, except that after S14 the agencies (S15) and duty, audit and inspection (S16–S17)
run side by side; S18 needs all of them. Payment-term steps (P1–P4, §4) slot in where marked. "Never to" lists the
parties that must not receive what the step produces.

### 2.1 The deal

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S1 | Importer | Licence (§1); the goods' 12-digit tariff line, with the agencies it names | Asks for a quote | Enquiry → supplier; quotation → importer | Banks, carrier, KGAC, agencies | Commercial; 12-digit codes since 1 Jan 2025 (research/24) |
| S2 | Importer, supplier | Quotation | Agree PO or sales contract: goods, price, **Incoterm 2020 and named place**, **payment term**, **transport document form** (order B/L, straight B/L, sea waybill, eBL, AWB, CMR), the documents the seller must deliver (invoice, packing list, CO, health/halal, TIR, insurance) | PO / contract → supplier | KGAC and agencies (except a valuation query, §8), carrier | Incoterms 2020; a credit is separate from the contract (UCP 600 Art. 4(a)); the agreed order changes only as both parties agree (the contract binds its parties: the owner's decision A, 31 October) |
| S3 | Supplier | Accepted PO or contract | Issues the proforma invoice. It states: seller and buyer (the buyer as the licence holder), goods and HS code, origin, quantity, unit and total price, currency, Incoterm and named place, payment term, ports or places of loading and discharge, mode, packing and weights, estimated shipment date, validity, and the seller's bank account (T/T) or beneficiary details (LC) | Proforma → importer; importer → its bank with an LC application or T/T request | KGAC (it declares from the commercial invoice, CCL Art. 27(1)), agencies, carrier, advising bank (UCP 600 Art. 4(b)) | KFH's LC form ties the credit to "beneficiary's proforma invoice/quotation No. … dated" [B3]. What Sila asks of it (the owner, 31 October): only what is done on it before shipment: number, date, lines (description, quantity, price), currency, Incoterm; paid in advance, also the seller's bank, SWIFT and account and the amount asked before shipment; under a credit, the seller's bank, SWIFT and account. The HS code, origin, packing and weights are the commercial invoice's (S6) |
| S4 | By payment term | Proforma | **Advance**: P1 (pay before production or shipment). **Open account**: nothing before shipment (P2). **Collection**: agree the collecting bank (P3). **LC**: P4.1–P4.8 must be complete before the supplier ships | See §4 | | |

### 2.2 At origin

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S5 | Seller under C and D terms; buyer or its forwarder under EXW, FCA, FAS, FOB | Incoterm; under an LC the credit's latest shipment date, ports, partial shipment and transhipment terms | Books carriage | Booking confirmation → shipper and forwarder | KGAC, agencies, banks | Incoterms 2020 A4/B4 |
| S6 | Supplier; chamber; origin food authority; halal body; PAI-approved CIB | Goods produced | Makes the commercial invoice and packing list (food: every item's packages, net weight, batch, expiry, gross weight, from the exporting food establishment); obtains the CO from the chamber (certified; embassy legalisation where required, **unconfirmed** for 2026); food: health certificate dated after production, halal (slaughter) certificate from a Kuwait-accredited body, attested by Kuwait's embassy; KUCAS goods: pre-shipment technical inspection report (TIR) | Documents held by the supplier until S11 | KGAC and agencies receive nothing from the supplier directly; they get the documents through the importer and broker after arrival | PAFN Res. 6/2023 Art. 15, 19, 23, 26; PAFN arrival list 11–13; KUCAS §2–3; trade.gov [T1]. Customs Instruction 43/2024 (with 28/2020): a detailed commercial invoice, certified by the exporter, stating each line's origin, HS-coded description, quantity, packages, gross and net weight, value and the marks, stands for the packing list and the certificate of origin at customs. The CO is still made for a duty exemption (GCC or Arab origin) or where an agency or a credit asks it; the packing list for food (batch and expiry) or where a credit or collection calls for it. So the invoice comes first and decides the other two |
| S6a | Supplier's forwarder at origin, as the supplier's agent | The supplier's request for its documents, handed over | Sends the supplier's shipping documents for it, as the supplier gives them over; they stay the supplier's (issued and signed by it). The supplier may take the request back | Documents → importer | | Common practice (the shipper's forwarder handles its export documents) |
| S7 | Seller (buyer under EXW) | Invoice, packing list, any export licence | Export clearance in the origin country | Export clearance → carrier at loading | Not a Kuwaiti import document | Incoterms 2020 A7/B7 |
| S8 | Shipper, carrier | Export clearance; shipping instructions (consignee and notify per payment term, §5; the import licence holder named; LC number where the credit asks); verified gross mass for containers | Loads | Loading record | | SOLAS VI/2 (VGM); Maersk: a wrong description, weight or package count in the shipping instructions brings a KWD 10 customs penalty in Kuwait [C1] |
| S9 | Carrier (or NVOCC issuing its own bill) | Goods loaded (or received); shipping instructions | Sends the draft, then issues the transport document in the form the contract (and credit) calls for | B/L full set, sea waybill, eBL, AWB or CMR → shipper | KGAC and agencies (they get data from the manifest and a copy from the broker) | Maritime Law Art. 176–178; UCP 600 Art. 19–25; Maersk: no B/L or waybill amendment within 96 hours of arrival without the Kuwait office's approval; KD 10 per amendment after manifest [C1] |
| S9a | Owners or charterers (the master or their agent) | Bulk loaded on a chartered vessel (grain, cement, steel); the charter party | Issue a charter party bill of lading, stating it is subject to the charter party and its date; no containers. The seller's weight certificate (draft survey or weighbridge) gives the weight in place of a packing list | Charter party B/L full set → shipper | | UCP 600 Art. 22 (the banks don't examine the charter party) |
| S9b | Forwarder (multimodal transport operator) | Goods taken in charge at origin for carriage by sea to a GCC port (Jebel Ali, Dammam) and on by truck to Kuwait's border | Issues one multimodal bill of lading covering both legs (FIATA FBL, usually), a document of title: its originals go to the importer by courier or through the banks, not with the truck; the truck's land manifest is the road carrier's at the border | Multimodal B/L full set → shipper | | UCP 600 Art. 19; CCL Art. 36 |
| S10 | Insurer, for the party the Incoterm names (§3) | Value, voyage | Cover from the moment risk passes | Insurance policy or certificate → seller (CIF, CIP) or buyer (other terms) | Carrier, KGAC (not an attachment by default, **unconfirmed**), agencies | Incoterms 2020 A5/B5; under an LC dated no later than shipment, cover notes refused (UCP 600 Art. 28(c), (e)) |
| S11 | By payment term | Transport document and the documents of S6, S10 | Documents travel: P1/P2 seller → buyer direct; P3 seller → remitting bank → collecting bank → buyer on payment or acceptance; P4 seller → nominated bank → issuing bank → buyer on payment | See §4 | KGAC and agencies | URC 522; UCP 600 |

### 2.3 Arrival and delivery order

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S12 | Carrier's Kuwait agent (CSA lane) | Vessel, flight or truck arriving; B/L data | Files the manifest (MRN) and bills of lading in MicroClear; sends the arrival notice to the notify party | Manifest → KGAC; arrival notice → importer (and the bank where named notify party) | Agencies | CCL Art. 30 (sea: within 36 hours of entering port), 36 (land: on arrival), 38–39 (air); Montreal Conv. Art. 13(2) (air: notice on arrival); KGAC import workflow [K2] |
| S13 | Carrier's Kuwait agent | **Sea, order B/L:** one original endorsed to the importer (or in blank) by the last holder; **sea waybill:** the named consignee's identity; **eBL:** surrender of the eBL to the carrier; **telex release:** the origin office's surrender; all sea: Civil ID copy of the collector, freight (if collect) and local charges paid, container guarantee letter (MSC, **unconfirmed** beyond the search excerpt); **air:** consignee named on the AWB, or the consignee bank's release; **road:** no delivery order (S13 does not occur) | Issues the delivery order (DO), in MicroClear and on paper; the importer endorses it to its broker | DO → importer → broker; DO in MicroClear → KGAC; DO copy → PAFN at S15 | Supplier, banks, PAI | Maritime Law Art. 184 (DO issued by the carrier, passes like the B/L), 185 (delivery to the lawful holder of the B/L or DO); CCL Art. 111 (DO endorsed to the broker authorises the clearance); Maersk: "Endorsed OBL/Seaway Bill, Civil ID copy" [C1] |

### 2.4 Customs and the agencies

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S14 | Licensed broker | Its appointment by the importer (letter of representation [T1]; how KGAC records it is **unconfirmed**); DO endorsed to it; original commercial invoice; packing list; original CO (GCC CO for duty-free origin); B/L or AWB copy (land: the manifest); the agency permits the tariff line needs; importer's consignee code | In MicroClear: creates the import declaration against the B/L and DO (land: the manifest) → attaches documents → adds the invoice and its items → calculates duty → adds payment details → submits. Land only: may file before arrival (lapses after 30 days) | **Temporary declaration number** → importer; declaration routed by MicroClear to each agency the tariff line names | Banks, supplier, carrier. Financial instruments are never attached (§8) | CCL Art. 47–49, 51, 108–110; KGAC workflow [K2]; GCC unified guide (research/24); Instruction 24/2026 (land pre-clearance). Missing original invoice: clearance against an undertaking to produce it within 90 days (Art. 27(1)); other documents against a guarantee or undertaking (Art. 48) |
| S15 | PAFN, PAI (and any other agency the line names) | The declaration (PAFN Art. 18 lists it; PAI's application asks for its details) | Agency procedure, §6 | Agency release, temporary release or refusal, in the agency's own system → KGAC (routing) and the importer | Banks, supplier | CCL Art. 24 (restricted goods only on the competent authority's approval); Cabinet Res. 73/2015 (single window) |
| S16 | Broker raises; importer pays | Temporary declaration number and DO | Broker raises the e-payment request (duty, unloading, storage, fines, deposits, certificates, forms); the importer approves it on eServices and pays the full amount by KNET | Receipt and payment reference → broker's MicroClear inbox | | KGAC eServices guide [K1]; CCL Art. 63(a) (no release before procedures and payment), 66 (release against guarantee) |
| S17 | KGAC auditor; inspection | Submitted declaration with attachments; payment | Audits (approve or reject); inspects by risk, in the presence of the owner or its representative | Final declaration number; inspection result | | KGAC workflow [K2]; CCL Art. 52, 54, 57, 58 |
| S18 | KGAC | Audit approved; inspection passed; every agency's approval (or temporary release) | Releases | Exit gate pass, one per vehicle → broker, transporter, terminal | | CCL Art. 24, 63; KUCAS §4 |

### 2.5 Out of the port

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| S19 | Broker or transporter | Exit gate pass; port and terminal charges paid (storage is in the customs payment categories; the terminal's own charges and channel **unconfirmed**) | Takes the container out of the terminal | Gate-out record (interchange receipt, **unconfirmed** for Kuwaiti terminals) | | KGAC workflow [K2] |
| S20 | Importer | Goods under an agency hold (PAFN or PAI temporary release) | Stores in its licensed warehouse; does not sell or move until final release | Final release → importer | | PAFN Art. 49, arrival list 6; KUCAS §4 |
| S21 | Importer's transporter | Unloaded container | Returns the empty to the terminal or depot the line names, within free time | Return receipt; container guarantee cleared | | Line tariff. Maersk Kuwait: demurrage and detention combined, from discharge day to gate-in empty at the terminal; 5 free days (dry), 4 (reefer) [C1] |

---

## 3. Incoterms 2020: who does what

| Term | Books main carriage | Export clearance | Insurance | Import clearance (Kuwait) | Risk passes |
|---|---|---|---|---|---|
| EXW | Buyer | Buyer | No obligation; buyer insures its own risk | Buyer | At seller's premises |
| FCA | Buyer | Seller | No obligation; buyer insures its own risk | Buyer | On delivery to buyer's carrier. Buyer may instruct the carrier to issue an on-board B/L to the seller (A6/B6), for an LC |
| FAS, FOB | Buyer | Seller | No obligation; buyer insures its own risk | Buyer | Alongside / on board at the port of shipment |
| CFR, CPT | Seller | Seller | No obligation; buyer insures its own risk | Buyer | On board (CFR) / handed to the first carrier (CPT) |
| CIF | Seller | Seller | **Seller**: minimum Institute Cargo Clauses (C), at least 110% of contract value, buyer able to claim | Buyer | On board |
| CIP | Seller | Seller | **Seller**: Institute Cargo Clauses (A), at least 110% | Buyer | Handed to the first carrier |
| DAP, DPU | Seller | Seller | No obligation; seller insures its own risk to destination | Buyer | At destination |
| DDP | Seller | Seller | No obligation; seller insures its own risk | Seller. Only a Kuwaiti licence holder may import for trade (Law 43/1964 Art. 1), so a foreign seller needs a Kuwaiti importer of record (inferred) | At destination, cleared |

Under an LC on FOB, FCA, CFR or CPT, Kuwaiti banks have the applicant insure in Kuwait and name its insurer on the
application ("Insurance will be covered by me/us in Kuwait with …"; Burgan forwards a copy of the LC to that insurer;
KFH insures through KFH Takaful) [B1–B3]. Under CIF or CIP the credit calls for the policy or certificate, ICC (A),
CIF value plus 10% (Gulf Bank, KFH forms) [B1, B3].

---

## 4. Payment terms, each in order

### P1. Advance payment (T/T before production or shipment)

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P1.1 | Importer | Proforma with the seller's bank account; the account checked as the seller's | Instructs its bank to transfer | Payment order → buyer's bank | KGAC, agencies | |
| P1.2 | Buyer's bank | Payment order (supporting proforma or invoice asked for by banks in practice, **unconfirmed** for Kuwait) | KYC, AML and sanctions checks; sends the transfer (MT103 / ISO 20022) | Transfer → seller's bank → seller; payment advice → importer | KGAC, agencies | Law 106/2013 (AML) |
| P1.2a | Importer | The transfer sent | Tells the seller it has paid, in Sila: its bank's transfer confirmation (MT103), or its own word with the day where it has no copy to send — Sila asks for no figure | Word → supplier | | |
| P1.3 | Supplier | Funds received | Produces and ships (S5–S10) | | | |
| P1.4 | Supplier | Transport document | Sends the documents **direct to the importer**: original B/L by courier (to order, endorsed to the buyer or in blank, or consigned to the buyer), or a sea waybill, telex release or eBL transfer; invoice, packing list, CO, certificates | Documents → importer | Banks (not involved) | |
| P1.5 | Importer | Documents | S13 delivery order onwards | | | |

### P2. Open account

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P2.1 | Supplier | Contract with credit days | Ships (S5–S10) | | | |
| P2.2 | Supplier | Transport document (usually a sea waybill or telex release, since the buyer must clear before paying) | Sends the documents direct to the importer | Documents → importer | Banks | |
| P2.3 | Importer | Documents | S13 onwards | | | |
| P2.4 | Importer | Due date | Pays by transfer as P1.1–P1.2 | Transfer → seller | KGAC, agencies | |

### P3. Documentary collection (URC 522): D/P or D/A

| # | Actor | Has in hand first | Action | Produces → to | Never to | Rule |
|---|---|---|---|---|---|---|
| P3.1 | Importer, supplier | Contract on D/P (documents against payment) or D/A (against acceptance of a usance draft); the collecting bank named (usually the buyer's bank) | | | | URC 522 Art. 3 (principal = seller; remitting bank; collecting bank; presenting bank; drawee = buyer) |
| P3.2 | Supplier | Booking | Ships; the B/L is made **to the shipper's order** and endorsed in blank (or to the collecting bank's order only with that bank's prior agreement). AWB or CMR: consigned to the buyer (then the goods are released without payment), or to the collecting bank only with its prior agreement | B/L → shipper | | URC 522 Art. 10(a): goods are not consigned to or to the order of a bank without its prior agreement |
| P3.3 | Supplier (principal) | Transport document, invoice, packing list, CO, certificates, the draft | Hands the documents with a **collection instruction** to its bank (remitting bank): documents listed, D/P or D/A, amount, charges, protest, what to do if unpaid | Documents + instruction → remitting bank | KGAC, agencies, broker | Art. 4(a)(1), 4(b); Art. 7(b): no D/P/D/A statement means D/P |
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
| P4.2 | Importer (applicant) | Proforma; facility or margin; import licence | Applies to its bank: beneficiary and its bank, amount and tolerance, Incoterm, available with / by (sight, deferred, acceptance, negotiation), expiry date and place, latest shipment date, presentation period, partial shipment and transhipment, the documents required and their wording (B/L "to the order of [issuing bank]" notify applicant, or "to order of shipper, endorsed in blank, notify applicant and bank"; AWB and truck note "consigned to [issuing bank]"), goods description, insurance (by beneficiary under CIF/CIP, or by applicant in Kuwait), confirmation, charges. Declares a valid import licence and the boycott statement on the bank's form; pays the margin | LC application + proforma → buyer's bank | Beneficiary (it sees only the credit), broker, carrier, KGAC, agencies | Gulf Bank GB92, Burgan, KFH, HSBC Kuwait, ABK forms [B1–B5]; UCP 600 Art. 4(b) (the bank discourages making the proforma part of the credit) |
| P4.3 | Issuing bank | Application | Credit decision (facility or margin), KYC, AML and sanctions screening of the parties, banks, vessel, ports and goods; decides whether to issue | Decision → applicant | | Law 106/2013; KFH form: OFAC and other lists [B3] |
| P4.4 | Issuing bank | Approval | Issues the irrevocable credit by SWIFT MT700 to the advising bank (and asks a bank to confirm, if the application says so) | MT700 → advising (confirming) bank; copy → applicant | Beneficiary direct (it goes through the advising bank), carrier, broker, KGAC, agencies | UCP 600 Art. 7(b) (bound from issue), 8, 11 |
| P4.5 | Applicant | Its copy of the credit | Checks it against its application; reports differences within the bank's deadline (Burgan 3 days, ABK 7 days) | Notice → issuing bank | | Burgan, ABK forms [B2, B5] |
| P4.6 | Advising bank | MT700 | Checks the credit's apparent authenticity; advises it to the beneficiary without any undertaking (unless it confirms) | Advice of credit → supplier | | Art. 9(a), (b), (f) |
| P4.7 | Supplier (beneficiary) | Advised credit; contract | Checks the credit against the contract and what it can deliver (dates, documents, issuers, wording). If anything is unworkable, asks the **applicant** to amend | Request → importer | | |
| P4.8 | Applicant → issuing bank → advising bank → beneficiary | Amendment request | Applicant applies; issuing bank issues MT707 through the same advising bank; beneficiary accepts or rejects (no partial acceptance; silence is not acceptance, a complying presentation is) | Amendment → beneficiary; acceptance/rejection → advising bank → issuing bank | KGAC, agencies, broker | Art. 9(d), 10(a), (c), (e), (f) |
| P4.9 | Supplier | A credit it can comply with | Ships by the latest shipment date (S5–S10); obtains every document the credit calls for, worded as it requires | Documents | | Art. 14(d) (data must not conflict), 18 (invoice by the beneficiary, in the applicant's name, goods as in the credit), 20–25, 28 |
| P4.9a | Supplier | A credit that allows partial shipments (field 43P; unstated, they are allowed) | Ships in parts, each presented as its own drawing under the same credit: no new proforma and no new application. Each invoice draws on the credit's amount, and all of them together stay within it and its tolerance | Documents, one set per shipment | | Art. 30(a), 31(a)–(b) |
| P4.10 | Supplier | All documents; at least one original of each, the full set of B/L originals (air and truck: the consignor's original) | Presents to the nominated bank (or the issuing bank) **within 21 calendar days after shipment** (or the period the credit sets) **and on or before expiry**. Kuwaiti credits for air and truck often require the originals to travel with the goods, presentation against a duplicate set | Presentation → nominated bank | | Art. 6(d), (e), 14(c), 17(a), 20(a)(iv), 23(a)(v), 24(b)(i); Gulf Bank, Burgan forms [B1, B2] |
| P4.11 | Nominated bank | Presentation | Examines (max 5 banking days). If confirming, or if it agrees to act, honours or negotiates a complying presentation; in every case forwards the documents to the issuing bank. A nominated bank that does not act has no obligation | Documents → issuing bank (with any refusal notice); payment → supplier if it honoured | | Art. 12(a), (c), 14(a)–(b), 15(c) |
| P4.12 | Issuing bank | Documents | Examines on the documents alone, max **5 banking days** after presentation. The applicant does not examine; it may only be asked to waive (P4.14) | | KGAC, agencies, broker | Art. 14(a)–(b); ISBP 821 |
| P4.13a | Issuing bank | Complying presentation | Must honour (pay at sight, incur deferred payment, or accept the draft drawn on it) and reimburse a nominated bank that honoured or negotiated | Payment → presenter; reimbursement → nominated bank (direct or through a reimbursing bank) | | Art. 7(a), (c), 13, 15(a) |
| P4.13b | Issuing bank | Discrepant presentation | May refuse; may, in its sole judgement, ask the applicant for a waiver (the 5 days do not stop). Gives one notice by the close of the fifth banking day: refusing, each discrepancy, and whether it holds the documents pending instructions, holds them until the applicant's waiver is received and accepted, returns them, or acts on prior instructions | Refusal notice (MT734) → presenter; waiver request → applicant | KGAC, agencies, broker | Art. 16(a)–(d); missing the notice precludes refusal, 16(f) |
| P4.14 | Applicant | Waiver request and the discrepancies | Waives or declines. A waiver binds nobody until the issuing bank decides to accept it | Waiver → issuing bank | | Art. 16(b), (c)(iii)(b) |
| P4.15 | Applicant | Issuing bank's notice that documents are in | Pays (sight: account debited against the margin and facility) or, under a usance credit, the bank releases against the applicant's obligation to pay it at maturity (import loan or trust receipt, by bank agreement). The applicant never accepts a draft under a credit: a credit must not be available by a draft drawn on the applicant | Payment / undertaking → issuing bank | | Art. 6(c); bank's own terms [B1–B5] |
| P4.16 | Issuing bank | Payment or undertaking | Releases the documents: **endorses the B/L** made to its order over to the applicant (or hands over the blank-endorsed set); for an AWB or truck note consigned to it, issues its **release** to the carrier's agent (form **unconfirmed**) | Original documents → applicant; endorsement or release → carrier's agent via the applicant | KGAC, agencies, broker (they never see the bank's release) | Maritime Law Art. 178 (an order bill passes by endorsement); Kuwaiti LC forms: the documents and goods are the bank's security until paid [B2, B3, B5] |
| P4.17 | Importer | Endorsed original B/L / bank release | S13 delivery order onwards | | | |
| P4.x | Importer, issuing bank | Goods arrived before the documents | A bank-countersigned shipping guarantee (indemnity to the carrier) lets the agent issue the DO without the original; the importer accepts the documents whatever their discrepancies. Kuwaiti banks' offer **unconfirmed** | Shipping guarantee → carrier's agent | KGAC, agencies | Common bank practice (search: Standard Chartered, Oman Arab Bank forms) |

---

## 5. How the transport document changes the end of the flow

| Form | Title | Consignee on the document | What the importer needs for delivery | Under an LC | Under a collection | Rule |
|---|---|---|---|---|---|---|
| Paper B/L to order | Document of title; passes by endorsement | "To order", "to order of shipper" or "to order of [bank]"; notify the importer (licence holder) | One original endorsed through to the importer, surrendered to the agent with a Civil ID copy and charges paid | Issuing bank endorses to the applicant after payment (P4.16) | Presenting bank releases the blank-endorsed set after payment or acceptance (P3.8) | Maritime Law Art. 177–178, 185; UCP 600 Art. 20 |
| Straight B/L | Names the consignee; transfer may be forbidden on its face | The importer by name | Surrender of an original by the named consignee; Kuwaiti agents' practice **unconfirmed** (carriers generally require the original) | Rarely used: the bank loses control unless it is the consignee | Pointless unless consigned to the collecting bank with its consent | Maritime Law Art. 178(1), (4); Art. 185 |
| Sea waybill | Not a document of title; no original needed for delivery | Named consignee | Identity as the named consignee, Civil ID copy, charges paid | Only safe for the bank if it is the consignee; examined under Art. 21 | Seller loses control; goods released without payment unless the collecting bank is the consignee by agreement | UCP 600 Art. 21; URC 522 Art. 10(a); Maersk [C1] |
| Telex release (B/L surrendered at origin) | Originals surrendered at load port | As on the B/L | Agent's record of the origin surrender, Civil ID copy, fee (Maersk KD 10 per B/L, read 30 Sep 2026, **unconfirmed** now) | Not usable while a bank needs the originals | Same | Note 14 [I47] |
| eBL | Title held and transferred on the eBL platform; validity rests on the platform's rulebook, Kuwaiti law effect **unconfirmed** (Law 20/2014 Art. 2; Decree-Law 148/2025) | As on the record | Holder surrenders the eBL to the carrier on the platform; agent issues the DO | Transfers of control: beneficiary → nominated bank → issuing bank → applicant after payment | Shipper → remitting bank → collecting bank → buyer after payment or acceptance | eUCP 2.1, eURC 1.1; DCSA surrender; research/26 |
| Air waybill | Not a document of title, marked not negotiable | Named consignee; under Kuwaiti credits the issuing bank, notify the applicant | Consignee's identity; if the bank is consignee, its release; the consignee copy travels with the goods | The shipper's original is presented (Art. 23); the bank releases the goods to the applicant after payment | Goods go to the named consignee; a bank as consignee only with its consent | Montreal Conv. Art. 13; UCP 600 Art. 23; Gulf Bank, Burgan, HSBC forms [B1, B2, B4]; airport DO issuer and requirements **unconfirmed** |
| Road CMR / truck consignment note | Not a document of title | Named consignee; under Kuwaiti credits the issuing bank | No DO: goods are declared at the first customs office (border) against the carrier's manifest; consignee receives against the consignee copy; bank's release where it is consignee | Consignor's original presented (Art. 24); originals often travel with the truck | As air | CCL Art. 35–36; CMR Art. 1, 13 apply only when taking-over or delivery is in a CMR state: Kuwait and Saudi Arabia are not parties (Türkiye, Jordan, Oman are) [U1] |

---

## 6. The agencies and the declaration

The tariff line names the agency (KGAC's numbers: 2 PAFN; 5, 51–53 PAI). The broker's declaration is routed by
MicroClear to it; the agency decides in its own system; KGAC releases restricted goods only on its approval (CCL Art.
24). The agencies never receive the proforma, the contract, the insurance, the original B/L or any bank document.

### PAFN (imported food, Ministerial Resolution 6/2023)

| # | Actor | Has in hand first | Action | Produces | Rule |
|---|---|---|---|---|---|
| F1 | Importer | Declaration filed (S14); DO | Opens the transaction at PAFN's Imported Food Department (who submits, importer or broker, **unconfirmed**; the form is signed by the importer) with: copies of invoice, CO, packing list; container DO; PAFN file number; opening form with warehouse address and the undertaking not to dispose before final release; health inspection report; warehouse health licence; KD 10 stamp; PAM signature authentication; **originals** of the health certificate and halal certificates (embassy-attested); for some goods heat-treatment, PAAF permit, Sudan-dye or caviar certificates. Art. 18 adds the customs declaration and the commercial licence or import permit. Where the documents differ from the declaration, the declaration is amended or cancelled and refiled | PAFN transaction | PAFN arrival list 1–17; Art. 18–27, 44 (no transaction without the warehouse papers), 45 |
| F2 | PAFN inspector | Transaction | Checks the documents against the consignment, the container number and the product's identity (every consignment); sets the path by risk in PAFN's system; visual inspection; samples, or visual inspection alone where PAFN's risk programme allows | Path, samples | Art. 29, 30, 32, 34, 35 |
| F3 | PAFN | Samples pending | Holds the food; may let it go to the importer's licensed warehouse under the undertaking | Temporary release (hold) | Art. 49 |
| F4 | PAFN | Results | Final release (recorded in its system, reaches KGAC) or refusal: re-export, destruction | Release / refusal → importer, KGAC | Art. 40 (release), 41–42 (re-export within 30 days), 47 (re-test within 15 days), 48 (destruction), 54 (grounds to seize), 56 (temporary release up to 15 days for non-safety requirements) |

### PAI (KUCAS regulated products)

| # | Actor | Has in hand first | Action | Produces | Rule |
|---|---|---|---|---|---|
| I1 | Supplier / CIB | Before shipment | Exporting-country route: TIR from a PAI-approved body on a valid technical evaluation; otherwise the local route at the port | TIR | KUCAS §2–3 |
| I2 | KGAC | Declaration filed | Refers the consignment to the KUCAS Conformity Unit | Referral | KUCAS §4 |
| I3 | Importer | Declaration filed; TIR (if any) | Applies on PAI's portal with the customs declaration details, the TIR details, product details and the undertakings; pays fees | Application | PAI imported-conformity page [P2] |
| I4 | PAI | Application | Valid TIR: clearance approval. Local route: inspection and testing by risk; testing over 4 days: temporary clearance against the importer's undertaking; pass: certificate of conformity (digital since Dec 2024, secondary source); fail: re-export order | Clearance approval / CoC / re-export order → importer, KGAC | KUCAS §4 |

Other agencies (MOH, PAAF, CITRA, EPA and the rest) follow the same pattern: the tariff line names them, they decide
in their own systems on the declaration, and customs releases on their approval.

---

## 7. Document routing matrix

"Buyer's bank" = LC issuing bank, or collecting/presenting bank under a collection. "Seller's bank" = advising,
confirming or nominated bank under an LC, or remitting bank under a collection. "Never" is a hard rule; "No" means it
has no use for it in practice.

| Document | Importer | Broker | Supplier | Buyer's bank | Seller's bank | Carrier and Kuwait agent | KGAC | PAFN | PAI |
|---|---|---|---|---|---|---|---|---|---|
| Proforma invoice | Receives (S3) | No | Issues | With the LC application or T/T request | No (not part of the credit, UCP Art. 4(b)) | Never | Never | Never | Never |
| PO / sales contract | Issues, signs | No | Receives | On request (credit approval, transfer support) | No | Never | Only if asked in a valuation query (§8) | Never | Never |
| LC application | Signs, keeps a copy | Never | Never | Receives (P4.2) | Never | Never | Never | Never | Never |
| Letter of credit and amendments | Copy from its bank (P4.4) | Never | Receives through the advising bank (P4.6, P4.8) | Issues | Advises, confirms, acts on it | Never (only the consignee, notify and LC number in the shipping instructions) | Never | Never | Never |
| Commercial invoice | Original by the payment path (S11) | Copy, then original to file | Issues | Original (LC, collection) | Original (LC, collection) | No | Original attached (CCL Art. 27(1)) | Copy at opening (list 1) | If asked with the shipping documents (KUCAS §4) |
| Packing list | Original by the payment path | Copy / original to file | Issues | If the credit calls for it or the collection lists it | Same | No | Only if the invoice doesn't give each line's packages, weights and the marks (Instruction 43/2024, 28/2020) | Copy, with batch and expiry (Art. 15, 18) | If asked |
| Certificate of origin | Original by the payment path | Original to file | Obtains from its chamber | If called for | Same | No | Original attached for a duty exemption (GCC or Arab origin); otherwise only if the invoice doesn't state the origin certified by the exporter (Instruction 43/2024) | Copy (list 2, Art. 18) | No |
| Health and halal certificates | Originals by the payment path | Copy | Obtains at origin | Only if the credit calls for them | Same | No | No (the PAFN release reaches it; attachment **unconfirmed**) | **Originals** (Art. 19, 23, 26) | No |
| TIR / certificate of conformity | TIR copy; CoC from PAI | CoC or clearance approval to file | Arranges the TIR before shipment | Only if the credit calls for an inspection certificate | Same | No | CoC or clearance approval (KUCAS §4) | No | TIR details in the application; issues the CoC |
| Insurance certificate | By the payment path (CIF, CIP) or from its own insurer | Amount only, for the customs value | Obtains under CIF, CIP | Presented (CIF, CIP) or the applicant's cover noted (other terms) | Presents it (CIF, CIP) | Never | Not by default (**unconfirmed**) | Never | Never |
| B/L (paper, order) | Endorsed original by the payment path | Copy | Receives the full set | Holds originals until paid (LC, collection) | Passes originals on (LC, collection) | Issues; agent takes one endorsed original back | Data from the manifest; copy attached | Never (copy only to prove a re-export, Art. 46) | Never |
| Sea waybill | Copy; is the named consignee | Copy | Receives | Copy, if the credit calls for it | Same | Issues; delivers to the named consignee | Data; copy | Never | Never |
| eBL | Holder last; surrenders it | View only | Holder first | Holder while it examines or presents (LC, collection) | Holder in passage (LC, collection) | Issues; receives the surrender | Data; copy | Never | Never |
| Air waybill | Consignee copy with the goods | Copy | Shipper's original | Presented original; often the consignee | Presents it | Issues; delivers to the consignee or on the bank's release | Data; copy | Never | Never |
| CMR / truck note | Consignee copy with the truck | Copy | Consignor's original | Presented original; often the consignee | Presents it | Issues; delivers | Manifest at the border; copy | Never | Never |
| Arrival notice | Receives (notify party) | Forwarded by the importer | No | Only when named notify party | No | Agent issues | No | No | No |
| Delivery order | Receives (S13) | Endorsed to it (CCL Art. 111) | Never | Never | Never | Agent issues it, also in MicroClear | In MicroClear | Copy (list 4, Art. 18) | No |
| Broker's appointment | Gives it | Holds it | Never | Never | Never | Shown when the broker collects the DO (**unconfirmed**) | Yes (CCL Art. 110; letter of representation) | No | No |
| Import licence, CR, signature authentication | Holds | Copy | Never (needs only the licence holder's name for the B/L) | KYC; licence declared on the LC form | Never | Civil ID copy of the collector | Registered once on eServices | File number, PAM authentication | Entity registered on PAI's portal |
| Customs declaration | Copy; approves the payment | Files it | Never | Never | Never | No | Receives it | Yes (Art. 18; routed) | Its details in the application |
| Agency release (PAFN, PAI) | Receives | Receives | Never | Never | Never | No | Receives (routing) | Issues | Issues |
| Approval of a body that licenses before import (Interior Ministry, DGCA, Fire Force, KPC and the others the line names) | Obtains it before shipment | Copy, its reference on the declaration | Never | If the credit application declares it (restricted goods) | Never | No | Its reference on the declaration (CCL Art. 24) | No | No |

---

## 8. What never goes to customs or the agencies

**Never to PAFN, PAI or any other agency, without exception:** the LC application, the credit and its amendments,
the advice of the credit, refusal and discrepancy notices, waivers, the draft (bill of exchange), the collection
instruction, acceptances, payment and reimbursement messages, shipping guarantees and indemnities, trust receipts and
facility papers, transfer orders and payment advices, the insurance policy, the proforma and the sales contract.

**Never to KGAC as part of the declaration:** every bank and payment paper in the list above. The declaration is
made from the invoice, packing list, CO, DO, transport document and agency permits (S14). The proforma and the
contract are not declaration documents; insurance enters the CIF value as a figure (whether KGAC asks for the
certificate is **unconfirmed**). The one exception is a valuation query: when customs doubts the declared value it may
ask the importer, through its broker, for further documents showing the price actually paid (WTO Valuation Decision
6.1; CCL Art. 27(2), 58). The importer chooses what to give; Sila never sends a bank document to customs by default.

The bank's own release (endorsement or release letter) goes only to the carrier's agent, inside the DO step.

---

## 9. Sources

- [U] ICC, UCP 600, full text, ICC Digital Library (read 13 Oct 2026): https://library.iccwbo.org/content/tfb/RULES/tfb-ucp600-rules.htm
- [R] ICC, URC 522, full text, ICC Digital Library (read 13 Oct 2026): https://library.iccwbo.org/content/tfb/RULES/tfb-urc522-rules.htm
- ICC, ISBP 821 (2023, replaces ISBP 745): https://academy.iccwbo.org/international-standard-banking-practice ; https://library.iccwbo.org/content/tfb/news/dcwn_11July2023071013.htm
- ICC, Incoterms 2020 (Pub. 723E), A4/B4, A5/B5, A6/B6, A7/B7. Not read from the ICC text here; checked against secondary summaries (Pillsbury, Searates).
- GCC Common Customs Law (Kuwait Law 10/2003), Secretariat's English text, in `web/public/law/gcc-ccl.json`: https://gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1274258180.pdf
- Kuwait Maritime Commercial Law, Decree-Law 28/1980; Import Law 43/1964; PAFN Ministerial Resolution 6/2023; PAFN arrival-documents list (IPPC); KUCAS guidelines (Bureau Veritas copy): all in `web/public/law/`, sources in each file.
- [K1] KGAC eServices quick reference v2 (2018), archived: see research/24 sources. [K2] KGAC "High level workflow for IMPORT", archived: research/24, note 14 [I5].
- [P2] PAI, Imported Conformity services (read 13 Oct 2026): https://ksm.pai.gov.kw/sites/cm/en/Pages/ImportedConformity.aspx
- Kuwait Times / KUNA, Customs Instruction 24/2026 (land pre-clearance): research/24 sources.
- [C1] Maersk, Kuwait import page (read 13 Oct 2026): https://www.maersk.com/local-information/west-central-asia/kuwait/import
- MSC, Kuwait local information (403 here; container guarantee letter and DO documents from the search excerpt only): https://www.msc.com/en/local-information/middle-east/kuwait
- [B1] Gulf Bank, LC application GB92: https://gulfbank.com.kw/media/eb7c89382c67ef1a739ad68e405cb4c2.pdf
- [B2] Burgan Bank, LC application (8999/44/Aug.2026): https://burgan.com/en/documents/353/letter_of_credit_application.pdf
- [B3] KFH, normal LC application: https://kfh.com/dam/jcr:de6cae7c-cf76-423d-82a7-a322daecd7b3/NORMAL_LC_APPLICTION_55.pdf
- [B4] HSBC Bank Middle East, Kuwait, irrevocable DC application (2017): https://www.business.hsbc.com.kw/-/media/library/markets/kuwait/pdf/irrevocable-dc-app.pdf
- [B5] ABK, LC terms and conditions (2026): https://abk.eahli.com/media/documents/LC_2026_En_TC.pdf
- [T1] US ITA, Kuwait import requirements and documentation: https://www.trade.gov/country-commercial-guides/kuwait-import-requirements-and-documentation
- [U1] UN Treaty Collection, CMR status (read 13 Oct 2026): https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XI-B-11&chapter=11
- Montreal Convention 1999, Art. 13 (Canadian Carriage by Air Act schedule): https://laws-lois.justice.gc.ca/eng/acts/c-26/page-5.html
- WTO Valuation Committee, Decision 6.1: https://www.wto.org/ENGLISH/docs_e/legal_e/42-dval1.pdf
- Kuwait embassy in Japan, legalisation of commercial documents: https://kuwait-embassy.or.jp/E_visa_06.html
- Shipping guarantees (general bank practice): https://www.sc.com/lk/corporate-and-institutional/trade-products/shipping-guarantee/ ; https://www.oman-arabbank.com/wp-content/uploads/103445-OAB-Forms-Annex-4-Shipping-Guarantee-Indemnity-A4-Form-v3.pdf

---

## 10. Could not confirm

Checked again on 26 October 2026 against primary sources. **Settled** means a source answers it; **narrowed** means a
source answers part of it; **open** means no published source says it, and a broker or the body has to.

| # | Point | Status | What the sources say |
|---|---|---|---|
| 1 | Embassy legalisation of the invoice and certificate of origin | Narrowed | Still required: the Embassy of Kuwait in Washington says Kuwaiti customs require the commercial invoice certified and legalised ([kuwaitembassy.org](https://www.kuwaitembassy.org/services/commercial-documents/commercial-invoice), 2025). KGAC Circular 107 of 14 Nov 2022 started KCCI's electronic attestation of the origin invoice, and a later KGAC circular links the customs system with the Ministry of Foreign Affairs for electronic attestation ([customs.gov.kw](https://customs.gov.kw/CustomAnnouncement), date of application not read). Open: whether every origin still needs an embassy stamp at the counter. |
| 2 | Insurance and freight in the customs value | Narrowed | The GCC law's Rules of Implementation add the freight, insurance and other costs to the GCC port of arrival, and take the WTO Valuation Agreement as the reference (Art. 26 rules, items 5 and 8; [Bahrain's official copy](https://www.bahrain.bh/wps/wcm/connect/b8efde06-7c89-481e-bc01-1b559170ddcb/Rules+of+Implementation_ar.pdf?MOD=AJPERES&CVID=m0H4T21)). They set no notional rate, which supports Sila adding nothing when no insurance was bought. Open: whether KGAC adds a notional amount in practice, and whether it asks for the freight invoice and insurance certificate as attachments. |
| 3 | Whether a company may file its own declaration | Settled (law) | CCL Art. 110 (Kuwait Law 10/2003) accepts the declaration from the owners of the goods or their authorised representatives meeting the Director General's conditions, or from licensed brokers. Customs Instructions 24 of 2026 (land pre-clearance) open it to importers or those they legally authorise (as published by [mesferlaw.com](https://mesferlaw.com/)). Sila keeps the licensed broker as the declarant: a product choice, not the law's. |
| 4 | How the broker's appointment is recorded at KGAC | Narrowed | The GCC's unified guide to procedures at first points of entry: the declaration is made electronically by the importer, its representative or the authorised customs broker (المخلص الجمركي المفوض), who keeps the records five years; the original detailed invoice and certificate of origin go with it, a copy of the invoice against an undertaking to bring the original within three months or a guarantee ([GCC unified guide, commercial import 1/1/1](https://www.adcustoms.gov.ae/-/media/Project/ADCustom/ADCustom/UnifiedGuide/GCC-Unifed-Guide-Ar.pdf)). KPA's process says the owner heads to customs or delegates a certified clearance officer ([kpa.gov.kw](https://kpa.gov.kw/en/services/shipping-agent-process/)). Open: the form KGAC records the authorisation on (its site answers only from Kuwait). |
| 5 | PAFN: who opens its request, health certificates, the order | Settled | PAFN's own guides ([Raqeb, companies](https://raqeb.pafn.gov.kw/Documents/Guides/Clearance_Request_EN.pdf); [individuals](https://raqeb.pafn.gov.kw/Documents/Guides/TDR_Request_EN.pdf)): a person of the importing company signs in with Kuwait Mobile ID, picks the company named on the declaration and enters the temporary customs declaration number; Raqeb pulls the attachments already in the customs system for the shipment; every invoice of the shipment is entered separately; the declaration and the origin health certificate are uploaded; PAFN approves or rejects and issues an inspection report. So PAFN's step follows the temporary declaration. Open: whether it comes before or after the duty is paid. |
| 6 | Delivery-order requirements of the lines | Narrowed | Maersk: the endorsed original bill or the sea waybill, and a Civil ID copy ([maersk.com](https://www.maersk.com/local-information/west-central-asia/kuwait/import), dated 1 May 2022). KPA: the agent's fees paid, then the DO ([kpa.gov.kw](https://kpa.gov.kw/en/services/shipping-agent-process/)). Open: the other lines' container guarantee and the authorisation a broker shows. |
| 7 | Straight bills at Kuwaiti agents | Open | No line or agent publishes it. |
| 8 | The telex release fee | Settled | It is charged where the bill is surrendered, at origin: Maersk's KD 10 per bill is on its Kuwait export page ([maersk.com](https://www.maersk.com/local-information/imea/kuwait/export)). On an import it is the origin office's fee, nothing Sila records. |
| 9 | Air: the delivery order at the airport; the Montreal Convention | Narrowed | Kuwait is a party to the Montreal Convention 1999: ratified 11 June 2002, in force 4 November 2003 ([ICAO, Kuwait's treaty status](https://www.icao.int/sites/default/files/secretariat/legal/Status%20of%20individual%20States/kuwait_en.pdf)). Kuwait Airways Cargo hands out air waybill documents at its import delivery counter at T4 ([kuwaitairways.com](https://kuwaitairways.com/en/cargo/general-information)). Open: who issues the release and against what, for each handler. |
| 10 | Road: non-GCC goods trucked through Saudi Arabia | Settled (rule) | The GCC Secretariat: any GCC port or border open to the outside world is foreign goods' point of entry, which inspects them and collects the duty; a whole consignment for another member state then moves sealed with a copy of its customs declaration showing the duty collected for the destination's account, and foreign goods from another member state's market pay no further duty on evidence of payment at the first point of entry, else the destination's border charges it ([GCC Secretariat, customs union](https://www.gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1274258579.pdf), items 4 and 2(a–b)); the UAE's ICP states the same ([icp.gov.ae](https://icp.gov.ae/en/customs-union-for-gcc/)). Goods may instead cross a member state in transit, duty suspended (CCL Arts. 69–73), and are then declared and charged at the destination. So at Nuwaiseeb and Salmi a non-GCC consignment comes either duty-paid at its first point of entry, with that declaration's copy, or in transit and is charged in Kuwait; at Abdali, facing Iraq, Kuwait is the first point of entry. The GCC Secretariat: the Single Customs Declaration the member states agreed is used for importation, exportation, temporary exportation, transit, free zones and statistical purposes, and GCC goods cross on it for customs and statistical purposes ([GCC Customs Union 2010](https://gcc-sg.org/en/MediaCenter/DigitalLibrary/Documents/1290592568.pdf), items 3 and 13). Open: whether Kuwait's system takes duty-paid foreign goods on the statistical declaration or on an import declaration showing no duty (its site answers only from Kuwait); Sila's sheet keeps "import for home use" and says the duty was paid at the first point of entry, with that declaration's number. By sea or air the same item applies to foreign goods leaving from another member state's market (a seller's stock there, M-ENTRY-GCC, the owner, 31 October): that state's declaration is asked of the seller that imported them; goods shipped straight from where they were made, the GCC seller only selling them, need none. |
| 11 | A bank's release of goods consigned to it; shipping guarantees | Open | No Kuwaiti bank publishes its form or its shipping-guarantee terms. |
| 12 | Decree-Law 148/2025 and the eBL | Narrowed | It replaced Arts. 2 and 3 of Law 20/2014: electronic records and documents have the same legal effect as paper in civil, commercial and administrative dealings, and Art. 2 no longer lists exclusions; the 2014 text excluded negotiable promissory notes and bills of exchange and documents another law regulates (text as published by [Al-Anba](https://www.alanba.com.kw/1330866), 3 Nov 2025). It still yields to special provisions of other laws, here the Maritime Commerce Law on bills of lading, and has no rules on control of a transferable record. Sila's corpus has the 2025 text. |
| 13 | Banks asking for the proforma for an outward transfer | Open | No Kuwaiti bank publishes its checklist. |
| 14 | A payment-terms field on the declaration | Open | The customs system's declaration layout isn't published. |
| 15 | Gate-out at Shuwaikh and Shuaiba | Open | KPA's pages give no gate procedure or terminal charges. |
| 16 | Incoterms 2020 | Open | ICC sells the publication; checked against summaries only. |
| 17 | The inspection body's report to PAI | Narrowed | PAI's guidelines: on arrival customs refers the consignment to the Conformity Unit, which reviews the shipping documents and, where the approved inspection body's report is among them, issues a clearance approval ([KUCAS guidelines](https://verigates.bureauveritas.com/sites/verigates/files/2019-06/Kuwait%20-%20KUCAS%20Guidelines.pdf), 2008, §4). The report travels with the shipping documents; whether the inspection body also sends it to PAI isn't stated. |
| 18 | Amendments to Import Law 43/1964 Art. 1 | Open | None found. A KDIPA licence (Law 116/2013) allows up to 100% foreign ownership; whether such a company gets an import licence isn't stated. |

Conflicts with existing research to fix in the build: research/16 §5 lets "the importer or the broker" enter the
credit's terms, and research/22 line 141 lets the broker make a document set for a bank. The broker never receives the
credit or any bank document (§7, §8).
