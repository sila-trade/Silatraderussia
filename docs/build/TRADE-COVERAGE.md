# Coverage: the trade's reference models against Sila

27 October 2026, night (`READY-PLAN.md` step 2). Each line of each reference, with its status on Sila:
**Guided** (built, with a rules test and a walk), **By hand** (possible on Sila without guidance), **Missing**, or
**Out** (out of the MVP by decision). "How common" is a judgement for Russian imports, not a measure. The CargoX column
is the yardstick: whether a CargoX customer can do it.

## 1. Parties (UN/CEFACT Buy-Ship-Pay: customer, supplier, intermediaries, authorities)

| Role | Sila | Status |
|---|---|---|
| Buyer (importer) | Opens and runs the file | Guided |
| Seller (supplier) | From its link, no account needed | Guided |
| Seller's forwarder (C and D terms) | Named by the supplier | Guided |
| Buyer's forwarder (E and F terms) | Named by the importer | Guided |
| Carrier (line, airline, trucker) | The line issues its bill or eBL from its link | Guided |
| Agent at arrival | Issues the delivery order | Guided |
| Customs agent (broker) | Appointed by the importer, opening for a client, or named by whoever arranges the clearance | Guided |
| Banks: issuing, collecting, advising, nominated, confirming | The importer's and the seller's banks, from an account or a link | Guided |
| Insurer | Its certificate comes through the seller (CIF, CIP) or the importer | Guided |
| Certification bodies, chamber of commerce, inspection companies | Their certificates come through the seller, as the trade has it | Guided |
| Customs, other government agencies | Customs and the seeded agency desks | Guided |
| A party acting for another | The supplier, a forwarder or the line hands all its documents, or some, to another company on the file or a new one, per shipment, and takes them back (the importer's side: its broker acts for it) | Guided |
| Financing bank | The importer's bank on a credit or a collection against payment, financing by an import loan against a trust receipt | Guided |
| Consolidator of several suppliers (buying agent) | Several suppliers on one file, each with its own invoice and link; the consolidating forwarder issues the house bill | Guided; a buying agent buying in the importer's name: later |
| Warehouse, terminal, haulier at destination | After the goods are released | Out |

## 2. Processes (UN/CEFACT Buy-Ship-Pay)

| Process | Sila | Status |
|---|---|---|
| Establish the sales contract | The proforma; the order answered by the supplier; Incoterms and payment at opening, correctable | Guided |
| Order goods | The importer's order to the supplier | Guided |
| Advise on delivery (notice of shipment) | Dates moved notify every party; the transport document's arrival notifies the importer; the seller's shipping advice where a credit calls for it | Guided |
| Request payment | Proforma, invoice, bank's request for payment, bill of exchange | Guided |
| Establish the transport contract | Booking dates; the line or forwarder named | Guided |
| Collect, transport, deliver | Transport documents, arrival, delivery order | Guided |
| Export formalities at origin | The seller's own; its export declaration can be added | By hand |
| Import formalities | Licences and approvals from the tariff, the declaration prepared and filed in the customs system | Guided |
| Provide credit rating | The supplier's verification and screening | Guided |
| Provide insurance | Insurance certificate or policy by the terms | Guided |
| Provide credit (financing) | The importer asks beside the payment; the bank grants or declines under its reference (or the importer records it from the bank's letter) | Guided; financing outside a credit or a collection (open account, advance): later |
| Execute payment | Transfer confirmations; the banks' acts under credits and collections | Guided |
| Issue statements | The bank's debit or credit advice can be added | By hand |

## 3. The 36 key trade documents (UN/CEFACT KTDDE)

All 36 are in Sila's library except the organic-products certificate, the advance ruling and the excise documents. The
transit declaration is in, for goods that entered the Union elsewhere and come on under customs seal (ТК ЕАЭС ст. 142–144). What matters is whether each can be asked of the party that
has it, which the "Ask for a document" exit (step 3) gives for every one.

| Area | Documents | Status |
|---|---|---|
| Commercial | Purchase order, commercial invoice | Guided |
| Transport | Packing list, bill of lading, sea waybill, delivery order, air waybill, road consignment note, cargo insurance document | Guided |
| Transport | Shipper's letter of instruction, warehouse receipt, dangerous goods declaration | By hand (in the library) |
| Transport | Rail consignment note (CIM / SMGS) | Guided |
| Transport | Cargo manifests, consignment security declaration | Out (the carrier's to customs) |
| Regulatory | Import licences and permits, certificate of origin (preferential and not), health, phytosanitary, veterinary, CITES, customs declaration, TIR carnet | Guided |
| Regulatory | Transit declaration (goods that entered the Union elsewhere) | Guided |
| Regulatory | ATA carnet, customs bond, excise | Out |
| Financial | Letter of credit, payment confirmation, bill of exchange | Guided |
| Financial | Promissory note | By hand |

## 4. Credits (UCP 600, ISBP 821)

| Line | Status | How common | CargoX |
|---|---|---|---|
| Sight payment, deferred payment, acceptance, negotiation | Guided | Common | Not modelled |
| Confirmation, amendment, refusal, waiver, return | Guided | Common | Not modelled |
| Partial drawings, one credit over several shipments (Art. 31) | Guided | Common | Not modelled |
| Tolerance (Art. 30), presentation period, expiry | Guided | Common | Not modelled |
| Transport documents: multimodal (Art. 19, sea and road), bill of lading (20), sea waybill (21), charter party (22), air (23), road (24) | Guided | Common | Documents sent as files |
| Courier and post receipts (Art. 25) | Out (couriers out) | | |
| Beneficiary's certificate; shipping advice (called for by most credits) | Guided: a credit calls for them and the seller sends them | Common | Sent as any document |
| Clean transport document (Art. 27), on deck (26), transhipment (20 c), insurance risks (28) | Out by decision: the bank examines the originals itself; Sila carries them and records its decision | Occasional | No |
| Instalment drawings (Art. 32) | **Missing** | Occasional | No |
| Transferable credit (Art. 38), assignment of proceeds (39), back-to-back | **Missing** | Occasional (traders) | No |
| Revolving, red clause, standby (ISP98) | **Missing** | Rare | No |

## 5. Collections (URC 522)

| Line | Status | How common |
|---|---|---|
| Documents against payment, against acceptance | Guided | Common |
| Goods consigned to the collecting bank (Art. 10) | Guided | Occasional |
| Unpaid, unaccepted, protest, held, returned, released free of payment | Guided | Occasional |
| Case of need (Art. 25), partial payments (19), clean collection | **Missing** | Rare |

## 6. Incoterms 2020

All 11 rules are guided, with who books, insures and clears; under EXW the buyer books first and its own carrier issues
it the transport document, which waits for the deal like a forwarder's (on the work branch). FCA's option for an on-board bill issued to the seller is **missing** (occasional, under
credits). The notices each rule asks (A10/B10) are carried by the dates and the transport document's arrival.

## 7. eBL (DCSA)

Issue, endorse and transfer, surrender for delivery, amendment, switch to paper, to order or straight, interoperable
transfer to and from other platforms: guided. The eBL for bulk under a charter party: **missing** (CargoX has it).

## 8. Shipment structures and title

| Line | Status | How common | CargoX |
|---|---|---|---|
| One invoice and one shipment; several invoices on one shipment; one invoice over several shipments | Guided | Common | Any documents |
| Shared containers (LCL): the forwarder's house bill, no container of the goods' own, its delivery order | Guided; walked end to end under every payment, by paper bill, waybill and eBL | Common | Any documents |
| Several suppliers in one shipment | Guided: each other supplier sends its own invoice, packing list, certificate of origin and original certificates from its own link; the importer says which supplier sends a certificate; one supplier under a credit or a collection | Common for small importers | Any documents |
| Originals by courier or through the banks, telex release, sea waybill, shipping guarantee | Guided | Common | eBL only |
| Goods sold at sea to another buyer | **Missing**: later | Occasional | eBL transfer |
| Deposit with the balance under a credit or collection | **Missing**: later | Occasional | Not modelled |

## 9. What CargoX does that Sila doesn't

| CargoX | Sila | Status |
|---|---|---|
| Send any document to any connected company | Within a file, to its named parties only | The exits in step 3 cover the shipment; outside a file: later |
| Forward a received document | | Later |
| Delegations with a time window | Per shipment: a party hands its documents to another company and takes them back | Guided |
| Head office over its companies | | Later |
| Webhooks, OAuth, SSO | API keys | Later |

## 10. The holes, in the order to build them

Done on the work branch: asking any party for a document beyond the law's; handing documents to another company per
shipment; the beneficiary's certificate and the shipping advice; shared containers walked end to end; several suppliers
in one shipment; financing by the importer's bank (trust receipt).

1. **Later, by decision**: goods sold at sea; transferable, back-to-back, revolving, standby and instalment credits; a
   deposit with the balance under a credit or collection; FCA's on-board option; the eBL for bulk; collections' case of
   need and partial payments; sending outside a file, forwarding; head offices; webhooks.

Sources: UN/CEFACT Buy-Ship-Pay reference model (ISO 20197-1) and its roles and procedures as UNECE and UNESCWA present
them; UN/CEFACT KTDDE (digitalizetrade.org/ktdde); ICC UCP 600, ISBP 821, URC 522, Incoterms 2020; DCSA eBL; CargoX
(`research/01`).
