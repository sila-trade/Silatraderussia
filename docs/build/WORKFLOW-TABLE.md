# Workflow table: the order an import runs in

Generated from `web/src/lib/sila/workflow/flows.ts` by `server/test/workflow.test.ts`; do not edit by hand. Each order
says what never happens before what; every walk of every configuration in `server/test/journeys.test.ts` is checked
against them. Sources: docs/build/TRADE-FLOWS.md.

## The orders

| Step | This | Only after | When | Rule |
|---|---|---|---|---|
| S3–S4 | the seller is asked for its shipping documents | the seller's proforma invoice is in | a sale, whatever the payment, not a further shipment under a credit on another file | TRADE-FLOWS S3; Incoterms 2020; KFH's credit form ties the credit to the proforma |
| S5 | the importer's forwarder is asked for the transport document | the seller's proforma invoice is in | a sale, whatever the payment, the importer's forwarder books, not a further shipment under a credit on another file | TRADE-FLOWS S5; Incoterms 2020 A4/B4 |
| P1.1 | the importer's transfer confirmation is in | the seller's proforma invoice is in | paid in advance | TRADE-FLOWS P1.1 |
| P1.1 | the importer says it has paid | the seller's proforma invoice is in | paid in advance | TRADE-FLOWS P1.1 |
| P1.3 | the seller confirms the payment reached it | the importer's transfer confirmation is in, or the importer says it has paid | paid in advance | TRADE-FLOWS P1.2–P1.3 |
| P1.3 | the seller is asked for its shipping documents | the seller confirms the payment reached it | paid in advance | TRADE-FLOWS P1.3 |
| P1.3 | the importer's forwarder is asked for the transport document | the seller confirms the payment reached it | paid in advance, the importer's forwarder books | TRADE-FLOWS P1.3, S5 |
| P4.2 | the importer applies to its bank for the credit | the seller's proforma invoice is in; the permits the goods need before they ship are in | paid by credit, not a further shipment under a credit on another file | TRADE-FLOWS P4.2; Kuwaiti LC forms (Gulf Bank GB92, Burgan, KFH) |
| P4.4 | the bank's credit is in | the importer applies to its bank for the credit | paid by credit, not a further shipment under a credit on another file | UCP 600 Art. 7(b); TRADE-FLOWS P4.4 |
| P4.9 | the seller is asked for its shipping documents | the bank's credit is in | paid by credit | UCP 600 Art. 14(d), 18; TRADE-FLOWS P4.7–P4.9 |
| P4.9 | the importer's forwarder is asked for the transport document | the bank's credit is in | paid by credit, the importer's forwarder books | UCP 600 Art. 19–25; TRADE-FLOWS S5 |
| P4.10 | the documents go to the importer's bank | the bank's credit is in; the documents the credit calls for are in; the transport document is in | paid by credit | UCP 600 Art. 6(d), 14(c); TRADE-FLOWS P4.10 |
| P4.12–P4.13 | the bank finds the presentation complying | the documents go to the importer's bank | paid by credit | UCP 600 Art. 14(a)–(b) |
| P4.15 | the importer pays, accepts the draft or settles | the bank finds the presentation complying | paid by credit | UCP 600 Art. 7, 14; TRADE-FLOWS P4.15 |
| P4.15–P4.16 | the bank releases the documents to the importer | the bank finds the presentation complying; the importer pays, accepts the draft or settles | paid by credit | UCP 600 Art. 7, 15; TRADE-FLOWS P4.15–P4.16 |
| P4.7–P4.8 | the importer asks its bank to amend the credit | the bank's credit is in | paid by credit | UCP 600 Art. 10(a); TRADE-FLOWS P4.7–P4.8 |
| P4.8 | the bank's amendment to the credit is in | the importer asks its bank to amend the credit | paid by credit | UCP 600 Art. 10(b); TRADE-FLOWS P4.8 |
| P4.8 | the seller accepts or rejects the amendment | the bank's amendment to the credit is in | paid by credit | UCP 600 Art. 10(c), (e); TRADE-FLOWS P4.8 |
| P4 | the importer asks its bank to cancel the credit | the bank's credit is in | paid by credit | UCP 600 Art. 10(a) |
| P4 | the bank sends the credit's cancellation to the seller | the importer asks its bank to cancel the credit | paid by credit | UCP 600 Art. 10(a) |
| P4 | the seller agrees to cancel the credit, or keeps it | the bank sends the credit's cancellation to the seller | paid by credit | UCP 600 Art. 10(a) |
| P4 | the bank records the credit cancelled or standing | the bank sends the credit's cancellation to the seller | paid by credit | UCP 600 Art. 10(a) |
| P4 | the file closes on its credit's cancellation | the bank records the credit cancelled or standing | paid by credit | UCP 600 Art. 10(a) |
| P3.1 | the importer's bank agrees to handle the collection | the importer names its bank | paid by collection | URC 522 Art. 1(c); TRADE-FLOWS P3.1 |
| P3.3 | the seller gives its collection instruction | the seller's proforma invoice is in; the importer names its bank | paid by collection | URC 522 Art. 4(a)(i), 4(b); TRADE-FLOWS P3.1, P3.3 |
| P3.3–P3.4 | the documents go to the importer's bank | the importer's bank agrees to handle the collection; the seller gives its collection instruction; the seller's shipping documents are in; the transport document is in | paid by collection | URC 522 Art. 1(c), 4(a); TRADE-FLOWS P3.3–P3.4 |
| P3.6 | the bank presents the documents to the importer | the documents go to the importer's bank | paid by collection | URC 522 Art. 5, 6 |
| P3.7 | the importer pays, accepts the draft or settles | the bank presents the documents to the importer | paid by collection | URC 522 Art. 7; TRADE-FLOWS P3.7 |
| P3.8 | the bank releases the documents to the importer | the importer pays, accepts the draft or settles | paid by collection, against payment | URC 522 Art. 7(c); TRADE-FLOWS P3.8 |
| P3.8 | the bank releases the documents against the accepted draft | the importer pays, accepts the draft or settles | paid by collection, against acceptance | URC 522 Art. 7; TRADE-FLOWS P3.8 |
| P3.9 | the bank remits the proceeds to the seller | the bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction | paid by collection | URC 522 Art. 16(a); TRADE-FLOWS P3.9 |
| S6 | the exporting country's phytosanitary certificate is in | the permits the goods need before they ship are in | always | GCC Common Agricultural Quarantine Law, Art. 15(2) |
| S6 | the exporting country's veterinary certificate is in | the permits the goods need before they ship are in | always | GCC Common Agricultural Quarantine Law, Art. 15(2) |
| S6 | the seller's shipping documents are in | the seller is asked for its shipping documents | always | TRADE-FLOWS S6, S11 |
| P4.9 | the documents the credit calls for are in | the seller is asked for its shipping documents | paid by credit | UCP 600 Art. 14(c); TRADE-FLOWS P4.9 |
| S5–S8 | the goods are loaded | the seller's proforma invoice is in | a sale, whatever the payment, not a further shipment under a credit on another file | TRADE-FLOWS S3–S8; Incoterms 2020 A4/B4 |
| P4.9 | the goods are loaded | the bank's credit is in | paid by credit | UCP 600 Art. 14(c), 20(a)(ii); TRADE-FLOWS P4.9 |
| P1.3 | the goods are loaded | the seller confirms the payment reached it | paid in advance | TRADE-FLOWS P1.3 |
| S12 | the goods arrive | the goods are loaded | always | TRADE-FLOWS S9–S12 |
| S9 | the transport document is in | the goods are loaded | always | Maritime Law Art. 176–178; UCP 600 Art. 19–25; TRADE-FLOWS S9 |
| S12 | the declaration at the first GCC port of entry is in | the transport document is in; the goods are loaded | by road, under one multimodal bill from origin | GCC Common Customs Law Arts. 69–73 |
| S13 | the delivery order is in | the goods arrive | by sea or air | Maritime Law Art. 184; TRADE-FLOWS S12–S13 |
| S13 | the delivery order is in | the bank releases the documents to the importer, or the bank releases the documents against the accepted draft | paid by credit or by collection, a paper bill or an eBL | Maritime Law Art. 178, 185; URC 522 Art. 7(c); UCP 600; TRADE-FLOWS §5 |
| P4.x | the importer's bank issues its shipping guarantee to the carrier | the goods arrive; the transport document is in | a paper bill, the goods taken against the bank's shipping guarantee | Maritime Law Art. 185; common bank practice; TRADE-FLOWS P4.x |
| P4.x | the delivery order is in | the importer's bank issues its shipping guarantee to the carrier | a paper bill, the goods taken against the bank's shipping guarantee | Maritime Law Art. 185; common bank practice; TRADE-FLOWS P4.x |
| P1.4 | an original bill of lading is in the importer's hands (or the bill is released by telex) | the transport document is in | paid in advance, on open account or nothing (no commercial value), by sea, a paper bill | Maritime Law Art. 178; TRADE-FLOWS P1.4 |
| P1.5 | the delivery order is in | an original bill of lading is in the importer's hands (or the bill is released by telex), or the importer's bank issues its shipping guarantee to the carrier | paid in advance, on open account or nothing (no commercial value), by sea, a paper bill | Maritime Law Art. 178, 185; TRADE-FLOWS P1.4–P1.5, P2.2 |
| S14 | the broker is told the file is ready to declare | the bank releases the documents to the importer, or the bank releases the documents against the accepted draft | paid by credit or by collection | CCL Art. 27(1), 48; URC 522 Art. 7(c); UCP 600; TRADE-FLOWS S11, S14 |
| S14 | the broker is told the file is ready to declare | the seller's shipping documents are in | always | CCL Art. 47–49; TRADE-FLOWS S14 |
| S14 | the licensed broker approves the declaration | the bank releases the documents to the importer, or the bank releases the documents against the accepted draft | paid by credit or by collection | CCL Art. 27(1); TRADE-FLOWS S11, S14 |
| S14 | the licensed broker approves the declaration | the importer's bank issues its shipping guarantee to the carrier | paid by credit or by collection, the goods taken against the bank's shipping guarantee | CCL Art. 27(1), 48; TRADE-FLOWS S14, P4.x |
| S14 | the licensed broker approves the declaration | the delivery order is in | by sea or air | CCL Art. 111; KGAC import workflow; TRADE-FLOWS S13–S14 |
| S14 | the licensed broker approves the declaration | the importer signs its broker's appointment for the shipment | always | GCC Common Customs Law Arts. 110–111 |
| S14 | the declaration is prepared | the broker has the file | always | CCL Art. 108–111 |
| S14 | the licensed broker approves the declaration | the seller's shipping documents are in; the transport document is in | always | CCL Art. 27(1), 47–49; Customs Instruction 43/2024; TRADE-FLOWS S14 |
| S14 | the declaration is filed in the customs system | the licensed broker approves the declaration | always | CCL Art. 110; TRADE-FLOWS S14 |

## Each configuration's chronology

Events on one line follow every line above them that they are ordered after, and may come in either order among
themselves.

- Advance payment; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare
7. The delivery order is in
8. The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Advance payment; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare
7. The delivery order is in
8. The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Advance payment; sea, sea waybill; the seller books the carriage (C and D terms)
- Advance payment; sea, eBL; the seller books the carriage (C and D terms)
- Advance payment; air; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. The delivery order is in; The broker is told the file is ready to declare
7. The licensed broker approves the declaration
8. The declaration is filed in the customs system

- Advance payment; sea, sea waybill; the importer's forwarder books it (E and F terms)
- Advance payment; sea, eBL; the importer's forwarder books it (E and F terms)
- Advance payment; air; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. The delivery order is in; The broker is told the file is ready to declare
7. The licensed broker approves the declaration
8. The declaration is filed in the customs system

- Advance payment; road; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. The broker is told the file is ready to declare; The licensed broker approves the declaration
7. The declaration is filed in the customs system

- Advance payment; road; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer's transfer confirmation is in; The importer says it has paid; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The seller confirms the payment reached it
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
5. The seller's shipping documents are in; The goods arrive; The transport document is in
6. The broker is told the file is ready to declare; The licensed broker approves the declaration
7. The declaration is filed in the customs system

- Open account; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare
5. The delivery order is in
6. The licensed broker approves the declaration
7. The declaration is filed in the customs system

- Open account; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare
5. The delivery order is in
6. The licensed broker approves the declaration
7. The declaration is filed in the customs system

- Open account; sea, sea waybill; the seller books the carriage (C and D terms)
- Open account; sea, eBL; the seller books the carriage (C and D terms)
- Open account; air; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. The delivery order is in; The broker is told the file is ready to declare
5. The licensed broker approves the declaration
6. The declaration is filed in the customs system

- Open account; sea, sea waybill; the importer's forwarder books it (E and F terms)
- Open account; sea, eBL; the importer's forwarder books it (E and F terms)
- Open account; air; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. The delivery order is in; The broker is told the file is ready to declare
5. The licensed broker approves the declaration
6. The declaration is filed in the customs system

- Open account; road; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. The broker is told the file is ready to declare; The licensed broker approves the declaration
5. The declaration is filed in the customs system

- Open account; road; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The goods arrive; The transport document is in
4. The broker is told the file is ready to declare; The licensed broker approves the declaration
5. The declaration is filed in the customs system

- Documentary collection, documents against payment; sea, paper bill of lading; the seller books the carriage (C and D terms)
- Documentary collection, documents against payment; sea, eBL; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The delivery order is in; The broker is told the file is ready to declare
9. The licensed broker approves the declaration
10. The declaration is filed in the customs system

- Documentary collection, documents against payment; sea, paper bill of lading; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against payment; sea, eBL; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The delivery order is in; The broker is told the file is ready to declare
9. The licensed broker approves the declaration
10. The declaration is filed in the customs system

- Documentary collection, documents against payment; sea, sea waybill; the seller books the carriage (C and D terms)
- Documentary collection, documents against payment; air; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank; The delivery order is in
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against payment; sea, sea waybill; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against payment; air; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank; The delivery order is in
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against payment; road; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against payment; road; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents to the importer
8. The bank remits the proceeds to the seller; The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; sea, paper bill of lading; the seller books the carriage (C and D terms)
- Documentary collection, documents against acceptance; sea, eBL; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The delivery order is in; The broker is told the file is ready to declare
9. The licensed broker approves the declaration
10. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; sea, paper bill of lading; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against acceptance; sea, eBL; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The delivery order is in; The broker is told the file is ready to declare
9. The licensed broker approves the declaration
10. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; sea, sea waybill; the seller books the carriage (C and D terms)
- Documentary collection, documents against acceptance; air; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank; The delivery order is in
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; sea, sea waybill; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against acceptance; air; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank; The delivery order is in
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; road; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Documentary collection, documents against acceptance; road; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The importer names its bank; The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer's bank agrees to handle the collection; The seller gives its collection instruction; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The goods are loaded; The declaration is prepared
3. The seller's shipping documents are in; The transport document is in; The goods arrive
4. The documents go to the importer's bank
5. The bank presents the documents to the importer
6. The importer pays, accepts the draft or settles
7. The bank releases the documents against the accepted draft
8. The broker is told the file is ready to declare; The licensed broker approves the declaration
9. The declaration is filed in the customs system

- Letter of credit; sea, paper bill of lading; the seller books the carriage (C and D terms)
- Letter of credit; sea, eBL; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The delivery order is in; The broker is told the file is ready to declare
11. The licensed broker approves the declaration
12. The declaration is filed in the customs system

- Letter of credit; sea, paper bill of lading; the importer's forwarder books it (E and F terms)
- Letter of credit; sea, eBL; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The delivery order is in; The broker is told the file is ready to declare
11. The licensed broker approves the declaration
12. The declaration is filed in the customs system

- Letter of credit; sea, sea waybill; the seller books the carriage (C and D terms)
- Letter of credit; air; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The delivery order is in
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The broker is told the file is ready to declare; The licensed broker approves the declaration
11. The declaration is filed in the customs system

- Letter of credit; sea, sea waybill; the importer's forwarder books it (E and F terms)
- Letter of credit; air; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The delivery order is in
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The broker is told the file is ready to declare; The licensed broker approves the declaration
11. The declaration is filed in the customs system

- Letter of credit; road; the seller books the carriage (C and D terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The broker is told the file is ready to declare; The licensed broker approves the declaration
11. The declaration is filed in the customs system

- Letter of credit; road; the importer's forwarder books it (E and F terms)

1. The seller's proforma invoice is in; The permits the goods need before they ship are in; The importer signs its broker's appointment for the shipment; The broker has the file
2. The importer applies to its bank for the credit; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The declaration is prepared
3. The bank's credit is in
4. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
5. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
6. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing
7. The bank finds the presentation complying; The file closes on its credit's cancellation
8. The importer pays, accepts the draft or settles
9. The bank releases the documents to the importer
10. The broker is told the file is ready to declare; The licensed broker approves the declaration
11. The declaration is filed in the customs system

- No commercial value; sea, paper bill of lading; the seller books the carriage (C and D terms)
- No commercial value; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The importer signs its broker's appointment for the shipment; The broker has the file
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The declaration is prepared
3. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare
4. The delivery order is in
5. The licensed broker approves the declaration
6. The declaration is filed in the customs system

- No commercial value; sea, sea waybill; the seller books the carriage (C and D terms)
- No commercial value; sea, sea waybill; the importer's forwarder books it (E and F terms)
- No commercial value; sea, eBL; the seller books the carriage (C and D terms)
- No commercial value; sea, eBL; the importer's forwarder books it (E and F terms)
- No commercial value; air; the seller books the carriage (C and D terms)
- No commercial value; air; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The importer signs its broker's appointment for the shipment; The broker has the file
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The declaration is prepared
3. The delivery order is in; The broker is told the file is ready to declare
4. The licensed broker approves the declaration
5. The declaration is filed in the customs system

- No commercial value; road; the seller books the carriage (C and D terms)
- No commercial value; road; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The importer signs its broker's appointment for the shipment; The broker has the file
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The declaration is prepared
3. The broker is told the file is ready to declare; The licensed broker approves the declaration
4. The declaration is filed in the customs system
